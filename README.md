<img src="icon.svg" width="64" height="64" alt="">

# Spiele

Übersicht: **https://kuelshammer.github.io/spiele/**

- [Trio-Rechnen](https://kuelshammer.github.io/triogame/) (eigenes Repo: [triogame](https://github.com/kuelshammer/triogame))
- [Vier in einer Reihe](https://kuelshammer.github.io/spiele/vier/)
- [Gobang](https://kuelshammer.github.io/spiele/gobang/) (Gomoku, 15 × 15, fünf oder mehr gewinnen)

Beide Brettspiele sind für interaktive Tafeln gemacht: Der erste Tipp wählt die Spalte oder
Kreuzung, der zweite Tipp an derselben Stelle setzt den Stein. Bei Vier in einer Reihe
arbeiten die Tasten 1 bis 7 genauso.

Beide Brettspiele: zu zweit an einem Gerät mit Namen und Punktestand, oder gegen den
Computer in drei Stärken. Der Beginn wechselt nach jeder Runde. Deutsch und Englisch.
Gobang hat hinter dem Zahnrad ein Brett, das mitwächst: Ein Stein auf einer der beiden
äußeren Linien bringt an dieser Seite drei neue Linien, bis höchstens 25 × 25.

Kein Tracking, keine externen Dateien.

## Entwicklung

Statische Seiten ohne Build-Schritt.

    python3 -m http.server   # lokal starten
    npm test                 # Regeln und Computergegner testen

- `shared/engine.js`: Regeln und Computergegner für beide Spiele
- `shared/app.js`, `shared/style.css`: Oberfläche
- Neues Spiel in die Übersicht: eine Karte in `index.html` ergänzen
