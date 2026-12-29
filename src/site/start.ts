/*
 * Fließtext der Startseite (Nutzerteil der README) in beiden Sprachen, als vertrauenswürdiges HTML.
 * Die Sprachtabelle erzeugt pages.ts aus den Profilen. `root` führt zur Wurzel der Seite
 * (Manifest, Icons). Bei Änderungen an Funktionen oder Installation auch README.md nachziehen.
 */

import type { UiLanguage } from "../analysis/languages/types";
import { WORD_EXPLAINED } from "./explain";

export interface StartParts {
  root: string;
  languageTable: string;
  /** Link zur Seite des Obsidian-Plugins. */
  obsidianHref: string;
  /** Link zur Seite zum Prüfen im Browser. */
  checkerHref: string;
}

function de({ root, languageTable, obsidianHref, checkerHref }: StartParts): string {
  return `
<p>Das Add-in berechnet die Lesbarkeit eines Textes, für das ganze Dokument oder nur für die Markierung. Es zeigt, wo Sätze oder Wörter auffällig lang sind. Jede Kennzahl ist mit Formel und Rohwerten nachvollziehbar.</p>
<p><strong>Alles läuft lokal.</strong> Der Text verlässt den Rechner nicht: kein Server, keine KI-Dienste, kein Tracking. Von dieser Seite werden nur die Programmdateien des Add-ins geladen.</p>
<div class="note"><p>Die Indizes messen nur Satz- und Wortlänge. Ein besserer Wert bedeutet nicht automatisch einen besseren Text.</p></div>
<div class="note"><p><strong>Ein Experiment:</strong> Dieses Add-in ist ein Test, der zeigen soll, was mit KI geht. Die Software wurde nicht von Menschen geprüft. Einsatz auf eigene Gefahr.</p>
<p>Das Add-in liest den Text und ändert ihn nicht. Nur auf ausdrücklichen Klick markiert es lange Sätze gelb (lässt sich mit „Hervorhebungen entfernen“ wieder aufheben) und wählt Fundstellen im Dokument aus. Die gewählte Sprache und ein gemerkter Ausgangswert werden in den Dokumenteinstellungen gespeichert.</p></div>

<h2 id="im-browser">Ohne Installation: im Browser prüfen</h2>
<p>Wer nur schnell einen Text prüfen will, braucht Word nicht: Auf einer eigenen Seite fügen Sie den Text ein und bekommen dieselbe Analyse wie im Add-in. Auch dort läuft alles im Browser, der Text wird nicht gesendet. Überschriften und Listen aus Word, Google Docs, Obsidian und Webseiten übernimmt die Seite beim Einfügen; auf Wunsch bleiben sie bei der Analyse außen vor. Eine Leseansicht zeigt den Text mit Überschriften und Listen und markiert lange Sätze gelb, und ein Vorher-Nachher-Vergleich zeigt, was eine Überarbeitung an den Werten ändert.</p>
<div class="download"><a class="button" href="${checkerHref}">Lesbarkeit im Browser prüfen</a></div>

<h2 id="screenshots">So sieht es aus</h2>
<figure><img src="${root}screenshots/windows-einfacher-text.png" alt="Word unter Windows mit dem Aufgabenbereich Lesbarkeit: ein markierter Märchentext, Flesch 71,9 (leicht), Wiener Sachtextformel 4,7, LIX 43,5" width="1011" height="880" loading="lazy" />
<figcaption>Word unter Windows: ein markierter einfacher Text (Märchen). Flesch 71,9, Ampel leicht.</figcaption></figure>
<figure><img src="${root}screenshots/windows-schwieriger-text.png" alt="Word unter Windows mit dem Aufgabenbereich Lesbarkeit: markierte Artikel des Grundgesetzes, Flesch 47,0 (schwer), Wiener Sachtextformel 9,4, LIX 48,1" width="1013" height="878" loading="lazy" />
<figcaption>Word unter Windows: ein markierter schwieriger Text (Grundgesetz, Art. 1–3). Flesch 47,0, Ampel schwer.</figcaption></figure>
<figure><img src="${root}screenshots/web-ganzes-dokument.png" alt="Word im Web mit dem Aufgabenbereich Lesbarkeit: gesamtes Dokument ohne Überschriften und Listen, 3 Absätze ausgeschlossen" width="1052" height="742" loading="lazy" />
<figcaption>Word im Web: das gesamte Dokument, Überschriften und Listen ausgeschlossen.</figcaption></figure>

${WORD_EXPLAINED.de()}
<h2 id="installation">Installation</h2>
<p>Voraussetzung ist Word für Microsoft 365 (Windows oder Mac) oder Word im Web. Ältere Versionen wie Word 2016 ohne Abonnement werden nicht unterstützt.</p>
<p>Das Add-in wird über eine <strong>Manifest-Datei</strong> eingebunden. Sie sagt Word, wo das Add-in liegt.</p>
<div class="download">
  <a class="button" href="${root}manifest.xml" download="manifest.xml">manifest.xml herunterladen</a>
  <p>Öffnet der Browser die Datei, statt sie zu speichern: Rechtsklick auf den Link → „Link speichern unter …“.</p>
</div>
<p>Danach je nach Word-Variante:</p>
<nav class="pills" aria-label="Installationsanleitungen">
  <a href="#windows">Windows</a> <a href="#mac">Mac</a> <a href="#web">Word im Web</a> <a href="#organisation">Ganze Organisation</a>
</nav>

<h3 id="windows">Word unter Windows</h3>
<p>Word unter Windows lädt eigene Add-ins aus einem freigegebenen Netzwerkordner. Ein solcher Ordner kann auch für ein ganzes Team dienen.</p>
<ol>
  <li>Einen Ordner anlegen, <code>manifest.xml</code> hineinlegen und den Ordner freigeben (Rechtsklick → Eigenschaften → Freigabe). Den Netzwerkpfad notieren, z. B. <code>\\\\MEIN-PC\\Addins</code>.</li>
  <li>In Word: <strong>Datei → Optionen → Trust Center → Einstellungen für das Trust Center → Kataloge vertrauenswürdiger Add-Ins</strong>.</li>
  <li>Den Netzwerkpfad als <strong>Katalog-URL</strong> eintragen, <strong>Katalog hinzufügen</strong>, Haken bei <strong>Im Menü anzeigen</strong> setzen und mit OK bestätigen.</li>
  <li>Word neu starten.</li>
  <li><strong>Start → Add-Ins → Weitere Add-Ins → Freigegebener Ordner</strong> (in älteren Versionen <strong>Einfügen → Meine Add-Ins → Freigegebener Ordner</strong>) → <strong>Lesbarkeit</strong> → <strong>Hinzufügen</strong>.</li>
</ol>

<h3 id="mac">Word auf dem Mac</h3>
<p>Word auf dem Mac lädt eigene Add-ins aus einem Ordner namens <code>wef</code> in seinem Programmordner:</p>
<p><code>~/Library/Containers/com.microsoft.Word/Data/Documents/wef</code></p>
<div class="note"><p>Den Ordner <code>wef</code> gibt es meist noch nicht. Wer gleich den ganzen Pfad mit <code>wef</code> eingibt, bekommt deshalb eine Fehlermeldung. Also erst den Ordner darüber öffnen (Pfad ohne <code>/wef</code>) und <code>wef</code> dort anlegen. Word muss vorher mindestens einmal gestartet worden sein, sonst fehlt auch dieser Ordner.</p></div>
<p>Die heruntergeladene <code>manifest.xml</code> liegt meist im Ordner <strong>Downloads</strong>. Zwei Wege führen ans Ziel:</p>

<h4>Mit dem Finder</h4>
<ol>
  <li>Im Finder <strong>Gehe zu → Gehe zum Ordner …</strong> wählen (oder <kbd>⇧⌘G</kbd>), diesen Pfad <em>ohne</em> <code>wef</code> eingeben und mit Return bestätigen:<br /><code>~/Library/Containers/com.microsoft.Word/Data/Documents</code></li>
  <li>Gibt es darin keinen Ordner <code>wef</code>: <strong>Ablage → Neuer Ordner</strong> (<kbd>⇧⌘N</kbd>) und ihn <code>wef</code> nennen (klein geschrieben).</li>
  <li>Den Ordner <code>wef</code> öffnen und <code>manifest.xml</code> hineinkopieren: in einem zweiten Finder-Fenster unter <strong>Downloads</strong> die Datei auswählen, <kbd>⌘C</kbd> drücken, im Ordner <code>wef</code> <kbd>⌘V</kbd>.</li>
  <li>Word ganz beenden (<kbd>⌘Q</kbd>) und neu starten. Das Add-in steht dann unter <strong>Start → Add-Ins</strong> (bzw. <strong>Einfügen → Meine Add-Ins</strong>).</li>
</ol>

<h4>Mit dem Terminal</h4>
<p>Das Terminal öffnen: <kbd>⌘</kbd> + Leertaste drücken, „Terminal“ eingeben, Return. Dann die Befehle einzeln einfügen und jeweils mit Return bestätigen:</p>
<pre><code>cd ~/Downloads
pwd
ls manifest.xml
mkdir -p ~/Library/Containers/com.microsoft.Word/Data/Documents/wef
cp manifest.xml ~/Library/Containers/com.microsoft.Word/Data/Documents/wef/
open ~/Library/Containers/com.microsoft.Word/Data/Documents/wef</code></pre>
<ul>
  <li><code>cd ~/Downloads</code> wechselt in den Ordner Downloads, in dem der Browser Dateien meist ablegt.</li>
  <li><code>pwd</code> zeigt, in welchem Ordner man gerade ist (z. B. <code>/Users/name/Downloads</code>).</li>
  <li><code>ls manifest.xml</code> prüft, ob die Datei dort liegt. Meldet es „No such file or directory“, liegt sie woanders oder heißt anders. <code>open .</code> öffnet den aktuellen Ordner im Finder, dort sieht man den Namen. Heißt die Datei z. B. <code>manifest (1).xml</code>, im nächsten Schritt <code>cp "manifest (1).xml" ~/Library/Containers/com.microsoft.Word/Data/Documents/wef/manifest.xml</code> verwenden.</li>
  <li><code>mkdir -p …</code> legt den Ordner <code>wef</code> an; gibt es ihn schon, passiert nichts.</li>
  <li><code>cp …</code> kopiert die Datei hinein.</li>
  <li><code>open …</code> zeigt den Ordner <code>wef</code> im Finder; dort sollte jetzt <code>manifest.xml</code> liegen.</li>
</ul>
<p>Fragt macOS, ob das Terminal auf den Ordner Downloads oder auf Daten anderer Apps zugreifen darf, mit <strong>Erlauben</strong> bestätigen. Danach Word ganz beenden (<kbd>⌘Q</kbd>) und neu starten.</p>

<h3 id="web">Word im Web</h3>
<ol>
  <li>Ein Dokument öffnen.</li>
  <li><strong>Start → Add-Ins → Weitere Add-Ins</strong> (je nach Version auch <strong>Einfügen → Add-Ins</strong>).</li>
  <li><strong>Meine Add-Ins → Mein Add-In hochladen</strong> und die <code>manifest.xml</code> auswählen.</li>
</ol>

<h3 id="organisation">Für eine ganze Organisation</h3>
<p>Wer Administrator in Microsoft 365 ist, kann das Add-in zentral bereitstellen: Microsoft 365 Admin Center → <strong>Einstellungen → Integrierte Apps → Benutzerdefinierte Apps hochladen</strong> und dort die <code>manifest.xml</code> angeben.</p>

<h2 id="erste-schritte">Erste Schritte</h2>
<ol>
  <li>Auf der Registerkarte <strong>Start</strong> auf <strong>„Lesbarkeit prüfen“</strong> klicken. Rechts öffnet sich der Aufgabenbereich.</li>
  <li>Wählen, ob die <strong>Markierung</strong> oder das <strong>gesamte Dokument</strong> geprüft werden soll. Ist nichts markiert, prüft das Add-in das ganze Dokument.</li>
  <li>Unter <strong>„Sprache des Textes“</strong> die Sprache wählen. Die Wahl wird im Dokument gespeichert.</li>
  <li><strong>Analysieren</strong> klicken.</li>
</ol>
<p>Die Oberfläche erscheint auf Deutsch, wenn Office auf Deutsch eingestellt ist, sonst auf Englisch.</p>

<h2 id="funktionen">Was das Add-in zeigt</h2>
<ul>
  <li><strong>Lesbarkeitsindizes</strong> mit Ampel (leicht / mittel / schwer) und Einordnung, je nach Sprache des Textes (siehe Tabelle).</li>
  <li><strong>Rohwerte</strong>: Sätze, Wörter, Silben, Zeichen, Ø Wörter pro Satz, Ø Silben pro Wort, Anteil langer Wörter, längster Satz.</li>
  <li><strong>Details</strong>: alle Formeln mit eingesetzten Werten.</li>
  <li><strong>Ursachen</strong>: die längsten Sätze und die häufigsten langen Wörter. Ein Klick markiert die Stelle im Dokument.</li>
  <li><strong>Stil-Hinweise</strong>: Nominalstil, Füllwörter, Passiv-Verdacht, je nach Sprache mit eigenen Wortlisten. Das sind einfache Heuristiken, keine Fehler.</li>
  <li><strong>Lange Sätze hervorheben</strong>: alle Sätze ab einer einstellbaren Wortzahl gelb markieren und die Markierungen wieder entfernen. Eigene Hervorhebungen bleiben unberührt.</li>
  <li><strong>Vorher-Nachher-Vergleich</strong>: ein Ergebnis als Ausgangswert merken und nach dem Überarbeiten vergleichen. Der Ausgangswert wird im Dokument gespeichert.</li>
  <li><strong>Export</strong> des Ergebnisses als Markdown oder Text in die Zwischenablage.</li>
  <li>Option <strong>„Überschriften und Listen ausschließen“</strong>.</li>
</ul>

<h2 id="obsidian">Auch für Obsidian</h2>
<p>Dieselbe Analyse gibt es als Plugin für <strong>Obsidian</strong> (Windows und macOS): Lesbarkeitsindizes, Rohwerte, Ursachen und Stil-Hinweise für eine Notiz oder einen markierten Abschnitt, in einer Seitenleiste. Download und Installationsanleitung: <a href="${obsidianHref}"><strong>Lesbarkeit für Obsidian</strong></a>.</p>

<h2 id="sprachen">Sprachen und Regeln</h2>
<p>Für jede Sprache gibt es eine eigene Seite mit Formeln, Zählregeln, Abkürzungen, allen Wortlisten der Stil-Hinweise und den Testtexten. Damit lässt sich nachvollziehen, wie das Add-in einen Text auswertet.</p>
${languageTable}

<h2 id="rechnung">Wie gerechnet wird</h2>
<ul>
  <li><strong>Wörter</strong> sind Buchstabenfolgen. Bindestrich-Wörter („E-Mail-Adresse“) zählen als ein Wort; Zahlen, URLs und E-Mail-Adressen zählen nicht.</li>
  <li><strong>Sätze</strong> enden an <code>.</code> <code>!</code> <code>?</code> <code>…</code> vor einem Großbuchstaben und an Absatzumbrüchen. Abkürzungen („z. B.“, „Dr.“) und Initialen („J. K. Rowling“) beenden keinen Satz.</li>
  <li><strong>Silben</strong> werden je Sprache nach eigenen Regeln gezählt.</li>
  <li>Unter 100 Wörtern weist das Add-in darauf hin, dass die Indizes wenig aussagekräftig sind.</li>
</ul>
<p>Alle Formeln stehen mit Quelle im Add-in selbst (Bereich „Details“) und auf den Sprachseiten. Formeln oder Grenzwerte, die noch nicht gegen die Originalquelle geprüft sind, kennzeichnet das Add-in als „vorläufig“.</p>

<h2 id="updates">Updates</h2>
<p>Neue Versionen erscheinen automatisch auf dieser Seite. Word lädt sie beim nächsten Öffnen des Add-ins, ohne dass man etwas tun muss. Nur wenn sich die Manifest-Datei selbst ändert, muss man sie neu herunterladen und einbinden.</p>
<p>Zeigt Word eine alte Version, hilft es, den Office-Cache zu leeren:</p>
<ul>
  <li><strong>Windows:</strong> Word schließen und den Inhalt von <code>%LOCALAPPDATA%\\Microsoft\\Office\\16.0\\Wef\\</code> löschen.</li>
  <li><strong>Mac:</strong> Word schließen und den Inhalt von <code>~/Library/Containers/com.microsoft.Word/Data/Library/Caches/</code> löschen.</li>
</ul>
`;
}

function en({ root, languageTable, obsidianHref, checkerHref }: StartParts): string {
  return `
<p>The add-in computes the readability of a text, for the whole document or only for the selection. It shows where sentences or words are noticeably long. Every figure can be traced back to its formula and raw values.</p>
<p><strong>Everything runs locally.</strong> The text never leaves your computer: no server, no AI services, no tracking. Only the add-in's program files are loaded from this site.</p>
<div class="note"><p>The indices measure only sentence and word length. A better value does not automatically mean a better text.</p></div>
<div class="note"><p><strong>An experiment:</strong> this add-in is a test meant to show what is possible with AI. The software has not been reviewed by humans. Use at your own risk.</p>
<p>The add-in reads the text and does not change it. Only when you explicitly click for it does it highlight long sentences in yellow (removable with “Remove highlights”) and select passages in the document. The chosen language and a saved baseline are stored in the document settings.</p></div>

<h2 id="in-the-browser">No installation: check in the browser</h2>
<p>If you just want to check a text quickly, you do not need Word: on a separate page you paste the text and get the same analysis as in the add-in. There too, everything runs in your browser and the text is not sent anywhere. Headings and lists from Word, Google Docs, Obsidian and web pages are kept when you paste; optionally they are left out of the analysis. A reading view shows the text with headings and lists and highlights long sentences in yellow, and a before/after comparison shows how a revision changes the figures.</p>
<div class="download"><a class="button" href="${checkerHref}">Check readability in the browser</a></div>

<h2 id="screenshots">What it looks like</h2>
<p>The screenshots show the German interface.</p>
<figure><img src="${root}screenshots/windows-einfacher-text.png" alt="Word on Windows with the Readability task pane: a selected fairy-tale text, Flesch 71.9 (easy), Wiener Sachtextformel 4.7, LIX 43.5" width="1011" height="880" loading="lazy" />
<figcaption>Word on Windows: a selected easy text (fairy tale). Flesch 71.9, traffic light easy.</figcaption></figure>
<figure><img src="${root}screenshots/windows-schwieriger-text.png" alt="Word on Windows with the Readability task pane: selected articles of the German Basic Law, Flesch 47.0 (hard), Wiener Sachtextformel 9.4, LIX 48.1" width="1013" height="878" loading="lazy" />
<figcaption>Word on Windows: a selected difficult text (German Basic Law, Art. 1–3). Flesch 47.0, traffic light hard.</figcaption></figure>
<figure><img src="${root}screenshots/web-ganzes-dokument.png" alt="Word on the web with the Readability task pane: entire document without headings and lists, 3 paragraphs excluded" width="1052" height="742" loading="lazy" />
<figcaption>Word on the web: the entire document, headings and lists excluded.</figcaption></figure>

${WORD_EXPLAINED.en()}
<h2 id="installation">Installation</h2>
<p>You need Word for Microsoft 365 (Windows or Mac) or Word on the web. Older versions such as Word 2016 without a subscription are not supported.</p>
<p>The add-in is installed with a <strong>manifest file</strong>. It tells Word where the add-in is located.</p>
<div class="download">
  <a class="button" href="${root}manifest.xml" download="manifest.xml">Download manifest.xml</a>
  <p>If the browser opens the file instead of saving it: right-click the link → “Save link as …”.</p>
</div>
<p>Then, depending on your version of Word:</p>
<nav class="pills" aria-label="Installation guides">
  <a href="#windows">Windows</a> <a href="#mac">Mac</a> <a href="#web">Word on the web</a> <a href="#organisation">Whole organization</a>
</nav>

<h3 id="windows">Word on Windows</h3>
<p>Word on Windows loads custom add-ins from a shared network folder. Such a folder can also serve a whole team.</p>
<ol>
  <li>Create a folder, put <code>manifest.xml</code> into it and share the folder (right-click → Properties → Sharing). Note the network path, e.g. <code>\\\\MY-PC\\Addins</code>.</li>
  <li>In Word: <strong>File → Options → Trust Center → Trust Center Settings → Trusted Add-in Catalogs</strong>.</li>
  <li>Enter the network path as <strong>Catalog Url</strong>, click <strong>Add catalog</strong>, tick <strong>Show in Menu</strong> and confirm with OK.</li>
  <li>Restart Word.</li>
  <li><strong>Home → Add-ins → More Add-ins → Shared Folder</strong> (in older versions <strong>Insert → My Add-ins → Shared Folder</strong>) → <strong>Readability</strong> → <strong>Add</strong>.</li>
</ol>

<h3 id="mac">Word on a Mac</h3>
<p>Word on a Mac loads custom add-ins from a folder named <code>wef</code> in its program folder:</p>
<p><code>~/Library/Containers/com.microsoft.Word/Data/Documents/wef</code></p>
<div class="note"><p>The folder <code>wef</code> usually does not exist yet. If you enter the full path including <code>wef</code> right away, you get an error. So first open the folder above it (the path without <code>/wef</code>) and create <code>wef</code> there. Word must have been started at least once; otherwise that folder is missing too.</p></div>
<p>The downloaded <code>manifest.xml</code> is usually in the <strong>Downloads</strong> folder. There are two ways:</p>

<h4>With the Finder</h4>
<ol>
  <li>In the Finder choose <strong>Go → Go to Folder …</strong> (or <kbd>⇧⌘G</kbd>), enter this path <em>without</em> <code>wef</code> and press Return:<br /><code>~/Library/Containers/com.microsoft.Word/Data/Documents</code></li>
  <li>If there is no folder <code>wef</code> in it: <strong>File → New Folder</strong> (<kbd>⇧⌘N</kbd>) and name it <code>wef</code> (lower case).</li>
  <li>Open the folder <code>wef</code> and copy <code>manifest.xml</code> into it: in a second Finder window select the file under <strong>Downloads</strong>, press <kbd>⌘C</kbd>, then <kbd>⌘V</kbd> in the folder <code>wef</code>.</li>
  <li>Quit Word completely (<kbd>⌘Q</kbd>) and start it again. The add-in is then under <strong>Home → Add-ins</strong> (or <strong>Insert → My Add-ins</strong>).</li>
</ol>

<h4>With the Terminal</h4>
<p>Open the Terminal: press <kbd>⌘</kbd> + Space, type “Terminal”, press Return. Then paste the commands one at a time and confirm each with Return:</p>
<pre><code>cd ~/Downloads
pwd
ls manifest.xml
mkdir -p ~/Library/Containers/com.microsoft.Word/Data/Documents/wef
cp manifest.xml ~/Library/Containers/com.microsoft.Word/Data/Documents/wef/
open ~/Library/Containers/com.microsoft.Word/Data/Documents/wef</code></pre>
<ul>
  <li><code>cd ~/Downloads</code> changes to the Downloads folder, where the browser usually saves files.</li>
  <li><code>pwd</code> shows which folder you are in (e.g. <code>/Users/name/Downloads</code>).</li>
  <li><code>ls manifest.xml</code> checks that the file is there. If it says “No such file or directory”, the file is somewhere else or has a different name. <code>open .</code> opens the current folder in the Finder, where you can see the name. If the file is called e.g. <code>manifest (1).xml</code>, use <code>cp "manifest (1).xml" ~/Library/Containers/com.microsoft.Word/Data/Documents/wef/manifest.xml</code> in the next step.</li>
  <li><code>mkdir -p …</code> creates the folder <code>wef</code>; if it already exists, nothing happens.</li>
  <li><code>cp …</code> copies the file into it.</li>
  <li><code>open …</code> shows the folder <code>wef</code> in the Finder; <code>manifest.xml</code> should now be there.</li>
</ul>
<p>If macOS asks whether the Terminal may access the Downloads folder or data from other apps, click <strong>Allow</strong>. Then quit Word completely (<kbd>⌘Q</kbd>) and start it again.</p>

<h3 id="web">Word on the web</h3>
<ol>
  <li>Open a document.</li>
  <li><strong>Home → Add-ins → More Add-ins</strong> (depending on the version also <strong>Insert → Add-ins</strong>).</li>
  <li><strong>My Add-ins → Upload My Add-in</strong> and choose <code>manifest.xml</code>.</li>
</ol>

<h3 id="organisation">For a whole organization</h3>
<p>Microsoft 365 administrators can deploy the add-in centrally: Microsoft 365 admin center → <strong>Settings → Integrated apps → Upload custom apps</strong> and select <code>manifest.xml</code>.</p>

<h2 id="getting-started">Getting started</h2>
<ol>
  <li>On the <strong>Home</strong> tab click <strong>“Check readability”</strong>. The task pane opens on the right.</li>
  <li>Choose whether to check the <strong>selection</strong> or the <strong>entire document</strong>. If nothing is selected, the add-in checks the whole document.</li>
  <li>Under <strong>“Text language”</strong> choose the language. The choice is saved in the document.</li>
  <li>Click <strong>Analyze</strong>.</li>
</ol>
<p>The interface appears in German if Office is set to German, otherwise in English.</p>

<h2 id="features">What the add-in shows</h2>
<ul>
  <li><strong>Readability indices</strong> with a traffic light (easy / medium / hard) and a rating, depending on the language of the text (see table).</li>
  <li><strong>Raw values</strong>: sentences, words, syllables, characters, avg. words per sentence, avg. syllables per word, share of long words, longest sentence.</li>
  <li><strong>Details</strong>: all formulas with the values filled in.</li>
  <li><strong>Causes</strong>: the longest sentences and the most frequent long words. A click selects the passage in the document.</li>
  <li><strong>Style hints</strong>: nominal style, filler words, possible passive, with word lists for each language. These are simple heuristics, not errors.</li>
  <li><strong>Highlight long sentences</strong>: mark all sentences from an adjustable word count in yellow and remove the marks again. Your own highlighting stays untouched.</li>
  <li><strong>Before/after comparison</strong>: keep a result as a baseline and compare after revising. The baseline is saved in the document.</li>
  <li><strong>Export</strong> of the result as Markdown or text to the clipboard.</li>
  <li>Option <strong>“Exclude headings and lists”</strong>.</li>
</ul>

<h2 id="obsidian">Also for Obsidian</h2>
<p>The same analysis is available as a plugin for <strong>Obsidian</strong> (Windows and macOS): readability indices, raw values, causes and style hints for a note or a selected passage, in a sidebar. Download and installation guide: <a href="${obsidianHref}"><strong>Lesbarkeit for Obsidian</strong></a>.</p>

<h2 id="languages">Languages and rules</h2>
<p>Each language has its own page with formulas, counting rules, abbreviations, all word lists of the style hints and the test texts. This makes it possible to follow how the add-in evaluates a text.</p>
${languageTable}

<h2 id="calculation">How it is calculated</h2>
<ul>
  <li><strong>Words</strong> are sequences of letters. Hyphenated words (“e-mail address”) count as one word; numbers, URLs and e-mail addresses do not count.</li>
  <li><strong>Sentences</strong> end at <code>.</code> <code>!</code> <code>?</code> <code>…</code> before a capital letter and at paragraph breaks. Abbreviations (“e.g.”, “Dr.”) and initials (“J. K. Rowling”) do not end a sentence.</li>
  <li><strong>Syllables</strong> are counted with rules for each language.</li>
  <li>Below 100 words the add-in notes that the indices are not very meaningful.</li>
</ul>
<p>All formulas are shown with their source in the add-in itself (“Details” section) and on the language pages. Formulas or thresholds that have not yet been checked against the original source are marked “preliminary”.</p>

<h2 id="updates">Updates</h2>
<p>New versions appear on this site automatically. Word loads them the next time the add-in is opened, without any action on your part. Only if the manifest file itself changes do you need to download and install it again.</p>
<p>If Word shows an old version, clearing the Office cache helps:</p>
<ul>
  <li><strong>Windows:</strong> close Word and delete the contents of <code>%LOCALAPPDATA%\\Microsoft\\Office\\16.0\\Wef\\</code>.</li>
  <li><strong>Mac:</strong> close Word and delete the contents of <code>~/Library/Containers/com.microsoft.Word/Data/Library/Caches/</code>.</li>
</ul>
`;
}

export const START_BODY: Record<UiLanguage, (parts: StartParts) => string> = { de, en };
