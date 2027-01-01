/* ==========================================================================
   COSMIC RACER — 5 Distinct Procedural 3D Spaceship Models (Three.js)
   Each ship has sculpted cute silhouette, glossy visor, wings, thrusters, & FX
   ========================================================================== */

window.CosmicShips = (() => {
  'use strict';

  function makeMat(color, opts = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.24,
      metalness: opts.metalness ?? 0.38,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1
    });
  }

  function addCockpit(group, y, z, sx = 0.56, sy = 0.46, sz = 0.85, color = 0x7df6ff) {
    const domeGeo = new THREE.SphereGeometry(0.62, 24, 18);
    const domeMat = makeMat(color, {
      roughness: 0.08,
      metalness: 0.72,
      emissive: color,
      emissiveIntensity: 0.32
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.scale.set(sx, sy, sz);
    dome.position.set(0, y, z);
    dome.castShadow = true;
    group.add(dome);

    // Cute glossy highlight glint on canopy
    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 })
    );
    glint.scale.set(1.1, 0.5, 0.8);
    glint.position.set(-0.16, y + 0.19, z + 0.24);
    group.add(glint);
  }

  function addThrusterFlame(group, x, y, z, radius, len, color) {
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.95, radius * 1.15, 0.32, 16),
      makeMat(0x2a2640, { roughness: 0.4, metalness: 0.7 })
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(x, y, z - 0.08);
    group.add(nozzle);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.92, len, 14),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.92
      })
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(x, y, z + len * 0.5);
    group.add(flame);

    const core = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.5, len * 0.62, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
    );
    core.rotation.x = -Math.PI / 2;
    core.position.set(x, y, z + len * 0.34);
    group.add(core);

    return flame;
  }

  function buildShip(shipConfig) {
    const group = new THREE.Group();
    const flames = [];
    let halo = null;
    let rainbowMeshes = [];

    const primaryMat = makeMat(shipConfig.primary, { roughness: 0.2, metalness: 0.35 });
    const secondaryMat = makeMat(shipConfig.secondary, { roughness: 0.26, metalness: 0.25 });
    const accentMat = makeMat(shipConfig.accent, {
      roughness: 0.16,
      metalness: 0.5,
      emissive: shipConfig.accent,
      emissiveIntensity: 0.55
    });

    if (shipConfig.id === 'pink-starship') {
      // Cute plump rounded saucer-cruiser with heart-like swept wings
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.76, 28, 22), primaryMat);
      body.scale.set(1.05, 0.58, 1.55);
      body.castShadow = true;
      group.add(body);

      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.075, 12, 32), secondaryMat);
      stripe.rotation.x = Math.PI / 2;
      stripe.scale.set(1.08, 1.48, 0.8);
      stripe.position.y = -0.02;
      group.add(stripe);

      addCockpit(group, 0.28, -0.18, 0.72, 0.52, 0.92, shipConfig.accent);

      // Cute cheek-wings
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), secondaryMat);
        wing.scale.set(1.45, 0.18, 0.85);
        wing.position.set(side * 0.95, -0.06, 0.28);
        wing.rotation.y = side * -0.35;
        wing.rotation.z = side * -0.12;
        wing.castShadow = true;
        group.add(wing);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), accentMat);
        tip.position.set(side * 1.52, -0.02, 0.36);
        group.add(tip);

        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 12), primaryMat);
        fin.position.set(side * 0.68, 0.34, 0.62);
        fin.rotation.z = side * -0.38;
        fin.rotation.x = 0.28;
        group.add(fin);
      });

      // Nose bumper
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), accentMat);
      nose.scale.set(1.1, 0.65, 1.0);
      nose.position.set(0, -0.04, -1.16);
      group.add(nose);

      flames.push(addThrusterFlame(group, -0.32, -0.04, 1.08, 0.2, 0.9, shipConfig.engine));
      flames.push(addThrusterFlame(group, 0.32, -0.04, 1.08, 0.2, 0.9, shipConfig.engine));
    } else if (shipConfig.id === 'blue-comet') {
      // Sleek darting cyan comet with forward needle nose and swept delta wings
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.55, 20), primaryMat);
      body.rotation.x = -Math.PI / 2;
      body.scale.set(1.0, 1.0, 0.56);
      body.position.z = -0.12;
      body.castShadow = true;
      group.add(body);

      const core = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 18), secondaryMat);
      core.scale.set(0.95, 0.48, 1.2);
      core.position.z = 0.55;
      group.add(core);

      addCockpit(group, 0.26, 0.02, 0.54, 0.42, 1.05, 0x1a38a8);

      [-1, 1].forEach((side) => {
        const wingGeo = new THREE.BoxGeometry(1.55, 0.11, 0.86);
        const wing = new THREE.Mesh(wingGeo, secondaryMat);
        wing.position.set(side * 0.95, -0.05, 0.45);
        wing.rotation.y = side * -0.46;
        wing.rotation.z = side * -0.08;
        wing.castShadow = true;
        group.add(wing);

        const edge = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.13, 0.16), accentMat);
        edge.position.set(side * 0.96, -0.04, 0.08);
        edge.rotation.y = side * -0.46;
        group.add(edge);
      });

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.65), accentMat);
      tail.position.set(0, 0.38, 0.9);
      tail.rotation.x = -0.35;
      group.add(tail);

      flames.push(addThrusterFlame(group, 0, -0.02, 1.15, 0.28, 1.25, shipConfig.engine));
      flames.push(addThrusterFlame(group, -0.58, -0.06, 0.98, 0.14, 0.78, shipConfig.accent));
      flames.push(addThrusterFlame(group, 0.58, -0.06, 0.98, 0.14, 0.78, shipConfig.accent));
    } else if (shipConfig.id === 'purple-galaxy') {
      // Magical galaxy cruiser with rotating enchanted energy ring halo
      const hull = new THREE.Mesh(new THREE.SphereGeometry(0.72, 28, 22), primaryMat);
      hull.scale.set(0.95, 0.56, 1.72);
      hull.castShadow = true;
      group.add(hull);

      addCockpit(group, 0.32, -0.22, 0.62, 0.48, 0.92, shipConfig.accent);

      // Rotating starlight halo behind wings
      halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.28, 0.065, 14, 48),
        makeMat(0xff9ce6, { emissive: 0xd06bff, emissiveIntensity: 0.9, roughness: 0.1 })
      );
      halo.position.set(0, 0.05, 0.35);
      group.add(halo);

      // Floating gem crystals flanking hull
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), secondaryMat);
        wing.scale.set(2.1, 0.28, 1.15);
        wing.position.set(side * 1.02, -0.06, 0.16);
        wing.rotation.y = side * -0.28;
        wing.castShadow = true;
        group.add(wing);

        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), accentMat);
        crystal.position.set(side * 1.65, 0.22, 0.16);
        group.add(crystal);
      });

      flames.push(addThrusterFlame(group, -0.34, -0.04, 1.18, 0.21, 1.05, 0xc36eff));
      flames.push(addThrusterFlame(group, 0.34, -0.04, 1.18, 0.21, 1.05, 0xff7ce0));
    } else if (shipConfig.id === 'golden-rocket') {
      // Classic adorable chunky golden retro-futuristic rocket ship
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.64, 1.95, 24), primaryMat);
      body.rotation.x = Math.PI / 2;
      body.position.z = 0.05;
      body.castShadow = true;
      group.add(body);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.44, 22, 18), accentMat);
      nose.scale.set(1, 1, 1.65);
      nose.position.z = -0.95;
      group.add(nose);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 12, 28), secondaryMat);
      collar.position.z = -0.15;
      group.add(collar);

      addCockpit(group, 0.42, -0.18, 0.56, 0.48, 0.72, 0x70f3ff);

      // 3 royal fins + twin golden booster pods
      [-1, 1].forEach((side) => {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.15, 16), secondaryMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(side * 0.85, -0.1, 0.48);
        group.add(pod);

        const podNose = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 16), accentMat);
        podNose.rotation.x = -Math.PI / 2;
        podNose.position.set(side * 0.85, -0.1, -0.3);
        group.add(podNose);

        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.55), primaryMat);
        strut.position.set(side * 0.58, -0.08, 0.38);
        group.add(strut);

        flames.push(addThrusterFlame(group, side * 0.85, -0.1, 1.05, 0.17, 1.0, 0xff8c2b));
      });

      const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.72), accentMat);
      dorsal.position.set(0, 0.48, 0.76);
      dorsal.rotation.x = -0.45;
      group.add(dorsal);

      flames.push(addThrusterFlame(group, 0, 0, 1.02, 0.32, 1.38, 0xffcf47));
    } else {
      // Rainbow Nova — legendary prismatic starfighter with animated shifting colors
      const hullMat = makeMat(0xff75c3, { roughness: 0.16, metalness: 0.55, emissive: 0xff66cc, emissiveIntensity: 0.32 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.76, 30, 24), hullMat);
      body.scale.set(1.08, 0.52, 1.65);
      body.castShadow = true;
      group.add(body);
      rainbowMeshes.push(hullMat);

      addCockpit(group, 0.32, -0.2, 0.68, 0.5, 0.94, 0xffffff);

      halo = new THREE.Group();
      const ringColors = [0xff6bb5, 0xffe066, 0x6bf0ff];
      ringColors.forEach((c, i) => {
        const r = new THREE.Mesh(
          new THREE.TorusGeometry(1.18 + i * 0.16, 0.042, 10, 42),
          new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.86 })
        );
        r.rotation.x = i * 0.28;
        r.rotation.y = i * 0.22;
        halo.add(r);
      });
      halo.position.z = 0.22;
      group.add(halo);

      [-1, 1].forEach((side) => {
        const wingMat = makeMat(side < 0 ? 0x6bf0ff : 0xffe066, {
          emissive: side < 0 ? 0x45e8ff : 0xffd042,
          emissiveIntensity: 0.45,
          roughness: 0.14
        });
        rainbowMeshes.push(wingMat);
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.85, 4), wingMat);
        wing.rotation.z = side * Math.PI / 2;
        wing.rotation.x = 0.1;
        wing.scale.set(0.32, 1, 1.15);
        wing.position.set(side * 1.18, -0.04, 0.28);
        group.add(wing);
      });

      flames.push(addThrusterFlame(group, -0.4, -0.02, 1.15, 0.22, 1.25, 0xff6bb5));
      flames.push(addThrusterFlame(group, 0, 0.02, 1.22, 0.25, 1.45, 0xffe066));
      flames.push(addThrusterFlame(group, 0.4, -0.02, 1.15, 0.22, 1.25, 0x6bf0ff));
    }

    // Add invisible-by-default Shield Bubble around ship
    const shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.92, 24, 18),
      new THREE.MeshBasicMaterial({
        color: 0x7ef6ff,
        transparent: true,
        opacity: 0.0,
        wireframe: false,
        depthWrite: false
      })
    );
    const shieldWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.94, 1),
      new THREE.MeshBasicMaterial({
        color: 0xb8fbff,
        wireframe: true,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      })
    );
    group.add(shieldBubble);
    group.add(shieldWire);

    return {
      group,
      flames,
      halo,
      rainbowMeshes,
      shieldBubble,
      shieldWire,
      config: shipConfig
    };
  }

  return { buildShip };
})();
