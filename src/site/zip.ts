/*
 * Kleine ZIP-Erzeugung für den Download des Obsidian-Plugins (ohne zusätzliche Abhängigkeit).
 * Deflate und CRC-32 kommen aus node:zlib. Format: PKWARE APPNOTE, lokale Einträge,
 * zentrales Verzeichnis, Endsatz; Dateinamen in UTF-8 (Bit 11).
 */

import { Buffer } from "buffer";
import { crc32, deflateRawSync } from "zlib";

export interface ZipEntry {
  /** Pfad im Archiv mit „/“ (z. B. „lesbarkeit/main.js“). */
  name: string;
  data: Buffer;
}

/** Feste Zeit 1.1.2020 00:00, damit gleiche Eingaben gleiche Archive ergeben. */
const DOS_TIME = 0;
const DOS_DATE = ((2020 - 1980) << 9) | (1 << 5) | 1;

export function makeZip(entries: readonly ZipEntry[]): Buffer {
  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const compressed = deflateRawSync(entry.data, { level: 9 });
    const crc = crc32(entry.data);

    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4); // benötigte Version 2.0
    header.writeUInt16LE(0x0800, 6); // UTF-8-Namen
    header.writeUInt16LE(8, 8); // Deflate
    header.writeUInt16LE(DOS_TIME, 10);
    header.writeUInt16LE(DOS_DATE, 12);
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(entry.data.length, 22);
    header.writeUInt16LE(name.length, 26);
    header.writeUInt16LE(0, 28);
    local.push(header, name, compressed);

    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE(20, 4); // erstellt mit Version 2.0
    dir.writeUInt16LE(20, 6);
    dir.writeUInt16LE(0x0800, 8);
    dir.writeUInt16LE(8, 10);
    dir.writeUInt16LE(DOS_TIME, 12);
    dir.writeUInt16LE(DOS_DATE, 14);
    dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(compressed.length, 20);
    dir.writeUInt32LE(entry.data.length, 24);
    dir.writeUInt16LE(name.length, 28);
    // Extra-Feld, Kommentar, Datenträger, interne/externe Attribute: 0
    dir.writeUInt32LE(offset, 42);
    central.push(dir, name);

    offset += header.length + name.length + compressed.length;
  }
  const centralSize = central.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}
