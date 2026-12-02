// Feste Beispieldaten für die Tests (keine echten Daten).
import { standardEinstellungen } from '../db/db'
import type { Kurs, StundenplanEintrag, Termin } from '../db/types'
import type { TagesDaten } from './zeitleiste'

export const MONTAG = new Date(2026, 11, 7) // 7.12.2026, ein Montag

export const KURSE: Kurs[] = [
  { id: 'm', fach: 'Mathematik', kuerzel: 'M', art: 'LK', abiFach: 1 },
  { id: 'ph', fach: 'Physik', kuerzel: 'PH', art: 'LK', abiFach: 2 },
  { id: 'd', fach: 'Deutsch', kuerzel: 'D', art: 'GK' },
  { id: 'e', fach: 'Englisch', kuerzel: 'E', art: 'GK' },
]

export function plan(...eintraege: [number, number, string, ('alle' | 'A' | 'B')?, string?][]): StundenplanEintrag[] {
  return eintraege.map(([wochentag, stundeNr, kursId, woche, raum], i) => ({
    id: `s${i}`,
    wochentag,
    stundeNr,
    kursId,
    woche: woche ?? 'alle',
    raum: raum ?? (kursId === 'm' ? 'R101' : undefined),
  }))
}

export const VOLLEYBALL: Termin = {
  id: 'vb',
  titel: 'Volleyball',
  bereich: 'training',
  typ: 'volleyball',
  beginn: '18:00',
  ende: '20:00',
  wiederholung: { wochentage: [1, 4] },
  fest: true,
  belastung: 'hart',
}

export function tagesDaten(teil: Partial<TagesDaten> = {}): TagesDaten {
  const einstellungen = standardEinstellungen(MONTAG)
  einstellungen.abReferenz = { montag: '2026-12-07', woche: 'A' }
  return {
    einstellungen,
    kurse: KURSE,
    stundenplan: plan(
      [1, 1, 'm'],
      [1, 2, 'm'],
      [1, 4, 'd'],
      [1, 5, 'ph'],
      [1, 6, 'ph'],
      [2, 1, 'e'],
      [2, 2, 'd'],
    ),
    aenderungen: [],
    termine: [VOLLEYBALL],
    ...teil,
  }
}
