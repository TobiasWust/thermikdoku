# Kit (nicht bearbeiten)

Gemeinsame Bausteine aller Spiele aus der Games Factory. Der Ordner wird bei einem Kit-Update komplett ersetzt. Spielspezifisches gehört in `js/`, `css/` und `i18n/`.

## Einbinden

```html
<link rel="stylesheet" href="kit/kit.css">
<link rel="stylesheet" href="css/style.css">
...
<button class="kit-gear" data-kit="settings" data-i18n-aria="kit.settings"></button>
...
<footer data-kit-footer></footer>
<script type="module" src="js/game.js"></script>
```

```js
import Kit from '../kit/kit.js';
await Kit.init({
  id: 'mein-spiel',            // Slug, trennt den Speicher von anderen Spielen
  name: 'Mein Spiel',
  // languages: Standard sind alle zwanzig Kit-Sprachen (KIT_LANGUAGES), je eine Datei i18n/<lang>.json
  // goatcounter: false,       // Standard: gemeinsamer Zähler karakurigames (Aufrufe unter /<id>/, Ko-fi-Klicks als kofi/<id>/…); false schaltet ab
  music: { bpm: 104, scale: 'pentatonic', root: 60, mood: 'happy' }, // oder ein Song, siehe Audio
  sounds: { jump: { wave: 'square', f: 320, f2: 760, d: 0.2 } },     // → Kit.audio.sfx.jump()
  extraSettings: [{ key: 'hints', label: { de: 'Tipps', en: 'Hints' }, default: true }],
  colorblind: true,            // false, wenn Farbe im Spiel nichts bedeutet: Schalter entfällt
  reduceMotion: true,          // false, wenn es kaum Bewegung gibt: Schalter entfällt
  // phoneFrame: false,        // nur für Querformat-Spiele: kein Handy-Rahmen auf breiten Bildschirmen
  onReset: () => { /* Spielstand neu laden */ },
});
```

## API

| Was | Wofür |
|---|---|
| `Kit.t(key, vars)` | Text in aktueller Sprache, `{name}` = Spielname |
| `data-i18n="key"` (auch `-html`, `-aria`, `-title`, `-placeholder`) | Automatisch übersetzte Elemente |
| `Kit.translate(root)` | Nach dynamisch erzeugtem HTML aufrufen |
| `Kit.dev?.({ levels, start, unlockAll, current })` | Levelsprung und „Alles freischalten“ für den Herold (siehe unten, Kit 1.30) |
| `Kit.on('lang', fn)` | Sprache gewechselt: dynamische Texte neu zeichnen |
| `Kit.on('settings', fn)` | Irgendeine Einstellung geändert (`{key, value}`) |
| `Kit.on('pause', paused => …)` | Dialog offen: Spiel pausieren |
| `Kit.init({ rest: 20 })`, `Kit.on('rest', r => …)`, `Kit.resting`, `Kit.poke()`, `.kit-pause-at-rest` | Ruhe beim Nachdenken: nach 20 s ohne Eingabe `html.kit-resting`, Deko anhalten (siehe unten) |
| `Kit.audio.wake()`, `Kit.audio.sleepAfter` | AudioContext schläft nach Stille (Standard 6 s, 0 = nie), wecken ohne Klang |
| `html.kit-dialog-open` / `.kit-pause-in-dialog` | Klasse, solange ein Kit-Dialog offen ist; Elemente mit `kit-pause-in-dialog` halten dann ihre CSS-Animationen an (je animiertes Element, nicht an einen Container) (siehe Flüssige Animationen) |
| `Kit.on('reset', fn)` | Fortschritt wurde gelöscht (gleich danach lädt die Seite neu und startet auf dem Titelbildschirm) |
| `Kit.store.get(k, def)` / `.set(k, v)` | localStorage mit Spiel-Präfix |
| `Kit.reducedMotion` / `Kit.motion` | `true`/`false` bzw. `1` oder `0.15`: Partikel, Wackeln, Kamerafahrten damit skalieren |
| `html.kit-reduce-motion` | CSS-Klasse bei reduzierten Animationen (CSS-Animationen stoppt das Kit automatisch; mit `.kit-keep-motion` ausnehmen) |
| `Kit.colorblind` / `html.kit-colorblind` | Farbenblind-Modus aktiv |
| `Kit.color(i, palette)` | Farbe i aus deiner Palette oder der farbenblind-sicheren Palette |
| `Kit.symbol(i)` | Symbol zur Farbe i: im Farbenblind-Modus zusätzlich zeichnen |
| `.kit-pattern-N`, `.kit-cb-only` | CSS-Muster / nur im Farbenblind-Modus sichtbar |
| `Kit.audio.sfx.click/toggle(on)/pop(p)/good/bad/whoosh/combo(n)/win/lose()` | Fertige Effekte |
| `Kit.audio.sfx.<name>(opts)` | Eigene Effekte aus `Kit.init({ sounds })` oder `Kit.audio.sfx.add({...})` |
| `Kit.audio.fx(params, {pitch, delay, vol, pan})` | Effekt aus Parametern spielen (siehe Audio) |
| `Kit.audio.preset(art, seed)` | Effekt-Parameter würfeln: `coin jump hit hurt laser explosion powerup blip select bounce whoosh thud` |
| `Kit.audio.play(inst, {note, dur, vel, delay, pan})` | Instrument spielen, `note` als `'C4'` oder MIDI-Zahl |
| `Kit.audio.instrument(name, def)` | Eigenes Instrument registrieren (auch `{ extends: 'pluck', … }`) |
| `Kit.audio.music.song(def)` / `.section(name)` / `.intensity(0–1)` / `.layer(spur, 0–1)` / `.tempo(bpm)` | Musik steuern (siehe Audio) |
| `Kit.audio.music.start/stop/configure({bpm,scale,root,mood,seed})` | Generierte Hintergrundmusik |
| `Kit.audio.music.track(url, {loop, fade, vol, loopStart, loopEnd})` | Musikdatei (z.B. Titelthema `assets/music/title.m4a`) statt Synth-Musik, mit Überblendung; mit `loopStart`/`loopEnd` nahtlose Schleife; `track(null)` zurück zum Synth |
| `Kit.audio.duck(menge, sek)` | Musik kurz leiser für große Momente |
| `Kit.audio.tone({f,f2,dur,type,vol,delay,verb})`, `Kit.audio.noise({...})` | Einfache Töne (laufen über den Effekt-Bus) |
| `Kit.audio.musicBus` / `sfxBus` | Eigene WebAudio-Knoten anschließen, Lautstärke regelt das Kit |
| `Kit.sprite.load(src)` | Gemalte Animationen einer Figur laden und abspielen (siehe Sprites) |
| `Kit.vibrate(ms)` | Vibration, respektiert die Einstellung |
| `Kit.toast(text, 'good'|'bad')` | Kurze Meldung |
| `Kit.openDialog(id)` / `Kit.closeDialog(id)` | Eigenen Dialog (`<dialog class="kit-dialog">`) öffnen und schließen. Öffnen sendet `pause` (true), Schließen des letzten Kit-Dialogs `pause` (false). Direkt per `showModal()` geöffnet gibt es kein `pause` (true): nur nehmen, wenn das Spiel dahinter bewusst weiterläuft |
| `Kit.openSettings(knopf?)` | Einstellungen öffnen. „Fortschritt löschen“ steht nur darin, wenn der Knopf im Titelbildschirm liegt (`#screen-home` oder `[data-kit-home]`) bzw. ohne Knopf der Titelbildschirm `.active` ist; Spiele ohne Titelbildschirm zeigen es immer. Nach dem Löschen lädt das Spiel neu |
| `await Kit.splashDone` | Startbild ist weg (sofort erfüllt, wenn keins gezeigt wird). Abfragen heißt „Spiel ist bereit“, das Startbild wartet dann nicht weiter auf `js/game.js` |
| `await Kit.review.moment(name)` | Positiver Moment; ab der Schwelle des Spiels fragt die Android-App nach einer Bewertung (siehe unten) |

## Handy-Rahmen

Auf breiten Bildschirmen (Desktop, Tablet quer) zeigt das Kit jedes Spiel im Seitenverhältnis eines Handys (9:19,5), mittig vor dem abgedunkelten Hintergrund des Spiels. `Kit.init` lädt die Seite dafür in einen iframe und kehrt auf der äußeren Seite nie zurück. Im Rahmen sind `innerWidth`, `100vw`, Dialoge und `position: fixed` handybreit, das Spiel muss nichts anpassen. Im Rahmen trägt `<html>` die Klasse `kit-in-frame`, `Kit.framed` ist `true`.

Kein Rahmen auf Handys (auch quer), in der App, wenn die Seite schon eingebettet ist (Karakuri-Vorschau, Portal) und mit `?frame=0`. Wird das Fenster schmal gezogen, füllt das Spiel es ganz. Code vor `Kit.init` läuft auf der äußeren Seite mit, darum gehört `Kit.init` an den Anfang von `js/game.js`.

## Startbild

Beim Start legt das Kit das Logo von Little Lift Games (`kit/brand.webp`) auf cremefarbenem Grund über das Spiel. Es steht als `html::after` in `kit.css` und ist damit schon im ersten Bild da, bevor irgendetwas vom Spiel sichtbar wird; `kit.js` steuert es nur. Es bleibt stehen, bis der Titelbildschirm sicher komplett dasteht: `Kit.init` ist fertig, `js/game.js` ist samt aller Top-Level-`await`s durchgelaufen (Bilder, Schriften, Sprites, 3D), die Seite ist geladen, Schriften und sichtbare Bilder sind dekodiert und ein Bild davon ist gemalt. Mindestens 1,2 s, als Notbremse höchstens 20 s. Darum alles, was der Titel braucht, in `js/game.js` oben mit `await` laden, bevor er gezeigt wird; was danach ohne `await` nachlädt, wartet das Startbild nicht ab. Antippen überspringt es. Im Handy-Rahmen übernimmt das Spiel im Rahmen, sobald es läuft. Läuft `kit.js` gar nicht, geht es nach 8 s von selbst weg.

Kein Startbild in fremden Einbettungen (Karakuri-Vorschau), bei Automatisierung (Showcase, Videos, Prüfung) und mit `?splash=0`. Spiele, die ohne Menü sofort loslaufen, warten mit `await Kit.splashDone`.

## Flüssige Animationen (Kit 1.20)

Endlos-Animationen ruckeln auf dem Handy, sobald Chrome sie nicht an die Grafikkarte geben kann; dann rechnet der Hauptthread jedes Bild, und Tippen wird zäh. Die Regeln dazu stehen in `rules/RULES.md` (Abschnitt „Flüssige CSS-Animationen“), der Check misst den Startbildschirm und meldet Verstöße als Hinweis. Das Kit hilft an zwei Stellen:

- **Hintergrund anhalten, solange ein Dialog offen ist.** Der Schleier hinter Kit-Dialogen hat `backdrop-filter: blur`, jedes bewegte Bild dahinter wird neu weichgezeichnet. Solange ein `dialog.kit-dialog` offen ist (auch ein eigener, per `Kit.openDialog` oder `showModal()` geöffnet), trägt `<html>` die Klasse `kit-dialog-open`. Am einfachsten bekommt jedes animierte Element des Hintergrunds `class="kit-pause-in-dialog"`: Das Kit hält dann seine Animation und die seiner `::before`/`::after` an (seit Kit 1.23 nicht mehr die der Kinder, ein Sprite gibt die Pause aber an seinen Streifen weiter). Nicht an einen großen Container hängen und keine eigenen Regeln mit `*` (`html.kit-dialog-open .sky *`): Dann rechnet jedes Öffnen und Schließen den Stil aller Elemente darunter neu, in Thermikdoku 38 statt 13 ms bei CPU ÷8. Oder im Spiel-CSS die animierten Klassen einzeln: `.kit-dialog-open :is(.cloud, .glider) { animation-play-state: paused !important; }`. Nicht `html:has(dialog[open])`: Das prüft bei jeder Klassenänderung das ganze Dokument. Die Klasse kommt auch bei Dialogen, die das Spiel direkt per `showModal()` öffnet (in Browsern mit `toggle` an Dialogen: Chrome 132+, Safari 26+); `pause` dagegen nur über `Kit.openDialog(id)`.
- **Eigene Animationen nur, wenn sichtbar.** Das Herz im Footer und Sprites (`.kit-sprite`) stehen still in inaktiven Bildschirmen (`.screen:not(.active)`), unter `[hidden]` und, beim Herz, hinter offenen Kit-Dialogen. Sonst liefen sie unsichtbar weiter, und Chrome rechnet solche Animationen „ohne Wirkung“ dauerhaft auf dem Hauptthread.

Was das Kit selbst an `backdrop-filter` hat, sitzt nur am `::backdrop` offener Dialoge, legt also keine unsichtbare Ebene an. Die Grafiklast (Fläche aller sichtbaren Ebenen pro Bild, auf Android der Engpass) misst der Check auf dem Startbildschirm; mehr dazu in `rules/RULES.md`, Punkt 8.

Für eigene unsichtbare Animationen gilt dasselbe: mit `animation-play-state: paused !important` anhalten. Das `!important` braucht es, weil eine spätere `animation:`-Kurzschreibweise den Zustand sonst zurücksetzt.

## Ruhe beim Nachdenken (Kit 1.21)

Für Spiele mit Wartezustand (Rätsel, Brett- und Kartenspiele; nicht für Echtzeit): `Kit.init({ rest: 20 })`. Nach 20 s ohne Eingabe (`pointerdown`, `keydown`, `wheel`) trägt `<html>` die Klasse `kit-resting`, `Kit.resting` ist `true`, und `Kit.on('rest', resting => …)` meldet es; die nächste Eingabe beendet die Ruhe. Das Kit nutzt dafür einen einzigen Timer, nichts wird abgefragt. Langsame Deko bekommt `class="kit-pause-at-rest"` (an jedes animierte Element, wie oben, kein Container) und friert ein (das Herz im Footer auch); Zustandsanzeigen (Fehler-Wackeln, Tipp-Puls, knappe Uhr) bekommen die Klasse nicht. Eigene `requestAnimationFrame`-Deko hält bei `rest` an. Zeigt das Spiel von selbst etwas Wichtiges, zählt `Kit.poke()` als Eingabe. Soll nur ein Bildschirm ruhen, im CSS eingrenzen (`.kit-resting #screen-game .sky`). In Thermikdoku: 6 statt 362 gezeichnete Bilder in 3 s.

## Audio

Alles entsteht live mit WebAudio, ohne Dateien. Effekte und Musik laufen über eigene Busse, deren Lautstärke die Einstellungen regeln. Beide Busse haben Hall und Echo. Anhören lässt sich alles in der Factory unter **Klangprobe** (`/klangprobe.html`).

**Schlafen bei Stille (Kit 1.21):** Ein laufender AudioContext hält das Audiogerät offen, auch wenn nichts klingt. Nach `Kit.audio.sleepAfter` Sekunden (Standard 6) ohne Klang, ohne Musik und ohne Eingabe, und nur wenn am Ausgang wirklich Stille ist (Hall und Echo ausgeklungen, auch eigene Klänge), legt das Kit ihn schlafen. Wach wird er beim nächsten `pointerdown`/`keydown` (also vor dem `click`, der meist den Klang auslöst), bei jedem Klang und bei jedem Zugriff auf `Kit.audio.ctx`. Im Schlaf steht die Uhr des Kontexts, ein Klang, der ihn weckt, beginnt mit dem Aufwachen und wird nicht abgeschnitten. Eigene Klänge also immer über `Kit.audio.ctx` holen (nicht den Kontext einmal merken und später direkt benutzen) oder vorher `Kit.audio.wake()` aufrufen; Klänge weit voraus mit `Kit.audio.play(…, { when })` planen, dann schläft er bis dahin nicht. `Kit.audio.sleepAfter = 0` schaltet das Schlafen ab.

Der Musik-Planer läuft 10× pro Sekunde und plant 0,3 s voraus (bis Kit 1.20: 40× pro Sekunde, 0,15 s). `section()` und `intensity()` greifen dadurch bis zu 0,3 s später.

### Effekte

`Kit.audio.fx(params)` ist ein Effekt-Generator im Stil von sfxr. Alle Angaben sind optional:

| Parameter | Bedeutung |
|---|---|
| `wave` | `square`, `sine`, `triangle`, `sawtooth`, `pulse25`, `pulse12` (Chiptune), `noise` |
| `f`, `f2`, `slide` | Start- und Zielfrequenz in Hz, Verlauf `'exp'` (Standard) oder `'lin'` |
| `a`, `s`, `d` | Einschwingen, Halten, Abklingen in Sekunden |
| `punch` | 0–1, kurzer Lautstärke-Kick am Anfang |
| `arp` | `{ t, mult }` oder Liste davon: Tonhöhe springt nach `t` Sekunden um Faktor `mult` (Münzklang) |
| `vib` | `{ rate, depth }` Vibrato, `depth` in Halbtönen |
| `harm` | 0–1, zweiter Oszillator eine Oktave höher |
| `lp`, `hp`, `q` | Tiefpass/Hochpass `{ f, f2, q }` mit optionalem Verlauf; `q` für Rauschen |
| `drive`, `crush` | 0–1, Sättigung bzw. Bitcrusher |
| `repeat` | `{ n, every, step }` wiederholt den Klang, `step` in Halbtönen (Power-up) |
| `vary` | Zufällige Tonhöhe ± Halbtöne, damit Wiederholungen nicht gleich klingen |
| `vol`, `verb`, `echo`, `pan`, `duck` | Lautstärke (etwa 0,05–0,15), Hall, Echo, Panorama, Musik kurz leiser |

`Kit.audio.preset('coin', 42)` würfelt passende Parameter, gleicher Seed bedeutet gleicher Klang. Das ist ein guter Ausgangspunkt: Parameter übernehmen und anpassen. Eigene Effekte am besten in `Kit.init({ sounds: { name: params } })` sammeln und als `Kit.audio.sfx.name({ pitch })` abspielen. Ein Name eines fertigen Effekts (`click`, `pop`, `good`, `bad`, `whoosh`, `combo`, `win`, `lose`, `toggle`) ersetzt diesen im ganzen Spiel (Kit 1.9): `sounds: { click: { wave: 'noise', f: 2400, … } }` macht jedes `Kit.audio.sfx.click()` zum eigenen Klang. Die alten Argumente wirken weiter: `pop(pitch)` als Tonhöhe, `combo(n)` steigt mit n, `toggle(false)` klingt tiefer.

### Instrumente

`Kit.audio.play(name, { note: 'E5', dur: 0.2 })` spielt eine Note. Mitgeliefert sind melodische Instrumente (`pluck bell kalimba marimba epiano organ pad strings lead flute chip chipLead bass subBass chipBass`) und Drums (`kick snare clap hat openHat shaker tom block`). Eigene Instrumente: `Kit.audio.instrument('meinBass', { extends: 'bass', filter: { f: 400, env: 1200, d: 0.1, q: 8 } })`. Die Felder stehen oben in `audio.js`.

### Musik

**Generiert:** `music: { bpm, scale, root, mood, seed }` erzeugt ein Stück mit Akkordfolge, Bass, Flächen, wiederkehrendem Motiv und Drums. Mögliche Werte für `mood`: `happy calm tense epic dreamy chip`. Für `scale`: `major minor pentatonic minorPentatonic dorian lydian harmonicMinor`. Mit `seed` klingt es bei jedem Laden gleich.

**Komponiert:** Ein Song in `Kit.init({ music: song })` oder `Kit.audio.music.song(song)`:

```js
{
  bpm: 118, swing: 0.1,                    // swing 0–0.5
  tracks: {                                // Spuren: Instrument, Lautstärke, Hall, Echo, Panorama
    bass: { inst: 'bass' },
    lead: { inst: 'pluck', echo: 0.25, level: 0.5 },   // level: erst ab dieser Intensität hörbar
    pad:  { inst: 'pad', verb: 0.3 },
    kick: { inst: 'kick', level: 0.3 }, snare: { inst: 'snare', level: 0.3 }, hat: { inst: 'hat', level: 0.3 },
  },
  patterns: {                              // ein Takt = 16 Sechzehntel (länger geht auch)
    beat: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xx' },
    A:    { bass: 'C2 - . C2 . . G1 - C2 - . C2 . . E2 .', lead: 'E5 . G5 . C6 - - . B5 . G5 . E5 - . .',
            pad:  'C4,E4,G4 - - - - - - - - - - - - - - -' },
  },
  sections: {                              // Takte, 'A+beat' = beide Muster gleichzeitig
    intro: { bars: ['A', 'A'], next: 'main' },
    main:  ['A+beat', 'B+beat'],           // Liste = Endlosschleife
  },
  start: 'intro',
}
```

Notation für melodische Spuren (mit Leerzeichen getrennt): `C4` Note, `F#3`/`Bb2` mit Vorzeichen, `C4,E4,G4` Akkord, `-` vorige Note halten, `.` Pause, `!` betont, `?` leise. Drum-Spuren haben ein Zeichen pro Schritt: `x` Schlag, `X` betont, `o` leise, `.` Pause.

**Musikdateien:** Für ein Titelthema oder große Momente kann statt der Synth-Musik eine echte Aufnahme laufen (z.B. von imagegen `create_music`, als `.m4a`, das spielt auch Safari). `Kit.audio.music.track('assets/music/title.m4a')` blendet über, die Synth-Musik pausiert solange (spart Akku); `Kit.audio.music.track(null)` blendet zurück. Lautstärke-Einstellung und `duck()` gelten auch für die Datei. Die Datei in `self.PRECACHE` in `sw.js` eintragen. Soll ein Stück endlos laufen, ohne dass man den Übergang hört: von assetgen nahtlos machen lassen (`create_music` mit `loop`, oder `loop_music` für eine vorhandene Datei); die Schleifenpunkte stehen dann in `assets/music/<name>.json` und kommen als `{ loopStart, loopEnd }` in `track()`, der Teil davor läuft einmal als Intro. Im Spiel selbst bleibt meist die Synth-Musik, weil sie auf `section()` und `intensity()` reagiert.

Steuerung im Spiel:
- `music.section('boss')` wechselt am Taktende, `music.current` ist der aktuelle Abschnitt.
- `music.intensity(0–1)` blendet Spuren nach ihrem `level` ein und aus. Beim generierten Stück kommt die Kick ab 0.25, die übrigen Drums ab 0.4, die Melodie ab 0.5 und das Arpeggio ab 0.8 dazu. Gut für ruhigen Startbildschirm und mehr Druck im Spiel.
- `music.layer('lead', 0)` blendet eine Spur gezielt aus. `music.tempo(140)` ändert das Tempo.

## Sprites

Gemalte Animationen (zum Beispiel vom Bild-Generator imagegen) sind Streifen: gleich große Frames waagerecht nebeneinander in `<name>.webp`, dazu `<name>.json` mit `frames`, `frameWidth`, `frameHeight`, `fps` und dem Fußpunkt `anchorX`/`anchorY` (Pixel im Frame, auf der Bodenlinie). Eine Figur fasst ihre Bewegungen in einer Übersicht zusammen, z.B. `assets/anim/samuel.json`:

```json
{ "character": "samuel", "default": "stand",
  "moves": {
    "run":  { "src": "samuel-run.webp", "frames": 10, "frameWidth": 205, "frameHeight": 256, "fps": 12, "anchorX": 106, "anchorY": 255, "loop": true },
    "fall": { "src": "samuel-fall.webp", "frames": 12, "frameWidth": 231, "frameHeight": 256, "fps": 12, "anchorX": 114, "anchorY": 255, "loop": false } } }
```

```js
const sam = await Kit.sprite.load('assets/anim/samuel.json');
// oder ohne Übersicht: Kit.sprite.load({ run: 'assets/anim/samuel-run', fall: { src: 'assets/anim/samuel-fall', loop: false } }, { default: 'run' })

sam.play('run', { speed: 1.4 });          // Schleife; gleiche Bewegung erneut = läuft weiter, { restart: true } = von vorn
sam.play('fall', { onEnd: () => … });     // einmalige Bewegung (loop: false) meldet ihr Ende
sam.seek(jumpProgress);                    // Frame nach Fortschritt 0–1, z.B. dem Sprungverlauf; hält die Uhr an
sam.update(dt);                            // in requestAnimationFrame, dt in Sekunden (auch bei Pause einfach nicht aufrufen)
sam.draw(ctx, x, groundY, { height: 112, flip, alpha, rotate, squash }); // x/groundY = Fußpunkt
sam.width(112);                            // gezeichnete Breite, z.B. für Kollisionen
menu.append(sam.el('stand', { height: 90 })); // als DOM-Element per CSS, für Startbildschirm und Dialoge
```

| Was | Wofür |
|---|---|
| `sam.current`, `sam.frame`, `sam.done`, `sam.names` | Aktuelle Bewegung, Frame, ob eine einmalige Bewegung fertig ist, alle Bewegungen |
| `sam.speed` | Tempo-Faktor, z.B. an die Laufgeschwindigkeit koppeln |
| `"reduce": "still"` in der Übersicht | Bei „Animationen reduzieren“ das erste Frame zeigen (Standard: halbes Tempo) |
| `"baseHeight"` in der Übersicht (Kit 1.8) | Fester Maßstab pro Figur (assetgen mit `fit: "character"`): `height` beim Zeichnen meint dann den Standard-Frame, Bewegungen mit höheren Frames (Sprung, Schwert) werden passend größer. Ohne `baseHeight` wird jede Bewegung auf `height` gebracht |
| `Kit.sprite.files(src)` | Alle Dateien einer Übersicht, z.B. zum Prüfen der `sw.js`-Liste |

Die Bewegung steckt in den Frames: zusätzliches Wippen, Kippen oder Stauchen im Code nur dezent. Übersicht und Streifen in `self.PRECACHE` in `sw.js` eintragen.

`sam.el()` liefert seit Kit 1.20 `<span class="kit-sprite"><i></i></span>`: Die Hülle schneidet ein Frame aus, der Streifen `<i>` wandert per `transform` und läuft damit auf der Grafikkarte. Spiegeln (`el.style.transform = 'scaleX(-1)'`), Anhalten (`el.style.animationPlayState = 'paused'`) und Größe gehören an die Hülle; der Streifen erbt den Pausenzustand. Sprites in inaktiven Bildschirmen hält das Kit selbst an, andere unsichtbare (z.B. unter `opacity: 0`) das Spiel.

## Android-App, Werbepausen und „Werbung entfernen“ (Kit 1.11)

Die **Werft** (`../werft`) baut ein Spiel als Android-App (Capacitor): Die Spieldateien liegen in der App, dazu `werft.js` (AdMob, Google-Play-Kauf, Einwilligung, Live-Updates). Das Kit erkennt die App an `window.Werft.app` (`Kit.app === 'play'`, Klasse `kit-app` am `<html>`) und

- blendet Ko-fi, „Als App installieren“ und den Little-Lift-Games-Link aus (Klasse `kit-no-app`),
- zeigt in den Einstellungen „Werbung entfernen – {Preis}“, „Käufe wiederherstellen“ und „Datenschutz-Einstellungen (Werbung)“, sobald die App das anbietet,
- zeigt einen Datenschutztext mit AdMob und Kauf, registriert keinen Service Worker und zählt Aufrufe unter `/<id>/app/…`.
- zeigt unten in den Einstellungen die Version (Live-Update); Antippen zeigt Build, Werft- und Kit-Version und das Werft-Protokoll (`Werft.log`: Start, Live-Updates, Werbepausen), Kit 1.11.2/1.11.3.

Im Browser (Website, littlelift.games) passiert nichts davon. `?app=play#privacy` zeigt im Browser den vollständigen App-Datenschutztext, das ist die Datenschutz-URL für Google Play und AdMob.

**Werbepausen:** An natürlichen Pausen

```js
await Kit.ads.break('level-done'); // danach geht es weiter
```

Nie beim Start, nie mitten im Spiel. Außerhalb der App, ohne AdMob-Einstellung oder nach dem Kauf von „Werbung entfernen“ kommt sofort `{ shown: false }` zurück. Abstände, Pause von Ton und Spiel (`Kit.on('pause')`) übernehmen Kit und Werft. `Kit.on('removeAds', …)` meldet einen Kauf.

## Belohnung gegen Video (Kit 1.29)

Der Spieler startet selbst ein Video und bekommt dafür etwas, das im Spiel ohnehin knapp ist: einmal Weiterspielen nach Game Over, einen Tipp, doppelte Münzen am Rundenende, einen Zug zurück. AdMob nennt das „Anzeige mit Prämie“ (Rewarded Ad).

```js
const btn = Kit.rewards.bind(document.querySelector('#continue')); // in der App mit Werbung steht „▶ Video“ dahinter
btn.addEventListener('click', async () => {
  const { granted } = await Kit.rewards.offer('continue');
  if (granted) { continuesLeft--; resume(); } // sonst: Video abgebrochen, nichts passiert
});
```

- **Wo es ein Video gibt:** nur in der App aus der Werft, mit Werbung, ohne „Werbung entfernen“, mit Einwilligung und einem Anzeigenblock „Prämie“ (store.json `admob.rewarded`). Dann pausieren Ton und Spiel wie bei der Werbepause (`Kit.on('pause')`).
- **Überall sonst gibt es die Belohnung direkt, ohne Video:** im Browser (bleibt werbefrei), nach dem Kauf von „Werbung entfernen“, ohne Einwilligung und wenn gerade kein Video zu haben ist (offline, keine Anzeige). Das Spiel ist darum überall gleich ausbalanciert.
- `offer()` gibt `{ granted, viaAd }` zurück. `granted` ist nur dann false, wenn der Spieler das Video abgebrochen hat oder schon eins läuft.
- `Kit.rewards.viaAd`: kommt beim Einlösen gerade ein Video? `bind(el)` hängt die Markierung „▶ Video“ als `::after` an (Klasse `kit-reward-ad`, Text aus `data-kit-video`), sie bleibt stehen, wenn das Spiel den Knopftext neu setzt. Eigenes `::after` an diesem Knopf vermeiden.
- **Das Limit hält das Spiel**, z.B. einmal Weiterspielen pro Runde, drei Tipps pro Rätsel. Das Kit kennt keine Runden.
- Nach einem Video kommt im Mindestabstand keine Werbepause (Werft 14).

Regeln für gute Stellen stehen in `rules/RULES.md` („Belohnung gegen Video“).

### Vorlage: gratis mit Wartezeit, dazwischen gegen Video (Kit 1.31)

Für eine Hilfe, die es bisher kostenlos gab und die man leicht zu oft nimmt (Zusatzplatz, Tipp, Joker): alle paar Minuten bleibt sie gratis, dazwischen kann der Spieler sie mit einem Video holen. Wer wartet, verliert nichts. Vorbild ist die gesperrte Bucht in Shuttle Jam (3 Minuten).

```js
const bay = Kit.rewards.cooldown('bay', 3 * 60_000); // nach Kit.init; Zeitpunkt übersteht Neustarts
bay.bind(knopf);   // „▶ Video“ nur, solange gewartet wird, springt bei 0 von selbst um
bay.ring(symbol);  // DOM: gelber Ring um das Symbol füllt sich, ▶-Plakette unten rechts, Hüpfer, wenn wieder gratis
// Canvas statt DOM, je Bild: Kit.rewards.drawRing(ctx, x, y, r, bay) (zeichnet nur während der Wartezeit)
bay.onReady(() => Kit.audio.sfx.pop?.()); // optional: Ton oder Funken, wenn wieder gratis
knopf.addEventListener('click', async () => {
  if ((await bay.take()).granted) oeffnen(); // gratis (startet die Wartezeit neu) oder nach dem Video; Abbruch = nichts
});
// Im Dialog die Wartezeit nennen und live runterzählen: bay.wait() > 0 ? t('…in {t}', { t: bay.label() }) : t('…kostenlos')
```

- **So sieht es aus:** Am Symbol der Hilfe (Schloss, Glühbirne, …) zeigt ein Ring, wie lange es noch dauert, und eine kleine ▶-Plakette, dass es gerade ein Video kostet. Ist die Hilfe wieder gratis, verschwinden beide und das Symbol hüpft einmal. Keine Ziffernuhr am Symbol, die Zahl steht nur im Dialog, und dort zählt sie sekündlich runter und springt bei 0 auf „kostenlos“ um.
- **Im Browser und nach „Werbung entfernen“** gibt es keine Wartezeit, keinen Ring und kein „▶ Video“: immer gratis.
- `ring(el)` nutzt `::before`/`::after` des Elements, Farben über `--kit-cd-color`, `--kit-cd-track`, `--kit-cd-badge`. `drawRing` nimmt `{ color, track, badge, width }`.
- Wartezeit 2–5 Minuten. Die Zeit im Code ist nur der Standard: In der Werft lässt sie sich je App und Name einstellen (Reiter „Werbung“ → „Wartezeiten für Gratis-Hilfen“, Kit 1.32), sie kommt per Live-Update in die App. Darum einen sprechenden, festen Namen nehmen (`'bay'`, `'hint'`) und `ms` als einfachen Ausdruck schreiben (`3 * 60_000`), damit die Werft den Standard lesen kann. Die Store-Texte dürfen die Hilfe danach nicht mehr „kostenlos“ nennen (Werft → Store-Eintrag → ändern lassen).

## Hinweis auf die App bei Google Play und im App Store (Kit 1.17, 1.23)

Im Browser sind die Spiele werbefrei, Einnahmen bringt nur die App. Darum zeigt das Kit Besuchern **im Browser und in der installierten Web-App**, dass es das Spiel als App gibt: auf **Android** bei Google Play („App bei Google Play“), auf **iPhone und iPad** im App Store („App im App Store“):

- **Hinweis beim Start** (nach dem Startbild, unten): Store-Logo, Knopf „App bei Google Play“ bzw. „App im App Store“, Kreuz. Höchstens einmal am Tag. Der erste Tipp ins Spiel blendet ihn aus, das Kreuz oder ein Klick auf den Knopf 14 Tage lang. Nicht in der installierten Web-App.
- **Footer:** Link „App bei Google Play“ bzw. „App im App Store“ statt „Als App installieren“.
- **Einstellungen:** Knopf mit Store-Logo über „Als App installieren“.

Paketname und Apple-ID sucht das Kit im eigenen `manifest.webmanifest` (`"related_applications": [{ "platform": "play", "id": "<paketname>" }, { "platform": "itunes", "id": "<apple-id>" }]`). Das trägt Karakuri beim Deploy ein, sobald die App im jeweiligen Store öffentlich ist, und deployt das Spiel neu, wenn die Werft es meldet. Weil das Manifest auf derselben Adresse liegt wie das Spiel, klappt das auch offline und hinter Netzfiltern, die littlelift.games sperren (Schulen, Firmen). Für Google Play fragt das Kit sonst `https://littlelift.games/play.json` (`{ "<spiel-id>": "<paketname>" }`, baut die Website aus ihrer `games.json`, die die Werft pflegt), höchstens einmal am Tag, ohne Treffer stündlich, und merkt sich die Antwort (`<id>:play`). Das Spiel muss nichts einbauen. Nie in der App selbst und nie am Desktop. Klicks zählt GoatCounter unter `play/<spiel>/…` bzw. `appstore/<spiel>/…`.

| | |
|---|---|
| `Kit.init({ play: false })` | Hinweis für dieses Spiel abschalten |
| `Kit.init({ play: { banner: false } })` | Nur den Hinweis beim Start abschalten (das Spiel zeigt ihn an eigener Stelle); Footer und Einstellungen bleiben. `Kit.playUrl` und `Kit.playId` bzw. `Kit.appleId` sind danach gesetzt |
| `Kit.init({ play: { apple: '1234567890' } })` | Apple-ID festlegen, ohne das Manifest zu fragen |
| `Kit.init({ play: 'dev.wust.spiel' })` | Paketname festlegen, ohne die Liste zu fragen |
| `?kit-play=dev.wust.spiel` | Testen: zeigt alles für Google Play auf jedem Gerät und bei jedem Laden; `?kit-play=0` nie |
| `?kit-apple=1234567890` | Testen: dasselbe für den App Store |

Klicks zählt GoatCounter als Ereignis `play/<spiel-id>/<banner|footer|settings>`, das Erscheinen des Hinweises beim Start (höchstens einmal am Tag) als `play/<spiel-id>/shown` („Google-Play-Hinweis gezeigt“). Klickrate des Hinweises = `banner` durch `shown`. Der Store-Link trägt `referrer=utm_source=browsergame`, damit die Installationen in den Play-Berichten (Werft, Herold) getrennt erscheinen.

## Wiederkehr und Fortschritt (Kit 1.18, erweitert in 1.22)

Kommen neue Spieler wieder, wie weit kommen sie, wie oft und wie lange spielen sie? Das Kit zählt das als GoatCounter-Ereignis, ohne Kennung und nur an Schwellen. Bis auf `Kit.stats.level(n)`, `Kit.stats.win()` und `Kit.stats.round()` ohne Zutun des Spiels. `<kanal>` ist `web`, `app` oder `ios`.

| Ereignis | Bedeutung |
|---|---|
| `ret/<spiel>/<kanal>/d<N>` | Das Spiel wurde N Tage nach dem ersten Start geöffnet, N = 0, 1, 3, 7, 14, 30, 60, 90. Je Gerät höchstens einmal am Tag. |
| `win/<spiel>/<kanal>/<N>` | Das N-te Level ist gewonnen, N = 1, 3, 5, 10, 20, 30, 50, 100, 200. Je Gerät einmal. Ein Sieg ist jeder Aufruf von `Kit.stats.win()` (Kit 1.27; bis 1.26 zählte `Kit.review.moment()`). |
| `round/<spiel>/<kanal>/<N>` | Die N-te Runde ist zu Ende gespielt (Flug, Lauf, Partie, gewonnen oder nicht), N = 1, 3, 5, 10, 20, 30, 50, 100, 200, 500. Gemeldet vom Spiel mit `Kit.stats.round()`, je Gerät einmal (Kit 1.28). |
| `days/<spiel>/<kanal>/<N>` | Das Gerät hat an N verschiedenen Kalendertagen gespielt, N = 2, 3, 5, 7, 10, 15, 20, 30, 50, 100. Je Gerät einmal (Kit 1.22). |
| `level/<spiel>/<kanal>/<N>` | Level N wurde begonnen, gemeldet vom Spiel mit `Kit.stats.level(n)`. Je Gerät und Level einmal (Kit 1.22). |
| `time/<spiel>/<kanal>/<M>` | M Minuten gespielt in einer Sitzung, M = 1, 3, 5, 10, 20, 30, 60. Nur sichtbare Zeit; eine Sitzung endet nach 30 Minuten unsichtbar oder beim Schließen. Je Sitzung einmal (Kit 1.22). |
| `ver/<spiel>/<kanal>/<V>` | Version V läuft auf dem Gerät: `Kit.init({ version: '1.4.0' })`, in der App sonst die Version aus der Werft (`werft.json`, `web`). Ohne Version kein Ereignis. Je Gerät und Version einmal (Kit 1.22). |

**Level melden:** Spiele mit nummerierten Leveln rufen beim Start eines Levels `Kit.stats.level(n)` auf (1 = erstes Level), auch beim Wiederholen: Das Kit zählt jedes Level nur einmal je Gerät. Daran sieht die Werft, bei welchem Level Spieler aufhören. Endlosspiele ohne Level, Rätsel mit frei wählbaren Puzzles ohne Reihenfolge und Spiele mit zufälligen Runden lassen es weg; `win/` zählt dort weiter die Siege.

```js
function startLevel(n) {
  Kit.stats.level(n); // n = 1, 2, 3 …
  // …
}
```

**Sieg melden (Kit 1.27):** Ist ein Level gewonnen, ruft das Spiel sofort `Kit.stats.win()` auf, in derselben Funktion, die den Sieg feststellt, vor Animationen, Wartezeiten und Gewinn-Dialog. Nicht in einem `setTimeout`, nicht nur wenn der Dialog noch offen ist: Wer schnell weitertippt, hat trotzdem gewonnen. Ein neuer Rekord ohne gewonnenes Level ist kein Sieg (Endlosspiele ohne Level rufen `win()` gar nicht auf). Wiederholt jemand ein schon gewonnenes Level, zählt es wieder: `win/…/N` heißt „N Siege“, nicht „N verschiedene Level“. `Kit.review.moment()` ist davon getrennt und zählt nichts mehr.

```js
function onLevelWon() {
  Kit.stats.win();                      // sofort
  showWinDialog();                      // Animationen, Sterne …
  // später, wenn der Dialog steht: Kit.review.moment('level-won')
}
```

**Runden melden (Kit 1.28):** Spiele ohne Level oder mit seltenen Siegen (Endlosspiele, Flüge, Läufe) rufen am Ende jeder Runde `Kit.stats.round()` auf, sobald das Ergebnis feststeht, einmal je Runde, gewonnen oder nicht. Wie eine Runde heißt, sagt `Kit.init({ rounds: 'Flüge' })` (Standard „Runden“); die Werft zeigt den Namen unter „Wie weit kommen sie?“ statt „Level“. Geräte, die das Spiel vor Kit 1.28 hatten, zählen ihre Runden ab dem Update.

```js
await Kit.init({ /* … */ rounds: 'Flüge' });
function onFlightOver() {
  Kit.stats.round();                    // jede Runde, auch ohne Sieg
  if (reachedGoal) Kit.stats.win();     // Siege weiter wie bisher
}
```

**Auswerten:** Wiederkehr an Tag 1 = `d1` von heute geteilt durch `d0` von gestern (Tag 7: `d7` von heute durch `d0` von vor sieben Tagen). Über einen längeren Zeitraum reicht die Summe `d1` durch die Summe `d0`. `d0` ist zugleich die Zahl der neuen Spieler. `win/`, `round/` und `level/` zeigen als Trichter, wo Spieler aussteigen, `days/` wie oft sie wiederkommen, `time/` wie lange eine Sitzung dauert (`time/…/1` ist zugleich die Zahl der Sitzungen von mindestens einer Minute), `ver/` wie schnell eine neue Version ankommt.

Der Tag des ersten Starts, die Spieltage, die Siege, die Runden, die schon gezählten Level und die zuletzt gezählte Version liegen nur auf dem Gerät (`<id>:stats`, „Fortschritt löschen“ lässt sie stehen), die Spielzeit der Sitzung nur im Tab (`sessionStorage`, `<id>:session`; so setzt ein Tab, den Android im Hintergrund verworfen hat, dieselbe Sitzung fort). Geräte, die das Spiel schon vor Kit 1.18 hatten, zählen bei `ret`, `win`, `days` und `level` nicht mit: Ihr erster Tag ist unbekannt, sie würden die neuen Spieler verfälschen. Geräte aus Kit 1.18–1.21 zählen bei `days` nicht mit (ihre bisherigen Spieltage sind unbekannt), außer sie haben am Tag des Updates zum ersten Mal gespielt. Spielzeit und Version zählen für alle Geräte. Nie gezählt wird Automatisierung (Showcase, Videos, Prüfung) und in der Android-App Googles Testgeräte (Pre-Launch-Bericht, Firebase Test Lab; `Kit.testDevice`, sobald die Werft `Werft.testLab = true` setzt): dort lädt das Kit den Zähler gar nicht. Ist der Zähler beim Start nicht erreichbar (offline), werden `ret` am selben Tag, `days` und `ver` beim nächsten Start nachgeholt, `level` beim nächsten Start dieses Levels. Der Datenschutztext (`legal.js`) nennt die Zählung. Abschalten: `Kit.init({ stats: false })`.

`Kit.countEvent(pfad, titel)` zählt ein eigenes Ereignis und wartet dafür, bis der Zähler geladen ist.

**Titel in GoatCounter (Kit 1.19.1):** Unter jedem Pfad steht „Spiel · Kanal“, bei Ereignissen dazu, was passiert ist, z.B. `Liquid Cats · Browser` (`/liquid-cats`), `Liquid Cats · Android-App` (`/liquid-cats/app`), `Liquid Cats · Browser · neuer Spieler` (`ret/liquid-cats/web/d0`), `… · wieder da nach 7 Tagen` (`d7`), `… · 10 Level geschafft` (`win/…/10`). Browser und App schließen sich aus; `ret/`, `win/`, `days/`, `level/`, `time/`, `ver/`, `kofi/` und `play/` sind Ereignisse derselben Besucher, keine zusätzlichen. Eigene Ereignisse bekommen denselben Titel mit `Kit.countTitle('was')`.

## Levelsprung und „Alles freischalten“ für den Herold (Kit 1.30)

Der Herold kann jedes Spiel im Browser spielen und aufnehmen („Im Herold spielen und aufnehmen“). Damit man dort direkt in ein bestimmtes Level springen oder alles freischalten kann, meldet das Spiel nach `await Kit.init(…)` einen Entwicklerzugang an. Das Kit merkt ihn sich nur (`Kit.devApi`); für Spieler ändert sich nichts. Aufruf immer mit `?.`, dann geht es auch mit älterem Kit (der Herold stellt `Kit.dev` dann selbst bereit):

```js
Kit.dev?.({
  levels: () => LEVELS.map((l, i) => ({ id: i, name: String(i + 1) })), // alle Level in Spielreihenfolge
  start: async (id) => { /* offene Dialoge zu, ihre close-Handler abwarten */ startLevel(id); },
  unlockAll: () => { /* Fortschritt über die eigenen Kit.store-Schlüssel setzen */ renderHome(); },
  current: () => (screen === 'game' ? levelIdx : null), // optional
});
```

- `levels()`: alle spielbaren Level in Spielreihenfolge, bei Welten oder Räumen flach hintereinander. `id` ist ein beliebiger JSON-Wert, den `start` nimmt; `name` eine kurze Beschriftung („12“, „2-5“, „Farmland · 1“). Endlos und Tagesrätsel gehören nicht in die Liste. Spiele ohne Level lassen `levels` und `start` weg.
- `start(id)`: startet das Level von jedem Bildschirm aus, auch wenn es gesperrt ist, genau wie aus dem Menü: normaler Zufall (nicht der feste aus `#debug`), Einführungen und Lernkarten wie sonst. Offene Dialoge vorher schließen und ihre close-Handler abwarten, sonst schickt etwa ein Siegdialog das Spiel gleich danach ins Menü.
- `unlockAll()`: setzt den Fortschritt dauerhaft so, dass alle Level, Welten und Modi im Menü offen sind, in derselben Form, die das Spiel selbst speichert (Variablen im Speicher mit anpassen). Nur so viel, wie die Freischaltregeln verlangen, keine erfundenen Rekorde oder vollen Sterne; bessere Ergebnisse bleiben. Danach das sichtbare Menü neu zeichnen. Spiele ohne Levelmenü (nur „weiter beim nächsten Level“) lassen `unlockAll` weg.
- `current()`: optional, die `id` des gerade gespielten Levels, sonst `null`.

## Bewertung im Play Store (Kit 1.16)

In der Android-App fragt das Kit über die **Google Play In-App Review API** nach einer Bewertung. Der Dialog ist der von Google (Sterne und Text, ohne die App zu verlassen). Das Spiel meldet nur positive Momente:

```js
// nach einem geschafften Level, wenn der Gewinn-Dialog steht; nie nach einem Scheitern
Kit.review.moment('level-won');
```

Das Kit entscheidet, ob es wirklich fragt:

- erst ab der **Schwelle des Spiels**: so viele positive Momente (`wins`, Standard 3) oder ein positiver Moment ab dem soundsovielten Spieltag (`days`, Standard 2), was zuerst kommt,
- dann **einmal pro Installation**, danach frühestens nach `cooldownDays` (Standard 30) beim nächsten positiven Moment wieder,
- ohne Vorfrage („Gefällt dir das Spiel?“) und ohne Belohnung, beides verbietet Google.

Einstellen je Spiel in `Kit.init`:

```js
await Kit.init({ …, review: { wins: 5, days: 3, cooldownDays: 30 } }); // review: false fragt nie
```

`wins: 0` oder `days: 0` schaltet die jeweilige Bedingung ab. Gemerkt wird der Stand je Installation (`<id>:review`, „Fortschritt löschen“ lässt ihn stehen). Ob Google den Dialog wirklich zeigt (eigenes Kontingent, schon bewertet), erfährt die App nicht; `moment()` gibt `{ requested }` zurück, sobald es weitergehen kann. Im Browser, auf der Website und in der iOS-App ist der Aufruf ein No-op (`{ requested: false }`). Siege zählt `moment()` seit Kit 1.27 nicht mehr, dafür ruft das Spiel beim Sieg sofort `Kit.stats.win()` auf (siehe „Wiederkehr und Fortschritt“).

**Voraussetzung:** Werft 7 und ein neuer App-Build. Das native Plugin (`WerftReview`, Bibliothek `com.google.android.play:review`) baut die Werft in jede App ein (abschalten mit `"review": false` in `store.json`). Ein Live-Update bringt es nicht in eine alte App; dort bleibt `Kit.review.available` falsch und nichts passiert.

### Testen

1. **Im Browser:** In der Konsole `await Kit.review.moment('test')` gibt `{ requested: false }` zurück, `localStorage` bekommt keinen Eintrag `<id>:review`.
2. **Testbuild mit FakeReviewManager:** In der Werft „🧪 Testbuild“ (oder `node src/cli.js build <spielordner> --test`). Testbuilds nehmen den `FakeReviewManager`: Der Ablauf läuft vollständig durch, es erscheint aber **kein** Dialog. APK installieren (`adb install -r …-test.apk`), in Chrome `chrome://inspect` öffnen und in der Konsole der App:
   ```js
   Kit.review.reset();                       // wie frisch installiert
   await Kit.review.moment('test');          // { requested: false } (1 von 3)
   await Kit.review.moment('test');          // { requested: false } (2 von 3)
   await Kit.review.moment('test');          // { requested: true }
   await Kit.review.moment('test');          // { requested: false }, Sperre 30 Tage
   Kit.review.state                          // { days, lastDay, moments, asked }
   ```
   Im Spiel genauso: drei Level gewinnen. In den Einstellungen die Versionszeile antippen, das Werft-Protokoll zeigt „Bewertung (…): Testablauf mit FakeReviewManager fertig“. Den Spieltag prüfen: `Kit.store.set('review', { ...Kit.review.state, lastDay: '2000-01-01' })`, App neu starten, ein Level gewinnen.
3. **Echter Dialog über Internal App Sharing:** Den echten Dialog zeigt Google nur in Apps, die aus Google Play installiert wurden, nie in einer per `adb` installierten APK. Die signierte AAB aus einem normalen Build (`werft/data/apps/<id>/out/<id>-<build>.aab`) in der Play Console unter **Interne App-Freigabe** hochladen (das ist keine Veröffentlichung), den Link auf dem Handy öffnen und installieren. Dafür muss im Play Store unter Einstellungen → Info die „Interne App-Freigabe“ an sein (vorher sieben Mal auf die Play-Store-Version tippen). Dann drei Level gewinnen: Der Dialog erscheint, Absenden ist dort gesperrt (so will es Google). Für einen zweiten Versuch App-Daten löschen oder neu installieren.
4. **Interner Testtrack** (nur wenn die App dort ohnehin läuft): Hier gilt Googles Kontingent nicht und Bewertungen lassen sich absenden. Das Konto muss in der Testerliste stehen, im Play Store das Hauptkonto sein und die App aus dem Play Store geladen haben.

Für 3. und 4. gilt: ein normales Gmail-Konto (keine Firmenkonten), das die App noch nicht bewertet hat (sonst vorher die Bewertung im Play Store löschen), ein Gerät mit echtem Play Store.

Erscheint nirgends etwas: Werft-Protokoll ansehen (Fehler von Google stehen dort), Play Store aktualisieren, anderes Konto nehmen. In der Live-App zeigt Google den Dialog nach eigenem Kontingent und nicht bei jeder Anfrage.
