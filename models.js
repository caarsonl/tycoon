// 2.5D Procedural Machine Models, Belts, Ores & 2D Blueprint Floor Generator
// Uses shared geometry/material caches to keep GPU memory flat and prevent leaks.
(function () {
  const geoCache = new Map();
  const matCache = new Map();
  const beltTexCache = new Map();
  const beltOffset = { value: 0 };

  function getGeo(key, factory) {
    if (!geoCache.has(key)) geoCache.set(key, factory());
    return geoCache.get(key);
  }

  function getMat(color, opts = {}) {
    const emissive = opts.emissive || 0x000000;
    const emissiveIntensity = opts.emissiveIntensity || 0;
    const metalness = opts.metalness ?? 0.32;
    const roughness = opts.roughness ?? 0.52;
    const opacity = opts.opacity ?? 1;
    const transparent = opacity < 1 || !!opts.transparent;
    const basic = !!opts.basic;
    const key = `${basic ? "B" : "S"}|${color}|${emissive}|${emissiveIntensity.toFixed(2)}|${metalness.toFixed(2)}|${roughness.toFixed(2)}|${opacity.toFixed(2)}|${transparent ? 1 : 0}`;
    if (matCache.has(key)) return matCache.get(key);
    let mat;
    if (basic) {
      mat = new THREE.MeshBasicMaterial({
        color,
        transparent,
        opacity,
        depthWrite: opacity >= 0.95
      });
    } else {
      mat = new THREE.MeshStandardMaterial({
        color,
        emissive,
        emissiveIntensity,
        metalness,
        roughness,
        transparent,
        opacity
      });
    }
    matCache.set(key, mat);
    return mat;
  }

  // Deterministic pseudo-random helper from variant integer
  function hash(n) {
    let x = Math.sin((n + 1) * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function box(w, d, h, color, x = 0, y = 0, z = h / 2, opts = {}) {
    const g = getGeo(`box:${w.toFixed(3)}:${d.toFixed(3)}:${h.toFixed(3)}`, () => new THREE.BoxGeometry(w, d, h));
    const m = new THREE.Mesh(g, getMat(color, opts));
    m.position.set(x, y, z);
    return m;
  }

  function cyl(rt, rb, h, seg, color, x = 0, y = 0, z = h / 2, opts = {}) {
    const g = getGeo(`cyl:${rt.toFixed(3)}:${rb.toFixed(3)}:${h.toFixed(3)}:${seg}`, () => {
      const geo = new THREE.CylinderGeometry(rt, rb, h, seg);
      geo.rotateX(Math.PI / 2); // Align cylinder height with +Z
      return geo;
    });
    const m = new THREE.Mesh(g, getMat(color, opts));
    m.position.set(x, y, z);
    return m;
  }

  function cone(r, h, seg, color, x = 0, y = 0, z = h / 2, opts = {}) {
    return cyl(0.01, r, h, seg, color, x, y, z, opts);
  }

  function sphere(r, seg, color, x = 0, y = 0, z = r, opts = {}) {
    const g = getGeo(`sph:${r.toFixed(3)}:${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)));
    const m = new THREE.Mesh(g, getMat(color, opts));
    m.position.set(x, y, z);
    return m;
  }

  function octa(r, color, x = 0, y = 0, z = r, opts = {}) {
    const g = getGeo(`oct:${r.toFixed(3)}`, () => new THREE.OctahedronGeometry(r, 0));
    const m = new THREE.Mesh(g, getMat(color, opts));
    m.position.set(x, y, z);
    return m;
  }

  function torus(r, tube, color, x = 0, y = 0, z = r, opts = {}) {
    const g = getGeo(`tor:${r.toFixed(3)}:${tube.toFixed(3)}`, () => new THREE.TorusGeometry(r, tube, 8, 18));
    const m = new THREE.Mesh(g, getMat(color, opts));
    m.position.set(x, y, z);
    return m;
  }

  // Shared 2D animated belt texture per tier color
  function getBeltTexture(hexColor, kind = "straight") {
    const key = `${hexColor}:${kind}`;
    if (beltTexCache.has(key)) return beltTexCache.get(key);

    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const hex = "#" + hexColor.toString(16).padStart(6, "0");

    // Dark rubber tread base
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, 128, 128);

    // Subtle tread slats
    ctx.fillStyle = "#1e293b";
    for (let x = 0; x < 128; x += 16) {
      ctx.fillRect(x, 0, 6, 128);
    }

    // Center highlight strip
    ctx.fillStyle = hex + "33";
    ctx.fillRect(0, 44, 128, 40);

    // Chevrons pointing Right (+X)
    ctx.fillStyle = hex;
    for (let i = 0; i < 2; i++) {
      const ox = 10 + i * 64;
      ctx.beginPath();
      ctx.moveTo(ox, 20);
      ctx.lineTo(ox + 28, 64);
      ctx.lineTo(ox, 108);
      ctx.lineTo(ox + 16, 108);
      ctx.lineTo(ox + 44, 64);
      ctx.lineTo(ox + 16, 20);
      ctx.closePath();
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearFilter;
    beltTexCache.set(key, tex);
    return tex;
  }

  function addContactShadow(group, sx = 0.92, sy = 0.92, opacity = 0.34) {
    const g = getGeo(`sh:${sx.toFixed(2)}:${sy.toFixed(2)}`, () => new THREE.PlaneGeometry(sx, sy));
    const m = new THREE.Mesh(g, getMat(0x020617, { basic: true, opacity }));
    m.position.set(0.03, -0.04, 0.008);
    group.add(m);
  }

  function addRarityPlate(group, item) {
    let borderCol = 0x334155;
    if (item.rarity === "retired") borderCol = 0xf59e0b;
    else if (item.rarity === "transcendent") borderCol = 0xc084fc;
    else if (item.rarity === "special") borderCol = 0xf472b6;
    const plate = box(0.92, 0.92, 0.05, 0x1e293b, 0, 0, 0.025, { roughness: 0.72, metalness: 0.2 });
    group.add(plate);
    if (item.rarity !== "standard") {
      const trim = box(0.96, 0.96, 0.025, borderCol, 0, 0, 0.015, {
        emissive: borderCol,
        emissiveIntensity: 0.45,
        metalness: 0.5,
        roughness: 0.35
      });
      group.add(trim);
    }
  }

  function buildBeltDeck(group, color, hasSideRails = true) {
    const tex = getBeltTexture(color, "straight");
    const matKey = `beltDeck:${color}`;
    let topMat = matCache.get(matKey);
    if (!topMat) {
      topMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.65,
        metalness: 0.25
      });
      matCache.set(matKey, topMat);
    }
    const deckGeo = getGeo("beltDeckGeo", () => new THREE.PlaneGeometry(0.98, 0.64));
    const deck = new THREE.Mesh(deckGeo, topMat);
    deck.position.set(0, 0, 0.085);
    group.add(deck);

    // Solid raised belt body beneath deck
    group.add(box(0.98, 0.72, 0.08, 0x1e293b, 0, 0, 0.04, { metalness: 0.3, roughness: 0.6 }));

    if (hasSideRails) {
      group.add(box(0.98, 0.08, 0.14, 0x475569, 0, 0.36, 0.07, { metalness: 0.55, roughness: 0.4 }));
      group.add(box(0.98, 0.08, 0.14, 0x475569, 0, -0.36, 0.07, { metalness: 0.55, roughness: 0.4 }));
      // Colored rail stripe
      group.add(box(0.92, 0.03, 0.03, color, 0, 0.36, 0.145, { emissive: color, emissiveIntensity: 0.3 }));
      group.add(box(0.92, 0.03, 0.03, color, 0, -0.36, 0.145, { emissive: color, emissiveIntensity: 0.3 }));
    }
  }

  function buildDropperMesh(item, anim) {
    const g = new THREE.Group();
    const col = item.color;
    const acc = item.accentColor || col;
    const oreCol = item.oreColor || 0xffffff;
    const v = item.variant || 0;
    const r1 = hash(v);
    const r2 = hash(v + 37);
    const r3 = hash(v + 91);
    const arch = item.archetype || "chute";
    const dark = 0x1e293b;
    const steel = 0x64748b;

    addContactShadow(g, 0.94, 0.94, 0.38);
    addRarityPlate(g, item);

    // Body group recoils along -X when dropping
    const body = new THREE.Group();
    g.add(body);
    anim.recoilGroup = body;

    // Shared output nozzle (slightly varies by archetype)
    const addNozzle = (z = 0.24, radius = 0.16, dual = false) => {
      if (dual) {
        for (const sy of [-0.18, 0.18]) {
          const nz = cyl(radius * 0.85, radius, 0.34, 8, steel, 0.36, sy, z, { metalness: 0.65, roughness: 0.3 });
          nz.rotation.y = Math.PI / 2;
          body.add(nz);
          const ring = cyl(radius * 1.05, radius * 1.05, 0.05, 8, acc, 0.48, sy, z, { emissive: acc, emissiveIntensity: 0.35 });
          ring.rotation.y = Math.PI / 2;
          body.add(ring);
        }
      } else {
        const nz = cyl(radius * 0.78, radius * 1.05, 0.36, 8, steel, 0.35, 0, z, { metalness: 0.65, roughness: 0.3 });
        nz.rotation.y = Math.PI / 2;
        body.add(nz);
        const lip = cyl(radius * 0.95, radius * 0.95, 0.05, 8, acc, 0.5, 0, z, { emissive: acc, emissiveIntensity: 0.35 });
        lip.rotation.y = Math.PI / 2;
        body.add(lip);
      }
    };

    if (arch === "chute") {
      const h = 0.56 + r1 * 0.2;
      body.add(box(0.62, 0.64, h, col, -0.1, 0, 0.05 + h / 2));
      body.add(box(0.66, 0.68, 0.07, steel, -0.1, 0, 0.05 + h));
      body.add(box(0.32, 0.32, 0.14, oreCol, -0.1, 0, 0.1 + h, { emissive: oreCol, emissiveIntensity: 0.25 }));
      addNozzle(0.24, 0.14 + r2 * 0.03);
    } else if (arch === "hopper") {
      // 4 legs + inverted tapered hopper
      for (const sx of [-0.34, 0.14]) {
        for (const sy of [-0.26, 0.26]) {
          body.add(box(0.08, 0.08, 0.42, steel, sx, sy, 0.25));
        }
      }
      body.add(cyl(0.34, 0.12, 0.44, 6, col, -0.1, 0, 0.54, { metalness: 0.4 }));
      body.add(cyl(0.38, 0.34, 0.09, 6, acc, -0.1, 0, 0.78, { emissive: acc, emissiveIntensity: 0.2 }));
      body.add(sphere(0.14, 8, oreCol, -0.1, 0, 0.84, { emissive: oreCol, emissiveIntensity: 0.3 }));
      addNozzle(0.22, 0.14);
    } else if (arch === "drill") {
      body.add(box(0.66, 0.68, 0.22, dark, -0.08, 0, 0.15));
      // Twin gantry legs
      body.add(box(0.12, 0.12, 0.72, steel, -0.22, -0.26, 0.42));
      body.add(box(0.12, 0.12, 0.72, steel, -0.22, 0.26, 0.42));
      body.add(box(0.26, 0.64, 0.14, col, -0.22, 0, 0.78));
      const drill = cyl(0.04, 0.2, 0.58, 6, acc, -0.12, 0, 0.46, { metalness: 0.75, roughness: 0.25 });
      drill.rotation.x = Math.PI;
      body.add(drill);
      anim.spinners.push({ obj: drill, axis: "z", speed: 4.5 + r1 * 2 });
      body.add(octa(0.12, oreCol, -0.12, 0, 0.9, { emissive: oreCol, emissiveIntensity: 0.4 }));
      addNozzle(0.2, 0.14);
    } else if (arch === "press") {
      body.add(box(0.7, 0.72, 0.18, dark, -0.08, 0, 0.14));
      body.add(box(0.14, 0.12, 0.68, col, -0.12, -0.3, 0.48));
      body.add(box(0.14, 0.12, 0.68, col, -0.12, 0.3, 0.48));
      body.add(box(0.32, 0.72, 0.14, col, -0.12, 0, 0.8));
      const ram = box(0.28, 0.42, 0.24, acc, -0.12, 0, 0.5, { metalness: 0.7, roughness: 0.3 });
      body.add(ram);
      anim.pistons.push({ obj: ram, baseZ: 0.5, amp: 0.12, speed: 3.5 + r2 * 1.5 });
      body.add(box(0.16, 0.3, 0.1, oreCol, -0.12, 0, 0.26, { emissive: oreCol, emissiveIntensity: 0.25 }));
      addNozzle(0.2, 0.15);
    } else if (arch === "magma") {
      body.add(cyl(0.28, 0.36, 0.52, 8, dark, -0.1, 0, 0.3, { roughness: 0.8 }));
      body.add(cyl(0.26, 0.28, 0.12, 8, col, -0.1, 0, 0.58));
      // Glowing magma crown pool
      body.add(cyl(0.2, 0.2, 0.08, 10, oreCol, -0.1, 0, 0.64, { emissive: 0xff5500, emissiveIntensity: 0.85 }));
      // Tall chimney
      body.add(cyl(0.08, 0.12, 0.46, 8, steel, -0.26, 0.2, 0.74));
      body.add(box(0.24, 0.26, 0.22, 0xff5500, 0.12, 0, 0.28, { emissive: 0xf97316, emissiveIntensity: 0.7 }));
      addNozzle(0.2, 0.15);
    } else if (arch === "cryo") {
      body.add(box(0.64, 0.64, 0.16, dark, -0.1, 0, 0.12));
      body.add(cyl(0.24, 0.24, 0.62, 12, 0xe0f2fe, -0.1, 0, 0.5, { transparent: true, opacity: 0.55, metalness: 0.2, roughness: 0.15 }));
      const core = octa(0.14, oreCol, -0.1, 0, 0.52, { emissive: 0x38bdf8, emissiveIntensity: 0.8 });
      body.add(core);
      anim.spinners.push({ obj: core, axis: "z", speed: 2.2 });
      anim.bobbers.push({ obj: core, baseZ: 0.52, amp: 0.05, speed: 3 });
      // Cooling fins
      for (const ang of [0, 1, 2, 3]) {
        const fin = box(0.05, 0.22, 0.54, col, -0.1 + Math.cos(ang * 1.57) * 0.28, Math.sin(ang * 1.57) * 0.28, 0.46);
        fin.rotation.z = ang * 1.57;
        body.add(fin);
      }
      body.add(cyl(0.26, 0.26, 0.08, 12, col, -0.1, 0, 0.84));
      addNozzle(0.2, 0.14);
    } else if (arch === "tesla") {
      body.add(box(0.68, 0.68, 0.18, dark, -0.08, 0, 0.14));
      body.add(cyl(0.12, 0.18, 0.68, 10, steel, -0.12, 0, 0.54, { metalness: 0.7 }));
      for (let i = 0; i < 3; i++) {
        body.add(torus(0.18 + i * 0.03, 0.035, col, -0.12, 0, 0.36 + i * 0.16, { emissive: col, emissiveIntensity: 0.5 }));
      }
      const orb = sphere(0.15, 10, acc, -0.12, 0, 0.96, { emissive: acc, emissiveIntensity: 0.9 });
      body.add(orb);
      anim.pulses.push({ obj: orb, base: 1, amp: 0.16, speed: 5 });
      addNozzle(0.22, 0.14);
    } else if (arch === "reactor") {
      body.add(cyl(0.32, 0.36, 0.56, 12, col, -0.1, 0, 0.32, { metalness: 0.45 }));
      body.add(cyl(0.34, 0.34, 0.08, 12, dark, -0.1, 0, 0.36));
      body.add(cyl(0.22, 0.26, 0.2, 10, acc, -0.1, 0, 0.68, { emissive: acc, emissiveIntensity: 0.65 }));
      // Glowing fuel rods
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        body.add(cyl(0.045, 0.045, 0.5, 6, oreCol, -0.1 + Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.42, { emissive: oreCol, emissiveIntensity: 0.75 }));
      }
      addNozzle(0.22, 0.15);
    } else if (arch === "laser") {
      body.add(box(0.68, 0.7, 0.16, dark, -0.08, 0, 0.12));
      body.add(box(0.14, 0.14, 0.58, col, -0.18, -0.22, 0.45));
      body.add(box(0.14, 0.14, 0.58, col, -0.18, 0.22, 0.45));
      const prism = octa(0.17, oreCol, -0.06, 0, 0.64, { emissive: acc, emissiveIntensity: 0.85 });
      body.add(prism);
      anim.spinners.push({ obj: prism, axis: "z", speed: 2.8 });
      // Laser barrel
      const barrel = cyl(0.07, 0.1, 0.44, 8, steel, 0.18, 0, 0.5, { metalness: 0.75 });
      barrel.rotation.y = Math.PI / 2;
      body.add(barrel);
      const beam = cyl(0.03, 0.03, 0.36, 6, acc, 0.4, 0, 0.42, { basic: true, opacity: 0.75 });
      beam.rotation.y = Math.PI / 2;
      body.add(beam);
      addNozzle(0.2, 0.13);
    } else if (arch === "crystal") {
      body.add(cyl(0.32, 0.38, 0.24, 7, 0x334155, -0.1, 0, 0.16, { roughness: 0.85 }));
      const mainCry = octa(0.24, oreCol, -0.1, 0, 0.54, { emissive: col, emissiveIntensity: 0.55 });
      mainCry.scale.set(0.75, 0.75, 1.5);
      body.add(mainCry);
      anim.spinners.push({ obj: mainCry, axis: "z", speed: 1.4 + r1 });
      const s1 = octa(0.13, acc, -0.26, 0.18, 0.42, { emissive: acc, emissiveIntensity: 0.5 });
      s1.rotation.z = 0.4;
      s1.rotation.x = -0.3;
      body.add(s1);
      const s2 = octa(0.12, col, 0.04, -0.2, 0.38, { emissive: col, emissiveIntensity: 0.5 });
      s2.rotation.y = 0.35;
      body.add(s2);
      addNozzle(0.22, 0.14);
    } else if (arch === "solar") {
      body.add(box(0.62, 0.62, 0.18, dark, -0.1, 0, 0.13));
      const sun = sphere(0.21, 12, oreCol, -0.1, 0, 0.62, { emissive: col, emissiveIntensity: 0.95 });
      body.add(sun);
      anim.pulses.push({ obj: sun, base: 1, amp: 0.12, speed: 3.5 });
      const ring1 = torus(0.34, 0.03, acc, -0.1, 0, 0.62, { emissive: acc, emissiveIntensity: 0.7 });
      ring1.rotation.x = Math.PI / 3;
      body.add(ring1);
      anim.spinners.push({ obj: ring1, axis: "z", speed: 1.8 });
      const ring2 = torus(0.29, 0.025, 0xfef08a, -0.1, 0, 0.62, { emissive: 0xfde047, emissiveIntensity: 0.6 });
      ring2.rotation.y = Math.PI / 3;
      body.add(ring2);
      anim.spinners.push({ obj: ring2, axis: "x", speed: -2.2 });
      addNozzle(0.22, 0.15);
    } else if (arch === "nebula") {
      body.add(cyl(0.28, 0.34, 0.2, 10, dark, -0.1, 0, 0.14));
      const core = sphere(0.18, 12, oreCol, -0.1, 0, 0.64, { emissive: col, emissiveIntensity: 0.9 });
      body.add(core);
      anim.bobbers.push({ obj: core, baseZ: 0.64, amp: 0.06, speed: 2.5 });
      const ring = torus(0.32, 0.045, acc, -0.1, 0, 0.6, { emissive: acc, emissiveIntensity: 0.75 });
      ring.rotation.x = 0.55;
      body.add(ring);
      anim.spinners.push({ obj: ring, axis: "z", speed: 2.8 });
      addNozzle(0.22, 0.15);
    } else if (arch === "void") {
      body.add(box(0.36, 0.72, 0.84, 0x0f172a, -0.14, 0, 0.46, { metalness: 0.6, roughness: 0.3 }));
      const portal = torus(0.26, 0.045, col, 0.05, 0, 0.5, { emissive: acc, emissiveIntensity: 0.95 });
      portal.rotation.y = Math.PI / 2;
      body.add(portal);
      anim.spinners.push({ obj: portal, axis: "x", speed: 3.2 });
      const inner = cyl(0.22, 0.22, 0.03, 14, 0x090418, 0.05, 0, 0.5, { emissive: col, emissiveIntensity: 0.45 });
      inner.rotation.y = Math.PI / 2;
      body.add(inner);
      addNozzle(0.22, 0.14);
    } else if (arch === "relic") {
      body.add(box(0.76, 0.76, 0.18, 0x78350f, -0.06, 0, 0.13));
      body.add(box(0.62, 0.62, 0.42, col, -0.1, 0, 0.42, { metalness: 0.72, roughness: 0.25 }));
      body.add(cone(0.4, 0.34, 4, acc, -0.1, 0, 0.8, { metalness: 0.8, roughness: 0.2, emissive: col, emissiveIntensity: 0.3 }));
      const gem = octa(0.13, 0xffffff, -0.1, 0, 1.06, { emissive: 0xfde047, emissiveIntensity: 0.9 });
      body.add(gem);
      anim.spinners.push({ obj: gem, axis: "z", speed: 2.5 });
      addNozzle(0.22, 0.16);
    } else if (arch === "astral") {
      body.add(cyl(0.3, 0.36, 0.24, 8, 0x3b0764, -0.1, 0, 0.16, { metalness: 0.6 }));
      // Swept wings
      for (const s of [-1, 1]) {
        const wing = box(0.24, 0.08, 0.72, col, -0.18, s * 0.32, 0.58, { emissive: col, emissiveIntensity: 0.45 });
        wing.rotation.x = s * 0.28;
        body.add(wing);
      }
      const core = octa(0.2, oreCol, -0.08, 0, 0.66, { emissive: acc, emissiveIntensity: 0.95 });
      body.add(core);
      anim.spinners.push({ obj: core, axis: "z", speed: 3.2 });
      const halo = torus(0.3, 0.03, 0xfef08a, -0.08, 0, 0.95, { emissive: 0xfde047, emissiveIntensity: 0.8 });
      body.add(halo);
      anim.bobbers.push({ obj: halo, baseZ: 0.95, amp: 0.04, speed: 3 });
      addNozzle(0.22, 0.16);
    } else if (arch === "dual") {
      body.add(box(0.6, 0.84, 0.58, col, -0.14, 0, 0.34, { metalness: 0.45 }));
      body.add(box(0.36, 0.7, 0.14, acc, -0.14, 0, 0.7, { emissive: acc, emissiveIntensity: 0.4 }));
      body.add(sphere(0.11, 8, oreCol, -0.14, -0.18, 0.8, { emissive: oreCol, emissiveIntensity: 0.6 }));
      body.add(sphere(0.11, 8, oreCol, -0.14, 0.18, 0.8, { emissive: oreCol, emissiveIntensity: 0.6 }));
      addNozzle(0.22, 0.12, true);
    } else if (arch === "volatile") {
      body.add(cyl(0.3, 0.32, 0.54, 10, 0x881337, -0.1, 0, 0.32));
      body.add(torus(0.32, 0.04, 0xfacc15, -0.1, 0, 0.4, { emissive: 0xf59e0b, emissiveIntensity: 0.55 }));
      const core = sphere(0.19, 10, acc, -0.1, 0, 0.72, { emissive: 0xf43f5e, emissiveIntensity: 0.95 });
      body.add(core);
      anim.pulses.push({ obj: core, base: 1, amp: 0.22, speed: 6.5 });
      addNozzle(0.22, 0.15);
    } else if (arch === "jackpot") {
      body.add(box(0.76, 0.76, 0.52, 0xd97706, -0.08, 0, 0.31, { metalness: 0.8, roughness: 0.2 }));
      body.add(box(0.8, 0.8, 0.09, 0xfef08a, -0.08, 0, 0.58, { emissive: 0xfacc15, emissiveIntensity: 0.4 }));
      const star = octa(0.24, 0xfef08a, -0.08, 0, 0.92, { emissive: 0xf59e0b, emissiveIntensity: 0.9 });
      body.add(star);
      anim.spinners.push({ obj: star, axis: "z", speed: 3.4 });
      anim.bobbers.push({ obj: star, baseZ: 0.92, amp: 0.06, speed: 3.2 });
      for (const sy of [-0.3, 0.3]) {
        body.add(sphere(0.08, 8, 0xffffff, 0.22, sy, 0.68, { emissive: 0xfacc15, emissiveIntensity: 0.8 }));
      }
      addNozzle(0.24, 0.17);
    } else {
      body.add(box(0.62, 0.64, 0.58, col, -0.1, 0, 0.34));
      addNozzle(0.24, 0.15);
    }

    // Deterministic per-ID procedural add-ons so every single dropper looks unique
    if (r1 > 0.38) {
      // Side exhaust/feed pipe
      const side = r2 > 0.5 ? 1 : -1;
      body.add(cyl(0.055, 0.065, 0.36 + r3 * 0.24, 6, acc, -0.26, side * 0.34, 0.36 + r3 * 0.1));
    }
    if (r2 > 0.52) {
      // Status beacon on corner
      const beacon = sphere(0.06, 6, oreCol, -0.32, r1 > 0.5 ? -0.28 : 0.28, 0.68 + r3 * 0.18, {
        emissive: oreCol,
        emissiveIntensity: 0.85
      });
      body.add(beacon);
      anim.pulses.push({ obj: beacon, base: 1, amp: 0.25, speed: 2.5 + r1 * 3 });
    }
    if (r3 > 0.62 && item.tier >= 3) {
      // Secondary accent collar or antenna
      body.add(box(0.06, 0.72, 0.07, acc, -0.12, 0, 0.42 + r1 * 0.16, { emissive: acc, emissiveIntensity: 0.25 }));
    }

    return g;
  }

  function buildUpgraderMesh(item, anim) {
    const g = new THREE.Group();
    const col = item.color;
    const acc = item.accentColor || col;
    const arch = item.archetype || "arch";
    const v = item.variant || 0;
    const r1 = hash(v + 11);
    const steel = 0x64748b;
    const dark = 0x1e293b;

    addContactShadow(g, 0.94, 0.94, 0.32);
    addRarityPlate(g, item);
    buildBeltDeck(g, col, true);

    // Gate flash plane toggled briefly on upgrade
    const flashGeo = getGeo("upgFlash", () => new THREE.PlaneGeometry(0.14, 0.64));
    const flashMat = new THREE.MeshBasicMaterial({
      color: acc,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const flash = new THREE.Mesh(flashGeo, flashMat);
    flash.rotation.y = Math.PI / 2;
    flash.position.set(0, 0, 0.38);
    g.add(flash);
    anim.flashMesh = flash;
    anim.flashBaseOpacity = arch === "laser" || arch === "cryo" || arch === "spray" ? 0.38 : 0.22;
    anim.disposables.push(flashMat);

    if (arch === "tunnel") {
      g.add(box(0.68, 0.14, 0.56, dark, 0, -0.36, 0.32));
      g.add(box(0.68, 0.14, 0.56, dark, 0, 0.36, 0.32));
      g.add(box(0.72, 0.86, 0.16, col, 0, 0, 0.62, { metalness: 0.45 }));
      g.add(box(0.54, 0.88, 0.08, acc, 0, 0, 0.44, { emissive: acc, emissiveIntensity: 0.45 }));
    } else if (arch === "coil") {
      for (const ox of [-0.18, 0.18]) {
        const ring = torus(0.37, 0.055, col, ox, 0, 0.36, { emissive: acc, emissiveIntensity: 0.45, metalness: 0.7 });
        ring.rotation.y = Math.PI / 2;
        g.add(ring);
        anim.pulses.push({ obj: ring, base: 1, amp: 0.05, speed: 4 + ox * 3 });
      }
      g.add(box(0.52, 0.12, 0.12, steel, 0, -0.36, 0.12));
      g.add(box(0.52, 0.12, 0.12, steel, 0, 0.36, 0.12));
    } else if (arch === "laser") {
      g.add(box(0.16, 0.14, 0.68, dark, 0, -0.38, 0.38));
      g.add(box(0.16, 0.14, 0.68, dark, 0, 0.38, 0.38));
      g.add(box(0.22, 0.88, 0.12, col, 0, 0, 0.72));
      const emitter = octa(0.13, acc, 0, 0, 0.62, { emissive: acc, emissiveIntensity: 0.9 });
      g.add(emitter);
      anim.spinners.push({ obj: emitter, axis: "z", speed: 3 });
    } else if (arch === "cryo") {
      for (const sy of [-0.36, 0.36]) {
        g.add(cyl(0.12, 0.15, 0.64, 8, 0xe0f2fe, 0, sy, 0.36, { transparent: true, opacity: 0.7 }));
        g.add(cyl(0.14, 0.14, 0.08, 8, col, 0, sy, 0.68, { emissive: acc, emissiveIntensity: 0.4 }));
      }
      g.add(box(0.18, 0.82, 0.09, acc, 0, 0, 0.66, { emissive: 0x38bdf8, emissiveIntensity: 0.5 }));
    } else if (arch === "press") {
      g.add(box(0.2, 0.14, 0.66, steel, 0, -0.38, 0.37));
      g.add(box(0.2, 0.14, 0.66, steel, 0, 0.38, 0.37));
      g.add(box(0.32, 0.9, 0.14, col, 0, 0, 0.72));
      const ram = box(0.24, 0.58, 0.16, acc, 0, 0, 0.54, { metalness: 0.7, emissive: acc, emissiveIntensity: 0.25 });
      g.add(ram);
      anim.pistons.push({ obj: ram, baseZ: 0.54, amp: 0.1, speed: 3.8 + r1 });
    } else if (arch === "spray") {
      g.add(box(0.12, 0.12, 0.58, steel, 0, -0.38, 0.33));
      g.add(box(0.12, 0.12, 0.58, steel, 0, 0.38, 0.33));
      g.add(box(0.18, 0.88, 0.1, col, 0, 0, 0.64));
      for (const sy of [-0.22, 0, 0.22]) {
        g.add(cone(0.06, 0.1, 6, acc, 0, sy, 0.56, { emissive: acc, emissiveIntensity: 0.4 }));
      }
    } else if (arch === "portal") {
      const ring = torus(0.42, 0.06, col, 0, 0, 0.42, { emissive: acc, emissiveIntensity: 0.8 });
      ring.rotation.y = Math.PI / 2;
      g.add(ring);
      anim.spinners.push({ obj: ring, axis: "x", speed: 2.4 });
      for (const sy of [-0.39, 0.39]) {
        g.add(octa(0.1, acc, 0, sy, 0.74, { emissive: acc, emissiveIntensity: 0.8 }));
      }
    } else if (arch === "roller") {
      g.add(box(0.32, 0.14, 0.44, dark, 0, -0.38, 0.26));
      g.add(box(0.32, 0.14, 0.44, dark, 0, 0.38, 0.26));
      const drum = cyl(0.13, 0.13, 0.64, 10, col, 0, 0, 0.44, { metalness: 0.6, emissive: acc, emissiveIntensity: 0.2 });
      drum.rotation.x = Math.PI / 2;
      g.add(drum);
      anim.spinners.push({ obj: drum, axis: "y", speed: 5.5 });
    } else {
      // classic glowing arch
      g.add(box(0.24, 0.16, 0.54, col, 0, -0.36, 0.32));
      g.add(box(0.24, 0.16, 0.54, col, 0, 0.36, 0.32));
      g.add(box(0.3, 0.88, 0.16, acc, 0, 0, 0.64, { emissive: col, emissiveIntensity: 0.4 }));
    }

    // Small variant signifier on top
    if (r1 > 0.45 && item.tier >= 2) {
      g.add(sphere(0.065, 6, acc, 0, 0, 0.84, { emissive: acc, emissiveIntensity: 0.85 }));
    }

    return g;
  }

  function buildMelterMesh(item, anim) {
    const g = new THREE.Group();
    const col = item.color;
    const acc = item.accentColor || col;
    const arch = item.archetype || "furnace";
    const dark = 0x1e293b;
    const steel = 0x475569;

    addContactShadow(g, 0.96, 0.96, 0.4);
    addRarityPlate(g, item);

    if (arch === "pit") {
      g.add(box(0.86, 0.86, 0.24, 0x334155, 0, 0, 0.16, { roughness: 0.85 }));
      const lava = box(0.62, 0.62, 0.1, col, 0, 0, 0.27, { emissive: acc, emissiveIntensity: 0.9 });
      g.add(lava);
      anim.pulses.push({ obj: lava, base: 1, amp: 0.04, speed: 3.5 });
      for (const sx of [-0.36, 0.36]) {
        for (const sy of [-0.36, 0.36]) {
          g.add(box(0.14, 0.14, 0.34, dark, sx, sy, 0.22));
        }
      }
    } else if (arch === "kiln") {
      g.add(cyl(0.28, 0.42, 0.54, 8, col, 0, 0, 0.31, { roughness: 0.72 }));
      g.add(cyl(0.12, 0.16, 0.26, 8, dark, 0, 0, 0.68));
      g.add(box(0.22, 0.3, 0.26, acc, -0.32, 0, 0.22, { emissive: 0xff6600, emissiveIntensity: 0.9 }));
      g.add(cyl(0.08, 0.08, 0.08, 8, acc, 0, 0, 0.82, { emissive: acc, emissiveIntensity: 0.8 }));
    } else if (arch === "vat") {
      g.add(cyl(0.4, 0.32, 0.48, 12, steel, 0, 0, 0.28, { metalness: 0.65 }));
      g.add(torus(0.39, 0.055, col, 0, 0, 0.52, { metalness: 0.55 }));
      const pool = cyl(0.34, 0.34, 0.06, 12, acc, 0, 0, 0.5, { emissive: col, emissiveIntensity: 0.95 });
      g.add(pool);
      anim.pulses.push({ obj: pool, base: 1, amp: 0.05, speed: 4.2 });
    } else if (arch === "tower") {
      g.add(box(0.76, 0.76, 0.2, dark, 0, 0, 0.14));
      g.add(cyl(0.18, 0.3, 0.78, 8, col, 0, 0, 0.58, { metalness: 0.5 }));
      const crown = torus(0.28, 0.04, acc, 0, 0, 0.84, { emissive: acc, emissiveIntensity: 0.85 });
      g.add(crown);
      anim.spinners.push({ obj: crown, axis: "z", speed: 2.2 });
      g.add(sphere(0.14, 10, 0xffffff, 0, 0, 1.02, { emissive: acc, emissiveIntensity: 0.95 }));
    } else if (arch === "reactor") {
      g.add(cyl(0.38, 0.4, 0.42, 10, dark, 0, 0, 0.26));
      g.add(torus(0.36, 0.06, col, 0, 0, 0.46, { emissive: col, emissiveIntensity: 0.6 }));
      const core = sphere(0.2, 10, acc, 0, 0, 0.56, { emissive: acc, emissiveIntensity: 0.95 });
      g.add(core);
      anim.pulses.push({ obj: core, base: 1, amp: 0.14, speed: 4.8 });
    } else if (arch === "blackhole") {
      g.add(cyl(0.42, 0.42, 0.12, 12, 0x0f172a, 0, 0, 0.1));
      const horizon = sphere(0.24, 12, 0x020617, 0, 0, 0.44, { roughness: 0.1, metalness: 0.9 });
      g.add(horizon);
      const accDisk = torus(0.37, 0.055, acc, 0, 0, 0.44, { emissive: col, emissiveIntensity: 0.95 });
      accDisk.rotation.x = 0.55;
      g.add(accDisk);
      anim.spinners.push({ obj: accDisk, axis: "z", speed: 3.6 });
    } else if (arch === "cryo") {
      g.add(cyl(0.4, 0.42, 0.22, 6, 0x0f172a, 0, 0, 0.16));
      const shard = octa(0.28, 0x38bdf8, 0, 0, 0.54, { emissive: acc, emissiveIntensity: 0.7 });
      g.add(shard);
      anim.spinners.push({ obj: shard, axis: "z", speed: 1.9 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        g.add(cone(0.08, 0.34, 4, col, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.36, { emissive: 0x22d3ee, emissiveIntensity: 0.5 }));
      }
    } else if (arch === "altar") {
      g.add(box(0.86, 0.86, 0.16, 0x3b0764, 0, 0, 0.12));
      g.add(box(0.64, 0.64, 0.2, 0x6d28d9, 0, 0, 0.28));
      for (const sx of [-0.34, 0.34]) {
        for (const sy of [-0.34, 0.34]) {
          g.add(cyl(0.055, 0.07, 0.62, 6, 0xfde047, sx, sy, 0.42, { metalness: 0.8, emissive: 0xf59e0b, emissiveIntensity: 0.35 }));
        }
      }
      const gem = octa(0.22, 0xffffff, 0, 0, 0.76, { emissive: acc, emissiveIntensity: 1.0 });
      g.add(gem);
      anim.spinners.push({ obj: gem, axis: "z", speed: 3.0 });
      anim.bobbers.push({ obj: gem, baseZ: 0.76, amp: 0.07, speed: 3.2 });
    } else {
      // furnace
      g.add(box(0.78, 0.78, 0.48, col, 0, 0, 0.28, { metalness: 0.4 }));
      g.add(box(0.82, 0.82, 0.08, dark, 0, 0, 0.54));
      g.add(box(0.22, 0.42, 0.28, acc, -0.34, 0, 0.24, { emissive: 0xff5500, emissiveIntensity: 0.9 }));
      g.add(cyl(0.11, 0.14, 0.38, 8, steel, 0.18, 0.2, 0.72));
      g.add(cyl(0.24, 0.24, 0.07, 10, acc, 0, 0, 0.58, { emissive: col, emissiveIntensity: 0.75 }));
    }

    return g;
  }

  function buildSpecialBeltMesh(item, anim) {
    const g = new THREE.Group();
    const col = item.color;
    addContactShadow(g, 0.96, 0.96, 0.3);
    addRarityPlate(g, item);

    if (item.id === "belt_split") {
      buildBeltDeck(g, col, false);
      // Side exit aprons (+Y and -Y)
      g.add(box(0.56, 0.98, 0.08, 0x1e293b, 0, 0, 0.04));
      g.add(box(0.46, 0.94, 0.03, col, 0, 0, 0.095, { emissive: col, emissiveIntensity: 0.35 }));
      // Split deflector wedge
      const wedge = cone(0.24, 0.24, 4, 0xfef08a, -0.04, 0, 0.22, { emissive: 0xf59e0b, emissiveIntensity: 0.4 });
      wedge.rotation.z = Math.PI / 4;
      g.add(wedge);
    } else if (item.id === "belt_merge") {
      buildBeltDeck(g, col, false);
      g.add(box(0.62, 0.98, 0.08, 0x1e293b, 0, 0, 0.04));
      g.add(box(0.16, 0.22, 0.18, col, -0.26, 0.36, 0.18, { emissive: col, emissiveIntensity: 0.35 }));
      g.add(box(0.16, 0.22, 0.18, col, -0.26, -0.36, 0.18, { emissive: col, emissiveIntensity: 0.35 }));
      g.add(box(0.44, 0.12, 0.08, 0xffffff, 0.16, 0, 0.12, { emissive: col, emissiveIntensity: 0.4 }));
    } else if (item.id === "belt_tp_in" || item.id === "belt_tp_out") {
      const isIn = item.id === "belt_tp_in";
      const glow = isIn ? 0x06b6d4 : 0xf97316;
      g.add(cyl(0.42, 0.46, 0.16, 12, 0x1e293b, 0, 0, 0.08));
      const pad = cyl(0.32, 0.32, 0.05, 12, glow, 0, 0, 0.17, { emissive: glow, emissiveIntensity: 0.9 });
      g.add(pad);
      const ring = torus(0.35, 0.04, 0xffffff, 0, 0, 0.26, { emissive: glow, emissiveIntensity: 0.9 });
      g.add(ring);
      anim.spinners.push({ obj: ring, axis: "z", speed: isIn ? 3.5 : -3.5 });
      anim.bobbers.push({ obj: ring, baseZ: 0.28, amp: 0.07, speed: 3.0 });
      const beam = cyl(0.24, 0.24, 0.6, 12, glow, 0, 0, 0.46, { basic: true, opacity: 0.22 });
      g.add(beam);
      anim.pulses.push({ obj: beam, base: 1, amp: 0.12, speed: 4.0 });
    } else {
      buildBeltDeck(g, col, true);
    }

    return g;
  }

  function createMachineMesh(item) {
    const anim = {
      recoilGroup: null,
      recoil: 0,
      spinners: [],
      pistons: [],
      bobbers: [],
      pulses: [],
      flashMesh: null,
      flashTimer: 0,
      flashBaseOpacity: 0.25,
      overclockRing: null,
      disposables: []
    };

    let group;
    if (item.category === "belt") {
      group = buildSpecialBeltMesh(item, anim);
    } else if (item.category === "dropper") {
      group = buildDropperMesh(item, anim);
    } else if (item.category === "upgrader") {
      group = buildUpgraderMesh(item, anim);
    } else if (item.category === "melter") {
      group = buildMelterMesh(item, anim);
    } else {
      group = new THREE.Group();
      group.add(box(0.8, 0.8, 0.4, item.color || 0x38bdf8));
    }

    // Shared overclock halo ring (shown only while overclocked)
    const ocGeo = getGeo("ocRing", () => new THREE.TorusGeometry(0.49, 0.032, 6, 24));
    const ocMat = getMat(0xfacc15, { basic: true, opacity: 0.92 });
    const ocRing = new THREE.Mesh(ocGeo, ocMat);
    ocRing.position.set(0, 0, 0.06);
    ocRing.visible = false;
    group.add(ocRing);
    anim.overclockRing = ocRing;

    return { mesh: group, anim };
  }

  function animateMachine(anim, dt, time, overclockLeft, lowPower) {
    if (!anim) return;
    if (anim.recoil > 0 && anim.recoilGroup) {
      anim.recoil = Math.max(0, anim.recoil - dt * 5.2);
      anim.recoilGroup.position.x = -Math.sin(anim.recoil * Math.PI) * 0.1;
    }
    if (anim.flashTimer > 0 && anim.flashMesh) {
      anim.flashTimer = Math.max(0, anim.flashTimer - dt * 4);
      anim.flashMesh.material.opacity = anim.flashBaseOpacity + anim.flashTimer * 0.65;
    }
    if (anim.overclockRing) {
      anim.overclockRing.visible = overclockLeft > 0;
      if (overclockLeft > 0) {
        const s = 0.96 + Math.sin(time * 12) * 0.06;
        anim.overclockRing.scale.set(s, s, 1);
      }
    }
    if (lowPower) return;
    const speedBoost = overclockLeft > 0 ? 2.2 : 1;
    for (let i = 0; i < anim.spinners.length; i++) {
      const s = anim.spinners[i];
      s.obj.rotation[s.axis] += s.speed * speedBoost * dt;
    }
    for (let i = 0; i < anim.pistons.length; i++) {
      const p = anim.pistons[i];
      p.obj.position.z = p.baseZ + Math.sin(time * p.speed * speedBoost) * p.amp;
    }
    for (let i = 0; i < anim.bobbers.length; i++) {
      const b = anim.bobbers[i];
      b.obj.position.z = b.baseZ + Math.sin(time * b.speed * speedBoost) * b.amp;
    }
    for (let i = 0; i < anim.pulses.length; i++) {
      const p = anim.pulses[i];
      const sc = p.base + Math.sin(time * p.speed * speedBoost) * p.amp;
      p.obj.scale.set(sc, sc, sc);
    }
  }

  function updateBeltTextures(dt, mult = 1) {
    beltOffset.value = (beltOffset.value - dt * 0.95 * mult) % 1;
    beltTexCache.forEach((tex) => {
      tex.offset.x = beltOffset.value;
    });
  }

  function getOreGeometry(shape) {
    if (shape === "ingot") return getGeo("ore:ingot", () => new THREE.BoxGeometry(0.32, 0.2, 0.14));
    if (shape === "crystal") return getGeo("ore:crystal", () => new THREE.OctahedronGeometry(0.18, 0));
    if (shape === "cylinder") return getGeo("ore:cyl", () => {
      const g = new THREE.CylinderGeometry(0.14, 0.16, 0.18, 8);
      g.rotateX(Math.PI / 2);
      return g;
    });
    if (shape === "orb") return getGeo("ore:orb", () => new THREE.SphereGeometry(0.15, 8, 6));
    if (shape === "star") return getGeo("ore:star", () => new THREE.OctahedronGeometry(0.2, 0));
    return getGeo("ore:cube", () => new THREE.BoxGeometry(0.24, 0.24, 0.24));
  }

  function getOreMaterial(colorHex, radiant = false) {
    if (radiant) {
      return getMat(0x5eead4, { emissive: 0x2dd4bf, emissiveIntensity: 0.75, metalness: 0.55, roughness: 0.2 });
    }
    return getMat(colorHex, { emissive: colorHex, emissiveIntensity: 0.16, metalness: 0.35, roughness: 0.38 });
  }

  function getParticleGeometry() {
    return getGeo("particle", () => new THREE.OctahedronGeometry(0.065, 0));
  }

  // Flat 2D Blueprint / Industrial Grid Floor Texture
  function createBlueprintFloorTexture(gridW, gridH) {
    const tilePx = 64;
    const canvas = document.createElement("canvas");
    canvas.width = gridW * tilePx;
    canvas.height = gridH * tilePx;
    const ctx = canvas.getContext("2d");

    // Clean flat 2D industrial blueprint slate base
    ctx.fillStyle = "#0e1726";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle alternating blueprint checkerboard
    for (let y = 0; y < gridH; y++) {
      for (let x = 0; x < gridW; x++) {
        if ((x + y) % 2 === 0) {
          ctx.fillStyle = "#111c2d";
          ctx.fillRect(x * tilePx, y * tilePx, tilePx, tilePx);
        }
      }
    }

    // Center assembly zone subtle tint
    ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(2 * tilePx, 2 * tilePx, (gridW - 4) * tilePx, (gridH - 4) * tilePx);
    ctx.setLineDash([]);

    // Minor grid lines
    ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= gridW; x++) {
      ctx.beginPath();
      ctx.moveTo(x * tilePx, 0);
      ctx.lineTo(x * tilePx, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= gridH; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * tilePx);
      ctx.lineTo(canvas.width, y * tilePx);
      ctx.stroke();
    }

    // Major 4x4 blueprint lines
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= gridW; x += 4) {
      ctx.beginPath();
      ctx.moveTo(x * tilePx, 0);
      ctx.lineTo(x * tilePx, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= gridH; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y * tilePx);
      ctx.lineTo(canvas.width, y * tilePx);
      ctx.stroke();
    }

    // Corner rivets / crosshairs
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 2;
    for (let y = 4; y < gridH; y += 4) {
      for (let x = 4; x < gridW; x += 4) {
        const px = x * tilePx;
        const py = y * tilePx;
        ctx.beginPath();
        ctx.moveTo(px - 6, py);
        ctx.lineTo(px + 6, py);
        ctx.moveTo(px, py - 6);
        ctx.lineTo(px, py + 6);
        ctx.stroke();
      }
    }

    // Outer hazard blueprint frame
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.anisotropy = 4;
    return tex;
  }

  function disposeMachine(anim) {
    if (!anim || !anim.disposables) return;
    for (let i = 0; i < anim.disposables.length; i++) {
      try { anim.disposables[i].dispose(); } catch (_) {}
    }
    anim.disposables.length = 0;
  }

  window.Models = {
    createMachineMesh,
    animateMachine,
    disposeMachine,
    updateBeltTextures,
    getOreGeometry,
    getOreMaterial,
    getParticleGeometry,
    createBlueprintFloorTexture,
    getMat
  };
})();
