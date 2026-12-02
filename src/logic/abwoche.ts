import type { Woche } from '../db/types'
import { montagDerWoche, tageZwischen, vonISO } from './zeit'

/**
 * Welche Woche (A oder B) ist an einem Datum?
 * Grundlage ist ein Montag, von dem bekannt ist, welche Woche war. Danach wechselt es jede Woche.
 * Ferien kennt die App nicht. Stimmt es nach den Ferien nicht mehr, stellt man unter
 * „Mehr“ einmal „Diese Woche ist A/B“ ein.
 */
export function abWoche(datum: Date, referenz: { montag: string; woche: Woche }): Woche {
  const wochen = Math.round(tageZwischen(vonISO(referenz.montag), montagDerWoche(datum)) / 7)
  const gerade = ((wochen % 2) + 2) % 2 === 0
  if (gerade) return referenz.woche
  return referenz.woche === 'A' ? 'B' : 'A'
}
