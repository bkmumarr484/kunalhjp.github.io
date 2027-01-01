# AIRBRIDGE Signaling Server

Lightweight, zero-storage Node.js WebSocket signaling server for **AIRBRIDGE** (`https://kunalhjp.in/play/airbridge/`).

- Exchanges **only** WebRTC negotiation metadata (SDP offers/answers, ICE candidates, accept/reject handshake).
- **Never** stores, buffers, inspects, or logs transferred files.
- Enforces session expiration (default 10 min), sliding-window IP rate limits, explicit user acceptance before signaling relay, and optional **TURN** relay credentials via environment variables.

## 1. Local Testing

```bash
cd airbridge-server
npm install
npm start
# Listening on http://localhost:8787
```

Health check: `http://localhost:8787/health`

## 2. Free Cloud Deployment (Render)

1. Push this repository to GitHub.
2. On [render.com](https://render.com), click **New → Web Service** (or **Blueprint** using `airbridge-server/render.yaml`).
3. Set **Root Directory** to `airbridge-server`.
4. Build Command: `npm install --production`
5. Start Command: `npm start`
6. Environment Variables:
   - `ALLOWED_ORIGINS`: `https://kunalhjp.in`
   - `SESSION_TTL_SECONDS`: `600`
   - Optional TURN relay (recommended for strict mobile 4G/5G carrier NATs):
     - `TURN_URL`: e.g. `turn:global.relay.metered.ca:80,turns:global.relay.metered.ca:443?transport=tcp`
     - `TURN_USERNAME`: `<your-username>`
     - `TURN_CREDENTIAL`: `<your-credential>`
7. After deployment, copy your `wss://<your-app>.onrender.com` URL and paste it into:
   - `play/airbridge/config.js` (`SIGNALING_WS_URL`), OR
   - Inside the AIRBRIDGE UI under **Settings → Signaling Server URL** (saved in browser `localStorage`).

## 3. Never Commit Secrets

Never place `TURN_USERNAME` or `TURN_CREDENTIAL` in `play/airbridge/config.js` or frontend HTML/JS. Keep all credentials strictly inside your backend host's environment variables.
