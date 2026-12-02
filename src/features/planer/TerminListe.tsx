import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import type { Bereich } from '../../config/bereiche'
import { WOCHENTAGE_KURZ } from '../../config/stundenraster'
import { db } from '../../db/db'
import { bereichFarbe } from '../../db/hooks'
import type { Termin } from '../../db/types'
import { toISO, vonISO } from '../../logic/zeit'
import { Knopf, Leer } from '../../ui/bausteine'
import { IconPlus, IconWeiter } from '../../ui/Icons'
import { TerminBlatt } from './TerminBlatt'

const kurzDatum = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })

function wann(t: Termin): string {
  if (t.datum) return kurzDatum.format(vonISO(t.datum))
  return (t.wiederholung?.wochentage ?? []).map((d) => WOCHENTAGE_KURZ[d - 1]).join(', ')
}

/** Liste aller Termine (optional nur eines Bereichs) mit Anlegen und Bearbeiten. */
export function TerminListe({
  bereich,
  leerText,
  neuText = 'Termin anlegen',
  vorgabe,
  ohneSpiele = false,
}: {
  ohneSpiele?: boolean
  bereich?: Bereich
  leerText: string
  neuText?: string
  vorgabe?: Partial<Termin>
}) {
  const heute = toISO(new Date())
  const termine =
    useLiveQuery(() =>
      db.termine.filter((t) => (!bereich || t.bereich === bereich) && (!t.datum || t.datum >= heute) && !(ohneSpiele && t.typ === 'spiel')).toArray(),
    [bereich, heute, ohneSpiele]) ?? []
  const [offen, setOffen] = useState<{ id?: string } | null>(null)

  const sortiert = [...termine].sort((a, b) => {
    if (!!a.datum !== !!b.datum) return a.datum ? 1 : -1
    if (a.datum && b.datum && a.datum !== b.datum) return a.datum.localeCompare(b.datum)
    const da = a.wiederholung?.wochentage[0] ?? 0
    const dbb = b.wiederholung?.wochentage[0] ?? 0
    return da - dbb || a.beginn.localeCompare(b.beginn)
  })

  return (
    <div>
      {sortiert.length === 0 ? (
        <Leer text={leerText} knopf={neuText} onKnopf={() => setOffen({})} />
      ) : (
        <>
          <ul className="divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">
            {sortiert.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => setOffen({ id: t.id })}
                  className="relative flex min-h-16 w-full cursor-pointer items-center gap-3 py-2 pl-5 pr-4 text-left hover:bg-flaeche-2">
                  <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-r-full" style={{ background: bereichFarbe(t.bereich) }} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{t.titel}</span>
                    <span className="block text-sm text-tinte-2">
                      <span className="zahl">{wann(t)}, {t.beginn}–{t.ende}</span>
                      {t.ort && `, ${t.ort}`}
                      {t.fest && ', fest'}
                    </span>
                  </span>
                  <IconWeiter />
                </button>
              </li>
            ))}
          </ul>
          <Knopf className="mt-3" onClick={() => setOffen({})}>
            <IconPlus /> {neuText}
          </Knopf>
        </>
      )}
      {offen && <TerminBlatt offen onZu={() => setOffen(null)} terminId={offen.id} vorgabe={vorgabe} />}
    </div>
  )
}
