import { useRef, useState } from 'react'
import { PLANER } from '../../config/tagesvorlagen'
import { WOCHENTAGE_KURZ } from '../../config/stundenraster'
import { bereichFarbe } from '../../db/hooks'
import { spalten } from '../../logic/konflikte'
import { hhmm, minutenJetzt, toISO, wochentag } from '../../logic/zeit'
import type { Block } from '../../logic/zeitleiste'
import { IconSchloss } from '../../ui/Icons'

export interface PlanerTag {
  datum: Date
  bloecke: Block[]
  konflikte: Set<string>
}

interface Zug {
  block: Block
  tagIdx: number
  x: number
  y: number
  bewegt: boolean
  spaltenBreite: number
}

const raste = (m: number) => Math.round(m / PLANER.rasterMin) * PLANER.rasterMin

/**
 * Zeitraster für einen oder mehrere Tage. Flexible Termine lassen sich ziehen (Maus, Finger)
 * oder per Pfeiltasten verschieben. Feste Blöcke zeigen ein Schloss und bleiben stehen.
 */
export function PlanerRaster({
  tage,
  woche,
  onTippen,
  onLeer,
  onVerschieben,
}: {
  tage: PlanerTag[]
  woche: boolean
  onTippen: (b: Block, tag: Date) => void
  onLeer: (tag: Date, minute: number) => void
  onVerschieben: (b: Block, vonTag: Date, nachTag: Date, start: number) => void
}) {
  const px = woche ? PLANER.pxProMinWoche : PLANER.pxProMinTag
  const alle = tage.flatMap((t) => t.bloecke)
  const von = Math.min(PLANER.tagVon, ...alle.map((b) => Math.floor(b.start / 60) * 60))
  const bis = Math.max(PLANER.tagBis, ...alle.map((b) => Math.ceil(b.ende / 60) * 60))
  const hoehe = (bis - von) * px
  const stunden = Array.from({ length: (bis - von) / 60 + 1 }, (_, i) => von + i * 60)

  const zug = useRef<Zug | null>(null)
  const [geist, setGeist] = useState<{ id: string; tagIdx: number; start: number } | null>(null)
  const jetzt = new Date()
  const jetztMin = minutenJetzt(jetzt)

  function runter(e: React.PointerEvent, block: Block, tagIdx: number) {
    if (e.button !== 0) return
    const spalte = (e.currentTarget as HTMLElement).closest('[data-spalte]') as HTMLElement
    zug.current = { block, tagIdx, x: e.clientX, y: e.clientY, bewegt: false, spaltenBreite: spalte.getBoundingClientRect().width }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  function bewegen(e: React.PointerEvent) {
    const z = zug.current
    if (!z) return
    const dx = e.clientX - z.x
    const dy = e.clientY - z.y
    if (!z.bewegt && Math.hypot(dx, dy) < 6) return
    z.bewegt = true
    const dauer = z.block.ende - z.block.start
    const start = Math.min(bis - dauer, Math.max(von, raste(z.block.start + dy / px)))
    const tagIdx = Math.min(tage.length - 1, Math.max(0, z.tagIdx + Math.round(dx / z.spaltenBreite)))
    setGeist({ id: z.block.id, tagIdx, start })
  }

  function hoch() {
    const z = zug.current
    zug.current = null
    if (!z) return
    if (!z.bewegt) {
      onTippen(z.block, tage[z.tagIdx].datum)
    } else if (geist && (geist.start !== z.block.start || geist.tagIdx !== z.tagIdx)) {
      onVerschieben(z.block, tage[z.tagIdx].datum, tage[geist.tagIdx].datum, geist.start)
    }
    setGeist(null)
  }

  function taste(e: React.KeyboardEvent, block: Block, tagIdx: number) {
    const schritt = e.shiftKey ? 60 : PLANER.rasterMin
    const dauer = block.ende - block.start
    let start = block.start
    let ziel = tagIdx
    if (e.key === 'ArrowUp') start = Math.max(von, block.start - schritt)
    else if (e.key === 'ArrowDown') start = Math.min(bis - dauer, block.start + schritt)
    else if (e.key === 'ArrowLeft' && woche) ziel = Math.max(0, tagIdx - 1)
    else if (e.key === 'ArrowRight' && woche) ziel = Math.min(tage.length - 1, tagIdx + 1)
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onTippen(block, tage[tagIdx].datum)
      return
    } else return
    e.preventDefault()
    if (start !== block.start || ziel !== tagIdx) onVerschieben(block, tage[tagIdx].datum, tage[ziel].datum, start)
  }

  return (
    <div className="overflow-hidden rounded-2xl bg-flaeche">
      {woche && (
        <div className="flex border-b border-linie pl-9">
          {tage.map((t) => {
            const heute = toISO(t.datum) === toISO(jetzt)
            return (
              <div key={toISO(t.datum)} className="flex-1 py-1.5 text-center">
                <span className={`block text-[13px] ${heute ? 'font-semibold' : 'text-tinte-2'}`}>{WOCHENTAGE_KURZ[wochentag(t.datum) - 1]}</span>
                <span className={`zahl mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[14px] font-semibold ${heute ? 'bg-tinte text-grund' : ''}`}>
                  {t.datum.getDate()}
                </span>
              </div>
            )
          })}
        </div>
      )}
      <div className="relative flex" style={{ height: hoehe }}>
        {/* Stundenleiste */}
        <div className="relative w-9 shrink-0" aria-hidden="true">
          {stunden.map((s) => (
            <span key={s} className={`zahl absolute right-1.5 text-[11px] text-tinte-2 ${s === von ? 'translate-y-0.5' : '-translate-y-1/2'}`} style={{ top: (s - von) * px }}>
              {s < bis ? String(s / 60).padStart(2, '0') : ''}
            </span>
          ))}
        </div>

        {tage.map((t, tagIdx) => {
          const iso = toISO(t.datum)
          const istHeute = iso === toISO(jetzt)
          const lagen = spalten(t.bloecke)
          return (
            <div
              key={iso}
              data-spalte
              className="relative flex-1 border-l border-linie"
              style={{
                backgroundImage: `repeating-linear-gradient(to bottom, var(--linie) 0 1px, transparent 1px ${60 * px}px)`,
                backgroundPosition: `0 ${(von % 60) * px}px`,
              }}
              onClick={(e) => {
                if (e.target !== e.currentTarget) return
                const y = e.nativeEvent.offsetY
                onLeer(t.datum, Math.floor((von + y / px) / 30) * 30)
              }}
            >
              {t.bloecke.map((b) => {
                const lage = lagen.get(b.id) ?? { spalte: 0, von: 1 }
                const beweglich = b.art === 'termin' && !b.fest
                const aktiv = geist?.id === b.id
                const start = aktiv ? geist.start : b.start
                const versatz = aktiv ? geist.tagIdx - tagIdx : 0
                const konflikt = t.konflikte.has(b.id)
                const farbe = bereichFarbe(b.bereich)
                const h = Math.max((b.ende - b.start) * px, woche ? 18 : 26)
                const zeit = `${hhmm(start)}–${hhmm(start + b.ende - b.start)}`
                return (
                  <div
                    key={b.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${b.titel}, ${zeit}${b.fest ? ', fest' : ', verschiebbar mit Pfeiltasten'}${konflikt ? ', Überschneidung' : ''}`}
                    onPointerDown={(e) => (beweglich ? runter(e, b, tagIdx) : undefined)}
                    onPointerMove={beweglich ? bewegen : undefined}
                    onPointerUp={beweglich ? hoch : undefined}
                    onPointerCancel={() => { zug.current = null; setGeist(null) }}
                    onClick={beweglich ? undefined : () => onTippen(b, t.datum)}
                    onKeyDown={(e) => (beweglich ? taste(e, b, tagIdx) : (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onTippen(b, t.datum)))}
                    className={`absolute overflow-hidden rounded-lg text-left leading-tight select-none ${beweglich ? 'cursor-grab touch-none active:cursor-grabbing' : 'cursor-pointer'} ${aktiv ? 'z-20 shadow-lg ring-2 ring-tinte' : 'z-10'}`}
                    style={{
                      top: (start - von) * px + 1,
                      height: h - 2,
                      left: `calc(${(lage.spalte / lage.von) * 100}% + ${versatz * 100}% + 2px)`,
                      width: `calc(${100 / lage.von}% - 4px)`,
                      background: `color-mix(in srgb, ${farbe} ${b.fest ? 16 : 26}%, var(--flaeche))`,
                      borderLeft: `3px solid ${farbe}`,
                      outline: konflikt ? '2px solid var(--gefahr)' : undefined,
                      outlineOffset: -1,
                    }}
                  >
                    <span className={`block truncate font-semibold ${woche ? 'px-1 pt-0.5 text-[11px]' : 'px-2 pt-1 text-[14px]'}`}>
                      {woche ? (b.kurz ?? b.titel) : b.titel}
                      {!woche && b.fest && <span aria-hidden="true" className="ml-1 inline-block align-[-1px] text-tinte-2"><IconSchloss /></span>}
                    </span>
                    {!woche && h > 40 && (
                      <span className="zahl block truncate px-2 text-[12.5px] text-tinte-2">
                        {zeit}
                        {b.ort ? `, ${b.ort}` : ''}
                      </span>
                    )}
                    {!woche && konflikt && h > 58 && <span className="block px-2 text-[12px] font-semibold text-gefahr">Überschneidung</span>}
                  </div>
                )
              })}
              {istHeute && jetztMin >= von && jetztMin <= bis && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-30 flex items-center" style={{ top: (jetztMin - von) * px - 4 }}>
                  <span className="h-2 w-2 rounded-full bg-gefahr" />
                  <span className="h-0.5 flex-1 bg-gefahr" />
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
