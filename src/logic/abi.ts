// Abi-Rechner NRW. Reine Funktionen, Regeln aus src/config/abi-regeln.ts.
import { ABI, type Halbjahr } from '../config/abi-regeln'

export interface Ergebnis {
  id: string // z. B. "kursId|Q1.1"
  kursId: string
  halbjahr: Halbjahr
  punkte: number // 0–15
  lk: boolean
  abiFach?: 1 | 2 | 3 | 4
  pflicht: boolean // vom Nutzer als „muss eingebracht werden“ markiert
  offen: boolean // noch nicht feststehend (Prognose oder leer)
}

export const gewicht = (e: Pick<Ergebnis, 'lk'>) => (e.lk ? ABI.blockI.faktorLK : ABI.blockI.faktorGK)

export interface BlockI {
  P: number // Punktsumme mit doppelten LK
  S: number // Anzahl mit doppelten LK
  EI: number
  anzahl: number
  defizite: number
  defiziteLK: number
}

/** E_I = P · 40 / S, mathematisch gerundet. */
export function blockI(eingebracht: Ergebnis[]): BlockI {
  let P = 0
  let S = 0
  let defizite = 0
  let defiziteLK = 0
  for (const e of eingebracht) {
    P += e.punkte * gewicht(e)
    S += gewicht(e)
    if (e.punkte < ABI.blockI.defizitUnter) {
      defizite++
      if (e.lk) defiziteLK++
    }
  }
  return { P, S, EI: S ? Math.round((P * 40) / S) : 0, anzahl: eingebracht.length, defizite, defiziteLK }
}

export function istPflicht(e: Ergebnis): boolean {
  return e.lk || e.abiFach === 3 || e.abiFach === 4 || e.pflicht
}

export interface Kurswahl {
  eingebracht: Ergebnis[]
  nichtEingebracht: Ergebnis[]
  fehler: string[]
}

/**
 * Kurswahl-Helfer: Pflichtkurse (beide LK, 3. und 4. Abifach, selbst markierte) sind gesetzt.
 * Aus den übrigen werden die besten so gewählt, dass E_I am größten wird (35 bis 40 Kurse).
 * Nur eine Orientierung: Die echten Belegungsregeln (z. B. Deutsch, Mathe, Fremdsprache) prüft die Schule.
 */
export function waehleKurse(alle: Ergebnis[]): Kurswahl {
  const fehler: string[] = []
  const pflicht = alle.filter(istPflicht)
  const nullPflicht = pflicht.filter((e) => e.punkte === 0 && !e.offen)
  if (nullPflicht.length) {
    fehler.push(`${nullPflicht.length} Pflichtkurs${nullPflicht.length > 1 ? 'e haben' : ' hat'} 0 Punkte und ${nullPflicht.length > 1 ? 'gelten' : 'gilt'} als nicht belegt.`)
  }
  const rest = alle
    .filter((e) => !istPflicht(e) && (e.punkte > 0 || e.offen))
    .sort((a, b) => b.punkte - a.punkte)

  const { minKurse, maxKurse } = ABI.blockI
  if (pflicht.length > maxKurse) fehler.push(`Mehr als ${maxKurse} Pflichtkurse markiert.`)

  const kMin = Math.max(0, minKurse - pflicht.length)
  const kMax = Math.max(kMin, Math.min(rest.length, maxKurse - pflicht.length))
  let bestK = Math.min(kMin, rest.length)
  let best: BlockI | null = null
  for (let k = Math.min(kMin, rest.length); k <= kMax; k++) {
    const kandidat = blockI([...pflicht, ...rest.slice(0, k)])
    if (
      !best ||
      kandidat.EI > best.EI ||
      (kandidat.EI === best.EI && kandidat.defizite < best.defizite) ||
      // gleich gut: lieber mehr Kurse einbringen, das gibt Puffer bei späteren Änderungen
      (kandidat.EI === best.EI && kandidat.defizite === best.defizite)
    ) {
      best = kandidat
      bestK = k
    }
  }
  return { eingebracht: [...pflicht, ...rest.slice(0, bestK)], nichtEingebracht: rest.slice(bestK), fehler }
}

export type Ampel = 'gruen' | 'gelb' | 'rot'

export interface Zulassung {
  ok: boolean
  ampel: Ampel
  gruende: string[] // verständliche Erklärung, warum gelb oder rot
}

export function zulassung(b: BlockI, fehler: string[] = []): Zulassung {
  const r = ABI.blockI
  const maxD = r.maxDefizite(b.anzahl)
  const rot: string[] = [...fehler]
  const gelb: string[] = []
  if (b.anzahl < r.minKurse) rot.push(`Nur ${b.anzahl} Halbjahresergebnisse, nötig sind mindestens ${r.minKurse}. Lege alle Kurse an, auch Zusatz- und Projektkurse.`)
  if (b.EI < r.zulassungMin) rot.push(`Block I hat ${b.EI} Punkte, nötig sind mindestens ${r.zulassungMin}.`)
  if (b.defizite > maxD) rot.push(`${b.defizite} Defizite, erlaubt sind höchstens ${maxD} bei ${b.anzahl} Kursen.`)
  if (b.defiziteLK > r.maxDefiziteLK) rot.push(`${b.defiziteLK} Defizite in Leistungskursen, erlaubt sind höchstens ${r.maxDefiziteLK}.`)
  if (!rot.length) {
    if (b.defizite >= maxD - 1 && b.defizite > 0) gelb.push(`${b.defizite} von höchstens ${maxD} Defiziten: wenig Puffer.`)
    if (b.defiziteLK === r.maxDefiziteLK) gelb.push(`Schon ${b.defiziteLK} LK-Defizite: Kein weiteres ist erlaubt.`)
    if (b.EI < r.zulassungMin + 30) gelb.push(`Block I liegt nur knapp über ${r.zulassungMin} Punkten.`)
  }
  return {
    ok: rot.length === 0,
    ampel: rot.length ? 'rot' : gelb.length ? 'gelb' : 'gruen',
    gruende: rot.length ? rot : gelb.length ? gelb : ['Zulassung erfüllt: genug Punkte und Defizite im Rahmen.'],
  }
}

export interface Pruefung {
  fach: 1 | 2 | 3 | 4
  schriftlich?: number
  muendlich?: number
}

export interface BlockII {
  EII: number
  fachPunkte: { fach: 1 | 2 | 3 | 4; punkte: number | null }[]
  ok: boolean
  gruende: string[]
  vollstaendig: boolean
}

/** Ergebnis eines Prüfungsfachs in „einfachen“ Punkten (0–15), mit 2 : 1 bei schriftlich und mündlich. */
export function fachErgebnis(p: Pruefung): number | null {
  const r = ABI.blockII
  if (p.schriftlich !== undefined && p.muendlich !== undefined) {
    return (r.gewichtSchriftlich * p.schriftlich + r.gewichtMuendlich * p.muendlich) / (r.gewichtSchriftlich + r.gewichtMuendlich)
  }
  return p.schriftlich ?? p.muendlich ?? null
}

export function blockII(pruefungen: Pruefung[], bll: number | null = null): BlockII {
  const r = ABI.blockII
  const faktor = bll === null ? r.faktor : r.faktorMitBLL
  const fachPunkte = ([1, 2, 3, 4] as const).map((fach) => {
    const p = pruefungen.find((x) => x.fach === fach)
    const e = p ? fachErgebnis(p) : null
    return { fach, punkte: e === null ? null : e * faktor }
  })
  const summe = fachPunkte.reduce((s, f) => s + (f.punkte ?? 0), 0) + (bll === null ? 0 : bll * faktor)
  const EII = Math.round(summe)
  const vollstaendig = fachPunkte.every((f) => f.punkte !== null)
  const gruende: string[] = []
  if (vollstaendig) {
    if (EII < r.min) gruende.push(`Block II hat ${EII} Punkte, nötig sind mindestens ${r.min}.`)
    const gut = fachPunkte.filter((f) => (f.punkte ?? 0) >= r.mindestFachPunkte * faktor)
    if (gut.length < r.mindestFaecher || !gut.some((f) => f.fach <= 2)) {
      gruende.push(`In mindestens ${r.mindestFaecher} Prüfungsfächern, darunter ein LK, sind je ${r.mindestFachPunkte * faktor} Punkte nötig.`)
    }
  }
  return { EII, fachPunkte, ok: vollstaendig && gruende.length === 0, gruende, vollstaendig }
}

/** Abinote aus Gesamtpunktzahl. null = nicht bestanden. Mit Ganzzahlen gerechnet. */
export function abinote(E: number): number | null {
  const g = ABI.gesamt
  if (E < g.bestanden) return null
  if (E >= g.einsNull) return 1.0
  return Math.floor((1020 - E) / 18) / 10
}

export function noteText(n: number | null): string {
  return n === null ? 'nicht bestanden' : n.toFixed(1).replace('.', ',')
}

/** Kleinste Gesamtpunktzahl, mit der eine Zielnote erreicht wird. */
export function mindestPunkte(ziel: number): number | null {
  for (let E = ABI.gesamt.bestanden; E <= ABI.gesamt.max; E++) {
    const n = abinote(E)
    if (n !== null && n <= ziel + 1e-9) return E
  }
  return null
}

export interface Ziel {
  E: number
  EI: number
  EII: number
  schnittOffen: number | null // nötiger Schnitt in den noch offenen Halbjahren (null: keine offen)
  schnittPruefung: number // nötiger Schnitt je Prüfung
  erreichbar: boolean
}

/**
 * „Was muss ich schaffen?“ Verteilung über `verschiebung` (−1 = mehr in den Prüfungen, +1 = mehr in Block I).
 * Block I nimmt standardmäßig zwei Drittel der nötigen Punkte (wie das Verhältnis 600 : 300).
 */
export function wasMussIch(ziel: number, eingebracht: Ergebnis[], verschiebung = 0): Ziel | null {
  const E = mindestPunkte(ziel)
  if (E === null) return null
  const b = ABI.blockI
  const r2 = ABI.blockII
  let EI = Math.round((E * b.max) / ABI.gesamt.max + verschiebung * 100)
  EI = Math.min(b.max, Math.max(b.zulassungMin, EI, E - r2.max))
  const EII = Math.min(r2.max, Math.max(r2.min, E - EI))
  EI = Math.max(EI, E - EII)

  const S = eingebracht.reduce((s, e) => s + gewicht(e), 0) || b.maxKurse + b.lkKurse
  const fest = eingebracht.filter((e) => !e.offen)
  const offen = eingebracht.filter((e) => e.offen)
  const Pfest = fest.reduce((s, e) => s + e.punkte * gewicht(e), 0)
  const Soffen = offen.reduce((s, e) => s + gewicht(e), 0)
  // kleinste Punktsumme, die nach dem Runden noch EI ergibt
  const Pnoetig = Math.ceil(((EI - 0.5) * S) / 40)
  const schnittOffen = Soffen ? Math.max(0, (Pnoetig - Pfest) / Soffen) : null
  const schnittPruefung = EII / (4 * r2.faktor)
  const erreichbar = (schnittOffen === null ? Pfest >= Pnoetig : schnittOffen <= 15) && schnittPruefung <= 15
  return { E, EI, EII, schnittOffen, schnittPruefung, erreichbar }
}
