// Feste Farben je Lebensbereich. Überall in der App werden nur diese Werte benutzt.
// Die Farben sind auf beiden Hintergründen (hell und dunkel) auf Kontrast geprüft.

export type Bereich = 'schule' | 'lernen' | 'training' | 'schlaf' | 'freizeit'

export interface BereichInfo {
  name: string
  hell: string // Farbe auf hellem Grund
  dunkel: string // Farbe auf dunklem Grund
}

export const BEREICHE: Record<Bereich, BereichInfo> = {
  schule: { name: 'Schule', hell: '#2F55C4', dunkel: '#8AA6FF' },
  lernen: { name: 'Lernen', hell: '#7444C2', dunkel: '#C3A2FF' },
  training: { name: 'Training', hell: '#0B7F5A', dunkel: '#4FD6A3' },
  schlaf: { name: 'Schlaf', hell: '#3E4C78', dunkel: '#A7B4E0' },
  freizeit: { name: 'Freizeit', hell: '#A86A00', dunkel: '#F2C25B' },
}

export const BEREICH_LISTE = Object.keys(BEREICHE) as Bereich[]

// Auswahl, falls man in den Einstellungen eine andere Farbe für einen Bereich möchte.
export const FARB_AUSWAHL: { hell: string; dunkel: string }[] = [
  { hell: '#2F55C4', dunkel: '#8AA6FF' },
  { hell: '#7444C2', dunkel: '#C3A2FF' },
  { hell: '#0B7F5A', dunkel: '#4FD6A3' },
  { hell: '#3E4C78', dunkel: '#A7B4E0' },
  { hell: '#A86A00', dunkel: '#F2C25B' },
  { hell: '#B4234A', dunkel: '#FF8FAB' },
  { hell: '#00758F', dunkel: '#5FD3EE' },
  { hell: '#5B6B12', dunkel: '#C5DB5A' },
]
