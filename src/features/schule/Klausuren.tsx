import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, neueId } from '../../db/db'
import { useTagesDaten } from '../../db/hooks'
import type { Klausur } from '../../db/types'
import { erstelleLernplan, type Lernblock } from '../../logic/lernplan'
import { dauerText, minuten, plusTage, tageZwischen, toISO, vonISO, wochentag } from '../../logic/zeit'
import { zeitleiste } from '../../logic/zeitleiste'
import { Blatt, Feld, Knopf, Leer, Segmente } from '../../ui/bausteine'
import { IconLoeschen, IconPlus, IconWeiter } from '../../ui/Icons'

const lang = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })

export function countdownText(datum: string, heute = new Date()): string {
  const t = tageZwischen(heute, vonISO(datum))
  if (t === 0) return 'heute'
  if (t === 1) return 'morgen'
  if (t < 0) return 'vorbei'
  return `in ${t} Tagen`
}

function LernplanBereich({ klausur, fach }: { klausur: Klausur; fach: string }) {
  const daten = useTagesDaten()
  const vorhanden = useLiveQuery(() => db.termine.filter((t) => t.klausurId === klausur.id).toArray(), [klausur.id]) ?? []
  const [stunden, setStunden] = useState(4)
  const [blockMin, setBlockMin] = useState(45)
  const [proTag, setProTag] = useState(1)
  const [ab, setAb] = useState('15:00')
  const [bis, setBis] = useState('20:30')
  const [vorschlag, setVorschlag] = useState<{ bloecke: Lernblock[]; fehlend: number } | null>(null)
  if (!daten) return null

  const heute = new Date()
  const tageBis = tageZwischen(heute, vonISO(klausur.datum))

  function berechnen() {
    const eigene = new Set(vorhanden.map((t) => `t-${t.id}`))
    setVorschlag(
      erstelleLernplan({
        klausurDatum: vonISO(klausur.datum),
        heute,
        anzahlBloecke: Math.ceil((stunden * 60) / blockMin),
        blockMin,
        maxProTag: proTag,
        fenster: (tag) => ({
          // am Wochenende darf es früher losgehen, heute erst ab jetzt
          start: Math.max(wochentag(tag) >= 6 ? Math.min(minuten(ab), 10 * 60) : minuten(ab), toISO(tag) === toISO(heute) ? heute.getHours() * 60 + heute.getMinutes() + 15 : 0),
          ende: minuten(bis),
        }),
        belegt: (tag) => zeitleiste(tag, daten!).filter((b) => (b.art === 'unterricht' || b.art === 'termin') && !eigene.has(b.id)),
      }),
    )
  }

  async function uebernehmen() {
    if (!vorschlag) return
    await db.transaction('rw', db.termine, async () => {
      await db.termine.bulkDelete(vorhanden.map((t) => t.id))
      await db.termine.bulkAdd(
        vorschlag.bloecke.map((b) => ({
          id: neueId(),
          titel: `Lernen ${fach}`,
          bereich: 'lernen' as const,
          typ: 'lernen' as const,
          datum: b.datum,
          beginn: b.beginn,
          ende: b.ende,
          fest: false,
          klausurId: klausur.id,
        })),
      )
    })
    setVorschlag(null)
  }

  if (tageBis < 1) return null

  return (
    <section className="mt-5 rounded-2xl bg-flaeche-2 p-4">
      <h3 className="font-display text-lg font-semibold">Lernplan</h3>
      {vorhanden.length > 0 && !vorschlag && (
        <div className="mb-3">
          <p className="text-[15px]">{vorhanden.length} Lernblöcke stehen im Planer:</p>
          <ul className="zahl mt-1 text-[15px] text-tinte-2">
            {[...vorhanden].sort((a, b) => (a.datum ?? '').localeCompare(b.datum ?? '')).map((t) => (
              <li key={t.id}>{lang.format(vonISO(t.datum!))}, {t.beginn}–{t.ende}</li>
            ))}
          </ul>
          <Knopf art="leise" className="mt-1 text-gefahr" onClick={() => db.termine.bulkDelete(vorhanden.map((t) => t.id))}>Lernplan löschen</Knopf>
        </div>
      )}
      <p className="mb-3 text-[15px] text-tinte-2">
        Verteilt die Lernzeit rückwärts vom Klausurtag auf freie Zeiten in deinem Planer, um Unterricht und Training herum.
      </p>
      <Feld label={`Lernzeit: ${dauerText(stunden * 60)}`}>
        <input type="range" min={1} max={15} step={0.5} value={stunden} onChange={(e) => setStunden(Number(e.target.value))} className="min-h-11 border-0 bg-transparent px-0 accent-[var(--c-lernen)]" />
      </Feld>
      <div className="mb-4">
        <span className="mb-1.5 block text-[15px] font-semibold">Länge eines Blocks</span>
        <Segmente<number> label="Länge eines Blocks" wert={blockMin} onWahl={setBlockMin}
          werte={[30, 45, 60, 90].map((m) => ({ wert: m, text: `${m} min` }))} />
      </div>
      <div className="mb-4">
        <span className="mb-1.5 block text-[15px] font-semibold">Höchstens pro Tag</span>
        <Segmente<number> label="Höchstens pro Tag" wert={proTag} onWahl={setProTag}
          werte={[{ wert: 1, text: '1 Block' }, { wert: 2, text: '2 Blöcke' }, { wert: 3, text: '3 Blöcke' }]} />
      </div>
      <div className="flex gap-3">
        <Feld label="Lernen ab"><input type="time" value={ab} onChange={(e) => setAb(e.target.value)} /></Feld>
        <Feld label="Spätestens bis"><input type="time" value={bis} onChange={(e) => setBis(e.target.value)} /></Feld>
      </div>
      <Knopf art="haupt" className="w-full" onClick={berechnen}>{vorhanden.length ? 'Neu berechnen' : 'Lernplan berechnen'}</Knopf>

      {vorschlag && (
        <div className="mt-4" role="status">
          {vorschlag.bloecke.length > 0 ? (
            <>
              <p className="font-semibold">Vorschlag: {vorschlag.bloecke.length} Blöcke</p>
              <ul className="zahl mt-1 text-[15px]">
                {vorschlag.bloecke.map((b) => <li key={b.datum + b.beginn}>{lang.format(vonISO(b.datum))}, {b.beginn}–{b.ende}</li>)}
              </ul>
            </>
          ) : (
            <p className="font-semibold">Bis zur Klausur ist kein passendes freies Zeitfenster mehr da.</p>
          )}
          {vorschlag.fehlend > 0 && (
            <p className="mt-2 text-[15px] font-semibold text-gefahr">
              {vorschlag.fehlend} {vorschlag.fehlend === 1 ? 'Block passt' : 'Blöcke passen'} nicht mehr hinein. Erlaube mehr Blöcke pro Tag, kürzere Blöcke oder ein späteres Ende.
            </p>
          )}
          {vorschlag.bloecke.length > 0 && (
            <Knopf art="haupt" className="mt-3 w-full" onClick={uebernehmen}>In den Planer übernehmen</Knopf>
          )}
        </div>
      )}
    </section>
  )
}

function KlausurBlatt({ klausur, onZu }: { klausur: Klausur; onZu: () => void }) {
  const kurse = useLiveQuery(() => db.kurse.toArray()) ?? []
  const [k, setK] = useState(klausur)
  const [themen, setThemen] = useState(klausur.themen.join('\n'))
  const [fehler, setFehler] = useState('')
  const gespeichert = useLiveQuery(() => db.klausuren.get(klausur.id), [klausur.id])
  const set = (teil: Partial<Klausur>) => setK((x) => ({ ...x, ...teil }))
  const fach = kurse.find((x) => x.id === k.kursId)?.fach ?? 'Klausur'

  async function speichern(schliessen = true) {
    if (!k.kursId) return setFehler('Wähle das Fach.')
    await db.klausuren.put({ ...k, themen: themen.split('\n').map((t) => t.trim()).filter(Boolean) })
    if (schliessen) onZu()
  }

  async function loeschen() {
    await db.transaction('rw', db.klausuren, db.termine, async () => {
      await db.termine.filter((t) => t.klausurId === k.id).delete()
      await db.klausuren.delete(k.id)
    })
    onZu()
  }

  return (
    <Blatt offen onZu={onZu} titel={gespeichert ? `${fach}-Klausur` : 'Neue Klausur'}
      fuss={
        <>
          {gespeichert && <Knopf art="leise" className="text-gefahr" onClick={loeschen}><IconLoeschen /> Löschen</Knopf>}
          <Knopf art="haupt" className="flex-1" onClick={() => speichern(!!gespeichert)}>Speichern</Knopf>
        </>
      }>
      <Feld label="Fach">
        <select value={k.kursId} onChange={(e) => set({ kursId: e.target.value })}>
          <option value="">Fach wählen</option>
          {kurse.map((x) => <option key={x.id} value={x.id}>{x.fach} ({x.art})</option>)}
        </select>
      </Feld>
      <div className="flex gap-3">
        <Feld label="Datum"><input type="date" value={k.datum} onChange={(e) => set({ datum: e.target.value })} /></Feld>
        <Feld label="Stunde (optional)">
          <input type="number" inputMode="numeric" min={1} max={12} value={k.stundeNr ?? ''} className="zahl"
            onChange={(e) => set({ stundeNr: e.target.value ? Number(e.target.value) : undefined })} />
        </Feld>
      </div>
      <Feld label="Themen" hinweis="Ein Thema pro Zeile.">
        <textarea rows={4} value={themen} onChange={(e) => setThemen(e.target.value)} />
      </Feld>
      {fehler && <p role="alert" className="font-semibold text-gefahr">{fehler}</p>}
      {gespeichert ? (
        <LernplanBereich klausur={gespeichert} fach={fach} />
      ) : (
        <p className="text-[15px] text-tinte-2">Nach dem Speichern kannst du hier einen Lernplan erstellen lassen.</p>
      )}
    </Blatt>
  )
}

export function Klausuren() {
  const heute = toISO(new Date())
  const klausuren = useLiveQuery(() => db.klausuren.orderBy('datum').toArray()) ?? []
  const kurse = useLiveQuery(() => db.kurse.toArray()) ?? []
  const [offen, setOffen] = useState<Klausur | null>(null)
  const kommend = klausuren.filter((k) => k.datum >= heute)
  const vorbei = klausuren.filter((k) => k.datum < heute).reverse().slice(0, 5)
  const neu = (): Klausur => ({ id: neueId(), kursId: '', datum: toISO(plusTage(new Date(), 14)), themen: [] })

  const zeile = (k: Klausur) => {
    const kurs = kurse.find((x) => x.id === k.kursId)
    const tage = tageZwischen(new Date(), vonISO(k.datum))
    return (
      <li key={k.id}>
        <button type="button" onClick={() => setOffen(k)} className="flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left hover:bg-flaeche-2">
          <span className="zahl flex w-14 shrink-0 flex-col items-center">
            <span className={`text-[26px] font-semibold leading-none ${tage <= 3 && tage >= 0 ? 'text-gefahr' : ''}`}>{Math.max(0, tage)}</span>
            <span className="text-[12px] text-tinte-2">{tage === 1 ? 'Tag' : 'Tage'}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{kurs?.fach ?? 'Klausur'} {kurs && <span className="font-normal text-tinte-2">{kurs.art}</span>}</span>
            <span className="block truncate text-sm text-tinte-2">
              <span className="zahl">{lang.format(vonISO(k.datum))}</span>
              {k.themen.length > 0 && `, ${k.themen.join(', ')}`}
            </span>
          </span>
          <IconWeiter />
        </button>
      </li>
    )
  }

  return (
    <div>
      {kommend.length === 0 ? (
        <Leer text="Keine Klausur eingetragen. Mit Datum und Themen kann die App dir einen Lernplan vorschlagen." knopf="Klausur eintragen" onKnopf={() => setOffen(neu())} />
      ) : (
        <>
          <ul className="divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">{kommend.map(zeile)}</ul>
          <Knopf className="mt-3" onClick={() => setOffen(neu())}><IconPlus /> Klausur eintragen</Knopf>
        </>
      )}
      {vorbei.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-[15px] font-semibold text-tinte-2">Zuletzt geschrieben</p>
          <ul className="divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche opacity-70">{vorbei.map(zeile)}</ul>
        </div>
      )}
      {offen && <KlausurBlatt klausur={offen} onZu={() => setOffen(null)} />}
    </div>
  )
}
