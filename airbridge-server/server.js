/**
 * AIRBRIDGE — Lightweight WebSocket Signaling Server
 * --------------------------------------------------
 * Exchanges ONLY WebRTC session metadata (SDP offers/answers, ICE candidates,
 * and explicit accept/reject connection handshakes).
 * NEVER stores, buffers, inspects, or logs any file contents.
 */

'use strict';

const http = require('http');
const crypto = require('crypto');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = Number(process.env.PORT || 8787);
const SESSION_TTL_MS = Math.max(60, Number(process.env.SESSION_TTL_SECONDS || 600)) * 1000;
const RATE_LIMIT_MAX = Math.max(10, Number(process.env.RATE_LIMIT_MAX || 80));
const RATE_LIMIT_WINDOW_MS = 10_000;
const MAX_PAYLOAD_BYTES = 64 * 1024; // Signaling messages only — never files

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '*')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// Human-friendly alphabet (avoids ambiguous 0/O, 1/I/L)
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function generateCode(len = 6) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

function generateSessionId() {
  return crypto.randomBytes(16).toString('hex');
}

function sanitizeText(val, maxLen = 48) {
  if (typeof val !== 'string') return 'Unknown Device';
  const cleaned = val.replace(/[^\w\s.\-()]/g, '').trim().slice(0, maxLen);
  return cleaned || 'Unknown Device';
}

function normalizeCode(val) {
  if (typeof val !== 'string') return '';
  return val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function isOriginAllowed(origin) {
  if (!origin || ALLOWED_ORIGINS.includes('*')) return true;
  return ALLOWED_ORIGINS.includes(origin);
}

function buildIceServers() {
  const servers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' }
  ];
  if (process.env.TURN_URL) {
    const turn = { urls: process.env.TURN_URL.split(',').map((u) => u.trim()).filter(Boolean) };
    if (process.env.TURN_USERNAME) turn.username = process.env.TURN_USERNAME;
    if (process.env.TURN_CREDENTIAL) turn.credential = process.env.TURN_CREDENTIAL;
    servers.push(turn);
  }
  return servers;
}

// Active rooms indexed by normalized short code
// Each room: { code, sessionId, hostWs, hostName, peerWs, peerName, pendingPeerWs, pendingPeerName, accepted, expiresAt }
const rooms = new Map();
// Sliding-window rate limit map per IP
const rateBuckets = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  let bucket = rateBuckets.get(ip);
  if (!bucket || now - bucket.start > RATE_LIMIT_WINDOW_MS) {
    bucket = { start: now, count: 0 };
    rateBuckets.set(ip, bucket);
  }
  bucket.count += 1;
  return bucket.count <= RATE_LIMIT_MAX;
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function detachSocket(ws) {
  const code = ws._airbridgeCode;
  if (!code) return;
  const room = rooms.get(code);
  if (!room) {
    ws._airbridgeCode = null;
    return;
  }

  if (room.hostWs === ws) {
    sendJson(room.peerWs, { type: 'peer-disconnected', reason: 'host-left' });
    sendJson(room.pendingPeerWs, { type: 'connect-rejected', reason: 'host-left' });
    rooms.delete(code);
  } else if (room.peerWs === ws) {
    room.peerWs = null;
    room.accepted = false;
    sendJson(room.hostWs, { type: 'peer-disconnected', reason: 'peer-left' });
  } else if (room.pendingPeerWs === ws) {
    room.pendingPeerWs = null;
    room.pendingPeerName = null;
    sendJson(room.hostWs, { type: 'request-cancelled' });
  }
  ws._airbridgeCode = null;
}

// Periodic cleanup of expired rooms & rate buckets
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now >= room.expiresAt) {
      sendJson(room.hostWs, { type: 'session-expired' });
      sendJson(room.peerWs, { type: 'session-expired' });
      sendJson(room.pendingPeerWs, { type: 'session-expired' });
      if (room.hostWs) room.hostWs._airbridgeCode = null;
      if (room.peerWs) room.peerWs._airbridgeCode = null;
      if (room.pendingPeerWs) room.pendingPeerWs._airbridgeCode = null;
      rooms.delete(code);
    }
  }
  for (const [ip, bucket] of rateBuckets.entries()) {
    if (now - bucket.start > RATE_LIMIT_WINDOW_MS * 2) {
      rateBuckets.delete(ip);
    }
  }
}, 15_000).unref();

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;
  if (isOriginAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      ok: true,
      service: 'airbridge-signaling',
      activeRooms: rooms.size,
      hasTurn: Boolean(process.env.TURN_URL)
    }));
    return;
  }

  if (req.url === '/ice') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      iceServers: buildIceServers(),
      hasTurn: Boolean(process.env.TURN_URL)
    }));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

const wss = new WebSocketServer({
  server,
  maxPayload: MAX_PAYLOAD_BYTES
});

wss.on('connection', (ws, req) => {
  const origin = req.headers.origin;
  if (!isOriginAllowed(origin)) {
    ws.close(1008, 'Origin not allowed');
    return;
  }

  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
    .toString()
    .split(',')[0]
    .trim();

  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    if (!checkRateLimit(ip)) {
      sendJson(ws, { type: 'error', code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' });
      return;
    }

    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      sendJson(ws, { type: 'error', code: 'INVALID_JSON', message: 'Malformed signaling message.' });
      return;
    }

    if (!msg || typeof msg.type !== 'string') {
      sendJson(ws, { type: 'error', code: 'INVALID_TYPE', message: 'Missing message type.' });
      return;
    }

    switch (msg.type) {
      case 'ping': {
        sendJson(ws, { type: 'pong', ts: Date.now() });
        break;
      }

      case 'create-session': {
        detachSocket(ws);
        let code = generateCode(6);
        let attempts = 0;
        while (rooms.has(code) && attempts < 10) {
          code = generateCode(6);
          attempts += 1;
        }
        const sessionId = generateSessionId();
        const hostName = sanitizeText(msg.deviceName);
        const expiresAt = Date.now() + SESSION_TTL_MS;

        rooms.set(code, {
          code,
          sessionId,
          hostWs: ws,
          hostName,
          peerWs: null,
          peerName: null,
          pendingPeerWs: null,
          pendingPeerName: null,
          accepted: false,
          expiresAt
        });
        ws._airbridgeCode = code;
        ws._airbridgeRole = 'host';

        sendJson(ws, {
          type: 'session-created',
          code,
          sessionId,
          expiresAt,
          ttlSeconds: Math.round(SESSION_TTL_MS / 1000),
          iceServers: buildIceServers(),
          hasTurn: Boolean(process.env.TURN_URL)
        });
        break;
      }

      case 'request-connect': {
        const code = normalizeCode(msg.code);
        const peerName = sanitizeText(msg.deviceName);
        const room = rooms.get(code);

        if (!code || !room) {
          sendJson(ws, { type: 'error', code: 'INVALID_CODE', message: 'Connection code not found or expired.' });
          return;
        }
        if (Date.now() >= room.expiresAt) {
          rooms.delete(code);
          sendJson(ws, { type: 'error', code: 'EXPIRED_CODE', message: 'This connection code has expired.' });
          return;
        }
        if (room.hostWs === ws) {
          sendJson(ws, { type: 'error', code: 'SELF_CONNECT', message: 'Cannot connect a device to itself.' });
          return;
        }
        if (room.peerWs && room.peerWs.readyState === WebSocket.OPEN) {
          sendJson(ws, { type: 'error', code: 'ROOM_BUSY', message: 'This session is already connected to another device.' });
          return;
        }
        if (room.pendingPeerWs && room.pendingPeerWs.readyState === WebSocket.OPEN && room.pendingPeerWs !== ws) {
          sendJson(ws, { type: 'error', code: 'REQUEST_PENDING', message: 'Another connection request is waiting.' });
          return;
        }

        detachSocket(ws);
        room.pendingPeerWs = ws;
        room.pendingPeerName = peerName;
        ws._airbridgeCode = code;
        ws._airbridgeRole = 'peer';

        sendJson(ws, {
          type: 'device-found',
          code,
          hostName: room.hostName
        });

        sendJson(room.hostWs, {
          type: 'connect-request',
          code,
          peerName,
          roleHint: msg.roleHint === 'receive' ? 'receive' : 'send'
        });
        break;
      }

      case 'respond-connect': {
        const code = ws._airbridgeCode;
        const room = rooms.get(code);
        if (!room || room.hostWs !== ws || !room.pendingPeerWs) {
          return;
        }
        const peerWs = room.pendingPeerWs;
        if (msg.accept === true) {
          room.peerWs = peerWs;
          room.peerName = room.pendingPeerName;
          room.pendingPeerWs = null;
          room.pendingPeerName = null;
          room.accepted = true;
          // Extend active session lifetime once accepted
          room.expiresAt = Date.now() + SESSION_TTL_MS * 3;

          const iceServers = buildIceServers();
          sendJson(peerWs, {
            type: 'connect-accepted',
            code,
            hostName: room.hostName,
            iceServers,
            hasTurn: Boolean(process.env.TURN_URL)
          });
          sendJson(room.hostWs, {
            type: 'connect-established-ready',
            code,
            peerName: room.peerName,
            iceServers,
            hasTurn: Boolean(process.env.TURN_URL)
          });
        } else {
          room.pendingPeerWs = null;
          room.pendingPeerName = null;
          peerWs._airbridgeCode = null;
          sendJson(peerWs, {
            type: 'connect-rejected',
            reason: 'declined',
            message: `${room.hostName} declined the connection request.`
          });
        }
        break;
      }

      case 'signal': {
        const code = ws._airbridgeCode;
        const room = rooms.get(code);
        if (!room || !room.accepted) {
          sendJson(ws, { type: 'error', code: 'UNAUTHORIZED', message: 'Connection has not been accepted yet.' });
          return;
        }
        const target = ws === room.hostWs ? room.peerWs : room.hostWs;
        if (!target || target.readyState !== WebSocket.OPEN) {
          sendJson(ws, { type: 'peer-disconnected', reason: 'peer-offline' });
          return;
        }
        // Only allow standard WebRTC signaling payloads
        if (!msg.data || typeof msg.data !== 'object') return;
        sendJson(target, {
          type: 'signal',
          data: msg.data
        });
        break;
      }

      case 'leave-session': {
        detachSocket(ws);
        break;
      }

      default:
        sendJson(ws, { type: 'error', code: 'UNKNOWN_TYPE', message: `Unsupported message type: ${msg.type}` });
    }
  });

  ws.on('close', () => detachSocket(ws));
  ws.on('error', () => detachSocket(ws));
});

// Keepalive heartbeat
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) {
      detachSocket(ws);
      return ws.terminate();
    }
    ws.isAlive = false;
    ws.ping();
  });
}, 25_000).unref();

server.listen(PORT, () => {
  console.log(`[AIRBRIDGE] Signaling server listening on http://localhost:${PORT}`);
  console.log(`[AIRBRIDGE] Allowed origins: ${ALLOWED_ORIGINS.join(', ')}`);
  console.log(`[AIRBRIDGE] TURN configured: ${Boolean(process.env.TURN_URL)}`);
});
