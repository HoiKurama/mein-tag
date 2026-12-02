import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { db } from '../../db/db'
import type { SchlafLog } from '../../db/types'
import { leseHealthText, type HealthErgebnis, type HealthSchlaf } from '../../logic/healthImport'
import { dauerText, vonISO } from '../../logic/zeit'
import { Knopf, Seite, Segmente } from '../../ui/bausteine'

const tagFormat = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

/** Liest die Zwischenablage. iOS fragt dabei einmal mit „Einfügen“ nach. */
export async function ausZwischenablage(): Promise<HealthErgebnis | 'kein-zugriff'> {
  try {
    return leseHealthText(await navigator.clipboard.readText())
  } catch {
    return 'kein-zugriff'
  }
}

/** Bestätigen und speichern: nie still im Hintergrund schreiben. */
export function SchlafBestaetigen({ schlaf, onFertig }: { schlaf: HealthSchlaf; onFertig: () => void }) {
  const [gefuehl, setGefuehl] = useState<SchlafLog['gefuehl']>(3)
  return (
    <div className="rounded-2xl bg-flaeche p-4">
      <p className="text-[15px] text-tinte-2">Nacht auf {tagFormat.format(vonISO(schlaf.datum))}</p>
      <p className="zahl text-[28px] font-semibold">{dauerText(schlaf.dauerMin)}</p>
      <p className="zahl mb-4 text-[15px]">{schlaf.bett} bis {schlaf.auf}</p>
      <span className="mb-1.5 block text-[15px] font-semibold">Wie fühlst du dich?</span>
      <Segmente<number> label="Wie fühlst du dich?" wert={gefuehl} onWahl={(g) => setGefuehl(g as SchlafLog['gefuehl'])}
        werte={[1, 2, 3, 4, 5].map((g) => ({ wert: g, text: String(g) }))} />
      <p className="mt-1 text-sm text-tinte-2">1 = sehr müde, 5 = sehr fit</p>
      <Knopf art="haupt" className="mt-4 w-full" onClick={async () => {
        await db.schlaf.put({ id: schlaf.datum, datum: schlaf.datum, bett: schlaf.bett, auf: schlaf.auf, gefuehl })
        onFertig()
      }}>Nacht speichern</Knopf>
    </div>
  )
}

/** Knopf „Aus Health einfügen“ mit Ausweg, falls der Browser die Zwischenablage nicht freigibt. */
export function HealthEinfuegen({ onSchlaf }: { onSchlaf: (s: HealthSchlaf) => void }) {
  const [fehler, setFehler] = useState('')
  const [manuell, setManuell] = useState(false)
  const [text, setText] = useState('')

  async function einfuegen() {
    setFehler('')
    const r = await ausZwischenablage()
    if (r === 'kein-zugriff') {
      setManuell(true)
      return
    }
    if (r.ok) onSchlaf(r.schlaf)
    else setFehler(r.fehler)
  }

  return (
    <div>
      <Knopf onClick={einfuegen}>Aus Health einfügen</Knopf>
      {manuell && (
        <div className="mt-2">
          <label className="block text-[15px] font-semibold" htmlFor="health-text">Text vom Kurzbefehl hier einfügen</label>
          <textarea id="health-text" rows={2} className="mt-1" value={text} onChange={(e) => setText(e.target.value)} />
          <Knopf className="mt-2" onClick={() => {
            const r = leseHealthText(text)
            if (r.ok) onSchlaf(r.schlaf)
            else setFehler(r.fehler)
          }}>Übernehmen</Knopf>
        </div>
      )}
      {fehler && <p role="alert" className="mt-2 text-[15px] font-semibold text-gefahr">{fehler}</p>}
    </div>
  )
}

export function KurzbefehlAnleitung() {
  return (
    <details className="rounded-2xl bg-flaeche px-4 py-1">
      <summary className="min-h-12 cursor-pointer py-3 font-semibold">Mit Apple Health verbinden (z. B. Amazfit)</summary>
      <div className="pb-4 text-[15px]">
        <p className="mb-2 text-tinte-2">
          Voraussetzung: Die Zepp-App schreibt deinen Schlaf in Apple Health. Prüfen: Health-App → Durchsuchen → Schlaf. Stehen dort
          Einträge von Zepp, klappt es.
        </p>
        <p className="font-semibold">Kurzbefehl einmal anlegen</p>
        <ol className="mb-3 list-decimal space-y-1 pl-5">
          <li>App „Kurzbefehle“ öffnen, oben rechts auf „+“.</li>
          <li>Aktion „Health-Beispiele suchen“ hinzufügen: Typ „Schlafanalyse“, Startdatum „in den letzten 16 Stunden“, sortiert nach Startdatum, älteste zuerst.</li>
          <li>„Objekt aus Liste abrufen“: erstes Objekt. Dann „Details von Health-Beispiel abrufen“: Startdatum. Mit „Datum formatieren“ auf das eigene Format <code>HH:mm</code> stellen.</li>
          <li>Noch einmal „Objekt aus Liste abrufen“: letztes Objekt, davon das Enddatum, ebenfalls als <code>HH:mm</code>.</li>
          <li>Aktion „Text“: <code>mein-tag:schlaf?bett=</code>[erste Uhrzeit]<code>&amp;auf=</code>[zweite Uhrzeit]</li>
          <li>Aktion „In Zwischenablage kopieren“. Den Kurzbefehl „Mein Tag Schlaf“ nennen.</li>
        </ol>
        <p className="font-semibold">Jeden Morgen</p>
        <p className="mb-3">Kurzbefehl starten, dann hier auf „Aus Health einfügen“ tippen und bestätigen.</p>
        <p className="font-semibold">Automatisch (optional)</p>
        <p className="text-tinte-2">
          Kurzbefehle → Automation → „Wecker“ → „Wird gestoppt“ → „Mein Tag Schlaf“ ausführen, „Sofort ausführen“ wählen.
          Dann liegt der Text nach dem Aufstehen schon bereit.
        </p>
        <p className="mt-2 text-sm text-tinte-2">Deine Schlafdaten verlassen dabei das iPhone nicht.</p>
      </div>
    </details>
  )
}

/** Seite für die Import-Adresse #/import?bett=…&auf=… (z. B. aus Safari). */
export function ImportSeite() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const r = leseHealthText(`?${params.toString()}`)
  return (
    <Seite titel="Schlaf übernehmen">
      {r.ok ? (
        <SchlafBestaetigen schlaf={r.schlaf} onFertig={() => navigate('/schlaf')} />
      ) : (
        <div className="rounded-2xl bg-flaeche p-4">
          <p className="font-semibold text-gefahr">{r.fehler}</p>
          <Knopf className="mt-3" onClick={() => navigate('/schlaf')}>Zur Schlafseite</Knopf>
        </div>
      )}
    </Seite>
  )
}
