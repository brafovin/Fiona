# 💃 danceFun

Eine Tanz-App im Stil von **Musical.ly / TikTok**, kombiniert mit dem Konzept der
TV-Show **Let's Dance**: Du wählst einen Song, lernst den Tanz, filmst dich per
Webcam – und am Ende bewertet dich die **Jury** mit Punkten von 1 bis 10.

## ✨ Features

- **Song- & Tanz-Bibliothek** – TikTok-Tänze (Renegade, Savage …), aktuelle
  Charts-Banger und Party-Klassiker (Macarena, Vogue …), filterbar nach Kategorie.
- **Tanz-Tutorials** – jeder Song zeigt Schwierigkeit, BPM und die einzelnen Schritte.
- **Tanz-Modus mit Webcam** – du siehst dich selbst (gespiegelt wie ein Spiegel),
  bekommst Bewegungs-Prompts im Takt eingeblendet und tappst im Rhythmus mit.
  Combos belohnen sauberes Timing. (Ohne Kamera ebenfalls voll spielbar.)
- **Beat ohne Audiodateien** – der Takt wird live per Web-Audio-API erzeugt,
  daher keine externen Sound-Files und keine Urheberrechtsprobleme.
- **Let's-Dance-Jury** – drei Jury-Mitglieder mit eigenem Bewertungsstil
  (herzlich / technisch / streng) vergeben Punkte und Kommentare. Bei Top-Wertung
  gibt's Konfetti. 🎉
- **Bestleistungen** werden lokal im Browser gespeichert (localStorage).

## 🚀 Starten

Die App ist reines HTML/CSS/JavaScript – **keine Installation, kein Build nötig**.

Einfach `index.html` im Browser öffnen. Für den Kamerazugriff empfiehlt sich ein
lokaler Server (Kamera braucht `localhost` oder HTTPS):

```bash
# Variante 1: Python
python3 -m http.server 8000
# dann http://localhost:8000 öffnen

# Variante 2: Node
npx serve .
```

## 🎮 Steuerung

- **Song antippen** → Detailseite → **„Tanz starten"**
- Im Tanz-Modus im Takt auf **„TAP im Takt!"** tippen (oder **Leertaste** drücken)
- Folge den eingeblendeten Bewegungen und halte deine Combo am Leben

## 📁 Projektstruktur

| Datei         | Inhalt                                              |
|---------------|-----------------------------------------------------|
| `index.html`  | App-Struktur / alle Screens                         |
| `styles.css`  | Design (Neon-/Bühnen-Look, Animationen)             |
| `data.js`     | Song-/Tanz-Datenbank und Jury                       |
| `app.js`      | Spiel-Logik: Beat, Wertung, Jury, Navigation        |

## 🛣️ Ideen für später

- Echte Song-Schnipsel / eigene Playlists
- Pose-Erkennung per Kamera (z. B. TensorFlow.js MoveNet) für echtes Move-Tracking
- Aufnahme & Teilen des eigenen Tanzvideos
- Mehrspieler-Battle gegen Freunde
