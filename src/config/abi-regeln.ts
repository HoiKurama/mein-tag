// Abiturregeln NRW für die Gesamtqualifikation.
// Quelle: Verordnung über den Bildungsgang und die Abiturprüfung in der gymnasialen Oberstufe (APO-GOSt NRW),
// Fassung ab 01.08.2025, insbesondere §§ 28–29 (Block I), §§ 36–40 (Block II) und Anlage 12 (Notentabelle).
// Die App rechnet nur zur Orientierung. Verbindlich sind die Laufbahnberatung und LuPO der Schule.

export const HALBJAHRE = ['Q1.1', 'Q1.2', 'Q2.1', 'Q2.2'] as const
export type Halbjahr = (typeof HALBJAHRE)[number]

export const ABI = {
  quelle: 'APO-GOSt NRW, Fassung 01.08.2025',

  blockI: {
    minKurse: 35, // einzubringende Halbjahresergebnisse
    maxKurse: 40,
    lkKurse: 8, // alle 4 Halbjahre beider Leistungskurse
    faktorLK: 2, // LK zählen doppelt
    faktorGK: 1,
    abiFachKurse: 4, // 3. und 4. Abiturfach bringen je 4 Halbjahre ein
    max: 600,
    zulassungMin: 200,
    defizitUnter: 5, // unter 5 Punkten = Defizit
    // höchstens erlaubte Defizite je nach Anzahl eingebrachter Kurse
    maxDefizite: (anzahl: number) => (anzahl <= 37 ? 7 : 8),
    maxDefiziteLK: 3,
  },

  blockII: {
    faktor: 5, // jede der vier Prüfungen fünffach
    faktorMitBLL: 4, // mit besonderer Lernleistung: alles vierfach
    max: 300,
    min: 100,
    // in mindestens zwei Prüfungsfächern, darunter ein LK, je mindestens 5 Punkte (fünffach = 25)
    mindestFachPunkte: 5,
    mindestFaecher: 2,
    // schriftlich und mündlich im selben Fach: Verhältnis 2 : 1
    gewichtSchriftlich: 2,
    gewichtMuendlich: 1,
  },

  // Note aus Gesamtpunktzahl E (max. 900): N = (1020 − E) / 180, auf eine Nachkommastelle abgeschnitten
  gesamt: {
    max: 900,
    bestanden: 300,
    einsNull: 823,
  },
}
