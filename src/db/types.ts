// Datenmodell der App. Alle Daten liegen nur lokal im Browser (IndexedDB).
// Phase 1 nutzt Einstellungen, Kurse, Stundenplan, Änderungen und Termine.
// Die übrigen Tabellen sind schon angelegt, damit spätere Phasen nichts umbauen müssen.

import type { Bereich } from '../config/bereiche'
import type { RasterStunde } from '../config/stundenraster'

export type Woche = 'A' | 'B'
export type Belastung = 'leicht' | 'mittel' | 'hart'
export type Sportart = 'volleyball' | 'badminton' | 'laufen' | 'gym'
export type TerminTyp = Sportart | 'klavier' | 'spiel' | 'lernen' | 'sonstiges'

export interface Einstellungen {
  id: 'app'
  einrichtungFertig: boolean
  stufe: 'EF' | 'Q1' | 'Q2'
  abiJahr: number
  raster: RasterStunde[]
  abWochen: boolean
  // Ein Montag, von dem bekannt ist, ob A- oder B-Woche war.
  abReferenz: { montag: string; woche: Woche }
  schulwegMin: number
  fertigmachenMin: number
  schlafZielMin: number
  aufstehenFrei: string
  abendAb: string
  theme: 'system' | 'hell' | 'dunkel'
  erinnerungen: boolean
  farben: Partial<Record<Bereich, { hell: string; dunkel: string }>>
}

export interface Kurs {
  id: string
  fach: string // z. B. "Mathematik"
  kuerzel: string // z. B. "M"
  art: 'LK' | 'GK' | 'ZK' | 'PK'
  lehrkraft?: string
  abiFach?: 1 | 2 | 3 | 4
}

export interface StundenplanEintrag {
  id: string
  wochentag: number // 1 = Montag … 5 = Freitag
  stundeNr: number
  kursId: string
  raum?: string
  woche: 'alle' | Woche
}

export interface Aenderung {
  id: string
  datum: string // "JJJJ-MM-TT"
  stundeNr: number
  typ: 'ausfall' | 'vertretung' | 'raum'
  raum?: string
  lehrkraft?: string
  notiz?: string
}

export interface Termin {
  id: string
  titel: string
  bereich: Bereich
  typ: TerminTyp
  beginn: string // "HH:MM"
  ende: string
  datum?: string // Einzeltermin
  wiederholung?: { wochentage: number[]; ab?: string; bis?: string }
  ort?: string
  fest: boolean
  belastung?: Belastung
  notiz?: string
  ausfall?: string[] // Daten, an denen ein wöchentlicher Termin nicht stattfindet
  serieId?: string // Einzeltermin, der aus einem wöchentlichen Termin verschoben wurde
  klausurId?: string // Lernblock aus dem Lernplan-Generator
}

// --- ab Phase 2 ---
export interface Aufgabe {
  id: string
  kursId?: string
  titel: string
  faellig: string
  erledigt: boolean
  dauerMin?: number
}

export interface Klausur {
  id: string
  kursId: string
  datum: string
  stundeNr?: number
  themen: string[]
  notiz?: string
}

export interface SchlafLog {
  id: string
  datum: string // Datum des Aufstehens
  bett: string
  auf: string
  gefuehl: 1 | 2 | 3 | 4 | 5
}

export interface DehnLog {
  id: string
  datum: string
  routineId: string
}

// --- ab Phase 3 ---
export interface Note {
  id: string
  kursId: string
  halbjahr: 'Q1.1' | 'Q1.2' | 'Q2.1' | 'Q2.2'
  punkte: number
  prognose: boolean
}

export interface Workout {
  id: string
  datum: string
  vorlageId?: string
  saetze: { uebung: string; wdh: number; gewicht: number }[]
}

export interface Spiel {
  id: string
  sportart: Sportart
  datum: string
  gegner?: string
  ort?: string
  ergebnis?: { eigen: number; gegner: number }[]
  notiz?: string
}
