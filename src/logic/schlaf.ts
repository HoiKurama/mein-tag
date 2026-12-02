// Schlafrechner: rechnet vom nächsten Morgen rückwärts auf Wecker und Bettzeit.

import type { Einstellungen } from '../db/types'
import type { TagesDaten } from './zeitleiste'
import { ersterUnterricht, termineAm } from './zeitleiste'
import { dauerText, hhmm, minuten, plusTage } from './zeit'

export interface SchlafRechnung {
  wecker: number
  bett: number // Minuten seit Mitternacht des Vorabends (kann < 0 sein → dann vor Mitternacht des Vortags)
  weckerText: string
  bettText: string
  erklaerung: string
}

type SchlafEinst = Pick<Einstellungen, 'schulwegMin' | 'fertigmachenMin' | 'schlafZielMin' | 'aufstehenFrei'>

/**
 * Reine Rechnung.
 * schulbeginn: erste Stunde am Morgen (Minuten) oder null an freien Tagen.
 * fruehTermin: frühester Termin am Morgen, zu dem man von zu Hause aufbricht (z. B. Gym), oder null.
 */
export function rechneSchlaf(
  schulbeginn: number | null,
  fruehTermin: number | null,
  e: SchlafEinst,
): SchlafRechnung {
  const kandidaten: { wecker: number; text: string }[] = []
  if (schulbeginn !== null) {
    kandidaten.push({
      wecker: schulbeginn - e.schulwegMin - e.fertigmachenMin,
      text: `1. Stunde um ${hhmm(schulbeginn)}, Weg ${e.schulwegMin} min, ${e.fertigmachenMin} min zum Fertigmachen`,
    })
  }
  if (fruehTermin !== null) {
    kandidaten.push({
      wecker: fruehTermin - e.fertigmachenMin,
      text: `Termin um ${hhmm(fruehTermin)}, ${e.fertigmachenMin} min zum Fertigmachen`,
    })
  }
  if (kandidaten.length === 0) {
    kandidaten.push({ wecker: minuten(e.aufstehenFrei), text: 'Kein Unterricht, normale Aufstehzeit' })
  }
  const frueh = kandidaten.sort((a, b) => a.wecker - b.wecker)[0]
  const bett = frueh.wecker - e.schlafZielMin + 24 * 60
  return {
    wecker: frueh.wecker,
    bett,
    weckerText: hhmm(frueh.wecker),
    bettText: hhmm(bett),
    erklaerung: `${frueh.text} → Wecker ${hhmm(frueh.wecker)} → ${dauerText(e.schlafZielMin)} Schlaf → ins Bett spätestens ${hhmm(bett)}.`,
  }
}

/** Schlafplan für die Nacht nach `abend`. */
export function schlafPlan(abend: Date, d: TagesDaten): SchlafRechnung {
  const morgen = plusTage(abend, 1)
  const schule = ersterUnterricht(morgen, d)
  const frueh = termineAm(morgen, d.termine)
    .map((t) => minuten(t.beginn))
    .filter((m) => m < 12 * 60 && (schule === null || m < schule))
    .sort((a, b) => a - b)[0]
  return rechneSchlaf(schule, frueh ?? null, d.einstellungen)
}
