import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { FAECHER } from '../../config/faecher'
import { db, neueId } from '../../db/db'
import type { Kurs } from '../../db/types'
import { Blatt, Feld, Knopf, Leer, Segmente } from '../../ui/bausteine'
import { IconLoeschen, IconPlus, IconWeiter } from '../../ui/Icons'

const ART_TEXT: Record<Kurs['art'], string> = { LK: 'Leistungskurs', GK: 'Grundkurs', ZK: 'Zusatzkurs', PK: 'Projektkurs' }

function KursBlatt({ kurs, onZu }: { kurs: Kurs | null; onZu: () => void }) {
  const [k, setK] = useState<Kurs | null>(kurs)
  const [fehler, setFehler] = useState('')
  useEffect(() => {
    setK(kurs)
    setFehler('')
  }, [kurs])
  if (!k) return null
  const set = (teil: Partial<Kurs>) => setK({ ...k, ...teil })
  const istNeu = !kurs || kurs.fach === ''

  async function speichern() {
    if (!k!.fach.trim()) return setFehler('Gib den Namen des Fachs ein.')
    // Ein Abifach-Platz gehört genau einem Kurs
    if (k!.abiFach) {
      const andere = await db.kurse.filter((x) => x.abiFach === k!.abiFach && x.id !== k!.id).toArray()
      await Promise.all(andere.map((x) => db.kurse.update(x.id, { abiFach: undefined })))
    }
    await db.kurse.put({
      ...k!,
      fach: k!.fach.trim(),
      kuerzel: k!.kuerzel.trim() || k!.fach.trim().slice(0, 2).toUpperCase(),
      lehrkraft: k!.lehrkraft?.trim() || undefined,
    })
    onZu()
  }
  async function loeschen() {
    await db.transaction('rw', db.kurse, db.stundenplan, async () => {
      await db.stundenplan.filter((e) => e.kursId === k!.id).delete()
      await db.kurse.delete(k!.id)
    })
    onZu()
  }

  return (
    <Blatt
      offen
      onZu={onZu}
      titel={istNeu ? 'Neuer Kurs' : k.fach}
      fuss={
        <>
          {!istNeu && (
            <Knopf art="leise" className="text-gefahr" onClick={loeschen}>
              <IconLoeschen /> Löschen
            </Knopf>
          )}
          <Knopf art="haupt" className="flex-1" onClick={speichern}>
            Speichern
          </Knopf>
        </>
      }
    >
      <Feld label="Fach">
        <input list="faecher" value={k.fach} onChange={(e) => {
          const f = FAECHER.find((x) => x.fach === e.target.value)
          set({ fach: e.target.value, kuerzel: f ? f.kuerzel : k.kuerzel })
        }} autoComplete="off" />
        <datalist id="faecher">
          {FAECHER.map((f) => <option key={f.fach} value={f.fach} />)}
        </datalist>
      </Feld>
      <div className="flex gap-3">
        <Feld label="Kürzel">
          <input value={k.kuerzel} maxLength={4} onChange={(e) => set({ kuerzel: e.target.value })} autoComplete="off" />
        </Feld>
        <Feld label="Lehrkraft (Kürzel)">
          <input value={k.lehrkraft ?? ''} onChange={(e) => set({ lehrkraft: e.target.value })} autoComplete="off" />
        </Feld>
      </div>
      <div className="mb-4">
        <span className="mb-1.5 block text-[15px] font-semibold">Kursart</span>
        <Segmente<Kurs['art']> label="Kursart" wert={k.art} onWahl={(art) => set({ art })}
          werte={[{ wert: 'LK', text: 'LK' }, { wert: 'GK', text: 'GK' }, { wert: 'ZK', text: 'ZK' }, { wert: 'PK', text: 'PK' }]} />
      </div>
      <div className="mb-2">
        <span className="mb-1.5 block text-[15px] font-semibold">Abiturfach</span>
        <Segmente<number> label="Abiturfach" wert={k.abiFach ?? 0} onWahl={(n) => set({ abiFach: n ? (n as 1 | 2 | 3 | 4) : undefined })}
          werte={[{ wert: 0, text: 'Nein' }, { wert: 1, text: '1.' }, { wert: 2, text: '2.' }, { wert: 3, text: '3.' }, { wert: 4, text: '4.' }]} />
        <p className="mt-1 text-sm text-tinte-2">1. und 2. Abifach sind die Leistungskurse, das 4. wird mündlich geprüft.</p>
      </div>
      {fehler && <p role="alert" className="mt-2 font-semibold text-gefahr">{fehler}</p>}
    </Blatt>
  )
}

export function KursEditor({ schnellwahl = false }: { schnellwahl?: boolean }) {
  const kurse = useLiveQuery(() => db.kurse.toArray()) ?? []
  const [offen, setOffen] = useState<Kurs | null>(null)
  const sortiert = [...kurse].sort((a, b) => (a.abiFach ?? 9) - (b.abiFach ?? 9) || (a.art === 'LK' ? -1 : 1) - (b.art === 'LK' ? -1 : 1) || a.fach.localeCompare(b.fach))
  const vorhanden = new Set(kurse.map((k) => k.fach))

  const neu = (fach = '', kuerzel = ''): Kurs => ({ id: neueId(), fach, kuerzel, art: 'GK' })

  return (
    <div>
      {sortiert.length === 0 && !schnellwahl && (
        <Leer text="Lege deine Kurse an. Sie tauchen dann im Stundenplan und später im Notenrechner auf." knopf="Kurs anlegen" onKnopf={() => setOffen(neu())} />
      )}
      {sortiert.length > 0 && (
        <ul className="divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">
          {sortiert.map((k) => (
            <li key={k.id}>
              <button type="button" onClick={() => setOffen(k)} className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left hover:bg-flaeche-2">
                <span className="zahl flex h-9 w-11 shrink-0 items-center justify-center rounded-lg text-[15px] font-semibold" style={{ background: 'color-mix(in srgb, var(--c-schule) 14%, transparent)', color: 'var(--c-schule)' }}>
                  {k.kuerzel}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{k.fach}</span>
                  <span className="block text-sm text-tinte-2">
                    {[ART_TEXT[k.art], k.abiFach && `${k.abiFach}. Abifach`, k.lehrkraft].filter(Boolean).join(', ')}
                  </span>
                </span>
                <IconWeiter />
              </button>
            </li>
          ))}
        </ul>
      )}

      {schnellwahl && (
        <div className="mt-4">
          <p className="mb-2 text-[15px] font-semibold">Schnell hinzufügen</p>
          <div className="flex flex-wrap gap-2">
            {FAECHER.filter((f) => !vorhanden.has(f.fach)).slice(0, 16).map((f) => (
              <button key={f.fach} type="button" onClick={() => db.kurse.add(neu(f.fach, f.kuerzel))}
                className="min-h-11 cursor-pointer rounded-full border border-linie bg-flaeche px-4 text-[15px] hover:bg-flaeche-2">
                {f.fach}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-tinte-2">Tippe danach auf einen Kurs, um LK, Abifach und Lehrkraft einzustellen.</p>
        </div>
      )}

      {(sortiert.length > 0 || schnellwahl) && (
        <Knopf className="mt-3" onClick={() => setOffen(neu())}>
          <IconPlus /> Eigenen Kurs anlegen
        </Knopf>
      )}
      {offen && <KursBlatt kurs={offen} onZu={() => setOffen(null)} />}
    </div>
  )
}
