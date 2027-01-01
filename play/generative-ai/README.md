# Generative AI — Image Generator

Play section ka 5th option. Prompt likho, AI image bana deta hai.

## Kaise chalta hai

- Single static file: `index.html` (koi build step nahi, koi API key nahi).
- Image generation **Pollinations AI** ki free public service se hoti hai:
  `GET https://image.pollinations.ai/prompt/{prompt}?width=…&height=…&seed=…&model=flux|turbo`
- Isliye ye GitHub Pages (static hosting) par bhi bina backend ke chalta hai.

## Features

- Hindi/English prompt box (2000 characters tak), Enter dabate hi generate.
- 12 styles: No Style, Realistic Photo, Realistic 3D Render, Anime, 3D Cartoon,
  Digital Painting, Cyberpunk, Watercolor, Oil Painting, Pixel Art, Logo/Icon,
  Poster, Sketch — sab free, koi lock nahi.
- Sizes: Square 1024×1024, Portrait 768×1024, Landscape 1024×768, Story/Reel 720×1280.
- Models: Flux (best quality) / Turbo (fast).
- Ek saath 1 / 2 / 4 images (alag-alag seeds), grid me dikhti hain, har ek alag download.
- Koi daily cap ya app-level limit nahi hai.
- Loading shimmer + elapsed seconds + cancel; error par retry
  (pehle ek baar naye seed se khud retry hota hai).
- Download (blob se, fail ho to naye tab me khulta hai), fullscreen view,
  "Ek aur banao" (naya seed), prompt copy.
- Seed dikhta hai, same seed dobara use karke milti-julti image bana sakte ho.
- Surprise prompt button + example prompt chips.
- Quality-enhance toggle (prompt ke peeche quality keywords jodta hai).
- History gallery `localStorage` me (max 40 items) — tap karke bada dekho /
  wahi settings wapas lao, ek-ek ya saari delete karo.

## Sachchai / limits

- Images Pollinations AI banata hai, ye app khud koi model nahi chalata.
- Free service hai, isliye kabhi-kabhi slow (20–60 second) ya busy ho sakti hai.
  Ye service ki limit hai, app ki nahi — app me koi artificial limit nahi lagayi gayi.
- History sirf usi browser/device me rehti hai jahan banayi gayi thi.
- Prompt jitna saaf aur detailed hoga, image utni achhi banegi.
  Chehre/text wali images me AI kabhi-kabhi galti kar sakta hai.
