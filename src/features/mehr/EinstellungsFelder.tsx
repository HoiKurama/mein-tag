// Einzelne Einstellungsfelder, die in „Mehr“ und im Einrichtungs-Assistenten gebraucht werden.
import { speichereEinstellungen, useEinstellungen } from '../../db/hooks'
import { abWoche } from '../../logic/abwoche'
import { dauerText, montagDerWoche, toISO } from '../../logic/zeit'
import type { Woche } from '../../db/types'
import { Feld, Segmente } from '../../ui/bausteine'

export function ZahlFeld({ label, wert, onWert, min, max, einheit, hinweis }: {
  label: string; wert: number; onWert: (n: number) => void; min: number; max: number; einheit: string; hinweis?: string
}) {
  return (
    <Feld label={label} hinweis={hinweis}>
      <span className="flex items-center gap-2">
        <input type="number" inputMode="numeric" min={min} max={max} value={wert} className="zahl max-w-28"
          onChange={(e) => {
            const n = Number(e.target.value)
            if (!Number.isNaN(n)) onWert(Math.min(max, Math.max(min, n)))
          }} />
        <span className="text-tinte-2">{einheit}</span>
      </span>
    </Feld>
  )
}

export function SchulwegFelder() {
  const e = useEinstellungen()
  if (!e) return null
  return (
    <>
      <ZahlFeld label="Schulweg" wert={e.schulwegMin} min={0} max={180} einheit="Minuten" onWert={(schulwegMin) => speichereEinstellungen({ schulwegMin })} />
      <ZahlFeld label="Zeit zum Fertigmachen" wert={e.fertigmachenMin} min={5} max={180} einheit="Minuten"
        hinweis="Vom Wecker bis zur Haustür: Duschen, Frühstück, Tasche." onWert={(fertigmachenMin) => speichereEinstellungen({ fertigmachenMin })} />
    </>
  )
}

export function SchlafFelder() {
  const e = useEinstellungen()
  if (!e) return null
  return (
    <>
      <Feld label={`Schlafziel: ${dauerText(e.schlafZielMin)}`} hinweis="Für Jugendliche werden 8 bis 10 Stunden empfohlen.">
        <input type="range" min={7 * 60} max={10 * 60} step={15} value={e.schlafZielMin} className="min-h-11 border-0 bg-transparent px-0 accent-[var(--c-schlaf)]"
          onChange={(ev) => speichereEinstellungen({ schlafZielMin: Number(ev.target.value) })} />
      </Feld>
      <div className="flex gap-3">
        <Feld label="Aufstehen ohne Schule">
          <input type="time" value={e.aufstehenFrei} onChange={(ev) => speichereEinstellungen({ aufstehenFrei: ev.target.value })} />
        </Feld>
        <Feld label="Abendroutine ab">
          <input type="time" value={e.abendAb} onChange={(ev) => speichereEinstellungen({ abendAb: ev.target.value })} />
        </Feld>
      </div>
    </>
  )
}

export function AbWochenFelder() {
  const e = useEinstellungen()
  if (!e) return null
  const diese = abWoche(new Date(), e.abReferenz)
  return (
    <>
      <label className="mb-3 flex min-h-11 items-center gap-3">
        <input type="checkbox" checked={e.abWochen} onChange={(ev) => speichereEinstellungen({ abWochen: ev.target.checked })} />
        <span>
          <span className="block font-semibold">A- und B-Wochen</span>
          <span className="block text-sm text-tinte-2">Der Stundenplan wechselt jede Woche.</span>
        </span>
      </label>
      {e.abWochen && (
        <div className="mb-4">
          <span className="mb-1.5 block text-[15px] font-semibold">Diese Woche ist</span>
          <Segmente<Woche> label="Diese Woche ist" wert={diese}
            onWahl={(woche) => speichereEinstellungen({ abReferenz: { montag: toISO(montagDerWoche(new Date())), woche } })}
            werte={[{ wert: 'A', text: 'A-Woche' }, { wert: 'B', text: 'B-Woche' }]} />
          <p className="mt-1 text-sm text-tinte-2">Ferien kennt die App nicht. Stimmt es danach nicht mehr, stell es hier neu ein.</p>
        </div>
      )}
    </>
  )
}
