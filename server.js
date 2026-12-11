const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static(__dirname));
const maps=['citadel','foundry','bio','arctic','void'];
const rooms=new Map();
function roomFor(id){if(!rooms.has(id))rooms.set(id,{players:new Map(),wave:1,phase:'PREP',map:'citadel',enemies:[],votes:{},nextId:1,lastSpawn:0});return rooms.get(id)}
function snapshot(r){return {wave:r.wave,phase:r.phase,map:r.map,votes:r.votes,players:[...r.players.values()],enemies:r.enemies}}
function broadcast(id,r){io.to(id).emit('state',snapshot(r))}
function spawn(r){const count=Math.min(5+r.wave*2,40);r.enemies=[];for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,d=20+Math.random()*10;r.enemies.push({id:'e'+r.nextId++,x:Math.cos(a)*d,z:Math.sin(a)*d,kind:r.wave%5===0?'brute':'stalker',hp:r.wave%5===0?180:70})}r.phase='FIGHT';io.to(r.id).emit('event',{type:'wave',wave:r.wave})}
io.on('connection,socket=>{}'); // harmless placeholder removed below
io.removeAllListeners('connection');
io.on('connection',socket=>{
 let roomId=null;
 socket.on('join',({room,name})=>{
  roomId=String(room||'RIFT01').slice(0,12);const r=roomFor(roomId);r.id=roomId;
  if(r.players.size>=8){socket.emit('joined',{error:'Room is full (8 players maximum).'});return}
  const p={id:socket.id,name:String(name||'Player').slice(0,16),x:0,z:12,hp:100,kills:0};r.players.set(socket.id,p);socket.join(roomId);
  socket.emit('joined',{id:socket.id,wave:r.wave,phase:r.phase,map:r.map});broadcast(roomId,r);
  if(r.phase==='PREP')setTimeout(()=>{if(r.players.size&&r.phase==='PREP'){spawn(r);broadcast(roomId,r)}},2500);
 });
 socket.on('move',d=>{if(!roomId)return;const r=rooms.get(roomId),p=r?.players.get(socket.id);if(!p)return;p.x=Math.max(-31,Math.min(31,Number(d.x)||0));p.z=Math.max(-31,Math.min(31,Number(d.z)||0));});
 socket.on('shoot',d=>{if(!roomId)return;const r=rooms.get(roomId);if(!r||r.phase!=='FIGHT')return;const e=r.enemies.find(x=>x.id===d.target);if(!e)return;e.hp-=35;if(e.hp<=0){r.enemies=r.enemies.filter(x=>x!==e);const p=r.players.get(socket.id);if(p){p.kills++;p.cash=(p.cash||0)+25}io.to(roomId).emit('event',{type:'hit'})}if(!r.enemies.length){r.phase='VOTE';r.votes={};r.wave++;broadcast(roomId,r)}else broadcast(roomId,r)});
 socket.on('vote',d=>{if(!roomId)return;const r=rooms.get(roomId);if(!r||!maps.includes(d.map))return;r.votes[socket.id]=d.map;const tally={};Object.values(r.votes).forEach(m=>tally[m]=(tally[m]||0)+1);r.voteTally=tally;broadcast(roomId,r);if(Object.keys(r.votes).length>=r.players.size){finishVote(roomId,r)}});
 socket.on('disconnect',()=>{if(!roomId)return;const r=rooms.get(roomId);if(!r)return;r.players.delete(socket.id);delete r.votes[socket.id];if(!r.players.size){rooms.delete(roomId);return}broadcast(roomId,r)});
});
function finishVote(id,r){const counts={};Object.values(r.votes).forEach(m=>counts[m]=(counts[m]||0)+1);let best=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]?.[0]||r.map;r.map=best;r.votes={};r.phase='PREP';io.to(id).emit('event',{type:'map',map:r.map});setTimeout(()=>{if(r.players.size&&r.phase==='PREP'){spawn(r);broadcast(id,r)}},3500)}
setInterval(()=>{for(const [id,r] of rooms){if(r.phase==='FIGHT'){for(const e of r.enemies){let target=[...r.players.values()].sort((a,b)=>Math.hypot(a.x-e.x,a.z-e.z)-Math.hypot(b.x-e.x,b.z-e.z))[0];if(target){let dx=target.x-e.x,dz=target.z-e.z,len=Math.hypot(dx,dz)||1;if(len>1.5){e.x+=dx/len*.07;e.z+=dz/len*.07}else{target.hp=Math.max(0,target.hp-.12)}}}broadcast(id,r)}}},100);
server.listen(process.env.PORT||3000,()=>console.log('RIFTFALL running on http://localhost:'+(process.env.PORT||3000)));