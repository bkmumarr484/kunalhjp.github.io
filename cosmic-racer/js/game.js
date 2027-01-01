/* ==========================================================================
   COSMIC RACER — Complete Real-Time 3D Three.js Space Racing Engine
   ========================================================================== */

(() => {
  'use strict';

  const Data = window.CosmicData;
  const AudioFX = window.CosmicAudio;
  const Ships = window.CosmicShips;

  // Game Constants
  const TRACK_HALF_W = 6.8;
  const LANE_X = [-4.6, -2.3, 0, 2.3, 4.6];
  const SHIP_Z = 0;
  const SPAWN_Z = -135;
  const DESPAWN_Z = 22;
  const TRACK_LEN = 220;

  // State
  let save = Data.loadSave();
  let mode = 'menu'; // 'menu' | 'garage' | 'galaxies' | 'playing' | 'paused' | 'gameover'
  let previewShipId = save.selectedShip;
  let previewGalaxyId = save.selectedGalaxy;

  // Run State
  let score = 0;
  let distance = 0;
  let runCrystals = 0;
  let lives = 3;
  let boostEnergy = 100;
  let boostTimer = 0;
  let shieldTimer = 0;
  let magnetTimer = 0;
  let slowMoTimer = 0;
  let invulnTimer = 0;
  let shakeTimer = 0;
  let combo = 0;
  let maxCombo = 0;
  let comboTimer = 0;
  let runTime = 0;
  let runBoosts = 0;
  let currentSpeed = 32;
  let shipX = 0;
  let shipVX = 0;
  let spawnTimer = 0.6;
  let gateTimer = 0.9;
  let pickupRowTimer = 0.35;

  // Input
  const input = { left: false, right: false };

  // Three.js Objects
  let scene, camera, renderer, hemiLight, dirLight, rimLight, skyMat;
  let trackGroup, trackGridTex, sideRails = [];
  let shipObj = null;
  let planets = [];
  let clouds = [];
  let critters = [];
  let starField = null;
  let warpLines = null;
  let obstacles = [];
  let collectibles = [];
  let gates = [];
  let particles = [];
  let clock = null;
  let animTime = 0;

  // UI Refs (cached after DOM ready)
  const ui = {};

  function $(id) { return document.getElementById(id); }

  function getShipConfig(id) {
    return Data.SHIPS.find((s) => s.id === id) || Data.SHIPS[0];
  }

  function getGalaxyConfig(id) {
    return Data.GALAXIES.find((g) => g.id === id) || Data.GALAXIES[0];
  }

  /* --------------------------------------------------------------------------
     Procedural Track Texture (Glowing futuristic pastel lanes + chevrons)
     -------------------------------------------------------------------------- */
  function makeTrackTexture(galaxy) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    const baseHex = '#' + galaxy.trackBase.toString(16).padStart(6, '0');
    const laneHex = '#' + galaxy.trackLane.toString(16).padStart(6, '0');
    const edgeHex = '#' + galaxy.trackEdge.toString(16).padStart(6, '0');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle sheen gradient across track width
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, edgeHex + '55');
    grad.addColorStop(0.12, '#ffffff0c');
    grad.addColorStop(0.5, '#ffffff18');
    grad.addColorStop(0.88, '#ffffff0c');
    grad.addColorStop(1, edgeHex + '55');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Horizontal pulse grid lines
    ctx.strokeStyle = laneHex + '36';
    ctx.lineWidth = 4;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Lane dividers
    ctx.strokeStyle = laneHex + '88';
    ctx.lineWidth = 4;
    ctx.setLineDash([28, 36]);
    [102, 204, 308, 410].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Cute glowing center chevrons pointing forward
    ctx.strokeStyle = edgeHex + 'aa';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let y = 96; y < 512; y += 256) {
      ctx.beginPath();
      ctx.moveTo(196, y + 36);
      ctx.lineTo(256, y - 16);
      ctx.lineTo(316, y + 36);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 10);
    return tex;
  }

  /* --------------------------------------------------------------------------
     Scene Initialization
     -------------------------------------------------------------------------- */
  function initThree() {
    const canvas = $('gameCanvas');
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 450);
    camera.position.set(0, 4.8, 9.8);
    camera.lookAt(0, 0.8, -14);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // Dreamy Sky Dome Gradient Shader
    const skyGeo = new THREE.SphereGeometry(280, 28, 20);
    skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x2b1654) },
        bottomColor: { value: new THREE.Color(0x6c2d7c) }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y * 0.5 + 0.5;
          vec3 col = mix(bottomColor, topColor, smoothstep(0.28, 0.92, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Soft Pastel Lighting
    hemiLight = new THREE.HemisphereLight(0xffc8f0, 0x4f2378, 1.15);
    scene.add(hemiLight);

    dirLight = new THREE.DirectionalLight(0xffe7fa, 1.35);
    dirLight.position.set(16, 28, 22);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 90;
    const d = 16;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    rimLight = new THREE.PointLight(0x68f4ff, 1.5, 45);
    rimLight.position.set(-8, 5, 6);
    scene.add(rimLight);

    // Track Surface
    trackGroup = new THREE.Group();
    const g = getGalaxyConfig(save.selectedGalaxy);
    trackGridTex = makeTrackTexture(g);
    const trackGeo = new THREE.PlaneGeometry(TRACK_HALF_W * 2 + 2.2, TRACK_LEN);
    const trackMat = new THREE.MeshStandardMaterial({
      map: trackGridTex,
      roughness: 0.35,
      metalness: 0.25
    });
    const trackMesh = new THREE.Mesh(trackGeo, trackMat);
    trackMesh.rotation.x = -Math.PI / 2;
    trackMesh.position.set(0, -1.25, -TRACK_LEN / 2 + 28);
    trackMesh.receiveShadow = true;
    trackGroup.add(trackMesh);

    // Glowing Side Rails
    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.52, TRACK_LEN),
        new THREE.MeshStandardMaterial({
          color: g.trackEdge,
          emissive: g.trackEdge,
          emissiveIntensity: 0.72,
          roughness: 0.2
        })
      );
      rail.position.set(side * (TRACK_HALF_W + 1.05), -0.95, -TRACK_LEN / 2 + 28);
      trackGroup.add(rail);
      sideRails.push(rail);
    });
    scene.add(trackGroup);

    // Warp Boost Streaks
    const warpGeo = new THREE.BufferGeometry();
    const warpCount = 90;
    const warpPos = new Float32Array(warpCount * 6);
    for (let i = 0; i < warpCount; i++) {
      const x = (Math.random() - 0.5) * 32;
      const y = (Math.random() - 0.15) * 14;
      const z = -Math.random() * 140;
      warpPos[i * 6] = x;
      warpPos[i * 6 + 1] = y;
      warpPos[i * 6 + 2] = z;
      warpPos[i * 6 + 3] = x;
      warpPos[i * 6 + 4] = y;
      warpPos[i * 6 + 5] = z + 5.5;
    }
    warpGeo.setAttribute('position', new THREE.BufferAttribute(warpPos, 3));
    warpLines = new THREE.LineSegments(
      warpGeo,
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0 })
    );
    scene.add(warpLines);

    // Build initial galaxy scenery & player ship
    applyGalaxyEnvironment(g);
    swapShip(save.selectedShip);

    clock = new THREE.Clock();
    window.addEventListener('resize', onResize);
  }

  function clearScenery() {
    planets.forEach((p) => scene.remove(p));
    clouds.forEach((c) => scene.remove(c));
    critters.forEach((cr) => scene.remove(cr));
    if (starField) scene.remove(starField);
    planets = [];
    clouds = [];
    critters = [];
    starField = null;
  }

  function createCuteCritter(color) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 18, 14),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.3,
        emissive: color,
        emissiveIntensity: 0.18
      })
    );
    g.add(body);
    // Cute round ears/horns
    [-0.5, 0.5].forEach((ox) => {
      const ear = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.65, 10),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
      );
      ear.position.set(ox, 0.85, 0);
      ear.rotation.z = ox < 0 ? 0.35 : -0.35;
      g.add(ear);
    });
    // Smiling glossy eyes facing camera
    [-0.28, 0.28].forEach((ox) => {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0x1a1030 })
      );
      eye.position.set(ox, 0.14, 0.82);
      g.add(eye);
      const shine = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      shine.position.set(ox + 0.04, 0.19, 0.93);
      g.add(shine);
    });
    // Rosy cheeks
    [-0.48, 0.48].forEach((ox) => {
      const cheek = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xff80c0, transparent: true, opacity: 0.72 })
      );
      cheek.scale.set(1.3, 0.7, 0.4);
      cheek.position.set(ox, -0.04, 0.82);
      g.add(cheek);
    });
    return g;
  }

  function applyGalaxyEnvironment(g) {
    clearScenery();

    scene.fog = new THREE.FogExp2(g.fogColor, g.fogDensity);
    skyMat.uniforms.topColor.value.setHex(g.bgTop);
    skyMat.uniforms.bottomColor.value.setHex(g.bgBottom);
    hemiLight.color.setHex(g.hemiSky);
    hemiLight.groundColor.setHex(g.hemiGround);
    dirLight.color.setHex(g.dirColor);
    rimLight.color.setHex(g.accentLight);

    // Refresh track texture & rails
    if (trackGridTex) trackGridTex.dispose();
    trackGridTex = makeTrackTexture(g);
    const trackMesh = trackGroup.children[0];
    trackMesh.material.map = trackGridTex;
    trackMesh.material.needsUpdate = true;
    sideRails.forEach((r) => {
      r.material.color.setHex(g.trackEdge);
      r.material.emissive.setHex(g.trackEdge);
    });

    // Dreamy 3D Starfield
    const sCount = 520;
    const sPos = new Float32Array(sCount * 3);
    const sCol = new Float32Array(sCount * 3);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 240;
      sPos[i * 3 + 1] = -8 + Math.random() * 90;
      sPos[i * 3 + 2] = -Math.random() * 240 + 35;
      tmpCol.setHex(g.starTint[i % g.starTint.length]);
      sCol[i * 3] = tmpCol.r;
      sCol[i * 3 + 1] = tmpCol.g;
      sCol[i * 3 + 2] = tmpCol.b;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    starField = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ size: 1.1, vertexColors: true, transparent: true, opacity: 0.92 })
    );
    scene.add(starField);

    // Giant Floating Cartoon Planets in background
    for (let i = 0; i < 8; i++) {
      const col = g.planetColors[i % g.planetColors.length];
      const rad = 5 + Math.random() * 8.5;
      const pGroup = new THREE.Group();
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 28, 22),
        new THREE.MeshStandardMaterial({
          color: col,
          roughness: 0.45,
          metalness: 0.1,
          emissive: col,
          emissiveIntensity: 0.16
        })
      );
      pGroup.add(sphere);

      if (i % 2 === 0) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(rad * 1.48, rad * 0.16, 10, 42),
          new THREE.MeshStandardMaterial({
            color: g.planetColors[(i + 1) % g.planetColors.length],
            roughness: 0.35,
            transparent: true,
            opacity: 0.8
          })
        );
        ring.rotation.x = Math.PI * 0.42;
        ring.rotation.y = (Math.random() - 0.5) * 0.45;
        pGroup.add(ring);
      }

      const side = i % 2 === 0 ? -1 : 1;
      pGroup.position.set(
        side * (24 + Math.random() * 44),
        6 + Math.random() * 28,
        -45 - Math.random() * 140
      );
      pGroup.userData = { rotSpeed: 0.12 + Math.random() * 0.18, baseY: pGroup.position.y, phase: Math.random() * 6.28 };
      scene.add(pGroup);
      planets.push(pGroup);
    }

    // Puffy Pastel Nebula Cloud Clusters flanking the track
    for (let i = 0; i < 16; i++) {
      const cg = new THREE.Group();
      const cCol = g.cloudColors[i % g.cloudColors.length];
      const cMat = new THREE.MeshStandardMaterial({
        color: cCol,
        emissive: cCol,
        emissiveIntensity: 0.25,
        roughness: 0.8,
        transparent: true,
        opacity: 0.68
      });
      for (let b = 0; b < 4; b++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 + Math.random() * 1.8, 12, 10), cMat);
        puff.position.set((b - 1.5) * 2.1, Math.random() * 1.1, (Math.random() - 0.5) * 1.8);
        cg.add(puff);
      }
      const side = i % 2 === 0 ? -1 : 1;
      cg.position.set(side * (16 + Math.random() * 24), -3 + Math.random() * 14, -i * 12);
      cg.userData = { speed: 12 + Math.random() * 10 };
      scene.add(cg);
      clouds.push(cg);
    }

    // Cute Animated Space Star-Buddies cheering from the sidelines!
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const cr = createCuteCritter(g.planetColors[i % g.planetColors.length]);
      cr.position.set(side * (TRACK_HALF_W + 3.4 + Math.random() * 2.0), 1.5, -18 - i * 24);
      cr.lookAt(0, 1.5, 6);
      cr.userData = { phase: i * 1.3, baseY: 1.5 + Math.random() * 1.6 };
      scene.add(cr);
      critters.push(cr);
    }
  }

  function swapShip(shipId) {
    if (shipObj) scene.remove(shipObj.group);
    const cfg = getShipConfig(shipId);
    shipObj = Ships.buildShip(cfg);
    shipObj.group.position.set(shipX, 0.35, SHIP_Z);
    scene.add(shipObj.group);
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  /* --------------------------------------------------------------------------
     Spawners: Obstacles, Collectibles, Power-ups & Star-Gates
     -------------------------------------------------------------------------- */
  function spawnStarGate() {
    const g = getGalaxyConfig(save.selectedGalaxy);
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(TRACK_HALF_W + 2.2, 0.24, 12, 42, Math.PI),
      new THREE.MeshStandardMaterial({
        color: g.gateColor,
        emissive: g.gateColor,
        emissiveIntensity: 0.72,
        roughness: 0.15
      })
    );
    arch.position.set(0, -1.25, SPAWN_Z);
    scene.add(arch);
    gates.push(arch);
  }

  function makeObstacleMesh(type) {
    const g = getGalaxyConfig(save.selectedGalaxy);
    if (type === 'asteroid') {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.18, 0),
        new THREE.MeshStandardMaterial({ color: 0x8b6e9c, roughness: 0.75, metalness: 0.12 })
      );
      m.scale.set(1.05, 0.92, 1.0);
      m.castShadow = true;
      return { mesh: m, radius: 1.08, halfW: 1.05 };
    }
    if (type === 'meteor') {
      const grp = new THREE.Group();
      const rock = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.96, 1),
        new THREE.MeshStandardMaterial({ color: 0xff6e5e, emissive: 0xff3b30, emissiveIntensity: 0.45, roughness: 0.45 })
      );
      grp.add(rock);
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(1.18, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.28 })
      );
      grp.add(glow);
      return { mesh: grp, radius: 0.96, halfW: 0.96 };
    }
    if (type === 'barrier') {
      const grp = new THREE.Group();
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 1.15, 0.65),
        new THREE.MeshStandardMaterial({
          color: 0xff4f9a,
          emissive: 0xff2b78,
          emissiveIntensity: 0.75,
          roughness: 0.18,
          transparent: true,
          opacity: 0.9
        })
      );
      grp.add(bar);
      [-1.95, 1.95].forEach((ox) => {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.28, 1.75, 10),
          new THREE.MeshStandardMaterial({ color: g.trackEdge, emissive: g.trackEdge, emissiveIntensity: 0.4 })
        );
        post.position.x = ox;
        grp.add(post);
      });
      return { mesh: grp, radius: 1.1, halfW: 1.85 };
    }
    // Cute spiky floating hazard mine
    const grp = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.9, 1),
      new THREE.MeshStandardMaterial({ color: 0x3b2266, emissive: 0xb14dff, emissiveIntensity: 0.5, roughness: 0.25 })
    );
    grp.add(core);
    for (let i = 0; i < 6; i++) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.65, 8),
        new THREE.MeshStandardMaterial({ color: 0xff62b5, emissive: 0xff3b94, emissiveIntensity: 0.6 })
      );
      const dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]][i];
      spike.position.set(dirs[0]*1.05, dirs[1]*1.05, dirs[2]*1.05);
      spike.lookAt(dirs[0]*3, dirs[1]*3, dirs[2]*3);
      spike.rotateX(Math.PI / 2);
      grp.add(spike);
    }
    return { mesh: grp, radius: 1.02, halfW: 1.02 };
  }

  function spawnObstacleWave() {
    const beginner = runTime < 20;
    const difficulty = Math.min(1, runTime / 95);
    const count = beginner ? 1 : (Math.random() < 0.28 + difficulty * 0.42 ? 2 : 1);

    // Shuffle lane indices & guarantee at least 2 open lanes so wave is always fair!
    const avail = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
    const chosen = avail.slice(0, count);

    chosen.forEach((laneIdx) => {
      let type = 'asteroid';
      const r = Math.random();
      if (!beginner) {
        if (r > 0.78) type = 'barrier';
        else if (r > 0.56) type = 'meteor';
        else if (r > 0.42 && runTime > 28) type = 'mine';
      } else if (r > 0.75) {
        type = 'mine';
      }

      const obj = makeObstacleMesh(type);
      const x = LANE_X[laneIdx];
      obj.mesh.position.set(x, 0.35, SPAWN_Z);
      scene.add(obj.mesh);
      obstacles.push({
        type,
        mesh: obj.mesh,
        radius: obj.radius,
        halfW: obj.halfW,
        vx: type === 'meteor' ? (Math.random() < 0.5 ? -3.4 : 3.4) : 0,
        rotX: (Math.random() - 0.5) * 2.2,
        rotY: (Math.random() - 0.5) * 2.4,
        hit: false
      });
    });
  }

  function makeCollectibleMesh(kind) {
    if (kind === 'star') {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.62, 0),
        new THREE.MeshStandardMaterial({ color: 0xffe047, emissive: 0xffb700, emissiveIntensity: 0.75, roughness: 0.14, metalness: 0.6 })
      );
      m.scale.set(1.0, 1.0, 0.55);
      return m;
    }
    if (kind === 'crystal') {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.56, 0),
        new THREE.MeshStandardMaterial({ color: 0x62f5ff, emissive: 0x1bdcff, emissiveIntensity: 0.75, roughness: 0.1, metalness: 0.55 })
      );
      m.scale.set(0.75, 1.25, 0.75);
      return m;
    }
    if (kind === 'gem') {
      const grp = new THREE.Group();
      const gem = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.74, 0),
        new THREE.MeshStandardMaterial({ color: 0xff70d9, emissive: 0xff3cb8, emissiveIntensity: 0.9, roughness: 0.08, metalness: 0.65 })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.07, 8, 22),
        new THREE.MeshBasicMaterial({ color: 0xfff08a })
      );
      grp.add(gem, ring);
      return grp;
    }
    if (kind === 'shield') {
      const grp = new THREE.Group();
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.66, 18, 14),
        new THREE.MeshStandardMaterial({ color: 0x7ef6ff, emissive: 0x26d8ff, emissiveIntensity: 0.75, transparent: true, opacity: 0.78 })
      );
      const w = new THREE.Mesh(
        new THREE.TorusGeometry(0.84, 0.07, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      grp.add(b, w);
      return grp;
    }
    if (kind === 'magnet') {
      const grp = new THREE.Group();
      const t = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.18, 12, 22, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xff62b5, emissive: 0xff3b94, emissiveIntensity: 0.75, roughness: 0.2 })
      );
      t.rotation.z = Math.PI;
      grp.add(t);
      return grp;
    }
    // Slow-Mo orb
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.65, 0),
      new THREE.MeshStandardMaterial({ color: 0xb18cff, emissive: 0x8f5cff, emissiveIntensity: 0.9, roughness: 0.1 })
    );
    return m;
  }

  function spawnCollectibleLine() {
    const laneIdx = Math.floor(Math.random() * 5);
    const x = LANE_X[laneIdx];
    const r = Math.random();

    // Occasional Power-up
    if (runTime > 6 && r > 0.84) {
      const pr = Math.random();
      const pKind = pr < 0.4 ? 'shield' : (pr < 0.76 ? 'magnet' : 'slowmo');
      const m = makeCollectibleMesh(pKind);
      m.position.set(x, 0.45, SPAWN_Z - 6);
      scene.add(m);
      collectibles.push({ kind: pKind, mesh: m, baseY: 0.45, phase: Math.random() * 6 });
      return;
    }

    // Occasional Rare Cosmic Gem
    if (r < 0.14) {
      const m = makeCollectibleMesh('gem');
      m.position.set(x, 0.6, SPAWN_Z - 6);
      scene.add(m);
      collectibles.push({ kind: 'gem', mesh: m, baseY: 0.6, phase: Math.random() * 6 });
      return;
    }

    // Cute row of 3–4 stars or crystals!
    const kind = Math.random() < 0.55 ? 'star' : 'crystal';
    const count = 3 + (Math.random() < 0.4 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const m = makeCollectibleMesh(kind);
      m.position.set(x, 0.42, SPAWN_Z - i * 4.5);
      scene.add(m);
      collectibles.push({ kind, mesh: m, baseY: 0.42, phase: i * 0.5 });
    }
  }

  /* --------------------------------------------------------------------------
     Particles & Floating Screen Popups
     -------------------------------------------------------------------------- */
  const partGeo = new THREE.SphereGeometry(0.18, 8, 6);

  function spawnBurst(pos, colors, count = 14, speed = 8.5, size = 1.0) {
    for (let i = 0; i < count; i++) {
      const col = colors[i % colors.length];
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 });
      const m = new THREE.Mesh(partGeo, mat);
      m.scale.setScalar(size * (0.55 + Math.random() * 0.9));
      m.position.copy(pos);
      const a = Math.random() * Math.PI * 2;
      const up = (Math.random() - 0.35) * speed;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      scene.add(m);
      particles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: up,
        vz: Math.sin(a) * spd * 0.6,
        life: 0.5 + Math.random() * 0.35,
        maxLife: 0.85
      });
    }
  }

  function spawnExhaust(trailColors) {
    if (!shipObj) return;
    const col = trailColors[Math.floor(Math.random() * trailColors.length)];
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78 });
    const m = new THREE.Mesh(partGeo, mat);
    m.scale.setScalar(boostTimer > 0 ? 1.15 : 0.75);
    m.position.set(
      shipObj.group.position.x + (Math.random() - 0.5) * 0.65,
      shipObj.group.position.y + (Math.random() - 0.5) * 0.25,
      shipObj.group.position.z + 1.55
    );
    scene.add(m);
    particles.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.5,
      vz: 14 + Math.random() * 8,
      life: 0.34,
      maxLife: 0.34
    });
  }

  function showPopup(text, color = '#fff08a') {
    const layer = ui.popupsLayer;
    if (!layer || !shipObj) return;
    const v = shipObj.group.position.clone();
    v.y += 1.65;
    v.project(camera);
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    const el = document.createElement('div');
    el.className = 'score-popup';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 880);
  }

  function showToast(icon, title, sub = '') {
    const el = document.createElement('div');
    el.className = 'cr-toast';
    el.innerHTML = `<span class="cr-toast-icon">${icon}</span><div><strong>${title}</strong>${sub ? `<small>${sub}</small>` : ''}</div>`;
    ui.toastContainer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    setTimeout(() => {
      el.classList.remove('is-in');
      setTimeout(() => el.remove(), 350);
    }, 3000);
  }

  /* --------------------------------------------------------------------------
     Achievements & Unlocks
     -------------------------------------------------------------------------- */
  function grantAchievement(id) {
    if (save.achievements.includes(id)) return;
    const ach = Data.ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return;
    save.achievements.push(id);
    Data.persistSave(save);
    AudioFX.playUnlock();
    showToast(ach.icon, `Badge Unlocked: ${ach.name}`, ach.desc);
  }

  function checkGalaxyUnlocks() {
    Data.GALAXIES.forEach((g) => {
      if (!save.unlockedGalaxies.includes(g.id) && save.bestScore >= g.unlockScore) {
        save.unlockedGalaxies.push(g.id);
        showToast('🪐', `New Galaxy Unlocked!`, g.name);
        AudioFX.playUnlock();
        grantAchievement('galaxy-explorer');
      }
    });
  }

  function checkDailyChallenge() {
    const daily = Data.getDailyChallenge();
    if (save.dailyCompletedKey === daily.dateKey) return;
    let val = 0;
    if (daily.metric === 'crystals') val = runCrystals;
    if (daily.metric === 'score') val = Math.floor(score);
    if (daily.metric === 'boosts') val = runBoosts;
    if (daily.metric === 'combo') val = maxCombo;
    if (val >= daily.target) {
      save.dailyCompletedKey = daily.dateKey;
      save.totalCrystals += daily.reward;
      Data.persistSave(save);
      AudioFX.playUnlock();
      showToast('🎁', 'Daily Challenge Complete!', `+${daily.reward} Bonus Crystals`);
    }
  }

  /* --------------------------------------------------------------------------
     Core Game Flow: Start / Pause / Boost / Game Over
     -------------------------------------------------------------------------- */
  function clearEntities() {
    obstacles.forEach((o) => scene.remove(o.mesh));
    collectibles.forEach((c) => scene.remove(c.mesh));
    gates.forEach((gt) => scene.remove(gt));
    obstacles = [];
    collectibles = [];
    gates = [];
  }

  function startGame() {
    AudioFX.unlock();
    AudioFX.playClick();
    clearEntities();
    applyGalaxyEnvironment(getGalaxyConfig(save.selectedGalaxy));
    swapShip(save.selectedShip);

    mode = 'playing';
    score = 0;
    distance = 0;
    runCrystals = 0;
    lives = 3;
    boostEnergy = 100;
    boostTimer = 0;
    shieldTimer = 0;
    magnetTimer = 0;
    slowMoTimer = 0;
    invulnTimer = 0;
    shakeTimer = 0;
    combo = 0;
    maxCombo = 0;
    comboTimer = 0;
    runTime = 0;
    runBoosts = 0;
    currentSpeed = 32;
    shipX = 0;
    shipVX = 0;
    if (shipObj) {
      shipObj.group.visible = true;
      shipObj.group.position.set(0, 0.35, SHIP_Z);
      shipObj.group.rotation.set(0, 0, 0);
    }
    camera.position.set(0, 4.7, 9.6);
    camera.lookAt(0, 0.75, -14);
    camera.fov = 62;
    camera.updateProjectionMatrix();
    spawnTimer = 1.1;
    gateTimer = 0.8;
    pickupRowTimer = 0.4;
    input.left = false;
    input.right = false;

    showScreen('hud');
    updateHUD();
  }

  function togglePause() {
    if (mode === 'playing') {
      mode = 'paused';
      AudioFX.playClick();
      AudioFX.updateEngine(false, 0, false);
      showScreen('pause');
    } else if (mode === 'paused') {
      mode = 'playing';
      AudioFX.playClick();
      showScreen('hud');
    }
  }

  function triggerBoost() {
    if (mode !== 'playing') return;
    if (boostTimer > 0 || boostEnergy < 35) return;
    boostEnergy = Math.max(0, boostEnergy - 45);
    boostTimer = 2.6 * getShipConfig(save.selectedShip).boostMult;
    runBoosts++;
    save.lifetimeBoosts++;
    if (save.lifetimeBoosts >= 5) grantAchievement('boost-master');
    AudioFX.playBoost();
    showPopup('BOOST! ⚡', '#6bf0ff');
    spawnBurst(shipObj.group.position, getShipConfig(save.selectedShip).trail, 16, 10, 1.0);
  }

  function endGame() {
    mode = 'gameover';
    AudioFX.updateEngine(false, 0, false);
    AudioFX.playGameOver();

    const finalScore = Math.floor(score);
    const isNewBest = finalScore > save.bestScore;
    if (isNewBest) save.bestScore = finalScore;
    save.totalCrystals += runCrystals;
    save.lifetimeCrystals += runCrystals;

    grantAchievement('first-flight');
    if (save.lifetimeCrystals >= 50) grantAchievement('crystal-hunter');
    checkGalaxyUnlocks();
    checkDailyChallenge();
    Data.persistSave(save);

    $('goScore').textContent = finalScore.toLocaleString();
    $('goCrystals').textContent = `+${runCrystals}`;
    $('goBest').textContent = save.bestScore.toLocaleString();
    $('goNewBestBadge').classList.toggle('hidden', !isNewBest);
    showScreen('gameover');
    syncMenuStats();
  }

  /* --------------------------------------------------------------------------
     Update Loop
     -------------------------------------------------------------------------- */
  function updatePlaying(dt) {
    const shipCfg = getShipConfig(save.selectedShip);
    runTime += dt;

    // Timers
    if (invulnTimer > 0) invulnTimer -= dt;
    if (shakeTimer > 0) shakeTimer -= dt;
    if (boostTimer > 0) boostTimer -= dt;
    if (shieldTimer > 0) shieldTimer -= dt;
    if (magnetTimer > 0) magnetTimer -= dt;
    if (slowMoTimer > 0) slowMoTimer -= dt;
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }

    // Smooth difficulty ramp (beginner friendly first 20s)
    const speedRamp = runTime < 20 ? runTime * 0.25 : 5 + (runTime - 20) * 0.55;
    const baseSpeed = Math.min(72, (32 + speedRamp) * shipCfg.speedMult);
    const slowMult = slowMoTimer > 0 ? 0.62 : 1.0;
    const targetSpeed = (boostTimer > 0 ? baseSpeed * 1.48 : baseSpeed) * slowMult;
    currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 6);

    // Passive boost recharge
    boostEnergy = Math.min(100, boostEnergy + dt * 9.5);

    // Distance & score
    distance += currentSpeed * dt;
    score += currentSpeed * dt * 0.42 * (boostTimer > 0 ? 1.5 : 1);

    // Ship horizontal steering
    const steerDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const maxVX = 15.5 * shipCfg.handleMult;
    const accel = steerDir !== 0 ? 58 * shipCfg.handleMult : 0;
    if (steerDir !== 0) {
      shipVX += steerDir * accel * dt;
      shipVX = Math.max(-maxVX, Math.min(maxVX, shipVX));
    } else {
      shipVX *= Math.pow(0.0025, dt);
    }
    shipX += shipVX * dt;
    if (shipX < -TRACK_HALF_W + 0.9) { shipX = -TRACK_HALF_W + 0.9; shipVX = 0; }
    if (shipX > TRACK_HALF_W - 0.9) { shipX = TRACK_HALF_W - 0.9; shipVX = 0; }

    // Apply ship transform & bank
    shipObj.group.position.x = shipX;
    shipObj.group.position.y = 0.35 + Math.sin(animTime * 4.2) * 0.14;
    shipObj.group.rotation.z += (-shipVX * 0.042 - shipObj.group.rotation.z) * Math.min(1, dt * 10);
    shipObj.group.rotation.y += (-shipVX * 0.015 - shipObj.group.rotation.y) * Math.min(1, dt * 8);
    shipObj.group.rotation.x += ((boostTimer > 0 ? -0.08 : 0) - shipObj.group.rotation.x) * Math.min(1, dt * 8);

    // Blink during invulnerability
    shipObj.group.visible = invulnTimer > 0 ? Math.floor(invulnTimer * 18) % 2 === 0 : true;

    // Thruster flames & shield bubble visuals
    const flamePulse = (boostTimer > 0 ? 1.65 : 1.0) + Math.sin(animTime * 36) * 0.14;
    shipObj.flames.forEach((f) => f.scale.set(1, flamePulse, 1));
    const showShield = shieldTimer > 0;
    shipObj.shieldBubble.material.opacity = showShield ? 0.22 + Math.sin(animTime * 8) * 0.06 : 0;
    shipObj.shieldWire.material.opacity = showShield ? 0.38 : 0;
    shipObj.shieldWire.rotation.y += dt * 1.4;

    // Exhaust trail
    if (Math.random() < (boostTimer > 0 ? 0.95 : 0.65)) {
      spawnExhaust(shipCfg.trail);
    }

    // Track scroll & warp streaks
    trackGridTex.offset.y += (currentSpeed * dt) / 22;
    warpLines.material.opacity += ((boostTimer > 0 ? 0.68 : 0.0) - warpLines.material.opacity) * Math.min(1, dt * 7);
    if (warpLines.material.opacity > 0.02) {
      const arr = warpLines.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 2] += currentSpeed * dt * 2.1;
        arr[i + 5] = arr[i + 2] + 6.5;
        if (arr[i + 2] > 18) {
          arr[i + 2] = -135 - Math.random() * 20;
          arr[i + 5] = arr[i + 2] + 6.5;
        }
      }
      warpLines.geometry.attributes.position.needsUpdate = true;
    }

    // Spawning
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacleWave();
      const baseGap = runTime < 20 ? 1.55 : Math.max(0.68, 1.38 - runTime * 0.008);
      spawnTimer = baseGap * (boostTimer > 0 ? 0.78 : 1) * (slowMoTimer > 0 ? 1.35 : 1);
    }

    pickupRowTimer -= dt;
    if (pickupRowTimer <= 0) {
      spawnCollectibleLine();
      pickupRowTimer = 1.65 + Math.random() * 1.1;
    }

    gateTimer -= dt;
    if (gateTimer <= 0) {
      spawnStarGate();
      gateTimer = 1.55;
    }

    // Move & check Obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.mesh.position.z += currentSpeed * dt;
      if (o.type === 'meteor') {
        o.mesh.position.x += o.vx * dt;
        if (Math.abs(o.mesh.position.x) > TRACK_HALF_W - 1.2) o.vx *= -1;
      }
      if (o.type !== 'barrier') {
        o.mesh.rotation.x += o.rotX * dt;
        o.mesh.rotation.y += o.rotY * dt;
      }

      // Collision check
      if (!o.hit && Math.abs(o.mesh.position.z - SHIP_Z) < 1.32) {
        const dx = Math.abs(o.mesh.position.x - shipX);
        if (dx < o.halfW + 0.72) {
          o.hit = true;
          if (boostTimer > 0) {
            // Smash right through obstacles during speed boost!
            score += 25;
            showPopup('SMASH! +25', '#ffcb47');
            spawnBurst(o.mesh.position, [0xffcb47, 0xff7cc8, 0xffffff], 16, 12, 1.1);
            scene.remove(o.mesh);
            obstacles.splice(i, 1);
            continue;
          }
          if (shieldTimer > 0) {
            shieldTimer = 0;
            invulnTimer = 1.2;
            shakeTimer = 0.25;
            AudioFX.playHit(true);
            showPopup('SHIELD SAVED! 🛡️', '#7ef6ff');
            spawnBurst(o.mesh.position, [0x7ef6ff, 0xffffff], 18, 11, 1.0);
            scene.remove(o.mesh);
            obstacles.splice(i, 1);
            continue;
          }
          if (invulnTimer <= 0) {
            lives--;
            combo = 0;
            invulnTimer = 1.65;
            shakeTimer = 0.4;
            AudioFX.playHit(false);
            spawnBurst(shipObj.group.position, [0xff4f9a, 0xffcb47, 0xffffff], 22, 13, 1.15);
            showPopup('OUCH!', '#ff62b5');
            scene.remove(o.mesh);
            obstacles.splice(i, 1);
            updateHUD();
            if (lives <= 0) {
              endGame();
              return;
            }
            continue;
          }
        }
      }

      if (o.mesh.position.z > DESPAWN_Z) {
        scene.remove(o.mesh);
        obstacles.splice(i, 1);
      }
    }

    // Move & collect Pickups
    for (let i = collectibles.length - 1; i >= 0; i--) {
      const c = collectibles[i];
      c.mesh.position.z += currentSpeed * dt;
      c.mesh.position.y = c.baseY + Math.sin(animTime * 4 + c.phase) * 0.22;
      c.mesh.rotation.y += dt * 2.8;

      // Magnet pull
      if (magnetTimer > 0 && (c.kind === 'star' || c.kind === 'crystal' || c.kind === 'gem')) {
        const dz = SHIP_Z - c.mesh.position.z;
        if (dz > -6 && dz < 22) {
          c.mesh.position.x += (shipX - c.mesh.position.x) * Math.min(1, dt * 8.5);
        }
      }

      const dist = Math.hypot(c.mesh.position.x - shipX, c.mesh.position.z - SHIP_Z);
      if (dist < 1.85) {
        if (c.kind === 'star') {
          combo = Math.min(5, combo + 1);
          maxCombo = Math.max(maxCombo, combo);
          comboTimer = 3.2;
          const pts = 15 * combo;
          score += pts;
          boostEnergy = Math.min(100, boostEnergy + 5);
          AudioFX.playPickup(combo, false);
          spawnBurst(c.mesh.position, [0xffe047, 0xffffff], 8, 6.5, 0.72);
          showPopup(combo > 1 ? `+${pts} ×${combo}` : `+${pts}`, '#ffe066');
          if (combo >= 5) grantAchievement('combo-king');
        } else if (c.kind === 'crystal') {
          combo = Math.min(5, combo + 1);
          maxCombo = Math.max(maxCombo, combo);
          comboTimer = 3.2;
          runCrystals += 1;
          score += 20 * combo;
          boostEnergy = Math.min(100, boostEnergy + 7);
          AudioFX.playPickup(combo, false);
          spawnBurst(c.mesh.position, [0x62f5ff, 0xffffff], 10, 7, 0.78);
          showPopup(`+1 💎`, '#7ef6ff');
          if (combo >= 5) grantAchievement('combo-king');
        } else if (c.kind === 'gem') {
          runCrystals += 5;
          score += 100;
          boostEnergy = Math.min(100, boostEnergy + 20);
          AudioFX.playPickup(5, true);
          spawnBurst(c.mesh.position, [0xff70d9, 0xffe066, 0x7ef6ff], 18, 10, 0.95);
          showPopup('+5 RARE GEM! ✨', '#ff99e6');
        } else if (c.kind === 'shield') {
          shieldTimer = 9.0;
          AudioFX.playPowerUp();
          spawnBurst(c.mesh.position, [0x7ef6ff, 0xffffff], 14, 9, 0.9);
          showPopup('SHIELD ON! 🛡️', '#7ef6ff');
        } else if (c.kind === 'magnet') {
          magnetTimer = 9.0;
          AudioFX.playPowerUp();
          spawnBurst(c.mesh.position, [0xff62b5, 0xffffff], 14, 9, 0.9);
          showPopup('MAGNET ON! 🧲', '#ff8cd6');
        } else if (c.kind === 'slowmo') {
          slowMoTimer = 5.5;
          AudioFX.playPowerUp();
          spawnBurst(c.mesh.position, [0xb18cff, 0xffffff], 14, 9, 0.9);
          showPopup('SLOW-MO! ⏳', '#c9a6ff');
        }
        scene.remove(c.mesh);
        collectibles.splice(i, 1);
        continue;
      }

      if (c.mesh.position.z > DESPAWN_Z) {
        scene.remove(c.mesh);
        collectibles.splice(i, 1);
      }
    }

    // Move Star-Gates
    for (let i = gates.length - 1; i >= 0; i--) {
      gates[i].position.z += currentSpeed * dt;
      if (gates[i].position.z > DESPAWN_Z) {
        scene.remove(gates[i]);
        gates.splice(i, 1);
      }
    }

    // Third-person camera follow + FOV boost + shake
    const targetFOV = boostTimer > 0 ? 74 : (slowMoTimer > 0 ? 58 : 62);
    camera.fov += (targetFOV - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();

    const shake = shakeTimer > 0 ? (Math.random() - 0.5) * 0.65 : 0;
    camera.position.x += (shipX * 0.52 - camera.position.x) * Math.min(1, dt * 7) + shake;
    camera.position.y += (4.7 - camera.position.y) * Math.min(1, dt * 6) + shake * 0.6;
    camera.position.z += (9.6 - camera.position.z) * Math.min(1, dt * 6);
    camera.lookAt(shipX * 0.35, 0.75, -14);

    AudioFX.updateEngine(true, Math.min(1, (currentSpeed - 30) / 45), boostTimer > 0);
    updateHUD();
  }

  function updateAmbient(dt) {
    // Rotate ship halo & Rainbow Nova color shift
    if (shipObj) {
      if (shipObj.halo) shipObj.halo.rotation.z += dt * 1.4;
      if (shipObj.rainbowMeshes.length) {
        shipObj.rainbowMeshes.forEach((m, i) => {
          m.color.setHSL((animTime * 0.25 + i * 0.3) % 1, 0.88, 0.68);
          m.emissive.setHSL((animTime * 0.25 + i * 0.3) % 1, 0.9, 0.45);
        });
      }
    }

    // Planets & clouds & cheering space critters
    planets.forEach((p) => {
      p.rotation.y += p.userData.rotSpeed * dt;
      p.position.y = p.userData.baseY + Math.sin(animTime * 0.5 + p.userData.phase) * 0.9;
    });
    clouds.forEach((c) => {
      c.position.z += (mode === 'playing' ? currentSpeed * 0.48 : 8) * dt;
      if (c.position.z > 30) c.position.z = -170;
    });
    critters.forEach((cr) => {
      cr.position.y = cr.userData.baseY + Math.sin(animTime * 3.4 + cr.userData.phase) * 0.55;
      cr.rotation.z = Math.sin(animTime * 2.2 + cr.userData.phase) * 0.14;
      if (mode === 'playing') {
        cr.position.z += currentSpeed * dt * 0.7;
        if (cr.position.z > 24) cr.position.z = -125;
      }
    });

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        p.mesh.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.material.opacity = (p.life / p.maxLife) * 0.95;
      p.mesh.scale.multiplyScalar(0.96);
    }

    // Menu / Garage / Galaxy camera framing
    if (mode === 'menu') {
      trackGridTex.offset.y += dt * 0.6;
      shipObj.group.visible = true;
      shipObj.group.position.set(0, 0.7 + Math.sin(animTime * 2.2) * 0.28, 0);
      shipObj.group.rotation.set(0.06, Math.sin(animTime * 0.7) * 0.45, Math.sin(animTime * 0.9) * 0.08);
      camera.position.set(Math.sin(animTime * 0.3) * 2.2, 3.6, 8.8);
      camera.lookAt(0, 0.8, -6);
      camera.fov += (60 - camera.fov) * 0.08;
      camera.updateProjectionMatrix();
    } else if (mode === 'garage') {
      shipObj.group.visible = true;
      shipObj.group.position.set(0, 0.85 + Math.sin(animTime * 2.4) * 0.16, 0);
      shipObj.group.rotation.set(0.08, animTime * 0.9, 0);
      camera.position.set(0, 2.35, 6.2);
      camera.lookAt(0, 0.6, 0);
    } else if (mode === 'galaxies') {
      trackGridTex.offset.y += dt * 1.1;
      shipObj.group.visible = true;
      shipObj.group.position.set(0, 0.6 + Math.sin(animTime * 2.5) * 0.2, 0);
      shipObj.group.rotation.set(0, 0, Math.sin(animTime * 1.2) * 0.1);
      camera.position.set(0, 5.2, 11.5);
      camera.lookAt(0, 2.2, -30);
    }
  }

  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    animTime += dt;

    if (mode === 'playing') {
      updatePlaying(dt);
    }
    updateAmbient(dt);
    renderer.render(scene, camera);
  }

  /* --------------------------------------------------------------------------
     UI Screens & Bindings
     -------------------------------------------------------------------------- */
  function showScreen(name) {
    ['menu', 'garage', 'galaxies', 'settings', 'hud', 'pause', 'gameover'].forEach((s) => {
      const el = ui.screens[s];
      if (el) el.classList.toggle('is-active', s === name);
    });
    const touchEl = $('touchControls');
    if (touchEl) touchEl.classList.toggle('is-active', name === 'hud');
  }

  function updateHUD() {
    $('hudScore').textContent = Math.floor(score).toLocaleString();
    $('hudCrystals').textContent = runCrystals;
    $('hudSpeed').textContent = `${Math.round(currentSpeed * 3.8)}`;
    $('hudBoostFill').style.width = `${Math.round(boostEnergy)}%`;
    $('hudBoostBtn').classList.toggle('is-ready', boostEnergy >= 35);
    $('hudBoostBtn').classList.toggle('is-active', boostTimer > 0);
    $('hudCombo').textContent = combo > 1 ? `×${combo}` : '';
    $('hudCombo').classList.toggle('is-visible', combo > 1);

    // Hearts
    const hearts = $('hudLives').children;
    for (let i = 0; i < 3; i++) {
      hearts[i].classList.toggle('lost', i >= lives);
    }

    // Active power-up chips
    $('chipShield').classList.toggle('is-on', shieldTimer > 0);
    $('chipMagnet').classList.toggle('is-on', magnetTimer > 0);
    $('chipSlow').classList.toggle('is-on', slowMoTimer > 0);
  }

  function syncMenuStats() {
    $('menuBestScore').textContent = save.bestScore.toLocaleString();
    $('menuCrystals').textContent = save.totalCrystals.toLocaleString();
    $('garageCrystals').textContent = save.totalCrystals.toLocaleString();
    const daily = Data.getDailyChallenge();
    const done = save.dailyCompletedKey === daily.dateKey;
    $('dailyText').textContent = done ? `✅ ${daily.title} (Claimed!)` : `🎯 ${daily.title} (+${daily.reward} 💎)`;
  }

  function renderGarage() {
    const list = $('garageList');
    list.innerHTML = '';
    Data.SHIPS.forEach((s) => {
      const unlocked = save.unlockedShips.includes(s.id);
      const selected = save.selectedShip === s.id;
      const previewing = previewShipId === s.id;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `select-card ${previewing ? 'is-selected' : ''}`;
      card.innerHTML = `
        <span class="swatch" style="background:${s.cssGradient}"></span>
        <div class="select-card-info">
          <strong>${s.name}</strong>
          <small>${s.subtitle}</small>
        </div>
        <span class="pill-tag ${selected ? 'tag-equipped' : unlocked ? 'tag-owned' : 'tag-locked'}">
          ${selected ? 'Equipped' : unlocked ? 'Owned' : `💎 ${s.price}`}
        </span>
      `;
      card.addEventListener('click', () => {
        AudioFX.playClick();
        previewShipId = s.id;
        swapShip(s.id);
        renderGarage();
      });
      list.appendChild(card);
    });

    const cur = getShipConfig(previewShipId);
    const unlocked = save.unlockedShips.includes(cur.id);
    const selected = save.selectedShip === cur.id;
    $('garageShipName').textContent = cur.name;
    $('garageShipDesc').textContent = cur.description;
    $('statSpeed').style.width = `${cur.stats.speed * 20}%`;
    $('statHandle').style.width = `${cur.stats.handling * 20}%`;
    $('statBoost').style.width = `${cur.stats.boost * 20}%`;

    const actionBtn = $('garageActionBtn');
    if (selected) {
      actionBtn.textContent = 'Equipped ✓';
      actionBtn.disabled = true;
    } else if (unlocked) {
      actionBtn.textContent = 'Equip Ship';
      actionBtn.disabled = false;
    } else {
      actionBtn.textContent = save.totalCrystals >= cur.price ? `Unlock for ${cur.price} 💎` : `Need ${cur.price} 💎`;
      actionBtn.disabled = save.totalCrystals < cur.price;
    }
  }

  function renderGalaxies() {
    const list = $('galaxyList');
    list.innerHTML = '';
    Data.GALAXIES.forEach((g) => {
      const unlocked = save.unlockedGalaxies.includes(g.id) || save.bestScore >= g.unlockScore;
      const selected = save.selectedGalaxy === g.id;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `select-card ${previewGalaxyId === g.id ? 'is-selected' : ''}`;
      card.innerHTML = `
        <span class="swatch" style="background:${g.cssGradient}"></span>
        <div class="select-card-info">
          <strong>${g.name}</strong>
          <small>${g.subtitle}</small>
        </div>
        <span class="pill-tag ${selected ? 'tag-equipped' : unlocked ? 'tag-owned' : 'tag-locked'}">
          ${selected ? 'Active' : unlocked ? 'Open' : `Score ${g.unlockScore}`}
        </span>
      `;
      card.addEventListener('click', () => {
        AudioFX.playClick();
        previewGalaxyId = g.id;
        applyGalaxyEnvironment(g);
        renderGalaxies();
      });
      list.appendChild(card);
    });

    const cur = getGalaxyConfig(previewGalaxyId);
    const unlocked = save.unlockedGalaxies.includes(cur.id) || save.bestScore >= cur.unlockScore;
    const selected = save.selectedGalaxy === cur.id;
    $('galaxyName').textContent = cur.name;
    $('galaxySub').textContent = unlocked ? cur.subtitle : `Reach ${cur.unlockScore.toLocaleString()} best score to unlock`;
    const btn = $('galaxyActionBtn');
    if (selected) {
      btn.textContent = 'Selected ✓';
      btn.disabled = true;
    } else if (unlocked) {
      btn.textContent = 'Race Here';
      btn.disabled = false;
    } else {
      btn.textContent = `Locked (${cur.unlockScore} pts)`;
      btn.disabled = true;
    }
  }

  function renderAchievements() {
    const box = $('badgesGrid');
    if (!box) return;
    box.innerHTML = Data.ACHIEVEMENTS.map((a) => {
      const done = save.achievements.includes(a.id);
      return `<div class="badge-item ${done ? 'is-unlocked' : ''}" title="${a.desc}"><span>${a.icon}</span><small>${a.name}</small></div>`;
    }).join('');
  }

  function bindEvents() {
    // Main Menu
    $('btnPlay').addEventListener('click', startGame);
    $('btnGarage').addEventListener('click', () => {
      AudioFX.unlock(); AudioFX.playClick();
      mode = 'garage';
      previewShipId = save.selectedShip;
      swapShip(previewShipId);
      renderGarage();
      showScreen('garage');
    });
    $('btnGalaxies').addEventListener('click', () => {
      AudioFX.unlock(); AudioFX.playClick();
      mode = 'galaxies';
      previewGalaxyId = save.selectedGalaxy;
      applyGalaxyEnvironment(getGalaxyConfig(previewGalaxyId));
      renderGalaxies();
      showScreen('galaxies');
    });
    $('btnSettings').addEventListener('click', () => {
      AudioFX.unlock(); AudioFX.playClick();
      renderAchievements();
      showScreen('settings');
    });

    // Back buttons
    $('garageBackBtn').addEventListener('click', () => {
      AudioFX.playClick();
      mode = 'menu';
      swapShip(save.selectedShip);
      showScreen('menu');
    });
    $('galaxyBackBtn').addEventListener('click', () => {
      AudioFX.playClick();
      mode = 'menu';
      applyGalaxyEnvironment(getGalaxyConfig(save.selectedGalaxy));
      showScreen('menu');
    });
    $('settingsBackBtn').addEventListener('click', () => {
      AudioFX.playClick();
      showScreen(mode === 'paused' ? 'pause' : 'menu');
    });

    // Garage Equip / Unlock
    $('garageActionBtn').addEventListener('click', () => {
      const cur = getShipConfig(previewShipId);
      if (!save.unlockedShips.includes(cur.id)) {
        if (save.totalCrystals < cur.price) return;
        save.totalCrystals -= cur.price;
        save.unlockedShips.push(cur.id);
        AudioFX.playUnlock();
        showToast('🚀', `Unlocked ${cur.name}!`);
        if (save.unlockedShips.length >= 3) grantAchievement('fleet-captain');
      } else {
        AudioFX.playClick();
      }
      save.selectedShip = cur.id;
      Data.persistSave(save);
      syncMenuStats();
      renderGarage();
    });

    // Galaxy Select
    $('galaxyActionBtn').addEventListener('click', () => {
      const cur = getGalaxyConfig(previewGalaxyId);
      const unlocked = save.unlockedGalaxies.includes(cur.id) || save.bestScore >= cur.unlockScore;
      if (!unlocked) return;
      save.selectedGalaxy = cur.id;
      Data.persistSave(save);
      AudioFX.playClick();
      applyGalaxyEnvironment(cur);
      renderGalaxies();
    });

    // Settings Toggles
    const musicToggle = $('toggleMusic');
    const sfxToggle = $('toggleSfx');
    musicToggle.checked = save.settings.music;
    sfxToggle.checked = save.settings.sfx;
    AudioFX.configure(save.settings);

    musicToggle.addEventListener('change', () => {
      save.settings.music = musicToggle.checked;
      Data.persistSave(save);
      AudioFX.configure(save.settings);
      AudioFX.playClick();
    });
    sfxToggle.addEventListener('change', () => {
      save.settings.sfx = sfxToggle.checked;
      Data.persistSave(save);
      AudioFX.configure(save.settings);
      if (sfxToggle.checked) AudioFX.playClick();
    });

    $('btnResetProgress').addEventListener('click', () => {
      localStorage.removeItem('cosmic_racer_save_v1');
      save = Data.loadSave();
      syncMenuStats();
      renderAchievements();
      swapShip(save.selectedShip);
      applyGalaxyEnvironment(getGalaxyConfig(save.selectedGalaxy));
      showToast('✨', 'Progress Reset');
    });

    // HUD, Pause, Game Over
    $('hudPauseBtn').addEventListener('click', togglePause);
    $('pauseResumeBtn').addEventListener('click', togglePause);
    $('pauseRestartBtn').addEventListener('click', startGame);
    $('pauseSettingsBtn').addEventListener('click', () => {
      AudioFX.playClick();
      renderAchievements();
      showScreen('settings');
    });
    $('pauseMenuBtn').addEventListener('click', () => {
      AudioFX.playClick();
      mode = 'menu';
      clearEntities();
      AudioFX.updateEngine(false, 0, false);
      syncMenuStats();
      showScreen('menu');
    });
    $('goRetryBtn').addEventListener('click', startGame);
    $('goMenuBtn').addEventListener('click', () => {
      AudioFX.playClick();
      mode = 'menu';
      clearEntities();
      syncMenuStats();
      showScreen('menu');
    });

    // Desktop Keyboard Controls
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key) || e.code === 'Space') {
        e.preventDefault();
      }
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') input.left = true;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') input.right = true;
      if (e.code === 'Space' && mode === 'playing') triggerBoost();
      if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && (mode === 'playing' || mode === 'paused')) {
        togglePause();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') input.left = false;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') input.right = false;
    });

    // Responsive Multi-Touch Controls (pointerdown/up/cancel works on mobile, tablet & mouse)
    const bindHold = (el, key) => {
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); input[key] = true; el.classList.add('pressed'); });
      const off = () => { input[key] = false; el.classList.remove('pressed'); };
      el.addEventListener('pointerup', off);
      el.addEventListener('pointerleave', off);
      el.addEventListener('pointercancel', off);
    };
    bindHold($('touchLeft'), 'left');
    bindHold($('touchRight'), 'right');
    $('touchBoost').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerBoost(); });
    $('hudBoostBtn').addEventListener('click', triggerBoost);
  }

  document.addEventListener('DOMContentLoaded', () => {
    ui.screens = {
      menu: $('screenMenu'),
      garage: $('screenGarage'),
      galaxies: $('screenGalaxies'),
      settings: $('screenSettings'),
      hud: $('screenHud'),
      pause: $('screenPause'),
      gameover: $('screenGameOver')
    };
    ui.popupsLayer = $('popupsLayer');
    ui.toastContainer = $('toastContainer');

    initThree();
    syncMenuStats();
    bindEvents();
    showScreen('menu');
    loop();
  });
})();
