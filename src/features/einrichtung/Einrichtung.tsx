import { useState } from 'react'
import { useNavigate } from 'react-router'
import { SPORT_VORLAGEN } from '../../config/standards'
import { speichereEinstellungen, useEinstellungen } from '../../db/hooks'
import type { Einstellungen, Termin } from '../../db/types'
import { Feld, Knopf, Segmente } from '../../ui/bausteine'
import { IconPlus, IconZurueck } from '../../ui/Icons'
import { ImportKnopf } from '../mehr/BackupBereich'
import { AbWochenFelder, SchlafFelder, SchulwegFelder } from '../mehr/EinstellungsFelder'
import { RasterEditor } from '../mehr/RasterEditor'
import { KursEditor } from '../schule/KursEditor'
import { StundenplanEditor } from '../schule/StundenplanEditor'
import { TerminListe } from '../planer/TerminListe'
import { TerminBlatt } from '../planer/TerminBlatt'

function UeberDich() {
  const e = useEinstellungen()
  if (!e) return null
  return (
    <>
      <div className="mb-4">
        <span className="mb-1.5 block text-[15px] font-semibold">Stufe</span>
        <Segmente<Einstellungen['stufe']> label="Stufe" wert={e.stufe} onWahl={(stufe) => speichereEinstellungen({ stufe })}
          werte={[{ wert: 'EF', text: 'EF' }, { wert: 'Q1', text: 'Q1' }, { wert: 'Q2', text: 'Q2' }]} />
      </div>
      <Feld label="Abitur im Jahr">
        <input type="number" inputMode="numeric" className="zahl max-w-32" value={e.abiJahr} min={2025} max={2040}
          onChange={(ev) => speichereEinstellungen({ abiJahr: Number(ev.target.value) })} />
      </Feld>
      <div className="mt-6 rounded-2xl bg-flaeche p-4">
        <p className="font-semibold">Schon ein Backup?</p>
        <p className="mb-3 text-[15px] text-tinte-2">Wenn du deine Daten von einem anderen Gerät oder eine Startdatei hast, lies sie hier ein und überspringe die Einrichtung.</p>
        <ImportKnopf text="Backup oder Startdatei einlesen" onFertig={() => speichereEinstellungen({ einrichtungFertig: true })} />
      </div>
    </>
  )
}

function Sport() {
  const [vorgabe, setVorgabe] = useState<Partial<Termin> | null>(null)
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {SPORT_VORLAGEN.map((v) => (
          <Knopf key={v.typ} onClick={() => setVorgabe({ titel: v.titel, typ: v.typ, bereich: v.bereich, belastung: v.belastung, fest: v.fest })}>
            <IconPlus /> {v.titel}
          </Knopf>
        ))}
      </div>
      <TerminListe leerText="Tippe oben auf eine Sportart oder Klavier, um feste Zeiten einzutragen. Du kannst das auch später machen." />
      {vorgabe && <TerminBlatt offen onZu={() => setVorgabe(null)} vorgabe={vorgabe} />}
    </>
  )
}

const SCHRITTE: { titel: string; text: string; Inhalt: () => React.ReactNode }[] = [
  { titel: 'Über dich', text: 'Ein paar Eckdaten. Alles lässt sich später unter „Mehr“ ändern.', Inhalt: UeberDich },
  { titel: 'Deine Kurse', text: 'Tippe die Fächer an, die du belegst. Danach stellst du bei den Leistungskursen „LK“ und die Abifächer ein.', Inhalt: () => <KursEditor schnellwahl /> },
  { titel: 'Stundenraster', text: 'Wann beginnen und enden die Stunden an deiner Schule? Die Pausen rechnet die App selbst aus.', Inhalt: RasterEditor },
  { titel: 'Stundenplan', text: 'Tippe auf eine Stunde und wähle den Kurs. Leere Stunden werden zu Freistunden.', Inhalt: () => <><AbWochenFelder /><StundenplanEditor /></> },
  { titel: 'Training und Termine', text: 'Feste Zeiten für Volleyball, Badminton, Laufen, Gym und Klavier.', Inhalt: Sport },
  { titel: 'Schlaf und Schulweg', text: 'Damit rechnet die App aus, wann dein Wecker klingeln und wann du ins Bett solltest.', Inhalt: () => <><SchulwegFelder /><SchlafFelder /></> },
]

export function Einrichtung() {
  const [schritt, setSchritt] = useState(0)
  const navigate = useNavigate()
  const s = SCHRITTE[schritt]
  const letzter = schritt === SCHRITTE.length - 1

  async function fertig() {
    await speichereEinstellungen({ einrichtungFertig: true })
    navigate('/heute')
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col px-4 pt-[max(16px,env(safe-area-inset-top))]">
      <div className="mb-5 flex items-center gap-3">
        <Knopf art="leise" aria-label="Zurück" className="px-0" disabled={schritt === 0} onClick={() => setSchritt(schritt - 1)}>
          <IconZurueck />
        </Knopf>
        <div className="flex-1">
          <p className="zahl text-sm text-tinte-2">Schritt {schritt + 1} von {SCHRITTE.length}</p>
          <div className="mt-1 flex gap-1" aria-hidden="true">
            {SCHRITTE.map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= schritt ? 'bg-tinte' : 'bg-linie'}`} />
            ))}
          </div>
        </div>
      </div>

      <h1 className="font-display text-[28px] font-semibold leading-tight">{s.titel}</h1>
      <p className="mb-5 mt-1 max-w-[46ch] text-tinte-2">{s.text}</p>

      <div className="flex-1 pb-32">
        <s.Inhalt />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-linie bg-grund/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[560px] gap-2 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
          {!letzter && (
            <Knopf art="leise" onClick={() => setSchritt(schritt + 1)}>Überspringen</Knopf>
          )}
          <Knopf art="haupt" className="flex-1" onClick={() => (letzter ? fertig() : setSchritt(schritt + 1))}>
            {letzter ? 'Fertig, zu meinem Tag' : 'Weiter'}
          </Knopf>
        </div>
      </div>
    </main>
  )
}
