/*
 * Abschnitte „Was ist ein Word-Add-in?“ (Startseite) und „Was ist ein Obsidian-Plugin?“
 * (Seite zum Plugin): wie solche Erweiterungen funktionieren, Potenzial und mögliche Gefahren,
 * was dieses Add-in bzw. Plugin konkret tut, Links zur offiziellen Dokumentation.
 * Vertrauenswürdiges HTML. Bei Änderungen auch README.md (und obsidian/README.md) nachziehen.
 */

import type { UiLanguage } from "../analysis/languages/types";
import { docLinks, REPO_URL } from "./content";

function a(href: string, text: string): string {
  return `<a href="${href}">${text}</a>`;
}

const WORD: Record<UiLanguage, () => string> = {
  de: () => {
    const d = docLinks("de");
    return `
<h2 id="was-ist-ein-add-in">Was ist ein Word-Add-in?</h2>
<p>Ein Office-Add-in ist eine kleine Webanwendung aus HTML, CSS und JavaScript, die Word neben dem Dokument in einem Aufgabenbereich anzeigt. Im Grunde ist es eine Webseite in einer Seitenleiste, die über eine Programmierschnittstelle mit dem Dokument sprechen darf.</p>

<h3>So funktioniert es</h3>
<ul>
  <li><strong>Die Manifest-Datei ist nur eine Beschreibung.</strong> Sie nennt Name, Symbol, die Schaltfläche im Menüband, die benötigten Rechte und vor allem die Internetadresse, unter der das Programm liegt. Das Programm selbst steckt nicht darin.</li>
  <li><strong>Das Programm liegt auf einem Webserver,</strong> bei diesem Add-in auf GitHub Pages (<code>jf200399.github.io</code>). Word lädt es bei jedem Öffnen des Aufgabenbereichs von dort. Deshalb kommen Updates von selbst, und deshalb braucht das Öffnen eine Internetverbindung.</li>
  <li><strong>Word zeigt es in einem eingebetteten Browser an:</strong> unter Windows Microsoft Edge, auf dem Mac Safari (WebKit), in Word im Web ein abgeschotteter Rahmen (iframe) im eigenen Browser. Das Add-in läuft dort in einer Sandbox, getrennt von Word und vom übrigen Rechner.</li>
  <li><strong>Auf das Dokument greift es nur über Office.js zu,</strong> die Programmierschnittstelle von Microsoft, und nur mit den Rechten aus dem Manifest. Dieses Add-in fordert <code>ReadWriteDocument</code>: Es darf das geöffnete Dokument lesen und ändern. Auf andere Dateien oder Programme hat es keinen Zugriff.</li>
  <li><strong>Office.js selbst</strong> lädt jedes Add-in von Microsoft (<code>appsforoffice.microsoft.com</code>).</li>
</ul>

<h3>Potenzial</h3>
<p>Add-ins erweitern Word mit gewöhnlicher Webtechnik, ohne Installation auf dem Rechner und ohne Administratorrechte. Dieselbe Manifest-Datei funktioniert unter Windows, auf dem Mac und in Word im Web, und sie lässt sich in einem Team oder einer ganzen Organisation verteilen. Ein Add-in kann Texte prüfen, Inhalte einfügen, Dokumente umformatieren oder Daten aus anderen Diensten holen.</p>

<h3>Mögliche Gefahren</h3>
<ul>
  <li><strong>Das Add-in sieht den Text.</strong> Wer ein Add-in mit Leserecht öffnet, gibt ihm den Inhalt des Dokuments. Wie jede Webseite kann ein Add-in grundsätzlich Daten ins Internet schicken. Ob es das tut, entscheidet allein sein Programmcode.</li>
  <li><strong>Der Code kann sich ändern.</strong> Weil Word das Programm bei jedem Öffnen vom Server lädt, kann der Betreiber des Servers es jederzeit austauschen, ohne dass man es bemerkt. Man vertraut also dem Betreiber, nicht einer einmal geprüften Version.</li>
  <li><strong>Niemand hat es geprüft.</strong> Add-ins aus dem offiziellen Add-in-Store von Microsoft prüft Microsoft vor der Aufnahme. Ein Add-in, das man selbst über eine Manifest-Datei einbindet, wie dieses, prüft niemand.</li>
  <li><strong>Schreibrecht.</strong> Ein Add-in mit Schreibrecht kann das Dokument verändern, auch durch einen Programmfehler. Rückgängig machen und Sicherungskopien helfen.</li>
</ul>

<h3>Was dieses Add-in tut</h3>
<ul>
  <li>Es rechnet nur im Aufgabenbereich auf dem eigenen Rechner. Der Text wird nicht verschickt; das Programm baut keine Verbindungen zu anderen Servern auf. Nachprüfen lässt sich das im ${a(REPO_URL, "Quellcode")}.</li>
  <li>Beim Laden sehen GitHub (Programmdateien) und Microsoft (Office.js) die Internetadresse des Rechners, wie bei jedem Webseitenaufruf. Den Text sehen sie nicht.</li>
  <li>Das Schreibrecht braucht es nur für die Hervorhebung langer Sätze, für das Auswählen von Fundstellen und zum Speichern von Sprache und Ausgangswert in den Dokumenteinstellungen. Den Wortlaut ändert es nicht.</li>
</ul>

<h3>Weiterlesen</h3>
<ul>
  <li>${a(d.officeOverview, "Übersicht über Office-Add-Ins")} (Microsoft Learn)</li>
  <li>${a(d.officeSecurity, "Datenschutz und Sicherheit für Office-Add-Ins")}</li>
  <li>${a(d.officeRuntimes, "Laufzeiten in Office-Add-Ins")} (in welchem Browser ein Add-in läuft)</li>
  <li>${a(d.officePermissions, "Berechtigungen für die API-Nutzung anfordern")}</li>
  <li>Selbst eines bauen: ${a(d.wordQuickstart, "Schnellstart: erstes Word-Add-in")} und ${a(d.wordTutorial, "Tutorial: Word-Aufgabenbereich-Add-in erstellen")}. Auch dieses Add-in ist so entstanden (Yeoman-Generator, TypeScript).</li>
</ul>
`;
  },
  en: () => {
    const d = docLinks("en");
    return `
<h2 id="what-is-an-add-in">What is a Word add-in?</h2>
<p>An Office add-in is a small web application made of HTML, CSS and JavaScript that Word shows in a task pane next to the document. Essentially it is a web page in a sidebar that may talk to the document through a programming interface.</p>

<h3>How it works</h3>
<ul>
  <li><strong>The manifest file is only a description.</strong> It states the name, icon, the button in the ribbon, the permissions needed and, above all, the web address where the program is located. The program itself is not in it.</li>
  <li><strong>The program lives on a web server,</strong> for this add-in on GitHub Pages (<code>jf200399.github.io</code>). Word loads it from there every time the task pane opens. That is why updates arrive by themselves, and why opening it needs an internet connection.</li>
  <li><strong>Word shows it in an embedded browser:</strong> Microsoft Edge on Windows, Safari (WebKit) on a Mac, and a sandboxed frame (iframe) in your own browser in Word on the web. The add-in runs there in a sandbox, separated from Word and from the rest of the computer.</li>
  <li><strong>It accesses the document only through Office.js,</strong> Microsoft's programming interface, and only with the permissions from the manifest. This add-in requests <code>ReadWriteDocument</code>: it may read and change the open document. It has no access to other files or programs.</li>
  <li><strong>Office.js itself</strong> is loaded by every add-in from Microsoft (<code>appsforoffice.microsoft.com</code>).</li>
</ul>

<h3>Potential</h3>
<p>Add-ins extend Word with ordinary web technology, without installing anything on the computer and without administrator rights. The same manifest file works on Windows, on a Mac and in Word on the web, and it can be distributed to a team or a whole organization. An add-in can check text, insert content, reformat documents or fetch data from other services.</p>

<h3>Possible risks</h3>
<ul>
  <li><strong>The add-in sees the text.</strong> Opening an add-in with read permission gives it the content of the document. Like any web page, an add-in can in principle send data to the internet. Whether it does is decided by its program code alone.</li>
  <li><strong>The code can change.</strong> Because Word loads the program from the server every time, whoever runs the server can replace it at any time without you noticing. You are trusting the operator, not a version that was checked once.</li>
  <li><strong>Nobody has reviewed it.</strong> Microsoft checks add-ins from its official add-in store before listing them. An add-in you install yourself with a manifest file, like this one, is checked by no one.</li>
  <li><strong>Write permission.</strong> An add-in with write permission can change the document, including through a bug. Undo and backups help.</li>
</ul>

<h3>What this add-in does</h3>
<ul>
  <li>It computes only in the task pane on your own computer. The text is not sent anywhere; the program opens no connections to other servers. You can verify this in the ${a(REPO_URL, "source code")}.</li>
  <li>When the add-in loads, GitHub (program files) and Microsoft (Office.js) see the computer's internet address, as with any web page. They do not see the text.</li>
  <li>It needs write permission only to highlight long sentences, to select passages, and to store the language and baseline in the document settings. It does not change the wording.</li>
</ul>

<h3>Further reading</h3>
<ul>
  <li>${a(d.officeOverview, "Office Add-ins platform overview")} (Microsoft Learn)</li>
  <li>${a(d.officeSecurity, "Privacy and security for Office Add-ins")}</li>
  <li>${a(d.officeRuntimes, "Runtimes in Office Add-ins")} (which browser an add-in runs in)</li>
  <li>${a(d.officePermissions, "Requesting permissions for API use")}</li>
  <li>Build one yourself: ${a(d.wordQuickstart, "Quick start: your first Word add-in")} and ${a(d.wordTutorial, "Tutorial: create a Word task pane add-in")}. This add-in was created the same way (Yeoman generator, TypeScript).</li>
</ul>
`;
  },
};

const OBSIDIAN: Record<UiLanguage, () => string> = {
  de: () => {
    const d = docLinks("de");
    return `
<h2 id="was-ist-ein-plugin">Was ist ein Obsidian-Plugin?</h2>
<p>Ein Obsidian-Plugin ist ein JavaScript-Programm (<code>main.js</code>) mit einer Beschreibung (<code>manifest.json</code>) und meist einer Datei für das Aussehen (<code>styles.css</code>). Obsidian lädt es beim Start aus dem Ordner <code>.obsidian/plugins</code> des Tresors und führt es aus.</p>

<h3>So funktioniert es</h3>
<ul>
  <li><strong>Alles liegt auf dem eigenen Rechner.</strong> Anders als ein Word-Add-in lädt ein Plugin sein Programm nicht von einem Server. Es funktioniert ohne Internet und ändert sich nur, wenn man selbst neue Dateien einspielt. Auch Plugins aus dem Community-Verzeichnis aktualisieren sich aus Sicherheitsgründen nicht automatisch.</li>
  <li><strong>Keine Sandbox.</strong> Obsidian ist eine Desktop-Anwendung auf Basis von Electron. Ein Plugin läuft mit denselben Rechten wie Obsidian selbst: Es kann alle Notizen im Tresor lesen und ändern, auf Dateien des Rechners zugreifen, Verbindungen ins Internet aufbauen und zusätzliche Programme installieren. Obsidian kann Plugins nicht zuverlässig auf bestimmte Rechte beschränken.</li>
  <li><strong>Deshalb startet Obsidian im eingeschränkten Modus.</strong> Plugins von Dritten werden erst ausgeführt, wenn man „Community-Plugins aktivieren“ wählt. Der Hinweis, den Obsidian dabei zeigt, ist ernst gemeint.</li>
  <li><strong>Plugins nutzen die Programmierschnittstelle von Obsidian:</strong> Notizen lesen, den Editor steuern, Seitenleisten, Befehle und Einstellungen anlegen.</li>
</ul>

<h3>Potenzial</h3>
<p>Plugins machen Obsidian fast beliebig erweiterbar, von kleinen Hilfen bis zu ganzen Arbeitsabläufen. Weil Notizen einfache Textdateien auf dem eigenen Rechner sind, können Plugins sie direkt auswerten, ohne Cloud und ohne Konto.</p>

<h3>Mögliche Gefahren</h3>
<ul>
  <li><strong>Volle Rechte.</strong> Ein fehlerhaftes oder bösartiges Plugin kann Notizen verändern oder löschen, Dateien lesen und Daten ins Internet schicken. Sicherungskopien des Tresors sind deshalb sinnvoll.</li>
  <li><strong>Prüfung nur im Verzeichnis.</strong> Plugins im offiziellen Community-Verzeichnis prüft Obsidian automatisch auf Sicherheitslücken und Schadcode, beliebte Plugins auch von Hand. Dieses Plugin steht nicht im Verzeichnis: Man installiert es von Hand, und Obsidian prüft es nicht.</li>
  <li><strong>Man vertraut dem Autor.</strong> Wer ein Plugin einschaltet, vertraut dem, der es geschrieben hat, und der Quelle, aus der die Dateien stammen.</li>
</ul>

<h3>Was dieses Plugin tut</h3>
<ul>
  <li>Es rechnet nur auf dem eigenen Rechner. Die Datei <code>main.js</code> enthält keine Aufrufe ins Internet und keine Internetadressen.</li>
  <li>Es ändert keine Notizen. Die Hervorhebung langer Sätze ist nur eine Anzeige im Editor.</li>
  <li>Es schreibt nur seine eigenen Einstellungen und die je Notiz gewählte Sprache in die Datei <code>data.json</code> im Plugin-Ordner.</li>
</ul>

<h3>Weiterlesen</h3>
<ul>
  <li>${a(d.obsidianPluginSecurity, "Plugin-Sicherheit")} (Obsidian-Hilfe)</li>
  <li>${a(d.obsidianCommunityPlugins, "Community plugins")} (Obsidian-Hilfe, englisch)</li>
  <li>${a(d.obsidianDevDocs, "Obsidian Developer Documentation")} (offizielle Entwicklerdokumentation, englisch)</li>
  <li>Selbst eines bauen: ${a(d.obsidianTutorial, "Build a plugin")}, Schritt-für-Schritt-Anleitung mit dem Beispiel-Plugin (englisch)</li>
</ul>
`;
  },
  en: () => {
    const d = docLinks("en");
    return `
<h2 id="what-is-a-plugin">What is an Obsidian plugin?</h2>
<p>An Obsidian plugin is a JavaScript program (<code>main.js</code>) with a description (<code>manifest.json</code>) and usually a file for its look (<code>styles.css</code>). Obsidian loads it from the vault's <code>.obsidian/plugins</code> folder at startup and runs it.</p>

<h3>How it works</h3>
<ul>
  <li><strong>Everything is on your own computer.</strong> Unlike a Word add-in, a plugin does not load its program from a server. It works offline and changes only when you install new files yourself. Even plugins from the community directory do not update automatically, for security reasons.</li>
  <li><strong>No sandbox.</strong> Obsidian is a desktop application built on Electron. A plugin runs with the same rights as Obsidian itself: it can read and change all notes in the vault, access files on the computer, connect to the internet and install additional programs. Obsidian cannot reliably restrict plugins to specific permissions.</li>
  <li><strong>That is why Obsidian starts in restricted mode.</strong> Third-party plugins only run once you choose “Turn on community plugins”. The warning Obsidian shows at that point is meant seriously.</li>
  <li><strong>Plugins use Obsidian's programming interface:</strong> reading notes, controlling the editor, adding sidebars, commands and settings.</li>
</ul>

<h3>Potential</h3>
<p>Plugins make Obsidian extensible in almost any direction, from small helpers to whole workflows. Because notes are plain text files on your own computer, plugins can analyze them directly, without a cloud service or an account.</p>

<h3>Possible risks</h3>
<ul>
  <li><strong>Full rights.</strong> A buggy or malicious plugin can change or delete notes, read files and send data to the internet. Backups of the vault are therefore a good idea.</li>
  <li><strong>Review only in the directory.</strong> Obsidian automatically scans plugins in the official community directory for vulnerabilities and malware, and reviews popular plugins by hand. This plugin is not in the directory: you install it by hand, and Obsidian does not check it.</li>
  <li><strong>You trust the author.</strong> Turning on a plugin means trusting whoever wrote it and the source the files come from.</li>
</ul>

<h3>What this plugin does</h3>
<ul>
  <li>It computes only on your own computer. The file <code>main.js</code> contains no internet calls and no web addresses.</li>
  <li>It does not change notes. Highlighting long sentences is only a display in the editor.</li>
  <li>It writes only its own settings and the language chosen for each note to the file <code>data.json</code> in the plugin folder.</li>
</ul>

<h3>Further reading</h3>
<ul>
  <li>${a(d.obsidianPluginSecurity, "Plugin security")} (Obsidian Help)</li>
  <li>${a(d.obsidianCommunityPlugins, "Community plugins")} (Obsidian Help)</li>
  <li>${a(d.obsidianDevDocs, "Obsidian Developer Documentation")} (official)</li>
  <li>Build one yourself: ${a(d.obsidianTutorial, "Build a plugin")}, a step-by-step tutorial with the sample plugin</li>
</ul>
`;
  },
};

export const WORD_EXPLAINED = WORD;
export const OBSIDIAN_EXPLAINED = OBSIDIAN;
