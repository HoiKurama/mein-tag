import { useTagesDaten } from '../../db/hooks'
import { termineAm } from '../../logic/zeitleiste'
import { montagDerWoche, plusTage, toISO, wochentag } from '../../logic/zeit'
import { WOCHENTAGE_KURZ } from '../../config/stundenraster'
import { Abschnitt, Seite } from '../../ui/bausteine'
import { TerminListe } from '../planer/TerminListe'
import type { Belastung } from '../../db/types'
import { RoutinenListe, SerieAnzeige } from './Dehnen'

const STUFE: Record<Belastung, number> = { leicht: 1, mittel: 2, hart: 3 }

/** Diese Woche: welche Tage Training haben und wie hart sie sind. */
function Wochenstreifen() {
  const daten = useTagesDaten()
  if (!daten) return null
  const heute = new Date()
  const montag = montagDerWoche(heute)
  const tage = Array.from({ length: 7 }, (_, i) => plusTage(montag, i))

  return (
    <ol aria-label="Training diese Woche" className="grid grid-cols-7 gap-1.5">
      {tage.map((t) => {
        const training = termineAm(t, daten.termine).filter((x) => x.bereich === 'training')
        const stufe = Math.max(0, ...training.map((x) => STUFE[x.belastung ?? 'mittel']))
        const istHeute = toISO(t) === toISO(heute)
        return (
          <li key={toISO(t)} className={`flex flex-col items-center gap-1 rounded-xl py-2 ${istHeute ? 'bg-flaeche' : ''}`}>
            <span className={`text-sm ${istHeute ? 'font-semibold' : 'text-tinte-2'}`}>{WOCHENTAGE_KURZ[wochentag(t) - 1]}</span>
            <span className="flex h-12 items-end" aria-hidden="true">
              <span className="w-3 rounded-full" style={{ height: stufe ? 12 + stufe * 12 : 4, background: stufe ? 'var(--c-training)' : 'var(--linie)' }} />
            </span>
            <span className="sr-only">{training.length ? training.map((x) => `${x.titel} ${x.belastung ?? ''}`).join(', ') : 'kein Training'}</span>
          </li>
        )
      })}
    </ol>
  )
}

export function TrainingSeite() {
  return (
    <Seite titel="Training">
      <Abschnitt titel="Diese Woche">
        <Wochenstreifen />
        <p className="mt-2 text-sm text-tinte-2">Je höher der Balken, desto härter der Tag.</p>
      </Abschnitt>
      <Abschnitt titel="Trainingszeiten">
        <TerminListe
          bereich="training"
          leerText="Trag hier Volleyball, Badminton, Laufen und Gym ein. Sie erscheinen dann in deiner Zeitleiste."
          neuText="Training anlegen"
          vorgabe={{ bereich: 'training', typ: 'volleyball', titel: 'Volleyball', belastung: 'mittel' }}
        />
      </Abschnitt>
      <Abschnitt titel="Dehnen">
        <div className="mb-3"><SerieAnzeige /></div>
        <RoutinenListe />
      </Abschnitt>
      <Abschnitt titel="Bald hier">
        <p className="text-[15px] text-tinte-2">Gym-Pläne mit Workout-Modus, Spiele mit Saisonbilanz und Packlisten kommen in Phase 3.</p>
      </Abschnitt>
    </Seite>
  )
}
