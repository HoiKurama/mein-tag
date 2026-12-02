// Lernplan-Generator: verteilt Lernblöcke rückwärts vom Klausurtermin auf freie Zeitfenster.
import { type Intervall } from './konflikte'
import { hhmm, plusTage, tageZwischen, toISO } from './zeit'

/** Freie Zeitfenster innerhalb [von, bis], wenn `belegt` abgezogen wird (mit Puffer um jede Belegung). */
export function freieFenster(von: number, bis: number, belegt: Intervall[], puffer = 0): Intervall[] {
  const besetzt = belegt
    .map((b) => ({ start: b.start - puffer, ende: b.ende + puffer }))
    .filter((b) => b.ende > von && b.start < bis)
    .sort((a, b) => a.start - b.start)
  const frei: Intervall[] = []
  let cursor = von
  for (const b of besetzt) {
    if (b.start > cursor) frei.push({ start: cursor, ende: Math.min(b.start, bis) })
    cursor = Math.max(cursor, b.ende)
    if (cursor >= bis) break
  }
  if (cursor < bis) frei.push({ start: cursor, ende: bis })
  return frei.filter((f) => f.ende > f.start)
}

export interface LernplanEingabe {
  klausurDatum: Date
  heute: Date
  anzahlBloecke: number
  blockMin: number
  maxProTag: number
  /** Ab wann und bis wann an einem Tag gelernt werden darf (Minuten). */
  fenster: (tag: Date) => Intervall
  /** Was an einem Tag schon belegt ist (Unterricht, Termine, andere Lernblöcke). */
  belegt: (tag: Date) => Intervall[]
  pufferMin?: number
}

export interface Lernblock {
  datum: string
  beginn: string
  ende: string
}

export interface Lernplan {
  bloecke: Lernblock[]
  fehlend: number
}

/**
 * Rückwärts vom Tag vor der Klausur bis heute: Runde 1 legt höchstens einen Block pro Tag,
 * weitere Runden füllen bis `maxProTag`. So verteilt sich das Lernen, statt alles am Vorabend zu stapeln.
 * Innerhalb eines Tages wird das früheste passende freie Fenster genommen.
 */
export function erstelleLernplan(e: LernplanEingabe): Lernplan {
  const tage: Date[] = []
  const spanne = tageZwischen(e.heute, e.klausurDatum)
  for (let i = 1; i <= spanne; i++) tage.push(plusTage(e.klausurDatum, -i)) // gestern vor Klausur zuerst
  const geplant = new Map<string, Intervall[]>()
  const ergebnis: Lernblock[] = []
  const puffer = e.pufferMin ?? 10

  for (let runde = 0; runde < e.maxProTag && ergebnis.length < e.anzahlBloecke; runde++) {
    for (const tag of tage) {
      if (ergebnis.length >= e.anzahlBloecke) break
      const iso = toISO(tag)
      const schon = geplant.get(iso) ?? []
      if (schon.length !== runde) continue
      const f = e.fenster(tag)
      const frei = freieFenster(f.start, f.ende, [...e.belegt(tag), ...schon], puffer)
      const passend = frei.find((x) => x.ende - x.start >= e.blockMin)
      if (!passend) continue
      const block = { start: passend.start, ende: passend.start + e.blockMin }
      geplant.set(iso, [...schon, block])
      ergebnis.push({ datum: iso, beginn: hhmm(block.start), ende: hhmm(block.ende) })
    }
  }

  ergebnis.sort((a, b) => a.datum.localeCompare(b.datum) || a.beginn.localeCompare(b.beginn))
  return { bloecke: ergebnis, fehlend: e.anzahlBloecke - ergebnis.length }
}
