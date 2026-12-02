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

## Flüssige Animation (gegen Ruckeln, Dezember 2026)
- Dauerhafte Animationen nur über `transform`/`opacity` (Wolken, Segler, Punktehimmel, XP-Schimmer, Rangbalken
  als `scaleX`). `left/top/width/background-position/filter` ließen jedes Bild layouten und malen.
- Keine Animationen innerhalb eines SVG (Sonne besteht darum aus zwei SVGs).
- Nie zwei `transform`-Animationen auf einem Element (Titelbuchstaben: außen Einfliegen, innen Hüpfen).
- Unsichtbares pausiert (`.screen:not(.active)`, versteckte Dialoge, Sterne tagsüber, Sonne nachts);
  sonst kann Chrome es nicht an die GPU geben. Bei offenem Dialog steht der Hintergrund (`html.dlg-open`,
  gesetzt von `syncBackdrop()`); kein `html:has(…)`, das prüft bei jeder Klassenänderung das ganze Dokument.
- Beim Tippen: erst messen, dann schreiben (`cellCenter` vor `render`), Welle mit einem einzigen Reflow,
  Speichern gebündelt (`saveSoon`, 400 ms, beim Verlassen sofort).
- Sterne funkeln in kleinen Feld-Gruppen (6×8, `makeStars`), jede Ebene nur so groß wie ihr Feld.
  NICHT in wenige bildschirmgroße Gruppen (so war es zwischendurch, siehe Android-Punkt unten).
- Akku: Im Rätsel steht der Punktehimmel (`html[data-screen="game"]`), nach 20 s ohne Eingabe ruht der
  ganze Hintergrund samt wippender Schirme (`html.resting`, `wake()`), Konflikt-Wackeln läuft weiter.
  Gemessen: 6 statt 362 gezeichnete Bilder in 3 s. Die Uhr wacht nur auf ganzen Sekunden auf (`tickTimer`).
- Pausen-Regeln an `<html>` (`dlg-open`, `resting`) nennen die animierten Klassen einzeln, nie `*`:
  sonst rechnet jedes Umschalten den Stil aller ~770 Elemente neu (38 statt 13 ms bei CPU ÷8).
- Sieg: Feier startet ein Bild nach dem Tipp (`celebrateStart`), Abheben misst erst alle Schirme und schreibt
  dann (`liftOff`), Konfetti in Häppchen à 14 pro Bild, Partikel aus Vorlagen geklont, Hochzählen setzt Text
  nur bei neuem Wert. Wellen-Klassen räumt jedes Feld selbst weg (gemeinsamer Timer ließ `flash` hängen →
  weißes Aufblitzen bei automatischen ×).
- Android (schwache GPU, Video vom 02.12.): weiße Kachel-Flächen beim Tippen und langer Hänger beim Sieg.
  Ursache: zu viel Fläche pro Bild. 8 bildschirmgroße Stern-Gruppen (Deckkraft animiert) und der pausierte
  Punktehimmel als eigene Ebene ließen die GPU jedes Bild ~13 Bildschirme übereinanderlegen (Original 7,9).
  Jetzt: Sterne in Feld-Gruppen (6×8, Ebene nur so groß wie das Feld), Punktehimmel im Rätsel `animation: none`
  und nachts `display: none`, kein weißer Vollbild-Blitz beim Sieg, Welle wieder per filter+transform am Feld
  (ohne z-index in den Keyframes, ohne ::before-Ebene). Gemessen: 4,9 (Tag) / 5,8 (Nacht) Bildschirme pro Bild,
  Sieg 127 neue Ebenen (Original 109, vorher 175). Messen: CDP LayerTree (sichtbare Fläche, neue layerIds).
- Regel: Durchsichtige Ebenen über den ganzen Bildschirm, die sich bewegen oder deren Deckkraft animiert,
  vermeiden. Lieber viele kleine Ebenen. Pausierte Animationen behalten ihre Ebene, `animation: none` nicht.
- Weichzeichner (`backdrop-filter`) nur an sichtbaren Fenstern (`.modal.show`), beim Schließen per
  `transition: backdrop-filter 0s .3s` gehalten. Sonst lag jedes unsichtbare Fenster dauerhaft als
  bildschirmgroße Ebene bereit (Grafikspeicher im Ruhezustand 94 → 63 MB geschätzt).
- Keine Transition und Animation auf derselben Eigenschaft eines Elements (Chrome lässt sie dann nicht auf
  die GPU). `filter: brightness/saturate` zusammen mit `transform` in einer Keyframe-Regel läuft auf der GPU,
  aber kein `z-index` in Keyframes (zwingt auf den Hauptthread).
- Kein weißer Vollbild-Blitz beim Sieg: hing auf Android sichtbar nach.
- `glider-happy/-scared.webp` (320 px) absichtlich nicht verkleinert: auf 3×-Displays sonst weicher, Gewinn nur ~3 KB.
- Messen: Werkzeuge und Video-Auswertung in `tools/perf/README.md`. Ruhezustand bei CPU ÷4 (`LayoutCount`
  soll stehen), große Momente bei CPU ÷8, Grafiklast über die Fläche pro Bild (`churn.mjs`). Der Mac zeigt
  GPU-Probleme nicht: Blitze und weiße Kacheln nur auf dem Handy, dort per Bildschirmvideo prüfen.
- Grundsatz (Tobias): so optimiert wie möglich, solange sich optisch nichts oder fast nichts ändert;
  sichtbare Sparmaßnahmen nur hinter „Akku schonen“.

## Spielerwünsche
- Kein eigener Ko-fi-Hinweis im Spiel (der Kasten im Gewinn-Fenster nach 10 Flügen ist entfernt, 02.12.).
  Ko-fi nur über den Kit-Footer.
- Spieler ist empfindlich für kleinste Audio-Ruckler: Klänge sollen sauber und gleichmäßig sein.

## Offene Ideen / Macken
- Sinnvoller wäre ein größerer Vorlauf direkt im Kit (`LEAD` in `kit/audio.js`, evtl. nach `ctx.baseLatency`);
  dann kann `PAD` hier kleiner werden.
- Kit-eigene Effekte außer `click` (z. B. `toggle` in den Einstellungen) haben noch den kurzen Vorlauf.
