import { describe, expect, it } from 'vitest'
import { abWoche } from './abwoche'
import { rechneSchlaf, schlafPlan } from './schlaf'
import { MONTAG, tagesDaten } from './testdaten'
import { minuten, plusTage } from './zeit'

describe('abWoche', () => {
  const ref = { montag: '2026-12-07', woche: 'A' as const }
  it('wechselt jede Woche', () => {
    expect(abWoche(MONTAG, ref)).toBe('A')
    expect(abWoche(plusTage(MONTAG, 4), ref)).toBe('A') // Freitag derselben Woche
    expect(abWoche(plusTage(MONTAG, 7), ref)).toBe('B')
    expect(abWoche(plusTage(MONTAG, 14), ref)).toBe('A')
  })
  it('funktioniert auch rückwärts und über den Jahreswechsel', () => {
    expect(abWoche(plusTage(MONTAG, -7), ref)).toBe('B')
    expect(abWoche(new Date(2027, 0, 4), ref)).toBe('A') // 4 Wochen später
  })
  it('stimmt über die Zeitumstellung hinweg', () => {
    const m = { montag: '2027-03-22', woche: 'B' as const }
    expect(abWoche(new Date(2027, 2, 29), m)).toBe('A') // Woche nach Umstellung
  })
})

describe('Schlafrechner', () => {
  it('rechnet das Beispiel aus dem Auftrag nach', () => {
    // 1. Stunde 7:55, Weg 25 min → Wecker 6:35 → ins Bett 22:35 (bei 55 min Fertigmachen und 8 h Schlaf)
    const r = rechneSchlaf(minuten('07:55'), null, {
      schulwegMin: 25,
      fertigmachenMin: 55,
      schlafZielMin: 480,
      aufstehenFrei: '08:30',
    })
    expect(r.weckerText).toBe('06:35')
    expect(r.bettText).toBe('22:35')
  })

  it('nimmt an freien Tagen die normale Aufstehzeit', () => {
    const r = rechneSchlaf(null, null, { schulwegMin: 25, fertigmachenMin: 35, schlafZielMin: 540, aufstehenFrei: '08:30' })
    expect(r.weckerText).toBe('08:30')
    expect(r.bettText).toBe('23:30')
  })

  it('richtet sich nach einem früheren Termin am Morgen', () => {
    const r = rechneSchlaf(minuten('07:55'), minuten('06:30'), {
      schulwegMin: 25,
      fertigmachenMin: 20,
      schlafZielMin: 480,
      aufstehenFrei: '08:30',
    })
    expect(r.weckerText).toBe('06:10')
    expect(r.bettText).toBe('22:10')
  })

  it('schaut für den Abend auf den Stundenplan von morgen', () => {
    const d = tagesDaten()
    // Montagabend → Dienstag 1. Stunde 7:55, Weg 25, Fertigmachen 35, 9 h
    expect(schlafPlan(MONTAG, d).bettText).toBe('21:55')
    // Freitagabend → Samstag frei
    expect(schlafPlan(plusTage(MONTAG, 4), d).bettText).toBe('23:30')
  })
})
