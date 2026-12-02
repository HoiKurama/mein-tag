import { useTagesDaten } from '../../db/hooks'
import { termineAm } from '../../logic/zeitleiste'
import { montagDerWoche, plusTage, toISO, wochentag } from '../../logic/zeit'
import { WOCHENTAGE_KURZ } from '../../config/stundenraster'
import { Abschnitt, Seite } from '../../ui/bausteine'
import { TerminListe } from '../planer/TerminListe'
import type { Belastung } from '../../db/types'
import { RoutinenListe, SerieAnzeige } from './Dehnen'
import { GymBereich } from './Gym'
import { Packliste, SpieleBereich } from './Spiele'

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

/** Heutige Trainings mit Packliste zum Abhaken. */
function HeuteTraining() {
  const daten = useTagesDaten()
  if (!daten) return null
  const heute = new Date()
  const liste = termineAm(heute, daten.termine).filter((t) => t.bereich === 'training').sort((a, b) => a.beginn.localeCompare(b.beginn))
  if (!liste.length) return <p className="text-[15px] text-tinte-2">Heute steht kein Training an.</p>
  return (
    <ul className="flex flex-col gap-2">
      {liste.map((t) => (
        <li key={t.id}>
          <details className="group rounded-2xl bg-flaeche [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2">
              <span>
                <span className="block font-semibold">{t.titel}</span>
                <span className="zahl block text-sm text-tinte-2">{t.beginn}–{t.ende}{t.ort ? `, ${t.ort}` : ''}{t.spiel?.treffpunkt ? `, Treffen ${t.spiel.treffpunkt}` : ''}</span>
              </span>
              <span className="text-sm font-semibold text-training">Packliste</span>
            </summary>
            <div className="px-4 pb-4"><Packliste termin={t} datum={toISO(heute)} /></div>
          </details>
        </li>
      ))}
    </ul>
  )
}

export function TrainingSeite() {
  return (
    <Seite titel="Training">
      <Abschnitt titel="Diese Woche">
        <Wochenstreifen />
        <p className="mt-2 text-sm text-tinte-2">Je höher der Balken, desto härter der Tag.</p>
      </Abschnitt>
      <Abschnitt titel="Heute"><HeuteTraining /></Abschnitt>
      <Abschnitt titel="Gym"><GymBereich /></Abschnitt>
      <Abschnitt titel="Spiele und Turniere"><SpieleBereich /></Abschnitt>
      <Abschnitt titel="Trainingszeiten">
        <TerminListe
          bereich="training"
          ohneSpiele
          leerText="Trag hier Volleyball, Badminton, Laufen und Gym ein. Sie erscheinen dann in deiner Zeitleiste."
          neuText="Training anlegen"
          vorgabe={{ bereich: 'training', typ: 'volleyball', titel: 'Volleyball', belastung: 'mittel' }}
        />
      </Abschnitt>
      <Abschnitt titel="Dehnen">
        <div className="mb-3"><SerieAnzeige /></div>
        <RoutinenListe />
      </Abschnitt>
    </Seite>
  )
}
