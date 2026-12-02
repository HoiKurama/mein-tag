import { describe, expect, it } from 'vitest'
import { erzeugeIcs, falte, leseIcs } from './ics'
import { MONTAG, tagesDaten } from './testdaten'
import { plusTage } from './zeit'
import { zeitleiste } from './zeitleiste'

const tage = (n: number) => Array.from({ length: n }, (_, i) => {
  const datum = plusTage(MONTAG, i)
  return { datum, bloecke: zeitleiste(datum, tagesDaten()) }
})
const name = () => 'Schule'
const STEMPEL = new Date(Date.UTC(2026, 11, 1, 12, 0))

describe('ICS-Export', () => {
  it('erzeugt gültigen Kalender mit Unterricht und Terminen, ohne Pausen und Schlaf', () => {
    const ics = erzeugeIcs(tage(1), name, STEMPEL)
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0')).toBe(true)
    expect(ics.trim().endsWith('END:VCALENDAR')).toBe(true)
    // Montag: Mathe (Doppel), Deutsch, Physik (Doppel), Volleyball
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(4)
    expect(ics).not.toContain('Pause')
    expect(ics).not.toContain('Schlafenszeit')
  })
  it('schreibt Zeiten in UTC (Winterzeit: 07:55 → 06:55Z)', () => {
    const ics = erzeugeIcs(tage(1), name, STEMPEL)
    expect(ics).toContain('DTSTART:20261207T065500Z')
    expect(ics).toContain('LOCATION:Raum R101')
  })
  it('maskiert Sonderzeichen und faltet lange Zeilen', () => {
    const d = tagesDaten({ termine: [{ id: 'x', titel: 'Spiel, Turnier; Finale', bereich: 'training', typ: 'spiel', beginn: '10:00', ende: '12:00', datum: '2026-12-07', fest: true, ort: 'Sporthalle mit sehr sehr langem Namen an der Hauptstraße 123 in Musterstadt-Süd' }] })
    const ics = erzeugeIcs([{ datum: MONTAG, bloecke: zeitleiste(MONTAG, d) }], name, STEMPEL)
    expect(ics).toContain('SUMMARY:Spiel\\, Turnier\\; Finale')
    for (const z of ics.split('\r\n')) expect(new TextEncoder().encode(z).length).toBeLessThanOrEqual(75)
  })
  it('faltet nach Bytes, auch mit Umlauten', () => {
    expect(falte('ä'.repeat(50)).split('\r\n ')[0]).toHaveLength(37)
  })
})

describe('ICS-Import', () => {
  it('liest den eigenen Export wieder ein', () => {
    const r = leseIcs(erzeugeIcs(tage(2), name, STEMPEL))
    expect(r.uebersprungen).toBe(0)
    expect(r.termine.map((t) => `${t.datum} ${t.beginn}-${t.ende} ${t.titel}`)).toContain('2026-12-07 07:55-09:30 Mathematik')
    expect(r.termine.find((t) => t.titel === 'Volleyball')?.ort).toBeUndefined()
  })

  it('versteht wöchentliche Termine mit Zeitzone, Ende und Ausnahmen (Apple/Google)', () => {
    const text = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'DTSTART;TZID=Europe/Berlin:20260907T180000',
      'DTEND;TZID=Europe/Berlin:20260907T200000',
      'RRULE:FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20270630T215959Z',
      'EXDATE;TZID=Europe/Berlin:20261221T180000,20261228T180000',
      'SUMMARY:Volleyball Training',
      'LOCATION:Sporthalle\\, Nord',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'DTSTART;VALUE=DATE:20261224',
      'SUMMARY:Heiligabend',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    const r = leseIcs(text)
    expect(r.uebersprungen).toBe(1)
    expect(r.termine[0]).toEqual({
      titel: 'Volleyball Training',
      ort: 'Sporthalle, Nord',
      beginn: '18:00',
      ende: '20:00',
      wiederholung: { wochentage: [1, 4], ab: '2026-09-07', bis: '2027-06-30' },
      ausfall: ['2026-12-21', '2026-12-28'],
    })
  })

  it('setzt gefaltete Zeilen zusammen und übernimmt nicht unterstützte Wiederholungen einmal', () => {
    const text = 'BEGIN:VEVENT\r\nDTSTART:20261207T150000Z\r\nDTEND:20261207T160000Z\r\nRRULE:FREQ=MONTHLY\r\nSUMMARY:Sehr lan\r\n ger Titel\r\nEND:VEVENT'
    const t = leseIcs(text).termine[0]
    expect(t.titel).toBe('Sehr langer Titel')
    expect(t).toMatchObject({ datum: '2026-12-07', beginn: '16:00', ende: '17:00' })
    expect(t.hinweis).toContain('nicht unterstützt')
  })
})
