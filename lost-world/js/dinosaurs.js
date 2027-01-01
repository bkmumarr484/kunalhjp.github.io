/* ==========================================================================
   LOST WORLD — 7 Articulated 3D Dinosaur Species & Living Ecosystem AI
   Wander, graze, drink, rest, sleep, roar, hunt, fight, flee & smart chase
   ========================================================================== */

window.LostDinosaurs = (() => {
  'use strict';

  const T = window.LostTerrain;

  const SPECIES = {
    trex: {
      name: 'Tyrannosaurus Rex',
      diet: 'carnivore',
      scale: 1.0,
      speedWalk: 4.5,
      speedRun: 11.4,
      detectRange: 44,
      aggroRange: 26,
      attackRange: 5.5,
      chaseDuration: 11.5,
      radius: 2.8,
      roarPitch: 0.72,
      color: 0x4b5c34,
      accent: 0x2c3621,
      belly: 0x9b9267
    },
    raptor: {
      name: 'Velociraptor',
      diet: 'carnivore',
      scale: 1.0,
      speedWalk: 5.5,
      speedRun: 13.0,
      detectRange: 34,
      aggroRange: 20,
      attackRange: 3.4,
      chaseDuration: 8.5,
      radius: 1.3,
      roarPitch: 1.85,
      color: 0x7c5a38,
      accent: 0x2e2318,
      belly: 0xcab693
    },
    triceratops: {
      name: 'Triceratops',
      diet: 'herbivore',
      territorial: true,
      scale: 1.0,
      speedWalk: 3.4,
      speedRun: 9.2,
      detectRange: 24,
      aggroRange: 11,
      attackRange: 4.2,
      chaseDuration: 6.5,
      radius: 2.4,
      roarPitch: 0.95,
      color: 0x6c6047,
      accent: 0x463c2c,
      belly: 0xa59675
    },
    brachiosaurus: {
      name: 'Brachiosaurus',
      diet: 'herbivore',
      peaceful: true,
      scale: 1.0,
      speedWalk: 2.4,
      speedRun: 3.8,
      detectRange: 30,
      aggroRange: 0,
      attackRange: 0,
      chaseDuration: 0,
      radius: 3.6,
      roarPitch: 0.55,
      color: 0x5f7454,
      accent: 0x3e4f36,
      belly: 0x9ca985
    },
    stegosaurus: {
      name: 'Stegosaurus',
      diet: 'herbivore',
      territorial: true,
      scale: 1.0,
      speedWalk: 2.7,
      speedRun: 6.4,
      detectRange: 18,
      aggroRange: 8,
      attackRange: 3.8,
      chaseDuration: 4.5,
      radius: 2.2,
      roarPitch: 1.05,
      color: 0x5a6e42,
      accent: 0xb86d3b,
      belly: 0x999d70
    },
    parasaurolophus: {
      name: 'Parasaurolophus',
      diet: 'herbivore',
      timid: true,
      scale: 1.0,
      speedWalk: 3.8,
      speedRun: 10.6,
      detectRange: 28,
      aggroRange: 0,
      attackRange: 0,
      chaseDuration: 0,
      radius: 1.8,
      roarPitch: 1.25,
      color: 0x46766d,
      accent: 0xbf7d45,
      belly: 0xa8c2aa
    },
    ankylosaurus: {
      name: 'Ankylosaurus',
      diet: 'herbivore',
      territorial: true,
      scale: 1.0,
      speedWalk: 2.4,
      speedRun: 5.5,
      detectRange: 16,
      aggroRange: 7.5,
      attackRange: 3.5,
      chaseDuration: 4.0,
      radius: 2.1,
      roarPitch: 0.85,
      color: 0x5a4f44,
      accent: 0x8f7a60,
      belly: 0x998e7a
    }
  };

  function mat(col, rough = 0.78) {
    return new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: 0.04 });
  }

  function makeBox(w, h, d, col) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(col));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function makeEye(x, y, z, r = 0.14) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc640 }));
    e.position.set(x, y, z);
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 6, 5), new THREE.MeshBasicMaterial({ color: 0x0b0a08 }));
    p.position.set(x + (x > 0 ? 0.03 : -0.03), y, z + r * 0.7);
    return [e, p];
  }

  function buildDinoModel(type) {
    const spec = SPECIES[type];
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    let headPivot = new THREE.Group();
    let jawPivot = new THREE.Group();
    let tailPivot = new THREE.Group();
    const legs = [];

    if (type === 'trex') {
      const torso = makeBox(2.5, 2.4, 4.6, spec.color);
      torso.position.set(0, 4.2, 0);
      body.add(torso);
      const belly = makeBox(2.0, 0.7, 3.8, spec.belly);
      belly.position.set(0, 3.0, 0.1);
      body.add(belly);

      // Tiny arms
      [-1, 1].forEach((s) => {
        const arm = makeBox(0.32, 1.0, 0.45, spec.accent);
        arm.position.set(s * 1.15, 3.55, 1.9);
        arm.rotation.x = 0.7;
        body.add(arm);
      });

      // Head + opening jaw
      headPivot.position.set(0, 5.1, 2.4);
      const neck = makeBox(1.5, 1.7, 1.7, spec.color);
      neck.position.set(0, 0.1, 0.4);
      headPivot.add(neck);
      const skull = makeBox(1.8, 1.4, 2.6, spec.color);
      skull.position.set(0, 0.85, 1.6);
      headPivot.add(skull);
      const snout = makeBox(1.5, 0.9, 1.4, spec.accent);
      snout.position.set(0, 0.7, 3.2);
      headPivot.add(snout);
      makeEye(0.92, 1.15, 2.0, 0.16).forEach((m) => headPivot.add(m));
      makeEye(-0.92, 1.15, 2.0, 0.16).forEach((m) => headPivot.add(m));

      jawPivot.position.set(0, 0.25, 1.1);
      const jaw = makeBox(1.45, 0.55, 2.45, spec.belly);
      jaw.position.set(0, -0.1, 1.35);
      jawPivot.add(jaw);
      headPivot.add(jawPivot);
      body.add(headPivot);

      // Heavy counterbalancing tail
      tailPivot.position.set(0, 4.3, -2.3);
      const t1 = makeBox(1.5, 1.4, 3.6, spec.color); t1.position.set(0, 0, -1.7); tailPivot.add(t1);
      const t2 = makeBox(0.9, 0.85, 3.4, spec.accent); t2.position.set(0, -0.1, -4.8); tailPivot.add(t2);
      body.add(tailPivot);

      // Muscular Legs
      [-1, 1].forEach((s) => {
        const leg = new THREE.Group();
        leg.position.set(s * 1.15, 3.6, -0.4);
        const thigh = makeBox(0.95, 2.1, 1.5, spec.color); thigh.position.y = -0.8; leg.add(thigh);
        const shin = makeBox(0.65, 2.0, 0.75, spec.accent); shin.position.set(0, -2.4, -0.2); leg.add(shin);
        const foot = makeBox(1.05, 0.45, 1.65, spec.accent); foot.position.set(0, -3.4, 0.35); leg.add(foot);
        body.add(leg);
        legs.push(leg);
      });
    } else if (type === 'raptor') {
      const torso = makeBox(0.95, 0.9, 2.15, spec.color);
      torso.position.set(0, 1.75, 0);
      body.add(torso);
      headPivot.position.set(0, 2.25, 1.1);
      const neck = makeBox(0.5, 0.9, 0.55, spec.color); neck.rotation.x = 0.35; neck.position.set(0, 0.25, 0.2); headPivot.add(neck);
      const skull = makeBox(0.58, 0.52, 1.25, spec.color); skull.position.set(0, 0.65, 0.8); headPivot.add(skull);
      const crest = makeBox(0.18, 0.35, 0.75, 0xd45a38); crest.position.set(0, 1.0, 0.55); crest.rotation.x = -0.4; headPivot.add(crest);
      makeEye(0.3, 0.72, 0.95, 0.08).forEach((m) => headPivot.add(m));
      makeEye(-0.3, 0.72, 0.95, 0.08).forEach((m) => headPivot.add(m));
      jawPivot.position.set(0, 0.45, 0.55);
      const jaw = makeBox(0.46, 0.22, 0.9, spec.belly); jaw.position.set(0, 0, 0.45); jawPivot.add(jaw);
      headPivot.add(jawPivot);
      body.add(headPivot);

      tailPivot.position.set(0, 1.8, -1.05);
      const tail = makeBox(0.42, 0.36, 3.2, spec.accent); tail.position.set(0, 0.05, -1.55); tailPivot.add(tail);
      body.add(tailPivot);

      [-1, 1].forEach((s) => {
        const leg = new THREE.Group();
        leg.position.set(s * 0.48, 1.5, -0.1);
        const l1 = makeBox(0.3, 1.0, 0.5, spec.color); l1.position.y = -0.45; leg.add(l1);
        const l2 = makeBox(0.24, 0.9, 0.28, spec.accent); l2.position.set(0, -1.1, 0.05); leg.add(l2);
        body.add(leg);
        legs.push(leg);
      });
    } else if (type === 'brachiosaurus') {
      // Towering majestic gentle giant!
      const torso = makeBox(4.0, 3.8, 7.2, spec.color);
      torso.position.set(0, 5.8, 0);
      torso.rotation.x = -0.18;
      body.add(torso);

      headPivot.position.set(0, 7.6, 3.0);
      const neck = makeBox(1.45, 11.5, 1.75, spec.color);
      neck.position.set(0, 5.0, 2.2);
      neck.rotation.x = 0.42;
      headPivot.add(neck);
      const skull = makeBox(1.5, 1.3, 2.4, spec.accent);
      skull.position.set(0, 10.1, 4.9);
      headPivot.add(skull);
      body.add(headPivot);

      tailPivot.position.set(0, 4.6, -3.5);
      const tail = makeBox(1.8, 1.6, 7.5, spec.accent);
      tail.position.set(0, -0.8, -3.5);
      tail.rotation.x = -0.22;
      tailPivot.add(tail);
      body.add(tailPivot);

      const legCoords = [[-1.5, 5.4, 2.4, 5.6], [1.5, 5.4, 2.4, 5.6], [-1.5, 4.5, -2.4, 4.6], [1.5, 4.5, -2.4, 4.6]];
      legCoords.forEach(([lx, ly, lz, lh]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        const col = makeBox(1.25, lh, 1.3, spec.accent);
        col.position.y = -lh / 2;
        leg.add(col);
        body.add(leg);
        legs.push(leg);
      });
    } else if (type === 'triceratops') {
      const torso = makeBox(2.6, 2.1, 4.4, spec.color);
      torso.position.set(0, 2.4, 0);
      body.add(torso);
      headPivot.position.set(0, 2.6, 2.2);
      const frill = makeBox(2.7, 2.4, 0.45, spec.accent);
      frill.position.set(0, 0.75, 0.25);
      frill.rotation.x = -0.35;
      headPivot.add(frill);
      const skull = makeBox(1.5, 1.2, 2.1, spec.color);
      skull.position.set(0, 0.05, 1.15);
      headPivot.add(skull);
      [-0.55, 0.55].forEach((ox) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.75, 8), mat(0xe6dfc8, 0.5));
        horn.rotation.x = Math.PI / 2 - 0.15;
        horn.position.set(ox, 0.68, 1.85);
        headPivot.add(horn);
      });
      const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 8), mat(0xe6dfc8, 0.5));
      noseHorn.rotation.x = Math.PI / 2 - 0.65;
      noseHorn.position.set(0, 0.42, 2.15);
      headPivot.add(noseHorn);
      body.add(headPivot);

      tailPivot.position.set(0, 2.2, -2.2);
      const tail = makeBox(1.0, 0.9, 3.0, spec.accent);
      tail.position.set(0, -0.25, -1.4);
      tailPivot.add(tail);
      body.add(tailPivot);

      [[-1.05, 1.8, 1.4], [1.05, 1.8, 1.4], [-1.05, 1.8, -1.4], [1.05, 1.8, -1.4]].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        const m = makeBox(0.85, 1.85, 0.9, spec.accent); m.position.y = -0.9; leg.add(m);
        body.add(leg);
        legs.push(leg);
      });
    } else if (type === 'stegosaurus') {
      const torso = makeBox(2.3, 2.2, 4.6, spec.color);
      torso.position.set(0, 2.35, 0);
      body.add(torso);
      // Alternating diamond dorsal plates
      for (let i = 0; i < 6; i++) {
        const plate = new THREE.Mesh(new THREE.OctahedronGeometry(0.75 - Math.abs(i - 2.5) * 0.1, 0), mat(spec.accent, 0.6));
        plate.scale.set(0.28, 1.25, 0.85);
        plate.position.set(i % 2 === 0 ? -0.35 : 0.35, 3.9, 1.75 - i * 0.72);
        body.add(plate);
      }
      headPivot.position.set(0, 2.0, 2.3);
      const head = makeBox(0.9, 0.8, 1.6, spec.color); head.position.set(0, -0.2, 0.9); headPivot.add(head);
      body.add(headPivot);

      tailPivot.position.set(0, 2.1, -2.3);
      const tail = makeBox(0.85, 0.8, 3.2, spec.color); tail.position.set(0, -0.1, -1.5); tailPivot.add(tail);
      [-0.4, 0.4].forEach((ox) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.0, 6), mat(0xe6dfc8));
        sp.position.set(ox, 0.35, -2.7);
        sp.rotation.z = ox < 0 ? 0.65 : -0.65;
        tailPivot.add(sp);
      });
      body.add(tailPivot);

      [[-0.95, 1.7, 1.3], [0.95, 1.7, 1.3], [-0.95, 1.85, -1.3], [0.95, 1.85, -1.3]].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        const m = makeBox(0.78, ly + 0.1, 0.82, spec.belly); m.position.y = -ly / 2; leg.add(m);
        body.add(leg);
        legs.push(leg);
      });
    } else if (type === 'parasaurolophus') {
      const torso = makeBox(1.8, 1.8, 3.9, spec.color);
      torso.position.set(0, 2.6, 0);
      body.add(torso);
      headPivot.position.set(0, 3.3, 1.8);
      const neck = makeBox(0.9, 1.8, 1.0, spec.color); neck.rotation.x = 0.35; neck.position.set(0, 0.6, 0.4); headPivot.add(neck);
      const skull = makeBox(0.9, 0.85, 1.65, spec.color); skull.position.set(0, 1.45, 1.0); headPivot.add(skull);
      const crest = makeBox(0.32, 0.42, 1.9, spec.accent); crest.rotation.x = 0.42; crest.position.set(0, 1.88, 0.15); headPivot.add(crest);
      body.add(headPivot);

      tailPivot.position.set(0, 2.5, -1.9);
      const tail = makeBox(0.75, 0.72, 3.8, spec.accent); tail.position.set(0, -0.2, -1.8); tailPivot.add(tail);
      body.add(tailPivot);

      [[-0.75, 2.0, -0.4], [0.75, 2.0, -0.4], [-0.7, 1.6, 1.3], [0.7, 1.6, 1.3]].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        const m = makeBox(0.62, ly, 0.68, spec.belly); m.position.y = -ly / 2; leg.add(m);
        body.add(leg);
        legs.push(leg);
      });
    } else {
      // Ankylosaurus
      const shell = makeBox(2.9, 1.25, 4.1, spec.color);
      shell.position.set(0, 1.55, 0);
      body.add(shell);
      const armor = makeBox(2.5, 0.45, 3.6, spec.accent);
      armor.position.set(0, 2.3, 0);
      body.add(armor);
      headPivot.position.set(0, 1.4, 2.1);
      const skull = makeBox(1.2, 0.85, 1.35, spec.accent); skull.position.set(0, 0, 0.6); headPivot.add(skull);
      body.add(headPivot);

      tailPivot.position.set(0, 1.45, -2.0);
      const tail = makeBox(0.65, 0.55, 2.9, spec.color); tail.position.set(0, -0.1, -1.4); tailPivot.add(tail);
      const club = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), mat(0xdfd5c0, 0.6));
      club.position.set(0, -0.1, -2.85);
      tailPivot.add(club);
      body.add(tailPivot);

      [[-1.15, 1.15, 1.35], [1.15, 1.15, 1.35], [-1.15, 1.15, -1.35], [1.15, 1.15, -1.35]].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Group();
        leg.position.set(lx, ly, lz);
        const m = makeBox(0.75, 1.15, 0.78, spec.belly); m.position.y = -0.58; leg.add(m);
        body.add(leg);
        legs.push(leg);
      });
    }

    return { root, body, headPivot, jawPivot, tailPivot, legs };
  }

  function spawnPopulation(scene) {
    const dinos = [];
    const roster = [
      // Iconic T-Rex territories (kept away from immediate spawn so opening view is serene!)
      ['trex', -64, -10], ['trex', 58, -110], ['trex', -120, 48], ['trex', 12, -165],
      // Raptor packs (Swamp & Forest edges)
      ['raptor', -145, -5], ['raptor', -154, -14], ['raptor', -138, 8],
      ['raptor', -82, 92], ['raptor', -72, 102],
      // Brachiosaurus peaceful herds visible right across Emerald Lake & Plains!
      ['brachiosaurus', 18, -55], ['brachiosaurus', 36, -64],
      ['brachiosaurus', 135, 35], ['brachiosaurus', 155, 58], ['brachiosaurus', 202, -160],
      // Triceratops herds & nest guards
      ['triceratops', 125, 86], ['triceratops', 142, 98], ['triceratops', 168, 28], ['triceratops', 54, 18],
      // Stegosaurus
      ['stegosaurus', -46, 56], ['stegosaurus', 95, 10], ['stegosaurus', 194, -178],
      // Parasaurolophus drinking herds by lake & river
      ['parasaurolophus', -26, 12], ['parasaurolophus', -34, 4], ['parasaurolophus', 28, -4],
      ['parasaurolophus', 112, 42], ['parasaurolophus', 222, -170],
      // Ankylosaurus
      ['ankylosaurus', -172, -32], ['ankylosaurus', 78, -55], ['ankylosaurus', 152, -18]
    ];

    roster.forEach(([type, x, z], i) => {
      const spec = SPECIES[type];
      const model = buildDinoModel(type);
      const y = T.getHeight(x, z);
      model.root.position.set(x, y, z);
      const yaw = Math.random() * Math.PI * 2;
      model.root.rotation.y = yaw;
      scene.add(model.root);

      dinos.push({
        id: `${type}-${i}`,
        type,
        spec,
        model,
        homeX: x,
        homeZ: z,
        x, y, z,
        yaw,
        targetX: x + (Math.random() - 0.5) * 32,
        targetZ: z + (Math.random() - 0.5) * 32,
        state: ['wander', 'graze', 'look_around', 'rest'][i % 4],
        stateTimer: 2 + Math.random() * 8,
        chaseTimer: 0,
        searchTimer: 0,
        roarCooldown: Math.random() * 14,
        attackCooldown: 0,
        animPhase: Math.random() * 10,
        prey: null,
        lastSeenX: x,
        lastSeenZ: z
      });
    });

    return dinos;
  }

  function hasLineOfSight(a, px, pz, colliders) {
    const dx = px - a.x;
    const dz = pz - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 6) return true;
    const nx = dx / len;
    const nz = dz / len;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.r < 1.1) continue;
      const vx = c.x - a.x;
      const vz = c.z - a.z;
      const proj = vx * nx + vz * nz;
      if (proj <= 0 || proj >= len) continue;
      const perp = Math.abs(vx * -nz + vz * nx);
      if (perp < c.r * 0.9) return false;
    }
    return true;
  }

  function moveToward(d, tx, tz, speed, dt) {
    const dx = tx - d.x;
    const dz = tz - d.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.8) return true;
    const desiredYaw = Math.atan2(dx, dz);
    let diff = desiredYaw - d.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    d.yaw += diff * Math.min(1, dt * 4.5);

    const step = Math.min(dist, speed * dt);
    const nx = d.x + Math.sin(d.yaw) * step;
    const nz = d.z + Math.cos(d.yaw) * step;
    const nh = T.getHeight(nx, nz);
    // Keep away from deep lava peak & extreme slopes
    if (nh > 46 || T.getSlope(nx, nz) > 0.95) return true;
    d.x = nx;
    d.z = nz;
    d.y = Math.max(T.WATER_LEVEL - 0.85, nh);
    return false;
  }

  function updateDinosaurs(dinos, dt, time, player, colliders, audio, onPlayerHit, onDinoEvent) {
    const playerHidden = player.crouching || player.stealthActive;

    for (let i = 0; i < dinos.length; i++) {
      const d = dinos[i];
      const sp = d.spec;
      d.stateTimer -= dt;
      d.roarCooldown -= dt;
      d.attackCooldown -= dt;

      const distToPlayer = Math.hypot(player.x - d.x, player.z - d.z);
      const effectiveDetect = playerHidden ? sp.detectRange * 0.45 : sp.detectRange;
      const canSeePlayer = distToPlayer < effectiveDetect && hasLineOfSight(d, player.x, player.z, colliders);

      // Player Detection & Escalation (varies realistically by species!)
      if (d.state !== 'chase' && d.state !== 'search' && d.state !== 'return_home' && d.state !== 'attack') {
        if (sp.diet === 'carnivore' && canSeePlayer && distToPlayer < sp.aggroRange && !player.stealthActive) {
          d.state = 'alert';
          d.stateTimer = 1.65;
          d.lastSeenX = player.x;
          d.lastSeenZ = player.z;
          if (d.roarCooldown <= 0) {
            audio.playDinoCall(d.type, d.x, d.z, player.x, player.z, player.yaw);
            d.roarCooldown = 9;
          }
          onDinoEvent(d.type === 'trex' ? '⚠️ A T-Rex has spotted you!' : '⚠️ Velociraptors noticed you!');
        } else if (sp.territorial && canSeePlayer && distToPlayer < sp.aggroRange && !player.stealthActive) {
          d.state = 'chase';
          d.chaseTimer = sp.chaseDuration;
          d.lastSeenX = player.x;
          d.lastSeenZ = player.z;
          audio.playDinoCall(d.type, d.x, d.z, player.x, player.z, player.yaw);
        } else if (sp.timid && canSeePlayer && distToPlayer < 16) {
          d.state = 'flee';
          d.stateTimer = 4.5;
          d.targetX = d.x - (player.x - d.x) * 2.5;
          d.targetZ = d.z - (player.z - d.z) * 2.5;
        }
      }

      // State Machine Execution
      let speed = 0;
      let sleeping = false;
      let roaring = false;
      let grazing = false;

      if (d.state === 'alert') {
        roaring = true;
        d.yaw = Math.atan2(player.x - d.x, player.z - d.z);
        if (d.stateTimer <= 0) {
          if (distToPlayer < sp.detectRange && !player.stealthActive) {
            d.state = 'chase';
            d.chaseTimer = sp.chaseDuration;
          } else {
            d.state = 'wander';
            d.stateTimer = 4;
          }
        }
      } else if (d.state === 'chase') {
        d.chaseTimer -= dt;
        speed = sp.speedRun;
        if (canSeePlayer && !player.stealthActive) {
          d.lastSeenX = player.x;
          d.lastSeenZ = player.z;
        }
        moveToward(d, d.lastSeenX, d.lastSeenZ, speed, dt);

        if (d.type === 'trex' && Math.sin(time * 7 + d.animPhase) > 0.94 && distToPlayer < 55) {
          audio.playFootstepHeavy(d.x, d.z, player.x, player.z, player.yaw);
        }

        if (distToPlayer < sp.attackRange && d.attackCooldown <= 0 && !player.stealthActive) {
          d.attackCooldown = 2.0;
          roaring = true;
          audio.playDinoCall(d.type, d.x, d.z, player.x, player.z, player.yaw);
          onPlayerHit(sp.name);
        } else if (d.chaseTimer <= 0 || distToPlayer > sp.detectRange * 1.48 || (player.stealthActive && !canSeePlayer)) {
          d.state = 'search';
          d.searchTimer = 4.0;
        }
      } else if (d.state === 'search') {
        d.searchTimer -= dt;
        d.yaw += Math.sin(time * 2.2) * dt * 1.2;
        if (d.searchTimer <= 0) {
          d.state = 'return_home';
          d.targetX = d.homeX;
          d.targetZ = d.homeZ;
        }
      } else if (d.state === 'return_home') {
        speed = sp.speedWalk * 1.15;
        if (moveToward(d, d.homeX, d.homeZ, speed, dt)) {
          d.state = 'wander';
          d.stateTimer = 5;
        }
      } else if (d.state === 'hunt' && d.prey) {
        const pd = Math.hypot(d.prey.x - d.x, d.prey.z - d.z);
        if (pd > 42 || d.stateTimer <= 0) {
          d.prey = null;
          d.state = 'wander';
          d.stateTimer = 5;
        } else {
          speed = sp.speedRun * 0.9;
          moveToward(d, d.prey.x, d.prey.z, speed, dt);
          if (pd < sp.attackRange + 1.5) {
            roaring = true;
            audio.playDinoCall(d.type, d.x, d.z, player.x, player.z, player.yaw);
            // Prey escapes dynamically!
            d.prey.state = 'flee';
            d.prey.stateTimer = 6.0;
            d.prey.targetX = d.prey.x + (d.prey.x - d.x) * 4;
            d.prey.targetZ = d.prey.z + (d.prey.z - d.z) * 4;
            d.prey = null;
            d.state = 'roar';
            d.stateTimer = 2.2;
          }
        }
      } else if (d.state === 'flee') {
        speed = sp.speedRun;
        if (moveToward(d, d.targetX, d.targetZ, speed, dt) || d.stateTimer <= 0) {
          d.state = 'wander';
          d.stateTimer = 5;
        }
      } else if (d.state === 'roar') {
        roaring = true;
        if (d.stateTimer <= 0) {
          d.state = 'wander';
          d.stateTimer = 5 + Math.random() * 5;
        }
      } else if (d.state === 'graze' || d.state === 'drink') {
        grazing = true;
        if (d.stateTimer <= 0) {
          d.state = 'wander';
          d.stateTimer = 6 + Math.random() * 6;
        }
      } else if (d.state === 'sleep') {
        sleeping = true;
        if (d.stateTimer <= 0) {
          d.state = 'look_around';
          d.stateTimer = 3.5;
        }
      } else if (d.state === 'look_around' || d.state === 'rest') {
        d.yaw += Math.sin(time * 0.9 + d.animPhase) * dt * 0.35;
        if (d.stateTimer <= 0) {
          d.state = 'wander';
          d.stateTimer = 6 + Math.random() * 8;
        }
      } else {
        // Default: Wander peacefully around home territory
        speed = sp.speedWalk;
        const arrived = moveToward(d, d.targetX, d.targetZ, speed, dt);
        if (arrived || d.stateTimer <= 0) {
          // Occasional natural dino-vs-dino hunting encounter!
          if (sp.diet === 'carnivore' && Math.random() < 0.14) {
            const target = dinos.find((o) => o.spec.diet === 'herbivore' && Math.hypot(o.x - d.x, o.z - d.z) < 38 && o.type !== 'brachiosaurus');
            if (target) {
              d.prey = target;
              d.state = 'hunt';
              d.stateTimer = 9;
              if (distToPlayer < 85) {
                audio.playDinoCall(d.type, d.x, d.z, player.x, player.z, player.yaw);
              }
              continue;
            }
          }
          const roll = Math.random();
          if (roll < 0.2) { d.state = 'graze'; d.stateTimer = 4 + Math.random() * 4; }
          else if (roll < 0.34) { d.state = 'sleep'; d.stateTimer = 6 + Math.random() * 6; }
          else if (roll < 0.5) { d.state = 'look_around'; d.stateTimer = 3 + Math.random() * 3; }
          else if (roll < 0.58 && d.roarCooldown <= 0) {
            d.state = 'roar';
            d.stateTimer = 2.1;
            d.roarCooldown = 16;
            if (distToPlayer < 75) audio.playDinoCall(d.type, d.x, d.z, player.x, player.z, player.yaw);
          } else {
            d.state = 'wander';
            d.targetX = d.homeX + (Math.random() - 0.5) * 44;
            d.targetZ = d.homeZ + (Math.random() - 0.5) * 44;
            d.stateTimer = 8 + Math.random() * 7;
          }
        }
      }

      // LOD Distance Culling & Smooth Skeleton Animation
      const m = d.model;
      m.root.position.set(d.x, d.y, d.z);
      m.root.rotation.y = d.yaw;
      if (distToPlayer > 260) {
        m.root.visible = false;
        continue;
      }
      m.root.visible = true;

      d.animPhase += dt * (speed > 0 ? speed * 1.15 : 1.5);
      const bodyDrop = sleeping ? -0.85 : 0;
      m.body.position.y += (bodyDrop - m.body.position.y) * Math.min(1, dt * 4);
      m.tailPivot.rotation.y = Math.sin(d.animPhase * 0.85) * (speed > 0 ? 0.28 : 0.1);
      m.headPivot.rotation.x = grazing ? 0.48 + Math.sin(time * 2.5) * 0.1 : (roaring ? -0.25 : Math.sin(time * 1.4 + d.animPhase) * 0.06);
      m.jawPivot.rotation.x = roaring ? 0.46 : 0;

      m.legs.forEach((leg, li) => {
        const swing = speed > 0 ? Math.sin(d.animPhase + (li % 2 === 0 ? 0 : Math.PI)) * 0.46 : 0;
        leg.rotation.x = swing;
      });
    }
  }

  return { SPECIES, spawnPopulation, updateDinosaurs };
})();
