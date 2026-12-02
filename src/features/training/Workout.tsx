import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { db, neueId } from '../../db/db'
import type { GymPlan, Workout, WorkoutSatz } from '../../db/types'
import { letzteKurz, letzteSaetze } from '../../logic/training'
import { toISO } from '../../logic/zeit'
import { Knopf, Seite } from '../../ui/bausteine'
import { IconHaken, IconPlus, IconZurueck } from '../../ui/Icons'

function neuesWorkout(plan: GymPlan, alle: Workout[]): Workout {
  const saetze: WorkoutSatz[] = []
  for (const u of plan.uebungen) {
    const letzte = letzteSaetze(alle, u.name)
    for (let i = 0; i < u.saetze; i++) {
      saetze.push({ uebung: u.name, wdh: letzte[i]?.wdh ?? u.wdh, gewicht: letzte[i]?.gewicht ?? letzte.at(-1)?.gewicht ?? 0, erledigt: false })
    }
  }
  return { id: neueId(), datum: toISO(new Date()), vorlageId: plan.id, planName: plan.name, start: Date.now(), fertig: false, saetze }
}

function PausenLeiste({ ende, onWeg }: { ende: number; onWeg: () => void }) {
  const [rest, setRest] = useState(() => Math.ceil((ende - Date.now()) / 1000))
  useEffect(() => {
    const t = window.setInterval(() => {
      const r = Math.ceil((ende - Date.now()) / 1000)
      setRest(r)
      if (r <= 0) {
        navigator.vibrate?.(200)
        onWeg()
      }
    }, 250)
    return () => window.clearInterval(t)
  }, [ende, onWeg])
  return (
    <div role="timer" aria-live="polite" className="fixed inset-x-0 bottom-0 z-30 bg-training text-flaeche">
      <div className="mx-auto flex max-w-[560px] items-center gap-3 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
        <span className="flex-1 font-semibold">Satzpause</span>
        <span className="zahl text-[28px] font-semibold">{Math.floor(Math.max(0, rest) / 60)}:{String(Math.max(0, rest) % 60).padStart(2, '0')}</span>
        <button type="button" onClick={onWeg} className="min-h-11 cursor-pointer rounded-full bg-flaeche/20 px-4 font-semibold">Weiter</button>
      </div>
    </div>
  )
}

export function WorkoutSeite() {
  const { planId } = useParams()
  const navigate = useNavigate()
  const plan = useLiveQuery(() => db.gymPlaene.get(planId ?? ''), [planId])
  const alle = useLiveQuery(() => db.workouts.toArray())
  const [w, setW] = useState<Workout | null>(null)
  const [pauseBis, setPauseBis] = useState<number | null>(null)
  const [fertig, setFertig] = useState(false)
  const gestartet = useRef(false)
  const pauseWeg = useCallback(() => setPauseBis(null), [])

  // Laufendes Workout von heute fortsetzen, sonst neues anlegen
  useEffect(() => {
    if (!plan || !alle || gestartet.current) return
    gestartet.current = true
    const laufend = alle.find((x) => x.vorlageId === plan.id && !x.fertig && x.datum === toISO(new Date()))
    setW(laufend ?? neuesWorkout(plan, alle))
  }, [plan, alle])

  if (plan === undefined || !alle) return null
  if (plan === null || !plan) {
    return <Seite titel="Gym"><p>Diesen Plan gibt es nicht mehr.</p></Seite>
  }
  if (!w) return null

  const speichere = (neu: Workout) => {
    setW(neu)
    db.workouts.put(neu)
  }
  const setSatz = (i: number, teil: Partial<WorkoutSatz>) => speichere({ ...w, saetze: w.saetze.map((s, j) => (j === i ? { ...s, ...teil } : s)) })

  function abhaken(i: number) {
    const s = w!.saetze[i]
    setSatz(i, { erledigt: !s.erledigt })
    if (!s.erledigt) {
      const pause = plan!.uebungen.find((u) => u.name === s.uebung)?.pauseSek ?? 90
      if (pause > 0) setPauseBis(Date.now() + pause * 1000)
    }
  }

  async function beenden() {
    const dauerMin = Math.round((Date.now() - (w!.start ?? Date.now())) / 60000)
    await db.workouts.put({ ...w!, fertig: true, dauerMin })
    setFertig(true)
  }

  if (fertig) {
    const erledigt = w.saetze.filter((s) => s.erledigt)
    const volumen = erledigt.reduce((a, s) => a + s.wdh * s.gewicht, 0)
    return (
      <Seite titel="Training gespeichert">
        <p className="mb-4 text-lg">{plan.name}: {erledigt.length} Sätze{volumen ? `, ${Math.round(volumen).toLocaleString('de-DE')} kg bewegt` : ''}.</p>
        <div className="flex flex-col gap-2">
          <Knopf art="haupt" onClick={() => navigate('/dehnen/gym')}>Jetzt dehnen</Knopf>
          <Knopf onClick={() => navigate('/training')}>Zurück zum Training</Knopf>
        </div>
      </Seite>
    )
  }

  const gruppen = plan.uebungen.map((u) => ({ u, indizes: w.saetze.map((s, i) => (s.uebung === u.name ? i : -1)).filter((i) => i >= 0) }))
  const anzahlErledigt = w.saetze.filter((s) => s.erledigt).length

  return (
    <main className="mx-auto w-full max-w-[560px] px-4 pb-36 pt-[max(16px,env(safe-area-inset-top))]">
      <div className="mb-4 flex items-center gap-2">
        <Knopf art="leise" aria-label="Zurück" className="px-0" onClick={() => navigate('/training')}><IconZurueck /></Knopf>
        <h1 className="flex-1 font-display text-[26px] font-semibold">{plan.name}</h1>
        <span className="zahl text-[15px] text-tinte-2">{anzahlErledigt}/{w.saetze.length}</span>
      </div>

      <ol className="flex flex-col gap-4">
        {gruppen.map(({ u, indizes }) => (
          <li key={u.name} className="rounded-2xl bg-flaeche p-4">
            <h2 className="font-display text-lg font-semibold">{u.name}</h2>
            <p className="mb-2 text-sm text-tinte-2">Letztes Mal: {letzteKurz(letzteSaetze(alle, u.name, w.id), u.einheit)}</p>
            <div className="grid grid-cols-[2rem_1fr_1fr_2.75rem] items-center gap-2 text-sm text-tinte-2">
              <span>Satz</span><span>{u.einheit === 'sek' ? 'Sekunden' : 'Wdh.'}</span><span>kg</span><span className="sr-only">erledigt</span>
            </div>
            {indizes.map((i, n) => {
              const s = w.saetze[i]
              return (
                <div key={i} className={`mt-1.5 grid grid-cols-[2rem_1fr_1fr_2.75rem] items-center gap-2 ${s.erledigt ? 'opacity-60' : ''}`}>
                  <span className="zahl font-semibold">{n + 1}</span>
                  <input type="number" inputMode="numeric" className="zahl" aria-label={`${u.name} Satz ${n + 1} Wiederholungen`} value={s.wdh}
                    onChange={(e) => setSatz(i, { wdh: Math.max(0, Number(e.target.value)) })} />
                  <input type="number" inputMode="decimal" step={2.5} className="zahl" aria-label={`${u.name} Satz ${n + 1} Gewicht`} value={s.gewicht}
                    onChange={(e) => setSatz(i, { gewicht: Math.max(0, Number(e.target.value.replace(',', '.'))) })} />
                  <button type="button" role="checkbox" aria-checked={s.erledigt} aria-label={`${u.name} Satz ${n + 1} erledigt`} onClick={() => abhaken(i)}
                    className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 ${s.erledigt ? 'border-training bg-training text-flaeche' : 'border-tinte-2'}`}>
                    {s.erledigt && <IconHaken />}
                  </button>
                </div>
              )
            })}
            <Knopf art="leise" className="mt-2 px-2" onClick={() => {
              const letzter = w.saetze[indizes[indizes.length - 1]]
              const neu = [...w.saetze]
              neu.splice(indizes[indizes.length - 1] + 1, 0, { ...letzter, erledigt: false })
              speichere({ ...w, saetze: neu })
            }}><IconPlus /> Satz</Knopf>
          </li>
        ))}
      </ol>

      <Knopf art="haupt" className="mt-6 w-full" onClick={beenden}>Training beenden</Knopf>
      {pauseBis && <PausenLeiste ende={pauseBis} onWeg={pauseWeg} />}
    </main>
  )
}
