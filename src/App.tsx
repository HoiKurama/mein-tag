import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { BEREICH_LISTE } from './config/bereiche'
import { db, standardEinstellungen } from './db/db'
import type { Einstellungen } from './db/types'
import { Einrichtung } from './features/einrichtung/Einrichtung'
import { HeuteSeite } from './features/heute/HeuteSeite'
import { MehrSeite } from './features/mehr/MehrSeite'
import { SchlafSeite } from './features/mehr/SchlafSeite'
import { ImportSeite } from './features/mehr/HealthImport'
import { DehnenSpieler, DehnenUebersicht } from './features/training/Dehnen'
import { VerlaufSeite } from './features/training/Verlauf'
import { WorkoutSeite } from './features/training/Workout'
import { PlanerSeite } from './features/planer/PlanerSeite'
import { SchuleSeite } from './features/schule/SchuleSeite'
import { TrainingSeite } from './features/training/TrainingSeite'
import { BottomNav } from './ui/BottomNav'

/** Setzt Hell/Dunkel und die Bereichsfarben auf <html>. */
function useDarstellung(e: Einstellungen | undefined) {
  useEffect(() => {
    const html = document.documentElement
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const anwenden = () => {
      const dunkel = e?.theme === 'dunkel' || (e?.theme !== 'hell' && mq.matches)
      html.dataset.theme = dunkel ? 'dunkel' : 'hell'
      for (const b of BEREICH_LISTE) {
        const f = e?.farben[b]
        if (f) html.style.setProperty(`--c-${b}`, dunkel ? f.dunkel : f.hell)
        else html.style.removeProperty(`--c-${b}`)
      }
      const meta = document.querySelector('meta[name="theme-color"]')
      meta?.setAttribute('content', dunkel ? '#10161f' : '#f2f4f1')
    }
    anwenden()
    mq.addEventListener('change', anwenden)
    return () => mq.removeEventListener('change', anwenden)
  }, [e?.theme, e?.farben])
}

function Rahmen({ e }: { e: Einstellungen }) {
  const ort = useLocation()
  if (!e.einrichtungFertig && ort.pathname !== '/einrichtung') return <Navigate to="/einrichtung" replace />
  if (ort.pathname === '/einrichtung') return <Einrichtung />
  return (
    <>
      <Routes>
        <Route path="/heute" element={<HeuteSeite />} />
        <Route path="/planer" element={<PlanerSeite />} />
        <Route path="/schule" element={<SchuleSeite />} />
        <Route path="/training" element={<TrainingSeite />} />
        <Route path="/mehr" element={<MehrSeite />} />
        <Route path="/schlaf" element={<SchlafSeite />} />
        <Route path="/import" element={<ImportSeite />} />
        <Route path="/dehnen" element={<DehnenUebersicht />} />
        <Route path="/dehnen/:id" element={<DehnenSpieler />} />
        <Route path="/gym/verlauf" element={<VerlaufSeite />} />
        <Route path="/gym/:planId" element={<WorkoutSeite />} />
        <Route path="*" element={<Navigate to="/heute" replace />} />
      </Routes>
      {!/^\/(dehnen\/.|gym\/(?!verlauf))/.test(ort.pathname) && <BottomNav />}
    </>
  )
}

export default function App() {
  // null = geladen, aber noch keine Einstellungen (erster Start oder nach „Alle Daten löschen“)
  const e = useLiveQuery(async () => (await db.einstellungen.get('app')) ?? null)
  useDarstellung(e ?? undefined)

  useEffect(() => {
    if (e === null) db.einstellungen.put(standardEinstellungen())
  }, [e])

  if (!e) return null
  return (
    <HashRouter>
      <Rahmen e={e} />
    </HashRouter>
  )
}
