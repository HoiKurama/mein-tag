import { describe, expect, it } from 'vitest'
import { leseHealthText } from './healthImport'

const HEUTE = new Date(2026, 11, 3)

describe('Health-Import', () => {
  it('liest das Format des Kurzbefehls', () => {
    expect(leseHealthText('mein-tag:schlaf?bett=23:10&auf=06:40&datum=2026-12-03', HEUTE)).toEqual({
      ok: true,
      schlaf: { datum: '2026-12-03', bett: '23:10', auf: '06:40', dauerMin: 450 },
    })
  })
  it('versteht auch die Import-Adresse, Punkte statt Doppelpunkte und deutsche Daten', () => {
    const r = leseHealthText('https://hoikurama.github.io/mein-tag/#/import?bett=22.45&auf=6.30&datum=02.12.2026', HEUTE)
    expect(r).toEqual({ ok: true, schlaf: { datum: '2026-12-02', bett: '22:45', auf: '06:30', dauerMin: 465 } })
  })
  it('nimmt heute als Datum, wenn keins mitkommt, und Zeilen statt &', () => {
    const r = leseHealthText('bett=00:20\nauf=07:05', HEUTE)
    expect(r.ok && r.schlaf).toMatchObject({ datum: '2026-12-03', bett: '00:20', auf: '07:05', dauerMin: 405 })
  })
  it('erklärt, was nicht stimmt', () => {
    expect(leseHealthText('Einkaufsliste: Milch', HEUTE)).toMatchObject({ ok: false, fehler: expect.stringContaining('keine Schlafdaten') })
    expect(leseHealthText('bett=25:00&auf=06:00', HEUTE)).toMatchObject({ ok: false, fehler: expect.stringContaining('Uhrzeiten') })
    expect(leseHealthText('bett=06:00&auf=06:30', HEUTE)).toMatchObject({ ok: false, fehler: expect.stringContaining('Stunden Schlaf') })
  })
})
