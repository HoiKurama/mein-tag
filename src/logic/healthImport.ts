// Schlafdaten aus einem iPhone-Kurzbefehl (Apple Health, z. B. von der Amazfit-Uhr über Zepp) lesen.
// Der Kurzbefehl liefert einen kurzen Text, z. B. über die Zwischenablage oder als Import-Adresse:
//   mein-tag:schlaf?bett=23:10&auf=06:40&datum=2026-12-03
// Erlaubt sind auch Zeilen wie "bett=23.10" oder ein Datum als 03.12.2026.

import { schlafDauer } from './schlafLog'
import { toISO } from './zeit'

export interface HealthSchlaf {
  datum: string // Tag des Aufstehens
  bett: string
  auf: string
  dauerMin: number
}

export type HealthErgebnis = { ok: true; schlaf: HealthSchlaf } | { ok: false; fehler: string }

function uhrzeit(wert?: string): string | null {
  const m = wert?.trim().match(/^(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?$/)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

function datum(wert: string | undefined, heute: Date): string | null {
  if (!wert) return toISO(heute)
  const iso = wert.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (iso) return wert.trim()
  const de = wert.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/)
  if (de) return `${de[3]}-${de[2].padStart(2, '0')}-${de[1].padStart(2, '0')}`
  return null
}

export function leseHealthText(text: string, heute = new Date()): HealthErgebnis {
  // alles nach dem ersten "?" nehmen, falls es eine Adresse ist
  const teil = text.includes('?') ? text.slice(text.indexOf('?') + 1) : text
  const werte: Record<string, string> = {}
  for (const paar of teil.split(/[&;\n]/)) {
    const [k, ...v] = paar.split('=')
    if (k && v.length) werte[k.trim().toLowerCase()] = decodeURIComponent(v.join('=').trim())
  }
  if (!('bett' in werte) && !('auf' in werte)) {
    return { ok: false, fehler: 'In der Zwischenablage stehen keine Schlafdaten. Starte zuerst den Kurzbefehl „Mein Tag Schlaf“.' }
  }
  const bett = uhrzeit(werte.bett)
  const auf = uhrzeit(werte.auf)
  if (!bett || !auf) return { ok: false, fehler: 'Die Uhrzeiten konnte die App nicht lesen. Erwartet wird z. B. bett=23:10 und auf=06:40.' }
  const tag = datum(werte.datum, heute)
  if (!tag) return { ok: false, fehler: 'Das Datum konnte die App nicht lesen.' }
  const dauerMin = schlafDauer(bett, auf)
  if (dauerMin < 120 || dauerMin > 16 * 60) {
    return { ok: false, fehler: `Das wären ${Math.round(dauerMin / 6) / 10} Stunden Schlaf. Bitte im Kurzbefehl prüfen, ob die richtigen Werte kommen.` }
  }
  return { ok: true, schlaf: { datum: tag, bett, auf, dauerMin } }
}
