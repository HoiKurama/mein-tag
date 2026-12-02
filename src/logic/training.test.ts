import { describe, expect, it } from 'vitest'
import type { Termin, Workout } from '../db/types'
import { tagesDaten } from './testdaten'
import { kurzSessionMorgen, leseSaetze, letzteKurz, letzteSaetze, saisonbilanz, verlauf } from './training'

// Montag 7.12.: Dienstag 1. Stunde 7:55, Weg 25, Fertigmachen 35, Session 50 → Wecker 6:05, Bett (9 h) 21:05
const um = (h: number, m = 0) => new Date(2026, 11, 7, h, m)

describe('Kurz-Session vor der Schule', () => {
  it('wird vorgeschlagen, wenn noch genug Schlaf möglich ist', () => {
    expect(kurzSessionMorgen(um(18), tagesDaten(), [])).toMatchObject({ moeglich: true, wecker: '06:05', bett: '21:05' })
  })
  it('nicht mehr, wenn es dafür zu spät ist', () => {
    const k = kurzSessionMorgen(um(21, 30), tagesDaten(), [])
    expect(k.moeglich).toBe(false)
    expect(k.grund).toContain('21:05')
  })
  it('nicht nach einer zu kurzen Nacht', () => {
    expect(kurzSessionMorgen(um(18), tagesDaten(), [{ id: 's', datum: '2026-12-07', bett: '00:30', auf: '06:30', gefuehl: 2 }]).moeglich).toBe(false)
  })
  it('nicht vor einem Wochenende ohne Schule', () => {
    expect(kurzSessionMorgen(new Date(2026, 11, 11, 18), tagesDaten(), []).moeglich).toBe(false)
  })
})

const w = (id: string, datum: string, start: number, saetze: [string, number, number][]): Workout => ({
  id, datum, start, fertig: true, saetze: saetze.map(([uebung, wdh, gewicht]) => ({ uebung, wdh, gewicht, erledigt: true })),
})

describe('Gym-Verlauf', () => {
  const ws = [
    w('1', '2026-11-30', 1, [['Kniebeuge', 8, 40], ['Kniebeuge', 8, 40], ['Bankdrücken', 8, 30]]),
    w('2', '2026-12-03', 2, [['Kniebeuge', 8, 42.5], ['Kniebeuge', 6, 42.5]]),
  ]
  it('zeigt die letzten Werte einer Übung', () => {
    expect(letzteKurz(letzteSaetze(ws, 'Kniebeuge'))).toBe('8/6, 42,5 kg')
    expect(letzteKurz(letzteSaetze(ws, 'Bankdrücken'))).toBe('1×8, 30 kg')
    expect(letzteKurz(letzteSaetze(ws, 'Plank'))).toBe('noch kein Eintrag')
  })
  it('baut den Verlauf je Übung', () => {
    expect(verlauf(ws, 'Kniebeuge')).toEqual([
      { datum: '2026-11-30', maxGewicht: 40, volumen: 640 },
      { datum: '2026-12-03', maxGewicht: 42.5, volumen: 595 },
    ])
  })
})

describe('Spiele', () => {
  const spiel = (id: string, sportart: 'volleyball' | 'badminton', saetze: string): Termin => ({
    id, titel: 'Spiel', bereich: 'training', typ: 'spiel', beginn: '10:00', ende: '12:00', datum: '2026-12-05', fest: true,
    spiel: { sportart, saetze: leseSaetze(saetze) },
  })
  it('liest Satzergebnisse', () => {
    expect(leseSaetze('25:20, 18-25 ; 15:10, quatsch')).toEqual([
      { eigen: 25, gegner: 20 }, { eigen: 18, gegner: 25 }, { eigen: 15, gegner: 10 },
    ])
  })
  it('rechnet die Saisonbilanz je Sportart', () => {
    const b = saisonbilanz([spiel('a', 'volleyball', '25:20, 25:18, 25:10'), spiel('b', 'volleyball', '20:25, 25:23, 10:15'), spiel('c', 'badminton', '21:15, 21:19')])
    expect(b).toEqual([
      { sportart: 'volleyball', spiele: 2, siege: 1, niederlagen: 1, saetzeEigen: 4, saetzeGegner: 2 },
      { sportart: 'badminton', spiele: 1, siege: 1, niederlagen: 0, saetzeEigen: 2, saetzeGegner: 0 },
    ])
  })
})
