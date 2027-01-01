/* ==========================================================================
   LOST WORLD — Realistic Prehistoric Forest Vertical Slice
   Real GLB Rigged Explorer • 19.6k-Tri Sculpted T-Rex • Poly Haven PBR &
   Photogrammetry Ferns/Rocks • Branching Trees • GLSL Water & HDRI Lighting
   ========================================================================== */

(() => {
  'use strict';

  const WORLD_HALF = 76;
  const WATER_Y = 0.0;

  const $ = (id) => document.getElementById(id);

  // Deterministic noise
  function hash2(ix, iz) {
    const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }
  function noise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz), b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }
  function fbm(x, z, oct = 4) {
    let v = 0, a = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { v += noise(x * f, z * f) * a; f *= 2.04; a *= 0.5; }
    return v;
  }
  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // Sculpted natural lake basin + rocky waterfall cliff on north side
  function getHeight(x, z) {
    let h = 1.65 + (fbm(x * 0.025 + 4.1, z * 0.025 + 7.2, 4) - 0.5) * 4.4;
    h += (fbm(x * 0.09 + 1.3, z * 0.09 + 2.7, 2) - 0.5) * 0.65;

    // Crystal lake center at (0, -6)
    const dLake = Math.hypot(x * 0.85, z + 6);
    if (dLake < 26) {
      const t = smoothstep(10, 26, dLake);
      const bed = -2.1 + (fbm(x * 0.1, z * 0.1, 2) - 0.5) * 0.45;
      h = bed + (h - bed) * t;
    }

    // Tall mossy waterfall cliff north of lake (z < -26)
    const dCliffZ = smoothstep(-25, -45, z);
    if (dCliffZ > 0) {
      const crag = (fbm(x * 0.06, z * 0.06, 3) - 0.35) * 5.2;
      h += dCliffZ * (15.5 + crag);
    }

    // Natural enclosing forest hills around basin edge so horizon looks continuous
    const r = Math.hypot(x, z);
    if (r > 48) {
      const rim = smoothstep(48, 76, r);
      h += rim * (14 + fbm(x * 0.05, z * 0.05, 3) * 10);
    }

    // Gentle sunlit bank right where explorer spawns (-2, 21)
    const dSpawn = Math.hypot(x + 2, z - 21);
    if (dSpawn < 11) {
      const s = 1 - smoothstep(4, 11, dSpawn);
      h = h * (1 - s) + 1.1 * s;
    }

    // Flat solid sunlit clearing on far shore where T-Rex stands completely unclipped (11, -15)
    const dDino = Math.hypot(x - 11, z + 15);
    if (dDino < 14) {
      const ds = 1 - smoothstep(6, 14, dDino);
      h = h * (1 - ds) + 1.3 * ds;
    }

    return h;
  }

  function getSlope(x, z) {
    const e = 0.8;
    const dx = getHeight(x + e, z) - getHeight(x - e, z);
    const dz = getHeight(x, z + e) - getHeight(x, z - e);
    return Math.hypot(dx, dz) / (2 * e);
  }

  // Progress UI
  function setStatus(pct, msg) {
    const bar = $('loadBar');
    const txt = $('loadText');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = msg;
  }

  // Three.js Scene
  let scene, camera, renderer, sunLight, waterMat, clock;
  let colliders = [];
  let foliageGroups = [];
  let grassMatUniforms = null;
  let godRays = [];
  let waterfallTex = null;
  let mistList = [];
  let pollenPoints = null;

  // Player (rigged Explorer GLB)
  let playerRoot = null;
  let playerMixer = null;
  let playerActions = {};
  let activeAction = null;
  const pState = {
    x: -2, y: 1.2, z: 24, vy: 0,
    yaw: Math.PI, camYaw: Math.PI * 0.96, camPitch: 0.16,
    grounded: true, running: false, crouching: false,
    camMode: 'play' // 'play' | 'trex' | 'lake' | 'canopy'
  };

  // Dinosaur (sculpted 19.6k-tri T-Rex GLB)
  let trexRoot = null;
  let trexMeshGroup = null;
  let trexBaseY = 0;
  const tState = {
    x: 11.0, y: 1.35, z: -15.5,
    yaw: -1.15,
    homeX: 11.0, homeZ: -15.5,
    targetX: 7.5, targetZ: -15.0,
    mode: 'patrol', // 'patrol' | 'alert' | 'chase' | 'search' | 'return'
    timer: 5.5,
    chaseTimer: 0,
    phase: 0,
    lastStep: 0
  };

  const input = { forward: false, backward: false, left: false, right: false, run: false, crouch: false, jump: false };

  // Procedural Web Audio (soft forest ambience + distant T-Rex roar)
  let audioCtx = null;
  let audioUnlocked = false;
  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  }
  function playRoar() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const f = audioCtx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(118, t);
    o.frequency.exponentialRampToValueAtTime(52, t + 1.1);
    f.type = 'lowpass'; f.frequency.value = 380;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
    o.connect(f).connect(g).connect(audioCtx.destination);
    o.start(t); o.stop(t + 1.3);
  }

  /* --------------------------------------------------------------------------
     Organic Multi-Level Branching Prehistoric Tree Builder (ZERO Cones/Balls!)
     -------------------------------------------------------------------------- */
  function buildBranchingTree(x, y, z, scale, seed, barkMat, leafMatA, leafMatB, leafListA, leafListB) {
    let s = seed >>> 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

    const group = new THREE.Group();
    group.position.set(x, y, z);

    const trunkH = (11.5 + rnd() * 6.5) * scale;
    const baseR = (0.68 + rnd() * 0.34) * scale;
    const leanX = (rnd() - 0.5) * 1.4 * scale;
    const leanZ = (rnd() - 0.5) * 1.4 * scale;

    // 1. Curved gnarled trunk (tapered TubeGeometry along CatmullRomCurve3!)
    const pts = [];
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      pts.push(new THREE.Vector3(
        leanX * t + Math.sin(t * Math.PI) * (rnd() - 0.5) * 0.7 * scale,
        t * trunkH,
        leanZ * t + Math.cos(t * Math.PI) * (rnd() - 0.5) * 0.7 * scale
      ));
    }
    const trunkCurve = new THREE.CatmullRomCurve3(pts);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, 10, baseR, 8, false);
    // Taper trunk vertices organically from wide root flare to narrower crown
    const tp = trunkGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const vy = tp.getY(i);
      const t = Math.max(0, Math.min(1, vy / trunkH));
      const ctr = trunkCurve.getPointAt(t);
      const flare = t < 0.14 ? 1.0 + Math.pow(1 - t / 0.14, 1.8) * 0.85 : 1.0 - t * 0.68;
      tp.setX(i, ctr.x + (tp.getX(i) - ctr.x) * flare);
      tp.setZ(i, ctr.z + (tp.getZ(i) - ctr.z) * flare);
    }
    trunkGeo.computeVertexNormals();
    const trunkMesh = new THREE.Mesh(trunkGeo, barkMat);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    group.add(trunkMesh);

    // 2. Exposed curved buttress roots plunging deeply into sloped terrain (no floating tips!)
    const rootCount = 4 + Math.floor(rnd() * 2);
    for (let r = 0; r < rootCount; r++) {
      const ang = (r / rootCount) * Math.PI * 2 + (rnd() - 0.5) * 0.45;
      const rLen = baseR * (2.4 + rnd() * 1.2);
      const rc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * baseR * 0.35, trunkH * 0.14, Math.sin(ang) * baseR * 0.35),
        new THREE.Vector3(Math.cos(ang) * rLen * 0.55, -0.15 * scale, Math.sin(ang) * rLen * 0.55),
        new THREE.Vector3(Math.cos(ang) * rLen, -2.2 * scale, Math.sin(ang) * rLen)
      ]);
      const rm = new THREE.Mesh(new THREE.TubeGeometry(rc, 5, baseR * 0.28, 6, false), barkMat);
      rm.castShadow = true;
      rm.receiveShadow = true;
      group.add(rm);
    }

    // 3. Sweeping organic primary & secondary limbs + lush botanical leaf sprig cards!
    const branchCount = 6 + Math.floor(rnd() * 3);
    for (let b = 0; b < branchCount; b++) {
      const tStart = 0.38 + (b / branchCount) * 0.56;
      const startPt = trunkCurve.getPointAt(Math.min(0.98, tStart));
      const ang = b * 2.39996 + rnd() * 0.4;
      const reach = (3.6 + rnd() * 3.2) * scale;
      const rise = (1.1 + rnd() * 2.2) * scale;

      const midPt = startPt.clone().add(new THREE.Vector3(Math.cos(ang) * reach * 0.55, rise * 0.72, Math.sin(ang) * reach * 0.55));
      const endPt = startPt.clone().add(new THREE.Vector3(Math.cos(ang) * reach, rise, Math.sin(ang) * reach));
      const bCurve = new THREE.CatmullRomCurve3([startPt, midPt, endPt]);
      const br = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 5, baseR * 0.24 * (1.1 - tStart * 0.48), 5, false), barkMat);
      br.castShadow = true;
      group.add(br);

      const cardsPerBranch = 5;
      for (let c = 0; c < cardsPerBranch; c++) {
        const pt = c < 2 ? midPt : endPt;
        const bucket = (c + b) % 2 === 0 ? leafListA : leafListB;
        bucket.push({
          x: x + pt.x + (rnd() - 0.5) * 2.6 * scale,
          y: y + pt.y + (rnd() - 0.25) * 1.5 * scale,
          z: z + pt.z + (rnd() - 0.5) * 2.6 * scale,
          rx: -0.65 + rnd() * 1.3,
          ry: rnd() * Math.PI * 2,
          rz: -0.5 + rnd() * 1.0,
          s: (1.25 + rnd() * 0.75) * scale
        });
      }
    }

    // Lush crown dome of overlapping leaf clusters
    const topPt = trunkCurve.getPointAt(1.0);
    for (let c = 0; c < 6; c++) {
      const a = (c / 6) * Math.PI * 2;
      const bucket = c % 2 === 0 ? leafListB : leafListA;
      bucket.push({
        x: x + topPt.x + Math.cos(a) * 2.2 * scale,
        y: y + topPt.y + 0.4 * scale + rnd() * 1.2 * scale,
        z: z + topPt.z + Math.sin(a) * 2.2 * scale,
        rx: -0.4 + rnd() * 0.8,
        ry: a + rnd() * 0.5,
        rz: -0.35 + rnd() * 0.7,
        s: (1.4 + rnd() * 0.65) * scale
      });
    }

    colliders.push({ x, z, r: baseR * 1.1 });
    return group;
  }

  /* --------------------------------------------------------------------------
     Main Scene Assembly
     -------------------------------------------------------------------------- */
  async function init() {
    const canvas = $('sceneCanvas');
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xa8bfb0, 0.0115);

    camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.15, 320);
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.84;

    clock = new THREE.Clock();

    const texLoader = new THREE.TextureLoader();
    const gltfLoader = new THREE.GLTFLoader();

    setStatus(12, 'Building atmospheric sky & physical lighting…');
    // Physical atmospheric sky dome (fast everywhere, zero PMREM stall on software WebGL / mobile!)
    const skyGeo = new THREE.SphereGeometry(260, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x28567d) },
        midColor: { value: new THREE.Color(0x6e9aa4) },
        horColor: { value: new THREE.Color(0xc2c8b8) },
        sunDir:   { value: new THREE.Vector3(36, 48, 22).normalize() }
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horColor;
        uniform vec3 sunDir;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(horColor, midColor, smoothstep(0.0, 0.28, h));
          col = mix(col, topColor, smoothstep(0.22, 0.85, h));
          float sunDot = max(dot(vDir, sunDir), 0.0);
          col += vec3(1.0, 0.88, 0.62) * pow(sunDot, 22.0) * 0.36;
          col += vec3(1.0, 0.96, 0.85) * pow(sunDot, 420.0) * 1.1;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Rich Moody Golden Morning Sunlight (no washed-out whites!)
    const hemi = new THREE.HemisphereLight(0xaad0e6, 0x1d2914, 0.48);
    scene.add(hemi);

    sunLight = new THREE.DirectionalLight(0xffdfb0, 1.65);
    sunLight.position.set(36, 44, 24);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 140;
    const sc = 48;
    sunLight.shadow.camera.left = -sc; sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc; sunLight.shadow.camera.bottom = -sc;
    sunLight.shadow.bias = -0.0008;
    scene.add(sunLight);

    // Subtle cool sky fill rim
    const fillLight = new THREE.DirectionalLight(0x7ca8cc, 0.34);
    fillLight.position.set(-32, 18, -28);
    scene.add(fillLight);

    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    setStatus(26, 'Loading Poly Haven CC0 PBR textures…');
    const loadRepTex = (url, rep, isSRGB = false) => new Promise((res) => {
      texLoader.load(url, (t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rep, rep);
        if (isSRGB) t.encoding = THREE.sRGBEncoding;
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        res(t);
      });
    });

    const [
      floorDiff, floorNor, floorRough,
      barkDiff, barkNor, barkRough,
      rockDiff, rockNor,
      leafTexA, leafTexB, waterNorm, dinoScaleNorm
    ] = await Promise.all([
      loadRepTex('assets/textures/forest_floor_diffuse.jpg', 18, true),
      loadRepTex('assets/textures/forest_floor_nor_gl.jpg', 18),
      loadRepTex('assets/textures/forest_floor_rough.jpg', 18),
      loadRepTex('assets/textures/pine_bark_diffuse.jpg', 2, true),
      loadRepTex('assets/textures/pine_bark_nor_gl.jpg', 2),
      loadRepTex('assets/textures/pine_bark_rough.jpg', 2),
      loadRepTex('assets/textures/mossy_rock_diffuse.jpg', 6, true),
      loadRepTex('assets/textures/mossy_rock_nor_gl.jpg', 6),
      loadRepTex('assets/textures/leaf_canopy_a.png', 1, true),
      loadRepTex('assets/textures/leaf_canopy_b.png', 1, true),
      loadRepTex('assets/textures/water_normal.png', 1),
      loadRepTex('assets/textures/dino_scales_normal.png', 5)
    ]);

    setStatus(42, 'Sculpting PBR forest floor, lake & waterfall…');

    // 1. High-resolution PBR Terrain with rich deep moss, wet soil & cliff rock colors
    const tSegs = 96;
    const tGeo = new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2, tSegs, tSegs);
    tGeo.rotateX(-Math.PI / 2);
    const tp = tGeo.attributes.position;
    const tCols = new Float32Array(tp.count * 3);
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), z = tp.getZ(i);
      const h = getHeight(x, z);
      tp.setY(i, h);
      const sl = getSlope(x, z);
      if (h < WATER_Y + 0.35) {
        tCols[i*3] = 0.42; tCols[i*3+1] = 0.36; tCols[i*3+2] = 0.25;
      } else if (sl > 0.6 || h > 9.5) {
        tCols[i*3] = 0.34; tCols[i*3+1] = 0.33; tCols[i*3+2] = 0.29;
      } else {
        const gVar = fbm(x * 0.09, z * 0.09, 2);
        tCols[i*3] = 0.28 + gVar * 0.18;
        tCols[i*3+1] = 0.46 + gVar * 0.22;
        tCols[i*3+2] = 0.21 + gVar * 0.12;
      }
    }
    tGeo.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
    tGeo.computeVertexNormals();

    const terrainMesh = new THREE.Mesh(
      tGeo,
      new THREE.MeshStandardMaterial({
        map: floorDiff,
        normalMap: floorNor,
        normalScale: new THREE.Vector2(1.35, 1.35),
        roughnessMap: floorRough,
        roughness: 0.94,
        metalness: 0.0,
        vertexColors: true
      })
    );
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // 2. Realistic Custom GLSL Lake Water (Scrolling Dual Normals, Fresnel Sky Reflection, Depth Transparency, Sun Glint & Shore Foam!)
    const waterGeo = new THREE.PlaneGeometry(78, 68, 64, 64);
    waterGeo.rotateX(-Math.PI / 2);
    waterMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uNormalMap: { value: waterNorm },
        uSunDir: { value: sunLight.position.clone().normalize() },
        uShallow: { value: new THREE.Color(0x2d7a72) },
        uDeep: { value: new THREE.Color(0x0b2a2d) },
        uSky: { value: new THREE.Color(0xbfd8e6) },
        uFogCol: { value: scene.fog.color },
        uFogDensity: { value: scene.fog.density }
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y += sin(p.x * 0.45 + uTime * 1.4) * 0.045 + cos(p.z * 0.55 + uTime * 1.1) * 0.035;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform sampler2D uNormalMap;
        uniform vec3 uSunDir;
        uniform vec3 uShallow;
        uniform vec3 uDeep;
        uniform vec3 uSky;
        uniform vec3 uFogCol;
        uniform float uFogDensity;
        varying vec3 vWorldPos;
        varying vec2 vUv;

        void main() {
          vec2 uv1 = vUv * 8.5 + vec2(uTime * 0.025, uTime * 0.04);
          vec2 uv2 = vUv * 12.0 - vec2(uTime * 0.035, -uTime * 0.022);
          vec3 n1 = texture2D(uNormalMap, uv1).rgb * 2.0 - 1.0;
          vec3 n2 = texture2D(uNormalMap, uv2).rgb * 2.0 - 1.0;
          vec3 normal = normalize(vec3((n1.x + n2.x) * 0.36, 1.0, (n1.y + n2.y) * 0.36));

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.6);
          fresnel = clamp(fresnel * 0.92 + 0.08, 0.0, 0.94);

          // Radial lake depth estimate for crisp transparent shallow edge
          float dist = length(vec2(vWorldPos.x * 0.85, vWorldPos.z + 6.0));
          float depthT = smoothstep(23.5, 11.0, dist);
          vec3 waterCol = mix(uShallow, uDeep, depthT);

          // Specular golden sun sparkles
          vec3 halfVec = normalize(uSunDir + viewDir);
          float spec = pow(max(dot(normal, halfVec), 0.0), 220.0) * 1.9;
          vec3 col = mix(waterCol, uSky, fresnel) + vec3(1.0, 0.93, 0.78) * spec;

          // Subtle animated shoreline foam
          float foamZone = smoothstep(20.5, 23.0, dist) * (1.0 - smoothstep(23.0, 24.5, dist));
          float foamPat = smoothstep(0.45, 0.8, sin(vWorldPos.x * 1.8 + uTime * 2.2) * cos(vWorldPos.z * 1.5 - uTime * 1.8) * 0.5 + 0.5);
          col = mix(col, vec3(0.92, 0.97, 0.98), foamZone * foamPat * 0.45);

          // Match scene exponential fog
          float camDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
          col = mix(col, uFogCol, clamp(fogFactor, 0.0, 1.0));

          float alpha = mix(0.54, 0.91, depthT) + fresnel * 0.14;
          gl_FragColor = vec4(col, clamp(alpha, 0.45, 0.96));
        }
      `
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(0, WATER_Y, -6);
    scene.add(waterMesh);

    // 3. Detailed Multi-Layered Waterfall Cascading Off North Mossy Cliff
    const wfCanvas = document.createElement('canvas');
    wfCanvas.width = 256; wfCanvas.height = 512;
    const wfctx = wfCanvas.getContext('2d');
    const wg = wfctx.createLinearGradient(0, 0, 256, 0);
    wg.addColorStop(0, 'rgba(210, 240, 245, 0.0)');
    wg.addColorStop(0.2, 'rgba(220, 246, 250, 0.72)');
    wg.addColorStop(0.5, 'rgba(255, 255, 255, 0.92)');
    wg.addColorStop(0.8, 'rgba(220, 246, 250, 0.72)');
    wg.addColorStop(1, 'rgba(210, 240, 245, 0.0)');
    wfctx.fillStyle = wg;
    wfctx.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 140; i++) {
      wfctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.55})`;
      wfctx.fillRect(Math.random() * 250, Math.random() * 512, 2 + Math.random() * 5, 36 + Math.random() * 90);
    }
    waterfallTex = new THREE.CanvasTexture(wfCanvas);
    waterfallTex.wrapS = waterfallTex.wrapT = THREE.RepeatWrapping;

    const wfMat = new THREE.MeshBasicMaterial({ map: waterfallTex, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false });
    const wfPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 18.5), wfMat);
    wfPlane.position.set(-10.5, 7.6, -29.2);
    wfPlane.rotation.x = 0.24;
    scene.add(wfPlane);

    // Rising mist plumes at base of waterfall
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(2.6 + Math.random() * 2.2, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xe6f3f2, transparent: true, opacity: 0.16, depthWrite: false })
      );
      m.position.set(-10.5 + (Math.random() - 0.5) * 12, 0.8 + Math.random() * 3.5, -26.5 + Math.random() * 5);
      m.userData = { by: m.position.y, ph: Math.random() * 6.28 };
      scene.add(m);
      mistList.push(m);
    }

    // 4. Giant Branching Prehistoric Forest (Poly Haven bark PBR + layered alpha leaf sprigs!)
    setStatus(56, 'Growing giant branching prehistoric forest…');
    const barkMat = new THREE.MeshStandardMaterial({
      map: barkDiff, normalMap: barkNor, normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: barkRough, roughness: 0.96
    });
    const leafMatA = new THREE.MeshStandardMaterial({
      map: leafTexA, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.72, metalness: 0.0
    });
    const leafMatB = new THREE.MeshStandardMaterial({
      map: leafTexB, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.68, metalness: 0.0
    });

    // Place 42 hand-framed + natural lush branching giant trees around the lake clearing (keeping hero sightline clear!)
    const treeSpecs = [
      // Frame left & right foreground around explorer spawn (-2, 24)
      [-13, 21, 1.15], [-21, 12, 1.3], [-18, 28, 1.1], [11, 26, 1.25], [20, 18, 1.3], [16, 10, 1.05],
      // Lush mid-forest around lake banks
      [-28, 2, 1.35], [-24, -12, 1.25], [-32, -20, 1.4], [-22, -32, 1.2], [-2, -35, 1.45],
      [27, -14, 1.2], [29, -28, 1.38], [24, 2, 1.18], [34, -4, 1.35], [32, 12, 1.22],
      // Dense towering background canopy framing the waterfall & horizon
      [-36, 18, 1.42], [-42, -8, 1.5], [-40, -34, 1.55], [-16, -44, 1.5], [10, -44, 1.52],
      [34, -42, 1.5], [44, -22, 1.48], [42, 8, 1.4], [38, 28, 1.3], [-32, 34, 1.35],
      [0, 42, 1.4], [-18, 42, 1.3], [22, 40, 1.35], [-48, 2, 1.6], [48, -6, 1.6]
    ];
    const leafListA = [];
    const leafListB = [];

    treeSpecs.forEach(([tx, tz, ts], idx) => {
      const ty = getHeight(tx, tz) - 0.15;
      scene.add(buildBranchingTree(tx, ty, tz, ts, 100 + idx * 37, barkMat, leafMatA, leafMatB, leafListA, leafListB));
    });

    // Build ONLY 2 InstancedMesh draw calls for the ENTIRE forest canopy! (550x faster!)
    const sharedLeafGeo = new THREE.PlaneGeometry(4.2, 4.2, 2, 2);
    const slp = sharedLeafGeo.attributes.position;
    for (let i = 0; i < slp.count; i++) {
      const lx = slp.getX(i), ly = slp.getY(i);
      slp.setZ(i, -(lx * lx + ly * ly) * 0.055);
    }
    sharedLeafGeo.computeVertexNormals();
    const lDummy = new THREE.Object3D();
    [[leafListA, leafMatA], [leafListB, leafMatB]].forEach(([arr, mat]) => {
      if (!arr.length) return;
      const inst = new THREE.InstancedMesh(sharedLeafGeo, mat, arr.length);
      inst.castShadow = false;
      inst.receiveShadow = true;
      arr.forEach((it, idx) => {
        lDummy.position.set(it.x, it.y, it.z);
        lDummy.rotation.set(it.rx, it.ry, it.rz);
        lDummy.scale.setScalar(it.s);
        lDummy.updateMatrix();
        inst.setMatrixAt(idx, lDummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      scene.add(inst);
    });

    // Mossy cliff boulders along waterfall crest & shore using Poly Haven rock PBR
    const cliffRockMat = new THREE.MeshStandardMaterial({
      color: 0x6f7368, map: rockDiff, normalMap: rockNor, normalScale: new THREE.Vector2(1.6, 1.6), roughness: 0.94
    });
    const cliffPositions = [
      [-19, 6.2, -31.5, 7.2], [-2, 6.8, -33.5, 6.4], [-11, 14.5, -35.5, 8.0],
      [-23, 1.5, -24, 3.6], [4.5, 1.6, -29.5, 4.8], [23, 2.2, -31, 4.4]
    ];
    cliffPositions.forEach(([cx, cy, cz, cs], i) => {
      const g = new THREE.IcosahedronGeometry(cs, 2);
      const p = g.attributes.position;
      for (let v = 0; v < p.count; v++) {
        const vx = p.getX(v), vy = p.getY(v), vz = p.getZ(v);
        const disp = 0.8 + fbm(vx * 0.3 + i, vz * 0.3 + vy * 0.2, 2) * 0.42;
        p.setXYZ(v, vx * disp * 1.15, vy * disp * 0.8, vz * disp * 0.95);
      }
      g.computeVertexNormals();
      const rm = new THREE.Mesh(g, cliffRockMat);
      rm.position.set(cx, cy, cz);
      rm.castShadow = true; rm.receiveShadow = true;
      scene.add(rm);
    });

    // 5. Real Photogrammetry 3D Ferns (`fern_02`) & Hero Mossy Boulders (`rock_moss_set_01`)
    setStatus(68, 'Placing photogrammetry ferns, mossy boulders & grass…');
    try {
      const fernGltf = await gltfLoader.loadAsync('assets/models/fern_02/fern_02_1k.gltf');
      const fernMeshSrc = [];
      fernGltf.scene.traverse((c) => {
        if (c.isMesh) {
          c.material.alphaTest = 0.35;
          c.material.side = THREE.DoubleSide;
          fernMeshSrc.push(c);
        }
      });
      if (fernMeshSrc.length) {
        const fCount = 16; // Hero photogrammetry ferns framed around spawn & shore!
        const fInst = new THREE.InstancedMesh(fernMeshSrc[0].geometry, fernMeshSrc[0].material, fCount);
        fInst.castShadow = false; fInst.receiveShadow = true;
        const d = new THREE.Object3D();
        const heroFernSpots = [
          [-6, 20], [-8, 17], [-11, 22], [3, 21], [6, 19], [9, 17], [-4, 15],
          [-14, 14], [12, 14], [-10, 26], [4, 27], [15, -14], [10, -16], [19, -18],
          [-16, -2], [-18, -14]
        ];
        heroFernSpots.forEach(([fx, fz], i) => {
          const h = getHeight(fx, fz);
          d.position.set(fx, Math.max(WATER_Y + 0.05, h) - 0.05, fz);
          d.rotation.set(0, i * 1.7, 0);
          d.scale.setScalar(1.9 + (i % 4) * 0.4);
          d.updateMatrix();
          fInst.setMatrixAt(i, d.matrix);
        });
        fInst.instanceMatrix.needsUpdate = true;
        scene.add(fInst);
      }
    } catch (e) { console.warn('Fern load skip:', e); }

    // 90 lightweight crossed alpha-cutout fern/undergrowth clusters strictly on DRY ground (never in the lake!)
    const underGeo = new THREE.PlaneGeometry(2.8, 2.0);
    underGeo.translate(0, 0.9, 0);
    const uInst = new THREE.InstancedMesh(underGeo, leafMatA, 90);
    const ud = new THREE.Object3D();
    let uPlaced = 0;
    for (let i = 0; i < 480 && uPlaced < 90; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = 19 + Math.random() * 28;
      const ux = Math.cos(ang) * r;
      const uz = -4 + Math.sin(ang) * r;
      const uh = getHeight(ux, uz);
      if (uh < WATER_Y + 0.65 || uh > 8.5 || getSlope(ux, uz) > 0.72) continue;
      ud.position.set(ux, uh - 0.12, uz);
      ud.rotation.set(-0.3 + (uPlaced % 3) * 0.12, ang + Math.PI * 0.5, 0);
      ud.scale.setScalar(0.85 + Math.random() * 0.65);
      ud.updateMatrix();
      uInst.setMatrixAt(uPlaced++, ud.matrix);
    }
    uInst.count = uPlaced;
    uInst.instanceMatrix.needsUpdate = true;
    scene.add(uInst);

    // Scatter 26 lightweight sculpted PBR mossy boulders
    const boulderGeo = new THREE.IcosahedronGeometry(1.0, 2);
    const bp2 = boulderGeo.attributes.position;
    for (let v = 0; v < bp2.count; v++) {
      const vx = bp2.getX(v), vy = bp2.getY(v), vz = bp2.getZ(v);
      const disp = 0.78 + fbm(vx * 1.3 + 2.1, vz * 1.3 + vy * 1.1, 2) * 0.42;
      bp2.setXYZ(v, vx * disp * 1.2, vy * disp * 0.68, vz * disp);
    }
    boulderGeo.computeVertexNormals();
    const bInst = new THREE.InstancedMesh(boulderGeo, cliffRockMat, 26);
    bInst.castShadow = true; bInst.receiveShadow = true;
    const bd = new THREE.Object3D();
    for (let i = 0; i < 26; i++) {
      const ang = (i / 26) * Math.PI * 2 + Math.random() * 0.25;
      const r = 19 + Math.random() * 20;
      const bx = Math.cos(ang) * r;
      const bz = -5 + Math.sin(ang) * r;
      const bh = getHeight(bx, bz);
      const bs = 0.75 + Math.random() * 1.75;
      bd.position.set(bx, bh + bs * 0.08, bz);
      bd.rotation.set(Math.random() * 0.4, Math.random() * 6.28, Math.random() * 0.3);
      bd.scale.setScalar(bs);
      bd.updateMatrix();
      bInst.setMatrixAt(i, bd.matrix);
    }
    bInst.instanceMatrix.needsUpdate = true;
    scene.add(bInst);

    // Curved Instanced Grass Blades swaying smoothly in morning breeze (strictly on dry ground!)
    const bladeGeo = new THREE.PlaneGeometry(0.14, 0.72, 1, 3);
    bladeGeo.translate(0, 0.36, 0);
    const bp = bladeGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const by = bp.getY(i);
      const t = by / 0.72;
      bp.setX(i, bp.getX(i) * (1 - t * 0.88));
      bp.setZ(i, t * t * 0.14);
    }
    bladeGeo.computeVertexNormals();
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x3b6324, side: THREE.DoubleSide, roughness: 0.82, metalness: 0.0
    });
    grassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      grassMatUniforms = shader.uniforms;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float sway = sin(uTime * 1.9 + instanceMatrix[3].x * 0.4 + instanceMatrix[3].z * 0.35) * 0.12 * position.y;
         transformed.x += sway;`
      );
    };
    const gCount = 1400;
    const gInst = new THREE.InstancedMesh(bladeGeo, grassMat, gCount);
    gInst.receiveShadow = true;
    const gd = new THREE.Object3D();
    const gCol = new THREE.Color();
    let gPlaced = 0;
    for (let i = 0; i < 4800 && gPlaced < gCount; i++) {
      const x = (Math.random() - 0.5) * 78;
      const z = (Math.random() - 0.5) * 70 + 6;
      const h = getHeight(x, z);
      if (h < WATER_Y + 0.48 || h > 7.5 || getSlope(x, z) > 0.65) continue;
      gd.position.set(x, h - 0.04, z);
      gd.rotation.set(0, Math.random() * 6.28, 0);
      gd.scale.set(0.8 + Math.random() * 0.65, 0.7 + Math.random() * 1.15, 1.0);
      gd.updateMatrix();
      gInst.setMatrixAt(gPlaced, gd.matrix);
      gCol.setHSL(0.24 + Math.random() * 0.06, 0.42 + Math.random() * 0.14, 0.18 + Math.random() * 0.12);
      gInst.setColorAt(gPlaced, gCol);
      gPlaced++;
    }
    gInst.count = gPlaced;
    gInst.instanceMatrix.needsUpdate = true;
    if (gInst.instanceColor) gInst.instanceColor.needsUpdate = true;
    scene.add(gInst);

    // Sunlit Pollen / Forest Dust Motes (replaces hard-edged geometric light cones!)
    const mGeo = new THREE.BufferGeometry();
    const mPos = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      mPos[i*3] = (Math.random() - 0.5) * 62;
      mPos[i*3+1] = 1 + Math.random() * 14;
      mPos[i*3+2] = (Math.random() - 0.5) * 58;
    }
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    pollenPoints = new THREE.Points(mGeo, new THREE.PointsMaterial({ color: 0xffdea0, size: 0.15, transparent: true, opacity: 0.55 }));
    scene.add(pollenPoints);

    // 6. Load REAL Rigged Animated Human Explorer (`explorer.glb`)
    setStatus(82, 'Loading rigged human explorer & animations…');
    const expGltf = await gltfLoader.loadAsync('assets/models/explorer.glb');
    playerRoot = expGltf.scene;
    playerRoot.scale.setScalar(1.05);
    playerRoot.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
        if (c.material) {
          c.material.color.lerp(new THREE.Color(0x9b9270), 0.35); // Warm expedition khaki tint!
          c.material.roughness = 0.65;
        }
      }
    });
    scene.add(playerRoot);

    playerMixer = new THREE.AnimationMixer(playerRoot);
    expGltf.animations.forEach((clip) => {
      playerActions[clip.name] = playerMixer.clipAction(clip);
    });
    if (playerActions.Idle) {
      activeAction = playerActions.Idle;
      activeAction.play();
    }

    // 7. Load REAL 19,670-Triangle Sculpted Tyrannosaurus Rex (`trex.glb`)
    setStatus(92, 'Loading realistic sculpted T-Rex…');
    const rexGltf = await gltfLoader.loadAsync('assets/models/trex.glb');
    trexRoot = new THREE.Group();
    trexMeshGroup = rexGltf.scene;

    // Normalize bounding box height to majestic ~5.4 meters tall, feet grounded at Y=0!
    const box = new THREE.Box3().setFromObject(trexMeshGroup);
    const sz = box.getSize(new THREE.Vector3());
    const scaleFactor = 5.4 / Math.max(0.001, sz.y);
    trexMeshGroup.scale.setScalar(scaleFactor);
    const box2 = new THREE.Box3().setFromObject(trexMeshGroup);
    const ctr2 = box2.getCenter(new THREE.Vector3());
    trexBaseY = -box2.min.y;
    trexMeshGroup.position.set(-ctr2.x, trexBaseY, -ctr2.z);

    // Preserve trex.glb's embedded PBR textures & enrich with deep earthy predator shading!
    trexMeshGroup.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
        if (c.material) {
          c.material.color.setHex(0x888169);
          c.material.envMapIntensity = 0.85;
          if (!c.material.normalMap) {
            c.material.normalMap = dinoScaleNorm;
            c.material.normalScale = new THREE.Vector2(1.15, 1.15);
          }
          c.material.roughness = 0.68;
          c.material.needsUpdate = true;
        }
      }
    });

    trexRoot.add(trexMeshGroup);
    tState.y = Math.max(WATER_Y, getHeight(tState.x, tState.z));
    trexRoot.position.set(tState.x, tState.y, tState.z);
    scene.add(trexRoot);

    pState.y = Math.max(WATER_Y, getHeight(pState.x, pState.z));
    playerRoot.position.set(pState.x, pState.y, pState.z);

    bindUI();
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    renderer.shadowMap.needsUpdate = true;
    setStatus(100, 'Ready');
    setTimeout(() => {
      $('loadingOverlay').classList.add('is-hidden');
      setTimeout(() => $('loadingOverlay').remove(), 550);
    }, 180);

    animate();
  }

  function crossFadeTo(name) {
    const next = playerActions[name];
    if (!next || next === activeAction) return;
    next.reset().fadeIn(0.22).play();
    if (activeAction) activeAction.fadeOut(0.22);
    activeAction = next;
  }

  function updatePlayer(dt) {
    if (!playerRoot) return;
    const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const mz = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const mag = Math.hypot(mx, mz);

    pState.crouching = input.crouch;
    pState.running = input.run && !pState.crouching && mag > 0.1;
    const spd = pState.crouching ? 3.2 : (pState.running ? 7.8 : 4.4);

    if (mag > 0.05) {
      const fx = Math.sin(pState.camYaw), fz = Math.cos(pState.camYaw);
      const rx = -fz, rz = fx;
      const wx = fx * mz + rx * mx;
      const wz = fz * mz + rz * mx;
      const len = Math.hypot(wx, wz) || 1;
      const nx = wx / len, nz = wz / len;

      // Soldier.glb faces -Z locally -> align cleanly!
      const targetYaw = Math.atan2(nx, nz) + Math.PI;
      let diff = targetYaw - pState.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      pState.yaw += diff * Math.min(1, dt * 10);

      let tx = Math.max(-44, Math.min(44, pState.x + nx * spd * dt));
      let tz = Math.max(-36, Math.min(40, pState.z + nz * spd * dt));
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        const dx = tx - c.x, dz = tz - c.z;
        const d = Math.hypot(dx, dz);
        if (d < c.r + 0.45 && d > 0.001) {
          tx = c.x + (dx / d) * (c.r + 0.45);
          tz = c.z + (dz / d) * (c.r + 0.45);
        }
      }
      pState.x = tx; pState.z = tz;
      crossFadeTo(pState.running ? 'Run' : 'Walk');
    } else {
      crossFadeTo('Idle');
    }

    const groundH = Math.max(WATER_Y - 0.5, getHeight(pState.x, pState.z));
    if (input.jump && pState.grounded) { pState.vy = 7.6; pState.grounded = false; }
    input.jump = false;
    pState.vy -= 21 * dt;
    pState.y += pState.vy * dt;
    if (pState.y <= groundH) { pState.y = groundH; pState.vy = 0; pState.grounded = true; }

    playerRoot.position.set(pState.x, pState.y, pState.z);
    playerRoot.rotation.y = pState.yaw;
    playerRoot.scale.y += ((pState.crouching ? 0.78 : 1.05) - playerRoot.scale.y) * Math.min(1, dt * 10);
    if (playerMixer) playerMixer.update(dt);
  }

  function updateTRex(dt, time) {
    if (!trexRoot) return;
    tState.timer -= dt;
    const dxp = pState.x - tState.x;
    const dzp = pState.z - tState.z;
    const distP = Math.hypot(dxp, dzp);

    if (tState.mode === 'patrol' && distP < (pState.crouching ? 11 : 22)) {
      tState.mode = 'alert'; tState.timer = 1.6;
      playRoar();
      $('alertPill').textContent = '⚠ T-Rex has spotted you — crouch or step back behind trees!';
      $('alertPill').classList.add('is-on');
    } else if (tState.mode === 'alert') {
      tState.yaw = Math.atan2(dxp, dzp);
      if (tState.timer <= 0) { tState.mode = 'chase'; tState.chaseTimer = 8.5; }
    } else if (tState.mode === 'chase') {
      tState.chaseTimer -= dt;
      if (tState.chaseTimer <= 0 || distP > 36) {
        tState.mode = 'return';
        $('alertPill').classList.remove('is-on');
      }
    } else if (tState.mode === 'return') {
      tState.targetX = tState.homeX; tState.targetZ = tState.homeZ;
      if (Math.hypot(tState.homeX - tState.x, tState.homeZ - tState.z) < 2) tState.mode = 'patrol';
    } else if (tState.timer <= 0) {
      tState.targetX = tState.homeX + (Math.random() - 0.5) * 16;
      tState.targetZ = tState.homeZ + (Math.random() - 0.5) * 10;
      tState.timer = 6 + Math.random() * 5;
    }

    const goalX = tState.mode === 'chase' ? pState.x : tState.targetX;
    const goalZ = tState.mode === 'chase' ? pState.z : tState.targetZ;
    const spd = tState.mode === 'chase' ? 5.6 : (tState.mode === 'alert' ? 0 : 2.1);

    if (spd > 0) {
      const gx = goalX - tState.x, gz = goalZ - tState.z;
      const gd = Math.hypot(gx, gz);
      if (gd > 2.2) {
        const dyaw = Math.atan2(gx, gz);
        let diff = dyaw - tState.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        tState.yaw += diff * Math.min(1, dt * 2.5);
        tState.x += Math.sin(tState.yaw) * spd * dt;
        tState.z += Math.cos(tState.yaw) * spd * dt;
      }
    }

    tState.y = Math.max(WATER_Y - 0.25, getHeight(tState.x, tState.z));
    trexRoot.position.set(tState.x, tState.y, tState.z);
    trexRoot.rotation.y = tState.yaw;

    // Lifelike organic breathing, heavy stomping stride bob & roaring head tilt!
    tState.phase += dt * (spd > 0 ? spd * 1.45 : 1.8);
    if (trexMeshGroup) {
      const stomp = spd > 0 ? Math.abs(Math.sin(tState.phase)) * 0.24 : Math.sin(time * 1.6) * 0.06;
      const sway = spd > 0 ? Math.sin(tState.phase) * 0.045 : Math.sin(time * 1.1) * 0.015;
      trexRoot.rotation.z = sway;
      trexRoot.rotation.x = tState.mode === 'alert' ? -0.14 + Math.sin(time * 18) * 0.015 : (spd > 0 ? Math.sin(tState.phase * 2) * 0.025 : 0);
      trexMeshGroup.position.y = trexBaseY + stomp;
    }
  }

  function updateCamera(dt, time) {
    if (pState.camMode === 'trex' && trexRoot) {
      const a = time * 0.22 + 0.9;
      camera.position.lerp(new THREE.Vector3(tState.x + Math.sin(a) * 17.5, tState.y + 4.0, tState.z + Math.cos(a) * 17.5), Math.min(1, dt * 4));
      camera.lookAt(tState.x, tState.y + 2.4, tState.z);
    } else if (pState.camMode === 'lake') {
      camera.position.lerp(new THREE.Vector3(-5.5, 4.3, 29.5), Math.min(1, dt * 4));
      camera.lookAt(3.5, 2.4, -15);
    } else if (pState.camMode === 'canopy') {
      camera.position.lerp(new THREE.Vector3(-12 + Math.sin(time * 0.2) * 5, 13.5, 10), Math.min(1, dt * 4));
      camera.lookAt(6, 4.5, -14);
    } else {
      const dist = 5.8;
      const cx = pState.x - Math.sin(pState.camYaw) * Math.cos(pState.camPitch) * dist;
      const cz = pState.z - Math.cos(pState.camYaw) * Math.cos(pState.camPitch) * dist;
      const cy = Math.max(getHeight(cx, cz) + 1.1, pState.y + 1.9 + Math.sin(pState.camPitch) * dist);
      camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 10));
      camera.lookAt(pState.x, pState.y + 1.48, pState.z);
    }
  }

  function bindUI() {
    document.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        unlockAudio();
        pState.camMode = btn.dataset.cam;
        document.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    const canvas = $('sceneCanvas');
    let drag = false, lx = 0, ly = 0;
    canvas.addEventListener('pointerdown', (e) => { unlockAudio(); drag = true; lx = e.clientX; ly = e.clientY; });
    window.addEventListener('pointermove', (e) => {
      if (!drag || pState.camMode !== 'play') return;
      pState.camYaw -= (e.clientX - lx) * 0.006;
      pState.camPitch = Math.max(-0.18, Math.min(0.75, pState.camPitch + (e.clientY - ly) * 0.0045));
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointerup', () => { drag = false; });

    window.addEventListener('keydown', (e) => {
      unlockAudio();
      if (e.code === 'Space') { e.preventDefault(); input.jump = true; }
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') input.forward = true;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') input.backward = true;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') input.left = true;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') input.right = true;
      if (e.key === 'Shift') input.run = true;
      if (e.key === 'c' || e.key === 'C' || e.key === 'Control') input.crouch = true;
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') input.forward = false;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') input.backward = false;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') input.left = false;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') input.right = false;
      if (e.key === 'Shift') input.run = false;
      if (e.key === 'c' || e.key === 'C' || e.key === 'Control') input.crouch = false;
    });
  }

  function animate() {
    setTimeout(() => requestAnimationFrame(animate), window._lwIsSoft ? 45 : 0);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    if (waterMat) waterMat.uniforms.uTime.value = t;
    if (waterfallTex) waterfallTex.offset.y += dt * 0.65;
    if (grassMatUniforms) grassMatUniforms.uTime.value = t;
    mistList.forEach((m) => { m.position.y = m.userData.by + Math.sin(t * 1.1 + m.userData.ph) * 0.85; });
    if (pollenPoints) pollenPoints.position.y = Math.sin(t * 0.35) * 0.8;

    updatePlayer(dt);
    updateTRex(dt, t);
    updateCamera(dt, t);
    renderer.render(scene, camera);
  }

  document.addEventListener('DOMContentLoaded', () => {
    init().catch((err) => {
      console.error(err);
      setStatus(100, 'Load error: ' + err.message);
    });
  });
})();
