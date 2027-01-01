# HIDE & HUNT — Multiplayer & WebRTC Voice Signaling Server

GitHub Pages (`kunalhjp.in`) hosts the static 3D frontend. For **real online multiplayer rooms**, **public matchmaking**, and **WebRTC voice chat** across different devices and networks, deploy this small Node.js WebSocket server.

## Option 1: Deploy Free on Render (Recommended, ~2 min)
1. Go to [render.com](https://render.com) and sign in with GitHub.
2. Click **New → Web Service** and select `bkmumarr484/kunalhjp.github.io`.
3. Configure:
   - **Root Directory:** `hide-and-hunt/server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free
4. After deploy, copy your service URL (e.g. `https://hide-and-hunt-server.onrender.com`).
5. Convert `https://` to **`wss://`** (e.g. `wss://hide-and-hunt-server.onrender.com`).

## Option 2: Deploy on Railway / Fly.io / Google Cloud Run
A `Dockerfile` is included in this folder — deploy directly with port `3001` and health check `/health`.

## Connect the Frontend (`kunalhjp.in/hide-and-hunt/`)
- Open **HIDE & HUNT → Settings → Multiplayer Server URL**, paste your `wss://...` URL, and click **Save & Connect**.
- Or share a link directly with friends:
  `https://kunalhjp.in/hide-and-hunt/?server=wss://YOUR-SERVER-URL&room=ABC123`
- To make it the permanent default for every visitor, set `DEFAULT_SERVER_URL` in `hide-and-hunt/js/config.js`.

## Run Locally for Testing
```bash
cd hide-and-hunt/server
npm install
npm start
```
Then open `http://localhost:8000/hide-and-hunt/?local=1` in multiple browser tabs!

## Notes on Voice Chat (TURN)
The frontend includes public Google & Twilio STUN servers, which connect most devices directly over WebRTC. For strict mobile/corporate NAT networks where P2P is blocked, add a TURN server (e.g. Metered.ca free tier or self-hosted `coturn`) to `ICE_SERVERS` in `hide-and-hunt/js/config.js`.
