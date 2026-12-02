import type { Block } from '../../logic/zeitleiste'
import { dauerText, hhmm } from '../../logic/zeit'
import { bereichFarbe } from '../../db/hooks'
import { ideeFuerFreieZeit } from '../../config/freizeit-ideen'

// Höhe eines Blocks wächst mit seiner Dauer, damit man den Tag „sieht“.
function hoehe(b: Block): number {
  if (b.art === 'schlaf') return 64
  return Math.round(Math.min(150, Math.max(58, (b.ende - b.start) * 0.95)))
}

export function Zeitleiste({
  bloecke,
  jetztMin,
  istHeute,
  onWahl,
}: {
  bloecke: Block[]
  jetztMin: number
  istHeute: boolean
  onWahl: (b: Block) => void
}) {
  const zeilen: React.ReactNode[] = []
  let letztesEnde: number | null = null

  for (const b of bloecke) {
    // Größere Lücken ohne Eintrag als ruhige Zwischenzeile
    if (letztesEnde !== null && b.start - letztesEnde >= 30 && b.art !== 'pause') {
      zeilen.push(
        <li key={`l-${b.id}`} className="flex items-center gap-3 py-1 pl-[68px] text-sm text-tinte-2">
          {dauerText(b.start - letztesEnde)} ohne Termin
        </li>,
      )
    }
    letztesEnde = Math.max(letztesEnde ?? 0, b.ende)

    const vorbei = istHeute && b.ende <= jetztMin
    const laeuft = istHeute && b.start <= jetztMin && jetztMin < b.ende

    if (b.art === 'pause') {
      zeilen.push(
        <li key={b.id} className={`flex items-center gap-3 py-1 ${vorbei ? 'opacity-50' : ''}`}>
          <span className="zahl w-14 shrink-0 text-right text-sm text-tinte-2">{hhmm(b.start)}</span>
          <span className="text-sm text-tinte-2">Pause, {dauerText(b.ende - b.start)}</span>
        </li>,
      )
      continue
    }

    const farbe = bereichFarbe(b.bereich)
    const frei = b.art === 'frei'
    const ausfall = b.art === 'ausfall'
    const klickbar = b.art === 'unterricht' || ausfall || b.art === 'termin'
    const inhalt = (
      <>
        <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-full" style={{ background: frei || ausfall ? 'transparent' : farbe }} />
        <span className="flex items-baseline justify-between gap-2">
          <span className={`font-semibold ${ausfall ? 'text-tinte-2 line-through' : ''}`}>
            {frei ? `${b.titel}, ${dauerText(b.ende - b.start)}` : b.titel}
          </span>
          {b.stundeNr && <span className="zahl shrink-0 text-sm text-tinte-2">{b.stundeNr}.</span>}
        </span>
        {(b.ort || b.info) && (
          <span className="mt-0.5 block text-[15px] text-tinte-2">
            {[b.ort && (b.art === 'unterricht' ? `Raum ${b.ort}` : b.ort), b.info].filter(Boolean).join(', ')}
          </span>
        )}
        {frei && <span className="mt-1 block text-[15px]">{ideeFuerFreieZeit(b.ende - b.start)}</span>}
      </>
    )
    const kastenStil = `relative block w-full rounded-2xl py-2.5 pl-4 pr-3 text-left ${
      frei ? 'schraffur border border-dashed border-linie' : ausfall ? 'border border-dashed border-linie' : 'bg-flaeche'
    } ${laeuft ? 'ring-2' : ''}`

    zeilen.push(
      <li key={b.id} className={`flex gap-3 ${vorbei ? 'opacity-55' : ''}`} style={{ minHeight: hoehe(b) }}>
        <span className="w-14 shrink-0 pt-2.5 text-right">
          <span className="zahl block font-semibold leading-tight">{hhmm(b.start)}</span>
          {b.art !== 'schlaf' && <span className="zahl block text-sm leading-tight text-tinte-2">{hhmm(b.ende)}</span>}
        </span>
        <div className="relative flex-1 pb-2">
          {klickbar ? (
            <button
              type="button"
              onClick={() => onWahl(b)}
              aria-label={`${b.titel}, ${hhmm(b.start)} bis ${hhmm(b.ende)}${b.ort ? `, ${b.ort}` : ''}${b.info ? `, ${b.info}` : ''}. Tippen zum Ändern`}
              className={`${kastenStil} flex h-full cursor-pointer flex-col justify-start`}
              style={laeuft ? ({ '--tw-ring-color': farbe } as React.CSSProperties) : undefined}
            >
              {inhalt}
            </button>
          ) : (
            <div className={`${kastenStil} h-full`} style={laeuft ? ({ '--tw-ring-color': farbe } as React.CSSProperties) : undefined}>
              {inhalt}
            </div>
          )}
          {laeuft && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-2 right-0 flex items-center"
              style={{ top: `calc(${((jetztMin - b.start) / (b.ende - b.start)) * 100}% - 4px)` }}
            >
              <span className="h-2 w-2 rounded-full bg-tinte" />
              <span className="h-0.5 flex-1 bg-tinte" />
            </span>
          )}
        </div>
      </li>,
    )
  }

  return (
    <ol aria-label="Zeitleiste des Tages" className="flex flex-col">
      {zeilen}
    </ol>
  )
}
