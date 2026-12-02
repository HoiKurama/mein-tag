// Trainings-Logik: Kurz-Session vor der Schule, letzte Werte, Verlauf, Saisonbilanz.
import { KURZ_SESSION_MIN } from '../config/trainingsvorlagen'
import type { SchlafLog, SpielInfo, Termin, Workout, WorkoutSatz } from '../db/types'
import { schlafDauer } from './schlafLog'
import { hhmm, minutenJetzt, plusTage, toISO } from './zeit'
import { ersterUnterricht, termineAm, type TagesDaten } from './zeitleiste'

export interface KurzSession {
  moeglich: boolean
  grund: string
  wecker?: string
  bett?: string
}

/**
 * Kurz-Session morgen früh vor der Schule: nur vorschlagen, wenn trotz früherem Wecker noch genug Schlaf
 * möglich ist, die letzte Nacht nicht zu kurz war und morgen kein Spiel ansteht.
 */
export function kurzSessionMorgen(jetzt: Date, d: TagesDaten, schlaf: SchlafLog[]): KurzSession {
  const morgen = plusTage(jetzt, 1)
  const schule = ersterUnterricht(morgen, d)
  if (schule === null) return { moeglich: false, grund: 'Morgen ist keine Schule.' }
  if (termineAm(morgen, d.termine).some((t) => t.typ === 'spiel')) return { moeglich: false, grund: 'Morgen ist ein Spiel, da lieber ausgeruht starten.' }
  const e = d.einstellungen
  const wecker = schule - e.schulwegMin - e.fertigmachenMin - KURZ_SESSION_MIN
  const bett = wecker - e.schlafZielMin + 24 * 60
  const letzte = schlaf.find((l) => l.datum === toISO(jetzt))
  if (letzte && schlafDauer(letzte.bett, letzte.auf) < e.schlafZielMin - 15) {
    return { moeglich: false, grund: 'Letzte Nacht war zu kurz. Erst Schlaf nachholen.' }
  }
  if (minutenJetzt(jetzt) > bett) {
    return { moeglich: false, grund: `Dafür hättest du um ${hhmm(bett)} ins Bett gemusst.` }
  }
  return { moeglich: true, wecker: hhmm(wecker), bett: hhmm(bett), grund: `Wecker ${hhmm(wecker)}, dann heute spätestens ${hhmm(bett)} ins Bett.` }
}

/** Sätze einer Übung aus dem letzten abgeschlossenen Workout. */
export function letzteSaetze(workouts: Workout[], uebung: string, ohneId?: string): WorkoutSatz[] {
  const fertig = workouts
    .filter((w) => w.fertig && w.id !== ohneId && w.saetze.some((s) => s.uebung === uebung && s.erledigt))
    .sort((a, b) => (b.start ?? 0) - (a.start ?? 0) || b.datum.localeCompare(a.datum))
  return fertig[0]?.saetze.filter((s) => s.uebung === uebung && s.erledigt) ?? []
}

export function letzteKurz(saetze: WorkoutSatz[], einheit: 'wdh' | 'sek' = 'wdh'): string {
  if (!saetze.length) return 'noch kein Eintrag'
  const wdh = saetze.map((s) => s.wdh)
  const gleich = wdh.every((x) => x === wdh[0])
  const max = Math.max(...saetze.map((s) => s.gewicht))
  const teil = gleich ? `${saetze.length}×${wdh[0]}${einheit === 'sek' ? ' s' : ''}` : wdh.join('/')
  return max > 0 ? `${teil}, ${String(max).replace('.', ',')} kg` : teil
}

export interface VerlaufPunkt {
  datum: string
  maxGewicht: number
  volumen: number // Summe Wdh × Gewicht
}

export function verlauf(workouts: Workout[], uebung: string): VerlaufPunkt[] {
  return workouts
    .filter((w) => w.fertig)
    .map((w) => {
      const s = w.saetze.filter((x) => x.uebung === uebung && x.erledigt)
      return { datum: w.datum, maxGewicht: s.length ? Math.max(...s.map((x) => x.gewicht)) : -1, volumen: s.reduce((a, x) => a + x.wdh * x.gewicht, 0) }
    })
    .filter((p) => p.maxGewicht >= 0)
    .sort((a, b) => a.datum.localeCompare(b.datum))
}

export interface Bilanz {
  sportart: SpielInfo['sportart']
  spiele: number
  siege: number
  niederlagen: number
  saetzeEigen: number
  saetzeGegner: number
}

export function spielGewonnen(s: SpielInfo): boolean | null {
  if (!s.saetze?.length) return null
  const eigen = s.saetze.filter((x) => x.eigen > x.gegner).length
  const gegner = s.saetze.filter((x) => x.gegner > x.eigen).length
  return eigen === gegner ? null : eigen > gegner
}

/** Saisonbilanz je Sportart aus allen Spielen mit Ergebnis. */
export function saisonbilanz(termine: Termin[]): Bilanz[] {
  const nach = new Map<SpielInfo['sportart'], Bilanz>()
  for (const t of termine) {
    if (t.typ !== 'spiel' || !t.spiel?.saetze?.length) continue
    const b = nach.get(t.spiel.sportart) ?? { sportart: t.spiel.sportart, spiele: 0, siege: 0, niederlagen: 0, saetzeEigen: 0, saetzeGegner: 0 }
    b.spiele++
    const g = spielGewonnen(t.spiel)
    if (g === true) b.siege++
    if (g === false) b.niederlagen++
    b.saetzeEigen += t.spiel.saetze.filter((x) => x.eigen > x.gegner).length
    b.saetzeGegner += t.spiel.saetze.filter((x) => x.gegner > x.eigen).length
    nach.set(t.spiel.sportart, b)
  }
  return [...nach.values()]
}

/** "25:20, 18:25, 15:10" → Sätze. Leere oder kaputte Teile werden ignoriert. */
export function leseSaetze(text: string): { eigen: number; gegner: number }[] {
  return text
    .split(/[,;]/)
    .map((x) => x.trim().match(/^(\d{1,2})\s*[:\-]\s*(\d{1,2})$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => ({ eigen: Number(m[1]), gegner: Number(m[2]) }))
}

