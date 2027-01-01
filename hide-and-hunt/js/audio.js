/* HIDE & HUNT — Original Procedural Web Audio Synthesizer & Sound Engine */
window.HHAudio = (function () {
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let musicTimer = null;
  let currentMood = 'off';
  let stepIdx = 0;

  let prefs = { musicVol: 0.35, sfxVol: 0.72, muteAll: false };

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      applyVolumes();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applyVolumes() {
    if (!masterGain) return;
    const t = ctx.currentTime;
    masterGain.gain.setTargetAtTime(prefs.muteAll ? 0 : 1, t, 0.04);
    musicGain.gain.setTargetAtTime(prefs.musicVol * 0.42, t, 0.06);
    sfxGain.gain.setTargetAtTime(prefs.sfxVol * 0.75, t, 0.04);
  }

  function setPreferences(p) {
    prefs = { ...prefs, ...p };
    applyVolumes();
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, target = sfxGain, delay = 0, freqEnd = null) {
    const c = ensure();
    if (!c || !target) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(target);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function noiseBurst(dur, filterFreq, q, vol, delay = 0) {
    const c = ensure();
    if (!c || !sfxGain) return;
    const sr = c.sampleRate;
    const buf = c.createBuffer(1, Math.floor(sr * dur), sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = filterFreq;
    flt.Q.value = q;
    const g = c.createGain();
    const t = c.currentTime + delay;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(sfxGain);
    src.start(t);
  }

  // ---- SFX ----
  function uiClick() {
    tone(660, 0.07, 'triangle', 0.14, sfxGain, 0, 880);
  }

  function footstep(sprint = false) {
    noiseBurst(sprint ? 0.075 : 0.055, sprint ? 320 : 240, 1.4, sprint ? 0.14 : 0.08);
  }

  function jump() {
    tone(180, 0.16, 'sine', 0.16, sfxGain, 0, 340);
  }

  function transform() {
    // Shimmering crystalline morph chord
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, 0.24, 'triangle', 0.11, sfxGain, i * 0.032, f * 1.12);
    });
    noiseBurst(0.22, 2200, 2.5, 0.08, 0.02);
  }

  function untransform() {
    [784, 587, 392].forEach((f, i) => {
      tone(f, 0.18, 'sine', 0.11, sfxGain, i * 0.04, f * 0.88);
    });
  }

  function lockProp(locked) {
    tone(locked ? 520 : 420, 0.08, 'square', 0.07, sfxGain, 0, locked ? 760 : 280);
  }

  function shoot() {
    // Punchy arcade-realistic pulse blaster shot
    noiseBurst(0.11, 1400, 0.8, 0.34);
    tone(220, 0.14, 'sawtooth', 0.2, sfxGain, 0, 58);
    tone(880, 0.06, 'triangle', 0.12, sfxGain, 0, 210);
  }

  function reload() {
    tone(320, 0.08, 'square', 0.09, sfxGain, 0, 260);
    tone(480, 0.09, 'square', 0.09, sfxGain, 0.28, 620);
    tone(740, 0.1, 'triangle', 0.1, sfxGain, 0.56, 820);
  }

  function hitProp() {
    noiseBurst(0.08, 620, 1.8, 0.18);
    tone(140, 0.12, 'triangle', 0.14, sfxGain, 0, 90);
  }

  function hitPlayer() {
    tone(620, 0.09, 'triangle', 0.22, sfxGain, 0, 920);
    tone(980, 0.14, 'sine', 0.16, sfxGain, 0.05, 1180);
  }

  function eliminate() {
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      tone(f, 0.25, 'triangle', 0.15, sfxGain, i * 0.05);
    });
    noiseBurst(0.18, 1800, 1.1, 0.14);
  }

  function whistle() {
    tone(1120, 0.18, 'sine', 0.15, sfxGain, 0, 1680);
    tone(1520, 0.22, 'sine', 0.14, sfxGain, 0.18, 1080);
  }

  function scanPing() {
    tone(680, 0.45, 'sine', 0.14, sfxGain, 0, 1360);
    tone(1020, 0.55, 'sine', 0.08, sfxGain, 0.12, 1740);
  }

  function countdown(final = false) {
    tone(final ? 880 : 520, final ? 0.36 : 0.12, 'triangle', 0.18, sfxGain);
  }

  function matchStart() {
    [261.63, 329.63, 392.0, 523.25].forEach((f, i) => {
      tone(f, 0.32, 'triangle', 0.15, sfxGain, i * 0.075);
    });
  }

  function victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, 0.42, 'triangle', 0.16, sfxGain, i * 0.11);
    });
  }

  function defeat() {
    [392.0, 349.23, 311.13, 261.63].forEach((f, i) => {
      tone(f, 0.38, 'sine', 0.14, sfxGain, i * 0.13);
    });
  }

  function door() {
    noiseBurst(0.16, 400, 1.5, 0.12);
    tone(120, 0.15, 'triangle', 0.12, sfxGain, 0, 82);
  }

  // ---- Adaptive Original Background Music ----
  function startMusic(mood = 'lobby') {
    if (currentMood === mood && musicTimer) return;
    stopMusic();
    currentMood = mood;
    if (mood === 'off') return;
    stepIdx = 0;

    const patterns = {
      lobby: {
        tempo: 420,
        bass: [130.81, 0, 164.81, 0, 146.83, 0, 196.0, 0],
        lead: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 587.33, 493.88],
        type: 'sine',
        vol: 0.11
      },
      prep: {
        tempo: 320,
        bass: [146.83, 146.83, 174.61, 174.61, 196.0, 196.0, 164.81, 164.81],
        lead: [587.33, 0, 698.46, 659.25, 587.33, 0, 783.99, 659.25],
        type: 'triangle',
        vol: 0.10
      },
      hunt: {
        tempo: 260,
        bass: [110, 0, 110, 130.81, 98, 0, 123.47, 110],
        lead: [440, 0, 523.25, 493.88, 392, 0, 440, 329.63],
        type: 'triangle',
        vol: 0.085
      }
    };

    const pat = patterns[mood] || patterns.lobby;
    musicTimer = setInterval(() => {
      if (!ctx || ctx.state !== 'running' || prefs.muteAll || prefs.musicVol <= 0.01) return;
      const i = stepIdx % pat.bass.length;
      if (pat.bass[i]) tone(pat.bass[i], pat.tempo / 1100, 'sine', pat.vol * 0.9, musicGain);
      if (pat.lead[i]) tone(pat.lead[i], pat.tempo / 1350, pat.type, pat.vol * 0.55, musicGain);
      if (mood === 'hunt' && i % 2 === 0) {
        tone(82.4, 0.08, 'sine', 0.08, musicGain, 0, 46);
      }
      stepIdx++;
    }, pat.tempo);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    currentMood = 'off';
  }

  return {
    ensure,
    setPreferences,
    uiClick,
    footstep,
    jump,
    transform,
    untransform,
    lockProp,
    shoot,
    reload,
    hitProp,
    hitPlayer,
    eliminate,
    whistle,
    scanPing,
    countdown,
    matchStart,
    victory,
    defeat,
    door,
    startMusic,
    stopMusic
  };
})();
