import { useState } from 'react'
import { TAGESVORLAGEN } from '../../config/tagesvorlagen'
import { WOCHENTAGE, WOCHENTAGE_KURZ } from '../../config/stundenraster'
import { db, neueId } from '../../db/db'
import { useTagesDaten } from '../../db/hooks'
import type { Termin } from '../../db/types'
import { findeKonflikte } from '../../logic/konflikte'
import { hhmm, minuten, montagDerWoche, plusTage, toISO, wochentag } from '../../logic/zeit'
import { stundenNummern, zeitleiste, type Block } from '../../logic/zeitleiste'
import { Abschnitt, Blatt, Knopf, Seite, Segmente } from '../../ui/bausteine'
import { IconPlus, IconWeiter, IconZurueck } from '../../ui/Icons'
import { AenderungBlatt } from '../heute/AenderungBlatt'
import { PlanerRaster, type PlanerTag } from './PlanerRaster'
import { TerminBlatt } from './TerminBlatt'
import { TerminListe } from './TerminListe'

const tagFormat = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
const kurzFormat = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric' })

interface Verschiebung {
  termin: Termin
  vonTag: Date
  nachTag: Date
  beginn: string
  ende: string
}

export function PlanerSeite() {
  const daten = useTagesDaten()
  const [ansicht, setAnsicht] = useState<'tag' | 'woche' | 'liste'>('tag')
  const [anker, setAnker] = useState(() => new Date())
  const [termin, setTermin] = useState<{ id?: string; vorgabe?: Partial<Termin>; datum?: string } | null>(null)
  const [stunde, setStunde] = useState<{ block: Block; datum: string } | null>(null)
  const [verschiebung, setVerschiebung] = useState<Verschiebung | null>(null)
  const [vorlagen, setVorlagen] = useState(false)
  if (!daten) return null

  const woche = ansicht === 'woche'
  const tageListe = woche ? Array.from({ length: 7 }, (_, i) => plusTage(montagDerWoche(anker), i)) : [anker]
  const tage: PlanerTag[] = tageListe.map((datum) => {
    const bloecke = zeitleiste(datum, daten).filter((b) => b.art === 'unterricht' || b.art === 'termin')
    const k = findeKonflikte(bloecke)
    return { datum, bloecke, konflikte: new Set(k.flatMap((x) => [x.a.id, x.b.id])) }
  })
  const konfliktTexte = tageListe.flatMap((datum, i) =>
    findeKonflikte(tage[i].bloecke).map((k) => `${WOCHENTAGE_KURZ[wochentag(datum) - 1]}: ${k.a.titel} und ${k.b.titel}`),
  )

  function blaettern(richtung: number) {
    setAnker(plusTage(anker, richtung * (woche ? 7 : 1)))
  }

  function tippen(b: Block, tag: Date) {
    if (b.art === 'unterricht') setStunde({ block: b, datum: toISO(tag) })
    else if (b.terminId) setTermin({ id: b.terminId, datum: toISO(tag) })
  }

  async function verschieben(b: Block, vonTag: Date, nachTag: Date, start: number) {
    const t = await db.termine.get(b.terminId!)
    if (!t) return
    const v: Verschiebung = { termin: t, vonTag, nachTag, beginn: hhmm(start), ende: hhmm(start + minuten(t.ende) - minuten(t.beginn)) }
    if (t.datum) {
      await db.termine.update(t.id, { datum: toISO(nachTag), beginn: v.beginn, ende: v.ende })
    } else {
      setVerschiebung(v)
    }
  }

  async function nurDiesmal(v: Verschiebung) {
    const { termin: t } = v
    await db.transaction('rw', db.termine, async () => {
      await db.termine.update(t.id, { ausfall: [...(t.ausfall ?? []), toISO(v.vonTag)] })
      await db.termine.add({
        ...t,
        id: neueId(),
        datum: toISO(v.nachTag),
        beginn: v.beginn,
        ende: v.ende,
        wiederholung: undefined,
        ausfall: undefined,
        serieId: t.id,
      })
    })
    setVerschiebung(null)
  }

  async function jedeWoche(v: Verschiebung) {
    const { termin: t } = v
    const alt = wochentag(v.vonTag)
    const neu = wochentag(v.nachTag)
    const tage = (t.wiederholung?.wochentage ?? []).map((d) => (d === alt ? neu : d))
    await db.termine.update(t.id, {
      beginn: v.beginn,
      ende: v.ende,
      wiederholung: { ...t.wiederholung, wochentage: [...new Set(tage)].sort() },
    })
    setVerschiebung(null)
  }

  async function vorlageAnwenden(id: string) {
    const vorlage = TAGESVORLAGEN.find((v) => v.id === id)!
    const iso = toISO(anker)
    await db.termine.bulkAdd(
      vorlage.bloecke.map((b) => ({ id: neueId(), ...b, datum: iso, fest: false })),
    )
    setVorlagen(false)
  }

  const titel = woche
    ? `${kurzFormat.format(tageListe[0])} bis ${kurzFormat.format(tageListe[6])}`
    : tagFormat.format(anker)

  return (
    <Seite
      titel="Planer"
      aktion={
        <Knopf art="haupt" aria-label="Neuer Termin" className="px-3" onClick={() => setTermin({ vorgabe: { datum: toISO(anker) } })}>
          <IconPlus />
        </Knopf>
      }
    >
      <div className="mb-3">
        <Segmente label="Ansicht" wert={ansicht} onWahl={setAnsicht}
          werte={[{ wert: 'tag', text: 'Tag' }, { wert: 'woche', text: 'Woche' }, { wert: 'liste', text: 'Alle Termine' }]} />
      </div>

      {ansicht === 'liste' ? (
        <Abschnitt>
          <TerminListe leerText="Hier stehen deine festen und flexiblen Termine, zum Beispiel Training, Klavier oder Lernzeit." />
        </Abschnitt>
      ) : (
        <>
          <div className="mb-3 flex items-center gap-1">
            <Knopf art="leise" aria-label={woche ? 'Vorherige Woche' : 'Vorheriger Tag'} className="px-0" onClick={() => blaettern(-1)}>
              <IconZurueck />
            </Knopf>
            <p className="zahl min-w-0 flex-1 truncate text-center font-semibold" aria-live="polite">{titel}</p>
            <Knopf art="leise" aria-label={woche ? 'Nächste Woche' : 'Nächster Tag'} className="px-0" onClick={() => blaettern(1)}>
              <IconWeiter />
            </Knopf>
          </div>
          <div className="mb-3 flex flex-wrap gap-2">
            <Knopf onClick={() => setAnker(new Date())}>Heute</Knopf>
            {!woche && <Knopf onClick={() => setVorlagen(true)}>Vorlage anwenden</Knopf>}
          </div>

          {konfliktTexte.length > 0 && (
            <div role="status" className="mb-3 rounded-xl border-2 border-gefahr px-4 py-2.5 text-[15px]">
              <p className="font-semibold text-gefahr">
                {konfliktTexte.length === 1 ? 'Eine Überschneidung' : `${konfliktTexte.length} Überschneidungen`}
              </p>
              <ul>{konfliktTexte.map((k) => <li key={k}>{k}</li>)}</ul>
            </div>
          )}

          <PlanerRaster tage={tage} woche={woche} onTippen={tippen}
            onLeer={(tag, m) => setTermin({ vorgabe: { datum: toISO(tag), beginn: hhmm(m), ende: hhmm(m + 60) } })}
            onVerschieben={verschieben} />
          <p className="mt-2 text-sm text-tinte-2">
            Flexible Blöcke ziehst du an eine neue Stelle (am PC auch mit den Pfeiltasten). Blöcke mit Schloss sind fest.
            Tippe auf eine freie Stelle für einen neuen Termin.
          </p>
        </>
      )}

      {termin && (
        <TerminBlatt offen onZu={() => setTermin(null)} terminId={termin.id} vorgabe={termin.vorgabe} datum={termin.datum} />
      )}
      {stunde && (
        <AenderungBlatt offen onZu={() => setStunde(null)} datum={stunde.datum} stunden={stundenNummern(stunde.block.stundeNr)} fach={stunde.block.titel} />
      )}

      <Blatt offen={!!verschiebung} onZu={() => setVerschiebung(null)} titel={`${verschiebung?.termin.titel ?? ''} verschieben`}
        fuss={
          verschiebung && (
            <>
              <Knopf className="flex-1" onClick={() => nurDiesmal(verschiebung)}>Nur diesmal</Knopf>
              <Knopf art="haupt" className="flex-1" onClick={() => jedeWoche(verschiebung)}>Jede Woche</Knopf>
            </>
          )
        }>
        {verschiebung && (
          <p>
            Neu: <span className="zahl font-semibold">{WOCHENTAGE[wochentag(verschiebung.nachTag) - 1]}, {verschiebung.beginn}–{verschiebung.ende}</span>.
            Der Termin wiederholt sich jede Woche. Soll die Änderung nur für {kurzFormat.format(verschiebung.vonTag)} gelten oder für alle Wochen?
          </p>
        )}
      </Blatt>

      <Blatt offen={vorlagen} onZu={() => setVorlagen(false)} titel="Vorlage anwenden">
        <p className="mb-3 text-tinte-2">Legt flexible Blöcke für {tagFormat.format(anker)} an. Du kannst sie danach verschieben oder löschen.</p>
        <ul className="flex flex-col gap-2">
          {TAGESVORLAGEN.map((v) => (
            <li key={v.id}>
              <button type="button" onClick={() => vorlageAnwenden(v.id)} className="w-full cursor-pointer rounded-2xl border border-linie bg-flaeche px-4 py-3 text-left hover:bg-flaeche-2">
                <span className="block font-semibold">{v.name}</span>
                <span className="block text-[15px] text-tinte-2">{v.beschreibung}</span>
                <span className="zahl mt-1 block text-sm text-tinte-2">{v.bloecke.map((b) => `${b.beginn} ${b.titel}`).join(', ')}</span>
              </button>
            </li>
          ))}
        </ul>
      </Blatt>
    </Seite>
  )
}
