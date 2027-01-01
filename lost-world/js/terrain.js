/* ==========================================================================
   LOST WORLD — Procedural Terrain Heightmap, Water & 7-Biome Map (900×900m)
   Deterministic noise for seamless terrain, river, lakes, volcano & cliffs
   ========================================================================== */

window.LostTerrain = (() => {
  'use strict';

  const WORLD_RADIUS = 430;
  const WATER_LEVEL = 0.0;

  // Deterministic value noise
  function hash2(ix, iz) {
    const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function smoothNoise(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  function fbm(x, z, octaves = 4) {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < octaves; i++) {
      val += smoothNoise(x * freq, z * freq) * amp;
      freq *= 2.02;
      amp *= 0.5;
    }
    return val;
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Named landmarks & fast-travel points (all unlocked from start!)
  const LANDMARKS = [
    { id: 'river-valley',   name: 'Emerald Lake Overlook',  x: 0,    z: 36,   biome: 'River Valley',         icon: '🏞️', desc: 'A peaceful crystal lake bordered by towering trees and twin waterfalls.' },
    { id: 'dense-forest',   name: 'Ancient Dense Forest',   x: -95,  z: 115,  biome: 'Ancient Dense Forest', icon: '🌳', desc: 'Colossal sunlit trunks, giant ferns, and winding prehistoric trails.' },
    { id: 'plains',         name: 'Dinosaur Plains',        x: 155,  z: 45,   biome: 'Dinosaur Plains',      icon: '🌾', desc: 'Sweeping sunlit meadows where mighty herbivore herds graze together.' },
    { id: 'swamp',          name: 'Misty Dark Swamp',       x: -165, z: -18,  biome: 'Dark Swamp',           icon: '🌫️', desc: 'Low mist, glowing spores, gnarled cypress roots, and stalking predators.' },
    { id: 'mountains',      name: 'Skyridge Mountains',     x: -128, z: -172, biome: 'Mountain Region',      icon: '⛰️', desc: 'High rocky cliffs offering a breathtaking view across the ancient basin.' },
    { id: 'volcano',        name: 'Caldera Volcano Zone',   x: 18,   z: -210, biome: 'Volcano Zone',         icon: '🌋', desc: 'Dark obsidian slopes rising toward a glowing, smoking volcanic peak.' },
    { id: 'hidden-valley',  name: 'Hidden Valley Sanctuary',x: 205,  z: -168, biome: 'Hidden Valley',        icon: '✨', desc: 'A secluded paradise pond encircled by cliffs, waterfalls, and glowing flora.' },
    { id: 'waterfall-cave', name: 'Waterfall Grotto',       x: 0,    z: -86,  biome: 'River Valley',         icon: '💧', desc: 'A hidden luminous cave concealed directly behind the rushing waterfall.' },
    { id: 'camp-alpha',     name: 'Explorer Camp Alpha',    x: 44,   z: 52,   biome: 'River Valley',         icon: '⛺', desc: 'An abandoned canvas tent, flickering campfire, and lost field notes.' },
    { id: 'nest-ridge',     name: 'Triceratops Nesting Site',x: 132, z: 98,   biome: 'Dinosaur Plains',      icon: '🥚', desc: 'Giant mossy nests holding speckled prehistoric eggs guarded by herds.' }
  ];

  // Winding river distance from center point (0, -25) down to south-west
  function riverDistance(x, z) {
    if (z < -12 || z > 320) return 999;
    const riverX = Math.sin(z * 0.017) * 44 - (z * 0.22);
    return Math.abs(x - riverX);
  }

  function getBiomeInfo(x, z) {
    const distVolcano = Math.hypot(x - 16, z + 275);
    if (distVolcano < 112) {
      return { id: 'volcano', name: 'Volcano Zone', icon: '🌋' };
    }
    const distHidden = Math.hypot(x - 208, z + 172);
    if (distHidden < 76) {
      return { id: 'hidden-valley', name: 'Hidden Valley', icon: '✨' };
    }
    const distMountains = Math.hypot(x + 135, z + 185);
    if (distMountains < 105 || (z < -145 && Math.abs(x - 16) > 85 && distHidden >= 76)) {
      return { id: 'mountains', name: 'Mountain Region', icon: '⛰️' };
    }
    const distSwamp = Math.hypot(x + 168, z + 15);
    if (distSwamp < 92) {
      return { id: 'swamp', name: 'Dark Swamp', icon: '🌫️' };
    }
    const distLake = Math.hypot(x, z + 26);
    if (distLake < 72 || riverDistance(x, z) < 28) {
      return { id: 'river-valley', name: 'River Valley', icon: '🏞️' };
    }
    if (x > 68 && z > -105 && z < 185) {
      return { id: 'plains', name: 'Dinosaur Plains', icon: '🌾' };
    }
    return { id: 'dense-forest', name: 'Ancient Dense Forest', icon: '🌳' };
  }

  function getHeight(x, z) {
    // Base rolling hills
    let h = 2.8 + (fbm(x * 0.008 + 11.4, z * 0.008 + 5.7, 4) - 0.5) * 14.0;
    h += (fbm(x * 0.025 + 2.1, z * 0.025 + 8.3, 3) - 0.5) * 3.2;

    // 1. Central Emerald Lake (around 0, -26)
    const dLake = Math.hypot(x * 0.92, z + 26);
    if (dLake < 58) {
      const t = smoothstep(26, 58, dLake);
      const bed = -2.6 + (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 0.8;
      h = bed + (h - bed) * t;
    }

    // 2. Winding River from lake going south-west
    const rd = riverDistance(x, z);
    if (rd < 24) {
      const rt = smoothstep(8.5, 24, rd);
      const riverBed = -1.65;
      h = riverBed + (h - riverBed) * rt;
    }

    // 3. North Waterfall Cliff behind Emerald Lake (tall rocky ridge around z = -88..-130, x = -65..65)
    const dCliffZ = Math.abs(z + 114);
    if (dCliffZ < 44 && Math.abs(x) < 92) {
      const cx = 1 - smoothstep(42, 92, Math.abs(x));
      const cz = 1 - smoothstep(14, 44, dCliffZ);
      h += cx * cz * 26.0;
    }
    // Carve smooth walkable floor right behind main waterfall (Hidden Grotto Cave at x=0, z=-94..-80)
    const dCave = Math.hypot(x * 1.1, z + 86);
    if (dCave < 14) {
      const ct = smoothstep(7, 14, dCave);
      h = 1.1 + (h - 1.1) * ct;
    }

    // 4. Dinosaur Plains (gentle golden rolling meadow around x=155, z=45)
    const dPlains = Math.hypot(x - 155, z - 45);
    if (dPlains < 115) {
      const pt = 1 - smoothstep(48, 115, dPlains);
      const flat = 4.2 + (fbm(x * 0.012, z * 0.012, 2) - 0.5) * 4.5;
      h = h * (1 - pt) + flat * pt;
    }

    // 5. Dark Swamp (low misty basin around x=-168, z=-15)
    const dSwamp = Math.hypot(x + 168, z + 15);
    if (dSwamp < 96) {
      const st = 1 - smoothstep(32, 96, dSwamp);
      const swampBed = -0.35 + (fbm(x * 0.04, z * 0.04, 3) - 0.5) * 2.1;
      h = h * (1 - st) + swampBed * st;
    }

    // 6. Mountain Region (tall ridges north-west around x=-135, z=-185)
    const dMtn = Math.hypot(x + 135, z + 185);
    if (dMtn < 125) {
      const mt = 1 - smoothstep(15, 125, dMtn);
      const ridge = 42.0 * mt * mt + fbm(x * 0.02, z * 0.02, 3) * 14.0 * mt;
      h += ridge;
    }

    // 7. Towering Volcano Caldera (centered at x=16, z=-275)
    const dVolc = Math.hypot(x - 16, z + 275);
    if (dVolc < 130) {
      const vt = 1 - smoothstep(18, 130, dVolc);
      let cone = Math.pow(vt, 1.35) * 92.0;
      if (dVolc < 26) {
        // Crater rim dip
        const dip = 1 - smoothstep(10, 26, dVolc);
        cone -= dip * 22.0;
      }
      h += cone;
    }

    // 8. Hidden Valley Sanctuary (secluded paradise around x=208, z=-172)
    const dHid = Math.hypot(x - 208, z + 172);
    if (dHid < 88) {
      if (dHid < 52) {
        const bowl = 1 - smoothstep(26, 52, dHid);
        const valleyFloor = dHid < 20 ? -1.4 : 2.6;
        h = h * (1 - bowl) + valleyFloor * bowl;
      } else {
        // Protective ring of cliffs around the sanctuary (with gap facing south-west!)
        const angle = Math.atan2(z + 172, x - 208);
        const gap = smoothstep(0.5, 1.15, Math.abs(angle - 2.35));
        const rim = Math.sin(((dHid - 52) / 36) * Math.PI);
        h += rim * 24.0 * gap;
      }
    }

    // Gentle spawn clearing right at (0, 36) so player has a stunning unobstructed first frame!
    const dSpawn = Math.hypot(x, z - 36);
    if (dSpawn < 22) {
      const sp = 1 - smoothstep(8, 22, dSpawn);
      h = h * (1 - sp) + 2.4 * sp;
    }

    // World edge natural mountain boundary
    const dEdge = Math.hypot(x, z);
    if (dEdge > WORLD_RADIUS - 65) {
      const et = smoothstep(WORLD_RADIUS - 65, WORLD_RADIUS + 20, dEdge);
      h += et * 48.0;
    }

    return h;
  }

  function getSlope(x, z) {
    const e = 1.4;
    const dx = getHeight(x + e, z) - getHeight(x - e, z);
    const dz = getHeight(x, z + e) - getHeight(x, z - e);
    return Math.hypot(dx, dz) / (2 * e);
  }

  function getBiomeColor(x, z, h) {
    const b = getBiomeInfo(x, z).id;
    const n = fbm(x * 0.04, z * 0.04, 2);

    // Underwater sandy/muddy bed
    if (h < WATER_LEVEL - 0.5) return [0.34, 0.31, 0.22];
    // Sandy riverbank / beach shoreline
    if (h < WATER_LEVEL + 1.1) return [0.68, 0.61, 0.43];

    if (b === 'volcano') {
      if (h > 48) return [0.22, 0.14, 0.12];
      return [0.2 + n * 0.08, 0.17 + n * 0.05, 0.16 + n * 0.04];
    }
    if (b === 'mountains' || h > 24) {
      return [0.38 + n * 0.1, 0.36 + n * 0.09, 0.33 + n * 0.08];
    }
    if (b === 'swamp') {
      return [0.16 + n * 0.08, 0.25 + n * 0.09, 0.16 + n * 0.06];
    }
    if (b === 'hidden-valley') {
      return [0.2 + n * 0.12, 0.48 + n * 0.14, 0.24 + n * 0.08];
    }
    if (b === 'plains') {
      return [0.34 + n * 0.14, 0.46 + n * 0.12, 0.18 + n * 0.06];
    }
    if (b === 'river-valley') {
      return [0.19 + n * 0.1, 0.44 + n * 0.12, 0.18 + n * 0.06];
    }
    // Ancient Dense Forest
    return [0.13 + n * 0.08, 0.34 + n * 0.12, 0.14 + n * 0.06];
  }

  return {
    WORLD_RADIUS,
    WATER_LEVEL,
    LANDMARKS,
    getHeight,
    getSlope,
    getBiomeInfo,
    getBiomeColor,
    riverDistance,
    fbm,
    hash2
  };
})();
