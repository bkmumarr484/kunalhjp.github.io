/* HIDE & HUNT — Procedural PBR Texture Library, Rounded Geometry & Studio PMREM */
window.HHTextures = (function () {
  const cache = {};
  let sharedAniso = 4;

  function setAnisotropy(val) {
    sharedAniso = Math.max(1, Math.min(8, val || 4));
  }

  // Deterministic pseudo-random for crisp repeatable textures
  function mulberry32(a) {
    return function () {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function finalizeTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = sharedAniso;
    if (isColor) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function getCachedMaterial(key, builder) {
    if (!cache[key]) cache[key] = builder();
    return cache[key];
  }

  function cloneRepeat(mat, rx, ry) {
    if (rx === 1 && ry === 1) return mat;
    const m = mat.clone();
    if (mat.map) { m.map = mat.map.clone(); m.map.repeat.set(rx, ry); m.map.needsUpdate = true; }
    if (mat.bumpMap) { m.bumpMap = mat.bumpMap.clone(); m.bumpMap.repeat.set(rx, ry); m.bumpMap.needsUpdate = true; }
    if (mat.roughnessMap) { m.roughnessMap = mat.roughnessMap.clone(); m.roughnessMap.repeat.set(rx, ry); m.roughnessMap.needsUpdate = true; }
    return m;
  }

  // ---- Wood Plank PBR (color + bump + roughness) ----
  function woodPair(baseHex, grainHex, plankCount = 6, seed = 101, glossy = 0.38) {
    const key = `wood_${baseHex}_${grainHex}_${plankCount}_${seed}_${glossy}`;
    return getCachedMaterial(key, () => {
      const S = 512;
      const cc = makeCanvas(S, S), cb = makeCanvas(S, S), cr = makeCanvas(S, S);
      const gc = cc.getContext('2d'), gb = cb.getContext('2d'), gr = cr.getContext('2d');
      const rng = mulberry32(seed);
      const ph = S / plankCount;

      gc.fillStyle = baseHex; gc.fillRect(0, 0, S, S);
      gb.fillStyle = '#909090'; gb.fillRect(0, 0, S, S);
      gr.fillStyle = `rgb(${Math.round(glossy * 255)},${Math.round(glossy * 255)},${Math.round(glossy * 255)})`;
      gr.fillRect(0, 0, S, S);

      for (let i = 0; i < plankCount; i++) {
        const y = i * ph;
        // subtle plank tonal variation
        const shift = (rng() - 0.5) * 0.16;
        gc.fillStyle = shift > 0 ? `rgba(255,238,210,${shift})` : `rgba(28,16,8,${-shift})`;
        gc.fillRect(0, y, S, ph);

        const rVar = Math.round(Math.max(40, Math.min(230, glossy * 255 + (rng() - 0.5) * 35)));
        gr.fillStyle = `rgb(${rVar},${rVar},${rVar})`;
        gr.fillRect(0, y, S, ph);

        // fine wood grain streaks
        for (let g = 0; g < 36; g++) {
          const gy = y + rng() * ph;
          gc.strokeStyle = grainHex;
          gc.globalAlpha = 0.08 + rng() * 0.14;
          gc.lineWidth = 0.8 + rng() * 2.2;
          gc.beginPath();
          gc.moveTo(0, gy);
          const amp = 1.5 + rng() * 4.5;
          const phase = rng() * Math.PI * 2;
          for (let x = 0; x <= S; x += 32) {
            gc.lineTo(x, gy + Math.sin(x * 0.02 + phase) * amp);
          }
          gc.stroke();

          gb.strokeStyle = rng() > 0.5 ? '#b4b4b4' : '#6c6c6c';
          gb.globalAlpha = 0.25;
          gb.lineWidth = 1;
          gb.beginPath();
          gb.moveTo(0, gy);
          gb.lineTo(S, gy + (rng() - 0.5) * 2);
          gb.stroke();
        }
        gc.globalAlpha = 1;
        gb.globalAlpha = 1;

        // bevel seam between planks
        gc.fillStyle = 'rgba(20,12,6,0.45)';
        gc.fillRect(0, y, S, 2.5);
        gb.fillStyle = '#222';
        gb.fillRect(0, y, S, 3);
        gr.fillStyle = '#dcdcdc';
        gr.fillRect(0, y, S, 3);

        // vertical staggered butt joint
        const jx = Math.floor((rng() * 0.65 + 0.15) * S);
        gc.fillStyle = 'rgba(20,12,6,0.42)';
        gc.fillRect(jx, y, 2.2, ph);
        gb.fillStyle = '#262626';
        gb.fillRect(jx, y, 2.5, ph);
      }

      return new THREE.MeshStandardMaterial({
        map: finalizeTex(cc, 1, 1, true),
        bumpMap: finalizeTex(cb, 1, 1, false),
        bumpScale: 0.018,
        roughnessMap: finalizeTex(cr, 1, 1, false),
        roughness: 1.0,
        metalness: 0.04
      });
    });
  }

  // ---- Ceramic / Terrazzo / Marble Tile PBR ----
  function tileMaterial(bgHex, groutHex, cols = 4, seed = 202, rough = 0.26, speckle = false) {
    const key = `tile_${bgHex}_${groutHex}_${cols}_${seed}_${rough}_${speckle}`;
    return getCachedMaterial(key, () => {
      const S = 512;
      const cc = makeCanvas(S, S), cb = makeCanvas(S, S);
      const gc = cc.getContext('2d'), gb = cb.getContext('2d');
      const rng = mulberry32(seed);
      const ts = S / cols;

      gc.fillStyle = bgHex; gc.fillRect(0, 0, S, S);
      gb.fillStyle = '#dcdcdc'; gb.fillRect(0, 0, S, S);

      for (let r = 0; r < cols; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * ts, y = r * ts;
          const v = (rng() - 0.5) * 0.08;
          gc.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
          gc.fillRect(x, y, ts, ts);

          if (speckle) {
            const colors = ['#cbd5e1', '#94a3b8', '#f59e0b', '#e2e8f0', '#64748b'];
            for (let k = 0; k < 28; k++) {
              gc.fillStyle = colors[Math.floor(rng() * colors.length)];
              gc.globalAlpha = 0.25 + rng() * 0.35;
              const rad = 1.5 + rng() * 4.5;
              gc.beginPath();
              gc.arc(x + 4 + rng() * (ts - 8), y + 4 + rng() * (ts - 8), rad, 0, Math.PI * 2);
              gc.fill();
            }
            gc.globalAlpha = 1;
          } else {
            // subtle marble veins
            for (let m = 0; m < 3; m++) {
              gc.strokeStyle = 'rgba(120,130,145,0.14)';
              gc.lineWidth = 1 + rng() * 2;
              gc.beginPath();
              let vx = x + rng() * ts, vy = y;
              gc.moveTo(vx, vy);
              for (let s = 1; s <= 5; s++) {
                vx += (rng() - 0.5) * ts * 0.35;
                vy = y + (ts * s) / 5;
                gc.lineTo(Math.max(x, Math.min(x + ts, vx)), vy);
              }
              gc.stroke();
            }
          }
        }
      }

      // Grout lines
      gc.fillStyle = groutHex;
      gb.fillStyle = '#303030';
      for (let i = 0; i <= cols; i++) {
        const p = Math.round(i * ts);
        gc.fillRect(p - 2, 0, 4, S);
        gc.fillRect(0, p - 2, S, 4);
        gb.fillRect(p - 2, 0, 4, S);
        gb.fillRect(0, p - 2, S, 4);
      }

      return new THREE.MeshStandardMaterial({
        map: finalizeTex(cc, 1, 1, true),
        bumpMap: finalizeTex(cb, 1, 1, false),
        bumpScale: 0.015,
        roughness: rough,
        metalness: 0.08
      });
    });
  }

  // ---- Plaster / Painted Wall PBR ----
  function plasterMaterial(hex, seed = 303, rough = 0.86) {
    const key = `plaster_${hex}_${seed}_${rough}`;
    return getCachedMaterial(key, () => {
      const S = 256;
      const cc = makeCanvas(S, S), cb = makeCanvas(S, S);
      const gc = cc.getContext('2d'), gb = cb.getContext('2d');
      const rng = mulberry32(seed);
      gc.fillStyle = hex; gc.fillRect(0, 0, S, S);
      gb.fillStyle = '#808080'; gb.fillRect(0, 0, S, S);

      for (let i = 0; i < 650; i++) {
        const x = rng() * S, y = rng() * S, rad = 2 + rng() * 14;
        gc.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.025)';
        gc.beginPath(); gc.arc(x, y, rad, 0, Math.PI * 2); gc.fill();
        gb.fillStyle = rng() > 0.5 ? 'rgba(200,200,200,0.08)' : 'rgba(50,50,50,0.08)';
        gb.beginPath(); gb.arc(x, y, rad * 0.5, 0, Math.PI * 2); gb.fill();
      }
      return new THREE.MeshStandardMaterial({
        map: finalizeTex(cc, 1, 1, true),
        bumpMap: finalizeTex(cb, 1, 1, false),
        bumpScale: 0.008,
        roughness: rough,
        metalness: 0.02
      });
    });
  }

  // ---- Fabric / Upholstery Weave PBR ----
  function fabricMaterial(hex, seed = 404) {
    const key = `fabric_${hex}_${seed}`;
    return getCachedMaterial(key, () => {
      const S = 256;
      const cc = makeCanvas(S, S), cb = makeCanvas(S, S);
      const gc = cc.getContext('2d'), gb = cb.getContext('2d');
      const rng = mulberry32(seed);
      gc.fillStyle = hex; gc.fillRect(0, 0, S, S);
      gb.fillStyle = '#7c7c7c'; gb.fillRect(0, 0, S, S);

      for (let y = 0; y < S; y += 4) {
        gc.fillStyle = (y % 8 === 0) ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.06)';
        gc.fillRect(0, y, S, 2);
        gb.fillStyle = (y % 8 === 0) ? '#b0b0b0' : '#555';
        gb.fillRect(0, y, S, 2);
      }
      for (let x = 0; x < S; x += 4) {
        gc.fillStyle = (x % 8 === 0) ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
        gc.fillRect(x, 0, 2, S);
      }
      for (let i = 0; i < 180; i++) {
        gc.fillStyle = 'rgba(255,255,255,0.025)';
        gc.fillRect(rng() * S, rng() * S, 6, 2);
      }
      return new THREE.MeshStandardMaterial({
        map: finalizeTex(cc, 2, 2, true),
        bumpMap: finalizeTex(cb, 2, 2, false),
        bumpScale: 0.015,
        roughness: 0.92,
        metalness: 0.02
      });
    });
  }

  // ---- Concrete / Industrial Floor PBR ----
  function concreteMaterial(hex = '#8b9096', seed = 505, rough = 0.72) {
    const key = `conc_${hex}_${seed}_${rough}`;
    return getCachedMaterial(key, () => {
      const S = 512;
      const cc = makeCanvas(S, S), cb = makeCanvas(S, S);
      const gc = cc.getContext('2d'), gb = cb.getContext('2d');
      const rng = mulberry32(seed);
      gc.fillStyle = hex; gc.fillRect(0, 0, S, S);
      gb.fillStyle = '#808080'; gb.fillRect(0, 0, S, S);

      for (let i = 0; i < 1400; i++) {
        const x = rng() * S, y = rng() * S, rad = 2 + rng() * 20;
        const a = 0.02 + rng() * 0.04;
        gc.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(15,20,25,${a})`;
        gc.beginPath(); gc.arc(x, y, rad, 0, Math.PI * 2); gc.fill();
        gb.fillStyle = rng() > 0.5 ? 'rgba(220,220,220,0.08)' : 'rgba(30,30,30,0.08)';
        gb.beginPath(); gb.arc(x, y, rad * 0.5, 0, Math.PI * 2); gb.fill();
      }
      // expansion joints
      gc.strokeStyle = 'rgba(0,0,0,0.18)'; gc.lineWidth = 2;
      gc.beginPath(); gc.moveTo(S / 2, 0); gc.lineTo(S / 2, S); gc.moveTo(0, S / 2); gc.lineTo(S, S / 2); gc.stroke();

      return new THREE.MeshStandardMaterial({
        map: finalizeTex(cc, 1, 1, true),
        bumpMap: finalizeTex(cb, 1, 1, false),
        bumpScale: 0.016,
        roughness: rough,
        metalness: 0.05
      });
    });
  }

  // ---- Lush Grass / Garden PBR ----
  function grassMaterial(seed = 606) {
    return getCachedMaterial(`grass_${seed}`, () => {
      const S = 512;
      const cc = makeCanvas(S, S), cb = makeCanvas(S, S);
      const gc = cc.getContext('2d'), gb = cb.getContext('2d');
      const rng = mulberry32(seed);
      gc.fillStyle = '#4e8a47'; gc.fillRect(0, 0, S, S);
      gb.fillStyle = '#707070'; gb.fillRect(0, 0, S, S);

      for (let i = 0; i < 4000; i++) {
        const x = rng() * S, y = rng() * S;
        const hue = 96 + (rng() - 0.5) * 28;
        const lit = 30 + rng() * 24;
        gc.strokeStyle = `hsl(${hue}, 44%, ${lit}%)`;
        gc.lineWidth = 1.2 + rng() * 1.4;
        gc.beginPath();
        gc.moveTo(x, y);
        gc.lineTo(x + (rng() - 0.5) * 6, y - 4 - rng() * 9);
        gc.stroke();
        gb.fillStyle = rng() > 0.5 ? '#c0c0c0' : '#404040';
        gb.fillRect(x, y, 2, 4);
      }
      return new THREE.MeshStandardMaterial({
        map: finalizeTex(cc, 1, 1, true),
        bumpMap: finalizeTex(cb, 1, 1, false),
        bumpScale: 0.03,
        roughness: 0.94,
        metalness: 0.0
      });
    });
  }

  // ---- Brick Wall PBR ----
  function brickMaterial(brickHex = '#9e5440', mortarHex = '#d5cdc0', seed = 707) {
    return getCachedMaterial(`brick_${brickHex}_${mortarHex}`, () => {
      const S = 512;
      const cc = makeCanvas(S, S), cb = makeCanvas(S, S);
      const gc = cc.getContext('2d'), gb = cb.getContext('2d');
      const rng = mulberry32(seed);
      gc.fillStyle = mortarHex; gc.fillRect(0, 0, S, S);
      gb.fillStyle = '#303030'; gb.fillRect(0, 0, S, S);

      const rows = 8, cols = 4;
      const bh = S / rows, bw = S / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (bw / 2);
        for (let c = -1; c <= cols; c++) {
          const x = c * bw + off + 3, y = r * bh + 3;
          gc.fillStyle = brickHex;
          gc.fillRect(x, y, bw - 6, bh - 6);
          const v = (rng() - 0.5) * 0.22;
          gc.fillStyle = v > 0 ? `rgba(255,210,180,${v})` : `rgba(20,10,8,${-v})`;
          gc.fillRect(x, y, bw - 6, bh - 6);
          gb.fillStyle = `rgb(${180 + Math.floor((rng() - 0.5) * 40)},180,180)`;
          gb.fillRect(x, y, bw - 6, bh - 6);
        }
      }
      return new THREE.MeshStandardMaterial({
        map: finalizeTex(cc, 1, 1, true),
        bumpMap: finalizeTex(cb, 1, 1, false),
        bumpScale: 0.032,
        roughness: 0.88,
        metalness: 0.02
      });
    });
  }

  // ---- Corrugated Metal / Container PBR ----
  function metalPanelMaterial(hex = '#2f6a87', seed = 808) {
    return getCachedMaterial(`metalp_${hex}`, () => {
      const S = 256;
      const cc = makeCanvas(S, S), cb = makeCanvas(S, S);
      const gc = cc.getContext('2d'), gb = cb.getContext('2d');
      gc.fillStyle = hex; gc.fillRect(0, 0, S, S);
      const ridges = 16, rw = S / ridges;
      for (let i = 0; i < ridges; i++) {
        const x = i * rw;
        const g1 = gc.createLinearGradient(x, 0, x + rw, 0);
        g1.addColorStop(0, 'rgba(0,0,0,0.28)');
        g1.addColorStop(0.35, 'rgba(255,255,255,0.16)');
        g1.addColorStop(0.7, 'rgba(0,0,0,0.08)');
        g1.addColorStop(1, 'rgba(0,0,0,0.28)');
        gc.fillStyle = g1; gc.fillRect(x, 0, rw, S);

        const g2 = gb.createLinearGradient(x, 0, x + rw, 0);
        g2.addColorStop(0, '#333'); g2.addColorStop(0.5, '#e8e8e8'); g2.addColorStop(1, '#333');
        gb.fillStyle = g2; gb.fillRect(x, 0, rw, S);
      }
      return new THREE.MeshStandardMaterial({
        map: finalizeTex(cc, 1, 1, true),
        bumpMap: finalizeTex(cb, 1, 1, false),
        bumpScale: 0.035,
        roughness: 0.42,
        metalness: 0.62
      });
    });
  }

  // ---- Corrugated Cardboard Box Texture ----
  function cardboardMaterial(hex = '#b98f60', tape = true) {
    return getCachedMaterial(`box_${hex}_${tape}`, () => {
      const S = 256;
      const cc = makeCanvas(S, S), cb = makeCanvas(S, S);
      const gc = cc.getContext('2d'), gb = cb.getContext('2d');
      const rng = mulberry32(909);
      gc.fillStyle = hex; gc.fillRect(0, 0, S, S);
      gb.fillStyle = '#888'; gb.fillRect(0, 0, S, S);
      for (let i = 0; i < 600; i++) {
        gc.fillStyle = rng() > 0.5 ? 'rgba(255,235,205,0.06)' : 'rgba(60,40,18,0.08)';
        gc.fillRect(rng() * S, rng() * S, 8 + rng() * 14, 1.5);
      }
      if (tape) {
        gc.fillStyle = 'rgba(225,200,150,0.72)';
        gc.fillRect(0, S / 2 - 14, S, 28);
        // subtle shipping label
        gc.fillStyle = '#f8f5ef';
        gc.fillRect(28, 30, 62, 40);
        gc.fillStyle = '#222';
        for (let b = 0; b < 14; b++) gc.fillRect(34 + b * 3.5, 48, (b % 3 === 0 ? 2 : 1), 16);
      }
      return new THREE.MeshStandardMaterial({
        map: finalizeTex(cc, 1, 1, true),
        bumpMap: finalizeTex(cb, 1, 1, false),
        bumpScale: 0.012,
        roughness: 0.85,
        metalness: 0.0
      });
    });
  }

  // ---- Patterned Rug / Carpet PBR ----
  function rugMaterial(primary = '#8d3b32', accent = '#e8c78a', seed = 1111) {
    return getCachedMaterial(`rug_${primary}_${accent}`, () => {
      const S = 256;
      const cc = makeCanvas(S, S);
      const gc = cc.getContext('2d');
      gc.fillStyle = primary; gc.fillRect(0, 0, S, S);
      gc.strokeStyle = accent; gc.lineWidth = 10; gc.strokeRect(18, 18, S - 36, S - 36);
      gc.strokeStyle = 'rgba(255,255,255,0.35)'; gc.lineWidth = 3; gc.strokeRect(32, 32, S - 64, S - 64);
      gc.fillStyle = accent;
      gc.beginPath();
      gc.moveTo(S / 2, 62); gc.lineTo(S - 62, S / 2); gc.lineTo(S / 2, S - 62); gc.lineTo(62, S / 2);
      gc.closePath(); gc.fill();
      gc.fillStyle = primary;
      gc.beginPath();
      gc.moveTo(S / 2, 90); gc.lineTo(S - 90, S / 2); gc.lineTo(S / 2, S - 90); gc.lineTo(90, S / 2);
      gc.closePath(); gc.fill();
      const rng = mulberry32(seed);
      for (let i = 0; i < 1600; i++) {
        gc.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
        gc.fillRect(rng() * S, rng() * S, 2, 2);
      }
      return new THREE.MeshStandardMaterial({
        map: finalizeTex(cc, 1, 1, true),
        roughness: 0.96,
        metalness: 0.0
      });
    });
  }

  // ---- Screen / TV / Monitor Glow Canvas ----
  function screenMaterial(mode = 'tv') {
    return getCachedMaterial(`screen_${mode}`, () => {
      const c = makeCanvas(256, 144);
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 256, 144);
      if (mode === 'tv') {
        grad.addColorStop(0, '#0f2027'); grad.addColorStop(0.5, '#2c5364'); grad.addColorStop(1, '#e8985e');
      } else if (mode === 'code') {
        grad.addColorStop(0, '#0c1426'); grad.addColorStop(1, '#16294a');
      } else {
        grad.addColorStop(0, '#1e3a5f'); grad.addColorStop(1, '#0ea5e9');
      }
      g.fillStyle = grad; g.fillRect(0, 0, 256, 144);
      if (mode === 'tv') {
        // stylized landscape vista
        g.fillStyle = '#f5c07a'; g.beginPath(); g.arc(192, 48, 22, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#1b3644'; g.beginPath(); g.moveTo(0, 144); g.lineTo(68, 76); g.lineTo(148, 144); g.fill();
        g.fillStyle = '#102430'; g.beginPath(); g.moveTo(96, 144); g.lineTo(176, 86); g.lineTo(256, 144); g.fill();
      } else {
        g.fillStyle = 'rgba(125,211,252,0.55)';
        for (let r = 0; r < 9; r++) {
          g.fillRect(22, 18 + r * 12, 40 + ((r * 37) % 140), 4);
        }
      }
      const tex = finalizeTex(c, 1, 1, true);
      return new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.42,
        roughness: 0.12,
        metalness: 0.25
      });
    });
  }

  // ---- Rounded Beveled Box Helper for realistic furniture ----
  function createRoundedBox(w, h, d, r = 0.04, bevel = 0.015) {
    const rad = Math.min(r, w * 0.25, h * 0.25);
    const hw = w / 2 - bevel, hh = h / 2 - bevel;
    const shape = new THREE.Shape();
    shape.moveTo(-hw + rad, -hh);
    shape.lineTo(hw - rad, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + rad);
    shape.lineTo(hw, hh - rad);
    shape.quadraticCurveTo(hw, hh, hw - rad, hh);
    shape.lineTo(-hw + rad, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - rad);
    shape.lineTo(-hw, -hh + rad);
    shape.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, d - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 4
    });
    geo.center();
    return geo;
  }

  // ---- Procedural Bright Interior Environment Map (PMREM) ----
  function buildEnvMap(renderer, tintTop = '#7eb2e5', tintMid = '#cfd6de', tintBottom = '#695b4c') {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();

    const sphereGeo = new THREE.SphereGeometry(20, 24, 16);
    const c = makeCanvas(256, 128);
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, tintTop);
    grad.addColorStop(0.48, tintMid);
    grad.addColorStop(0.56, tintBottom);
    grad.addColorStop(1, '#4a433b');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
    // bright softbox window panels for realistic reflections on glass/chrome
    g.fillStyle = 'rgba(255,250,235,0.95)';
    g.fillRect(36, 22, 46, 28);
    g.fillRect(156, 26, 42, 26);
    const envTex = new THREE.CanvasTexture(c);
    envTex.encoding = THREE.sRGBEncoding;
    const sphereMat = new THREE.MeshBasicMaterial({ map: envTex, side: THREE.BackSide });
    envScene.add(new THREE.Mesh(sphereGeo, sphereMat));

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    sphereGeo.dispose();
    sphereMat.dispose();
    envTex.dispose();
    return rt.texture;
  }

  // Common reusable PBR material palette
  function palette() {
    return {
      oakFloor: woodPair('#b88958', '#7d5630', 6, 101, 0.36),
      walnutWood: woodPair('#6e4930', '#3f2616', 4, 102, 0.34),
      lightWood: woodPair('#d7be98', '#a88a5d', 5, 103, 0.44),
      whiteMarble: tileMaterial('#f0eeea', '#d6d2cb', 2, 201, 0.16, false),
      bathTile: tileMaterial('#dce8eb', '#b4c6cb', 6, 202, 0.22, false),
      mallTerrazzo: tileMaterial('#eae4da', '#d0c8bc', 3, 203, 0.24, true),
      schoolTile: tileMaterial('#e5e0d4', '#c5beaf', 4, 204, 0.35, false),
      officeCarpet: fabricMaterial('#5c6b7a', 409),
      creamWall: plasterMaterial('#ede6da', 301, 0.88),
      warmWall: plasterMaterial('#e7dbc9', 302, 0.88),
      sageWall: plasterMaterial('#cfe0d3', 303, 0.88),
      slateWall: plasterMaterial('#cfd6de', 304, 0.84),
      navyWall: plasterMaterial('#2f4156', 305, 0.8),
      coralWall: plasterMaterial('#e39c88', 306, 0.84),
      yellowWall: plasterMaterial('#eedb9d', 307, 0.86),
      brick: brickMaterial('#9e5440', '#d8d0c3', 707),
      concrete: concreteMaterial('#8c9298', 501, 0.72),
      darkConcrete: concreteMaterial('#5b6169', 502, 0.76),
      asphalt: concreteMaterial('#3e434a', 503, 0.86),
      grass: grassMaterial(606),
      chrome: new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 0.92, roughness: 0.14 }),
      brushedSteel: new THREE.MeshStandardMaterial({ color: '#c4ccd4', metalness: 0.82, roughness: 0.28 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: '#2b3038', metalness: 0.72, roughness: 0.38 }),
      matteBlack: new THREE.MeshStandardMaterial({ color: '#1b1f26', metalness: 0.15, roughness: 0.6 }),
      brass: new THREE.MeshStandardMaterial({ color: '#d4a652', metalness: 0.88, roughness: 0.24 }),
      ceramicWhite: new THREE.MeshStandardMaterial({ color: '#f7f5f0', metalness: 0.04, roughness: 0.16 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#d9f0fa', transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, reflectivity: 0.9 }),
      sofaTeal: fabricMaterial('#2e7d78', 410),
      sofaCream: fabricMaterial('#e7dfd2', 411),
      sofaCoral: fabricMaterial('#c96a5d', 412),
      sofaNavy: fabricMaterial('#324d6e', 413),
      bedBlue: fabricMaterial('#466e96', 414),
      leatherBrown: new THREE.MeshStandardMaterial({ color: '#6b422a', roughness: 0.42, metalness: 0.08 }),
      terracotta: plasterMaterial('#c46d49', 310, 0.78),
      foliage: plasterMaterial('#3c7a43', 311, 0.78),
      foliageBright: plasterMaterial('#599b4f', 312, 0.76),
      cardboard: cardboardMaterial('#b98f60', true),
      cardboardPlain: cardboardMaterial('#c49b6c', false),
      rugWarm: rugMaterial('#934237', '#e8c78a', 1111),
      rugCool: rugMaterial('#2d596b', '#d9e3e8', 1112),
      screenTV: screenMaterial('tv'),
      screenCode: screenMaterial('code'),
      screenOffice: screenMaterial('office'),
      containerBlue: metalPanelMaterial('#2f6a87'),
      containerRed: metalPanelMaterial('#9a3b3b'),
      containerGreen: metalPanelMaterial('#3b7552'),
      containerOrange: metalPanelMaterial('#c96f28')
    };
  }

  return {
    setAnisotropy,
    woodPair,
    tileMaterial,
    plasterMaterial,
    fabricMaterial,
    concreteMaterial,
    grassMaterial,
    brickMaterial,
    metalPanelMaterial,
    cardboardMaterial,
    rugMaterial,
    screenMaterial,
    cloneRepeat,
    createRoundedBox,
    buildEnvMap,
    palette
  };
})();
