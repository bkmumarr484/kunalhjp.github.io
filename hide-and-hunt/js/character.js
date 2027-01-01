/* HIDE & HUNT — Articulated Realistic-Proportioned 3D Human Character & Seeker Rifle */
window.HHCharacter = (function () {
  function limb(rTop, rBot, len, mat) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, len, 12);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function buildWeapon() {
    const T = window.HHTextures;
    const g = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: '#1e242c', metalness: 0.72, roughness: 0.32 });
    const trim = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.45, roughness: 0.3 });
    const steel = new THREE.MeshStandardMaterial({ color: '#9ca3af', metalness: 0.88, roughness: 0.2 });
    const glow = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.6 });

    const body = new THREE.Mesh(T.createRoundedBox(0.085, 0.13, 0.48, 0.02, 0.008), dark);
    body.position.set(0, 0, -0.14); body.castShadow = true; g.add(body);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.024, 0.34), steel);
    rail.position.set(0, 0.074, -0.16); g.add(rail);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.3, 12), steel);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, -0.46); barrel.castShadow = true; g.add(barrel);

    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 12), glow);
    coil.rotation.x = Math.PI / 2; coil.position.set(0, 0.02, -0.36); g.add(coil);

    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.22), trim);
    accent.position.set(0, 0.02, -0.12); g.add(accent);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.07), dark);
    grip.position.set(0, -0.1, -0.02); grip.rotation.x = 0.28; g.add(grip);

    const stock = new THREE.Mesh(T.createRoundedBox(0.065, 0.11, 0.22, 0.015, 0.006), dark);
    stock.position.set(0, -0.02, 0.18); g.add(stock);

    const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.12, 12), dark);
    optic.rotation.x = Math.PI / 2; optic.position.set(0, 0.105, -0.13); g.add(optic);

    // Muzzle flash sprite-like glow cone
    const flash = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.24, 8),
      new THREE.MeshBasicMaterial({ color: '#ffdf7e', transparent: true, opacity: 0.92 })
    );
    flash.rotation.x = -Math.PI / 2;
    flash.position.set(0, 0.02, -0.68);
    flash.visible = false;
    g.add(flash);

    const muzzlePoint = new THREE.Object3D();
    muzzlePoint.position.set(0, 0.02, -0.62);
    g.add(muzzlePoint);

    g.userData = { flash, muzzlePoint };
    return g;
  }

  function create(opts = {}) {
    const colorCfg = opts.colorCfg || window.HHConfig.AVATAR_COLORS[0];
    const team = opts.team || 'hider'; // 'hider' | 'seeker'
    const T = window.HHTextures;

    const root = new THREE.Group();
    const rig = new THREE.Group();
    root.add(rig);

    const skinMat = new THREE.MeshStandardMaterial({ color: colorCfg.skin, roughness: 0.62, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: colorCfg.hair, roughness: 0.72, metalness: 0.05 });
    const jacketMat = new THREE.MeshStandardMaterial({
      color: team === 'seeker' ? '#24303e' : colorCfg.primary,
      roughness: 0.68, metalness: 0.08
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: team === 'seeker' ? '#f59e0b' : colorCfg.trim,
      roughness: 0.48, metalness: 0.22
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: team === 'seeker' ? '#1c242f' : '#2e3846',
      roughness: 0.78, metalness: 0.04
    });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#f3f4f6', roughness: 0.55, metalness: 0.05 });
    const soleMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.78 });

    // Pelvis / Hips (approx 0.90m high)
    const pelvis = new THREE.Group();
    pelvis.position.y = 0.90;
    rig.add(pelvis);

    const hipMesh = new THREE.Mesh(T.createRoundedBox(0.32, 0.16, 0.2, 0.06, 0.02), pantsMat);
    hipMesh.castShadow = true; hipMesh.receiveShadow = true;
    pelvis.add(hipMesh);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.045, 0.21), soleMat);
    belt.position.y = 0.065; pelvis.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.02), trimMat);
    buckle.position.set(0, 0.065, 0.105); pelvis.add(buckle);

    // Torso
    const torso = new THREE.Group();
    torso.position.y = 0.12;
    pelvis.add(torso);

    const chest = new THREE.Mesh(T.createRoundedBox(0.36, 0.44, 0.22, 0.07, 0.026), jacketMat);
    chest.position.y = 0.22; chest.castShadow = true; chest.receiveShadow = true;
    torso.add(chest);

    if (team === 'seeker') {
      // Tactical vest plates & glowing shoulder badge
      const vest = new THREE.Mesh(T.createRoundedBox(0.39, 0.34, 0.26, 0.04, 0.015), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.58, metalness: 0.28 }));
      vest.position.y = 0.23; vest.castShadow = true; torso.add(vest);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.395, 0.04, 0.27), trimMat);
      stripe.position.y = 0.32; torso.add(stripe);
    } else {
      // Stylish hoodie zipper & pocket accent
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.38, 0.02), trimMat);
      zip.position.set(0, 0.22, 0.11); torso.add(zip);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 8, 16), trimMat);
      collar.rotation.x = Math.PI / 2; collar.position.y = 0.42; torso.add(collar);
    }

    // Neck & Head
    const headGrp = new THREE.Group();
    headGrp.position.y = 0.46;
    torso.add(headGrp);

    const neck = limb(0.056, 0.062, 0.12, skinMat);
    neck.position.y = 0.04; headGrp.add(neck);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.132, 18, 16), skinMat);
    cranium.scale.set(0.92, 1.08, 0.96);
    cranium.position.y = 0.19; cranium.castShadow = true;
    headGrp.add(cranium);

    // Subtle nose & ears
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 8), skinMat);
    nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.175, 0.13); headGrp.add(nose);
    [-0.12, 0.12].forEach(x => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), skinMat);
      ear.scale.set(0.5, 1, 0.8); ear.position.set(x, 0.18, 0); headGrp.add(ear);
    });

    // Eyes & eyebrows
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#1b1d24' });
    [-0.042, 0.042].forEach(x => {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), new THREE.MeshBasicMaterial({ color: '#f9fafb' }));
      eyeW.position.set(x, 0.2, 0.112); headGrp.add(eyeW);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), eyeMat);
      pupil.position.set(x, 0.2, 0.124); headGrp.add(pupil);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.009, 0.012), hairMat);
      brow.position.set(x, 0.228, 0.115); headGrp.add(brow);
    });

    // Sculpted Hair or Seeker Visor Helmet
    if (team === 'seeker') {
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.144, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.28, metalness: 0.52 }));
      helmet.position.y = 0.21; helmet.castShadow = true; headGrp.add(helmet);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.056, 0.08), new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#f59e0b', emissiveIntensity: 0.75, roughness: 0.1, metalness: 0.85 }));
      visor.position.set(0, 0.205, 0.105); headGrp.add(visor);
    } else {
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.138, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      hairCap.position.set(0, 0.215, -0.008); hairCap.scale.set(0.95, 1.05, 0.98); headGrp.add(hairCap);
      const fringe = new THREE.Mesh(T.createRoundedBox(0.18, 0.06, 0.07, 0.02, 0.01), hairMat);
      fringe.position.set(0, 0.28, 0.07); fringe.rotation.x = 0.35; headGrp.add(fringe);
    }

    // Soft grounded contact-shadow disc for realistic depth on all quality tiers
    const scCanvas = document.createElement('canvas');
    scCanvas.width = 64; scCanvas.height = 64;
    const scCtx = scCanvas.getContext('2d');
    const scGrad = scCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
    scGrad.addColorStop(0, 'rgba(0,0,0,0.42)');
    scGrad.addColorStop(0.65, 'rgba(0,0,0,0.16)');
    scGrad.addColorStop(1, 'rgba(0,0,0,0)');
    scCtx.fillStyle = scGrad; scCtx.fillRect(0, 0, 64, 64);
    const scTex = new THREE.CanvasTexture(scCanvas);
    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({ map: scTex, transparent: true, depthWrite: false })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.018;
    root.add(blob);

    // Arms (sculpted shoulder cap + upper + lower + hand)
    function makeArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.215, 0.37, 0);
      torso.add(shoulder);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), jacketMat);
      cap.castShadow = true;
      shoulder.add(cap);

      const upper = limb(0.056, 0.046, 0.27, jacketMat);
      upper.position.y = -0.135; shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.y = -0.27; shoulder.add(elbow);

      const eCap = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), team === 'seeker' ? jacketMat : skinMat);
      elbow.add(eCap);

      const lower = limb(0.045, 0.035, 0.25, team === 'seeker' ? jacketMat : skinMat);
      lower.position.y = -0.125; elbow.add(lower);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), skinMat);
      hand.scale.set(0.85, 1.1, 0.72); hand.position.y = -0.27; elbow.add(hand);

      return { shoulder, elbow, hand };
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    // Legs (thigh + calf + sneaker)
    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.1, -0.04, 0);
      pelvis.add(hip);

      const thigh = limb(0.078, 0.062, 0.42, pantsMat);
      thigh.position.y = -0.21; hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.42; hip.add(knee);

      const calf = limb(0.058, 0.044, 0.4, pantsMat);
      calf.position.y = -0.2; knee.add(calf);

      const shoe = new THREE.Mesh(T.createRoundedBox(0.11, 0.08, 0.22, 0.03, 0.01), shoeMat);
      shoe.position.set(0, -0.41, 0.04); shoe.castShadow = true; knee.add(shoe);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.024, 0.224), soleMat);
      sole.position.set(0, -0.445, 0.04); knee.add(sole);

      return { hip, knee };
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);

    // Optional Seeker Weapon
    let weapon = null;
    if (team === 'seeker') {
      weapon = buildWeapon();
      weapon.position.set(0.01, -0.24, 0.06);
      weapon.rotation.x = Math.PI / 2 - 0.15;
      rightArm.elbow.add(weapon);
    }

    // Floating Name Tag Sprite (for multiplayer / teammates)
    let nameSprite = null;
    if (opts.name) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(12, 18, 28, 0.72)';
      g.beginPath(); g.roundRect(16, 12, 224, 40, 20); g.fill();
      g.strokeStyle = team === 'seeker' ? '#f59e0b' : '#2dd4bf';
      g.lineWidth = 3; g.stroke();
      g.fillStyle = '#f8fafc';
      g.font = 'bold 22px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(opts.name.slice(0, 14), 128, 33);
      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      nameSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      nameSprite.scale.set(1.2, 0.3, 1);
      nameSprite.position.y = 2.02;
      root.add(nameSprite);
    }

    const anim = {
      phase: Math.random() * Math.PI * 2,
      recoil: 0,
      reloadTimer: 0,
      flashTimer: 0
    };

    function updateAnimation(dt, speed, grounded, crouching, state = 'idle') {
      anim.phase += dt * (speed > 0.25 ? Math.min(14, 4.5 + speed * 1.15) : 2.1);
      const isRun = speed > 6.2;
      const isMove = speed > 0.35;

      // Crouch offset
      const targetPelvisY = crouching ? 0.62 : 0.90;
      pelvis.position.y += (targetPelvisY - pelvis.position.y) * Math.min(1, dt * 12);

      // Recoil / flash decay
      anim.recoil = Math.max(0, anim.recoil - dt * 6);
      if (anim.flashTimer > 0) {
        anim.flashTimer -= dt;
        if (weapon && weapon.userData.flash) weapon.userData.flash.visible = anim.flashTimer > 0;
      }
      if (anim.reloadTimer > 0) anim.reloadTimer = Math.max(0, anim.reloadTimer - dt);

      if (!grounded) {
        leftLeg.hip.rotation.x = -0.35; leftLeg.knee.rotation.x = 0.65;
        rightLeg.hip.rotation.x = 0.25; rightLeg.knee.rotation.x = 0.45;
        leftArm.shoulder.rotation.x = -0.4; rightArm.shoulder.rotation.x = team === 'seeker' ? -1.2 : -0.4;
      } else if (isMove) {
        const s = Math.sin(anim.phase);
        const c = Math.cos(anim.phase);
        const amp = isRun ? 0.85 : 0.56;
        leftLeg.hip.rotation.x = s * amp;
        rightLeg.hip.rotation.x = -s * amp;
        leftLeg.knee.rotation.x = Math.max(0, -c * amp * 0.9);
        rightLeg.knee.rotation.x = Math.max(0, c * amp * 0.9);
        pelvis.position.y += Math.abs(c) * (isRun ? 0.045 : 0.022);
        torso.rotation.x = isRun ? 0.14 : (crouching ? 0.22 : 0.05);
        leftArm.shoulder.rotation.x = -s * amp * 0.8;
        leftArm.elbow.rotation.x = -0.35;
        if (team === 'seeker') {
          rightArm.shoulder.rotation.x = -1.35 + anim.recoil * 0.3;
          rightArm.elbow.rotation.x = -0.22 + (anim.reloadTimer > 0 ? Math.sin(anim.reloadTimer * 12) * 0.45 : 0);
        } else {
          rightArm.shoulder.rotation.x = s * amp * 0.8;
          rightArm.elbow.rotation.x = -0.35;
        }
      } else {
        // Idle breathing
        const b = Math.sin(anim.phase);
        leftLeg.hip.rotation.x = crouching ? -0.5 : 0;
        rightLeg.hip.rotation.x = crouching ? -0.5 : 0;
        leftLeg.knee.rotation.x = crouching ? 0.85 : 0.04;
        rightLeg.knee.rotation.x = crouching ? 0.85 : 0.04;
        torso.rotation.x = (crouching ? 0.22 : 0) + b * 0.02;
        leftArm.shoulder.rotation.x = b * 0.04;
        leftArm.elbow.rotation.x = -0.18;
        if (team === 'seeker') {
          rightArm.shoulder.rotation.x = -1.38 + b * 0.025 + anim.recoil * 0.35;
          rightArm.elbow.rotation.x = -0.18 + (anim.reloadTimer > 0 ? Math.sin(anim.reloadTimer * 12) * 0.5 : 0);
        } else {
          rightArm.shoulder.rotation.x = -b * 0.04;
          rightArm.elbow.rotation.x = -0.18;
        }
      }

      if (state === 'victory') {
        pelvis.position.y = 0.90 + Math.abs(Math.sin(anim.phase * 2.2)) * 0.14;
        leftArm.shoulder.rotation.x = -2.5;
        rightArm.shoulder.rotation.x = -2.5;
      }
    }

    function triggerShoot() {
      anim.recoil = 1.0;
      anim.flashTimer = 0.07;
      if (weapon && weapon.userData.flash) {
        weapon.userData.flash.visible = true;
        weapon.userData.flash.rotation.z = Math.random() * Math.PI;
      }
    }

    function triggerReload() {
      anim.reloadTimer = 0.85;
    }

    function setNameVisible(v) {
      if (nameSprite) nameSprite.visible = v;
    }

    return {
      root,
      rig,
      weapon,
      updateAnimation,
      triggerShoot,
      triggerReload,
      setNameVisible,
      getMuzzleWorldPos(out) {
        if (weapon && weapon.userData.muzzlePoint) {
          return weapon.userData.muzzlePoint.getWorldPosition(out);
        }
        return root.getWorldPosition(out).add(new THREE.Vector3(0, 1.35, 0));
      }
    };
  }

  return { create, buildWeapon };
})();
