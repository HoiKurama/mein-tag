// Überschneidungen im Tagesplan erkennen.
import type { Block } from './zeitleiste'

export interface Intervall {
  start: number
  ende: number
}

export function ueberschneiden(a: Intervall, b: Intervall): boolean {
  return a.start < b.ende && b.start < a.ende
}

/** Nur echte Belegungen zählen: Unterricht und Termine. Pausen, freie Zeit und Schlaf nicht. */
function zaehlt(b: Block): boolean {
  return b.art === 'unterricht' || b.art === 'termin'
}

export interface Konflikt {
  a: Block
  b: Block
}

/** Alle Paare von Blöcken, die sich überschneiden. */
export function findeKonflikte(bloecke: Block[]): Konflikt[] {
  const relevant = bloecke.filter(zaehlt).sort((x, y) => x.start - y.start)
  const paare: Konflikt[] = []
  for (let i = 0; i < relevant.length; i++) {
    for (let j = i + 1; j < relevant.length; j++) {
      if (relevant[j].start >= relevant[i].ende) break
      if (ueberschneiden(relevant[i], relevant[j])) paare.push({ a: relevant[i], b: relevant[j] })
    }
  }
  return paare
}

export function konfliktIds(bloecke: Block[]): Set<string> {
  const ids = new Set<string>()
  for (const k of findeKonflikte(bloecke)) {
    ids.add(k.a.id)
    ids.add(k.b.id)
  }
  return ids
}

/**
 * Verteilt sich überschneidende Blöcke nebeneinander in Spalten (für den Planer).
 * Gibt je Block-Id die Spalte und die Spaltenanzahl seiner Gruppe zurück.
 */
export function spalten<T extends Intervall & { id: string }>(bloecke: T[]): Map<string, { spalte: number; von: number }> {
  const sortiert = [...bloecke].sort((a, b) => a.start - b.start || b.ende - a.ende)
  const ergebnis = new Map<string, { spalte: number; von: number }>()
  let gruppe: T[] = []
  let gruppenEnde = -Infinity
  let spaltenEnden: number[] = []

  const abschliessen = () => {
    const anzahl = spaltenEnden.length
    for (const b of gruppe) ergebnis.get(b.id)!.von = anzahl
    gruppe = []
    spaltenEnden = []
  }

  for (const b of sortiert) {
    if (b.start >= gruppenEnde && gruppe.length) abschliessen()
    let spalte = spaltenEnden.findIndex((e) => e <= b.start)
    if (spalte === -1) {
      spalte = spaltenEnden.length
      spaltenEnden.push(b.ende)
    } else {
      spaltenEnden[spalte] = b.ende
    }
    ergebnis.set(b.id, { spalte, von: 1 })
    gruppe.push(b)
    gruppenEnde = Math.max(gruppenEnde, b.ende)
  }
  if (gruppe.length) abschliessen()
  return ergebnis
}
