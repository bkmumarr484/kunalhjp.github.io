# Hide & Hunt — 3D Prop Hunt

Single-file browser game (`index.html`) living at `play/hide-hunt/` on the
GitHub Pages site, linked as the 4th card from `play/index.html`.
Three.js (r128, cdnjs) renders the 3D world; everything else (maps,
furniture, characters, bots, sound) is procedural/synthesized in code —
no external models, textures, or audio files.

## Modes

- **Solo Practice** — player picks Hider or Seeker; bots fill both teams
  (hider bots hide as furniture and occasionally relocate/taunt, seeker
  bots patrol, inspect props, and shoot suspicious ones). 30s hide phase,
  3min hunt, scoreboard, rematch with team swap.
- **Private rooms** — host creates a 6-character room code / invite link
  (`?room=CODE`), friends join, lobby with ready states, host starts,
  teams auto-balance. 2–10 players practical.
- Maps: Luxury Modern House (living/kitchen/bedroom/bathroom/garden) and
  Warehouse. Hiders transform into 19 prop types; seekers shoot with
  ammo/reload, wrong shots cost health. Desktop (WASD + pointer lock) and
  mobile (joystick + buttons) controls.

## How multiplayer + voice actually work

There is **no game server**. Multiplayer is peer-to-peer WebRTC via
PeerJS (CDN):

- Signaling uses PeerJS's public cloud broker (`0.peerjs.com`) only to
  introduce peers; gameplay data then flows directly between browsers
  over WebRTC data channels.
- The **host is authoritative** for round phase/timer, eliminations, and
  scores, and relays guest state to other guests. Guests send position
  state ~10×/sec; remote players are interpolated locally.
- **Voice chat** is real WebRTC audio: mic button → `getUserMedia` →
  PeerJS media calls in a mesh (each player calls each other player),
  with mute toggle and a local speaking indicator. Requires HTTPS
  (GitHub Pages provides it) and mic permission.

## Honest limitations

- **NAT/TURN**: PeerJS's default config includes public STUN and a
  limited public TURN. Most home/mobile connections work, but some strict
  NATs/firewalls will fail to connect P2P. A paid TURN service (or
  Cloudflare Calls) would be needed for near-100% connectivity.
- **Host dependency**: if the host disconnects, the match cannot
  continue (no host migration). Guests are told and can re-join a new room.
- **Trust**: host-authoritative but not cheat-proof; a modified client
  could lie about its position. Fine for friends, not for ranked play.
- **Graphics**: detailed procedural low-poly-ish models with standard
  materials, canvas textures, shadows and warm lighting — colorful and
  smooth, but not AAA/photorealistic. Quality setting trades pixel ratio
  and shadows for performance.
- Voice mesh scales poorly beyond ~6–8 players (each pair = one stream).
- Not yet tested live between separate devices/networks; logic, syntax,
  and PeerJS API usage were validated locally. First real test: two
  phones on different networks, one creates a room, other joins by code,
  both enable mic.

## Future backend path (if it grows)

Move authority to a **Cloudflare Worker + Durable Object** per room
(WebSocket), keeping the same message shapes (`state`, `prop`, `shoot`,
`phase`, `elim`). That gives host-migration-free rooms, public
matchmaking, server-side hit validation, and persistent profiles.
Voice could move to Cloudflare Calls (SFU) for larger rooms, and a
proper TURN service for NAT traversal. Frontend stays on GitHub Pages.
