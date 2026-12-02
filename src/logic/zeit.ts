// Kleine Helfer für Uhrzeiten und Daten. Alles in lokaler Zeit.

/** "07:55" → 475 (Minuten seit Mitternacht) */
export function minuten(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** 475 → "07:55"; Werte über 24 h oder unter 0 werden in den Tag gefaltet. */
export function hhmm(min: number): string {
  const t = ((Math.round(min) % 1440) + 1440) % 1440
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

/** Dauer als "1 h 25 min" oder "40 min" */
export function dauerText(min: number): string {
  const m = Math.max(0, Math.round(min))
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r === 0 ? `${h} h` : `${h} h ${r} min`
}

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function vonISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** 1 = Montag … 7 = Sonntag */
export function wochentag(d: Date): number {
  return ((d.getDay() + 6) % 7) + 1
}

export function plusTage(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() + n)
  return x
}

export function montagDerWoche(d: Date): Date {
  return plusTage(d, 1 - wochentag(d))
}

export function minutenJetzt(d: Date): number {
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60
}

/** Ganze Tage zwischen zwei Daten (ohne Uhrzeit, sommerzeitfest). */
export function tageZwischen(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((ub - ua) / 86400000)
}
