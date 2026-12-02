// Die Startregeln der Vorschlags-Engine. Neue Regel: Funktion hier anlegen und in REGELN eintragen.
import { freieFenster } from '../lernplan'
import { schlafPlan } from '../schlaf'
import { schlafDauer, wochenschnitt } from '../schlafLog'
import { dauerText, hhmm, minuten, minutenJetzt, plusTage, tageZwischen, toISO, vonISO } from '../zeit'
import { ersterUnterricht, termineAm, zeitleiste, type Block } from '../zeitleiste'
import type { Kontext, Regel, Vorschlag } from './typen'

const heuteIso = (k: Kontext) => toISO(k.jetzt)
/** Termine von heute, die noch nicht vorbei sind (Vergangenes lässt sich nicht mehr ändern). */
const nochHeute = (k: Kontext) => termineAm(k.jetzt, k.daten.termine).filter((t) => minuten(t.ende) > minutenJetzt(k.jetzt))
const fach = (k: Kontext, kursId?: string) => k.daten.kurse.find((x) => x.id === kursId)?.fach

/** Freie Zeit im Schultag, die noch kommt und in der nichts geplant ist. */
function kommendeFreistunden(k: Kontext): Block[] {
  const bloecke = zeitleiste(k.jetzt, k.daten)
  const termine = bloecke.filter((b) => b.art === 'termin')
  const jetzt = minutenJetzt(k.jetzt)
  return bloecke.filter(
    (b) => b.art === 'frei' && b.start >= jetzt && b.ende - b.start >= 30 && !termine.some((t) => t.start < b.ende && b.start < t.ende),
  )
}

/** Bettzeit 30 Minuten vorziehen (gemeinsame Id, damit zwei Regeln das nicht doppelt vorschlagen). */
function frueherInsBett(k: Kontext, grund: string, prio: number): Vorschlag[] {
  const plan = schlafPlan(k.jetzt, k.daten)
  if (minutenJetzt(k.jetzt) > plan.bett - 30) return []
  return [{
    id: `bett-frueher-${heuteIso(k)}`,
    regel: 'bett',
    titel: `Heute schon um ${hhmm(plan.bett - 30)} ins Bett`,
    grund,
    prio,
    aktion: {
      typ: 'anlegen',
      termin: { titel: 'Früher ins Bett', bereich: 'schlaf', typ: 'sonstiges', datum: heuteIso(k), beginn: hhmm(plan.bett - 30), ende: hhmm(plan.bett), fest: false },
    },
  }]
}

/** 1. Schlaf unter Ziel → kein Gym am frühen Morgen, Schlafenszeit vorziehen. */
export const schlafUnterZiel: Regel = (k) => {
  const ziel = k.daten.einstellungen.schlafZielMin
  const letzte = k.schlaf.find((l) => l.datum === heuteIso(k))
  const w = wochenschnitt(k.schlaf, k.jetzt, ziel)
  const kurz = letzte && schlafDauer(letzte.bett, letzte.auf) < ziel - 15
  const schnittKurz = w.anzahl >= 3 && w.schnittMin! < ziel - 30
  if (!kurz && !schnittKurz) return []
  const grund = kurz
    ? `Letzte Nacht ${dauerText(schlafDauer(letzte!.bett, letzte!.auf))} statt ${dauerText(ziel)}.`
    : `Diese Woche im Schnitt nur ${dauerText(w.schnittMin!)} Schlaf.`

  const morgen = plusTage(k.jetzt, 1)
  const schule = ersterUnterricht(morgen, k.daten) ?? minuten('09:00')
  const fruehGym = termineAm(morgen, k.daten.termine).filter(
    (t) => t.bereich === 'training' && !t.fest && minuten(t.beginn) < schule,
  )
  const v: Vorschlag[] = fruehGym.map((t) => ({
    id: `frueh-streichen-${t.id}-${toISO(morgen)}`,
    regel: 'schlaf',
    titel: `${t.titel} morgen früh ausfallen lassen`,
    grund: `${grund} Ausschlafen bringt dir morgen mehr als frühes Training.`,
    prio: 1,
    aktion: { typ: 'streichen', terminId: t.id, datum: toISO(morgen) },
  }))
  return [...v, ...frueherInsBett(k, `${grund} 30 Minuten mehr Schlaf helfen schon.`, 2)]
}

/** 2. Spieltag morgen → heute kein hartes Beintraining, früher ins Bett. */
export const spieltagMorgen: Regel = (k) => {
  const morgen = plusTage(k.jetzt, 1)
  const spiel = termineAm(morgen, k.daten.termine).find((t) => t.typ === 'spiel')
  if (!spiel) return []
  const hart = nochHeute(k).filter(
    (t) => t.bereich === 'training' && (t.typ === 'gym' || t.typ === 'laufen') && t.belastung !== 'leicht',
  )
  const v: Vorschlag[] = hart.map((t) => ({
    id: `spiel-leicht-${t.id}-${heuteIso(k)}`,
    regel: 'spiel',
    titel: `${t.titel} heute nur locker, keine Beine`,
    grund: `Morgen ist ${spiel.titel}. Frische Beine sind wichtiger als ein hartes Training heute.`,
    prio: 1,
    aktion: { typ: 'belastung', terminId: t.id, datum: heuteIso(k), belastung: 'leicht' },
  }))
  return [...v, ...frueherInsBett(k, `Morgen ist ${spiel.titel}. Ausgeschlafen spielst du besser.`, 2)]
}

/** 3. Klausur in ≤ 3 Tagen → Lernblöcke in Freistunden, Training auf leicht. */
export const klausurBald: Regel = (k) => {
  const bald = k.klausuren
    .map((x) => ({ x, tage: tageZwischen(k.jetzt, vonISO(x.datum)) }))
    .filter((x) => x.tage >= 1 && x.tage <= 3)
    .sort((a, b) => a.tage - b.tage)[0]
  if (!bald) return []
  const name = fach(k, bald.x.kursId) ?? 'die Klausur'
  const wann = bald.tage === 1 ? 'morgen' : `in ${bald.tage} Tagen`
  const v: Vorschlag[] = kommendeFreistunden(k).map((b) => ({
    id: `frei-${b.start}-${heuteIso(k)}`,
    regel: 'klausur',
    titel: `${hhmm(b.start)}: Freistunde für ${name} nutzen`,
    grund: `Die ${name}-Klausur ist ${wann}. ${dauerText(b.ende - b.start)} frei reichen für eine Wiederholung.`,
    prio: 2,
    aktion: {
      typ: 'anlegen',
      termin: { titel: `Lernen ${name}`, bereich: 'lernen', typ: 'lernen', datum: heuteIso(k), beginn: hhmm(b.start), ende: hhmm(b.ende), fest: false, klausurId: bald.x.id },
    },
  }))
  for (const t of nochHeute(k)) {
    if (t.bereich === 'training' && t.belastung === 'hart' && !t.fest) {
      v.push({
        id: `klausur-leicht-${t.id}-${heuteIso(k)}`,
        regel: 'klausur',
        titel: `${t.titel} heute leicht`,
        grund: `Die ${name}-Klausur ist ${wann}. Ein leichtes Training lässt Kraft zum Lernen.`,
        prio: 3,
        aktion: { typ: 'belastung', terminId: t.id, datum: heuteIso(k), belastung: 'leicht' },
      })
    }
  }
  return v
}

/** 4. Drei harte Tage in Folge → Ruhetag oder nur Dehnen. */
export const dreiHarteTage: Regel = (k) => {
  const hartAm = (d: Date) => termineAm(d, k.daten.termine).some((t) => t.bereich === 'training' && t.belastung === 'hart')
  if (![1, 2, 3].every((n) => hartAm(plusTage(k.jetzt, -n)))) return []
  const heute = nochHeute(k).filter((t) => t.bereich === 'training' && t.belastung !== 'leicht')
  const grund = 'Drei harte Trainingstage in Folge. Muskeln wachsen in der Pause, nicht im Training.'
  if (!heute.length) {
    return [{ id: `ruhetag-${heuteIso(k)}`, regel: 'ruhe', titel: 'Heute Ruhetag, nur dehnen', grund, prio: 2 }]
  }
  return heute.map((t) => ({
    id: `ruhetag-${t.id}-${heuteIso(k)}`,
    regel: 'ruhe',
    titel: t.fest ? `${t.titel} heute nur locker mitmachen` : `${t.titel} heute auslassen und dehnen`,
    grund,
    prio: 2,
    aktion: t.fest
      ? { typ: 'belastung', terminId: t.id, datum: heuteIso(k), belastung: 'leicht' }
      : { typ: 'streichen', terminId: t.id, datum: heuteIso(k) },
  }))
}

/** 5. Freistunde ohne geplante Aufgabe → offene Hausaufgabe mit nächster Fälligkeit. */
export const freistundeNutzen: Regel = (k) => {
  const offen = k.aufgaben.filter((a) => !a.erledigt).sort((a, b) => a.faellig.localeCompare(b.faellig))
  if (!offen.length) return []
  return kommendeFreistunden(k).slice(0, 2).map((b, i) => {
    const a = offen[Math.min(i, offen.length - 1)]
    const dauer = Math.min(b.ende - b.start, a.dauerMin ?? b.ende - b.start)
    const f = fach(k, a.kursId)
    return {
      id: `frei-${b.start}-${heuteIso(k)}`,
      regel: 'frei',
      titel: `${hhmm(b.start)}: ${dauerText(b.ende - b.start)} frei für ${f ? `${f}: ` : ''}${a.titel}`,
      grund: `Diese Hausaufgabe ist als Nächstes fällig (${a.faellig === toISO(plusTage(k.jetzt, 1)) ? 'morgen' : vonISO(a.faellig).toLocaleDateString('de-DE')}).`,
      prio: 4,
      aktion: {
        typ: 'anlegen',
        termin: { titel: `Hausaufgabe ${f ?? ''}`.trim(), bereich: 'lernen', typ: 'lernen', datum: heuteIso(k), beginn: hhmm(b.start), ende: hhmm(b.start + dauer), fest: false },
      },
    } satisfies Vorschlag
  })
}

/** 6. Abends nach 21:30 noch Aufgaben offen → was auf morgen verschoben werden kann. */
export const abendsAufgaben: Regel = (k) => {
  if (minutenJetzt(k.jetzt) < minuten('21:30')) return []
  const morgenD = plusTage(k.jetzt, 1)
  const morgen = toISO(morgenD)
  const offen = k.aufgaben.filter((a) => !a.erledigt)
  const v: Vorschlag[] = []
  const dringend = offen.filter((a) => a.faellig <= morgen)
  if (dringend.length) {
    v.push({
      id: `abend-offen-${heuteIso(k)}`,
      regel: 'abend',
      titel: `Noch offen für morgen: ${dringend.map((a) => a.titel).join(', ')}`,
      grund: 'Kurz fertig machen oder morgen in der ersten Pause, statt lange aufzubleiben.',
      prio: 3,
    })
  }
  // morgen erstes freies Zeitfenster nach der Schule
  const belegt = zeitleiste(morgenD, k.daten).filter((b) => b.art === 'unterricht' || b.art === 'termin')
  const fenster = freieFenster(minuten('14:00'), minuten('20:30'), belegt, 15)
  for (const a of offen.filter((x) => x.faellig > morgen).slice(0, 2)) {
    const dauer = a.dauerMin ?? 45
    const f = fenster.find((x) => x.ende - x.start >= dauer)
    if (!f) continue
    v.push({
      id: `abend-${a.id}-${heuteIso(k)}`,
      regel: 'abend',
      titel: `„${a.titel}“ kann bis morgen ${hhmm(f.start)} warten`,
      grund: `Fällig erst ${vonISO(a.faellig).toLocaleDateString('de-DE')}. Jetzt ist Schlaf wichtiger.`,
      prio: 4,
      aktion: {
        typ: 'anlegen',
        termin: { titel: `Hausaufgabe ${fach(k, a.kursId) ?? ''}`.trim(), bereich: 'lernen', typ: 'lernen', datum: morgen, beginn: hhmm(f.start), ende: hhmm(f.start + dauer), fest: false },
      },
    })
    f.start += dauer + 15
  }
  return v
}

export const REGELN: Regel[] = [schlafUnterZiel, spieltagMorgen, klausurBald, dreiHarteTage, freistundeNutzen, abendsAufgaben]
