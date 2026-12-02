// Auswertung des Schlaf-Logs.
import type { SchlafLog } from '../db/types'
import { minuten, plusTage, toISO } from './zeit'

/** Schlafdauer in Minuten, auch über Mitternacht (22:30 → 06:30 = 480). */
export function schlafDauer(bett: string, auf: string): number {
  const d = minuten(auf) - minuten(bett)
  return d <= 0 ? d + 24 * 60 : d
}

export interface Wochenschnitt {
  anzahl: number
  schnittMin: number | null
  gefuehl: number | null
  unterZiel: number // Nächte unter dem Schlafziel
}

/** Schnitt über die 7 Nächte bis einschließlich `bis` (Datum des Aufstehens). */
export function wochenschnitt(logs: SchlafLog[], bis: Date, zielMin: number): Wochenschnitt {
  const von = toISO(plusTage(bis, -6))
  const bisIso = toISO(bis)
  const woche = logs.filter((l) => l.datum >= von && l.datum <= bisIso)
  if (!woche.length) return { anzahl: 0, schnittMin: null, gefuehl: null, unterZiel: 0 }
  const dauern = woche.map((l) => schlafDauer(l.bett, l.auf))
  return {
    anzahl: woche.length,
    schnittMin: Math.round(dauern.reduce((a, b) => a + b, 0) / woche.length),
    gefuehl: Math.round((woche.reduce((a, l) => a + l.gefuehl, 0) / woche.length) * 10) / 10,
    unterZiel: dauern.filter((d) => d < zielMin).length,
  }
}

/** Wie lange war die letzte Nacht (Log von heute), oder null wenn nicht eingetragen. */
export function letzteNacht(logs: SchlafLog[], heute: Date): number | null {
  const l = logs.find((x) => x.datum === toISO(heute))
  return l ? schlafDauer(l.bett, l.auf) : null
}
