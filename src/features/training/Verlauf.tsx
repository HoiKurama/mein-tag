import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../db/db'
import { verlauf, type VerlaufPunkt } from '../../logic/training'
import { vonISO } from '../../logic/zeit'
import { Abschnitt, Feld, Leer, Seite } from '../../ui/bausteine'

const kurz = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric' })
const kg = (n: number) => `${String(n).replace('.', ',')} kg`

/** Linie: schwerstes Gewicht je Training. Eine Reihe, daher keine Legende; Tippen zeigt den Wert. */
function Linie({ punkte }: { punkte: VerlaufPunkt[] }) {
  const [aktiv, setAktiv] = useState<number | null>(null)
  const B = 340
  const H = 180
  const rand = { l: 36, r: 12, o: 12, u: 24 }
  const werte = punkte.map((p) => p.maxGewicht)
  const min = Math.floor(Math.min(...werte) * 0.9)
  const max = Math.ceil(Math.max(...werte) * 1.05) || 1
  const x = (i: number) => rand.l + (punkte.length === 1 ? (B - rand.l - rand.r) / 2 : (i * (B - rand.l - rand.r)) / (punkte.length - 1))
  const y = (v: number) => rand.o + (1 - (v - min) / Math.max(1, max - min)) * (H - rand.o - rand.u)
  const linien = [min, Math.round((min + max) / 2), max]
  const pfad = punkte.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.maxGewicht)}`).join(' ')
  const a = aktiv !== null ? punkte[aktiv] : null

  return (
    <figure>
      <svg viewBox={`0 0 ${B} ${H}`} className="w-full" role="img" aria-label={`Schwerstes Gewicht je Training, von ${kg(werte[0])} bis ${kg(werte[werte.length - 1])}`}>
        {linien.map((v) => (
          <g key={v}>
            <line x1={rand.l} x2={B - rand.r} y1={y(v)} y2={y(v)} stroke="var(--linie)" strokeWidth={1} />
            <text x={rand.l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--tinte-2)" className="zahl">{v}</text>
          </g>
        ))}
        <path d={pfad} fill="none" stroke="var(--c-training)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {punkte.map((p, i) => (
          <g key={p.datum + i}>
            <circle cx={x(i)} cy={y(p.maxGewicht)} r={aktiv === i ? 6 : 4} fill="var(--c-training)" stroke="var(--flaeche)" strokeWidth={2} />
            {/* größere Trefferfläche zum Antippen */}
            <circle cx={x(i)} cy={y(p.maxGewicht)} r={16} fill="transparent" className="cursor-pointer"
              onClick={() => setAktiv(aktiv === i ? null : i)} onMouseEnter={() => setAktiv(i)} />
          </g>
        ))}
        {[0, punkte.length - 1].filter((i, j, arr) => arr.indexOf(i) === j).map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 && punkte.length > 1 ? 'start' : 'end'} fontSize="11" fill="var(--tinte-2)">{kurz.format(vonISO(punkte[i].datum))}</text>
        ))}
      </svg>
      <figcaption className="zahl mt-1 min-h-6 text-[15px]" aria-live="polite">
        {a ? <><span className="font-semibold">{kg(a.maxGewicht)}</span> <span className="text-tinte-2">am {kurz.format(vonISO(a.datum))}</span></> : <span className="text-tinte-2">Tippe auf einen Punkt für den Wert.</span>}
      </figcaption>
    </figure>
  )
}

export function VerlaufSeite() {
  const workouts = useLiveQuery(() => db.workouts.toArray()) ?? []
  const namen = [...new Set(workouts.filter((w) => w.fertig).flatMap((w) => w.saetze.filter((s) => s.erledigt).map((s) => s.uebung)))].sort()
  const [uebung, setUebung] = useState('')
  const gewaehlt = uebung || namen[0] || ''
  const punkte = gewaehlt ? verlauf(workouts, gewaehlt) : []

  return (
    <Seite titel="Verlauf">
      {namen.length === 0 ? (
        <Leer text="Sobald du ein Gym-Training abgeschlossen hast, siehst du hier, wie sich deine Gewichte entwickeln." />
      ) : (
        <>
          <Feld label="Übung">
            <select value={gewaehlt} onChange={(e) => setUebung(e.target.value)}>
              {namen.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Feld>
          <Abschnitt titel={`${gewaehlt}: schwerstes Gewicht`}>
            <div className="rounded-2xl bg-flaeche p-4"><Linie punkte={punkte} /></div>
          </Abschnitt>
          <Abschnitt titel="Alle Einträge">
            <table className="w-full overflow-hidden rounded-2xl bg-flaeche text-left text-[15px]">
              <thead><tr className="border-b border-linie text-sm text-tinte-2"><th className="py-2 pl-4 font-normal">Datum</th><th className="font-normal">Schwerster Satz</th><th className="pr-4 text-right font-normal">Volumen</th></tr></thead>
              <tbody>
                {[...punkte].reverse().map((p, i) => (
                  <tr key={p.datum + i} className="zahl border-b border-linie last:border-0">
                    <td className="py-2 pl-4">{kurz.format(vonISO(p.datum))}</td>
                    <td>{kg(p.maxGewicht)}</td>
                    <td className="pr-4 text-right">{Math.round(p.volumen).toLocaleString('de-DE')} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Abschnitt>
        </>
      )}
    </Seite>
  )
}
