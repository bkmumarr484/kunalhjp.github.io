/**
 * AIRBRIDGE Frontend Configuration
 * --------------------------------
 * NEVER put TURN secrets or private API keys in this file.
 * Deploy airbridge-server/ to Render / Railway / Fly.io and set SIGNALING_WS_URL
 * to your public wss:// endpoint (or configure it live in AIRBRIDGE Settings).
 */

window.AIRBRIDGE_CONFIG = {
  // Automatically uses local signaling server during local development
  SIGNALING_WS_URL: (
    location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  ) ? 'ws://localhost:8787' : 'wss://airbridge-signaling-x267.onrender.com',

  // Public STUN servers (server may append authenticated TURN relays via env vars)
  DEFAULT_ICE_SERVERS: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' }
  ],

  // Binary chunk size (64 KB — reliable across iOS Safari, Android Chrome, desktop)
  CHUNK_SIZE: 64 * 1024,

  // DataChannel backpressure thresholds
  BUFFER_HIGH_THRESHOLD: 1024 * 1024 * 4, // 4 MB
  BUFFER_LOW_THRESHOLD: 1024 * 512,       // 512 KB

  // Compute full Web Crypto SHA-256 automatically up to this size (bytes)
  // Above this limit we report honestly that streaming mode skipped full-RAM digest
  SHA256_MAX_BYTES: 512 * 1024 * 1024 // 512 MB
};
