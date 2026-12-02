// Kleine wiederverwendbare Bausteine der Oberfläche.
import { useEffect, useRef, type ReactNode } from 'react'
import { IconSchliessen } from './Icons'

export function Seite({ titel, aktion, children }: { titel: string; aktion?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[560px] px-4 pb-32 pt-[max(16px,env(safe-area-inset-top))]">
      <header className="mb-4 flex min-h-12 items-center justify-between gap-3">
        <h1 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.01em]">{titel}</h1>
        {aktion}
      </header>
      {children}
    </main>
  )
}

export function Abschnitt({ titel, aktion, children }: { titel?: string; aktion?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-7">
      {(titel || aktion) && (
        <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
          {titel && <h2 className="font-display text-lg font-semibold">{titel}</h2>}
          {aktion}
        </div>
      )}
      {children}
    </section>
  )
}

type KnopfArt = 'haupt' | 'neben' | 'leise' | 'gefahr'
const knopfStil: Record<KnopfArt, string> = {
  haupt: 'bg-tinte text-grund hover:opacity-90',
  neben: 'bg-flaeche-2 text-tinte hover:bg-linie',
  leise: 'text-tinte hover:bg-flaeche-2',
  gefahr: 'bg-gefahr text-grund hover:opacity-90',
}

export function Knopf({
  art = 'neben',
  className = '',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { art?: KnopfArt }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full px-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${knopfStil[art]} ${className}`}
      {...rest}
    />
  )
}

export function Leer({ text, knopf, onKnopf }: { text: string; knopf?: string; onKnopf?: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-linie px-5 py-7 text-center">
      <p className="mx-auto max-w-[32ch] text-tinte-2">{text}</p>
      {knopf && onKnopf && (
        <Knopf art="haupt" className="mt-4" onClick={onKnopf}>
          {knopf}
        </Knopf>
      )}
    </div>
  )
}

export function Feld({ label, hinweis, children }: { label: string; hinweis?: string; children: ReactNode }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-[15px] font-semibold">{label}</span>
      {children}
      {hinweis && <span className="mt-1 block text-sm text-tinte-2">{hinweis}</span>}
    </label>
  )
}

/** Umschalter mit wenigen Optionen, z. B. Tag-Auswahl oder Hell/Dunkel. */
export function Segmente<T extends string | number>({
  werte,
  wert,
  onWahl,
  label,
}: {
  werte: { wert: T; text: string }[]
  wert: T
  onWahl: (w: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-full bg-flaeche-2 p-1">
      {werte.map((w) => (
        <button
          key={String(w.wert)}
          type="button"
          role="radio"
          aria-checked={w.wert === wert}
          onClick={() => onWahl(w.wert)}
          className={`min-h-10 flex-1 cursor-pointer rounded-full font-semibold transition-colors ${werte.length > 4 ? 'px-1 text-[14px]' : 'px-2 text-[15px]'} ${
            w.wert === wert ? 'bg-erhaben text-tinte shadow-[0_1px_2px_rgb(0_0_0/0.12)]' : 'text-tinte-2'
          }`}
        >
          {w.text}
        </button>
      ))}
    </div>
  )
}

/** Unteres Blatt (Bottom Sheet) auf Basis von <dialog>: Escape schließt, Fokus bleibt darin. */
export function Blatt({
  offen,
  titel,
  onZu,
  children,
  fuss,
}: {
  offen: boolean
  titel: string
  onZu: () => void
  children: ReactNode
  fuss?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (offen && !d.open) d.showModal()
    if (!offen && d.open) d.close()
  }, [offen])
  return (
    <dialog
      ref={ref}
      className="sheet"
      onClose={onZu}
      onClick={(e) => {
        if (e.target === ref.current) onZu()
      }}
      aria-label={titel}
    >
      {offen && (
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between gap-2 px-4 pb-1 pt-3">
            <h2 className="font-display text-xl font-semibold">{titel}</h2>
            <Knopf art="leise" onClick={onZu} aria-label="Schließen" className="px-0">
              <IconSchliessen />
            </Knopf>
          </div>
          <div className="overflow-y-auto px-4 pb-4 pt-2">{children}</div>
          {fuss && (
            <div className="flex gap-2 border-t border-linie px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
              {fuss}
            </div>
          )}
        </div>
      )}
    </dialog>
  )
}

export function Farbpunkt({ farbe, groesse = 10 }: { farbe: string; groesse?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-full"
      style={{ width: groesse, height: groesse, background: farbe }}
    />
  )
}
