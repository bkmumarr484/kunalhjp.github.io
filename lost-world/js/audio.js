/* ==========================================================================
   LOST WORLD — Positional 3D Web Audio API Environmental & Dinosaur Sound
   Birds, wind, rushing waterfall, rain, thunder, roars & heavy footsteps
   ========================================================================== */

window.LostAudio = (() => {
  'use strict';

  let ctx = null;
  let enabled = true;
  let windGain = null;
  let rainGain = null;
  let waterGain = null;
  let birdTimer = null;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function createNoiseBuffer(ac, seconds = 2) {
    const len = ac.sampleRate * seconds;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function unlock() {
    const ac = ensure();
    if (!ac || windGain) return;
    const noiseBuf = createNoiseBuffer(ac, 3);

    // Forest wind loop
    const windSrc = ac.createBufferSource();
    windSrc.buffer = noiseBuf; windSrc.loop = true;
    const windFilter = ac.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 320; windFilter.Q.value = 0.8;
    windGain = ac.createGain(); windGain.gain.value = 0.025;
    windSrc.connect(windFilter).connect(windGain).connect(ac.destination);
    windSrc.start();

    // Rain loop
    const rainSrc = ac.createBufferSource();
    rainSrc.buffer = noiseBuf; rainSrc.loop = true;
    const rainFilter = ac.createBiquadFilter();
    rainFilter.type = 'highpass'; rainFilter.frequency.value = 1200;
    rainGain = ac.createGain(); rainGain.gain.value = 0.0;
    rainSrc.connect(rainFilter).connect(rainGain).connect(ac.destination);
    rainSrc.start();

    // Waterfall / river rushing noise
    const watSrc = ac.createBufferSource();
    watSrc.buffer = noiseBuf; watSrc.loop = true;
    const watFilter = ac.createBiquadFilter();
    watFilter.type = 'lowpass'; watFilter.frequency.value = 540;
    waterGain = ac.createGain(); waterGain.gain.value = 0.0;
    watSrc.connect(watFilter).connect(waterGain).connect(ac.destination);
    watSrc.start();

    // Occasional distant jungle birds
    birdTimer = setInterval(() => {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      if (Math.random() > 0.45) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const base = 1750 + Math.random() * 900;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.28, t + 0.09);
      osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.19);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.014, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g).connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.25);
    }, 3200);
  }

  function setEnabled(flag) {
    enabled = !!flag;
    if (!ctx) return;
    if (!enabled) {
      if (windGain) windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      if (rainGain) rainGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      if (waterGain) waterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    }
  }

  function updateAmbience(px, pz, weatherId) {
    if (!ctx || !enabled) return;
    const isRain = weatherId === 'rain' || weatherId === 'storm';
    const isStorm = weatherId === 'storm';
    if (windGain) windGain.gain.setTargetAtTime(isStorm ? 0.075 : (isRain ? 0.045 : 0.022), ctx.currentTime, 0.4);
    if (rainGain) rainGain.gain.setTargetAtTime(isStorm ? 0.065 : (isRain ? 0.038 : 0.0), ctx.currentTime, 0.5);

    // Distance to nearest waterfall (0,-76) or (208,-214)
    const d1 = Math.hypot(px - 0, pz + 76);
    const d2 = Math.hypot(px - 208, pz + 214);
    const dWf = Math.min(d1, d2);
    const wfVol = Math.max(0, 1 - dWf / 92) * 0.095;
    if (waterGain) waterGain.gain.setTargetAtTime(wfVol, ctx.currentTime, 0.3);
  }

  function getPanAndGain(sx, sz, px, pz, pyaw, maxDist = 90) {
    const dx = sx - px;
    const dz = sz - pz;
    const dist = Math.hypot(dx, dz);
    if (dist > maxDist) return null;
    const atten = Math.pow(1 - dist / maxDist, 1.5);
    const angle = Math.atan2(dx, dz) - pyaw;
    const pan = Math.max(-1, Math.min(1, Math.sin(angle)));
    return { gain: atten, pan };
  }

  function playDinoCall(type, sx, sz, px, pz, pyaw) {
    const ac = ensure();
    if (!ac) return;
    const sp = getPanAndGain(sx, sz, px, pz, pyaw, 110);
    if (!sp) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    const panner = ac.createStereoPanner ? ac.createStereoPanner() : null;

    osc.type = type === 'trex' || type === 'raptor' ? 'sawtooth' : 'triangle';
    const base = type === 'trex' ? 115 : type === 'raptor' ? 390 : type === 'brachiosaurus' ? 92 : 165;
    const dur = type === 'trex' ? 1.15 : type === 'raptor' ? 0.35 : 0.75;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * (type === 'trex' ? 0.48 : 1.32), t + dur * 0.55);
    osc.frequency.exponentialRampToValueAtTime(base * 0.42, t + dur);

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = type === 'trex' ? 420 : 950;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.11 * sp.gain, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter).connect(g);
    if (panner) {
      panner.pan.value = sp.pan;
      g.connect(panner).connect(ac.destination);
    } else {
      g.connect(ac.destination);
    }
    osc.start(t); osc.stop(t + dur + 0.04);
  }

  function playFootstepHeavy(sx, sz, px, pz, pyaw) {
    const ac = ensure();
    if (!ac) return;
    const sp = getPanAndGain(sx, sz, px, pz, pyaw, 65);
    if (!sp) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(72, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.16);
    g.gain.setValueAtTime(0.14 * sp.gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(g).connect(ac.destination);
    osc.start(t); osc.stop(t + 0.2);
  }

  function playThunder() {
    const ac = ensure();
    if (!ac) return;
    const buf = createNoiseBuffer(ac, 2.2);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 180;
    const g = ac.createGain();
    const t = ac.currentTime;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
    src.connect(f).connect(g).connect(ac.destination);
    src.start(t); src.stop(t + 2.15);
  }

  function playStep(inWater = false, quiet = false) {
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = inWater ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(inWater ? 340 : 120, t);
    osc.frequency.exponentialRampToValueAtTime(inWater ? 180 : 60, t + 0.08);
    g.gain.setValueAtTime(quiet ? 0.015 : (inWater ? 0.04 : 0.025), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    osc.connect(g).connect(ac.destination);
    osc.start(t); osc.stop(t + 0.1);
  }

  function playDiscovery() {
    const ac = ensure();
    if (!ac) return;
    [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const t = ac.currentTime + i * 0.09;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(g).connect(ac.destination);
      osc.start(t); osc.stop(t + 0.48);
    });
  }

  function playClick() {
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(720, t + 0.05);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    osc.connect(g).connect(ac.destination);
    osc.start(t); osc.stop(t + 0.08);
  }

  return {
    unlock,
    setEnabled,
    updateAmbience,
    playDinoCall,
    playFootstepHeavy,
    playThunder,
    playStep,
    playDiscovery,
    playClick
  };
})();
