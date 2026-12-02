import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { ABI, HALBJAHRE, type Halbjahr } from '../../config/abi-regeln'
import { db } from '../../db/db'
import { speichereEinstellungen, useEinstellungen } from '../../db/hooks'
import type { AbiDaten, Kurs, Note } from '../../db/types'
import { abinote, blockI, blockII, noteText, waehleKurse, wasMussIch, zulassung, type Ergebnis } from '../../logic/abi'
import { Abschnitt, Blatt, Feld, Knopf, Leer } from '../../ui/bausteine'

const AMPEL = {
  gruen: { farbe: 'var(--c-training)', text: 'Zulassung im grünen Bereich' },
  gelb: { farbe: 'var(--c-freizeit)', text: 'Zulassung erfüllt, aber knapp' },
  rot: { farbe: 'var(--gefahr)', text: 'Zulassung so nicht erfüllt' },
}

const nid = (kursId: string, hj: Halbjahr) => `${kursId}|${hj}`

/** Halbjahresergebnisse aus Kursen und Noten. Leere Felder zählen als offen mit dem bisherigen Schnitt. */
export function ergebnisseAus(kurse: Kurs[], noten: Note[]): Ergebnis[] {
  const fest = noten.filter((n) => n.punkte !== undefined && !n.prognose && n.belegt !== false)
  const schnitt = fest.length ? Math.round(fest.reduce((s, n) => s + n.punkte!, 0) / fest.length) : 10
  const liste: Ergebnis[] = []
  for (const k of kurse) {
    for (const hj of HALBJAHRE) {
      const n = noten.find((x) => x.id === nid(k.id, hj))
      if (n?.belegt === false) continue
      liste.push({
        id: nid(k.id, hj),
        kursId: k.id,
        halbjahr: hj,
        punkte: n?.punkte ?? schnitt,
        lk: k.art === 'LK',
        abiFach: k.abiFach,
        pflicht: !!n?.pflicht,
        offen: n?.punkte === undefined || n.prognose,
      })
    }
  }
  return liste
}

function NotenBlatt({ kurs, hj, note, onZu }: { kurs: Kurs; hj: Halbjahr; note?: Note; onZu: () => void }) {
  const [n, setN] = useState<Note>(note ?? { id: nid(kurs.id, hj), kursId: kurs.id, halbjahr: hj, prognose: false })
  const set = (teil: Partial<Note>) => setN((x) => ({ ...x, ...teil }))
  const ausTeilen = n.klausur !== undefined && n.somi !== undefined
    ? Math.round((n.klausur * (n.klausurAnteil ?? 50) + n.somi * (100 - (n.klausurAnteil ?? 50))) / 100)
    : undefined
  const zahl = (v: string) => (v === '' ? undefined : Math.min(15, Math.max(0, Math.round(Number(v)))))

  return (
    <Blatt offen onZu={onZu} titel={`${kurs.fach}, ${hj}`}
      fuss={
        <>
          <Knopf art="leise" onClick={async () => { await db.noten.delete(n.id); onZu() }}>Leeren</Knopf>
          <Knopf art="haupt" className="flex-1" onClick={async () => { await db.noten.put(n); onZu() }}>Speichern</Knopf>
        </>
      }>
      <label className="mb-3 flex min-h-11 items-center gap-3">
        <input type="checkbox" checked={n.belegt !== false} onChange={(e) => set({ belegt: e.target.checked ? undefined : false })} />
        <span className="font-semibold">In diesem Halbjahr belegt</span>
      </label>
      {n.belegt !== false && (
        <>
          <Feld label="Halbjahrespunkte (0–15)">
            <input type="number" inputMode="numeric" min={0} max={15} className="zahl max-w-28" value={n.punkte ?? ''}
              onChange={(e) => set({ punkte: zahl(e.target.value) })} />
          </Feld>
          <label className="mb-2 flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={n.prognose} onChange={(e) => set({ prognose: e.target.checked })} />
            <span>
              <span className="block font-semibold">Nur Prognose</span>
              <span className="block text-sm text-tinte-2">Für Halbjahre, die noch laufen oder kommen.</span>
            </span>
          </label>
          <label className="mb-4 flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={!!n.pflicht} onChange={(e) => set({ pflicht: e.target.checked || undefined })} />
            <span>
              <span className="block font-semibold">Muss eingebracht werden</span>
              <span className="block text-sm text-tinte-2">LK sowie 3. und 4. Abifach sind ohnehin gesetzt.</span>
            </span>
          </label>
          <details className="rounded-xl bg-flaeche-2 px-3 py-2">
            <summary className="min-h-10 cursor-pointer py-2 font-semibold">Aus Klausur und sonstiger Mitarbeit</summary>
            <div className="flex gap-3">
              <Feld label="Klausur"><input type="number" inputMode="numeric" min={0} max={15} className="zahl" value={n.klausur ?? ''} onChange={(e) => set({ klausur: zahl(e.target.value) })} /></Feld>
              <Feld label="SoMi"><input type="number" inputMode="numeric" min={0} max={15} className="zahl" value={n.somi ?? ''} onChange={(e) => set({ somi: zahl(e.target.value) })} /></Feld>
            </div>
            <Feld label={`Klausur zählt ${n.klausurAnteil ?? 50} %`}>
              <input type="range" min={0} max={100} step={5} value={n.klausurAnteil ?? 50} className="min-h-11 border-0 bg-transparent px-0"
                onChange={(e) => set({ klausurAnteil: Number(e.target.value) })} />
            </Feld>
            {ausTeilen !== undefined && (
              <Knopf className="mb-2" onClick={() => set({ punkte: ausTeilen })}>{ausTeilen} Punkte übernehmen</Knopf>
            )}
          </details>
        </>
      )}
    </Blatt>
  )
}

function PruefungsFelder({ abi, kurse }: { abi: AbiDaten; kurse: Kurs[] }) {
  const setP = (fach: 1 | 2 | 3 | 4, teil: { schriftlich?: number; muendlich?: number }) => {
    const alt = abi.pruefungen.find((p) => p.fach === fach) ?? { fach }
    const neu = { ...alt, ...teil }
    speichereEinstellungen({ abi: { ...abi, pruefungen: [...abi.pruefungen.filter((p) => p.fach !== fach), neu] } })
  }
  const zahl = (v: string) => (v === '' ? undefined : Math.min(15, Math.max(0, Math.round(Number(v)))))
  return (
    <div className="overflow-hidden rounded-2xl bg-flaeche">
      <table className="w-full text-left text-[15px]">
        <caption className="sr-only">Abiturprüfungen</caption>
        <thead>
          <tr className="border-b border-linie text-sm text-tinte-2">
            <th scope="col" className="py-2 pl-4 font-normal">Fach</th>
            <th scope="col" className="py-2 font-normal">schriftlich</th>
            <th scope="col" className="py-2 pr-4 font-normal">mündlich</th>
          </tr>
        </thead>
        <tbody>
          {([1, 2, 3, 4] as const).map((fach) => {
            const k = kurse.find((x) => x.abiFach === fach)
            const p = abi.pruefungen.find((x) => x.fach === fach)
            return (
              <tr key={fach} className="border-b border-linie last:border-0">
                <th scope="row" className="py-2 pl-4 font-semibold">
                  {fach}. {k?.kuerzel ?? '?'}
                  <span className="block text-[12px] font-normal text-tinte-2">{fach === 4 ? 'mündlich' : 'schriftlich'}</span>
                </th>
                <td className="py-2 pr-2">
                  {fach < 4 ? (
                    <input type="number" inputMode="numeric" min={0} max={15} className="zahl" aria-label={`${fach}. Abifach schriftlich`}
                      value={p?.schriftlich ?? ''} onChange={(e) => setP(fach, { schriftlich: zahl(e.target.value) })} />
                  ) : <span className="text-tinte-2">–</span>}
                </td>
                <td className="py-2 pr-4">
                  <input type="number" inputMode="numeric" min={0} max={15} className="zahl" aria-label={`${fach}. Abifach mündlich`}
                    value={p?.muendlich ?? ''} onChange={(e) => setP(fach, { muendlich: zahl(e.target.value) })} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="px-4 pb-3 text-sm text-tinte-2">Mündlich in Fach 1–3 nur bei einer zusätzlichen Prüfung (zählt 2 : 1). Leere Felder rechnet die App mit dem Ziel unten.</p>
    </div>
  )
}

export function AbiRechner() {
  const e = useEinstellungen()
  const kurse = useLiveQuery(() => db.kurse.toArray()) ?? []
  const noten = useLiveQuery(() => db.noten.toArray()) ?? []
  const [zelle, setZelle] = useState<{ kurs: Kurs; hj: Halbjahr } | null>(null)
  const [verschiebung, setVerschiebung] = useState(0)

  const ergebnisse = useMemo(() => ergebnisseAus(kurse, noten), [kurse, noten])
  const wahl = useMemo(() => waehleKurse(ergebnisse), [ergebnisse])
  if (!e) return null
  if (kurse.length === 0) return <Leer text="Lege zuerst deine Kurse an. Dann trägst du hier die Halbjahrespunkte ein." />

  const abi: AbiDaten = e.abi ?? { pruefungen: [], bll: null, zielNote: 2.0 }
  const b1 = blockI(wahl.eingebracht)
  const zul = zulassung(b1, wahl.fehler)
  const ziel = wasMussIch(abi.zielNote ?? 2.0, wahl.eingebracht, verschiebung)
  // Prüfungen: Eingetragenes zählt, Fehlendes mit dem nötigen Schnitt aus dem Ziel
  const b2 = blockII(abi.pruefungen, abi.bll)
  const offenePruefungen = b2.fachPunkte.filter((f) => f.punkte === null).length
  const prognoseII = b2.EII + Math.round(offenePruefungen * (ziel?.schnittPruefung ?? 10) * (abi.bll === null ? 5 : 4))
  const E = b1.EI + prognoseII
  const note = abinote(E)
  const eingebracht = new Set(wahl.eingebracht.map((x) => x.id))
  const offenAnteil = wahl.eingebracht.filter((x) => x.offen).length
  const sortiert = [...kurse].sort((a, b) => (a.abiFach ?? 9) - (b.abiFach ?? 9) || (a.art === 'LK' ? -1 : 1) - (b.art === 'LK' ? -1 : 1) || a.fach.localeCompare(b.fach))

  return (
    <div>
      <p className="mb-4 rounded-xl border border-linie px-4 py-3 text-[15px]">
        Orientierung nach {ABI.quelle}. <strong>Verbindlich sind die Laufbahnberatung und LuPO der Schule.</strong>
      </p>

      <section className="mb-7 rounded-[22px] bg-flaeche p-5" aria-label="Prognose">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[15px] font-semibold text-tinte-2">Prognose Abinote</p>
            <p className="zahl text-[52px] font-semibold leading-none">{noteText(note)}</p>
          </div>
          <dl className="zahl text-right text-[15px]">
            <div><dt className="inline text-tinte-2">Block I </dt><dd className="inline font-semibold">{b1.EI}/{ABI.blockI.max}</dd></div>
            <div><dt className="inline text-tinte-2">Block II </dt><dd className="inline font-semibold">{prognoseII}/{ABI.blockII.max}</dd></div>
            <div><dt className="inline text-tinte-2">Gesamt </dt><dd className="inline font-semibold">{E}</dd></div>
          </dl>
        </div>
        <div className="mt-4 flex gap-3 rounded-xl bg-flaeche-2 p-3">
          <span aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 rounded-full" style={{ background: AMPEL[zul.ampel].farbe }} />
          <div>
            <p className="font-semibold">{AMPEL[zul.ampel].text}</p>
            <ul className="text-[15px] text-tinte-2">{zul.gruende.map((g) => <li key={g}>{g}</li>)}</ul>
            <p className="zahl mt-1 text-sm text-tinte-2">
              {b1.anzahl} Kurse eingebracht, {b1.defizite} Defizite ({b1.defiziteLK} im LK){offenAnteil ? `, ${offenAnteil} davon noch Prognose` : ''}
            </p>
          </div>
        </div>
      </section>

      <Abschnitt titel="Halbjahrespunkte">
        <div className="overflow-hidden rounded-2xl bg-flaeche">
          <table className="w-full table-fixed text-center text-[15px]">
            <caption className="sr-only">Halbjahrespunkte je Kurs</caption>
            <thead>
              <tr className="border-b border-linie text-[13px] text-tinte-2">
                <th scope="col" className="w-[28%] py-2 pl-3 text-left font-normal">Kurs</th>
                {HALBJAHRE.map((h) => <th key={h} scope="col" className="py-2 font-normal">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {sortiert.map((k) => (
                <tr key={k.id} className="border-b border-linie last:border-0">
                  <th scope="row" className="truncate py-1 pl-3 text-left font-semibold">
                    {k.kuerzel} <span className="text-[12px] font-normal text-tinte-2">{k.art}{k.abiFach ? ` A${k.abiFach}` : ''}</span>
                  </th>
                  {HALBJAHRE.map((hj) => {
                    const n = noten.find((x) => x.id === nid(k.id, hj))
                    const drin = eingebracht.has(nid(k.id, hj))
                    const nicht = n?.belegt === false
                    const wert = nicht ? '–' : n?.punkte ?? ''
                    const defizit = typeof n?.punkte === 'number' && n.punkte < 5 && !nicht
                    return (
                      <td key={hj} className="p-0.5">
                        <button type="button" onClick={() => setZelle({ kurs: k, hj })}
                          aria-label={`${k.fach} ${hj}: ${nicht ? 'nicht belegt' : n?.punkte ?? 'leer'}${n?.prognose ? ', Prognose' : ''}${drin ? ', eingebracht' : ''}`}
                          className={`zahl flex h-11 w-full cursor-pointer items-center justify-center rounded-lg font-semibold ${
                            drin ? 'bg-[color-mix(in_srgb,var(--c-schule)_14%,transparent)]' : ''
                          } ${n?.prognose ? 'italic text-tinte-2 outline-1 outline-dashed outline-linie -outline-offset-2' : ''} ${defizit ? 'text-gefahr' : ''}`}>
                          {wert === '' ? <span className="text-tinte-2">·</span> : wert}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-tinte-2">
          Blau hinterlegt: vom Kurswahl-Helfer eingebracht (so wird Block I am größten). Kursiv und gestrichelt: Prognose. Rot: Defizit unter 5 Punkten.
          Leere Felder rechnet die App mit deinem bisherigen Schnitt.
        </p>
        {wahl.nichtEingebracht.length > 0 && (
          <p className="mt-1 text-sm text-tinte-2">Nicht eingebracht: {wahl.nichtEingebracht.map((x) => `${kurse.find((k) => k.id === x.kursId)?.kuerzel} ${x.halbjahr}`).join(', ')}.</p>
        )}
      </Abschnitt>

      <Abschnitt titel="Abiturprüfungen">
        <PruefungsFelder abi={abi} kurse={kurse} />
        <label className="mt-3 flex min-h-11 items-center gap-3">
          <input type="checkbox" checked={abi.bll !== null} onChange={(ev) => speichereEinstellungen({ abi: { ...abi, bll: ev.target.checked ? 10 : null } })} />
          <span className="font-semibold">Besondere Lernleistung</span>
        </label>
        {abi.bll !== null && (
          <Feld label="Punkte der besonderen Lernleistung" hinweis="Dann zählen alle Prüfungen und die Lernleistung vierfach.">
            <input type="number" inputMode="numeric" min={0} max={15} className="zahl max-w-28" value={abi.bll}
              onChange={(ev) => speichereEinstellungen({ abi: { ...abi, bll: Math.min(15, Math.max(0, Number(ev.target.value))) } })} />
          </Feld>
        )}
        {b2.vollstaendig && b2.gruende.length > 0 && <p className="mt-2 font-semibold text-gefahr">{b2.gruende.join(' ')}</p>}
      </Abschnitt>

      <Abschnitt titel="Was muss ich schaffen?">
        <div className="rounded-2xl bg-flaeche p-4">
          <Feld label={`Ziel-Schnitt: ${noteText(abi.zielNote ?? 2.0)}`}>
            <input type="range" min={1} max={4} step={0.1} value={abi.zielNote ?? 2.0} className="min-h-11 border-0 bg-transparent px-0"
              onChange={(ev) => speichereEinstellungen({ abi: { ...abi, zielNote: Math.round(Number(ev.target.value) * 10) / 10 } })} />
          </Feld>
          {ziel && (
            <>
              <p className="text-[15px]">Dafür brauchst du mindestens <span className="zahl font-semibold">{ziel.E}</span> von 900 Punkten.</p>
              <Feld label="Verteilung">
                <input type="range" min={-1} max={1} step={0.1} value={verschiebung} aria-valuetext={verschiebung < 0 ? 'mehr in den Prüfungen' : verschiebung > 0 ? 'mehr in Block I' : 'ausgewogen'}
                  className="min-h-11 border-0 bg-transparent px-0" onChange={(ev) => setVerschiebung(Number(ev.target.value))} />
                <span className="flex justify-between text-sm text-tinte-2"><span>mehr in den Prüfungen</span><span>mehr in Block I</span></span>
              </Feld>
              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-flaeche-2 p-3">
                  <dt className="text-sm text-tinte-2">Block I: {ziel.EI} Punkte</dt>
                  <dd className="zahl text-[22px] font-semibold">
                    {ziel.schnittOffen === null ? (b1.EI >= ziel.EI ? 'geschafft' : 'zu wenig') : `Ø ${ziel.schnittOffen.toFixed(1).replace('.', ',')}`}
                  </dd>
                  <dd className="text-sm text-tinte-2">{ziel.schnittOffen === null ? 'keine offenen Halbjahre' : 'in den offenen Halbjahren'}</dd>
                </div>
                <div className="rounded-xl bg-flaeche-2 p-3">
                  <dt className="text-sm text-tinte-2">Block II: {ziel.EII} Punkte</dt>
                  <dd className="zahl text-[22px] font-semibold">Ø {ziel.schnittPruefung.toFixed(1).replace('.', ',')}</dd>
                  <dd className="text-sm text-tinte-2">je Prüfung</dd>
                </div>
              </dl>
              {!ziel.erreichbar && <p className="mt-3 font-semibold text-gefahr">Mit dieser Verteilung sind mehr als 15 Punkte nötig. Schieb den Regler oder wähle ein anderes Ziel.</p>}
            </>
          )}
        </div>
      </Abschnitt>

      {zelle && (
        <NotenBlatt kurs={zelle.kurs} hj={zelle.hj} note={noten.find((x) => x.id === nid(zelle.kurs.id, zelle.hj))} onZu={() => setZelle(null)} />
      )}
    </div>
  )
}
