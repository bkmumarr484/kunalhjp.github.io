/* HIDE & HUNT — Configuration & Shared Constants */
window.HHConfig = (function () {
  const params = new URLSearchParams(window.location.search);
  const storedServer = (() => {
    try { return localStorage.getItem('hh_server_url') || ''; } catch (_) { return ''; }
  })();

  // Default external WebSocket server URL (set once backend is deployed to Render/Railway/Cloud Run)
  const DEFAULT_SERVER_URL = '';

  const paramServer = params.get('server') || '';
  const initialRoom = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

  // Auto-detect local dev server when running on localhost
  const autoLocal = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') && params.get('local') === '1'
    ? `ws://${location.hostname}:3001`
    : '';

  const MAPS = [
    {
      id: 'house',
      name: 'Luxury Modern House',
      short: 'Modern House',
      badge: '2 FLOORS',
      desc: 'Sunlit villa with living room, marble kitchen, master bedroom, spa bathroom, balcony, garage & garden.',
      accent: '#f59e0b',
      size: '36×30m',
      bg: 'linear-gradient(135deg, #2d3e50 0%, #c9884a 100%)',
      ambient: 'house'
    },
    {
      id: 'school',
      name: 'Modern School',
      short: 'Modern School',
      badge: 'CAMPUS',
      desc: 'Bright hallways, classrooms, wood-paneled library, computer lab, staff room & sunny playground.',
      accent: '#38bdf8',
      size: '42×28m',
      bg: 'linear-gradient(135deg, #1d4ed8 0%, #0ea5e9 100%)',
      ambient: 'school'
    },
    {
      id: 'mall',
      name: 'Grand Shopping Mall',
      short: 'Shopping Mall',
      badge: 'ATRIUM',
      desc: 'Skylit atrium, boutique shops, lively food court, twin ramps/escalators, planters & storage rooms.',
      accent: '#ec4899',
      size: '44×34m',
      bg: 'linear-gradient(135deg, #701a75 0%, #ec4899 100%)',
      ambient: 'mall'
    },
    {
      id: 'office',
      name: 'Apex Office Building',
      short: 'Office Building',
      badge: 'CORPORATE',
      desc: 'Sleek reception lobby, open workstation floor, glass conference rooms, lounge & archive storage.',
      accent: '#14b8a6',
      size: '38×28m',
      bg: 'linear-gradient(135deg, #0f766e 0%, #3b82f6 100%)',
      ambient: 'office'
    },
    {
      id: 'warehouse',
      name: 'Harbor Warehouse',
      short: 'Warehouse',
      badge: 'INDUSTRIAL',
      desc: 'High-bay steel depot packed with pallet racks, shipping containers, wooden crates & office mezzanine.',
      accent: '#f97316',
      size: '44×32m',
      bg: 'linear-gradient(135deg, #7c2d12 0%, #f59e0b 100%)',
      ambient: 'warehouse'
    }
  ];

  const AVATAR_COLORS = [
    { name: 'Amber', primary: '#f59e0b', trim: '#fde68a', hair: '#2b1f18', skin: '#d8a483' },
    { name: 'Teal', primary: '#14b8a6', trim: '#99f6e4', hair: '#1e1b24', skin: '#c68d68' },
    { name: 'Coral', primary: '#fb7185', trim: '#fecdd3', hair: '#3b2416', skin: '#e8b99c' },
    { name: 'Cobalt', primary: '#3b82f6', trim: '#bfdbfe', hair: '#17171a', skin: '#9a684a' },
    { name: 'Emerald', primary: '#10b981', trim: '#a7f3d0', hair: '#4a3121', skin: '#d19e7a' },
    { name: 'Violet', primary: '#8b5cf6', trim: '#ddd6fe', hair: '#241a15', skin: '#b9825f' },
    { name: 'Gold', primary: '#eab308', trim: '#fef08a', hair: '#5a3d25', skin: '#e4b393' },
    { name: 'Crimson', primary: '#ef4444', trim: '#fecaca', hair: '#1f1916', skin: '#86573b' }
  ];

  const DEFAULTS = {
    prepTime: 30,
    huntTime: 210, // 3:30 default
    roundsToWin: 3,
    botCount: 5,
    voiceMode: 'proximity', // proximity | team | all
    maxAmmo: 12,
    reserveAmmo: 60,
    seekerHealth: 100,
    missPenalty: 6,
    transformCooldown: 3.5,
    tauntCooldown: 12,
    decoyCooldown: 20,
    scanCooldown: 16,
    gravity: 22,
    walkSpeed: 5.6,
    runSpeed: 8.6,
    crouchSpeed: 3.1,
    jumpSpeed: 8.2,
    playerHeight: 1.72,
    playerRadius: 0.34,
    eyeHeight: 1.56,
    crouchEyeHeight: 1.02
  };

  function getServerUrl() {
    return (paramServer || storedServer || autoLocal || DEFAULT_SERVER_URL).trim();
  }

  function setServerUrl(url) {
    const clean = (url || '').trim().replace(/\/+$/, '');
    try {
      if (clean) localStorage.setItem('hh_server_url', clean);
      else localStorage.removeItem('hh_server_url');
    } catch (_) {}
    return clean;
  }

  function loadSettings() {
    const base = {
      name: 'Player',
      avatarIdx: Math.floor(Math.random() * AVATAR_COLORS.length),
      graphics: 'medium', // low | medium | high
      sensitivity: 1.0,
      musicVol: 0.35,
      sfxVol: 0.72,
      voiceVol: 0.85,
      muteAll: false,
      cameraMode: 'tps', // tps | fps
      pushToTalk: false,
      voiceMode: 'proximity',
      fov: 68,
      touchControls: 'auto' // auto | on | off
    };
    try {
      const saved = JSON.parse(localStorage.getItem('hh_settings') || '{}');
      return { ...base, ...saved };
    } catch (_) {
      return base;
    }
  }

  function saveSettings(settings) {
    try { localStorage.setItem('hh_settings', JSON.stringify(settings)); } catch (_) {}
  }

  return {
    MAPS,
    AVATAR_COLORS,
    DEFAULTS,
    INITIAL_ROOM: initialRoom,
    PEER_PREFIX: 'kunalhjp-hh-v2',
    PUBLIC_LOBBY_SLOTS: 6,
    AUTO_START_SEC: 5,
    ICE_SERVERS: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:global.stun.twilio.com:3478' }
    ],
    getServerUrl,
    setServerUrl,
    loadSettings,
    saveSettings
  };
})();
