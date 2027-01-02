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

  // Real astronomical moon profiles (displayed when tapping a planet & inside modals)
  const PLANET_MOONS = {
    mercury: [],
    venus: [],
    earth: [
      {
        name: 'Moon (Luna)',
        type: 'Natural Satellite',
        diameter: '3,474 km',
        distance: '384,400 km',
        period: '27.3 days',
        discovered: 'Ancient',
        color: '#d8dde6',
        size: 18,
        orbitRx: 0.62,
        orbitRy: 0.25,
        speed: 0.65,
        phase: 0.8,
        fact: 'Earth’s Moon is tidally locked so the same face always points toward us, while its gravity drives ocean tides.'
      }
    ],
    mars: [
      {
        name: 'Phobos',
        type: 'Irregular Rocky Moon',
        diameter: '22.5 km',
        distance: '9,376 km',
        period: '7h 39m',
        discovered: '1877 (Asaph Hall)',
        color: '#b89f8d',
        size: 13,
        orbitRx: 0.56,
        orbitRy: 0.22,
        speed: 1.15,
        phase: 0.4,
        fact: 'Phobos orbits Mars faster than Mars rotates, rising in the west and setting in the east twice every Martian day.'
      },
      {
        name: 'Deimos',
        type: 'Irregular Rocky Moon',
        diameter: '12.4 km',
        distance: '23,463 km',
        period: '30h 18m',
        discovered: '1877 (Asaph Hall)',
        color: '#cfc0b2',
        size: 11,
        orbitRx: 0.72,
        orbitRy: 0.30,
        speed: 0.58,
        phase: 3.1,
        fact: 'Deimos is one of the smallest known moons in the solar system and is slowly spiraling away from Mars.'
      }
    ],
    jupiter: [
      {
        name: 'Io',
        type: 'Volcanic Galilean Moon',
        diameter: '3,643 km',
        distance: '421,700 km',
        period: '1.77 days',
        discovered: '1610 (Galileo)',
        color: '#e8c45b',
        size: 14,
        orbitRx: 0.56,
        orbitRy: 0.21,
        speed: 1.05,
        phase: 0.2,
        fact: 'Io is the most volcanically active world in the solar system, with over 400 active volcanoes fueled by tidal flexing.'
      },
      {
        name: 'Europa',
        type: 'Icy Ocean Moon',
        diameter: '3,122 km',
        distance: '671,034 km',
        period: '3.55 days',
        discovered: '1610 (Galileo)',
        color: '#c9d7e6',
        size: 13,
        orbitRx: 0.65,
        orbitRy: 0.26,
        speed: 0.76,
        phase: 1.9,
        fact: 'Beneath Europa’s fractured ice shell lies a vast saltwater ocean holding twice as much water as all of Earth’s oceans.'
      },
      {
        name: 'Ganymede',
        type: 'Largest Moon in Solar System',
        diameter: '5,268 km',
        distance: '1,070,400 km',
        period: '7.15 days',
        discovered: '1610 (Galileo)',
        color: '#b7afa1',
        size: 17,
        orbitRx: 0.75,
        orbitRy: 0.31,
        speed: 0.52,
        phase: 3.6,
        fact: 'Larger than the planet Mercury, Ganymede is the only moon known to generate its own intrinsic magnetic field.'
      },
      {
        name: 'Callisto',
        type: 'Ancient Cratered Moon',
        diameter: '4,821 km',
        distance: '1,882,700 km',
        period: '16.69 days',
        discovered: '1610 (Galileo)',
        color: '#8f8b85',
        size: 15,
        orbitRx: 0.84,
        orbitRy: 0.36,
        speed: 0.36,
        phase: 5.1,
        fact: 'Callisto has the oldest, most heavily cratered surface of any known body in our solar system.'
      }
    ],
    saturn: [
      {
        name: 'Mimas',
        type: 'Inner Icy Moon',
        diameter: '396 km',
        distance: '185,540 km',
        period: '22h 37m',
        discovered: '1789 (W. Herschel)',
        color: '#cfd5dc',
        size: 11,
        orbitRx: 0.58,
        orbitRy: 0.22,
        speed: 1.1,
        phase: 0.7,
        fact: 'Dominated by the giant Herschel crater, Mimas looks remarkably like the Death Star from science fiction.'
      },
      {
        name: 'Enceladus',
        type: 'Cryovolcanic Moon',
        diameter: '504 km',
        distance: '238,040 km',
        period: '1.37 days',
        discovered: '1789 (W. Herschel)',
        color: '#eef5ff',
        size: 12,
        orbitRx: 0.67,
        orbitRy: 0.27,
        speed: 0.84,
        phase: 2.3,
        fact: 'Enceladus blasts giant icy geysers into space from a warm subsurface ocean — a prime target for astrobiology.'
      },
      {
        name: 'Rhea',
        type: 'Second-Largest Saturn Moon',
        diameter: '1,528 km',
        distance: '527,108 km',
        period: '4.52 days',
        discovered: '1672 (G. Cassini)',
        color: '#c7cbd0',
        size: 13,
        orbitRx: 0.76,
        orbitRy: 0.31,
        speed: 0.58,
        phase: 4.1,
        fact: 'Composed mostly of water ice, Rhea reflects light like fresh snow and hosts bright icy canyon cliffs.'
      },
      {
        name: 'Titan',
        type: 'Atmosphere-Rich Giant Moon',
        diameter: '5,150 km',
        distance: '1,221,870 km',
        period: '15.95 days',
        discovered: '1655 (C. Huygens)',
        color: '#e6b16a',
        size: 17,
        orbitRx: 0.85,
        orbitRy: 0.36,
        speed: 0.38,
        phase: 5.5,
        fact: 'Titan is the only moon with a dense golden atmosphere and liquid methane lakes, rivers, and rainfall.'
      }
    ],
    uranus: [
      {
        name: 'Miranda',
        type: 'Inner Fractured Moon',
        diameter: '472 km',
        distance: '129,390 km',
        period: '1.41 days',
        discovered: '1948 (G. Kuiper)',
        color: '#b8ced6',
        size: 12,
        orbitRx: 0.56,
        orbitRy: 0.24,
        speed: 1.0,
        phase: 0.9,
        fact: 'Miranda features Verona Rupes, a 20-km-tall ice cliff — the tallest known cliff in the solar system.'
      },
      {
        name: 'Ariel',
        type: 'Bright Icy Moon',
        diameter: '1,158 km',
        distance: '191,020 km',
        period: '2.52 days',
        discovered: '1851 (W. Lassell)',
        color: '#d4e4ea',
        size: 13,
        orbitRx: 0.66,
        orbitRy: 0.29,
        speed: 0.76,
        phase: 2.5,
        fact: 'Ariel is the brightest of Uranus’s moons, etched with sweeping fault canyons and young smooth icy plains.'
      },
      {
        name: 'Titania',
        type: 'Largest Uranian Moon',
        diameter: '1,578 km',
        distance: '435,910 km',
        period: '8.71 days',
        discovered: '1787 (W. Herschel)',
        color: '#b9cad1',
        size: 15,
        orbitRx: 0.76,
        orbitRy: 0.33,
        speed: 0.5,
        phase: 4.0,
        fact: 'Named after the fairy queen in Shakespeare’s play, Titania holds a giant rift canyon stretching 1,500 km.'
      },
      {
        name: 'Oberon',
        type: 'Outermost Major Moon',
        diameter: '1,523 km',
        distance: '583,520 km',
        period: '13.46 days',
        discovered: '1787 (W. Herschel)',
        color: '#9fb0b8',
        size: 14,
        orbitRx: 0.85,
        orbitRy: 0.37,
        speed: 0.36,
        phase: 5.4,
        fact: 'Oberon’s dark, heavily cratered surface contains mysterious icy mountains rising 6 km above the horizon.'
      }
    ],
    neptune: [
      {
        name: 'Proteus',
        type: 'Irregular Dark Moon',
        diameter: '420 km',
        distance: '117,647 km',
        period: '26h 54m',
        discovered: '1989 (Voyager 2)',
        color: '#8da1c4',
        size: 12,
        orbitRx: 0.58,
        orbitRy: 0.23,
        speed: 1.02,
        phase: 0.6,
        fact: 'Proteus is so dark it reflects only 6% of sunlight — making it nearly as dark as fresh soot.'
      },
      {
        name: 'Triton',
        type: 'Retrograde Captured World',
        diameter: '2,707 km',
        distance: '354,759 km',
        period: '5.88 days (retrograde)',
        discovered: '1846 (W. Lassell)',
        color: '#c4d4ff',
        size: 16,
        orbitRx: 0.71,
        orbitRy: 0.29,
        speed: -0.62,
        phase: 2.7,
        fact: 'Triton orbits backwards around Neptune and erupts with nitrogen geysers — almost certainly a captured Kuiper Belt world.'
      },
      {
        name: 'Nereid',
        type: 'Eccentric Outer Moon',
        diameter: '340 km',
        distance: '5,513,818 km',
        period: '360.1 days',
        discovered: '1949 (G. Kuiper)',
        color: '#9ab0d9',
        size: 11,
        orbitRx: 0.83,
        orbitRy: 0.35,
        speed: 0.34,
        phase: 4.8,
        fact: 'Nereid follows one of the most stretched, eccentric orbits of any moon in the entire solar system.'
      }
    ]
  };

  // Nearest Star & Planetary Systems (2560x1440 HDR-graded NASA / ESA / JWST / ESO imagery)
  const NEAREST_SYSTEMS = [
    {
      id: 'proxima_centauri',
      name: 'Proxima Centauri',
      distanceLy: '4.24 ly',
      starType: 'M5.5Ve Red Dwarf',
      constellation: 'Centaurus',
      planets: '2 confirmed (incl. Proxima b)',
      temp: '3,042 K',
      accent: '#ff8a5c',
      tagline: 'Our closest neighboring star — crowned by a rocky world inside its habitable zone.',
      description:
        'Orbiting far outside Alpha Centauri A and B, this tiny red dwarf hosts Proxima Centauri b, an Earth-mass exoplanet where a single year passes in just 11.2 Earth days under a crimson sky.',
      image: 'assets/systems/proxima_centauri.webp',
      fact: 'From the surface of Proxima b, the bright twin suns Alpha Centauri A and B shine overhead like an extraordinary double star.',
      credit: 'ESO / M. Kornmesser (Creative Commons CC BY 4.0)'
    },
    {
      id: 'alpha_centauri',
      name: 'Alpha Centauri A & B',
      distanceLy: '4.37 ly',
      starType: 'G2V + K1V Binary Pair',
      constellation: 'Centaurus',
      planets: '1 candidate giant (JWST)',
      temp: '5,790 K / 5,260 K',
      accent: '#d89bff',
      tagline: 'A Sun-like twin binary pair where James Webb spotted a promising Saturn-mass planet.',
      description:
        'The brightest star pair in the southern sky’s Centaurus constellation mirrors our own Sun in temperature and age. 2025 JWST MIRI coronagraph observations revealed strong evidence for a giant planet orbiting Alpha Centauri A.',
      image: 'assets/systems/alpha_centauri.webp',
      fact: 'Traveling at the speed of NASA’s Voyager 1 spacecraft, it would still take over 75,000 years to reach Alpha Centauri.',
      credit: 'ESA / Webb, NASA & CSA (CC BY 4.0)'
    },
    {
      id: 'barnards_star',
      name: 'Barnard’s Star',
      distanceLy: '5.96 ly',
      starType: 'M4Ve Red Dwarf',
      constellation: 'Ophiuchus',
      planets: '4 sub-Earth worlds (ESO)',
      temp: '3,134 K',
      accent: '#ff7048',
      tagline: 'The fastest-moving star across Earth’s sky, circled by tiny rocky exoplanets.',
      description:
        'Nearly twice as old as the Sun, Barnard’s Star zips across the night sky faster than any other star. Using the Very Large Telescope in Chile, astronomers confirmed Barnard b — a small rocky world orbiting closer than Mercury does to our Sun.',
      image: 'assets/systems/barnards_star.webp',
      fact: 'Because of its immense proper motion, Barnard’s Star shifts the width of the full Moon across our sky roughly every 174 years.',
      credit: 'ESO / M. Kornmesser (CC BY 4.0)'
    },
    {
      id: 'sirius',
      name: 'Sirius A & B',
      distanceLy: '8.60 ly',
      starType: 'A1V + DA2 White Dwarf',
      constellation: 'Canis Major',
      planets: 'None confirmed',
      temp: '9,940 K / 25,200 K',
      accent: '#7ab8ff',
      tagline: 'The dazzling Dog Star — brightest beacon in Earth’s entire nighttime sky.',
      description:
        'Sirius A shines 25 times brighter than the Sun in crisp electric blue-white light, paired with Sirius B — an ultra-dense white dwarf packing a Sun’s worth of mass into a globe smaller than Earth.',
      image: 'assets/systems/sirius.webp',
      fact: 'A single teaspoon of material from the white dwarf Sirius B would weigh more than 15 tons on Earth.',
      credit: 'NASA / ESA Hubble & ESO Deep Field (Public Domain / CC)'
    },
    {
      id: 'epsilon_eridani',
      name: 'Epsilon Eridani',
      distanceLy: '10.5 ly',
      starType: 'K2V Orange Dwarf',
      constellation: 'Eridanus',
      planets: '1 gas giant + dual belts',
      temp: '5,084 K',
      accent: '#f0b25c',
      tagline: 'A young cosmic mirror of how our own solar system looked 4 billion years ago.',
      description:
        'At just 400–800 million years old, Epsilon Eridani glows surrounded by turbulent dusty asteroid belts, icy comets, and a massive Jupiter-like planet sculpting gaps across the disk.',
      image: 'assets/systems/epsilon_eridani.webp',
      fact: 'Astronomers often study Epsilon Eridani as a living time-capsule showing Earth’s violent early bombardment era.',
      credit: 'NASA Ames / JPL-Caltech (Public Domain)'
    },
    {
      id: 'trappist1',
      name: 'TRAPPIST-1',
      distanceLy: '40.7 ly',
      starType: 'M8V Ultra-Cool Dwarf',
      constellation: 'Aquarius',
      planets: '7 Earth-sized rocky worlds',
      temp: '2,566 K',
      accent: '#ff6e3a',
      tagline: 'Seven compact rocky planets tightly orbiting a glowing ember of a star.',
      description:
        'All seven Earth-sized worlds of TRAPPIST-1 fit comfortably inside Mercury’s orbit. Three — TRAPPIST-1 e, f, and g — sit right inside the habitable zone where liquid oceans could endure beneath alien sunsets.',
      image: 'assets/systems/trappist1.webp',
      fact: 'If you stood on one TRAPPIST-1 planet, neighboring worlds would appear larger in the sky than the Moon does from Earth.',
      credit: 'NASA / ESA / CSA / JWST (Public Domain)'
    }
  ];

  // Start on Earth (index 2) for instant iconic first impression
  let activeIndex = 2;
  let isTransitioning = false;
  let autopilot = false;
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

  // Moon orbit & inspector refs
  const heroMoonLayer = document.getElementById('heroMoonLayer');
  const heroMoonHint = document.getElementById('heroMoonHint');
  const heroMoonHintText = document.getElementById('heroMoonHintText');
  const heroMoonCard = document.getElementById('heroMoonCard');
  const heroMoonCardClose = document.getElementById('heroMoonCardClose');
  const heroMoonOrb = document.getElementById('heroMoonOrb');
  const heroMoonParent = document.getElementById('heroMoonParent');
  const heroMoonName = document.getElementById('heroMoonName');
  const heroMoonType = document.getElementById('heroMoonType');
  const heroMoonStats = document.getElementById('heroMoonStats');
  const heroMoonFact = document.getElementById('heroMoonFact');
  const modalMoonLayer = document.getElementById('modalMoonLayer');
  const modalMoonPills = document.getElementById('modalMoonPills');
  const modalMoonDetail = document.getElementById('modalMoonDetail');

  let heroMoonsVisible = false;
  let heroSelectedMoonIdx = -1;
  let modalSelectedMoonIdx = -1;
  let heroMoonEls = [];
  let modalMoonEls = [];
  let moonOrbitTime = 0;

  // Nearest Star Systems refs
  const systemsGrid = document.getElementById('systemsGrid');
  const sysModalBackdrop = document.getElementById('systemModal');
  const sysModalCloseBtn = document.getElementById('sysModalCloseBtn');
  const sysModalPrevBtn = document.getElementById('sysModalPrevBtn');
  const sysModalNextBtn = document.getElementById('sysModalNextBtn');
  let sysModalIndex = 0;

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
     Nearest Star Systems Gallery & Deep-Dive Modal
     -------------------------------------------------------------------------- */
  function buildSystems() {
    if (!systemsGrid) return;
    systemsGrid.innerHTML = '';
    NEAREST_SYSTEMS.forEach((sys, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'system-card reveal';
      card.style.setProperty('--sys-accent', sys.accent);
      card.style.transitionDelay = `${(idx % 3) * 80}ms`;
      card.innerHTML = `
        <div class="system-media">
          <img src="${sys.image}" alt="${sys.name} space view" loading="eager" decoding="async">
          <span class="system-distance-badge">${sys.distanceLy}</span>
          <span class="system-hdr-badge">4K HDR</span>
        </div>
        <div class="system-content">
          <div class="system-card-type">${sys.starType}</div>
          <div class="system-card-name">${sys.name}</div>
          <p class="system-card-tagline">${sys.tagline}</p>
          <div class="system-card-meta">
            <span>${sys.planets}</span>
            <span class="system-card-cta">Explore →</span>
          </div>
        </div>
      `;
      card.addEventListener('click', () => openSystemModal(idx));
      systemsGrid.appendChild(card);
    });
  }

  function openSystemModal(idx) {
    sysModalIndex = (idx + NEAREST_SYSTEMS.length) % NEAREST_SYSTEMS.length;
    const s = NEAREST_SYSTEMS[sysModalIndex];
    document.getElementById('sysModalImg').src = s.image;
    document.getElementById('sysModalImg').alt = `${s.name} high-resolution view`;
    document.getElementById('sysModalBadge').textContent = `${s.distanceLy} • ${s.constellation}`;
    document.getElementById('sysModalKicker').textContent = `${s.starType} • INTERSTELLAR NEIGHBOR`;
    document.getElementById('sysModalTitle').textContent = s.name;
    document.getElementById('sysModalTagline').textContent = s.tagline;
    document.getElementById('sysModalDesc').textContent = s.description;
    document.getElementById('sysModalFact').textContent = s.fact;
    document.getElementById('sysModalCredit').textContent = `Imagery: ${s.credit}`;

    document.getElementById('sysModalStatsGrid').innerHTML = `
      <div class="modal-stat"><div class="modal-stat-label">Distance</div><div class="modal-stat-value">${s.distanceLy}</div></div>
      <div class="modal-stat"><div class="modal-stat-label">Spectral Class</div><div class="modal-stat-value">${s.starType}</div></div>
      <div class="modal-stat"><div class="modal-stat-label">Constellation</div><div class="modal-stat-value">${s.constellation}</div></div>
      <div class="modal-stat"><div class="modal-stat-label">Temperature</div><div class="modal-stat-value">${s.temp}</div></div>
      <div class="modal-stat"><div class="modal-stat-label">Known Worlds</div><div class="modal-stat-value">${s.planets}</div></div>
      <div class="modal-stat"><div class="modal-stat-label">Resolution</div><div class="modal-stat-value">2560×1440 HDR</div></div>
    `;

    sysModalBackdrop.classList.add('is-open');
    sysModalBackdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeSystemModal() {
    sysModalBackdrop.classList.remove('is-open');
    sysModalBackdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    resetAutopilotTimer();
  }

  sysModalCloseBtn.addEventListener('click', closeSystemModal);
  sysModalBackdrop.addEventListener('click', (e) => {
    if (e.target === sysModalBackdrop) closeSystemModal();
  });
  sysModalPrevBtn.addEventListener('click', () => openSystemModal(sysModalIndex - 1));
  sysModalNextBtn.addEventListener('click', () => openSystemModal(sysModalIndex + 1));

  // Featured Solar System Reel video toggle sync
  const solarVideo = document.getElementById('solarVideo');
  const solarVideoPlayBtn = document.getElementById('solarVideoPlayBtn');
  const solarVideoPlayIcon = document.getElementById('solarVideoPlayIcon');
  const solarVideoPlayLabel = document.getElementById('solarVideoPlayLabel');
  if (solarVideo && solarVideoPlayBtn) {
    const syncVideoBtn = () => {
      const playing = !solarVideo.paused && !solarVideo.ended;
      solarVideoPlayIcon.textContent = playing ? '❚❚' : '▶';
      solarVideoPlayLabel.textContent = playing ? 'Pause Reel' : 'Play Reel';
    };
    solarVideoPlayBtn.addEventListener('click', () => {
      if (solarVideo.paused) {
        solarVideo.play().catch(() => {});
      } else {
        solarVideo.pause();
      }
    });
    solarVideo.addEventListener('play', syncVideoBtn);
    solarVideo.addEventListener('pause', syncVideoBtn);
    solarVideo.addEventListener('ended', syncVideoBtn);
  }

  /* --------------------------------------------------------------------------
     Interactive Orbiting Moons Engine (Hero & Planet Modal)
     -------------------------------------------------------------------------- */
  function buildMoonOrbitDOM(container, planetId, onSelect) {
    container.innerHTML = '';
    const moons = PLANET_MOONS[planetId] || [];
    const items = [];
    moons.forEach((m, idx) => {
      const ring = document.createElement('div');
      ring.className = 'moon-track-ring';
      ring.dataset.ringIdx = String(idx);
      container.appendChild(ring);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'orbit-moon-btn';
      btn.style.setProperty('--moon-color', m.color);
      btn.style.setProperty('--moon-size', `${m.size}px`);
      btn.setAttribute('aria-label', `Inspect moon ${m.name}`);
      btn.innerHTML = `
        <span class="orbit-moon-sphere"></span>
        <span class="orbit-moon-label">${m.name.split(' ')[0]}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelect(idx);
      });
      container.appendChild(btn);

      items.push({ moon: m, btn, ring });
    });
    return items;
  }

  function updateHeroMoonHint(planet) {
    const moons = PLANET_MOONS[planet.id] || [];
    if (moons.length === 0) {
      heroMoonHintText.textContent = `${planet.name} has no natural moons`;
      heroMoonHint.setAttribute('aria-pressed', 'false');
      return;
    }
    heroMoonHint.setAttribute('aria-pressed', String(heroMoonsVisible));
    heroMoonHintText.textContent = heroMoonsVisible
      ? (planet.id === 'earth'
          ? 'Tap the Moon to open 4K Mission Atlas →'
          : `Showing ${moons.length} moon${moons.length > 1 ? 's' : ''} • Tap a moon for info`)
      : `Tap planet to orbit ${moons.length} moon${moons.length > 1 ? 's' : ''}`;
  }

  function syncHeroMoons(planet) {
    heroSelectedMoonIdx = -1;
    heroMoonCard.classList.remove('is-open');
    heroMoonCard.setAttribute('aria-hidden', 'true');
    heroMoonEls = buildMoonOrbitDOM(heroMoonLayer, planet.id, selectHeroMoon);
    updateHeroMoonHint(planet);
  }

  function toggleHeroMoons() {
    const p = PLANETS[activeIndex];
    const moons = PLANET_MOONS[p.id] || [];
    if (moons.length === 0) {
      showToast(`${p.name} has no natural moons.`);
      return;
    }
    heroMoonsVisible = !heroMoonsVisible;
    heroMoonLayer.classList.toggle('is-visible', heroMoonsVisible);
    if (heroMoonsVisible) {
      // Pause auto-tour so the user can tap & inspect orbiting moons comfortably
      autopilot = false;
      updateAutopilotUI();
      showToast(p.id === 'earth' ? 'Tap the orbiting Moon for 4K Mission Atlas!' : `Tap any moon around ${p.name} to inspect it`);
    } else {
      heroSelectedMoonIdx = -1;
      heroMoonCard.classList.remove('is-open');
      heroMoonCard.setAttribute('aria-hidden', 'true');
    }
    updateHeroMoonHint(p);
  }

  const heroMoonAtlasBtn = document.getElementById('heroMoonAtlasBtn');
  if (heroMoonAtlasBtn) {
    heroMoonAtlasBtn.addEventListener('click', () => {
      if (window.LunarAtlas) window.LunarAtlas.open({ mode: 'intro' });
    });
  }

  const moonShowcaseBtn = document.getElementById('moonShowcaseBtn');
  const moonShowcaseGlobe = document.getElementById('moonShowcaseGlobe');
  const moonShowcaseMapBtn = document.getElementById('moonShowcaseMapBtn');
  if (moonShowcaseBtn) moonShowcaseBtn.addEventListener('click', () => window.LunarAtlas && window.LunarAtlas.open({ mode: 'intro' }));
  if (moonShowcaseGlobe) moonShowcaseGlobe.addEventListener('click', () => window.LunarAtlas && window.LunarAtlas.open({ mode: 'intro' }));
  if (moonShowcaseMapBtn) moonShowcaseMapBtn.addEventListener('click', () => window.LunarAtlas && window.LunarAtlas.open({ mode: 'map' }));

  function selectHeroMoon(idx) {
    const p = PLANETS[activeIndex];
    const moons = PLANET_MOONS[p.id] || [];
    const m = moons[idx];
    if (!m) return;

    // Directly open full-screen cinematic 4K Lunar Mission Atlas when tapping Earth's orbiting Moon
    if (p.id === 'earth' && window.LunarAtlas) {
      window.LunarAtlas.open({ mode: 'intro' });
      return;
    }

    heroSelectedMoonIdx = idx;
    heroMoonEls.forEach((item, i) => {
      item.btn.classList.toggle('is-selected', i === idx);
      item.ring.classList.toggle('is-active', i === idx);
    });

    heroMoonOrb.style.setProperty('--moon-color', m.color);
    heroMoonParent.textContent = `${p.name} Moon`;
    heroMoonName.textContent = m.name;
    heroMoonType.textContent = m.type;
    heroMoonStats.innerHTML = `
      <div class="moon-stat-box">Distance<strong>${m.distance}</strong></div>
      <div class="moon-stat-box">Diameter<strong>${m.diameter}</strong></div>
      <div class="moon-stat-box">Orbit Period<strong>${m.period}</strong></div>
      <div class="moon-stat-box">Discovered<strong>${m.discovered}</strong></div>
    `;
    heroMoonFact.textContent = m.fact;
    if (heroMoonAtlasBtn) heroMoonAtlasBtn.hidden = (p.id !== 'earth');
    heroMoonCard.classList.add('is-open');
    heroMoonCard.setAttribute('aria-hidden', 'false');
  }

  heroMoonCardClose.addEventListener('click', () => {
    heroSelectedMoonIdx = -1;
    heroMoonEls.forEach((item) => {
      item.btn.classList.remove('is-selected');
      item.ring.classList.remove('is-active');
    });
    heroMoonCard.classList.remove('is-open');
    heroMoonCard.setAttribute('aria-hidden', 'true');
  });

  heroPlanetFloat.addEventListener('click', toggleHeroMoons);
  heroPlanetFloat.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleHeroMoons();
    }
  });
  heroMoonHint.addEventListener('click', toggleHeroMoons);

  function renderModalMoons(planet) {
    modalSelectedMoonIdx = -1;
    modalMoonDetail.hidden = true;
    modalMoonDetail.innerHTML = '';
    modalMoonEls = buildMoonOrbitDOM(modalMoonLayer, planet.id, selectModalMoon);

    const moons = PLANET_MOONS[planet.id] || [];
    if (moons.length === 0) {
      modalMoonPills.innerHTML = `<span class="moon-pill-empty">${planet.name} has no natural moons</span>`;
      return;
    }

    modalMoonPills.innerHTML = moons.map((m, idx) => `
      <button type="button" class="moon-pill" data-moon-idx="${idx}" style="--moon-color:${m.color}">
        <span class="moon-pill-dot"></span>
        <span>${m.name.split(' ')[0]}</span>
      </button>
    `).join('');

    modalMoonPills.querySelectorAll('.moon-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        selectModalMoon(parseInt(pill.dataset.moonIdx, 10));
      });
    });
  }

  function selectModalMoon(idx) {
    const p = PLANETS[modalIndex];
    const moons = PLANET_MOONS[p.id] || [];
    const m = moons[idx];
    if (!m) return;

    modalSelectedMoonIdx = idx;
    modalMoonEls.forEach((item, i) => {
      item.btn.classList.toggle('is-selected', i === idx);
      item.ring.classList.toggle('is-active', i === idx);
    });
    modalMoonPills.querySelectorAll('.moon-pill').forEach((pill, i) => {
      pill.classList.toggle('is-selected', i === idx);
    });

    modalMoonDetail.hidden = false;
    modalMoonDetail.innerHTML = `
      <div class="modal-moon-detail-head">
        <strong>${m.name}</strong>
        <span>${m.type}</span>
      </div>
      <div class="modal-moon-detail-grid">
        <div>Distance<b>${m.distance}</b></div>
        <div>Diameter<b>${m.diameter}</b></div>
        <div>Orbit Period<b>${m.period}</b></div>
        <div>Discovered<b>${m.discovered}</b></div>
      </div>
      <div>${m.fact}</div>
      ${p.id === 'earth' ? '<button type="button" class="moon-atlas-cta" id="modalMoonAtlasBtn">🌕 Explore 4K Moon Atlas (37 Missions) →</button>' : ''}
    `;
    const mBtn = document.getElementById('modalMoonAtlasBtn');
    if (mBtn) mBtn.addEventListener('click', () => {
      if (window.LunarAtlas) window.LunarAtlas.open();
    });
  }

  function positionOrbitingMoons(items, container, t, tiltDeg = -12) {
    if (!items.length) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    const base = Math.min(w, h) * 0.78;
    const tiltRad = (tiltDeg * Math.PI) / 180;
    const cosT = Math.cos(tiltRad);
    const sinT = Math.sin(tiltRad);

    items.forEach(({ moon, btn, ring }) => {
      const rx = Math.min(w * 0.44, base * moon.orbitRx);
      const ry = Math.min(h * 0.36, base * moon.orbitRy);

      ring.style.width = `${rx * 2}px`;
      ring.style.height = `${ry * 2}px`;

      const angle = t * moon.speed + moon.phase;
      const ex = Math.cos(angle) * rx;
      const ey = Math.sin(angle) * ry;

      // Rotate ellipse point to match CSS ring tilt
      const px = ex * cosT - ey * sinT;
      const py = ex * sinT + ey * cosT;

      // Subtle depth scaling (front looks slightly brighter & bigger)
      const depth = (Math.sin(angle) + 1) / 2;
      btn.style.left = `${w / 2 + px}px`;
      btn.style.top = `${h / 2 + py}px`;
      btn.style.zIndex = depth > 0.5 ? '8' : '3';
      btn.style.opacity = String(0.68 + depth * 0.32);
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
    syncHeroMoons(p);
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
    if (sysModalBackdrop.classList.contains('is-open')) {
      if (e.key === 'Escape') closeSystemModal();
      if (e.key === 'ArrowRight') openSystemModal(sysModalIndex + 1);
      if (e.key === 'ArrowLeft') openSystemModal(sysModalIndex - 1);
      return;
    }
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
    renderModalMoons(p);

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
  let lastScrollY = window.scrollY;
  let lastScrollBurst = 0;

  window.addEventListener('scroll', () => {
    const sy = window.scrollY;
    header.classList.toggle('scrolled', sy > 28);

    // Trigger subtle diagonal meteor shower bursts while scrolling
    const dy = Math.abs(sy - lastScrollY);
    lastScrollY = sy;
    const now = performance.now();
    if (!prefersReducedMotion && dy > 14 && now - lastScrollBurst > 110) {
      lastScrollBurst = now;
      const burstCount = dy > 90 ? 3 : dy > 42 ? 2 : 1;
      for (let i = 0; i < burstCount; i++) {
        spawnMeteor(true);
      }
    }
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

  function spawnMeteor(fromScroll = false) {
    if (prefersReducedMotion || meteors.length >= 28) return;
    const tintPick = Math.random();
    const color =
      tintPick < 0.55 ? '244, 241, 234' :
      tintPick < 0.82 ? '160, 220, 255' :
                        '255, 222, 160';
    meteors.push({
      x: Math.random() * sw * (fromScroll ? 1.0 : 0.85),
      y: Math.random() * sh * (fromScroll ? 0.65 : 0.35),
      vx: fromScroll ? 6 + Math.random() * 6 : 7 + Math.random() * 5,
      vy: fromScroll ? 3.2 + Math.random() * 3.5 : 3.5 + Math.random() * 2.5,
      len: fromScroll ? 52 + Math.random() * 68 : 90 + Math.random() * 70,
      width: fromScroll ? 1.1 + Math.random() * 0.9 : 1.4,
      color,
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
  let orreryVisible = true;
  if ('IntersectionObserver' in window && orreryCanvas) {
    const orreryObs = new IntersectionObserver((entries) => {
      orreryVisible = entries[0]?.isIntersecting ?? true;
    }, { rootMargin: '120px' });
    orreryObs.observe(orreryCanvas);
  }

  let lastFrame = performance.now();

  function frame(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    // Pause heavy rendering while tab is hidden or full-screen Lunar Atlas covers viewport
    const atlasOpen = document.body.classList.contains('lunar-atlas-open');
    if (document.visibilityState !== 'visible' || atlasOpen) {
      requestAnimationFrame(frame);
      return;
    }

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
      const tx = m.x - m.vx * (m.len / 10);
      const ty = m.y - m.vy * (m.len / 10);
      const col = m.color || '244, 241, 234';
      const grad = sctx.createLinearGradient(m.x, m.y, tx, ty);
      grad.addColorStop(0, `rgba(${col}, ${m.life * 0.92})`);
      grad.addColorStop(0.35, `rgba(${col}, ${m.life * 0.42})`);
      grad.addColorStop(1, `rgba(${col}, 0)`);
      sctx.strokeStyle = grad;
      sctx.lineWidth = m.width || 1.4;
      sctx.beginPath();
      sctx.moveTo(m.x, m.y);
      sctx.lineTo(tx, ty);
      sctx.stroke();

      // Tiny bright meteor head spark
      sctx.fillStyle = `rgba(255, 255, 255, ${m.life * 0.95})`;
      sctx.beginPath();
      sctx.arc(m.x, m.y, (m.width || 1.4) * 0.95, 0, Math.PI * 2);
      sctx.fill();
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
    if (autopilot && !modalBackdrop.classList.contains('is-open') && !sysModalBackdrop.classList.contains('is-open') && !isTransitioning && document.visibilityState === 'visible') {
      const elapsed = now - autopilotStart;
      const pct = Math.min(100, (elapsed / AUTOPILOT_MS) * 100);
      const bar = planetDock.querySelector(`.dock-progress[data-progress="${activeIndex}"]`);
      if (bar) bar.style.width = `${pct}%`;
      if (elapsed >= AUTOPILOT_MS) {
        autopilotStart = now;
        selectPlanet(activeIndex + 1, 'next');
      }
    }

    // 6. Solar System Orrery (skip redraw when scrolled offscreen)
    if (orreryVisible) {
      renderOrrery(dt);
    }

    // 7. Interactive Orbiting Moons (Hero & Modal)
    if (!prefersReducedMotion) moonOrbitTime += dt * 0.9;
    if (heroMoonsVisible && heroMoonEls.length) {
      positionOrbitingMoons(heroMoonEls, heroMoonLayer, moonOrbitTime, -12);
    }
    if (modalBackdrop.classList.contains('is-open') && modalMoonEls.length) {
      positionOrbitingMoons(modalMoonEls, modalMoonLayer, moonOrbitTime, -12);
    }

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
  buildSystems();
  buildCalc();
  updateAutopilotUI();
  setupScrollReveal();
  initStars();
  resizeOrrery();
  requestAnimationFrame(frame);
})();
