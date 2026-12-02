// JSON-Backup: alles exportieren und wieder einlesen (auch zum Übertragen zwischen Handy und PC).

import { TABELLEN, type MeinTagDB, type TabellenName } from './db'

export const BACKUP_APP = 'mein-tag'
export const BACKUP_VERSION = 1

export interface Backup {
  app: typeof BACKUP_APP
  version: number
  exportiertAm: string
  daten: Partial<Record<TabellenName, unknown[]>>
}

export async function exportiere(db: MeinTagDB, jetzt = new Date()): Promise<Backup> {
  const daten: Backup['daten'] = {}
  for (const t of TABELLEN) {
    daten[t] = await db.table(t).toArray()
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportiertAm: jetzt.toISOString(), daten }
}

export class BackupFehler extends Error {}

/** Prüft eine eingelesene Datei und gibt eine verständliche Fehlermeldung, wenn etwas nicht passt. */
export function pruefeBackup(roh: unknown): Backup {
  if (typeof roh !== 'object' || roh === null) throw new BackupFehler('Die Datei enthält kein gültiges Backup.')
  const b = roh as Partial<Backup>
  if (b.app !== BACKUP_APP) throw new BackupFehler('Die Datei ist kein Backup von „Mein Tag“.')
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) {
    throw new BackupFehler('Das Backup stammt aus einer neueren Version der App. Lade die App neu und versuche es nochmal.')
  }
  if (typeof b.daten !== 'object' || b.daten === null) throw new BackupFehler('Im Backup fehlen die Daten.')
  for (const [name, zeilen] of Object.entries(b.daten)) {
    if (!(TABELLEN as readonly string[]).includes(name)) {
      throw new BackupFehler(`Unbekannter Bereich „${name}“ im Backup.`)
    }
    if (!Array.isArray(zeilen)) throw new BackupFehler(`Der Bereich „${name}“ ist beschädigt.`)
    for (const z of zeilen) {
      if (typeof z !== 'object' || z === null || typeof (z as { id?: unknown }).id !== 'string') {
        throw new BackupFehler(`Ein Eintrag in „${name}“ hat keine gültige Kennung.`)
      }
    }
  }
  return b as Backup
}

/** Ersetzt alle Daten durch das Backup. Bereiche, die im Backup fehlen, bleiben unverändert. */
export async function importiere(db: MeinTagDB, roh: unknown): Promise<number> {
  const backup = pruefeBackup(roh)
  let anzahl = 0
  const namen = Object.keys(backup.daten) as TabellenName[]
  await db.transaction('rw', namen.map((n) => db.table(n)), async () => {
    for (const n of namen) {
      const zeilen = backup.daten[n] ?? []
      await db.table(n).clear()
      await db.table(n).bulkAdd(zeilen)
      anzahl += zeilen.length
    }
  })
  return anzahl
}

export async function loescheAlles(db: MeinTagDB): Promise<void> {
  await db.transaction('rw', TABELLEN.map((n) => db.table(n)), async () => {
    for (const n of TABELLEN) await db.table(n).clear()
  })
}
