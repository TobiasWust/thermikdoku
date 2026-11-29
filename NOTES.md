# Thermikdoku – Notizen

Kawaii-Logikrätsel (Star-Battle-Prinzip) mit Gleitschirmen: ein Schirm pro Reihe, Spalte und Farbzone, Schirme berühren sich nicht.

## Stand
- Live unter thermikdoku.de, im Play Store als `dev.wust.thermikdoku`. Alle 20 Kit-Sprachen.
- Rätsel werden im Worker erzeugt (`js/puzzle.js`), eindeutig und ohne Raten lösbar, bewertet nach Denkschritten.
- Modi: vier Stufen (5×5 bis 10×10), Zeitflug (5 Minuten), Expedition (11×11, 12×12), Extras (Ohne Tipps, Wolkenflug, Gegenwind).
- Stufen, Modi und Extras werden über Pilotenränge freigeschaltet.
- Himmel folgt der echten Uhrzeit (Morgenrot, Tag, Abendrot, Nacht).
- Steuerung: Tippen setzt/entfernt ×, Doppeltippen setzt Schirm, Wischen setzt viele ×.
- Einstellung „Automatische ×“ (`autoX`) zeigt blockierte Felder.
- Farbenblind-Modus: Zonen bekommen Symbole.
- Play-Store-Bewertung: `Kit.review.moment('level-won')` in `showWin`, ca. 1,8 s nach dem Punktezählen,
  nur wenn der Gewinn-Dialog noch offen ist. Zeitflug-Ende zählt nur mit mindestens 1 Stern (ab 3 Rätseln).

## Audio (js/audio.js)
- Alles live über `Kit.audio`, eigener Song in D-Dur/lydisch, 80 bpm (Abschnitte `menu`/`play`).
- Jeder Effekt läuft über die Helfer `fx`/`play` mit 25 ms Vorlauf (`PAD`). Grund: Das Kit plant nur
  12 ms voraus, Handys rechnen Audio in größeren Blöcken → Anfang abgeschnitten, Ton rutscht, „ruckelig“.
  Neue Effekte immer über diese Helfer bauen, nie direkt `Kit.audio.fx/play`.
- Klangfolgen (Zähl-Ticks `ticks(times)`, Sterne `stars(n, first, gap)`) werden vorab auf der Audio-Uhr
  geplant statt per rAF/`setTimeout` einzeln ausgelöst; die Optik läuft weiter über Timer.
- `click` ist eine Funktion (wegen Vorlauf), ersetzt auch den Klick in den Kit-Dialogen.
- Frühere Runde: höchstens 32 Effekt-Stimmen, gemeinsamer Hall (steckt inzwischen im Kit).

## Spielerwünsche
- Spieler ist empfindlich für kleinste Audio-Ruckler: Klänge sollen sauber und gleichmäßig sein.

## Offene Ideen / Macken
- Sinnvoller wäre ein größerer Vorlauf direkt im Kit (`LEAD` in `kit/audio.js`, evtl. nach `ctx.baseLatency`);
  dann kann `PAD` hier kleiner werden.
- Kit-eigene Effekte außer `click` (z. B. `toggle` in den Einstellungen) haben noch den kurzen Vorlauf.
