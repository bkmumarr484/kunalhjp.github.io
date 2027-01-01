/* ==========================================================================
   LOST WORLD — Chunk-Streamed 3D Jungle, Waterfalls, Caves, Camps & Volcano
   High-performance InstancedMesh vegetation + animated water + colliders
   ========================================================================== */

window.LostWorldBuilder = (() => {
  'use strict';

  const T = window.LostTerrain;

  function buildWorld(scene, quality = 'medium') {
    const colliders = []; // { x, z, r, kind } for player/camera/dino avoidance
    const interactables = []; // { id, x, y, z, radius, title, text }
    const campfires = []; // animated flicker lights
    const waterfalls = []; // animated UV sheets
    const mistParticles = [];
    const fireflies = [];
    const volcanoSmoke = [];

    const treeDensity = quality === 'high' ? 1.0 : quality === 'medium' ? 0.72 : 0.48;
    const fernDensity = quality === 'high' ? 1.0 : quality === 'medium' ? 0.68 : 0.4;

    /* ------------------------------------------------------------------------
       1. Terrain Mesh with Vertex Colors (Smooth 7-Biome Blending)
       ------------------------------------------------------------------------ */
    const segs = quality === 'low' ? 110 : 152;
    const size = T.WORLD_RADIUS * 2.15;
    const tGeo = new THREE.PlaneGeometry(size, size, segs, segs);
    tGeo.rotateX(-Math.PI / 2);

    const pos = tGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = T.getHeight(x, z);
      pos.setY(i, h);
      const col = T.getBiomeColor(x, z, h);
      colors[i * 3] = col[0];
      colors[i * 3 + 1] = col[1];
      colors[i * 3 + 2] = col[2];
    }
    tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    tGeo.computeVertexNormals();

    const terrainMesh = new THREE.Mesh(
      tGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.02
      })
    );
    terrainMesh.receiveShadow = quality !== 'low';
    scene.add(terrainMesh);

    /* ------------------------------------------------------------------------
       2. Crystal-Clear Water Plane (Emerald Lake, River, Swamp & Hidden Pond)
       ------------------------------------------------------------------------ */
    const waterCanvas = document.createElement('canvas');
    waterCanvas.width = 256;
    waterCanvas.height = 256;
    const wctx = waterCanvas.getContext('2d');
    wctx.fillStyle = '#258796';
    wctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const wx = Math.random() * 256;
      const wy = Math.random() * 256;
      wctx.strokeStyle = `rgba(180, 248, 255, ${0.12 + Math.random() * 0.2})`;
      wctx.lineWidth = 2 + Math.random() * 3;
      wctx.beginPath();
      wctx.arc(wx, wy, 10 + Math.random() * 22, 0, Math.PI);
      wctx.stroke();
    }
    const waterTex = new THREE.CanvasTexture(waterCanvas);
    waterTex.wrapS = THREE.RepeatWrapping;
    waterTex.wrapT = THREE.RepeatWrapping;
    waterTex.repeat.set(22, 22);

    const waterMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x3ec8d6,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.8
    });
    const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = T.WATER_LEVEL;
    scene.add(waterMesh);

    /* ------------------------------------------------------------------------
       3. Twin Waterfalls + Hidden Waterfall Cave (North of Emerald Lake)
       ------------------------------------------------------------------------ */
    function makeWaterfallTex() {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 128, 0);
      g.addColorStop(0, 'rgba(130, 228, 245, 0.2)');
      g.addColorStop(0.25, 'rgba(215, 250, 255, 0.88)');
      g.addColorStop(0.5, 'rgba(255, 255, 255, 0.94)');
      g.addColorStop(0.75, 'rgba(215, 250, 255, 0.88)');
      g.addColorStop(1, 'rgba(130, 228, 245, 0.2)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(Math.random() * 124, Math.random() * 256, 3 + Math.random() * 4, 24 + Math.random() * 44);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    const wfConfigs = [
      { x: 0, z: -76, w: 18, h: 30 },       // Main grand waterfall hiding cave!
      { x: -24, z: -78, w: 9, h: 27 },      // Left twin cascade
      { x: 208, z: -214, w: 12, h: 26 }     // Hidden Valley Sanctuary waterfall!
    ];
    wfConfigs.forEach((wf) => {
      const tex = makeWaterfallTex();
      const sheet = new THREE.Mesh(
        new THREE.PlaneGeometry(wf.w, wf.h),
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      sheet.position.set(wf.x, wf.h / 2 - 1.5, wf.z);
      scene.add(sheet);
      waterfalls.push({ mesh: sheet, tex });

      // Foam pool mist spheres rising at the bottom of the waterfall
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(2.2 + Math.random() * 2.2, 8, 6),
          new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.24, depthWrite: false })
        );
        m.position.set(wf.x + (Math.random() - 0.5) * wf.w, 0.5 + Math.random() * 3, wf.z + 2 + Math.random() * 5);
        m.userData = { baseX: m.position.x, baseY: m.position.y, phase: Math.random() * 6.28 };
        scene.add(m);
        mistParticles.push(m);
      }
    });

    // Hidden Glowing Grotto Crystals right behind main waterfall!
    const caveCenter = new THREE.Vector3(0, T.getHeight(0, -86), -86);
    const grottoLight = new THREE.PointLight(0x52f5e6, 2.2, 26);
    grottoLight.position.set(0, caveCenter.y + 4.5, -86);
    scene.add(grottoLight);
    for (let i = 0; i < 9; i++) {
      const cry = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.9 + Math.random() * 0.9, 0),
        new THREE.MeshStandardMaterial({
          color: 0x52f5e6,
          emissive: 0x1fc4b8,
          emissiveIntensity: 0.85,
          roughness: 0.12
        })
      );
      cry.scale.set(0.65, 2.2, 0.65);
      cry.position.set((Math.random() - 0.5) * 14, caveCenter.y + 0.8, -83 - Math.random() * 9);
      cry.rotation.z = (Math.random() - 0.5) * 0.45;
      scene.add(cry);
    }
    interactables.push({
      id: 'waterfall-crystal',
      x: 0,
      y: caveCenter.y + 1.2,
      z: -86,
      radius: 6,
      title: 'Grotto Journal',
      text: 'Ancient glowing quartz lines this hidden sanctuary behind the falls. Footprint marks suggest smaller dinosaurs shelter here during storms.'
    });

    /* ------------------------------------------------------------------------
       4. Volcano Lava Crater & Rising Ash Smoke
       ------------------------------------------------------------------------ */
    const lavaGlow = new THREE.Mesh(
      new THREE.CircleGeometry(15.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xff5a1f })
    );
    lavaGlow.rotation.x = -Math.PI / 2;
    lavaGlow.position.set(16, T.getHeight(16, -275) + 1.8, -275);
    scene.add(lavaGlow);
    const lavaLight = new THREE.PointLight(0xff6b24, 3.8, 120);
    lavaLight.position.set(16, lavaGlow.position.y + 12, -275);
    scene.add(lavaLight);

    for (let i = 0; i < 16; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(6 + Math.random() * 8, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0x3b3536, transparent: true, opacity: 0.42, depthWrite: false })
      );
      puff.position.set(16 + (Math.random() - 0.5) * 16, 76 + i * 7.5, -275 + (Math.random() - 0.5) * 16);
      puff.userData = { speed: 5.5 + Math.random() * 4, baseX: puff.position.x, baseZ: puff.position.z };
      scene.add(puff);
      volcanoSmoke.push(puff);
    }

    /* ------------------------------------------------------------------------
       5. Chunk-Efficient Instanced Prehistoric Forest, Roots, Ferns & Rocks
       ------------------------------------------------------------------------ */
    const trunkGeo = new THREE.CylinderGeometry(0.45, 0.92, 11.5, 7);
    trunkGeo.translate(0, 5.75, 0);
    const canopyGeo = new THREE.DodecahedronGeometry(4.4, 1);
    canopyGeo.scale(1.18, 0.72, 1.18);
    canopyGeo.translate(0, 12.2, 0);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.95 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x2c6e37, roughness: 0.88 });
    const pineCanopyMat = new THREE.MeshStandardMaterial({ color: 0x1f4f32, roughness: 0.9 });

    const treePositions = [];
    const pinePositions = [];
    const rockPositions = [];
    const fernPositions = [];
    const flowerPositions = [];

    const maxAttempts = Math.floor(1750 * treeDensity);
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < maxAttempts; i++) {
      const a = rand() * Math.PI * 2;
      const dist = 20 + Math.sqrt(rand()) * (T.WORLD_RADIUS - 32);
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      const h = T.getHeight(x, z);
      if (h < T.WATER_LEVEL + 0.85) continue;
      if (T.getSlope(x, z) > 0.72) continue;
      // Keep spawn vista & waterfall cave mouth clear
      if (Math.hypot(x, z - 36) < 22) continue;
      if (Math.hypot(x, z + 86) < 22) continue;

      const b = T.getBiomeInfo(x, z).id;
      if (b === 'volcano' && h > 22) continue;
      if (b === 'plains' && rand() > 0.14) continue;
      if (b === 'river-valley' && z < 28 && Math.abs(x) < 38 && rand() > 0.12) continue;

      const scale = b === 'dense-forest' || b === 'hidden-valley'
        ? 0.95 + rand() * 0.95
        : 0.7 + rand() * 0.65;

      if (b === 'mountains' || rand() < 0.36) {
        pinePositions.push({ x, y: h - 0.3, z, s: scale, r: rand() * Math.PI * 2, swamp: b === 'swamp' });
      } else {
        treePositions.push({ x, y: h - 0.35, z, s: scale, r: rand() * Math.PI * 2, swamp: b === 'swamp', hidden: b === 'hidden-valley' });
      }
      if (dist < 260) {
        colliders.push({ x, z, r: 0.85 * scale, kind: 'tree' });
      }
    }

    // Build Giant Ancient Trees (InstancedMesh)
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();

    if (treePositions.length) {
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
      const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
      trunks.castShadow = quality !== 'low';
      canopies.castShadow = quality !== 'low';
      canopies.receiveShadow = true;

      treePositions.forEach((p, idx) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.set(p.s, p.s * (0.9 + (idx % 5) * 0.08), p.s);
        dummy.updateMatrix();
        trunks.setMatrixAt(idx, dummy.matrix);
        canopies.setMatrixAt(idx, dummy.matrix);
        if (p.swamp) tmpCol.setHSL(0.28 + (idx % 7) * 0.01, 0.32, 0.23);
        else if (p.hidden) tmpCol.setHSL(0.36 + (idx % 5) * 0.02, 0.56, 0.34);
        else tmpCol.setHSL(0.29 + (idx % 9) * 0.012, 0.48, 0.24 + (idx % 4) * 0.04);
        canopies.setColorAt(idx, tmpCol);
      });
      trunks.instanceMatrix.needsUpdate = true;
      canopies.instanceMatrix.needsUpdate = true;
      if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
      scene.add(trunks, canopies);
    }

    // Build Tall Prehistoric Conifers / Pines (InstancedMesh)
    if (pinePositions.length) {
      const pTrunk = new THREE.InstancedMesh(trunkGeo, trunkMat, pinePositions.length);
      const coneGeo = new THREE.ConeGeometry(3.8, 12.0, 7);
      coneGeo.translate(0, 11.2, 0);
      const pLeaf = new THREE.InstancedMesh(coneGeo, pineCanopyMat, pinePositions.length);
      pLeaf.castShadow = quality !== 'low';
      pinePositions.forEach((p, idx) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.set(p.s * 0.9, p.s * 1.15, p.s * 0.9);
        dummy.updateMatrix();
        pTrunk.setMatrixAt(idx, dummy.matrix);
        pLeaf.setMatrixAt(idx, dummy.matrix);
      });
      pTrunk.instanceMatrix.needsUpdate = true;
      pLeaf.instanceMatrix.needsUpdate = true;
      scene.add(pTrunk, pLeaf);
    }

    // Boulders & Mossy Rocks
    const rockCount = Math.floor(340 * treeDensity);
    for (let i = 0; i < rockCount; i++) {
      const x = (rand() - 0.5) * (T.WORLD_RADIUS * 1.7);
      const z = (rand() - 0.5) * (T.WORLD_RADIUS * 1.7);
      const h = T.getHeight(x, z);
      if (h < T.WATER_LEVEL - 0.4) continue;
      if (Math.hypot(x, z - 36) < 12) continue;
      const s = 0.8 + rand() * 3.1;
      rockPositions.push({ x, y: h + s * 0.25, z, s, rx: rand() * 3, ry: rand() * 3 });
      if (s > 1.4 && Math.hypot(x, z) < 250) colliders.push({ x, z, r: s * 0.78, kind: 'rock' });
    }
    const rockMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0x625f58, roughness: 0.94 }),
      rockPositions.length
    );
    rockMesh.castShadow = quality !== 'low';
    rockMesh.receiveShadow = true;
    rockPositions.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, 0);
      dummy.scale.set(p.s * 1.15, p.s * 0.72, p.s);
      dummy.updateMatrix();
      rockMesh.setMatrixAt(idx, dummy.matrix);
    });
    rockMesh.instanceMatrix.needsUpdate = true;
    scene.add(rockMesh);

    // Lush Prehistoric Ferns & Giant Grass Tufts
    const fernCount = Math.floor(1400 * fernDensity);
    for (let i = 0; i < fernCount; i++) {
      const x = (rand() - 0.5) * (T.WORLD_RADIUS * 1.4);
      const z = (rand() - 0.5) * (T.WORLD_RADIUS * 1.4);
      const h = T.getHeight(x, z);
      if (h < T.WATER_LEVEL + 0.35 || h > 28) continue;
      const b = T.getBiomeInfo(x, z).id;
      if (b === 'volcano') continue;
      fernPositions.push({ x, y: h, z, s: 0.7 + rand() * 1.4, r: rand() * 6.28, hidden: b === 'hidden-valley' });
      if (rand() < 0.14) {
        flowerPositions.push({ x, y: h + 0.55, z, s: 0.4 + rand() * 0.5 });
      }
    }
    const fernGeo = new THREE.ConeGeometry(1.1, 1.5, 5);
    fernGeo.translate(0, 0.55, 0);
    const fernMesh = new THREE.InstancedMesh(
      fernGeo,
      new THREE.MeshStandardMaterial({ color: 0x3b8c3b, roughness: 0.86 }),
      fernPositions.length
    );
    fernPositions.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.r, 0);
      dummy.scale.set(p.s * 1.3, p.s * 0.75, p.s * 1.3);
      dummy.updateMatrix();
      fernMesh.setMatrixAt(idx, dummy.matrix);
      tmpCol.setHSL(p.hidden ? 0.46 : 0.27 + (idx % 6) * 0.015, 0.55, p.hidden ? 0.44 : 0.34);
      fernMesh.setColorAt(idx, tmpCol);
    });
    fernMesh.instanceMatrix.needsUpdate = true;
    if (fernMesh.instanceColor) fernMesh.instanceColor.needsUpdate = true;
    scene.add(fernMesh);

    // Subtle Wildflowers
    if (flowerPositions.length) {
      const flMesh = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.28, 6, 5),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
        flowerPositions.length
      );
      const flCols = [0xffcf5c, 0xff7da8, 0xfff4c2, 0x7df5e6];
      flowerPositions.forEach((p, idx) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        flMesh.setMatrixAt(idx, dummy.matrix);
        tmpCol.setHex(flCols[idx % flCols.length]);
        flMesh.setColorAt(idx, tmpCol);
      });
      flMesh.instanceMatrix.needsUpdate = true;
      if (flMesh.instanceColor) flMesh.instanceColor.needsUpdate = true;
      scene.add(flMesh);
    }

    /* ------------------------------------------------------------------------
       6. Abandoned Explorer Camps, Dino Nests, Footprint Trails & Fireflies
       ------------------------------------------------------------------------ */
    function addExplorerCamp(x, z, title, note) {
      const y = T.getHeight(x, z);
      const grp = new THREE.Group();
      grp.position.set(x, y, z);

      // Canvas Tent
      const tent = new THREE.Mesh(
        new THREE.ConeGeometry(3.2, 3.2, 4),
        new THREE.MeshStandardMaterial({ color: 0xd9c29c, roughness: 0.9 })
      );
      tent.position.set(-2.5, 1.45, -1.5);
      tent.rotation.y = Math.PI / 4 + 0.25;
      tent.castShadow = true;
      grp.add(tent);

      // Wooden Crate
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.1, 1.4),
        new THREE.MeshStandardMaterial({ color: 0x6e4a2b, roughness: 0.9 })
      );
      crate.position.set(1.9, 0.55, -2.0);
      grp.add(crate);

      // Campfire ring + flickering flame + warm point light
      for (let i = 0; i < 7; i++) {
        const st = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.32, 0),
          new THREE.MeshStandardMaterial({ color: 0x575452 })
        );
        const a = (i / 7) * Math.PI * 2;
        st.position.set(Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95 + 1.4);
        grp.add(st);
      }
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 1.25, 7),
        new THREE.MeshBasicMaterial({ color: 0xffa62b })
      );
      flame.position.set(0, 0.72, 1.4);
      grp.add(flame);

      const light = new THREE.PointLight(0xff9b36, 2.2, 22);
      light.position.set(0, 1.8, 1.4);
      grp.add(light);
      campfires.push({ flame, light, phase: Math.random() * 6.28 });

      scene.add(grp);
      interactables.push({ id: `camp-${x}`, x, y: y + 1.0, z, radius: 6.5, title, text: note });
    }

    addExplorerCamp(44, 52, 'Explorer Camp Alpha — Field Log #14', '“Day 14: Brachiosaurus herds move across the plains each sunrise. Avoid the northern volcanic ridge after dusk — we heard heavy footsteps near the lake.”');
    addExplorerCamp(-112, 62, 'Swamp Edge Outpost — Field Log #27', '“Day 27: Crouching inside tall ferns hides you from prowling Raptors. There is a glowing cave directly behind the main waterfall across Emerald Lake.”');
    addExplorerCamp(195, -148, 'Hidden Valley Shelter — Field Log #41', '“Day 41: We found paradise tucked behind the eastern cliffs. Fresh water, turquoise ferns, and calm giants. Leaving this campfire lit for the next traveler.”');

    // Dinosaur Nesting Grounds with Speckled Eggs
    function addDinoNest(x, z) {
      const y = T.getHeight(x, z);
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(2.6, 0.62, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0x5d4f32, roughness: 0.96 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.28;
      grp.add(rim);
      for (let i = 0; i < 4; i++) {
        const egg = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xe6ddc2, roughness: 0.55 })
        );
        egg.scale.set(0.85, 1.25, 0.85);
        const a = (i / 4) * Math.PI * 2 + 0.3;
        egg.position.set(Math.cos(a) * 0.9, 0.68, Math.sin(a) * 0.9);
        grp.add(egg);
      }
      scene.add(grp);
      interactables.push({
        id: `nest-${x}`,
        x,
        y: y + 0.9,
        z,
        radius: 6,
        title: 'Dinosaur Nesting Site',
        text: 'Warm speckled eggs lie tucked inside mossy twigs. Stay quiet — adult herbivores guard their young closely.'
      });
    }
    addDinoNest(132, 98);
    addDinoNest(165, 22);

    // Prehistoric Fossil Ribcage Landmark
    const ribY = T.getHeight(-42, 72);
    const ribGrp = new THREE.Group();
    ribGrp.position.set(-42, ribY, 72);
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xdfd8c5, roughness: 0.82 });
    for (let i = 0; i < 6; i++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(3.8 - i * 0.18, 0.28, 7, 16, Math.PI), boneMat);
      arch.position.set(i * 1.45 - 3.6, 0.1, 0);
      arch.rotation.y = Math.PI / 2;
      ribGrp.add(arch);
    }
    scene.add(ribGrp);

    // Giant Ambient Fireflies (glow beautifully at sunset & night!)
    const ffGeo = new THREE.BufferGeometry();
    const ffCount = 140;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      const x = (Math.random() - 0.5) * 260;
      const z = (Math.random() - 0.5) * 260;
      ffPos[i * 3] = x;
      ffPos[i * 3 + 1] = Math.max(1.2, T.getHeight(x, z) + 1.4 + Math.random() * 4.5);
      ffPos[i * 3 + 2] = z;
    }
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const ffMat = new THREE.PointsMaterial({ color: 0xffe484, size: 0.65, transparent: true, opacity: 0.0 });
    const ffPoints = new THREE.Points(ffGeo, ffMat);
    scene.add(ffPoints);
    fireflies.push(ffPoints);

    function updateEnvironmentFX(dt, time, nightFactor) {
      waterTex.offset.x += dt * 0.04;
      waterTex.offset.y += dt * 0.08;
      waterfalls.forEach((wf) => {
        wf.tex.offset.y += dt * 0.85;
      });
      mistParticles.forEach((m) => {
        m.position.y = m.userData.baseY + Math.sin(time * 1.2 + m.userData.phase) * 1.1;
        m.position.x = m.userData.baseX + Math.cos(time * 0.8 + m.userData.phase) * 0.9;
      });
      campfires.forEach((cf) => {
        const p = 0.85 + Math.sin(time * 14 + cf.phase) * 0.22;
        cf.flame.scale.set(1, p, 1);
        cf.light.intensity = 1.9 + Math.sin(time * 12 + cf.phase) * 0.55;
      });
      volcanoSmoke.forEach((puff) => {
        puff.position.y += puff.userData.speed * dt;
        puff.position.x += dt * 2.2;
        if (puff.position.y > 195) {
          puff.position.y = 76;
          puff.position.x = puff.userData.baseX;
        }
      });
      ffMat.opacity = Math.max(0, Math.min(0.9, (nightFactor - 0.35) * 1.6));
      ffPoints.position.y = Math.sin(time * 0.9) * 0.35;
    }

    return {
      colliders,
      interactables,
      waterMesh,
      updateEnvironmentFX
    };
  }

  return { buildWorld };
})();
