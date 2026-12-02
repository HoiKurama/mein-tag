import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, neueId } from '../../db/db'
import { useTagesDaten } from '../../db/hooks'
import type { Aufgabe, Kurs } from '../../db/types'
import { plusTage, tageZwischen, toISO, vonISO } from '../../logic/zeit'
import { naechsteStunde } from '../../logic/zeitleiste'
import { Blatt, Feld, Knopf, Leer } from '../../ui/bausteine'
import { IconHaken, IconLoeschen, IconPlus } from '../../ui/Icons'

const kurz = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })

export function faelligText(faellig: string, heute = new Date()): string {
  const t = tageZwischen(heute, vonISO(faellig))
  if (t < 0) return t === -1 ? 'seit gestern fällig' : `seit ${-t} Tagen fällig`
  if (t === 0) return 'heute fällig'
  if (t === 1) return 'für morgen'
  return `bis ${kurz.format(vonISO(faellig))}`
}

/** Runder Abhak-Knopf, 44 px groß. */
export function AbhakKnopf({ erledigt, onWechsel, label }: { erledigt: boolean; onWechsel: () => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={erledigt} aria-label={label} onClick={onWechsel}
      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
      <span className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors ${erledigt ? 'border-lernen bg-lernen text-flaeche' : 'border-tinte-2'}`}>
        {erledigt && <IconHaken />}
      </span>
    </button>
  )
}

export function AufgabeZeile({ a, kurs, onOeffnen }: { a: Aufgabe; kurs?: Kurs; onOeffnen?: () => void }) {
  const ueberfaellig = !a.erledigt && a.faellig < toISO(new Date())
  return (
    <li className="flex min-h-14 items-center gap-1 pr-3">
      <AbhakKnopf erledigt={a.erledigt} label={`${a.titel} erledigt`} onWechsel={() => db.aufgaben.update(a.id, { erledigt: !a.erledigt })} />
      <button type="button" onClick={onOeffnen} disabled={!onOeffnen} className="min-w-0 flex-1 cursor-pointer py-2 text-left disabled:cursor-default">
        <span className={`block font-semibold ${a.erledigt ? 'text-tinte-2 line-through' : ''}`}>{a.titel}</span>
        <span className={`block text-sm ${ueberfaellig ? 'font-semibold text-gefahr' : 'text-tinte-2'}`}>
          {[kurs?.fach, faelligText(a.faellig), a.dauerMin && `ca. ${a.dauerMin} min`].filter(Boolean).join(', ')}
        </span>
      </button>
    </li>
  )
}

function AufgabeBlatt({ aufgabe, onZu }: { aufgabe: Aufgabe; onZu: () => void }) {
  const daten = useTagesDaten()
  const [a, setA] = useState(aufgabe)
  const [fehler, setFehler] = useState('')
  const istNeu = !aufgabe.titel
  const set = (teil: Partial<Aufgabe>) => setA((x) => ({ ...x, ...teil }))

  function waehleKurs(kursId: string) {
    // Fälligkeit automatisch auf die nächste Stunde des Kurses setzen
    const naechste = daten && kursId ? naechsteStunde(kursId, new Date(), daten) : null
    set({ kursId: kursId || undefined, ...(istNeu && naechste ? { faellig: toISO(naechste) } : {}) })
  }

  async function speichern() {
    if (!a.titel.trim()) return setFehler('Was ist zu tun? Gib einen kurzen Titel ein.')
    await db.aufgaben.put({ ...a, titel: a.titel.trim() })
    onZu()
  }

  return (
    <Blatt offen onZu={onZu} titel={istNeu ? 'Neue Hausaufgabe' : 'Hausaufgabe'}
      fuss={
        <>
          {!istNeu && <Knopf art="leise" className="text-gefahr" onClick={async () => { await db.aufgaben.delete(a.id); onZu() }}><IconLoeschen /> Löschen</Knopf>}
          <Knopf art="haupt" className="flex-1" onClick={speichern}>Speichern</Knopf>
        </>
      }>
      <Feld label="Fach">
        <select value={a.kursId ?? ''} onChange={(e) => waehleKurs(e.target.value)}>
          <option value="">Ohne Fach</option>
          {daten?.kurse.map((k) => <option key={k.id} value={k.id}>{k.fach}</option>)}
        </select>
      </Feld>
      <Feld label="Aufgabe">
        <input value={a.titel} onChange={(e) => set({ titel: e.target.value })} placeholder="z. B. S. 112 Nr. 4–6" autoComplete="off" />
      </Feld>
      <div className="flex gap-3">
        <Feld label="Fällig am" hinweis="Springt auf die nächste Stunde des Fachs.">
          <input type="date" value={a.faellig} onChange={(e) => set({ faellig: e.target.value })} />
        </Feld>
        <Feld label="Dauer (min)">
          <input type="number" inputMode="numeric" min={5} max={600} step={5} value={a.dauerMin ?? ''} className="zahl"
            onChange={(e) => set({ dauerMin: e.target.value ? Number(e.target.value) : undefined })} />
        </Feld>
      </div>
      {fehler && <p role="alert" className="font-semibold text-gefahr">{fehler}</p>}
    </Blatt>
  )
}

export function neueAufgabe(): Aufgabe {
  return { id: neueId(), titel: '', faellig: toISO(plusTage(new Date(), 1)), erledigt: false }
}

export function Aufgaben() {
  const aufgaben = useLiveQuery(() => db.aufgaben.orderBy('faellig').toArray()) ?? []
  const kurse = useLiveQuery(() => db.kurse.toArray()) ?? []
  const [offen, setOffen] = useState<Aufgabe | null>(null)
  const [erledigteZeigen, setErledigteZeigen] = useState(false)
  const kursVon = (id?: string) => kurse.find((k) => k.id === id)

  const offenListe = aufgaben.filter((a) => !a.erledigt)
  const erledigt = aufgaben.filter((a) => a.erledigt).reverse().slice(0, 20)

  return (
    <div>
      {offenListe.length === 0 ? (
        <Leer text="Keine offenen Hausaufgaben. Trag neue hier ein, dann erscheinen sie auch auf „Heute“." knopf="Hausaufgabe eintragen" onKnopf={() => setOffen(neueAufgabe())} />
      ) : (
        <>
          <ul className="divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">
            {offenListe.map((a) => <AufgabeZeile key={a.id} a={a} kurs={kursVon(a.kursId)} onOeffnen={() => setOffen(a)} />)}
          </ul>
          <Knopf className="mt-3" onClick={() => setOffen(neueAufgabe())}><IconPlus /> Hausaufgabe eintragen</Knopf>
        </>
      )}

      {erledigt.length > 0 && (
        <div className="mt-5">
          <Knopf art="leise" aria-expanded={erledigteZeigen} onClick={() => setErledigteZeigen(!erledigteZeigen)}>
            {erledigteZeigen ? 'Erledigte ausblenden' : `Erledigte zeigen (${erledigt.length})`}
          </Knopf>
          {erledigteZeigen && (
            <ul className="mt-2 divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">
              {erledigt.map((a) => <AufgabeZeile key={a.id} a={a} kurs={kursVon(a.kursId)} onOeffnen={() => setOffen(a)} />)}
            </ul>
          )}
        </div>
      )}
      {offen && <AufgabeBlatt aufgabe={offen} onZu={() => setOffen(null)} />}
    </div>
  )
}
