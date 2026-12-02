import { describe, expect, it } from 'vitest'
import { jetztUndNaechstes, naechsteStunde, stundenAm, zeitleiste } from './zeitleiste'
import { toISO } from './zeit'
import { MONTAG, plan, tagesDaten } from './testdaten'
import { hhmm, minuten, plusTage } from './zeit'

const kurz = (b: { art: string; titel: string; start: number; ende: number }) =>
  `${b.art} ${b.titel} ${hhmm(b.start)}-${hhmm(b.ende)}`

describe('Zeitleiste', () => {
  it('fasst Doppelstunden zusammen und erkennt Pausen und Freistunden', () => {
    const z = zeitleiste(MONTAG, tagesDaten())
    expect(z.map(kurz)).toEqual([
      'unterricht Mathematik 07:55-09:30',
      'frei Freistunde 09:30-10:40',
      'unterricht Deutsch 10:40-11:25',
      'pause Pause 11:25-11:45',
      'unterricht Physik 11:45-13:20',
      'termin Volleyball 18:00-20:00',
      'schlaf Schlafenszeit 21:55-00:00',
    ])
    expect(z[0].stundeNr).toBe('1–2')
    expect(z[0].ort).toBe('R101')
  })

  it('macht aus einem Ausfall in der Mitte eine Freistunde mit Hinweis', () => {
    const d = tagesDaten({
      aenderungen: [{ id: 'x', datum: '2026-12-07', stundeNr: 4, typ: 'ausfall' }],
    })
    const frei = zeitleiste(MONTAG, d).filter((b) => b.art === 'frei')
    expect(frei).toHaveLength(1)
    expect(kurz(frei[0])).toBe('frei Freistunde 09:30-11:45')
    expect(frei[0].info).toBe('Deutsch entfällt')
  })

  it('verkürzt den Schultag, wenn die erste Stunde ausfällt', () => {
    const d = tagesDaten({
      aenderungen: [{ id: 'x', datum: '2026-12-07', stundeNr: 1, typ: 'ausfall' }],
    })
    const z = zeitleiste(MONTAG, d)
    expect(kurz(z[0])).toBe('ausfall Mathematik entfällt 07:55-08:40')
    expect(kurz(z[1])).toBe('unterricht Mathematik 08:45-09:30')
  })

  it('zeigt Vertretung und Raumänderung', () => {
    const d = tagesDaten({
      aenderungen: [{ id: 'x', datum: '2026-12-07', stundeNr: 4, typ: 'vertretung', lehrkraft: 'Frau K.', raum: 'A12' }],
    })
    const deutsch = zeitleiste(MONTAG, d).find((b) => b.titel === 'Deutsch')!
    expect(deutsch.info).toBe('Vertretung bei Frau K.')
    expect(deutsch.ort).toBe('A12')
  })

  it('erkennt eine lange Pause ohne leere Stunde', () => {
    const d = tagesDaten()
    d.einstellungen.raster = [
      { nr: 1, beginn: '08:00', ende: '08:45' },
      { nr: 2, beginn: '09:15', ende: '10:00' },
    ]
    d.stundenplan = plan([1, 1, 'd'], [1, 2, 'e'])
    const frei = zeitleiste(MONTAG, d).find((b) => b.art === 'frei')!
    expect(frei.titel).toBe('Lange Pause')
  })

  it('zeigt am Wochenende nur Termine und Schlaf', () => {
    const samstag = plusTage(MONTAG, 5)
    const z = zeitleiste(samstag, tagesDaten())
    expect(z.map((b) => b.art)).toEqual(['schlaf'])
  })
})

describe('A/B-Wochen', () => {
  it('nimmt nur Stunden der passenden Woche', () => {
    const d = tagesDaten({ stundenplan: plan([1, 1, 'm', 'A'], [1, 1, 'e', 'B'], [1, 2, 'd']) })
    d.einstellungen.abWochen = true
    expect(stundenAm(MONTAG, d).map((s) => s.kurs?.id)).toEqual(['m', 'd'])
    expect(stundenAm(plusTage(MONTAG, 7), d).map((s) => s.kurs?.id)).toEqual(['e', 'd'])
  })

  it('ignoriert die Wochen-Kennzeichnung, wenn A/B ausgeschaltet ist', () => {
    const d = tagesDaten({ stundenplan: plan([1, 1, 'e', 'B']) })
    expect(stundenAm(MONTAG, d)).toHaveLength(1)
  })
})

describe('Jetzt und als Nächstes', () => {
  const z = zeitleiste(MONTAG, tagesDaten())

  it('in der Freistunde', () => {
    const { jetzt, naechstes } = jetztUndNaechstes(z, minuten('09:40'))
    expect(jetzt?.titel).toBe('Freistunde')
    expect(naechstes?.titel).toBe('Deutsch')
  })

  it('überspringt kurze Pausen beim nächsten Block', () => {
    const { jetzt, naechstes } = jetztUndNaechstes(z, minuten('11:00'))
    expect(jetzt?.titel).toBe('Deutsch')
    expect(naechstes?.titel).toBe('Physik')
  })

  it('vor der Schule läuft nichts', () => {
    const { jetzt, naechstes } = jetztUndNaechstes(z, minuten('06:30'))
    expect(jetzt).toBeUndefined()
    expect(naechstes?.titel).toBe('Mathematik')
  })
})

describe('Nächste Stunde eines Kurses', () => {
  it('findet den nächsten Unterrichtstag für die Fälligkeit', () => {
    const d = tagesDaten()
    expect(toISO(naechsteStunde('d', MONTAG, d)!)).toBe('2026-12-08') // Deutsch Di
    expect(toISO(naechsteStunde('m', MONTAG, d)!)).toBe('2026-12-14') // Mathe erst nächsten Mo
    expect(naechsteStunde('gibtsnicht', MONTAG, d)).toBeNull()
  })
})
