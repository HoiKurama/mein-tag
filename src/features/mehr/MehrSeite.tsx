import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { BEREICHE, BEREICH_LISTE, FARB_AUSWAHL } from '../../config/bereiche'
import { db } from '../../db/db'
import { loescheAlles } from '../../db/backup'
import { speichereEinstellungen, useEinstellungen } from '../../db/hooks'
import type { Einstellungen } from '../../db/types'
import { Abschnitt, Blatt, Knopf, Seite, Segmente } from '../../ui/bausteine'
import { IconMond } from '../../ui/Icons'
import { ImportKnopf, ladeBackupHerunter } from './BackupBereich'
import { AbWochenFelder, SchlafFelder, SchulwegFelder } from './EinstellungsFelder'
import { RasterEditor } from './RasterEditor'
import { KalenderBereich } from './KalenderBereich'

function Aufklapp({ titel, untertitel, children }: { titel: string; untertitel?: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-2xl bg-flaeche [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-2">
        <span>
          <span className="block font-semibold">{titel}</span>
          {untertitel && <span className="block text-sm text-tinte-2">{untertitel}</span>}
        </span>
        <span aria-hidden="true" className="text-tinte-2 transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="px-4 pb-4 pt-1">{children}</div>
    </details>
  )
}

export function MehrSeite() {
  const e = useEinstellungen()
  const navigate = useNavigate()
  const [loeschFrage, setLoeschFrage] = useState(false)
  if (!e) return null

  const dunkel = document.documentElement.dataset.theme === 'dunkel'

  return (
    <Seite titel="Mehr">
      <Abschnitt>
        <ul className="divide-y divide-linie overflow-hidden rounded-2xl bg-flaeche">
          {[
            { zu: '/schlaf', titel: 'Schlaf', text: 'Bettzeit, Wecker, Schlaf-Log' },
            { zu: '/dehnen', titel: 'Dehnen', text: 'Geführte Routinen mit Timer' },
          ].map((l) => (
            <li key={l.zu}>
              <Link to={l.zu} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 hover:bg-flaeche-2">
                <span>
                  <span className="block font-semibold">{l.titel}</span>
                  <span className="block text-sm text-tinte-2">{l.text}</span>
                </span>
                <span aria-hidden="true" className="text-tinte-2">›</span>
              </Link>
            </li>
          ))}
        </ul>
      </Abschnitt>

      <Abschnitt titel="Darstellung">
        <div className="mb-4">
          <Segmente<Einstellungen['theme']> label="Farbmodus" wert={e.theme} onWahl={(theme) => speichereEinstellungen({ theme })}
            werte={[{ wert: 'system', text: 'Wie System' }, { wert: 'hell', text: 'Hell' }, { wert: 'dunkel', text: 'Dunkel' }]} />
        </div>
        <Aufklapp titel="Farben je Bereich" untertitel="Gelten überall in der App">
          <ul className="flex flex-col gap-3">
            {BEREICH_LISTE.map((b) => {
              const aktuell = e.farben[b] ?? BEREICHE[b]
              return (
                <li key={b}>
                  <p className="mb-1 font-semibold">{BEREICHE[b].name}</p>
                  <div role="radiogroup" aria-label={`Farbe für ${BEREICHE[b].name}`} className="flex flex-wrap gap-2">
                    {FARB_AUSWAHL.map((f) => {
                      const an = f.hell === aktuell.hell
                      return (
                        <button key={f.hell} type="button" role="radio" aria-checked={an} aria-label={f.hell}
                          onClick={() => speichereEinstellungen({ farben: { ...e.farben, [b]: f } })}
                          className={`h-11 w-11 cursor-pointer rounded-full border-4 ${an ? 'border-tinte' : 'border-transparent'}`}
                          style={{ background: dunkel ? f.dunkel : f.hell }} />
                      )
                    })}
                  </div>
                </li>
              )
            })}
          </ul>
          <Knopf art="leise" className="mt-3" onClick={() => speichereEinstellungen({ farben: {} })}>Standardfarben</Knopf>
        </Aufklapp>
      </Abschnitt>

      <Abschnitt titel="Schultag">
        <div className="flex flex-col gap-2">
          <Aufklapp titel="Stundenraster" untertitel={`${e.raster.length} Stunden, ${e.raster[0]?.beginn ?? ''} bis ${e.raster[e.raster.length - 1]?.ende ?? ''}`}>
            <RasterEditor />
          </Aufklapp>
          <Aufklapp titel="Schulweg und A/B-Wochen" untertitel={`${e.schulwegMin} min Weg${e.abWochen ? ', A/B-Wochen an' : ''}`}>
            <SchulwegFelder />
            <AbWochenFelder />
          </Aufklapp>
        </div>
      </Abschnitt>

      <Abschnitt titel="Schlaf und Abend">
        <Aufklapp titel="Schlafziel und Abendroutine" untertitel={`${Math.floor(e.schlafZielMin / 60)} h ${e.schlafZielMin % 60 ? `${e.schlafZielMin % 60} min ` : ''}Schlaf, Abendroutine ab ${e.abendAb}`}>
          <SchlafFelder />
        </Aufklapp>
        <label className="mt-2 flex min-h-14 items-center gap-3 rounded-2xl bg-flaeche px-4">
          <input type="checkbox" checked={e.erinnerungen} onChange={(ev) => speichereEinstellungen({ erinnerungen: ev.target.checked })} />
          <span>
            <span className="block font-semibold">Erinnerungen</span>
            <span className="block text-sm text-tinte-2">Erscheinen in der App, sobald du sie öffnest. Echte Push-Nachrichten sind für Phase 4 geplant.</span>
          </span>
        </label>
      </Abschnitt>

      <Abschnitt titel="Kalender">
        <KalenderBereich />
      </Abschnitt>

      <Abschnitt titel="Backup">
        <p className="mb-3 text-[15px] text-tinte-2">
          Deine Daten liegen nur auf diesem Gerät. Mit einem Backup sicherst du sie oder bringst sie auf ein anderes Gerät.
        </p>
        <div className="flex flex-wrap items-start gap-2">
          <Knopf art="haupt" onClick={ladeBackupHerunter}>Backup speichern</Knopf>
          <ImportKnopf />
        </div>
      </Abschnitt>

      <Abschnitt titel="Auf den Homescreen">
        <ol className="list-decimal space-y-1 pl-5 text-[15px]">
          <li>Seite in Safari öffnen.</li>
          <li>Unten auf das Teilen-Symbol tippen (Quadrat mit Pfeil nach oben).</li>
          <li>„Zum Home-Bildschirm“ wählen und „Hinzufügen“ tippen.</li>
        </ol>
        <p className="mt-2 text-sm text-tinte-2">Danach startet „Mein Tag“ wie eine App und funktioniert auch ohne Internet.</p>
      </Abschnitt>

      <Abschnitt titel="Neu anfangen">
        <div className="flex flex-wrap gap-2">
          <Knopf onClick={async () => { await speichereEinstellungen({ einrichtungFertig: false }); navigate('/einrichtung') }}>
            Einrichtung wiederholen
          </Knopf>
          <Knopf art="leise" className="text-gefahr" onClick={() => setLoeschFrage(true)}>Alle Daten löschen</Knopf>
        </div>
      </Abschnitt>

      <p className="flex items-center gap-2 text-sm text-tinte-2"><IconMond /> Mein Tag, Phase 3</p>

      <Blatt offen={loeschFrage} onZu={() => setLoeschFrage(false)} titel="Alle Daten löschen?"
        fuss={
          <>
            <Knopf className="flex-1" onClick={() => setLoeschFrage(false)}>Abbrechen</Knopf>
            <Knopf art="gefahr" className="flex-1" onClick={async () => { await loescheAlles(db); setLoeschFrage(false); navigate('/einrichtung') }}>
              Endgültig löschen
            </Knopf>
          </>
        }>
        <p>Stundenplan, Kurse, Termine und Einstellungen werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.</p>
        <p className="mt-2 text-tinte-2">Speichere vorher ein Backup, wenn du die Daten noch brauchst.</p>
      </Blatt>
    </Seite>
  )
}
