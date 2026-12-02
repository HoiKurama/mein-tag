// Startwerte für Einstellungen. Alles davon ist in der App änderbar.

export const STANDARD = {
  stufe: 'Q1' as const,
  schulwegMin: 25,
  fertigmachenMin: 35, // vom Wecker bis zur Haustür
  schlafZielMin: 9 * 60, // Empfehlung für Jugendliche: 8–10 h
  aufstehenFrei: '08:30', // Weckzeit an Tagen ohne Schule
  abendAb: '21:00', // ab hier erscheint die Abendroutine
}

// Vorlagen für Sport und feste Freizeittermine im Einrichtungs-Assistenten.
export interface SportVorlage {
  typ: 'volleyball' | 'badminton' | 'laufen' | 'gym' | 'klavier'
  titel: string
  bereich: 'training' | 'freizeit'
  belastung?: 'leicht' | 'mittel' | 'hart'
  fest: boolean // feste Termine (Verein, Unterricht) sind im Planer gesperrt
}

export const SPORT_VORLAGEN: SportVorlage[] = [
  { typ: 'volleyball', titel: 'Volleyball', bereich: 'training', belastung: 'hart', fest: true },
  { typ: 'badminton', titel: 'Badminton', bereich: 'training', belastung: 'mittel', fest: true },
  { typ: 'laufen', titel: 'Laufen', bereich: 'training', belastung: 'mittel', fest: false },
  { typ: 'gym', titel: 'Gym', bereich: 'training', belastung: 'mittel', fest: false },
  { typ: 'klavier', titel: 'Klavierstunde', bereich: 'freizeit', fest: true },
]
