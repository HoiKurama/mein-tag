// Vorlagen für typische Tage. Beim Anwenden entstehen flexible Einzeltermine für den gewählten Tag,
// die man danach im Planer verschieben kann. Unterricht und feste Termine bleiben, wie sie sind.
import type { Bereich } from './bereiche'
import type { Belastung, TerminTyp } from '../db/types'

export interface VorlagenBlock {
  titel: string
  bereich: Bereich
  typ: TerminTyp
  beginn: string
  ende: string
  belastung?: Belastung
}

export interface Tagesvorlage {
  id: string
  name: string
  beschreibung: string
  bloecke: VorlagenBlock[]
}

export const TAGESVORLAGEN: Tagesvorlage[] = [
  {
    id: 'schultag',
    name: 'Schultag',
    beschreibung: 'Hausaufgaben am Nachmittag, abends Dehnen',
    bloecke: [
      { titel: 'Hausaufgaben', bereich: 'lernen', typ: 'lernen', beginn: '15:30', ende: '16:30' },
      { titel: 'Freizeit', bereich: 'freizeit', typ: 'sonstiges', beginn: '17:00', ende: '18:00' },
      { titel: 'Dehnen', bereich: 'training', typ: 'sonstiges', beginn: '21:00', ende: '21:15', belastung: 'leicht' },
    ],
  },
  {
    id: 'spieltag',
    name: 'Spieltag',
    beschreibung: 'Tasche packen, Spiel, danach locker dehnen',
    bloecke: [
      { titel: 'Tasche packen', bereich: 'freizeit', typ: 'sonstiges', beginn: '08:00', ende: '08:15' },
      { titel: 'Spiel', bereich: 'training', typ: 'spiel', beginn: '10:00', ende: '15:00', belastung: 'hart' },
      { titel: 'Dehnen', bereich: 'training', typ: 'sonstiges', beginn: '20:30', ende: '20:45', belastung: 'leicht' },
    ],
  },
  {
    id: 'wochenende',
    name: 'Wochenende',
    beschreibung: 'Ein Lernblock am Vormittag, Laufen, viel Freizeit',
    bloecke: [
      { titel: 'Lernen', bereich: 'lernen', typ: 'lernen', beginn: '10:00', ende: '11:30' },
      { titel: 'Laufen', bereich: 'training', typ: 'laufen', beginn: '16:00', ende: '16:45', belastung: 'mittel' },
      { titel: 'Freizeit', bereich: 'freizeit', typ: 'sonstiges', beginn: '17:00', ende: '19:00' },
    ],
  },
  {
    id: 'klausurwoche',
    name: 'Klausurwoche',
    beschreibung: 'Zwei Lernblöcke, Training nur leicht',
    bloecke: [
      { titel: 'Lernblock', bereich: 'lernen', typ: 'lernen', beginn: '15:00', ende: '16:30' },
      { titel: 'Lernblock', bereich: 'lernen', typ: 'lernen', beginn: '17:00', ende: '18:00' },
      { titel: 'Dehnen', bereich: 'training', typ: 'sonstiges', beginn: '21:00', ende: '21:15', belastung: 'leicht' },
    ],
  },
]

// Darstellung im Planer
export const PLANER = {
  tagVon: 6 * 60, // sichtbarer Bereich, wird erweitert, wenn Termine außerhalb liegen
  tagBis: 23 * 60,
  rasterMin: 15, // Verschieben rastet auf 15 Minuten ein
  pxProMinTag: 1.25,
  pxProMinWoche: 0.75,
}
