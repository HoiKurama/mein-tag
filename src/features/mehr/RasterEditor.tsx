import { speichereEinstellungen, useEinstellungen } from '../../db/hooks'
import type { RasterStunde } from '../../config/stundenraster'
import { hhmm, minuten } from '../../logic/zeit'
import { Knopf } from '../../ui/bausteine'
import { IconLoeschen, IconPlus } from '../../ui/Icons'

/** Stundenraster der Schule bearbeiten. Pausen ergeben sich aus den Lücken zwischen den Stunden. */
export function RasterEditor() {
  const e = useEinstellungen()
  if (!e) return null
  const raster = e.raster

  const speichere = (neu: RasterStunde[]) => speichereEinstellungen({ raster: neu.map((r, i) => ({ ...r, nr: i + 1 })) })
  const aendere = (i: number, teil: Partial<RasterStunde>) => speichere(raster.map((r, j) => (j === i ? { ...r, ...teil } : r)))

  function anhaengen() {
    const letzte = raster[raster.length - 1]
    const beginn = letzte ? minuten(letzte.ende) + 5 : minuten('07:55')
    speichere([...raster, { nr: raster.length + 1, beginn: hhmm(beginn), ende: hhmm(beginn + 45) }])
  }

  return (
    <div>
      <ol className="flex flex-col gap-1">
        {raster.map((r, i) => {
          const pause = i > 0 ? minuten(r.beginn) - minuten(raster[i - 1].ende) : 0
          return (
            <li key={r.nr}>
              {pause > 5 && <p className="py-1 pl-10 text-sm text-tinte-2">Pause {pause} min</p>}
              {pause < 0 && <p className="py-1 pl-10 text-sm font-semibold text-gefahr">Überschneidet sich mit der Stunde davor</p>}
              <div className="flex items-center gap-2">
                <span className="zahl w-8 shrink-0 text-right font-semibold">{r.nr}.</span>
                <input type="time" aria-label={`Beginn ${r.nr}. Stunde`} value={r.beginn} onChange={(ev) => aendere(i, { beginn: ev.target.value })} />
                <span aria-hidden="true">–</span>
                <input type="time" aria-label={`Ende ${r.nr}. Stunde`} value={r.ende} onChange={(ev) => aendere(i, { ende: ev.target.value })} />
              </div>
            </li>
          )
        })}
      </ol>
      <div className="mt-3 flex gap-2">
        <Knopf onClick={anhaengen}><IconPlus /> Stunde anhängen</Knopf>
        {raster.length > 1 && (
          <Knopf art="leise" onClick={() => speichere(raster.slice(0, -1))}><IconLoeschen /> Letzte entfernen</Knopf>
        )}
      </div>
    </div>
  )
}
