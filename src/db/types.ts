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
  abi?: AbiDaten
  ignorierteVorschlaege?: string[]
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
  packliste?: string[] // eigene Packliste, sonst Vorlage nach Typ
  gepackt?: Record<string, string[]> // je Datum: abgehakte Dinge
  spiel?: SpielInfo // nur bei typ 'spiel'
  ausfall?: string[] // Daten, an denen ein wöchentlicher Termin nicht stattfindet
  serieId?: string // Einzeltermin, der aus einem wöchentlichen Termin verschoben wurde
  klausurId?: string // Lernblock aus dem Lernplan-Generator
}

export interface SpielInfo {
  sportart: 'volleyball' | 'badminton'
  gegner?: string
  treffpunkt?: string // Uhrzeit "HH:MM"
  treffort?: string
  abfahrt?: string // Uhrzeit "HH:MM"
  heim?: boolean
  saetze?: { eigen: number; gegner: number }[]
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
  id: string // "kursId|Q1.1"
  kursId: string
  halbjahr: 'Q1.1' | 'Q1.2' | 'Q2.1' | 'Q2.2'
  punkte?: number
  prognose: boolean
  belegt?: boolean // false = Kurs in diesem Halbjahr nicht belegt
  pflicht?: boolean // muss eingebracht werden
  klausur?: number
  somi?: number
  klausurAnteil?: number // 0–100 Prozent
}

export interface AbiDaten {
  pruefungen: { fach: 1 | 2 | 3 | 4; schriftlich?: number; muendlich?: number }[]
  bll: number | null // besondere Lernleistung
  zielNote?: number
}

export interface GymPlan {
  id: string
  name: string
  beschreibung?: string
  kurz?: boolean
  uebungen: { name: string; saetze: number; wdh: number; einheit?: 'wdh' | 'sek'; pauseSek: number }[]
}

export interface WorkoutSatz {
  uebung: string
  wdh: number
  gewicht: number
  erledigt: boolean
}

export interface Workout {
  id: string
  datum: string
  vorlageId?: string // Id des Gym-Plans
  planName?: string
  start?: number // Zeitstempel
  dauerMin?: number
  fertig?: boolean
  saetze: WorkoutSatz[]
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
