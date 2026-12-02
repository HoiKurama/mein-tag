import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { WOCHENTAGE, WOCHENTAGE_KURZ } from '../../config/stundenraster'
import { db, neueId } from '../../db/db'
import { useEinstellungen } from '../../db/hooks'
import type { Kurs, StundenplanEintrag, Woche } from '../../db/types'
import { abWoche } from '../../logic/abwoche'
import { belegePlatz, eintragAm } from '../../logic/stundenplan'
import { wochentag } from '../../logic/zeit'
import { Blatt, Feld, Knopf, Segmente } from '../../ui/bausteine'

function PlatzBlatt({
  wt,
  nr,
  woche,
  abWochen,
  kurse,
  plan,
  onZu,
}: {
  wt: number
  nr: number
  woche: Woche | null
  abWochen: boolean
  kurse: Kurs[]
  plan: StundenplanEintrag[]
  onZu: () => void
}) {
  const jetzt = eintragAm(plan, wt, nr, woche)
  const [kursId, setKursId] = useState<string | null>(jetzt?.kursId ?? null)
  const [raum, setRaum] = useState(jetzt?.raum ?? '')
  const [gilt, setGilt] = useState<'alle' | Woche>(jetzt?.woche ?? 'alle')

  async function speichern() {
    const neu = belegePlatz(plan, { wochentag: wt, stundeNr: nr }, abWochen ? gilt : 'alle', kursId ? { kursId, raum: raum.trim() } : null, neueId)
    await db.transaction('rw', db.stundenplan, async () => {
      await db.stundenplan.filter((e) => e.wochentag === wt && e.stundeNr === nr).delete()
      await db.stundenplan.bulkAdd(neu)
    })
    onZu()
  }

  return (
    <Blatt offen onZu={onZu} titel={`${WOCHENTAGE[wt - 1]}, ${nr}. Stunde`}
      fuss={<Knopf art="haupt" className="flex-1" onClick={speichern}>Speichern</Knopf>}>
      <fieldset className="mb-4">
        <legend className="mb-1.5 text-[15px] font-semibold">Kurs</legend>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={kursId === null} onClick={() => setKursId(null)}
            className={`schraffur min-h-12 cursor-pointer rounded-xl border px-3 text-left font-semibold ${kursId === null ? 'border-tinte border-2' : 'border-dashed border-linie'}`}>
            Freistunde
          </button>
          {kurse.map((k) => (
            <button key={k.id} type="button" aria-pressed={kursId === k.id} onClick={() => setKursId(k.id)}
              className={`min-h-12 cursor-pointer rounded-xl border bg-flaeche px-3 text-left ${kursId === k.id ? 'border-2 border-tinte' : 'border-linie'}`}>
              <span className="block font-semibold leading-tight">{k.fach}</span>
              <span className="block text-sm text-tinte-2">{k.art}{k.lehrkraft ? `, ${k.lehrkraft}` : ''}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {kursId && (
        <Feld label="Raum">
          <input value={raum} onChange={(e) => setRaum(e.target.value)} autoComplete="off" />
        </Feld>
      )}
      {abWochen && (
        <div className="mb-2">
          <span className="mb-1.5 block text-[15px] font-semibold">Gilt für</span>
          <Segmente<'alle' | Woche> label="Gilt für" wert={gilt} onWahl={setGilt}
            werte={[{ wert: 'alle', text: 'Beide Wochen' }, { wert: 'A', text: 'Nur A' }, { wert: 'B', text: 'Nur B' }]} />
        </div>
      )}
    </Blatt>
  )
}

export function StundenplanEditor() {
  const e = useEinstellungen()
  const kurse = useLiveQuery(() => db.kurse.toArray()) ?? []
  const plan = useLiveQuery(() => db.stundenplan.toArray()) ?? []
  const heute = new Date()
  const [ansicht, setAnsicht] = useState<'tag' | 'woche'>('tag')
  const [wt, setWt] = useState(() => Math.min(5, wochentag(heute)))
  const [woche, setWoche] = useState<Woche>(() => (e?.abWochen ? abWoche(heute, e.abReferenz) : 'A'))
  const [platz, setPlatz] = useState<number | null>(null)
  if (!e) return null

  const w: Woche | null = e.abWochen ? woche : null
  const kursVon = (id?: string) => kurse.find((k) => k.id === id)

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="min-w-40 flex-1">
          <Segmente label="Ansicht" wert={ansicht} onWahl={setAnsicht} werte={[{ wert: 'tag', text: 'Tag' }, { wert: 'woche', text: 'Woche' }]} />
        </div>
        {e.abWochen && (
          <div className="min-w-40 flex-1">
            <Segmente<Woche> label="Woche" wert={woche} onWahl={setWoche} werte={[{ wert: 'A', text: 'A-Woche' }, { wert: 'B', text: 'B-Woche' }]} />
          </div>
        )}
      </div>

      {kurse.length === 0 && (
        <p className="mb-3 rounded-xl bg-flaeche-2 px-4 py-3 text-[15px]">Lege zuerst deine Kurse an, dann kannst du sie hier eintragen.</p>
      )}

      {ansicht === 'tag' ? (
        <>
          <div className="mb-3">
            <Segmente<number> label="Wochentag" wert={wt} onWahl={setWt} werte={[1, 2, 3, 4, 5].map((t) => ({ wert: t, text: WOCHENTAGE_KURZ[t - 1] }))} />
          </div>
          <ul className="flex flex-col gap-1.5">
            {e.raster.map((r) => {
              const eintrag = eintragAm(plan, wt, r.nr, w)
              const k = kursVon(eintrag?.kursId)
              return (
                <li key={r.nr}>
                  <button type="button" onClick={() => setPlatz(r.nr)} disabled={kurse.length === 0}
                    className={`flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left disabled:cursor-default ${k ? 'bg-flaeche' : 'schraffur border border-dashed border-linie'}`}>
                    <span className="w-14 shrink-0">
                      <span className="zahl block font-semibold leading-tight">{r.nr}.</span>
                      <span className="zahl block text-sm leading-tight text-tinte-2">{r.beginn}</span>
                    </span>
                    {k ? (
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{k.fach} <span className="font-normal text-tinte-2">{k.art}</span></span>
                        <span className="block text-sm text-tinte-2">
                          {[eintrag?.raum && `Raum ${eintrag.raum}`, k.lehrkraft, eintrag?.woche !== 'alle' && e.abWochen && `nur ${eintrag?.woche}-Woche`].filter(Boolean).join(', ') || ' '}
                        </span>
                      </span>
                    ) : (
                      <span className="text-tinte-2">frei</span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-flaeche">
          <table className="w-full table-fixed border-collapse text-center text-[14px]">
            <caption className="sr-only">Stundenplan der Woche</caption>
            <thead>
              <tr className="border-b border-linie">
                <th scope="col" className="w-9 py-2 font-normal text-tinte-2"><span className="sr-only">Stunde</span></th>
                {[1, 2, 3, 4, 5].map((t) => (
                  <th key={t} scope="col" className="py-2 font-semibold">{WOCHENTAGE_KURZ[t - 1]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {e.raster.map((r) => (
                <tr key={r.nr} className="border-b border-linie last:border-0">
                  <th scope="row" className="zahl py-1.5 font-normal text-tinte-2">{r.nr}</th>
                  {[1, 2, 3, 4, 5].map((t) => {
                    const ein = eintragAm(plan, t, r.nr, w)
                    const k = kursVon(ein?.kursId)
                    return (
                      <td key={t} className="p-0.5">
                        <button type="button" onClick={() => { setWt(t); setPlatz(r.nr) }} disabled={kurse.length === 0}
                          aria-label={`${WOCHENTAGE[t - 1]} ${r.nr}. Stunde: ${k ? k.fach : 'frei'}`}
                          className="zahl flex h-11 w-full cursor-pointer flex-col items-center justify-center rounded-lg font-semibold leading-none"
                          style={k ? { background: 'color-mix(in srgb, var(--c-schule) 13%, transparent)', color: 'var(--c-schule)' } : undefined}>
                          {k?.kuerzel ?? ''}
                          {ein?.raum && <span className="mt-0.5 text-[11px] font-normal text-tinte-2">{ein.raum}</span>}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {platz !== null && (
        <PlatzBlatt wt={wt} nr={platz} woche={w} abWochen={e.abWochen} kurse={kurse} plan={plan} onZu={() => setPlatz(null)} />
      )}
    </div>
  )
}
