/*
 * Fließtext der Startseite (Nutzerteil der README) in beiden Sprachen, als vertrauenswürdiges HTML.
 * Die Sprachtabelle erzeugt pages.ts aus den Profilen. `root` führt zur Wurzel der Seite
 * (Manifest, Icons). Bei Änderungen an Funktionen oder Installation auch README.md nachziehen.
 */

import type { UiLanguage } from "../analysis/languages/types";

export interface StartParts {
  root: string;
  languageTable: string;
}

function de({ root, languageTable }: StartParts): string {
  return `
<p>Das Add-in berechnet die Lesbarkeit eines Textes, für das ganze Dokument oder nur für die Markierung. Es zeigt, wo Sätze oder Wörter auffällig lang sind. Jede Kennzahl ist mit Formel und Rohwerten nachvollziehbar.</p>
<p><strong>Alles läuft lokal.</strong> Der Text verlässt den Rechner nicht: kein Server, keine KI-Dienste, kein Tracking. Von dieser Seite werden nur die Programmdateien des Add-ins geladen.</p>
<div class="note"><p>Die Indizes messen nur Satz- und Wortlänge. Ein besserer Wert bedeutet nicht automatisch einen besseren Text.</p></div>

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
<ol>
  <li>Im Finder <strong>Gehe zu → Gehe zum Ordner …</strong> wählen und <code>~/Library/Containers/com.microsoft.Word/Data/Documents/wef</code> öffnen. Gibt es den Ordner <code>wef</code> nicht, ihn anlegen.</li>
  <li><code>manifest.xml</code> hineinkopieren.</li>
  <li>Word neu starten. Das Add-in steht dann unter <strong>Start → Add-Ins</strong> (bzw. <strong>Einfügen → Meine Add-Ins</strong>).</li>
</ol>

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

function en({ root, languageTable }: StartParts): string {
  return `
<p>The add-in computes the readability of a text, for the whole document or only for the selection. It shows where sentences or words are noticeably long. Every figure can be traced back to its formula and raw values.</p>
<p><strong>Everything runs locally.</strong> The text never leaves your computer: no server, no AI services, no tracking. Only the add-in's program files are loaded from this site.</p>
<div class="note"><p>The indices measure only sentence and word length. A better value does not automatically mean a better text.</p></div>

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
<ol>
  <li>In the Finder choose <strong>Go → Go to Folder …</strong> and open <code>~/Library/Containers/com.microsoft.Word/Data/Documents/wef</code>. If the folder <code>wef</code> does not exist, create it.</li>
  <li>Copy <code>manifest.xml</code> into it.</li>
  <li>Restart Word. The add-in is then under <strong>Home → Add-ins</strong> (or <strong>Insert → My Add-ins</strong>).</li>
</ol>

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
