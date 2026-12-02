import { useEffect, useState } from 'react'
import { db, neueId } from '../../db/db'
import type { Aenderung } from '../../db/types'
import { Blatt, Feld, Knopf, Segmente } from '../../ui/bausteine'

type Wahl = 'normal' | Aenderung['typ']

/** Vertretung, Ausfall oder Raumänderung für eine Stunde an einem Tag eintragen. */
export function AenderungBlatt({
  offen,
  onZu,
  datum,
  stunden,
  fach,
}: {
  offen: boolean
  onZu: () => void
  datum: string
  stunden: number[] // bei Doppelstunden beide
  fach: string
}) {
  const [alt, setAlt] = useState<Aenderung[]>([])
  const [wahl, setWahl] = useState<Wahl>('normal')
  const [raum, setRaum] = useState('')
  const [lehrkraft, setLehrkraft] = useState('')

  useEffect(() => {
    if (!offen) return
    db.aenderungen
      .where('datum')
      .equals(datum)
      .filter((a) => stunden.includes(a.stundeNr))
      .toArray()
      .then((liste) => {
        const a = liste[0]
        setAlt(liste)
        setWahl(a?.typ ?? 'normal')
        setRaum(a?.raum ?? '')
        setLehrkraft(a?.lehrkraft ?? '')
      })
  }, [offen, datum, stunden.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  async function speichern() {
    await db.aenderungen.bulkDelete(alt.map((a) => a.id))
    if (wahl !== 'normal') {
      await db.aenderungen.bulkAdd(stunden.map((stundeNr) => ({
        id: neueId(),
        datum,
        stundeNr,
        typ: wahl,
        raum: wahl !== 'ausfall' && raum.trim() ? raum.trim() : undefined,
        lehrkraft: wahl === 'vertretung' && lehrkraft.trim() ? lehrkraft.trim() : undefined,
      })))
    }
    onZu()
  }

  return (
    <Blatt
      offen={offen}
      onZu={onZu}
      titel={`${fach}, ${stunden.join('. und ')}. Stunde`}
      fuss={
        <Knopf art="haupt" className="flex-1" onClick={speichern}>
          Speichern
        </Knopf>
      }
    >
      <p className="mb-3 text-tinte-2">Gilt nur für diesen Tag. Der Stundenplan bleibt, wie er ist.</p>
      <div className="mb-5">
        <Segmente<Wahl>
          label="Art der Änderung"
          wert={wahl}
          onWahl={setWahl}
          werte={[
            { wert: 'normal', text: 'Normal' },
            { wert: 'ausfall', text: 'Fällt aus' },
            { wert: 'vertretung', text: 'Vertretung' },
            { wert: 'raum', text: 'Raum' },
          ]}
        />
      </div>
      {wahl === 'vertretung' && (
        <Feld label="Lehrkraft (optional)">
          <input value={lehrkraft} onChange={(e) => setLehrkraft(e.target.value)} autoComplete="off" />
        </Feld>
      )}
      {(wahl === 'vertretung' || wahl === 'raum') && (
        <Feld label="Raum">
          <input value={raum} onChange={(e) => setRaum(e.target.value)} autoComplete="off" />
        </Feld>
      )}
    </Blatt>
  )
}
