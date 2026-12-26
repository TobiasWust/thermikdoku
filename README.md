# Thermikdoku 🪂

Ein Logikrätsel mit Gleitschirmen: kostenlos, ohne Werbung, fürs Handy gemacht und offline spielbar.

**▶ Jetzt spielen: [thermikdoku.de](https://thermikdoku.de)**

Auf dem Handy lässt sich Thermikdoku über „Zum Home-Bildschirm“ wie eine App installieren.

## Regeln

- Jede **Reihe**, jede **Spalte** und jede **Farbzone** braucht genau einen Gleitschirm.
- Schirme dürfen sich **nicht berühren**, auch nicht schräg.

## Steuerung

| Geste | Wirkung |
|---|---|
| Tippen | × setzen oder entfernen (auf einem Schirm: Schirm entfernen) |
| Doppeltippen | Schirm setzen |
| Wischen | viele × auf einmal setzen |

## Features

- **Unendlich viele Rätsel:** jedes wird neu erzeugt, hat genau eine Lösung und ist ohne Raten lösbar
- **Vier Schwierigkeitsstufen** von Leicht (5×5) bis Experte (10×10), bewertet nach den nötigen Denkschritten und nach und nach mit den Pilotenrängen freigeschaltet, genau wie Zeitflug, Expedition und Extras
- **Musterkarten:** Ab und zu bilden die Farbzonen eine Spirale, lange Streifen, eine Treppe oder eine Zielscheibe – zum Selbstentdecken
- **Hoch und quer:** Kein Handyrahmen am Rechner, das Spiel füllt den Bildschirm. Auf flachen Bildschirmen (Handy quer) steht das Brett in der Mitte, Regeln links, Besatzung und Werkzeuge rechts.
- **Erster Flug:** Beim allerersten Start geht es ohne Regeltext auf ein winziges 4×4-Brett. Der erste Schirm landet mit zwei Tippern (erst ×, dann Schirm), dann setzt man drei × selbst durch Ziehen oder Tippen, den zweiten Schirm findet man auf der hellen Reihe, die letzten zwei setzt man allein. Wie schnell man tippt, ist egal. Überspringbar, über die Flugregeln jederzeit wiederholbar
- **Crew:** Neun Tierpiloten kommen mit den Landungen dazu und fliegen auf jedem Brett mit. Nichts verfällt
- **Tipps**, die den nächsten logischen Schritt erklären. Im Browser immer frei. In der App mit Werbung gibt es alle 3 Minuten einen Gratis-Tipp, dazwischen auf Wunsch einen Tipp gegen ein Video (höchstens 3 pro Rätsel). Ohne Wartezeit bleiben Zeitflug, Gegenwind, der Erste Flug und die ersten 5 Rätsel
- **Zeitflug:** so viele Rätsel wie möglich in 5 Minuten
- **Expedition:** riesige Rätsel mit 11×11 und 12×12 Feldern
- **Extras** für mehr Punkte: Ohne Tipps, Wolkenflug (ohne Kreuze), Gegenwind (Zeitlimit)
- **Farbenblind-Modus:** jede Zonenfarbe bekommt zusätzlich ein eigenes Symbol
- **Himmel nach Tageszeit:** Morgenrot, Tag, Abendrot und Sternennacht passend zur echten Uhrzeit
- **Combos, Punkte und Pilotenränge**
- **Flugbuch:** 36 Pilotenränge, jeder bringt genau eine Sache: eine Stufe, einen Modus oder eine Truhe mit einem zufälligen Schmuckstück: einen festen Himmel, eine andere Landschaft (Schneeberge, Küste, Wüste, Herbstwald), Gäste am Himmel (Ballons, Vögel, Drachen, Schneeflocken), neue Farbwelten für die Zonen (je mit eigener Farbfamilie und eigenem Muster, Nordlicht als dunkles Brett), andere Kreuz-Zeichen (Leucht-Kreuz, Wölkchen, Feder, Pfote, Punkt) und andere Funken. Alles wird erspielt, nichts davon kostet Geld
- **Kawaii-Grafiken**, Animationen und Sounds
- **Deutsch und Englisch:** umschaltbar in den Einstellungen; neue Spieler bekommen die Sprache ihres Browsers, bestehende Spielstände bleiben auf Deutsch
- **Datenschutzfreundlich:** keine Konten, keine Cookies, nur eine anonyme Besucherzählung; der Spielstand bleibt im Browser

## Lokal starten

Keine Abhängigkeiten, kein Build-Schritt:

```bash
python3 -m http.server 8765
```

Dann http://localhost:8765 öffnen.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `js/puzzle.js` | Rätsel-Generator, Logik-Löser und Schwierigkeitsbewertung |
| `js/worker.js` | Erzeugt Rätsel im Hintergrund |
| `js/game.js` | Spiel, Oberfläche, Tipps und Belohnungen |
| `js/tutorial.js` | Erster Flug: 4×4-Rätsel, vier Schritte, Pilot mit Sprechblase und zeigende Hand |
| `js/crew.js` | Crew: Tierpiloten, ab welcher Landung sie dabei sind, Aufstellung je Rätsel |
| `tests/` | `node --test tests/*.test.mjs` |
| `js/audio.js` | Musik und Klänge (laufen über `Kit.audio`) |
| `js/i18n.js`, `i18n/*.json` | Übersetzungen über das Kit, dazu Zahlen, Mehrzahl und Aufzählungen |
| `kit/` | Karakuri-Kit (nicht bearbeiten, kommt per Kit-Update): Footer, Einstellungen, Datenschutz, Impressum, Installieren, Offline, Audio, Speicher, Werbepausen in der Store-App |
| `scripts/check-i18n.mjs` | Prüft, dass `de.json` und `en.json` dieselben Schlüssel haben und alle benutzten Schlüssel existieren |
| `css/style.css` | Stil und Animationen |
| `assets/` | Grafiken (Originale in `assets/src/`) |
| `sw.js`, `manifest.webmanifest` | Offline-Modus (über `kit/sw-core.js`) und Installation |

---

Made with ❤️ by [Wust](https://wust.dev/)
