// Serie (Streak): an wie vielen Tagen in Folge wurde etwas gemacht?
import { plusTage, toISO } from './zeit'

/**
 * Zählt Tage in Folge bis heute. Ist heute noch nichts eingetragen, zählt die Serie bis gestern
 * weiter (sie reißt erst, wenn auch heute nichts kommt).
 */
export function serie(daten: string[], heute: Date): { tage: number; heuteErledigt: boolean } {
  const set = new Set(daten)
  const heuteErledigt = set.has(toISO(heute))
  let tag = heuteErledigt ? heute : plusTage(heute, -1)
  let tage = 0
  while (set.has(toISO(tag))) {
    tage++
    tag = plusTage(tag, -1)
  }
  return { tage, heuteErledigt }
}
