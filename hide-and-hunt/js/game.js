/* HIDE & HUNT — Core 3D Game Engine, Physics, Multiplayer Sync & HUD Controller */
(function () {
  const Cfg = window.HHConfig;
  const Tex = window.HHTextures;
  const Aud = window.HHAudio;
  const Pr = window.HHProps;
  const Chr = window.HHCharacter;
  const Maps = window.HHMaps;
  const Bots = window.HHBots;
  const Net = window.HHNetwork;

  const $ = id => document.getElementById(id);

  // ---- Global State ----
  let settings = Cfg.loadSettings();
  let mode = 'menu'; // menu | lobby | playing
  let isOnline = false;
  let currentMapId = 'house';
  let mapData = null;

  let renderer, scene, camera, hemiLight, sunLight, envMapTex;
  let clock = new THREE.Clock();
  let menuAngle = 0.4;
  let fxParticles = [];
  let tracerLines = [];
  let scanRings = [];
  let decoyMeshes = [];

  // Match State
  let match = {
    phase: 'lobby', // lobby | prep | hunt | round_end
    round: 1,
    timeLeft: 0,
    huntDuration: Cfg.DEFAULTS.huntTime,
    prepDuration: Cfg.DEFAULTS.prepTime,
    botCount: Cfg.DEFAULTS.botCount,
    winner: null,
    myScore: 0,
    scores: { hider: 0, seeker: 0 }
  };

  // Local Player State
  const player = {
    id: 'local',
    name: settings.name || 'Player',
    team: 'hider',
    alive: true,
    health: 100,
    ammo: Cfg.DEFAULTS.maxAmmo,
    reserve: Cfg.DEFAULTS.reserveAmmo,
    reloading: 0,
    pos: new THREE.Vector3(0, 0, 12),
    vel: new THREE.Vector3(),
    rotY: Math.PI,
    pitch: -0.1,
    speed: 0,
    grounded: true,
    crouching: false,
    stepTimer: 0,
    propType: null,
    propVariant: 0,
    propLocked: false,
    propRotY: 0,
    morphAnim: 0,
    // Cooldowns
    cdTransform: 0,
    cdTaunt: 0,
    cdDecoy: 0,
    cdScan: 0,
    cdShoot: 0,
    // Visuals
    charObj: null,
    propMesh: null,
    root: new THREE.Group(),
    fpsWeapon: null
  };

  // Remote & Bot Entities
  const bots = []; // { state, root, charObj, propMesh, propType }
  const remotePlayers = new Map(); // id -> { state, targetPos, targetRotY, root, charObj, propMesh, propType, team, name, alive }

  // Input State
  const keys = {};
  let pointerLocked = false;
  let draggingCam = false;
  let lastPointer = { x: 0, y: 0 };
  let joyVec = { x: 0, y: 0 };
  let joyTouchId = null;
  let camTouchId = null;
  let hoveredProp = null;
  let netSendAccum = 0;
  let fpsFrames = 0, fpsTimer = 0;
  let lastCountdownSec = -1;
  let paused = false;
  let selectedSoloMap = 'house';
  let propFilterCat = 'All';

  const raycaster = new THREE.Raycaster();
  const centerNDC = new THREE.Vector2(0, 0);
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  if (isTouch) document.body.classList.add('is-touch');

  // ---- Utilities ----
  function toast(msg, ms = 2600) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    $('toastBox').appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(() => el.remove(), 320); }, ms);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function openModal(id) { Aud.uiClick(); $(id).classList.add('active'); if (document.pointerLockElement) document.exitPointerLock(); }
  function closeModal(id) { $(id).classList.remove('active'); }

  function syncTouchUI() {
    const show = settings.touchControls === 'on' || (settings.touchControls !== 'off' && (isTouch || window.innerWidth <= 900));
    document.body.classList.toggle('show-touch', show);
    const btn = $('hudTouchBtn');
    if (btn) btn.textContent = show ? '📱 Touch ON' : '📱 Touch';
  }

  function setScreen(name) {
    mode = name;
    ['screen-menu', 'screen-lobby'].forEach(s => $(s).classList.remove('active'));
    $('hud').classList.remove('active');
    $('mobileControls').classList.remove('active');
    $('prepOverlay').classList.remove('active');

    if (name === 'menu') {
      $('screen-menu').classList.add('active');
      document.querySelector('.site-back').style.display = 'inline-flex';
      $('btnServerPill').style.display = 'inline-flex';
      Aud.startMusic('lobby');
    } else if (name === 'lobby') {
      $('screen-lobby').classList.add('active');
      document.querySelector('.site-back').style.display = 'inline-flex';
      $('btnServerPill').style.display = 'inline-flex';
      Aud.startMusic('lobby');
    } else if (name === 'playing') {
      $('hud').classList.add('active');
      $('mobileControls').classList.add('active');
      syncTouchUI();
      document.querySelector('.site-back').style.display = 'none';
      $('btnServerPill').style.display = 'none';
    }
  }

  // ---- Three.js Init ----
  function initEngine() {
    const canvas = $('gameCanvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.graphics !== 'low', powerPreference: 'high-performance' });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.86;
    renderer.shadowMap.enabled = settings.graphics !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(settings.fov || 68, window.innerWidth / window.innerHeight, 0.12, 160);

    // Build reusable studio reflection PMREM map
    envMapTex = Tex.buildEnvMap(renderer);
    scene.environment = envMapTex;

    // Balanced semi-realistic daylight rig with crisp shadow contrast
    hemiLight = new THREE.HemisphereLight('#c6e2ff', '#5c4f41', 0.48);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight('#fff0d6', 1.12);
    sunLight.position.set(22, 30, 18);
    sunLight.castShadow = true;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 95;
    sunLight.shadow.camera.left = -28;
    sunLight.shadow.camera.right = 28;
    sunLight.shadow.camera.top = 28;
    sunLight.shadow.camera.bottom = -28;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Subtle FPS viewmodel weapon attached to camera
    player.fpsWeapon = Chr.buildWeapon();
    player.fpsWeapon.position.set(0.28, -0.26, -0.46);
    player.fpsWeapon.scale.setScalar(0.92);
    player.fpsWeapon.visible = false;
    camera.add(player.fpsWeapon);
    scene.add(camera);
    scene.add(player.root);

    applyGraphicsSettings();
    window.addEventListener('resize', onResize);
  }

  function applyGraphicsSettings() {
    const q = settings.graphics || 'medium';
    const maxDpr = isTouch ? 1.25 : (q === 'low' ? 1 : (q === 'medium' ? 1.5 : 2));
    const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = q !== 'low';
    sunLight.castShadow = q !== 'low';
    const mapSize = q === 'high' ? 2048 : 1024;
    if (sunLight.shadow.mapSize.x !== mapSize) {
      sunLight.shadow.mapSize.set(mapSize, mapSize);
      if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
    }
    scene.environment = q === 'low' ? null : envMapTex;
    Tex.setAnisotropy(q === 'high' ? 8 : (q === 'medium' ? 4 : 1));
    camera.fov = settings.fov || 68;
    camera.updateProjectionMatrix();
    if (mapData) {
      mapData.group.traverse(o => {
        if (o.isPointLight && o.userData.decorLight) o.visible = (q === 'high');
      });
    }
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // ---- Map Loading ----
  function loadMap(mapId) {
    if (mapData) {
      scene.remove(mapData.group);
    }
    clearDecoys();
    currentMapId = mapId || 'house';
    mapData = Maps.build(currentMapId);
    scene.add(mapData.group);
    scene.fog = new THREE.Fog(mapData.fogColor, mapData.fogNear, mapData.fogFar);
    sunLight.color.set(mapData.sunColor || '#fff5e4');
    sunLight.position.set(...(mapData.sunPos || [22, 30, 18]));
    mapData.group.traverse(o => {
      if (o.isPointLight && o.userData.decorLight) o.visible = (settings.graphics !== 'low');
    });
    document.querySelectorAll('.map-chip').forEach(el => {
      el.classList.toggle('active', el.dataset.map === currentMapId);
    });
  }

  // ---- Entity Visual Helpers ----
  function buildPlayerVisual() {
    while (player.root.children.length) player.root.remove(player.root.children[0]);
    const colorCfg = Cfg.AVATAR_COLORS[(settings.avatarIdx || 0) % Cfg.AVATAR_COLORS.length];
    player.charObj = Chr.create({ colorCfg, team: player.team });
    player.root.add(player.charObj.root);
    player.propMesh = null;
    if (player.propType) {
      applyPropVisual(player, player.propType, player.propVariant, false);
    }
  }

  function applyPropVisual(ent, propType, variant = 0, playFx = true) {
    if (ent.propMesh) {
      ent.root.remove(ent.propMesh);
      ent.propMesh = null;
    }
    ent.propType = propType || null;
    ent.propVariant = variant || 0;
    if (propType) {
      ent.charObj.root.visible = false;
      const pm = Pr.create(propType, null, variant);
      ent.root.add(pm);
      ent.propMesh = pm;
      ent.morphAnim = 1.0;
      if (playFx) {
        spawnBurst(ent.pos || ent.state.pos, '#2dd4bf', 18);
        spawnBurst(ent.pos || ent.state.pos, '#fde68a', 10);
      }
    } else {
      ent.charObj.root.visible = true;
      if (playFx) spawnBurst(ent.pos || ent.state.pos, '#f8fafc', 12);
    }
  }

  function clearBots() {
    bots.forEach(b => scene.remove(b.root));
    bots.length = 0;
  }

  function clearRemotePlayers() {
    remotePlayers.forEach(r => scene.remove(r.root));
    remotePlayers.clear();
  }

  function clearDecoys() {
    decoyMeshes.forEach(m => scene.remove(m));
    decoyMeshes.length = 0;
  }

  // ---- VFX Particles, Tracers & Sonar Rings ----
  const sharedParticleGeo = new THREE.SphereGeometry(0.065, 6, 6);
  const sharedParticleMats = {};
  function spawnBurst(pos, colorHex, count = 14) {
    let mat = sharedParticleMats[colorHex];
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: colorHex });
      sharedParticleMats[colorHex] = mat;
    }
    const maxN = isTouch ? Math.min(count, 10) : count;
    for (let i = 0; i < maxN; i++) {
      const m = new THREE.Mesh(sharedParticleGeo, mat);
      m.position.set(pos.x, pos.y + 0.65, pos.z);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.8 + Math.random() * 4.2;
      const vy = 2.0 + Math.random() * 4.2;
      scene.add(m);
      fxParticles.push({ mesh: m, vx: Math.cos(ang) * spd, vy, vz: Math.sin(ang) * spd, life: 0.42 + Math.random() * 0.36 });
    }
  }

  function spawnTracer(from, to, colorHex = '#fde68a') {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    tracerLines.push({ line, life: 0.14 });
  }

  function spawnScanRing(pos) {
    const geo = new THREE.RingGeometry(0.4, 0.72, 36);
    const mat = new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, pos.y + 0.15, pos.z);
    scene.add(ring);
    scanRings.push({ ring, life: 1.5, maxLife: 1.5 });
  }

  // ---- Collision & Multi-Floor Physics ----
  function resolveCollisions(pos, r, h) {
    const b = mapData.bounds;
    pos.x = Math.max(b.minX, Math.min(b.maxX, pos.x));
    pos.z = Math.max(b.minZ, Math.min(b.maxZ, pos.z));

    for (let i = 0; i < mapData.colliders.length; i++) {
      const c = mapData.colliders[i];
      if (pos.y + h < c.minY + 0.08 || pos.y > c.maxY - 0.12) continue;
      const nx = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - nx;
      const dz = pos.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 0.00001) {
          const d = Math.sqrt(d2);
          const push = r - d;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
        } else {
          const toL = Math.abs(pos.x - c.minX), toR = Math.abs(c.maxX - pos.x);
          const toF = Math.abs(pos.z - c.minZ), toB = Math.abs(c.maxZ - pos.z);
          const m = Math.min(toL, toR, toF, toB);
          if (m === toL) pos.x = c.minX - r;
          else if (m === toR) pos.x = c.maxX + r;
          else if (m === toF) pos.z = c.minZ - r;
          else pos.z = c.maxZ + r;
        }
      }
    }
  }

  function moveEntityBasic(ent, vx, vz, dt) {
    ent.pos.x += vx * dt;
    ent.pos.z += vz * dt;
    resolveCollisions(ent.pos, 0.34, 1.6);
    const fy = Maps.getFloorHeight(mapData, ent.pos.x, ent.pos.z, ent.pos.y);
    ent.pos.y = fy;
  }

  // ---- Start Solo Practice ----
  function startSolo(mapId, role, botCount, huntDur) {
    isOnline = false;
    closeModal('modalSolo');
    loadMap(mapId);
    clearBots();
    clearRemotePlayers();
    clearDecoys();

    match.huntDuration = huntDur;
    match.botCount = botCount;
    match.round = 1;
    match.scores = { hider: 0, seeker: 0 };
    player.team = role;
    player.name = settings.name || 'Player';
    startSoloRound();
  }

  function startSoloRound() {
    clearBots();
    clearDecoys();
    resetLocalPlayerForRound();

    // Spawn balanced AI opponents
    const used = new Set();
    const totalBots = match.botCount;
    const seekerBots = player.team === 'seeker' ? Math.max(0, Math.floor(totalBots / 4)) : Math.max(1, Math.ceil(totalBots / 3));
    const hiderBots = Math.max(1, totalBots - seekerBots);

    for (let i = 0; i < seekerBots; i++) {
      const sp = mapData.seekerSpawns[i % mapData.seekerSpawns.length];
      spawnBot(`bot_s_${i}`, Bots.pickName(used), 'seeker', (i + 3) % Cfg.AVATAR_COLORS.length, sp);
    }
    for (let i = 0; i < hiderBots; i++) {
      const sp = mapData.hiderSpawns[(i + 1) % mapData.hiderSpawns.length];
      spawnBot(`bot_h_${i}`, Bots.pickName(used), 'hider', i % Cfg.AVATAR_COLORS.length, sp);
    }

    match.phase = 'prep';
    match.timeLeft = 22; // Crisp solo prep countdown (or full 30s online)
    lastCountdownSec = -1;
    setScreen('playing');
    updateHudAbilities();
    Aud.matchStart();
    Aud.startMusic('prep');
    toast(player.team === 'hider' ? 'PREP PHASE — Transform into a prop & hide!' : 'PREP PHASE — Wait while Hiders disguise themselves!', 3800);
  }

  function spawnBot(id, name, team, avatarIdx, sp) {
    const state = Bots.createBotState(id, name, team, avatarIdx, sp);
    const root = new THREE.Group();
    const charObj = Chr.create({ colorCfg: Cfg.AVATAR_COLORS[avatarIdx], team, name });
    charObj.setNameVisible(team === player.team);
    root.add(charObj.root);
    root.position.set(sp[0], sp[1], sp[2]);
    scene.add(root);
    bots.push({ state, root, charObj, propMesh: null, propType: null, morphAnim: 0 });
  }

  function resetLocalPlayerForRound() {
    player.alive = true;
    player.health = Cfg.DEFAULTS.seekerHealth;
    player.ammo = Cfg.DEFAULTS.maxAmmo;
    player.reserve = Cfg.DEFAULTS.reserveAmmo;
    player.reloading = 0;
    player.propType = null;
    player.propLocked = false;
    player.propRotY = 0;
    player.cdTransform = 0;
    player.cdTaunt = 0;
    player.cdDecoy = 0;
    player.cdScan = 0;
    player.vel.set(0, 0, 0);

    const spawns = player.team === 'seeker' ? mapData.seekerSpawns : mapData.hiderSpawns;
    const sp = spawns[Math.floor(Math.random() * spawns.length)] || [0, 0, 0];
    player.pos.set(sp[0], sp[1], sp[2]);
    player.rotY = Math.PI;
    player.pitch = -0.08;
    buildPlayerVisual();
    updateHudAbilities();
  }

  // ---- Transform / Untransform / Abilities ----
  function transformPlayer(propType, variant = 0) {
    if (!player.alive || player.team !== 'hider') return;
    if (player.cdTransform > 0 && propType !== null) {
      toast(`Transform recharging (${player.cdTransform.toFixed(1)}s)`);
      return;
    }
    if (propType) {
      applyPropVisual(player, propType, variant, true);
      player.cdTransform = Cfg.DEFAULTS.transformCooldown;
      Aud.transform();
      const meta = Pr.getMeta(propType);
      toast(`Disguised as ${meta.icon} ${meta.name}! [F] Lock • [Q] Rotate`);
    } else {
      applyPropVisual(player, null, 0, true);
      player.propLocked = false;
      Aud.untransform();
      toast('Returned to human form.');
    }
    sendNetworkStateNow();
    updateHudAbilities();
  }

  function triggerLock() {
    if (player.team !== 'hider' || !player.propType) return;
    player.propLocked = !player.propLocked;
    Aud.lockProp(player.propLocked);
    toast(player.propLocked ? '🔒 Disguise Locked! You look completely natural.' : '🔓 Disguise Unlocked — you can move.');
    updateHudAbilities();
    sendNetworkStateNow();
  }

  function triggerRotate() {
    if (player.team === 'hider' && player.propType) {
      player.propRotY = (player.propRotY + Math.PI / 4) % (Math.PI * 2);
      Aud.uiClick();
    } else if (player.team === 'seeker') {
      triggerScan();
    }
  }

  function triggerTaunt() {
    if (player.team !== 'hider' || !player.alive) return;
    if (player.cdTaunt > 0) return;
    player.cdTaunt = Cfg.DEFAULTS.tauntCooldown;
    match.myScore += 25;
    Aud.whistle();
    spawnBurst(player.pos, '#f59e0b', 10);
    if (isOnline) Net.sendTaunt();
    toast('🎵 Whistle Taunt! +25 style points!');
    updateHudAbilities();
  }

  function triggerDecoy() {
    if (player.team !== 'hider' || !player.alive || !player.propType) {
      toast('Transform into a prop first to drop a decoy!');
      return;
    }
    if (player.cdDecoy > 0) return;
    player.cdDecoy = Cfg.DEFAULTS.decoyCooldown;
    const decoy = Pr.create(player.propType, null, player.propVariant);
    decoy.position.copy(player.pos);
    decoy.rotation.y = player.propRotY;
    scene.add(decoy);
    decoyMeshes.push(decoy);
    spawnBurst(player.pos, '#a78bfa', 14);
    Aud.transform();
    toast('🪄 Decoy Clone placed! Slip away quietly.');
    updateHudAbilities();
  }

  function triggerScan() {
    if (player.team !== 'seeker' || !player.alive || match.phase !== 'hunt') return;
    if (player.cdScan > 0) return;
    player.cdScan = Cfg.DEFAULTS.scanCooldown;
    Aud.scanPing();
    spawnScanRing(player.pos);
    // Find nearest living hider room clue
    let nearest = null, bestD = Infinity;
    const check = (pos) => {
      const d = pos.distanceTo(player.pos);
      if (d < bestD) { bestD = d; nearest = pos; }
    };
    bots.forEach(b => { if (b.state.team === 'hider' && b.state.alive) check(b.state.pos); });
    remotePlayers.forEach(r => { if (r.team === 'hider' && r.alive) check(r.targetPos); });
    if (nearest) {
      const room = Maps.getRoomName(mapData, nearest.x, nearest.y, nearest.z);
      toast(`📡 Scanner Ping: Signal detected ~${Math.round(bestD)}m away near ${room}!`, 3500);
    } else {
      toast('📡 Scanner Ping: No signals nearby.');
    }
    updateHudAbilities();
  }

  function triggerReload() {
    if (player.team === 'hider') {
      if (player.propType) transformPlayer(null);
      return;
    }
    if (player.reloading > 0 || player.ammo >= Cfg.DEFAULTS.maxAmmo || player.reserve <= 0) return;
    player.reloading = 1.05;
    Aud.reload();
    player.charObj.triggerReload();
    toast('Reloading Pulse Blaster…', 1100);
  }

  // ---- Seeker Shooting & Hit Detection ----
  function triggerShoot() {
    if (mode !== 'playing' || paused || !player.alive) return;
    if (player.team === 'hider') {
      // Hider left-click copies targeted prop if looking at one!
      if (hoveredProp) transformPlayer(hoveredProp.propType, hoveredProp.propVariant);
      return;
    }
    if (match.phase !== 'hunt') { toast('Wait for the Hunt phase to start!'); return; }
    if (player.cdShoot > 0 || player.reloading > 0) return;
    if (player.ammo <= 0) { triggerReload(); return; }

    player.ammo -= 1;
    player.cdShoot = 0.28;
    Aud.shoot();
    player.charObj.triggerShoot();

    // Raycast from camera center
    raycaster.setFromCamera(centerNDC, camera);
    const origin = new THREE.Vector3();
    if (settings.cameraMode === 'fps' && player.fpsWeapon && player.fpsWeapon.userData.muzzlePoint) {
      player.fpsWeapon.userData.muzzlePoint.getWorldPosition(origin);
    } else {
      player.charObj.getMuzzleWorldPos(origin);
    }

    // Collect shootable hider meshes (bots + remote players)
    const targetMeshes = [];
    bots.forEach(b => {
      if (b.state.team === 'hider' && b.state.alive) {
        b.root.traverse(n => { if (n.isMesh) { n.userData.entityRef = { kind: 'bot', ref: b }; targetMeshes.push(n); } });
      }
    });
    remotePlayers.forEach(r => {
      if (r.team === 'hider' && r.alive) {
        r.root.traverse(n => { if (n.isMesh) { n.userData.entityRef = { kind: 'remote', ref: r }; targetMeshes.push(n); } });
      }
    });

    const hitEntities = raycaster.intersectObjects(targetMeshes, false);
    const hitProps = raycaster.intersectObjects(mapData.propMeshes, false);

    let hitPos = raycaster.ray.origin.clone().add(raycaster.ray.direction.clone().multiplyScalar(32));
    let eHit = hitEntities[0];
    let pHit = hitProps[0];

    const hitHiderFirst = eHit && (!pHit || eHit.distance < pHit.distance);

    if (hitHiderFirst) {
      hitPos = eHit.point;
      spawnTracer(origin, hitPos, '#38bdf8');
      spawnBurst(hitPos, '#2dd4bf', 22);
      spawnBurst(hitPos, '#fde68a', 14);
      Aud.hitPlayer();
      flashCrosshair();

      const info = eHit.object.userData.entityRef;
      if (info.kind === 'bot') {
        const b = info.ref;
        b.state.alive = false;
        b.root.visible = false;
        match.myScore += 150;
        Aud.eliminate();
        toast(`🎯 Tagged & eliminated ${b.state.name}! +150 pts`);
        checkSoloRoundEnd();
      } else if (info.kind === 'remote' && isOnline) {
        Net.sendShoot({ origin: { x: origin.x, y: origin.y, z: origin.z }, hitPos: { x: hitPos.x, y: hitPos.y, z: hitPos.z }, targetId: info.ref.id });
      }
    } else if (pHit) {
      hitPos = pHit.point;
      spawnTracer(origin, hitPos, '#fbbf24');
      spawnBurst(hitPos, '#cbd5e1', 7);
      Aud.hitProp();
      // Penalty for shooting ordinary props!
      player.health = Math.max(0, player.health - Cfg.DEFAULTS.missPenalty);
      if (isOnline) Net.sendShoot({ origin: { x: origin.x, y: origin.y, z: origin.z }, hitPos: { x: hitPos.x, y: hitPos.y, z: hitPos.z }, targetId: null });
      if (player.health <= 0) {
        player.alive = false;
        toast('Out of energy! Entering Spectator Mode.');
        if (!isOnline) checkSoloRoundEnd();
      }
    } else {
      spawnTracer(origin, hitPos, '#fbbf24');
      if (isOnline) Net.sendShoot({ origin: { x: origin.x, y: origin.y, z: origin.z }, hitPos: { x: hitPos.x, y: hitPos.y, z: hitPos.z }, targetId: null });
    }
  }

  function flashCrosshair() {
    const ch = $('crosshair');
    ch.classList.add('hit');
    setTimeout(() => ch.classList.remove('hit'), 160);
  }

  function checkSoloRoundEnd() {
    if (isOnline || match.phase === 'round_end') return;
    const hidersAlive = (player.team === 'hider' && player.alive ? 1 : 0) + bots.filter(b => b.state.team === 'hider' && b.state.alive).length;
    const seekersAlive = (player.team === 'seeker' && player.alive ? 1 : 0) + bots.filter(b => b.state.team === 'seeker' && b.state.alive).length;
    if (hidersAlive === 0) finishSoloRound('seeker');
    else if (seekersAlive === 0) finishSoloRound('hider');
  }

  function finishSoloRound(winner) {
    match.phase = 'round_end';
    match.winner = winner;
    match.scores[winner] += 1;
    if (winner === 'hider' && player.team === 'hider' && player.alive) match.myScore += 100;
    if (winner === player.team) Aud.victory(); else Aud.defeat();
    Aud.stopMusic();
    if (document.pointerLockElement) document.exitPointerLock();
    showRoundEndModal();
  }

  function showRoundEndModal() {
    $('endRoundLabel').textContent = `ROUND ${match.round} COMPLETE`;
    $('endWinnerTitle').textContent = match.winner === 'hider' ? '🛋️ Hiders Win!' : '🔫 Seekers Win!';
    const rows = [{ name: `${player.name} (You)`, team: player.team, score: match.myScore, alive: player.alive }];
    bots.forEach(b => rows.push({ name: b.state.name, team: b.state.team, score: b.state.score, alive: b.state.alive }));
    remotePlayers.forEach(r => rows.push({ name: r.name, team: r.team, score: r.score || 0, alive: r.alive }));
    rows.sort((a, b) => b.score - a.score);

    $('endScoreboard').innerHTML = rows.map(r => `
      <div class="player-row">
        <div class="player-meta">
          <strong>${r.name}</strong>
          <span class="badge badge-${r.team}">${r.team}</span>
        </div>
        <span style="font-family:'JetBrains Mono',monospace;font-size:0.84rem;color:${r.alive ? '#6ee7b7' : '#fda4af'};">${r.score} pts • ${r.alive ? 'ALIVE' : 'OUT'}</span>
      </div>
    `).join('');
    openModal('modalRoundEnd');
  }

  // ---- Update Loop ----
  function update(dt) {
    // VFX particles
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.life -= dt;
      if (p.life <= 0) { scene.remove(p.mesh); fxParticles.splice(i, 1); continue; }
      p.vy -= 12 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.05, p.life));
    }
    for (let i = tracerLines.length - 1; i >= 0; i--) {
      const t = tracerLines[i];
      t.life -= dt;
      if (t.life <= 0) { scene.remove(t.line); t.line.geometry.dispose(); tracerLines.splice(i, 1); }
    }
    for (let i = scanRings.length - 1; i >= 0; i--) {
      const s = scanRings[i];
      s.life -= dt;
      if (s.life <= 0) { scene.remove(s.ring); scanRings.splice(i, 1); continue; }
      const prog = 1 - s.life / s.maxLife;
      const sc = 1 + prog * 28;
      s.ring.scale.set(sc, sc, 1);
      s.ring.material.opacity = (1 - prog) * 0.78;
    }

    if (mode === 'menu' || mode === 'lobby') {
      // Smooth showcase camera orbit over the map
      menuAngle += dt * 0.14;
      const r = 20;
      camera.position.set(Math.cos(menuAngle) * r, 10.5 + Math.sin(menuAngle * 0.8) * 1.4, Math.sin(menuAngle) * r);
      camera.lookAt(0, 1.8, 0);
      player.root.visible = false;
      player.fpsWeapon.visible = false;
      return;
    }

    player.root.visible = player.alive;

    // Cooldowns & timers
    if (!paused) {
      player.cdTransform = Math.max(0, player.cdTransform - dt);
      player.cdTaunt = Math.max(0, player.cdTaunt - dt);
      player.cdDecoy = Math.max(0, player.cdDecoy - dt);
      player.cdScan = Math.max(0, player.cdScan - dt);
      player.cdShoot = Math.max(0, player.cdShoot - dt);

      if (player.reloading > 0) {
        player.reloading -= dt;
        if (player.reloading <= 0) {
          const take = Math.min(Cfg.DEFAULTS.maxAmmo - player.ammo, player.reserve);
          player.ammo += take;
          player.reserve -= take;
        }
      }

      if (!isOnline && match.phase !== 'round_end') {
        match.timeLeft -= dt;
        const sec = Math.ceil(match.timeLeft);
        if (sec <= 5 && sec > 0 && sec !== lastCountdownSec) {
          lastCountdownSec = sec;
          Aud.countdown(sec === 1);
        }
        if (match.timeLeft <= 0) {
          if (match.phase === 'prep') {
            match.phase = 'hunt';
            match.timeLeft = match.huntDuration;
            Aud.matchStart();
            Aud.startMusic('hunt');
            toast('🔥 HUNT BEGINS! Seekers are unleashed!');
          } else if (match.phase === 'hunt') {
            finishSoloRound('hider');
          }
        }
      }

      updatePlayerPhysics(dt);
      updateTargetPropHover(dt);

      if (!isOnline) {
        updateBots(dt);
      } else {
        updateRemotePlayers(dt);
        netSendAccum += dt;
        if (netSendAccum >= 0.066) { // ~15Hz smooth sync
          netSendAccum = 0;
          sendNetworkStateNow();
        }
      }
    }

    updateCamera();
    updateHUD();
  }

  function updatePlayerPhysics(dt) {
    const frozenSeeker = (player.team === 'seeker' && match.phase === 'prep');
    const canMove = player.alive && !frozenSeeker;

    let fwd = 0, strafe = 0;
    if (canMove && (!player.propLocked)) {
      if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
      if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) strafe += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) strafe -= 1;
      fwd += -joyVec.y;
      strafe += joyVec.x;
    }

    const crouch = keys['ControlLeft'] || keys['ControlRight'];
    player.crouching = (crouch && player.team !== 'hider') || (crouch && !player.propType);
    const joyMag = Math.hypot(joyVec.x, joyVec.y);
    const joySprint = joyMag > 0.82;
    const sprint = ((keys['ShiftLeft'] || keys['ShiftRight']) || joySprint) && !player.crouching && !player.propType;
    const baseSpd = player.propType ? 4.8 : (player.crouching ? Cfg.DEFAULTS.crouchSpeed : (sprint ? Cfg.DEFAULTS.runSpeed : Cfg.DEFAULTS.walkSpeed));

    const len = Math.hypot(fwd, strafe);
    let targetVx = 0, targetVz = 0;
    if (len > 0.01) {
      fwd /= Math.max(1, len);
      strafe /= Math.max(1, len);
      const sy = Math.sin(player.rotY), cy = Math.cos(player.rotY);
      targetVx = (-sy * fwd + cy * strafe) * baseSpd;
      targetVz = (-cy * fwd - sy * strafe) * baseSpd;
    }

    // Smooth acceleration/deceleration curve (no robotic instant snap!)
    const accel = len > 0.01 ? 14 : 11;
    const k = Math.min(1, dt * accel);
    player.vel.x += (targetVx - player.vel.x) * k;
    player.vel.z += (targetVz - player.vel.z) * k;
    if (Math.abs(player.vel.x) < 0.03) player.vel.x = 0;
    if (Math.abs(player.vel.z) < 0.03) player.vel.z = 0;

    player.pos.x += player.vel.x * dt;
    player.pos.z += player.vel.z * dt;
    resolveCollisions(player.pos, Cfg.DEFAULTS.playerRadius, player.propType ? 0.85 : Cfg.DEFAULTS.playerHeight);

    // Jump & gravity
    if (canMove && !player.propLocked && keys['Space'] && player.grounded) {
      player.vel.y = Cfg.DEFAULTS.jumpSpeed;
      player.grounded = false;
      Aud.jump();
    }
    player.vel.y -= Cfg.DEFAULTS.gravity * dt;
    player.pos.y += player.vel.y * dt;

    const floorY = Maps.getFloorHeight(mapData, player.pos.x, player.pos.z, player.pos.y);
    if (player.pos.y <= floorY) {
      player.pos.y = floorY;
      player.vel.y = 0;
      player.grounded = true;
    }

    player.speed = Math.hypot(player.vel.x, player.vel.z);
    if (player.grounded && player.speed > 1.2) {
      player.stepTimer -= dt;
      if (player.stepTimer <= 0) {
        player.stepTimer = sprint ? 0.28 : 0.42;
        if (!player.propType) Aud.footstep(sprint);
      }
    }

    // Apply transform to player visuals
    player.root.position.copy(player.pos);
    if (player.propType && player.propMesh) {
      player.root.rotation.y = player.propRotY;
      if (player.morphAnim > 0) {
        player.morphAnim = Math.max(0, player.morphAnim - dt * 3.8);
        const s = 1 + Math.sin(player.morphAnim * Math.PI) * 0.28;
        player.propMesh.scale.setScalar(s);
      } else {
        player.propMesh.scale.setScalar(1);
      }
    } else {
      player.root.rotation.y = player.rotY + Math.PI;
      player.charObj.updateAnimation(dt, player.speed, player.grounded, player.crouching);
    }
  }

  let hoverAccum = 0;
  function updateTargetPropHover(dt = 0.016) {
    if (player.team !== 'hider' || !player.alive || match.phase === 'round_end') {
      hoveredProp = null;
      $('targetPrompt').classList.remove('show');
      return;
    }
    hoverAccum += dt;
    if (hoverAccum < 0.08) return;
    hoverAccum = 0;
    raycaster.setFromCamera(centerNDC, camera);
    const hits = raycaster.intersectObjects(mapData.propMeshes, false);
    if (hits.length && hits[0].distance < 11.0) {
      const m = hits[0].object;
      hoveredProp = { propType: m.userData.propType, propVariant: m.userData.propVariant || 0 };
      const meta = Pr.getMeta(hoveredProp.propType);
      $('targetPrompt').textContent = isTouch ? `👆 Tap ${meta.icon} ${meta.name} to transform!` : `Click / [E] → ${meta.icon} ${meta.name}`;
      $('targetPrompt').classList.add('show');
    } else {
      hoveredProp = null;
      $('targetPrompt').classList.remove('show');
    }
  }

  // Direct tap/click ANY 3D object on screen to instantly transform into it!
  function tryTapTransformAt(clientX, clientY) {
    if (mode !== 'playing' || paused || !player.alive || !mapData) return false;
    const rect = $('gameCanvas').getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    if (player.team === 'hider') {
      const hits = raycaster.intersectObjects(mapData.propMeshes, false);
      if (hits.length && hits[0].distance < 16.0) {
        const m = hits[0].object;
        transformPlayer(m.userData.propType, m.userData.propVariant || 0);
        return true;
      }
      return false;
    }
    // Seeker tapping directly aims/fires toward center reticle
    triggerShoot();
    return true;
  }

  function updateBots(dt) {
    const hiders = [];
    const seekers = [];
    if (player.team === 'hider') hiders.push(player); else seekers.push(player);
    bots.forEach(b => (b.state.team === 'hider' ? hiders : seekers).push(b.state));

    bots.forEach(b => {
      if (!b.state.alive) { b.root.visible = false; return; }
      if (b.state.team === 'hider') {
        Bots.updateHiderBot(b.state, dt, {
          map: mapData,
          phase: match.phase,
          seekers,
          moveEntity: moveEntityBasic,
          onBotTransform: (st, pType, pVar) => {
            if (b.propMesh) b.root.remove(b.propMesh);
            b.charObj.root.visible = false;
            b.propMesh = Pr.create(pType, null, pVar);
            b.root.add(b.propMesh);
            b.propType = pType;
          },
          onBotTaunt: (st) => {
            if (st.pos.distanceTo(player.pos) < 18) Aud.whistle();
            spawnBurst(st.pos, '#fde68a', 6);
          }
        });
      } else {
        Bots.updateSeekerBot(b.state, dt, {
          map: mapData,
          phase: match.phase,
          hiders,
          moveEntity: moveEntityBasic,
          onBotShoot: (st, target, hit) => {
            const from = new THREE.Vector3(st.pos.x, st.pos.y + 1.35, st.pos.z);
            const to = new THREE.Vector3(
              target.pos.x + (hit ? 0 : (Math.random() - 0.5) * 1.4),
              target.pos.y + 0.7,
              target.pos.z + (hit ? 0 : (Math.random() - 0.5) * 1.4)
            );
            b.charObj.triggerShoot();
            spawnTracer(from, to, '#f59e0b');
            if (st.pos.distanceTo(player.pos) < 22) Aud.shoot();
            if (hit && target.alive) {
              target.alive = false;
              st.score += 150;
              spawnBurst(to, '#fb7185', 18);
              Aud.eliminate();
              if (target === player) {
                toast(`Eliminated by ${st.name}! Switching to Spectator.`);
              } else {
                toast(`${st.name} spotted ${target.name}!`);
              }
              checkSoloRoundEnd();
            }
          }
        });
      }

      b.root.position.copy(b.state.pos);
      if (b.propType && b.propMesh) {
        b.root.rotation.y = b.state.propRotY;
      } else {
        b.root.rotation.y = b.state.rotY;
        b.charObj.updateAnimation(dt, b.state.speed, b.state.grounded, b.state.crouching);
      }
    });
  }

  function updateRemotePlayers(dt) {
    remotePlayers.forEach(r => {
      r.root.position.lerp(r.targetPos, Math.min(1, dt * 12));
      r.root.visible = r.alive;
      if (r.propType && r.propMesh) {
        r.root.rotation.y = r.propRotY;
      } else {
        r.root.rotation.y = r.targetRotY + Math.PI;
        r.charObj.updateAnimation(dt, r.speed, r.grounded, r.crouching);
      }
    });
  }

  function updateCamera() {
    const isFPS = settings.cameraMode === 'fps' && !player.propType && player.alive;
    if (isFPS) {
      const eyeH = player.crouching ? Cfg.DEFAULTS.crouchEyeHeight : Cfg.DEFAULTS.eyeHeight;
      camera.position.set(player.pos.x, player.pos.y + eyeH, player.pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.rotY;
      camera.rotation.x = player.pitch;
      player.root.visible = false;
      player.fpsWeapon.visible = (player.team === 'seeker');
    } else if (player.alive) {
      player.fpsWeapon.visible = false;
      const dist = player.propType ? 4.0 : 3.75;
      const pivotH = player.propType ? 0.85 : 1.62;
      const shoulder = player.propType ? 0 : 0.48;
      const rightX = Math.cos(player.rotY) * shoulder;
      const rightZ = -Math.sin(player.rotY) * shoulder;
      const pivot = new THREE.Vector3(player.pos.x + rightX, player.pos.y + pivotH, player.pos.z + rightZ);
      const back = new THREE.Vector3(
        Math.sin(player.rotY) * Math.cos(player.pitch) * dist,
        -Math.sin(player.pitch) * dist + 0.25,
        Math.cos(player.rotY) * Math.cos(player.pitch) * dist
      );
      const camPos = pivot.clone().add(back);
      camPos.y = Math.max(0.35, camPos.y);
      camera.position.copy(camPos);
      camera.lookAt(pivot);
    } else {
      // Spectator smooth orbit
      player.fpsWeapon.visible = false;
      menuAngle += 0.008;
      camera.position.set(Math.cos(menuAngle) * 16, 8.5, Math.sin(menuAngle) * 16);
      camera.lookAt(0, 1.4, 0);
    }
  }

  function sendNetworkStateNow() {
    if (!isOnline || !Net.isConnected()) return;
    Net.sendState({
      x: Number(player.pos.x.toFixed(2)),
      y: Number(player.pos.y.toFixed(2)),
      z: Number(player.pos.z.toFixed(2)),
      rotY: Number(player.rotY.toFixed(2)),
      speed: Number(player.speed.toFixed(2)),
      crouching: player.crouching,
      grounded: player.grounded,
      propType: player.propType,
      propVariant: player.propVariant,
      propLocked: player.propLocked,
      propRotY: Number(player.propRotY.toFixed(2))
    });
  }

  // ---- HUD ----
  function updateHudAbilities() {
    const box = $('hudAbilities');
    if (player.team === 'hider') {
      box.innerHTML = `
        <button type="button" class="abil-btn" id="abProps"><span class="key">B</span><span>Props</span></button>
        <button type="button" class="abil-btn ${player.propLocked ? 'active' : ''}" id="abLock"><span class="key">F</span><span>${player.propLocked ? 'Unlock' : 'Lock'}</span></button>
        <button type="button" class="abil-btn" id="abRot"><span class="key">Q</span><span>Rotate</span></button>
        <button type="button" class="abil-btn" id="abTaunt"><span class="key">T</span><span>Taunt</span></button>
        <button type="button" class="abil-btn" id="abDecoy"><span class="key">G</span><span>Decoy</span></button>
        <button type="button" class="abil-btn" id="abHuman"><span class="key">R</span><span>Human</span></button>
      `;
      $('abProps').onclick = () => openPropPicker();
      $('abLock').onclick = () => triggerLock();
      $('abRot').onclick = () => triggerRotate();
      $('abTaunt').onclick = () => triggerTaunt();
      $('abDecoy').onclick = () => triggerDecoy();
      $('abHuman').onclick = () => transformPlayer(null);
    } else {
      box.innerHTML = `
        <button type="button" class="abil-btn" id="abReload"><span class="key">R</span><span>Reload</span></button>
        <button type="button" class="abil-btn" id="abScan"><span class="key">Q</span><span>Scanner</span></button>
        <button type="button" class="abil-btn" id="abCam"><span class="key">C</span><span>${settings.cameraMode.toUpperCase()}</span></button>
      `;
      $('abReload').onclick = () => triggerReload();
      $('abScan').onclick = () => triggerScan();
      $('abCam').onclick = () => toggleCamMode();
    }
    // Keep mobile touch button labels matched to active role
    const tAct = $('tBtnAction'), tLock = $('tBtnLock'), tTaunt = $('tBtnTaunt'), tMain = $('tBtnMain'), tTip = $('touchTip');
    if (player.team === 'hider') {
      if (tAct) tAct.innerHTML = '🔄<br>PROPS';
      if (tLock) tLock.innerHTML = player.propLocked ? '🔓<br>OPEN' : '🔒<br>LOCK';
      if (tTaunt) tTaunt.innerHTML = '🎵<br>TAUNT';
      if (tMain) tMain.innerHTML = '🧍<br>HUMAN';
      if (tTip) tTip.textContent = '👆 Tap any 3D object to transform!';
    } else {
      if (tAct) tAct.innerHTML = '📡<br>SCAN';
      if (tLock) tLock.innerHTML = '🔁<br>RELOAD';
      if (tTaunt) tTaunt.innerHTML = '🎥<br>CAM';
      if (tMain) tMain.innerHTML = '🔫<br>SHOOT';
      if (tTip) tTip.textContent = '👆 Drag to aim • Tap SHOOT to tag!';
    }
  }

  function updateHUD() {
    $('hudPhase').textContent = match.phase === 'prep' ? 'PREP' : (match.phase === 'hunt' ? 'HUNT' : 'ROUND END');
    $('hudTimer').textContent = formatTime(match.timeLeft);

    const hAlive = (player.team === 'hider' && player.alive ? 1 : 0) +
      bots.filter(b => b.state.team === 'hider' && b.state.alive).length +
      Array.from(remotePlayers.values()).filter(r => r.team === 'hider' && r.alive).length;
    const sAlive = (player.team === 'seeker' && player.alive ? 1 : 0) +
      bots.filter(b => b.state.team === 'seeker' && b.state.alive).length +
      Array.from(remotePlayers.values()).filter(r => r.team === 'seeker' && r.alive).length;

    $('hudHiders').textContent = hAlive;
    $('hudSeekers').textContent = sAlive;
    $('hudRoom').textContent = `${Maps.getRoomName(mapData, player.pos.x, player.pos.y, player.pos.z)} • ${Cfg.MAPS.find(m => m.id === currentMapId).short}`;

    $('hudRoleLabel').textContent = player.alive ? player.team.toUpperCase() : 'SPECTATING';
    if (player.team === 'seeker') {
      $('hudMainStat').textContent = player.reloading > 0 ? 'RELOAD…' : `${player.ammo}/${player.reserve}`;
      $('hudHpFill').style.width = `${player.health}%`;
    } else {
      const pName = player.propType ? Pr.getMeta(player.propType).name : 'Human';
      $('hudMainStat').textContent = pName;
      $('hudHpFill').style.width = player.alive ? '100%' : '0%';
    }

    const showBlind = (player.team === 'seeker' && match.phase === 'prep' && player.alive);
    $('prepOverlay').classList.toggle('active', showBlind);
    if (showBlind) $('prepNum').textContent = Math.max(0, Math.ceil(match.timeLeft));

    $('pointerHint').style.display = (pointerLocked || isTouch) ? 'none' : 'block';
    $('hudCamBtn').textContent = `🎥 ${settings.cameraMode.toUpperCase()}`;
  }

  function toggleCamMode() {
    settings.cameraMode = settings.cameraMode === 'tps' ? 'fps' : 'tps';
    Cfg.saveSettings(settings);
    updateHudAbilities();
  }

  // ---- Prop Picker UI ----
  function openPropPicker() {
    if (player.team !== 'hider' || !player.alive) return;
    const cats = ['All', ...new Set(Pr.CATALOG.map(c => c.cat))];
    $('propCats').innerHTML = cats.map(c => `<button type="button" class="btn btn-sm ${c === propFilterCat ? 'btn-teal' : ''}" data-cat="${c}">${c}</button>`).join('');
    $('propCats').querySelectorAll('button').forEach(btn => {
      btn.onclick = () => { propFilterCat = btn.dataset.cat; renderPropGrid(); openPropPicker(); };
    });
    renderPropGrid();
    openModal('modalProps');
  }

  function renderPropGrid() {
    const items = propFilterCat === 'All' ? Pr.CATALOG : Pr.CATALOG.filter(c => c.cat === propFilterCat);
    $('propGrid').innerHTML = items.map(it => `
      <button type="button" class="prop-item" data-prop="${it.id}">
        <span class="p-ico">${it.icon}</span>
        <span>${it.name}</span>
      </button>
    `).join('');
    $('propGrid').querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        closeModal('modalProps');
        transformPlayer(btn.dataset.prop, Math.floor(Math.random() * 4));
      };
    });
  }

  // ---- Networking Wiring ----
  function setupNetwork() {
    Net.setSpatialProviders({
      getMyPos: () => player.pos,
      getMyTeam: () => player.team,
      getPositions: () => {
        const map = {};
        remotePlayers.forEach((r, id) => { map[id] = r.targetPos; });
        return map;
      },
      getPeerTeams: () => {
        const map = {};
        remotePlayers.forEach((r, id) => { map[id] = r.team; });
        return map;
      }
    });

    Net.setCallbacks({
      status: ({ state, message }) => {
        const dot = $('serverDot');
        dot.classList.remove('online', 'busy');
        if (state === 'connected' || state === 'online_p2p') {
          dot.classList.add('online');
          $('serverLabel').textContent = message || 'Online Ready';
        } else if (state === 'connecting') {
          dot.classList.add('busy');
          $('serverLabel').textContent = message || 'Connecting…';
        } else {
          $('serverLabel').textContent = 'Solo Ready';
        }
        if (state === 'error') toast(message);
      },
      room_error: ({ message }) => toast(message, 3500),
      notice: ({ text }) => toast(text, 2800),
      voice_error: ({ message }) => toast(message, 3200),
      voice_local: ({ enabled, muted, speaking }) => {
        const label = !enabled ? '🎤 Mic Off' : (muted ? '🔇 Muted' : (speaking ? '🗣️ Speaking' : '🎤 Mic On'));
        $('hudMicBtn').textContent = label;
        $('hudMicBtn').classList.toggle('mic-on', enabled && !muted);
        $('hudMicBtn').classList.toggle('speaking', speaking && !muted);
        $('btnLobbyMic').textContent = label;
      },
      voice_speaking: ({ id, speaking }) => {
        const el = document.querySelector(`[data-pid="${id}"]`);
        if (el) el.classList.toggle('speak-ring', !!speaking);
      },
      room_state: (room) => {
        isOnline = true;
        match.phase = room.phase;
        match.round = room.round;
        match.timeLeft = room.timeLeft;
        match.winner = room.winner;
        if (room.settings.mapId !== currentMapId) loadMap(room.settings.mapId);
        renderLobby(room);
        syncRemoteEntities(room.players);

        const me = room.players.find(p => p.id === Net.getMyId());
        if (me) {
          player.team = me.team;
          player.alive = me.alive;
          match.myScore = me.score || 0;
        }
        if (room.phase === 'lobby' && mode !== 'lobby') setScreen('lobby');
        else if ((room.phase === 'prep' || room.phase === 'hunt') && mode !== 'playing') {
          setScreen('playing');
          resetLocalPlayerForRound();
          Aud.matchStart();
        }
      },
      match_event: ({ event, winner, room }) => {
        if (event === 'round_start') {
          closeModal('modalRoundEnd');
          resetLocalPlayerForRound();
          setScreen('playing');
          Aud.matchStart();
          Aud.startMusic('prep');
          toast(`Round ${room.round} — ${player.team.toUpperCase()}!`);
        } else if (event === 'hunt_start') {
          Aud.matchStart();
          Aud.startMusic('hunt');
          toast('🔥 HUNT BEGINS!');
        } else if (event === 'round_end') {
          match.winner = winner;
          if (winner === player.team) Aud.victory(); else Aud.defeat();
          showRoundEndModal();
        }
      },
      player_state: (st) => {
        const r = remotePlayers.get(st.id);
        if (!r) return;
        r.targetPos.set(st.x, st.y, st.z);
        r.targetRotY = st.rotY || 0;
        r.speed = st.speed || 0;
        r.crouching = !!st.crouching;
        r.grounded = st.grounded !== false;
        r.propRotY = st.propRotY || 0;
        if (r.propType !== (st.propType || null)) {
          applyPropVisual(r, st.propType || null, st.propVariant || 0, true);
        }
      },
      shoot_event: (ev) => {
        if (ev.origin && ev.hitPos) {
          spawnTracer(
            new THREE.Vector3(ev.origin.x, ev.origin.y, ev.origin.z),
            new THREE.Vector3(ev.hitPos.x, ev.hitPos.y, ev.hitPos.z),
            ev.eliminatedId ? '#38bdf8' : '#fbbf24'
          );
          if (ev.shooterId !== Net.getMyId()) Aud.shoot();
          if (ev.eliminatedId) {
            spawnBurst(ev.hitPos, '#2dd4bf', 20);
            Aud.eliminate();
          }
        }
      },
      taunt_event: (ev) => {
        if (ev.id !== Net.getMyId()) {
          Aud.whistle();
          spawnBurst({ x: ev.x, y: ev.y, z: ev.z }, '#f59e0b', 10);
        }
      }
    });
  }

  function syncRemoteEntities(players) {
    const myId = Net.getMyId();
    const aliveSet = new Set();
    players.forEach(p => {
      if (p.id === myId) return;
      aliveSet.add(p.id);
      let r = remotePlayers.get(p.id);
      if (!r || r.team !== p.team) {
        if (r) scene.remove(r.root);
        const root = new THREE.Group();
        const charObj = Chr.create({ colorCfg: Cfg.AVATAR_COLORS[p.avatarIdx % Cfg.AVATAR_COLORS.length], team: p.team, name: p.name });
        root.add(charObj.root);
        scene.add(root);
        r = {
          id: p.id, name: p.name, team: p.team, alive: p.alive, score: p.score || 0,
          root, charObj, propMesh: null, propType: null, propRotY: 0,
          targetPos: new THREE.Vector3(), targetRotY: 0, speed: 0, crouching: false, grounded: true
        };
        remotePlayers.set(p.id, r);
      }
      r.alive = p.alive;
      r.score = p.score || 0;
      r.charObj.setNameVisible(p.team === player.team);
    });
    remotePlayers.forEach((r, id) => {
      if (!aliveSet.has(id)) { scene.remove(r.root); remotePlayers.delete(id); }
    });
  }

  function renderLobby(room) {
    $('lobbyCode').textContent = room.code;
    const m = Cfg.MAPS.find(x => x.id === room.settings.mapId) || Cfg.MAPS[0];
    $('lobbyMapName').textContent = m.name;
    $('lobbyCount').textContent = room.players.length;
    $('lobbyMapSelect').value = room.settings.mapId;
    $('lobbyDuration').value = String(room.settings.huntTime);
    $('lobbyVoiceMode').value = room.settings.voiceMode || 'proximity';

    const amHost = room.hostId === Net.getMyId();
    ['lobbyMapSelect', 'lobbyDuration', 'lobbyVoiceMode', 'btnAutoBalance', 'btnStartMatch'].forEach(id => {
      $(id).disabled = !amHost;
    });

    $('lobbyPlayers').innerHTML = room.players.map(p => {
      const av = Cfg.AVATAR_COLORS[p.avatarIdx % Cfg.AVATAR_COLORS.length];
      return `
        <div class="player-row">
          <div class="player-meta">
            <div class="p-avatar ${p.speaking ? 'speak-ring' : ''}" data-pid="${p.id}" style="background:${av.primary};">${p.name.charAt(0).toUpperCase()}</div>
            <div>
              <strong>${p.name}${p.id === room.hostId ? ' 👑' : ''}</strong>
              <div style="font-size:0.68rem;color:var(--muted);">${p.connected ? 'Connected' : 'Reconnecting…'}</div>
            </div>
          </div>
          <div class="row">
            <span class="badge badge-${p.team}">${p.team}</span>
            ${p.ready ? '<span class="badge badge-ready">READY</span>' : ''}
          </div>
        </div>
      `;
    }).join('');
    const noteEl = $('lobbyNote');
    if (noteEl) {
      if (room.autoStartLeft !== null && room.autoStartLeft !== undefined) {
        noteEl.textContent = `🔥 2+ Players Matched! Game auto-starts in ${room.autoStartLeft}s…`;
        noteEl.style.color = '#fde68a';
      } else if (room.isPublic && room.players.length < 2) {
        noteEl.textContent = 'Waiting for 1 more online player… match auto-starts instantly when 2 join!';
        noteEl.style.color = '#5eead4';
      } else {
        noteEl.textContent = 'Share the room code or invite link so friends can join from any phone or PC.';
        noteEl.style.color = '';
      }
    }
  }

  function ensureOnlineConnected(afterFn) {
    const url = Cfg.getServerUrl();
    if (!url) {
      // Zero-server PeerJS P2P online mode works immediately on GitHub Pages!
      Net.connect('', afterFn);
      return;
    }
    if (Net.isConnected() && Net.getTransport() === 'ws') afterFn();
    else Net.connect(url, afterFn);
  }

  // ---- Input Binding ----
  function bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      keys[e.code] = true;
      if (e.code === 'KeyV' && settings.pushToTalk) Net.setPttHeld(true);

      if (mode !== 'playing') return;
      if (e.code === 'Escape') {
        if ($('modalProps').classList.contains('active')) closeModal('modalProps');
        else { paused = !paused; paused ? openModal('modalPause') : closeModal('modalPause'); }
      }
      if (e.code === 'KeyE' && player.team === 'hider' && hoveredProp) transformPlayer(hoveredProp.propType, hoveredProp.propVariant);
      if ((e.code === 'KeyB' || e.code === 'Tab') && player.team === 'hider') { e.preventDefault(); openPropPicker(); }
      if (e.code === 'KeyF' && player.team === 'hider') triggerLock();
      if (e.code === 'KeyQ') triggerRotate();
      if (e.code === 'KeyT') triggerTaunt();
      if (e.code === 'KeyG') triggerDecoy();
      if (e.code === 'KeyR') triggerReload();
      if (e.code === 'KeyC') toggleCamMode();
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
      if (e.code === 'KeyV') Net.setPttHeld(false);
    });

    const canvas = $('gameCanvas');
    let downPos = { x: 0, y: 0, t: 0 };
    canvas.addEventListener('mousedown', (e) => {
      Aud.ensure();
      if (mode !== 'playing' || paused) return;
      downPos = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (e.button === 0 && pointerLocked) {
        if (player.team === 'hider' && hoveredProp) transformPlayer(hoveredProp.propType, hoveredProp.propVariant);
        else triggerShoot();
      } else {
        draggingCam = true;
        lastPointer = { x: e.clientX, y: e.clientY };
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (draggingCam && mode === 'playing' && !paused) {
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        const dur = performance.now() - downPos.t;
        if (dist < 10 && dur < 320 && e.target === canvas) {
          // Short click directly on ANY 3D item -> instant transform (Hider) or shoot (Seeker)!
          if (player.team === 'hider') {
            const hit = tryTapTransformAt(e.clientX, e.clientY);
            if (!hit && !isTouch && !pointerLocked && canvas.requestPointerLock) {
              try { canvas.requestPointerLock(); } catch (_) {}
            }
          } else {
            triggerShoot();
          }
        }
      }
      draggingCam = false;
    });

    document.addEventListener('pointerlockchange', () => {
      pointerLocked = (document.pointerLockElement === canvas);
    });

    window.addEventListener('mousemove', (e) => {
      if (mode !== 'playing' || paused) return;
      const sens = 0.0024 * (settings.sensitivity || 1);
      if (pointerLocked) {
        player.rotY -= e.movementX * sens;
        player.pitch = Math.max(-1.15, Math.min(1.05, player.pitch - e.movementY * sens));
      } else if (draggingCam) {
        player.rotY -= (e.clientX - lastPointer.x) * sens * 1.4;
        player.pitch = Math.max(-1.15, Math.min(1.05, player.pitch - (e.clientY - lastPointer.y) * sens * 1.4));
        lastPointer = { x: e.clientX, y: e.clientY };
      }
    });

    // Mobile Touch Joystick & Camera Drag + Tap-to-Transform ANY 3D Item!
    const joyBase = $('joyBase'), joyKnob = $('joyKnob');
    joyBase.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      updateJoy(t);
    }, { passive: true });
    joyBase.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) if (t.identifier === joyTouchId) updateJoy(t);
    }, { passive: true });
    const resetJoy = () => {
      joyTouchId = null; joyVec.x = 0; joyVec.y = 0;
      joyKnob.style.transform = 'translate(0,0)';
      joyBase.classList.remove('sprinting');
    };
    joyBase.addEventListener('touchend', resetJoy);
    joyBase.addEventListener('touchcancel', resetJoy);

    function updateJoy(t) {
      const rect = joyBase.getBoundingClientRect();
      const dx = t.clientX - (rect.left + rect.width / 2);
      const dy = t.clientY - (rect.top + rect.height / 2);
      const maxR = rect.width * 0.42;
      const d = Math.hypot(dx, dy);
      const cl = Math.min(maxR, d);
      const ang = Math.atan2(dy, dx);
      joyKnob.style.transform = `translate(${Math.cos(ang) * cl}px, ${Math.sin(ang) * cl}px)`;
      joyVec.x = (Math.cos(ang) * cl) / maxR;
      joyVec.y = (Math.sin(ang) * cl) / maxR;
      joyBase.classList.toggle('sprinting', Math.hypot(joyVec.x, joyVec.y) > 0.82);
    }

    let touchStartPos = { x: 0, y: 0, t: 0 };
    canvas.addEventListener('touchstart', (e) => {
      Aud.ensure();
      const t = e.changedTouches[0];
      camTouchId = t.identifier;
      lastPointer = { x: t.clientX, y: t.clientY };
      touchStartPos = { x: t.clientX, y: t.clientY, t: performance.now() };
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === camTouchId) {
          const sens = 0.0052 * (settings.sensitivity || 1);
          player.rotY -= (t.clientX - lastPointer.x) * sens;
          player.pitch = Math.max(-1.1, Math.min(1.0, player.pitch - (t.clientY - lastPointer.y) * sens));
          lastPointer = { x: t.clientX, y: t.clientY };
        }
      }
    }, { passive: true });
    canvas.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === camTouchId) {
          const dist = Math.hypot(t.clientX - touchStartPos.x, t.clientY - touchStartPos.y);
          const dur = performance.now() - touchStartPos.t;
          if (dist < 14 && dur < 320 && mode === 'playing' && !paused) {
            tryTapTransformAt(t.clientX, t.clientY);
          }
          camTouchId = null;
        }
      }
    });

    $('tBtnJump').addEventListener('touchstart', (e) => { e.preventDefault(); keys['Space'] = true; });
    $('tBtnJump').addEventListener('touchend', () => { keys['Space'] = false; });
    $('tBtnJump').addEventListener('mousedown', () => { keys['Space'] = true; });
    $('tBtnJump').addEventListener('mouseup', () => { keys['Space'] = false; });
    $('tBtnAction').addEventListener('click', () => player.team === 'hider' ? openPropPicker() : triggerScan());
    $('tBtnLock').addEventListener('click', () => player.team === 'hider' ? triggerLock() : triggerReload());
    $('tBtnTaunt').addEventListener('click', () => player.team === 'hider' ? triggerTaunt() : toggleCamMode());
    $('tBtnMain').addEventListener('click', () => player.team === 'hider' ? transformPlayer(null) : triggerShoot());
    $('hudTouchBtn').addEventListener('click', () => {
      const showing = document.body.classList.contains('show-touch');
      settings.touchControls = showing ? 'off' : 'on';
      Cfg.saveSettings(settings);
      syncTouchUI();
    });

    // Close modals
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.onclick = () => closeModal(btn.dataset.close);
    });

    // Menu buttons
    $('btnSoloOpen').onclick = () => { Aud.ensure(); openModal('modalSolo'); };
    $('btnStartSolo').onclick = () => startSolo(selectedSoloMap, $('soloRole').value, parseInt($('soloBotCount').value, 10), parseInt($('soloDuration').value, 10));
    $('btnCreateRoom').onclick = () => {
      Aud.ensure();
      ensureOnlineConnected(() => Net.createRoom({ name: settings.name, avatarIdx: settings.avatarIdx }, currentMapId, false));
    };
    $('btnJoinOpen').onclick = () => { Aud.ensure(); openModal('modalJoin'); };
    $('btnJoinConfirm').onclick = () => {
      const code = $('joinCodeInput').value.trim().toUpperCase();
      if (code.length < 4) { toast('Enter a valid room code.'); return; }
      closeModal('modalJoin');
      ensureOnlineConnected(() => Net.joinRoom(code, { name: settings.name, avatarIdx: settings.avatarIdx }));
    };
    $('btnQuickMatch').onclick = () => {
      Aud.ensure();
      ensureOnlineConnected(() => Net.quickMatch({ name: settings.name, avatarIdx: settings.avatarIdx, mapId: currentMapId }));
    };

    $('btnSettingsOpen').onclick = () => { syncSettingsUI(); openModal('modalSettings'); };
    $('btnServerPill').onclick = () => { syncSettingsUI(); openModal('modalSettings'); };
    $('btnHowOpen').onclick = () => openModal('modalHow');
    $('btnAboutOpen').onclick = () => openModal('modalAbout');
    $('btnPauseSettings').onclick = () => { closeModal('modalPause'); syncSettingsUI(); openModal('modalSettings'); };

    $('btnSaveSettings').onclick = () => { saveSettingsFromUI(); closeModal('modalSettings'); toast('Settings saved!'); };
    $('btnConnectServer').onclick = () => {
      const url = Cfg.setServerUrl($('setServerUrl').value);
      saveSettingsFromUI();
      if (url) Net.connect(url); else Net.disconnect();
    };

    // Lobby buttons
    $('btnLeaveRoom').onclick = () => { Net.leaveRoom(); isOnline = false; clearRemotePlayers(); setScreen('menu'); };
    $('btnCopyInvite').onclick = () => {
      const srv = Cfg.getServerUrl();
      const link = `${location.origin}${location.pathname}?room=${Net.getRoomCode()}${srv ? `&server=${encodeURIComponent(srv)}` : ''}`;
      navigator.clipboard?.writeText(link).then(() => toast('🔗 Invite link copied! Share with friends!')).catch(() => toast(`Room code: ${Net.getRoomCode()}`));
    };
    let myReady = false;
    $('btnReadyToggle').onclick = () => { myReady = !myReady; Net.setReady(myReady); $('btnReadyToggle').textContent = myReady ? '⏳ Unready' : '✅ Ready'; };
    $('btnTeamHider').onclick = () => Net.setTeam('hider');
    $('btnTeamSeeker').onclick = () => Net.setTeam('seeker');
    $('btnAutoBalance').onclick = () => Net.autoBalance();
    $('btnStartMatch').onclick = () => Net.startMatch();
    $('lobbyMapSelect').onchange = () => Net.updateSettings({ mapId: $('lobbyMapSelect').value });
    $('lobbyDuration').onchange = () => Net.updateSettings({ huntTime: parseInt($('lobbyDuration').value, 10) });
    $('lobbyVoiceMode').onchange = () => {
      const vm = $('lobbyVoiceMode').value;
      Net.setVoiceMode(vm);
      Net.updateSettings({ voiceMode: vm });
    };
    $('btnLobbyMic').onclick = () => Net.toggleMute();

    // HUD buttons
    $('hudMicBtn').onclick = () => Net.toggleMute();
    $('hudCamBtn').onclick = () => toggleCamMode();
    $('hudPauseBtn').onclick = () => { paused = true; openModal('modalPause'); };
    $('btnResume').onclick = () => { paused = false; closeModal('modalPause'); };
    $('btnQuitToMenu').onclick = () => {
      paused = false;
      closeModal('modalPause');
      if (isOnline) Net.leaveRoom();
      isOnline = false;
      clearBots(); clearRemotePlayers(); clearDecoys();
      setScreen('menu');
    };
    $('btnNextRound').onclick = () => {
      closeModal('modalRoundEnd');
      if (isOnline) { Net.rematch(); return; }
      match.round += 1;
      player.team = player.team === 'hider' ? 'seeker' : 'hider'; // Swap teams!
      startSoloRound();
    };
    $('btnEndMenu').onclick = () => {
      closeModal('modalRoundEnd');
      if (isOnline) Net.leaveRoom();
      isOnline = false;
      clearBots(); clearRemotePlayers(); clearDecoys();
      setScreen('menu');
    };
  }

  function populateSelectors() {
    // Menu preview strip
    $('menuMapStrip').innerHTML = Cfg.MAPS.map(m => `
      <button type="button" class="map-chip ${m.id === currentMapId ? 'active' : ''}" data-map="${m.id}">${m.short}</button>
    `).join('');
    $('menuMapStrip').querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        Aud.uiClick();
        loadMap(btn.dataset.map);
        selectedSoloMap = btn.dataset.map;
        $('soloMapCards').querySelectorAll('.map-card').forEach(x => x.classList.toggle('active', x.dataset.smap === selectedSoloMap));
      };
    });

    // Solo map cards
    $('soloMapCards').innerHTML = Cfg.MAPS.map(m => `
      <div class="map-card ${m.id === selectedSoloMap ? 'active' : ''}" data-smap="${m.id}" style="background:${m.bg};">
        <small>${m.badge} • ${m.size}</small>
        <strong>${m.short}</strong>
      </div>
    `).join('');
    $('soloMapCards').querySelectorAll('.map-card').forEach(el => {
      el.onclick = () => {
        Aud.uiClick();
        selectedSoloMap = el.dataset.smap;
        $('soloMapCards').querySelectorAll('.map-card').forEach(x => x.classList.toggle('active', x.dataset.smap === selectedSoloMap));
      };
    });

    // Lobby map select
    $('lobbyMapSelect').innerHTML = Cfg.MAPS.map(m => `<option value="${m.id}">${m.name}</option>`).join('');

    // Avatar color dots
    $('avatarDots').innerHTML = Cfg.AVATAR_COLORS.map((c, idx) => `
      <button type="button" class="av-dot ${idx === settings.avatarIdx ? 'active' : ''}" data-av="${idx}" style="background:${c.primary};" title="${c.name}"></button>
    `).join('');
    $('avatarDots').querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        settings.avatarIdx = parseInt(btn.dataset.av, 10);
        $('avatarDots').querySelectorAll('button').forEach(x => x.classList.toggle('active', parseInt(x.dataset.av, 10) === settings.avatarIdx));
      };
    });
  }

  function syncSettingsUI() {
    $('setPlayerName').value = settings.name || 'Player';
    $('setGraphics').value = settings.graphics || 'medium';
    $('setSens').value = settings.sensitivity || 1;
    $('lblSens').textContent = Number(settings.sensitivity || 1).toFixed(1);
    $('setCamMode').value = settings.cameraMode || 'tps';
    $('setMusic').value = settings.musicVol;
    $('lblMusic').textContent = `${Math.round(settings.musicVol * 100)}%`;
    $('setSfx').value = settings.sfxVol;
    $('lblSfx').textContent = `${Math.round(settings.sfxVol * 100)}%`;
    $('setVoice').value = settings.voiceVol;
    $('lblVoice').textContent = `${Math.round(settings.voiceVol * 100)}%`;
    $('setMuteAll').checked = !!settings.muteAll;
    $('setPTT').checked = !!settings.pushToTalk;
    $('setServerUrl').value = Cfg.getServerUrl();

    $('setSens').oninput = () => $('lblSens').textContent = Number($('setSens').value).toFixed(1);
    $('setMusic').oninput = () => $('lblMusic').textContent = `${Math.round($('setMusic').value * 100)}%`;
    $('setSfx').oninput = () => $('lblSfx').textContent = `${Math.round($('setSfx').value * 100)}%`;
    $('setVoice').oninput = () => $('lblVoice').textContent = `${Math.round($('setVoice').value * 100)}%`;
  }

  function saveSettingsFromUI() {
    settings.name = ($('setPlayerName').value || 'Player').trim().slice(0, 16) || 'Player';
    settings.graphics = $('setGraphics').value;
    settings.sensitivity = parseFloat($('setSens').value) || 1;
    settings.cameraMode = $('setCamMode').value;
    settings.musicVol = parseFloat($('setMusic').value);
    settings.sfxVol = parseFloat($('setSfx').value);
    settings.voiceVol = parseFloat($('setVoice').value);
    settings.muteAll = $('setMuteAll').checked;
    settings.pushToTalk = $('setPTT').checked;
    Cfg.saveSettings(settings);
    player.name = settings.name;
    Aud.setPreferences(settings);
    Net.setVoiceVolume(settings.voiceVol);
    Net.setPushToTalk(settings.pushToTalk);
    applyGraphicsSettings();
  }

  // ---- Main Animation Loop ----
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    update(dt);
    renderer.render(scene, camera);

    fpsFrames++;
    fpsTimer += dt;
    if (fpsTimer >= 0.8) {
      $('fpsBadge').textContent = `${Math.round(fpsFrames / fpsTimer)} FPS • ${settings.graphics.toUpperCase()}`;
      fpsFrames = 0; fpsTimer = 0;
    }
  }

  // ---- Boot ----
  function boot() {
    Aud.setPreferences(settings);
    initEngine();
    populateSelectors();
    bindEvents();
    setupNetwork();
    loadMap('house');
    setScreen('menu');

    // Auto-ready online transport (Custom WebSocket if set, otherwise built-in PeerJS zero-server!)
    const srv = Cfg.getServerUrl();
    Net.connect(srv, () => {
      if (Cfg.INITIAL_ROOM) {
        $('joinCodeInput').value = Cfg.INITIAL_ROOM;
        Net.joinRoom(Cfg.INITIAL_ROOM, { name: settings.name, avatarIdx: settings.avatarIdx });
      }
    });
    syncTouchUI();
    window.addEventListener('resize', syncTouchUI);

    setTimeout(() => $('loadingScreen').classList.add('hidden'), 420);
    animate();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
