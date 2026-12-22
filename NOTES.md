# Thermikdoku – Notizen

Kawaii-Logikrätsel (Star-Battle-Prinzip) mit Gleitschirmen: ein Schirm pro Reihe, Spalte und Farbzone, Schirme berühren sich nicht.

## Stand
- Live unter thermikdoku.de, im Play Store als `dev.wust.thermikdoku`, im App Store als id 6841924921. Alle 20 Kit-Sprachen.
- App-Store-Hinweis (`js/appstore.js`): nur iOS-Browser, nicht standalone/App, erst nach ≥1 gelöstem Rätsel auf dem
  Startbildschirm, einmal pro Gerät. Link `ct=web-hinweis`; `APPSTORE_PT` dort ist leer, Tobias trägt den pt-Token ein.
  GoatCounter: `appstoreHinweisGezeigt`, `klicksAufAppStoreImBrowserspiel`. Kit-Startbanner auf iOS deshalb aus
  (`play.banner: false`), Footer/Einstellungs-Link bleibt vom Kit. Testen: `?appstore-hint=1`. Dazu Meta `apple-itunes-app`.
- Rätsel werden im Worker erzeugt (`js/puzzle.js`), eindeutig und ohne Raten lösbar, bewertet nach Denkschritten.
- Modi: vier Stufen (5×5 bis 10×10), Zeitflug (5 Minuten), Expedition (11×11, 12×12), Extras (Ohne Tipps, Wolkenflug, Gegenwind).
- Stufen, Modi und Extras werden über Pilotenränge freigeschaltet.
- Himmel folgt der echten Uhrzeit (Morgenrot, Tag, Abendrot, Nacht). Einstellung „Himmel“ (`Kit.settings.sky`:
  `auto`/`tag`/`nacht`) als eigene Auswahlzeile in `#kit-settings` (Kit kennt nur Schalter), `?zeit=` geht weiter vor.
- Nachts 12 % Nachtblau über den Zonen (`--dim` an `.cell`). Nicht stärker: sonst Tinte < 4,5:1 auf der dunkelsten Zone.
  Farbenblind-Symbole 75 % Deckkraft (≥ 3:1 auf allen Zonen, Tag und Nacht; vorher 60 % = 2,8:1).
- Steuerung: Tippen setzt/entfernt ×, Doppeltippen setzt Schirm, Wischen setzt viele ×.
- Einstellung „Automatische ×“ (`autoX`) zeigt blockierte Felder als Punkt (`.adot`, eigenes Kind-Element).
  Nicht wieder auf `::after` legen: das nutzen Welle (`.flash`) und Tipps, der Punkt rutschte sonst ~1,2 s in die Ecke.
- × im Feld (Symbol `#i-x` in index.html, auch in den Flugregeln): schlichtes dunkles Kreuz (#2b3a55, Strich 4,2), 40 % groß.
  Eine größere, dickere Fassung mit weißem Schein (Dezember 2026) gefiel dem Spieler weniger → zurückgenommen, nicht wieder einführen.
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

## Erster Flug = spielbares Tutorial (js/tutorial.js, Dezember 2026)
- Spielerwunsch: jeder einzelne Zug wird erklärt, Schritt wird erzwungen, startet automatisch beim 1. Start.
  Ersetzt die alten 4 Coach-Marks und beim ersten Start auch die Anleitung (`seenHelp` wird gesetzt).
- Festes 5×5 `TUTORIAL_PUZZLE`, 12 Schritte in `STEPS` (5 Schirme, 7 ×-Gruppen), jeder mit Begründung (`tut.s1`…`s12`).
  Davor Begrüßung mit Regeln (`tut.welcome`, Knöpfe „Los geht's“/„Überspringen“). Zähler „3/12“ in der Blase.
- Aktueller Schritt folgt nur aus dem Brett (erster nicht erledigter) → passt nach „Zurück“ und beim Fortsetzen.
- Sperre: `coach.allow(i, 'tap'|'glider'|'paint')` in `tapCell`, langem Drücken und Wischen. Falscher Zug → Blase
  wackelt + leises `sfx.nope`. Wischen lässt fremde Felder still aus und entfernt im Tutorial nie ×.
  Tipp- und Neu-Knopf sind gesperrt (Blase wackelt). Nur einmal auf Schirm-Feld getippt → nach 450 ms `tut.double`.
- Blasentexte nennen keine Farben (Farbenblind-Modus tauscht sie), nur Lage („Zone oben rechts“).
- Gespeichert unter `store.current.tut` (nicht `leicht`), alte Stände werden umgezogen. Leicht-Karte zeigt „Weiter“ auch dafür.
- Überspringen: Rätsel bleibt frei spielbar (`cur.skipped`). Wiederholen: Knopf „Geführten Flug spielen“ in den Flugregeln.
- 12 s ohne Eingabe: Blase wackelt einmal still. Doppeltipp-Toast (`toast.doubleTapHint`) nur außerhalb des Tutorials.
- GoatCounter je Gerät einmal: `tutorial/…/start`, `step-1`…`step-12`, `skip`, `first-win` (bis 03.12. step-1…4 anders).
  „Fortschritt löschen“ startet den Ersten Flug wieder (Spielerwunsch); nur `tut.sent` bleibt, damit nichts doppelt zählt.
  Bestehende Spielstände ohne Löschen bekommen ihn nur über die Flugregeln („Geführten Flug spielen“).

## Bewertung und Siegzählung
- `Kit.review.moment` nur, wenn insgesamt ≥ 3 Rätsel gelöst sind und der Gewinn-Dialog noch steht; dazu
  `review: { wins: 10 }` → gefragt wird beim zwölften gelösten Rätsel oder ab dem 2. Spieltag, nie nach dem Ersten Flug.
- Sonst `Kit.stats.win()` (früher fiel der Sieg bei schnellem „Weiter“ weg). `win/…` meldet nur Schwellen 1, 3, 5, 10 ….

## Tipps mit Wartezeit (Kit.rewards.cooldown, Dezember 2026)
- Nur in der App mit Werbung: ein Gratis-Tipp alle 3 min (`cooldown('hint', 3 * 60 * 1000)`, Werft kann's ändern),
  dazwischen öffnet der Tipp-Knopf `#modal-hintwait` (Restzeit live, „Video: Tipp sofort“, „Warten“).
- Gilt nicht in Zeitflug, Gegenwind, Erstem Flug und bis 5 gelöste Rätsel (`hintCdActive()`, Klasse `.hint-cd` am Spielbildschirm).
- Höchstens 3 Video-Tipps pro Rätsel (`cur.videoHints`); Video-Tipp setzt die Gratis-Wartezeit nicht zurück.
- Ring am `.hint-ico` (Hülle um die Glühbirne, weil der Kit-Ring `::before/::after` braucht). Video-Knopf ohne
  `bind()`: Der Text nennt das Video schon (Vorgabe), sonst stünde „▶ Video“ doppelt da.

## Audio (js/audio.js)
- Alles live über `Kit.audio`, eigener Song in D-Dur/lydisch, 80 bpm (Abschnitte `menu`/`play`).
- Jeder Effekt läuft über die Helfer `fx`/`play` mit 25 ms Vorlauf (`PAD`). Grund: Das Kit plant nur
  12 ms voraus, Handys rechnen Audio in größeren Blöcken → Anfang abgeschnitten, Ton rutscht, „ruckelig“.
  Neue Effekte immer über diese Helfer bauen, nie direkt `Kit.audio.fx/play`.
- Klangfolgen (`ticks`, `stars`) vorab auf der Audio-Uhr geplant. `click` ersetzt auch den Klick in Kit-Dialogen.

## Flüssige Animation und Akku (Dezember 2026)
- Dauer-Animationen nur `transform`/`opacity`; keine Animation in SVG-Kindern (Sonne = zwei SVGs); nie zwei
  `transform`-Animationen an einem Element; keine Transition und Animation auf derselben Eigenschaft.
- Unsichtbares pausiert (`.screen:not(.active)`, Dialoge, Sterne tagsüber). Offener Dialog: `html.dlg-open`
  (`syncBackdrop()`), kein `html:has`. Pausen-Regeln nennen animierte Klassen einzeln, nie `*` (38 statt 13 ms).
- Tippen: erst messen, dann schreiben (`cellCenter` vor `render`), Welle mit einem Reflow, Speichern gebündelt (`saveSoon`).
- Ruhe: im Rätsel steht der Punktehimmel (`html[data-screen="game"]`), nach 20 s ohne Eingabe `html.resting`
  (`wake()`), Uhr wacht nur auf ganzen Sekunden auf. 6 statt 362 Bilder in 3 s.
- Android: keine bewegten bildschirmgroßen Ebenen; Sterne in 6×8 Feld-Gruppen, Punktehimmel im Rätsel `animation: none`,
  kein weißer Vollbild-Blitz, Welle per filter+transform am Feld.
- Sieg: Feier ein Bild nach dem Tipp, `liftOff` misst erst alles, Konfetti in Häppchen à 14.
- `backdrop-filter` nur an sichtbaren Fenstern (`.modal.show`). `glider-happy/-scared.webp` bleiben 320 px (3×-Displays).
- Messen: `tools/perf/README.md` (CPU ÷4/÷8, Fläche pro Bild mit `churn.mjs`). GPU-Fehler zeigt nur das Handy-Video.
- Grundsatz (Tobias): so optimiert wie möglich, solange sich optisch (fast) nichts ändert; Sichtbares nur hinter „Akku schonen“.

## Spielerwünsche
- Kein eigener Ko-fi-Hinweis im Spiel, nur über den Kit-Footer.
- Spieler ist empfindlich für kleinste Audio-Ruckler: Klänge sollen sauber und gleichmäßig sein.

## Offene Ideen / Macken
- Besser wäre größerer Vorlauf im Kit (`LEAD`), dann kann `PAD` kleiner werden; Kit-Effekte außer `click` haben ihn noch kurz.

- **Bewertungsanfrage später (22.12.2026, Auftrag):** ab dem zwölften gelösten Rätsel (`review: { wins: 10 }`, gezählt ab dem dritten) oder ab dem 2. Spieltag, dann frühestens beim dritten Rätsel; vorher schon beim dritten.
