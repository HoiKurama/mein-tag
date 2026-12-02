import { REGELN } from './regeln'
import type { Kontext, Regel, Vorschlag } from './typen'

/**
 * Wendet alle Regeln an, wirft ignorierte und doppelte Vorschläge raus (bei gleicher Id gewinnt der wichtigere)
 * und gibt höchstens `max` Vorschläge nach Wichtigkeit zurück.
 */
export function vorschlaege(k: Kontext, ignoriert: string[] = [], max = 3, regeln: Regel[] = REGELN): Vorschlag[] {
  const nachId = new Map<string, Vorschlag>()
  for (const regel of regeln) {
    for (const v of regel(k)) {
      if (ignoriert.includes(v.id)) continue
      const alt = nachId.get(v.id)
      if (!alt || v.prio < alt.prio) nachId.set(v.id, v)
    }
  }
  return [...nachId.values()].sort((a, b) => a.prio - b.prio).slice(0, max)
}

/** Ignorierte Ids behalten, aber nicht endlos wachsen lassen. */
export function merkeIgnoriert(alt: string[] = [], id: string, max = 60): string[] {
  return [...alt.filter((x) => x !== id), id].slice(-max)
}
