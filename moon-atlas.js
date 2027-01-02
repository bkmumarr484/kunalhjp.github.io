/* ==========================================================================
   Kunal — Cinematic Lunar Mission Atlas (moon-atlas.js)
   3 Modes:
     1. intro   — Realistic Full Moon sphere (Near / Far toggle) in deep space
     2. archive — Scannable Mission Cards Grid (filter, search, sort by year)
     3. map     — Interactive 4K NASA LRO Global Surface Map (pan/zoom, pins)
   All 37 missions audited for historical accuracy, agency attribution, flags,
   selenographic coordinates, and verified NASA imagery.
   ========================================================================== */

(() => {
  'use strict';

  const COUNTRIES = {
    ALL: { label: 'All Nations', flag: '🌍' },
    USA: { label: 'USA',         flag: '🇺🇸' },
    USR: { label: 'USSR / Russia', flag: '🇷🇺' },
    CHN: { label: 'China',       flag: '🇨🇳' },
    IND: { label: 'India',       flag: '🇮🇳' },
    JPN: { label: 'Japan',       flag: '🇯🇵' },
    EUR: { label: 'ESA',         flag: '🇪🇺' },
    ISR: { label: 'Israel',      flag: '🇮🇱' },
    KOR: { label: 'S. Korea',    flag: '🇰🇷' }
  };

  const TYPE_LABELS = {
    crewed:   'Crewed Landing',
    rover:    'Lander & Rover',
    sample:   'Sample Return',
    lander:   'Soft Lander',
    impactor: 'Impactor / Hard Landing',
    orbiter:  'Orbiter / Flyby'
  };

  // Audited 37 landmark lunar missions with verified selenographic coordinates & agencies
  const MISSIONS = [
    // ---- CREWED HUMAN LANDINGS (ALL 6 APOLLO MISSIONS) ----
    {
      id: 'apollo11', name: 'Apollo 11', short: 'A-11', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA', type: 'crewed', status: 'success',
      year: 1969, date: '20 Jul 1969', site: 'Mare Tranquillitatis (Sea of Tranquility)',
      lat: 0.674, lon: 23.473,
      crew: 'Neil Armstrong, Buzz Aldrin, Michael Collins (CMP)',
      highlight: 'First humans to walk on the Moon • 21.55 kg lunar samples',
      desc: 'Humanity’s first crewed lunar landing. Neil Armstrong and Buzz Aldrin spent over 21 hours on the Sea of Tranquility, deploying seismometers and a laser retroreflector array still returning measurements to Earth today.',
      photo: 'assets/moon/missions/apollo11.webp',
      photoCredit: 'NASA AS11-40-5875'
    },
    {
      id: 'apollo12', name: 'Apollo 12', short: 'A-12', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA', type: 'crewed', status: 'success',
      year: 1969, date: '19 Nov 1969', site: 'Oceanus Procellarum (Ocean of Storms)',
      lat: -3.012, lon: -23.422,
      crew: 'Pete Conrad, Alan Bean, Richard Gordon (CMP)',
      highlight: 'Pinpoint landing 163 m from Surveyor 3 • 34.3 kg samples',
      desc: 'Proved pinpoint lunar descent capability by touching down on the rim of Surveyor Crater, allowing astronauts to walk over and retrieve hardware from the uncrewed Surveyor 3 lander.',
      photo: 'assets/moon/missions/apollo12.webp',
      photoCredit: 'NASA AS12-48-7134'
    },
    {
      id: 'apollo14', name: 'Apollo 14', short: 'A-14', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA', type: 'crewed', status: 'success',
      year: 1971, date: '5 Feb 1971', site: 'Fra Mauro Highlands',
      lat: -3.645, lon: -17.471,
      crew: 'Alan Shepard, Edgar Mitchell, Stuart Roosa (CMP)',
      highlight: 'Explored Cone Crater ejecta • 42.3 kg samples',
      desc: 'First landing in the rugged lunar highlands, recovering ancient debris excavated by the giant Imbrium basin impact while setting new surface walking records.',
      photo: 'assets/moon/missions/apollo14.webp',
      photoCredit: 'NASA AS14-66-09232'
    },
    {
      id: 'apollo15', name: 'Apollo 15', short: 'A-15', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA', type: 'crewed', status: 'success',
      year: 1971, date: '30 Jul 1971', site: 'Hadley–Apennine',
      lat: 26.132, lon: 3.634,
      crew: 'David Scott, James Irwin, Alfred Worden (CMP)',
      highlight: 'First Lunar Roving Vehicle • 77 kg samples • Genesis Rock',
      desc: 'First extended scientific "J-mission", introducing the electric Lunar Rover driven 27.9 km beneath the towering Apennine Mountains and along Hadley Rille.',
      photo: 'assets/moon/missions/apollo15.webp',
      photoCredit: 'NASA AS15-88-11866'
    },
    {
      id: 'apollo16', name: 'Apollo 16', short: 'A-16', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA', type: 'crewed', status: 'success',
      year: 1972, date: '21 Apr 1972', site: 'Descartes Highlands',
      lat: -8.973, lon: 15.500,
      crew: 'John Young, Charles Duke, Ken Mattingly (CMP)',
      highlight: 'Central lunar highlands • 95.7 kg samples',
      desc: 'Investigated bright highland plains and drove over 26 km, proving highland geology was sculpted largely by ancient asteroid impacts rather than volcanism.',
      photo: 'assets/moon/missions/apollo16.webp',
      photoCredit: 'NASA AS16-113-18339'
    },
    {
      id: 'apollo17', name: 'Apollo 17', short: 'A-17', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA', type: 'crewed', status: 'success',
      year: 1972, date: '11 Dec 1972', site: 'Taurus–Littrow Valley',
      lat: 20.191, lon: 30.772,
      crew: 'Eugene Cernan, Harrison Schmitt (Geologist), Ronald Evans',
      highlight: 'Final crewed landing • 110.5 kg samples • Orange soil',
      desc: 'Longest and final Apollo surface expedition. Geologist Harrison Schmitt discovered volcanic orange glass beads and the crew drove a record 35.9 km in the Lunar Rover.',
      photo: 'assets/moon/missions/apollo17.webp',
      photoCredit: 'NASA AS17-134-20384'
    },

    // ---- INDIA (ISRO) ----
    {
      id: 'chandrayaan3', name: 'Chandrayaan-3', short: 'CY-3', country: 'IND', flag: '🇮🇳',
      nationLabel: 'India', agency: 'ISRO', type: 'rover', status: 'success',
      year: 2023, date: '23 Aug 2023', site: 'Statio Shiv Shakti (Near South Pole)',
      lat: -69.373, lon: 32.319,
      crew: 'Vikram Lander + Pragyan Rover',
      highlight: 'World’s FIRST soft landing near the Lunar South Pole',
      desc: 'India became the 4th nation to soft-land on the Moon and the very first to land near the South Pole. Pragyan rover confirmed sulfur, calcium, iron, and oxygen in the regolith, and Vikram executed a successful hop test.',
      photo: null
    },
    {
      id: 'chandrayaan2', name: 'Chandrayaan-2', short: 'CY-2', country: 'IND', flag: '🇮🇳',
      nationLabel: 'India', agency: 'ISRO', type: 'impactor', status: 'partial',
      year: 2019, date: '6 Sep 2019', site: 'Manzinus–Simpelius Region',
      lat: -70.881, lon: 22.784,
      crew: 'Vikram Lander (hard landing) • Orbiter Active',
      highlight: 'OHRC orbiter camera maps Moon at ~25 cm/pixel',
      desc: 'Although the Vikram lander suffered a hard landing in final descent, the Chandrayaan-2 Orbiter remains active in polar orbit and delivered crucial high-resolution scouting for Chandrayaan-3.',
      photo: null
    },
    {
      id: 'chandrayaan1', name: 'Chandrayaan-1 (MIP)', short: 'CY-1', country: 'IND', flag: '🇮🇳',
      nationLabel: 'India', agency: 'ISRO', type: 'impactor', status: 'success',
      year: 2008, date: '14 Nov 2008', site: 'Shackleton Crater (Jawahar Point)',
      lat: -89.76, lon: -120.0,
      crew: 'Moon Impact Probe (MIP) + Orbiter',
      highlight: 'Confirmed water/hydroxyl molecules on the Moon',
      desc: 'India’s pioneering first lunar mission delivered the tricolor onto the Moon near Shackleton Crater and made the landmark discovery of hydroxyl and water molecules across lunar soil.',
      photo: null
    },

    // ---- CHINA (CNSA) ----
    {
      id: 'change6', name: "Chang'e 6", short: 'CE-6', country: 'CHN', flag: '🇨🇳',
      nationLabel: 'China', agency: 'CNSA', type: 'sample', status: 'success',
      year: 2024, date: '1 Jun 2024', site: 'Apollo Basin (Far Side)',
      lat: -41.638, lon: -153.985,
      crew: 'Lander + Ascender + Mini Rover',
      highlight: 'World’s FIRST sample return from the Far Side (1,935 g)',
      desc: 'Touched down inside the ancient Apollo crater within the South Pole–Aitken Basin and successfully returned nearly 2 kg of hidden far-side crustal rocks to Earth.',
      photo: null
    },
    {
      id: 'change5', name: "Chang'e 5", short: 'CE-5', country: 'CHN', flag: '🇨🇳',
      nationLabel: 'China', agency: 'CNSA', type: 'sample', status: 'success',
      year: 2020, date: '1 Dec 2020', site: 'Mons Rümker (Oceanus Procellarum)',
      lat: 43.058, lon: -51.916,
      crew: 'Lander + Ascender',
      highlight: 'First lunar samples since 1976 • 1,731 g young basalt',
      desc: 'Returned the youngest volcanic lunar rocks ever dated (~2 billion years old), proving the Moon stayed geologically active far longer than previously thought.',
      photo: null
    },
    {
      id: 'change4', name: "Chang'e 4", short: 'CE-4', country: 'CHN', flag: '🇨🇳',
      nationLabel: 'China', agency: 'CNSA', type: 'rover', status: 'success',
      year: 2019, date: '3 Jan 2019', site: 'Von Kármán Crater (Far Side)',
      lat: -45.456, lon: 177.589,
      crew: 'Lander + Yutu-2 Rover (Queqiao Relay)',
      highlight: 'World’s FIRST soft landing on the Far Side',
      desc: 'Made spaceflight history by landing inside Von Kármán Crater using the Queqiao relay satellite beyond the Moon. Yutu-2 rover has explored over 1.5 km across the basin floor.',
      photo: null
    },
    {
      id: 'change3', name: "Chang'e 3", short: 'CE-3', country: 'CHN', flag: '🇨🇳',
      nationLabel: 'China', agency: 'CNSA', type: 'rover', status: 'success',
      year: 2013, date: '14 Dec 2013', site: 'Mare Imbrium (Statio Tianhe)',
      lat: 44.121, lon: -19.512,
      crew: 'Lander + Yutu Rover',
      highlight: 'First soft landing since Luna 24 (1976)',
      desc: 'China’s first soft lunar landing, deploying the Yutu ("Jade Rabbit") rover and an ultraviolet telescope that observed the sky from the Sea of Rains.',
      photo: null
    },
    {
      id: 'change1', name: "Chang'e 1", short: 'CE-1', country: 'CHN', flag: '🇨🇳',
      nationLabel: 'China', agency: 'CNSA', type: 'impactor', status: 'success',
      year: 2009, date: '1 Mar 2009', site: 'Mare Fecunditatis',
      lat: -1.5, lon: 52.36,
      crew: 'Orbiter (controlled impact)',
      highlight: 'China’s first lunar orbiter & 3D global map',
      desc: 'Mapped the full Moon in three dimensions from orbit for 16 months before completing a controlled end-of-mission impact in the Sea of Fertility.',
      photo: null
    },

    // ---- SOVIET UNION (1959–1976) & RUSSIA (2023) ----
    {
      id: 'luna2', name: 'Luna 2', short: 'L-2', country: 'USR', flag: '🇷🇺',
      nationLabel: 'Soviet Union (USSR)', agency: 'Soviet Space Program (OKB-1)', type: 'impactor', status: 'success',
      year: 1959, date: '14 Sep 1959', site: 'Mare Imbrium (Palus Putredinis)',
      lat: 29.1, lon: 0.0,
      crew: 'Uncrewed Impactor',
      highlight: 'FIRST human-made object to reach the Moon',
      desc: 'Marked humanity’s first physical contact with another world, proving the Moon has no substantial magnetic field or radiation belts.',
      photo: null
    },
    {
      id: 'luna9', name: 'Luna 9', short: 'L-9', country: 'USR', flag: '🇷🇺',
      nationLabel: 'Soviet Union (USSR)', agency: 'Soviet Space Program (Lavochkin)', type: 'lander', status: 'success',
      year: 1966, date: '3 Feb 1966', site: 'Oceanus Procellarum',
      lat: 7.08, lon: -64.37,
      crew: 'First Soft Lander',
      highlight: 'FIRST soft landing & panoramic surface photos',
      desc: 'Confirmed the lunar surface could support a spacecraft’s weight and transmitted the first panoramic photographs directly from another celestial body.',
      photo: null
    },
    {
      id: 'luna13', name: 'Luna 13', short: 'L-13', country: 'USR', flag: '🇷🇺',
      nationLabel: 'Soviet Union (USSR)', agency: 'Soviet Space Program (Lavochkin)', type: 'lander', status: 'success',
      year: 1966, date: '24 Dec 1966', site: 'Oceanus Procellarum',
      lat: 18.87, lon: -62.05,
      crew: 'Uncrewed Lander',
      highlight: 'First mechanical soil-density probe on the Moon',
      desc: 'Captured five panoramic horizon views and directly measured lunar regolith strength using an extendable titanium penetrometer.',
      photo: null
    },
    {
      id: 'luna16', name: 'Luna 16', short: 'L-16', country: 'USR', flag: '🇷🇺',
      nationLabel: 'Soviet Union (USSR)', agency: 'Soviet Space Program (Lavochkin)', type: 'sample', status: 'success',
      year: 1970, date: '20 Sep 1970', site: 'Mare Fecunditatis',
      lat: -0.68, lon: 56.30,
      crew: 'Robotic Sample Return',
      highlight: 'FIRST robotic sample return from another world (101 g)',
      desc: 'Drilled 35 cm into basaltic soil on the Sea of Fertility and autonomously launched a sealed return capsule directly back to Earth.',
      photo: null
    },
    {
      id: 'luna17', name: 'Luna 17 (Lunokhod 1)', short: 'Lk-1', country: 'USR', flag: '🇷🇺',
      nationLabel: 'Soviet Union (USSR)', agency: 'Soviet Space Program (Lavochkin)', type: 'rover', status: 'success',
      year: 1970, date: '17 Nov 1970', site: 'Mare Imbrium',
      lat: 38.238, lon: -35.002,
      crew: 'Lunokhod 1 Eight-Wheeled Rover',
      highlight: 'FIRST robotic rover on another world • 10.54 km',
      desc: 'Driven remotely from Earth, Lunokhod 1 operated across Mare Imbrium for 322 Earth days and returned over 20,000 TV images. Imaged from orbit by NASA LRO decades later.',
      photo: 'assets/moon/missions/luna17.webp',
      photoCredit: 'NASA LRO PIA12967'
    },
    {
      id: 'luna20', name: 'Luna 20', short: 'L-20', country: 'USR', flag: '🇷🇺',
      nationLabel: 'Soviet Union (USSR)', agency: 'Soviet Space Program (Lavochkin)', type: 'sample', status: 'success',
      year: 1972, date: '21 Feb 1972', site: 'Apollonius Highlands',
      lat: 3.57, lon: 56.50,
      crew: 'Robotic Sample Return',
      highlight: 'First robotic highland sample return (55 g)',
      desc: 'Retrieved bright ancient anorthosite highland material north of Mare Fecunditatis, complementing earlier mare basalt cores.',
      photo: null
    },
    {
      id: 'luna21', name: 'Luna 21 (Lunokhod 2)', short: 'Lk-2', country: 'USR', flag: '🇷🇺',
      nationLabel: 'Soviet Union (USSR)', agency: 'Soviet Space Program (Lavochkin)', type: 'rover', status: 'success',
      year: 1973, date: '15 Jan 1973', site: 'Le Monnier Crater',
      lat: 25.85, lon: 30.45,
      crew: 'Lunokhod 2 Rover',
      highlight: 'Drove 39 km • Over 80,000 TV images returned',
      desc: 'Traversed the border of Mare Serenitatis and the Taurus Mountains, setting a lunar roving distance record that endured for over 40 years.',
      photo: 'assets/moon/missions/luna21.webp',
      photoCredit: 'NASA LRO PIA12976'
    },
    {
      id: 'luna24', name: 'Luna 24', short: 'L-24', country: 'USR', flag: '🇷🇺',
      nationLabel: 'Soviet Union (USSR)', agency: 'Soviet Space Program (Lavochkin)', type: 'sample', status: 'success',
      year: 1976, date: '18 Aug 1976', site: 'Mare Crisium',
      lat: 12.75, lon: 62.20,
      crew: 'Robotic Sample Return',
      highlight: '170 g deep core sample • Early trace water signal',
      desc: 'The final lunar landing of the 20th century, drilling 2 meters deep into Mare Crisium and sealing stratified regolith core samples.',
      photo: null
    },
    {
      id: 'luna25', name: 'Luna 25', short: 'L-25', country: 'USR', flag: '🇷🇺',
      nationLabel: 'Russia', agency: 'Roscosmos', type: 'impactor', status: 'impact',
      year: 2023, date: '19 Aug 2023', site: 'Pontécoulant G Crater',
      lat: -57.865, lon: 61.360,
      crew: 'Uncrewed Lander (impact site)',
      highlight: 'First Russian lunar mission since 1976',
      desc: 'Intended for the lunar South Pole, Luna 25 experienced an engine anomaly during pre-landing orbit lowering, leaving a fresh ~10 m crater imaged by LRO.',
      photo: null
    },

    // ---- USA UNCREWED & COMMERCIAL ----
    {
      id: 'surveyor1', name: 'Surveyor 1', short: 'Sv-1', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA / JPL', type: 'lander', status: 'success',
      year: 1966, date: '2 Jun 1966', site: 'Oceanus Procellarum',
      lat: -2.474, lon: -43.339,
      crew: 'Uncrewed Soft Lander',
      highlight: 'America’s FIRST soft landing • 11,237 photos',
      desc: 'Validated terminal descent radar and throttleable engines essential for Apollo while transmitting crisp photography across Oceanus Procellarum.',
      photo: null
    },
    {
      id: 'surveyor3', name: 'Surveyor 3', short: 'Sv-3', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA / JPL', type: 'lander', status: 'success',
      year: 1967, date: '20 Apr 1967', site: 'Oceanus Procellarum (Surveyor Crater)',
      lat: -3.016, lon: -23.418,
      crew: 'Uncrewed Lander (visited by Apollo 12)',
      highlight: 'First robotic trenching scoop • Visited by astronauts',
      desc: 'Tested regolith bearing strength with a robotic soil scoop. In 1969, Apollo 12 astronauts landed 163 m away and brought its camera back to Earth.',
      photo: 'assets/moon/missions/surveyor3.webp',
      photoCredit: 'NASA AS12-48-7099'
    },
    {
      id: 'surveyor7', name: 'Surveyor 7', short: 'Sv-7', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA / JPL', type: 'lander', status: 'success',
      year: 1968, date: '10 Jan 1968', site: 'Tycho Crater Ejecta Blanket',
      lat: -40.86, lon: -11.47,
      crew: 'Uncrewed Highland Lander',
      highlight: 'Landed near Tycho • 21,000+ high-res photos',
      desc: 'The sole Surveyor to explore the bright southern highlands near Tycho Crater, also detecting laser beams transmitted from Earth.',
      photo: null
    },
    {
      id: 'ranger7', name: 'Ranger 7', short: 'R-7', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA / JPL', type: 'impactor', status: 'success',
      year: 1964, date: '31 Jul 1964', site: 'Mare Cognitum',
      lat: -10.634, lon: -20.677,
      crew: 'Impactor Camera Probe',
      highlight: '4,316 close-up photos down to 1 m resolution',
      desc: 'America’s first fully successful lunar probe, streaming sharp surface imagery right up to impact on the Sea of Knowledge.',
      photo: null
    },
    {
      id: 'lcross', name: 'LCROSS', short: 'LCR', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA Ames', type: 'impactor', status: 'success',
      year: 2009, date: '9 Oct 2009', site: 'Cabeus Crater (South Pole)',
      lat: -84.675, lon: -48.725,
      crew: 'Centaur + Shepherding Spacecraft',
      highlight: 'Excavated confirmed water-ice plume at South Pole',
      desc: 'Deliberately struck the permanently shadowed floor of Cabeus Crater, ejecting a plume rich in water ice and volatile elements.',
      photo: null
    },
    {
      id: 'odysseus', name: 'IM-1 Odysseus', short: 'IM-1', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'Intuitive Machines / NASA CLPS', type: 'lander', status: 'partial',
      year: 2024, date: '22 Feb 2024', site: 'Malapert A (South Pole Region)',
      lat: -80.13, lon: 1.44,
      crew: 'Commercial Nova-C Lander',
      highlight: 'First US commercial soft landing since Apollo 17',
      desc: 'Touched down near Malapert A at a tilted angle yet stayed powered and transmitted valuable NASA payload science data for nearly a week.',
      photo: null
    },
    {
      id: 'blueghost', name: 'Blue Ghost M1', short: 'BG-1', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'Firefly Aerospace / NASA CLPS', type: 'lander', status: 'success',
      year: 2025, date: '2 Mar 2025', site: 'Mare Crisium (Mons Latreille)',
      lat: 18.56, lon: 61.81,
      crew: 'Commercial Lander',
      highlight: 'First upright nominal commercial Moon landing',
      desc: 'Landed cleanly inside Mare Crisium and operated 10 NASA science payloads across a full lunar day, capturing a solar eclipse from the lunar surface.',
      photo: null
    },
    {
      id: 'apollo8', name: 'Apollo 8 (Earthrise)', short: 'A-8', country: 'USA', flag: '🇺🇸',
      nationLabel: 'United States', agency: 'NASA', type: 'orbiter', status: 'success',
      year: 1968, date: '24 Dec 1968', site: 'Lunar Orbit (Near Pasteur Crater)',
      lat: -11.5, lon: 105.0,
      crew: 'Frank Borman, Jim Lovell, William Anders',
      highlight: 'FIRST humans to orbit the Moon & capture Earthrise',
      desc: 'First crewed mission to escape Earth’s gravity well. During orbit 4, astronaut William Anders captured the iconic Earthrise photograph.',
      photo: 'assets/moon/missions/earthrise.webp',
      photoCredit: 'NASA AS08-14-2383'
    },

    // ---- JAPAN (JAXA / ispace) ----
    {
      id: 'slim', name: 'SLIM ("Moon Sniper")', short: 'SLIM', country: 'JPN', flag: '🇯🇵',
      nationLabel: 'Japan', agency: 'JAXA', type: 'lander', status: 'success',
      year: 2024, date: '19 Jan 2024', site: 'Shioli Crater Rim',
      lat: -13.316, lon: 25.251,
      crew: 'SLIM + LEV-1 & LEV-2 (Sora-Q) mini-rovers',
      highlight: 'Pinpoint landing (~55 m) • Japan becomes 5th nation',
      desc: 'Demonstrated the highest landing precision in lunar history despite resting pitched on its nose, deploying two tiny surface rovers and surviving multiple lunar nights.',
      photo: null
    },
    {
      id: 'hakutor', name: 'Hakuto-R M1 (+ Rashid)', short: 'HK-R', country: 'JPN', flag: '🇯🇵',
      nationLabel: 'Japan / UAE', agency: 'ispace (with 🇦🇪 MBRSC)', type: 'impactor', status: 'impact',
      year: 2023, date: '25 Apr 2023', site: 'Atlas Crater',
      lat: 47.581, lon: 44.094,
      crew: 'Commercial Lander + 🇦🇪 Rashid Rover',
      highlight: 'Carried the UAE’s first lunar rover, Rashid',
      desc: 'Achieved lunar orbit and began final descent cleanly before an altitude software miscalculation above the rim of Atlas Crater resulted in a hard landing.',
      photo: null
    },
    {
      id: 'kaguya', name: 'Kaguya (SELENE)', short: 'KGY', country: 'JPN', flag: '🇯🇵',
      nationLabel: 'Japan', agency: 'JAXA', type: 'impactor', status: 'success',
      year: 2009, date: '10 Jun 2009', site: 'Gill Crater (Near South Pole)',
      lat: -65.5, lon: 80.4,
      crew: 'HD Orbiter + 2 relay subsatellites',
      highlight: 'First HDTV movies of Earth rising over the Moon',
      desc: 'Delivered global gravity and mineralogical surveys including the hidden far side before concluding with a planned impact near Gill Crater.',
      photo: null
    },

    // ---- EUROPE (ESA), ISRAEL & SOUTH KOREA ----
    {
      id: 'smart1', name: 'SMART-1', short: 'SM-1', country: 'EUR', flag: '🇪🇺',
      nationLabel: 'Europe', agency: 'ESA', type: 'impactor', status: 'success',
      year: 2006, date: '3 Sep 2006', site: 'Lacus Excellentiae',
      lat: -34.26, lon: -46.19,
      crew: 'Solar-Electric Ion Orbiter',
      highlight: 'Europe’s FIRST mission to the Moon',
      desc: 'Spiraled outward using high-efficiency xenon ion propulsion to map surface chemistry before executing a controlled impact in Lacus Excellentiae.',
      photo: null
    },
    {
      id: 'beresheet', name: 'Beresheet', short: 'BRS', country: 'ISR', flag: '🇮🇱',
      nationLabel: 'Israel', agency: 'SpaceIL / IAI', type: 'impactor', status: 'impact',
      year: 2019, date: '11 Apr 2019', site: 'Mare Serenitatis',
      lat: 32.596, lon: 19.350,
      crew: 'Private Lunar Lander Attempt',
      highlight: 'Israel becomes 7th nation to orbit the Moon',
      desc: 'A pioneering privately funded lander that successfully entered lunar orbit and transmitted selfies above the surface before a gyroscope anomaly caused impact.',
      photo: null
    },
    {
      id: 'danuri', name: 'Danuri (KPLO)', short: 'DAN', country: 'KOR', flag: '🇰🇷',
      nationLabel: 'South Korea', agency: 'KARI', type: 'orbiter', status: 'success',
      year: 2022, date: '16 Dec 2022 (Active)', site: 'Polar Lunar Orbit',
      lat: -78.0, lon: -165.0,
      crew: 'Active Orbiter + NASA ShadowCam',
      highlight: 'South Korea’s FIRST lunar orbiter • Active ShadowCam',
      desc: 'Orbits both hemispheres carrying ShadowCam — 200× more light-sensitive than LRO — imaging permanently shadowed South Pole craters for future Artemis landings.',
      photo: null
    }
  ];

  const LANDMARKS = [
    { name: 'Oceanus Procellarum', lat: 18, lon: -55 },
    { name: 'Mare Imbrium', lat: 33, lon: -16 },
    { name: 'Mare Serenitatis', lat: 28, lon: 18 },
    { name: 'Mare Tranquillitatis', lat: 8, lon: 31 },
    { name: 'Mare Crisium', lat: 17, lon: 59 },
    { name: 'Mare Fecunditatis', lat: -8, lon: 51 },
    { name: 'Mare Nubium', lat: -21, lon: -17 },
    { name: 'Mare Orientale', lat: -19, lon: -93 },
    { name: 'Mare Moscoviense', lat: 27, lon: 148 },
    { name: 'South Pole–Aitken Basin', lat: -53, lon: -168 },
    { name: 'Tycho', lat: -43.3, lon: -11.4 },
    { name: 'Copernicus', lat: 9.6, lon: -20.1 }
  ];

  const MAP_W = 2048;
  const MAP_H = 1024;
  let img2k = null;
  let img4k = null;
  let img2kLoaded = false;

  // UI refs
  let rootEl, detailBackdrop, stageEl, worldEl, mapImgEl, coordEl, resPillEl;
  let cardsGridEl, archiveMetaEl, mediaPhotoEl, mediaCanvasEl, mediaToggleEl, mediaCapEl;

  // State
  let currentMode = 'intro'; // 'intro' | 'archive' | 'map'
  let activeCountry = 'ALL';
  let activeType = 'all';
  let activeSort = 'year_desc'; // 'year_desc' | 'year_asc' | 'country'
  let searchQuery = '';
  let showLandmarks = true;
  let selectedId = null;
  let mediaView = 'photo';
  let pinMap = new Map();

  // Pan & Zoom state
  let scale = 1, minScale = 0.6, maxScale = 7.5, tx = 0, ty = 0;
  let dragging = false, dragStart = { x: 0, y: 0, tx: 0, ty: 0 };
  let activePointers = new Map(), lastPinchDist = 0;

  function lonLatToXY(lat, lon) {
    return { x: ((lon + 180) / 360) * MAP_W, y: ((90 - lat) / 180) * MAP_H };
  }

  function xyToLonLat(x, y) {
    return { lon: (x / MAP_W) * 360 - 180, lat: 90 - (y / MAP_H) * 180 };
  }

  function fmtCoord(lat, lon) {
    return `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
  }

  function getFilteredMissions() {
    const q = searchQuery.trim().toLowerCase();
    const list = MISSIONS.filter(m => {
      if (activeCountry !== 'ALL' && m.country !== activeCountry) return false;
      if (activeType !== 'all' && m.type !== activeType) return false;
      if (q) {
        const hay = `${m.name} ${m.site} ${m.agency} ${m.nationLabel} ${m.highlight} ${m.year} ${TYPE_LABELS[m.type] || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (activeSort === 'year_asc') list.sort((a, b) => a.year - b.year || a.name.localeCompare(b.name));
    else if (activeSort === 'year_desc') list.sort((a, b) => b.year - a.year || a.name.localeCompare(b.name));
    else if (activeSort === 'country') list.sort((a, b) => a.nationLabel.localeCompare(b.nationLabel) || b.year - a.year);
    return list;
  }

  function drawOrbitalCropToCanvas(canvas, m) {
    if (!canvas || !m) return;
    const srcImg = (img4k && img4k.complete && img4k.naturalWidth > 0) ? img4k : (img2kLoaded ? img2k : null);
    if (!srcImg) return;
    const cw = canvas.width, ch = canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#04070e';
    ctx.fillRect(0, 0, cw, ch);

    const iw = srcImg.naturalWidth, ih = srcImg.naturalHeight;
    const px = ((m.lon + 180) / 360) * iw;
    const py = ((90 - m.lat) / 180) * ih;
    const cropW = Math.min(iw * 0.14, 520 * (iw / 4096));
    const cropH = cropW * (ch / cw);
    const sx = Math.max(0, Math.min(iw - cropW, px - cropW / 2));
    const sy = Math.max(0, Math.min(ih - cropH, py - cropH / 2));
    ctx.drawImage(srcImg, sx, sy, cropW, cropH, 0, 0, cw, ch);

    const rx = ((px - sx) / cropW) * cw;
    const ry = ((py - sy) / cropH) * ch;
    ctx.strokeStyle = 'rgba(216, 185, 138, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(rx, ry, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx - 30, ry); ctx.lineTo(rx - 10, ry);
    ctx.moveTo(rx + 10, ry); ctx.lineTo(rx + 30, ry);
    ctx.moveTo(rx, ry - 30); ctx.lineTo(rx, ry - 10);
    ctx.moveTo(rx, ry + 10); ctx.lineTo(rx, ry + 30);
    ctx.stroke();

    ctx.fillStyle = 'rgba(4, 7, 14, 0.72)';
    ctx.fillRect(10, 10, 198, 22);
    ctx.fillStyle = '#ebd5b0';
    ctx.font = '600 11px monospace';
    ctx.fillText(`LRO • ${fmtCoord(m.lat, m.lon)}`, 17, 25);
  }

  // ---- Build DOM Once ----
  function buildDOM() {
    if (rootEl) return;

    const counts = { ALL: MISSIONS.length };
    MISSIONS.forEach(m => { counts[m.country] = (counts[m.country] || 0) + 1; });

    const countryPills = Object.entries(COUNTRIES).map(([code, info]) => `
      <button type="button" class="la-pill ${code === 'ALL' ? 'is-active' : ''}" data-country="${code}">
        <span>${info.flag}</span><span>${info.label}</span><span class="la-cnt">${counts[code] || 0}</span>
      </button>
    `).join('');

    const filterMarkup = `
      <div class="la-filterbar">
        <div class="la-pills" data-role="country-pills">${countryPills}</div>
        <div class="la-filter-right">
          <select class="la-select" data-role="type-select" aria-label="Filter by mission type">
            <option value="all">All Types</option>
            <option value="crewed">Crewed Landings (6)</option>
            <option value="rover">Landers &amp; Rovers</option>
            <option value="sample">Sample Return</option>
            <option value="lander">Soft Landers</option>
            <option value="impactor">Impactors</option>
            <option value="orbiter">Orbiters</option>
          </select>
          <select class="la-select" data-role="sort-select" aria-label="Sort missions">
            <option value="year_desc">Newest First</option>
            <option value="year_asc">Chronological (1959 →)</option>
            <option value="country">By Nation</option>
          </select>
          <input type="search" class="la-search" data-role="search-input" placeholder="Search missions…" aria-label="Search lunar missions">
        </div>
      </div>
    `;

    rootEl = document.createElement('section');
    rootEl.id = 'lunarAtlas';
    rootEl.className = 'lunar-atlas';
    rootEl.setAttribute('role', 'dialog');
    rootEl.setAttribute('aria-modal', 'true');
    rootEl.setAttribute('aria-label', 'Lunar Mission Atlas');

    rootEl.innerHTML = `
      <div class="la-stars" aria-hidden="true"></div>

      <header class="la-topbar">
        <button type="button" class="la-title-wrap" id="laBrandBtn" aria-label="Back to Moon Overview">
          <span class="la-moon-badge" aria-hidden="true"></span>
          <span>
            <span class="la-title" style="display:block;">Moon <em>Mission Atlas</em></span>
            <span class="la-sub">
              <span>${MISSIONS.length} Verified Missions</span>
              <span class="la-res-pill is-loading" id="laResPill">Loading 4K</span>
            </span>
          </span>
        </button>

        <nav class="la-mode-switch" aria-label="Moon atlas view">
          <button type="button" class="la-mode-btn is-active" data-mode="intro">Overview</button>
          <button type="button" class="la-mode-btn" data-mode="archive">Missions</button>
          <button type="button" class="la-mode-btn" data-mode="map">4K Map</button>
        </nav>

        <button type="button" class="la-close" id="laClose" aria-label="Close Moon Atlas">×</button>
      </header>

      <!-- VIEW 1: CINEMATIC FULL-MOON OPENING -->
      <div class="la-view la-intro is-active" id="laViewIntro">
        <div class="la-intro-grid">
          <div class="la-intro-globe-col">
            <div class="la-globe-stage">
              <div class="la-globe-halo" aria-hidden="true"></div>
              <div class="la-globe-ring" aria-hidden="true"></div>
              <img class="la-globe-img" id="laGlobeImg" src="assets/moon/full_moon.webp" alt="High-resolution NASA photograph of the Moon">
            </div>
            <div class="la-hemi-switch" role="group" aria-label="Switch lunar hemisphere">
              <button type="button" class="is-active" data-hemi="near">Near Side</button>
              <button type="button" data-hemi="far">Far Side (LRO)</button>
            </div>
          </div>

          <div class="la-intro-copy">
            <div class="la-intro-kicker">Lunar Archive • 1959 — 2025</div>
            <h2 class="la-intro-title">The <em>Moon</em></h2>
            <p class="la-intro-lead">
              A curated, scientifically verified archive of every landmark voyage to Earth’s satellite — from Luna 2 and Apollo 11 to Chandrayaan-3 at the South Pole and Chang’e 6 on the hidden far side.
            </p>
            <div class="la-intro-metrics">
              <div class="la-metric"><strong>37</strong><span>Lunar Missions</span></div>
              <div class="la-metric"><strong>6</strong><span>Crewed Landings</span></div>
              <div class="la-metric"><strong>8</strong><span>Nations &amp; Agencies</span></div>
            </div>
            <div class="la-intro-actions">
              <button type="button" class="la-btn-primary" id="laExploreBtn">Explore Missions <span aria-hidden="true">→</span></button>
              <button type="button" class="la-btn-ghost" id="laOpenMapBtn">Open 4K Surface Map</button>
            </div>
            <div class="la-nations-strip" aria-label="Participating nations">
              🇺🇸 🇷🇺 🇨🇳 🇮🇳 🇯🇵 🇪🇺 🇮🇱 🇰🇷
              <small>Verified agency &amp; NASA imagery</small>
            </div>
          </div>
        </div>
      </div>

      <!-- VIEW 2: MISSION CARDS ARCHIVE -->
      <div class="la-view" id="laViewArchive">
        ${filterMarkup}
        <div class="la-archive-scroll">
          <div class="la-archive-meta" id="laArchiveMeta">Showing 37 of 37 missions</div>
          <div class="la-cards-grid" id="laCardsGrid"></div>
          <div class="la-empty-state" id="laEmptyState" hidden>No missions match your current filters.</div>
        </div>
      </div>

      <!-- VIEW 3: INTERACTIVE 4K GLOBAL SURFACE MAP -->
      <div class="la-view" id="laViewMap">
        <div class="la-filterbar">
          <div class="la-pills" data-role="map-country-pills">${countryPills}</div>
          <div class="la-filter-right">
            <button type="button" class="la-pill" id="laMapNear">Near Side</button>
            <button type="button" class="la-pill" id="laMapFar">Far Side</button>
            <button type="button" class="la-pill" id="laMapSouth">South Pole</button>
            <button type="button" class="la-pill is-active" id="laMapLabels">Labels</button>
          </div>
        </div>
        <div class="la-stage" id="laStage">
          <div class="la-map-world" id="laWorld">
            <img class="la-map-img" id="laMapImg" alt="NASA LRO global lunar surface mosaic" draggable="false">
            <div class="la-grid-overlay"></div>
            <div class="la-hemi-line" style="left:25%;"></div>
            <div class="la-hemi-line" style="left:75%;"></div>
            <div class="la-hemi-label" style="left:12.5%;">Far Side (West)</div>
            <div class="la-hemi-label" style="left:50%;">Near Side</div>
            <div class="la-hemi-label" style="left:87.5%;">Far Side (East)</div>
            <div id="laLandmarks"></div>
            <div id="laPins"></div>
          </div>

          <div class="la-controls">
            <div class="la-zoom-group">
              <button type="button" class="la-zoom-btn" id="laZoomOut" aria-label="Zoom out">−</button>
              <button type="button" class="la-zoom-btn" id="laZoomFit" aria-label="Fit full Moon" style="font-size:0.7rem;width:44px;">FIT</button>
              <button type="button" class="la-zoom-btn" id="laZoomIn" aria-label="Zoom in">+</button>
            </div>
            <div class="la-coord-pill" id="laCoord">0.00°N, 0.00°E</div>
          </div>
        </div>
      </div>
    `;

    // Separate unified detail drawer backdrop so it slides cleanly over any mode!
    detailBackdrop = document.createElement('div');
    detailBackdrop.className = 'la-detail-backdrop';
    detailBackdrop.id = 'laDetailBackdrop';
    detailBackdrop.setAttribute('role', 'dialog');
    detailBackdrop.setAttribute('aria-modal', 'true');
    detailBackdrop.setAttribute('aria-label', 'Mission details');
    detailBackdrop.innerHTML = `
      <aside class="la-inspector">
        <div class="la-ins-media">
          <img id="laInsPhoto" alt="" draggable="false">
          <canvas id="laInsCanvas" width="640" height="400"></canvas>
          <button type="button" class="la-ins-media-close" id="laInsClose" aria-label="Close mission details">×</button>
          <div class="la-ins-media-toggle" id="laMediaToggle">
            <button type="button" data-view="photo" class="is-active">Archival Photo</button>
            <button type="button" data-view="orbital">LRO Orbital</button>
          </div>
          <div class="la-ins-caption" id="laInsCaption"></div>
        </div>
        <div class="la-ins-body" id="laInsBody"></div>
        <div class="la-ins-foot">
          <button type="button" class="la-nav-btn" id="laPrevMission">← Prev</button>
          <button type="button" class="la-nav-btn is-accent" id="laJumpMap">View on Map</button>
          <button type="button" class="la-nav-btn" id="laNextMission">Next →</button>
        </div>
      </aside>
    `;

    document.body.appendChild(rootEl);
    document.body.appendChild(detailBackdrop);

    stageEl = rootEl.querySelector('#laStage');
    worldEl = rootEl.querySelector('#laWorld');
    mapImgEl = rootEl.querySelector('#laMapImg');
    coordEl = rootEl.querySelector('#laCoord');
    resPillEl = rootEl.querySelector('#laResPill');
    cardsGridEl = rootEl.querySelector('#laCardsGrid');
    archiveMetaEl = rootEl.querySelector('#laArchiveMeta');
    mediaPhotoEl = detailBackdrop.querySelector('#laInsPhoto');
    mediaCanvasEl = detailBackdrop.querySelector('#laInsCanvas');
    mediaToggleEl = detailBackdrop.querySelector('#laMediaToggle');
    mediaCapEl = detailBackdrop.querySelector('#laInsCaption');

    // Render Landmarks
    const lmBox = rootEl.querySelector('#laLandmarks');
    LANDMARKS.forEach(lm => {
      const p = lonLatToXY(lm.lat, lm.lon);
      const el = document.createElement('div');
      el.className = 'la-landmark';
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y}px`;
      el.textContent = lm.name;
      lmBox.appendChild(el);
    });

    // Render clean minimal Map Pins
    const pinsBox = rootEl.querySelector('#laPins');
    MISSIONS.forEach(m => {
      const p = lonLatToXY(m.lat, m.lon);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'la-pin' + (m.type === 'crewed' ? ' is-crewed' : '') + (m.country === 'IND' ? ' is-india' : '');
      btn.style.left = `${p.x}px`;
      btn.style.top = `${p.y}px`;
      btn.setAttribute('aria-label', `${m.name} (${m.nationLabel})`);
      btn.title = `${m.flag} ${m.name} • ${m.site}`;
      btn.innerHTML = `<span class="la-pin-flag">${m.flag}</span><span class="la-pin-label">${m.short}</span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectMission(m.id, true);
      });
      pinsBox.appendChild(btn);
      pinMap.set(m.id, { btn, mission: m });
    });

    // Progressive 2K → 4K NASA LRO mosaic load
    img2k = new Image();
    img2k.onload = () => {
      img2kLoaded = true;
      if (!img4k || !img4k.complete) mapImgEl.src = img2k.src;
      resPillEl.textContent = '2K • Loading 4K';
      refreshVisibleCanvases();
    };
    img2k.src = 'assets/moon/moon_2k.webp';

    img4k = new Image();
    img4k.onload = () => {
      mapImgEl.src = img4k.src;
      resPillEl.textContent = '4K LRO SHARP';
      resPillEl.classList.remove('is-loading');
      refreshVisibleCanvases();
    };
    img4k.src = 'assets/moon/moon_4k.webp';

    renderArchiveCards();
    bindEvents();
  }

  function refreshVisibleCanvases() {
    cardsGridEl.querySelectorAll('canvas[data-mid]').forEach(cv => {
      const m = MISSIONS.find(x => x.id === cv.dataset.mid);
      if (m) drawOrbitalCropToCanvas(cv, m);
    });
    if (selectedId) {
      const m = MISSIONS.find(x => x.id === selectedId);
      if (m) drawOrbitalCropToCanvas(mediaCanvasEl, m);
    }
  }

  function setMode(mode) {
    currentMode = mode;
    rootEl.querySelectorAll('.la-mode-btn').forEach(b => b.classList.toggle('is-active', b.dataset.mode === mode));
    rootEl.querySelector('#laViewIntro').classList.toggle('is-active', mode === 'intro');
    rootEl.querySelector('#laViewArchive').classList.toggle('is-active', mode === 'archive');
    rootEl.querySelector('#laViewMap').classList.toggle('is-active', mode === 'map');

    if (mode === 'map') {
      requestAnimationFrame(() => {
        if (selectedId) {
          const m = MISSIONS.find(x => x.id === selectedId);
          if (m) focusLonLat(m.lat, m.lon, m.lat < -65 ? 2.4 : 2.9, false);
        } else {
          focusLonLat(4, 14, window.innerWidth < 720 ? 0.85 : 1.15, false);
        }
      });
    } else if (mode === 'archive') {
      renderArchiveCards();
    }
  }

  function renderArchiveCards() {
    if (!cardsGridEl) return;
    const list = getFilteredMissions();
    archiveMetaEl.textContent = `Showing ${list.length} of ${MISSIONS.length} verified missions`;
    rootEl.querySelector('#laEmptyState').hidden = list.length > 0;

    cardsGridEl.innerHTML = list.map(m => {
      const mediaHtml = m.photo
        ? `<img src="${m.photo}" alt="${m.name} archival photograph" loading="lazy">`
        : `<canvas width="480" height="300" data-mid="${m.id}" aria-label="NASA LRO orbital view of ${m.site}"></canvas>`;
      const imgTag = m.photo ? 'Archival Photo' : 'LRO Orbital';
      const statusCls = m.status === 'success' ? '' : (m.status === 'partial' ? 'is-partial' : 'is-impact');
      const statusTxt = m.status === 'success' ? 'Success' : (m.status === 'partial' ? 'Partial' : 'Impact');
      return `
        <button type="button" class="la-card" data-open="${m.id}">
          <div class="la-card-thumb">
            ${mediaHtml}
            <span class="la-card-img-tag">${imgTag}</span>
            <span class="la-card-year">${m.year}</span>
          </div>
          <div class="la-card-body">
            <div class="la-card-meta">
              <span class="la-card-country"><span>${m.flag}</span><span>${m.agency}</span></span>
              <span>${TYPE_LABELS[m.type] || m.type}</span>
            </div>
            <div class="la-card-title">${m.name}</div>
            <div class="la-card-site">${m.site}</div>
            <div class="la-card-foot">
              <span class="la-status-dot ${statusCls}">${statusTxt}</span>
              <span style="font-size:0.74rem;color:#d8b98a;font-weight:600;">Inspect →</span>
            </div>
          </div>
        </button>
      `;
    }).join('');

    cardsGridEl.querySelectorAll('.la-card').forEach(btn => {
      btn.addEventListener('click', () => selectMission(btn.dataset.open, false));
    });

    // Paint live LRO orbital crops for cards without surface photos
    cardsGridEl.querySelectorAll('canvas[data-mid]').forEach(cv => {
      const m = MISSIONS.find(x => x.id === cv.dataset.mid);
      if (m) drawOrbitalCropToCanvas(cv, m);
    });

    // Graceful fallback if an archival image fails to load (offline/network glitch)
    cardsGridEl.querySelectorAll('.la-card-thumb img').forEach(img => {
      img.addEventListener('error', () => {
        const card = img.closest('.la-card');
        const m = card && MISSIONS.find(x => x.id === card.dataset.open);
        if (!m) return;
        const cv = document.createElement('canvas');
        cv.width = 480; cv.height = 300;
        cv.dataset.mid = m.id;
        cv.setAttribute('aria-label', `NASA LRO orbital view of ${m.site}`);
        img.replaceWith(cv);
        const tag = card.querySelector('.la-card-img-tag');
        if (tag) tag.textContent = 'LRO Orbital';
        drawOrbitalCropToCanvas(cv, m);
      }, { once: true });
    });
  }

  function applyFilters() {
    rootEl.querySelectorAll('[data-country]').forEach(b => b.classList.toggle('is-active', b.dataset.country === activeCountry));
    const q = searchQuery.trim().toLowerCase();
    pinMap.forEach(({ btn, mission: m }) => {
      const okC = activeCountry === 'ALL' || m.country === activeCountry;
      const okT = activeType === 'all' || m.type === activeType;
      const okQ = !q || `${m.name} ${m.site} ${m.agency} ${m.nationLabel} ${m.highlight} ${m.year}`.toLowerCase().includes(q);
      btn.classList.toggle('is-filtered-out', !(okC && okT && okQ));
    });
    renderArchiveCards();
  }

  // ---- Map Transform Helpers ----
  function clampTransform() {
    const sw = stageEl.clientWidth || window.innerWidth;
    const sh = stageEl.clientHeight || window.innerHeight;
    minScale = Math.min(sw / MAP_W, sh / MAP_H) * 0.96;
    scale = Math.max(minScale, Math.min(maxScale, scale));
    const ww = MAP_W * scale, hh = MAP_H * scale;
    tx = ww <= sw ? (sw - ww) / 2 : Math.min(0, Math.max(sw - ww, tx));
    ty = hh <= sh ? (sh - hh) / 2 : Math.min(0, Math.max(sh - hh, ty));
  }

  function applyTransform(animate = false) {
    clampTransform();
    worldEl.style.transition = animate ? 'transform 0.52s cubic-bezier(0.16, 1, 0.3, 1)' : 'none';
    worldEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
    const inv = Math.max(0.45, Math.min(1.25, 1 / Math.pow(scale, 0.52)));
    worldEl.style.setProperty('--inv-scale', inv.toFixed(3));
    worldEl.classList.toggle('is-zoomed', scale >= 1.75);
  }

  function zoomAt(factor, cx, cy) {
    const prev = scale;
    const next = Math.max(minScale, Math.min(maxScale, scale * factor));
    const wx = (cx - tx) / prev, wy = (cy - ty) / prev;
    scale = next;
    tx = cx - wx * scale;
    ty = cy - wy * scale;
    applyTransform(false);
  }

  function focusLonLat(lat, lon, targetScale = 2.6, animate = true) {
    const sw = stageEl.clientWidth || window.innerWidth;
    const sh = stageEl.clientHeight || window.innerHeight;
    const p = lonLatToXY(lat, lon);
    scale = Math.max(minScale, Math.min(maxScale, targetScale));
    tx = sw / 2 - p.x * scale;
    ty = sh / 2 - p.y * scale;
    applyTransform(animate);
  }

  function fitFull() {
    const sw = stageEl.clientWidth || window.innerWidth;
    const sh = stageEl.clientHeight || window.innerHeight;
    scale = Math.min(sw / MAP_W, sh / MAP_H) * 0.96;
    tx = (sw - MAP_W * scale) / 2;
    ty = (sh - MAP_H * scale) / 2;
    applyTransform(true);
  }

  function syncMediaView(m) {
    if (m.photo && mediaView === 'photo') {
      mediaPhotoEl.onerror = () => {
        mediaPhotoEl.style.display = 'none';
        mediaCanvasEl.style.display = 'block';
        drawOrbitalCropToCanvas(mediaCanvasEl, m);
        mediaCapEl.textContent = 'NASA LRO Orbital Imagery (fallback)';
      };
      mediaPhotoEl.src = m.photo;
      mediaPhotoEl.alt = `${m.name} archival photograph`;
      mediaPhotoEl.style.display = 'block';
      mediaCanvasEl.style.display = 'none';
      mediaCapEl.textContent = m.photoCredit || 'NASA Archive';
    } else {
      mediaPhotoEl.onerror = null;
      mediaPhotoEl.style.display = 'none';
      mediaCanvasEl.style.display = 'block';
      drawOrbitalCropToCanvas(mediaCanvasEl, m);
      mediaCapEl.textContent = 'NASA LRO Orbital Imagery';
    }
    mediaToggleEl.style.display = m.photo ? 'inline-flex' : 'none';
    mediaToggleEl.querySelectorAll('button').forEach(b => b.classList.toggle('is-active', b.dataset.view === mediaView));
  }

  function selectMission(id, alsoZoomMap = false) {
    const m = MISSIONS.find(x => x.id === id);
    if (!m) return;
    selectedId = m.id;
    pinMap.forEach(({ btn }, key) => btn.classList.toggle('is-selected', key === m.id));

    mediaView = m.photo ? 'photo' : 'orbital';
    const statusCls = m.status === 'success' ? 'is-success' : (m.status === 'partial' ? 'is-partial' : 'is-impact');
    const statusLbl = m.status === 'success' ? 'Success' : (m.status === 'partial' ? 'Partial Success' : 'Impact / Crash');

    detailBackdrop.querySelector('#laInsBody').innerHTML = `
      <div class="la-ins-country"><span class="la-big-flag">${m.flag}</span><span>${m.nationLabel} • ${m.agency}</span></div>
      <div class="la-ins-name">${m.name}</div>
      <div class="la-ins-badges">
        <span class="la-badge ${m.type === 'crewed' ? 'is-crewed' : ''}">${TYPE_LABELS[m.type] || m.type}</span>
        <span class="la-badge ${statusCls}">${statusLbl}</span>
      </div>
      <div class="la-ins-grid">
        <div class="la-stat"><small>Date</small><strong>${m.date}</strong></div>
        <div class="la-stat"><small>Coordinates</small><strong>${fmtCoord(m.lat, m.lon)}</strong></div>
        <div class="la-stat" style="grid-column:1 / -1;"><small>Verified Lunar Location</small><strong>${m.site}</strong></div>
      </div>
      <div class="la-ins-highlight">
        <strong>${m.type === 'crewed' ? 'Crew:' : 'Spacecraft:'}</strong> ${m.crew}<br>
        <strong>Key Achievement:</strong> ${m.highlight}
      </div>
      <p class="la-ins-desc">${m.desc}</p>
    `;

    syncMediaView(m);
    detailBackdrop.classList.add('is-open');
    if (alsoZoomMap && currentMode === 'map') {
      focusLonLat(m.lat, m.lon, m.lat < -65 ? 2.6 : 3.1, true);
    }
  }

  function closeDetail() {
    if (detailBackdrop) detailBackdrop.classList.remove('is-open');
    pinMap.forEach(({ btn }) => btn.classList.remove('is-selected'));
  }

  function stepMission(delta) {
    const list = getFilteredMissions();
    if (!list.length) return;
    const idx = list.findIndex(m => m.id === selectedId);
    const next = list[(idx + delta + list.length) % list.length];
    selectMission(next.id, currentMode === 'map');
  }

  // ---- Events ----
  function bindEvents() {
    rootEl.querySelector('#laClose').addEventListener('click', close);
    rootEl.querySelector('#laBrandBtn').addEventListener('click', () => setMode('intro'));
    rootEl.querySelector('#laExploreBtn').addEventListener('click', () => setMode('archive'));
    rootEl.querySelector('#laOpenMapBtn').addEventListener('click', () => setMode('map'));

    rootEl.querySelectorAll('.la-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode));
    });

    // Prevent wheel events on non-scrollable atlas surfaces from scrolling background page
    rootEl.addEventListener('wheel', (e) => {
      if (e.target.closest('.la-archive-scroll, .la-ins-body, .la-map-stage, .la-intro')) return;
      e.preventDefault();
    }, { passive: false });

    // Intro Near / Far side globe switch (preload before swapping to avoid blank globe flash)
    const globeImg = rootEl.querySelector('#laGlobeImg');
    rootEl.querySelectorAll('[data-hemi]').forEach(btn => {
      btn.addEventListener('click', () => {
        const isFar = btn.dataset.hemi === 'far';
        const nextSrc = isFar ? 'assets/moon/lro_moon.webp' : 'assets/moon/full_moon.webp';
        const nextAlt = isFar ? 'NASA LRO view of the Moon Far Side' : 'NASA Galileo view of the Moon Near Side';
        rootEl.querySelectorAll('[data-hemi]').forEach(b => b.classList.toggle('is-active', b === btn));
        globeImg.style.opacity = '0.35';
        const loader = new Image();
        loader.onload = () => {
          globeImg.src = nextSrc;
          globeImg.alt = nextAlt;
          globeImg.style.opacity = '1';
        };
        loader.onerror = () => {
          globeImg.style.opacity = '1';
        };
        loader.src = nextSrc;
      });
    });

    // Country pills (synced across Archive & Map bars!)
    rootEl.querySelectorAll('[data-country]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCountry = btn.dataset.country;
        applyFilters();
      });
    });

    const typeSel = rootEl.querySelector('[data-role="type-select"]');
    const sortSel = rootEl.querySelector('[data-role="sort-select"]');
    const searchEl = rootEl.querySelector('[data-role="search-input"]');
    if (typeSel) typeSel.addEventListener('change', () => { activeType = typeSel.value; applyFilters(); });
    if (sortSel) sortSel.addEventListener('change', () => { activeSort = sortSel.value; renderArchiveCards(); });
    if (searchEl) searchEl.addEventListener('input', () => { searchQuery = searchEl.value; applyFilters(); });

    // Map quick views
    rootEl.querySelector('#laMapNear').addEventListener('click', () => focusLonLat(5, 0, 1.5, true));
    rootEl.querySelector('#laMapFar').addEventListener('click', () => focusLonLat(-20, -165, 1.45, true));
    rootEl.querySelector('#laMapSouth').addEventListener('click', () => focusLonLat(-72, 22, 2.5, true));
    rootEl.querySelector('#laMapLabels').addEventListener('click', (e) => {
      showLandmarks = !showLandmarks;
      e.currentTarget.classList.toggle('is-active', showLandmarks);
      worldEl.classList.toggle('la-landmarks-hidden', !showLandmarks);
    });

    rootEl.querySelector('#laZoomIn').addEventListener('click', () => zoomAt(1.38, stageEl.clientWidth / 2, stageEl.clientHeight / 2));
    rootEl.querySelector('#laZoomOut').addEventListener('click', () => zoomAt(0.72, stageEl.clientWidth / 2, stageEl.clientHeight / 2));
    rootEl.querySelector('#laZoomFit').addEventListener('click', fitFull);

    // Detail drawer actions
    detailBackdrop.addEventListener('click', (e) => { if (e.target === detailBackdrop) closeDetail(); });
    detailBackdrop.querySelector('#laInsClose').addEventListener('click', closeDetail);
    detailBackdrop.querySelector('#laPrevMission').addEventListener('click', () => stepMission(-1));
    detailBackdrop.querySelector('#laNextMission').addEventListener('click', () => stepMission(1));
    detailBackdrop.querySelector('#laJumpMap').addEventListener('click', () => {
      const id = selectedId;
      closeDetail();
      setMode('map');
      if (id) setTimeout(() => {
        const m = MISSIONS.find(x => x.id === id);
        if (m) {
          focusLonLat(m.lat, m.lon, m.lat < -65 ? 2.6 : 3.2, true);
          pinMap.get(id)?.btn.classList.add('is-selected');
        }
      }, 60);
    });

    mediaToggleEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        mediaView = btn.dataset.view;
        if (selectedId) syncMediaView(MISSIONS.find(x => x.id === selectedId));
      });
    });

    // Wheel & Pinch/Pan
    stageEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = stageEl.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.18 : 0.85, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    stageEl.addEventListener('dblclick', (e) => {
      const rect = stageEl.getBoundingClientRect();
      zoomAt(1.8, e.clientX - rect.left, e.clientY - rect.top);
    });

    stageEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.la-pin') || e.target.closest('.la-controls')) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stageEl.setPointerCapture?.(e.pointerId);
      if (activePointers.size === 1) {
        dragging = true;
        stageEl.classList.add('is-dragging');
        dragStart = { x: e.clientX, y: e.clientY, tx, ty };
      } else if (activePointers.size === 2) {
        dragging = false;
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    });

    stageEl.addEventListener('pointermove', (e) => {
      const rect = stageEl.getBoundingClientRect();
      const wx = (e.clientX - rect.left - tx) / scale;
      const wy = (e.clientY - rect.top - ty) / scale;
      if (wx >= 0 && wx <= MAP_W && wy >= 0 && wy <= MAP_H) {
        const ll = xyToLonLat(wx, wy);
        coordEl.textContent = fmtCoord(ll.lat, ll.lon);
      }
      if (activePointers.has(e.pointerId)) activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastPinchDist > 10) {
          zoomAt(d / lastPinchDist, (pts[0].x + pts[1].x) / 2 - rect.left, (pts[0].y + pts[1].y) / 2 - rect.top);
        }
        lastPinchDist = d;
      } else if (dragging) {
        tx = dragStart.tx + (e.clientX - dragStart.x);
        ty = dragStart.ty + (e.clientY - dragStart.y);
        applyTransform(false);
      }
    });

    const endPtr = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;
      if (activePointers.size === 0) { dragging = false; stageEl.classList.remove('is-dragging'); }
    };
    stageEl.addEventListener('pointerup', endPtr);
    stageEl.addEventListener('pointercancel', endPtr);

    window.addEventListener('keydown', (e) => {
      if (!rootEl.classList.contains('is-open') || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.key === 'Escape') {
        if (detailBackdrop.classList.contains('is-open')) closeDetail();
        else close();
      }
      if (detailBackdrop.classList.contains('is-open')) {
        if (e.key === 'ArrowRight') stepMission(1);
        if (e.key === 'ArrowLeft') stepMission(-1);
      } else if (currentMode === 'map') {
        if (e.key === '+' || e.key === '=') zoomAt(1.3, stageEl.clientWidth / 2, stageEl.clientHeight / 2);
        if (e.key === '-') zoomAt(0.76, stageEl.clientWidth / 2, stageEl.clientHeight / 2);
      }
    });

    window.addEventListener('resize', () => {
      if (rootEl.classList.contains('is-open') && currentMode === 'map') applyTransform(false);
    });
  }

  let savedScrollY = 0;

  function open(opts = {}) {
    buildDOM();
    if (!rootEl.classList.contains('is-open')) {
      savedScrollY = window.scrollY || window.pageYOffset || 0;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${savedScrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
    }
    rootEl.classList.add('is-open');
    document.body.classList.add('lunar-atlas-open');
    const toastEl = document.getElementById('toast');
    if (toastEl) toastEl.classList.remove('is-visible');

    const startMode = (typeof opts === 'object' && opts.mode) ? opts.mode : 'intro';
    const focusId = typeof opts === 'string' ? opts : (opts && opts.missionId);
    setMode(focusId ? 'map' : startMode);
    if (focusId) setTimeout(() => selectMission(focusId, true), 80);
  }

  function close() {
    closeDetail();
    if (!rootEl) return;
    const wasOpen = rootEl.classList.contains('is-open');
    rootEl.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    document.body.classList.remove('lunar-atlas-open');
    if (wasOpen) {
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    }
  }

  window.LunarAtlas = { open, close, setMode, selectMission, missions: MISSIONS };

  if (location.hash === '#moon-atlas' || location.hash === '#moon') {
    window.addEventListener('DOMContentLoaded', () => setTimeout(() => open(), 220));
  }
})();
