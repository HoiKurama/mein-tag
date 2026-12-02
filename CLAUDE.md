# Mein Tag

Web-App (PWA) für den Schulalltag eines Schülers in der Q1 (NRW): Schule, Training, Schlaf. Ersetzt die frühere
Kalender-App „Gezeiten“. Der Nutzer ist Schüler, kein Entwickler: Deutsch, Alltagssprache, Fachbegriffe kurz erklären.

## Wichtig
- **Öffentliches Repo** (`HoiKurama/mein-tag`, GitHub Pages). Nie persönliche Daten committen: keine echten
  Stundenpläne, Namen von Lehrkräften oder Mitschülern, Noten. Testdaten sind erfunden.
- Echte Startdaten liegen außerhalb des Repos in `../../privat-lokal/mein-tag/` und werden über
  „Backup einlesen“ in die App geladen.
- Pushen ist erlaubt (GitHub Pages ist so gewollt). Vor jedem Push `git diff --cached` auf persönliche Daten prüfen.
- Node liegt in `~/.local/node/bin` und ist evtl. nicht im PATH: Befehle mit
  `export PATH="$HOME/.local/node/bin:$PATH";` beginnen.

## Technik
Vite 8, React 19, TypeScript 7, Tailwind 4, Dexie 4 (IndexedDB), react-router 8 (HashRouter), vite-plugin-pwa, Vitest.

- Regeln und Startwerte nur in `src/config/`, Rechenlogik nur als reine Funktionen in `src/logic/` (mit Tests).
- Datenbank-Schema in `src/db/db.ts`. Bei Änderungen eine neue `version()` anlegen, nie die alte ändern.
  Backup-Format (`src/db/backup.ts`) bei Bedarf hochzählen und alte Versionen weiter einlesen können.
- Gestaltung „Hallenboden“: Farben als CSS-Variablen in `src/index.css` (Hell und Dunkel), Bereichsfarben aus
  `src/config/bereiche.ts`. Schriften: Atkinson Hyperlegible Next (Text), Bricolage Grotesque (Zahlen, Titel).
  Tap-Flächen mindestens 44 px, Uhrzeiten mit Klasse `zahl` (tabellarische Ziffern).
  Grundstile stehen in `@layer base`, sonst überschreiben sie Tailwind-Klassen.
- Im Entwicklungsmodus ist die Datenbank als `window.meinTagDb` erreichbar (für Tests im Browser).
  Zum Testen mit Beispieldaten `http://127.0.0.1:5174` statt `localhost` nehmen: eigene Datenbank.

## Prüfen vor „fertig“
`npm test`, `npm run build`, `npm run lint` (nur Warnungen erlaubt). Veröffentlichen mit `npm run veroeffentlichen` (Zweig gh-pages), Vorschau bei 375 px in Hell und Dunkel,
Konsole ohne Fehler. Vorschau-Konfiguration `mein-tag` und `mein-tag-build` in `../../.claude/launch.json`.

## Phasen
1. ✅ Grundgerüst, Navigation, Datenmodell, Ersteinrichtung, Stundenplan (A/B, Vertretung), Heute mit
   Zeitleiste, Termine, Backup, PWA/Offline, GitHub Pages.
2. ✅ Planer Tag/Woche (eigenes Ziehen per Pointer-Events statt dnd-kit, Pfeiltasten am PC), Tagesvorlagen,
   Konflikte; Hausaufgaben; Klausuren mit Lernplan-Generator; Schlafseite mit Log; Dehnroutinen mit Timer und
   Serie; Kompaktkarten und Abendroutine auf Heute. Wöchentliche Termine: einzelne Tage über `ausfall`,
   „nur diesmal verschoben“ als Einzeltermin mit `serieId`.
3. ✅ Training komplett (Gym-Pläne in Tabelle `gymPlaene` ab DB-Version 2, Workout-Modus, Verlauf, Spiele als
   Termine mit `typ: 'spiel'` und `spiel`-Feld, Saisonbilanz, Packlisten), Abi-Rechner (Regeln in
   `src/config/abi-regeln.ts`, Logik `src/logic/abi.ts`), Vorschlags-Engine (`src/logic/vorschlaege/`, neue Regel
   in `regeln.ts` anlegen und in `REGELN` eintragen), ICS-Export/-Import (`src/logic/ics.ts`).
4. Teilweise ✅ Health-Import ohne Server (`src/logic/healthImport.ts`, `features/mehr/HealthImport.tsx`): Kurzbefehl
   kopiert `mein-tag:schlaf?bett=…&auf=…` in die Zwischenablage, Knopf „Aus Health einfügen“ auf der Schlafseite.
   Zusätzlich Import-Adresse `#/import?bett=…&auf=…` (nur für Safari, Homescreen-Apps haben eigenen Speicher).
   Offen und noch nicht gewünscht: Sync, Push, Kalender-Abo. Falls später: Cloudflare Workers (vom Nutzer gewählt).
