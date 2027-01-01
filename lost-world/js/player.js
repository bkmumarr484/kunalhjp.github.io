/* ==========================================================================
   LOST WORLD — Articulated 3D Human Explorer & Collision-Safe Camera
   Walk, run, jump, crouch, stealth camo, glider, lantern & smooth controls
   ========================================================================== */

window.LostPlayer = (() => {
  'use strict';

  const T = window.LostTerrain;

  function createExplorer(scene) {
    const root = new THREE.Group();
    const bodyGrp = new THREE.Group();
    root.add(bodyGrp);

    const jacketMat = new THREE.MeshStandardMaterial({ color: 0xc28a49, roughness: 0.72 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3b483a, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b48e, roughness: 0.6 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x5c4228, roughness: 0.85 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x7c4b2b, roughness: 0.88 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.85, 0.4), jacketMat);
    torso.position.y = 1.25; torso.castShadow = true; bodyGrp.add(torso);

    // Explorer Backpack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.28), packMat);
    pack.position.set(0, 1.28, -0.32); pack.castShadow = true; bodyGrp.add(pack);

    // Head + Explorer Hat
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), skinMat);
    head.position.y = 1.94; head.castShadow = true; bodyGrp.add(head);

    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 16), hatMat);
    hatBrim.position.y = 2.12; bodyGrp.add(hatBrim);
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.24, 14), hatMat);
    hatTop.position.y = 2.25; bodyGrp.add(hatTop);

    // Limbs
    const leftArm = new THREE.Group(); leftArm.position.set(-0.46, 1.6, 0);
    const la = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.68, 0.22), jacketMat); la.position.y = -0.32; la.castShadow = true; leftArm.add(la);
    bodyGrp.add(leftArm);

    const rightArm = new THREE.Group(); rightArm.position.set(0.46, 1.6, 0);
    const ra = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.68, 0.22), jacketMat); ra.position.y = -0.32; ra.castShadow = true; rightArm.add(ra);
    bodyGrp.add(rightArm);

    const leftLeg = new THREE.Group(); leftLeg.position.set(-0.18, 0.82, 0);
    const ll = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.82, 0.26), pantsMat); ll.position.y = -0.4; ll.castShadow = true; leftLeg.add(ll);
    bodyGrp.add(leftLeg);

    const rightLeg = new THREE.Group(); rightLeg.position.set(0.18, 0.82, 0);
    const rl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.82, 0.26), pantsMat); rl.position.y = -0.4; rl.castShadow = true; rightLeg.add(rl);
    bodyGrp.add(rightLeg);

    // Optional Camp Lantern (glows warmly at night or when toggled!)
    const lanternLight = new THREE.PointLight(0xffcb70, 0, 26);
    lanternLight.position.set(0.55, 1.5, 0.4);
    root.add(lanternLight);

    // Glider Leaf Canopy (visible when gliding!)
    const glider = new THREE.Mesh(
      new THREE.ConeGeometry(2.3, 0.35, 6),
      new THREE.MeshStandardMaterial({ color: 0x3b8c3b, side: THREE.DoubleSide, roughness: 0.75 })
    );
    glider.position.set(0, 2.75, 0);
    glider.visible = false;
    root.add(glider);

    scene.add(root);

    const state = {
      x: 0,
      y: T.getHeight(0, 36),
      z: 36,
      vy: 0,
      yaw: Math.PI, // Facing north towards Emerald Lake & Waterfalls!
      camYaw: Math.PI,
      camPitch: 0.22,
      grounded: true,
      crouching: false,
      running: false,
      stamina: 100,
      stepTimer: 0,
      animPhase: 0,
      // All unlocked optional powers!
      sprintBoost: false,
      stealthActive: false,
      lanternOn: false,
      gliderOn: true,
      photoZoom: false,
      inWater: false
    };

    root.position.set(state.x, state.y, state.z);

    function setStealthVisual(active) {
      const op = active ? 0.36 : 1.0;
      [jacketMat, pantsMat, skinMat, hatMat, packMat].forEach((m) => {
        m.transparent = active;
        m.opacity = op;
      });
    }

    function update(dt, input, colliders, camera, audio, nightFactor) {
      // Camera rotation
      const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0) + input.joyX;
      const moveZ = (input.forward ? 1 : 0) - (input.backward ? 1 : 0) - input.joyY;
      const mag = Math.hypot(moveX, moveZ);

      state.crouching = input.crouch;
      const wantsRun = input.run && !state.crouching && mag > 0.1;
      if (wantsRun && state.stamina > 2) {
        state.running = true;
        state.stamina = Math.max(0, state.stamina - dt * (state.sprintBoost ? 6 : 18));
      } else {
        state.running = false;
        state.stamina = Math.min(100, state.stamina + dt * 22);
      }

      const baseSpd = state.crouching ? 4.2 : state.running ? (state.sprintBoost ? 17.5 : 11.2) : 6.6;
      const waterSlow = state.inWater ? 0.78 : 1.0;
      const speed = baseSpd * waterSlow;

      if (mag > 0.08) {
        const nx = moveX / Math.max(1, mag);
        const nz = moveZ / Math.max(1, mag);
        const fx = Math.sin(state.camYaw);
        const fz = Math.cos(state.camYaw);
        const rx = -fz;
        const rz = fx;
        const wx = fx * nz + rx * nx;
        const wz = fz * nz + rz * nx;

        const targetYaw = Math.atan2(wx, wz);
        let diff = targetYaw - state.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.yaw += diff * Math.min(1, dt * 10);

        let nextX = state.x + wx * speed * dt;
        let nextZ = state.z + wz * speed * dt;

        // World boundary clamp
        const dEdge = Math.hypot(nextX, nextZ);
        if (dEdge > T.WORLD_RADIUS - 14) {
          const s = (T.WORLD_RADIUS - 14) / dEdge;
          nextX *= s; nextZ *= s;
        }

        // Solid tree/rock collision slide
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          const dx = nextX - c.x;
          const dz = nextZ - c.z;
          const d = Math.hypot(dx, dz);
          const minR = c.r + 0.55;
          if (d < minR && d > 0.001) {
            nextX = c.x + (dx / d) * minR;
            nextZ = c.z + (dz / d) * minR;
          }
        }

        state.x = nextX;
        state.z = nextZ;

        // Footstep Audio
        state.stepTimer -= dt * (state.running ? 1.65 : (state.crouching ? 0.65 : 1.0));
        if (state.grounded && state.stepTimer <= 0) {
          audio.playStep(state.inWater, state.crouching);
          state.stepTimer = 0.42;
        }
      }

      // Gravity, Jump & Optional Leaf Glider
      const groundH = Math.max(T.WATER_LEVEL - 0.65, T.getHeight(state.x, state.z));
      state.inWater = T.getHeight(state.x, state.z) < T.WATER_LEVEL - 0.12;

      if (input.jumpPressed && state.grounded) {
        state.vy = 9.8;
        state.grounded = false;
      }
      input.jumpPressed = false;

      const gliding = !state.grounded && state.gliderOn && state.vy < -1.5;
      glider.visible = gliding;
      state.vy -= (gliding ? 5.2 : 24.0) * dt;
      if (gliding) state.vy = Math.max(-3.6, state.vy);
      state.y += state.vy * dt;
      if (state.y <= groundH) {
        state.y = groundH;
        state.vy = 0;
        state.grounded = true;
        glider.visible = false;
      }

      // Apply Character Pose & Animations
      root.position.set(state.x, state.y, state.z);
      root.rotation.y = state.yaw;
      const targetScaleY = state.crouching ? 0.72 : 1.0;
      bodyGrp.scale.y += (targetScaleY - bodyGrp.scale.y) * Math.min(1, dt * 10);

      setStealthVisual(state.stealthActive);
      const showLantern = state.lanternOn || nightFactor > 0.55;
      lanternLight.intensity += ((showLantern ? 2.6 : 0) - lanternLight.intensity) * Math.min(1, dt * 5);

      if (mag > 0.1 && state.grounded) {
        state.animPhase += dt * (state.running ? 13 : (state.crouching ? 5.5 : 8.5));
        const sw = Math.sin(state.animPhase) * (state.running ? 0.72 : 0.45);
        leftLeg.rotation.x = sw; rightLeg.rotation.x = -sw;
        leftArm.rotation.x = -sw * 0.75; rightArm.rotation.x = sw * 0.75;
      } else {
        leftLeg.rotation.x *= 0.85; rightLeg.rotation.x *= 0.85;
        leftArm.rotation.x *= 0.85; rightArm.rotation.x *= 0.85;
      }

      // Collision-Safe Smooth Third-Person Camera
      const desiredDist = state.photoZoom ? 14.5 : (state.crouching ? 6.2 : 8.2);
      const camTargetX = state.x - Math.sin(state.camYaw) * Math.cos(state.camPitch) * desiredDist;
      const camTargetZ = state.z - Math.cos(state.camYaw) * Math.cos(state.camPitch) * desiredDist;
      const camTargetY = Math.max(
        T.getHeight(camTargetX, camTargetZ) + 1.4,
        state.y + 2.35 + Math.sin(state.camPitch) * desiredDist
      );

      camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 11);
      camera.position.y += (camTargetY - camera.position.y) * Math.min(1, dt * 11);
      camera.position.z += (camTargetZ - camera.position.z) * Math.min(1, dt * 11);
      camera.lookAt(state.x, state.y + 1.65, state.z);
    }

    return { root, state, update };
  }

  return { createExplorer };
})();
