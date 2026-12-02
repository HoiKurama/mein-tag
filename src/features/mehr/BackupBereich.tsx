import { useRef, useState } from 'react'
import { db } from '../../db/db'
import { BackupFehler, exportiere, importiere } from '../../db/backup'
import { toISO } from '../../logic/zeit'
import { Knopf } from '../../ui/bausteine'

export async function ladeBackupHerunter() {
  const backup = await exportiere(db)
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `mein-tag-backup-${toISO(new Date())}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Knopf, der eine Backup-Datei auswählt und einliest. */
export function ImportKnopf({ text = 'Backup einlesen', onFertig }: { text?: string; onFertig?: () => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null)

  async function lies(datei: File) {
    try {
      const anzahl = await importiere(db, JSON.parse(await datei.text()))
      setMeldung({ ok: true, text: `Backup eingelesen: ${anzahl} Einträge.` })
      onFertig?.()
    } catch (err) {
      const text = err instanceof BackupFehler ? err.message : err instanceof SyntaxError ? 'Die Datei ist keine lesbare JSON-Datei.' : 'Das Einlesen hat nicht geklappt.'
      setMeldung({ ok: false, text })
    }
  }

  return (
    <div>
      <input ref={ref} type="file" accept="application/json,.json" className="hidden" aria-hidden="true" tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) lies(f)
          e.target.value = ''
        }} />
      <Knopf onClick={() => ref.current?.click()}>{text}</Knopf>
      {meldung && (
        <p role="status" className={`mt-2 text-[15px] font-semibold ${meldung.ok ? '' : 'text-gefahr'}`}>{meldung.text}</p>
      )}
    </div>
  )
}
