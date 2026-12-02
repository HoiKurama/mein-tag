import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { GYM_VORLAGEN } from '../../config/trainingsvorlagen'
import { db, neueId } from '../../db/db'
import { useTagesDaten } from '../../db/hooks'
import type { GymPlan } from '../../db/types'
import { kurzSessionMorgen } from '../../logic/training'
import { plusTage, toISO } from '../../logic/zeit'
import { Blatt, Feld, Knopf } from '../../ui/bausteine'
import { IconLoeschen, IconPlus } from '../../ui/Icons'

/** Beim ersten Öffnen die Vorlagen in die Datenbank kopieren. */
export function useGymPlaene(): GymPlan[] {
  const plaene = useLiveQuery(() => db.gymPlaene.toArray())
  useEffect(() => {
    if (plaene && plaene.length === 0) {
      db.gymPlaene.bulkAdd(GYM_VORLAGEN.map((v) => ({ ...v, uebungen: v.uebungen.map((u) => ({ ...u })) }))).catch(() => {})
    }
  }, [plaene])
  return plaene ?? []
}

function PlanBlatt({ plan, onZu }: { plan: GymPlan; onZu: () => void }) {
  const [p, setP] = useState(plan)
  const [fehler, setFehler] = useState('')
  const istNeu = !plan.name
  const setU = (i: number, teil: Partial<GymPlan['uebungen'][number]>) =>
    setP({ ...p, uebungen: p.uebungen.map((u, j) => (j === i ? { ...u, ...teil } : u)) })
  const verschiebe = (i: number, r: number) => {
    const u = [...p.uebungen]
    const [x] = u.splice(i, 1)
    u.splice(i + r, 0, x)
    setP({ ...p, uebungen: u })
  }
  const zahl = (v: string, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(v) || min)))

  async function speichern() {
    if (!p.name.trim()) return setFehler('Gib dem Plan einen Namen.')
    const uebungen = p.uebungen.filter((u) => u.name.trim())
    if (!uebungen.length) return setFehler('Ein Plan braucht mindestens eine Übung.')
    await db.gymPlaene.put({ ...p, name: p.name.trim(), uebungen })
    onZu()
  }

  return (
    <Blatt offen onZu={onZu} titel={istNeu ? 'Neuer Plan' : 'Plan bearbeiten'}
      fuss={
        <>
          {!istNeu && <Knopf art="leise" className="text-gefahr" onClick={async () => { await db.gymPlaene.delete(p.id); onZu() }}><IconLoeschen /> Löschen</Knopf>}
          <Knopf art="haupt" className="flex-1" onClick={speichern}>Speichern</Knopf>
        </>
      }>
      <Feld label="Name"><input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} autoComplete="off" /></Feld>
      <label className="mb-4 flex min-h-11 items-center gap-3">
        <input type="checkbox" checked={!!p.kurz} onChange={(e) => setP({ ...p, kurz: e.target.checked || undefined })} />
        <span className="font-semibold">Kurz-Session vor der Schule</span>
      </label>
      <ol className="flex flex-col gap-3">
        {p.uebungen.map((u, i) => (
          <li key={i} className="rounded-xl bg-flaeche-2 p-3">
            <div className="mb-2 flex items-center gap-1">
              <input aria-label={`Übung ${i + 1}`} value={u.name} onChange={(e) => setU(i, { name: e.target.value })} className="flex-1 font-semibold" autoComplete="off" />
              <Knopf art="leise" className="px-0" aria-label="Nach oben" disabled={i === 0} onClick={() => verschiebe(i, -1)}>↑</Knopf>
              <Knopf art="leise" className="px-0" aria-label="Nach unten" disabled={i === p.uebungen.length - 1} onClick={() => verschiebe(i, 1)}>↓</Knopf>
              <Knopf art="leise" className="px-0 text-gefahr" aria-label="Übung entfernen" onClick={() => setP({ ...p, uebungen: p.uebungen.filter((_, j) => j !== i) })}><IconLoeschen /></Knopf>
            </div>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <label>Sätze<input type="number" inputMode="numeric" className="zahl mt-1" value={u.saetze} onChange={(e) => setU(i, { saetze: zahl(e.target.value, 1, 10) })} /></label>
              <label>{u.einheit === 'sek' ? 'Sekunden' : 'Wdh.'}<input type="number" inputMode="numeric" className="zahl mt-1" value={u.wdh} onChange={(e) => setU(i, { wdh: zahl(e.target.value, 1, 300) })} /></label>
              <label>Pause (s)<input type="number" inputMode="numeric" className="zahl mt-1" value={u.pauseSek} step={15} onChange={(e) => setU(i, { pauseSek: zahl(e.target.value, 0, 600) })} /></label>
            </div>
          </li>
        ))}
      </ol>
      <Knopf className="mt-3" onClick={() => setP({ ...p, uebungen: [...p.uebungen, { name: '', saetze: 3, wdh: 10, pauseSek: 90 }] })}><IconPlus /> Übung hinzufügen</Knopf>
      {fehler && <p role="alert" className="mt-2 font-semibold text-gefahr">{fehler}</p>}
    </Blatt>
  )
}

export function GymBereich() {
  const plaene = useGymPlaene()
  const daten = useTagesDaten()
  const schlaf = useLiveQuery(() => db.schlaf.where('datum').aboveOrEqual(toISO(plusTage(new Date(), -1))).toArray()) ?? []
  const workouts = useLiveQuery(() => db.workouts.orderBy('datum').reverse().limit(30).toArray()) ?? []
  const [offen, setOffen] = useState<GymPlan | null>(null)
  if (!daten) return null

  const kurz = kurzSessionMorgen(new Date(), daten, schlaf)
  const kurzPlan = plaene.find((p) => p.kurz)
  const zuletzt = (planId: string) => workouts.find((w) => w.vorlageId === planId && w.fertig)

  return (
    <div>
      {kurzPlan && kurz.moeglich && (
        <div className="mb-3 rounded-2xl border border-linie p-4">
          <p className="font-semibold">Morgen früh Zeit für „{kurzPlan.name}“</p>
          <p className="text-[15px] text-tinte-2">{kurz.grund}</p>
        </div>
      )}
      <ul className="divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">
        {plaene.map((p) => {
          const w = zuletzt(p.id)
          return (
            <li key={p.id} className="flex min-h-16 items-center gap-2 py-2 pl-4 pr-2">
              <button type="button" onClick={() => setOffen(p)} className="min-w-0 flex-1 cursor-pointer text-left">
                <span className="block font-semibold">{p.name}</span>
                <span className="block truncate text-sm text-tinte-2">
                  {p.uebungen.length} Übungen{w ? `, zuletzt am ${new Date(w.datum + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}` : ''}
                </span>
              </button>
              <Link to={`/gym/${p.id}`} className="inline-flex min-h-11 items-center rounded-full bg-training px-4 font-semibold text-flaeche">Starten</Link>
            </li>
          )
        })}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <Knopf onClick={() => setOffen({ id: neueId(), name: '', uebungen: [{ name: '', saetze: 3, wdh: 10, pauseSek: 90 }] })}><IconPlus /> Eigener Plan</Knopf>
        <Link to="/gym/verlauf" className="inline-flex min-h-11 items-center rounded-full bg-flaeche-2 px-4 font-semibold">Verlauf</Link>
      </div>
      {offen && <PlanBlatt plan={offen} onZu={() => setOffen(null)} />}
    </div>
  )
}
