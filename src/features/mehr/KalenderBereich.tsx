import { useRef, useState } from 'react'
import { BEREICHE, BEREICH_LISTE, type Bereich } from '../../config/bereiche'
import { db, neueId } from '../../db/db'
import { useTagesDaten } from '../../db/hooks'
import { erzeugeIcs, leseIcs, type ImportErgebnis } from '../../logic/ics'
import { plusTage, tageZwischen, toISO } from '../../logic/zeit'
import { zeitleiste } from '../../logic/zeitleiste'
import { Feld, Knopf, Segmente } from '../../ui/bausteine'

function schuljahresEnde(heute: Date): Date {
  const jahr = heute.getMonth() >= 7 ? heute.getFullYear() + 1 : heute.getFullYear()
  return new Date(jahr, 6, 15) // ungefähr Mitte Juli
}

export function KalenderBereich() {
  const daten = useTagesDaten()
  const [zeitraum, setZeitraum] = useState<'4' | '8' | 'jahr'>('4')
  const [bereiche, setBereiche] = useState<Set<Bereich>>(new Set(['schule', 'training', 'lernen', 'freizeit']))
  const [importDaten, setImportDaten] = useState<ImportErgebnis | null>(null)
  const [importBereich, setImportBereich] = useState<Bereich>('freizeit')
  const [importFest, setImportFest] = useState(true)
  const [meldung, setMeldung] = useState('')
  const datei = useRef<HTMLInputElement>(null)
  if (!daten) return null

  function exportieren() {
    const heute = new Date()
    const anzahl = zeitraum === 'jahr' ? Math.max(7, tageZwischen(heute, schuljahresEnde(heute))) : Number(zeitraum) * 7
    const tage = Array.from({ length: anzahl }, (_, i) => {
      const datum = plusTage(heute, i)
      return { datum, bloecke: zeitleiste(datum, daten!).filter((b) => b.bereich && bereiche.has(b.bereich)) }
    })
    const ics = erzeugeIcs(tage, (b) => (b.bereich ? BEREICHE[b.bereich].name : 'Termin'))
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `mein-tag-${toISO(heute)}.ics`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function importieren() {
    if (!importDaten) return
    await db.termine.bulkAdd(
      importDaten.termine.map((t) => ({
        id: neueId(),
        titel: t.titel,
        ort: t.ort,
        beginn: t.beginn,
        ende: t.ende,
        datum: t.datum,
        wiederholung: t.wiederholung,
        ausfall: t.ausfall,
        bereich: importBereich,
        typ: importBereich === 'lernen' ? ('lernen' as const) : ('sonstiges' as const),
        fest: importFest,
      })),
    )
    setMeldung(`${importDaten.termine.length} Termine übernommen.`)
    setImportDaten(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl bg-flaeche p-4">
        <p className="font-semibold">In Apple Kalender exportieren</p>
        <p className="mb-3 text-[15px] text-tinte-2">Erzeugt eine .ics-Datei. Auf dem iPhone öffnest du sie und tippst auf „Alle hinzufügen“.</p>
        <div className="mb-3">
          <Segmente label="Zeitraum" wert={zeitraum} onWahl={setZeitraum}
            werte={[{ wert: '4', text: '4 Wochen' }, { wert: '8', text: '8 Wochen' }, { wert: 'jahr', text: 'Schuljahr' }]} />
        </div>
        <fieldset className="mb-3">
          <legend className="mb-1 text-[15px] font-semibold">Bereiche</legend>
          <div className="flex flex-wrap gap-2">
            {BEREICH_LISTE.map((b) => {
              const an = bereiche.has(b)
              return (
                <button key={b} type="button" aria-pressed={an}
                  onClick={() => { const n = new Set(bereiche); if (an) n.delete(b); else n.add(b); setBereiche(n) }}
                  className={`min-h-11 cursor-pointer rounded-full border px-4 text-[15px] font-semibold ${an ? 'border-transparent text-flaeche' : 'border-linie text-tinte-2'}`}
                  style={an ? { background: `var(--c-${b})` } : undefined}>
                  {BEREICHE[b].name}
                </button>
              )
            })}
          </div>
        </fieldset>
        <Knopf art="haupt" disabled={!bereiche.size} onClick={exportieren}>Kalenderdatei speichern</Knopf>
        <p className="mt-2 text-sm text-tinte-2">Exportierst du später noch einmal, entstehen doppelte Einträge. Lösche dann vorher den alten Kalender oder exportiere nur einen neuen Zeitraum.</p>
      </div>

      <div className="rounded-2xl bg-flaeche p-4">
        <p className="font-semibold">Termine aus einer .ics-Datei holen</p>
        <p className="mb-3 text-[15px] text-tinte-2">Zum Beispiel Vereinstermine oder einen Kalender-Export. Wöchentliche Termine bleiben wöchentlich.</p>
        <input ref={datei} type="file" accept=".ics,text/calendar" className="hidden" aria-hidden="true" tabIndex={-1}
          onChange={async (ev) => {
            const f = ev.target.files?.[0]
            ev.target.value = ''
            if (!f) return
            setMeldung('')
            const r = leseIcs(await f.text())
            if (!r.termine.length) setMeldung('In der Datei wurden keine Termine mit Uhrzeit gefunden.')
            else setImportDaten(r)
          }} />
        {!importDaten && <Knopf onClick={() => datei.current?.click()}>Datei auswählen</Knopf>}
        {importDaten && (
          <div>
            <p className="font-semibold">{importDaten.termine.length} Termine gefunden{importDaten.uebersprungen ? `, ${importDaten.uebersprungen} ganztägige übersprungen` : ''}.</p>
            <ul className="zahl my-2 max-h-48 overflow-y-auto text-[15px] text-tinte-2">
              {importDaten.termine.slice(0, 30).map((t, i) => (
                <li key={i}>
                  {t.datum ?? `jede Woche ab ${t.wiederholung?.ab}`}, {t.beginn}–{t.ende}: {t.titel}
                  {t.hinweis && <span className="block text-[13px]">{t.hinweis}</span>}
                </li>
              ))}
            </ul>
            <Feld label="Bereich für diese Termine">
              <select value={importBereich} onChange={(ev) => setImportBereich(ev.target.value as Bereich)}>
                {BEREICH_LISTE.map((b) => <option key={b} value={b}>{BEREICHE[b].name}</option>)}
              </select>
            </Feld>
            <label className="mb-3 flex min-h-11 items-center gap-3">
              <input type="checkbox" checked={importFest} onChange={(ev) => setImportFest(ev.target.checked)} />
              <span className="font-semibold">Als feste Termine (im Planer gesperrt)</span>
            </label>
            <div className="flex gap-2">
              <Knopf art="haupt" onClick={importieren}>Übernehmen</Knopf>
              <Knopf art="leise" onClick={() => setImportDaten(null)}>Abbrechen</Knopf>
            </div>
          </div>
        )}
        {meldung && <p role="status" className="mt-2 font-semibold">{meldung}</p>}
      </div>
    </div>
  )
}
