const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3000;
app.use(express.static(path.join(__dirname)));
app.get('/health', (_req, res) => res.json({ ok: true, game: 'RIFTFALL 2' }));

const MAPS = ['NEON DISTRICT', 'ASHEN FOUNDRY', 'OVERGROWN LAB', 'FROSTLINE', 'THE NULL'];
const rooms = new Map();
function makeRoom(code) {
  return { code, players: new Map(), enemies: [], wave: 0, phase: 'LOBBY', map: MAPS[0], votes: {}, nextEnemy: 1, lastSpawn: 0 };
}
function roomFor(code) { if (!rooms.has(code)) rooms.set(code, makeRoom(code)); return rooms.get(code); }
function publicState(r) {
  return { room: r.code, players: [...r.players.values()], enemies: r.enemies, wave: r.wave, phase: r.phase, map: r.map, votes: r.votes };
}
function sendState(r) { io.to(r.code).emit('state', publicState(r)); }
function spawnWave(r) {
  const n = Math.min(4 + r.wave * 2, 30);
  r.enemies = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, d = 18 + Math.random() * 12;
    const brute = r.wave % 5 === 0 && i === 0;
    r.enemies.push({ id: `e${r.nextEnemy++}`, x: Math.cos(a) * d, z: Math.sin(a) * d, hp: brute ? 260 + r.wave * 15 : 65 + r.wave * 7, maxHp: brute ? 260 + r.wave * 15 : 65 + r.wave * 7, kind: brute ? 'BRUTE' : (Math.random() < .25 ? 'RUNNER' : 'STALKER') });
  }
  r.phase = 'FIGHT';
  io.to(r.code).emit('event', { type: 'wave', wave: r.wave });
  sendState(r);
}
function startVote(r) { r.phase = 'VOTE'; r.votes = {}; sendState(r); io.to(r.code).emit('event', { type: 'vote' }); }
function finishVote(r) {
  const counts = {};
  Object.values(r.votes).forEach(m => counts[m] = (counts[m] || 0) + 1);
  r.map = Object.entries(counts).sort((a,b) => b[1] - a[1])[0]?.[0] || r.map;
  r.votes = {}; r.phase = 'PREP'; sendState(r);
  io.to(r.code).emit('event', { type: 'map', map: r.map });
  setTimeout(() => { if (r.players.size && r.phase === 'PREP') spawnWave(r); }, 5000);
}

io.on('connection', socket => {
  let currentRoom = null;
  socket.on('join', data => {
    const code = String(data?.room || 'RIFT01').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'RIFT01';
    const r = roomFor(code);
    if (r.players.size >= 8) return socket.emit('joined', { error: 'That room is full (8 players max).' });
    if (currentRoom) socket.leave(currentRoom);
    currentRoom = code;
    const player = { id: socket.id, name: String(data?.name || 'Runner').slice(0, 14), x: 0, z: 8, yaw: 0, hp: 100, kills: 0, cash: 250 };
    r.players.set(socket.id, player); socket.join(code);
    socket.emit('joined', { id: socket.id, state: publicState(r) });
    if (r.phase === 'LOBBY') { r.wave = 1; r.phase = 'PREP'; setTimeout(() => { if (r.players.size && r.phase === 'PREP') spawnWave(r); }, 3000); }
    sendState(r);
  });
  socket.on('move', data => {
    if (!currentRoom) return;
    const r = rooms.get(currentRoom), p = r?.players.get(socket.id); if (!p) return;
    p.x = Math.max(-38, Math.min(38, Number(data?.x) || 0));
    p.z = Math.max(-38, Math.min(38, Number(data?.z) || 0));
    p.yaw = Number(data?.yaw) || 0;
  });
  socket.on('shoot', data => {
    if (!currentRoom) return;
    const r = rooms.get(currentRoom), p = r?.players.get(socket.id); if (!r || !p || r.phase !== 'FIGHT') return;
    const e = r.enemies.find(x => x.id === data?.target); if (!e) return;
    e.hp -= Math.max(1, Math.min(60, Number(data?.damage) || 25));
    if (e.hp <= 0) { r.enemies = r.enemies.filter(x => x.id !== e.id); p.kills++; p.cash += e.kind === 'BRUTE' ? 150 : 35; io.to(currentRoom).emit('event', { type: 'kill', id: e.id, by: p.name }); }
    if (!r.enemies.length) { r.wave++; startVote(r); } else sendState(r);
  });
  socket.on('vote', data => {
    if (!currentRoom) return;
    const r = rooms.get(currentRoom); if (!r || r.phase !== 'VOTE' || !MAPS.includes(data?.map)) return;
    r.votes[socket.id] = data.map; sendState(r);
    if (Object.keys(r.votes).length >= r.players.size) finishVote(r);
  });
  socket.on('disconnect', () => {
    if (!currentRoom) return;
    const r = rooms.get(currentRoom); if (!r) return;
    r.players.delete(socket.id); delete r.votes[socket.id];
    if (!r.players.size) rooms.delete(currentRoom); else { sendState(r); if (r.phase === 'VOTE' && Object.keys(r.votes).length >= r.players.size) finishVote(r); }
  });
});

setInterval(() => {
  for (const r of rooms.values()) {
    if (r.phase !== 'FIGHT' || !r.players.size) continue;
    for (const e of r.enemies) {
      const target = [...r.players.values()].filter(p => p.hp > 0).sort((a,b) => Math.hypot(a.x-e.x,a.z-e.z)-Math.hypot(b.x-e.x,b.z-e.z))[0];
      if (!target) continue;
      const dx = target.x - e.x, dz = target.z - e.z, d = Math.hypot(dx,dz) || 1;
      if (d > 1.5) { const speed = e.kind === 'RUNNER' ? .14 : e.kind === 'BRUTE' ? .045 : .075; e.x += dx/d*speed; e.z += dz/d*speed; }
      else target.hp = Math.max(0, target.hp - (e.kind === 'BRUTE' ? .35 : .18));
    }
    sendState(r);
  }
}, 120);

server.listen(PORT, () => console.log(`RIFTFALL 2 running on port ${PORT}`));
