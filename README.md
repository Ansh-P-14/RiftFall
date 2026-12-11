# RIFTFALL — Round-Based Co-op Survival

A browser FPS prototype with a military-horror / round-based zombie-survival direction. Built with Three.js, Express and Socket.IO.

## Run locally

1. Install Node.js 18 or newer.
2. In this folder run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3000`.

## Deploy on Render

- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Root directory: leave blank when `package.json`, `server.js`, and `index.html` are at repository root.

## Controls

- WASD: move
- Mouse: aim
- Left click: fire (click once to lock pointer)
- R: reload
- Shift: sprint
- Esc: release mouse

## Notes

This is an evolving playable prototype, not a finished commercial game. It uses procedural geometry and CDN-hosted Three.js, so an internet connection is required. Multiplayer supports shared rooms and server-simulated enemy movement, but still needs broader playtesting and additional systems such as player respawns, server-validated aiming, weapon purchasing, and persistent progression.
