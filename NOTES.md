# Thermikdoku – Notizen

Kawaii-Logikrätsel (Star-Battle-Prinzip) mit Gleitschirmen: ein Schirm pro Reihe, Spalte und Farbzone, Schirme berühren sich nicht.

## Stand
- Live unter thermikdoku.de, im Play Store als `dev.wust.thermikdoku`. Alle 20 Kit-Sprachen.
- Rätsel werden im Worker erzeugt (`js/puzzle.js`), eindeutig und ohne Raten lösbar, bewertet nach Denkschritten.
- Modi: vier Stufen (5×5 bis 10×10), Zeitflug (5 Minuten), Expedition (11×11, 12×12), Extras (Ohne Tipps, Wolkenflug, Gegenwind).
- Stufen, Modi und Extras werden über Pilotenränge freigeschaltet.
- Himmel folgt der echten Uhrzeit (Morgenrot, Tag, Abendrot, Nacht).
- Steuerung: Tippen setzt/entfernt ×, Doppeltippen setzt Schirm, Wischen setzt viele ×.
- Einstellung „Automatische ×“ (`autoX`) zeigt blockierte Felder als Punkt (`.adot`, eigenes Kind-Element).
  Nicht wieder auf `::after` legen: das nutzen Welle (`.flash`) und Tipps, der Punkt rutschte sonst ~1,2 s in die Ecke.
- Farbenblind-Modus: Zonen bekommen Symbole.
- Play-Store-Bewertung: `Kit.review.moment('level-won')` in `showWin`, ca. 1,8 s nach dem Punktezählen,
  nur wenn der Gewinn-Dialog noch offen ist. Zeitflug-Ende zählt nur mit mindestens 1 Stern (siehe unten).

## Musterkarten (js/puzzle.js, Dezember 2026)
- Spielerwunsch: gelegentlich Zonen als Muster (Spirale, lange Streifen, Treppe, Zielscheibe), damit man sich
  über das Erkennen freut. Muster nur in den Farbzonen; das Spiel sagt nichts dazu (ausdrücklich gewollt).
- `generatePatternPuzzle`: erst Lösung (`randomPlacement`), dann Weg (Spirale, Schlange, Diagonal-Zickzack)
  bzw. Ringe zwischen den Schirmen zerschneiden → jede Zone hat genau einen Schirm. Danach höchstens 10 %
  Felder verschieben, bis eindeutig; beste von vielen Versuchen (wenigste Abweichungen), dann drehen/spiegeln.
- `generateForDifficulty`: mit `PATTERN_CHANCE` (0,22) zuerst Muster; passt die Stufe nicht → normales Rätsel.
  Eigener Zufall (`seed ^ 0x5a17e`), damit Seeds ohne Muster gleich bleiben. Showcase nutzt `{ pattern: false }`.
- Ergebnis: Leicht/Mittel ~20 %, Schwer ~9 %, Experte ~2 %, Expedition nie (wird kaum eindeutig, kostet Zeit).
  Muster-Rätsel sind meist Technik 3 und selten schwer. Treppe gelingt am seltensten (Zickzack zerfällt oft).
- Idee: Farben entlang des Musters als Verlauf (Regenbogen-Spirale) statt zufällig – noch nicht gemacht.

## Erster Flug (js/tutorial.js, Dezember 2026)
- Allererster Start (`store.tut.started` falsch, kein Spielstand): statt Zufallsrätsel das feste 5×5 `TUTORIAL_PUZZLE`
  (eindeutig, Löser braucht nur single.* und zoneInLine). Zone 0 = nur Feld oben links. Läuft nach der Anleitung.
- Coach-Marks mit Ring (`.coach-ring`, eigenes Kind-Element, weil ::before/::after belegt sind) und Blase `#coach`:
  1 Schirm auf Feld 0, 2 × auf 1/5/6, 3 Reihe 0 (2–4) wischen, 4 „Jetzt du!“ am Tipp-Knopf (endet mit nächstem Zug,
  Tipp auf die Blase oder nach 9 s). Schritte richten sich nach dem Brett, Erledigtes wird übersprungen.
- 25 s ohne Eingabe im Ersten Flug: Tipp-Knopf pulsiert einmal (`.nudge`, nur Symbol + Schimmer, nicht der Knopf).
- In den ersten 5 Rätseln: dreimal leer↔× im selben Feld binnen 3 s → Toast `toast.doubleTapHint` (1× pro Rätsel).
- GoatCounter, je Gerät einmal: `tutorial/thermikdoku/<kanal>/start`, `step-1` … `step-4` (= Schritt erledigt), `first-win`.
  Gemerkt in `store.tut.sent`; `tut` übersteht „Fortschritt löschen“ (Erster Flug kommt nicht noch einmal).
- Bestehende Spielstände bekommen den Ersten Flug nie („Neues Rätsel“ darin gibt ein Zufallsrätsel).

## Bewertung und Siegzählung
- `Kit.review.moment` nur, wenn insgesamt ≥ 3 Rätsel gelöst sind und der Gewinn-Dialog noch steht; dazu
  `review: { wins: 1 }` → gefragt wird beim dritten gelösten Rätsel, nie nach dem Ersten Flug.
- Sonst `Kit.stats.win()`: Früher fiel der Sieg (`win/…`, „Level geschafft“) weg, wenn jemand innerhalb von ~3,4 s
  auf „Weiter“ tippte, weil nur `moment()` zählt. Daher die auffällig wenigen gezählten Siege.
- `win/…` meldet nur Schwellen 1, 3, 5, 10 …: zwei Siege erscheinen also nur als „1 Level geschafft“.

## Audio (js/audio.js)
- Alles live über `Kit.audio`, eigener Song in D-Dur/lydisch, 80 bpm (Abschnitte `menu`/`play`).
- Jeder Effekt läuft über die Helfer `fx`/`play` mit 25 ms Vorlauf (`PAD`). Grund: Das Kit plant nur
  12 ms voraus, Handys rechnen Audio in größeren Blöcken → Anfang abgeschnitten, Ton rutscht, „ruckelig“.
  Neue Effekte immer über diese Helfer bauen, nie direkt `Kit.audio.fx/play`.
- Klangfolgen (Zähl-Ticks `ticks(times)`, Sterne `stars(n, first, gap)`) werden vorab auf der Audio-Uhr
  geplant statt per rAF/`setTimeout` einzeln ausgelöst; die Optik läuft weiter über Timer.
- `click` ist eine Funktion (wegen Vorlauf), ersetzt auch den Klick in den Kit-Dialogen.
- Frühere Runde: höchstens 32 Effekt-Stimmen, gemeinsamer Hall (steckt inzwischen im Kit).

## Flüssige Animation und Akku (Dezember 2026)
- Dauer-Animationen nur `transform`/`opacity`; keine Animation in SVG-Kindern (Sonne = zwei SVGs); nie zwei
  `transform`-Animationen an einem Element; keine Transition und Animation auf derselben Eigenschaft.
- Unsichtbares pausiert (`.screen:not(.active)`, Dialoge, Sterne tagsüber). Offener Dialog: `html.dlg-open`
  (`syncBackdrop()`), kein `html:has`. Pausen-Regeln nennen animierte Klassen einzeln, nie `*` (38 statt 13 ms).
- Tippen: erst messen, dann schreiben (`cellCenter` vor `render`), Welle mit einem Reflow, Speichern gebündelt (`saveSoon`).
- Ruhe: im Rätsel steht der Punktehimmel (`html[data-screen="game"]`), nach 20 s ohne Eingabe `html.resting`
  (`wake()`), Uhr wacht nur auf ganzen Sekunden auf. 6 statt 362 Bilder in 3 s.
- Android (schwache GPU): keine durchsichtigen bildschirmgroßen Ebenen, die sich bewegen oder deren Deckkraft
  animiert. Sterne in Feld-Gruppen (6×8, `makeStars`), Punktehimmel im Rätsel `animation: none`, kein weißer
  Vollbild-Blitz beim Sieg, Welle per filter+transform am Feld ohne z-index in Keyframes.
- Sieg: Feier ein Bild nach dem Tipp, `liftOff` misst erst alles, Konfetti in Häppchen à 14.
- `backdrop-filter` nur an sichtbaren Fenstern (`.modal.show`). `glider-happy/-scared.webp` bleiben 320 px (3×-Displays).
- Messen: `tools/perf/README.md` (CPU ÷4/÷8, Fläche pro Bild mit `churn.mjs`). GPU-Fehler zeigt nur das Handy-Video.
- Grundsatz (Tobias): so optimiert wie möglich, solange sich optisch (fast) nichts ändert; Sichtbares nur hinter „Akku schonen“.

## Spielerwünsche
- Kein eigener Ko-fi-Hinweis im Spiel (der Kasten im Gewinn-Fenster nach 10 Flügen ist entfernt, 02.12.).
  Ko-fi nur über den Kit-Footer.
- Spieler ist empfindlich für kleinste Audio-Ruckler: Klänge sollen sauber und gleichmäßig sein.

## Offene Ideen / Macken
- Sinnvoller wäre ein größerer Vorlauf direkt im Kit (`LEAD` in `kit/audio.js`, evtl. nach `ctx.baseLatency`);
  dann kann `PAD` hier kleiner werden.
- Kit-eigene Effekte außer `click` (z. B. `toggle` in den Einstellungen) haben noch den kurzen Vorlauf.
