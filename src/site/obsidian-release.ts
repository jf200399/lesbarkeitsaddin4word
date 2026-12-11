/*
 * Liest das Obsidian-Plugin aus obsidian/ (main.js, manifest.json, styles.css) für den Download
 * auf GitHub Pages: Version aus manifest.json, Dateien einzeln und als ZIP mit dem Ordner
 * „lesbarkeit“.
 */

import { Buffer } from "buffer";
import { readFileSync } from "fs";
import { join, resolve } from "path";
import { OBSIDIAN_FILES, OBSIDIAN_PLUGIN_ID } from "./obsidian";
import type { ObsidianRelease } from "./pages";
import { makeZip } from "./zip";

export interface ObsidianBundle {
  release: ObsidianRelease;
  /** Dateien zum Ablegen unter obsidian/ in der Ausgabe (Pfad relativ zur Wurzel der Seite). */
  files: { path: string; data: Buffer }[];
}

/** `dir`: Ordner mit den Plugin-Dateien (Standard: obsidian/ relativ zum aktuellen Verzeichnis). */
export function readObsidianBundle(dir = "obsidian"): ObsidianBundle {
  const base = resolve(dir);
  const manifest = JSON.parse(readFileSync(join(base, "manifest.json"), "utf8")) as {
    id: string;
    version: string;
    minAppVersion: string;
  };
  if (manifest.id !== OBSIDIAN_PLUGIN_ID) {
    throw new Error(`Plugin-ID „${manifest.id}“ statt „${OBSIDIAN_PLUGIN_ID}“ in ${base}`);
  }
  const plugin = OBSIDIAN_FILES.map((name) => ({ name, data: readFileSync(join(base, name)) }));
  const zipName = `${OBSIDIAN_PLUGIN_ID}-obsidian-${manifest.version}.zip`;
  const zip = makeZip(
    plugin.map((f) => ({ name: `${OBSIDIAN_PLUGIN_ID}/${f.name}`, data: f.data }))
  );
  return {
    release: { version: manifest.version, minAppVersion: manifest.minAppVersion, zipName },
    files: [
      ...plugin.map((f) => ({ path: `obsidian/${OBSIDIAN_PLUGIN_ID}/${f.name}`, data: f.data })),
      { path: `obsidian/${zipName}`, data: zip },
    ],
  };
}
