# RIFTFALL 2 — Co-op Survival

A browser-based 3D co-op wave shooter prototype built with Three.js, Express and Socket.IO.

## Run locally

1. Install Node.js 18 or newer.
2. In this folder run `npm install`.
3. Run `npm start`.
4. Open http://localhost:3000 in Chrome.

## Deploy to Render

Create a **Web Service** from this repository with:

- Runtime: Node
- Root Directory: leave blank (the files must be at repository root)
- Build Command: `npm install`
- Start Command: `npm start`
- Instance: Free (if available)

The game is served by the same Node service; Socket.IO handles multiplayer. Share the `.onrender.com` URL and room code with friends. Free services may sleep when idle and take time to wake.

## Controls

- WASD: move
- Mouse: aim
- Left click: fire
- R: reload
- Shift: sprint
- Escape: release mouse

## Notes

This is a playable prototype, not a finished commercial game. It has shared rooms, player movement, shared enemies, waves and map voting. It still needs additional work for authoritative server-side hit validation, player respawns/revive flow, persistent progression, audio, richer animations, and robust latency handling. Three.js and Google Fonts are loaded from CDNs, so the browser needs internet access.
