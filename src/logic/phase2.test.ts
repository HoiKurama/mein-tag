import { describe, expect, it } from 'vitest'
import { findeKonflikte, konfliktIds, spalten } from './konflikte'
import { erstelleLernplan, freieFenster } from './lernplan'
import { schlafDauer, wochenschnitt } from './schlafLog'
import { serie } from './serie'
import { zeitleiste } from './zeitleiste'
import { MONTAG, tagesDaten } from './testdaten'
import { minuten, plusTage, toISO, wochentag } from './zeit'
import type { SchlafLog, Termin } from '../db/types'

const iv = (a: string, b: string) => ({ start: minuten(a), ende: minuten(b) })

describe('Konflikterkennung', () => {
  it('findet einen Termin, der in den Unterricht ragt', () => {
    const gym: Termin = { id: 'g', titel: 'Gym', bereich: 'training', typ: 'gym', beginn: '13:00', ende: '14:00', datum: '2026-12-07', fest: false }
    const d = tagesDaten({ termine: [gym] })
    const k = findeKonflikte(zeitleiste(MONTAG, d))
    expect(k).toHaveLength(1)
    expect([k[0].a.titel, k[0].b.titel]).toEqual(['Physik', 'Gym'])
  })

  it('zählt direkt aneinandergrenzende Blöcke nicht als Konflikt', () => {
    const t: Termin = { id: 't', titel: 'Lernen', bereich: 'lernen', typ: 'lernen', beginn: '13:20', ende: '14:00', datum: '2026-12-07', fest: false }
    expect(konfliktIds(zeitleiste(MONTAG, tagesDaten({ termine: [t] }))).size).toBe(0)
  })

  it('ignoriert Pausen, Freistunden und Schlaf', () => {
    expect(findeKonflikte(zeitleiste(MONTAG, tagesDaten()))).toEqual([])
  })

  it('verteilt überschneidende Blöcke auf Spalten', () => {
    const s = spalten([
      { id: 'a', ...iv('08:00', '09:00') },
      { id: 'b', ...iv('08:30', '09:30') },
      { id: 'c', ...iv('10:00', '11:00') },
    ])
    expect(s.get('a')).toEqual({ spalte: 0, von: 2 })
    expect(s.get('b')).toEqual({ spalte: 1, von: 2 })
    expect(s.get('c')).toEqual({ spalte: 0, von: 1 })
  })
})

describe('Freie Zeitfenster', () => {
  it('zieht Belegungen mit Puffer ab', () => {
    const f = freieFenster(minuten('14:00'), minuten('21:00'), [iv('16:00', '17:00'), iv('18:00', '20:00')], 10)
    expect(f).toEqual([iv('14:00', '15:50'), iv('17:10', '17:50'), iv('20:10', '21:00')])
  })
  it('liefert nichts, wenn alles belegt ist', () => {
    expect(freieFenster(600, 700, [{ start: 500, ende: 800 }])).toEqual([])
  })
})

describe('Lernplan-Generator', () => {
  const klausur = plusTage(MONTAG, 7) // Montag in einer Woche
  const basis = {
    klausurDatum: klausur,
    heute: MONTAG,
    blockMin: 45,
    fenster: () => iv('15:00', '21:00'),
    belegt: () => [],
  }

  it('verteilt erst einen Block pro Tag, rückwärts vom Vortag der Klausur', () => {
    const p = erstelleLernplan({ ...basis, anzahlBloecke: 3, maxProTag: 2 })
    expect(p.fehlend).toBe(0)
    expect(p.bloecke.map((b) => b.datum)).toEqual(['2026-12-11', '2026-12-12', '2026-12-13'])
    expect(p.bloecke[0]).toMatchObject({ beginn: '15:00', ende: '15:45' })
  })

  it('nimmt nie den Klausurtag selbst und legt zweite Blöcke erst in Runde 2', () => {
    const p = erstelleLernplan({ ...basis, heute: plusTage(klausur, -2), anzahlBloecke: 3, maxProTag: 2 })
    expect(p.bloecke.map((b) => `${b.datum} ${b.beginn}`)).toEqual([
      '2026-12-12 15:00',
      '2026-12-13 15:00',
      '2026-12-13 15:55',
    ])
  })

  it('weicht Training aus und meldet, was nicht passt', () => {
    const p = erstelleLernplan({
      ...basis,
      heute: plusTage(klausur, -1),
      anzahlBloecke: 3,
      maxProTag: 3,
      fenster: () => iv('17:00', '19:00'),
      belegt: () => [iv('17:00', '18:00')],
    })
    expect(p.bloecke).toEqual([{ datum: '2026-12-13', beginn: '18:10', ende: '18:55' }])
    expect(p.fehlend).toBe(2)
  })

  it('arbeitet mit dem echten Stundenplan als Belegung', () => {
    const d = tagesDaten()
    const p = erstelleLernplan({
      ...basis,
      heute: MONTAG,
      klausurDatum: plusTage(MONTAG, 2),
      anzahlBloecke: 1,
      maxProTag: 1,
      fenster: () => iv('13:00', '21:00'),
      belegt: (tag) => zeitleiste(tag, d).filter((b) => b.art === 'unterricht' || b.art === 'termin'),
    })
    // Dienstag: Unterricht bis 09:30, also ab 13:00 frei
    expect(wochentag(new Date(2026, 11, 8))).toBe(2)
    expect(p.bloecke).toEqual([{ datum: '2026-12-08', beginn: '13:00', ende: '13:45' }])
  })
})

describe('Schlaf-Log', () => {
  it('rechnet über Mitternacht', () => {
    expect(schlafDauer('22:30', '06:30')).toBe(480)
    expect(schlafDauer('00:15', '07:00')).toBe(405)
  })
  it('bildet den Wochenschnitt der letzten 7 Nächte', () => {
    const log = (datum: string, bett: string, auf: string, gefuehl: 1 | 2 | 3 | 4 | 5): SchlafLog => ({ id: datum, datum, bett, auf, gefuehl })
    const logs = [
      log('2026-12-07', '22:00', '06:30', 4), // 510
      log('2026-12-06', '23:30', '06:30', 2), // 420
      log('2026-11-20', '20:00', '08:00', 5), // zu alt
    ]
    expect(wochenschnitt(logs, MONTAG, 480)).toEqual({ anzahl: 2, schnittMin: 465, gefuehl: 3, unterZiel: 1 })
  })
})

describe('Serie', () => {
  const tage = (...n: number[]) => n.map((x) => toISO(plusTage(MONTAG, -x)))
  it('zählt Tage in Folge bis heute', () => {
    expect(serie(tage(0, 1, 2, 4), MONTAG)).toEqual({ tage: 3, heuteErledigt: true })
  })
  it('läuft weiter, wenn heute noch nichts eingetragen ist', () => {
    expect(serie(tage(1, 2), MONTAG)).toEqual({ tage: 2, heuteErledigt: false })
  })
  it('ist gerissen nach einem Tag Pause', () => {
    expect(serie(tage(2, 3), MONTAG)).toEqual({ tage: 0, heuteErledigt: false })
  })
})
