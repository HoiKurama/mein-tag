import type { StundenplanEintrag, Woche } from '../db/types'

/**
 * Neue Belegung eines Platzes (Wochentag + Stunde) im Stundenplan.
 * Gibt die Einträge zurück, die danach an diesem Platz stehen sollen.
 * Wird eine Stunde nur für die A-Woche geändert, bleibt die bisherige Belegung für die B-Woche erhalten.
 */
export function belegePlatz(
  vorher: StundenplanEintrag[],
  platz: { wochentag: number; stundeNr: number },
  gilt: 'alle' | Woche,
  neu: { kursId: string; raum?: string } | null,
  id: () => string,
): StundenplanEintrag[] {
  const amPlatz = vorher.filter((e) => e.wochentag === platz.wochentag && e.stundeNr === platz.stundeNr)
  const bleibt: StundenplanEintrag[] = []
  if (gilt !== 'alle') {
    const andere: Woche = gilt === 'A' ? 'B' : 'A'
    for (const e of amPlatz) {
      if (e.woche === andere) bleibt.push(e)
      if (e.woche === 'alle') bleibt.push({ ...e, woche: andere })
    }
  }
  if (neu) {
    bleibt.push({ id: id(), ...platz, kursId: neu.kursId, raum: neu.raum || undefined, woche: gilt })
  }
  return bleibt
}

/** Eintrag, der in einer bestimmten Woche an einem Platz gilt. */
export function eintragAm(
  plan: StundenplanEintrag[],
  wochentag: number,
  stundeNr: number,
  woche: Woche | null,
): StundenplanEintrag | undefined {
  return plan.find(
    (e) => e.wochentag === wochentag && e.stundeNr === stundeNr && (e.woche === 'alle' || woche === null || e.woche === woche),
  )
}
