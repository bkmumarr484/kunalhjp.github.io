/* ==========================================================================
   COSMIC RACER — Procedural Web Audio Synthesizer
   Cute futuristic music loop, engine hum, sparkles, boost, collision & UI
   ========================================================================== */

window.CosmicAudio = (() => {
  'use strict';

  let ctx = null;
  let musicEnabled = true;
  let sfxEnabled = true;
  let engineOsc = null;
  let engineGain = null;
  let musicTimer = null;
  let musicStep = 0;
  let isRacing = false;
  let isBoosting = false;

  // Cute dreamy pentatonic/Lydian arpeggio notes (Hz)
  const MELODY = [
    523.25, 659.25, 783.99, 987.77,
    783.99, 659.25, 587.33, 739.99,
    440.00, 523.25, 659.25, 880.00,
    659.25, 587.33, 493.88, 783.99
  ];
  const BASS = [130.81, 130.81, 146.83, 146.83, 110.00, 110.00, 123.47, 146.83];

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function configure({ music, sfx }) {
    if (typeof music === 'boolean') musicEnabled = music;
    if (typeof sfx === 'boolean') sfxEnabled = sfx;
    if (!musicEnabled) stopMusic();
    else if (isRacing) startMusic();
    if (!sfxEnabled && engineGain && ctx) {
      engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    }
  }

  function unlock() {
    ensureContext();
    startEngine();
    if (musicEnabled) startMusic();
  }

  function playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0, slideTo = null) {
    if (!sfxEnabled) return;
    const ac = ensureContext();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + duration);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function startEngine() {
    if (!sfxEnabled) return;
    const ac = ensureContext();
    if (!ac || engineOsc) return;
    engineOsc = ac.createOscillator();
    engineGain = ac.createGain();
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    engineOsc.type = 'triangle';
    engineOsc.frequency.value = 68;
    engineGain.gain.value = 0.0001;

    engineOsc.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(ac.destination);
    engineOsc.start();
  }

  function updateEngine(active, speedRatio, boostActive) {
    isRacing = active;
    isBoosting = boostActive;
    if (!ctx || !engineOsc || !engineGain) return;
    const targetVol = active && sfxEnabled ? (boostActive ? 0.065 : 0.032) : 0.0001;
    const targetFreq = 62 + speedRatio * 48 + (boostActive ? 54 : 0);
    engineGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.1);
    engineOsc.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.08);
  }

  function startMusic() {
    if (!musicEnabled || musicTimer) return;
    const ac = ensureContext();
    if (!ac) return;
    musicTimer = setInterval(() => {
      if (!musicEnabled || !ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const note = MELODY[musicStep % MELODY.length];
      const vol = isRacing ? (isBoosting ? 0.042 : 0.032) : 0.02;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isBoosting ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(note * (isBoosting ? 1.122 : 1), t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);

      if (musicStep % 2 === 0) {
        const b = BASS[Math.floor(musicStep / 2) % BASS.length];
        const bosc = ctx.createOscillator();
        const bgain = ctx.createGain();
        bosc.type = 'triangle';
        bosc.frequency.setValueAtTime(b, t);
        bgain.gain.setValueAtTime(0.0001, t);
        bgain.gain.linearRampToValueAtTime(vol * 0.9, t + 0.03);
        bgain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
        bosc.connect(bgain);
        bgain.connect(ctx.destination);
        bosc.start(t);
        bosc.stop(t + 0.38);
      }

      musicStep++;
    }, 235);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  // SFX Triggers
  function playClick() {
    playTone(620, 0.075, 'sine', 0.06, 0, 880);
  }

  function playPickup(combo = 1, isRare = false) {
    const pitchBoost = Math.min(combo - 1, 6) * 55;
    if (isRare) {
      playTone(880 + pitchBoost, 0.14, 'triangle', 0.09, 0);
      playTone(1174.66 + pitchBoost, 0.16, 'sine', 0.09, 0.06);
      playTone(1567.98 + pitchBoost, 0.24, 'sine', 0.08, 0.12);
    } else {
      playTone(720 + pitchBoost, 0.09, 'sine', 0.07, 0, 1040 + pitchBoost);
      playTone(1080 + pitchBoost, 0.12, 'triangle', 0.045, 0.04);
    }
  }

  function playPowerUp() {
    playTone(523.25, 0.12, 'triangle', 0.08, 0);
    playTone(659.25, 0.12, 'triangle', 0.08, 0.06);
    playTone(783.99, 0.14, 'triangle', 0.08, 0.12);
    playTone(1046.5, 0.26, 'sine', 0.09, 0.18);
  }

  function playBoost() {
    playTone(180, 0.38, 'sawtooth', 0.055, 0, 760);
    playTone(360, 0.34, 'triangle', 0.06, 0.04, 1120);
  }

  function playHit(shielded = false) {
    if (shielded) {
      playTone(660, 0.18, 'triangle', 0.09, 0, 260);
      playTone(990, 0.2, 'sine', 0.06, 0.03, 440);
      return;
    }
    playTone(170, 0.26, 'sawtooth', 0.09, 0, 48);
    playTone(110, 0.22, 'square', 0.05, 0.02, 36);
  }

  function playUnlock() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      playTone(f, 0.22, 'triangle', 0.08, i * 0.065);
    });
  }

  function playGameOver() {
    playTone(440, 0.22, 'triangle', 0.08, 0, 349.23);
    playTone(349.23, 0.26, 'triangle', 0.08, 0.18, 293.66);
    playTone(261.63, 0.42, 'sine', 0.08, 0.38, 196.0);
  }

  return {
    configure,
    unlock,
    updateEngine,
    startMusic,
    stopMusic,
    playClick,
    playPickup,
    playPowerUp,
    playBoost,
    playHit,
    playUnlock,
    playGameOver
  };
})();
