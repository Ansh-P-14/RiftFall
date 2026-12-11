# RIFTFALL — browser co-op FPS starter

## Run locally
1. Install Node.js (LTS).
2. Extract this folder.
3. Open a terminal in this folder and run:
   `npm install`
   `npm start`
4. Open http://localhost:3000

## Play with friends
Host the server on a machine or Node-compatible hosting service that your friends can reach.
Everyone opens the same server URL, enters the same room code, and deploys.
The room supports up to 8 players. Do not use `localhost` for friends on other devices.

## Controls
- WASD: move
- Mouse: aim
- Left click: fire
- Shift: sprint
- Space: jump key reserved (vertical movement not implemented in this prototype)
- Esc: release mouse

## Included
- Three.js first-person arena prototype
- Five themed maps
- Room codes and up to 8 connected players
- Shared enemy wave state and map voting between waves
- Basic weapon, enemy types, HUD and practice mode

## Prototype notes
This is a playable foundation, not a finished commercial game. It needs production work for secure server-authoritative movement/combat, player damage/respawns, matchmaking, sound, polished animations, anti-cheat, and deployment/HTTPS. The current practice mode is local. Online play uses Socket.IO and needs the Node server running.
