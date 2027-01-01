/* HIDE & HUNT — High-Detail Procedural 3D Prop Library (28+ Transformable Objects) */
window.HHProps = (function () {
  const T = () => window.HHTextures;

  function shadow(obj, cast = true, recv = true) {
    obj.traverse(n => {
      if (n.isMesh) {
        n.castShadow = cast;
        n.receiveShadow = recv;
      }
    });
    return obj;
  }

  function rbox(w, h, d, mat, r = 0.03, bev = 0.012) {
    return new THREE.Mesh(T().createRoundedBox(w, h, d, r, bev), mat);
  }

  function cyl(rt, rb, h, seg, mat) {
    return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  }

  function box(w, h, d, mat) {
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  }

  // Catalog metadata (used by UI picker, AI bots, collision, & network sync)
  const CATALOG = [
    { id: 'chair', name: 'Dining Chair', icon: '🪑', cat: 'Furniture', h: 0.92, r: 0.28 },
    { id: 'office_chair', name: 'Office Chair', icon: '💺', cat: 'Office', h: 1.06, r: 0.34 },
    { id: 'armchair', name: 'Lounge Armchair', icon: '🛋️', cat: 'Furniture', h: 0.86, r: 0.44 },
    { id: 'sofa', name: 'Modern Sofa', icon: '🛋️', cat: 'Furniture', h: 0.86, r: 0.85 },
    { id: 'coffee_table', name: 'Coffee Table', icon: '🪵', cat: 'Furniture', h: 0.46, r: 0.52 },
    { id: 'desk', name: 'Study Desk', icon: '🖥️', cat: 'Office', h: 0.78, r: 0.62 },
    { id: 'bed', name: 'Queen Bed', icon: '🛏️', cat: 'Furniture', h: 0.88, r: 0.92 },
    { id: 'tv', name: 'Flat-Screen TV', icon: '📺', cat: 'Electronics', h: 1.25, r: 0.54 },
    { id: 'fridge', name: 'Refrigerator', icon: '🧊', cat: 'Appliances', h: 1.92, r: 0.42 },
    { id: 'washer', name: 'Washing Machine', icon: '🫧', cat: 'Appliances', h: 0.88, r: 0.34 },
    { id: 'microwave', name: 'Microwave', icon: '📻', cat: 'Appliances', h: 0.34, r: 0.26 },
    { id: 'bottle', name: 'Water Bottle', icon: '🧴', cat: 'Kitchen', h: 0.34, r: 0.08 },
    { id: 'mug', name: 'Coffee Mug', icon: '☕', cat: 'Kitchen', h: 0.16, r: 0.08 },
    { id: 'plate', name: 'Ceramic Plate', icon: '🍽️', cat: 'Kitchen', h: 0.08, r: 0.18 },
    { id: 'kettle', name: 'Steel Kettle', icon: '🫖', cat: 'Kitchen', h: 0.26, r: 0.12 },
    { id: 'flower_pot', name: 'Potted Plant', icon: '🪴', cat: 'Decor', h: 1.15, r: 0.28 },
    { id: 'small_plant', name: 'Desk Succulent', icon: '🌵', cat: 'Decor', h: 0.34, r: 0.13 },
    { id: 'dustbin', name: 'Steel Dustbin', icon: '🗑️', cat: 'Household', h: 0.56, r: 0.19 },
    { id: 'fan', name: 'Standing Fan', icon: '🌀', cat: 'Appliances', h: 1.28, r: 0.26 },
    { id: 'lamp', name: 'Table Lamp', icon: '🪔', cat: 'Decor', h: 0.56, r: 0.18 },
    { id: 'floor_lamp', name: 'Arc Floor Lamp', icon: '💡', cat: 'Decor', h: 1.65, r: 0.24 },
    { id: 'box', name: 'Cardboard Box', icon: '📦', cat: 'Storage', h: 0.48, r: 0.26 },
    { id: 'crate', name: 'Wooden Crate', icon: '🧰', cat: 'Storage', h: 0.72, r: 0.38 },
    { id: 'books', name: 'Book Stack', icon: '📚', cat: 'Decor', h: 0.34, r: 0.2 },
    { id: 'laptop', name: 'Laptop PC', icon: '💻', cat: 'Electronics', h: 0.32, r: 0.22 },
    { id: 'clock', name: 'Mantel Clock', icon: '🕰️', cat: 'Decor', h: 0.34, r: 0.14 },
    { id: 'suitcase', name: 'Travel Suitcase', icon: '🧳', cat: 'Household', h: 0.66, r: 0.26 },
    { id: 'filing_cabinet', name: 'Filing Cabinet', icon: '🗄️', cat: 'Office', h: 1.24, r: 0.3 },
    { id: 'barrel', name: 'Steel Drum', icon: '🛢️', cat: 'Storage', h: 0.92, r: 0.3 },
    { id: 'printer', name: 'Office Printer', icon: '🖨️', cat: 'Office', h: 0.44, r: 0.28 },
    { id: 'vase', name: 'Sculpted Vase', icon: '🏺', cat: 'Decor', h: 0.52, r: 0.16 },
    { id: 'cash_register', name: 'POS Register', icon: '🏧', cat: 'Mall', h: 0.46, r: 0.24 }
  ];

  const META_MAP = {};
  CATALOG.forEach(c => { META_MAP[c.id] = c; });

  function getMeta(id) {
    return META_MAP[id] || CATALOG[0];
  }

  function create(type, P, variant = 0) {
    if (!P) P = T().palette();
    const g = new THREE.Group();
    g.name = `prop_${type}`;
    const accentMats = [P.sofaTeal, P.sofaCoral, P.sofaNavy, P.sofaCream];
    const accent = accentMats[variant % accentMats.length];

    switch (type) {
      case 'chair': {
        const legGeo = new THREE.CylinderGeometry(0.022, 0.016, 0.44, 10);
        [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].forEach(([x, z]) => {
          const l = new THREE.Mesh(legGeo, P.walnutWood);
          l.position.set(x, 0.22, z);
          g.add(l);
        });
        const seat = rbox(0.46, 0.06, 0.46, accent, 0.04, 0.015);
        seat.position.y = 0.45; g.add(seat);
        const frame = rbox(0.48, 0.035, 0.48, P.walnutWood, 0.03, 0.01);
        frame.position.y = 0.42; g.add(frame);
        [[-0.19, -0.2], [0.19, -0.2]].forEach(([x, z]) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.48, 10), P.walnutWood);
          post.position.set(x, 0.68, z); post.rotation.x = -0.07; g.add(post);
        });
        const back = rbox(0.44, 0.24, 0.045, accent, 0.05, 0.014);
        back.position.set(0, 0.80, -0.21); back.rotation.x = -0.07; g.add(back);
        break;
      }

      case 'office_chair': {
        const hub = cyl(0.045, 0.055, 0.08, 12, P.darkMetal); hub.position.y = 0.1; g.add(hub);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const leg = rbox(0.04, 0.03, 0.3, P.chrome, 0.015, 0.006);
          leg.position.set(Math.sin(a) * 0.16, 0.07, Math.cos(a) * 0.16);
          leg.rotation.y = a; g.add(leg);
          const w = cyl(0.028, 0.028, 0.025, 10, P.matteBlack);
          w.rotation.z = Math.PI / 2;
          w.position.set(Math.sin(a) * 0.29, 0.028, Math.cos(a) * 0.29);
          g.add(w);
        }
        const piston = cyl(0.028, 0.032, 0.36, 12, P.chrome); piston.position.y = 0.28; g.add(piston);
        const seat = rbox(0.52, 0.08, 0.5, P.matteBlack, 0.06, 0.02); seat.position.y = 0.48; g.add(seat);
        const cushion = rbox(0.46, 0.04, 0.44, variant % 2 ? P.sofaTeal : P.sofaNavy, 0.05, 0.012); cushion.position.y = 0.52; g.add(cushion);
        const back = rbox(0.48, 0.54, 0.06, variant % 2 ? P.sofaTeal : P.sofaNavy, 0.06, 0.018);
        back.position.set(0, 0.80, -0.23); back.rotation.x = -0.08; g.add(back);
        const spine = rbox(0.06, 0.42, 0.03, P.darkMetal, 0.02, 0.005); spine.position.set(0, 0.65, -0.27); g.add(spine);
        [-0.27, 0.27].forEach(x => {
          const post = box(0.03, 0.22, 0.03, P.darkMetal); post.position.set(x, 0.58, -0.02); g.add(post);
          const pad = rbox(0.06, 0.03, 0.26, P.matteBlack, 0.02, 0.006); pad.position.set(x, 0.70, 0.01); g.add(pad);
        });
        break;
      }

      case 'armchair': {
        const legs = [[-0.32, -0.3], [0.32, -0.3], [-0.32, 0.3], [0.32, 0.3]];
        legs.forEach(([x, z]) => {
          const l = cyl(0.028, 0.018, 0.18, 10, P.walnutWood); l.position.set(x, 0.09, z); g.add(l);
        });
        const base = rbox(0.82, 0.22, 0.78, accent, 0.06, 0.02); base.position.y = 0.27; g.add(base);
        const seat = rbox(0.58, 0.14, 0.64, accent, 0.06, 0.022); seat.position.set(0, 0.42, 0.06); g.add(seat);
        [-0.35, 0.35].forEach(x => {
          const arm = rbox(0.14, 0.38, 0.76, accent, 0.06, 0.022); arm.position.set(x, 0.46, 0); g.add(arm);
        });
        const back = rbox(0.82, 0.52, 0.18, accent, 0.07, 0.025); back.position.set(0, 0.60, -0.3); back.rotation.x = -0.1; g.add(back);
        const pillow = rbox(0.36, 0.28, 0.1, P.sofaCream, 0.06, 0.02);
        pillow.position.set(0.04, 0.58, -0.15); pillow.rotation.set(-0.22, 0.14, -0.06); g.add(pillow);
        break;
      }

      case 'sofa': {
        [[-0.95, -0.34], [0.95, -0.34], [-0.95, 0.34], [0.95, 0.34]].forEach(([x, z]) => {
          const l = cyl(0.03, 0.02, 0.14, 10, P.walnutWood); l.position.set(x, 0.07, z); g.add(l);
        });
        const base = rbox(2.14, 0.22, 0.88, accent, 0.06, 0.02); base.position.y = 0.24; g.add(base);
        [-0.62, 0, 0.62].forEach(x => {
          const c = rbox(0.6, 0.15, 0.7, accent, 0.06, 0.022); c.position.set(x, 0.41, 0.06); g.add(c);
          const bc = rbox(0.6, 0.42, 0.18, accent, 0.07, 0.025); bc.position.set(x, 0.64, -0.26); bc.rotation.x = -0.1; g.add(bc);
        });
        [-0.99, 0.99].forEach(x => {
          const arm = rbox(0.18, 0.46, 0.88, accent, 0.06, 0.022); arm.position.set(x, 0.42, 0); g.add(arm);
        });
        const back = rbox(2.12, 0.56, 0.14, accent, 0.06, 0.02); back.position.set(0, 0.58, -0.38); g.add(back);
        const p1 = rbox(0.32, 0.28, 0.1, P.sofaCream, 0.05, 0.018);
        p1.position.set(-0.74, 0.56, -0.1); p1.rotation.set(-0.2, 0.32, 0.08); g.add(p1);
        const p2 = rbox(0.32, 0.28, 0.1, P.brass, 0.05, 0.018);
        p2.position.set(0.74, 0.56, -0.1); p2.rotation.set(-0.2, -0.32, -0.06); g.add(p2);
        break;
      }

      case 'coffee_table': {
        [[-0.5, -0.26], [0.5, -0.26], [-0.5, 0.26], [0.5, 0.26]].forEach(([x, z]) => {
          const l = cyl(0.026, 0.018, 0.4, 10, P.darkMetal); l.position.set(x, 0.2, z); g.add(l);
        });
        const shelf = rbox(1.06, 0.03, 0.58, P.oakFloor, 0.03, 0.008); shelf.position.y = 0.16; g.add(shelf);
        const top = rbox(1.2, 0.055, 0.68, variant % 2 ? P.whiteMarble : P.oakFloor, 0.04, 0.014); top.position.y = 0.41; g.add(top);
        // subtle decorative book on top
        const bk = rbox(0.24, 0.032, 0.17, P.sofaCoral, 0.01, 0.004); bk.position.set(-0.24, 0.455, 0.08); bk.rotation.y = 0.25; g.add(bk);
        break;
      }

      case 'desk': {
        const top = rbox(1.42, 0.05, 0.72, P.lightWood, 0.03, 0.012); top.position.y = 0.74; g.add(top);
        [-0.64, 0.64].forEach(x => {
          const panel = rbox(0.04, 0.72, 0.64, P.darkMetal, 0.015, 0.006); panel.position.set(x, 0.36, 0); g.add(panel);
        });
        const drawer = rbox(0.4, 0.28, 0.62, P.walnutWood, 0.02, 0.008); drawer.position.set(0.42, 0.56, 0); g.add(drawer);
        [0.62, 0.49].forEach(y => {
          const handle = rbox(0.14, 0.02, 0.03, P.brass, 0.008, 0.003); handle.position.set(0.42, y, 0.32); g.add(handle);
        });
        break;
      }

      case 'bed': {
        const frame = rbox(1.86, 0.24, 2.18, P.walnutWood, 0.04, 0.015); frame.position.y = 0.18; g.add(frame);
        const head = rbox(1.9, 1.02, 0.12, variant % 2 ? P.sofaNavy : P.sofaCream, 0.06, 0.02); head.position.set(0, 0.58, -1.03); g.add(head);
        const mattress = rbox(1.74, 0.24, 2.02, P.ceramicWhite, 0.06, 0.025); mattress.position.set(0, 0.38, 0.02); g.add(mattress);
        const blanket = rbox(1.78, 0.12, 1.38, variant % 2 ? P.bedBlue : P.sofaTeal, 0.06, 0.025); blanket.position.set(0, 0.49, 0.32); g.add(blanket);
        const fold = rbox(1.76, 0.08, 0.24, P.sofaCream, 0.04, 0.018); fold.position.set(0, 0.52, -0.3); g.add(fold);
        [-0.44, 0.44].forEach(x => {
          const pil = rbox(0.66, 0.16, 0.42, P.ceramicWhite, 0.07, 0.025); pil.position.set(x, 0.56, -0.72); pil.rotation.x = 0.14; g.add(pil);
        });
        [[-0.86, -1.0], [0.86, -1.0], [-0.86, 1.0], [0.86, 1.0]].forEach(([x, z]) => {
          const leg = cyl(0.032, 0.022, 0.1, 8, P.brass); leg.position.set(x, 0.05, z); g.add(leg);
        });
        break;
      }

      case 'tv': {
        const stand = rbox(1.36, 0.42, 0.42, P.walnutWood, 0.03, 0.012); stand.position.y = 0.21; g.add(stand);
        const trim = box(1.3, 0.03, 0.43, P.brass); trim.position.y = 0.42; g.add(trim);
        const neck = box(0.14, 0.16, 0.08, P.darkMetal); neck.position.set(0, 0.5, -0.02); g.add(neck);
        const base = rbox(0.48, 0.025, 0.24, P.darkMetal, 0.01, 0.005); base.position.set(0, 0.435, -0.02); g.add(base);
        const bezel = rbox(1.24, 0.72, 0.045, P.matteBlack, 0.02, 0.008); bezel.position.set(0, 0.88, -0.02); g.add(bezel);
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.64), P.screenTV);
        screen.position.set(0, 0.88, 0.006); g.add(screen);
        break;
      }

      case 'fridge': {
        const body = rbox(0.84, 1.88, 0.76, P.brushedSteel, 0.04, 0.018); body.position.y = 0.94; g.add(body);
        const topDoor = rbox(0.8, 0.62, 0.05, P.chrome, 0.03, 0.012); topDoor.position.set(0, 1.54, 0.39); g.add(topDoor);
        const botDoor = rbox(0.8, 1.16, 0.05, P.chrome, 0.03, 0.012); botDoor.position.set(0, 0.62, 0.39); g.add(botDoor);
        const seam = box(0.82, 0.02, 0.06, P.darkMetal); seam.position.set(0, 1.22, 0.39); g.add(seam);
        const h1 = cyl(0.015, 0.015, 0.34, 8, P.darkMetal); h1.position.set(0.3, 1.54, 0.44); g.add(h1);
        const h2 = cyl(0.015, 0.015, 0.46, 8, P.darkMetal); h2.position.set(0.3, 0.9, 0.44); g.add(h2);
        const disp = box(0.2, 0.24, 0.02, P.matteBlack); disp.position.set(-0.2, 0.95, 0.42); g.add(disp);
        break;
      }

      case 'washer': {
        const body = rbox(0.66, 0.86, 0.64, P.ceramicWhite, 0.03, 0.014); body.position.y = 0.43; g.add(body);
        const panel = box(0.64, 0.14, 0.02, P.slateWall); panel.position.set(0, 0.78, 0.32); g.add(panel);
        const dial = cyl(0.032, 0.032, 0.03, 14, P.chrome); dial.rotation.x = Math.PI / 2; dial.position.set(0, 0.78, 0.34); g.add(dial);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.032, 12, 24), P.chrome); ring.position.set(0, 0.41, 0.325); g.add(ring);
        const drum = cyl(0.18, 0.18, 0.04, 20, P.darkMetal); drum.rotation.x = Math.PI / 2; drum.position.set(0, 0.41, 0.31); g.add(drum);
        const glass = cyl(0.175, 0.175, 0.02, 20, P.glass); glass.rotation.x = Math.PI / 2; glass.position.set(0, 0.41, 0.335); g.add(glass);
        break;
      }

      case 'microwave': {
        const body = rbox(0.52, 0.3, 0.38, P.brushedSteel, 0.025, 0.01); body.position.y = 0.15; g.add(body);
        const win = box(0.32, 0.2, 0.02, P.matteBlack); win.position.set(-0.06, 0.15, 0.19); g.add(win);
        const pad = box(0.1, 0.22, 0.02, P.darkMetal); pad.position.set(0.18, 0.15, 0.19); g.add(pad);
        const hnd = box(0.02, 0.18, 0.03, P.chrome); hnd.position.set(0.08, 0.15, 0.205); g.add(hnd);
        break;
      }

      case 'bottle': {
        const mat = new THREE.MeshPhysicalMaterial({ color: variant % 2 ? '#38bdf8' : '#10b981', roughness: 0.14, metalness: 0.05, clearcoat: 0.9 });
        const b = cyl(0.065, 0.065, 0.24, 16, mat); b.position.y = 0.12; g.add(b);
        const neck = cyl(0.028, 0.062, 0.06, 14, mat); neck.position.y = 0.27; g.add(neck);
        const cap = cyl(0.03, 0.03, 0.035, 14, P.ceramicWhite); cap.position.y = 0.315; g.add(cap);
        const label = cyl(0.067, 0.067, 0.08, 16, P.ceramicWhite); label.position.y = 0.12; g.add(label);
        break;
      }

      case 'mug': {
        const m = variant % 2 ? P.ceramicWhite : P.sofaCoral;
        const body = cyl(0.06, 0.052, 0.13, 16, m); body.position.y = 0.065; g.add(body);
        const rim = cyl(0.052, 0.052, 0.015, 16, P.walnutWood); rim.position.y = 0.125; g.add(rim);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.01, 8, 14, Math.PI), m);
        handle.position.set(0.056, 0.065, 0); handle.rotation.z = -Math.PI / 2; g.add(handle);
        break;
      }

      case 'plate': {
        const p1 = cyl(0.18, 0.13, 0.035, 22, P.ceramicWhite); p1.position.y = 0.018; g.add(p1);
        const p2 = cyl(0.16, 0.16, 0.008, 22, variant % 2 ? P.sofaTeal : P.brass); p2.position.y = 0.036; g.add(p2);
        const p3 = cyl(0.14, 0.14, 0.01, 22, P.ceramicWhite); p3.position.y = 0.038; g.add(p3);
        break;
      }

      case 'kettle': {
        const body = cyl(0.085, 0.11, 0.2, 18, P.chrome); body.position.y = 0.1; g.add(body);
        const base = cyl(0.112, 0.115, 0.028, 18, P.matteBlack); base.position.y = 0.014; g.add(base);
        const lid = cyl(0.04, 0.082, 0.035, 16, P.matteBlack); lid.position.y = 0.215; g.add(lid);
        const spout = cyl(0.018, 0.028, 0.1, 10, P.chrome); spout.position.set(-0.1, 0.16, 0); spout.rotation.z = 0.65; g.add(spout);
        const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 14, Math.PI), P.matteBlack);
        hnd.position.set(0.095, 0.11, 0); hnd.rotation.z = -Math.PI / 2; g.add(hnd);
        break;
      }

      case 'flower_pot': {
        const pot = cyl(0.24, 0.17, 0.36, 16, P.terracotta); pot.position.y = 0.18; g.add(pot);
        const rim = cyl(0.26, 0.25, 0.055, 16, P.terracotta); rim.position.y = 0.355; g.add(rim);
        const soil = cyl(0.22, 0.22, 0.04, 16, P.walnutWood); soil.position.y = 0.365; g.add(soil);
        const stem = cyl(0.035, 0.05, 0.45, 10, P.walnutWood); stem.position.y = 0.56; g.add(stem);
        const clusters = [
          [0, 0.92, 0, 0.26, P.foliage],
          [-0.18, 0.82, 0.1, 0.19, P.foliageBright],
          [0.18, 0.86, -0.08, 0.2, P.foliageBright],
          [0.06, 1.04, 0.08, 0.18, P.foliageBright],
          [-0.08, 0.88, -0.16, 0.17, P.foliage]
        ];
        clusters.forEach(([x, y, z, r, mat]) => {
          const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
          leaf.position.set(x, y, z); leaf.scale.set(1.1, 0.85, 1.1); g.add(leaf);
        });
        break;
      }

      case 'small_plant': {
        const pot = cyl(0.11, 0.085, 0.15, 14, P.ceramicWhite); pot.position.y = 0.075; g.add(pot);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 8), i % 2 ? P.foliage : P.foliageBright);
          leaf.position.set(Math.cos(a) * 0.05, 0.19, Math.sin(a) * 0.05);
          leaf.rotation.z = -Math.cos(a) * 0.35;
          leaf.rotation.x = Math.sin(a) * 0.35;
          g.add(leaf);
        }
        break;
      }

      case 'dustbin': {
        const body = cyl(0.19, 0.155, 0.5, 18, P.brushedSteel); body.position.y = 0.25; g.add(body);
        const base = cyl(0.165, 0.165, 0.03, 18, P.matteBlack); base.position.y = 0.015; g.add(base);
        const lid = cyl(0.198, 0.2, 0.05, 18, P.matteBlack); lid.position.y = 0.52; g.add(lid);
        const pedal = box(0.1, 0.025, 0.07, P.matteBlack); pedal.position.set(0, 0.03, 0.18); g.add(pedal);
        break;
      }

      case 'fan': {
        const base = cyl(0.22, 0.24, 0.05, 20, P.matteBlack); base.position.y = 0.025; g.add(base);
        const pole = cyl(0.022, 0.03, 0.92, 12, P.chrome); pole.position.y = 0.49; g.add(pole);
        const motor = cyl(0.06, 0.06, 0.14, 14, P.ceramicWhite); motor.rotation.x = Math.PI / 2; motor.position.set(0, 0.98, -0.04); g.add(motor);
        const cage = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 8, 24), P.chrome); cage.position.set(0, 0.98, 0.05); g.add(cage);
        const hub = cyl(0.04, 0.04, 0.05, 12, P.sofaTeal); hub.rotation.x = Math.PI / 2; hub.position.set(0, 0.98, 0.05); g.add(hub);
        for (let i = 0; i < 4; i++) {
          const b = rbox(0.08, 0.18, 0.012, P.sofaTeal, 0.03, 0.004);
          const a = (i / 4) * Math.PI * 2;
          b.position.set(Math.cos(a) * 0.11, 0.98 + Math.sin(a) * 0.11, 0.045);
          b.rotation.z = a + Math.PI / 2; g.add(b);
        }
        break;
      }

      case 'lamp': {
        const base = cyl(0.11, 0.13, 0.06, 16, P.brass); base.position.y = 0.03; g.add(base);
        const stem = cyl(0.024, 0.05, 0.28, 12, P.ceramicWhite); stem.position.y = 0.19; g.add(stem);
        const shadeMat = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf7d', emissiveIntensity: 0.45, roughness: 0.78 });
        const shade = cyl(0.12, 0.19, 0.22, 20, shadeMat); shade.position.y = 0.42; g.add(shade);
        break;
      }

      case 'floor_lamp': {
        const base = cyl(0.22, 0.24, 0.045, 20, P.whiteMarble); base.position.y = 0.022; g.add(base);
        const pole = cyl(0.02, 0.024, 1.48, 12, P.brass); pole.position.y = 0.76; g.add(pole);
        const shadeMat = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd285', emissiveIntensity: 0.55, roughness: 0.75 });
        const shade = cyl(0.14, 0.24, 0.28, 22, shadeMat); shade.position.y = 1.52; g.add(shade);
        break;
      }

      case 'box': {
        const s = 0.46;
        const b = box(s, s * 0.92, s, variant % 2 ? P.cardboard : P.cardboardPlain); b.position.y = s * 0.46; g.add(b);
        break;
      }

      case 'crate': {
        const core = box(0.68, 0.66, 0.68, P.lightWood); core.position.y = 0.33; g.add(core);
        [0.05, 0.61].forEach(y => {
          const trim = box(0.74, 0.07, 0.74, P.walnutWood); trim.position.y = y; g.add(trim);
        });
        [[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]].forEach(([x, z]) => {
          const post = box(0.08, 0.68, 0.08, P.walnutWood); post.position.set(x, 0.34, z); g.add(post);
        });
        break;
      }

      case 'books': {
        const colors = [P.sofaCoral, P.sofaNavy, P.sofaTeal, P.brass];
        for (let i = 0; i < 4; i++) {
          const bk = rbox(0.28 - i * 0.015, 0.055, 0.21, colors[i], 0.01, 0.004);
          bk.position.set(0, 0.028 + i * 0.058, 0);
          bk.rotation.y = (i - 1.5) * 0.14;
          g.add(bk);
          const pages = box(0.25 - i * 0.015, 0.042, 0.18, P.ceramicWhite);
          pages.position.set(0.012, 0.028 + i * 0.058, 0.008);
          pages.rotation.y = (i - 1.5) * 0.14;
          g.add(pages);
        }
        break;
      }

      case 'laptop': {
        const base = rbox(0.36, 0.02, 0.25, P.brushedSteel, 0.01, 0.004); base.position.y = 0.01; g.add(base);
        const kb = box(0.31, 0.006, 0.14, P.matteBlack); kb.position.set(0, 0.022, -0.02); g.add(kb);
        const lid = rbox(0.36, 0.24, 0.014, P.brushedSteel, 0.01, 0.004);
        lid.position.set(0, 0.135, -0.135); lid.rotation.x = -0.22; g.add(lid);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), P.screenCode);
        scr.position.set(0, 0.135, -0.125); scr.rotation.x = -0.22; g.add(scr);
        break;
      }

      case 'clock': {
        const body = rbox(0.26, 0.28, 0.12, P.walnutWood, 0.04, 0.012); body.position.y = 0.14; g.add(body);
        const face = cyl(0.095, 0.095, 0.02, 20, P.ceramicWhite); face.rotation.x = Math.PI / 2; face.position.set(0, 0.15, 0.06); g.add(face);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 22), P.brass); rim.position.set(0, 0.15, 0.068); g.add(rim);
        const h1 = box(0.012, 0.06, 0.01, P.matteBlack); h1.position.set(0, 0.17, 0.075); g.add(h1);
        const h2 = box(0.05, 0.01, 0.01, P.matteBlack); h2.position.set(0.02, 0.15, 0.075); g.add(h2);
        break;
      }

      case 'suitcase': {
        const body = rbox(0.44, 0.56, 0.24, variant % 2 ? P.leatherBrown : P.sofaNavy, 0.05, 0.018); body.position.y = 0.32; g.add(body);
        const band = box(0.45, 0.03, 0.25, P.brass); band.position.y = 0.32; g.add(band);
        [[-0.14, -0.06], [0.14, -0.06], [-0.14, 0.06], [0.14, 0.06]].forEach(([x, z]) => {
          const w = cyl(0.03, 0.03, 0.028, 12, P.matteBlack); w.rotation.z = Math.PI / 2; w.position.set(x, 0.03, z); g.add(w);
        });
        const handle = box(0.16, 0.16, 0.024, P.chrome); handle.position.set(0, 0.65, 0); g.add(handle);
        break;
      }

      case 'filing_cabinet': {
        const body = rbox(0.56, 1.24, 0.56, P.slateWall, 0.02, 0.01); body.position.y = 0.62; g.add(body);
        [0.2, 0.5, 0.8, 1.08].forEach(y => {
          const front = rbox(0.5, 0.25, 0.03, P.brushedSteel, 0.01, 0.005); front.position.set(0, y, 0.285); g.add(front);
          const pull = box(0.14, 0.022, 0.03, P.darkMetal); pull.position.set(0, y + 0.05, 0.31); g.add(pull);
        });
        break;
      }

      case 'barrel': {
        const mat = variant % 3 === 0 ? P.containerRed : variant % 3 === 1 ? P.containerBlue : P.containerOrange;
        const body = cyl(0.29, 0.29, 0.9, 22, mat); body.position.y = 0.45; g.add(body);
        [0.08, 0.36, 0.62, 0.88].forEach(y => {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(0.292, 0.018, 8, 24), mat);
          rib.rotation.x = Math.PI / 2; rib.position.y = y; g.add(rib);
        });
        break;
      }

      case 'printer': {
        const body = rbox(0.54, 0.28, 0.42, P.ceramicWhite, 0.03, 0.012); body.position.y = 0.14; g.add(body);
        const top = rbox(0.52, 0.08, 0.4, P.slateWall, 0.02, 0.008); top.position.y = 0.31; g.add(top);
        const tray = box(0.32, 0.03, 0.2, P.matteBlack); tray.position.set(0, 0.09, 0.22); g.add(tray);
        const paper = box(0.24, 0.015, 0.18, P.ceramicWhite); paper.position.set(0, 0.11, 0.24); g.add(paper);
        break;
      }

      case 'vase': {
        const pts = [
          new THREE.Vector2(0.08, 0), new THREE.Vector2(0.14, 0.12),
          new THREE.Vector2(0.15, 0.26), new THREE.Vector2(0.065, 0.38),
          new THREE.Vector2(0.085, 0.48), new THREE.Vector2(0.07, 0.49)
        ];
        const vMat = variant % 2 ? P.sofaTeal : P.ceramicWhite;
        const vase = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), vMat);
        g.add(vase);
        break;
      }

      case 'cash_register': {
        const base = rbox(0.46, 0.14, 0.42, P.matteBlack, 0.02, 0.008); base.position.y = 0.07; g.add(base);
        const stand = cyl(0.035, 0.04, 0.24, 12, P.darkMetal); stand.position.set(0, 0.24, -0.06); g.add(stand);
        const mon = rbox(0.34, 0.24, 0.035, P.matteBlack, 0.015, 0.006); mon.position.set(0, 0.38, -0.04); mon.rotation.x = -0.25; g.add(mon);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.19), P.screenOffice);
        scr.position.set(0, 0.38, -0.018); scr.rotation.x = -0.25; g.add(scr);
        break;
      }

      default: {
        const b = rbox(0.48, 0.48, 0.48, P.cardboard, 0.03, 0.01); b.position.y = 0.24; g.add(b);
      }
    }

    return shadow(g, true, true);
  }

  return { CATALOG, getMeta, create };
})();
