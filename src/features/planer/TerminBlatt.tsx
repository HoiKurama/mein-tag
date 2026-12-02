import { useEffect, useState } from 'react'
import { BEREICHE, BEREICH_LISTE, type Bereich } from '../../config/bereiche'
import { WOCHENTAGE_KURZ } from '../../config/stundenraster'
import { db, neueId } from '../../db/db'
import type { Belastung, Termin, TerminTyp } from '../../db/types'
import { toISO } from '../../logic/zeit'
import { Blatt, Feld, Knopf, Segmente } from '../../ui/bausteine'
import { IconLoeschen } from '../../ui/Icons'
import { Packliste } from '../training/Spiele'

const TYPEN: { wert: TerminTyp; text: string; bereich: Bereich }[] = [
  { wert: 'volleyball', text: 'Volleyball', bereich: 'training' },
  { wert: 'badminton', text: 'Badminton', bereich: 'training' },
  { wert: 'laufen', text: 'Laufen', bereich: 'training' },
  { wert: 'gym', text: 'Gym', bereich: 'training' },
  { wert: 'spiel', text: 'Spiel / Turnier', bereich: 'training' },
  { wert: 'klavier', text: 'Klavier', bereich: 'freizeit' },
  { wert: 'lernen', text: 'Lernzeit', bereich: 'lernen' },
  { wert: 'sonstiges', text: 'Sonstiges', bereich: 'freizeit' },
]

function leer(vorgabe?: Partial<Termin>): Termin {
  return {
    id: neueId(),
    titel: '',
    bereich: 'freizeit',
    typ: 'sonstiges',
    beginn: '16:00',
    ende: '17:00',
    wiederholung: { wochentage: [] },
    fest: false,
    ...vorgabe,
    ...(vorgabe?.datum ? { wiederholung: undefined } : {}),
  }
}

/** Termin anlegen oder bearbeiten (einmalig oder wöchentlich). */
export function TerminBlatt({
  offen,
  onZu,
  terminId,
  vorgabe,
  datum,
}: {
  offen: boolean
  onZu: () => void
  terminId?: string
  vorgabe?: Partial<Termin>
  datum?: string // Tag, von dem aus der Termin geöffnet wurde (für „nur an diesem Tag streichen“)
}) {
  const [t, setT] = useState<Termin>(() => leer(vorgabe))
  const [neu, setNeu] = useState(true)
  const [fehler, setFehler] = useState('')

  useEffect(() => {
    if (!offen) return
    setFehler('')
    if (terminId) {
      db.termine.get(terminId).then((x) => {
        if (x) {
          setT(x)
          setNeu(false)
        }
      })
    } else {
      setT(leer(vorgabe))
      setNeu(true)
    }
    // vorgabe absichtlich nicht in den Abhängigkeiten: nur beim Öffnen übernehmen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offen, terminId])

  const woechentlich = !t.datum
  const set = (teil: Partial<Termin>) => setT((x) => ({ ...x, ...teil }))

  function waehleTyp(typ: TerminTyp) {
    const info = TYPEN.find((x) => x.wert === typ)!
    const alterStandardtitel = TYPEN.some((x) => x.text === t.titel) || !t.titel
    set({
      typ,
      bereich: info.bereich,
      titel: alterStandardtitel ? info.text : t.titel,
      belastung: info.bereich === 'training' ? (t.belastung ?? 'mittel') : undefined,
    })
  }

  async function speichern() {
    if (!t.titel.trim()) return setFehler('Gib dem Termin einen Namen.')
    if (t.ende <= t.beginn) return setFehler('Das Ende muss nach dem Beginn liegen.')
    if (woechentlich && !t.wiederholung?.wochentage.length) return setFehler('Wähle mindestens einen Wochentag.')
    await db.termine.put({ ...t, titel: t.titel.trim(), ort: t.ort?.trim() || undefined })
    onZu()
  }

  async function loeschen() {
    await db.termine.delete(t.id)
    onZu()
  }

  async function nurDiesmalStreichen() {
    if (!datum) return
    await db.termine.update(t.id, { ausfall: [...(t.ausfall ?? []), datum] })
    onZu()
  }

  return (
    <Blatt
      offen={offen}
      onZu={onZu}
      titel={neu ? 'Neuer Termin' : 'Termin bearbeiten'}
      fuss={
        <>
          {!neu && (
            <Knopf art="leise" onClick={loeschen} aria-label="Termin löschen" className="text-gefahr">
              <IconLoeschen /> Löschen
            </Knopf>
          )}
          <Knopf art="haupt" className="flex-1" onClick={speichern}>
            Speichern
          </Knopf>
        </>
      }
    >
      <Feld label="Art">
        <select value={t.typ} onChange={(e) => waehleTyp(e.target.value as TerminTyp)}>
          {TYPEN.map((x) => (
            <option key={x.wert} value={x.wert}>
              {x.text}
            </option>
          ))}
        </select>
      </Feld>
      <Feld label="Name">
        <input value={t.titel} onChange={(e) => set({ titel: e.target.value })} autoComplete="off" />
      </Feld>

      <div className="mb-4">
        <Segmente
          label="Wiederholung"
          wert={woechentlich ? 'w' : 'e'}
          onWahl={(w) =>
            w === 'w'
              ? set({ datum: undefined, wiederholung: t.wiederholung ?? { wochentage: [] } })
              : set({ datum: t.datum ?? toISO(new Date()), wiederholung: undefined })
          }
          werte={[
            { wert: 'w', text: 'Jede Woche' },
            { wert: 'e', text: 'Einmalig' },
          ]}
        />
      </div>

      {woechentlich ? (
        <fieldset className="mb-4">
          <legend className="mb-1.5 text-[15px] font-semibold">Wochentage</legend>
          <div className="flex gap-1.5">
            {WOCHENTAGE_KURZ.map((name, i) => {
              const tag = i + 1
              const an = t.wiederholung?.wochentage.includes(tag) ?? false
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={an}
                  onClick={() => {
                    const alt = t.wiederholung?.wochentage ?? []
                    set({
                      wiederholung: {
                        ...t.wiederholung,
                        wochentage: an ? alt.filter((x) => x !== tag) : [...alt, tag].sort(),
                      },
                    })
                  }}
                  className={`h-11 flex-1 cursor-pointer rounded-xl text-[15px] font-semibold ${
                    an ? 'bg-tinte text-grund' : 'bg-flaeche-2 text-tinte-2'
                  }`}
                >
                  {name}
                </button>
              )
            })}
          </div>
        </fieldset>
      ) : (
        <Feld label="Datum">
          <input type="date" value={t.datum} onChange={(e) => set({ datum: e.target.value })} />
        </Feld>
      )}

      <div className="flex gap-3">
        <Feld label="Beginn">
          <input type="time" value={t.beginn} onChange={(e) => set({ beginn: e.target.value })} />
        </Feld>
        <Feld label="Ende">
          <input type="time" value={t.ende} onChange={(e) => set({ ende: e.target.value })} />
        </Feld>
      </div>
      <Feld label="Ort (optional)">
        <input value={t.ort ?? ''} onChange={(e) => set({ ort: e.target.value })} autoComplete="off" />
      </Feld>

      <Feld label="Bereich">
        <select value={t.bereich} onChange={(e) => set({ bereich: e.target.value as Bereich })}>
          {BEREICH_LISTE.map((b) => (
            <option key={b} value={b}>
              {BEREICHE[b].name}
            </option>
          ))}
        </select>
      </Feld>

      {t.bereich === 'training' && (
        <div className="mb-4">
          <span className="mb-1.5 block text-[15px] font-semibold">Belastung</span>
          <Segmente<Belastung>
            label="Belastung"
            wert={t.belastung ?? 'mittel'}
            onWahl={(belastung) => set({ belastung })}
            werte={[
              { wert: 'leicht', text: 'Leicht' },
              { wert: 'mittel', text: 'Mittel' },
              { wert: 'hart', text: 'Hart' },
            ]}
          />
        </div>
      )}

      <label className="mb-2 flex min-h-11 items-center gap-3">
        <input type="checkbox" checked={t.fest} onChange={(e) => set({ fest: e.target.checked })} />
        <span>
          <span className="block font-semibold">Fester Termin</span>
          <span className="block text-sm text-tinte-2">Feste Termine (Verein, Unterricht) lassen sich im Planer nicht verschieben.</span>
        </span>
      </label>

      {!neu && datum && (t.bereich === 'training' || t.typ === 'klavier') && (
        <div className="mt-3 rounded-xl bg-flaeche-2 p-3"><Packliste termin={t} datum={datum} /></div>
      )}

      {!neu && woechentlich && datum && (
        <Knopf className="mt-2 w-full" onClick={nurDiesmalStreichen}>
          Nur am {new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }).format(new Date(datum + 'T12:00'))} streichen
        </Knopf>
      )}

      {fehler && (
        <p role="alert" className="mt-2 font-semibold text-gefahr">
          {fehler}
        </p>
      )}
    </Blatt>
  )
}
