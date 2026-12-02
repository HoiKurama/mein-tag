// Startvorlagen für Gym-Pläne. Werden beim ersten Öffnen in die Datenbank kopiert
// und sind danach in der App komplett bearbeitbar.

export interface GymUebung {
  name: string
  saetze: number
  wdh: number
  einheit?: 'wdh' | 'sek' // Plank & Co. in Sekunden
  pauseSek: number
}

export interface GymVorlage {
  id: string
  name: string
  beschreibung: string
  kurz?: boolean // Kurz-Session vor der Schule
  uebungen: GymUebung[]
}

const u = (name: string, saetze: number, wdh: number, pauseSek = 90, einheit?: 'sek'): GymUebung => ({ name, saetze, wdh, pauseSek, einheit })

export const GYM_VORLAGEN: GymVorlage[] = [
  {
    id: 'ganz-a',
    name: 'Ganzkörper A',
    beschreibung: '2–3× pro Woche im Wechsel mit B',
    uebungen: [u('Kniebeuge', 3, 8, 120), u('Bankdrücken', 3, 8, 120), u('Rudern am Kabel', 3, 10), u('Schulterdrücken', 3, 10), u('Rumänisches Kreuzheben', 3, 10, 120), u('Plank', 3, 45, 60, 'sek')],
  },
  {
    id: 'ganz-b',
    name: 'Ganzkörper B',
    beschreibung: '2–3× pro Woche im Wechsel mit A',
    uebungen: [u('Kreuzheben', 3, 5, 150), u('Latzug', 3, 8), u('Ausfallschritte', 3, 10), u('Liegestütze', 3, 12, 60), u('Face Pulls', 3, 12, 60), u('Wadenheben', 3, 15, 60)],
  },
  {
    id: 'ober',
    name: 'Oberkörper',
    beschreibung: 'Im Wechsel mit Unterkörper, 4× pro Woche',
    uebungen: [u('Bankdrücken', 4, 8, 120), u('Rudern am Kabel', 4, 10), u('Schulterdrücken', 3, 10), u('Latzug', 3, 10), u('Bizepscurls', 3, 12, 60), u('Trizepsdrücken', 3, 12, 60)],
  },
  {
    id: 'unter',
    name: 'Unterkörper',
    beschreibung: 'Im Wechsel mit Oberkörper. Nicht am Tag vor einem Spiel.',
    uebungen: [u('Kniebeuge', 4, 8, 150), u('Rumänisches Kreuzheben', 3, 10, 120), u('Beinpresse', 3, 12), u('Ausfallschritte', 3, 10), u('Wadenheben', 3, 15, 60), u('Plank', 3, 45, 60, 'sek')],
  },
  {
    id: 'kurz',
    name: 'Kurz vor der Schule',
    beschreibung: '30–35 min, kurze Pausen',
    kurz: true,
    uebungen: [u('Kniebeuge', 3, 8, 60), u('Liegestütze', 3, 12, 45), u('Rudern am Kabel', 3, 10, 45), u('Plank', 2, 45, 30, 'sek')],
  },
]

/** Wie lange vor der Schule eine Kurz-Session dauert (inkl. Umziehen und Duschen). */
export const KURZ_SESSION_MIN = 50
