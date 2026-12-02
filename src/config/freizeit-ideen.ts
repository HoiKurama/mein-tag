// Vorschläge für freie Zeit im Schultag, je nach Länge.
// Ab Phase 3 ersetzt die Vorschlags-Engine das durch konkrete offene Hausaufgaben.

export function ideeFuerFreieZeit(minuten: number): string {
  if (minuten < 30) return 'Vokabeln wiederholen oder kurz an die frische Luft'
  if (minuten <= 60) return 'Eine Hausaufgabe erledigen oder Vokabeln lernen'
  return 'Genug Zeit für eine größere Hausaufgabe oder Lernen für die nächste Klausur'
}
