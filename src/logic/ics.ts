// Kalenderdateien (.ics, iCalendar RFC 5545): Export für Apple Kalender und Import aus anderen Kalendern.
import type { Termin } from '../db/types'
import { hhmm, minuten, plusTage, toISO, wochentag } from './zeit'
import type { Block } from './zeitleiste'

// ---------- Export ----------

function icsZeit(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function escape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Zeilen länger als 75 Byte werden umbrochen (Fortsetzung beginnt mit Leerzeichen). */
export function falte(zeile: string): string {
  const enc = new TextEncoder()
  if (enc.encode(zeile).length <= 75) return zeile
  const teile: string[] = []
  let aktuell = ''
  let bytes = 0
  for (const zeichen of zeile) {
    const b = enc.encode(zeichen).length
    const grenze = teile.length === 0 ? 75 : 74 // Folgezeilen haben ein führendes Leerzeichen
    if (bytes + b > grenze) {
      teile.push(aktuell)
      aktuell = ''
      bytes = 0
    }
    aktuell += zeichen
    bytes += b
  }
  teile.push(aktuell)
  return teile.join('\r\n ')
}

export interface ExportTag {
  datum: Date
  bloecke: Block[]
}

export function erzeugeIcs(tage: ExportTag[], bereichName: (b: Block) => string, jetzt = new Date()): string {
  const z: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mein Tag//DE', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Mein Tag']
  for (const tag of tage) {
    const iso = toISO(tag.datum)
    for (const b of tag.bloecke) {
      if (b.art !== 'unterricht' && b.art !== 'termin') continue
      const start = new Date(tag.datum.getFullYear(), tag.datum.getMonth(), tag.datum.getDate(), Math.floor(b.start / 60), b.start % 60)
      const ende = new Date(tag.datum.getFullYear(), tag.datum.getMonth(), tag.datum.getDate(), Math.floor(b.ende / 60), b.ende % 60)
      z.push(
        'BEGIN:VEVENT',
        `UID:${b.id}-${iso}@mein-tag`,
        `DTSTAMP:${icsZeit(jetzt)}`,
        `DTSTART:${icsZeit(start)}`,
        `DTEND:${icsZeit(ende)}`,
        `SUMMARY:${escape(b.titel)}`,
      )
      if (b.ort) z.push(`LOCATION:${escape(b.art === 'unterricht' ? `Raum ${b.ort}` : b.ort)}`)
      if (b.info) z.push(`DESCRIPTION:${escape(b.info)}`)
      z.push(`CATEGORIES:${escape(bereichName(b))}`, 'END:VEVENT')
    }
  }
  z.push('END:VCALENDAR')
  return z.map(falte).join('\r\n') + '\r\n'
}

// ---------- Import ----------

export interface ImportTermin {
  titel: string
  ort?: string
  beginn: string
  ende: string
  datum?: string
  wiederholung?: Termin['wiederholung']
  ausfall?: string[]
  hinweis?: string
}

export interface ImportErgebnis {
  termine: ImportTermin[]
  uebersprungen: number // ganztägige oder unlesbare Einträge
}

interface Eigenschaft {
  name: string
  params: Record<string, string>
  wert: string
}

function zeilen(text: string): string[] {
  return text.replace(/\r\n|\r/g, '\n').replace(/\n[ \t]/g, '').split('\n').filter(Boolean)
}

function lies(zeile: string): Eigenschaft {
  const doppel = zeile.indexOf(':')
  const kopf = zeile.slice(0, doppel)
  const [name, ...ps] = kopf.split(';')
  const params: Record<string, string> = {}
  for (const p of ps) {
    const [k, v] = p.split('=')
    params[k.toUpperCase()] = v
  }
  return { name: name.toUpperCase(), params, wert: zeile.slice(doppel + 1) }
}

function unescape(t: string): string {
  return t.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1')
}

/** "20261207T080000Z" (UTC) oder "20261207T080000" (Ortszeit) → Date. Ganztägig ("20261207") → null. */
function datumAus(e: Eigenschaft): Date | null {
  const m = e.wert.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/)
  if (!m || !m[4]) return null
  const [, y, mo, d, h, mi, s = '0', utc] = m
  if (utc) return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s))
  return new Date(+y, +mo - 1, +d, +h, +mi, +s)
}

function tagAus(wert: string): string {
  return `${wert.slice(0, 4)}-${wert.slice(4, 6)}-${wert.slice(6, 8)}`
}

const TAGE: Record<string, number> = { MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6, SU: 7 }

export function leseIcs(text: string): ImportErgebnis {
  const termine: ImportTermin[] = []
  let uebersprungen = 0
  let ev: Eigenschaft[] | null = null

  for (const z of zeilen(text)) {
    if (z === 'BEGIN:VEVENT') {
      ev = []
      continue
    }
    if (z === 'END:VEVENT' && ev) {
      const p = (n: string) => ev!.find((x) => x.name === n)
      const dtStart = p('DTSTART')
      const start = dtStart ? datumAus(dtStart) : null
      if (!start) {
        uebersprungen++
        ev = null
        continue
      }
      const dtEnde = p('DTEND')
      const ende = dtEnde ? datumAus(dtEnde) : null
      const dauerMin = ende ? Math.round((ende.getTime() - start.getTime()) / 60000) : 60
      const beginnMin = start.getHours() * 60 + start.getMinutes()
      const t: ImportTermin = {
        titel: unescape(p('SUMMARY')?.wert ?? 'Termin'),
        ort: p('LOCATION') ? unescape(p('LOCATION')!.wert) : undefined,
        beginn: hhmm(beginnMin),
        ende: hhmm(Math.min(beginnMin + dauerMin, 24 * 60 - 1)),
      }
      const rrule = p('RRULE')
      if (rrule) {
        const r = Object.fromEntries(rrule.wert.split(';').map((x) => x.split('=')))
        if (r.FREQ === 'WEEKLY' && (!r.INTERVAL || r.INTERVAL === '1')) {
          const wochentage = r.BYDAY ? r.BYDAY.split(',').map((x: string) => TAGE[x.slice(-2)]).filter(Boolean) : [wochentag(start)]
          let bis: string | undefined = r.UNTIL ? tagAus(r.UNTIL) : undefined
          if (!bis && r.COUNT) bis = toISO(plusTage(start, Math.ceil(Number(r.COUNT) / wochentage.length) * 7 - 1))
          t.wiederholung = { wochentage, ab: toISO(start), bis }
          const ex = ev.filter((x) => x.name === 'EXDATE').flatMap((x) => x.wert.split(',')).map(tagAus)
          if (ex.length) t.ausfall = ex
        } else {
          t.datum = toISO(start)
          t.hinweis = 'Wiederholung wird nicht unterstützt, nur der erste Termin wurde übernommen.'
        }
      } else {
        t.datum = toISO(start)
      }
      termine.push(t)
      ev = null
      continue
    }
    if (ev) ev.push(lies(z))
  }
  return { termine, uebersprungen }
}

/** Zum Vergleichen in Tests und Vorschau: Minuten eines Termins. */
export const dauer = (t: ImportTermin) => minuten(t.ende) - minuten(t.beginn)
