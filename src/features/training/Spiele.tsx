import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { PACKLISTEN } from '../../config/packlisten'
import { db, neueId } from '../../db/db'
import type { SpielInfo, Termin } from '../../db/types'
import { leseSaetze, saisonbilanz, spielGewonnen } from '../../logic/training'
import { toISO, vonISO } from '../../logic/zeit'
import { Blatt, Feld, Knopf, Leer, Segmente } from '../../ui/bausteine'
import { IconHaken, IconLoeschen, IconPlus } from '../../ui/Icons'

const SPORT: Record<SpielInfo['sportart'], string> = { volleyball: 'Volleyball', badminton: 'Badminton' }
const kurz = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })

/** Abhakbare Packliste für einen Termin an einem Tag. Liste ist pro Termin anpassbar. */
export function Packliste({ termin, datum }: { termin: Termin; datum: string }) {
  const live = useLiveQuery(() => db.termine.get(termin.id), [termin.id]) ?? termin
  const [neu, setNeu] = useState('')
  const liste = live.packliste ?? PACKLISTEN[live.typ] ?? []
  const gepackt = new Set(live.gepackt?.[datum] ?? [])

  const umschalten = (ding: string) => {
    const n = new Set(gepackt)
    if (n.has(ding)) n.delete(ding)
    else n.add(ding)
    // nur die letzten Tage merken
    const alt = Object.fromEntries(Object.entries(live.gepackt ?? {}).filter(([d]) => d >= toISO(new Date(Date.now() - 14 * 864e5))))
    db.termine.update(live.id, { gepackt: { ...alt, [datum]: [...n] } })
  }

  return (
    <div>
      <p className="mb-1 flex items-baseline justify-between">
        <span className="font-semibold">Packliste</span>
        <span className="zahl text-sm text-tinte-2">{gepackt.size}/{liste.length}</span>
      </p>
      <ul className="flex flex-col">
        {liste.map((ding) => {
          const an = gepackt.has(ding)
          return (
            <li key={ding} className="flex items-center">
              <button type="button" role="checkbox" aria-checked={an} onClick={() => umschalten(ding)} className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 text-left">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${an ? 'border-training bg-training text-flaeche' : 'border-tinte-2'}`}>{an && <IconHaken />}</span>
                <span className={an ? 'text-tinte-2 line-through' : ''}>{ding}</span>
              </button>
              <Knopf art="leise" className="px-0 text-tinte-2" aria-label={`${ding} von der Liste nehmen`}
                onClick={() => db.termine.update(live.id, { packliste: liste.filter((x) => x !== ding) })}>
                <IconLoeschen />
              </Knopf>
            </li>
          )
        })}
      </ul>
      <form className="mt-1 flex gap-2" onSubmit={(e) => {
        e.preventDefault()
        if (!neu.trim()) return
        db.termine.update(live.id, { packliste: [...liste, neu.trim()] })
        setNeu('')
      }}>
        <input value={neu} onChange={(e) => setNeu(e.target.value)} placeholder="Etwas hinzufügen" aria-label="Etwas zur Packliste hinzufügen" />
        <Knopf type="submit" aria-label="Hinzufügen" className="px-3"><IconPlus /></Knopf>
      </form>
    </div>
  )
}

function SpielBlatt({ termin, onZu }: { termin: Termin; onZu: () => void }) {
  const [t, setT] = useState(termin)
  const [ergebnis, setErgebnis] = useState((termin.spiel?.saetze ?? []).map((s) => `${s.eigen}:${s.gegner}`).join(', '))
  const istNeu = !termin.spiel?.gegner && !termin.titel
  const sp = t.spiel ?? { sportart: 'volleyball' as const }
  const setS = (teil: Partial<SpielInfo>) => setT({ ...t, spiel: { ...sp, ...teil } })

  async function speichern() {
    const saetze = leseSaetze(ergebnis)
    const spiel = { ...sp, gegner: sp.gegner?.trim() || undefined, saetze: saetze.length ? saetze : undefined }
    await db.termine.put({
      ...t,
      titel: `${SPORT[spiel.sportart]}${spiel.gegner ? ` gegen ${spiel.gegner}` : '-Spiel'}`,
      spiel,
      ort: t.ort?.trim() || undefined,
    })
    onZu()
  }

  return (
    <Blatt offen onZu={onZu} titel={istNeu ? 'Spiel eintragen' : t.titel}
      fuss={
        <>
          {!istNeu && <Knopf art="leise" className="text-gefahr" onClick={async () => { await db.termine.delete(t.id); onZu() }}><IconLoeschen /> Löschen</Knopf>}
          <Knopf art="haupt" className="flex-1" onClick={speichern}>Speichern</Knopf>
        </>
      }>
      <div className="mb-4">
        <Segmente<SpielInfo['sportart']> label="Sportart" wert={sp.sportart} onWahl={(sportart) => setS({ sportart })}
          werte={[{ wert: 'volleyball', text: 'Volleyball' }, { wert: 'badminton', text: 'Badminton' }]} />
      </div>
      <Feld label="Gegner"><input value={sp.gegner ?? ''} onChange={(e) => setS({ gegner: e.target.value })} autoComplete="off" /></Feld>
      <div className="mb-4">
        <Segmente<string> label="Heim oder auswärts" wert={sp.heim === false ? 'aus' : 'heim'} onWahl={(w) => setS({ heim: w === 'heim' })}
          werte={[{ wert: 'heim', text: 'Heimspiel' }, { wert: 'aus', text: 'Auswärts' }]} />
      </div>
      <div className="flex gap-3">
        <Feld label="Datum"><input type="date" value={t.datum} onChange={(e) => setT({ ...t, datum: e.target.value })} /></Feld>
      </div>
      <div className="flex gap-3">
        <Feld label="Beginn"><input type="time" value={t.beginn} onChange={(e) => setT({ ...t, beginn: e.target.value })} /></Feld>
        <Feld label="Ende (ca.)"><input type="time" value={t.ende} onChange={(e) => setT({ ...t, ende: e.target.value })} /></Feld>
      </div>
      <Feld label="Ort / Halle"><input value={t.ort ?? ''} onChange={(e) => setT({ ...t, ort: e.target.value })} autoComplete="off" /></Feld>
      <div className="flex gap-3">
        <Feld label="Treffpunkt um"><input type="time" value={sp.treffpunkt ?? ''} onChange={(e) => setS({ treffpunkt: e.target.value || undefined })} /></Feld>
        <Feld label="Abfahrt um"><input type="time" value={sp.abfahrt ?? ''} onChange={(e) => setS({ abfahrt: e.target.value || undefined })} /></Feld>
      </div>
      <Feld label="Treffpunkt (Ort)"><input value={sp.treffort ?? ''} onChange={(e) => setS({ treffort: e.target.value })} autoComplete="off" /></Feld>
      <Feld label="Ergebnis in Sätzen" hinweis="Eigene Punkte zuerst, z. B. 25:20, 18:25, 15:12">
        <input value={ergebnis} onChange={(e) => setErgebnis(e.target.value)} inputMode="text" autoComplete="off" className="zahl" />
      </Feld>
      <Feld label="Notiz"><textarea rows={3} value={t.notiz ?? ''} onChange={(e) => setT({ ...t, notiz: e.target.value })} /></Feld>
      {!istNeu && t.datum && <div className="mt-2 rounded-xl bg-flaeche-2 p-3"><Packliste termin={t} datum={t.datum} /></div>}
    </Blatt>
  )
}

export function SpieleBereich() {
  const heute = toISO(new Date())
  const spiele = useLiveQuery(() => db.termine.filter((t) => t.typ === 'spiel').toArray()) ?? []
  const [offen, setOffen] = useState<Termin | null>(null)
  const kommend = spiele.filter((t) => (t.datum ?? '') >= heute).sort((a, b) => (a.datum ?? '').localeCompare(b.datum ?? ''))
  const vorbei = spiele.filter((t) => (t.datum ?? '') < heute).sort((a, b) => (b.datum ?? '').localeCompare(a.datum ?? ''))
  const bilanz = saisonbilanz(spiele)
  const neu = (): Termin => ({ id: neueId(), titel: '', bereich: 'training', typ: 'spiel', beginn: '10:00', ende: '15:00', datum: heute, fest: true, belastung: 'hart', spiel: { sportart: 'volleyball', heim: true } })

  const zeile = (t: Termin) => {
    const g = t.spiel ? spielGewonnen(t.spiel) : null
    const s = t.spiel?.saetze
    return (
      <li key={t.id}>
        <button type="button" onClick={() => setOffen(t)} className="flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left hover:bg-flaeche-2">
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t.titel}</span>
            <span className="block truncate text-sm text-tinte-2">
              <span className="zahl">{t.datum ? kurz.format(vonISO(t.datum)) : ''}, {t.beginn}</span>
              {t.spiel?.treffpunkt && `, Treffen ${t.spiel.treffpunkt}`}
              {t.spiel?.abfahrt && `, Abfahrt ${t.spiel.abfahrt}`}
              {t.ort && `, ${t.ort}`}
            </span>
          </span>
          {s && (
            <span className="zahl shrink-0 text-right">
              <span className="block font-semibold">{s.filter((x) => x.eigen > x.gegner).length}:{s.filter((x) => x.gegner > x.eigen).length}</span>
              <span className="block text-sm text-tinte-2">{g === true ? 'Sieg' : g === false ? 'Niederlage' : 'offen'}</span>
            </span>
          )}
        </button>
      </li>
    )
  }

  return (
    <div>
      {bilanz.length > 0 && (
        <div className="mb-3 grid grid-cols-2 gap-3">
          {bilanz.map((b) => (
            <div key={b.sportart} className="rounded-2xl bg-flaeche p-3.5">
              <p className="text-[14px] font-semibold text-tinte-2">{SPORT[b.sportart]}, Saison</p>
              <p className="zahl text-[26px] font-semibold leading-tight">{b.siege}:{b.niederlagen}</p>
              <p className="zahl text-sm text-tinte-2">{b.spiele} {b.spiele === 1 ? 'Spiel' : 'Spiele'}, Sätze {b.saetzeEigen}:{b.saetzeGegner}</p>
            </div>
          ))}
        </div>
      )}
      {kommend.length === 0 && vorbei.length === 0 ? (
        <Leer text="Trag Spiele und Turniere ein: mit Treffpunkt, Abfahrt und hinterher dem Ergebnis für deine Saisonbilanz." knopf="Spiel eintragen" onKnopf={() => setOffen(neu())} />
      ) : (
        <>
          {kommend.length > 0 && <ul className="mb-3 divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">{kommend.map(zeile)}</ul>}
          {vorbei.length > 0 && (
            <>
              <p className="mb-2 text-[15px] font-semibold text-tinte-2">Gespielt</p>
              <ul className="divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">{vorbei.slice(0, 10).map(zeile)}</ul>
            </>
          )}
          <Knopf className="mt-3" onClick={() => setOffen(neu())}><IconPlus /> Spiel eintragen</Knopf>
        </>
      )}
      {offen && <SpielBlatt termin={offen} onZu={() => setOffen(null)} />}
    </div>
  )
}
