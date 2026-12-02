import { describe, expect, it } from 'vitest'
import { belegePlatz } from './stundenplan'
import type { StundenplanEintrag } from '../db/types'

let n = 0
const id = () => `neu${++n}`
const platz = { wochentag: 1, stundeNr: 3 }
const alle: StundenplanEintrag = { id: 'x', ...platz, kursId: 'm', woche: 'alle' }

describe('Stundenplan-Platz belegen', () => {
  it('ersetzt einen Eintrag für beide Wochen', () => {
    const r = belegePlatz([alle], platz, 'alle', { kursId: 'd', raum: 'A1' }, id)
    expect(r.map((e) => [e.kursId, e.woche, e.raum])).toEqual([['d', 'alle', 'A1']])
  })

  it('teilt einen Eintrag auf, wenn nur die A-Woche anders ist', () => {
    const r = belegePlatz([alle], platz, 'A', { kursId: 'e' }, id)
    expect(r.map((e) => [e.kursId, e.woche]).sort()).toEqual([
      ['e', 'A'],
      ['m', 'B'],
    ])
  })

  it('macht einen Platz frei', () => {
    expect(belegePlatz([alle], platz, 'alle', null, id)).toEqual([])
    expect(belegePlatz([alle], platz, 'B', null, id).map((e) => e.woche)).toEqual(['A'])
  })
})
