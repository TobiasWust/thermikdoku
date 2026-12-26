<!-- Von der Games Factory gepflegt, wird beim Kit-Update überschrieben -->
# Regeln für Spiele aus der Games Factory

Diese Regeln gelten für jedes Spiel. Die Factory prüft sie nach jeder Änderung automatisch (`node /Users/wust/Documents/dev/vibecode/games-factory/app/cli-check.js .`). Ein Spiel ist erst fertig, wenn der Check grün ist. Führe ihn selbst aus, bevor du fertig meldest, und behebe alle Fehler.

## Technik

- **Statisches HTML, CSS und Vanilla-JavaScript (ES-Module), kein Build-Schritt, keine CDNs.** Alles liegt im Spielordner, damit das Spiel offline läuft. npm-Pakete und Phaser nur als Ausnahme mit Rückfrage (siehe „Ausnahme: npm-Pakete und Phaser“).
- Einstieg ist `index.html`, Spiellogik in `js/`, Stil in `css/style.css`, Texte in `i18n/<sprache>.json`.
- Nur relative Pfade (`css/style.css`, nicht `/css/style.css`): Die Factory zeigt Spiele unter einem Unterpfad an.
- **Der Ordner `kit/` ist tabu.** Er wird bei Kit-Updates überschrieben. Nutze seine API (siehe `kit/README.md`), statt Footer, Einstellungen, Rechtliches, Audio-Lautstärke oder Speicher selbst zu bauen.
- `sw.js` bindet nur `kit/sw-core.js` ein. Größere Dateien (Bilder, Worker) in `self.PRECACHE` eintragen.
- `game.json` beschreibt das Spiel für die Factory. Halte `name`, `description` (1–2 Sätze, Deutsch) und `tags` (3–6 kurze Schlagworte, Deutsch, klein) aktuell. Gibt es `en` (`{ "description", "tags" }`, die englische Fassung für littlelift.games), ändere sie inhaltlich gleich mit. `slug`, `kitVersion`, `deploy`, `categories` und `createdAt` nicht ändern.
- Jedes Spiel ist als App installierbar (PWA, wie Thermikdoku). `manifest.webmanifest` mit Name, Kurzname, Beschreibung, Farben (`background_color`, `theme_color`) und `display: standalone`, passend zum Spiel.
- Das Icon zeichnest du nur als `icons/icon.svg` (quadratisch, kräftig, erkennbar auch klein, Motiv nicht bis an den Rand). Die PNG-Icons (`icon-64`, `icon-180` für iOS, `icon-192`, `icon-512`, `icon-maskable-512`) erzeugt Karakuri vor jedem Check daraus, ebenso die Einträge in Manifest und `index.html`. Diese PNGs nicht von Hand ändern oder löschen. Hat das Spiel gemalte KI-Grafik, passt ein gezeichnetes SVG-Icon oft nicht dazu: Dann erzeuge `icons/icon-source.png` mit dem Bild-Generator (er hat dafür ein eigenes Preset für App-Icons; immer im Stil des Spiels; das Motiv ist frei: was der Nutzer sich wünscht, sonst was das Spiel auf einen Blick erkennbar macht, nicht zwingend die Hauptfigur); Karakuri baut die PNGs dann daraus, `icon.svg` bleibt als Rückfall.
- **Schrift:** Ohne eigene Schrift nutzt das Spiel die Systemschrift des Geräts, die auf iPhone und Android verschieden aussieht. Hat das Spiel einen eigenen Look (gemalte Grafik, ein klares Thema), bekommt es eine passende Schrift als Datei: mit dem Schrift-Werkzeug des Bild-Generators aussuchen und einbauen (kostenlos, nur offene Lizenzen), sonst eine frei lizenzierte `.woff2` samt Lizenztext nach `assets/fonts/` legen. Schriften ungeklärter Herkunft oder mit „free for personal use“ kommen nicht ins Spiel; der Check verlangt den Lizenztext neben jeder Schriftdatei. Nie von fremden Servern laden. Die `@font-face`-Regeln kommen in `css/style.css` (Pfad von dort: `../assets/fonts/…`), die Schrift wird über `--kit-font` in `:root` gesetzt, dann nutzen sie auch die Kit-Dialoge. Eine Schmuckschrift nur für den Titel bekommt eine eigene Variable und bleibt aus Fließtext und Zahlen heraus. Die Dateien in `self.PRECACHE` eintragen. Text auf dem Canvas nimmt die Schrift erst, wenn sie geladen ist: vor dem ersten Zeichnen `await document.fonts.load('700 16px "Name"')`.
- Speicher nur über `Kit.store`, nie direkt `localStorage`.
- Keine Fehler oder Warnungen in der Konsole. Keine Endlosschleifen ohne `requestAnimationFrame`.

## Ausnahme: npm-Pakete und Phaser

Standard ist Vanilla-JavaScript ohne fremde Bibliotheken. Das reicht für Rätsel-, Karten-, Brett- und Logikspiele und schont den Akku am besten.

**Nur nach Rückfrage.** Ein npm-Paket darf nur hinein, wenn der Spieler vorher zugestimmt hat. Frag mit AskUserQuestion, bevor du etwas installierst: welches Paket, wofür, wie groß, und was die Alternative ohne Paket wäre. Sind Rückfragen aus (volle Automatik), gibt es kein npm: Bau es ohne Paket. Ein „Nein“ gilt für das ganze Spiel, frag nicht erneut.

**Wann es sich lohnt:** Nur wenn das Paket viel eigenen Code erspart, den man sonst schlechter selbst schreibt. Vor allem **Phaser** (Version 3) für actionlastige Spiele mit Physik, Kollisionen, vielen Sprites, Tilemaps oder Kamerafahrten (Plattformer, Shooter, Arcade-Runner). Nicht für Spiele, die mit DOM oder einem Canvas gut auskommen.

**Wie es eingebunden wird:**

- Mit `npm install --save-exact <paket>` installieren, damit `package.json` die genaue Version festhält. `node_modules/` wird nicht eingecheckt und nicht veröffentlicht.
- Kein Build-Schritt: Die fertige, minifizierte Datei aus `node_modules/` nach `vendor/` im Spielordner kopieren (z.B. `vendor/phaser.min.js`) und von dort relativ laden. In `self.PRECACHE` in `sw.js` eintragen, damit das Spiel offline läuft.
- Das Paket kommt nicht an `kit/` vorbei: Speicher, Ton, Musik, Einstellungen, Sprachen, Pause und Vibration laufen weiter über das Kit.
- Lizenz muss freie Nutzung erlauben (MIT, BSD, Apache o.ä.). Im README nennen, welches Paket in welcher Version wofür genutzt wird.

**Regeln für Phaser:**

- Ton nur über `Kit.audio`: Phaser-Sound abschalten (`audio: { noAudio: true }`), keine Phaser-Musik.
- Menüs, Startbildschirm, Dialoge, Footer und Zahnrad bleiben HTML mit `data-i18n`. Phaser zeichnet nur das Spielfeld. Texte im Canvas über `Kit.t()` und bei `Kit.on('lang')` neu setzen.
- **Akku:** Phaser rendert sonst ununterbrochen. Bei `Kit.on('pause')`, `visibilitychange`, im Menü und auf dem Ergebnisbildschirm `game.loop.sleep()` aufrufen, beim Weiterspielen `game.loop.wake()`. Läuft nur der Startbildschirm, gibt es noch kein Phaser-Spiel oder es schläft.
- `resolution` bzw. Pixeldichte auf höchstens 2 begrenzen, mit „Akku schonen“ auf 1 und `fps: { target: 30 }`.
- Objekte über Gruppen mit `maxSize` wiederverwenden statt pro Treffer neu anlegen. Physik nur so viel wie nötig (Arcade statt Matter, wenn es reicht).
- Größe und Skalierung über `scale: { mode: Phaser.Scale.FIT }` bzw. `RESIZE`, Safe-Areas weiter im HTML-Rahmen beachten.

## 3D-Spiele (three.js mit Kit3D)

Gilt für Spiele mit `"engine": "three"` in `game.json` (Karakuri legt sie aus der 3D-Vorlage an). three.js ist dort fest dabei, ohne Rückfrage und ohne npm: Es liegt in `kit3d/three/` (gepinnte Version), zusammen mit `kit3d/kit3d.js`. **`kit3d/` ist tabu wie `kit/`**, die API steht in `kit3d/README.md`. Ein 2D-Spiel wird nur nach Rückfrage auf 3D umgestellt (`engine` setzen, Karakuri spielt `kit3d/` beim nächsten Kit-Update ein).

- **Wann 3D:** wenn Raum, Tiefe oder Kamera etwas zum Spiel beitragen (Stapeln, Fliegen, Würfel- und Dreh-Rätsel, kleine Dioramen, Murmelbahnen). 2D-Elemente im 3D-Raum (Sprites, HTML-Texte) sind erlaubt und oft hübsch.
- **Einbindung:** Import-Map in `index.html` vor dem Spielskript (siehe `kit3d/README.md`), dann `import Kit3D, { THREE } from '../kit3d/kit3d.js'`. `Kit3D.init()` nach `Kit.init()`, `Kit3D.batterySetting` in `extraSettings` (dann gibt es den Akku-Schalter in allen Sprachen). Fehlt ein Addon in `kit3d/three/addons/`, sag es am Ende, statt es selbst hineinzukopieren.
- **Oberfläche bleibt HTML:** Menüs, HUD, Dialoge, Footer, Zahnrad und Texte wie bei 2D über dem Canvas, mit `data-i18n`. Texte an 3D-Punkten als HTML-Element an der projizierten Bildschirmposition (`vector.project(camera)`), nicht als Textur.
- **Schleife nur bei Bedarf:** `Kit3D.onFrame(fn)` für die Spiellogik, `Kit3D.run()` solange sich etwas bewegt (Spiel läuft, animierter Startbildschirm), `Kit3D.stop()` sobald die Szene steht (wartendes Rätsel, Ergebnisbildschirm nach dem Ausklingen), `Kit3D.invalidate()` für einzelne Bilder nach einer Eingabe. Pause und unsichtbarer Tab hält Kit3D selbst an. Keine eigene `requestAnimationFrame`-Schleife daneben. Spielzeit nur aus `dt` von `onFrame` (dann funktionieren Showcase und Videos mit gefälschter Uhr).
- **Budgets fürs Handy** (der Check misst sie im laufenden Spiel): höchstens 100 Draw Calls und 150 000 Dreiecke pro Bild, im Akku-Modus 60 und 80 000. Texturen höchstens 1024 px in Zweierpotenz. Jedes Modell höchstens 600 KB, alle zusammen höchstens 3 MB.
- **So bleibt es schnell:** Gleiche Dinge als `InstancedMesh` (ein Draw Call für alle), statische Teile in Blender mit `kk.join` zu einem Netz, Farben als Vertex-Farben mit einem gemeinsamen Material, `Kit3D.material()` für geteilte Materialien. Lambert oder Toon statt PBR (macht `Kit3D.load` automatisch), höchstens ein gerichtetes Licht plus Hemisphärenlicht, Schatten nur bei voller Qualität (`Kit3D.shadows`) oder als vorgebackener bzw. Blob-Schatten. Keine Nachbearbeitung (Bloom, SSAO, Tiefenschärfe). Partikel als ein `THREE.Points` oder `InstancedMesh` mit Pool. Hilfsvektoren einmal anlegen, nicht pro Bild.
- **Akku-Modus** (`Kit3D.eco`, `Kit3D.on('quality')`): Kit3D senkt Pixeldichte und Bildrate selbst; das Spiel halbiert zusätzlich Partikel und schaltet teure Effekte ab.
- **Animationen reduzieren:** `Kit3D.shake()` entfällt von selbst. Kamerafahrten, Schaukeln und Partikel mit `Kit.motion` skalieren.
- **Farbenblind:** Farben über `Kit.color()`; besser noch trägt im 3D jede Farbe zusätzlich eine eigene Form.
- **Aufräumen:** Beim Levelwechsel nicht mehr Gebrauchtes mit `Kit3D.dispose(obj)` freigeben; neue Level aus geteilten Geometrien und Materialien bauen.
- `sw.js`: `kit3d/kit3d.js`, `kit3d/three/three.module.min.js`, alle benutzten Addons und alle Modelle in `self.PRECACHE`.
- Zum Ausprobieren `#debug` an die Adresse hängen: unten links fps, Draw Calls, Dreiecke.

### Modelle aus Blender

Modelle entstehen als **Python-Skript für Blender** in `assets/src/blender/<name>.py` mit der Hilfsbibliothek `kk` (Formen, Vertex-Farben, Verbinden, Licht vorbacken, Animationen; Doku am Anfang von `/Users/wust/Documents/dev/vibecode/games-factory/app/blender/kk.py`). Das Skript ist die Quelle des Modells: Änderungen am Modell immer im Skript, dann neu bauen. Bauen, optimieren (Meshopt-Kompression) und Vorschau rendern mit:

```bash
node /Users/wust/Documents/dev/vibecode/games-factory/app/cli-model.js build assets/src/blender/<name>.py   # → assets/models/<name>.glb + assets/src/previews/<name>.png
node /Users/wust/Documents/dev/vibecode/games-factory/app/cli-model.js stats                                 # alle Modelle mit Budget
```

- **Stil zuerst:** Bevor das erste Modell entsteht, Stil in `assets/style/STYLE.md` festhalten (Palette als Hex-Farben, Formensprache, Polygonzahl, Schattierung flach oder weich, Kamera). Alle Modelle eines Spiels folgen ihm.
- **Low-Poly mit Vertex-Farben** ist der Standard: wenig Dreiecke, keine Texturen, ein Material, und mit `kk.jitter`, `kk.vary` und `kk.bake_light('ao')` trotzdem lebendig. Texturen nur, wenn das Spiel sie wirklich braucht (dann klein, Zweierpotenz).
- `kk.bake_light('ao')` backt Kontaktschatten in die Farben, das Spiel beleuchtet weiter normal. `kk.bake_light('full')` backt das ganze Licht samt Schatten: im Spiel dann unbeleuchtet und am billigsten, aber nur für Dinge, die sich nicht gegen das Licht drehen (Gelände, Kulissen).
- Bewegliche Teile einer Figur sind eigene Objekte mit `kk.parent` und `kk.pivot` (Drehpunkt an Schulter oder Hüfte); Bewegungen als Clips mit `kk.animate(obj, 'name', …)`, im Spiel `Kit3D.mixer(obj, gltf.animations).play('name')`. Einfache Bewegungen (Drehen, Hüpfen, Wackeln) lieber im Code.
- **Vorschau ansehen:** Nach jedem Bauen die Vorschau (`assets/src/previews/<name>.png`, drei Ansichten und Posen jeder Animation) mit Read anschauen und Fehler beheben, bevor das Modell ins Spiel kommt. Neue Modelle zeigst du per AskUserQuestion mit dem Pfad der Vorschau in der Frage und baust sie erst nach Zustimmung ein (wenn Rückfragen erlaubt sind).
- Maße in Metern, im Skript Z nach oben (der Export dreht nach Y oben). Ursprung einer Figur auf den Fußpunkt (`kk.origin_bottom`).
- Fremde oder KI-erzeugte Modelle (`.glb`, `.obj`, `.fbx`) erst nach `assets/src/raw/`, dann mit einem Skript importieren und aufräumen (`kk.import_model`, `kk.decimate`, `kk.texture_to_colors`) und wie eigene Modelle bauen. Nie unoptimierte Modelle ins Spiel.

## Pflichtbausteine (liefert das Kit)

- `Kit.init({...})` als Erstes in `js/game.js`, mit `id` = Slug aus `game.json` und `name`.
- Footer: `<footer data-kit-footer></footer>` auf dem Startbildschirm sichtbar.
- Zahnrad: ein Button mit `data-kit="settings"` auf dem Start- **und** Spielbildschirm gut erreichbar (oben rechts).
- Einstellungen enthalten automatisch: Sprache, Musik, Effekte, Vibration, Farbenblind-Modus und Animationen reduzieren (nur wo sinnvoll, siehe unten), Installieren, Fortschritt löschen (nur vom Titelbildschirm `#screen-home` aus), Footer-Links. Spielspezifische Schalter über `extraSettings`.
- Öffnet sich ein Kit-Dialog, sendet das Kit `pause`: Das Spiel pausiert (Timer, Gegner, Musik-Effekte).
- Beim Start zeigt das Kit das Logo von Little Lift Games, bis `js/game.js` durchgelaufen ist. Baue kein eigenes Startlogo. Alles, was der Titelbildschirm braucht (Bilder, Schriften, Sprites, 3D), lädt `js/game.js` oben mit `await`, bevor es den Titel zeigt; dann verdeckt das Logo das Laden. Läuft das Spiel ohne Menü sofort los (Uhr, Gegner), wartet es vorher auf `await Kit.splashDone`.

## Sprachen

- Jedes Spiel gibt es in den **zwanzig Kit-Sprachen**: Englisch, Deutsch, Spanisch, Französisch, Portugiesisch (Brasilien), Italienisch, Japanisch, Koreanisch, Türkisch, Indonesisch, Russisch, Polnisch, Niederländisch, Chinesisch in Langzeichen (`zh`, Taiwan/Hongkong), Vietnamesisch, Thai, Arabisch, Hindi, Ukrainisch, Schwedisch (`en de es fr pt it ja ko tr id ru pl nl zh vi th ar hi uk sv`), je eine Datei `i18n/<code>.json`. `Kit.init` ohne `languages` nimmt alle zwanzig; `game.json` führt sie unter `languages`.
- Das Kit wählt die Sprache selbst nach dem Browser, Englisch ist der Rückfall. Wählt jemand in den Einstellungen eine Sprache, bleibt sie.
- **Kein sichtbarer Text im HTML oder JS fest verdrahtet.** Alles über `data-i18n` oder `Kit.t()`. Alle Sprachdateien haben exakt dieselben Schlüssel.
- **Neue oder geänderte Texte in allen zwanzig Sprachdateien** eintragen, gleich mit übersetzt (natürlich und kurz, wie ein Muttersprachler es auf einem Handy-Knopf schreiben würde; Platzhalter wie `{n}` und HTML bleiben). Englisch ist die Vorlage für alle anderen.
- `meta.title` und `meta.description` in jeder Sprache.
- Bei `Kit.on('lang')` alles Dynamische neu beschriften (Canvas-Texte, Buttons, Ergebnisse).
- Platz für längere Wörter (Deutsch, Französisch, Türkisch) und andere Schriften (Japanisch, Koreanisch, Chinesisch, Thai, Hindi, Arabisch, Kyrillisch): Knöpfe und Schilder wachsen mit oder brechen um, nichts läuft über. Das Layout bleibt auch auf Arabisch links nach rechts. Eine eigene Schrift ohne diese Zeichen ist in Ordnung, wenn die `font-family` mit `system-ui, sans-serif` endet (dann springt die Systemschrift ein); Canvas-Texte genauso.
- Beschriftungen von `extraSettings` haben `label: { de, en }`; für die übrigen Sprachen die Schlüssel `extra.<key>` (und `extra.<key>.hint`) in die Sprachdateien.
- Deutsch: natürlich, du-Form, keine Anglizismen, wo es ein gutes deutsches Wort gibt. Englisch: britische Schreibweise.

## Showcase (Bilder und Videos)

`tools/showcase.js` zeigt das Spiel von seiner besten Seite: Daraus nimmt Karakuri die Store-Screenshots, die Bilder auf littlelift.games und Gameplay-Videos für TikTok, Reels und Shorts auf. Den Vertrag beschreibt `/Users/wust/Documents/dev/vibecode/games-factory/app/lib/showcase.js`; ausprobieren mit `node /Users/wust/Documents/dev/vibecode/games-factory/app/cli-showcase.js .`.

- Gibt es die Datei, halte sie aktuell: Ändern sich Leveldaten, Steuerung, Testzugang oder Bildschirme, passe `list()` und `play()` mit an und probiere sie aus.
- Ein Testzugang für den Showcase (z.B. `window.XY = {…}` nur bei `location.hash === '#debug'`) bleibt erhalten.
- Spiele mit Leveln melden nach `Kit.init` `Kit.dev?.({ levels, start, unlockAll, current })` an (Vertrag in `kit/README.md`, „Levelsprung und ‚Alles freischalten‘“), damit man im Herold beim Aufnehmen direkt in ein Level springen und alles freischalten kann. Ändern sich Leveldaten oder Freischaltregeln, wird der Zugang mit angepasst.
- **3D:** Im Showcase darf die Kamera mitspielen (`window.Kit3D.cameraTo(…)`, `Kit3D.orbit(…)`): eine Fahrt auf den großen Moment oder ein Kreisen um die fertige Szene wirkt in Videos stärker als jede 2D-Ansicht. Danach `Kit3D.orbit(null)`; die Spielkamera prüft `Kit3D.cameraBusy`.

## Animation und Gefühl (wichtig!)

Spiele sollen **sehr lebendig** sein. Jede Aktion bekommt sichtbares und hörbares Feedback.

- Idle-Animationen auf dem Startbildschirm (schwebende Elemente, animierter Titel, Hintergrund in Bewegung).
- Übergänge zwischen Bildschirmen, Einblenden von Dialogen, Punkte zählen hoch.
- Treffer, Combos, Erfolge: Partikel, Squash & Stretch, kurzer Screenshake, Farbblitze, Konfetti beim Sieg.
- Easing mit Charakter (Overshoot, Bounce) statt linear. 60 fps, `requestAnimationFrame`, `transform`/`opacity` statt Layout-Eigenschaften.
- Sound zu jeder Interaktion über `Kit.audio`. Hintergrundmusik passend zur Stimmung, als Musikdatei (siehe unten).
- **Eigener Klang statt Standard:** Die fertigen `Kit.audio.sfx.*` sind nur Notlösung. Jedes Spiel bekommt eigene Effekte, die zu Thema und Material passen (Holz klackert, Magie glitzert, Metall klingt nach). Lege sie in `Kit.init({ sounds })` an, mit `Kit.audio.preset(art, seed)` als Ausgangspunkt und dann angepasst. Häufige Klänge bekommen `vary`, damit sie nicht eintönig werden. Ruft der Code `Kit.audio.sfx.click()`, `pop()`, `good()` usw. auf, ersetze diese unter ihrem Namen in `sounds` (Kit 1.9), statt die Aufrufe umzuschreiben; so bleiben sie im Sound-Tab der Factory einzeln einstellbar. Effekte spielt das Kit live aus diesen Parametern: Erzeuge dafür keine Sounddateien, außer ein Klang muss ausdrücklich eine Datei sein.
- **Keine live gerechnete Musik:** Hintergrundmusik kommt aus Dateien, nicht aus dem Synthesizer des Kits. Also kein `music: { mood, … }` und kein komponierter Song (`tracks`, `patterns`, `sections`) in `Kit.init`, und keine eigene Musik aus Oszillatoren am `musicBus`. Grund (gemessen im Dezember 2026 an Thermikdoku auf einem Pixel 6): Live-Musik hält Dutzende Oszillatoren gleichzeitig am Laufen, der Ton-Thread brauchte dafür 57 % eines Prozessorkerns und verpasste 12 bis 17 Mal pro Minute seinen Termin. Das hört man als Knacken und Kratzen, auch wenn sonst nichts passiert. Am Rechner fällt es nicht auf. Effekte bleiben live (kurz, wenige Stimmen).
- **Musikdateien:** Zwei Wege. Neue Musik lässt du vom Musik-Werkzeug des Bild-Generators komponieren (Lyria, `.m4a`), je ein Stück für Titel und Spiel, bei Bedarf weitere für Welten, Bosse oder das Finale; abspielen mit `Kit.audio.music.track('assets/music/<name>.m4a')` (blendet über), die Datei in `self.PRECACHE` eintragen. Oder du lässt die Kit-Musik eines Spiels vorab fertig rechnen (Kit 1.39, „gebacken“): `node app/cli-musik.js games/<slug> --stufen=…` schreibt die Schleifen nach `assets/music/baked/`, in der Musik steht `baked: 'assets/music/baked/musik.json'`. Das klingt wie vorher, `section()` und `intensity()` arbeiten weiter (siehe `kit/README.md`, „Gebackene Musik“). Nach jeder Änderung an Noten, Instrumenten oder Tempo neu backen, sonst rechnet das Kit wieder live.
- **Musik als Schleife:** Musik in einem Level oder Menü läuft länger, als die Datei dauert, und braucht deshalb eine nahtlose Wiederholung, sonst hört man den Übergang. Lass sie vom Musik-Werkzeug des Bild-Generators nahtlos machen (für vorhandene Dateien kostenlos) und übernimm die Werte aus `assets/music/<name>.json` als `{ loopStart, loopEnd }` in `Kit.audio.music.track()` (Kit 1.7). Ein Titelthema, das einmal durchläuft, braucht das nicht.
- **Musik mit Absicht:** Beschreibe dem Musik-Werkzeug Stimmung, Tempo und Instrumente bewusst passend zum Spiel. Kopple die Musik ans Geschehen über den Wechsel der Stücke: ruhig auf dem Startbildschirm, voller im Spiel, eigenes Stück für Bosse oder Endspurt (`track()` blendet über), dazu `Kit.audio.duck()` bei großen Momenten.
- Vibration bei wichtigen Momenten über `Kit.vibrate()`.
- **Gemalte Animationen** (Streifen + JSON, z.B. vom Bild-Generator) immer mit `Kit.sprite` abspielen, nicht selbst Frames rechnen: eine Übersicht pro Figur (`assets/anim/<figur>.json`), `play()` für Bewegungswechsel, `seek()` für Bewegungen nach Fortschritt (Sprung), `draw()` am Fußpunkt.

**Animationen reduzieren:** Nur anbieten, wenn das Spiel spürbare Bewegung hat (Wackeln, Kamerafahrten, Parallax, Partikel, schnelles Blinken). Sonst `Kit.init({ reduceMotion: false })`, dann entfällt der Schalter. Wird er angeboten, muss er sichtbar etwas ändern. Ist `Kit.reducedMotion` aktiv, entfallen Screenshake, Kamerafahrten, Parallax, blinkende und schnelle Bewegungen. Partikelzahl mit `Kit.motion` skalieren. Das Spiel bleibt voll spielbar, Zustandswechsel sind weiter erkennbar (z.B. Einblenden statt Fliegen). CSS-Animationen stoppt das Kit automatisch; nötige Bewegung mit `.kit-keep-motion` ausnehmen. Reagiere live auf `Kit.on('settings')`.

## Farbenblind-Modus

- Nur anbieten, wenn Farbe im Spiel Information trägt (Farben zuordnen, Teams, Zustände). Trägt Farbe nichts (z.B. einfarbiger Stil, Unterschiede über Form oder Länge), `Kit.init({ colorblind: false })`, dann entfällt der Schalter. Wird er angeboten, muss er sichtbar etwas ändern.
- **Keine Information nur über Farbe.** Ist `Kit.colorblind` aktiv, bekommt jede spielrelevante Farbe zusätzlich Symbol (`Kit.symbol(i)`), Muster (`.kit-pattern-N`) oder Form.
- Spielfarben über `Kit.color(i, eigenePalette)` holen: Im Farbenblind-Modus kommt automatisch die sichere Okabe-Ito-Palette.
- Text und wichtige Elemente mit ausreichend Kontrast (mind. 4.5:1 für Text).
- Live auf `Kit.on('settings')` reagieren und neu zeichnen.

## Bedienung und Layout

- **Handy zuerst** (Hochformat 360–430 px breit). Am Desktop zeigt das Kit das Spiel automatisch im Handy-Rahmen, baue also kein eigenes Desktop-Layout. Nur ein ausdrückliches Querformat-Spiel setzt `Kit.init({ phoneFrame: false })`. Kein horizontales Scrollen, Safe-Areas beachten (`env(safe-area-inset-*)`).
- Touch, Maus und Tastatur. Tippflächen mindestens 44×44 px. Keine Abhängigkeit von Hover.
- Klare Regeln: Ein kurzes „So geht's“ beim ersten Start oder über einen Hilfe-Button.
- Fortschritt (Highscore, Level, Sterne) wird gespeichert und ist sichtbar.
- Startbildschirm mit Titel, Spielen-Button, Zahnrad und Footer.
- Keine Konten, keine externen Requests außer GoatCounter (vom Kit). Keine eigene Werbung und keine eigenen Spenden- oder Kauf-Links: Beides regelt das Kit (in der Play-Store-App blendet es Ko-fi aus).
- **Werbepausen:** Auf dem Ergebnis-Bildschirm (Level geschafft, Game Over), sobald er erscheint: `Kit.ads.result('name', { panel, next, slot })`. „Weiter“ und „Nochmal“ starten danach sofort. An Pausen ohne Ergebnis-Bildschirm (zurück ins Menü) `await Kit.ads.break('name')`. Nie beides für dieselbe Pause, nie beim Start, nie mitten im Spiel, nie am Anfang eines Levels, nie direkt nach einem Tipp, der etwas anderes auslösen soll (beides verbietet Google Play). Das Angebot „Lieber ohne Werbung?“ zeigt das Kit danach selbst, ein leeres `slot`-Element unter „Weiter“ reicht. Auf der Website passiert dabei nichts, in der App nur, wenn Werbung eingeschaltet ist; das Kit hält Abstände ein und pausiert Ton und Spiel (`Kit.on('pause')`).
- **Belohnung gegen Video:** Nur einbauen, wenn der Auftrag es verlangt (die Stellen bestätigt Tobias vorher). Der Spieler startet es selbst über einen eigenen Knopf, der vorher sagt, was es gibt („+1 Leben“, „Tipp“, „Münzen ×2“); `Kit.rewards.bind(knopf)` markiert ihn in der App mit „▶ Video“, `const { granted } = await Kit.rewards.offer('name')` löst ein. Belohnt wird nur, was im Spiel schon knapp ist (Weiterspielen nach Game Over, Tipp, Zug zurück, Rundenertrag verdoppeln, Level überspringen nach mehreren Fehlversuchen), nie eine neue Währung, Energie oder Wartezeit, die es nur für die Werbung gibt. Einzige Ausnahme ist die Vorlage „gratis mit Wartezeit“: Eine Hilfe, die es schon gratis gab, bleibt alle paar Minuten gratis und kostet dazwischen ein Video, immer mit `Kit.rewards.cooldown()` (Ring mit ▶ am Symbol, Dialog nennt die Wartezeit live, siehe `kit/README.md`). Ist die Hilfe einzeln klein (ein Tipp zeigt nur einen Zug), dürfen es mehrere Gratis-Einsätze je Zeitraum sein (`{ charges: 3 }` = 3 in 3 Minuten), statt die Wartezeit unter 2 Minuten zu drücken. Das Spiel muss ohne Videos voll spielbar und fair bleiben, die Schwierigkeit wird nicht angezogen. Jede Stelle hat ein Limit, das das Spiel selbst zählt (z.B. einmal pro Runde). Nie ungefragt, nie als Pflicht vor dem Weiterspielen, „Nein danke“ bzw. der normale Weg bleibt immer gleich gut erreichbar, nie mitten in der Spielschleife, nie zusammen mit `Kit.review.moment` (keine Bewertung gegen Belohnung). Für Level überspringen und Tipps nach mehreren Fehlversuchen die Vorlage `Kit.rewards.stuck()` nehmen, sie zählt Versuche und Limits selbst. **Steht beides an, hat die Bewertung Vorrang:** Ist der Moment positiv genug für `Kit.review.moment` (Sieg, neuer Rekord, Welt geschafft), entfällt in diesem Dialog der Belohnungsknopf, nicht umgekehrt (Vorbild Glide Quest). Sonst fragt das Spiel nur, wer schon ein Video geschaut hat. Wo fast jeder erste Sieg eine Belohnung anbietet (z.B. Ertrag verdoppeln), die Bewertung auf seltenere große Momente legen (Welt geschafft, Wiederholung), damit sie erreichbar bleibt. Im Browser und nach „Werbung entfernen“ gibt `offer()` die Belohnung ohne Video: Texte deshalb ohne „Werbung“ oder „Video“ schreiben, das ergänzt das Kit.
- **Sieg melden:** Ist ein Level gewonnen, sofort `Kit.stats.win()` aufrufen, in der Funktion, die den Sieg feststellt: vor Animationen, Wartezeiten und Gewinn-Dialog, nicht in einem `setTimeout` und nicht abhängig davon, ob ein Dialog noch offen ist. Auch beim Wiederholen eines Levels. Ein neuer Rekord ohne gewonnenes Level ist kein Sieg; Endlosspiele ohne Level rufen es gar nicht auf (dafür `Kit.stats.round()`, siehe „Runden melden“). Das Kit zählt daraus anonym, wie viele Level neue Spieler schaffen.
- **Runden melden:** Hat das Spiel keine Level oder nur seltene Siege (Endlosspiel, Flüge, Läufe, Partien), ruf am Ende jeder Runde `Kit.stats.round()` auf, sobald das Ergebnis feststeht, einmal je Runde, gewonnen oder nicht, und gib in `Kit.init({ rounds: 'Flüge' })` an, wie eine Runde im Spiel heißt. So sieht die Werft, wie viele Runden neue Spieler spielen. Spiele mit Leveln brauchen es nicht.
- **Bewertung im Play Store:** An einem positiven Moment `Kit.review.moment('name')` aufrufen, z.B. wenn nach einem geschafften Level der Gewinn-Dialog steht. Zählt keine Siege, das macht nur `Kit.stats.win()`. Nie nach einem Scheitern, nie mitten im Spiel. Keine eigene Vorfrage („Gefällt dir das Spiel?“), keine Belohnung fürs Bewerten, keinen eigenen Bewerten-Knopf: Ob und wann gefragt wird, entscheidet das Kit (Schwelle je Spiel über `Kit.init({ review: { wins, days } })`, Standard 12 Siege oder 2. Spieltag). Auf der Website passiert nichts.
- **Level melden:** Hat das Spiel nummerierte Level, ruf beim Start jedes Levels `Kit.stats.level(n)` auf (1 = erstes Level, auch beim Wiederholen und beim Weiterspielen nach dem Laden). Das Kit zählt jedes Level einmal je Gerät anonym bei GoatCounter, so sieht man, bei welchem Level Spieler aufhören. Ohne nummerierte Level (Endlos, zufällige Runden) weglassen. Hat das Spiel eine eigene Versionsnummer, gib sie als `Kit.init({ version: '1.4.0' })` mit. Spielzeit, Spieltage und Wiederkehr zählt das Kit selbst; keine eigenen Zähler bauen.

## Leistung und Akku

Die Spiele laufen vor allem auf Handys. Der Code soll schlank und optimiert sein und den Akku schonen, ohne dass das Spiel an Lebendigkeit verliert.

**Grundsatz:** Immer so sparsam wie möglich, solange man es nicht oder kaum sieht oder hört. Was man sieht (weniger Partikel, niedrigere Auflösung, 30 fps, fehlende Effekte), gehört hinter den Schalter „Akku schonen“ (siehe unten) und nicht in den Normalbetrieb.

- **Nur rendern, wenn sich etwas bewegt.** Steht alles still (Menü ohne Animation, wartendes Rätsel, Pause), läuft keine `requestAnimationFrame`-Schleife weiter. Bei Eingabe oder Zustandswechsel wieder anstoßen.
- Bei `Kit.on('pause')` und wenn der Tab unsichtbar wird (`visibilitychange`) Schleife, Timer, Intervalle und Musik anhalten.
- Kein Arbeiten im Leerlauf: kein `setInterval` zum Abfragen, keine Dauer-Timer für Dinge, die ein Ereignis melden kann.
- **Uhren und Zähler nur wecken, wenn sich die Anzeige ändert:** `setTimeout` auf die nächste ganze Sekunde (`1000 - (Date.now() - start) % 1000`) statt `setInterval(…, 500)` oder einer Prüfung pro Bild.
- **Ruhe beim Nachdenken:** Spiele mit Wartezustand (Rätsel, Brett- und Kartenspiele, Menüs; nicht Echtzeit) setzen `Kit.init({ rest: 20 })`. Nach 20 s ohne Eingabe trägt `<html>` dann `kit-resting` und `Kit.on('rest', true)` meldet es. Langsame Deko (Himmel, Wolken, wippende Figuren) bekommt `class="kit-pause-at-rest"` und friert ein, bis wieder getippt wird; eine eigene `requestAnimationFrame`-Deko hält bei `rest` an. Zustandsanzeigen (Fehler-Wackeln, Tipp-Puls, knappe Uhr) laufen weiter. In Thermikdoku: 6 statt 362 gezeichnete Bilder in 3 s.
- **Vollflächige bewegte Ebenen** (Muster, Punktehimmel, Parallax) anhalten, solange eine undurchsichtige Spielfläche davor liegt. Auch auf der Grafikkarte zwingen sie sie, jedes Bild den ganzen Bildschirm neu zusammenzusetzen, obwohl man nur einen Rand davon sieht. Etwa über eine Bildschirm-Klasse auf `<html>` (`html[data-screen="game"] .sky-dots { animation: none }`), nicht über `:has`. `animation: none` statt Pause, weil eine pausierte Animation ihre Ebene behält.
- Pro Frame keine neuen Objekte, Arrays oder Strings anlegen, wo es sich vermeiden lässt (Partikel und Gegner aus einem Pool wiederverwenden). Das spart Garbage Collection und Ruckler.
- Canvas: Statisches (Hintergrund, Spielfeld) einmal in einen Offscreen-Canvas zeichnen und nur noch kopieren. `devicePixelRatio` auf höchstens 2 begrenzen. Teure Effekte (`shadowBlur`, `filter`, große Verläufe) sparsam und nicht pro Objekt und Frame.
- Partikelzahl begrenzen und mit `Kit.motion` skalieren.
- Bilder in passender Größe und als WebP, Audio kurz halten. Nichts nachladen, was nicht gebraucht wird. Passend heißt: etwa 3 Bildpixel pro angezeigtem CSS-Pixel, sonst wird das Bild auf Handys mit 3-facher Pixeldichte weicher (der Check rechnet seinen Hinweis so).
- Audio schläft von selbst: Das Kit legt den AudioContext nach 6 s Stille schlafen und weckt ihn bei der nächsten Berührung. Eigene Klänge über `Kit.audio.ctx` funktionieren weiter (der Zugriff weckt ihn); Klänge, die das Spiel weit vorausplant, über `Kit.audio.play(…, { when })`, dann schläft er bis dahin nicht.

**Flüssige CSS-Animationen** (der Check misst den Startbildschirm 4 s auf gedrosselter CPU und meldet Verstöße als Hinweis). Endlos-Animationen müssen auf der Grafikkarte laufen, sonst rechnet der Hauptthread jedes Bild neu, und Tippen ruckelt:

1. Dauer-Animationen nur mit `transform` und `opacity`, nie mit `left/top/width/height`, `background-position`, `backdrop-filter`, `box-shadow` oder `z-index`. Füllbalken über `transform: scaleX()` mit `transform-origin: left`; wandernde Musterflächen als übergroße Ebene, die sich um genau eine Kachel verschiebt. `filter: brightness()`/`saturate()` darf mit in eine Keyframe-Regel, wenn dieselbe Regel `transform` animiert (läuft dann auf der Grafikkarte, ohne zusätzliche Ebene); `filter: blur()` und `drop-shadow()` nicht. Keine Transition auf derselben Eigenschaft wie eine Animation am selben Element.
2. Keine Animationen an Kindern innerhalb eines `<svg>` (Kreise, Pfade, Gruppen). Animieren lässt sich das `<svg>` selbst oder ein HTML-Element darum; wo zwei Teile verschieden laufen, zwei übereinanderliegende SVGs.
3. Nie zwei Animationen auf dieselbe Eigenschaft an einem Element (z.B. Einfliegen und Hüpfen, beide `transform`). Lösung: äußere Hülle für die eine, innere für die andere.
4. Unsichtbares pausieren: Chrome rechnet Animationen ohne sichtbare Wirkung (inaktiver Bildschirm, `opacity: 0`, `visibility: hidden`, Größe 0) dauerhaft auf dem Hauptthread. Also `.screen:not(.active) …`, versteckte Dialoge usw. mit `animation-play-state: paused !important` anhalten. Was länger unsichtbar bleibt (Sterne tagsüber, Sonne nachts), bekommt `display: none` statt `opacity: 0`, was dauerhaft steht (Muster hinter dem Spielfeld), `animation: none`: Eine pausierte Animation behält ihre Ebene und belegt weiter Grafikspeicher. Das `!important` ist nötig, weil eine spätere `animation:`-Kurzschreibweise (auch aus `kit.css`) den Zustand sonst zurücksetzt. Elemente, die außerhalb des Bildes starten und hereinlaufen, bekommen `will-change: transform`.
5. Solange ein Dialog offen ist, steht der Hintergrund still: Das Kit setzt dann `kit-dialog-open` auf `<html>`; `.kit-dialog-open .hintergrund { animation-play-state: paused !important }` oder die Klasse `kit-pause-in-dialog` am Hintergrund. Der Schleier hinter Kit-Dialogen hat `backdrop-filter`, jedes bewegte Bild dahinter wird neu weichgezeichnet. `backdrop-filter` an eigenen Fenstern nur im sichtbaren Zustand (`.modal.show { backdrop-filter: blur(5px) }`, an `.modal` `transition: opacity .3s, backdrop-filter 0s .3s`, damit er beim Ausblenden bleibt): Ein unsichtbares Fenster mit `backdrop-filter` liegt sonst dauerhaft als bildschirmgroße Ebene bereit. Eigene Dialoge mit `class="kit-dialog"` über `Kit.openDialog('id')` öffnen, nicht direkt mit `showModal()`: Nur dann sendet das Kit `pause`, und Spielschleife oder 3D-Szene halten unter der Unschärfe an. `showModal()` nur, wenn der Hintergrund bewusst weiterlaufen soll (z.B. Konfetti hinter dem Ergebnis).
6. Kein `html:has(…)`, `body:has(…)` oder `:root:has(…)` für Zustände. Dann prüft jede Klassenänderung den Stil des ganzen Dokuments neu, und Tippen erzeugt lange Aufgaben. Stattdessen eine Klasse auf `<html>` setzen. Pausen-Regeln an dieser Klasse nennen die animierten Elemente einzeln (`html.dlg-open :is(.cloud, .glider)`), nie `html.dlg-open .sky *`: Mit `*` rechnet jedes Umschalten den Stil aller Elemente darunter neu (Thermikdoku: 38 statt 13 ms bei CPU ÷8). Dasselbe gilt für `kit-pause-in-dialog` und `kit-pause-at-rest`: an jedes animierte Element, nicht an einen großen Container.
7. Bei Eingaben erst alles messen, dann alles schreiben; kein `offsetWidth`-Reflow pro Element in einer Schleife (für eine neu gestartete Animation genügt ein Reflow für alle). `Kit.store` nicht synchron im Tipp-Handler aufrufen, sondern gebündelt danach (z.B. `requestIdleCallback` oder `setTimeout`).
8. **Fläche pro Bild klein halten.** Jede animierte Ebene muss die Grafikkarte jedes Bild neu zusammensetzen; auf Android-Handys ist die Summe der sichtbaren Ebenenflächen der Engpass, nicht der Hauptthread (zu viel: weiße, nicht fertig gerasterte Kacheln beim Tippen, Hänger bei großen Momenten). Keine bildschirmgroßen durchsichtigen Ebenen, die sich bewegen oder deren Deckkraft animiert. Viele gleiche Animationen nur räumlich gruppieren: jede Gruppe eine Ebene so groß wie ihr Bereich (Thermikdoku: Sternenhimmel in 6×8 Felder), nie in wenige bildschirmgroße Gruppen (8 Stern-Ebenen über den ganzen Himmel ergaben 12,6 Bildschirme pro Bild statt 5,6). Der Check meldet mehr als 6 Bildschirme auf dem Startbildschirm.
9. **Große Momente** (Sieg, Levelende): die Feier ein Bild nach dem auslösenden Tipp starten (`requestAnimationFrame` doppelt), erst alle Positionen messen, dann alles schreiben, Partikel aus einer Vorlage klonen und in Häppchen über mehrere Bilder einhängen (`DocumentFragment`), Hochzähler nur bei neuem Wert schreiben. Kein weißer Vollbild-Blitz: Er hängt auf Android sichtbar nach. Große Momente bei CPU ÷8 messen, bei ÷4 wirken sie harmlos.
10. Klassen, die eine Animation neu starten (z.B. eine Welle über das Brett), räumt jedes Element mit seinem eigenen Timer wieder weg. Ein gemeinsamer Timer lässt Klassen hängen, die später die Animation erneut auslösen (weißes Aufblitzen).

Der Mac zeigt Grafikfehler nicht: Weiße Kacheln und Blitze gibt es nur auf dem Handy, dort per Bildschirmvideo prüfen. Werkzeuge und Video-Auswertung: `/Users/wust/Documents/dev/vibecode/games-factory/../thermikdoku/tools/perf/README.md`.

**Akku-Schalter:** Bei aufwändigen Spielen (viele Partikel, Shader-artige Effekte, große Canvas-Szenen, 3D) bekommt das Menü über `extraSettings` einen Schalter „Akku schonen“ (aus = volle Qualität). Nur anbieten, wenn das Spiel davon spürbar profitiert und es sich sinnvoll umsetzen lässt; bei schlichten Spielen entfällt er. Wird er angeboten, muss er sichtbar etwas ändern, zum Beispiel weniger Partikel, `devicePixelRatio` auf 1, 30 statt 60 fps, keine teuren Effekte. Das Spiel bleibt voll spielbar. Die Wahl wird gespeichert, und das Spiel reagiert live auf `Kit.on('settings')`.

## Events auf Zeit

- Weihnachten, Halloween usw. nur über `Kit.event` (siehe `kit/README.md`, „Events auf Zeit“), alles davon in `events/<name>/`. Nur Aussehen und Klang, nie Level, Regeln oder Spielstand.
- Hat das Spiel ein Event und du baust etwas Sichtbares um, schau es dir auch mit `?event=<name>` an und halte es passend.

## Qualität

- Das Spiel macht nach 10 Sekunden Spaß. Schwierigkeit steigt sanft.
- Kein Text, der überläuft oder abgeschnitten wird – in allen Sprachen (der Check schaltet sie durch).
- Code lesbar, kommentiert auf Deutsch, in sinnvolle Module aufgeteilt.
- README.md: Was ist das Spiel, Regeln, Steuerung, lokal starten.
