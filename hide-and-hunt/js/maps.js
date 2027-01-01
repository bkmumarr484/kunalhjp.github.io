/* HIDE & HUNT — 5 Distinct, Detailed, Colorful Semi-Realistic 3D Maps */
window.HHMaps = (function () {
  const T = () => window.HHTextures;
  const Pr = () => window.HHProps;

  function makeBuilder(P) {
    const group = new THREE.Group();
    const colliders = [];
    const propMeshes = [];
    const props = [];
    const floors = []; // { minX, maxX, minZ, maxZ, y, slopeAxis, yStart, yEnd }
    const roomZones = [];
    const waypoints = [];
    const hiderSpawns = [];
    const seekerSpawns = [];
    let propSeq = 0;

    function addFloor(cx, cz, w, d, y, mat, rx = 4, ry = 4, thickness = 0.24) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, thickness, d),
        T().cloneRepeat(mat, rx, ry)
      );
      m.position.set(cx, y - thickness / 2, cz);
      m.receiveShadow = true;
      group.add(m);
      floors.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, y });
      return m;
    }

    // Smooth walk-up ramp (for stairs / escalators)
    function addRamp(cx, cz, w, d, yLow, yHigh, dir, mat) {
      // dir: '+z' climbs toward +z, '-z' toward -z, '+x' toward +x, '-x' toward -x
      const dy = yHigh - yLow;
      const run = (dir === '+z' || dir === '-z') ? d : w;
      const steps = Math.max(8, Math.round(dy / 0.24));
      const stepGroup = new THREE.Group();
      for (let i = 0; i < steps; i++) {
        const f0 = i / steps, f1 = (i + 1) / steps;
        const sy = yLow + dy * f1;
        const sw = (dir === '+x' || dir === '-x') ? w / steps + 0.02 : w;
        const sd = (dir === '+z' || dir === '-z') ? d / steps + 0.02 : d;
        const sx = dir === '+x' ? (cx - w / 2 + w * (f0 + f1) / 2)
          : dir === '-x' ? (cx + w / 2 - w * (f0 + f1) / 2) : cx;
        const sz = dir === '+z' ? (cz - d / 2 + d * (f0 + f1) / 2)
          : dir === '-z' ? (cz + d / 2 - d * (f0 + f1) / 2) : cz;
        const stepH = Math.max(0.24, sy - yLow);
        const step = new THREE.Mesh(new THREE.BoxGeometry(sw, stepH, sd), mat);
        step.position.set(sx, yLow + stepH / 2, sz);
        step.castShadow = true; step.receiveShadow = true;
        stepGroup.add(step);
      }
      group.add(stepGroup);
      // Railings along sides
      const railLen = Math.hypot(run, dy);
      const slopeAng = Math.atan2(dy, run);
      const railMat = P.chrome;
      [-1, 1].forEach(side => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, railLen), railMat);
        if (dir === '+z' || dir === '-z') {
          rail.position.set(cx + side * (w / 2 - 0.05), (yLow + yHigh) / 2 + 0.85, cz);
          rail.rotation.x = dir === '+z' ? -slopeAng : slopeAng;
        } else {
          rail.rotation.y = Math.PI / 2;
          rail.position.set(cx, (yLow + yHigh) / 2 + 0.85, cz + side * (d / 2 - 0.05));
          rail.rotation.z = dir === '+x' ? slopeAng : -slopeAng;
        }
        group.add(rail);
      });
      floors.push({
        minX: cx - w / 2, maxX: cx + w / 2,
        minZ: cz - d / 2, maxZ: cz + d / 2,
        ramp: { dir, yLow, yHigh }
      });
    }

    function addWall(x, z, w, h, d, y = 0, mat = P.creamWall, rx = 1, ry = 1, glass = false) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        glass ? mat : T().cloneRepeat(mat, rx, ry)
      );
      m.position.set(x, y + h / 2, z);
      m.castShadow = !glass;
      m.receiveShadow = !glass;
      group.add(m);
      if (!glass && h >= 2.2) {
        const baseTrim = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.05, 0.16, d + 0.05),
          P.darkMetal
        );
        baseTrim.position.set(x, y + 0.08, z);
        baseTrim.receiveShadow = true;
        group.add(baseTrim);

        const capTrim = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.07, 0.1, d + 0.07),
          P.walnutWood
        );
        capTrim.position.set(x, y + h - 0.05, z);
        group.add(capTrim);
      }
      colliders.push({
        minX: x - w / 2, maxX: x + w / 2,
        minY: y, maxY: y + h,
        minZ: z - d / 2, maxZ: z + d / 2,
        isWall: true
      });
      return m;
    }

    function addRailing(x, z, w, d, y = 0) {
      const h = 1.05;
      const g = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.1, d), P.glass);
      g.position.set(x, y + h / 2, z);
      group.add(g);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.04), P.darkMetal);
      top.position.set(x, y + h, z);
      group.add(top);
      colliders.push({ minX: x - w / 2, maxX: x + w / 2, minY: y, maxY: y + h, minZ: z - d / 2, maxZ: z + d / 2, isWall: true });
    }

    function addCeilingLight(x, y, z, color = '#fff5e0', intensity = 0.7, dist = 16) {
      const fix = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.34, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: color, emissiveIntensity: 1.4, roughness: 0.2 })
      );
      fix.position.set(x, y, z);
      group.add(fix);
      const pl = new THREE.PointLight(color, intensity, dist, 1.6);
      pl.position.set(x, y - 0.28, z);
      pl.userData.decorLight = true;
      group.add(pl);
    }

    function addPainting(x, y, z, rotY = 0, w = 1.4, h = 0.9, c1 = '#2b5876', c2 = '#e8985e') {
      const cv = document.createElement('canvas');
      cv.width = 192; cv.height = 128;
      const g = cv.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 192, 128);
      gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      g.fillStyle = gr; g.fillRect(0, 0, 192, 128);
      g.fillStyle = 'rgba(255,255,255,0.65)'; g.beginPath(); g.arc(130, 44, 20, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(15,23,42,0.5)'; g.beginPath(); g.moveTo(0, 128); g.lineTo(66, 62); g.lineTo(132, 128); g.fill();
      const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;

      const pg = new THREE.Group();
      pg.position.set(x, y, z); pg.rotation.y = rotY;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.05), P.walnutWood);
      pg.add(frame);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }));
      art.position.z = 0.028; pg.add(art);
      group.add(pg);
    }

    function addRug(x, y, z, w, d, mat) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), mat);
      r.position.set(x, y + 0.01, z);
      r.receiveShadow = true;
      group.add(r);
    }

    function addTree(x, z, scale = 1) {
      const tg = new THREE.Group();
      tg.position.set(x, 0, z); tg.scale.setScalar(scale);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.4, 10), P.walnutWood);
      trunk.position.y = 1.2; trunk.castShadow = true; tg.add(trunk);
      [[0, 3.2, 0, 1.35, P.foliage], [-0.7, 2.7, 0.4, 0.9, P.foliageBright], [0.75, 2.9, -0.35, 0.95, P.foliageBright]].forEach(([tx, ty, tz, tr, m]) => {
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(tr, 1), m);
        crown.position.set(tx, ty, tz); crown.castShadow = true; tg.add(crown);
      });
      group.add(tg);
    }

    function addCounter(x, y, z, w, h, d, bodyMat, topMat = P.whiteMarble) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.06, d), bodyMat);
      b.position.set(x, y + (h - 0.06) / 2, z); b.castShadow = true; b.receiveShadow = true;
      group.add(b);
      const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.06, d + 0.08), topMat);
      t.position.set(x, y + h - 0.03, z); t.castShadow = true; t.receiveShadow = true;
      group.add(t);
      colliders.push({
        minX: x - w / 2, maxX: x + w / 2, minY: y, maxY: y + h, minZ: z - d / 2, maxZ: z + d / 2, isWall: false
      });
    }

    // Shared soft radial contact-shadow material (grounds every prop cheaply with zero shadowmap cost!)
    const shadowCv = document.createElement('canvas');
    shadowCv.width = 64; shadowCv.height = 64;
    const sctx = shadowCv.getContext('2d');
    const sgrad = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sgrad.addColorStop(0, 'rgba(0,0,0,0.34)');
    sgrad.addColorStop(0.6, 'rgba(0,0,0,0.14)');
    sgrad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sgrad; sctx.fillRect(0, 0, 64, 64);
    const contactMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCv), transparent: true, depthWrite: false });
    const contactGeo = new THREE.PlaneGeometry(1, 1);

    function addProp(type, x, y, z, rotY = 0, variant = 0, collide = true, room = '') {
      const id = `mp_${propSeq++}`;
      const mesh = Pr().create(type, P, variant);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      const meta = Pr().getMeta(type);
      mesh.traverse(n => {
        if (n.isMesh) {
          n.userData.propId = id;
          n.userData.propType = type;
          n.userData.propVariant = variant;
          n.userData.isStaticProp = true;
          propMeshes.push(n);
        }
      });
      group.add(mesh);

      if (Math.abs(y) < 0.05 || Math.abs(y - 3.6) < 0.05 || Math.abs(y - 3.8) < 0.05) {
        const sc = Math.max(0.55, meta.r * 2.5);
        const ao = new THREE.Mesh(contactGeo, contactMat);
        ao.rotation.x = -Math.PI / 2;
        ao.position.set(x, y + 0.015, z);
        ao.scale.set(sc, sc, 1);
        group.add(ao);
      }

      if (collide && meta.r >= 0.24 && meta.h >= 0.35) {
        colliders.push({
          minX: x - meta.r * 0.82, maxX: x + meta.r * 0.82,
          minY: y, maxY: y + meta.h,
          minZ: z - meta.r * 0.82, maxZ: z + meta.r * 0.82,
          isWall: false
        });
      }
      props.push({ id, type, variant, mesh, x, y, z, rotY, room, meta });
      return mesh;
    }

    function addSkyAndVista(topHex, midHex, botHex, groundMat, size = 120) {
      const c = document.createElement('canvas'); c.width = 64; c.height = 256;
      const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, topHex); gr.addColorStop(0.55, midHex); gr.addColorStop(1, botHex);
      g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
      const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
      const sky = new THREE.Mesh(
        new THREE.SphereGeometry(95, 24, 16),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
      );
      group.add(sky);

      const lawn = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        T().cloneRepeat(groundMat, 18, 18)
      );
      lawn.rotation.x = -Math.PI / 2;
      lawn.position.y = -0.26;
      lawn.receiveShadow = true;
      group.add(lawn);
    }

    return {
      group, colliders, propMeshes, props, floors, roomZones, waypoints, hiderSpawns, seekerSpawns,
      addFloor, addRamp, addWall, addRailing, addCeilingLight, addPainting, addRug, addTree, addCounter, addProp, addSkyAndVista
    };
  }

  // =========================================================================
  // MAP 1 — LUXURY MODERN HOUSE (2 Floors + Garden + Garage + Balcony)
  // =========================================================================
  function buildHouse(P) {
    const b = makeBuilder(P);
    b.addSkyAndVista('#5ea2e8', '#c8e4fb', '#f3e7d5', P.grass, 130);

    // Exterior garden patio & main floor
    b.addFloor(-1, 0, 26, 20, 0, P.oakFloor, 8, 6);
    b.addFloor(14, 0, 6, 18, 0, P.concrete, 2, 5); // Garage/driveway side
    b.addFloor(-1, 13.5, 26, 7, -0.02, P.mallTerrazzo, 8, 2); // Sunny back garden patio

    // Garage + side wall
    b.addWall(17, 0, 0.35, 3.8, 18, 0, P.warmWall, 4, 1);
    b.addWall(14, -9, 6.4, 3.8, 0.35, 0, P.warmWall, 2, 1);
    b.addWall(14, 9, 6.4, 3.8, 0.35, 0, P.creamWall, 2, 1);

    // Perimeter walls (house)
    b.addWall(-14, 0, 0.35, 7.2, 20.4, 0, P.creamWall, 6, 2);
    b.addWall(-1, -10, 26.4, 7.2, 0.35, 0, P.warmWall, 8, 2);
    // Front wall with wide glass opening to garden
    b.addWall(-9.5, 10, 9.2, 3.8, 0.35, 0, P.creamWall, 3, 1);
    b.addWall(7.2, 10, 9.6, 3.8, 0.35, 0, P.creamWall, 3, 1);
    b.addWall(-1, 10, 7.6, 3.4, 0.12, 0.2, P.glass, 1, 1, true); // French patio window left/right
    // Remove glass collider center so players can walk straight into garden!
    b.colliders.pop();
    b.addWall(-3.5, 10, 2.4, 3.6, 0.15, 0, P.glass, 1, 1, true);
    b.addWall(1.6, 10, 2.4, 3.6, 0.15, 0, P.glass, 1, 1, true);

    // Garden low fence
    b.addRailing(-14, 13.5, 0.2, 7, 0);
    b.addRailing(12, 13.5, 0.2, 7, 0);
    b.addRailing(-1, 17, 26, 0.2, 0);

    // Interior ground room dividers (open archways for smooth flow!)
    b.addWall(-3, -4, 0.25, 3.6, 11.5, 0, P.sageWall, 3, 1); // Living / Kitchen divider
    b.addWall(-8.5, 2, 10.6, 3.6, 0.25, 0, P.creamWall, 3, 1);
    // Passage to garage
    b.addWall(12, -5.2, 0.3, 3.8, 7.4, 0, P.slateWall, 2, 1);
    b.addWall(12, 5.2, 0.3, 3.8, 7.4, 0, P.slateWall, 2, 1);

    // Kitchen island & bath counter
    b.addFloor(-8.5, -4, 10.6, 11.5, 0.01, P.whiteMarble, 4, 4, 0.06);
    b.addCounter(-8.5, 0, -4.4, 3.6, 0.94, 1.25, P.navyWall, P.whiteMarble);
    b.addCounter(-12.8, 0, -4, 1.1, 0.94, 6.8, P.walnutWood, P.whiteMarble);
    b.addCounter(-8.8, 0, -9.2, 6.2, 0.94, 1.1, P.navyWall, P.whiteMarble);

    // Bathroom zone (top-right ground corner)
    b.addFloor(8.5, -6.5, 6.5, 6.6, 0.01, P.bathTile, 3, 3, 0.06);
    b.addWall(5.2, -7.2, 0.22, 3.6, 5.2, 0, P.bathTile, 2, 1);
    b.addCounter(10.8, 0, -8.8, 2.0, 0.88, 0.72, P.lightWood, P.whiteMarble);

    // Upper floor (2nd Floor Master Bedroom + Lounge + Balcony overlooking living room)
    b.addFloor(-8.2, -3.5, 11.4, 12.6, 3.6, P.oakFloor, 4, 4);
    b.addFloor(6.5, -6, 10.8, 7.6, 3.6, P.oakFloor, 4, 3);
    // Exterior balcony
    b.addFloor(-8.2, 11.6, 11.4, 3.2, 3.6, P.mallTerrazzo, 4, 1);
    b.addRailing(-2.6, -3.5, 0.16, 12.4, 3.6);
    b.addRailing(6.5, -2.2, 10.6, 0.16, 3.6);
    b.addRailing(-8.2, 13.1, 11.4, 0.16, 3.6);
    b.addRailing(-13.8, 11.6, 0.16, 3.2, 3.6);
    b.addRailing(-2.6, 11.6, 0.16, 3.2, 3.6);
    // Upper bedroom back wall accents
    b.addWall(-8.2, -9.8, 11.4, 3.4, 0.3, 3.6, P.navyWall, 3, 1);
    b.addWall(6.5, -9.8, 10.8, 3.4, 0.3, 3.6, P.sageWall, 3, 1);

    // Staircase from Ground Living Room to 2nd Floor Loft
    b.addRamp(2.6, 1.8, 2.2, 7.8, 0, 3.6, '-z', P.oakFloor);
    // Connecting bridge between upper wings
    b.addFloor(0, -6.2, 5.2, 6.8, 3.6, P.oakFloor, 2, 2);

    // Sleek decorative exterior trees
    [[-17, 12, 1.2], [-18, -6, 1.1], [21, 9, 1.3], [21, -8, 1.1], [-8, 20, 1.25], [8, 21, 1.35], [0, 22, 1.0]].forEach(([x, z, s]) => b.addTree(x, z, s));

    // Rugs & artwork
    b.addRug(5.2, 0.01, 5.5, 5.2, 3.8, P.rugWarm);
    b.addRug(-8.5, 3.61, -3.5, 4.2, 3.2, P.rugCool);
    b.addPainting(1.6, 2.1, -9.75, 0, 2.2, 1.2, '#1e3a5f', '#f59e0b');
    b.addPainting(-13.78, 5.3, -3.5, Math.PI / 2, 2.0, 1.1, '#2e7d78', '#e9c46a');
    b.addPainting(-13.78, 2.1, 6.0, Math.PI / 2, 1.6, 1.0, '#c96a5d', '#f5d0a9');

    // Warm interior lights
    b.addCeilingLight(5, 3.4, 5, '#fff3d6', 0.85, 18);
    b.addCeilingLight(-8.5, 3.4, -4, '#f0f7ff', 0.8, 16);
    b.addCeilingLight(8.5, 3.4, -6.5, '#e0f7fa', 0.65, 12);
    b.addCeilingLight(-8, 6.9, -4, '#ffe8c2', 0.78, 16);
    b.addCeilingLight(6.5, 6.9, -6, '#ffe8c2', 0.65, 14);

    // Living Room Props
    b.addProp('sofa', 5.2, 0, 7.2, Math.PI, 0, true, 'Living Room');
    b.addProp('armchair', 2.4, 0, 5.2, Math.PI / 2, 1, true, 'Living Room');
    b.addProp('armchair', 8.0, 0, 5.2, -Math.PI / 2, 2, true, 'Living Room');
    b.addProp('coffee_table', 5.2, 0, 5.2, 0, 0, true, 'Living Room');
    b.addProp('tv', 5.2, 0, 2.2, 0, 0, true, 'Living Room');
    b.addProp('floor_lamp', 8.4, 0, 7.6, 0, 0, true, 'Living Room');
    b.addProp('flower_pot', 10.6, 0, 8.2, 0, 0, true, 'Living Room');
    b.addProp('flower_pot', -1.8, 0, 8.4, 0, 1, true, 'Living Room');
    b.addProp('books', 5.5, 0.44, 5.1, 0.4, 0, false, 'Living Room');
    b.addProp('vase', 4.7, 0.44, 5.25, 0, 0, false, 'Living Room');
    b.addProp('clock', 6.4, 0.44, 2.2, 0, 0, false, 'Living Room');
    b.addProp('lamp', 3.9, 0.44, 2.2, 0, 0, false, 'Living Room');

    // Dining Area
    b.addProp('desk', -8.2, 0, 5.5, 0, 0, true, 'Dining Room');
    b.addProp('chair', -8.8, 0, 4.6, 0, 0, true, 'Dining Room');
    b.addProp('chair', -7.6, 0, 4.6, 0, 1, true, 'Dining Room');
    b.addProp('chair', -8.8, 0, 6.4, Math.PI, 2, true, 'Dining Room');
    b.addProp('chair', -7.6, 0, 6.4, Math.PI, 3, true, 'Dining Room');
    b.addProp('plate', -8.5, 0.77, 5.5, 0, 0, false, 'Dining Room');
    b.addProp('mug', -7.9, 0.77, 5.65, 0, 1, false, 'Dining Room');
    b.addProp('small_plant', -11.8, 0, 8.4, 0, 0, false, 'Dining Room');
    b.addProp('suitcase', -12.6, 0, 4.8, 0.5, 0, true, 'Foyer');
    b.addProp('fan', -12.6, 0, 7.2, 1.1, 0, true, 'Dining Room');

    // Kitchen
    b.addProp('fridge', -12.6, 0, -8.5, Math.PI / 2, 0, true, 'Kitchen');
    b.addProp('microwave', -12.8, 0.94, -4.6, Math.PI / 2, 0, false, 'Kitchen');
    b.addProp('kettle', -12.7, 0.94, -2.5, 0.3, 0, false, 'Kitchen');
    b.addProp('bottle', -8.1, 0.94, -4.4, 0, 0, false, 'Kitchen');
    b.addProp('bottle', -8.6, 0.94, -4.2, 0.8, 1, false, 'Kitchen');
    b.addProp('mug', -9.1, 0.94, -4.5, 0, 0, false, 'Kitchen');
    b.addProp('plate', -7.6, 0.94, -4.6, 0, 1, false, 'Kitchen');
    b.addProp('dustbin', -5.4, 0, -8.8, 0, 0, true, 'Kitchen');
    b.addProp('chair', -7.8, 0, -2.8, Math.PI, 0, true, 'Kitchen');
    b.addProp('chair', -9.2, 0, -2.8, Math.PI, 2, true, 'Kitchen');

    // Bathroom / Laundry
    b.addProp('washer', 6.2, 0, -8.6, 0, 0, true, 'Laundry & Bath');
    b.addProp('dustbin', 7.4, 0, -8.6, 0, 0, true, 'Laundry & Bath');
    b.addProp('bottle', 10.6, 0.88, -8.7, 0, 0, false, 'Laundry & Bath');
    b.addProp('flower_pot', 10.6, 0, -5.2, 0, 0, true, 'Laundry & Bath');

    // Garage
    b.addProp('crate', 15.2, 0, -6.5, 0.2, 0, true, 'Garage');
    b.addProp('box', 15.6, 0, -4.8, -0.3, 0, true, 'Garage');
    b.addProp('box', 15.4, 0.44, -4.8, 0.1, 1, false, 'Garage');
    b.addProp('barrel', 15.5, 0, 3.2, 0, 0, true, 'Garage');
    b.addProp('barrel', 15.5, 0, 4.4, 0, 1, true, 'Garage');
    b.addProp('suitcase', 13.8, 0, -7.2, 0.6, 1, true, 'Garage');
    b.addProp('fan', 14.0, 0, 6.8, -2.2, 0, true, 'Garage');

    // Garden Patio
    b.addProp('sofa', -4.5, 0, 14.5, Math.PI, 3, true, 'Garden Patio');
    b.addProp('coffee_table', -4.5, 0, 12.8, 0, 1, true, 'Garden Patio');
    b.addProp('chair', 3.5, 0, 14.0, -0.6, 0, true, 'Garden Patio');
    b.addProp('chair', 6.0, 0, 14.0, 0.6, 1, true, 'Garden Patio');
    b.addProp('flower_pot', -11.5, 0, 14.8, 0, 0, true, 'Garden Patio');
    b.addProp('flower_pot', 9.5, 0, 14.8, 0, 1, true, 'Garden Patio');

    // 2nd Floor Master Bedroom & Lounge
    b.addProp('bed', -8.6, 3.6, -7.8, 0, 0, true, 'Master Bedroom');
    b.addProp('lamp', -10.2, 3.6, -8.8, 0, 0, false, 'Master Bedroom');
    b.addProp('suitcase', -12.0, 3.6, -4.8, 0.3, 0, true, 'Master Bedroom');
    b.addProp('armchair', -5.2, 3.6, -2.0, -1.2, 0, true, 'Master Bedroom');
    b.addProp('tv', -8.6, 3.6, -1.6, Math.PI, 0, true, 'Master Bedroom');
    b.addProp('desk', 6.8, 3.6, -8.2, 0, 0, true, 'Upstairs Study');
    b.addProp('office_chair', 6.8, 3.6, -6.9, Math.PI, 0, true, 'Upstairs Study');
    b.addProp('laptop', 6.8, 4.37, -8.2, 0, 0, false, 'Upstairs Study');
    b.addProp('books', 7.3, 4.37, -8.1, 0.2, 0, false, 'Upstairs Study');
    b.addProp('filing_cabinet', 10.2, 3.6, -8.2, -0.4, 0, true, 'Upstairs Study');
    b.addProp('flower_pot', 9.8, 3.6, -3.6, 0, 0, true, 'Upstairs Study');
    b.addProp('chair', -10.5, 3.6, 11.8, 0, 2, true, 'Balcony');
    b.addProp('small_plant', -5.5, 3.6, 12.2, 0, 0, false, 'Balcony');

    b.roomZones.push(
      { name: 'Living Room', minX: -2.8, maxX: 11.8, minZ: 1.5, maxZ: 9.8, maxY: 3.4 },
      { name: 'Kitchen', minX: -13.8, maxX: -3.1, minZ: -9.8, maxZ: 1.8, maxY: 3.4 },
      { name: 'Dining Room', minX: -13.8, maxX: -3.1, minZ: 2.0, maxZ: 9.8, maxY: 3.4 },
      { name: 'Laundry & Bath', minX: 5.3, maxX: 11.8, minZ: -9.8, maxZ: -3.2, maxY: 3.4 },
      { name: 'Garage', minX: 12.1, maxX: 16.8, minZ: -8.8, maxZ: 8.8, maxY: 3.8 },
      { name: 'Garden Patio', minX: -13.8, maxX: 11.8, minZ: 10.2, maxZ: 16.8, maxY: 3.2 },
      { name: 'Master Bedroom', minX: -13.8, maxX: -2.8, minZ: -9.8, maxZ: 2.8, minY: 3.4 },
      { name: 'Upstairs Study', minX: 1.2, maxX: 11.8, minZ: -9.8, maxZ: -2.2, minY: 3.4 },
      { name: 'Balcony', minX: -13.8, maxX: -2.6, minZ: 10.0, maxZ: 13.2, minY: 3.4 }
    );

    b.hiderSpawns.push(
      [5.2, 0, 4.0], [-7.2, 0, -6.5], [-10.0, 0, 5.2], [8.5, 0, -5.2], [14.2, 0, 0],
      [-5.5, 0, 13.6], [4.0, 0, 13.6], [-8.0, 3.6, -4.0], [6.0, 3.6, -5.2], [-10.5, 0, 3.2]
    );
    b.seekerSpawns.push([-1.0, 0, 13.5], [1.0, 0, 13.5], [0.0, 0, 12.0]);
    b.waypoints.push(
      [5.2, 0, 5.0], [1.2, 0, 5.8], [-6.0, 0, 5.2], [-7.0, 0, -1.5], [-10.5, 0, -6.2],
      [2.2, 0, -5.2], [8.2, 0, -5.5], [14.2, 0, -2.0], [14.2, 0, 5.0], [0, 0, 13.5],
      [-7.5, 0, 13.5], [7.5, 0, 13.5], [-7.5, 3.6, -4.2], [4.5, 3.6, -5.5], [2.6, 0, 5.8]
    );

    return {
      ...b,
      bounds: { minX: -13.6, maxX: 16.6, minZ: -9.6, maxZ: 16.6 },
      skyTop: '#5ea2e8', skyMid: '#c8e4fb', fogColor: '#dcecf7', fogNear: 34, fogFar: 90,
      sunColor: '#fff5e4', sunPos: [22, 30, 18]
    };
  }

  // =========================================================================
  // MAP 2 — MODERN SCHOOL (Classrooms, Library, Computer Lab, Playground)
  // =========================================================================
  function buildSchool(P) {
    const b = makeBuilder(P);
    b.addSkyAndVista('#38bdf8', '#bae6fd', '#f0f9ff', P.grass, 130);

    b.addFloor(0, -3, 38, 18, 0, P.schoolTile, 10, 5); // Main building
    b.addFloor(0, 10, 38, 8, -0.02, P.concrete, 9, 2); // Courtyard/Playground apron

    // Outer walls
    b.addWall(-19, -3, 0.35, 4.4, 18.4, 0, P.brick, 6, 1);
    b.addWall(19, -3, 0.35, 4.4, 18.4, 0, P.brick, 6, 1);
    b.addWall(0, -12, 38.4, 4.4, 0.35, 0, P.brick, 12, 1);
    // Front colonnade with open entrance
    b.addWall(-12.5, 6, 13, 4.2, 0.35, 0, P.creamWall, 4, 1);
    b.addWall(12.5, 6, 13, 4.2, 0.35, 0, P.creamWall, 4, 1);
    b.addWall(-5.5, 6, 1.0, 4.2, 0.4, 0, P.slateWall, 1, 1);
    b.addWall(5.5, 6, 1.0, 4.2, 0.4, 0, P.slateWall, 1, 1);

    // Room dividers creating central corridor (z: -1.5 to 2.2)
    b.addWall(-6.5, -6.8, 0.25, 4.2, 10, 0, P.yellowWall, 3, 1); // Classroom A | Library
    b.addWall(6.5, -6.8, 0.25, 4.2, 10, 0, P.sageWall, 3, 1); // Library | Computer Lab
    // Front walls of north rooms with doorways
    b.addWall(-14.5, -1.8, 9, 4.0, 0.25, 0, P.yellowWall, 3, 1);
    b.addWall(-2.5, -1.8, 4.8, 4.0, 0.25, 0, P.creamWall, 2, 1);
    b.addWall(2.5, -1.8, 4.8, 4.0, 0.25, 0, P.creamWall, 2, 1);
    b.addWall(14.5, -1.8, 9, 4.0, 0.25, 0, P.slateWall, 3, 1);

    // Library hardwood floor & warm shelves (counters)
    b.addFloor(0, -6.9, 12.6, 10, 0.01, P.oakFloor, 4, 3, 0.06);
    b.addCounter(-4.6, 0, -7.2, 0.7, 1.9, 4.8, P.walnutWood, P.walnutWood);
    b.addCounter(4.6, 0, -7.2, 0.7, 1.9, 4.8, P.walnutWood, P.walnutWood);
    b.addCounter(0, 0, -10.8, 6.2, 1.8, 0.7, P.walnutWood, P.walnutWood);

    // Chalkboards / Smartboards
    b.addPainting(-12.5, 2.2, -11.75, 0, 4.8, 1.5, '#134e4a', '#115e59');
    b.addPainting(12.5, 2.2, -11.75, 0, 4.2, 1.4, '#0f172a', '#0284c7');

    // Playground border
    b.addRailing(-19, 10, 0.2, 8, 0);
    b.addRailing(19, 10, 0.2, 8, 0);
    b.addRailing(0, 14, 38, 0.2, 0);
    [[-22, 8, 1.3], [22, 6, 1.2], [-16, 17, 1.3], [0, 18, 1.4], [15, 17, 1.2]].forEach(([x, z, s]) => b.addTree(x, z, s));

    // Lighting
    [-12, 0, 12].forEach(x => b.addCeilingLight(x, 4.0, -7, '#f8fafc', 0.85, 18));
    [-10, 0, 10].forEach(x => b.addCeilingLight(x, 4.0, 2.5, '#fff8eb', 0.75, 16));

    // Classroom A (west)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const dx = -16 + c * 3.1, dz = -8.6 + r * 3.2;
        b.addProp('desk', dx, 0, dz, 0, r + c, true, 'Classroom');
        b.addProp('chair', dx, 0, dz + 0.9, Math.PI, r + c, true, 'Classroom');
        if ((r + c) % 2 === 0) b.addProp('books', dx + 0.2, 0.77, dz, 0.2, 0, false, 'Classroom');
      }
    }
    b.addProp('dustbin', -7.6, 0, -10.8, 0, 0, true, 'Classroom');
    b.addProp('fan', -17.5, 0, -4.0, 1.4, 0, true, 'Classroom');

    // Library (center)
    b.addProp('desk', -1.8, 0, -6.2, 0, 0, true, 'Library');
    b.addProp('desk', 1.8, 0, -6.2, 0, 1, true, 'Library');
    b.addProp('office_chair', -1.8, 0, -5.0, Math.PI, 0, true, 'Library');
    b.addProp('office_chair', 1.8, 0, -5.0, Math.PI, 1, true, 'Library');
    b.addProp('books', -1.8, 0.77, -6.2, 0.3, 0, false, 'Library');
    b.addProp('lamp', 1.9, 0.77, -6.3, 0, 0, false, 'Library');
    b.addProp('armchair', -2.8, 0, -9.2, 0.6, 2, true, 'Library');
    b.addProp('armchair', 2.8, 0, -9.2, -0.6, 0, true, 'Library');
    b.addProp('flower_pot', 0, 0, -9.2, 0, 0, true, 'Library');
    b.addProp('clock', -4.6, 1.9, -6.2, 0, 0, false, 'Library');

    // Computer Lab (east)
    for (let i = 0; i < 3; i++) {
      const dx = 9.2 + i * 3.2;
      b.addProp('desk', dx, 0, -9.0, 0, 0, true, 'Computer Lab');
      b.addProp('laptop', dx, 0.77, -9.0, 0, i, false, 'Computer Lab');
      b.addProp('office_chair', dx, 0, -7.8, Math.PI, i, true, 'Computer Lab');
      b.addProp('desk', dx, 0, -4.8, 0, 0, true, 'Computer Lab');
      b.addProp('laptop', dx, 0.77, -4.8, 0, i + 1, false, 'Computer Lab');
      b.addProp('office_chair', dx, 0, -3.6, Math.PI, i + 1, true, 'Computer Lab');
    }
    b.addProp('printer', 17.4, 0, -6.8, -Math.PI / 2, 0, true, 'Computer Lab');
    b.addProp('filing_cabinet', 17.4, 0, -10.5, -Math.PI / 2, 0, true, 'Computer Lab');

    // Main Corridor & Staff Lounge
    b.addProp('flower_pot', -17, 0, 4.4, 0, 0, true, 'Corridor');
    b.addProp('flower_pot', 17, 0, 4.4, 0, 1, true, 'Corridor');
    b.addProp('sofa', -11.5, 0, 4.2, Math.PI, 1, true, 'Staff Lounge');
    b.addProp('coffee_table', -11.5, 0, 2.6, 0, 0, true, 'Staff Lounge');
    b.addProp('mug', -11.3, 0.44, 2.6, 0, 0, false, 'Staff Lounge');
    b.addProp('dustbin', 7.2, 0, 4.8, 0, 0, true, 'Corridor');
    b.addProp('box', 14.5, 0, 4.2, 0.3, 0, true, 'Corridor');
    b.addProp('crate', 15.8, 0, 4.4, -0.2, 0, true, 'Corridor');
    b.addProp('fridge', 11.2, 0, 4.8, Math.PI, 0, true, 'Staff Corner');

    // Playground
    b.addProp('flower_pot', -14, 0, 12.2, 0, 0, true, 'Playground');
    b.addProp('flower_pot', 14, 0, 12.2, 0, 1, true, 'Playground');
    b.addProp('crate', -7.5, 0, 11.5, 0.4, 0, true, 'Playground');
    b.addProp('crate', 7.5, 0, 11.5, -0.4, 0, true, 'Playground');
    b.addProp('chair', -10.5, 0, 12.5, Math.PI, 0, true, 'Playground');
    b.addProp('chair', 10.5, 0, 12.5, Math.PI, 2, true, 'Playground');
    b.addProp('dustbin', 3.2, 0, 12.6, 0, 0, true, 'Playground');

    b.roomZones.push(
      { name: 'Classroom', minX: -19, maxX: -6.5, minZ: -12, maxZ: -1.8 },
      { name: 'Library', minX: -6.5, maxX: 6.5, minZ: -12, maxZ: -1.8 },
      { name: 'Computer Lab', minX: 6.5, maxX: 19, minZ: -12, maxZ: -1.8 },
      { name: 'Main Corridor', minX: -19, maxX: 19, minZ: -1.8, maxZ: 6 },
      { name: 'Playground', minX: -19, maxX: 19, minZ: 6, maxZ: 14 }
    );
    b.hiderSpawns.push([-12.5, 0, -6.5], [0, 0, -8.2], [12.5, 0, -6.8], [-15, 0, 2.0], [15, 0, 2.0], [-9, 0, 10.5], [9, 0, 10.5]);
    b.seekerSpawns.push([-1.2, 0, 11.0], [1.2, 0, 11.0], [0, 0, 12.2]);
    b.waypoints.push([-12, 0, -6], [0, 0, -4.5], [0, 0, -8.5], [12, 0, -6.5], [-12, 0, 1.8], [0, 0, 2.2], [12, 0, 1.8], [0, 0, 10], [-10, 0, 10], [10, 0, 10]);

    return {
      ...b,
      bounds: { minX: -18.5, maxX: 18.5, minZ: -11.5, maxZ: 13.5 },
      skyTop: '#38bdf8', skyMid: '#bae6fd', fogColor: '#e0f2fe', fogNear: 36, fogFar: 92,
      sunColor: '#fff9ed', sunPos: [18, 32, 24]
    };
  }

  // =========================================================================
  // MAP 3 — GRAND SHOPPING MALL (Atrium, Boutiques, Food Court, Ramps)
  // =========================================================================
  function buildMall(P) {
    const b = makeBuilder(P);
    b.addSkyAndVista('#ec4899', '#fbcfe8', '#fef3c7', P.asphalt, 130);

    b.addFloor(0, 0, 42, 30, 0, P.mallTerrazzo, 10, 8);
    // Upper Gallery Wings (east & west balconies)
    b.addFloor(-14, -4, 12, 18, 3.8, P.mallTerrazzo, 4, 6);
    b.addFloor(14, -4, 12, 18, 3.8, P.mallTerrazzo, 4, 6);
    b.addFloor(0, -11, 16, 8, 3.8, P.mallTerrazzo, 5, 3);
    b.addRailing(-8, -4, 0.16, 18, 3.8);
    b.addRailing(8, -4, 0.16, 18, 3.8);
    b.addRailing(0, -7, 16, 0.16, 3.8);

    // Escalator ramps
    b.addRamp(-6.5, 4.5, 2.4, 8.2, 0, 3.8, '-z', P.brushedSteel);
    b.addRamp(6.5, 4.5, 2.4, 8.2, 0, 3.8, '-z', P.brushedSteel);

    // Perimeter walls
    b.addWall(-21, 0, 0.4, 7.6, 30.4, 0, P.creamWall, 8, 2);
    b.addWall(21, 0, 0.4, 7.6, 30.4, 0, P.creamWall, 8, 2);
    b.addWall(0, -15, 42.4, 7.6, 0.4, 0, P.coralWall, 10, 2);
    b.addWall(0, 15, 42.4, 7.6, 0.4, 0, P.slateWall, 10, 2);

    // Boutique dividers on ground
    b.addWall(-14, 2, 12, 3.6, 0.28, 0, P.navyWall, 3, 1);
    b.addWall(14, 2, 12, 3.6, 0.28, 0, P.sageWall, 3, 1);

    // Food court counter
    b.addCounter(0, 0, -12.2, 11.5, 1.02, 1.4, P.coralWall, P.whiteMarble);
    b.addCounter(-16.5, 0, 7.5, 1.2, 0.98, 5.5, P.navyWall, P.whiteMarble); // Boutique desk
    b.addCounter(16.5, 0, 7.5, 1.2, 0.98, 5.5, P.walnutWood, P.whiteMarble); // Cafe desk

    // Skylight lighting
    [-12, 0, 12].forEach(x => b.addCeilingLight(x, 7.3, -2, '#fff0f7', 0.85, 22));
    b.addCeilingLight(0, 3.5, -10, '#fff3d6', 0.9, 18);
    b.addCeilingLight(-14, 7.2, -5, '#e0f2fe', 0.75, 16);
    b.addCeilingLight(14, 7.2, -5, '#fef3c7', 0.75, 16);

    // Central Atrium Plaza
    b.addRug(0, 0.01, 2.0, 7.5, 7.5, P.rugCool);
    b.addProp('flower_pot', -2.8, 0, 2.0, 0, 0, true, 'Atrium');
    b.addProp('flower_pot', 2.8, 0, 2.0, 0, 1, true, 'Atrium');
    b.addProp('flower_pot', 0, 0, 5.0, 0, 0, true, 'Atrium');
    b.addProp('sofa', 0, 0, 0.2, 0, 0, true, 'Atrium');
    b.addProp('sofa', 0, 0, 3.8, Math.PI, 2, true, 'Atrium');
    b.addProp('vase', 0, 0, 2.0, 0, 0, true, 'Atrium');

    // Food Court (north center)
    [-3.6, 0, 3.6].forEach((x, idx) => {
      b.addProp('coffee_table', x, 0, -6.5, 0, idx, true, 'Food Court');
      b.addProp('chair', x - 0.9, 0, -6.5, Math.PI / 2, idx, true, 'Food Court');
      b.addProp('chair', x + 0.9, 0, -6.5, -Math.PI / 2, idx + 1, true, 'Food Court');
      b.addProp('plate', x - 0.2, 0.44, -6.5, 0, idx, false, 'Food Court');
      b.addProp('bottle', x + 0.25, 0.44, -6.4, 0, idx, false, 'Food Court');
    });
    b.addProp('cash_register', -2.6, 1.02, -12.1, 0, 0, false, 'Food Court');
    b.addProp('cash_register', 2.6, 1.02, -12.1, 0, 1, false, 'Food Court');
    b.addProp('fridge', -5.2, 0, -13.6, 0, 0, true, 'Food Court');
    b.addProp('microwave', 4.6, 1.02, -12.2, 0, 0, false, 'Food Court');
    b.addProp('dustbin', 6.5, 0, -10.5, 0, 0, true, 'Food Court');

    // West Boutique & Storage
    b.addProp('cash_register', -16.5, 0.98, 7.5, Math.PI / 2, 0, false, 'Fashion Boutique');
    b.addProp('suitcase', -12.5, 0, 6.5, 0.4, 0, true, 'Fashion Boutique');
    b.addProp('suitcase', -12.5, 0, 8.2, -0.2, 1, true, 'Fashion Boutique');
    b.addProp('sofa', -15.5, 0, 11.8, Math.PI, 2, true, 'Fashion Boutique');
    b.addProp('box', -18.5, 0, -6.0, 0.2, 0, true, 'Storage');
    b.addProp('crate', -18.0, 0, -8.2, -0.1, 0, true, 'Storage');
    b.addProp('tv', -14.2, 0, -11.2, 0, 0, true, 'Electronics Shop');
    b.addProp('washer', -11.5, 0, -11.2, 0, 0, true, 'Electronics Shop');

    // East Cafe & Home Store
    b.addProp('cash_register', 16.5, 0.98, 7.5, -Math.PI / 2, 0, false, 'Home & Cafe');
    b.addProp('kettle', 16.5, 0.98, 5.8, 0, 0, false, 'Home & Cafe');
    b.addProp('mug', 16.6, 0.98, 9.2, 0, 1, false, 'Home & Cafe');
    b.addProp('armchair', 13.0, 0, 8.0, -0.8, 0, true, 'Home & Cafe');
    b.addProp('floor_lamp', 14.5, 0, 11.2, 0, 0, true, 'Home & Cafe');
    b.addProp('bed', 14.5, 0, -8.2, 0, 1, true, 'Showroom');
    b.addProp('sofa', 13.8, 0, -2.5, 0, 3, true, 'Showroom');

    // Upper Gallery
    b.addProp('sofa', -14.5, 3.8, -5.0, Math.PI / 2, 1, true, 'Upper Gallery');
    b.addProp('flower_pot', -10.2, 3.8, -11.2, 0, 0, true, 'Upper Gallery');
    b.addProp('chair', 13.2, 3.8, -8.0, 0.5, 2, true, 'Upper Gallery');
    b.addProp('books', 14.2, 3.8, -4.0, 0.2, 0, false, 'Upper Gallery');
    b.addProp('desk', 0, 3.8, -11.8, 0, 0, true, 'Sky Bridge');
    b.addProp('laptop', 0, 4.57, -11.8, 0, 0, false, 'Sky Bridge');

    b.roomZones.push(
      { name: 'Atrium Plaza', minX: -8, maxX: 8, minZ: -5, maxZ: 14, maxY: 3.6 },
      { name: 'Food Court', minX: -8, maxX: 8, minZ: -15, maxZ: -5, maxY: 3.6 },
      { name: 'Fashion Boutique', minX: -21, maxX: -8, minZ: 2, maxZ: 15, maxY: 3.6 },
      { name: 'Electronics & Storage', minX: -21, maxX: -8, minZ: -15, maxZ: 2, maxY: 3.6 },
      { name: 'Home & Cafe', minX: 8, maxX: 21, minZ: 2, maxZ: 15, maxY: 3.6 },
      { name: 'Furniture Showroom', minX: 8, maxX: 21, minZ: -15, maxZ: 2, maxY: 3.6 },
      { name: 'Upper Gallery', minX: -21, maxX: 21, minZ: -15, maxZ: 15, minY: 3.6 }
    );
    b.hiderSpawns.push([0, 0, -8], [-15, 0, 10], [15, 0, 10], [-14, 0, -6], [14, 0, -6], [-14, 3.8, -2], [14, 3.8, -2]);
    b.seekerSpawns.push([-1.5, 0, 12.2], [1.5, 0, 12.2], [0, 0, 13.0]);
    b.waypoints.push([0, 0, 2], [0, 0, -8], [-14, 0, 8], [14, 0, 8], [-14, 0, -6], [14, 0, -6], [-6.5, 0, 9.5], [6.5, 0, 9.5], [0, 3.8, -10.5]);

    return {
      ...b,
      bounds: { minX: -20.5, maxX: 20.5, minZ: -14.5, maxZ: 14.5 },
      skyTop: '#a21caf', skyMid: '#f5d0fe', fogColor: '#f8e8f8', fogNear: 38, fogFar: 96,
      sunColor: '#fff4fb', sunPos: [14, 34, 16]
    };
  }

  // =========================================================================
  // MAP 4 — APEX OFFICE BUILDING (Reception, Workstations, Conference, Lounge)
  // =========================================================================
  function buildOffice(P) {
    const b = makeBuilder(P);
    b.addSkyAndVista('#0ea5e9', '#bae6fd', '#e2e8f0', P.asphalt, 120);

    b.addFloor(0, 0, 36, 26, 0, P.officeCarpet, 9, 7);
    b.addFloor(0, 8.5, 36, 9, 0.01, P.whiteMarble, 9, 3, 0.06); // Reception marble lobby

    // Outer walls
    b.addWall(-18, 0, 0.4, 4.2, 26.4, 0, P.slateWall, 8, 1);
    b.addWall(18, 0, 0.4, 4.2, 26.4, 0, P.slateWall, 8, 1);
    b.addWall(0, -13, 36.4, 4.2, 0.4, 0, P.navyWall, 10, 1);
    b.addWall(0, 13, 36.4, 4.2, 0.4, 0, P.creamWall, 10, 1);

    // Glass conference room (west-north)
    b.addWall(-7.2, -7.2, 0.2, 3.6, 11.4, 0, P.glass, 1, 1, true);
    b.addWall(-12.5, -1.5, 6.2, 3.6, 0.2, 0, P.glass, 1, 1, true);
    // Archive / storage room (east-north)
    b.addWall(9.2, -7.2, 0.28, 3.8, 11.4, 0, P.creamWall, 3, 1);
    b.addWall(13.8, -1.5, 6.2, 3.8, 0.28, 0, P.creamWall, 2, 1);

    // Reception Desk
    b.addCounter(0, 0, 7.6, 5.2, 1.04, 1.15, P.walnutWood, P.whiteMarble);
    b.addPainting(0, 2.3, -12.75, 0, 4.8, 1.6, '#0f766e', '#38bdf8');
    b.addPainting(17.75, 2.2, 7.5, -Math.PI / 2, 2.4, 1.2, '#1e3a5f', '#14b8a6');

    [-11, 0, 11].forEach(x => {
      b.addCeilingLight(x, 3.95, -6, '#eef8ff', 0.85, 18);
      b.addCeilingLight(x, 3.95, 6, '#fff8eb', 0.78, 18);
    });

    // Open Workstations (center)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const dx = -2.8 + c * 3.8, dz = -8.6 + r * 4.4;
        b.addProp('desk', dx, 0, dz, 0, c, true, 'Workstations');
        b.addProp('laptop', dx, 0.77, dz, 0, r + c, false, 'Workstations');
        b.addProp('office_chair', dx, 0, dz + 1.0, Math.PI, r + c, true, 'Workstations');
        if (c === 1) b.addProp('small_plant', dx + 0.5, 0.77, dz, 0, 0, false, 'Workstations');
      }
    }

    // Conference Room
    b.addProp('desk', -12.6, 0, -7.2, Math.PI / 2, 0, true, 'Conference Room');
    b.addProp('office_chair', -14.0, 0, -7.2, Math.PI / 2, 0, true, 'Conference Room');
    b.addProp('office_chair', -11.2, 0, -7.2, -Math.PI / 2, 1, true, 'Conference Room');
    b.addProp('tv', -12.6, 0, -11.8, 0, 0, true, 'Conference Room');
    b.addProp('flower_pot', -8.8, 0, -11.6, 0, 0, true, 'Conference Room');
    b.addProp('laptop', -12.6, 0.77, -7.2, 0, 0, false, 'Conference Room');

    // Archive / Storage
    b.addProp('filing_cabinet', 11.4, 0, -11.6, 0, 0, true, 'Archive Storage');
    b.addProp('filing_cabinet', 13.0, 0, -11.6, 0, 1, true, 'Archive Storage');
    b.addProp('filing_cabinet', 14.6, 0, -11.6, 0, 2, true, 'Archive Storage');
    b.addProp('printer', 16.4, 0, -7.0, -Math.PI / 2, 0, true, 'Archive Storage');
    b.addProp('box', 12.2, 0, -5.0, 0.25, 0, true, 'Archive Storage');
    b.addProp('box', 13.4, 0, -5.4, -0.2, 1, true, 'Archive Storage');
    b.addProp('crate', 15.8, 0, -3.5, 0, 0, true, 'Archive Storage');

    // Reception & Lounge
    b.addProp('laptop', 0, 1.04, 7.6, Math.PI, 0, false, 'Reception');
    b.addProp('clock', 1.8, 1.04, 7.6, Math.PI, 0, false, 'Reception');
    b.addProp('sofa', -12.2, 0, 8.8, Math.PI / 2, 0, true, 'Lounge');
    b.addProp('sofa', -8.4, 0, 11.0, Math.PI, 3, true, 'Lounge');
    b.addProp('coffee_table', -9.4, 0, 8.2, 0, 1, true, 'Lounge');
    b.addProp('mug', -9.2, 0.44, 8.2, 0, 0, false, 'Lounge');
    b.addProp('floor_lamp', -13.0, 0, 11.2, 0, 0, true, 'Lounge');
    b.addProp('fridge', 15.6, 0, 10.6, -Math.PI / 2, 0, true, 'Break Room');
    b.addProp('dustbin', 13.8, 0, 11.4, 0, 0, true, 'Break Room');
    b.addProp('flower_pot', 16.2, 0, 5.4, 0, 0, true, 'Reception');
    b.addProp('flower_pot', -16.2, 0, 5.4, 0, 1, true, 'Reception');

    b.roomZones.push(
      { name: 'Conference Room', minX: -18, maxX: -7.2, minZ: -13, maxZ: -1.5 },
      { name: 'Workstations', minX: -7.2, maxX: 9.2, minZ: -13, maxZ: 3 },
      { name: 'Archive Storage', minX: 9.2, maxX: 18, minZ: -13, maxZ: -1.5 },
      { name: 'Reception & Lounge', minX: -18, maxX: 18, minZ: 3, maxZ: 13 }
    );
    b.hiderSpawns.push([-13, 0, -9.5], [1.0, 0, -8.8], [13.5, 0, -8.5], [-10.5, 0, 9.5], [12.0, 0, 8.5], [0, 0, 1.5]);
    b.seekerSpawns.push([-1.2, 0, 11.2], [1.2, 0, 11.2], [0, 0, 11.8]);
    b.waypoints.push([-11.5, 0, -5], [0, 0, -6.5], [5.0, 0, -6.5], [13, 0, -7], [-10, 0, 6.5], [0, 0, 5.2], [10, 0, 6.5]);

    return {
      ...b,
      bounds: { minX: -17.5, maxX: 17.5, minZ: -12.5, maxZ: 12.5 },
      skyTop: '#0ea5e9', skyMid: '#bae6fd', fogColor: '#e2ecf5', fogNear: 36, fogFar: 90,
      sunColor: '#f8fcff', sunPos: [20, 28, 20]
    };
  }

  // =========================================================================
  // MAP 5 — HARBOR WAREHOUSE (Containers, Pallet Racks, Mezzanine, Crates)
  // =========================================================================
  function buildWarehouse(P) {
    const b = makeBuilder(P);
    b.addSkyAndVista('#f97316', '#fdba74', '#fef3c7', P.darkConcrete, 130);

    b.addFloor(0, 0, 42, 30, 0, P.concrete, 10, 8);
    // Office Mezzanine
    b.addFloor(14, -9.5, 13, 10, 3.6, P.darkConcrete, 3, 3);
    b.addRailing(7.5, -9.5, 0.16, 10, 3.6);
    b.addRailing(14, -4.5, 13, 0.16, 3.6);
    b.addRamp(11.5, 0, 2.2, 8.8, 0, 3.6, '-z', P.brushedSteel);

    // Steel warehouse walls
    b.addWall(-21, 0, 0.45, 7.6, 30.4, 0, P.darkConcrete, 8, 2);
    b.addWall(21, 0, 0.45, 7.6, 30.4, 0, P.darkConcrete, 8, 2);
    b.addWall(0, -15, 42.4, 7.6, 0.45, 0, P.darkConcrete, 10, 2);
    b.addWall(0, 15, 42.4, 7.6, 0.45, 0, P.darkConcrete, 10, 2);

    // Shipping containers (colorful landmark cover!)
    b.addWall(-11.5, -8.5, 9.2, 3.0, 3.2, 0, P.containerBlue, 3, 1);
    b.addWall(-11.5, 2.2, 9.2, 3.0, 3.2, 0, P.containerRed, 3, 1);
    b.addWall(-1.2, -1.8, 3.2, 3.0, 8.8, 0, P.containerGreen, 3, 1);
    b.addWall(4.8, 7.2, 8.8, 3.0, 3.2, 0, P.containerOrange, 3, 1);

    // Warm high-bay warehouse lamps
    [[-12, -4], [0, -8], [12, 8], [-10, 9], [14, -9]].forEach(([x, z]) => b.addCeilingLight(x, 7.2, z, '#ffedd5', 0.9, 24));

    // Crates, Barrels, Boxes clustered organically
    const clusters = [
      [-17, -12, 'crate'], [-15.8, -12, 'crate'], [-16.4, -10.6, 'box'],
      [-17.2, 9.2, 'barrel'], [-15.9, 9.2, 'barrel'], [-16.5, 10.6, 'barrel'],
      [-6.5, -12.2, 'crate'], [-5.2, -12.2, 'box'], [-3.8, -12.0, 'barrel'],
      [-4.8, 8.2, 'crate'], [-3.6, 8.6, 'box'], [-10.0, 8.8, 'suitcase'],
      [5.0, -7.2, 'barrel'], [6.2, -7.2, 'barrel'], [4.2, -8.6, 'crate'],
      [15.8, 6.2, 'crate'], [17.2, 6.2, 'crate'], [16.5, 8.0, 'box'],
      [18.2, 9.8, 'barrel'], [16.2, 10.6, 'dustbin'], [14.0, 11.8, 'box'],
      [1.8, 1.5, 'crate'], [3.0, 2.2, 'box'], [-6.4, 2.8, 'barrel'],
      [0.8, -11.5, 'filing_cabinet'], [-17.5, -2.5, 'fan']
    ];
    clusters.forEach(([x, z, type], i) => b.addProp(type, x, 0, z, (i * 0.7) % (Math.PI * 2), i, true, 'Cargo Bay'));

    // Office Mezzanine props
    b.addProp('desk', 14.5, 3.6, -11.5, 0, 0, true, 'Mezzanine Office');
    b.addProp('office_chair', 14.5, 3.6, -10.2, Math.PI, 0, true, 'Mezzanine Office');
    b.addProp('laptop', 14.5, 4.37, -11.5, 0, 0, false, 'Mezzanine Office');
    b.addProp('filing_cabinet', 18.2, 3.6, -11.5, -0.5, 0, true, 'Mezzanine Office');
    b.addProp('box', 18.0, 3.6, -7.2, 0.3, 0, true, 'Mezzanine Office');
    b.addProp('dustbin', 10.5, 3.6, -11.8, 0, 0, true, 'Mezzanine Office');

    b.roomZones.push(
      { name: 'Blue & Red Bay', minX: -21, maxX: -4, minZ: -15, maxZ: 6, maxY: 3.4 },
      { name: 'Loading Dock', minX: -21, maxX: 21, minZ: 6, maxZ: 15, maxY: 3.4 },
      { name: 'Container Maze', minX: -4, maxX: 10, minZ: -15, maxZ: 6, maxY: 3.4 },
      { name: 'East Depot', minX: 10, maxX: 21, minZ: -15, maxZ: 15, maxY: 3.4 },
      { name: 'Mezzanine Office', minX: 7.5, maxX: 21, minZ: -15, maxZ: -4.5, minY: 3.4 }
    );
    b.hiderSpawns.push([-16.5, 0, -4], [-11, 0, 9.5], [14, 0, 8], [4, 0, -10.5], [15, 3.6, -8], [-5, 0, 0]);
    b.seekerSpawns.push([-1.5, 0, 12.2], [1.5, 0, 12.2], [0, 0, 13.0]);
    b.waypoints.push([-16, 0, 6], [-15, 0, -3], [-6, 0, -4], [4, 0, -4], [4, 0, -11], [15, 0, 4], [12, 0, 11], [14, 3.6, -8]);

    return {
      ...b,
      bounds: { minX: -20.5, maxX: 20.5, minZ: -14.5, maxZ: 14.5 },
      skyTop: '#ea580c', skyMid: '#fed7aa', fogColor: '#efe2d3', fogNear: 36, fogFar: 94,
      sunColor: '#ffe4c4', sunPos: [-16, 26, 22]
    };
  }

  function build(mapId) {
    const P = T().palette();
    switch (mapId) {
      case 'school': return buildSchool(P);
      case 'mall': return buildMall(P);
      case 'office': return buildOffice(P);
      case 'warehouse': return buildWarehouse(P);
      case 'house':
      default: return buildHouse(P);
    }
  }

  // Ground height lookup considering multiple floors & staircase ramps
  function getFloorHeight(map, x, z, currentY) {
    let best = 0;
    for (let i = 0; i < map.floors.length; i++) {
      const f = map.floors[i];
      if (x >= f.minX - 0.12 && x <= f.maxX + 0.12 && z >= f.minZ - 0.12 && z <= f.maxZ + 0.12) {
        let h = f.y;
        if (f.ramp) {
          const r = f.ramp;
          let t = 0;
          if (r.dir === '-z') t = (f.maxZ - z) / (f.maxZ - f.minZ);
          else if (r.dir === '+z') t = (z - f.minZ) / (f.maxZ - f.minZ);
          else if (r.dir === '+x') t = (x - f.minX) / (f.maxX - f.minX);
          else if (r.dir === '-x') t = (f.maxX - x) / (f.maxX - f.minX);
          t = Math.max(0, Math.min(1, t));
          h = r.yLow + (r.yHigh - r.yLow) * t;
        }
        // Only snap onto elevated surface if player is near or above it
        if (h <= currentY + 0.72 && h > best) best = h;
      }
    }
    return best;
  }

  function getRoomName(map, x, y, z) {
    for (const zDef of map.roomZones) {
      if (x >= zDef.minX && x <= zDef.maxX && z >= zDef.minZ && z <= zDef.maxZ) {
        if (zDef.minY !== undefined && y < zDef.minY) continue;
        if (zDef.maxY !== undefined && y > zDef.maxY) continue;
        return zDef.name;
      }
    }
    return 'Grounds';
  }

  return { build, getFloorHeight, getRoomName };
})();
