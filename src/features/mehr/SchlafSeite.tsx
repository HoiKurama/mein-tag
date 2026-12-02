import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from '../../db/db'
import { useTagesDaten } from '../../db/hooks'
import type { SchlafLog } from '../../db/types'
import { schlafPlan } from '../../logic/schlaf'
import { schlafDauer, wochenschnitt } from '../../logic/schlafLog'
import { dauerText, plusTage, toISO, wochentag } from '../../logic/zeit'
import { Abschnitt, Feld, Knopf, Seite, Segmente } from '../../ui/bausteine'
import { SchlafFelder, SchulwegFelder } from './EinstellungsFelder'
import { WOCHENTAGE_KURZ } from '../../config/stundenraster'
import type { HealthSchlaf } from '../../logic/healthImport'
import { HealthEinfuegen, KurzbefehlAnleitung, SchlafBestaetigen } from './HealthImport'

const GEFUEHL = ['', 'sehr müde', 'müde', 'okay', 'fit', 'sehr fit']

function NachtEintragen({ vorgabeBett, vorgabeAuf }: { vorgabeBett: string; vorgabeAuf: string }) {
  const heute = toISO(new Date())
  const vorhanden = useLiveQuery(() => db.schlaf.where('datum').equals(heute).first(), [heute])
  const [bett, setBett] = useState(vorgabeBett)
  const [auf, setAuf] = useState(vorgabeAuf)
  const [gefuehl, setGefuehl] = useState<SchlafLog['gefuehl']>(3)
  const [bearbeiten, setBearbeiten] = useState(false)
  const [ausHealth, setAusHealth] = useState<HealthSchlaf | null>(null)

  useEffect(() => {
    if (vorhanden) {
      setBett(vorhanden.bett)
      setAuf(vorhanden.auf)
      setGefuehl(vorhanden.gefuehl)
    }
  }, [vorhanden])

  if (ausHealth) {
    return <SchlafBestaetigen schlaf={ausHealth} onFertig={() => { setAusHealth(null); setBearbeiten(false) }} />
  }

  if (vorhanden && !bearbeiten) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-flaeche px-4 py-3">
        <p>
          <span className="zahl text-[22px] font-semibold">{dauerText(schlafDauer(vorhanden.bett, vorhanden.auf))}</span>
          <span className="block text-sm text-tinte-2">
            <span className="zahl">{vorhanden.bett}–{vorhanden.auf}</span>, {GEFUEHL[vorhanden.gefuehl]}
          </span>
        </p>
        <Knopf onClick={() => setBearbeiten(true)}>Ändern</Knopf>
      </div>
    )
  }

  async function speichern() {
    await db.schlaf.put({ id: vorhanden?.id ?? heute, datum: heute, bett, auf, gefuehl })
    setBearbeiten(false)
  }

  return (
    <div className="rounded-2xl bg-flaeche p-4">
      <div className="flex gap-3">
        <Feld label="Ins Bett"><input type="time" value={bett} onChange={(e) => setBett(e.target.value)} /></Feld>
        <Feld label="Aufgestanden"><input type="time" value={auf} onChange={(e) => setAuf(e.target.value)} /></Feld>
      </div>
      <p className="zahl -mt-2 mb-3 text-[15px] text-tinte-2">{dauerText(schlafDauer(bett, auf))} Schlaf</p>
      <span className="mb-1.5 block text-[15px] font-semibold">Wie fühlst du dich?</span>
      <Segmente<number> label="Wie fühlst du dich?" wert={gefuehl} onWahl={(g) => setGefuehl(g as SchlafLog['gefuehl'])}
        werte={[1, 2, 3, 4, 5].map((g) => ({ wert: g, text: String(g) }))} />
      <p className="mt-1 text-sm text-tinte-2">1 = sehr müde, 5 = sehr fit. Gerade: {GEFUEHL[gefuehl]}.</p>
      <Knopf art="haupt" className="mt-4 w-full" onClick={speichern}>Nacht speichern</Knopf>
      <div className="mt-3 border-t border-linie pt-3">
        <HealthEinfuegen onSchlaf={setAusHealth} />
      </div>
    </div>
  )
}

function Wochenbalken({ logs, ziel }: { logs: SchlafLog[]; ziel: number }) {
  const heute = new Date()
  const tage = Array.from({ length: 7 }, (_, i) => plusTage(heute, i - 6))
  const max = Math.max(ziel + 60, ...logs.map((l) => schlafDauer(l.bett, l.auf)))
  const h = 112
  return (
    <figure>
      <div className="relative flex items-end gap-2" style={{ height: h }} role="img"
        aria-label={`Schlaf der letzten 7 Nächte. Ziel ${dauerText(ziel)}.`}>
        <span aria-hidden="true" className="absolute inset-x-0 border-t-2 border-dashed border-schlaf" style={{ bottom: (ziel / max) * h }} />
        {tage.map((t) => {
          const l = logs.find((x) => x.datum === toISO(t))
          const d = l ? schlafDauer(l.bett, l.auf) : 0
          return (
            <span key={toISO(t)} className="flex-1 rounded-t-md"
              style={{ height: d ? (d / max) * h : 3, background: d ? (d >= ziel ? 'var(--c-schlaf)' : 'color-mix(in srgb, var(--c-schlaf) 45%, var(--flaeche))') : 'var(--linie)' }}
              title={l ? `${dauerText(d)}` : 'nicht eingetragen'} />
          )
        })}
      </div>
      <div className="mt-1 flex gap-2" aria-hidden="true">
        {tage.map((t) => <span key={toISO(t)} className="flex-1 text-center text-[12px] text-tinte-2">{WOCHENTAGE_KURZ[wochentag(t) - 1]}</span>)}
      </div>
      <figcaption className="mt-1 text-sm text-tinte-2">Gestrichelte Linie: dein Schlafziel. Blasse Balken liegen darunter.</figcaption>
    </figure>
  )
}

export function SchlafSeite() {
  const daten = useTagesDaten()
  const logs = useLiveQuery(() => db.schlaf.where('datum').aboveOrEqual(toISO(plusTage(new Date(), -13))).toArray()) ?? []
  if (!daten) return null
  const heute = new Date()
  const plan = schlafPlan(heute, daten)
  const gestern = schlafPlan(plusTage(heute, -1), daten)
  const ziel = daten.einstellungen.schlafZielMin
  const w = wochenschnitt(logs, heute, ziel)

  return (
    <Seite titel="Schlaf">
      <section className="relative mb-7 overflow-hidden rounded-[22px] p-5 pl-6" style={{ background: 'color-mix(in srgb, var(--c-schlaf) 14%, var(--flaeche))' }}>
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-schlaf" />
        <p className="text-[15px] font-semibold text-schlaf">Heute Abend</p>
        <p className="mt-1 flex items-baseline gap-2">
          <span className="text-tinte-2">Ins Bett spätestens</span>
          <span className="zahl text-[34px] font-semibold leading-none">{plan.bettText}</span>
        </p>
        <p className="mt-1 flex items-baseline gap-2">
          <span className="text-tinte-2">Wecker</span>
          <span className="zahl text-[22px] font-semibold">{plan.weckerText}</span>
        </p>
        <p className="mt-3 text-[15px] text-tinte-2">{plan.erklaerung}</p>
      </section>

      <Abschnitt titel="Letzte Nacht">
        <NachtEintragen vorgabeBett={gestern.bettText} vorgabeAuf={gestern.weckerText} />
        <div className="mt-3"><KurzbefehlAnleitung /></div>
      </Abschnitt>

      <Abschnitt titel="Diese Woche">
        <Wochenbalken logs={logs} ziel={ziel} />
        {w.anzahl > 0 ? (
          <p className="mt-3 text-[15px]">
            Schnitt <span className="zahl font-semibold">{dauerText(w.schnittMin!)}</span> aus {w.anzahl} {w.anzahl === 1 ? 'Nacht' : 'Nächten'},
            Gefühl <span className="zahl font-semibold">{String(w.gefuehl).replace('.', ',')}</span> von 5.
            {w.unterZiel > 0 && ` ${w.unterZiel} ${w.unterZiel === 1 ? 'Nacht lag' : 'Nächte lagen'} unter deinem Ziel.`}
          </p>
        ) : (
          <p className="mt-3 text-[15px] text-tinte-2">Trag jeden Morgen kurz ein, wie du geschlafen hast. Dann siehst du hier deinen Wochenschnitt.</p>
        )}
      </Abschnitt>

      <Abschnitt titel="Einstellungen">
        <div className="rounded-2xl bg-flaeche p-4">
          <SchlafFelder />
          <SchulwegFelder />
        </div>
      </Abschnitt>
    </Seite>
  )
}
