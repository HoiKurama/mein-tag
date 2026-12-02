import type { Aufgabe, Belastung, Klausur, SchlafLog, Termin } from '../../db/types'
import type { TagesDaten } from '../zeitleiste'

export interface Kontext {
  jetzt: Date
  daten: TagesDaten
  aufgaben: Aufgabe[]
  klausuren: Klausur[]
  schlaf: SchlafLog[]
}

/** Was „Übernehmen“ im Planer ändert. */
export type Aktion =
  | { typ: 'anlegen'; termin: Omit<Termin, 'id'> }
  | { typ: 'streichen'; terminId: string; datum: string } // wöchentlich: nur an diesem Tag
  | { typ: 'belastung'; terminId: string; datum: string; belastung: Belastung }

export interface Vorschlag {
  id: string // enthält das Datum, damit „Ignorieren“ nur für diesen Tag gilt
  regel: string
  titel: string
  grund: string
  aktion?: Aktion
  prio: number // kleiner = wichtiger
}

export type Regel = (k: Kontext) => Vorschlag[]
