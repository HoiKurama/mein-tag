// Baut aus Stundenplan, Stundenraster, Änderungen und Terminen die Zeitleiste eines Tages.
// Reine Funktion ohne Datenbank, damit sie gut testbar ist.

import type { Bereich } from '../config/bereiche'
import { FREIE_ZEIT_AB_MIN } from '../config/stundenraster'
import type { Aenderung, Einstellungen, Kurs, StundenplanEintrag, Termin } from '../db/types'
import { abWoche } from './abwoche'
import { schlafPlan } from './schlaf'
import { minuten, plusTage, toISO, wochentag } from './zeit'

export interface TagesDaten {
  einstellungen: Einstellungen
  kurse: Kurs[]
  stundenplan: StundenplanEintrag[]
  aenderungen: Aenderung[]
  termine: Termin[]
}

export type BlockArt = 'unterricht' | 'ausfall' | 'frei' | 'pause' | 'termin' | 'schlaf'

export interface Block {
  id: string
  art: BlockArt
  bereich: Bereich | null
  start: number // Minuten seit Mitternacht
  ende: number
  titel: string
  kurz?: string // Kürzel für enge Ansichten (Wochenplaner)
  ort?: string
  info?: string
  kursId?: string
  stundeNr?: string // "3" oder "3–4" bei Doppelstunden
  terminId?: string
  fest: boolean
}

export interface Stunde {
  stundeNr: number
  start: number
  ende: number
  kurs?: Kurs
  eintrag: StundenplanEintrag
  raum?: string
  aenderung?: Aenderung
  faelltAus: boolean
}

/** Alle Unterrichtsstunden eines Tages, mit eingetragenen Änderungen (Ausfall, Vertretung, Raum). */
export function stundenAm(datum: Date, d: TagesDaten): Stunde[] {
  const wt = wochentag(datum)
  if (wt > 5) return []
  const woche = d.einstellungen.abWochen ? abWoche(datum, d.einstellungen.abReferenz) : null
  const iso = toISO(datum)
  const belegt = new Set<number>()
  const stunden: Stunde[] = []

  for (const e of d.stundenplan) {
    if (e.wochentag !== wt) continue
    if (e.woche !== 'alle' && woche !== null && e.woche !== woche) continue
    if (belegt.has(e.stundeNr)) continue
    const slot = d.einstellungen.raster.find((r) => r.nr === e.stundeNr)
    if (!slot) continue
    belegt.add(e.stundeNr)
    const aenderung = d.aenderungen.find((a) => a.datum === iso && a.stundeNr === e.stundeNr)
    stunden.push({
      stundeNr: e.stundeNr,
      start: minuten(slot.beginn),
      ende: minuten(slot.ende),
      kurs: d.kurse.find((k) => k.id === e.kursId),
      eintrag: e,
      raum: aenderung?.raum || e.raum,
      aenderung,
      faelltAus: aenderung?.typ === 'ausfall',
    })
  }
  return stunden.sort((a, b) => a.start - b.start)
}

export function termineAm(datum: Date, termine: Termin[]): Termin[] {
  const iso = toISO(datum)
  const wt = wochentag(datum)
  return termine.filter((t) => {
    if (t.datum) return t.datum === iso
    if (t.ausfall?.includes(iso)) return false
    const w = t.wiederholung
    if (!w || !w.wochentage.includes(wt)) return false
    if (w.ab && iso < w.ab) return false
    if (w.bis && iso > w.bis) return false
    return true
  })
}

/** Beginn der ersten stattfindenden Stunde oder null an freien Tagen. */
export function ersterUnterricht(datum: Date, d: TagesDaten): number | null {
  const s = stundenAm(datum, d).find((x) => !x.faelltAus)
  return s ? s.start : null
}

function kursName(k?: Kurs): string {
  return k ? k.fach : 'Unterricht'
}

export function zeitleiste(datum: Date, d: TagesDaten): Block[] {
  const bloecke: Block[] = []
  const stunden = stundenAm(datum, d)
  const gehalten = stunden.filter((s) => !s.faelltAus)

  // Unterricht; direkt aufeinanderfolgende Stunden desselben Kurses werden zur Doppelstunde.
  for (let i = 0; i < gehalten.length; i++) {
    const s = gehalten[i]
    const letzter = bloecke[bloecke.length - 1]
    const lueckeZumLetzten = letzter ? s.start - letzter.ende : Infinity
    if (
      letzter &&
      letzter.art === 'unterricht' &&
      letzter.kursId === s.kurs?.id &&
      lueckeZumLetzten < FREIE_ZEIT_AB_MIN &&
      (letzter.ort ?? '') === (s.raum ?? '')
    ) {
      letzter.ende = s.ende
      letzter.stundeNr = `${letzter.stundeNr!.split('–')[0]}–${s.stundeNr}`
      continue
    }
    bloecke.push({
      id: `u-${s.eintrag.id}`,
      art: 'unterricht',
      bereich: 'schule',
      start: s.start,
      ende: s.ende,
      titel: kursName(s.kurs),
      kurz: s.kurs?.kuerzel,
      ort: s.raum,
      info:
        s.aenderung?.typ === 'vertretung'
          ? `Vertretung${s.aenderung.lehrkraft ? ` bei ${s.aenderung.lehrkraft}` : ''}`
          : s.aenderung?.typ === 'raum'
            ? 'Raumänderung'
            : undefined,
      kursId: s.kurs?.id,
      stundeNr: String(s.stundeNr),
      fest: true,
    })
  }

  // Lücken zwischen gehaltenen Stunden: kurze Pause oder freie Zeit.
  const unterricht = bloecke.filter((b) => b.art === 'unterricht')
  for (let i = 0; i + 1 < unterricht.length; i++) {
    const a = unterricht[i]
    const b = unterricht[i + 1]
    const luecke = b.start - a.ende
    if (luecke <= 0) continue
    const ausfaelle = stunden.filter((s) => s.faelltAus && s.start >= a.ende && s.ende <= b.start)
    const leererSlot = d.einstellungen.raster.some(
      (r) => minuten(r.beginn) >= a.ende && minuten(r.ende) <= b.start,
    )
    if (luecke >= FREIE_ZEIT_AB_MIN) {
      bloecke.push({
        id: `f-${a.id}`,
        art: 'frei',
        bereich: null,
        start: a.ende,
        ende: b.start,
        titel: leererSlot ? 'Freistunde' : 'Lange Pause',
        info: ausfaelle.length
          ? `${ausfaelle.map((s) => kursName(s.kurs)).join(', ')} entfällt`
          : undefined,
        fest: false,
      })
    } else {
      bloecke.push({
        id: `p-${a.id}`,
        art: 'pause',
        bereich: null,
        start: a.ende,
        ende: b.start,
        titel: 'Pause',
        fest: true,
      })
    }
  }

  // Ausfälle vor der ersten oder nach der letzten Stunde: Der Schultag wird kürzer.
  const ersteStunde = gehalten[0]?.start ?? Infinity
  const letzteStunde = gehalten[gehalten.length - 1]?.ende ?? -Infinity
  for (const s of stunden) {
    if (!s.faelltAus) continue
    if (s.ende <= ersteStunde || s.start >= letzteStunde) {
      bloecke.push({
        id: `a-${s.eintrag.id}`,
        art: 'ausfall',
        bereich: null,
        start: s.start,
        ende: s.ende,
        titel: `${kursName(s.kurs)} entfällt`,
        kursId: s.kurs?.id,
        stundeNr: String(s.stundeNr),
        fest: false,
      })
    }
  }

  for (const t of termineAm(datum, d.termine)) {
    bloecke.push({
      id: `t-${t.id}`,
      art: 'termin',
      bereich: t.bereich,
      start: minuten(t.beginn),
      ende: minuten(t.ende),
      titel: t.titel,
      ort: t.ort,
      info: t.belastung ? `Belastung ${t.belastung}` : undefined,
      terminId: t.id,
      fest: t.fest,
    })
  }

  // Schlafenszeit am Abend, gerechnet vom nächsten Morgen aus.
  const plan = schlafPlan(datum, d)
  if (plan.bett >= 12 * 60) {
    bloecke.push({
      id: 'schlaf',
      art: 'schlaf',
      bereich: 'schlaf',
      start: plan.bett,
      ende: 24 * 60,
      titel: 'Schlafenszeit',
      info: `Wecker morgen ${plan.weckerText}`,
      fest: false,
    })
  }

  const rang: Record<BlockArt, number> = { unterricht: 0, ausfall: 1, frei: 2, pause: 3, termin: 4, schlaf: 5 }
  return bloecke.sort((a, b) => a.start - b.start || rang[a.art] - rang[b.art])
}

export interface JetztInfo {
  jetzt?: Block
  naechstes?: Block
}

/** Was läuft gerade, was kommt als Nächstes? Kurze Pausen werden beim „Als Nächstes“ übersprungen. */
export function jetztUndNaechstes(bloecke: Block[], jetztMin: number): JetztInfo {
  const laufend = bloecke.filter((b) => b.start <= jetztMin && jetztMin < b.ende && b.art !== 'ausfall')
  // Bei Überschneidung zählt der zuletzt begonnene Block.
  const jetzt = laufend.sort((a, b) => b.start - a.start)[0]
  const naechstes = bloecke.find(
    (b) => b.start > jetztMin && b.art !== 'pause' && b.art !== 'ausfall' && b.id !== jetzt?.id,
  )
  return { jetzt, naechstes }
}

/** Nächster Tag (ab morgen, höchstens 3 Wochen voraus), an dem ein Kurs Unterricht hat. Für Fälligkeiten. */
export function naechsteStunde(kursId: string, ab: Date, d: TagesDaten): Date | null {
  for (let i = 1; i <= 21; i++) {
    const tag = plusTage(ab, i)
    if (stundenAm(tag, d).some((s) => s.kurs?.id === kursId && !s.faelltAus)) return tag
  }
  return null
}

/** "3–4" → [3, 4] (Doppelstunde), "5" → [5] */
export function stundenNummern(nr?: string): number[] {
  const [a, b] = (nr ?? '').split('–').map(Number)
  if (!b) return [a]
  return Array.from({ length: b - a + 1 }, (_, i) => a + i)
}

export function morgen(datum: Date): Date {
  return plusTage(datum, 1)
}
