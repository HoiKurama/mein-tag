import Dexie, { type EntityTable } from 'dexie'
import type {
  Aenderung,
  Aufgabe,
  DehnLog,
  Einstellungen,
  Klausur,
  Kurs,
  GymPlan,
  Note,
  SchlafLog,
  Spiel,
  StundenplanEintrag,
  Termin,
  Workout,
} from './types'
import { STANDARD_RASTER } from '../config/stundenraster'
import { STANDARD } from '../config/standards'
import { montagDerWoche, toISO } from '../logic/zeit'

export class MeinTagDB extends Dexie {
  einstellungen!: EntityTable<Einstellungen, 'id'>
  kurse!: EntityTable<Kurs, 'id'>
  stundenplan!: EntityTable<StundenplanEintrag, 'id'>
  aenderungen!: EntityTable<Aenderung, 'id'>
  termine!: EntityTable<Termin, 'id'>
  aufgaben!: EntityTable<Aufgabe, 'id'>
  klausuren!: EntityTable<Klausur, 'id'>
  schlaf!: EntityTable<SchlafLog, 'id'>
  dehnen!: EntityTable<DehnLog, 'id'>
  noten!: EntityTable<Note, 'id'>
  workouts!: EntityTable<Workout, 'id'>
  spiele!: EntityTable<Spiel, 'id'>
  gymPlaene!: EntityTable<GymPlan, 'id'>

  constructor(name = 'mein-tag') {
    super(name)
    this.version(1).stores({
      einstellungen: 'id',
      kurse: 'id',
      stundenplan: 'id, wochentag',
      aenderungen: 'id, datum',
      termine: 'id, datum',
      aufgaben: 'id, faellig',
      klausuren: 'id, datum',
      schlaf: 'id, datum',
      dehnen: 'id, datum',
      noten: 'id, kursId',
      workouts: 'id, datum',
      spiele: 'id, datum',
    })
    // Phase 3: Gym-Pläne als eigene Tabelle
    this.version(2).stores({ gymPlaene: 'id' })
  }
}

export const TABELLEN = [
  'einstellungen',
  'kurse',
  'stundenplan',
  'aenderungen',
  'termine',
  'aufgaben',
  'klausuren',
  'schlaf',
  'dehnen',
  'noten',
  'workouts',
  'spiele',
  'gymPlaene',
] as const
export type TabellenName = (typeof TABELLEN)[number]

export const db = new MeinTagDB()

export function standardEinstellungen(heute = new Date()): Einstellungen {
  return {
    id: 'app',
    einrichtungFertig: false,
    stufe: STANDARD.stufe,
    abiJahr: heute.getMonth() >= 7 ? heute.getFullYear() + 2 : heute.getFullYear() + 1,
    raster: STANDARD_RASTER.map((s) => ({ ...s })),
    abWochen: false,
    abReferenz: { montag: toISO(montagDerWoche(heute)), woche: 'A' },
    schulwegMin: STANDARD.schulwegMin,
    fertigmachenMin: STANDARD.fertigmachenMin,
    schlafZielMin: STANDARD.schlafZielMin,
    aufstehenFrei: STANDARD.aufstehenFrei,
    abendAb: STANDARD.abendAb,
    theme: 'system',
    erinnerungen: true,
    farben: {},
  }
}

export function neueId(): string {
  return crypto.randomUUID()
}
