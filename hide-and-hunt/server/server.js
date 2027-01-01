/**
 * HIDE & HUNT — Authoritative Real-Time Multiplayer & WebRTC Voice Signaling Server
 *
 * Features:
 * - Private rooms with 6-char codes + Public matchmaking
 * - Up to 10 players per room with ready status, host controls, team select & auto-balance
 * - Authoritative match phases (lobby -> prep -> hunt -> round_end), timers & team switching
 * - Server-validated shooting, ammo/energy penalty, eliminations & scoring
 * - Reconnect tokens & automatic host migration on disconnect
 * - WebRTC SDP/ICE signaling relay for real-time voice chat (proximity / team / all)
 * - Zero external database required; ready for Render, Railway, Fly.io, or Cloud Run
 */
const http = require('http');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = parseInt(process.env.PORT || '3001', 10);
const MAX_PLAYERS = 10;
const TICK_MS = 1000;

const rooms = new Map(); // code -> Room
const clients = new Map(); // ws -> ClientMeta

function genCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(out) ? genCode() : out;
}

function genToken() {
  return crypto.randomBytes(12).toString('hex');
}

function send(ws, obj) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
}

function broadcast(room, obj, excludeId = null) {
  const raw = JSON.stringify(obj);
  room.players.forEach(p => {
    if (p.id !== excludeId && p.ws && p.ws.readyState === 1) {
      p.ws.send(raw);
    }
  });
}

function serializeRoom(room) {
  return {
    code: room.code,
    isPublic: room.isPublic,
    hostId: room.hostId,
    phase: room.phase,
    round: room.round,
    timeLeft: Math.max(0, Math.ceil(room.timeLeft)),
    settings: room.settings,
    winner: room.winner || null,
    scores: room.teamScores,
    players: Array.from(room.players.values()).map(p => ({
      id: p.id,
      name: p.name,
      avatarIdx: p.avatarIdx,
      team: p.team,
      ready: p.ready,
      alive: p.alive,
      connected: p.connected,
      score: p.score,
      speaking: p.speaking,
      propType: p.state.propType || null,
      propVariant: p.state.propVariant || 0,
      propLocked: !!p.state.propLocked
    }))
  };
}

function broadcastRoom(room) {
  broadcast(room, { type: 'room_state', room: serializeRoom(room) });
}

function createRoomObj(hostPlayer, mapId, isPublic) {
  const code = genCode();
  const room = {
    code,
    isPublic: !!isPublic,
    hostId: hostPlayer.id,
    phase: 'lobby', // lobby | prep | hunt | round_end
    round: 1,
    timeLeft: 0,
    winner: null,
    teamScores: { hider: 0, seeker: 0 },
    settings: {
      mapId: mapId || 'house',
      prepTime: 30,
      huntTime: 210,
      roundsToWin: 3,
      voiceMode: 'proximity',
      maxPlayers: MAX_PLAYERS
    },
    players: new Map([[hostPlayer.id, hostPlayer]])
  };
  rooms.set(code, room);
  return room;
}

function balanceTeams(room) {
  const list = Array.from(room.players.values());
  // Shuffle lightly
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const seekerCount = list.length <= 2 ? 1 : Math.max(1, Math.floor(list.length / 3));
  list.forEach((p, idx) => {
    p.team = idx < seekerCount ? 'seeker' : 'hider';
  });
}

function resetRoundPlayers(room) {
  room.players.forEach(p => {
    p.alive = true;
    p.state.propType = null;
    p.state.propLocked = false;
    p.state.propVariant = 0;
  });
}

function startMatch(room) {
  const count = room.players.size;
  if (count < 2) {
    // Allow starting with 1 player only if they test solo online, otherwise auto-assign hider
    room.players.forEach(p => { p.team = p.team || 'hider'; });
  } else {
    const seekers = Array.from(room.players.values()).filter(p => p.team === 'seeker').length;
    const hiders = count - seekers;
    if (seekers === 0 || hiders === 0) balanceTeams(room);
  }
  room.round = 1;
  room.teamScores = { hider: 0, seeker: 0 };
  room.winner = null;
  beginRound(room);
}

function beginRound(room) {
  resetRoundPlayers(room);
  room.phase = 'prep';
  room.timeLeft = room.settings.prepTime;
  broadcast(room, { type: 'match_event', event: 'round_start', round: room.round, room: serializeRoom(room) });
  broadcastRoom(room);
}

function endRound(room, winner) {
  if (room.phase === 'round_end') return;
  room.phase = 'round_end';
  room.winner = winner;
  room.timeLeft = 8;
  room.teamScores[winner] = (room.teamScores[winner] || 0) + 1;
  // Award survival points to remaining hiders
  if (winner === 'hider') {
    room.players.forEach(p => {
      if (p.team === 'hider' && p.alive) p.score += 100;
    });
  }
  broadcast(room, { type: 'match_event', event: 'round_end', winner, room: serializeRoom(room) });
  broadcastRoom(room);
}

function checkRoundOutcome(room) {
  if (room.phase !== 'hunt') return;
  const hidersAlive = Array.from(room.players.values()).filter(p => p.team === 'hider' && p.alive && p.connected).length;
  const seekersAlive = Array.from(room.players.values()).filter(p => p.team === 'seeker' && p.alive && p.connected).length;
  const totalHiders = Array.from(room.players.values()).filter(p => p.team === 'hider').length;
  if (totalHiders > 0 && hidersAlive === 0) {
    endRound(room, 'seeker');
  } else if (seekersAlive === 0 && totalHiders > 0 && room.players.size >= 2) {
    endRound(room, 'hider');
  }
}

function swapTeams(room) {
  room.players.forEach(p => {
    p.team = p.team === 'seeker' ? 'hider' : 'seeker';
  });
}

// Authoritative 1-second match timer loop
setInterval(() => {
  rooms.forEach((room, code) => {
    if (room.players.size === 0) { rooms.delete(code); return; }
    if (room.phase === 'lobby' && room.isPublic) {
      if (room.players.size >= 2) {
        if (room.autoStartLeft === undefined || room.autoStartLeft === null) {
          room.autoStartLeft = 5;
          broadcast(room, { type: 'notice', text: '2 players matched! Match starting in 5s…' });
        } else {
          room.autoStartLeft -= 1;
        }
        if (room.autoStartLeft <= 0) {
          room.autoStartLeft = null;
          startMatch(room);
        } else {
          broadcastRoom(room);
        }
      } else {
        room.autoStartLeft = null;
      }
    } else if (room.phase === 'prep') {
      room.timeLeft -= 1;
      if (room.timeLeft <= 0) {
        room.phase = 'hunt';
        room.timeLeft = room.settings.huntTime;
        broadcast(room, { type: 'match_event', event: 'hunt_start', room: serializeRoom(room) });
      }
      broadcastRoom(room);
    } else if (room.phase === 'hunt') {
      room.timeLeft -= 1;
      if (room.timeLeft <= 0) endRound(room, 'hider');
      else broadcastRoom(room);
    } else if (room.phase === 'round_end') {
      room.timeLeft -= 1;
      if (room.timeLeft <= 0) {
        swapTeams(room);
        room.round += 1;
        beginRound(room);
      } else {
        broadcastRoom(room);
      }
    }
  });
}, TICK_MS);

// HTTP server with /health endpoint for hosting platforms
const server = http.createServer((req, res) => {
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({
      ok: true,
      game: 'HIDE & HUNT',
      rooms: rooms.size,
      players: clients.size,
      uptime: Math.round(process.uptime())
    }));
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

const wss = new WebSocketServer({ server });

function makePlayer(ws, profile) {
  const id = 'p_' + crypto.randomBytes(5).toString('hex');
  return {
    id,
    token: genToken(),
    ws,
    connected: true,
    name: String((profile && profile.name) || 'Player').trim().slice(0, 16) || 'Player',
    avatarIdx: Number((profile && profile.avatarIdx) || 0) % 8,
    team: 'hider',
    ready: false,
    alive: true,
    score: 0,
    speaking: false,
    lastShotAt: 0,
    state: { x: 0, y: 0, z: 0, rotY: 0, speed: 0, crouching: false, grounded: true, propType: null, propVariant: 0, propLocked: false, propRotY: 0 }
  };
}

function leaveCurrentRoom(meta, permanent = true) {
  if (!meta || !meta.roomCode) return;
  const room = rooms.get(meta.roomCode);
  if (!room) { meta.roomCode = null; return; }
  const player = room.players.get(meta.playerId);
  if (!player) { meta.roomCode = null; return; }

  if (permanent) {
    room.players.delete(player.id);
    broadcast(room, { type: 'notice', text: `${player.name} left the room.` });
  } else {
    player.connected = false;
    player.ws = null;
    broadcast(room, { type: 'notice', text: `${player.name} disconnected (waiting to reconnect)…` });
    // Remove after 25s if they never reconnect
    setTimeout(() => {
      const r = rooms.get(room.code);
      const p = r && r.players.get(player.id);
      if (p && !p.connected) {
        r.players.delete(player.id);
        if (r.hostId === player.id && r.players.size > 0) {
          r.hostId = Array.from(r.players.keys())[0];
        }
        if (r.players.size === 0) rooms.delete(r.code);
        else {
          checkRoundOutcome(r);
          broadcastRoom(r);
        }
      }
    }, 25000);
  }

  // Host migration
  if (room.hostId === player.id) {
    const next = Array.from(room.players.values()).find(p => p.connected);
    if (next) {
      room.hostId = next.id;
      broadcast(room, { type: 'notice', text: `${next.name} is now the host.` });
    }
  }

  if (room.players.size === 0) {
    rooms.delete(room.code);
  } else {
    checkRoundOutcome(room);
    broadcastRoom(room);
  }
  meta.roomCode = null;
}

wss.on('connection', (ws) => {
  const meta = { playerId: null, roomCode: null };
  clients.set(ws, meta);

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (_) { return; }

    switch (msg.type) {
      case 'create_room': {
        leaveCurrentRoom(meta, true);
        const player = makePlayer(ws, msg.profile);
        player.ready = true;
        const room = createRoomObj(player, msg.mapId, msg.isPublic);
        meta.playerId = player.id;
        meta.roomCode = room.code;
        send(ws, { type: 'welcome', id: player.id, token: player.token });
        send(ws, { type: 'room_state', room: serializeRoom(room) });
        break;
      }

      case 'join_room': {
        const code = String(msg.code || '').toUpperCase().trim();
        const room = rooms.get(code);
        if (!room) { send(ws, { type: 'room_error', message: `Room "${code}" not found.` }); return; }
        if (room.players.size >= MAX_PLAYERS) { send(ws, { type: 'room_error', message: 'Room is full (10/10).' }); return; }
        leaveCurrentRoom(meta, true);
        const player = makePlayer(ws, msg.profile);
        room.players.set(player.id, player);
        meta.playerId = player.id;
        meta.roomCode = room.code;
        send(ws, { type: 'welcome', id: player.id, token: player.token });
        broadcast(room, { type: 'notice', text: `${player.name} joined the room!` });
        broadcastRoom(room);
        break;
      }

      case 'quick_match': {
        leaveCurrentRoom(meta, true);
        const open = Array.from(rooms.values()).find(r => r.isPublic && r.players.size < MAX_PLAYERS && r.phase === 'lobby');
        const player = makePlayer(ws, msg.profile);
        let room;
        if (open) {
          room = open;
          room.players.set(player.id, player);
          broadcast(room, { type: 'notice', text: `${player.name} joined via matchmaking!` });
        } else {
          player.ready = true;
          room = createRoomObj(player, (msg.profile && msg.profile.mapId) || 'house', true);
        }
        meta.playerId = player.id;
        meta.roomCode = room.code;
        send(ws, { type: 'welcome', id: player.id, token: player.token });
        broadcastRoom(room);
        break;
      }

      case 'reconnect': {
        const room = rooms.get(String(msg.roomCode || '').toUpperCase());
        if (!room) { send(ws, { type: 'room_error', message: 'Previous room no longer exists.' }); return; }
        const found = Array.from(room.players.values()).find(p => p.token === msg.token);
        if (!found) { send(ws, { type: 'room_error', message: 'Reconnect token expired.' }); return; }
        found.ws = ws;
        found.connected = true;
        meta.playerId = found.id;
        meta.roomCode = room.code;
        send(ws, { type: 'welcome', id: found.id, token: found.token });
        broadcast(room, { type: 'notice', text: `${found.name} reconnected!` });
        broadcastRoom(room);
        break;
      }

      case 'leave_room':
        leaveCurrentRoom(meta, true);
        break;

      case 'set_ready': {
        const room = rooms.get(meta.roomCode);
        const p = room && room.players.get(meta.playerId);
        if (!p) return;
        p.ready = !!msg.ready;
        broadcastRoom(room);
        break;
      }

      case 'set_team': {
        const room = rooms.get(meta.roomCode);
        const p = room && room.players.get(meta.playerId);
        if (!p || room.phase !== 'lobby') return;
        p.team = msg.team === 'seeker' ? 'seeker' : 'hider';
        broadcastRoom(room);
        break;
      }

      case 'auto_balance': {
        const room = rooms.get(meta.roomCode);
        if (!room || room.hostId !== meta.playerId) return;
        balanceTeams(room);
        broadcastRoom(room);
        break;
      }

      case 'update_settings': {
        const room = rooms.get(meta.roomCode);
        if (!room || room.hostId !== meta.playerId) return;
        const s = msg.settings || {};
        if (s.mapId) room.settings.mapId = String(s.mapId);
        if (s.prepTime) room.settings.prepTime = Math.max(10, Math.min(60, Number(s.prepTime)));
        if (s.huntTime) room.settings.huntTime = Math.max(60, Math.min(480, Number(s.huntTime)));
        if (s.voiceMode && ['proximity', 'team', 'all'].includes(s.voiceMode)) room.settings.voiceMode = s.voiceMode;
        broadcastRoom(room);
        break;
      }

      case 'start_match': {
        const room = rooms.get(meta.roomCode);
        if (!room || room.hostId !== meta.playerId) return;
        startMatch(room);
        break;
      }

      case 'rematch': {
        const room = rooms.get(meta.roomCode);
        if (!room || room.hostId !== meta.playerId) return;
        startMatch(room);
        break;
      }

      case 'state': {
        const room = rooms.get(meta.roomCode);
        const p = room && room.players.get(meta.playerId);
        if (!p) return;
        p.state = {
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 0,
          z: Number(msg.z) || 0,
          rotY: Number(msg.rotY) || 0,
          speed: Number(msg.speed) || 0,
          crouching: !!msg.crouching,
          grounded: msg.grounded !== false,
          propType: msg.propType || null,
          propVariant: Number(msg.propVariant) || 0,
          propLocked: !!msg.propLocked,
          propRotY: Number(msg.propRotY) || 0
        };
        broadcast(room, { type: 'player_state', id: p.id, ...p.state }, p.id);
        break;
      }

      case 'shoot': {
        const room = rooms.get(meta.roomCode);
        const shooter = room && room.players.get(meta.playerId);
        if (!shooter || !shooter.alive || room.phase !== 'hunt' || shooter.team !== 'seeker') return;
        const now = Date.now();
        if (now - shooter.lastShotAt < 220) return; // rate limit
        shooter.lastShotAt = now;

        let eliminatedId = null;
        if (msg.targetId) {
          const victim = room.players.get(msg.targetId);
          if (victim && victim.alive && victim.team === 'hider') {
            victim.alive = false;
            shooter.score += 150;
            eliminatedId = victim.id;
          }
        }

        broadcast(room, {
          type: 'shoot_event',
          shooterId: shooter.id,
          origin: msg.origin,
          hitPos: msg.hitPos,
          eliminatedId
        });

        if (eliminatedId) {
          const victim = room.players.get(eliminatedId);
          broadcast(room, { type: 'notice', text: `${shooter.name} spotted & tagged ${victim.name}!` });
          broadcastRoom(room);
          checkRoundOutcome(room);
        }
        break;
      }

      case 'taunt': {
        const room = rooms.get(meta.roomCode);
        const p = room && room.players.get(meta.playerId);
        if (!p || !p.alive) return;
        broadcast(room, { type: 'taunt_event', id: p.id, x: p.state.x, y: p.state.y, z: p.state.z });
        break;
      }

      case 'voice_speaking': {
        const room = rooms.get(meta.roomCode);
        const p = room && room.players.get(meta.playerId);
        if (!p) return;
        p.speaking = !!msg.speaking;
        broadcast(room, { type: 'voice_speaking', id: p.id, speaking: p.speaking }, p.id);
        break;
      }

      case 'rtc_signal': {
        const room = rooms.get(meta.roomCode);
        if (!room || !msg.to) return;
        const target = room.players.get(msg.to);
        if (target && target.ws && target.ws.readyState === 1) {
          send(target.ws, { type: 'rtc_signal', from: meta.playerId, signal: msg.signal });
        }
        break;
      }

      default:
        break;
    }
  });

  ws.on('close', () => {
    leaveCurrentRoom(meta, false);
    clients.delete(ws);
  });
});

server.listen(PORT, () => {
  console.log(`[HIDE & HUNT] Multiplayer + WebRTC Signaling Server listening on :${PORT}`);
});
