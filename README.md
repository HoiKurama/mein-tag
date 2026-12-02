# Mein Tag

Persönliches Alltags-Dashboard für die Oberstufe: Stundenplan, Tagesablauf, Training und Schlaf an einem Ort.
Läuft als Web-App (PWA) auf dem Handy, lässt sich auf den Homescreen legen und funktioniert offline.

**Deine Daten bleiben auf deinem Gerät** (im Browser-Speicher IndexedDB). Im Code und auf GitHub stehen keine
persönlichen Daten. Zum Sichern oder Übertragen gibt es unter „Mehr → Backup“ eine JSON-Datei.

App online: https://hoikurama.github.io/mein-tag/

## Auf dem iPhone installieren
1. Die Adresse oben in **Safari** öffnen.
2. Unten auf das Teilen-Symbol tippen (Quadrat mit Pfeil nach oben).
3. „Zum Home-Bildschirm“ wählen, dann „Hinzufügen“.

Jedes Gerät hat seinen eigenen Speicher. Daten vom Mac aufs iPhone bringst du so: am Mac „Backup speichern“,
Datei per AirDrop aufs iPhone, dort „Backup einlesen“.

## Schlaf aus Apple Health (z. B. Amazfit über Zepp)
Ein iPhone-Kurzbefehl kopiert die letzte Nacht als Text in die Zwischenablage, in der App tippst du auf
„Aus Health einfügen“. Die genaue Anleitung steht in der App unter Mehr → Schlaf → „Mit Apple Health verbinden“.
Die Daten verlassen das iPhone nicht.

## Am Mac starten (zum Entwickeln)
Node.js liegt in `~/.local/node` (ohne Admin installiert). Einmalig im Terminal-Tab:

```bash
echo 'export PATH="$HOME/.local/node/bin:$PATH"' >> ~/.zprofile
```

Danach in einem neuen Terminal-Fenster:

```bash
cd pfad/zu/mein-tag   # den Projektordner
npm install
npm run dev
```

Die App läuft dann unter http://localhost:5173.

| Befehl | Was er tut |
|---|---|
| `npm run dev` | Entwicklungs-Server mit sofortiger Aktualisierung |
| `npm test` | alle Unit-Tests (Vitest) |
| `npm run build` | fertige Version nach `dist/` bauen |
| `npm run lint` | Code auf typische Fehler prüfen |

## Hosting (GitHub Pages, kostenlos)
Veröffentlichen mit einem Befehl:

```bash
npm run veroeffentlichen
```

Das Skript (`scripts/veroeffentlichen.sh`) lässt die Tests laufen, baut die App und lädt sie in den Zweig
`gh-pages` hoch. GitHub Pages zeigt diesen Zweig an (Settings → Pages → „Deploy from a branch“, `gh-pages`).

Automatisch bei jedem Push ginge es mit GitHub Actions. Dafür braucht `gh` einmalig die Berechtigung
„workflow“ (`gh auth refresh -h github.com -s workflow` im Terminal-Tab). Eine fertige Vorlage liegt lokal in
`_archiv-vorlage/pages-workflow.yml`.

Alternative ohne öffentliches Repo: Netlify oder Vercel (kostenloses Konto, Repo verbinden, Build-Befehl
`npm run build`, Ordner `dist`, dann in `vite.config.ts` `base` auf `'/'` stellen).

## Aufbau
```
src/config/    Regeln und Startwerte: Stundenraster, Bereichsfarben, Fächer, Sportvorlagen
src/logic/     reine Rechenfunktionen mit Tests: Zeitleiste, A/B-Woche, Schlafrechner, Stundenplan
src/db/        Datenmodell (Dexie/IndexedDB), Backup-Export und -Import
src/features/  Seiten: heute, planer, schule, training, mehr, einrichtung
src/ui/        gemeinsame Bausteine (Knöpfe, Blätter, Navigation, Symbole)
```

## Stand
Phase 3 von 4 plus Health-Import aus Phase 4: Stundenplan mit A/B-Wochen und Vertretungen, Heute mit Zeitleiste, Vorschlägen, Kompaktkarten und
Abendroutine, Planer (Tag/Woche, Verschieben, Vorlagen, Überschneidungen), Hausaufgaben, Klausuren mit
Lernplan-Generator, Abi-Rechner (NRW), Schlaf-Log, Dehnroutinen, Gym-Workout-Modus mit Verlauf, Spiele mit
Saisonbilanz und Packlisten, Kalender-Export/-Import (.ics), Backup, PWA.
