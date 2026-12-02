// Geführte Dehnroutinen. Zeiten in Sekunden; bei „seitig“ gilt die Zeit pro Seite.
// Dehnen sanft bis zu einem leichten Ziehen, nie bis zum Schmerz. Ruhig weiteratmen.

export interface DehnUebung {
  name: string
  beschreibung: string
  sekunden: number
  seitig?: boolean
}

export interface Dehnroutine {
  id: string
  name: string
  fuer: string
  uebungen: DehnUebung[]
}

export const DEHNROUTINEN: Dehnroutine[] = [
  {
    id: 'allgemein',
    name: 'Abends allgemein',
    fuer: 'Für jeden Tag, ganzer Körper',
    uebungen: [
      { name: 'Katze und Kuh', beschreibung: 'Im Vierfüßlerstand den Rücken langsam rund machen, dann ins Hohlkreuz sinken. Mit dem Atem bewegen.', sekunden: 45 },
      { name: 'Kindhaltung', beschreibung: 'Auf die Fersen setzen, Oberkörper nach vorn ablegen, Arme lang nach vorn. Schultern locker lassen.', sekunden: 60 },
      { name: 'Hüftbeuger', beschreibung: 'Tiefer Ausfallschritt, hinteres Knie am Boden. Becken nach vorn schieben, Oberkörper aufrecht.', sekunden: 45, seitig: true },
      { name: 'Oberschenkel hinten', beschreibung: 'Im Sitzen ein Bein lang, das andere angewinkelt. Mit geradem Rücken nach vorn zum Fuß neigen.', sekunden: 45, seitig: true },
      { name: 'Oberschenkel vorn', beschreibung: 'Auf der Seite liegen, oberen Fuß greifen und die Ferse Richtung Po ziehen. Knie bleiben zusammen.', sekunden: 40, seitig: true },
      { name: 'Gesäß', beschreibung: 'Auf dem Rücken liegen, einen Knöchel aufs andere Knie legen und das untere Bein zur Brust ziehen.', sekunden: 45, seitig: true },
      { name: 'Liegende Drehung', beschreibung: 'Auf dem Rücken die Knie zu einer Seite fallen lassen, Blick zur anderen Seite. Schultern bleiben am Boden.', sekunden: 40, seitig: true },
      { name: 'Brust und Schultern', beschreibung: 'Unterarm an einen Türrahmen legen und den Oberkörper sanft wegdrehen.', sekunden: 30, seitig: true },
    ],
  },
  {
    id: 'volleyball',
    name: 'Nach Volleyball',
    fuer: 'Schultern, Waden und Sprunggelenke nach Training oder Spiel',
    uebungen: [
      { name: 'Schulter quer', beschreibung: 'Einen Arm gestreckt vor der Brust zur anderen Seite ziehen.', sekunden: 30, seitig: true },
      { name: 'Trizeps', beschreibung: 'Hand hinter den Kopf zwischen die Schulterblätter, mit der anderen Hand den Ellbogen sanft nach unten drücken.', sekunden: 30, seitig: true },
      { name: 'Unterarme', beschreibung: 'Arm nach vorn strecken, Handfläche nach oben, Finger mit der anderen Hand sanft nach unten ziehen.', sekunden: 30, seitig: true },
      { name: 'Waden', beschreibung: 'Hände an die Wand, ein Bein weit nach hinten, Ferse am Boden, Knie gestreckt.', sekunden: 45, seitig: true },
      { name: 'Oberschenkel vorn', beschreibung: 'Im Stehen den Fuß greifen und die Ferse zum Po ziehen. Knie zeigt nach unten.', sekunden: 40, seitig: true },
      { name: 'Hüftbeuger', beschreibung: 'Tiefer Ausfallschritt, hinteres Knie am Boden. Becken nach vorn schieben.', sekunden: 40, seitig: true },
      { name: 'Kindhaltung', beschreibung: 'Auf die Fersen setzen, Oberkörper ablegen, Arme lang nach vorn.', sekunden: 60 },
    ],
  },
  {
    id: 'gym',
    name: 'Nach dem Gym',
    fuer: 'Große Muskelgruppen nach Kraft-Training',
    uebungen: [
      { name: 'Brust', beschreibung: 'Unterarm an einen Türrahmen legen und den Oberkörper sanft wegdrehen.', sekunden: 40, seitig: true },
      { name: 'Breiter Rückenmuskel', beschreibung: 'Im Stehen einen Arm über den Kopf, zur Gegenseite neigen.', sekunden: 30, seitig: true },
      { name: 'Oberschenkel hinten', beschreibung: 'Ein Bein auf eine niedrige Erhöhung legen, mit geradem Rücken nach vorn neigen.', sekunden: 45, seitig: true },
      { name: 'Oberschenkel vorn', beschreibung: 'Im Stehen den Fuß greifen und die Ferse zum Po ziehen.', sekunden: 40, seitig: true },
      { name: 'Gesäß', beschreibung: 'Auf dem Rücken einen Knöchel aufs andere Knie legen und das untere Bein zur Brust ziehen.', sekunden: 45, seitig: true },
      { name: 'Kindhaltung', beschreibung: 'Auf die Fersen setzen, Oberkörper ablegen, Arme lang nach vorn.', sekunden: 60 },
    ],
  },
]

/** Gesamtdauer einer Routine in Sekunden. */
export function routinenDauer(r: Dehnroutine): number {
  return r.uebungen.reduce((s, u) => s + u.sekunden * (u.seitig ? 2 : 1), 0)
}
