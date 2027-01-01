/* HIDE & HUNT — Dual-Transport Online Multiplayer & WebRTC Voice Chat
 * - Works OUT OF THE BOX on GitHub Pages via PeerJS WebRTC P2P (zero server setup!)
 * - Supports Public Quick Match (auto-starts 5s countdown as soon as 2+ players match!)
 * - Also supports dedicated authoritative Node.js WebSocket server (`wss://...`) in Settings
 */
window.HHNetwork = (function () {
  const Cfg = () => window.HHConfig;

  let transport = 'none'; // 'none' | 'ws' | 'peer'
  let ws = null;
  let connected = false;
  let myId = null;
  let reconnectToken = null;
  let roomCode = null;
  let roomState = null;
  let callbacks = {};
  let intentionallyClosed = false;
  let reconnectTimer = null;

  // ---- PeerJS P2P Host/Guest State ----
  let peer = null;
  let isHost = false;
  let hostConn = null; // guest -> host DataConnection
  const guestConns = new Map(); // host: peerId -> DataConnection
  let hostRoom = null; // host-authoritative room object
  let hostTimer = null;
  let hostAutoStart = null;
  let myProfile = { name: 'Player', avatarIdx: 0 };

  // ---- WebRTC Voice Chat State ----
  let localStream = null;
  let audioCtx = null;
  let localAnalyser = null;
  let micEnabled = false;
  let muted = true;
  let pttHeld = false;
  let voiceMode = 'proximity';
  let voiceVolume = 0.85;
  let pushToTalk = false;
  let speakingInterval = null;
  let localSpeaking = false;
  const peers = new Map(); // peerId -> { pc, call, audioEl }

  let peerPositions = () => ({});
  let myTeamGetter = () => 'hider';
  let myPosGetter = () => ({ x: 0, y: 0, z: 0 });
  let peerTeamsGetter = () => ({});

  function setCallbacks(cbs) { callbacks = cbs || {}; }
  function setSpatialProviders(opts) {
    if (opts.getPositions) peerPositions = opts.getPositions;
    if (opts.getMyPos) myPosGetter = opts.getMyPos;
    if (opts.getMyTeam) myTeamGetter = opts.getMyTeam;
    if (opts.getPeerTeams) peerTeamsGetter = opts.getPeerTeams;
  }

  function emit(name, data) {
    if (callbacks[name]) callbacks[name](data);
  }

  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function hasCustomServer() {
    return !!Cfg().getServerUrl();
  }

  function hasPeerJS() {
    return typeof window.Peer === 'function';
  }

  function peerConfig() {
    return { config: { iceServers: Cfg().ICE_SERVERS }, debug: 0 };
  }

  function sendWS(msg) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }

  // ---- Generic Connect (WS if configured, else PeerJS instant ready) ----
  function connect(serverUrl, onOpen) {
    const url = (serverUrl !== undefined ? serverUrl : Cfg().getServerUrl()).trim();
    if (!url) {
      // Zero-server PeerJS mode is always ready!
      if (hasPeerJS()) {
        transport = 'peer';
        emit('status', { state: 'online_p2p', message: 'Online P2P Ready' });
        if (onOpen) onOpen();
        return true;
      }
      emit('status', { state: 'error', message: 'Online library failed to load. Check internet connection.' });
      return false;
    }

    disconnect(true);
    transport = 'ws';
    intentionallyClosed = false;
    emit('status', { state: 'connecting', message: `Connecting to ${url}…` });

    try {
      ws = new WebSocket(url);
    } catch (_) {
      emit('status', { state: 'error', message: 'Invalid WebSocket URL (use wss:// or ws://).' });
      return false;
    }

    ws.onopen = () => {
      connected = true;
      emit('status', { state: 'connected', message: 'Online Server' });
      if (reconnectToken && roomCode) {
        sendWS({ type: 'reconnect', token: reconnectToken, roomCode });
      }
      if (onOpen) onOpen();
    };
    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch (_) { return; }
      handleMessage(msg);
    };
    ws.onerror = () => emit('status', { state: 'error', message: 'Could not reach custom server.' });
    ws.onclose = () => {
      connected = false;
      emit('status', { state: 'disconnected', message: 'Disconnected from server.' });
      if (!intentionallyClosed && roomCode && reconnectToken && transport === 'ws') {
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => connect(url), 2500);
      }
    };
    return true;
  }

  function disconnect(silent = false) {
    intentionallyClosed = true;
    clearTimeout(reconnectTimer);
    cleanupPeer();
    if (ws) {
      try { ws.close(); } catch (_) {}
      ws = null;
    }
    connected = false;
    transport = 'none';
    if (!silent) {
      roomCode = null;
      roomState = null;
      myId = null;
      reconnectToken = null;
    }
  }

  function cleanupPeer() {
    clearInterval(hostTimer);
    hostTimer = null;
    hostAutoStart = null;
    hostRoom = null;
    isHost = false;
    hostConn = null;
    guestConns.forEach(c => { try { c.close(); } catch (_) {} });
    guestConns.clear();
    closeAllVoicePeers();
    if (peer) {
      try { peer.destroy(); } catch (_) {}
      peer = null;
    }
  }

  // ---- Incoming WS / Relay Message Handler ----
  function handleMessage(msg) {
    switch (msg.type) {
      case 'welcome':
        myId = msg.id;
        reconnectToken = msg.token || reconnectToken;
        emit('welcome', msg);
        break;
      case 'room_state':
        roomCode = msg.room.code;
        roomState = msg.room;
        if (msg.room.settings && msg.room.settings.voiceMode) voiceMode = msg.room.settings.voiceMode;
        syncVoicePeers(msg.room.players || []);
        emit('room_state', msg.room);
        break;
      case 'room_error': emit('room_error', msg); break;
      case 'player_state': emit('player_state', msg); break;
      case 'match_event': emit('match_event', msg); break;
      case 'shoot_event': emit('shoot_event', msg); break;
      case 'taunt_event': emit('taunt_event', msg); break;
      case 'notice': emit('notice', msg); break;
      case 'rtc_signal': handleRtcSignal(msg); break;
      case 'voice_speaking': emit('voice_speaking', msg); break;
      default: break;
    }
  }

  // =========================================================================
  // PEERJS HOST LOGIC (Zero-Server Authoritative Room & 2-Player Quick Match!)
  // =========================================================================
  function serializeHostRoom() {
    return {
      code: hostRoom.code,
      isPublic: hostRoom.isPublic,
      hostId: hostRoom.hostId,
      phase: hostRoom.phase,
      round: hostRoom.round,
      timeLeft: Math.max(0, Math.ceil(hostRoom.timeLeft)),
      autoStartLeft: hostAutoStart !== null ? Math.max(0, Math.ceil(hostAutoStart)) : null,
      settings: hostRoom.settings,
      winner: hostRoom.winner || null,
      scores: hostRoom.teamScores,
      players: Array.from(hostRoom.players.values()).map(p => ({
        id: p.id,
        name: p.name,
        avatarIdx: p.avatarIdx,
        team: p.team,
        ready: p.ready,
        alive: p.alive,
        connected: p.connected,
        score: p.score || 0,
        speaking: !!p.speaking,
        propType: p.state.propType || null,
        propVariant: p.state.propVariant || 0,
        propLocked: !!p.state.propLocked
      }))
    };
  }

  function hostBroadcast(msg, excludeId = null) {
    // Deliver locally to host
    if (excludeId !== myId) handleMessage(msg);
    guestConns.forEach((conn, id) => {
      if (id !== excludeId && conn && conn.open) {
        try { conn.send(msg); } catch (_) {}
      }
    });
  }

  function hostBroadcastRoom() {
    if (!hostRoom) return;
    hostBroadcast({ type: 'room_state', room: serializeHostRoom() });
  }

  function hostBalanceTeams() {
    const list = Array.from(hostRoom.players.values());
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    const seekers = list.length <= 2 ? 1 : Math.max(1, Math.floor(list.length / 3));
    list.forEach((p, idx) => { p.team = idx < seekers ? 'seeker' : 'hider'; });
  }

  function hostStartMatch() {
    if (!hostRoom) return;
    const count = hostRoom.players.size;
    if (count >= 2) {
      const sCount = Array.from(hostRoom.players.values()).filter(p => p.team === 'seeker').length;
      if (sCount === 0 || sCount === count) hostBalanceTeams();
    }
    hostRoom.round = 1;
    hostRoom.teamScores = { hider: 0, seeker: 0 };
    hostRoom.winner = null;
    hostAutoStart = null;
    hostBeginRound();
  }

  function hostBeginRound() {
    hostRoom.players.forEach(p => {
      p.alive = true;
      p.state.propType = null;
      p.state.propLocked = false;
    });
    hostRoom.phase = 'prep';
    hostRoom.timeLeft = hostRoom.settings.prepTime;
    hostBroadcast({ type: 'match_event', event: 'round_start', round: hostRoom.round, room: serializeHostRoom() });
    hostBroadcastRoom();
  }

  function hostEndRound(winner) {
    if (!hostRoom || hostRoom.phase === 'round_end') return;
    hostRoom.phase = 'round_end';
    hostRoom.winner = winner;
    hostRoom.timeLeft = 7;
    hostRoom.teamScores[winner] = (hostRoom.teamScores[winner] || 0) + 1;
    if (winner === 'hider') {
      hostRoom.players.forEach(p => { if (p.team === 'hider' && p.alive) p.score = (p.score || 0) + 100; });
    }
    hostBroadcast({ type: 'match_event', event: 'round_end', winner, room: serializeHostRoom() });
    hostBroadcastRoom();
  }

  function hostCheckOutcome() {
    if (!hostRoom || hostRoom.phase !== 'hunt') return;
    const hiders = Array.from(hostRoom.players.values()).filter(p => p.team === 'hider');
    const hAlive = hiders.filter(p => p.alive && p.connected).length;
    const sAlive = Array.from(hostRoom.players.values()).filter(p => p.team === 'seeker' && p.alive && p.connected).length;
    if (hiders.length > 0 && hAlive === 0) hostEndRound('seeker');
    else if (sAlive === 0 && hostRoom.players.size >= 2) hostEndRound('hider');
  }

  function hostStartTick() {
    clearInterval(hostTimer);
    hostTimer = setInterval(() => {
      if (!hostRoom) return;
      if (hostRoom.phase === 'lobby' && hostRoom.isPublic) {
        if (hostRoom.players.size >= 2) {
          if (hostAutoStart === null) {
            hostAutoStart = Cfg().AUTO_START_SEC || 5;
            hostBroadcast({ type: 'notice', text: `Match found! Starting in ${hostAutoStart}s…` });
          } else {
            hostAutoStart -= 1;
          }
          if (hostAutoStart <= 0) hostStartMatch();
          else hostBroadcastRoom();
        } else {
          hostAutoStart = null;
        }
      } else if (hostRoom.phase === 'prep') {
        hostRoom.timeLeft -= 1;
        if (hostRoom.timeLeft <= 0) {
          hostRoom.phase = 'hunt';
          hostRoom.timeLeft = hostRoom.settings.huntTime;
          hostBroadcast({ type: 'match_event', event: 'hunt_start', room: serializeHostRoom() });
        }
        hostBroadcastRoom();
      } else if (hostRoom.phase === 'hunt') {
        hostRoom.timeLeft -= 1;
        if (hostRoom.timeLeft <= 0) hostEndRound('hider');
        else hostBroadcastRoom();
      } else if (hostRoom.phase === 'round_end') {
        hostRoom.timeLeft -= 1;
        if (hostRoom.timeLeft <= 0) {
          hostRoom.players.forEach(p => { p.team = p.team === 'seeker' ? 'hider' : 'seeker'; });
          hostRoom.round += 1;
          hostBeginRound();
        } else {
          hostBroadcastRoom();
        }
      }
    }, 1000);
  }

  function hostHandleGuestAction(fromId, msg) {
    if (!hostRoom) return;
    const p = hostRoom.players.get(fromId);
    switch (msg.type) {
      case 'hello': {
        const prof = msg.profile || {};
        if (hostRoom.players.size >= 10) {
          const c = guestConns.get(fromId);
          if (c && c.open) c.send({ type: 'room_error', message: 'Room is full (10/10).' });
          return;
        }
        hostRoom.players.set(fromId, {
          id: fromId,
          name: String(prof.name || 'Player').trim().slice(0, 16) || 'Player',
          avatarIdx: Number(prof.avatarIdx || 0) % 8,
          team: hostRoom.players.size % 3 === 0 ? 'seeker' : 'hider',
          ready: hostRoom.isPublic, // Auto-ready in public quick match!
          alive: true,
          connected: true,
          score: 0,
          speaking: false,
          state: { x: 0, y: 0, z: 0, rotY: 0, speed: 0, crouching: false, grounded: true, propType: null, propVariant: 0, propLocked: false, propRotY: 0 }
        });
        const c = guestConns.get(fromId);
        if (c && c.open) c.send({ type: 'welcome', id: fromId });
        hostBroadcast({ type: 'notice', text: `${prof.name || 'A player'} joined!` });
        hostBroadcastRoom();
        break;
      }
      case 'set_ready':
        if (p) { p.ready = !!msg.ready; hostBroadcastRoom(); }
        break;
      case 'set_team':
        if (p && hostRoom.phase === 'lobby') { p.team = msg.team === 'seeker' ? 'seeker' : 'hider'; hostBroadcastRoom(); }
        break;
      case 'auto_balance':
        if (fromId === hostRoom.hostId) { hostBalanceTeams(); hostBroadcastRoom(); }
        break;
      case 'update_settings':
        if (fromId === hostRoom.hostId) {
          Object.assign(hostRoom.settings, msg.settings || {});
          hostBroadcastRoom();
        }
        break;
      case 'start_match':
      case 'rematch':
        if (fromId === hostRoom.hostId) hostStartMatch();
        break;
      case 'state':
        if (p) {
          p.state = {
            x: Number(msg.x) || 0, y: Number(msg.y) || 0, z: Number(msg.z) || 0,
            rotY: Number(msg.rotY) || 0, speed: Number(msg.speed) || 0,
            crouching: !!msg.crouching, grounded: msg.grounded !== false,
            propType: msg.propType || null, propVariant: Number(msg.propVariant) || 0,
            propLocked: !!msg.propLocked, propRotY: Number(msg.propRotY) || 0
          };
          hostBroadcast({ type: 'player_state', id: fromId, ...p.state }, fromId);
        }
        break;
      case 'shoot':
        if (p && p.alive && hostRoom.phase === 'hunt' && p.team === 'seeker') {
          let elimId = null;
          if (msg.targetId) {
            const vic = hostRoom.players.get(msg.targetId);
            if (vic && vic.alive && vic.team === 'hider') {
              vic.alive = false;
              p.score = (p.score || 0) + 150;
              elimId = vic.id;
            }
          }
          hostBroadcast({ type: 'shoot_event', shooterId: fromId, origin: msg.origin, hitPos: msg.hitPos, eliminatedId: elimId });
          if (elimId) {
            const vic = hostRoom.players.get(elimId);
            hostBroadcast({ type: 'notice', text: `${p.name} spotted ${vic.name}!` });
            hostBroadcastRoom();
            hostCheckOutcome();
          }
        }
        break;
      case 'taunt':
        if (p && p.alive) {
          hostBroadcast({ type: 'taunt_event', id: fromId, x: p.state.x, y: p.state.y, z: p.state.z });
        }
        break;
      case 'voice_speaking':
        if (p) {
          p.speaking = !!msg.speaking;
          hostBroadcast({ type: 'voice_speaking', id: fromId, speaking: p.speaking }, fromId);
        }
        break;
      default: break;
    }
  }

  function startPeerHost(peerId, displayCode, profile, mapId, isPublic) {
    return new Promise((resolve, reject) => {
      cleanupPeer();
      transport = 'peer';
      isHost = true;
      myProfile = { name: String(profile.name || 'Player').slice(0, 16), avatarIdx: Number(profile.avatarIdx || 0) };
      emit('status', { state: 'connecting', message: isPublic ? 'Finding match…' : 'Creating room…' });

      const p = new window.Peer(peerId, peerConfig());
      peer = p;

      let settled = false;
      p.on('open', (id) => {
        if (settled) return;
        settled = true;
        myId = id;
        connected = true;
        roomCode = displayCode;
        hostRoom = {
          code: displayCode,
          isPublic: !!isPublic,
          hostId: id,
          phase: 'lobby',
          round: 1,
          timeLeft: 0,
          winner: null,
          teamScores: { hider: 0, seeker: 0 },
          settings: { mapId: mapId || 'house', prepTime: 25, huntTime: 180, voiceMode: 'proximity', maxPlayers: 10 },
          players: new Map([[id, {
            id,
            name: myProfile.name,
            avatarIdx: myProfile.avatarIdx,
            team: 'hider',
            ready: true,
            alive: true,
            connected: true,
            score: 0,
            speaking: false,
            state: { x: 0, y: 0, z: 0, rotY: 0, speed: 0, crouching: false, grounded: true, propType: null, propVariant: 0, propLocked: false, propRotY: 0 }
          }]])
        };
        hostStartTick();
        emit('status', { state: 'connected', message: isPublic ? 'Online Queue' : 'Room Live' });
        emit('welcome', { id });
        hostBroadcastRoom();
        resolve(displayCode);
      });

      p.on('connection', (conn) => {
        guestConns.set(conn.peer, conn);
        conn.on('data', (msg) => hostHandleGuestAction(conn.peer, msg));
        conn.on('close', () => {
          guestConns.delete(conn.peer);
          if (hostRoom && hostRoom.players.has(conn.peer)) {
            const left = hostRoom.players.get(conn.peer);
            hostRoom.players.delete(conn.peer);
            hostBroadcast({ type: 'notice', text: `${left.name} left the room.` });
            hostCheckOutcome();
            hostBroadcastRoom();
          }
        });
      });

      p.on('call', (call) => answerIncomingVoiceCall(call));

      p.on('error', (err) => {
        if (!settled) {
          settled = true;
          reject(err);
        } else if (err && err.type === 'peer-unavailable') {
          emit('room_error', { message: 'Room not found or host offline.' });
        }
      });
    });
  }

  function startPeerGuest(hostPeerId, profile) {
    return new Promise((resolve, reject) => {
      cleanupPeer();
      transport = 'peer';
      isHost = false;
      myProfile = { name: String(profile.name || 'Player').slice(0, 16), avatarIdx: Number(profile.avatarIdx || 0) };
      emit('status', { state: 'connecting', message: 'Joining room…' });

      const p = new window.Peer(undefined, peerConfig());
      peer = p;

      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) { settled = true; reject(new Error('timeout')); }
      }, 6500);

      p.on('open', (id) => {
        myId = id;
        const conn = p.connect(hostPeerId, { reliable: true });
        hostConn = conn;
        conn.on('open', () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          connected = true;
          conn.send({ type: 'hello', profile: myProfile });
          emit('status', { state: 'connected', message: 'Room Connected' });
          resolve(id);
        });
        conn.on('data', (msg) => handleMessage(msg));
        conn.on('close', () => {
          connected = false;
          emit('room_error', { message: 'Host disconnected from the room.' });
          emit('status', { state: 'online_p2p', message: 'Online P2P Ready' });
        });
        conn.on('error', () => {
          if (!settled) { settled = true; clearTimeout(timer); reject(new Error('conn_error')); }
        });
      });

      p.on('call', (call) => answerIncomingVoiceCall(call));

      p.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err);
        }
      });
    });
  }

  function peerAction(msg) {
    if (isHost) hostHandleGuestAction(myId, msg);
    else if (hostConn && hostConn.open) {
      try { hostConn.send(msg); } catch (_) {}
    }
  }

  // ---- Public Room & Match API ----
  async function createRoom(profile, mapId, isPublic = false) {
    if (hasCustomServer()) return sendWS({ type: 'create_room', profile, mapId, isPublic });
    if (!hasPeerJS()) { emit('room_error', { message: 'PeerJS not loaded yet. Check your connection.' }); return; }
    const code = genCode();
    const peerId = `${Cfg().PEER_PREFIX}-room-${code}`;
    try {
      await startPeerHost(peerId, code, profile, mapId, isPublic);
    } catch (e) {
      emit('room_error', { message: 'Could not create room. Please retry in a second.' });
      emit('status', { state: 'online_p2p', message: 'Online P2P Ready' });
    }
  }

  async function joinRoom(code, profile) {
    const clean = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (!clean) { emit('room_error', { message: 'Enter a valid room code.' }); return; }
    if (hasCustomServer()) return sendWS({ type: 'join_room', code: clean, profile });
    if (!hasPeerJS()) { emit('room_error', { message: 'PeerJS not loaded yet. Check your connection.' }); return; }
    const hostPeerId = `${Cfg().PEER_PREFIX}-room-${clean}`;
    try {
      await startPeerGuest(hostPeerId, profile);
    } catch (e) {
      emit('room_error', { message: `Room "${clean}" not found or unreachable.` });
      emit('status', { state: 'online_p2p', message: 'Online P2P Ready' });
    }
  }

  async function quickMatch(profile) {
    if (hasCustomServer()) return sendWS({ type: 'quick_match', profile });
    if (!hasPeerJS()) { emit('room_error', { message: 'PeerJS not loaded yet. Check your connection.' }); return; }
    emit('status', { state: 'connecting', message: 'Searching online…' });

    const slots = Cfg().PUBLIC_LOBBY_SLOTS || 6;
    for (let i = 1; i <= slots; i++) {
      const code = `PUB00${i}`;
      const pid = `${Cfg().PEER_PREFIX}-pub-${i}`;
      // Try claiming the slot as host; if taken, join that waiting player immediately!
      try {
        await startPeerHost(pid, code, profile, profile.mapId || 'house', true);
        emit('notice', { text: 'Public Lobby open! Match auto-starts as soon as a 2nd player joins.' });
        return;
      } catch (err) {
        if (err && err.type === 'unavailable-id') {
          try {
            await startPeerGuest(pid, profile);
            emit('notice', { text: 'Joined online player! Match starting shortly…' });
            return;
          } catch (_) {
            // Slot busy or stale; try next slot!
          }
        }
      }
    }
    // Fallback: create a fresh room so the player is never stuck
    await createRoom(profile, profile.mapId || 'house', true);
  }

  function leaveRoom() {
    if (transport === 'ws') sendWS({ type: 'leave_room' });
    cleanupPeer();
    roomCode = null;
    roomState = null;
    reconnectToken = null;
    emit('status', { state: hasCustomServer() ? 'connected' : 'online_p2p', message: hasCustomServer() ? 'Online Server' : 'Online P2P Ready' });
  }

  function setReady(ready) { return transport === 'ws' ? sendWS({ type: 'set_ready', ready }) : peerAction({ type: 'set_ready', ready }); }
  function setTeam(team) { return transport === 'ws' ? sendWS({ type: 'set_team', team }) : peerAction({ type: 'set_team', team }); }
  function autoBalance() { return transport === 'ws' ? sendWS({ type: 'auto_balance' }) : peerAction({ type: 'auto_balance' }); }
  function updateSettings(settings) { return transport === 'ws' ? sendWS({ type: 'update_settings', settings }) : peerAction({ type: 'update_settings', settings }); }
  function startMatch() { return transport === 'ws' ? sendWS({ type: 'start_match' }) : peerAction({ type: 'start_match' }); }
  function rematch() { return transport === 'ws' ? sendWS({ type: 'rematch' }) : peerAction({ type: 'rematch' }); }
  function sendState(state) { return transport === 'ws' ? sendWS({ type: 'state', ...state }) : peerAction({ type: 'state', ...state }); }
  function sendShoot(payload) { return transport === 'ws' ? sendWS({ type: 'shoot', ...payload }) : peerAction({ type: 'shoot', ...payload }); }
  function sendTaunt() { return transport === 'ws' ? sendWS({ type: 'taunt' }) : peerAction({ type: 'taunt' }); }

  // =========================================================================
  // REAL-TIME WEBRTC VOICE CHAT (Works in BOTH PeerJS P2P & WebSocket Server!)
  // =========================================================================
  async function enableMicrophone() {
    if (localStream) {
      micEnabled = true; muted = false; applyMicTrack();
      emit('voice_local', { enabled: true, muted, speaking: localSpeaking });
      return true;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      emit('voice_error', { message: 'Microphone not supported in this browser.' });
      return false;
    }
    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      });
      micEnabled = true; muted = false; applyMicTrack();

      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        audioCtx = audioCtx || new AC();
        const src = audioCtx.createMediaStreamSource(localStream);
        localAnalyser = audioCtx.createAnalyser();
        localAnalyser.fftSize = 256;
        src.connect(localAnalyser);
      }

      if (transport === 'peer' && peer && roomState) {
        roomState.players.forEach(pl => {
          if (pl.id !== myId) callPeerVoice(pl.id);
        });
      } else if (transport === 'ws') {
        peers.forEach((p, peerId) => {
          if (!p.pc) return;
          localStream.getTracks().forEach(t => {
            if (!p.pc.getSenders().some(s => s.track && s.track.kind === 'audio')) p.pc.addTrack(t, localStream);
          });
          if (myId && myId < peerId) createAndSendOffer(peerId, p.pc);
        });
      }

      startSpeakingLoop();
      emit('voice_local', { enabled: true, muted, speaking: false });
      return true;
    } catch (_) {
      emit('voice_error', { message: 'Microphone permission denied.' });
      return false;
    }
  }

  function callPeerVoice(remoteId) {
    if (!peer || !localStream || remoteId === myId) return;
    if (peers.has(remoteId) && peers.get(remoteId).call) return;
    try {
      const call = peer.call(remoteId, localStream);
      attachVoiceCall(remoteId, call);
    } catch (_) {}
  }

  function answerIncomingVoiceCall(call) {
    try {
      call.answer(localStream || undefined);
      attachVoiceCall(call.peer, call);
    } catch (_) {}
  }

  function attachVoiceCall(remoteId, call) {
    const entry = peers.get(remoteId) || {};
    entry.call = call;
    peers.set(remoteId, entry);
    call.on('stream', (stream) => {
      if (!entry.audioEl) {
        const a = document.createElement('audio');
        a.autoplay = true;
        a.playsInline = true;
        a.volume = voiceVolume;
        a.style.display = 'none';
        document.body.appendChild(a);
        entry.audioEl = a;
      }
      entry.audioEl.srcObject = stream;
      entry.audioEl.play().catch(() => {});
      updateSpatialAudio();
    });
    call.on('close', () => {
      if (entry.audioEl) entry.audioEl.remove();
      peers.delete(remoteId);
    });
  }

  function applyMicTrack() {
    if (!localStream) return;
    const active = micEnabled && (!muted) && (!pushToTalk || pttHeld);
    localStream.getAudioTracks().forEach(t => { t.enabled = active; });
  }

  function toggleMute() {
    if (!micEnabled) { enableMicrophone(); return; }
    muted = !muted;
    applyMicTrack();
    emit('voice_local', { enabled: micEnabled, muted, speaking: localSpeaking && !muted });
  }

  function setPushToTalk(enabled) { pushToTalk = !!enabled; applyMicTrack(); }
  function setPttHeld(held) { pttHeld = !!held; applyMicTrack(); }
  function setVoiceVolume(v) { voiceVolume = Math.max(0, Math.min(1, v)); updateSpatialAudio(); }
  function setVoiceMode(mode) { voiceMode = mode; updateSpatialAudio(); }

  function startSpeakingLoop() {
    if (speakingInterval) return;
    const buf = new Uint8Array(128);
    speakingInterval = setInterval(() => {
      if (localAnalyser && micEnabled && !muted && (!pushToTalk || pttHeld)) {
        localAnalyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        const nowSpeak = (sum / buf.length) > 16;
        if (nowSpeak !== localSpeaking) {
          localSpeaking = nowSpeak;
          if (transport === 'ws') sendWS({ type: 'voice_speaking', speaking: localSpeaking });
          else if (transport === 'peer') peerAction({ type: 'voice_speaking', speaking: localSpeaking });
          emit('voice_local', { enabled: micEnabled, muted, speaking: localSpeaking });
        }
      } else if (localSpeaking) {
        localSpeaking = false;
        emit('voice_local', { enabled: micEnabled, muted, speaking: false });
      }
      updateSpatialAudio();
    }, 140);
  }

  function updateSpatialAudio() {
    const posMap = peerPositions();
    const myPos = myPosGetter();
    const myTeam = myTeamGetter();
    const teamMap = peerTeamsGetter();
    peers.forEach((p, peerId) => {
      if (!p.audioEl) return;
      let gain = voiceVolume;
      if (voiceMode === 'team') {
        const pt = teamMap[peerId];
        if (pt && pt !== myTeam) gain = 0;
      } else if (voiceMode === 'proximity') {
        const pp = posMap[peerId];
        if (pp && myPos) {
          const dist = Math.hypot(pp.x - myPos.x, pp.z - myPos.z, (pp.y - myPos.y) * 1.3);
          const falloff = Math.max(0, Math.min(1, 1 - (dist - 3) / 18));
          gain = voiceVolume * falloff * falloff;
        }
      }
      p.audioEl.volume = Math.max(0, Math.min(1, gain));
    });
  }

  function syncVoicePeers(players) {
    if (!myId || !connected) return;
    const activeIds = new Set(players.map(p => p.id).filter(id => id !== myId));
    peers.forEach((p, id) => {
      if (!activeIds.has(id)) {
        try { if (p.pc) p.pc.close(); if (p.call) p.call.close(); } catch (_) {}
        if (p.audioEl) p.audioEl.remove();
        peers.delete(id);
      }
    });
    if (transport === 'peer' && localStream) {
      activeIds.forEach(peerId => {
        if (!peers.has(peerId) && myId < peerId) callPeerVoice(peerId);
      });
    } else if (transport === 'ws') {
      activeIds.forEach(peerId => {
        if (!peers.has(peerId)) {
          const pc = createPeerConnection(peerId);
          if (myId < peerId) createAndSendOffer(peerId, pc);
        }
      });
    }
  }

  function createPeerConnection(peerId) {
    const pc = new RTCPeerConnection({ iceServers: Cfg().ICE_SERVERS });
    const entry = { pc, audioEl: null };
    peers.set(peerId, entry);
    if (localStream) localStream.getTracks().forEach(t => pc.addTrack(t, localStream));
    else { try { pc.addTransceiver('audio', { direction: 'recvonly' }); } catch (_) {} }
    pc.onicecandidate = (ev) => {
      if (ev.candidate) sendWS({ type: 'rtc_signal', to: peerId, signal: { candidate: ev.candidate } });
    };
    pc.ontrack = (ev) => {
      const stream = ev.streams && ev.streams[0];
      if (!stream) return;
      if (!entry.audioEl) {
        const a = document.createElement('audio');
        a.autoplay = true; a.playsInline = true; a.volume = voiceVolume; a.style.display = 'none';
        document.body.appendChild(a);
        entry.audioEl = a;
      }
      entry.audioEl.srcObject = stream;
      entry.audioEl.play().catch(() => {});
      updateSpatialAudio();
    };
    return pc;
  }

  async function createAndSendOffer(peerId, pc) {
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendWS({ type: 'rtc_signal', to: peerId, signal: { sdp: pc.localDescription } });
    } catch (_) {}
  }

  async function handleRtcSignal(msg) {
    const fromId = msg.from, sig = msg.signal;
    if (!fromId || !sig) return;
    let entry = peers.get(fromId);
    if (!entry || !entry.pc) {
      const pc = createPeerConnection(fromId);
      entry = { pc, audioEl: null };
      peers.set(fromId, entry);
    }
    try {
      if (sig.sdp) {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(sig.sdp));
        if (sig.sdp.type === 'offer') {
          const answer = await entry.pc.createAnswer();
          await entry.pc.setLocalDescription(answer);
          sendWS({ type: 'rtc_signal', to: fromId, signal: { sdp: entry.pc.localDescription } });
        }
      } else if (sig.candidate) {
        await entry.pc.addIceCandidate(new RTCIceCandidate(sig.candidate));
      }
    } catch (_) {}
  }

  function closeAllVoicePeers() {
    peers.forEach(p => {
      try { if (p.pc) p.pc.close(); if (p.call) p.call.close(); } catch (_) {}
      if (p.audioEl) p.audioEl.remove();
    });
    peers.clear();
  }

  return {
    isConnected: () => connected || hasPeerJS(),
    getTransport: () => transport,
    getMyId: () => myId,
    getRoomCode: () => roomCode,
    getRoomState: () => roomState,
    setCallbacks,
    setSpatialProviders,
    connect,
    disconnect,
    createRoom,
    joinRoom,
    quickMatch,
    leaveRoom,
    setReady,
    setTeam,
    autoBalance,
    updateSettings,
    startMatch,
    rematch,
    sendState,
    sendShoot,
    sendTaunt,
    enableMicrophone,
    toggleMute,
    setPushToTalk,
    setPttHeld,
    setVoiceVolume,
    setVoiceMode
  };
})();
