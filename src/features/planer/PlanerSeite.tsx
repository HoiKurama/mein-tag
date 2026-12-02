import { Abschnitt, Seite } from '../../ui/bausteine'
import { TerminListe } from './TerminListe'

export function PlanerSeite() {
  return (
    <Seite titel="Planer">
      <Abschnitt titel="Deine Termine">
        <TerminListe leerText="Hier stehen deine festen und flexiblen Termine, zum Beispiel Training, Klavier oder Lernzeit." />
      </Abschnitt>
      <Abschnitt titel="Bald hier">
        <p className="text-[15px] text-tinte-2">
          In Phase 2 wird der Planer zur Tages- und Wochenansicht: Blöcke verschieben, Vorlagen für typische Tage und
          rote Markierung bei Überschneidungen.
        </p>
      </Abschnitt>
    </Seite>
  )
}
