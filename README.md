# Crossfire

3D-Tower-Defense im Browser (Three.js), spielbar mit Maus und Touch, allein oder im Koop mit bis zu vier Spielern.

**Spielen:** https://edolas27.github.io/TD/

## Am PC spielen

1. **Im Browser:** Link oben öffnen. Das ist immer die neueste Version. In Chrome oder Edge lässt sich die Seite über das Symbol rechts in der Adressleiste als App installieren, dann liegt sie mit Icon auf dem Desktop.
2. **Als eine Datei:** Im Hauptmenü auf «Offline-Version speichern» klicken oder [diese Datei](https://edolas27.github.io/TD/dist/tower-defense.html) mit Rechtsklick → «Speichern unter» sichern. Sie enthält das ganze Spiel und startet per Doppelklick. Gibt es eine neuere Version, steht das im Hauptmenü.
3. **Ganzer Ordner:** Oben auf «Code» → «Download ZIP», entpacken, `index.html` öffnen.

Der Mehrspieler braucht in jedem Fall Internet.

## Am Handy spielen

Link öffnen und «Zum Home-Bildschirm» wählen, dann startet das Spiel ohne Browserleiste.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Seitengerüst, lädt Stil und Skripte. Hier steht die Version (`const VERSION`). |
| `css/style.css` | Anordnung und schlichtes Aussehen der Oberfläche, inklusive Handy-Layout |
| `css/skin.css` | Oberfläche im Spielstil: Stahl, Tarnanstrich, Beton, Holz, Papier. Jedes Fenster hat sein eigenes Material. |
| `js/theme.js` | Farben und Look an einer Stelle |
| `js/data.js` | Spieldaten: Türme, Pfade, Fusionen, Spezialisten, Gegner, Karten, Schwierigkeiten |
| `js/models.js` | 3D-Modelle aus Code, Vorschaubilder, Ton |
| `js/heroes.js` | Detaillierte Figuren der acht Spezialisten: Skelett aus Gelenkpunkten, eigene Haltung pro Figur |
| `js/scene.js` | Renderer, Licht, Spielfeld, Karten laden |
| `js/game.js` | Spielzustand, Fortschritt, Bauen, Ausbauen, Gegner, Effekte, Schiessen, Spezialisten |
| `js/skin.js` | Nahtlose Texturen für die Oberfläche, drehender Spezialist im Startmenü, Tasten-Ton |
| `js/waves.js` | Wellen, Lebenskurve, Update-Schleife |
| `js/camera-input.js` | Kamera, Zoom, Maus und Touch, Tastatur |
| `js/ui.js` | Leisten, Turmfenster, Menüs, Lexikon, geführte Runde |
| `js/artifacts.js` | Kriegsartefakte: Teile, Sets, Beute, Verschmelzen, Ausrüstungs-Bildschirm |
| `js/net.js` | Mehrspieler: Raum, Lobby, Spielstand, Wiederverbinden, Übernahme |
| `js/main.js` | Hauptschleife und Start |
| `js/vendor/three.min.js` | Three.js r128 (MIT-Lizenz) |
| `peerjs.min.js` | PeerJS für die Mehrspieler-Verbindung (MIT-Lizenz) |

Die Skripte sind einfache Dateien ohne Build-Schritt. Sie teilen sich einen Namensraum und müssen in der Reihenfolge aus `index.html` geladen werden.

## Einzeldatei und Version

```
python3 tools/build.py --stamp
```

baut `dist/tower-defense.html` (alles in einer Datei, Three.js vom CDN) und setzt die `?v=`-Marken in `index.html` auf die aktuelle Version. Vor jedem Hochladen ausführen, sonst mischen Browser alte und neue Skripte.

## Tests

Voraussetzung: `pip install playwright && playwright install chromium`

| Aufruf | Prüft |
|---|---|
| `python3 tests/smoke.py` | Start, alle Turm-Modelle, Bauen, Wellen 5 bis 20, Menüs, Zoom, Handy-Layout, geführte Runde |
| `python3 tests/smoke.py dist/tower-defense.html` | dasselbe für die Einzeldatei |
| `python3 tests/coop.py` | Koop mit drei Fenstern: Lobby, Bauen, Absturz des Erstellers, Übernahme, Rückkehr |
| `python3 tests/balance.py matches` | Bot spielt Matches im Zeitraffer: erreichte Welle pro Karte und Schwierigkeit |
| `python3 tests/balance.py artefakte` | Bot ohne Ausrüstung und mit vollem experimentellem Set im Vergleich |
| `python3 tests/balance.py waffen 2500` | Schaden jeder Waffe und jedes Pfads bei gleichem Gold |

Der Koop-Test nutzt eine Testverbindung im selben Browser (`localStorage.td_bc = '1'`), nicht das Internet.
