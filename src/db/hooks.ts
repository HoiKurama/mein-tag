import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db, standardEinstellungen } from './db'
import type { Einstellungen } from './types'
import type { TagesDaten } from '../logic/zeitleiste'
import type { Bereich } from '../config/bereiche'

export function useEinstellungen(): Einstellungen | undefined {
  return useLiveQuery(() => db.einstellungen.get('app'))
}

export async function speichereEinstellungen(teil: Partial<Einstellungen>) {
  const alt = (await db.einstellungen.get('app')) ?? standardEinstellungen()
  await db.einstellungen.put({ ...alt, ...teil, id: 'app' })
}

/** Alle Daten, die für Zeitleiste und Schlafrechner gebraucht werden. Lädt live nach. */
export function useTagesDaten(): TagesDaten | undefined {
  return useLiveQuery(async () => {
    const [einstellungen, kurse, stundenplan, aenderungen, termine] = await Promise.all([
      db.einstellungen.get('app'),
      db.kurse.toArray(),
      db.stundenplan.toArray(),
      db.aenderungen.toArray(),
      db.termine.toArray(),
    ])
    if (!einstellungen) return undefined
    return { einstellungen, kurse, stundenplan, aenderungen, termine }
  })
}

/** Aktuelle Zeit, aktualisiert sich alle 20 Sekunden und beim Zurückkehren in die App. */
export function useJetzt(intervallMs = 20000): Date {
  const [jetzt, setJetzt] = useState(() => new Date())
  useEffect(() => {
    const tick = () => setJetzt(new Date())
    const id = window.setInterval(tick, intervallMs)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [intervallMs])
  return jetzt
}

export function bereichFarbe(b: Bereich | null): string {
  return b ? `var(--c-${b})` : 'var(--tinte-2)'
}
