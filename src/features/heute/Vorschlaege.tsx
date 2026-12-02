import { useLiveQuery } from 'dexie-react-hooks'
import { db, neueId } from '../../db/db'
import { speichereEinstellungen } from '../../db/hooks'
import { merkeIgnoriert, vorschlaege } from '../../logic/vorschlaege/engine'
import type { Aktion, Vorschlag } from '../../logic/vorschlaege/typen'
import { plusTage, toISO } from '../../logic/zeit'
import type { TagesDaten } from '../../logic/zeitleiste'
import { Knopf } from '../../ui/bausteine'

/** Setzt die Aktion eines Vorschlags im Planer um. */
export async function fuehreAus(a: Aktion) {
  if (a.typ === 'anlegen') {
    await db.termine.add({ ...a.termin, id: neueId() })
    return
  }
  const t = await db.termine.get(a.terminId)
  if (!t) return
  if (a.typ === 'streichen') {
    if (t.datum) await db.termine.delete(t.id)
    else await db.termine.update(t.id, { ausfall: [...(t.ausfall ?? []), a.datum] })
    return
  }
  // Belastung ändern: bei wöchentlichen Terminen nur an diesem Tag (Einzeltermin als Ersatz)
  if (t.datum) {
    await db.termine.update(t.id, { belastung: a.belastung })
  } else {
    await db.transaction('rw', db.termine, async () => {
      await db.termine.update(t.id, { ausfall: [...(t.ausfall ?? []), a.datum] })
      await db.termine.add({ ...t, id: neueId(), datum: a.datum, wiederholung: undefined, ausfall: undefined, serieId: t.id, belastung: a.belastung })
    })
  }
}

export function Vorschlaege({ daten, jetzt }: { daten: TagesDaten; jetzt: Date }) {
  const grenze = toISO(plusTage(jetzt, -14))
  const extra = useLiveQuery(async () => ({
    aufgaben: await db.aufgaben.toArray(),
    klausuren: await db.klausuren.where('datum').aboveOrEqual(toISO(jetzt)).toArray(),
    schlaf: await db.schlaf.where('datum').aboveOrEqual(grenze).toArray(),
  }), [grenze])
  if (!extra) return null

  const ignoriert = daten.einstellungen.ignorierteVorschlaege ?? []
  const liste = vorschlaege({ jetzt, daten, ...extra }, ignoriert)
  if (!liste.length) return null

  const weg = (v: Vorschlag) => speichereEinstellungen({ ignorierteVorschlaege: merkeIgnoriert(ignoriert, v.id) })

  return (
    <section aria-label="Vorschläge" className="mb-7">
      <h2 className="mb-2 font-display text-lg font-semibold">Vorschläge</h2>
      <ul className="flex flex-col gap-2">
        {liste.map((v) => (
          <li key={v.id} className="rounded-2xl border border-linie bg-flaeche p-4">
            <p className="font-semibold">{v.titel}</p>
            <p className="mt-0.5 text-[15px] text-tinte-2">{v.grund}</p>
            <div className="mt-3 flex gap-2">
              <Knopf art="haupt" onClick={async () => { if (v.aktion) await fuehreAus(v.aktion); await weg(v) }}>
                {v.aktion ? 'Übernehmen' : 'Verstanden'}
              </Knopf>
              {v.aktion && <Knopf art="leise" onClick={() => weg(v)}>Ignorieren</Knopf>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
