import { describe, expect, it } from 'vitest'
import { HALBJAHRE } from '../config/abi-regeln'
import { abinote, blockI, blockII, fachErgebnis, mindestPunkte, waehleKurse, wasMussIch, zulassung, type Ergebnis } from './abi'

/** Baut Halbjahresergebnisse: je Kurs 4 Halbjahre mit denselben Punkten. */
function kurse(spec: { id: string; punkte: number | number[]; lk?: boolean; abiFach?: 1 | 2 | 3 | 4 }[]): Ergebnis[] {
  return spec.flatMap((k) =>
    HALBJAHRE.map((hj, i) => ({
      id: `${k.id}|${hj}`,
      kursId: k.id,
      halbjahr: hj,
      punkte: Array.isArray(k.punkte) ? k.punkte[i] : k.punkte,
      lk: !!k.lk,
      abiFach: k.abiFach,
      pflicht: false,
      offen: false,
    })),
  )
}

// 2 LK + 8 GK = 40 Halbjahresergebnisse
const zehnKurse = (p: number) =>
  kurse([
    { id: 'm', punkte: p, lk: true, abiFach: 1 },
    { id: 'ph', punkte: p, lk: true, abiFach: 2 },
    { id: 'd', punkte: p, abiFach: 3 },
    { id: 'e', punkte: p, abiFach: 4 },
    ...['ge', 'bi', 'if', 'sw', 'pl', 'sp'].map((id) => ({ id, punkte: p })),
  ])

describe('Block I', () => {
  it('alle 40 Kurse mit 10 Punkten ergeben E_I = 400', () => {
    const b = blockI(zehnKurse(10))
    expect(b).toMatchObject({ anzahl: 40, S: 48, P: 480, EI: 400, defizite: 0 })
  })
  it('alle 40 Kurse mit 15 Punkten ergeben das Maximum 600', () => {
    expect(blockI(zehnKurse(15)).EI).toBe(600)
  })
  it('rundet mathematisch', () => {
    // P = 7·2 + 6 = 20, S = 3 → 20·40/3 = 266,67 → 267
    const b = blockI(kurse([{ id: 'a', punkte: 7, lk: true }]).slice(0, 1).concat(kurse([{ id: 'b', punkte: 6 }]).slice(0, 1)))
    expect(b.EI).toBe(267)
  })
})

describe('Zulassung', () => {
  it('ist grün bei soliden Noten', () => {
    expect(zulassung(blockI(zehnKurse(10))).ampel).toBe('gruen')
  })
  it('ist rot unter 200 Punkten', () => {
    const z = zulassung(blockI(zehnKurse(4)))
    expect(z.ok).toBe(false)
    expect(z.gruende.join(' ')).toContain('mindestens 200')
  })
  it('erlaubt bei 38–40 Kursen höchstens 8 Defizite, davon 3 in LK', () => {
    const viele = zehnKurse(9)
    // 9 GK-Defizite
    viele.filter((e) => !e.lk).slice(0, 9).forEach((e) => (e.punkte = 4))
    expect(zulassung(blockI(viele)).gruende.join(' ')).toContain('9 Defizite, erlaubt sind höchstens 8')
    const lk = zehnKurse(9)
    lk.filter((e) => e.lk).slice(0, 4).forEach((e) => (e.punkte = 3))
    expect(zulassung(blockI(lk)).gruende.join(' ')).toContain('4 Defizite in Leistungskursen')
  })
  it('erlaubt bei 35–37 Kursen nur 7 Defizite', () => {
    const e = zehnKurse(9).slice(0, 36)
    e.filter((x) => !x.lk).slice(0, 8).forEach((x) => (x.punkte = 4))
    expect(zulassung(blockI(e)).gruende.join(' ')).toContain('höchstens 7 bei 36 Kursen')
  })
})

describe('Kurswahl-Helfer', () => {
  it('setzt LK und 3./4. Abifach und lässt die schwächsten anderen weg', () => {
    const alle = zehnKurse(12)
    alle.find((e) => e.id === 'sp|Q1.1')!.punkte = 3
    alle.find((e) => e.id === 'pl|Q2.2')!.punkte = 5
    const w = waehleKurse(alle)
    expect(w.eingebracht).toHaveLength(38)
    expect(w.nichtEingebracht.map((e) => e.id).sort()).toEqual(['pl|Q2.2', 'sp|Q1.1'])
    expect(w.eingebracht.filter((e) => e.lk)).toHaveLength(8)
  })
  it('nimmt keine Kurse mit 0 Punkten und warnt bei Pflichtkursen mit 0', () => {
    const alle = zehnKurse(10)
    alle.find((e) => e.id === 'd|Q1.1')!.punkte = 0
    const w = waehleKurse(alle)
    expect(w.fehler.join(' ')).toContain('0 Punkte')
  })
  it('nimmt selbst markierte Pflichtkurse immer mit', () => {
    const alle = zehnKurse(12)
    const sp = alle.find((e) => e.id === 'sp|Q1.1')!
    sp.punkte = 3
    sp.pflicht = true
    expect(waehleKurse(alle).eingebracht).toContain(sp)
  })
})

describe('Block II', () => {
  const alle = (p: number) => ([1, 2, 3] as const).map((fach) => ({ fach, schriftlich: p })).concat([{ fach: 4 as const, muendlich: p } as never])
  it('alle Prüfungen mit 10 Punkten ergeben 200', () => {
    expect(blockII(alle(10))).toMatchObject({ EII: 200, ok: true })
  })
  it('gewichtet schriftlich und mündlich im Verhältnis 2 : 1', () => {
    expect(fachErgebnis({ fach: 1, schriftlich: 12, muendlich: 9 })).toBe(11)
  })
  it('prüft Mindestpunkte und zwei Fächer mit je 25 Punkten, darunter ein LK', () => {
    const r = blockII([
      { fach: 1, schriftlich: 3 },
      { fach: 2, schriftlich: 4 },
      { fach: 3, schriftlich: 12 },
      { fach: 4, muendlich: 12 },
    ])
    expect(r.EII).toBe(155)
    expect(r.ok).toBe(false)
    expect(r.gruende.join(' ')).toContain('darunter ein LK')
  })
  it('rechnet mit besonderer Lernleistung alles vierfach', () => {
    expect(blockII(alle(10), 10).EII).toBe(200)
  })
})

describe('Abinote', () => {
  it.each([
    [600, 2.3],
    [822, 1.1],
    [823, 1.0],
    [900, 1.0],
    [300, 4.0],
  ])('E = %i → %s', (E, n) => expect(abinote(E)).toBe(n))
  it('unter 300 Punkten nicht bestanden', () => expect(abinote(299)).toBeNull())
  it('Mindestpunkte für eine Zielnote', () => {
    expect(mindestPunkte(1.8)).toBe(679)
    expect(abinote(678)).toBe(1.9)
    expect(mindestPunkte(1.0)).toBe(823)
  })
})

describe('Was muss ich schaffen?', () => {
  it('teilt die nötigen Punkte 2 : 1 auf und rechnet die offenen Halbjahre aus', () => {
    const e = zehnKurse(10)
    e.filter((x) => x.halbjahr.startsWith('Q2')).forEach((x) => (x.offen = true))
    const z = wasMussIch(1.8, e)!
    expect(z.E).toBe(679)
    expect(z.EI + z.EII).toBeGreaterThanOrEqual(679)
    expect(z.EI).toBe(453)
    // Q1 fest mit 10 (P = 240 von S = 48), Rest offen: nötig ⌈452,5·48/40⌉ = 543 → (543 − 240) / 24 = 12,625
    expect(z.schnittOffen).toBeCloseTo(12.625)
    expect(z.schnittPruefung).toBeCloseTo(11.3)
    expect(z.erreichbar).toBe(true)
  })
  it('verschiebt Punkte zwischen Block I und Prüfungen', () => {
    const e = zehnKurse(10)
    const mehrPruefung = wasMussIch(1.8, e, -1)!
    expect(mehrPruefung.EII).toBeGreaterThan(wasMussIch(1.8, e, 0)!.EII)
  })
})
