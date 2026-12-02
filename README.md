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
Bei jedem Push auf `main` baut GitHub die App, lässt die Tests laufen und veröffentlicht sie
(`.github/workflows/pages.yml`). Einmalig muss in den Repo-Einstellungen unter **Settings → Pages → Source**
„GitHub Actions“ eingestellt sein. Den Status siehst du im Tab **Actions** des Repos.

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
Phase 1 von 4: Grundgerüst, Ersteinrichtung, Stundenplan mit A/B-Wochen und Vertretungen, Heute-Ansicht mit
Zeitleiste und Schlafrechnung, Termine, Backup, PWA. Plan für die weiteren Phasen steht in `CLAUDE.md`.
