# Flashcard Games

**Flashcard GP** — a 3D multiplayer car racing quiz. Race your friends, answer flashcards at the lap line, win.

**Play:** open `index.html` (or the GitHub Pages URL). No build step, no backend.

## How it works

- **Rooms:** the host creates a room and gets a 6-character code (lowercase letters + digits). Friends join with the code or the invite link (`?room=CODE`). Rooms run over free P2P (PeerJS public broker); the host keeps their tab open while everyone races.
- **Garage:** pick your name, number, body/tire/smoke colors, and draw on the sides of your car.
- **Race:** the host picks 1-5 laps. Crossing the lap line pops a flashcard (MCQ, 4 options). A wrong answer costs a 5-second cooldown, then you retry. First across the line after the final lap wins.

## Tech

- [Three.js](https://threejs.org) (vendored, r128) — low-poly 3D world, no build step
- [PeerJS](https://peerjs.com) (vendored) — WebRTC rooms over the free public cloud broker
- `sets.js` — question sets as plain data; games read `window.FCG_SETS`. To add a set, push another `{ id, title, blurb, questions: [{ q, choices, a }] }` object.
- Google Fonts (Space Grotesk / Space Mono / Archivo Black) via CDN

## Dev / test params

- `?solo=1` — skip rooms, race 2 bots locally
- `&auto=1` — the local car drives itself and answers questions
- `&wrong=1` — autopilot answers the first question wrong (shows the 5s cooldown)
- `&laps=N` — lap count in solo mode
- `&shot=race|garage|mcq|cooldown|results` — step the sim straight to a state for a screenshot

## Credits

- 3D vehicle models (loaded from a public CDN mirror): cars from [Kenney Car Kit](https://kenney.nl/assets/car-kit) (sedan-sports, hatchback-sports, race, race-future, kart-oobi, firetruck, police, tractor), scooter and skateboard from [Kenney Mini Skate](https://kenney.nl/assets/mini-skate) — both licensed [CC0](https://creativecommons.org/publicdomain/zero/1.0/), free for personal and commercial use, no attribution required (credit given anyway).
- 3D engine: [three.js](https://threejs.org/) (MIT). Networking: [PeerJS](https://peerjs.com/) (MIT) over the free PeerJS cloud relay.
