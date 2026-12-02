import { describe, expect, it } from 'vitest'
import type { Aufgabe, Termin } from '../../db/types'
import { MONTAG, tagesDaten, VOLLEYBALL } from '../testdaten'
import { plusTage, toISO } from '../zeit'
import { merkeIgnoriert, vorschlaege } from './engine'
import { abendsAufgaben, dreiHarteTage, freistundeNutzen, klausurBald, schlafUnterZiel, spieltagMorgen } from './regeln'
import type { Kontext } from './typen'

// Montag 7.12.2026: Mathe 1–2, Freistunde 9:30–10:40, Deutsch 4, Physik 5–6, Volleyball 18–20 (hart)
const um = (h: number, m = 0) => new Date(2026, 11, 7, h, m)
const ctx = (teil: Partial<Kontext> = {}): Kontext => ({
  jetzt: um(7, 0),
  daten: tagesDaten(),
  aufgaben: [],
  klausuren: [],
  schlaf: [],
  ...teil,
})
const gym = (teil: Partial<Termin>): Termin => ({
  id: 'gym', titel: 'Gym', bereich: 'training', typ: 'gym', beginn: '16:00', ende: '17:00', fest: false, belastung: 'hart', ...teil,
})
const ha = (teil: Partial<Aufgabe>): Aufgabe => ({ id: 'a1', titel: 'Aufgabe', faellig: '2026-12-08', erledigt: false, ...teil })

describe('Regel 1: Schlaf unter Ziel', () => {
  it('schlägt frühes Gym morgen zu streichen und früher ins Bett vor', () => {
    const daten = tagesDaten({ termine: [gym({ datum: '2026-12-08', beginn: '06:30', ende: '07:15' })] })
    const v = schlafUnterZiel(ctx({ daten, schlaf: [{ id: 's', datum: '2026-12-07', bett: '00:30', auf: '06:30', gefuehl: 2 }] }))
    expect(v.map((x) => x.aktion?.typ)).toEqual(['streichen', 'anlegen'])
    expect(v[0].grund).toContain('Letzte Nacht 6 h statt 9 h')
  })
  it('schweigt bei genug Schlaf', () => {
    expect(schlafUnterZiel(ctx({ schlaf: [{ id: 's', datum: '2026-12-07', bett: '21:30', auf: '06:40', gefuehl: 4 }] }))).toEqual([])
  })
})

describe('Regel 2: Spieltag morgen', () => {
  it('stellt hartes Gym heute auf leicht', () => {
    const spiel: Termin = { id: 'sp', titel: 'Spiel gegen TV Nord', bereich: 'training', typ: 'spiel', beginn: '10:00', ende: '14:00', datum: '2026-12-08', fest: true }
    const v = spieltagMorgen(ctx({ daten: tagesDaten({ termine: [spiel, gym({ datum: '2026-12-07' })] }) }))
    expect(v[0].aktion).toEqual({ typ: 'belastung', terminId: 'gym', datum: '2026-12-07', belastung: 'leicht' })
    expect(v.some((x) => x.id.startsWith('bett-frueher'))).toBe(true)
  })
  it('schweigt ohne Spiel', () => expect(spieltagMorgen(ctx())).toEqual([]))
  it('schlägt nichts für ein Training vor, das schon vorbei ist', () => {
    const spiel: Termin = { id: 'sp', titel: 'Spiel', bereich: 'training', typ: 'spiel', beginn: '10:00', ende: '14:00', datum: '2026-12-08', fest: true }
    const v = spieltagMorgen(ctx({ jetzt: um(18), daten: tagesDaten({ termine: [spiel, gym({ datum: '2026-12-07' })] }) }))
    expect(v.filter((x) => x.aktion?.typ === 'belastung')).toEqual([])
  })
})

describe('Regel 3: Klausur bald', () => {
  it('legt einen Lernblock in die Freistunde und macht hartes Training leicht', () => {
    const daten = tagesDaten({ termine: [VOLLEYBALL, gym({ datum: '2026-12-07' })] })
    const v = klausurBald(ctx({ daten, klausuren: [{ id: 'k', kursId: 'ph', datum: '2026-12-09', themen: [] }] }))
    expect(v[0].titel).toBe('09:30: Freistunde für Physik nutzen')
    expect(v[0].aktion).toMatchObject({ typ: 'anlegen', termin: { beginn: '09:30', ende: '10:40', klausurId: 'k' } })
    // Volleyball ist fest (Verein) → bleibt; Gym wird leicht
    expect(v.filter((x) => x.aktion?.typ === 'belastung').map((x) => x.aktion && 'terminId' in x.aktion && x.aktion.terminId)).toEqual(['gym'])
  })
  it('meldet sich nicht bei Klausuren in mehr als 3 Tagen', () => {
    expect(klausurBald(ctx({ klausuren: [{ id: 'k', kursId: 'ph', datum: '2026-12-11', themen: [] }] }))).toEqual([])
  })
})

describe('Regel 4: drei harte Tage', () => {
  const hartTaeglich = gym({ id: 'lauf', titel: 'Laufen', typ: 'laufen', wiederholung: { wochentage: [1, 2, 3, 4, 5, 6, 7] } })
  it('schlägt einen Ruhetag vor', () => {
    const v = dreiHarteTage(ctx({ daten: tagesDaten({ termine: [hartTaeglich] }) }))
    expect(v[0]).toMatchObject({ titel: 'Laufen heute auslassen und dehnen', aktion: { typ: 'streichen', terminId: 'lauf' } })
  })
  it('zählt leichte Tage nicht mit', () => {
    const nurMo = gym({ wiederholung: { wochentage: [6, 7] } }) // Sa, So hart, Fr nicht
    expect(dreiHarteTage(ctx({ daten: tagesDaten({ termine: [nurMo] }) }))).toEqual([])
  })
})

describe('Regel 5: Freistunde nutzen', () => {
  it('schlägt die Hausaufgabe mit der nächsten Fälligkeit vor', () => {
    const v = freistundeNutzen(ctx({ aufgaben: [ha({ id: 'spaet', titel: 'Referat', faellig: '2026-12-20' }), ha({ id: 'bald', titel: 'S. 12 Nr. 3', kursId: 'm', dauerMin: 30 })] }))
    expect(v).toHaveLength(1)
    expect(v[0].titel).toContain('Mathematik: S. 12 Nr. 3')
    expect(v[0].aktion).toMatchObject({ typ: 'anlegen', termin: { beginn: '09:30', ende: '10:00' } })
  })
  it('nicht, wenn die Freistunde schon vorbei ist', () => {
    expect(freistundeNutzen(ctx({ jetzt: um(11), aufgaben: [ha({})] }))).toEqual([])
  })
})

describe('Regel 6: abends noch Aufgaben', () => {
  it('erst ab 21:30', () => expect(abendsAufgaben(ctx({ jetzt: um(21, 0), aufgaben: [ha({})] }))).toEqual([]))
  it('erinnert an Dringendes und verschiebt den Rest auf morgen', () => {
    const v = abendsAufgaben(ctx({
      jetzt: um(21, 45),
      aufgaben: [ha({ id: 'd', titel: 'Vokabeln' }), ha({ id: 'w', titel: 'Erörterung', faellig: '2026-12-11', dauerMin: 60 })],
    }))
    expect(v[0].titel).toBe('Noch offen für morgen: Vokabeln')
    expect(v[1]).toMatchObject({ titel: '„Erörterung“ kann bis morgen 14:00 warten', aktion: { termin: { datum: '2026-12-08', beginn: '14:00', ende: '15:00' } } })
  })
})

describe('Engine', () => {
  it('höchstens drei, ohne Doppelte und ohne Ignorierte', () => {
    const k = ctx({
      aufgaben: [ha({})],
      klausuren: [{ id: 'k', kursId: 'ph', datum: toISO(plusTage(MONTAG, 2)), themen: [] }],
    })
    const alle = vorschlaege(k, [], 10)
    // Klausur-Regel und Freistunden-Regel wollen dieselbe Freistunde: nur der wichtigere bleibt
    expect(alle.filter((v) => v.id.startsWith('frei-'))).toHaveLength(1)
    expect(alle.find((v) => v.id.startsWith('frei-'))!.regel).toBe('klausur')
    const ohne = vorschlaege(k, [alle[0].id], 10)
    expect(ohne.map((v) => v.id)).not.toContain(alle[0].id)
  })
  it('merkt sich Ignoriertes begrenzt', () => {
    let liste: string[] = []
    for (let i = 0; i < 70; i++) liste = merkeIgnoriert(liste, `x${i}`)
    expect(liste).toHaveLength(60)
    expect(liste.at(-1)).toBe('x69')
  })
})
