/* ==========================================================================
   Kunal — Interactive 4K Lunar Mission Atlas (moon-atlas.js)
   REAL NASA LRO Equirectangular Projection: x% = (lon+180)/360*100, y% = (90-lat)/180*100
   Covers 35 landmark missions across 9 countries/agencies with real surface
   photos (Apollo 11–17, Surveyor 3, Earthrise) + live 4K LRO orbital crops!
   ========================================================================== */

(() => {
  'use strict';

  const COUNTRIES = {
    ALL:  { label: 'All',          flag: '🌍' },
    USA:  { label: 'USA',          flag: '🇺🇸' },
    IND:  { label: 'India',        flag: '🇮🇳' },
    CHN:  { label: 'China',        flag: '🇨🇳' },
    USR:  { label: 'USSR/Russia',  flag: '🇷🇺' },
    JPN:  { label: 'Japan',        flag: '🇯🇵' },
    EUR:  { label: 'ESA',          flag: '🇪🇺' },
    ISR:  { label: 'Israel',       flag: '🇮🇱' },
    KOR:  { label: 'S. Korea',     flag: '🇰🇷' }
  };

  // Real selenographic coordinates (degrees, East positive, North positive)
  const MISSIONS = [
    // ---- CREWED HUMAN LANDINGS (ALL 6 APOLLO MISSIONS) ----
    {
      id: 'apollo11', name: 'Apollo 11', short: 'A-11', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'crewed', status: 'success',
      date: '20 Jul 1969', site: 'Mare Tranquillitatis (Sea of Tranquility)',
      lat: 0.674, lon: 23.473,
      crew: 'Neil Armstrong, Buzz Aldrin, Michael Collins (orbit)',
      highlight: 'First humans to walk on the Moon • 21.55 kg lunar samples',
      desc: 'Historic first crewed lunar landing. Neil Armstrong and Buzz Aldrin spent over 21 hours on the Sea of Tranquility, collecting rocks and deploying seismometers and a laser retroreflector still used today.',
      photo: 'assets/moon/missions/apollo11.webp',
      photoCredit: 'NASA AS11-40-5875'
    },
    {
      id: 'apollo12', name: 'Apollo 12', short: 'A-12', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'crewed', status: 'success',
      date: '19 Nov 1969', site: 'Oceanus Procellarum (Ocean of Storms)',
      lat: -3.012, lon: -23.422,
      crew: 'Pete Conrad, Alan Bean, Richard Gordon (orbit)',
      highlight: 'Pinpoint landing 163 m from Surveyor 3 • 34.3 kg samples',
      desc: 'Demonstrated precision lunar navigation by landing right beside the rim of Surveyor Crater, allowing astronauts to walk over and inspect parts from the uncrewed Surveyor 3 lander.',
      photo: 'assets/moon/missions/apollo12.webp',
      photoCredit: 'NASA AS12-48-7134'
    },
    {
      id: 'apollo14', name: 'Apollo 14', short: 'A-14', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'crewed', status: 'success',
      date: '5 Feb 1971', site: 'Fra Mauro Highlands',
      lat: -3.645, lon: -17.471,
      crew: 'Alan Shepard, Edgar Mitchell, Stuart Roosa (orbit)',
      highlight: 'Reached Cone Crater rim • 42.3 kg samples • Famous golf shot',
      desc: 'First landing in the rugged lunar highlands, retrieving ancient ejecta material from the massive Imbrium basin impact and setting new EVA distance records.',
      photo: 'assets/moon/missions/apollo14.webp',
      photoCredit: 'NASA AS14-66-09232'
    },
    {
      id: 'apollo15', name: 'Apollo 15', short: 'A-15', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'crewed', status: 'success',
      date: '30 Jul 1971', site: 'Hadley–Apennine',
      lat: 26.132, lon: 3.634,
      crew: 'David Scott, James Irwin, Alfred Worden (orbit)',
      highlight: 'First Lunar Roving Vehicle • 77 kg samples • Genesis Rock',
      desc: 'First "J-mission" featuring the electric Lunar Rover driven 27.9 km along the soaring Apennine Mountains and winding Hadley Rille canyon.',
      photo: 'assets/moon/missions/apollo15.webp',
      photoCredit: 'NASA AS15-88-11866'
    },
    {
      id: 'apollo16', name: 'Apollo 16', short: 'A-16', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'crewed', status: 'success',
      date: '21 Apr 1972', site: 'Descartes Highlands',
      lat: -8.973, lon: 15.500,
      crew: 'John Young, Charles Duke, Ken Mattingly (orbit)',
      highlight: 'First landing in central highlands • 95.7 kg samples',
      desc: 'Explored bright highland terrain and drove over 26 km, proving highland formations were forged by ancient asteroid impacts rather than volcanic flows.',
      photo: 'assets/moon/missions/apollo16.webp',
      photoCredit: 'NASA AS16-113-18339'
    },
    {
      id: 'apollo17', name: 'Apollo 17', short: 'A-17', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'crewed', status: 'success',
      date: '11 Dec 1972', site: 'Taurus–Littrow Valley',
      lat: 20.191, lon: 30.772,
      crew: 'Eugene Cernan, Harrison Schmitt (geologist), Ronald Evans',
      highlight: 'Last crewed Moon landing • 110.5 kg samples • Orange soil',
      desc: 'Longest and final Apollo surface expedition. Geologist Harrison Schmitt discovered volcanic orange glass beads and the crew drove 35.9 km in the Lunar Rover.',
      photo: 'assets/moon/missions/apollo17.webp',
      photoCredit: 'NASA AS17-134-20384'
    },

    // ---- INDIA (ISRO) ----
    {
      id: 'chandrayaan3', name: 'Chandrayaan-3', short: 'CY-3', country: 'IND', flag: '🇮🇳',
      agency: 'ISRO', type: 'rover', status: 'success',
      date: '23 Aug 2023', site: 'Statio Shiv Shakti (Near South Pole)',
      lat: -69.373, lon: 32.319,
      crew: 'Vikram Lander + Pragyan Rover',
      highlight: 'World\'s FIRST soft landing near the Lunar South Pole!',
      desc: 'India became the 4th country to soft-land on the Moon and the very first to land near the South Pole. Pragyan rover traversed over 100 m and confirmed sulfur, calcium, iron & oxygen in the soil, while Vikram performed a surprise hop test.',
      photo: null
    },
    {
      id: 'chandrayaan2', name: 'Chandrayaan-2 (Vikram)', short: 'CY-2', country: 'IND', flag: '🇮🇳',
      agency: 'ISRO', type: 'impactor', status: 'partial',
      date: '6 Sep 2019', site: 'Manzinus–Simpelius Region',
      lat: -70.881, lon: 22.784,
      crew: 'Vikram Lander (hard landing) • Orbiter STILL ACTIVE',
      highlight: 'Highest-resolution active lunar orbiter camera (OHRC)',
      desc: 'While Vikram lander experienced a hard landing just 2.1 km above the surface, the Chandrayaan-2 Orbiter continues mapping the entire Moon in ultra-sharp detail and helped guide Chandrayaan-3 safely.',
      photo: null
    },
    {
      id: 'chandrayaan1', name: 'Chandrayaan-1 (MIP)', short: 'CY-1', country: 'IND', flag: '🇮🇳',
      agency: 'ISRO', type: 'impactor', status: 'success',
      date: '14 Nov 2008', site: 'Shackleton Crater (Jawahar Point)',
      lat: -89.76, lon: -120.0,
      crew: 'Moon Impact Probe (MIP) + Orbiter',
      highlight: 'CONFIRMED WATER MOLECULES on the Moon!',
      desc: 'India\'s pioneering first lunar mission placed the Indian flag on the Moon near Shackleton Crater via MIP and made the groundbreaking discovery of hydroxyl and water ice molecules across the lunar surface.',
      photo: null
    },

    // ---- CHINA (CNSA) ----
    {
      id: 'change6', name: "Chang'e 6", short: 'CE-6', country: 'CHN', flag: '🇨🇳',
      agency: 'CNSA', type: 'sample', status: 'success',
      date: '1 Jun 2024', site: 'Apollo Basin (Far Side)',
      lat: -41.638, lon: -153.985,
      crew: 'Lander + Ascender + Mini Rover',
      highlight: 'World\'s FIRST sample return from the Moon\'s Far Side (1,935 g)',
      desc: 'Landed inside the ancient Apollo crater within the South Pole–Aitken Basin on the hidden far side and successfully returned nearly 2 kg of deep-crust soil samples to Earth.',
      photo: null
    },
    {
      id: 'change5', name: "Chang'e 5", short: 'CE-5', country: 'CHN', flag: '🇨🇳',
      agency: 'CNSA', type: 'sample', status: 'success',
      date: '1 Dec 2020', site: 'Mons Rümker (Oceanus Procellarum)',
      lat: 43.058, lon: -51.916,
      crew: 'Lander + Ascender',
      highlight: 'First lunar samples since 1976 • 1,731 g young basalt',
      desc: 'Returned the youngest known lunar volcanic rocks (~2 billion years old), extending our understanding of how long the Moon remained volcanically active.',
      photo: null
    },
    {
      id: 'change4', name: "Chang'e 4", short: 'CE-4', country: 'CHN', flag: '🇨🇳',
      agency: 'CNSA', type: 'rover', status: 'success',
      date: '3 Jan 2019', site: 'Von Kármán Crater (Far Side)',
      lat: -45.456, lon: 177.589,
      crew: 'Lander + Yutu-2 Rover (Queqiao Relay)',
      highlight: 'World\'s FIRST soft landing on the Far Side of the Moon!',
      desc: 'Made history by landing inside Von Kármán Crater on the far side using the Queqiao relay satellite. Yutu-2 rover explored over 1.5 km across the ancient South Pole–Aitken Basin.',
      photo: null
    },
    {
      id: 'change3', name: "Chang'e 3", short: 'CE-3', country: 'CHN', flag: '🇨🇳',
      agency: 'CNSA', type: 'rover', status: 'success',
      date: '14 Dec 2013', site: 'Mare Imbrium (Statio Tianhe)',
      lat: 44.121, lon: -19.512,
      crew: 'Lander + Yutu Rover',
      highlight: 'First soft landing since Luna 24 (1976)',
      desc: 'China\'s first soft lunar landing, deploying the Yutu ("Jade Rabbit") rover and an ultraviolet telescope that operated for years on the Sea of Rains.',
      photo: null
    },
    {
      id: 'change1', name: "Chang'e 1", short: 'CE-1', country: 'CHN', flag: '🇨🇳',
      agency: 'CNSA', type: 'impactor', status: 'success',
      date: '1 Mar 2009', site: 'Mare Fecunditatis',
      lat: -1.5, lon: 52.36,
      crew: 'Orbiter (controlled impact)',
      highlight: 'China\'s first lunar orbiter & 3D global map',
      desc: 'Mapped the entire Moon in 3D from orbit for over 16 months before completing a controlled impact into the Sea of Fertility.',
      photo: null
    },

    // ---- SOVIET UNION / RUSSIA ----
    {
      id: 'luna2', name: 'Luna 2', short: 'L-2', country: 'USR', flag: '🇷🇺',
      agency: 'Soviet Space Program', type: 'impactor', status: 'success',
      date: '14 Sep 1959', site: 'Mare Imbrium (Palus Putredinis)',
      lat: 29.1, lon: 0.0,
      crew: 'Uncrewed Impactor',
      highlight: 'FIRST human-made object to reach the Moon!',
      desc: 'Marked humanity\'s first physical contact with another celestial body, confirming the Moon lacks a strong magnetic field and radiation belts.',
      photo: null
    },
    {
      id: 'luna9', name: 'Luna 9', short: 'L-9', country: 'USR', flag: '🇷🇺',
      agency: 'Soviet Space Program', type: 'lander', status: 'success',
      date: '3 Feb 1966', site: 'Oceanus Procellarum',
      lat: 7.08, lon: -64.37,
      crew: 'First Soft Lander',
      highlight: 'FIRST soft landing & surface photos from another world!',
      desc: 'Proved lunar dust would not swallow landers and transmitted the first panoramic images directly from the lunar surface.',
      photo: null
    },
    {
      id: 'luna13', name: 'Luna 13', short: 'L-13', country: 'USR', flag: '🇷🇺',
      agency: 'Soviet Space Program', type: 'lander', status: 'success',
      date: '24 Dec 1966', site: 'Oceanus Procellarum',
      lat: 18.87, lon: -62.05,
      crew: 'Uncrewed Lander',
      highlight: 'First mechanical soil-strength test on the Moon',
      desc: 'Returned five crisp panoramic views and measured lunar regolith density using a deployable titanium penetrometer boom.',
      photo: null
    },
    {
      id: 'luna16', name: 'Luna 16', short: 'L-16', country: 'USR', flag: '🇷🇺',
      agency: 'Soviet Space Program', type: 'sample', status: 'success',
      date: '20 Sep 1970', site: 'Mare Fecunditatis',
      lat: -0.68, lon: 56.30,
      crew: 'Robotic Sample Return',
      highlight: 'FIRST robotic sample return from another world (101 g)',
      desc: 'Drilled 35 cm into basaltic soil on the Sea of Fertility and autonomously launched a sealed capsule straight back to Earth.',
      photo: null
    },
    {
      id: 'luna17', name: 'Luna 17 (Lunokhod 1)', short: 'Lk-1', country: 'USR', flag: '🇷🇺',
      agency: 'Soviet Space Program', type: 'rover', status: 'success',
      date: '17 Nov 1970', site: 'Mare Imbrium',
      lat: 38.238, lon: -35.002,
      crew: 'Lunokhod 1 Rover',
      highlight: 'FIRST robotic rover on another world • 10.54 km',
      desc: 'Remote-controlled from Earth, the 8-wheeled Lunokhod 1 explored Mare Imbrium for 322 Earth days and transmitted over 20,000 photos.',
      photo: null
    },
    {
      id: 'luna20', name: 'Luna 20', short: 'L-20', country: 'USR', flag: '🇷🇺',
      agency: 'Soviet Space Program', type: 'sample', status: 'success',
      date: '21 Feb 1972', site: 'Apollonius Highlands',
      lat: 3.57, lon: 56.50,
      crew: 'Robotic Sample Return',
      highlight: 'First robotic highland sample return (55 g)',
      desc: 'Complemented Luna 16 by sampling rugged anorthositic highland terrain north of Mare Fecunditatis.',
      photo: null
    },
    {
      id: 'luna21', name: 'Luna 21 (Lunokhod 2)', short: 'Lk-2', country: 'USR', flag: '🇷🇺',
      agency: 'Soviet Space Program', type: 'rover', status: 'success',
      date: '15 Jan 1973', site: 'Le Monnier Crater',
      lat: 25.85, lon: 30.45,
      crew: 'Lunokhod 2 Rover',
      highlight: 'Drove 39 km • Over 80,000 TV images sent',
      desc: 'Explored the shoreline border between Mare Serenitatis and the Taurus Mountains, setting a lunar roving distance record that stood for decades.',
      photo: null
    },
    {
      id: 'luna24', name: 'Luna 24', short: 'L-24', country: 'USR', flag: '🇷🇺',
      agency: 'Soviet Space Program', type: 'sample', status: 'success',
      date: '18 Aug 1976', site: 'Mare Crisium',
      lat: 12.75, lon: 62.20,
      crew: 'Robotic Sample Return',
      highlight: '170 g core sample • Early water trace detection',
      desc: 'The last lunar landing of the 20th century, drilling 2 meters deep into Mare Crisium and preserving water-bearing grains in the core.',
      photo: null
    },
    {
      id: 'luna25', name: 'Luna 25', short: 'L-25', country: 'USR', flag: '🇷🇺',
      agency: 'Roscosmos', type: 'impactor', status: 'impact',
      date: '19 Aug 2023', site: 'Pontécoulant G Crater',
      lat: -57.865, lon: 61.360,
      crew: 'Uncrewed Lander (crash site)',
      highlight: 'Russia\'s return attempt • New 10 m impact crater found by LRO',
      desc: 'First Russian lunar mission since 1976. Lost contact during a pre-landing orbital maneuver and impacted near Pontécoulant G.',
      photo: null
    },

    // ---- USA UNCREWED & COMMERCIAL ----
    {
      id: 'surveyor1', name: 'Surveyor 1', short: 'Sv-1', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'lander', status: 'success',
      date: '2 Jun 1966', site: 'Oceanus Procellarum',
      lat: -2.474, lon: -43.339,
      crew: 'Uncrewed Soft Lander',
      highlight: 'America\'s FIRST soft lunar landing • 11,237 photos',
      desc: 'Transmitted crisp views of rocks and dust on the Ocean of Storms, validating soft-landing radar and throttleable engines for Apollo.',
      photo: null
    },
    {
      id: 'surveyor3', name: 'Surveyor 3', short: 'Sv-3', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'lander', status: 'success',
      date: '20 Apr 1967', site: 'Oceanus Procellarum (Surveyor Crater)',
      lat: -3.016, lon: -23.418,
      crew: 'Uncrewed Lander (visited by Apollo 12)',
      highlight: 'First robot scoop trench • Parts returned to Earth',
      desc: 'Tested lunar soil bearing strength with a robotic trenching scoop. Later visited by Apollo 12 astronauts Pete Conrad and Alan Bean in 1969.',
      photo: 'assets/moon/missions/surveyor3.webp',
      photoCredit: 'NASA AS12-48-7099'
    },
    {
      id: 'surveyor7', name: 'Surveyor 7', short: 'Sv-7', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'lander', status: 'success',
      date: '10 Jan 1968', site: 'Tycho Crater Ejecta Blanket',
      lat: -40.86, lon: -11.47,
      crew: 'Uncrewed Lander',
      highlight: 'Landed near iconic ray crater Tycho • 21,000+ photos',
      desc: 'Only Surveyor sent to the bright southern highlands, detecting laser beams fired from Earth for the first time.',
      photo: null
    },
    {
      id: 'ranger7', name: 'Ranger 7', short: 'R-7', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'impactor', status: 'success',
      date: '31 Jul 1964', site: 'Mare Cognitum',
      lat: -10.634, lon: -20.677,
      crew: 'Impactor Camera Probe',
      highlight: 'First US close-up photos (4,316 images before impact)',
      desc: 'Captured stunningly sharp close-ups of craters down to 1 meter wide right before slamming into the Sea of Knowledge.',
      photo: null
    },
    {
      id: 'lcross', name: 'LCROSS', short: 'LCR', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'impactor', status: 'success',
      date: '9 Oct 2009', site: 'Cabeus Crater (South Pole)',
      lat: -84.675, lon: -48.725,
      crew: 'Centaur + Shepherding Probe',
      highlight: 'EXCAVATED WATER ICE plume at the South Pole!',
      desc: 'Intentionally impacted the permanently shadowed floor of Cabeus Crater, ejecting a plume rich in water ice and volatile compounds.',
      photo: null
    },
    {
      id: 'odysseus', name: 'IM-1 Odysseus', short: 'IM-1', country: 'USA', flag: '🇺🇸',
      agency: 'Intuitive Machines / NASA CLPS', type: 'lander', status: 'partial',
      date: '22 Feb 2024', site: 'Malapert A (South Pole Region)',
      lat: -80.13, lon: 1.44,
      crew: 'Commercial Nova-C Lander',
      highlight: 'First US commercial soft landing • Returned NASA data',
      desc: 'First American spacecraft to soft-land on the Moon since Apollo 17 (1972). Landed tilted on its side yet transmitted science data for nearly a week.',
      photo: null
    },
    {
      id: 'blueghost', name: 'Blue Ghost M1', short: 'BG-1', country: 'USA', flag: '🇺🇸',
      agency: 'Firefly Aerospace / NASA CLPS', type: 'lander', status: 'success',
      date: '2 Mar 2025', site: 'Mare Crisium (Mons Latreille)',
      lat: 18.56, lon: 61.81,
      crew: 'Commercial Lander',
      highlight: 'First fully upright & nominal commercial Moon landing!',
      desc: 'Touched down upright in Mare Crisium and operated 10 NASA payloads across a full lunar day — even photographing a stunning total solar eclipse from the Moon.',
      photo: null
    },
    {
      id: 'apollo8', name: 'Apollo 8 (Earthrise)', short: 'A-8', country: 'USA', flag: '🇺🇸',
      agency: 'NASA', type: 'orbiter', status: 'success',
      date: '24 Dec 1968', site: 'Lunar Orbit (Near Pasteur Crater)',
      lat: -11.5, lon: 105.0,
      crew: 'Frank Borman, Jim Lovell, William Anders',
      highlight: 'FIRST humans to orbit the Moon & capture Earthrise',
      desc: 'Humanity\'s first voyage beyond Earth\'s gravity well. William Anders snapped the iconic Earthrise photograph from lunar orbit.',
      photo: 'assets/moon/missions/earthrise.webp',
      photoCredit: 'NASA AS08-14-2383'
    },

    // ---- JAPAN (JAXA / ispace) ----
    {
      id: 'slim', name: 'SLIM ("Moon Sniper")', short: 'SLIM', country: 'JPN', flag: '🇯🇵',
      agency: 'JAXA', type: 'lander', status: 'success',
      date: '19 Jan 2024', site: 'Shioli Crater Rim',
      lat: -13.316, lon: 25.251,
      crew: 'SLIM + LEV-1 & LEV-2 (Sora-Q) mini-rovers',
      highlight: 'Precision landing within ~55 m • Japan becomes 5th nation!',
      desc: 'Achieved the most pinpoint landing in lunar history despite resting upside-down on a slope, deploying two hopping/rolling mini-rovers and surviving multiple freezing lunar nights.',
      photo: null
    },
    {
      id: 'hakutor', name: 'Hakuto-R M1 (+ Rashid)', short: 'HK-R', country: 'JPN', flag: '🇯🇵',
      agency: 'ispace (with 🇦🇪 UAE MBRSC)', type: 'impactor', status: 'impact',
      date: '25 Apr 2023', site: 'Atlas Crater',
      lat: 47.581, lon: 44.094,
      crew: 'Commercial Lander + 🇦🇪 Rashid Rover',
      highlight: 'Carried UAE\'s first lunar rover Rashid',
      desc: 'Reached lunar orbit and began final descent cleanly before an altitude software error near the crater rim caused a hard landing.',
      photo: null
    },
    {
      id: 'kaguya', name: 'Kaguya (SELENE)', short: 'KGY', country: 'JPN', flag: '🇯🇵',
      agency: 'JAXA', type: 'impactor', status: 'success',
      date: '10 Jun 2009', site: 'Gill Crater (Near South Pole)',
      lat: -65.5, lon: 80.4,
      crew: 'HD Orbiter + 2 relay satellites',
      highlight: 'First HDTV movies of Earth rising over the Moon',
      desc: 'Delivered revolutionary gravity and mineral maps of the entire Moon including the hidden far side before concluding with a planned impact.',
      photo: null
    },

    // ---- EUROPE (ESA), ISRAEL & SOUTH KOREA ----
    {
      id: 'smart1', name: 'SMART-1', short: 'SM-1', country: 'EUR', flag: '🇪🇺',
      agency: 'ESA', type: 'impactor', status: 'success',
      date: '3 Sep 2006', site: 'Lacus Excellentiae',
      lat: -34.26, lon: -46.19,
      crew: 'Ion-Drive Orbiter',
      highlight: 'Europe\'s FIRST mission to the Moon!',
      desc: 'Tested solar-electric ion propulsion to spiral into lunar orbit and mapped surface elements before impacting the Lake of Excellence.',
      photo: null
    },
    {
      id: 'beresheet', name: 'Beresheet', short: 'BRS', country: 'ISR', flag: '🇮🇱',
      agency: 'SpaceIL / IAI', type: 'impactor', status: 'impact',
      date: '11 Apr 2019', site: 'Mare Serenitatis',
      lat: 32.596, lon: 19.350,
      crew: 'First Private Lunar Lander Attempt',
      highlight: 'Israel becomes 7th nation to orbit the Moon',
      desc: 'Built as a groundbreaking privately funded mission; entered lunar orbit and snapped iconic selfies before a gyroscope fault led to impact.',
      photo: null
    },
    {
      id: 'danuri', name: 'Danuri (KPLO)', short: 'DAN', country: 'KOR', flag: '🇰🇷',
      agency: 'KARI', type: 'orbiter', status: 'success',
      date: '16 Dec 2022 (Active)', site: 'Polar Lunar Orbit (South Pole Watch)',
      lat: -78.0, lon: -165.0,
      crew: 'Active Lunar Orbiter + NASA ShadowCam',
      highlight: 'South Korea\'s FIRST lunar mission • Active ShadowCam!',
      desc: 'Orbits both sides of the Moon carrying ShadowCam — 200× more sensitive than LRO — peeking inside permanently shadowed South Pole craters for Artemis landing sites.',
      photo: null
    }
  ];

  // Famous lunar maria / craters for orientation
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
  let img2kLoaded = false;
  let img4k = null;
  let img2k = null;

  let rootEl, stageEl, worldEl, mapImgEl, coordEl, resPillEl;
  let inspectorEl, mediaPhotoEl, mediaCanvasEl, mediaToggleEl, mediaCapEl;
  let activeCountry = 'ALL';
  let activeType = 'all';
  let searchQuery = '';
  let showLandmarks = true;
  let selectedId = null;
  let mediaView = 'photo'; // 'photo' | 'orbital'
  let pinMap = new Map();

  // Pan & Zoom state
  let scale = 1;
  let minScale = 0.6;
  let maxScale = 7.5;
  let tx = 0;
  let ty = 0;
  let dragging = false;
  let dragStart = { x: 0, y: 0, tx: 0, ty: 0 };
  let activePointers = new Map();
  let lastPinchDist = 0;

  function lonLatToXY(lat, lon) {
    return {
      x: ((lon + 180) / 360) * MAP_W,
      y: ((90 - lat) / 180) * MAP_H
    };
  }

  function xyToLonLat(x, y) {
    return {
      lon: (x / MAP_W) * 360 - 180,
      lat: 90 - (y / MAP_H) * 180
    };
  }

  function fmtCoord(lat, lon) {
    const ns = lat >= 0 ? 'N' : 'S';
    const ew = lon >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lon).toFixed(2)}°${ew}`;
  }

  // ---- Build DOM Once ----
  function buildDOM() {
    if (rootEl) return;

    rootEl = document.createElement('section');
    rootEl.id = 'lunarAtlas';
    rootEl.className = 'lunar-atlas';
    rootEl.setAttribute('role', 'dialog');
    rootEl.setAttribute('aria-modal', 'true');
    rootEl.setAttribute('aria-label', '4K Interactive Lunar Mission Atlas');

    // Count missions per country
    const counts = { ALL: MISSIONS.length };
    MISSIONS.forEach(m => { counts[m.country] = (counts[m.country] || 0) + 1; });

    const countryPills = Object.entries(COUNTRIES).map(([code, info]) => `
      <button type="button" class="la-pill ${code === 'ALL' ? 'is-active' : ''}" data-country="${code}">
        <span>${info.flag}</span><span>${info.label}</span><span class="la-cnt">${counts[code] || 0}</span>
      </button>
    `).join('');

    rootEl.innerHTML = `
      <div class="la-topbar">
        <div class="la-title-wrap">
          <div class="la-moon-badge" aria-hidden="true"></div>
          <div>
            <div class="la-title">Moon <em>Mission Atlas</em></div>
            <div class="la-sub">
              <span>NASA LRO Global Mosaic • ${MISSIONS.length} Missions</span>
              <span class="la-res-pill is-loading" id="laResPill">Loading 4K…</span>
            </div>
          </div>
        </div>
        <div class="la-top-actions">
          <input type="search" class="la-search" id="laSearch" placeholder="Search Apollo, India, South Pole…">
          <button type="button" class="la-close" id="laClose" aria-label="Close Moon Atlas">×</button>
        </div>
      </div>

      <div class="la-filterbar">
        <div class="la-pills" id="laCountryPills">${countryPills}</div>
        <div class="la-view-btns">
          <button type="button" class="la-pill" id="laTypeCrewed" data-type="crewed">👨‍🚀 Humans (6)</button>
          <button type="button" class="la-pill" id="laBtnNear">Near Side</button>
          <button type="button" class="la-pill" id="laBtnFar">Far Side</button>
          <button type="button" class="la-pill" id="laBtnSouth">South Pole</button>
          <button type="button" class="la-pill is-active" id="laBtnLabels">Labels</button>
        </div>
      </div>

      <div class="la-stage" id="laStage">
        <div class="la-map-world" id="laWorld">
          <img class="la-map-img" id="laMapImg" alt="High-resolution NASA LRO Moon global surface map" draggable="false">
          <div class="la-grid-overlay"></div>
          <div class="la-hemi-line" style="left:25%;"></div>
          <div class="la-hemi-line" style="left:75%;"></div>
          <div class="la-hemi-label" style="left:12.5%;">Far Side (West)</div>
          <div class="la-hemi-label" style="left:50%;">Near Side (Visible from Earth)</div>
          <div class="la-hemi-label" style="left:87.5%;">Far Side (East)</div>
          <div id="laLandmarks"></div>
          <div id="laPins"></div>
        </div>

        <div class="la-controls">
          <div class="la-zoom-group">
            <button type="button" class="la-zoom-btn" id="laZoomOut" aria-label="Zoom out">−</button>
            <button type="button" class="la-zoom-btn" id="laZoomFit" aria-label="Fit full Moon" style="font-size:0.72rem;width:44px;">FIT</button>
            <button type="button" class="la-zoom-btn" id="laZoomIn" aria-label="Zoom in">+</button>
          </div>
          <div class="la-coord-pill" id="laCoord">0.00°N, 0.00°E</div>
        </div>

        <aside class="la-inspector" id="laInspector" aria-label="Mission details">
          <div class="la-ins-media">
            <img id="laInsPhoto" alt="" draggable="false">
            <canvas id="laInsCanvas" width="640" height="400"></canvas>
            <button type="button" class="la-ins-media-close" id="laInsClose" aria-label="Close mission info">×</button>
            <div class="la-ins-media-toggle" id="laMediaToggle">
              <button type="button" data-view="photo" class="is-active">Surface Photo</button>
              <button type="button" data-view="orbital">4K Orbital Crop</button>
            </div>
            <div class="la-ins-caption" id="laInsCaption"></div>
          </div>
          <div class="la-ins-body" id="laInsBody"></div>
          <div class="la-ins-foot">
            <button type="button" class="la-nav-btn" id="laPrevMission">← Prev</button>
            <button type="button" class="la-nav-btn" id="laNextMission">Next →</button>
          </div>
        </aside>
      </div>
    `;

    document.body.appendChild(rootEl);

    stageEl = rootEl.querySelector('#laStage');
    worldEl = rootEl.querySelector('#laWorld');
    mapImgEl = rootEl.querySelector('#laMapImg');
    coordEl = rootEl.querySelector('#laCoord');
    resPillEl = rootEl.querySelector('#laResPill');
    inspectorEl = rootEl.querySelector('#laInspector');
    mediaPhotoEl = rootEl.querySelector('#laInsPhoto');
    mediaCanvasEl = rootEl.querySelector('#laInsCanvas');
    mediaToggleEl = rootEl.querySelector('#laMediaToggle');
    mediaCapEl = rootEl.querySelector('#laInsCaption');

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

    // Render Mission Pins
    const pinsBox = rootEl.querySelector('#laPins');
    MISSIONS.forEach(m => {
      const p = lonLatToXY(m.lat, m.lon);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'la-pin'
        + (m.type === 'crewed' ? ' is-crewed' : '')
        + (m.country === 'IND' ? ' is-india' : '');
      btn.style.left = `${p.x}px`;
      btn.style.top = `${p.y}px`;
      btn.title = `${m.flag} ${m.name} (${m.site})`;
      btn.innerHTML = `<span class="la-pin-flag">${m.flag}</span><span>${m.short}</span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectMission(m.id, true);
      });
      pinsBox.appendChild(btn);
      pinMap.set(m.id, { btn, mission: m });
    });

    // Load 2K immediately, then seamlessly upgrade to crisp 4K!
    img2k = new Image();
    img2k.onload = () => {
      img2kLoaded = true;
      if (!img4k || !img4k.complete) mapImgEl.src = img2k.src;
      resPillEl.textContent = '2K Ready • Loading 4K…';
      if (selectedId) renderOrbitalCrop(getMission(selectedId));
    };
    img2k.src = 'assets/moon/moon_2k.webp';

    img4k = new Image();
    img4k.onload = () => {
      mapImgEl.src = img4k.src;
      resPillEl.textContent = '4K LRO SHARP';
      resPillEl.classList.remove('is-loading');
      if (selectedId) renderOrbitalCrop(getMission(selectedId));
    };
    img4k.src = 'assets/moon/moon_4k.webp';

    bindEvents();
  }

  function getMission(id) {
    return MISSIONS.find(m => m.id === id) || MISSIONS[0];
  }

  function clampTransform() {
    const sw = stageEl.clientWidth || window.innerWidth;
    const sh = stageEl.clientHeight || window.innerHeight;
    minScale = Math.max(sw / MAP_W, sh / MAP_H) * 0.92;
    scale = Math.max(minScale, Math.min(maxScale, scale));
    const ww = MAP_W * scale;
    const hh = MAP_H * scale;
    if (ww <= sw) tx = (sw - ww) / 2;
    else tx = Math.min(0, Math.max(sw - ww, tx));
    if (hh <= sh) ty = (sh - hh) / 2;
    else ty = Math.min(0, Math.max(sh - hh, ty));
  }

  function applyTransform(animate = false) {
    clampTransform();
    worldEl.style.transition = animate ? 'transform 0.52s cubic-bezier(0.16, 1, 0.3, 1)' : 'none';
    worldEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
    const inv = Math.max(0.45, Math.min(1.4, 1 / Math.pow(scale, 0.55)));
    worldEl.style.setProperty('--inv-scale', inv.toFixed(3));
  }

  function zoomAt(factor, cx, cy) {
    const prev = scale;
    const next = Math.max(minScale, Math.min(maxScale, scale * factor));
    const wx = (cx - tx) / prev;
    const wy = (cy - ty) / prev;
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
    // Shift slightly left on desktop when inspector drawer is open
    const offsetX = (window.innerWidth > 720 && inspectorEl.classList.contains('is-open')) ? -185 : 0;
    tx = sw / 2 + offsetX - p.x * scale;
    ty = sh / 2 - p.y * scale;
    applyTransform(animate);
  }

  function fitFull() {
    const sw = stageEl.clientWidth || window.innerWidth;
    const sh = stageEl.clientHeight || window.innerHeight;
    scale = Math.max(sw / MAP_W, sh / MAP_H) * 0.96;
    tx = (sw - MAP_W * scale) / 2;
    ty = (sh - MAP_H * scale) / 2;
    applyTransform(true);
  }

  function applyFilters() {
    const q = searchQuery.trim().toLowerCase();
    pinMap.forEach(({ btn, mission: m }) => {
      const matchCountry = activeCountry === 'ALL' || m.country === activeCountry;
      const matchType = activeType === 'all' || m.type === activeType;
      const matchQ = !q || `${m.name} ${m.site} ${m.agency} ${m.highlight} ${COUNTRIES[m.country]?.label || ''}`.toLowerCase().includes(q);
      btn.classList.toggle('is-filtered-out', !(matchCountry && matchType && matchQ));
    });
  }

  // ---- Crisp Live Orbital Area Crop from 4K NASA LRO Map ----
  function renderOrbitalCrop(m) {
    if (!m) return;
    const srcImg = (img4k && img4k.complete && img4k.naturalWidth > 0) ? img4k : (img2kLoaded ? img2k : null);
    if (!srcImg) return;
    const cw = mediaCanvasEl.width;
    const ch = mediaCanvasEl.height;
    const ctx = mediaCanvasEl.getContext('2d');
    ctx.fillStyle = '#03050a';
    ctx.fillRect(0, 0, cw, ch);

    const iw = srcImg.naturalWidth;
    const ih = srcImg.naturalHeight;
    const px = ((m.lon + 180) / 360) * iw;
    const py = ((90 - m.lat) / 180) * ih;
    const cropW = Math.min(iw * 0.14, 520 * (iw / 4096));
    const cropH = cropW * (ch / cw);
    const sx = Math.max(0, Math.min(iw - cropW, px - cropW / 2));
    const sy = Math.max(0, Math.min(ih - cropH, py - cropH / 2));

    ctx.drawImage(srcImg, sx, sy, cropW, cropH, 0, 0, cw, ch);

    // Subtle targeting reticle at exact landing coordinate
    const rx = ((px - sx) / cropW) * cw;
    const ry = ((py - sy) / cropH) * ch;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(rx, ry, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx - 32, ry); ctx.lineTo(rx - 12, ry); ctx.moveTo(rx + 12, ry); ctx.lineTo(rx + 32, ry);
    ctx.moveTo(rx, ry - 32); ctx.lineTo(rx, ry - 12); ctx.moveTo(rx, ry + 12); ctx.lineTo(rx, ry + 32);
    ctx.stroke();

    ctx.fillStyle = 'rgba(5, 8, 16, 0.72)';
    ctx.fillRect(10, 10, 210, 24);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`LRO • ${fmtCoord(m.lat, m.lon)}`, 18, 26);
  }

  function syncMediaView(m) {
    if (m.photo && mediaView === 'photo') {
      mediaPhotoEl.src = m.photo;
      mediaPhotoEl.alt = `${m.name} surface photograph`;
      mediaPhotoEl.style.display = 'block';
      mediaCanvasEl.style.display = 'none';
      mediaCapEl.textContent = m.photoCredit || 'NASA Archive';
    } else {
      mediaPhotoEl.style.display = 'none';
      mediaCanvasEl.style.display = 'block';
      renderOrbitalCrop(m);
      mediaCapEl.textContent = 'NASA LRO Orbital Close-Up';
    }
    mediaToggleEl.style.display = m.photo ? 'inline-flex' : 'none';
    mediaToggleEl.querySelectorAll('button').forEach(b => {
      b.classList.toggle('is-active', b.dataset.view === mediaView);
    });
  }

  function selectMission(id, zoom = true) {
    const m = getMission(id);
    if (!m) return;
    selectedId = m.id;
    pinMap.forEach(({ btn }, key) => btn.classList.toggle('is-selected', key === m.id));

    mediaView = m.photo ? 'photo' : 'orbital';
    const typeLabel = {
      crewed: 'Crewed Human Landing',
      rover: 'Lander & Rover',
      sample: 'Sample Return',
      lander: 'Soft Lander',
      impactor: 'Impactor / Hard Landing',
      orbiter: 'Orbiter / Flyby'
    }[m.type] || m.type;

    const statusClass = m.status === 'success' ? 'is-success' : (m.status === 'partial' ? 'is-partial' : 'is-impact');
    const statusLabel = m.status === 'success' ? 'Success' : (m.status === 'partial' ? 'Partial Success' : 'Impact / Crash');

    rootEl.querySelector('#laInsBody').innerHTML = `
      <div class="la-ins-country"><span class="la-big-flag">${m.flag}</span><span>${m.agency} • ${COUNTRIES[m.country]?.label || m.country}</span></div>
      <div class="la-ins-name">${m.name}</div>
      <div class="la-ins-badges">
        <span class="la-badge ${m.type === 'crewed' ? 'is-crewed' : ''}">${typeLabel}</span>
        <span class="la-badge ${statusClass}">${statusLabel}</span>
      </div>
      <div class="la-ins-grid">
        <div class="la-stat"><small>Date</small><strong>${m.date}</strong></div>
        <div class="la-stat"><small>Coordinates</small><strong>${fmtCoord(m.lat, m.lon)}</strong></div>
        <div class="la-stat" style="grid-column:1 / -1;"><small>Landing / Impact Region</small><strong>${m.site}</strong></div>
      </div>
      <div class="la-ins-crew"><strong>${m.type === 'crewed' ? 'Astronaut Crew:' : 'Spacecraft:'}</strong> ${m.crew}<br><strong>Highlight:</strong> ${m.highlight}</div>
      <p class="la-ins-desc">${m.desc}</p>
    `;

    inspectorEl.classList.add('is-open');
    syncMediaView(m);
    if (zoom) focusLonLat(m.lat, m.lon, m.lat < -65 ? 2.4 : 2.9, true);
  }

  function stepMission(delta) {
    const visible = MISSIONS.filter(m => !pinMap.get(m.id)?.btn.classList.contains('is-filtered-out'));
    if (!visible.length) return;
    const idx = visible.findIndex(m => m.id === selectedId);
    const next = visible[(idx + delta + visible.length) % visible.length];
    selectMission(next.id, true);
  }

  // ---- Events ----
  function bindEvents() {
    rootEl.querySelector('#laClose').addEventListener('click', close);
    rootEl.querySelector('#laInsClose').addEventListener('click', () => {
      inspectorEl.classList.remove('is-open');
      pinMap.forEach(({ btn }) => btn.classList.remove('is-selected'));
      selectedId = null;
    });

    rootEl.querySelector('#laPrevMission').addEventListener('click', () => stepMission(-1));
    rootEl.querySelector('#laNextMission').addEventListener('click', () => stepMission(1));

    mediaToggleEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        mediaView = btn.dataset.view;
        if (selectedId) syncMediaView(getMission(selectedId));
      });
    });

    rootEl.querySelector('#laCountryPills').querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCountry = btn.dataset.country;
        rootEl.querySelectorAll('#laCountryPills .la-pill').forEach(b => b.classList.toggle('is-active', b === btn));
        applyFilters();
      });
    });

    const crewBtn = rootEl.querySelector('#laTypeCrewed');
    crewBtn.addEventListener('click', () => {
      activeType = activeType === 'crewed' ? 'all' : 'crewed';
      crewBtn.classList.toggle('is-active', activeType === 'crewed');
      applyFilters();
    });

    rootEl.querySelector('#laSearch').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      applyFilters();
    });

    rootEl.querySelector('#laBtnNear').addEventListener('click', () => focusLonLat(5, 0, 1.45, true));
    rootEl.querySelector('#laBtnFar').addEventListener('click', () => focusLonLat(-20, -165, 1.4, true));
    rootEl.querySelector('#laBtnSouth').addEventListener('click', () => focusLonLat(-72, 20, 2.3, true));
    rootEl.querySelector('#laBtnLabels').addEventListener('click', (e) => {
      showLandmarks = !showLandmarks;
      e.currentTarget.classList.toggle('is-active', showLandmarks);
      worldEl.classList.toggle('la-landmarks-hidden', !showLandmarks);
    });

    rootEl.querySelector('#laZoomIn').addEventListener('click', () => zoomAt(1.38, stageEl.clientWidth / 2, stageEl.clientHeight / 2));
    rootEl.querySelector('#laZoomOut').addEventListener('click', () => zoomAt(0.72, stageEl.clientWidth / 2, stageEl.clientHeight / 2));
    rootEl.querySelector('#laZoomFit').addEventListener('click', fitFull);

    // Mouse Wheel Zoom
    stageEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = stageEl.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.18 : 0.85, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    // Double click to zoom in
    stageEl.addEventListener('dblclick', (e) => {
      const rect = stageEl.getBoundingClientRect();
      zoomAt(1.75, e.clientX - rect.left, e.clientY - rect.top);
    });

    // Pointer Drag & Pinch Zoom (Desktop + Mobile!)
    stageEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.la-pin') || e.target.closest('.la-inspector') || e.target.closest('.la-controls')) return;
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

      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastPinchDist > 10) {
          const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
          const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
          zoomAt(d / lastPinchDist, midX, midY);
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
      if (activePointers.size === 0) {
        dragging = false;
        stageEl.classList.remove('is-dragging');
      }
    };
    stageEl.addEventListener('pointerup', endPtr);
    stageEl.addEventListener('pointercancel', endPtr);

    window.addEventListener('keydown', (e) => {
      if (!rootEl.classList.contains('is-open') || e.target.tagName === 'INPUT') return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') stepMission(1);
      if (e.key === 'ArrowLeft') stepMission(-1);
      if (e.key === '+' || e.key === '=') zoomAt(1.3, stageEl.clientWidth / 2, stageEl.clientHeight / 2);
      if (e.key === '-') zoomAt(0.76, stageEl.clientWidth / 2, stageEl.clientHeight / 2);
    });

    window.addEventListener('resize', () => {
      if (rootEl.classList.contains('is-open')) applyTransform(false);
    });
  }

  function open(focusMissionId = null) {
    buildDOM();
    rootEl.classList.add('is-open');
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const toastEl = document.getElementById('toast');
    if (toastEl) toastEl.classList.remove('is-visible');
    requestAnimationFrame(() => {
      if (focusMissionId) {
        selectMission(focusMissionId, true);
      } else {
        // Default view centers gracefully on Near Side showing Apollo + Luna + Chandrayaan + Chang'e!
        focusLonLat(4, 14, window.innerWidth < 720 ? 0.9 : 1.18, false);
      }
    });
  }

  function close() {
    if (!rootEl) return;
    rootEl.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  }

  window.LunarAtlas = { open, close, selectMission, missions: MISSIONS };

  // Support direct #moon-atlas deep link!
  if (location.hash === '#moon-atlas' || location.hash === '#moon') {
    window.addEventListener('DOMContentLoaded', () => setTimeout(() => open(), 300));
  }
})();
