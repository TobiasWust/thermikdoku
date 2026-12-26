# Leistungs-Messungen (aus der Ruckel-Analyse, Dezember 2026)

Werkzeuge, mit denen Thermikdoku auf Android flüssig wurde. Sie laufen mit dem Chrome des Macs über
`playwright-core` aus der Games Factory (`/Users/wust/Documents/dev/vibecode/games-factory/node_modules`)
und emulieren ein Android-Handy (393×873, DPR 2,75). Spiel vorher lokal ausliefern, z.B.
`python3 -m http.server 8765`. Die Erkenntnisse selbst stehen in `NOTES.md` („Flüssige Animation“).

| Skript | Misst | Wofür |
|---|---|---|
| `perf-audit.mjs <url> [vorher.js]` | 4 s Ruhezustand bei CPU ÷4: Layouts, Stil, Hauptthread, Bilder > 25 ms; Animationen, die nicht auf die GPU dürfen (mit Grund) | Allgemein für jedes Spiel. `vorher.js` klickt z.B. „Spielen“ |
| `churn.mjs <url> [tag] [zeit]` | **Fläche pro Bild** (alle sichtbaren Ebenen in Bildschirmen) und **neue Ebenen** je × setzen, Schirm setzen, Tipp-Knopf, Sieg | Der entscheidende Wert für Android-GPUs: weiße Kachel-Flächen und Hänger kamen von zu viel Fläche |
| `winperf.mjs [port] [stufe] [cpu]` | Sieg Bild für Bild: Hänger mit Zeitpunkt, lange Aufgaben mit Aufschlüsselung, Animationen nicht auf der GPU | Große Momente; mit `cpu` = 8 messen, bei 4 sah es harmlos aus |
| `tilemem.mjs <url> [tag] [zeit]` | Echter Kachel-Speicher (`cc/tile_memory` aus Chromes Memory-Dump) | Grafikspeicher statt Schätzung |
| `biglayers.mjs [port]` | Große Ebenen mit Element und Grund (`compositingReasons`) | Findet z.B. unsichtbare Dialoge mit `backdrop-filter` |
| `dlgcost.mjs [port]` | Kosten fürs Umschalten von `dlg-open`/`resting` an `<html>` bei CPU ÷8 | Pausen-Regeln mit `*` sind teuer |
| `rest.mjs [port] [zeit]` | Gezeichnete Bilder und Timer vor/nach 20 s ohne Eingabe | Ruhezustand wirkt? |
| `party.mjs [port] [gelöst] [cpu] [tag]` | Sieg mit Truhen-Party: Hänger je Sekunde, Ebenen je Phase, **Audio-Last** (Bausteine je Sekunde, gleichzeitig klingende Quellen, Pegel) und Ton als WAV | Große Momente mit viel Klang; kratziger Ton kommt von zu vielen Quellen, nicht vom Pegel |
| `quads.mjs <port> <tag>` | Was wirklich gezeichnet wird: Quads und Fläche je Bild in Truhe und Enthüllung | Prüft, ob Verdecktes wegfällt (deckender Grund) |

`churn`, `winperf`, `rest`, `biglayers`, `party` und `quads` kennen die Abläufe von Thermikdoku (`#debug`, `window.thermikDebug`,
`[data-diff]`); für andere Spiele die Klicks anpassen.

## In der echten App-Umgebung messen (Android-WebView)

Chrome auf dem Handy ist kein Ersatz für die App: Die WebView hat nur einen Grafik-Thread (`Chrome_InProcGpuThread`) und
zeichnet im Takt der Android-Oberfläche. Was in Chrome glatt läuft, kann in der App jedes zweite Bild kosten.

So ging es am 26.12.2026: Android-Projekt der Werft (`werft/data/apps/dev.wust.thermikdoku/android`) samt den
Capacitor-Paketen in einen Arbeitsordner kopieren, `applicationId` um `.labor` ergänzen (installiert sich neben der
echten App), in `assets/capacitor.config.json` `webContentsDebuggingEnabled: true` und
`server: { url: "http://localhost:8781", cleartext: true }` setzen, `android:usesCleartextTraffic="true"` ins Manifest,
`./gradlew assembleDebug`, mit `adb install` aufspielen. Dann `adb reverse tcp:8781 tcp:8781` (Spiel vom Mac) und
`adb forward tcp:9223 localabstract:webview_devtools_remote_<pid>` (Messzugang wie bei Chrome, `http://127.0.0.1:9223/json`).

Worauf achten: `Tracing` mit `benchmark,cc,viz,gpu,toplevel,devtools.timeline`; `PipelineReporter` zeigt verworfene
Bilder, `RasterTask` je Ebene zeigt, was immer wieder neu gezeichnet wird, `LayerTree` (`paintCount`) nennt das Element.
`WaitSyncToken` im `RenderThread` heißt: Das Bild wartet auf neu zu zeichnende Ebenen. Mehrere Läufe machen und Pausen
lassen: Ein warmes Handy drosselt, der zweite Lauf in Folge ist merklich schlechter.

Die Skripte dazu liegen in `tools/perf/handy/` (Messzugang über `PORT=9223`): `serve.mjs <spielordner> 8781` liefert das
Spiel aus, `party.mjs <name>` löst das Rätsel und zeichnet beide Truhen-Partys auf, `zeige.mjs <szene> <name>` spielt eine
Showcase-Szene eines beliebigen Karakuri-Spiels ab, `kurz.mjs <trace> <von> <bis>` zählt gezeigte und verworfene Bilder,
`raster.mjs` und `ebenen.mjs` nennen, was immer wieder neu gezeichnet wird. `sieg.mjs <name>` misst die ersten Sekunden nach
dem letzten Zug. Am Rechner (`PORT=9333`): `ruheraster.mjs <tag|nacht> <start|spiel>` für das ruhende Spiel und
`alle.mjs <spielordner>...` für den Startbildschirm beliebiger Spiele (Raster-Aufträge, Grafik-Durchgänge, verdächtiges CSS).
Port 8781 am Mac nicht nebenbei belegen, wenn gerade eine Test-App über `adb reverse` misst: Sie lädt von dort ihr Spiel.

## Bildschirmvideo vom Handy auswerten

Am aussagekräftigsten ist ein Bildschirmvideo vom Android-Handy (Blitze und Kachel-Fehler gibt es nur dort):

```bash
# Übersicht: 2 Bilder pro Sekunde als Kontaktbogen
ffmpeg -i video.mp4 -vf "fps=2,scale=216:-1,tile=11x4" -frames:v 1 sheet.png
# Jedes Bild um einen Moment herum (hier 2,6–3,5 s)
ffmpeg -ss 2.6 -t 0.9 -i video.mp4 -vf "scale=270:-1,tile=11x4" -frames:v 1 moment.png
# Hänger: Abstände zwischen den Bildern (> 40 ms auffällig)
ffprobe -v error -select_streams v -show_entries frame=pts_time -of csv=p=0 video.mp4
# Helle Blitze im Brett-Bereich finden (Helligkeit je Bild)
ffmpeg -i video.mp4 -vf "crop=900:900:90:600,signalstats,metadata=print:key=lavfi.signalstats.YAVG" -f null -
```

Rechteckige weiße Flächen, in denen nur einzelne Figuren stehen bleiben, sind **nicht fertig gerasterte Kacheln**
(Android zeigt die Grundfarbe der Ebene). Ursache war zu viel Grafiklast, nicht der Spielcode.
