/* ==========================================================================
   COSMIC RACER — Data, Progression & Persistent Storage
   ========================================================================== */

window.CosmicData = (() => {
  'use strict';

  const STORAGE_KEY = 'cosmic_racer_save_v1';

  const SHIPS = [
    {
      id: 'pink-starship',
      name: 'Pink Starship',
      subtitle: 'Cute Bubble Cruiser',
      price: 0,
      primary: 0xff7cc8,
      secondary: 0xffd1ec,
      accent: 0x7ef6ff,
      engine: 0xff62b5,
      trail: [0xff7cc8, 0xffd1ec, 0x7ef6ff],
      cssGradient: 'linear-gradient(135deg, #ff7cc8 0%, #ffb3e6 100%)',
      stats: { speed: 3, handling: 4, boost: 3 },
      speedMult: 1.0,
      handleMult: 1.0,
      boostMult: 1.0,
      description: 'Your dreamy starter cruiser — balanced, nimble, and glowing with bubblegum starlight.'
    },
    {
      id: 'blue-comet',
      name: 'Blue Comet',
      subtitle: 'Cryo Needle Racer',
      price: 60,
      primary: 0x46e0ff,
      secondary: 0xc2f8ff,
      accent: 0x5c7cff,
      engine: 0x26d8ff,
      trail: [0x46e0ff, 0xa8f5ff, 0x6f8dff],
      cssGradient: 'linear-gradient(135deg, #32d2ff 0%, #6382ff 100%)',
      stats: { speed: 4, handling: 4, boost: 4 },
      speedMult: 1.05,
      handleMult: 1.08,
      boostMult: 1.1,
      description: 'Swept cyan wings built for razor-sharp turns across frozen rings.'
    },
    {
      id: 'purple-galaxy',
      name: 'Purple Galaxy',
      subtitle: 'Nebula Wing Mystic',
      price: 140,
      primary: 0xb16bff,
      secondary: 0xe6cbff,
      accent: 0xff8ce0,
      engine: 0xa24dff,
      trail: [0xb16bff, 0xff8ce0, 0x8eeeff],
      cssGradient: 'linear-gradient(135deg, #a65eff 0%, #ff79d4 100%)',
      stats: { speed: 4, handling: 5, boost: 4 },
      speedMult: 1.08,
      handleMult: 1.14,
      boostMult: 1.18,
      description: 'An enchanted halo surrounds this cruiser, bending starlight around tight barriers.'
    },
    {
      id: 'golden-rocket',
      name: 'Golden Rocket',
      subtitle: 'Solar Royal Express',
      price: 260,
      primary: 0xffcb47,
      secondary: 0xfff0b3,
      accent: 0xff7b54,
      engine: 0xffa629,
      trail: [0xffcb47, 0xfff1a8, 0xff7f50],
      cssGradient: 'linear-gradient(135deg, #ffcb47 0%, #ff7d47 100%)',
      stats: { speed: 5, handling: 4, boost: 5 },
      speedMult: 1.12,
      handleMult: 1.12,
      boostMult: 1.25,
      description: 'Sculpted from shimmering sun-gold with twin super-boosters for blazing speed runs.'
    },
    {
      id: 'rainbow-nova',
      name: 'Rainbow Nova',
      subtitle: 'Prismatic Legend',
      price: 420,
      primary: 0xff75c3,
      secondary: 0x7efaff,
      accent: 0xffe066,
      engine: 0xffffff,
      trail: [0xff6bb5, 0xffe066, 0x6bf0ff, 0xa875ff],
      cssGradient: 'linear-gradient(135deg, #ff6bb5 0%, #ffe066 34%, #6bf0ff 68%, #a875ff 100%)',
      stats: { speed: 5, handling: 5, boost: 5 },
      speedMult: 1.16,
      handleMult: 1.18,
      boostMult: 1.32,
      description: 'The ultimate prism-powered starfighter trailing a living ribbon of rainbow light.'
    }
  ];

  const GALAXIES = [
    {
      id: 'candy',
      name: 'Candy Galaxy',
      subtitle: 'Pink & Lavender Clouds',
      unlockScore: 0,
      unlockCrystals: 0,
      bgTop: 0x2b1654,
      bgBottom: 0x6c2d7c,
      fogColor: 0x451f6e,
      fogDensity: 0.0085,
      hemiSky: 0xffc8f0,
      hemiGround: 0x4f2378,
      dirColor: 0xffe7fa,
      accentLight: 0x68f4ff,
      trackBase: 0x2b164c,
      trackEdge: 0xff82d1,
      trackLane: 0xb896ff,
      gateColor: 0x74f7ff,
      planetColors: [0xff8cd6, 0xa97dff, 0x7cf5ff, 0xffd18c],
      cloudColors: [0xffa3de, 0xc39bff, 0x8ef5ff],
      starTint: [0xffffff, 0xffd1f0, 0xc8f7ff],
      cssGradient: 'linear-gradient(135deg, #ff7cc8 0%, #8f5cff 55%, #4de6ff 100%)'
    },
    {
      id: 'frozen',
      name: 'Frozen Planet',
      subtitle: 'Crystal Ice Horizon',
      unlockScore: 300,
      unlockCrystals: 0,
      bgTop: 0x0d2852,
      bgBottom: 0x236a9c,
      fogColor: 0x194d78,
      fogDensity: 0.009,
      hemiSky: 0xbff4ff,
      hemiGround: 0x1c3d6b,
      dirColor: 0xe8fbff,
      accentLight: 0x70f3ff,
      trackBase: 0x123254,
      trackEdge: 0x7df5ff,
      trackLane: 0x8fd3ff,
      gateColor: 0xbcfbff,
      planetColors: [0x8eeeff, 0x5caaff, 0xd9f9ff, 0x88b4ff],
      cloudColors: [0xa6f4ff, 0x90c8ff, 0xe8fbff],
      starTint: [0xffffff, 0xb8f3ff, 0x9fd0ff],
      cssGradient: 'linear-gradient(135deg, #32d2ff 0%, #1d70b8 55%, #d6fbff 100%)'
    },
    {
      id: 'fire',
      name: 'Fire Galaxy',
      subtitle: 'Solar Amber & Coral',
      unlockScore: 750,
      unlockCrystals: 0,
      bgTop: 0x3b1224,
      bgBottom: 0x8a2c24,
      fogColor: 0x5f1d20,
      fogDensity: 0.0085,
      hemiSky: 0xffcfa3,
      hemiGround: 0x541320,
      dirColor: 0xffe4bd,
      accentLight: 0xff9a3c,
      trackBase: 0x3b1620,
      trackEdge: 0xff9d42,
      trackLane: 0xffc86b,
      gateColor: 0xffd270,
      planetColors: [0xff7f50, 0xffc357, 0xff5a6e, 0xff9e7d],
      cloudColors: [0xff9a62, 0xff7082, 0xffd27d],
      starTint: [0xffffff, 0xffe0ad, 0xffb39e],
      cssGradient: 'linear-gradient(135deg, #ff9933 0%, #e03e52 55%, #ffd97d 100%)'
    },
    {
      id: 'rainbow',
      name: 'Rainbow Galaxy',
      subtitle: 'Prismatic Dream Nebula',
      unlockScore: 1400,
      unlockCrystals: 0,
      bgTop: 0x261d66,
      bgBottom: 0x336699,
      fogColor: 0x382b80,
      fogDensity: 0.008,
      hemiSky: 0xffe3ff,
      hemiGround: 0x2d4a88,
      dirColor: 0xffffff,
      accentLight: 0xff7be5,
      trackBase: 0x211b54,
      trackEdge: 0xffea75,
      trackLane: 0x7ff5ff,
      gateColor: 0xff80e5,
      planetColors: [0xff79c6, 0x8be9fd, 0xffe66d, 0xbd93f9, 0x7affb2],
      cloudColors: [0xff9be2, 0x99f6ff, 0xffe994, 0xc3a3ff],
      starTint: [0xffffff, 0xffb3ec, 0x9ef7ff, 0xfff0a3],
      cssGradient: 'linear-gradient(135deg, #ff6bb5 0%, #ffe066 33%, #6bf0ff 66%, #9b70ff 100%)'
    },
    {
      id: 'mystery',
      name: 'Mystery Galaxy',
      subtitle: 'Enchanted Starlight Veil',
      unlockScore: 2200,
      unlockCrystals: 0,
      bgTop: 0x101338,
      bgBottom: 0x2e1f5e,
      fogColor: 0x1c1747,
      fogDensity: 0.0088,
      hemiSky: 0xc2d4ff,
      hemiGround: 0x1e1342,
      dirColor: 0xdee8ff,
      accentLight: 0x62f5d0,
      trackBase: 0x14153d,
      trackEdge: 0x62f5d0,
      trackLane: 0x8c9eff,
      gateColor: 0x9b82ff,
      planetColors: [0x62f5d0, 0x8094ff, 0xd496ff, 0x57d6ff],
      cloudColors: [0x59e6d0, 0x8575ff, 0x6b9fff],
      starTint: [0xffffff, 0x99ffe6, 0xb8c5ff],
      cssGradient: 'linear-gradient(135deg, #1b1f5c 0%, #523596 50%, #5ef2d6 100%)'
    }
  ];

  const ACHIEVEMENTS = [
    { id: 'first-flight', name: 'First Flight', icon: '🚀', desc: 'Complete your first cosmic race.' },
    { id: 'crystal-hunter', name: 'Crystal Hunter', icon: '💎', desc: 'Collect 50 crystals in total.' },
    { id: 'boost-master', name: 'Boost Master', icon: '⚡', desc: 'Activate speed boost 5 times.' },
    { id: 'combo-king', name: 'Combo Star', icon: '🌟', desc: 'Reach a x5 pickup combo streak.' },
    { id: 'galaxy-explorer', name: 'Galaxy Explorer', icon: '🪐', desc: 'Unlock a second galaxy.' },
    { id: 'fleet-captain', name: 'Fleet Captain', icon: '👑', desc: 'Unlock 3 or more spaceships.' }
  ];

  function getTodayKey() {
    const d = new Date();
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }

  function getDailyChallenge() {
    const key = getTodayKey();
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    const pool = [
      { id: 'crystals-run', title: 'Collect 20 Crystals in one run', target: 20, reward: 35, metric: 'crystals' },
      { id: 'score-run', title: 'Reach 800 Score in one run', target: 800, reward: 40, metric: 'score' },
      { id: 'boost-run', title: 'Trigger Boost 4 times in one run', target: 4, reward: 30, metric: 'boosts' },
      { id: 'combo-run', title: 'Hit a x4 Combo streak', target: 4, reward: 35, metric: 'combo' }
    ];
    return { ...pool[hash % pool.length], dateKey: key };
  }

  const DEFAULT_SAVE = {
    bestScore: 0,
    totalCrystals: 20,
    lifetimeCrystals: 0,
    lifetimeBoosts: 0,
    unlockedShips: ['pink-starship'],
    selectedShip: 'pink-starship',
    unlockedGalaxies: ['candy'],
    selectedGalaxy: 'candy',
    achievements: [],
    dailyCompletedKey: '',
    settings: {
      music: true,
      sfx: true
    }
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone ? structuredClone(DEFAULT_SAVE) : JSON.parse(JSON.stringify(DEFAULT_SAVE));
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SAVE,
        ...parsed,
        settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) },
        unlockedShips: Array.isArray(parsed.unlockedShips) && parsed.unlockedShips.length ? parsed.unlockedShips : ['pink-starship'],
        unlockedGalaxies: Array.isArray(parsed.unlockedGalaxies) && parsed.unlockedGalaxies.length ? parsed.unlockedGalaxies : ['candy'],
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : []
      };
    } catch {
      return JSON.parse(JSON.stringify(DEFAULT_SAVE));
    }
  }

  function persistSave(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  return {
    SHIPS,
    GALAXIES,
    ACHIEVEMENTS,
    getDailyChallenge,
    loadSave,
    persistSave
  };
})();
