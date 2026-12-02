import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { DEHNROUTINEN, routinenDauer } from '../../config/dehnroutinen'
import { db, neueId } from '../../db/db'
import { serie } from '../../logic/serie'
import { toISO } from '../../logic/zeit'
import { Abschnitt, Knopf, Seite } from '../../ui/bausteine'
import { IconPause, IconPlay, IconWeiter, IconZurueck } from '../../ui/Icons'

export function useDehnSerie() {
  const logs = useLiveQuery(() => db.dehnen.toArray()) ?? []
  return serie(logs.map((l) => l.datum), new Date())
}

export function SerieAnzeige() {
  const s = useDehnSerie()
  return (
    <p className="text-[15px]">
      <span className="zahl text-[28px] font-semibold">{s.tage}</span>{' '}
      {s.tage === 1 ? 'Tag' : 'Tage'} in Folge gedehnt
      {!s.heuteErledigt && s.tage > 0 && <span className="text-tinte-2">, heute noch offen</span>}
      {s.heuteErledigt && <span className="text-tinte-2">, heute erledigt</span>}
    </p>
  )
}

export function RoutinenListe() {
  return (
    <ul className="divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">
      {DEHNROUTINEN.map((r) => (
        <li key={r.id}>
          <Link to={`/dehnen/${r.id}`} className="flex min-h-16 items-center gap-3 px-4 py-2 hover:bg-flaeche-2">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{r.name}</span>
              <span className="block text-sm text-tinte-2">{Math.round(routinenDauer(r) / 60)} min, {r.fuer}</span>
            </span>
            <IconWeiter />
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function DehnenUebersicht() {
  return (
    <Seite titel="Dehnen">
      <Abschnitt><SerieAnzeige /></Abschnitt>
      <Abschnitt titel="Routine wählen"><RoutinenListe /></Abschnitt>
      <p className="text-[15px] text-tinte-2">Dehne sanft bis zu einem leichten Ziehen, nie bis es weh tut. Atme ruhig weiter.</p>
    </Seite>
  )
}

/** Kurzer Ton beim Wechsel. Leise, damit es abends niemanden stört. */
function piep(hoch = false) {
  try {
    const ctx = new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = hoch ? 880 : 660
    g.gain.setValueAtTime(0.08, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + 0.25)
    navigator.vibrate?.(120)
  } catch {
    /* ohne Ton weiter */
  }
}

export function DehnenSpieler() {
  const { id } = useParams()
  const navigate = useNavigate()
  const routine = DEHNROUTINEN.find((r) => r.id === id)
  const [index, setIndex] = useState(0)
  const [laeuft, setLaeuft] = useState(false)
  const [rest, setRest] = useState(() => (routine ? routine.uebungen[0].sekunden * (routine.uebungen[0].seitig ? 2 : 1) : 0))
  const [fertig, setFertig] = useState(false)
  const ende = useRef<number | null>(null)
  const seiteGewechselt = useRef(false)
  const wachhalten = useRef<{ release: () => Promise<void> } | null>(null)

  const uebung = routine?.uebungen[index]
  const gesamt = uebung ? uebung.sekunden * (uebung.seitig ? 2 : 1) : 0

  // Bildschirm während der Routine anlassen (wo der Browser es kann)
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    if (laeuft && nav.wakeLock) nav.wakeLock.request('screen').then((w) => (wachhalten.current = w)).catch(() => {})
    return () => {
      wachhalten.current?.release().catch(() => {})
      wachhalten.current = null
    }
  }, [laeuft])

  useEffect(() => {
    if (!laeuft || !routine || !uebung) return
    ende.current = Date.now() + rest * 1000
    const t = window.setInterval(() => {
      const r = Math.max(0, Math.ceil((ende.current! - Date.now()) / 1000))
      setRest(r)
      if (uebung.seitig && !seiteGewechselt.current && r <= uebung.sekunden) {
        seiteGewechselt.current = true
        piep()
      }
      if (r === 0) {
        window.clearInterval(t)
        weiter(true)
      }
    }, 200)
    return () => window.clearInterval(t)
    // rest absichtlich nicht als Abhängigkeit: die Endzeit wird nur beim Start/Fortsetzen gesetzt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laeuft, index])

  if (!routine || !uebung) {
    return (
      <Seite titel="Dehnen">
        <p>Diese Routine gibt es nicht.</p>
        <Knopf className="mt-3" onClick={() => navigate('/dehnen')}>Zur Übersicht</Knopf>
      </Seite>
    )
  }

  function springe(i: number) {
    const u = routine!.uebungen[i]
    seiteGewechselt.current = false
    setIndex(i)
    setRest(u.sekunden * (u.seitig ? 2 : 1))
  }

  async function weiter(automatisch = false) {
    if (index + 1 < routine!.uebungen.length) {
      if (automatisch) piep(true)
      springe(index + 1)
    } else {
      setLaeuft(false)
      setFertig(true)
      piep(true)
      await db.dehnen.add({ id: neueId(), datum: toISO(new Date()), routineId: routine!.id })
    }
  }

  if (fertig) {
    return (
      <Seite titel="Geschafft">
        <p className="mb-4 text-lg">„{routine.name}“ ist erledigt.</p>
        <div className="mb-6 rounded-2xl bg-flaeche p-5"><SerieAnzeige /></div>
        <Knopf art="haupt" className="w-full" onClick={() => navigate('/heute')}>Zurück zu heute</Knopf>
      </Seite>
    )
  }

  const zweiteSeite = uebung.seitig && rest <= uebung.sekunden
  const anteil = 1 - rest / gesamt

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col px-4 pb-8 pt-[max(16px,env(safe-area-inset-top))]">
      <div className="mb-6 flex items-center gap-2">
        <Knopf art="leise" aria-label="Routine beenden" className="px-0" onClick={() => navigate(-1)}><IconZurueck /></Knopf>
        <p className="zahl flex-1 text-[15px] text-tinte-2">{routine.name}, Übung {index + 1} von {routine.uebungen.length}</p>
      </div>
      <div className="mb-6 flex gap-1" aria-hidden="true">
        {routine.uebungen.map((_, i) => (
          <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-linie">
            <span className="block h-full bg-training" style={{ width: i < index ? '100%' : i === index ? `${anteil * 100}%` : '0%' }} />
          </span>
        ))}
      </div>

      <h1 className="font-display text-[30px] font-semibold leading-tight">{uebung.name}</h1>
      {uebung.seitig && (
        <p className="mt-1 font-semibold text-training" aria-live="polite">{zweiteSeite ? 'Zweite Seite' : 'Erste Seite'}</p>
      )}
      <p className="mt-3 max-w-[40ch] text-[17px] text-tinte-2">{uebung.beschreibung}</p>

      <div className="my-auto flex flex-col items-center py-10">
        <p className="zahl text-[96px] font-semibold leading-none" role="timer" aria-live="off" aria-label={`${rest} Sekunden`}>
          {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, '0')}
        </p>
      </div>

      <div className="flex items-center justify-center gap-6">
        <Knopf art="neben" aria-label="Vorherige Übung" disabled={index === 0} onClick={() => springe(index - 1)} className="h-14 w-14 px-0"><IconZurueck /></Knopf>
        <button type="button" onClick={() => setLaeuft(!laeuft)} aria-label={laeuft ? 'Pause' : 'Start'}
          className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-full bg-training text-flaeche">
          {laeuft ? <IconPause /> : <IconPlay />}
        </button>
        <Knopf art="neben" aria-label="Nächste Übung" onClick={() => weiter()} className="h-14 w-14 px-0"><IconWeiter /></Knopf>
      </div>
    </main>
  )
}
