import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../db/db'
import { toISO, vonISO } from '../../logic/zeit'
import { Abschnitt, Knopf, Seite, Segmente } from '../../ui/bausteine'
import { IconLoeschen } from '../../ui/Icons'
import { Aufgaben } from './Aufgaben'
import { Klausuren } from './Klausuren'
import { KursEditor } from './KursEditor'
import { StundenplanEditor } from './StundenplanEditor'

const TYP_TEXT = { ausfall: 'fällt aus', vertretung: 'Vertretung', raum: 'Raumänderung' }
const kurzDatum = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })

function Aenderungen() {
  const heute = toISO(new Date())
  const liste = useLiveQuery(() => db.aenderungen.where('datum').aboveOrEqual(heute).sortBy('datum')) ?? []
  if (!liste.length) {
    return (
      <p className="text-[15px] text-tinte-2">
        Keine Vertretungen oder Ausfälle eingetragen. Tippe dafür in „Heute“ auf eine Stunde.
      </p>
    )
  }
  return (
    <ul className="divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">
      {liste.map((a) => (
        <li key={a.id} className="flex min-h-14 items-center gap-3 px-4 py-2">
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">
              <span className="zahl">{kurzDatum.format(vonISO(a.datum))}</span>, {a.stundeNr}. Stunde
            </span>
            <span className="block text-sm text-tinte-2">
              {[TYP_TEXT[a.typ], a.lehrkraft, a.raum && `Raum ${a.raum}`].filter(Boolean).join(', ')}
            </span>
          </span>
          <Knopf art="leise" aria-label="Änderung entfernen" onClick={() => db.aenderungen.delete(a.id)}>
            <IconLoeschen />
          </Knopf>
        </li>
      ))}
    </ul>
  )
}

export function SchuleSeite() {
  const [bereich, setBereich] = useState<'plan' | 'aufgaben' | 'klausuren' | 'kurse'>('plan')
  return (
    <Seite titel="Schule">
      <div className="mb-5">
        <Segmente label="Bereich" wert={bereich} onWahl={setBereich}
          werte={[{ wert: 'plan', text: 'Plan' }, { wert: 'aufgaben', text: 'Aufgaben' }, { wert: 'klausuren', text: 'Klausuren' }, { wert: 'kurse', text: 'Kurse' }]} />
      </div>
      {bereich === 'plan' ? (
        <>
          <Abschnitt><StundenplanEditor /></Abschnitt>
          <Abschnitt titel="Vertretung und Ausfall"><Aenderungen /></Abschnitt>
          <Abschnitt titel="Bald hier">
            <p className="text-[15px] text-tinte-2">Der Abi-Notenrechner kommt in Phase 3.</p>
          </Abschnitt>
        </>
      ) : bereich === 'aufgaben' ? (
        <Aufgaben />
      ) : bereich === 'klausuren' ? (
        <Klausuren />
      ) : (
        <KursEditor schnellwahl />
      )}
    </Seite>
  )
}
