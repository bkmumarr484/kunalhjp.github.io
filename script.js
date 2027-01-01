/* ==========================================================================
   kunalhjp.in — Interactive Planetary Observatory Engine
   Vanilla JS • Zero Dependencies • Hardware-Accelerated Canvas & Transitions
   ========================================================================== */

(() => {
  'use strict';

  const PLANETS = [
    {
      id: 'mercury',
      num: '01',
      name: 'Mercury',
      type: 'Terrestrial World',
      tagline: 'Scorched iron drifting inches from the Sun.',
      description:
        'The smallest and swiftest planet in our solar system. Without a thick atmosphere to trap heat, Mercury swings wildly between molten daylight and frozen midnight across ancient cratered basalt.',
      image: 'assets/planets/mercury.webp',
      wide: false,
      accent: '#c4c9d2',
      glow: 'rgba(186, 194, 208, 0.24)',
      glowSoft: 'rgba(186, 194, 208, 0.08)',
      credit: 'Rendered planetary portrait • Kunal Observatory',
      distance: '0.39 AU',
      distanceKm: '57.9M km',
      diameter: '4,879 km',
      dayLength: '58.6 Earth days',
      yearLength: '88 Earth days',
      temp: '-180°C to 430°C',
      moons: '0',
      gravityRatio: 0.38,
      yearRatio: 0.2408,
      orbitRadius: 0.13,
      orbitSpeed: 4.15,
      dotSize: 4.5,
      dotColor: '#b8bcc4',
      fact: 'A single solar day on Mercury (sunrise to sunrise) lasts 176 Earth days — exactly twice as long as its entire year.',
      atmosphere: [
        { name: 'Oxygen (exosphere)', pct: 42 },
        { name: 'Sodium', pct: 29 },
        { name: 'Hydrogen', pct: 22 },
        { name: 'Helium & Potassium', pct: 7 }
      ]
    },
    {
      id: 'venus',
      num: '02',
      name: 'Venus',
      type: 'Terrestrial World',
      tagline: 'Golden clouds veiling a runaway furnace.',
      description:
        'Often called Earth’s twin in size, Venus spins backwards beneath towering ivory sulfuric clouds. Its crushing carbon dioxide atmosphere traps enough heat to melt lead on the volcanic plains below.',
      image: 'assets/planets/venus.webp',
      wide: false,
      accent: '#e6c58b',
      glow: 'rgba(232, 198, 138, 0.24)',
      glowSoft: 'rgba(232, 198, 138, 0.08)',
      credit: 'Rendered planetary portrait • Kunal Observatory',
      distance: '0.72 AU',
      distanceKm: '108.2M km',
      diameter: '12,104 km',
      dayLength: '243 Earth days (retrograde)',
      yearLength: '225 Earth days',
      temp: '465°C avg',
      moons: '0',
      gravityRatio: 0.91,
      yearRatio: 0.6152,
      orbitRadius: 0.195,
      orbitSpeed: 1.62,
      dotSize: 6.5,
      dotColor: '#e6c58b',
      fact: 'Venus rotates clockwise (opposite almost every other planet), so the Sun rises in the west and sets in the east.',
      atmosphere: [
        { name: 'Carbon Dioxide', pct: 96.5 },
        { name: 'Nitrogen', pct: 3.5 }
      ]
    },
    {
      id: 'earth',
      num: '03',
      name: 'Earth',
      type: 'Oceanic World',
      tagline: 'A pale sapphire point holding every story we know.',
      description:
        'Suspended inside the Sun’s habitable zone, Earth balances liquid oceans, shifting continents, a protective magnetosphere, and a thin nitrogen-oxygen sky — our vantage point for questioning the cosmos.',
      image: 'assets/planets/earth.webp',
      wide: false,
      accent: '#5aa6ff',
      glow: 'rgba(78, 164, 255, 0.28)',
      glowSoft: 'rgba(78, 164, 255, 0.09)',
      credit: 'Rendered Blue Marble portrait • Kunal Observatory',
      distance: '1.00 AU',
      distanceKm: '149.6M km',
      diameter: '12,742 km',
      dayLength: '23h 56m',
      yearLength: '365.25 days',
      temp: '15°C avg',
      moons: '1 (Moon)',
      gravityRatio: 1.0,
      yearRatio: 1.0,
      orbitRadius: 0.265,
      orbitSpeed: 1.0,
      dotSize: 7,
      dotColor: '#5aa6ff',
      fact: 'Even as you sit completely still reading this page, Earth carries you around the Sun at roughly 107,000 km/h.',
      atmosphere: [
        { name: 'Nitrogen', pct: 78 },
        { name: 'Oxygen', pct: 21 },
        { name: 'Argon & CO₂', pct: 1 }
      ]
    },
    {
      id: 'mars',
      num: '04',
      name: 'Mars',
      type: 'Terrestrial World',
      tagline: 'Iron dust, giant canyons, and silent horizons.',
      description:
        'Scarred by the 4,000-km Valles Marineris rift and crowned by Olympus Mons, the Red Planet preserves ancient river deltas whispering of a warmer, wetter past billions of years ago.',
      image: 'assets/planets/mars.webp',
      wide: false,
      accent: '#e07a52',
      glow: 'rgba(224, 118, 76, 0.25)',
      glowSoft: 'rgba(224, 118, 76, 0.08)',
      credit: 'Rendered planetary portrait • Kunal Observatory',
      distance: '1.52 AU',
      distanceKm: '227.9M km',
      diameter: '6,779 km',
      dayLength: '24h 37m',
      yearLength: '687 Earth days',
      temp: '-65°C avg',
      moons: '2 (Phobos, Deimos)',
      gravityRatio: 0.38,
      yearRatio: 1.8808,
      orbitRadius: 0.34,
      orbitSpeed: 0.53,
      dotSize: 5.5,
      dotColor: '#e07a52',
      fact: 'Sunsets on Mars appear cool blue rather than red because fine iron-oxide dust scatters red wavelengths away.',
      atmosphere: [
        { name: 'Carbon Dioxide', pct: 95.3 },
        { name: 'Nitrogen', pct: 2.6 },
        { name: 'Argon', pct: 1.9 }
      ]
    },
    {
      id: 'jupiter',
      num: '05',
      name: 'Jupiter',
      type: 'Gas Giant',
      tagline: 'Colossal bands and a storm older than centuries.',
      description:
        'More than twice as massive as all other planets combined, Jupiter whips its atmosphere into ochre and cream belts every ten hours, anchored by the Great Red Spot — a cyclone wider than Earth.',
      image: 'assets/planets/jupiter.webp',
      wide: false,
      accent: '#d99b66',
      glow: 'rgba(217, 155, 102, 0.24)',
      glowSoft: 'rgba(217, 155, 102, 0.08)',
      credit: 'Photo: NASA / ESA Hubble Space Telescope (Public Domain)',
      distance: '5.20 AU',
      distanceKm: '778.5M km',
      diameter: '139,820 km',
      dayLength: '9h 55m',
      yearLength: '11.86 Earth years',
      temp: '-110°C clouds',
      moons: '95 confirmed',
      gravityRatio: 2.53,
      yearRatio: 11.862,
      orbitRadius: 0.45,
      orbitSpeed: 0.22,
      dotSize: 12,
      dotColor: '#d99b66',
      fact: 'Over 1,300 Earths could fit inside Jupiter’s volume, yet it spins faster than any other planet in the solar system.',
      atmosphere: [
        { name: 'Hydrogen', pct: 89.8 },
        { name: 'Helium', pct: 10.2 }
      ]
    },
    {
      id: 'saturn',
      num: '06',
      name: 'Saturn',
      type: 'Ringed Gas Giant',
      tagline: 'Architecture of pure ice suspended in silence.',
      description:
        'Encircled by tens of thousands of razor-thin crystalline water-ice ringlets spanning 282,000 kilometers yet often thinner than a house, Saturn remains the solar system’s masterwork of symmetry.',
      image: 'assets/planets/saturn.webp',
      wide: true,
      accent: '#dfc58a',
      glow: 'rgba(223, 197, 138, 0.24)',
      glowSoft: 'rgba(223, 197, 138, 0.08)',
      credit: 'Photo: NASA / JPL / SSI Cassini Equinox (Public Domain)',
      distance: '9.58 AU',
      distanceKm: '1.43B km',
      diameter: '116,460 km',
      dayLength: '10h 33m',
      yearLength: '29.45 Earth years',
      temp: '-140°C clouds',
      moons: '146 confirmed',
      gravityRatio: 1.07,
      yearRatio: 29.457,
      orbitRadius: 0.56,
      orbitSpeed: 0.13,
      dotSize: 10,
      dotColor: '#dfc58a',
      hasRing: true,
      fact: 'Saturn’s average density is lower than liquid water — a delicate giant held together by immense gravity.',
      atmosphere: [
        { name: 'Hydrogen', pct: 96.3 },
        { name: 'Helium', pct: 3.3 },
        { name: 'Methane & Ammonia', pct: 0.4 }
      ]
    },
    {
      id: 'uranus',
      num: '07',
      name: 'Uranus',
      type: 'Ice Giant',
      tagline: 'A quiet aquamarine world rolling on its side.',
      description:
        'Tilted nearly 98 degrees on its axis, Uranus orbits like a rolling sphere wrapped in pale methane haze and faint graphite rings, experiencing 42 continuous years of polar sunlight followed by night.',
      image: 'assets/planets/uranus.webp',
      wide: false,
      accent: '#8cd5dd',
      glow: 'rgba(140, 213, 221, 0.24)',
      glowSoft: 'rgba(140, 213, 221, 0.08)',
      credit: 'Photo: NASA / JPL Voyager 2 Remastered (Public Domain)',
      distance: '19.2 AU',
      distanceKm: '2.87B km',
      diameter: '50,724 km',
      dayLength: '17h 14m (retrograde)',
      yearLength: '84 Earth years',
      temp: '-195°C clouds',
      moons: '28 confirmed',
      gravityRatio: 0.89,
      yearRatio: 84.02,
      orbitRadius: 0.66,
      orbitSpeed: 0.08,
      dotSize: 7.5,
      dotColor: '#8cd5dd',
      hasUranusRing: true,
      fact: 'Uranus holds the coldest planetary atmosphere ever recorded in the solar system, plunging down to -224°C.',
      atmosphere: [
        { name: 'Hydrogen', pct: 82.5 },
        { name: 'Helium', pct: 15.2 },
        { name: 'Methane', pct: 2.3 }
      ]
    },
    {
      id: 'neptune',
      num: '08',
      name: 'Neptune',
      type: 'Ice Giant',
      tagline: 'Supersonic cobalt storms at the edge of night.',
      description:
        'Thirty times farther from the Sun than Earth, Neptune was the first planet discovered through pure mathematics before anyone saw it through a telescope. Its winds howl past 2,100 km/h.',
      image: 'assets/planets/neptune.webp',
      wide: false,
      accent: '#5d8eff',
      glow: 'rgba(85, 136, 255, 0.28)',
      glowSoft: 'rgba(85, 136, 255, 0.09)',
      credit: 'Photo: NASA / JPL Voyager 2 (Public Domain)',
      distance: '30.1 AU',
      distanceKm: '4.50B km',
      diameter: '49,244 km',
      dayLength: '16h 06m',
      yearLength: '164.8 Earth years',
      temp: '-200°C clouds',
      moons: '16 confirmed',
      gravityRatio: 1.14,
      yearRatio: 164.8,
      orbitRadius: 0.76,
      orbitSpeed: 0.055,
      dotSize: 7.5,
      dotColor: '#5d8eff',
      fact: 'Since its discovery in 1846, Neptune has completed only a single full orbit around the Sun (in 2011).',
      atmosphere: [
        { name: 'Hydrogen', pct: 80 },
        { name: 'Helium', pct: 19 },
        { name: 'Methane', pct: 1 }
      ]
    }
  ];

  // Start on Earth (index 2) for instant iconic first impression
  let activeIndex = 2;
  let isTransitioning = false;
  let autopilot = true;
  const AUTOPILOT_MS = 6500;
  let autopilotStart = performance.now();
  let warpBoost = 0;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) autopilot = false;

  // Enable scroll reveal CSS only when JS is running
  document.documentElement.classList.add('js-ready');

  // Preload all planet images silently so switches feel instant
  PLANETS.forEach((p) => {
    const img = new Image();
    img.src = p.image;
  });

  /* --------------------------------------------------------------------------
     DOM References
     -------------------------------------------------------------------------- */
  const root = document.documentElement;
  const header = document.getElementById('siteHeader');
  const heroCopy = document.getElementById('heroCopy');
  const heroIndexEl = document.getElementById('heroIndex');
  const heroTypeEl = document.getElementById('heroType');
  const heroNameEl = document.getElementById('heroPlanetName');
  const heroTaglineEl = document.getElementById('heroTagline');
  const heroDescEl = document.getElementById('heroDescription');
  const heroDistEl = document.getElementById('heroDist');
  const heroYearEl = document.getElementById('heroYear');
  const heroTempEl = document.getElementById('heroTemp');
  const heroPlanetFloat = document.getElementById('planetFloat');
  const heroPlanetImg = document.getElementById('heroPlanetImg');
  const uranusRing = document.getElementById('uranusRing');
  const planetParallax = document.getElementById('planetParallax');
  const planetDock = document.getElementById('planetDock');
  const prevBtn = document.getElementById('prevPlanetBtn');
  const nextBtn = document.getElementById('nextPlanetBtn');
  const exploreBtn = document.getElementById('explorePlanetBtn');
  const autopilotBtn = document.getElementById('autopilotBtn');
  const autopilotLabel = document.getElementById('autopilotLabel');
  const autopilotIcon = document.getElementById('autopilotIcon');
  const atlasGrid = document.getElementById('atlasGrid');
  const calcGrid = document.getElementById('calcGrid');
  const weightSlider = document.getElementById('weightSlider');
  const ageSlider = document.getElementById('ageSlider');
  const weightReadout = document.getElementById('weightReadout');
  const ageReadout = document.getElementById('ageReadout');
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const toastEl = document.getElementById('toast');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  // Modal refs
  const modalBackdrop = document.getElementById('planetModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalPrevBtn = document.getElementById('modalPrevBtn');
  const modalNextBtn = document.getElementById('modalNextBtn');
  let modalIndex = activeIndex;

  /* --------------------------------------------------------------------------
     Toast Utility
     -------------------------------------------------------------------------- */
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  }

  /* --------------------------------------------------------------------------
     Build Planet Dock, Atlas Grid, and Calculator Grid
     -------------------------------------------------------------------------- */
  function buildDock() {
    planetDock.innerHTML = '';
    PLANETS.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-item' + (idx === activeIndex ? ' is-active' : '');
      btn.setAttribute('aria-label', `Inspect ${p.name}`);
      btn.innerHTML = `
        <img class="dock-thumb" src="${p.image}" alt="" width="24" height="24" loading="eager">
        <span class="dock-num">${p.num}</span>
        <span>${p.name}</span>
        <span class="dock-progress" data-progress="${idx}"></span>
      `;
      btn.addEventListener('click', () => {
        if (idx !== activeIndex) {
          selectPlanet(idx, idx > activeIndex ? 'next' : 'prev');
        }
        resetAutopilotTimer();
      });
      planetDock.appendChild(btn);
    });
  }

  function buildAtlas() {
    atlasGrid.innerHTML = '';
    PLANETS.forEach((p, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'atlas-card reveal';
      card.style.setProperty('--card-glow', p.glow);
      card.style.transitionDelay = `${(idx % 4) * 70}ms`;
      card.innerHTML = `
        <div class="atlas-card-top">
          <span>${p.num}</span>
          <span>${p.distance}</span>
        </div>
        <div class="atlas-img-box">
          <img src="${p.image}" alt="${p.name} photograph" loading="lazy">
        </div>
        <div class="atlas-card-name">${p.name}</div>
        <div class="atlas-card-type">${p.type}</div>
        <div class="atlas-card-meta">
          <span>${p.diameter}</span>
          <span class="atlas-card-cta">Explore →</span>
        </div>
      `;
      card.addEventListener('click', () => openModal(idx));
      atlasGrid.appendChild(card);
    });
  }

  function buildCalc() {
    const w = parseFloat(weightSlider.value);
    const a = parseFloat(ageSlider.value);
    weightReadout.textContent = `${w} kg`;
    ageReadout.textContent = `${a} yrs`;

    if (calcGrid.children.length === 0) {
      PLANETS.forEach((p, idx) => {
        const div = document.createElement('div');
        div.className = 'calc-result';
        div.innerHTML = `
          <img src="${p.image}" alt="${p.name}" loading="lazy">
          <div>
            <div class="calc-result-name">${p.name}</div>
            <div class="calc-result-stats">
              <div data-calc-w="${idx}"></div>
              <div data-calc-a="${idx}"></div>
            </div>
          </div>
        `;
        calcGrid.appendChild(div);
      });
    }

    PLANETS.forEach((p, idx) => {
      const pw = (w * p.gravityRatio).toFixed(1);
      const pa = (a / p.yearRatio);
      const paStr = pa < 1 ? pa.toFixed(2) : pa.toFixed(1);
      const wEl = calcGrid.querySelector(`[data-calc-w="${idx}"]`);
      const aEl = calcGrid.querySelector(`[data-calc-a="${idx}"]`);
      if (wEl) wEl.textContent = `Weight: ${pw} kg`;
      if (aEl) aEl.textContent = `Age: ${paStr} ${p.name} yrs`;
    });
  }

  /* --------------------------------------------------------------------------
     Hero Planet Switcher with Warp Streak Burst
     -------------------------------------------------------------------------- */
  function applyTheme(p) {
    root.style.setProperty('--planet-accent', p.accent);
    root.style.setProperty('--planet-glow', p.glow);
    root.style.setProperty('--planet-glow-soft', p.glowSoft);
  }

  function updateDockActive() {
    const items = planetDock.querySelectorAll('.dock-item');
    items.forEach((el, idx) => {
      el.classList.toggle('is-active', idx === activeIndex);
      const bar = el.querySelector('.dock-progress');
      if (bar) bar.style.width = '0%';
    });
    // Gently ensure active item is visible on narrow viewports
    const activeEl = items[activeIndex];
    if (activeEl && planetDock.scrollWidth > planetDock.clientWidth) {
      const left = activeEl.offsetLeft - planetDock.clientWidth / 2 + activeEl.offsetWidth / 2;
      planetDock.scrollTo({ left, behavior: 'smooth' });
    }
  }

  function populateHeroCopy(p) {
    heroIndexEl.textContent = `${p.num} / 08`;
    heroTypeEl.textContent = p.type;
    heroNameEl.textContent = p.name;
    heroTaglineEl.textContent = p.tagline;
    heroDescEl.textContent = p.description;
    heroDistEl.textContent = p.distanceKm;
    heroYearEl.textContent = p.yearLength;
    heroTempEl.textContent = p.temp;
    heroPlanetFloat.classList.toggle('is-wide', !!p.wide);
    uranusRing.classList.toggle('is-visible', !!p.hasUranusRing);
  }

  function selectPlanet(nextIndex, direction = 'next') {
    if (isTransitioning) return;
    const len = PLANETS.length;
    nextIndex = (nextIndex + len) % len;
    if (nextIndex === activeIndex) return;

    isTransitioning = true;
    const p = PLANETS[nextIndex];
    activeIndex = nextIndex;
    warpBoost = prefersReducedMotion ? 0 : 1.0;

    applyTheme(p);
    updateDockActive();

    heroCopy.classList.add('is-transitioning');
    heroPlanetImg.classList.add(direction === 'next' ? 'is-exiting-next' : 'is-exiting-prev');

    setTimeout(() => {
      populateHeroCopy(p);
      heroPlanetImg.src = p.image;
      heroPlanetImg.alt = `${p.name} photograph`;

      heroPlanetImg.classList.remove('is-exiting-next', 'is-exiting-prev');
      heroPlanetImg.classList.add(direction === 'next' ? 'is-entering-next' : 'is-entering-prev');

      // Force reflow so enter transform snaps cleanly before animating to rest
      void heroPlanetImg.offsetWidth;

      heroPlanetImg.classList.remove('is-entering-next', 'is-entering-prev');
      heroCopy.classList.remove('is-transitioning');

      setTimeout(() => {
        isTransitioning = false;
      }, 460);
    }, 340);
  }

  function resetAutopilotTimer() {
    autopilotStart = performance.now();
  }

  function updateAutopilotUI() {
    autopilotBtn.classList.toggle('is-active', autopilot);
    autopilotLabel.textContent = autopilot ? 'Tour: On' : 'Tour: Off';
    autopilotIcon.textContent = autopilot ? '❚❚' : '▶';
    if (!autopilot) {
      const bar = planetDock.querySelector(`.dock-progress[data-progress="${activeIndex}"]`);
      if (bar) bar.style.width = '0%';
    }
  }

  autopilotBtn.addEventListener('click', () => {
    autopilot = !autopilot;
    resetAutopilotTimer();
    updateAutopilotUI();
  });

  prevBtn.addEventListener('click', () => {
    selectPlanet(activeIndex - 1, 'prev');
    resetAutopilotTimer();
  });

  nextBtn.addEventListener('click', () => {
    selectPlanet(activeIndex + 1, 'next');
    resetAutopilotTimer();
  });

  exploreBtn.addEventListener('click', () => openModal(activeIndex));

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (modalBackdrop.classList.contains('is-open')) {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowRight') openModal((modalIndex + 1) % PLANETS.length);
      if (e.key === 'ArrowLeft') openModal((modalIndex - 1 + PLANETS.length) % PLANETS.length);
      return;
    }
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') {
      selectPlanet(activeIndex + 1, 'next');
      resetAutopilotTimer();
    } else if (e.key === 'ArrowLeft') {
      selectPlanet(activeIndex - 1, 'prev');
      resetAutopilotTimer();
    }
  });

  // Touch swipe on hero stage
  let touchStartX = 0;
  let touchStartY = 0;
  const heroStage = document.getElementById('hero');
  heroStage.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
    touchStartY = e.changedTouches[0].clientY;
  }, { passive: true });
  heroStage.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) selectPlanet(activeIndex + 1, 'next');
      else selectPlanet(activeIndex - 1, 'prev');
      resetAutopilotTimer();
    }
  }, { passive: true });

  /* --------------------------------------------------------------------------
     Observatory Deep-Dive Modal
     -------------------------------------------------------------------------- */
  function openModal(idx) {
    modalIndex = (idx + PLANETS.length) % PLANETS.length;
    const p = PLANETS[modalIndex];
    document.getElementById('modalImg').src = p.image;
    document.getElementById('modalImg').alt = `${p.name} detailed view`;
    document.getElementById('modalCredit').textContent = p.credit;
    document.getElementById('modalKicker').textContent = `${p.num} • ${p.type}`;
    document.getElementById('modalTitle').textContent = p.name;
    document.getElementById('modalTagline').textContent = p.tagline;
    document.getElementById('modalDesc').textContent = p.description;
    document.getElementById('modalFact').textContent = p.fact;

    const statsGrid = document.getElementById('modalStatsGrid');
    statsGrid.innerHTML = `
      <div class="modal-stat"><div class="modal-stat-label">Distance from Sun</div><div class="modal-stat-value">${p.distanceKm} (${p.distance})</div></div>
      <div class="modal-stat"><div class="modal-stat-label">Mean Diameter</div><div class="modal-stat-value">${p.diameter}</div></div>
      <div class="modal-stat"><div class="modal-stat-label">Length of Day</div><div class="modal-stat-value">${p.dayLength}</div></div>
      <div class="modal-stat"><div class="modal-stat-label">Orbital Period</div><div class="modal-stat-value">${p.yearLength}</div></div>
      <div class="modal-stat"><div class="modal-stat-label">Temperature</div><div class="modal-stat-value">${p.temp}</div></div>
      <div class="modal-stat"><div class="modal-stat-label">Known Moons</div><div class="modal-stat-value">${p.moons}</div></div>
    `;

    const atmoBox = document.getElementById('modalAtmoBars');
    atmoBox.innerHTML = p.atmosphere.map((g) => `
      <div class="atmo-bar-row">
        <div class="atmo-bar-meta"><span>${g.name}</span><span>${g.pct}%</span></div>
        <div class="atmo-track"><div class="atmo-fill" style="width: 0%; background: ${p.accent}" data-pct="${g.pct}"></div></div>
      </div>
    `).join('');

    modalBackdrop.classList.add('is-open');
    modalBackdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    // Sync hero stage quietly to this planet
    if (modalIndex !== activeIndex) {
      activeIndex = modalIndex;
      applyTheme(p);
      populateHeroCopy(p);
      heroPlanetImg.src = p.image;
      heroPlanetImg.alt = `${p.name} photograph`;
      updateDockActive();
    }

    // Animate atmosphere bars after paint
    requestAnimationFrame(() => {
      atmoBox.querySelectorAll('.atmo-fill').forEach((el) => {
        el.style.width = `${el.dataset.pct}%`;
      });
    });
  }

  function closeModal() {
    modalBackdrop.classList.remove('is-open');
    modalBackdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    resetAutopilotTimer();
  }

  modalCloseBtn.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  modalPrevBtn.addEventListener('click', () => openModal(modalIndex - 1));
  modalNextBtn.addEventListener('click', () => openModal(modalIndex + 1));

  /* --------------------------------------------------------------------------
     Header, Mobile Drawer, Copy Email & Scroll Reveal
     -------------------------------------------------------------------------- */
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 28);
  }, { passive: true });

  mobileMenuBtn.addEventListener('click', () => {
    const isOpen = mobileDrawer.classList.toggle('open');
    mobileMenuBtn.classList.toggle('open', isOpen);
    mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  mobileDrawer.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      mobileDrawer.classList.remove('open');
      mobileMenuBtn.classList.remove('open');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });

  copyEmailBtn.addEventListener('click', async () => {
    const email = 'pagalhu@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      showToast('Copied: pagalhu@gmail.com');
    } catch {
      showToast('Email: pagalhu@gmail.com');
    }
  });

  function setupScrollReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el) => obs.observe(el));
  }

  /* --------------------------------------------------------------------------
     Mouse Parallax & Subtle Reticle Cursor
     -------------------------------------------------------------------------- */
  const cursorRing = document.getElementById('cursorRing');
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;
  let parallaxTargetX = 0;
  let parallaxTargetY = 0;
  let parallaxX = 0;
  let parallaxY = 0;

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      cursorRing.classList.add('is-visible');
      parallaxTargetX = (e.clientX / window.innerWidth - 0.5) * 2;
      parallaxTargetY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      cursorRing.classList.remove('is-visible');
    });

    document.addEventListener('mouseover', (e) => {
      const interactive = e.target.closest('a, button, input');
      cursorRing.classList.toggle('is-hovering', !!interactive);
    });
  }

  /* --------------------------------------------------------------------------
     Starfield Canvas (3-Layer Depth, Twinkle, Shooting Stars, Warp Burst)
     -------------------------------------------------------------------------- */
  const starCanvas = document.getElementById('starfield');
  const sctx = starCanvas.getContext('2d');
  let sw = 0;
  let sh = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let stars = [];
  let meteors = [];

  function initStars() {
    sw = window.innerWidth;
    sh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    starCanvas.width = sw * dpr;
    starCanvas.height = sh * dpr;
    starCanvas.style.width = `${sw}px`;
    starCanvas.style.height = `${sh}px`;
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(Math.floor((sw * sh) / 5600), 260);
    stars = Array.from({ length: count }, () => {
      const layer = Math.random();
      const tintPick = Math.random();
      const color =
        tintPick < 0.72 ? [244, 241, 234] :
        tintPick < 0.88 ? [188, 214, 255] :
                          [255, 226, 186];
      return {
        x: Math.random() * sw,
        y: Math.random() * sh,
        z: 0.25 + layer * 0.85,
        r: 0.45 + layer * 1.15,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.6 + Math.random() * 1.8,
        color
      };
    });
  }

  function spawnMeteor() {
    if (prefersReducedMotion) return;
    meteors.push({
      x: Math.random() * sw * 0.85,
      y: Math.random() * sh * 0.35,
      vx: 7 + Math.random() * 5,
      vy: 3.5 + Math.random() * 2.5,
      len: 90 + Math.random() * 70,
      life: 1
    });
  }

  setInterval(() => {
    if (document.visibilityState === 'visible' && Math.random() < 0.65) {
      spawnMeteor();
    }
  }, 4200);

  /* --------------------------------------------------------------------------
     Live Interactive Solar System Orrery Canvas
     -------------------------------------------------------------------------- */
  const orreryCanvas = document.getElementById('orreryCanvas');
  const octx = orreryCanvas.getContext('2d');
  const orreryTooltip = document.getElementById('orreryTooltip');
  const orreryPlayBtn = document.getElementById('orreryPlayBtn');
  const orrerySpeedSlider = document.getElementById('orrerySpeed');
  const orrerySpeedLabel = document.getElementById('orrerySpeedLabel');

  let orreryPlaying = !prefersReducedMotion;
  let orrerySpeed = 12;
  let orreryTime = 12;
  let hoveredPlanetIdx = -1;
  let ow = 0;
  let oh = 0;
  let orreryPositions = [];

  function resizeOrrery() {
    const rect = orreryCanvas.parentElement.getBoundingClientRect();
    ow = rect.width;
    oh = rect.height;
    const odpr = Math.min(window.devicePixelRatio || 1, 2);
    orreryCanvas.width = ow * odpr;
    orreryCanvas.height = oh * odpr;
    octx.setTransform(odpr, 0, 0, odpr, 0, 0);
  }

  orreryPlayBtn.addEventListener('click', () => {
    orreryPlaying = !orreryPlaying;
    orreryPlayBtn.textContent = orreryPlaying ? 'Pause Orbits' : 'Resume Orbits';
  });

  orrerySpeedSlider.addEventListener('input', () => {
    orrerySpeed = parseFloat(orrerySpeedSlider.value);
    orrerySpeedLabel.textContent = `${orrerySpeed}×`;
  });

  orreryCanvas.addEventListener('mousemove', (e) => {
    const rect = orreryCanvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let found = -1;
    let minD = 26;
    orreryPositions.forEach((pos, idx) => {
      const d = Math.hypot(mx - pos.x, my - pos.y);
      if (d < Math.max(pos.r + 12, minD)) {
        minD = d;
        found = idx;
      }
    });
    hoveredPlanetIdx = found;
    if (found >= 0) {
      const p = PLANETS[found];
      const pos = orreryPositions[found];
      orreryTooltip.innerHTML = `<strong>${p.num} • ${p.name}</strong><span>${p.distanceKm} • Click to inspect</span>`;
      orreryTooltip.style.left = `${pos.x}px`;
      orreryTooltip.style.top = `${pos.y}px`;
      orreryTooltip.classList.add('is-visible');
    } else {
      orreryTooltip.classList.remove('is-visible');
    }
  });

  orreryCanvas.addEventListener('mouseleave', () => {
    hoveredPlanetIdx = -1;
    orreryTooltip.classList.remove('is-visible');
  });

  orreryCanvas.addEventListener('click', () => {
    if (hoveredPlanetIdx >= 0) {
      openModal(hoveredPlanetIdx);
    }
  });

  function renderOrrery(dt) {
    if (!ow || !oh) return;
    if (orreryPlaying) orreryTime += dt * 0.045 * orrerySpeed;

    octx.clearRect(0, 0, ow, oh);
    const cx = ow / 2;
    const cy = oh / 2;
    const maxR = Math.min(ow * 0.44, oh * 0.44) / 0.78;

    // Slight elliptical squash for cinematic top-angle perspective
    const tiltY = ow < 640 ? 0.92 : 0.78;

    // Sun ambient glow
    const sunGrad = octx.createRadialGradient(cx, cy, 4, cx, cy, 78);
    sunGrad.addColorStop(0, 'rgba(255, 240, 198, 0.95)');
    sunGrad.addColorStop(0.22, 'rgba(248, 192, 108, 0.48)');
    sunGrad.addColorStop(0.55, 'rgba(232, 152, 72, 0.12)');
    sunGrad.addColorStop(1, 'rgba(232, 152, 72, 0)');
    octx.fillStyle = sunGrad;
    octx.beginPath();
    octx.arc(cx, cy, 78, 0, Math.PI * 2);
    octx.fill();

    // Sun core
    octx.fillStyle = '#fff3d4';
    octx.beginPath();
    octx.arc(cx, cy, 13, 0, Math.PI * 2);
    octx.fill();

    orreryPositions = [];
    const labelBoxes = [];

    PLANETS.forEach((p, idx) => {
      const rx = p.orbitRadius * maxR;
      const ry = rx * tiltY;

      // Orbit path
      octx.strokeStyle =
        idx === hoveredPlanetIdx || idx === activeIndex
          ? 'rgba(244, 241, 234, 0.34)'
          : 'rgba(255, 255, 255, 0.08)';
      octx.lineWidth = idx === hoveredPlanetIdx ? 1.4 : 1;
      octx.beginPath();
      octx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      octx.stroke();

      // Planet position along orbit
      const angle = orreryTime * p.orbitSpeed + idx * 1.15;
      const px = cx + Math.cos(angle) * rx;
      const py = cy + Math.sin(angle) * ry;
      orreryPositions.push({ x: px, y: py, r: p.dotSize });

      // Soft halo for active/hovered planet
      if (idx === hoveredPlanetIdx || idx === activeIndex) {
        octx.fillStyle = p.glow;
        octx.beginPath();
        octx.arc(px, py, p.dotSize + 9, 0, Math.PI * 2);
        octx.fill();
      }

      // Saturn ring on orrery
      if (p.hasRing) {
        octx.save();
        octx.translate(px, py);
        octx.rotate(-0.35);
        octx.strokeStyle = 'rgba(223, 197, 138, 0.65)';
        octx.lineWidth = 2;
        octx.beginPath();
        octx.ellipse(0, 0, p.dotSize * 1.9, p.dotSize * 0.68, 0, 0, Math.PI * 2);
        octx.stroke();
        octx.restore();
      }

      // Planet body
      octx.fillStyle = p.dotColor;
      octx.beginPath();
      octx.arc(px, py, p.dotSize, 0, Math.PI * 2);
      octx.fill();
    });

    // Pass 2: draw labels above all spheres so none are ever clipped
    if (ow >= 520) {
      octx.font = '500 10px "JetBrains Mono", monospace';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      PLANETS.forEach((p, idx) => {
        const pos = orreryPositions[idx];
        const text = p.name.toUpperCase();
        const tw = octx.measureText(text).width + 10;
        const th = 16;
        const lx = pos.x - tw / 2;
        const ly = pos.y + pos.r + 14;
        const priority = idx === hoveredPlanetIdx || idx === activeIndex;
        const hitsLabel = labelBoxes.some(
          (b) => lx < b.x + b.w && lx + tw > b.x && ly - th / 2 < b.y + b.h / 2 && ly + th / 2 > b.y - b.h / 2
        );
        if (hitsLabel && !priority) return;

        // Subtle dark backing chip so label remains crisp over orbits & Sun glow
        octx.fillStyle = 'rgba(4, 7, 15, 0.72)';
        octx.beginPath();
        octx.roundRect(lx, ly - th / 2, tw, th, 4);
        octx.fill();

        octx.fillStyle = priority ? 'rgba(244, 241, 234, 0.96)' : 'rgba(244, 241, 234, 0.52)';
        octx.fillText(text, pos.x, ly + 0.5);
        labelBoxes.push({ x: lx, y: ly, w: tw, h: th });
      });
      octx.textBaseline = 'alphabetic';
    }
  }

  /* --------------------------------------------------------------------------
     Master Animation Loop
     -------------------------------------------------------------------------- */
  let lastFrame = performance.now();

  function frame(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    // 1. Decay warp boost smoothly
    warpBoost *= Math.pow(0.06, dt);
    if (warpBoost < 0.005) warpBoost = 0;

    // 2. Render Starfield
    sctx.clearRect(0, 0, sw, sh);
    const cx = sw / 2;
    const cy = sh / 2;

    stars.forEach((s) => {
      const twinkle = prefersReducedMotion
        ? 0.85
        : 0.55 + 0.45 * Math.sin(now * 0.001 * s.twinkleSpeed + s.phase);
      const alpha = Math.min(1, twinkle * (0.42 + s.z * 0.55));
      const ox = -parallaxX * s.z * 16;
      const oy = -parallaxY * s.z * 16;
      const px = s.x + ox;
      const py = s.y + oy;

      if (warpBoost > 0.02) {
        const dx = px - cx;
        const dy = py - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const streak = warpBoost * s.z * 38;
        sctx.strokeStyle = `rgba(${s.color[0]},${s.color[1]},${s.color[2]},${alpha * 0.8})`;
        sctx.lineWidth = s.r * 0.95;
        sctx.beginPath();
        sctx.moveTo(px, py);
        sctx.lineTo(px + (dx / dist) * streak, py + (dy / dist) * streak);
        sctx.stroke();
      } else {
        sctx.fillStyle = `rgba(${s.color[0]},${s.color[1]},${s.color[2]},${alpha})`;
        sctx.beginPath();
        sctx.arc(px, py, s.r, 0, Math.PI * 2);
        sctx.fill();
      }
    });

    // Shooting stars
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx;
      m.y += m.vy;
      m.life -= dt * 0.85;
      if (m.life <= 0) {
        meteors.splice(i, 1);
        continue;
      }
      const grad = sctx.createLinearGradient(
        m.x, m.y,
        m.x - m.vx * (m.len / 10), m.y - m.vy * (m.len / 10)
      );
      grad.addColorStop(0, `rgba(244, 241, 234, ${m.life * 0.85})`);
      grad.addColorStop(1, 'rgba(244, 241, 234, 0)');
      sctx.strokeStyle = grad;
      sctx.lineWidth = 1.4;
      sctx.beginPath();
      sctx.moveTo(m.x, m.y);
      sctx.lineTo(m.x - m.vx * (m.len / 10), m.y - m.vy * (m.len / 10));
      sctx.stroke();
    }

    // 3. Smooth Hero Parallax
    parallaxX += (parallaxTargetX - parallaxX) * 0.06;
    parallaxY += (parallaxTargetY - parallaxY) * 0.06;
    if (!prefersReducedMotion) {
      planetParallax.style.transform = `translate3d(${parallaxX * 14}px, ${parallaxY * 10}px, 0) rotateY(${parallaxX * 6}deg) rotateX(${-parallaxY * 5}deg)`;
    }

    // 4. Cursor trailing ring
    ringX += (mouseX - ringX) * 0.16;
    ringY += (mouseY - ringY) * 0.16;
    cursorRing.style.left = `${ringX}px`;
    cursorRing.style.top = `${ringY}px`;

    // 5. Auto-tour progress bar
    if (autopilot && !modalBackdrop.classList.contains('is-open') && !isTransitioning && document.visibilityState === 'visible') {
      const elapsed = now - autopilotStart;
      const pct = Math.min(100, (elapsed / AUTOPILOT_MS) * 100);
      const bar = planetDock.querySelector(`.dock-progress[data-progress="${activeIndex}"]`);
      if (bar) bar.style.width = `${pct}%`;
      if (elapsed >= AUTOPILOT_MS) {
        autopilotStart = now;
        selectPlanet(activeIndex + 1, 'next');
      }
    }

    // 6. Solar System Orrery
    renderOrrery(dt);

    requestAnimationFrame(frame);
  }

  /* --------------------------------------------------------------------------
     Init
     -------------------------------------------------------------------------- */
  weightSlider.addEventListener('input', buildCalc);
  ageSlider.addEventListener('input', buildCalc);

  window.addEventListener('resize', () => {
    initStars();
    resizeOrrery();
  });

  applyTheme(PLANETS[activeIndex]);
  populateHeroCopy(PLANETS[activeIndex]);
  buildDock();
  buildAtlas();
  buildCalc();
  updateAutopilotUI();
  setupScrollReveal();
  initStars();
  resizeOrrery();
  requestAnimationFrame(frame);
})();
