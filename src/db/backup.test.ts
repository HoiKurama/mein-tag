import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { MeinTagDB, standardEinstellungen } from './db'
import { exportiere, importiere, loescheAlles, pruefeBackup } from './backup'
import { KURSE, VOLLEYBALL } from '../logic/testdaten'

describe('Backup', () => {
  it('exportiert und importiert verlustfrei', async () => {
    const a = new MeinTagDB('test-a')
    await a.einstellungen.put({ ...standardEinstellungen(), einrichtungFertig: true })
    await a.kurse.bulkAdd(KURSE)
    await a.termine.add(VOLLEYBALL)
    const backup = await exportiere(a)

    // Wie beim echten Übertragen: einmal durch JSON
    const text = JSON.stringify(backup)
    const b = new MeinTagDB('test-b')
    await b.kurse.add({ id: 'alt', fach: 'Alt', kuerzel: 'A', art: 'GK' })
    const anzahl = await importiere(b, JSON.parse(text))

    expect(anzahl).toBe(1 + KURSE.length + 1)
    expect(await b.kurse.toArray()).toEqual(await a.kurse.toArray())
    expect(await b.termine.get('vb')).toEqual(VOLLEYBALL)
    expect((await b.einstellungen.get('app'))?.einrichtungFertig).toBe(true)
    expect(await b.kurse.get('alt')).toBeUndefined()
  })

  it('lehnt fremde oder kaputte Dateien mit klarer Meldung ab', () => {
    expect(() => pruefeBackup({ foo: 1 })).toThrow('kein Backup von „Mein Tag“')
    expect(() => pruefeBackup({ app: 'mein-tag', version: 99, daten: {} })).toThrow('neueren Version')
    expect(() => pruefeBackup({ app: 'mein-tag', version: 1, daten: { hacker: [] } })).toThrow('Unbekannter Bereich')
    expect(() => pruefeBackup({ app: 'mein-tag', version: 1, daten: { kurse: [{ fach: 'x' }] } })).toThrow('keine gültige Kennung')
  })

  it('löscht auf Wunsch alles', async () => {
    const c = new MeinTagDB('test-c')
    await c.kurse.bulkAdd(KURSE)
    await loescheAlles(c)
    expect(await c.kurse.count()).toBe(0)
  })
})
