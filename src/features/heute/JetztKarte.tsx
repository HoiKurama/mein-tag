import type { Block } from '../../logic/zeitleiste'
import { dauerText, hhmm } from '../../logic/zeit'
import { bereichFarbe } from '../../db/hooks'

/** "3–4" → "3.–4. Stunde" */
export function stundeText(nr: string): string {
  return `${nr.replace('–', '.–')}. Stunde`
}

function Ort({ b }: { b: Block }) {
  const teile = [b.ort && `Raum ${b.ort}`, b.stundeNr && stundeText(b.stundeNr), b.info].filter(Boolean) as string[]
  if (!teile.length) return null
  return (
    <p className="text-[15px] text-tinte-2">
      {teile.map((t, i) => (
        <span key={t} className="whitespace-nowrap">
          {t}
          {i < teile.length - 1 ? ', ' : ''}
        </span>
      ))}
    </p>
  )
}

export function JetztKarte({
  jetzt,
  naechstes,
  jetztMin,
  bettText,
}: {
  jetzt?: Block
  naechstes?: Block
  jetztMin: number
  bettText: string
}) {
  const haupt = jetzt ?? naechstes
  const farbe = bereichFarbe(haupt?.bereich ?? null)

  if (!haupt) {
    return (
      <section aria-label="Jetzt" className="mb-7 rounded-[22px] bg-flaeche p-5">
        <p className="font-display text-xl font-semibold">Für heute ist nichts mehr geplant.</p>
        <p className="mt-1 text-tinte-2">
          Ins Bett spätestens <span className="zahl font-semibold text-tinte">{bettText}</span>
        </p>
      </section>
    )
  }

  if (jetzt?.art === 'schlaf') {
    return (
      <section aria-label="Jetzt" className="relative mb-7 overflow-hidden rounded-[22px] p-5 pl-6" style={{ background: `color-mix(in srgb, ${farbe} 16%, var(--flaeche))` }}>
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ background: farbe }} />
        <p className="text-[15px] font-semibold" style={{ color: farbe }}>Jetzt</p>
        <p className="font-display text-[26px] font-semibold leading-tight">Zeit fürs Bett</p>
        <p className="mt-1 text-[15px] text-tinte-2">
          Schlafenszeit war um <span className="zahl font-semibold text-tinte">{hhmm(jetzt.start)}</span>. {jetzt.info}.
        </p>
      </section>
    )
  }

  const rest = jetzt ? jetzt.ende - jetztMin : haupt.start - jetztMin
  const anteil = jetzt ? Math.min(1, Math.max(0, (jetztMin - jetzt.start) / (jetzt.ende - jetzt.start))) : 0
  const freieZeit = jetzt && (jetzt.art === 'frei' || jetzt.art === 'pause')

  return (
    <section
      aria-label={jetzt ? 'Jetzt' : 'Als Nächstes'}
      className="relative mb-7 overflow-hidden rounded-[22px] p-5 pl-6"
      style={{
        background: freieZeit ? 'var(--flaeche)' : `color-mix(in srgb, ${farbe} 13%, var(--flaeche))`,
      }}
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ background: farbe }} />
      <p className="text-[15px] font-semibold" style={{ color: farbe }}>
        {jetzt ? 'Jetzt' : 'Als Nächstes'}
      </p>
      <p className="font-display text-[26px] font-semibold leading-tight">{haupt.titel}</p>
      <Ort b={haupt} />
      <p className="mt-3 flex items-baseline gap-2">
        <span className="zahl text-[34px] font-semibold leading-none">{dauerText(rest)}</span>
        <span className="text-[15px] text-tinte-2">
          {jetzt ? `noch, bis ${hhmm(jetzt.ende)}` : `bis ${hhmm(haupt.start)}`}
        </span>
      </p>

      {jetzt && (
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-flaeche-2"
          role="progressbar"
          aria-label="Fortschritt"
          aria-valuenow={Math.round(anteil * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full" style={{ width: `${anteil * 100}%`, background: farbe }} />
        </div>
      )}

      {jetzt && naechstes && (
        <p className="mt-4 border-t border-linie pt-3 text-[15px]">
          <span className="text-tinte-2">Danach </span>
          <span className="zahl font-semibold">{hhmm(naechstes.start)}</span> {naechstes.titel}
          {naechstes.ort && <span className="text-tinte-2">, Raum {naechstes.ort}</span>}
        </p>
      )}
    </section>
  )
}
