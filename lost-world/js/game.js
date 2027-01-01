/* ==========================================================================
   LOST WORLD — Main Game Engine, Day/Night, Weather, Save & Unlocked Powers
   ========================================================================== */

(() => {
  'use strict';

  const T = window.LostTerrain;
  const Builder = window.LostWorldBuilder;
  const Dinos = window.LostDinosaurs;
  const PlayerMod = window.LostPlayer;
  const AudioFX = window.LostAudio;

  const SAVE_KEY = 'lost_world_save_v1';

  const DEFAULT_SAVE = {
    x: 0,
    z: 36,
    camYaw: Math.PI,
    timeOfDay: 0.34, // Warm crisp morning sunlight!
    weather: 'clear',
    quality: 'medium',
    audioOn: true,
    autoCycle: true,
    discovered: [],
    hasSave: false
  };

  function loadSave() {
    try {
      const r = localStorage.getItem(SAVE_KEY);
      if (!r) return { ...DEFAULT_SAVE };
      return { ...DEFAULT_SAVE, ...JSON.parse(r), discovered: JSON.parse(r).discovered || [] };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  }

  function writeSave(obj) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(obj));
    } catch { /* ignore */ }
  }

  let save = loadSave();
  let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'caught' | 'note' | 'powers' | 'settings' | 'about'
  let timeOfDay = save.timeOfDay; // 0..1 (0=midnight, 0.25=sunrise, 0.5=noon, 0.75=sunset)
  let weather = save.weather;
  let health = 3;
  let hitCooldown = 0;
  let thunderTimer = 7;
  let lightningFlash = 0;
  let activeNote = null;
  let activeInteract = null;
  let animTime = 0;
  let saveTimer = 0;

  // Input state
  const input = {
    forward: false, backward: false, left: false, right: false,
    run: false, crouch: false, jumpPressed: false,
    joyX: 0, joyY: 0
  };

  // Three.js objects
  let scene, camera, renderer, hemiLight, sunLight, skyMat, moonMesh, sunMesh, starsPoints;
  let rainPoints, world, dinos, player, clock;
  let skyClouds = [];

  const $ = (id) => document.getElementById(id);

  function showToast(icon, title, sub = '') {
    const box = $('toastBox');
    const el = document.createElement('div');
    el.className = 'lw-toast';
    el.innerHTML = `<span class="lw-toast-icon">${icon}</span><div><strong>${title}</strong>${sub ? `<small>${sub}</small>` : ''}</div>`;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    setTimeout(() => {
      el.classList.remove('is-in');
      setTimeout(() => el.remove(), 380);
    }, 3400);
  }

  function showScreen(name) {
    ['menu', 'hud', 'pause', 'powers', 'settings', 'about', 'note', 'caught'].forEach((k) => {
      const el = $('screen-' + k);
      if (el) el.classList.toggle('is-active', k === name);
    });
    const tc = $('touchControls');
    if (tc) tc.classList.toggle('is-active', name === 'hud');
  }

  function buildScene() {
    const canvas = $('worldCanvas');
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xb6d8dc, 0.0032);

    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 720);
    renderer = new THREE.WebGLRenderer({ canvas, antialias: save.quality !== 'low', powerPreference: 'high-performance' });
    renderer.setPixelRatio(save.quality === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : (save.quality === 'low' ? 0.9 : Math.min(window.devicePixelRatio || 1, 1.4)));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = save.quality !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    // Dynamic Prehistoric Sky Dome
    skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x4b8ec4) },
        horizonColor: { value: new THREE.Color(0xe5e0c8) }
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        varying vec3 vPos;
        void main() {
          float h = clamp(normalize(vPos).y, 0.0, 1.0);
          vec3 c = mix(horizonColor, topColor, pow(h, 0.65));
          gl_FragColor = vec4(c, 1.0);
        }
      `
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(620, 28, 18), skyMat));

    // Sun & Moon orbs + Night Stars
    sunMesh = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    moonMesh = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 12), new THREE.MeshBasicMaterial({ color: 0xdce8ff }));
    scene.add(sunMesh, moonMesh);

    const stGeo = new THREE.BufferGeometry();
    const stPos = new Float32Array(360 * 3);
    for (let i = 0; i < 360; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(0.15 + Math.random() * 0.85);
      stPos[i * 3] = Math.sin(ph) * Math.cos(th) * 520;
      stPos[i * 3 + 1] = Math.cos(ph) * 520;
      stPos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * 520;
    }
    stGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3));
    starsPoints = new THREE.Points(stGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, transparent: true, opacity: 0 }));
    scene.add(starsPoints);

    // Moving Soft Clouds across the Prehistoric Sky
    const cMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, depthWrite: false });
    for (let i = 0; i < 18; i++) {
      const cg = new THREE.Group();
      for (let b = 0; b < 4; b++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(14 + Math.random() * 10, 8, 6), cMat);
        p.scale.set(1.4, 0.45, 1.0);
        p.position.set((b - 1.5) * 14, Math.random() * 4, (Math.random() - 0.5) * 12);
        cg.add(p);
      }
      cg.position.set((Math.random() - 0.5) * 620, 125 + Math.random() * 55, (Math.random() - 0.5) * 620);
      cg.userData = { speed: 4 + Math.random() * 5 };
      scene.add(cg);
      skyClouds.push(cg);
    }

    // Lighting
    hemiLight = new THREE.HemisphereLight(0xd9f0ff, 0x3b4d2b, 0.95);
    scene.add(hemiLight);
    sunLight = new THREE.DirectionalLight(0xfff1cc, 1.45);
    sunLight.castShadow = save.quality !== 'low';
    sunLight.shadow.mapSize.set(save.quality === 'high' ? 2048 : 1024, save.quality === 'high' ? 2048 : 1024);
    const d = 80;
    sunLight.shadow.camera.left = -d; sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d; sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.camera.near = 5; sunLight.shadow.camera.far = 360;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Rain Particles
    const rCount = 900;
    const rPos = new Float32Array(rCount * 3);
    for (let i = 0; i < rCount; i++) {
      rPos[i * 3] = (Math.random() - 0.5) * 80;
      rPos[i * 3 + 1] = Math.random() * 38;
      rPos[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    rainPoints = new THREE.Points(rGeo, new THREE.PointsMaterial({ color: 0xc2e6f5, size: 0.35, transparent: true, opacity: 0.0 }));
    scene.add(rainPoints);

    // Build Massive 3D Prehistoric World, Dinosaurs & Player
    world = Builder.buildWorld(scene, save.quality);
    dinos = Dinos.spawnPopulation(scene);
    player = PlayerMod.createExplorer(scene);
    if (save.hasSave) {
      player.state.x = save.x;
      player.state.z = save.z;
      player.state.y = Math.max(T.WATER_LEVEL, T.getHeight(save.x, save.z));
      player.state.camYaw = save.camYaw || Math.PI;
    }

    clock = new THREE.Clock();
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  function updateSkyAndWeather(dt) {
    if (save.autoCycle && mode === 'playing') {
      timeOfDay = (timeOfDay + dt * 0.0022) % 1;
    }
    const angle = (timeOfDay - 0.25) * Math.PI * 2;
    const sunElev = Math.sin(angle);
    const sx = Math.cos(angle) * 340;
    const sy = sunElev * 300;
    const sz = -140;

    sunMesh.position.set(sx + player.state.x * 0.5, sy, sz + player.state.z * 0.5);
    moonMesh.position.set(-sx + player.state.x * 0.5, -sy, -sz + player.state.z * 0.5);
    const isNight = sunElev < -0.05;
    const nightFactor = Math.max(0, Math.min(1, (-sunElev + 0.1) * 1.8));
    const sunsetFactor = Math.max(0, 1 - Math.abs(sunElev - 0.08) * 5.2);

    // Sky colors
    const topCol = new THREE.Color(0x4b8ec4);
    const horCol = new THREE.Color(0xdce8dc);
    if (sunsetFactor > 0.05) {
      topCol.lerp(new THREE.Color(0x3a3260), sunsetFactor * 0.65);
      horCol.lerp(new THREE.Color(0xf29f6d), sunsetFactor * 0.85);
    }
    if (nightFactor > 0.05) {
      topCol.lerp(new THREE.Color(0x091026), nightFactor);
      horCol.lerp(new THREE.Color(0x182542), nightFactor);
    }
    if (weather === 'rain' || weather === 'storm') {
      topCol.lerp(new THREE.Color(0x2a343b), 0.6);
      horCol.lerp(new THREE.Color(0x4d5b61), 0.65);
    }
    if (lightningFlash > 0) {
      horCol.lerp(new THREE.Color(0xeef6ff), lightningFlash);
      topCol.lerp(new THREE.Color(0xc8dcf5), lightningFlash * 0.8);
      lightningFlash = Math.max(0, lightningFlash - dt * 3.8);
    }

    skyMat.uniforms.topColor.value.copy(topCol);
    skyMat.uniforms.horizonColor.value.copy(horCol);
    scene.fog.color.copy(horCol);
    starsPoints.material.opacity = nightFactor * (weather === 'storm' ? 0.1 : 0.88);

    // Fog density scales by biome & weather!
    const biomeId = T.getBiomeInfo(player.state.x, player.state.z).id;
    let fogD = 0.0029;
    if (biomeId === 'swamp') fogD = 0.0072;
    if (weather === 'fog') fogD = 0.0082;
    if (weather === 'rain') fogD = 0.0052;
    if (weather === 'storm') fogD = 0.0068;
    scene.fog.density += (fogD - scene.fog.density) * Math.min(1, dt * 1.6);

    // Sun / Moon Light follows player for crisp local shadows
    sunLight.position.set(player.state.x + (isNight ? -45 : 55), player.state.y + 85, player.state.z + (isNight ? -35 : 42));
    sunLight.target.position.set(player.state.x, player.state.y, player.state.z);
    sunLight.intensity = isNight ? 0.35 : (weather === 'storm' ? 0.65 : 1.38);
    sunLight.color.setHex(isNight ? 0x99b8ff : (sunsetFactor > 0.35 ? 0xffb37a : 0xfff3d1));
    hemiLight.intensity = isNight ? 0.32 : (weather === 'storm' ? 0.55 : 0.92);

    // Clouds drift
    skyClouds.forEach((c) => {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 340) c.position.x = -340;
    });

    // Rain fall
    const isRain = weather === 'rain' || weather === 'storm';
    rainPoints.material.opacity += ((isRain ? 0.65 : 0) - rainPoints.material.opacity) * Math.min(1, dt * 4);
    if (isRain) {
      const arr = rainPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= dt * 36;
        if (arr[i + 1] < 0) {
          arr[i] = player.state.x + (Math.random() - 0.5) * 76;
          arr[i + 1] = player.state.y + 32;
          arr[i + 2] = player.state.z + (Math.random() - 0.5) * 76;
        }
      }
      rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Thunderstorm Lightning
    if (weather === 'storm' && mode === 'playing') {
      thunderTimer -= dt;
      if (thunderTimer <= 0) {
        lightningFlash = 0.85;
        AudioFX.playThunder();
        thunderTimer = 8 + Math.random() * 12;
      }
    }

    return nightFactor;
  }

  function updateHUD() {
    const b = T.getBiomeInfo(player.state.x, player.state.z);
    $('hudBiome').textContent = `${b.icon} ${b.name}`;

    // Compass heading letter
    const deg = (((-player.state.camYaw * 180) / Math.PI) % 360 + 360) % 360;
    const dirs = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'];
    const dir = dirs[Math.round(deg / 45) % 8];
    $('hudCompass').textContent = dir;

    $('hudStaminaFill').style.width = `${Math.round(player.state.stamina)}%`;
    $('hudHealth').textContent = '❤️'.repeat(health) + '🖤'.repeat(Math.max(0, 3 - health));
    $('hudWeather').textContent =
      weather === 'clear' ? '☀️ Clear' :
      weather === 'fog' ? '🌫️ Fog' :
      weather === 'rain' ? '🌧️ Rain' : '⛈️ Storm';
    $('hudTime').textContent =
      timeOfDay > 0.2 && timeOfDay < 0.36 ? 'Sunrise' :
      timeOfDay >= 0.36 && timeOfDay < 0.68 ? 'Day' :
      timeOfDay >= 0.68 && timeOfDay < 0.82 ? 'Sunset' : 'Night';

    // Check biome & landmark discovery
    if (!save.discovered.includes(b.id)) {
      save.discovered.push(b.id);
      AudioFX.playDiscovery();
      showToast(b.icon, `Discovered: ${b.name}`, 'A new prehistoric region awaits.');
      persist();
    }

    // Check nearby interactables (camp logs, waterfall grotto, dino nests)
    activeInteract = null;
    for (let i = 0; i < world.interactables.length; i++) {
      const it = world.interactables[i];
      if (Math.hypot(player.state.x - it.x, player.state.z - it.z) < it.radius) {
        activeInteract = it;
        break;
      }
    }
    const prompt = $('interactPrompt');
    const tInt = $('touchInteract');
    if (prompt) prompt.classList.toggle('is-visible', !!activeInteract);
    if (prompt && activeInteract) prompt.textContent = `[E] Inspect ${activeInteract.title.split('—')[0].trim()}`;
    if (tInt) tInt.classList.toggle('is-visible', !!activeInteract);
  }

  function persist() {
    save.x = player.state.x;
    save.z = player.state.z;
    save.camYaw = player.state.camYaw;
    save.timeOfDay = timeOfDay;
    save.weather = weather;
    save.hasSave = true;
    writeSave(save);
  }

  function handlePlayerHit(dinoName) {
    if (hitCooldown > 0 || mode !== 'playing') return;
    hitCooldown = 2.2;
    health--;
    showToast('🦖', `Struck by ${dinoName}!`, health > 0 ? 'Crouch or run behind trees to escape!' : '');
    if (health <= 0) {
      mode = 'caught';
      if (document.pointerLockElement) document.exitPointerLock();
      $('caughtBy').textContent = `A wild ${dinoName} caught you!`;
      showScreen('caught');
    }
    updateHUD();
  }

  function respawnSafe() {
    health = 3;
    hitCooldown = 2.5;
    player.state.x = 0;
    player.state.z = 36;
    player.state.y = T.getHeight(0, 36);
    player.state.camYaw = Math.PI;
    mode = 'playing';
    showScreen('hud');
    showToast('🏞️', 'Respawned at Emerald Lake Overlook');
  }

  function populatePowersAndTravel() {
    const grid = $('landmarksList');
    if (!grid) return;
    grid.innerHTML = T.LANDMARKS.map((lm) => `
      <button type="button" class="chip-btn" data-lm="${lm.id}">${lm.icon} ${lm.name}</button>
    `).join('');
    grid.querySelectorAll('[data-lm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lm = T.LANDMARKS.find((l) => l.id === btn.dataset.lm);
        if (!lm) return;
        AudioFX.playClick();
        player.state.x = lm.x;
        player.state.z = lm.z;
        player.state.y = Math.max(T.WATER_LEVEL + 0.2, T.getHeight(lm.x, lm.z));
        mode = 'playing';
        showScreen('hud');
        showToast(lm.icon, `Arrived: ${lm.name}`, lm.desc);
        persist();
      });
    });

    // Sync power toggles (all unlocked from the very start!)
    const syncBtn = (id, on) => {
      const el = $(id);
      if (el) el.classList.toggle('is-on', on);
    };
    syncBtn('pwrSprint', player.state.sprintBoost);
    syncBtn('pwrStealth', player.state.stealthActive);
    syncBtn('pwrGlider', player.state.gliderOn);
    syncBtn('pwrLantern', player.state.lanternOn);
    syncBtn('pwrPhoto', player.state.photoZoom);
  }

  function bindEvents() {
    // Main Menu
    $('btnNewGame').addEventListener('click', () => {
      AudioFX.unlock(); AudioFX.playClick();
      health = 3;
      player.state.x = 0; player.state.z = 36;
      player.state.y = T.getHeight(0, 36);
      player.state.camYaw = Math.PI;
      mode = 'playing';
      showScreen('hud');
      showToast('🌿', 'Welcome to Lost World', 'Explore freely — all abilities unlocked.');
    });

    const contBtn = $('btnContinue');
    if (save.hasSave) {
      contBtn.disabled = false;
    } else {
      contBtn.textContent = 'Continue (No Save)';
      contBtn.disabled = true;
    }
    contBtn.addEventListener('click', () => {
      AudioFX.unlock(); AudioFX.playClick();
      health = 3;
      mode = 'playing';
      showScreen('hud');
    });

    $('btnMenuSettings').addEventListener('click', () => { AudioFX.unlock(); AudioFX.playClick(); showScreen('settings'); });
    $('btnAbout').addEventListener('click', () => { AudioFX.unlock(); AudioFX.playClick(); showScreen('about'); });
    $('aboutBackBtn').addEventListener('click', () => { AudioFX.playClick(); showScreen('menu'); });

    // HUD / Pause / Powers / Settings
    $('hudPauseBtn').addEventListener('click', () => {
      AudioFX.playClick();
      if (document.pointerLockElement) document.exitPointerLock();
      mode = 'paused';
      showScreen('pause');
    });
    $('hudPowersBtn').addEventListener('click', () => {
      AudioFX.playClick();
      if (document.pointerLockElement) document.exitPointerLock();
      populatePowersAndTravel();
      mode = 'powers';
      showScreen('powers');
    });
    $('pauseResumeBtn').addEventListener('click', () => { AudioFX.playClick(); mode = 'playing'; showScreen('hud'); });
    $('pausePowersBtn').addEventListener('click', () => { AudioFX.playClick(); populatePowersAndTravel(); mode = 'powers'; showScreen('powers'); });
    $('pauseSettingsBtn').addEventListener('click', () => { AudioFX.playClick(); mode = 'settings'; showScreen('settings'); });
    $('pauseSaveBtn').addEventListener('click', () => { AudioFX.playClick(); persist(); showToast('💾', 'Progress Saved!'); $('btnContinue').disabled = false; $('btnContinue').textContent = 'Continue'; });
    $('pauseMenuBtn').addEventListener('click', () => { AudioFX.playClick(); persist(); mode = 'menu'; showScreen('menu'); });
    $('powersBackBtn').addEventListener('click', () => { AudioFX.playClick(); mode = 'playing'; showScreen('hud'); });
    $('settingsBackBtn').addEventListener('click', () => {
      AudioFX.playClick();
      const target = save.hasSave && mode === 'settings' ? 'menu' : 'pause';
      mode = target;
      showScreen(target);
    });
    $('noteCloseBtn').addEventListener('click', () => { AudioFX.playClick(); mode = 'playing'; showScreen('hud'); });
    $('respawnBtn').addEventListener('click', respawnSafe);

    // Optional Unlocked Power Toggles
    const wirePower = (id, key, label) => {
      $(id).addEventListener('click', () => {
        AudioFX.playClick();
        player.state[key] = !player.state[key];
        $(id).classList.toggle('is-on', player.state[key]);
        showToast('✨', `${label}: ${player.state[key] ? 'ON' : 'OFF'}`);
      });
    };
    wirePower('pwrSprint', 'sprintBoost', 'Turbo Sprint');
    wirePower('pwrStealth', 'stealthActive', 'Stealth Camo');
    wirePower('pwrGlider', 'gliderOn', 'Leaf Glider');
    wirePower('pwrLantern', 'lanternOn', 'Camp Lantern');
    wirePower('pwrPhoto', 'photoZoom', 'Wide Camera');

    // Time & Weather Buttons
    document.querySelectorAll('[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        timeOfDay = parseFloat(btn.dataset.time);
        persist();
      });
    });
    document.querySelectorAll('[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        weather = btn.dataset.weather;
        persist();
      });
    });

    // Settings
    $('toggleAudio').checked = save.audioOn;
    AudioFX.setEnabled(save.audioOn);
    $('toggleAudio').addEventListener('change', () => {
      save.audioOn = $('toggleAudio').checked;
      AudioFX.setEnabled(save.audioOn);
      persist();
    });
    $('toggleDayCycle').checked = save.autoCycle;
    $('toggleDayCycle').addEventListener('change', () => {
      save.autoCycle = $('toggleDayCycle').checked;
      persist();
    });
    $('selectQuality').value = save.quality;
    $('selectQuality').addEventListener('change', () => {
      save.quality = $('selectQuality').value;
      persist();
      showToast('⚙️', 'Quality saved', 'Reload page to apply mesh density changes.');
    });

    // Keyboard Controls
    const interactAction = () => {
      if (mode !== 'playing' || !activeInteract) return;
      AudioFX.playDiscovery();
      $('noteTitle').textContent = activeInteract.title;
      $('noteText').textContent = activeInteract.text;
      mode = 'note';
      showScreen('note');
    };

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && mode === 'playing') e.preventDefault();
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') input.forward = true;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') input.backward = true;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') input.left = true;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') input.right = true;
      if (e.key === 'Shift') input.run = true;
      if (e.key === 'Control' || e.key === 'c' || e.key === 'C') input.crouch = true;
      if (e.code === 'Space' && mode === 'playing') input.jumpPressed = true;
      if ((e.key === 'e' || e.key === 'E') && mode === 'playing') interactAction();
      if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && (mode === 'playing' || mode === 'paused' || mode === 'powers' || mode === 'note')) {
        if (mode === 'playing') { mode = 'paused'; showScreen('pause'); }
        else { mode = 'playing'; showScreen('hud'); }
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') input.forward = false;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') input.backward = false;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') input.left = false;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') input.right = false;
      if (e.key === 'Shift') input.run = false;
      if (e.key === 'Control' || e.key === 'c' || e.key === 'C') input.crouch = false;
    });

    // Camera Look (Mouse drag on desktop + Touch drag on mobile!)
    const canvas = $('worldCanvas');
    let looking = false;
    let lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      if (mode !== 'playing') return;
      looking = true; lastX = e.clientX; lastY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!looking || mode !== 'playing') return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      player.state.camYaw -= dx * 0.0055;
      player.state.camPitch = Math.max(-0.25, Math.min(0.85, player.state.camPitch + dy * 0.004));
    });
    window.addEventListener('pointerup', () => { looking = false; });

    // Mobile Virtual Joystick
    const joyZone = $('joyZone');
    const joyKnob = $('joyKnob');
    let joyActive = false, joyCX = 0, joyCY = 0;
    joyZone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      joyActive = true;
      const r = joyZone.getBoundingClientRect();
      joyCX = r.left + r.width / 2;
      joyCY = r.top + r.height / 2;
    });
    window.addEventListener('pointermove', (e) => {
      if (!joyActive) return;
      const maxR = 38;
      let dx = e.clientX - joyCX;
      let dy = e.clientY - joyCY;
      const d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      input.joyX = dx / maxR;
      input.joyY = dy / maxR;
    });
    const endJoy = () => {
      joyActive = false;
      joyKnob.style.transform = 'translate(0px, 0px)';
      input.joyX = 0; input.joyY = 0;
    };
    window.addEventListener('pointerup', endJoy);
    window.addEventListener('pointercancel', endJoy);

    // Mobile Action Buttons
    const holdBtn = (id, key) => {
      const el = $(id);
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); input[key] = true; el.classList.add('pressed'); });
      const off = () => { input[key] = false; el.classList.remove('pressed'); };
      el.addEventListener('pointerup', off);
      el.addEventListener('pointerleave', off);
      el.addEventListener('pointercancel', off);
    };
    holdBtn('touchRun', 'run');
    holdBtn('touchCrouch', 'crouch');
    $('touchJump').addEventListener('pointerdown', (e) => { e.preventDefault(); input.jumpPressed = true; });
    $('touchInteract').addEventListener('pointerdown', (e) => { e.preventDefault(); interactAction(); });
  }

  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    animTime += dt;
    if (hitCooldown > 0) hitCooldown -= dt;

    const nightFactor = updateSkyAndWeather(dt);
    world.updateEnvironmentFX(dt, animTime, nightFactor);

    if (mode === 'playing') {
      player.update(dt, input, world.colliders, camera, AudioFX, nightFactor);
      Dinos.updateDinosaurs(dinos, dt, animTime, player.state, world.colliders, AudioFX, handlePlayerHit, (msg) => {
        showToast('⚠️', msg);
      });
      AudioFX.updateAmbience(player.state.x, player.state.z, weather);
      updateHUD();

      saveTimer += dt;
      if (saveTimer > 8) {
        saveTimer = 0;
        persist();
      }
    } else if (mode === 'menu') {
      // Sweeping scenic flyover across Emerald Lake, Waterfalls, Brachiosaurus & Volcano!
      const cx = Math.sin(animTime * 0.14) * 46;
      const cz = 54 + Math.cos(animTime * 0.11) * 16;
      camera.position.set(cx, 24 + Math.sin(animTime * 0.2) * 3, cz);
      camera.lookAt(0, 6, -65);
      Dinos.updateDinosaurs(dinos, dt, animTime, { x: 9999, y: 0, z: 9999, yaw: 0, crouching: true, stealthActive: true }, world.colliders, AudioFX, () => {}, () => {});
    }

    renderer.render(scene, camera);
  }

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      buildScene();
      bindEvents();
      populatePowersAndTravel();
      showScreen('menu');
      const loader = $('loadingScreen');
      if (loader) {
        loader.classList.add('is-hidden');
        setTimeout(() => loader.remove(), 500);
      }
      loop();
    }, 80);
  });
})();
