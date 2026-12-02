import { useLiveQuery } from 'dexie-react-hooks'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { DEHNROUTINEN, routinenDauer } from '../../config/dehnroutinen'
import { db } from '../../db/db'
import type { TagesDaten } from '../../logic/zeitleiste'
import { termineAm } from '../../logic/zeitleiste'
import { minuten, minutenJetzt, plusTage, toISO } from '../../logic/zeit'
import { AufgabeZeile } from '../schule/Aufgaben'
import { countdownText } from '../schule/Klausuren'
import { useDehnSerie } from '../training/Dehnen'

function Karte({ zu, titel, farbe, children }: { zu: string; titel: string; farbe: string; children: ReactNode }) {
  return (
    <Link to={zu} className="relative flex min-h-[104px] flex-col overflow-hidden rounded-2xl bg-flaeche p-3.5 pl-4 hover:bg-flaeche-2">
      <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-r-full" style={{ background: farbe }} />
      <span className="text-[14px] font-semibold text-tinte-2">{titel}</span>
      {children}
    </Link>
  )
}

/** Abendroutine: erscheint ab der eingestellten Uhrzeit. Schlägt die passende Dehnroutine zum heutigen Training vor. */
export function Abendroutine({ daten, jetzt, bettText }: { daten: TagesDaten; jetzt: Date; bettText: string }) {
  const serie = useDehnSerie()
  if (minutenJetzt(jetzt) < minuten(daten.einstellungen.abendAb)) return null
  const training = termineAm(jetzt, daten.termine).filter((t) => t.bereich === 'training')
  const routineId = training.some((t) => t.typ === 'volleyball' || (t.typ === 'spiel'))
    ? 'volleyball'
    : training.some((t) => t.typ === 'gym')
      ? 'gym'
      : 'allgemein'
  const routine = DEHNROUTINEN.find((r) => r.id === routineId)!

  return (
    <section aria-label="Abendroutine" className="mb-7 rounded-[22px] p-5" style={{ background: 'color-mix(in srgb, var(--c-schlaf) 14%, var(--flaeche))' }}>
      <p className="text-[15px] font-semibold text-schlaf">Abendroutine</p>
      <div className="mt-2">
        <div className="flex items-center justify-between gap-3">
          <span>
            <span className={`block font-semibold ${serie.heuteErledigt ? 'text-tinte-2 line-through' : ''}`}>{routine.name} dehnen</span>
            <span className="block text-sm text-tinte-2">
              ca. {Math.round(routinenDauer(routine) / 60)} min{serie.tage > 0 ? `, ${serie.tage} ${serie.tage === 1 ? 'Tag' : 'Tage'} in Folge` : ''}
            </span>
          </span>
          {!serie.heuteErledigt && (
            <Link to={`/dehnen/${routine.id}`} className="inline-flex min-h-11 items-center rounded-full bg-schlaf px-4 font-semibold text-flaeche">
              Starten
            </Link>
          )}
        </div>
      </div>
      <p className="mt-2 text-[15px] text-tinte-2">Danach Licht aus, spätestens um <span className="zahl font-semibold text-tinte">{bettText}</span>.</p>
    </section>
  )
}

export function KompaktKarten({ daten, jetzt, bettText }: { daten: TagesDaten; jetzt: Date; bettText: string }) {
  const morgen = toISO(plusTage(jetzt, 1))
  const heute = toISO(jetzt)
  const aufgaben = useLiveQuery(() => db.aufgaben.where('faellig').belowOrEqual(morgen).filter((a) => !a.erledigt).toArray(), [morgen]) ?? []
  const klausur = useLiveQuery(() => db.klausuren.where('datum').aboveOrEqual(heute).sortBy('datum'), [heute])?.[0]
  const serie = useDehnSerie()
  const kurs = (id?: string) => daten.kurse.find((k) => k.id === id)
  const training = termineAm(jetzt, daten.termine)
    .filter((t) => t.bereich === 'training')
    .sort((a, b) => a.beginn.localeCompare(b.beginn))

  return (
    <div className="mb-7">
      <section aria-label="Hausaufgaben für morgen" className="mb-3 overflow-hidden rounded-2xl bg-flaeche">
        <div className="flex items-center justify-between px-4 pt-3">
          <h2 className="text-[14px] font-semibold text-tinte-2">Hausaufgaben für morgen</h2>
          <Link to="/schule" className="text-[14px] font-semibold text-lernen underline-offset-2 hover:underline">Alle</Link>
        </div>
        {aufgaben.length === 0 ? (
          <p className="px-4 pb-3 pt-1 text-[15px]">Für morgen ist nichts offen.</p>
        ) : (
          <ul className="divide-y divide-linie">
            {aufgaben.slice(0, 5).map((a) => <AufgabeZeile key={a.id} a={a} kurs={kurs(a.kursId)} />)}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Karte zu="/schule" titel="Nächste Klausur" farbe="var(--c-lernen)">
          {klausur ? (
            <>
              <span className="mt-1 font-semibold leading-tight">{kurs(klausur.kursId)?.fach ?? 'Klausur'}</span>
              <span className="zahl mt-auto text-[22px] font-semibold">{countdownText(klausur.datum, jetzt)}</span>
            </>
          ) : (
            <span className="mt-1 text-[15px]">Keine eingetragen</span>
          )}
        </Karte>
        <Karte zu="/training" titel="Training heute" farbe="var(--c-training)">
          {training.length ? (
            <>
              <span className="mt-1 font-semibold leading-tight">{training.map((t) => t.titel).join(', ')}</span>
              <span className="zahl mt-auto text-[22px] font-semibold">{training[0].beginn}</span>
            </>
          ) : (
            <span className="mt-1 text-[15px]">Ruhetag</span>
          )}
        </Karte>
        <Karte zu="/schlaf" titel="Schlafenszeit" farbe="var(--c-schlaf)">
          <span className="mt-1 text-[15px]">Ins Bett spätestens</span>
          <span className="zahl mt-auto text-[22px] font-semibold">{bettText}</span>
        </Karte>
        <Karte zu="/dehnen" titel="Dehnen" farbe="var(--c-training)">
          <span className="mt-1 text-[15px]">{serie.heuteErledigt ? 'Heute erledigt' : 'Heute noch offen'}</span>
          <span className="zahl mt-auto text-[22px] font-semibold">{serie.tage} {serie.tage === 1 ? 'Tag' : 'Tage'}</span>
        </Karte>
      </div>
    </div>
  )
}
