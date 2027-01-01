/* ==========================================================================
   AIRBRIDGE — Real WebRTC DataChannel P2P File Sharing Engine
   Zero Compression • Chunked Binary Streaming • Backpressure • SHA-256
   ========================================================================== */

(() => {
  'use strict';

  const CFG = window.AIRBRIDGE_CONFIG || {};
  const CHUNK_SIZE = CFG.CHUNK_SIZE || 64 * 1024;
  const BUFFER_HIGH = CFG.BUFFER_HIGH_THRESHOLD || 4 * 1024 * 1024;
  const BUFFER_LOW = CFG.BUFFER_LOW_THRESHOLD || 512 * 1024;
  const SHA256_MAX = CFG.SHA256_MAX_BYTES || 512 * 1024 * 1024;
  const RING_CIRC = 2 * Math.PI * 52; // 326.73
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     Helpers: Device Naming, Formatting, Sound, Haptics, Toast
     ------------------------------------------------------------------------ */
  function detectDeviceLabel() {
    const ua = navigator.userAgent || '';
    if (/iPhone/i.test(ua)) return 'iPhone';
    if (/iPad/i.test(ua)) return 'iPad';
    if (/Android/i.test(ua)) return 'Android';
    if (/Macintosh|Mac OS X/i.test(ua)) return 'Mac';
    if (/Windows/i.test(ua)) return 'Windows PC';
    if (/Linux/i.test(ua)) return 'Linux PC';
    return 'Browser Device';
  }

  function isIOS() {
    return /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / (1024 ** i)).toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
  }

  function formatEta(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 86400) return '--:--';
    const s = Math.ceil(seconds);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function getStored(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  }
  function setStored(key, val) {
    try { localStorage.setItem(key, val); } catch { /* ignore storage errors */ }
  }

  // Subtle Web Audio chime feedback
  let soundEnabled = getStored('ab_sound', 'on') !== 'off';
  let audioCtx = null;
  function playChime(kind = 'tap') {
    if (!soundEnabled) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (kind === 'connect') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.16);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.36);
      } else if (kind === 'done') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.11);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.start(now);
        osc.stop(now + 0.5);
      } else if (kind === 'error') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.26);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.09);
      }
    } catch { /* audio blocked or unavailable */ }
  }

  function haptic(pattern = 12) {
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch { /* ignore */ }
    }
  }

  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  async function computeSha256Hex(blob) {
    if (!window.crypto || !window.crypto.subtle || blob.size > SHA256_MAX) {
      return null;
    }
    const buf = await blob.arrayBuffer();
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  /* ------------------------------------------------------------------------
     DOM Elements
     ------------------------------------------------------------------------ */
  const el = {
    globalDot: document.getElementById('globalStatusDot'),
    globalText: document.getElementById('globalStatusText'),
    connDot: document.getElementById('connDot'),
    connText: document.getElementById('connStateText'),
    myDeviceName: document.getElementById('myDeviceName'),
    renameBtn: document.getElementById('renameDeviceBtn'),
    serverBanner: document.getElementById('serverBanner'),
    serverBannerText: document.getElementById('serverBannerText'),
    bannerConfigBtn: document.getElementById('bannerConfigBtn'),
    modeSendBtn: document.getElementById('modeSendBtn'),
    modeReceiveBtn: document.getElementById('modeReceiveBtn'),
    panelKicker: document.getElementById('panelKicker'),
    panelTitle: document.getElementById('panelTitle'),
    connectForm: document.getElementById('connectForm'),
    remoteCodeInput: document.getElementById('remoteCodeInput'),
    connectBtn: document.getElementById('connectBtn'),
    scanQrBtn: document.getElementById('scanQrBtn'),
    myCodeDisplay: document.getElementById('myCodeDisplay'),
    sessionExpiryText: document.getElementById('sessionExpiryText'),
    transportBadge: document.getElementById('transportBadge'),
    copyCodeBtn: document.getElementById('copyCodeBtn'),
    shareLinkBtn: document.getElementById('shareLinkBtn'),
    newCodeBtn: document.getElementById('newCodeBtn'),
    qrFrame: document.getElementById('qrFrame'),
    connectedPeerBar: document.getElementById('connectedPeerBar'),
    connectedPeerLabel: document.getElementById('connectedPeerLabel'),
    disconnectBtn: document.getElementById('disconnectBtn'),
    sendFilesPanel: document.getElementById('sendFilesPanel'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('fileInput'),
    sendQueueList: document.getElementById('sendQueueList'),
    queueSummary: document.getElementById('queueSummary'),
    queueStatsText: document.getElementById('queueStatsText'),
    clearQueueBtn: document.getElementById('clearQueueBtn'),
    startSendBtn: document.getElementById('startSendBtn'),
    transferPanel: document.getElementById('transferPanel'),
    transferKicker: document.getElementById('transferKicker'),
    transferTitle: document.getElementById('transferTitle'),
    transferDirLabel: document.getElementById('transferDirLabel'),
    transferRoute: document.getElementById('transferRoute'),
    transferFilename: document.getElementById('transferFilename'),
    progressRing: document.getElementById('progressRing'),
    progressFill: document.getElementById('progressFill'),
    transferPct: document.getElementById('transferPct'),
    statBytes: document.getElementById('statBytes'),
    statSpeed: document.getElementById('statSpeed'),
    statEta: document.getElementById('statEta'),
    pauseBtn: document.getElementById('pauseTransferBtn'),
    cancelBtn: document.getElementById('cancelTransferBtn'),
    completePanel: document.getElementById('completePanel'),
    completeSubtitle: document.getElementById('completeSubtitle'),
    iosSaveNote: document.getElementById('iosSaveNote'),
    receivedFilesList: document.getElementById('receivedFilesList'),
    completeSummaryText: document.getElementById('completeSummaryText'),
    sendMoreBtn: document.getElementById('sendMoreBtn'),
    downloadAllBtn: document.getElementById('downloadAllBtn'),
    activityList: document.getElementById('activityList'),
    // Modals
    requestModal: document.getElementById('requestModal'),
    reqPeerName: document.getElementById('reqPeerName'),
    acceptReqBtn: document.getElementById('acceptReqBtn'),
    rejectReqBtn: document.getElementById('rejectReqBtn'),
    scannerModal: document.getElementById('scannerModal'),
    scannerVideo: document.getElementById('scannerVideo'),
    scannerStatus: document.getElementById('scannerStatus'),
    closeScannerBtn: document.getElementById('closeScannerBtn'),
    settingsModal: document.getElementById('settingsModal'),
    settingDeviceName: document.getElementById('settingDeviceName'),
    settingServerUrl: document.getElementById('settingServerUrl'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    soundToggleBtn: document.getElementById('soundToggleBtn')
  };

  /* ------------------------------------------------------------------------
     App State
     ------------------------------------------------------------------------ */
  let mode = 'send';
  let myDeviceName = getStored('ab_device_name', detectDeviceLabel());
  let serverUrl = getStored('ab_server_url', '') || CFG.SIGNALING_WS_URL || '';
  let ws = null;
  let myCode = '';
  let sessionExpiresAt = 0;
  let expiryTimer = null;
  let iceServers = CFG.DEFAULT_ICE_SERVERS || [{ urls: 'stun:stun.l.google.com:19302' }];
  let isHost = false;
  let peerName = '';
  let pc = null;
  let dc = null;
  let pendingIce = [];
  let isConnected = false;

  // Transfer State
  const sendQueue = []; // { id, file, previewUrl }
  const receivedFiles = []; // { name, size, type, blob, url, shaMatch, senderHash, actualHash }
  const sessionActivity = [];
  let isTransferring = false;
  let isPaused = false;
  let isCancelled = false;
  let rxCurrent = null; // { meta, chunks, receivedBytes, startTime }
  let txStats = { totalBytes: 0, sentBytes: 0, startTime: 0 };

  // QR Scanner state
  let scannerStream = null;
  let scannerRaf = null;

  /* ------------------------------------------------------------------------
     UI State Helpers
     ------------------------------------------------------------------------ */
  function setConnState(state, text, dotKind = '') {
    el.connText.textContent = text;
    el.globalText.textContent = text;
    el.connDot.className = 'status-dot' + (dotKind ? ` ${dotKind}` : '');
    el.globalDot.className = 'status-dot' + (dotKind ? ` ${dotKind}` : '');
    if (state === 'connected') {
      el.connectedPeerBar.classList.remove('hidden');
      el.connectedPeerLabel.textContent = `Connected to ${peerName || 'Peer'}`;
      el.startSendBtn.disabled = sendQueue.length === 0;
    } else {
      el.connectedPeerBar.classList.add('hidden');
      el.startSendBtn.disabled = true;
    }
  }

  function setMode(next) {
    mode = next;
    el.modeSendBtn.classList.toggle('is-active', mode === 'send');
    el.modeReceiveBtn.classList.toggle('is-active', mode === 'receive');
    if (mode === 'send') {
      el.panelKicker.textContent = 'Step 01 • Pair Devices';
      el.panelTitle.textContent = 'Send files securely';
      el.sendFilesPanel.classList.remove('hidden');
    } else {
      el.panelKicker.textContent = 'Receive Mode • Ready';
      el.panelTitle.textContent = 'Share your code or QR to receive';
      el.sendFilesPanel.classList.add('hidden');
    }
    playChime('tap');
  }

  function addActivity(label, detail) {
    sessionActivity.unshift({ label, detail, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
    if (sessionActivity.length > 8) sessionActivity.pop();
    el.activityList.innerHTML = sessionActivity.map((item) => `
      <div class="activity-item">
        <div>
          <strong>${escapeHtml(item.label)}</strong>
          <div style="font-size:0.7rem; color:var(--text-muted);">${escapeHtml(item.detail)}</div>
        </div>
        <span style="font-family:'JetBrains Mono',monospace; font-size:0.64rem; color:var(--text-muted);">${item.time}</span>
      </div>
    `).join('');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderQr(code) {
    el.qrFrame.innerHTML = '';
    if (!code || typeof window.qrcode !== 'function') return;
    const shareUrl = `${location.origin}${location.pathname}?code=${encodeURIComponent(code)}`;
    const qr = window.qrcode(0, 'M');
    qr.addData(shareUrl);
    qr.make();
    const svg = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    el.qrFrame.innerHTML = svg;
  }

  function startExpiryCountdown() {
    clearInterval(expiryTimer);
    expiryTimer = setInterval(() => {
      if (!sessionExpiresAt) {
        el.sessionExpiryText.textContent = 'Code expires in --:--';
        return;
      }
      const rem = Math.max(0, Math.floor((sessionExpiresAt - Date.now()) / 1000));
      const m = Math.floor(rem / 60);
      const s = rem % 60;
      el.sessionExpiryText.textContent = rem > 0
        ? `Code expires in ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
        : 'Code expired — click New Code';
    }, 1000);
  }

  /* ------------------------------------------------------------------------
     Theme & Sound Toggles
     ------------------------------------------------------------------------ */
  const savedTheme = getStored('ab_theme', 'dark');
  document.documentElement.setAttribute('data-theme', savedTheme);
  el.themeToggleBtn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    setStored('ab_theme', next);
    playChime('tap');
  });

  function updateSoundIcon() {
    el.soundToggleBtn.style.opacity = soundEnabled ? '1' : '0.45';
  }
  updateSoundIcon();
  el.soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    setStored('ab_sound', soundEnabled ? 'on' : 'off');
    updateSoundIcon();
    toast(soundEnabled ? 'Sound effects enabled' : 'Sound effects muted');
  });

  /* ------------------------------------------------------------------------
     Signaling WebSocket Client (Honest States — Zero Faking)
     ------------------------------------------------------------------------ */
  function showServerBanner(show, htmlMsg) {
    el.serverBanner.classList.toggle('hidden', !show);
    if (htmlMsg) el.serverBannerText.innerHTML = htmlMsg;
  }

  function connectSignaling() {
    if (ws) {
      try { ws.close(); } catch { /* ignore */ }
      ws = null;
    }

    if (!serverUrl || (!serverUrl.startsWith('ws://') && !serverUrl.startsWith('wss://'))) {
      setConnState('offline', 'Server URL required', 'is-error');
      el.myCodeDisplay.textContent = '------';
      showServerBanner(
        true,
        '<strong>Signaling server not configured.</strong> GitHub Pages hosts this UI; deploy <code>airbridge-server/</code> (Render free tier) and paste its <code>wss://</code> URL in Settings.'
      );
      return;
    }

    showServerBanner(false);
    setConnState('waiting', 'Connecting to signaling server...', 'is-busy');

    try {
      ws = new WebSocket(serverUrl);
    } catch {
      setConnState('offline', 'Invalid server URL', 'is-error');
      showServerBanner(true, '<strong>Invalid signaling URL.</strong> Use <code>wss://...</code> or <code>ws://localhost:8787</code>.');
      return;
    }

    ws.addEventListener('open', () => {
      showServerBanner(false);
      wsSend({ type: 'create-session', deviceName: myDeviceName });
    });

    ws.addEventListener('message', async (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }

      switch (msg.type) {
        case 'session-created':
          myCode = msg.code;
          sessionExpiresAt = msg.expiresAt;
          if (Array.isArray(msg.iceServers)) iceServers = msg.iceServers;
          el.myCodeDisplay.textContent = myCode;
          el.transportBadge.textContent = msg.hasTurn ? 'DTLS • STUN + TURN Ready' : 'DTLS • STUN P2P Ready';
          renderQr(myCode);
          startExpiryCountdown();
          setConnState('waiting', 'Waiting for connection', 'is-online');
          break;

        case 'device-found':
          setConnState('waiting', `Device found: ${msg.hostName} — waiting for acceptance`, 'is-busy');
          toast(`Request sent to ${msg.hostName}`);
          break;

        case 'connect-request':
          peerName = msg.peerName || 'Unknown Device';
          el.reqPeerName.textContent = peerName;
          el.requestModal.classList.add('is-open');
          el.requestModal.setAttribute('aria-hidden', 'false');
          setConnState('request', 'Connection request received', 'is-busy');
          playChime('connect');
          haptic([30, 40, 30]);
          break;

        case 'connect-rejected':
          setConnState('waiting', 'Connection declined', 'is-error');
          toast(msg.message || 'The other device declined the connection.');
          playChime('error');
          break;

        case 'connect-accepted':
          // We are the initiating peer -> create WebRTC offer
          isHost = false;
          peerName = msg.hostName || 'Peer';
          if (Array.isArray(msg.iceServers)) iceServers = msg.iceServers;
          setConnState('connecting', `Connecting securely to ${peerName}...`, 'is-busy');
          await startPeerConnection(true);
          break;

        case 'connect-established-ready':
          // We are the accepting host -> wait for WebRTC offer
          isHost = true;
          peerName = msg.peerName || 'Peer';
          if (Array.isArray(msg.iceServers)) iceServers = msg.iceServers;
          setConnState('connecting', `Connecting securely to ${peerName}...`, 'is-busy');
          await startPeerConnection(false);
          break;

        case 'signal':
          await handleSignalData(msg.data);
          break;

        case 'peer-disconnected':
          cleanupPeerConnection();
          setConnState('disconnected', 'Disconnected', 'is-error');
          toast('The connected device disconnected.');
          playChime('error');
          break;

        case 'session-expired':
          myCode = '';
          el.myCodeDisplay.textContent = 'EXPIRED';
          setConnState('waiting', 'Session expired', 'is-error');
          toast('Your connection code expired. Click New Code.');
          break;

        case 'error':
          toast(msg.message || 'Connection error.');
          playChime('error');
          if (msg.code === 'INVALID_CODE' || msg.code === 'EXPIRED_CODE' || msg.code === 'ROOM_BUSY') {
            setConnState('waiting', msg.message || 'Connection failed', 'is-error');
          }
          break;
      }
    });

    ws.addEventListener('close', () => {
      if (!isConnected) {
        setConnState('offline', 'Signaling server offline', 'is-error');
        showServerBanner(
          true,
          `<strong>Signaling server unreachable</strong> (${escapeHtml(serverUrl)}). Start <code>airbridge-server</code> or update URL in Settings.`
        );
      }
    });

    ws.addEventListener('error', () => {
      setConnState('offline', 'Connection failed', 'is-error');
    });
  }

  function wsSend(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  /* ------------------------------------------------------------------------
     WebRTC PeerConnection & Ordered Reliable DataChannel
     ------------------------------------------------------------------------ */
  async function startPeerConnection(initiator) {
    cleanupPeerConnection();
    pendingIce = [];

    pc = new RTCPeerConnection({ iceServers });

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        wsSend({ type: 'signal', data: { candidate: e.candidate } });
      }
    };

    pc.onconnectionstatechange = () => {
      if (!pc) return;
      if (pc.connectionState === 'connected') {
        inspectConnectionType();
      } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        if (isConnected) {
          cleanupPeerConnection();
          setConnState('disconnected', 'Connection lost', 'is-error');
          toast('WebRTC connection dropped.');
          playChime('error');
        }
      }
    };

    if (initiator) {
      dc = pc.createDataChannel('airbridge-files', { ordered: true });
      setupDataChannel(dc);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      wsSend({ type: 'signal', data: { sdp: pc.localDescription } });
    } else {
      pc.ondatachannel = (e) => {
        dc = e.channel;
        setupDataChannel(dc);
      };
    }
  }

  async function handleSignalData(data) {
    if (!pc) return;
    if (data.sdp) {
      await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
      while (pendingIce.length) {
        const c = pendingIce.shift();
        await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }
      if (data.sdp.type === 'offer') {
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        wsSend({ type: 'signal', data: { sdp: pc.localDescription } });
      }
    } else if (data.candidate) {
      if (pc.remoteDescription && pc.remoteDescription.type) {
        await pc.addIceCandidate(new RTCIceCandidate(data.candidate)).catch(() => {});
      } else {
        pendingIce.push(data.candidate);
      }
    }
  }

  async function inspectConnectionType() {
    if (!pc || !pc.getStats) return;
    try {
      const stats = await pc.getStats();
      let relay = false;
      stats.forEach((report) => {
        if (report.type === 'candidate-pair' && report.state === 'succeeded' && report.nominated) {
          const local = stats.get(report.localCandidateId);
          const remote = stats.get(report.remoteCandidateId);
          if ((local && local.candidateType === 'relay') || (remote && remote.candidateType === 'relay')) {
            relay = true;
          }
        }
      });
      el.transportBadge.textContent = relay ? 'DTLS • TURN Relay' : 'DTLS • Direct P2P';
    } catch { /* ignore stats error */ }
  }

  function setupDataChannel(channel) {
    channel.binaryType = 'arraybuffer';
    channel.bufferedAmountLowThreshold = BUFFER_LOW;

    channel.onopen = () => {
      isConnected = true;
      setConnState('connected', 'Connected', 'is-online');
      playChime('connect');
      haptic([20, 30, 20]);
      toast(`Securely connected to ${peerName}`);
      addActivity('Connected', `Paired with ${peerName}`);
      inspectConnectionType();
    };

    channel.onclose = () => {
      const wasConnected = isConnected;
      isConnected = false;
      if (wasConnected) {
        setConnState('disconnected', 'Disconnected', 'is-error');
      }
    };

    channel.onmessage = async (ev) => {
      if (typeof ev.data === 'string') {
        await handleControlMessage(JSON.parse(ev.data));
      } else if (ev.data instanceof ArrayBuffer) {
        handleBinaryChunk(ev.data);
      } else if (ev.data instanceof Blob) {
        handleBinaryChunk(await ev.data.arrayBuffer());
      }
    };
  }

  function cleanupPeerConnection() {
    isConnected = false;
    isTransferring = false;
    isPaused = false;
    if (dc) {
      try { dc.close(); } catch { /* ignore */ }
      dc = null;
    }
    if (pc) {
      try { pc.close(); } catch { /* ignore */ }
      pc = null;
    }
    pendingIce = [];
  }

  /* ------------------------------------------------------------------------
     Zero-Compression Chunked File Sender (Backpressure + SHA-256)
     ------------------------------------------------------------------------ */
  function waitForDrain() {
    if (!dc || dc.bufferedAmount <= BUFFER_HIGH) return Promise.resolve();
    return new Promise((resolve) => {
      const onLow = () => {
        dc.removeEventListener('bufferedamountlow', onLow);
        resolve();
      };
      dc.addEventListener('bufferedamountlow', onLow);
    });
  }

  function waitWhilePaused() {
    if (!isPaused) return Promise.resolve();
    return new Promise((resolve) => {
      const check = () => {
        if (!isPaused || isCancelled) return resolve();
        setTimeout(check, 80);
      };
      check();
    });
  }

  function updateTransferUI(dirLabel, fileName, doneBytes, totalBytes, startTime) {
    const pct = totalBytes > 0 ? Math.min(100, (doneBytes / totalBytes) * 100) : 0;
    const elapsed = Math.max(0.05, (performance.now() - startTime) / 1000);
    const bps = doneBytes / elapsed;
    const eta = bps > 0 ? (totalBytes - doneBytes) / bps : Infinity;

    el.transferDirLabel.textContent = dirLabel;
    el.transferFilename.textContent = fileName;
    el.transferPct.textContent = `${Math.round(pct)}%`;
    el.progressFill.style.width = `${pct.toFixed(1)}%`;
    el.progressRing.style.strokeDashoffset = String(RING_CIRC * (1 - pct / 100));
    el.statBytes.textContent = `${formatBytes(doneBytes)} / ${formatBytes(totalBytes)}`;
    el.statSpeed.textContent = `${(bps / (1024 * 1024)).toFixed(2)} MB/s`;
    el.statEta.textContent = formatEta(eta);
  }

  async function sendQueuedFiles() {
    if (!isConnected || !dc || dc.readyState !== 'open') {
      toast('Connect to a device first.');
      return;
    }
    if (!sendQueue.length) return;

    isTransferring = true;
    isPaused = false;
    isCancelled = false;
    el.pauseBtn.textContent = 'Pause';
    el.transferPanel.classList.remove('hidden');
    el.completePanel.classList.add('hidden');
    el.transferKicker.textContent = 'Sending Original Binary';
    el.transferTitle.textContent = `Sending ${sendQueue.length} file${sendQueue.length > 1 ? 's' : ''}...`;
    el.transferRoute.textContent = `${myDeviceName} → ${peerName}`;

    const totalBytes = sendQueue.reduce((acc, item) => acc + item.file.size, 0);
    txStats = { totalBytes, sentBytes: 0, startTime: performance.now() };

    dc.send(JSON.stringify({
      type: 'batch-start',
      count: sendQueue.length,
      totalBytes,
      senderName: myDeviceName
    }));

    for (let i = 0; i < sendQueue.length; i++) {
      if (isCancelled) break;
      const { file } = sendQueue[i];
      el.transferTitle.textContent = `Sending file ${i + 1} of ${sendQueue.length}`;

      // Compute original SHA-256 hash when within safe memory ceiling
      let sha256 = null;
      if (file.size <= SHA256_MAX) {
        el.transferFilename.textContent = `Verifying ${file.name}...`;
        sha256 = await computeSha256Hex(file);
      }

      dc.send(JSON.stringify({
        type: 'file-start',
        name: file.name,
        size: file.size,
        mime: file.type || 'application/octet-stream',
        sha256
      }));

      let offset = 0;
      while (offset < file.size) {
        if (isCancelled) break;
        if (isPaused) await waitWhilePaused();
        if (isCancelled) break;

        if (!dc || dc.readyState !== 'open') {
          isCancelled = true;
          toast('Connection closed during transfer.');
          break;
        }

        if (dc.bufferedAmount > BUFFER_HIGH) {
          await waitForDrain();
        }

        const slice = file.slice(offset, offset + CHUNK_SIZE);
        const buf = await slice.arrayBuffer();
        dc.send(buf);
        offset += buf.byteLength;
        txStats.sentBytes += buf.byteLength;
        updateTransferUI('SENDING', file.name, txStats.sentBytes, txStats.totalBytes, txStats.startTime);
      }

      if (isCancelled) {
        if (dc && dc.readyState === 'open') {
          dc.send(JSON.stringify({ type: 'transfer-cancel' }));
        }
        break;
      }

      dc.send(JSON.stringify({ type: 'file-end', name: file.name, sha256 }));
    }

    isTransferring = false;
    el.transferPanel.classList.add('hidden');

    if (isCancelled) {
      toast('Transfer cancelled.');
      return;
    }

    dc.send(JSON.stringify({ type: 'batch-end' }));
    showComplete(sendQueue.length, totalBytes, true);
    addActivity(`Sent ${sendQueue.length} file(s)`, `${formatBytes(totalBytes)} → ${peerName}`);
  }

  /* ------------------------------------------------------------------------
     Chunked File Receiver (Original Bytes + SHA-256 Check)
     ------------------------------------------------------------------------ */
  let rxBatch = { count: 0, totalBytes: 0, doneBytes: 0, startTime: 0, senderName: '' };

  async function handleControlMessage(msg) {
    switch (msg.type) {
      case 'batch-start':
        receivedFiles.length = 0;
        rxBatch = {
          count: msg.count || 1,
          totalBytes: msg.totalBytes || 0,
          doneBytes: 0,
          startTime: performance.now(),
          senderName: msg.senderName || peerName
        };
        isTransferring = true;
        isCancelled = false;
        el.transferPanel.classList.remove('hidden');
        el.completePanel.classList.add('hidden');
        el.transferKicker.textContent = 'Receiving Original Binary';
        el.transferTitle.textContent = `Receiving ${rxBatch.count} file${rxBatch.count > 1 ? 's' : ''}...`;
        el.transferRoute.textContent = `${rxBatch.senderName} → ${myDeviceName}`;
        break;

      case 'file-start':
        rxCurrent = {
          name: msg.name,
          size: msg.size,
          mime: msg.mime || 'application/octet-stream',
          senderHash: msg.sha256 || null,
          chunks: [],
          receivedBytes: 0
        };
        break;

      case 'file-end':
        if (!rxCurrent) break;
        const blob = new Blob(rxCurrent.chunks, { type: rxCurrent.mime });
        let actualHash = null;
        let shaMatch = null;
        if (rxCurrent.senderHash && blob.size <= SHA256_MAX) {
          actualHash = await computeSha256Hex(blob);
          shaMatch = actualHash === rxCurrent.senderHash;
        }
        const url = URL.createObjectURL(blob);
        receivedFiles.push({
          name: rxCurrent.name,
          size: blob.size,
          type: rxCurrent.mime,
          blob,
          url,
          senderHash: rxCurrent.senderHash,
          actualHash,
          shaMatch
        });
        rxCurrent = null;
        break;

      case 'batch-end':
        isTransferring = false;
        el.transferPanel.classList.add('hidden');
        showComplete(receivedFiles.length, rxBatch.doneBytes, false);
        addActivity(`Received ${receivedFiles.length} file(s)`, `${formatBytes(rxBatch.doneBytes)} ← ${rxBatch.senderName}`);
        break;

      case 'transfer-cancel':
        isTransferring = false;
        isCancelled = true;
        rxCurrent = null;
        el.transferPanel.classList.add('hidden');
        toast('Transfer was cancelled by the other device.');
        break;
    }
  }

  function handleBinaryChunk(buf) {
    if (!rxCurrent || isCancelled) return;
    rxCurrent.chunks.push(buf);
    rxCurrent.receivedBytes += buf.byteLength;
    rxBatch.doneBytes += buf.byteLength;
    updateTransferUI('RECEIVING', rxCurrent.name, rxBatch.doneBytes, rxBatch.totalBytes, rxBatch.startTime);
  }

  function showComplete(count, totalBytes, isSender) {
    playChime('done');
    haptic([25, 45, 25]);
    el.completePanel.classList.remove('hidden');
    el.completeSubtitle.textContent = isSender
      ? `Successfully beamed ${count} original file${count > 1 ? 's' : ''} (${formatBytes(totalBytes)}) to ${peerName}.`
      : 'Your files arrived safely at original quality.';
    el.iosSaveNote.classList.toggle('hidden', isSender || !isIOS());
    el.downloadAllBtn.classList.toggle('hidden', isSender || receivedFiles.length < 2);

    if (isSender) {
      el.receivedFilesList.innerHTML = sendQueue.map((item) => `
        <div class="file-row">
          <div class="file-row-left">
            <span class="file-badge">${escapeHtml(extBadge(item.file.name))}</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(item.file.name)}</div>
              <div class="file-meta">${formatBytes(item.file.size)} • <span class="hash-tag">✓ Sent raw binary</span></div>
            </div>
          </div>
        </div>
      `).join('');
      el.completeSummaryText.textContent = `${count} file${count > 1 ? 's' : ''} • ${formatBytes(totalBytes)} sent`;
    } else {
      el.receivedFilesList.innerHTML = receivedFiles.map((f, idx) => {
        const hashLabel =
          f.shaMatch === true ? `<span class="hash-tag">✓ SHA-256 Verified (${f.actualHash.slice(0, 8)}…)</span>` :
          f.shaMatch === false ? `<span class="hash-tag is-fail">⚠ Integrity mismatch!</span>` :
          `<span class="hash-tag is-warn">Original bytes (streaming mode)</span>`;
        return `
          <div class="file-row">
            <div class="file-row-left">
              <span class="file-badge">${escapeHtml(extBadge(f.name))}</span>
              <div style="min-width:0;">
                <div class="file-name">${escapeHtml(f.name)}</div>
                <div class="file-meta">${formatBytes(f.size)} • ${hashLabel}</div>
              </div>
            </div>
            <a class="btn btn-primary btn-sm" href="${f.url}" download="${escapeHtml(f.name)}" data-dl-idx="${idx}">Save</a>
          </div>
        `;
      }).join('');
      const verifiedCount = receivedFiles.filter((f) => f.shaMatch === true).length;
      el.completeSummaryText.textContent = `${count} file${count > 1 ? 's' : ''} • ${formatBytes(totalBytes)} • ${verifiedCount}/${count} verified`;
    }
  }

  function extBadge(name) {
    const ext = (name || '').split('.').pop();
    return ext && ext.length <= 4 ? ext.toUpperCase() : 'FILE';
  }

  /* ------------------------------------------------------------------------
     File Queue UI (Drag & Drop + Multi-Select)
     ------------------------------------------------------------------------ */
  function addFiles(fileList) {
    Array.from(fileList).forEach((file) => {
      const previewUrl = file.type && file.type.startsWith('image/') && file.size < 15 * 1024 * 1024
        ? URL.createObjectURL(file)
        : null;
      sendQueue.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Math.random()), file, previewUrl });
    });
    renderQueue();
    playChime('tap');
  }

  function renderQueue() {
    el.sendQueueList.innerHTML = sendQueue.map((item, idx) => `
      <div class="file-row">
        <div class="file-row-left">
          <span class="file-badge">${item.previewUrl ? `<img src="${item.previewUrl}" alt="">` : escapeHtml(extBadge(item.file.name))}</span>
          <div style="min-width:0;">
            <div class="file-name">${escapeHtml(item.file.name)}</div>
            <div class="file-meta">${formatBytes(item.file.size)} • ${escapeHtml(item.file.type || 'Original binary')}</div>
          </div>
        </div>
        <button type="button" class="file-remove" data-rm="${idx}" aria-label="Remove file">×</button>
      </div>
    `).join('');

    el.sendQueueList.querySelectorAll('[data-rm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.rm);
        if (sendQueue[i]?.previewUrl) URL.revokeObjectURL(sendQueue[i].previewUrl);
        sendQueue.splice(i, 1);
        renderQueue();
      });
    });

    const total = sendQueue.reduce((s, it) => s + it.file.size, 0);
    el.queueSummary.classList.toggle('hidden', sendQueue.length === 0);
    el.queueStatsText.textContent = `${sendQueue.length} file${sendQueue.length > 1 ? 's' : ''} • ${formatBytes(total)}`;
    el.startSendBtn.disabled = !isConnected || sendQueue.length === 0;
  }

  /* ------------------------------------------------------------------------
     QR Camera Scanner (BarcodeDetector where supported)
     ------------------------------------------------------------------------ */
  async function openQrScanner() {
    el.scannerModal.classList.add('is-open');
    el.scannerModal.setAttribute('aria-hidden', 'false');
    if (!navigator.mediaDevices?.getUserMedia) {
      el.scannerStatus.textContent = 'Camera access is not available in this browser. Enter the 6-character code manually.';
      return;
    }
    try {
      scannerStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      el.scannerVideo.srcObject = scannerStream;
      if (!('BarcodeDetector' in window)) {
        el.scannerStatus.textContent = 'Live QR decoding is not supported in this browser — point your native Camera app at the QR code instead.';
        return;
      }
      const detector = new BarcodeDetector({ formats: ['qr_code'] });
      const scanLoop = async () => {
        if (!scannerStream) return;
        try {
          const codes = await detector.detect(el.scannerVideo);
          if (codes.length > 0) {
            const raw = codes[0].rawValue || '';
            const match = raw.match(/[?&]code=([A-Z0-9]+)/i);
            const extracted = (match ? match[1] : raw).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
            if (extracted) {
              closeQrScanner();
              el.remoteCodeInput.value = extracted;
              requestConnectToCode(extracted);
              return;
            }
          }
        } catch { /* ignore frame decode errors */ }
        scannerRaf = requestAnimationFrame(scanLoop);
      };
      scanLoop();
    } catch {
      el.scannerStatus.textContent = 'Camera permission denied. Enter the connection code manually.';
    }
  }

  function closeQrScanner() {
    cancelAnimationFrame(scannerRaf);
    if (scannerStream) {
      scannerStream.getTracks().forEach((t) => t.stop());
      scannerStream = null;
    }
    el.scannerVideo.srcObject = null;
    el.scannerModal.classList.remove('is-open');
    el.scannerModal.setAttribute('aria-hidden', 'true');
  }

  function requestConnectToCode(code) {
    const clean = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 4) {
      toast('Enter a valid 6-character connection code.');
      return;
    }
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      toast('Signaling server is not connected. Configure URL in Settings.');
      return;
    }
    wsSend({ type: 'request-connect', code: clean, deviceName: myDeviceName, roleHint: mode });
  }

  /* ------------------------------------------------------------------------
     Event Bindings
     ------------------------------------------------------------------------ */
  el.myDeviceName.textContent = myDeviceName;
  el.modeSendBtn.addEventListener('click', () => setMode('send'));
  el.modeReceiveBtn.addEventListener('click', () => setMode('receive'));

  el.connectForm.addEventListener('submit', (e) => {
    e.preventDefault();
    requestConnectToCode(el.remoteCodeInput.value);
  });

  el.scanQrBtn.addEventListener('click', openQrScanner);
  el.closeScannerBtn.addEventListener('click', closeQrScanner);

  el.acceptReqBtn.addEventListener('click', () => {
    el.requestModal.classList.remove('is-open');
    el.requestModal.setAttribute('aria-hidden', 'true');
    wsSend({ type: 'respond-connect', accept: true });
    haptic(20);
  });

  el.rejectReqBtn.addEventListener('click', () => {
    el.requestModal.classList.remove('is-open');
    el.requestModal.setAttribute('aria-hidden', 'true');
    wsSend({ type: 'respond-connect', accept: false });
    setConnState('waiting', 'Waiting for connection', 'is-online');
  });

  el.copyCodeBtn.addEventListener('click', async () => {
    if (!myCode) return;
    try { await navigator.clipboard.writeText(myCode); toast(`Copied code: ${myCode}`); }
    catch { toast(`Code: ${myCode}`); }
    playChime('tap');
  });

  el.shareLinkBtn.addEventListener('click', async () => {
    if (!myCode) return;
    const url = `${location.origin}${location.pathname}?code=${encodeURIComponent(myCode)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'AIRBRIDGE File Share', text: `Connect to ${myDeviceName} on AIRBRIDGE (Code: ${myCode})`, url });
        return;
      } catch { /* fallback to clipboard */ }
    }
    try { await navigator.clipboard.writeText(url); toast('Share link copied to clipboard'); }
    catch { toast(url); }
  });

  el.newCodeBtn.addEventListener('click', () => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      wsSend({ type: 'create-session', deviceName: myDeviceName });
      toast('Generated fresh connection code.');
    } else {
      connectSignaling();
    }
  });

  el.disconnectBtn.addEventListener('click', () => {
    wsSend({ type: 'leave-session' });
    cleanupPeerConnection();
    wsSend({ type: 'create-session', deviceName: myDeviceName });
    setConnState('waiting', 'Disconnected — ready for new pairing', 'is-online');
  });

  // Dropzone & file input
  el.dropzone.addEventListener('click', () => el.fileInput.click());
  el.dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.fileInput.click(); }
  });
  el.fileInput.addEventListener('change', () => {
    if (el.fileInput.files.length) addFiles(el.fileInput.files);
    el.fileInput.value = '';
  });
  ['dragenter', 'dragover'].forEach((ev) => {
    el.dropzone.addEventListener(ev, (e) => { e.preventDefault(); el.dropzone.classList.add('is-dragover'); });
  });
  ['dragleave', 'drop'].forEach((ev) => {
    el.dropzone.addEventListener(ev, (e) => { e.preventDefault(); el.dropzone.classList.remove('is-dragover'); });
  });
  el.dropzone.addEventListener('drop', (e) => {
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  });

  el.clearQueueBtn.addEventListener('click', () => {
    sendQueue.forEach((it) => { if (it.previewUrl) URL.revokeObjectURL(it.previewUrl); });
    sendQueue.length = 0;
    renderQueue();
  });

  el.startSendBtn.addEventListener('click', sendQueuedFiles);
  el.pauseBtn.addEventListener('click', () => {
    isPaused = !isPaused;
    el.pauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
  });
  el.cancelBtn.addEventListener('click', () => {
    isCancelled = true;
  });

  el.sendMoreBtn.addEventListener('click', () => {
    el.completePanel.classList.add('hidden');
    setMode('send');
  });

  el.downloadAllBtn.addEventListener('click', () => {
    receivedFiles.forEach((f, idx) => {
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = f.url;
        a.download = f.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, idx * 240);
    });
  });

  // Settings modal
  function openSettings() {
    el.settingDeviceName.value = myDeviceName;
    el.settingServerUrl.value = serverUrl;
    el.settingsModal.classList.add('is-open');
    el.settingsModal.setAttribute('aria-hidden', 'false');
  }
  el.renameBtn.addEventListener('click', openSettings);
  el.bannerConfigBtn.addEventListener('click', openSettings);
  document.getElementById('settingsBtn').addEventListener('click', openSettings);
  el.closeSettingsBtn.addEventListener('click', () => {
    el.settingsModal.classList.remove('is-open');
    el.settingsModal.setAttribute('aria-hidden', 'true');
  });
  el.saveSettingsBtn.addEventListener('click', () => {
    const name = el.settingDeviceName.value.trim();
    if (name) {
      myDeviceName = name.slice(0, 40);
      setStored('ab_device_name', myDeviceName);
      el.myDeviceName.textContent = myDeviceName;
    }
    serverUrl = el.settingServerUrl.value.trim();
    setStored('ab_server_url', serverUrl);
    el.settingsModal.classList.remove('is-open');
    el.settingsModal.setAttribute('aria-hidden', 'true');
    connectSignaling();
    toast('Settings saved.');
  });

  // Warn before accidental refresh during active transfer
  window.addEventListener('beforeunload', (e) => {
    if (isTransferring) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  /* ------------------------------------------------------------------------
     Floating Particles Background (GPU-friendly, reduced-motion safe)
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById('particlesCanvas');
  if (canvas && !reducedMotion) {
    const ctx = canvas.getContext('2d');
    let w = 0; let h = 0; let pts = [];
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.min(48, Math.floor((w * h) / 28000));
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: 1 + Math.random() * 1.8,
        a: 0.14 + Math.random() * 0.35
      }));
    };
    resize();
    window.addEventListener('resize', resize);
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x = (p.x + p.vx + w) % w;
        p.y = (p.y + p.vy + h) % h;
        ctx.fillStyle = `rgba(140, 195, 255, ${p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  /* ------------------------------------------------------------------------
     Init & Deep-Link Code Support (?code=XXXXXX)
     ------------------------------------------------------------------------ */
  const params = new URLSearchParams(location.search);
  const urlCode = params.get('code');
  if (urlCode) {
    el.remoteCodeInput.value = urlCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  }

  connectSignaling();
})();
