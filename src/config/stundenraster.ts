// Standard-Stundenraster. Wird bei der Ersteinrichtung als Startwert kopiert
// und ist danach in der App unter „Mehr → Stundenraster“ frei änderbar.

export interface RasterStunde {
  nr: number
  beginn: string // "HH:MM"
  ende: string
}

export const STANDARD_RASTER: RasterStunde[] = [
  { nr: 1, beginn: '07:55', ende: '08:40' },
  { nr: 2, beginn: '08:45', ende: '09:30' },
  { nr: 3, beginn: '09:50', ende: '10:35' },
  { nr: 4, beginn: '10:40', ende: '11:25' },
  { nr: 5, beginn: '11:45', ende: '12:30' },
  { nr: 6, beginn: '12:35', ende: '13:20' },
  { nr: 7, beginn: '13:25', ende: '14:10' },
  { nr: 8, beginn: '14:30', ende: '15:15' },
  { nr: 9, beginn: '15:20', ende: '16:05' },
  { nr: 10, beginn: '16:10', ende: '16:55' },
]

// Lücken zwischen zwei Stunden ab dieser Länge gelten als „freie Zeit“
// und bekommen einen Nutzungsvorschlag (Freistunde oder lange Pause).
export const FREIE_ZEIT_AB_MIN = 25

export const WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
export const WOCHENTAGE_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
