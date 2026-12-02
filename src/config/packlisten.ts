// Standard-Packlisten je Terminart. Pro Termin lässt sich die Liste in der App anpassen.
import type { TerminTyp } from '../db/types'

export const PACKLISTEN: Partial<Record<TerminTyp, string[]>> = {
  volleyball: ['Hallenschuhe', 'Trikot oder Shirt', 'Kurze Hose', 'Knieschoner', 'Trinkflasche', 'Handtuch', 'Duschzeug'],
  badminton: ['Hallenschuhe', 'Schläger', 'Bälle', 'Shirt', 'Kurze Hose', 'Trinkflasche', 'Handtuch'],
  laufen: ['Laufschuhe', 'Laufkleidung', 'Kopfhörer', 'Trinkflasche'],
  gym: ['Sportschuhe', 'Shirt', 'Kurze Hose', 'Handtuch', 'Trinkflasche', 'Schloss für den Spind'],
  spiel: ['Hallenschuhe', 'Trikot', 'Kurze Hose', 'Knieschoner', 'Trainingsanzug', 'Trinkflasche', 'Snack', 'Handtuch', 'Duschzeug', 'Spielerpass'],
  klavier: ['Noten', 'Übungsheft'],
}
