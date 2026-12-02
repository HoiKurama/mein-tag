import { useMemo, useState } from 'react'
import { useJetzt, useTagesDaten } from '../../db/hooks'
import { abWoche } from '../../logic/abwoche'
import { schlafPlan } from '../../logic/schlaf'
import { minutenJetzt, plusTage, toISO, vonISO } from '../../logic/zeit'
import { jetztUndNaechstes, stundenNummern, zeitleiste, type Block } from '../../logic/zeitleiste'
import { Abschnitt, Leer, Seite, Segmente } from '../../ui/bausteine'
import { AenderungBlatt } from './AenderungBlatt'
import { JetztKarte } from './JetztKarte'
import { Abendroutine, KompaktKarten } from './Karten'
import { Vorschlaege } from './Vorschlaege'
import { Zeitleiste } from './Zeitleiste'
import { TerminBlatt } from '../planer/TerminBlatt'
import { useNavigate } from 'react-router'

const datumFormat = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

export function HeuteSeite() {
  const daten = useTagesDaten()
  const jetzt = useJetzt()
  const navigate = useNavigate()
  const [tag, setTag] = useState<'heute' | 'morgen'>('heute')
  const [gewaehlt, setGewaehlt] = useState<Block | null>(null)

  const datum = tag === 'heute' ? jetzt : plusTage(jetzt, 1)
  const jetztMin = minutenJetzt(jetzt)
  const istHeute = tag === 'heute'

  const tagIso = toISO(datum)
  const bloecke = useMemo(() => (daten ? zeitleiste(vonISO(tagIso), daten) : []), [daten, tagIso])
  if (!daten) return null

  const plan = schlafPlan(datum, daten)
  const { jetzt: laeuft, naechstes } = jetztUndNaechstes(bloecke, jetztMin)
  const woche = daten.einstellungen.abWochen ? abWoche(datum, daten.einstellungen.abReferenz) : null
  const hatStundenplan = daten.stundenplan.length > 0

  return (
    <Seite
      titel={datumFormat.format(datum)}
      aktion={
        woche && (
          <span className="zahl shrink-0 rounded-full bg-flaeche-2 px-3 py-1 text-[15px] font-semibold">
            {woche}-Woche
          </span>
        )
      }
    >
      {istHeute && <JetztKarte jetzt={laeuft} naechstes={naechstes} jetztMin={jetztMin} bettText={plan.bettText} />}
      {istHeute && <Abendroutine daten={daten} jetzt={jetzt} bettText={plan.bettText} />}
      {istHeute && <Vorschlaege daten={daten} jetzt={jetzt} />}
      {istHeute && <KompaktKarten daten={daten} jetzt={jetzt} bettText={plan.bettText} />}

      <Abschnitt
        titel={istHeute ? 'Dein Tag' : 'Morgen'}
        aktion={
          <div className="w-44">
            <Segmente
              label="Tag"
              wert={tag}
              onWahl={setTag}
              werte={[
                { wert: 'heute', text: 'Heute' },
                { wert: 'morgen', text: 'Morgen' },
              ]}
            />
          </div>
        }
      >
        {!hatStundenplan && bloecke.length <= 1 ? (
          <Leer
            text="Hier erscheint dein Tag mit Unterricht, Pausen und Training, sobald dein Stundenplan eingetragen ist."
            knopf="Stundenplan eintragen"
            onKnopf={() => navigate('/schule')}
          />
        ) : (
          <Zeitleiste bloecke={bloecke} jetztMin={jetztMin} istHeute={istHeute} onWahl={setGewaehlt} />
        )}
      </Abschnitt>

      <p className="text-[15px] text-tinte-2">{plan.erklaerung}</p>

      {gewaehlt && (gewaehlt.art === 'unterricht' || gewaehlt.art === 'ausfall') && (
        <AenderungBlatt
          offen
          onZu={() => setGewaehlt(null)}
          datum={toISO(datum)}
          stunden={stundenNummern(gewaehlt.stundeNr)}
          fach={gewaehlt.titel.replace(' entfällt', '')}
        />
      )}
      {gewaehlt?.art === 'termin' && (
        <TerminBlatt offen onZu={() => setGewaehlt(null)} terminId={gewaehlt.terminId} />
      )}
    </Seite>
  )
}
