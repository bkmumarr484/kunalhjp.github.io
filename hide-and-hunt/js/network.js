/* HIDE & HUNT — Real-Time WebSocket Multiplayer & WebRTC Voice Chat Manager */
window.HHNetwork = (function () {
  let ws = null;
  let connected = false;
  let myId = null;
  let reconnectToken = null;
  let roomCode = null;
  let roomState = null;
  let callbacks = {};
  let intentionallyClosed = false;
  let reconnectTimer = null;

  // ---- WebRTC Voice Chat State ----
  let localStream = null;
  let audioCtx = null;
  let localAnalyser = null;
  let micEnabled = false;
  let muted = true;
  let pttHeld = false;
  let voiceMode = 'proximity'; // proximity | team | all
  let voiceVolume = 0.85;
  let pushToTalk = false;
  let speakingInterval = null;
  let localSpeaking = false;
  const peers = new Map(); // peerId -> { pc, audioEl, gainNode, analyser, speaking, remoteStream }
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

  function send(msg) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }

  function connect(serverUrl, onOpen) {
    const url = (serverUrl || window.HHConfig.getServerUrl()).trim();
    if (!url) {
      emit('status', { state: 'unconfigured', message: 'No multiplayer server URL configured yet.' });
      return false;
    }

    disconnect(true);
    intentionallyClosed = false;
    emit('status', { state: 'connecting', message: `Connecting to ${url}…` });

    try {
      ws = new WebSocket(url);
    } catch (err) {
      emit('status', { state: 'error', message: 'Invalid WebSocket URL (use wss:// or ws://).' });
      return false;
    }

    ws.onopen = () => {
      connected = true;
      emit('status', { state: 'connected', message: 'Online server connected' });
      if (reconnectToken && roomCode) {
        send({ type: 'reconnect', token: reconnectToken, roomCode });
      }
      if (onOpen) onOpen();
    };

    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch (_) { return; }
      handleMessage(msg);
    };

    ws.onerror = () => {
      emit('status', { state: 'error', message: 'Could not reach multiplayer server.' });
    };

    ws.onclose = () => {
      connected = false;
      emit('status', { state: 'disconnected', message: 'Disconnected from server.' });
      if (!intentionallyClosed && roomCode && reconnectToken) {
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => connect(url), 2500);
      }
    };
    return true;
  }

  function disconnect(silent = false) {
    intentionallyClosed = true;
    clearTimeout(reconnectTimer);
    closeAllPeers();
    if (ws) {
      try { ws.close(); } catch (_) {}
      ws = null;
    }
    connected = false;
    if (!silent) {
      roomCode = null;
      roomState = null;
      myId = null;
      reconnectToken = null;
    }
  }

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
        if (msg.room.settings && msg.room.settings.voiceMode) {
          voiceMode = msg.room.settings.voiceMode;
        }
        syncVoicePeers(msg.room.players || []);
        emit('room_state', msg.room);
        break;
      case 'room_error':
        emit('room_error', msg);
        break;
      case 'player_state':
        emit('player_state', msg);
        break;
      case 'match_event':
        emit('match_event', msg);
        break;
      case 'shoot_event':
        emit('shoot_event', msg);
        break;
      case 'taunt_event':
        emit('taunt_event', msg);
        break;
      case 'notice':
        emit('notice', msg);
        break;
      case 'rtc_signal':
        handleRtcSignal(msg);
        break;
      case 'voice_speaking':
        emit('voice_speaking', msg);
        break;
      default:
        break;
    }
  }

  // ---- Room & Match Actions ----
  function createRoom(profile, mapId, isPublic = false) {
    return send({ type: 'create_room', profile, mapId, isPublic });
  }
  function joinRoom(code, profile) {
    return send({ type: 'join_room', code: (code || '').toUpperCase().trim(), profile });
  }
  function quickMatch(profile) {
    return send({ type: 'quick_match', profile });
  }
  function leaveRoom() {
    send({ type: 'leave_room' });
    closeAllPeers();
    roomCode = null;
    roomState = null;
    reconnectToken = null;
  }
  function setReady(ready) { return send({ type: 'set_ready', ready }); }
  function setTeam(team) { return send({ type: 'set_team', team }); }
  function autoBalance() { return send({ type: 'auto_balance' }); }
  function updateSettings(settings) { return send({ type: 'update_settings', settings }); }
  function startMatch() { return send({ type: 'start_match' }); }
  function rematch() { return send({ type: 'rematch' }); }
  function sendState(state) { return send({ type: 'state', ...state }); }
  function sendShoot(payload) { return send({ type: 'shoot', ...payload }); }
  function sendTaunt() { return send({ type: 'taunt' }); }
  function sendScan() { return send({ type: 'scan' }); }

  // =========================================================================
  // REAL-TIME WEBRTC VOICE CHAT (Proximity / Team / All-Player)
  // =========================================================================
  async function enableMicrophone() {
    if (localStream) {
      micEnabled = true;
      muted = false;
      applyMicTrack();
      emit('voice_local', { enabled: true, muted, speaking: localSpeaking });
      return true;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      emit('voice_error', { message: 'Microphone API not available in this browser.' });
      return false;
    }
    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      });
      micEnabled = true;
      muted = false;
      applyMicTrack();

      // Speaking indicator analyser
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        audioCtx = audioCtx || new AC();
        const src = audioCtx.createMediaStreamSource(localStream);
        localAnalyser = audioCtx.createAnalyser();
        localAnalyser.fftSize = 256;
        src.connect(localAnalyser);
      }

      // Attach local tracks to existing peers & renegotiate
      peers.forEach((p, peerId) => {
        localStream.getTracks().forEach(track => {
          const exists = p.pc.getSenders().some(s => s.track && s.track.kind === 'audio');
          if (!exists) p.pc.addTrack(track, localStream);
        });
        if (myId && myId < peerId) createAndSendOffer(peerId, p.pc);
      });

      startSpeakingLoop();
      emit('voice_local', { enabled: true, muted, speaking: false });
      return true;
    } catch (err) {
      emit('voice_error', { message: 'Microphone permission denied.' });
      return false;
    }
  }

  function applyMicTrack() {
    if (!localStream) return;
    const active = micEnabled && (!muted) && (!pushToTalk || pttHeld);
    localStream.getAudioTracks().forEach(t => { t.enabled = active; });
  }

  function toggleMute() {
    if (!micEnabled) {
      enableMicrophone();
      return;
    }
    muted = !muted;
    applyMicTrack();
    emit('voice_local', { enabled: micEnabled, muted, speaking: localSpeaking && !muted });
  }

  function setPushToTalk(enabled) {
    pushToTalk = !!enabled;
    applyMicTrack();
  }

  function setPttHeld(held) {
    pttHeld = !!held;
    applyMicTrack();
  }

  function setVoiceVolume(v) {
    voiceVolume = Math.max(0, Math.min(1, v));
    updateSpatialAudio();
  }

  function setVoiceMode(mode) {
    voiceMode = mode;
    updateSpatialAudio();
  }

  function startSpeakingLoop() {
    if (speakingInterval) return;
    const buf = new Uint8Array(128);
    speakingInterval = setInterval(() => {
      if (localAnalyser && micEnabled && !muted && (!pushToTalk || pttHeld)) {
        localAnalyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        const avg = sum / buf.length;
        const nowSpeak = avg > 16;
        if (nowSpeak !== localSpeaking) {
          localSpeaking = nowSpeak;
          send({ type: 'voice_speaking', speaking: localSpeaking });
          emit('voice_local', { enabled: micEnabled, muted, speaking: localSpeaking });
        }
      } else if (localSpeaking) {
        localSpeaking = false;
        send({ type: 'voice_speaking', speaking: false });
        emit('voice_local', { enabled: micEnabled, muted, speaking: false });
      }
      updateSpatialAudio();
    }, 120);
  }

  function updateSpatialAudio() {
    const posMap = peerPositions();
    const myPos = myPosGetter();
    const myTeam = myTeamGetter();
    const teamMap = peerTeamsGetter();

    peers.forEach((peer, peerId) => {
      if (!peer.audioEl) return;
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
      peer.audioEl.volume = Math.max(0, Math.min(1, gain));
    });
  }

  function syncVoicePeers(players) {
    if (!myId || !connected) return;
    const activeIds = new Set(players.map(p => p.id).filter(id => id !== myId));

    // Remove departed peers
    peers.forEach((p, id) => {
      if (!activeIds.has(id)) {
        try { p.pc.close(); } catch (_) {}
        if (p.audioEl) p.audioEl.remove();
        peers.delete(id);
      }
    });

    // Connect new peers (deterministic initiator: lower id sends offer)
    activeIds.forEach(peerId => {
      if (!peers.has(peerId)) {
        const pc = createPeerConnection(peerId);
        if (myId < peerId) createAndSendOffer(peerId, pc);
      }
    });
  }

  function createPeerConnection(peerId) {
    const pc = new RTCPeerConnection({ iceServers: window.HHConfig.ICE_SERVERS });
    const entry = { pc, audioEl: null };
    peers.set(peerId, entry);

    if (localStream) {
      localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
    } else {
      try { pc.addTransceiver('audio', { direction: 'recvonly' }); } catch (_) {}
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        send({ type: 'rtc_signal', to: peerId, signal: { candidate: ev.candidate } });
      }
    };

    pc.ontrack = (ev) => {
      const stream = ev.streams && ev.streams[0];
      if (!stream) return;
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
    };

    return pc;
  }

  async function createAndSendOffer(peerId, pc) {
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      send({ type: 'rtc_signal', to: peerId, signal: { sdp: pc.localDescription } });
    } catch (_) {}
  }

  async function handleRtcSignal(msg) {
    const fromId = msg.from;
    const sig = msg.signal;
    if (!fromId || !sig) return;
    let entry = peers.get(fromId);
    if (!entry) {
      const pc = createPeerConnection(fromId);
      entry = { pc, audioEl: null };
      peers.set(fromId, entry);
    }
    const pc = entry.pc;
    try {
      if (sig.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(sig.sdp));
        if (sig.sdp.type === 'offer') {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          send({ type: 'rtc_signal', to: fromId, signal: { sdp: pc.localDescription } });
        }
      } else if (sig.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(sig.candidate));
      }
    } catch (_) {}
  }

  function closeAllPeers() {
    peers.forEach(p => {
      try { p.pc.close(); } catch (_) {}
      if (p.audioEl) p.audioEl.remove();
    });
    peers.clear();
  }

  return {
    isConnected: () => connected,
    getMyId: () => myId,
    getRoomCode: () => roomCode,
    getRoomState: () => roomState,
    getVoiceState: () => ({ micEnabled, muted, speaking: localSpeaking, voiceMode, pushToTalk }),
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
    sendScan,
    enableMicrophone,
    toggleMute,
    setPushToTalk,
    setPttHeld,
    setVoiceVolume,
    setVoiceMode
  };
})();
