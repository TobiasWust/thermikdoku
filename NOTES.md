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
- Himmel folgt der echten Uhrzeit (Morgenrot, Tag, Abendrot, Nacht). Fest Tag, Nacht, Morgenrot oder Abendrot wählt man
  im Flugbuch (siehe unten), die Einstellung „Himmel“ gibt es seit Dezember 2026 nicht mehr. `?zeit=` geht weiter vor.
- Nachts 12 % Nachtblau über den Zonen (`--dim` an `.cell`). Nicht stärker: sonst Tinte < 4,5:1 auf der dunkelsten Zone.
  Farbenblind-Symbole 75 % Deckkraft (≥ 3:1 auf allen Zonen, Tag und Nacht; vorher 60 % = 2,8:1).
- Steuerung: Tippen setzt/entfernt ×, Doppeltippen setzt Schirm, Wischen setzt viele ×.
- Gemütlicher Doppeltipp (`isDoubleTap`): bis 10 Landungen zählt auf einem leeren Feld auch ein zweites Tippen nach 0,32 bis 1,2 s
  als Schirm. Auch auf einem ×: Sonst schalten Langsame dort endlos zwischen × und leer um (Bots: über 30-mal hintereinander). Wer das einmal auf einem richtigen Feld braucht, behält es (`store.slowTap`). Ausnahme: Feld ist durch einen Schirm gesperrt, dann geht das × weg.
- Hinweis aufs Wischen (`noteSingle`): einmal pro Gerät nach sechs einzeln gesetzten ×, nur wer noch nie gewischt hat (`store.swiped`).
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

## Meer und große leichte Bretter (js/puzzle.js, 26.12.2026)
- Anlass: Vergleich mit 400 Meowdoku-Brettern (nur gelernt, keins übernommen). Dort bedeckt die größte Zone bei 10×10 rund
  ein Drittel des Bretts, bei uns war es gut ein Fünftel; unsere Zonen waren einander zu ähnlich.
- **Meer:** `SEA_CHANCE` (0,5) ab 7×7: Eine Zone wächst viel schneller (`SEA_WEIGHT`) und legt sich um die anderen.
  Schwierigkeit bleibt gleich, das Erzeugen wird bei großen Brettern eher schneller.
- **Große leichte Bretter:** `BIG_EASY_CHANCE` (0,15) in „Mittel“: 9×9 oder 10×10, nur Technik 1 und 2, immer mit Meer. Ein Schritt
  streicht dort viele Felder auf einmal. Gegenwind gibt dafür doppelt so viel Zeit (`bigFactor`), geteilt kommt es
  beim Freund ebenfalls als „Mittel“ an (`diffFor` in js/post.js).
- Eigener Zufall wie bei den Mustern; `{ pattern: false }` (Showcase) schaltet beides ab, die Showcase-Seeds bleiben gleich.

## Gewitterflug (26.12.2026)
- Nach neun Flügen ab „Mittel“ (`store.storm`, „Leicht“ zählt nicht und bekommt keinen) wird „Neuer Flug“ im Siegfenster zum
  Gewitterflug: gleiche Stufe, deutlich härter (`STORMS`, `generateStorm` in js/puzzle.js), doppelte Punkte, Regenbogen.
- Freiwillig: Übers Menü geht es normal weiter, das Gewitter wartet, bis es geschafft ist. Auch „Anderes Rätsel“ gibt ein normales.
- Gegenwind ist im Gewitter aus: Das Zeitlimit kommt aus normalen Flügen und wäre unfair.
- Das Rätsel wird schon einen Flug vorher gesucht (`store.pool['storm-…']`), auf langsamen Handys dauert das Sekunden.
- Himmel: `html.stormy` (nicht `storm`: so heißt die Himmelsfläche selbst) (`syncStorm`), nur solange das Brett offen ist. Regen sind 16 einzelne Tropfen, keine bewegte Vollbild-Ebene.
  Blitze leuchten nur sanft auf, nie der ganze Bildschirm. Aussehen vorher als Bild mit Tobias abgestimmt.

## Querformat und breite Bildschirme (26.12.2026)
- **Kein Handyrahmen mehr:** `Kit.init({ phoneFrame: false })`. Tobias: Thermikdoku funktioniert auch quer, der Rahmen kann weg.
  Rechner und Tablet zeigen das Spiel jetzt bildschirmfüllend. Hohe Fenster nutzen das gewohnte Hochformat-Layout
  (Brett höchstens 560 px, Menü, Flugbuch, Crew und Anleitung höchstens 440 px breit): Das passte ohne Änderung.
- **Flache Bildschirme** (`@media (min-aspect-ratio: 5/4) and (max-height: 700px)`, am Ende von css/style.css): Handy quer und
  flache Browserfenster. Vorher blieben dem Brett dort 30 px (Breite war `100dvh - 360px`). Jetzt: Brett in der Mitte über
  die volle Höhe, links Titel, Zeit und die drei Regeln untereinander, rechts Besatzung und Werkzeuge (im Ersten Flug der
  Pilot über der Sprechblase). Start: Logo und Titel links, Flüge rechts. Siegkarte zweispaltig, Rang-Karte und Truhe kleiner.
  Wer einen neuen Bildschirm oder ein neues Fenster baut, schaut es auch bei 844 × 390 an.
- Seitenränder achten auf die Kerbe quer (`--safe-l`, `--safe-r`).
- **App:** `manifest.webmanifest` hat `"orientation": "any"` (vorher `portrait`). Die Werft liest das beim Bauen
  (`src/android/build.js`, `src/ios/build.js`): Android und iPhone drehen erst mit dem **nächsten Store-Build** mit,
  ein Live-Update reicht dafür nicht. Bis dahin bleibt die App im Hochformat.
- **Flugregeln quer:** links das Beispielbrett, rechts die drei Regeln, die Bedienung und beide Knöpfe nebeneinander
  (Tobias am 26.12.: „sieht im Querformat noch doof aus“, vorher eine schmale Spalte zum Scrollen). Passt bei 844 × 390
  ohne Scrollen, geprüft mit den Texten aus 13 Sprachen.
- **Fenster quer:** Teilen zeigt das Blatt links und Text und Knöpfe rechts; Gegenwind hat einen kleineren Piloten und
  eine breitere Karte; alle Fenster sind enger gesetzt. Vorher ragten Teilen und Gegenwind unten aus dem Bild.
- Geprüft im Browser bei 375 × 812, 844 × 390, 1280 × 800 und 1366 × 650. Die Kit-Einstellungen scrollen quer in sich
  (so vom Kit gewollt). Nicht geprüft: ein echtes iPhone mit Kerbe, Crew-Bildschirm quer.

## Erster Flug (js/tutorial.js, umgebaut 24.12.2026)
- Anlass: Von 19 Starts des alten Ersten Flugs schafften 8 den ersten Schritt und 4 den ersten Sieg. Davor stand eine Tafel
  mit allen Regeln, danach 12 erzwungene Züge. **Der alte Aufbau („jeder einzelne Zug wird erklärt“) war ein Spielerwunsch
  von Tobias**; der Umbau weicht bewusst davon ab. Geblieben: startet von selbst, auch nach „Fortschritt löschen“.
- Jetzt: 4×4, kein Regeltext, kein Menü davor. Vier Schritte (`INTRO_STEPS`): das einzelne Feld zweimal antippen (erst ×, dann
  landet der Schirm) → die × in der Spalte darunter selbst setzen (ziehen oder einzeln tippen, `OWN_CROSSES`) → freies Feld der
  hellen Reihe zweimal antippen → zwei Schirme allein. Sobald der erste Schirm steht, erscheinen oben die drei Regeln;
  die übrigen × trägt das Spiel ein, sobald der Spieler seine eigenen gesetzt hat.
- **Seit 26.12.2026 wie im Spiel (Wunsch von Tobias):** Vom 24. bis 26.12. genügte im ersten Schritt ein einziges Tippen, und
  alle × kamen von selbst. Tobias nannte das einen Fehler („muss ich nur einmal anklicken“) und wollte, dass der Erste Flug
  erklärt, wie man × setzt: einfach tippen oder tippen und ziehen. Die Hand zeigt das Ziehen (`.coach-hand.drag`).
  Nach einem einzelnen Tipp aufs richtige Feld sagt die Blase „Ein Tipp setzt ein ×. Tippe noch einmal …“ (`tut.double`).
- **Tempo zählt im Ersten Flug nie:** Der alte erste Schritt verlangte einen Doppeltipp binnen 320 ms. Nach dem ersten × darf
  das zweite Tippen beliebig spät kommen. Das gilt weiter, auch für den ersten Schirm.
- Eigenes × auf einem richtigen Feld pulst (`waiting`), sonst sieht es aus wie die gesperrten Felder (Bots suchten dort über eine Minute).
- Der Schritt folgt nur aus dem Brett (`introStep`), passt also beim Fortsetzen. Jeder Zug bekommt eine Antwort (`introMove`):
  × oder richtiger Schirm wird gesetzt, sonst nennt die Blase den Grund. Ein falscher Schirm kann nie stehen, Fehler zählen nicht.
  Folge-× trägt das Spiel ab Schritt 3 selbst ein. Tippen auf ein × nennt immer den Grund.
- Überspringen steht immer oben rechts und führt direkt ins erste echte Rätsel. Kein Tierpilot, kein Combo-Schild im Ersten Flug.
- Sieg: zählt als **eine Landung** (`store.tut.won`), nicht in `stats.leicht` (15 s auf 4×4 wären dort eine ewige Bestzeit).
  `solvedTotal()` rechnet ihn mit. Wer schon Landungen hat und ihn aus den Regeln wiederholt, bekommt nichts doppelt.
- Startet erst nach `Kit.splashDone`; der Spielbildschirm steht schon darunter. Kit-Footer auch hier (`.intro-footer`),
  weil das für Neue der erste Bildschirm ist (Impressum, Pflichtprüfung).
- Alte Spielstände: Ein angefangenes 5×5 in `store.current.tut` bleibt mit allen Feldern, nur ohne Führung (`skipped`).
- GoatCounter je Gerät einmal: `tutorial/…/neu-start`, `neu-1`…`neu-4`, `neu-skip`, `neu-win`, dazu `neu-win-bis40s`,
  `-bis90s` oder `-langsam`. **Nicht mit dem alten `start` vergleichbar**: Früher zählte er erst nach dem Tippen auf „Leicht“,
  jetzt bei jedem neuen Gerät. Vergleichen: Anteil `neu-1` und `neu-win` an `neu-start`. **Ab 26.12.2026 ein Schritt mehr:**
  `neu-2` ist jetzt „eigene × gesetzt“; das alte `neu-2` heißt `neu-3`, das alte `neu-3` heißt `neu-4`. `neu-1` braucht jetzt
  zwei Tipper: Fällt sein Anteil an `neu-start` deutlich, war der eine Tipper besser und Tobias sollte es wissen.
- Danach drei sichere 5×5 (`generateFirstFlight`, Technik 1, dann höchstens 2) statt zufällig auch 6×6. In diesen Rätseln
  wackelt nach 14 s ohne Eingabe einmal der Tipp-Knopf.

## Crew (js/crew.js, 24.12.2026)
- Grund zum Wiederkommen: neun Tierpiloten kommen mit Landung 1, 2, 4, 7, 11, 16, 22, 30, 40 dazu und fliegen dann auf jedem
  Brett mit. Wer dabei ist, folgt nur aus `solvedTotal()`: Bestehende Spieler haben ihre sofort („Neu“).
- **Kein Datum, keine Serie, nichts verfällt.** Der frühere „Tagesflug“ wurde am 20.11.2026 entfernt (2618467), der Grund steht
  nirgends. Darum hier nichts, was an einen Tag gebunden ist.
- Antippen schickt einen Piloten in die Pause (`crew.off`). Aufstellung je Rätsel fest (`lineup`, Zufall aus `colorSeed`), der
  neueste Pilot fliegt sicher mit. Tiere behalten beim Zusammenstoß ihr Gesicht und bekommen einen Schweißtropfen.
- Himmel auf dem Startbildschirm (Wunsch 26.12.2026): In beiden Hintergrund-Schirmen sitzt je Runde ein zufälliges Mitglied
  der freigespielten Crew, der Mensch zählt als ein Mitglied (gleich oft wie jedes Tier, Schirmfarbe zufällig), auch schon beim
  Laden (vorher immer Mensch). Beide nie gleich. Der zweite (`.sky-glider.g2`, Bahn rechts→links) erst ab dem ersten Tier.
  `skyPick`/`skyCrew` in js/game.js, `renderHome` frischt auf. `crew.off` gilt hier nicht.
- Logo antippen (Überschlag): neuer Pilot aus sechs Schirmfarben oder, zu 45 %, einem freigespielten Tier (`logoPick`).
  Getauscht wird mitten in der Drehung (450 ms von 1 s, Bild vorher geladen), nicht danach. Wunsch 26.12.2026.
- Flugkarten im Startmenü (Wunsch 26.12.2026, „nimmt zu viel Platz“): nur Name und Stand, keine Schirm-Symbole, keine Größe,
  kein Ort. Ortsnamen (Übungshang, Hausberg, Alpenpass …) gibt es gar nicht mehr, auch im Spiel steht unter dem Titel nur
  „Flug Nr. n“ (Wunsch 26.12.2026). Zeitflug ist eine Karte im selben Raster neben Expedition (3×2), die Überschriften
  „Wähle deinen Flug“ und „Extras für deine Flüge“ sind weg (Extras nur noch als `aria-label`). Nicht wieder aufblähen.
- Start: Leiste statt Untertitel; auf niedrigen Bildschirmen mit allen Modi ein Knopf oben (`.crew-mini`).
- Bilder: ChatGPT über Codex, siehe `assets/src/PROMPTS.md`.
- Tierpiloten haben keine Namen, und der Mensch ist eine Karte in der Crew wie die Tiere (`HUMAN`): ein fester Platz, abwählbar. Wunsch von Tobias, 26.12.2026.
- Kein Kauf für Piloten: Das Paket „Nachtflieger“ hat Tobias am 26.12.2026 abgelehnt und es ist raus (alter Stand 7e1d3f5). Nicht wieder vorschlagen.
- Merkzettel außerhalb eines Rätsels (`crew.seen`, `tut.sent`) mit `save()` sichern, nicht `saveSoon()`: Das schreibt nur, solange
  ein Rätsel läuft; nach einem Sieg ging es verloren, das Schild „Neu“ kam wieder.
- Showcase: `erster-sieg` (4×4 bis zum ersten Tierpiloten) und `crew-brett` (8×8 mit Crew, dann Crew-Bildschirm) für Karakuri-Bilder und -Videos.
- Prüfen: `node --test tests/*.test.mjs` (Lösung, Sackgassen, sanfter Start, Crew, Texte, Bilder).

## Flugbuch (js/rang.js, js/schmuck.js, 26.12.2026)
Auftrag: mit den Pilotenrängen mehr Wiederspielwert schaffen. Tipp auf den Rang im Startbildschirm öffnet das Flugbuch.
- **Nur Aussehen zum Freispielen.** Sechs Arten, 27 Schmuckstücke: Himmel (Tag, Nacht, Morgenrot, Abendrot),
  Landschaft (Schneeberge, Küste, Wüste, Herbstwald), Gäste am Himmel (Heißluftballons, Vögel, Drachen, Schneeflocken),
  Farbwelt der Zonen (7 neue Paletten), Kreuz-Zeichen (Leucht-Kreuz, Wölkchen, Feder, Pfote, Punkt) und Funken
  (Sterne, Herzen, Blüten). Landschaft, Gäste und Kreuz-Zeichen kamen am 26.12.2026 dazu (Entwurf als Bild gezeigt,
  „Ja, alle 13“).
- **Jeder Rang ab 2 bringt genau eine Sache** (Wunsch 26.12.2026: „aufteilen, dass es mehr Ränge gibt, so dass
  jeder Rang immer noch eine Sache freispielt“): entweder eine Stufe, einen Modus, ein Extra oder eine Truhe mit einem
  Schmuckstück. Die Reihe steht in `PATH` in js/rang.js (Punkte, Sache); `RANKS` und `UNLOCK_RANK` werden daraus gebaut.
  Stufen und Modi öffnen bei denselben Punkten wie vor dem 26.12.2026 oder früher (Ohne Tipps bei 2.500 statt 3.000),
  ein Test hält die alte Tabelle als Obergrenze fest. Die Rangnamen hängen weiter an den alten Punkteschwellen
  (`RANK_NAMES`); Zwischenränge heißen „Hüpfer II“, „Hüpfer III“ (`roman()` in js/game.js, keine neuen Texte).
  Alte Spielstände behalten Punkte und Namen, nur die Rangnummer ist höher.
- **Schmuck kommt zufällig aus den Truhen** (Wunsch 26.12.2026: „müssen gar nicht an feste Ränge gebunden sein“,
  „gewichteter Zufall, halbwegs gleich verteilt“). `pick()` in js/rang.js: nie zweimal hintereinander dieselbe Art,
  solange eine andere noch etwas hat, und eine Art, von der noch viel fehlt, kommt deutlich eher dran (Anteil des
  Fehlenden hoch 8). Durchgerechnet mit sechs Arten: nach acht Truhen in 92 % der Fälle von jeder Art etwas.
  Es gibt 36 Ränge; bis dahin (65.000 Punkte) genau so viele Truhen wie Schmuckstücke (27, ein Test prüft das).
  Für die 13 neuen Stücke kamen Truhen-Ränge zwischen den alten dazu, damit sie nicht erst ganz am Ende kommen.
  Auch jeder Rang danach ist ein Truhen-Rang
  (`isChest`), bringt aber nur etwas, solange noch Schmuck fehlt.
  **Neues Schmuckstück: in `ITEMS` eintragen, Aussehen und Bildchen in js/schmuck.js, Name in i18n (`art.name`).**
  Es landet dann von selbst in den Truhen; wer schon weiter ist,
  bekommt beim nächsten Start so viele nachgereicht, wie seinem Rang an Truhen fehlen (`fill`, still, mit „Neu“).
  Das Flugbuch zeigt bei kommenden Rängen nur „Truhe“, bei geschafften, was herauskam (`store.rang.at`).
- **Von Tobias am 26.12.2026 abgelehnt, nicht wieder vorschlagen:** ein eigener Kauf fürs Flugbuch („Goldenes Flugbuch“
  mit zweiter Belohnungsreihe), Rückenwind (Flüge mit doppelten Punkten, „verwirrend“) und Abzeichen (gefärbte
  Rangnummer: „machen nichts“). Es gibt keinen Kauf außer
  „Werbung entfernen“, und alles muss sich ohne Kauf erspielen lassen.
- **Kleinigkeit für „Werbung entfernen“:** Wer es gekauft hat, bekommt die Farbwelt Regenbogen sofort statt irgendwann aus einer Truhe
  (`GIFT`, `thank()`). Im Flugbuch steht dazu eine Zeile (`#book-gift`), aber nur in der App und nur, solange der Store
  den Kauf anbietet; der Tipp öffnet das Kit-Fenster „Extras“. Im Browser steht nichts davon.
  Vorspielen: `?dank=offer#debug` (Tipp auf die Zeile „kauft“ ohne Store), `?dank=owned#debug`.
- Ablauf nach dem Flug (von Tobias am 26.12.2026 so festgelegt): erst die Tier-Truhe (wenn ein Pilot dazukommt), dann
  die Endkarte, und wenn dort der Punktebalken voll läuft, die Rang-Karte. Sie nennt die Freischaltungen;
  „Tippen und Truhe öffnen“ bringt das Schmuckstück aus der Truhe. Das gilt auch, wenn im selben Flug schon ein Tier kam.
  Verworfen am selben Tag: Schmuck nach einer Tier-Truhe ohne Truhe auf der Rang-Karte zeigen („versteckt
  freigeschaltet“) und die Schmuck-Truhe auf den nächsten Flug verschieben.
- Eine Truhe für alle Schmuckstücke eines Aufstiegs (`prizeOf`, `iconsUrl` setzt die Bildchen nebeneinander, Klasse
  `.wide`); mehrere kommen nur zusammen, wenn ein Flug mehrere Ränge überspringt. Dieselbe Truhen-Party wie beim neuen
  Piloten (`openParty(prize)`, Klasse `.prize` zeigt ein Bildchen statt eines Tiers).
- Nichts gehört dem Spieler, bevor die Truhe aufgeht: `grant` zieht und legt das Schmuckstück in `store.rang.due`,
  `openChest` holt es nach `own`. Wird die Truhe nicht geöffnet (App geschlossen), geht sie nach dem nächsten
  Flug ohne Tier und Aufstieg auf (`chestWaits`, auch nach einem Zeitflug). Bis dahin sieht das Schmuckstück im
  Flugbuch aus wie alles andere Gesperrte, damit es eine Überraschung bleibt.
- Flugbuch-Sammlung: Ein Tipp auf ein Schmuckstück baut die Reihe nicht neu (`useItem` schaltet nur `.on` um), und
  `renderBook` merkt sich die Schiebe-Stellung der Reihen. Vorher sprang die Reihe nach einem Tipp an den Anfang
  (Video von Tobias, 26.12.2026).
- Spielstand `store.rang` (`cleanRang`): `own` = gehört dem Spieler (aus Truhen, oder wer früher „Immer Tag/Nacht“
  eingestellt hatte), `use` = angelegt je Art, `fresh`/`news` = „Neu“-Marken, `got` = bis zu welchem Rang gezeigt,
  `gift`, `due` = wartet in der Truhe, `at` = aus der Truhe welches Rangs etwas kam. Ältere Spielstände bekommen beim
  ersten Start so viele zufällige Schmuckstücke, wie ihrem Rang an Truhen zustehen, ohne Feier, nur mit „Neu“ am Rang.
- Farbwelten (`PALETTES`): 12 Farben im Kreis wie die gewohnte „Bonbon“-Palette. tests/rang.test.mjs prüft Tinte ≥ 4,5:1
  auch mit Nachtschleier und den Farbabstand. Neue Palette: dort eintragen, Test laufen lassen.
- Bildchen der Schmuckstücke sind SVG aus dem Code (`icon()` in js/schmuck.js), keine Bilddateien.
- **Schmuck-Truhe mit Wahl (26.12.2026, Wunsch von Tobias):** Unter dem neuen Stück stehen „Gleich nutzen“ und „Weiter“
  (`chooseParty`, `.pt-actions`). „Gleich nutzen“ legt es sofort an (`store.rang.use`), „Weiter“ lässt es im Flugbuch
  liegen. Ein Tipp daneben schließt die Schmuck-Truhe nicht mehr; die Pilot-Truhe schließt weiter mit einem Tipp.
- **Rang-Zeilen flach (26.12.2026):** Tobias: „Diese Ränge nehmen mir zu viel Platz weg.“ Jede Zeile ist jetzt 47 statt
  gut 80 px hoch: Name und darunter klein der Stand, rechts daneben das, was der Rang bringt (`.rr-main` als Raster).
  Lange Namen oder Belohnungen brechen um, statt die Zeile zu sprengen.
- Die ids in `ITEMS` stehen in Spielständen: nie umbenennen.
- **Kreuz-Zeichen** (`MARKS` in js/schmuck.js): Alle Kreuze im Spiel zeigen auf das Symbol `#i-x`; `applyLook` tauscht
  nur dessen Inhalt und die Größe im Feld (`--xs`). So ändern sich auch schon gesetzte Kreuze und die in der Anleitung.
  Farben: `currentColor` ist die Tinte, `--xf` füllt helle Formen, `--xc` färbt das Leucht-Kreuz (im dunklen Brett
  Nordlicht umgestellt). Das Leucht-Kreuz ist das Kreuz vom 8.12.2026 (dicker, weißer Schein), das am 19.12. dem
  schlichten wich; Tobias wollte es am 26.12. als Schmuckstück zurück. Standard bleibt das schlichte.
- **Landschaft** (`LANDS`): `applyLook` tauscht den Inhalt von `.hills`. Die gewohnten Hügel werden wie immer gestreckt,
  die neuen unverzerrt beschnitten (`xMidYMax slice`), damit Palme, Boot und Bäume ihre Form behalten: Wichtiges liegt
  bei x 70 bis 330 im Bild von 400 Breite. Der Tintenstrich kommt vom SVG (im Spiel 3 px per CSS `vector-effect`,
  im Bildchen passend zur Größe), in `LANDS` stehen darum keine Strichstärken (Test). Die Tageszeit färbt jedes
  oberste Element (`.hills > *`): Einzelteile gehören in eine Gruppe.
- **Gäste am Himmel** (`GUESTS`): ein paar Elemente in `#guests`, die nur mit transform wandern (Ballons und Vögel
  ziehen durch, Drachen schaukeln am Platz, zehn Schneeflocken fallen). Sie stehen in denselben Pausen-Listen wie die
  Wolken (`dlg-open`, `resting`, `stormy`); nachts sind sie gedämpft, im Gewitter weg.
- Gesperrtes im Flugbuch nennt keinen Rang mehr; der Tipp sagt, dass es aus einer Truhe kommt (`book.fromChest`).
- Aufgeräumtes Hauptmenü (Wunsch 26.12.2026, „immer noch ein bisschen überladen“): Die vier Stufen stehen immer da.
  Expedition, Zeitflug und die Extras erscheinen erst, wenn sie offen sind oder einer der nächsten zwei Ränge sie bringt
  (`near` in `renderHome`); was später kommt, zeigt das Flugbuch. Karten ohne Stand haben keine Unterzeile mehr
  („Noch nicht geflogen“ ist weg), Gesperrtes zeigt nur Schloss und „Rang N“ (die Punkte nennt der Tipp aufs
  Schloss). Bei ungerader Kartenzahl nimmt die letzte die ganze Breite, ein bis drei Extras stehen mittig.
- Farbwelten mit eigenem Gesicht (Wunsch 26.12.2026, „sehen alle ziemlich gleich aus“; Entwurf als Bild gezeigt und
  angenommen): Lagune, Herbst, Zuckerwatte, Retro, Regenbogen und Nordlicht haben je eine eigene Farbfamilie und ein
  eigenes Muster (`LOOKS`, `PATTERNS` in js/schmuck.js: Wellen, Blätter, Punkte, Streifen, Glanz, Sterne). Bonbon und
  Sorbet bleiben glatt. Das Muster ist eine weiße SVG-Kachel als Hintergrund-Ebene der Felder (`--pat`, unter dem
  Nachtschleier), in Anteilen der Feldgröße, damit es an jeder Kante nahtlos weiterläuft. Kein eigenes Element, keine
  Animation.
- Nordlicht ist ein dunkles Brett: `.board[data-world="nordlicht"]` macht Zonenlinien (`--zl`), dünne Linien, Kreuze
  (das Symbol `#i-x` zeichnet in `currentColor`), Punkte der automatischen Kreuze und die Farbenblind-Symbole hell.
  Regel dort: Weiß hat auf jeder Zonenfarbe mindestens 4,5:1 (Test). Wer etwas Neues in Tinte auf die Felder
  zeichnet, braucht dafür eine helle Fassung in diesem Block am Ende von css/style.css.
- Die Welt eines Bretts liest `buildBoardInto` an den Farben ab (`worldOf`), nicht an der Einstellung: Ein
  gespeichertes Rätsel behält Muster und Linien der Welt, in der es begonnen wurde. Darum darf keine Farbe in zwei
  Welten vorkommen (Test).
- Die Farblisten hat ein Suchlauf gerechnet (nah am gezeigten Entwurf, Lesbarkeit und Abstände als Bedingung).
  Maßstab im Test: Farben mit Listen-Abstand ab 2 mindestens ΔE 18, alle mindestens 9.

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
- Truhen-Party (26.12.2026, Handy-Video: Ruckeln und kratziger Ton bei „Ein neuer Pilot“): Strahlenkranz erst in der
  Enthüllung anlegen (`content: none` davor, sonst dreht er sich unsichtbar auf dem Hauptthread), Grund dann deckend
  (Brett dahinter fällt weg: 9,2 → 5,7 Bildschirme, `quads.mjs`). Konfetti: ein Element je Teil, Fallen über
  `translate`/`rotate`, Schaukeln über `transform`.
- Truhen-Party, zweiter Anlauf (26.12.2026, Handy-Video: Bild hängt in der Enthüllung, Lücken bis 0,3 s). Gemessen in
  einer Testversion der Android-App (WebView mit Messzugang, siehe `tools/perf/README.md`), nicht in Chrome: Chrome hat
  zwei Grafik-Threads und zeigte fast nichts, die App hat einen und verwarf jedes zweite Bild.
  - **Kein `overflow: visible` an bewegten SVGs, deren Umrisslinie über das Kästchen ragt.** Chrome zeichnet so ein Teil
    bei jeder Bewegung neu (Konfetti-Sterne und Funken: rund 35-mal je Sekunde und Teil, 2126 neu gerasterte Kacheln in
    3 s, Grafik-Thread 91 %). Jetzt hat das SVG ringsum Luft (`FX_BOX` in game.js, 133 % in style.css): 404 Kacheln, 18 %.
  - Die App hält das Bild an, bis alles Neue gezeichnet ist (rund 1,4 ms je neuer Ebene). Darum nichts Großes im
    selben Bild anlegen: Strahlenkranz 0,5 s vor der Enthüllung unsichtbar vorbereiten (`.prep`) und ein Bild nach
    Pilot und Titel einblenden, Funkensträuße über 20 Stück reihum mit höchstens 6 je Bild, Konfetti ab 90 ms in
    Häppchen à 6 (vorher 14).
  - Ergebnis in der App (Pixel 6, 3 s Enthüllung): 340 gezeigte Bilder statt 119, längste Lücke 48 bis 63 ms statt
    214 ms, Grafik-Thread 15 % statt 91 %. Sonne und Himmelsgäste haben das Problem nicht (0 Neuzeichnungen in Ruhe).
  - Konfetti auf einer Zeichenfläche (`confetti`, `confettiDraw` in game.js) statt als 110 HTML-Teile: Jedes Teil war eine
    eigene Ebene (rund 230 in der Enthüllung), das Zusammensetzen kostete die App rund 13 ms je Bild. Jetzt wird jedes
    Teil einmal in ein Sammelbild gezeichnet und pro Bild von dort kopiert, gleiche Bewegung wie vorher im CSS.
    Enthüllung danach: 476 bis 494 gezeigte Bilder in 3 s statt 340, verworfen 29 bis 36 statt 74, längste Lücke
    35 bis 38 ms, 125 Ebenen statt 237.
  - Der Sieg selbst (erste 2 s, vor der Truhe) verwarf in der App noch rund 20 % der Bilder. Am Rechner gefunden und
    behoben, in der App nachgemessen (Pixel 6, je 4 Läufe im Wechsel, 1,8 s ab dem letzten Zug):
    - Mond, Sonne und Sieg-Brett rasterten bei jeder Größenstufe neu → `will-change: transform` (418 → 252 Raster-Aufträge).
    - Die Sieg-Welle hatte `filter: brightness() saturate()` in den Keyframes. Jedes Feld war damit ein eigener
      Grafik-Durchgang: 28 bis 32 je Bild, und wegen `both` blieben 26 bis in die Truhe hinein. Jetzt hellt eine Farbfläche
      auf (`.cell.wave::before`, Farbe aus `waveColor`), die Klasse fällt nach der Welle weg: höchstens 4, danach 1
      Durchgang, danach 72 statt 122 Flächen je Bild. Unterschied: ×, Punkte und Glanzstreifen verblassen kurz im Licht.
    - Verworfene Bilder im Mittel: vorher 53 (19 %), mit `will-change` 46 (16 %), dazu ohne Filter 25 (8 %); gezeigt 226,
      239, 268. Wärme zählt mit: bei 28 bis 31 °C Akku 18 bis 23 verworfen, bei 32,5 °C 37. Der Rest liegt vor allem in
      den 0,2 s, in denen Funken und Welle neu entstehen.
    - Nachts sind die 42 Stern-Felder noch 42 der rund 75 Flächen je Bild (auch in Ruhe).
  - **`scale` direkt an einem `<svg>`** rastert jedes Bild neu, an Text, Bildern oder einer Hülle um das SVG nicht.
    Abhilfe: `will-change: transform` oder eine Hülle bewegen. Alle Spiele prüfen: `tools/perf/handy/alle.mjs`.
  - Warmes Handy: Der zweite Lauf in Folge ist merklich schlechter.
- Klang großer Momente: Jede `strings`-Note sind drei Oszillatoren plus Vibrato mit 1,25 s Ausklang, die Musik allein
  hält schon rund 57 Quellen. Die Party kam auf 130 gleichzeitig (normaler Sieg 76). Darum `STRINGS`/`STABS` in
  js/audio.js und der Schluss von `newPilot` eine halbe Sekunde später angelegt (über `when` trotzdem im Takt).
  Vor neuen Fanfaren mit `party.mjs` zählen. Offen: Im Kit laufen Quellen doppelt so lang wie ihr Ausklang (`r * 2`).
- Messen: `tools/perf/README.md` (CPU ÷4/÷8, Fläche pro Bild mit `churn.mjs`). GPU-Fehler zeigt nur das Handy-Video.
- Grundsatz (Tobias): so optimiert wie möglich, solange sich optisch (fast) nichts ändert; Sichtbares nur hinter „Akku schonen“.

## Spielerwünsche
- Kein eigener Ko-fi-Hinweis im Spiel, nur über den Kit-Footer.
- Spieler ist empfindlich für kleinste Audio-Ruckler: Klänge sollen sauber und gleichmäßig sein.

## Offene Ideen / Macken
- Besser wäre größerer Vorlauf im Kit (`LEAD`), dann kann `PAD` kleiner werden; Kit-Effekte außer `click` haben ihn noch kurz.

- **Bewertungsanfrage später (22.12.2026, Auftrag):** ab dem zwölften gelösten Rätsel (`review: { wins: 10 }`, gezählt ab dem dritten) oder ab dem 2. Spieltag, dann frühestens beim dritten Rätsel; vorher schon beim dritten.

- **Werbung seit Kit 1.38 (26.12.2026):** Die Werbepause kommt mit dem Ergebnis (`Kit.ads.result`), nie mehr nach einem Tipp auf „Weiter“, „Nochmal“ oder „Menü“. Ältere Hinweise auf `Kit.ads.break` in dieser Datei sind überholt.

## Ton (26.12.2026)

- Die Musik ist vorab gerechnet: `assets/music/baked/` enthält je Abschnitt (`menu`, `play`) eine Schleife, gerechnet aus `SONG` in `js/audio.js`. Nach jeder Änderung an Noten oder Instrumenten neu backen (in der Games Factory: `node app/cli-musik.js <dieser Ordner> --stufen=1`), sonst rechnet das Kit wieder live.
- Grund, gemessen am Pixel 6: Live-Musik hielt den Ton-Thread bei 53 bis 57 % eines Kerns und knackte 7 bis 17 Mal pro Minute, auch im Leerlauf. Jetzt 10 %, 0 Aussetzer.
- Auf Android nutzt das Spiel den normalen Medienkanal (`audioLatency: 'playback'` in `js/game.js`): Nur ihn nimmt die Bildschirmaufnahme mit auf. Klänge kommen dafür rund 0,26 s nach dem Tippen. Wieder direkter: die Zeile entfernen (dann 0,04 s, aber kein Ton in Aufnahmen).
