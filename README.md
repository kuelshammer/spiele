<img src="icon.svg" width="64" height="64" alt="">

# Spiele

Übersicht: **https://kuelshammer.github.io/spiele/**

- [Trio-Rechnen](https://kuelshammer.github.io/triogame/) (eigenes Repo: [triogame](https://github.com/kuelshammer/triogame))
- [Vier in einer Reihe](https://kuelshammer.github.io/spiele/vier/)
- [Gobang](https://kuelshammer.github.io/spiele/gobang/) (Gomoku, 15 × 15, fünf oder mehr gewinnen)
- [Das letzte Stück](https://kuelshammer.github.io/spiele/letztes-stueck/) (Start mit 3, 5, 7)
- [L-Spiel](https://kuelshammer.github.io/spiele/l-spiel/) (nach Edward de Bono)
- [Käsekästchen](https://kuelshammer.github.io/spiele/kaesekaestchen/) (Dots and Boxes, 5 × 5 Kästchen)

Vier in einer Reihe und Gobang sind für interaktive Tafeln gemacht: Der erste Tipp wählt die Spalte oder
Kreuzung, der zweite Tipp an derselben Stelle setzt den Stein. Bei Vier in einer Reihe
arbeiten die Tasten 1 bis 7 genauso.

Alle Spiele hier: zu zweit an einem Gerät mit Namen und Punktestand, oder gegen den
Computer in drei Stärken. Wer verliert, beginnt die nächste Runde, denn der erste Zug ist ein Vorteil. Nach einem
Unentschieden beginnt, wer zuletzt verloren hat (vor der ersten Niederlage wechselt der Beginn). Deutsch und Englisch.
Gobang hat hinter dem Zahnrad ein Brett, das mitwächst: Ein Stein auf einer der beiden
äußeren Linien bringt an dieser Seite drei neue Linien, bis höchstens 25 × 25.

## Das letzte Stück

Stücke antippen, dann „Wegnehmen“ (oder Entf-Taste). Es lassen sich nur Stücke einer Sorte
zusammen wählen. Hinter dem Zahnrad: Anordnung durcheinander, in Reihen oder als Zahlen,
Start mit 3, 5, 7, zufällig oder eigenen Anzahlen, und ob das letzte Stück gewinnt oder verliert.

Ein Link kann den Start festlegen: `https://kuelshammer.github.io/spiele/letztes-stueck/?start=19,12,5,31`.
Viele Stücke (mehr als 40, mehr als 12 je Sorte oder mehr als 6 Sorten) erscheinen als Zahlen.

Wer verliert, bekommt in der nächsten Runde den besseren Platz. Das ist fast immer der erste Zug,
bei Startzahlen wie 4, 4 aber der zweite.

## L-Spiel

4 × 4 Felder, jede Seite hat ein L, dazu zwei neutrale runde Steine. Ein Zug: das eigene L auf
andere Felder legen (Drehen und Umdrehen erlaubt), danach nach Wunsch einen runden Stein
versetzen. Wer das L nicht bewegen kann, verliert.

Das Spiel ist komplett durchgerechnet (18 368 Stellungen, in etwa einer Sekunde im Browser).
Die Stufe „Schwer“ spielt damit fehlerfrei. Aus der Startstellung kann niemand den Sieg erzwingen.

## Käsekästchen

Strich antippen, noch einmal tippen zum Zeichnen. Wer ein Kästchen schließt, zeichnet gleich noch
einen Strich. Hinter dem Zahnrad: 3 × 3, 5 × 5 oder 7 × 7 Kästchen. Die Zahl der Kästchen ist
immer ungerade, darum gibt es kein Unentschieden.

- „Leicht“ übersieht Kästchen und verschenkt oft welche.
- „Mittel“ nimmt jedes Kästchen und verschenkt keins, solange das geht.
- „Schwer“ rechnet voraus und gibt auch einmal zwei Kästchen ab, um die nächste Kette zu bekommen.

Kein Tracking, keine externen Dateien.

## Entwicklung

Statische Seiten ohne Build-Schritt.

    python3 -m http.server   # lokal starten
    npm test                 # Regeln und Computergegner testen

- `shared/engine.js`: Regeln und Computergegner für Vier in einer Reihe und Gobang
- `shared/app.js`, `shared/style.css`: Oberfläche
- `shared/next.js`: wer die nächste Runde beginnt
- `letztes-stueck/logic.js`, `letztes-stueck/app.js`: Das letzte Stück
- `l-spiel/logic.js`, `l-spiel/app.js`: L-Spiel
- `kaesekaestchen/logic.js`, `kaesekaestchen/app.js`: Käsekästchen
- Neues Spiel in die Übersicht: eine Karte in `index.html` ergänzen

## Gestaltung

Die Farben und das Bild der Übersicht stammen aus dem Omarchy-Theme
[Aquarelle](https://github.com/itscallssh/omarchy-aquarelle-theme) von Saman Shirdel (MIT-Lizenz,
Text in `shared/aquarelle`). Die Spiele selbst haben einen ruhigen Hintergrund ohne Bild.
