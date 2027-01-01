/* Pulse Call — Smooth 1-on-1 WebRTC Video & Voice Calling (Zero-Server PeerJS) */
(function () {
  const PEER_PREFIX = 'kunalhjp-vcall-v1';
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' }
  ];

  const $ = (id) => document.getElementById(id);

  // State
  let myName = (() => {
    try { return localStorage.getItem('pc_name') || ''; } catch (_) { return ''; }
  })();
  let facingMode = 'user'; // 'user' | 'environment'
  let localStream = null;
  let screenTrack = null;
  let micOn = true;
  let camOn = true;
  let peer = null;
  let mediaCall = null;
  let dataConn = null;
  let roomCode = '';
  let partnerName = 'Friend';
  let partnerCamOn = true;
  let partnerMicOn = true;
  let callStartedAt = 0;
  let timerInterval = null;
  let statsInterval = null;
  let speakInterval = null;
  let audioCtx = null;
  let localAnalyser = null;
  let remoteAnalyser = null;
  let unreadChat = 0;
  let isSwapped = false;
  let isInCall = false;

  // Helpers
  function toast(msg, ms = 2800) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    $('toastBox').appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 320);
    }, ms);
  }

  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function cleanCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }

  function getName() {
    const val = ($('displayName').value || '').trim().slice(0, 20);
    myName = val || 'Guest';
    try { localStorage.setItem('pc_name', myName); } catch (_) {}
    updateAvatarInitials();
    return myName;
  }

  function updateAvatarInitials() {
    const ch = (myName || $('displayName').value || 'Y').trim().charAt(0).toUpperCase() || 'Y';
    $('previewInitial').textContent = ch;
    $('localInitial').textContent = ch;
  }

  function peerConfig() {
    return { config: { iceServers: ICE_SERVERS }, debug: 0 };
  }

  function ensurePeerReady() {
    return typeof window.Peer === 'function';
  }

  // ==================== CAMERA & MIC ====================
  async function acquireMedia(requestedFacing = 'user', silent = false) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('previewStatus').textContent = 'Camera API unavailable';
      if (!silent) toast('Camera/Mic requires HTTPS or localhost.');
      return null;
    }

    const attempts = [
      {
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: { facingMode: requestedFacing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } }
      },
      {
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: { facingMode: requestedFacing, width: { ideal: 640 }, height: { ideal: 480 } }
      },
      {
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      }
    ];

    let stream = null;
    for (const constraints of attempts) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (_) {}
    }

    if (!stream) {
      camOn = false;
      $('previewStatus').textContent = 'Permission blocked — Voice/Cam denied';
      syncMediaUI();
      if (!silent) toast('Please allow camera/mic permission in browser settings.');
      return null;
    }

    localStream = stream;
    const hasVideo = stream.getVideoTracks().length > 0;
    camOn = hasVideo;
    micOn = stream.getAudioTracks().length > 0;
    facingMode = requestedFacing;

    $('previewVideo').srcObject = stream;
    $('localVideo').srcObject = stream;
    $('previewStatus').textContent = hasVideo ? 'HD Camera Ready' : 'Voice Only (No Camera)';
    setupLocalAnalyser(stream);
    syncMediaUI();
    return stream;
  }

  function setupLocalAnalyser(stream) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !stream.getAudioTracks().length) return;
      audioCtx = audioCtx || new AC();
      const src = audioCtx.createMediaStreamSource(stream);
      localAnalyser = audioCtx.createAnalyser();
      localAnalyser.fftSize = 256;
      src.connect(localAnalyser);
    } catch (_) {}
  }

  function setupRemoteAnalyser(stream) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !stream.getAudioTracks().length) return;
      audioCtx = audioCtx || new AC();
      const src = audioCtx.createMediaStreamSource(stream);
      remoteAnalyser = audioCtx.createAnalyser();
      remoteAnalyser.fftSize = 256;
      src.connect(remoteAnalyser);
    } catch (_) {}
  }

  function syncMediaUI() {
    if (localStream) {
      localStream.getAudioTracks().forEach((t) => { t.enabled = micOn; });
      localStream.getVideoTracks().forEach((t) => { t.enabled = camOn; });
    }

    const noMirror = facingMode === 'environment' || !!screenTrack;
    $('previewCard').classList.toggle('no-mirror', noMirror);
    $('localTile').classList.toggle('no-mirror', noMirror);

    $('previewAvatar').classList.toggle('hidden', camOn);
    $('localPlaceholder').classList.toggle('hidden', camOn);
    $('localMuteIcon').classList.toggle('hidden', micOn);

    $('btnPrevMic').textContent = micOn ? '🎤' : '🔇';
    $('btnPrevMic').className = `icon-btn ${micOn ? 'active' : 'off'}`;
    $('btnPrevCam').textContent = camOn ? '📹' : '🚫';
    $('btnPrevCam').className = `icon-btn ${camOn ? 'active' : 'off'}`;

    $('micIco').textContent = micOn ? '🎤' : '🔇';
    $('micLbl').textContent = micOn ? 'Mic' : 'Muted';
    $('btnMic').className = `dock-btn ${micOn ? 'active' : 'off'}`;

    $('camIco').textContent = camOn ? '📹' : '🚫';
    $('camLbl').textContent = camOn ? 'Cam' : 'Cam Off';
    $('btnCam').className = `dock-btn ${camOn ? 'active' : 'off'}`;

    $('btnScreen').classList.toggle('active', !!screenTrack);

    sendData({ type: 'status', name: myName, micOn, camOn });
  }

  function syncRemoteUI() {
    $('remoteNameTag').textContent = partnerName;
    $('remotePlaceholderName').textContent = partnerName;
    $('remoteInitial').textContent = (partnerName || 'F').charAt(0).toUpperCase();
    $('remotePlaceholder').classList.toggle('hidden', partnerCamOn);
    $('remoteMuteIcon').classList.toggle('hidden', partnerMicOn);
    if (isInCall) $('callPartnerTitle').textContent = partnerName;
  }

  function toggleMic() {
    micOn = !micOn;
    syncMediaUI();
  }

  function toggleCam() {
    if (screenTrack) stopScreenShare();
    if (!localStream || !localStream.getVideoTracks().length) {
      toast('No camera track available.');
      return;
    }
    camOn = !camOn;
    syncMediaUI();
  }

  async function flipCamera() {
    if (screenTrack) return;
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } },
        audio: false
      });
      const newTrack = newStream.getVideoTracks()[0];
      if (!newTrack) return;

      const oldTracks = localStream ? localStream.getVideoTracks() : [];
      oldTracks.forEach((t) => {
        if (localStream) localStream.removeTrack(t);
        t.stop();
      });
      if (localStream) localStream.addTrack(newTrack);
      else localStream = newStream;

      facingMode = nextFacing;
      camOn = true;
      await replaceVideoSenderTrack(newTrack);
      $('previewVideo').srcObject = localStream;
      $('localVideo').srcObject = localStream;
      syncMediaUI();
      toast(nextFacing === 'environment' ? 'Back camera active' : 'Front camera active', 1500);
    } catch (_) {
      toast('Could not switch camera on this device.');
    }
  }

  async function replaceVideoSenderTrack(newTrack) {
    if (!mediaCall || !mediaCall.peerConnection) return;
    const senders = mediaCall.peerConnection.getSenders();
    const vs = senders.find((s) => s.track && s.track.kind === 'video');
    if (vs) {
      await vs.replaceTrack(newTrack);
    }
  }

  async function toggleScreenShare() {
    if (screenTrack) {
      await stopScreenShare();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      toast('Screen sharing is not supported on this browser.');
      return;
    }
    try {
      const disp = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      screenTrack = disp.getVideoTracks()[0];
      screenTrack.onended = () => stopScreenShare();
      await replaceVideoSenderTrack(screenTrack);
      const previewMix = new MediaStream([screenTrack]);
      $('localVideo').srcObject = previewMix;
      camOn = true;
      syncMediaUI();
      toast('Sharing your screen!');
    } catch (_) {}
  }

  async function stopScreenShare() {
    if (!screenTrack) return;
    screenTrack.stop();
    screenTrack = null;
    const camTrack = localStream && localStream.getVideoTracks()[0];
    if (camTrack) {
      await replaceVideoSenderTrack(camTrack);
      $('localVideo').srcObject = localStream;
    }
    syncMediaUI();
  }

  // ==================== PEERJS SIGNALING ====================
  function destroyPeer() {
    if (mediaCall) { try { mediaCall.close(); } catch (_) {} mediaCall = null; }
    if (dataConn) { try { dataConn.close(); } catch (_) {} dataConn = null; }
    if (peer) { try { peer.destroy(); } catch (_) {} peer = null; }
  }

  async function hostCall() {
    if (!ensurePeerReady()) { toast('Connection library failed to load. Refresh the page.'); return; }
    getName();
    if (!localStream) await acquireMedia(facingMode);
    if (!localStream) return;

    destroyPeer();
    roomCode = genCode();
    const peerId = `${PEER_PREFIX}-${roomCode}`;

    $('btnCreate').disabled = true;
    $('hostCode').textContent = roomCode;
    $('hostStatusText').textContent = 'Opening secure call room…';
    $('createdBox').classList.remove('hidden');

    peer = new window.Peer(peerId, peerConfig());

    peer.on('open', () => {
      $('hostStatusText').textContent = 'Waiting for friend to enter code…';
      $('activeCode').textContent = roomCode;
      toast(`Call code ready: ${roomCode}`);
    });

    peer.on('connection', (conn) => {
      attachDataConn(conn);
    });

    peer.on('call', (call) => {
      mediaCall = call;
      call.answer(localStream);
      attachMediaCall(call);
      enterCallStage();
    });

    peer.on('error', (err) => {
      if (err && err.type === 'unavailable-id') {
        hostCall(); // Extremely rare code collision -> regenerate
        return;
      }
      $('hostStatusText').textContent = 'Connection error. Please retry.';
      $('btnCreate').disabled = false;
      toast('Could not open room. Check internet & retry.');
    });
  }

  function cancelHost() {
    destroyPeer();
    roomCode = '';
    $('createdBox').classList.add('hidden');
    $('btnCreate').disabled = false;
  }

  async function joinCall() {
    if (!ensurePeerReady()) { toast('Connection library failed to load. Refresh the page.'); return; }
    const code = cleanCode($('joinCodeInput').value);
    if (code.length < 4) {
      $('joinStatusText').textContent = 'Please enter a valid 6-character code.';
      return;
    }
    getName();
    if (!localStream) await acquireMedia(facingMode);
    if (!localStream) return;

    destroyPeer();
    roomCode = code;
    const hostPeerId = `${PEER_PREFIX}-${code}`;
    $('joinStatusText').textContent = `Connecting to ${code}…`;
    $('btnJoin').disabled = true;

    peer = new window.Peer(undefined, peerConfig());

    let connectedOnce = false;
    const timeout = setTimeout(() => {
      if (!connectedOnce) {
        $('joinStatusText').textContent = 'Could not reach room. Confirm code & try again.';
        $('btnJoin').disabled = false;
        destroyPeer();
      }
    }, 10000);

    peer.on('open', () => {
      const conn = peer.connect(hostPeerId, { reliable: true });
      attachDataConn(conn);

      const call = peer.call(hostPeerId, localStream, { metadata: { name: myName } });
      mediaCall = call;
      attachMediaCall(call);

      call.on('stream', () => {
        if (!connectedOnce) {
          connectedOnce = true;
          clearTimeout(timeout);
          $('joinStatusText').textContent = '';
          $('btnJoin').disabled = false;
          enterCallStage();
        }
      });
    });

    peer.on('error', (err) => {
      clearTimeout(timeout);
      $('btnJoin').disabled = false;
      if (err && err.type === 'peer-unavailable') {
        $('joinStatusText').textContent = `Room "${code}" not found. Ask host to keep tab open.`;
      } else {
        $('joinStatusText').textContent = 'Connection error. Please try again.';
      }
    });
  }

  function attachDataConn(conn) {
    dataConn = conn;
    conn.on('open', () => {
      sendData({ type: 'status', name: myName, micOn, camOn });
    });
    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'status') {
        if (msg.name) partnerName = String(msg.name).slice(0, 20);
        if (typeof msg.micOn === 'boolean') partnerMicOn = msg.micOn;
        if (typeof msg.camOn === 'boolean') partnerCamOn = msg.camOn;
        syncRemoteUI();
      } else if (msg.type === 'chat') {
        appendChat(msg.name || partnerName, String(msg.text || '').slice(0, 200), false);
      } else if (msg.type === 'react') {
        spawnReaction(String(msg.emoji || '👋'));
      } else if (msg.type === 'bye') {
        toast(`${partnerName} ended the call.`);
        endCall(false);
      }
    });
    conn.on('close', () => {
      if (isInCall) {
        toast('Partner disconnected.');
        endCall(false);
      }
    });
  }

  function sendData(msg) {
    if (dataConn && dataConn.open) {
      try { dataConn.send(msg); } catch (_) {}
    }
  }

  function attachMediaCall(call) {
    if (call.metadata && call.metadata.name) {
      partnerName = String(call.metadata.name).slice(0, 20);
      syncRemoteUI();
    }

    call.on('stream', (remoteStream) => {
      const rv = $('remoteVideo');
      rv.srcObject = remoteStream;
      rv.play().then(() => {
        $('btnUnlockAudio').classList.add('hidden');
      }).catch(() => {
        $('btnUnlockAudio').classList.remove('hidden');
      });
      partnerCamOn = remoteStream.getVideoTracks().length > 0;
      setupRemoteAnalyser(remoteStream);
      syncRemoteUI();
      $('connDot').classList.add('connected');
      $('callPartnerTitle').textContent = partnerName;
    });

    call.on('close', () => {
      if (isInCall) endCall(false);
    });
  }

  // ==================== CALL STAGE & TIMERS ====================
  function enterCallStage() {
    isInCall = true;
    $('lobbyView').classList.remove('active');
    $('callView').classList.add('active');
    $('activeCode').textContent = roomCode;
    $('localVideo').srcObject = screenTrack ? new MediaStream([screenTrack]) : localStream;
    syncMediaUI();
    syncRemoteUI();

    callStartedAt = Date.now();
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      const sec = Math.floor((Date.now() - callStartedAt) / 1000);
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      $('callTimer').textContent = `${m}:${s}`;
    }, 1000);

    startSpeakingLoop();
    startStatsLoop();
    toast('Connected! Smooth HD call live.');
  }

  function endCall(notify = true) {
    if (notify) sendData({ type: 'bye' });
    if (screenTrack) { screenTrack.stop(); screenTrack = null; }
    clearInterval(timerInterval);
    clearInterval(statsInterval);
    clearInterval(speakInterval);
    timerInterval = null; statsInterval = null; speakInterval = null;
    isInCall = false;

    destroyPeer();
    $('remoteVideo').srcObject = null;
    $('callView').classList.remove('active');
    $('lobbyView').classList.add('active');
    $('createdBox').classList.add('hidden');
    $('btnCreate').disabled = false;
    $('btnJoin').disabled = false;
    $('connDot').classList.remove('connected');
    $('chatDrawer').classList.remove('open');
    $('btnUnlockAudio').classList.add('hidden');
    $('remoteTile').classList.remove('speaking-glow');
    $('localTile').classList.remove('speaking-glow');
    $('netBadge').textContent = '--';
    if (localStream) $('previewVideo').srcObject = localStream;
  }

  function startSpeakingLoop() {
    clearInterval(speakInterval);
    const buf = new Uint8Array(128);
    speakInterval = setInterval(() => {
      if (localAnalyser && micOn) {
        localAnalyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        $('localTile').classList.toggle('speaking-glow', (sum / buf.length) > 18);
      } else {
        $('localTile').classList.remove('speaking-glow');
      }
      if (remoteAnalyser && partnerMicOn) {
        remoteAnalyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        $('remoteTile').classList.toggle('speaking-glow', (sum / buf.length) > 18);
      } else {
        $('remoteTile').classList.remove('speaking-glow');
      }
    }, 140);
  }

  function startStatsLoop() {
    clearInterval(statsInterval);
    statsInterval = setInterval(async () => {
      if (!mediaCall || !mediaCall.peerConnection) return;
      try {
        const stats = await mediaCall.peerConnection.getStats();
        let rtt = null;
        stats.forEach((rep) => {
          if (rep.type === 'candidate-pair' && rep.state === 'succeeded' && rep.currentRoundTripTime !== undefined) {
            rtt = Math.round(rep.currentRoundTripTime * 1000);
          }
        });
        $('netBadge').textContent = rtt !== null ? `${rtt}ms` : 'Live';
      } catch (_) {}
    }, 2000);
  }

  // ==================== CHAT & REACTIONS ====================
  function appendChat(sender, text, mine) {
    if (!text) return;
    const div = document.createElement('div');
    div.className = `msg ${mine ? 'mine' : ''}`;
    const sm = document.createElement('small');
    sm.textContent = mine ? 'You' : sender;
    div.appendChild(sm);
    div.appendChild(document.createTextNode(text));
    $('chatMessages').appendChild(div);
    $('chatMessages').scrollTop = $('chatMessages').scrollHeight;

    if (!mine && !$('chatDrawer').classList.contains('open')) {
      unreadChat += 1;
      $('chatBadge').textContent = unreadChat;
      $('chatBadge').classList.remove('hidden');
      toast(`${sender}: ${text.slice(0, 42)}`, 2400);
    }
  }

  function spawnReaction(emoji) {
    const el = document.createElement('div');
    el.className = 'float-react';
    el.textContent = emoji;
    el.style.left = `${20 + Math.random() * 60}%`;
    $('reactionLayer').appendChild(el);
    setTimeout(() => el.remove(), 2250);
  }

  function copyText(txt, msg) {
    navigator.clipboard?.writeText(txt).then(() => toast(msg)).catch(() => toast(txt));
  }

  // ==================== BIND EVENTS ====================
  function bindEvents() {
    $('displayName').value = myName;
    updateAvatarInitials();
    $('displayName').addEventListener('input', () => updateAvatarInitials());

    $('joinCodeInput').addEventListener('input', (e) => {
      e.target.value = cleanCode(e.target.value);
      $('joinStatusText').textContent = '';
    });
    $('joinCodeInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') joinCall();
    });

    $('btnCreate').onclick = hostCall;
    $('btnCancelHost').onclick = cancelHost;
    $('btnJoin').onclick = joinCall;

    $('btnCopyCode').onclick = () => copyText(roomCode, `Copied code: ${roomCode}`);
    $('btnCallCodeChip').onclick = () => copyText(roomCode, `Copied code: ${roomCode}`);
    $('btnCopyLink').onclick = () => {
      const url = `${location.origin}${location.pathname}?code=${roomCode}`;
      copyText(url, 'Invite link copied!');
    };
    $('btnNativeShare').onclick = async () => {
      const url = `${location.origin}${location.pathname}?code=${roomCode}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Pulse Call', text: `Join my video call! Code: ${roomCode}`, url });
          return;
        } catch (_) {}
      }
      copyText(url, 'Invite link copied!');
    };

    $('btnPrevMic').onclick = toggleMic;
    $('btnPrevCam').onclick = toggleCam;
    $('btnPrevFlip').onclick = flipCamera;

    $('btnMic').onclick = toggleMic;
    $('btnCam').onclick = toggleCam;
    $('btnFlip').onclick = flipCamera;
    $('btnScreen').onclick = toggleScreenShare;
    $('btnEnd').onclick = () => endCall(true);

    $('localTile').onclick = () => {
      isSwapped = !isSwapped;
      $('stage').classList.toggle('swapped', isSwapped);
    };
    $('remoteTile').onclick = () => {
      if (isSwapped) {
        isSwapped = false;
        $('stage').classList.remove('swapped');
      }
    };

    $('btnUnlockAudio').onclick = () => {
      $('remoteVideo').play().then(() => $('btnUnlockAudio').classList.add('hidden')).catch(() => {});
    };

    $('btnFullscreen').onclick = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    };

    $('btnChat').onclick = () => {
      $('chatDrawer').classList.toggle('open');
      if ($('chatDrawer').classList.contains('open')) {
        unreadChat = 0;
        $('chatBadge').classList.add('hidden');
        $('chatInput').focus();
      }
    };
    $('btnCloseChat').onclick = () => $('chatDrawer').classList.remove('open');

    document.querySelectorAll('.reaction-bar button').forEach((btn) => {
      btn.onclick = () => {
        const em = btn.dataset.react;
        spawnReaction(em);
        sendData({ type: 'react', emoji: em });
      };
    });

    $('chatForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = ($('chatInput').value || '').trim();
      if (!txt) return;
      $('chatInput').value = '';
      appendChat(myName, txt, true);
      sendData({ type: 'chat', name: myName, text: txt });
    });

    window.addEventListener('keydown', (e) => {
      if (!isInCall || e.target.tagName === 'INPUT') return;
      if (e.key === 'm' || e.key === 'M') toggleMic();
      if (e.key === 'v' || e.key === 'V') toggleCam();
    });

    window.addEventListener('beforeunload', () => {
      sendData({ type: 'bye' });
    });
  }

  // ==================== BOOT ====================
  async function boot() {
    bindEvents();

    // Pre-fill code if opened via ?code=XXXXXX invite link
    const params = new URLSearchParams(window.location.search);
    const paramCode = cleanCode(params.get('code') || params.get('room') || '');
    if (paramCode) {
      $('joinCodeInput').value = paramCode;
      toast(`Call code ${paramCode} ready — tap Join →`);
    }

    await acquireMedia('user', true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
