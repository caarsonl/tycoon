(() => {
  const GRID_W = 24;
  const GRID_H = 16;
  const MAX_VALUE = 1e305;
  const SAVE_KEY = "ore_forge_2d_save_v1";

  const DIRS = [
    { dx: 1, dy: 0 },   // 0: Right
    { dx: 0, dy: 1 },   // 1: Up
    { dx: -1, dy: 0 },  // 2: Left
    { dx: 0, dy: -1 }   // 3: Down
  ];

  const BELTS = [
    { id: "belt_1", category: "belt", name: "Basic Conveyor", tier: 1, rarity: "standard", currency: "cash", cost: 10, speed: 1.8, color: 0x475569, desc: "Moves ores at 1.8 tiles/sec." },
    { id: "belt_2", category: "belt", name: "Fast Conveyor", tier: 3, rarity: "standard", currency: "cash", cost: 2500, speed: 3.4, color: 0x0284c7, desc: "Moves ores at 3.4 tiles/sec." },
    { id: "belt_3", category: "belt", name: "Hyper Conveyor", tier: 6, rarity: "standard", currency: "cash", cost: 5e6, speed: 5.5, color: 0x9333ea, desc: "Moves ores at 5.5 tiles/sec." },
    { id: "belt_4", category: "belt", name: "Quantum Belt", tier: 11, rarity: "retired", currency: "rp", cost: 1, speed: 8.5, color: 0xf59e0b, desc: "Retired Belt: 8.5 tiles/sec." }
  ];

  const ALL_ITEMS = [...BELTS, ...window.DROPPERS, ...window.UPGRADERS, ...window.MELTERS];
  const ITEM_MAP = new Map(ALL_ITEMS.map((item) => [item.id, item]));

  // Game State
  let state = createFreshState();

  function createFreshState() {
    return {
      cash: 150,
      retirements: 0,
      rp: 0,
      transcendences: 0,
      ts: 0,
      perks: {
        beltSpeed: 0,    // +20% belt speed per level
        dropSpeed: 0,    // +15% faster droppers per level
        oreCap: 0,       // +50 max ores per level
        rpBoost: 0       // +50% RP gain per level
      },
      inventory: {
        belt_1: 10,
        drop_1: 1,
        upg_1: 1,
        melt_1: 1
      },
      vault: {}, // Permanent inventory preserved across Retire/Transcend (Transcendent & Special items)
      grid: {}   // "x,y" -> { id, dir }
    };
  }

  // Runtime Variables
  let currentCategory = "belt";
  let selectedItemId = null;
  let selectedDir = 0;
  let demolishMode = false;
  let hoverTile = { gx: -1, gy: -1 };
  let ores = [];
  let particles = [];
  let machineRuntime = new Map(); // "x,y" -> { timer, mesh, count }
  let recentEarnings = [];
  let isPanning = false;
  let panStart = { x: 0, y: 0 };
  let camPos = { x: GRID_W / 2, y: GRID_H / 2 };
  let zoom = 1.05;
  const keysHeld = {};

  // Three.js Setup
  const container = document.getElementById("canvas-container");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d12);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100);
  camera.position.set(camPos.x, camPos.y, 20);
  camera.lookAt(camPos.x, camPos.y, 0);

  const materialCache = new Map();
  const unitPlane = new THREE.PlaneGeometry(0.94, 0.94);
  const oreGeoSquare = new THREE.PlaneGeometry(0.32, 0.32);
  const oreGeoDiamond = new THREE.CircleGeometry(0.22, 4);
  const particleGeo = new THREE.CircleGeometry(0.09, 6);

  // Build 2D Grid Floor
  function buildGridFloor() {
    const floorGroup = new THREE.Group();
    const bgMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(GRID_W, GRID_H), bgMat);
    bgMesh.position.set(GRID_W / 2, GRID_H / 2, -0.05);
    floorGroup.add(bgMesh);

    const lineMat = new THREE.LineBasicMaterial({ color: 0x1f2937 });
    const pts = [];
    for (let x = 0; x <= GRID_W; x++) {
      pts.push(new THREE.Vector3(x, 0, 0), new THREE.Vector3(x, GRID_H, 0));
    }
    for (let y = 0; y <= GRID_H; y++) {
      pts.push(new THREE.Vector3(0, y, 0), new THREE.Vector3(GRID_W, y, 0));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    floorGroup.add(new THREE.LineSegments(geo, lineMat));
    scene.add(floorGroup);
  }

  // Ghost Placement Preview
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
  const ghostMesh = new THREE.Mesh(unitPlane, ghostMat);
  ghostMesh.position.z = 0.5;
  ghostMesh.visible = false;
  scene.add(ghostMesh);

  // Procedural 2D Canvas Textures for Machines
  function getMachineMaterial(item) {
    if (materialCache.has(item.id)) return materialCache.get(item.id);

    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const hex = "#" + item.color.toString(16).padStart(6, "0");

    // Base Tile
    ctx.fillStyle = "#161e2e";
    ctx.fillRect(0, 0, 128, 128);

    // Rarity Border
    let borderCol = hex;
    if (item.rarity === "retired") borderCol = "#f59e0b";
    if (item.rarity === "transcendent") borderCol = "#c084fc";
    if (item.rarity === "special") borderCol = "#f472b6";

    ctx.strokeStyle = borderCol;
    ctx.lineWidth = item.rarity === "standard" ? 6 : 10;
    ctx.strokeRect(5, 5, 118, 118);

    if (item.category === "belt") {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(10, 18, 108, 92);
      ctx.fillStyle = hex;
      // Chevrons pointing Right (+X)
      for (let i = 0; i < 3; i++) {
        const ox = 24 + i * 32;
        ctx.beginPath();
        ctx.moveTo(ox, 34);
        ctx.lineTo(ox + 22, 64);
        ctx.lineTo(ox, 94);
        ctx.lineTo(ox + 10, 94);
        ctx.lineTo(ox + 32, 64);
        ctx.lineTo(ox + 10, 34);
        ctx.closePath();
        ctx.fill();
      }
    } else if (item.category === "dropper") {
      ctx.fillStyle = hex;
      ctx.fillRect(16, 22, 72, 84);
      // Output nozzle pointing Right (+X)
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(88, 42, 28, 44);
      // Ore core indicator
      ctx.fillStyle = "#" + item.oreColor.toString(16).padStart(6, "0");
      ctx.beginPath();
      ctx.arc(52, 64, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (item.category === "upgrader") {
      // Belt base
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(8, 28, 112, 72);
      // Glowing laser gate arches (top & bottom rails)
      ctx.fillStyle = hex;
      ctx.fillRect(36, 10, 56, 22);
      ctx.fillRect(36, 96, 56, 22);
      // Center beam
      ctx.fillStyle = hex + "66";
      ctx.fillRect(50, 32, 28, 64);
      // Direction arrow
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(52, 48);
      ctx.lineTo(80, 64);
      ctx.lineTo(52, 80);
      ctx.closePath();
      ctx.fill();
    } else if (item.category === "melter") {
      // Glowing furnace pit
      const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 52);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.35, hex);
      grad.addColorStop(1, "#1e1b2e");
      ctx.fillStyle = grad;
      ctx.fillRect(14, 14, 100, 100);
      ctx.strokeStyle = "#ffffffaa";
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, 80, 80);
      ctx.fillStyle = "#00000088";
      ctx.font = "bold 36px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("$", 64, 66);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    materialCache.set(item.id, mat);
    return mat;
  }

  // Formatting & Math Helpers
  function formatMoney(n) {
    if (!Number.isFinite(n)) return "$MAX";
    if (n < 1000) return "$" + Math.floor(n).toLocaleString();
    const suffixes = [
      "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc",
      "Ud", "Dd", "Td", "Qad", "Qid", "Sxd", "Spd", "Ocd", "Nod", "Vg"
    ];
    const exp = Math.floor(Math.log10(n) / 3);
    if (exp - 1 < suffixes.length) {
      return "$" + (n / Math.pow(10, exp * 3)).toFixed(2) + suffixes[exp - 1];
    }
    return "$" + n.toExponential(2);
  }

  function getGlobalMultiplier() {
    const retireMult = 1 + state.retirements * 2.5 + Math.pow(1.4, Math.min(state.retirements, 40)) - 1;
    const transcendMult = Math.pow(12, state.transcendences);
    return retireMult * transcendMult;
  }

  function getMaxOres() {
    return 250 + state.perks.oreCap * 50;
  }

  function getRetireCost() {
    return 1e9 * Math.pow(18, state.retirements);
  }

  function getTranscendReq() {
    return 10 + state.transcendences * 5;
  }

  function getOwnedCount(id) {
    return (state.inventory[id] || 0) + (state.vault[id] || 0);
  }

  function addOwned(id, qty = 1) {
    const item = ITEM_MAP.get(id);
    if (item && (item.rarity === "transcendent" || item.rarity === "special")) {
      state.vault[id] = (state.vault[id] || 0) + qty;
    } else {
      state.inventory[id] = (state.inventory[id] || 0) + qty;
    }
  }

  function consumeOwned(id) {
    if ((state.inventory[id] || 0) > 0) {
      state.inventory[id]--;
      return true;
    }
    if ((state.vault[id] || 0) > 0) {
      state.vault[id]--;
      return true;
    }
    return false;
  }

  // Placement & Grid Management
  function placeMachineOnGrid(gx, gy, id, dir, skipInventory = false) {
    if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) return false;
    const key = `${gx},${gy}`;
    if (state.grid[key]) return false;

    const item = ITEM_MAP.get(id);
    if (!item) return false;

    if (!skipInventory) {
      if (getOwnedCount(id) <= 0) {
        if (!buyItem(id, true)) return false;
      }
      consumeOwned(id);
    }

    state.grid[key] = { id, dir };
    spawnMachineMesh(gx, gy, id, dir);
    renderCatalog();
    return true;
  }

  function spawnMachineMesh(gx, gy, id, dir) {
    const key = `${gx},${gy}`;
    const item = ITEM_MAP.get(id);
    const mesh = new THREE.Mesh(unitPlane, getMachineMaterial(item));
    mesh.position.set(gx + 0.5, gy + 0.5, 0.1);
    mesh.rotation.z = dir * (Math.PI / 2);
    scene.add(mesh);
    machineRuntime.set(key, { timer: 0, mesh, count: 0 });
  }

  function removeMachineFromGrid(gx, gy) {
    const key = `${gx},${gy}`;
    const placed = state.grid[key];
    if (!placed) return false;

    const rt = machineRuntime.get(key);
    if (rt) {
      scene.remove(rt.mesh);
      machineRuntime.delete(key);
    }
    delete state.grid[key];
    addOwned(placed.id, 1);
    renderCatalog();
    return true;
  }

  function clearAllMachines() {
    Object.keys(state.grid).forEach((key) => {
      const [gx, gy] = key.split(",").map(Number);
      removeMachineFromGrid(gx, gy);
    });
    clearAllOres();
    toast("All placed machines returned to inventory.");
  }

  function clearAllOres() {
    ores.forEach((o) => scene.remove(o.mesh));
    ores = [];
  }

  function buyItem(id, silent = false) {
    const item = ITEM_MAP.get(id);
    if (!item) return false;

    if (item.currency === "cash") {
      if (state.cash < item.cost) {
        if (!silent) toast(`Need ${formatMoney(item.cost)}!`);
        return false;
      }
      state.cash -= item.cost;
    } else if (item.currency === "rp") {
      if (state.rp < item.cost) {
        if (!silent) toast(`Need ${item.cost} Retirement Points (RP)!`);
        return false;
      }
      state.rp -= item.cost;
    } else if (item.currency === "ts") {
      if (state.ts < item.cost) {
        if (!silent) toast(`Need ${item.cost} Transcendent Shards (TS)!`);
        return false;
      }
      state.ts -= item.cost;
    }

    addOwned(id, 1);
    if (!silent) toast(`Purchased ${item.name}!`);
    renderCatalog();
    updateHUD();
    return true;
  }

  // Ore Spawning & Simulation
  function spawnOre(x, y, value, colorHex, radiant = false) {
    if (ores.length >= getMaxOres()) return null;
    const mat = new THREE.MeshBasicMaterial({ color: radiant ? 0x5eead4 : colorHex });
    const mesh = new THREE.Mesh(radiant ? oreGeoDiamond : oreGeoSquare, mat);
    mesh.position.set(x, y, 0.3);
    scene.add(mesh);

    const ore = {
      x, y,
      value: Math.min(MAX_VALUE, value),
      color: colorHex,
      radiant,
      upgrades: 0,
      used: {},
      cloned: false,
      resetUsed: false,
      lastTile: "",
      idleTime: 0,
      mesh
    };
    ores.push(ore);
    return ore;
  }

  function spawnBurst(x, y, colorHex) {
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(particleGeo, mat);
      mesh.position.set(x, y, 0.45);
      scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.4;
      particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.4
      });
    }
  }

  function applyUpgrader(ore, item) {
    const usedCount = ore.used[item.id] || 0;
    if (usedCount >= item.maxUses) return;

    if (item.special === "resetTags") {
      if (ore.resetUsed) return;
      ore.used = {};
      ore.resetUsed = true;
      ore.value = Math.min(MAX_VALUE, ore.value * item.mult);
      ore.upgrades++;
      spawnBurst(ore.x, ore.y, 0xec4899);
      return;
    }

    if (item.special === "clone") {
      if (!ore.cloned) {
        ore.cloned = true;
        ore.used[item.id] = 1;
        ore.value = Math.min(MAX_VALUE, ore.value * item.mult);
        const clone = spawnOre(ore.x - 0.14, ore.y - 0.14, ore.value, ore.color, ore.radiant);
        if (clone) {
          clone.cloned = true;
          clone.upgrades = ore.upgrades;
          clone.used = { ...ore.used };
          clone.lastTile = ore.lastTile;
        }
        spawnBurst(ore.x, ore.y, 0x06b6d4);
      }
      return;
    }

    // Cap check (unless Cap Breaker)
    if (item.special !== "capBreaker" && ore.value >= item.maxCap) return;

    let mult = item.mult;
    if (item.special === "tagScale") {
      mult = 2 + 0.75 * ore.upgrades;
    } else if (item.special === "radiantBoost") {
      mult = ore.radiant ? 100 : 5;
    } else if (item.special === "capBreaker") {
      ore.radiant = true;
      ore.mesh.geometry = oreGeoDiamond;
      ore.mesh.material.color.setHex(0x5eead4);
    }

    let nextVal = (ore.value + (item.addFlat || 0)) * mult;
    if (item.special !== "capBreaker") {
      nextVal = Math.min(item.maxCap, nextVal);
    }
    ore.value = Math.min(MAX_VALUE, nextVal);
    ore.upgrades++;
    ore.used[item.id] = usedCount + 1;
    spawnBurst(ore.x, ore.y, item.color);
  }

  function applyMelter(ore, item) {
    let mult = item.sellMult;
    let crit = false;

    if (item.special === "tagBonus") {
      mult *= 1 + 1.5 * ore.upgrades;
    } else if (item.special === "crit" && Math.random() < 0.25) {
      mult *= 25;
      crit = true;
    } else if (item.special === "rpTrickle" && Math.random() < 0.02) {
      state.rp += 1;
    } else if (item.special === "radiantBonus" && ore.radiant) {
      mult *= 50;
    } else if (item.special === "transcendScale") {
      mult *= Math.pow(5, state.transcendences + 1);
    }

    const payout = Math.min(MAX_VALUE, ore.value * mult * getGlobalMultiplier());
    state.cash = Math.min(MAX_VALUE, state.cash + payout);
    recentEarnings.push({ t: performance.now(), amt: payout });
    spawnBurst(ore.x, ore.y, crit ? 0xfef08a : 0x22c55e);
  }

  function updateSimulation(dt) {
    const dropSpeedMult = 1 + state.perks.dropSpeed * 0.15 + state.transcendences * 0.1;
    const beltSpeedMult = 1 + state.perks.beltSpeed * 0.2;
    const totalMachines = Object.keys(state.grid).length;

    // 1. Droppers
    for (const [key, placed] of Object.entries(state.grid)) {
      const item = ITEM_MAP.get(placed.id);
      if (!item || item.category !== "dropper") continue;

      const rt = machineRuntime.get(key);
      if (!rt) continue;
      rt.timer += dt * dropSpeedMult;

      if (rt.timer >= item.interval) {
        rt.timer -= item.interval;
        rt.count++;
        const [gx, gy] = key.split(",").map(Number);
        const d = DIRS[placed.dir];
        const sx = gx + 0.5 + d.dx * 0.58;
        const sy = gy + 0.5 + d.dy * 0.58;

        let val = item.oreValue;
        let radiant = false;

        if (item.special === "volatile") {
          val *= 1 + Math.random() * 14;
        } else if (item.special === "radiant") {
          radiant = true;
        } else if (item.special === "scaling") {
          val *= 1 + totalMachines;
        } else if (item.special === "jackpot" && rt.count % 5 === 0) {
          val *= 50;
          radiant = true;
        }

        spawnOre(sx, sy, val, item.oreColor, radiant);
        if (item.special === "dual") {
          spawnOre(sx - d.dy * 0.16, sy + d.dx * 0.16, val, item.oreColor, radiant);
        }
      }
    }

    // 2. Ores movement & interactions
    for (let i = ores.length - 1; i >= 0; i--) {
      const ore = ores[i];
      const gx = Math.floor(ore.x);
      const gy = Math.floor(ore.y);
      const tileKey = `${gx},${gy}`;
      const placed = state.grid[tileKey];

      if (!placed) {
        ore.idleTime += dt;
        if (ore.idleTime > 4.5 || gx < -1 || gx > GRID_W || gy < -1 || gy > GRID_H) {
          scene.remove(ore.mesh);
          ores.splice(i, 1);
        }
        continue;
      }

      const item = ITEM_MAP.get(placed.id);
      const d = DIRS[placed.dir];

      if (item.category === "melter") {
        applyMelter(ore, item);
        scene.remove(ore.mesh);
        ores.splice(i, 1);
        continue;
      }

      if (item.category === "belt" || item.category === "upgrader") {
        ore.idleTime = 0;
        const speed = (item.category === "belt" ? item.speed : 2.6) * beltSpeedMult;
        ore.x += d.dx * speed * dt;
        ore.y += d.dy * speed * dt;

        // Center-align perpendicular axis smoothly
        if (d.dx !== 0) {
          ore.y += (gy + 0.5 - ore.y) * Math.min(1, dt * 8);
        } else {
          ore.x += (gx + 0.5 - ore.x) * Math.min(1, dt * 8);
        }

        if (item.category === "upgrader" && ore.lastTile !== tileKey) {
          ore.lastTile = tileKey;
          applyUpgrader(ore, item);
        } else if (item.category === "belt") {
          ore.lastTile = tileKey;
        }
      } else {
        // Stuck on a dropper tile
        ore.idleTime += dt;
        if (ore.idleTime > 3) {
          scene.remove(ore.mesh);
          ores.splice(i, 1);
          continue;
        }
      }

      ore.mesh.position.set(ore.x, ore.y, 0.3);
      if (ore.radiant) ore.mesh.rotation.z += dt * 3;
    }

    // 3. Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
      } else {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.material.opacity = p.life * 2.2;
      }
    }
  }

  // Prestige Systems: Retirement & Transcendence
  function openRetireModal() {
    const req = getRetireCost();
    const canRetire = state.cash >= req;
    const bonusRp = canRetire
      ? Math.max(1, Math.floor((1 + Math.log10(state.cash / req) * 1.5) * (1 + state.perks.rpBoost * 0.5)))
      : 0;

    showModal("Retirement System", `
      <p style="font-size:0.84rem; color:#cbd5e1; line-height:1.5;">
        Retiring resets your <b>Cash</b>, <b>Grid</b>, and <b>Standard Shop Items</b>.<br/>
        In return, you gain <b>+1 Retirement</b>, <b>+${bonusRp} Retirement Points (RP)</b>,
        a permanent income multiplier boost, and unlock <b>Retired-Tier</b> machines.
        <br/><span style="color:#c084fc;">Transcendent & Special Vault items are always kept!</span>
      </p>
      <div class="perk-row">
        <span>Requirement</span>
        <strong style="color:${canRetire ? "#22c55e" : "#ef4444"}">${formatMoney(req)}</strong>
      </div>
      <div class="perk-row">
        <span>Current Retirements / RP</span>
        <strong style="color:#f59e0b">${state.retirements} / ${state.rp} RP</strong>
      </div>
      <button id="do-retire" class="modal-confirm" style="background:${canRetire ? "#d97706" : "#374151"};" ${canRetire ? "" : "disabled"}>
        ${canRetire ? `Retire Now (+${bonusRp} RP)` : "Not Enough Cash"}
      </button>
    `);

    const btn = document.getElementById("do-retire");
    if (btn && canRetire) {
      btn.onclick = () => {
        clearAllOres();
        Object.keys(state.grid).forEach((k) => {
          const rt = machineRuntime.get(k);
          if (rt) scene.remove(rt.mesh);
        });
        machineRuntime.clear();
        state.grid = {};

        state.retirements += 1;
        state.rp += bonusRp;
        state.cash = 250 * Math.pow(10, Math.min(state.transcendences * 2, 12));
        state.inventory = { belt_1: 12, drop_1: 1, upg_1: 1, melt_1: 1 };

        // Grant a random Retired starter gift on first retirement
        if (state.retirements === 1) {
          addOwned("drop_86", 1);
          toast("First Retirement Gift: Relic Vault Dropper!");
        } else {
          toast(`Retired! Now Retirement #${state.retirements} (+${bonusRp} RP)`);
        }

        placeStarterLine();
        closeModal();
        renderCatalog();
        updateHUD();
        saveGame();
      };
    }
  }

  function openTranscendModal() {
    const req = getTranscendReq();
    const canTranscend = state.retirements >= req;
    const rewardTs = canTranscend ? Math.max(2, Math.floor(2 + (state.retirements - req) * 0.5)) : 0;

    const perkCost = (lvl) => Math.floor(1 + lvl * 2);

    showModal("Transcendent System", `
      <p style="font-size:0.84rem; color:#cbd5e1; line-height:1.5;">
        Transcending resets <b>Cash, Grid, Shop Items, Retirements, and RP</b>.<br/>
        You gain <b>+1 Transcendence</b>, <b>+${rewardTs} Transcendent Shards (TS)</b>,
        a massive <b>12x permanent multiplier</b> per Transcendence, and unlock <b>Transcendent & Special</b> Vault items!
      </p>
      <div class="perk-row">
        <span>Requirement</span>
        <strong style="color:${canTranscend ? "#22c55e" : "#ef4444"}">${req} Retirements (Have: ${state.retirements})</strong>
      </div>
      <div class="perk-row">
        <span>Your Transcendent Shards</span>
        <strong style="color:#c084fc">${state.ts} TS</strong>
      </div>
      <h3 style="margin-top:12px; font-size:0.85rem; color:#c084fc;">Permanent Transcendent Perks</h3>
      <div class="perk-row">
        <span>Hyper Belts (+20% speed) [Lv ${state.perks.beltSpeed}]</span>
        <button class="buy-btn ts perk-buy" data-perk="beltSpeed">${perkCost(state.perks.beltSpeed)} TS</button>
      </div>
      <div class="perk-row">
        <span>Overclocked Droppers (+15% rate) [Lv ${state.perks.dropSpeed}]</span>
        <button class="buy-btn ts perk-buy" data-perk="dropSpeed">${perkCost(state.perks.dropSpeed)} TS</button>
      </div>
      <div class="perk-row">
        <span>Expanded Factory (+50 Ore Cap) [Lv ${state.perks.oreCap}]</span>
        <button class="buy-btn ts perk-buy" data-perk="oreCap">${perkCost(state.perks.oreCap)} TS</button>
      </div>
      <div class="perk-row">
        <span>Legacy Mastery (+50% RP gain) [Lv ${state.perks.rpBoost}]</span>
        <button class="buy-btn ts perk-buy" data-perk="rpBoost">${perkCost(state.perks.rpBoost)} TS</button>
      </div>
      <button id="do-transcend" class="modal-confirm" style="background:${canTranscend ? "#7c3aed" : "#374151"};" ${canTranscend ? "" : "disabled"}>
        ${canTranscend ? `Transcend Reality (+${rewardTs} TS)` : `Need ${req} Retirements`}
      </button>
    `);

    document.querySelectorAll(".perk-buy").forEach((b) => {
      b.onclick = () => {
        const key = b.dataset.perk;
        const cost = perkCost(state.perks[key]);
        if (state.ts < cost) return toast("Not enough Transcendent Shards!");
        state.ts -= cost;
        state.perks[key]++;
        toast("Transcendent Perk upgraded!");
        openTranscendModal();
        updateHUD();
        saveGame();
      };
    });

    const btn = document.getElementById("do-transcend");
    if (btn && canTranscend) {
      btn.onclick = () => {
        clearAllOres();
        Object.keys(state.grid).forEach((k) => {
          const rt = machineRuntime.get(k);
          if (rt) scene.remove(rt.mesh);
        });
        machineRuntime.clear();
        state.grid = {};

        state.transcendences += 1;
        state.ts += rewardTs;
        state.retirements = 0;
        state.rp = 0;
        state.cash = 10000;
        state.inventory = { belt_1: 15, drop_1: 1, upg_1: 1, melt_1: 1 };

        placeStarterLine();
        toast(`TRANSCENDED! Tier #${state.transcendences} (+${rewardTs} TS)`);
        closeModal();
        renderCatalog();
        updateHUD();
        saveGame();
      };
    }
  }

  function showModal(title, html) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = html;
    document.getElementById("modal-overlay").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modal-overlay").classList.add("hidden");
  }

  // UI Rendering
  function renderCatalog() {
    const list = document.getElementById("catalog-list");
    const q = document.getElementById("search-input").value.trim().toLowerCase();
    const onlyOwned = document.getElementById("filter-owned").checked;

    let items;
    if (currentCategory === "special") {
      items = ALL_ITEMS.filter((i) => i.rarity !== "standard");
    } else {
      items = ALL_ITEMS.filter((i) => i.category === currentCategory);
    }

    if (q) items = items.filter((i) => i.name.toLowerCase().includes(q) || i.desc.toLowerCase().includes(q));
    if (onlyOwned) items = items.filter((i) => getOwnedCount(i.id) > 0);

    list.innerHTML = "";
    const frag = document.createDocumentFragment();

    items.forEach((item) => {
      const owned = getOwnedCount(item.id);
      const card = document.createElement("div");
      card.className = `item-card rarity-${item.rarity}${selectedItemId === item.id ? " selected" : ""}`;

      const costText =
        item.currency === "cash" ? formatMoney(item.cost) :
        item.currency === "rp" ? `${item.cost} RP` : `${item.cost} TS`;

      const badgeClass =
        item.rarity === "retired" ? "badge-retired" :
        item.rarity === "transcendent" ? "badge-transcendent" :
        item.rarity === "special" ? "badge-special" : "";

      const badgeLabel = item.rarity === "standard" ? `Tier ${item.tier}` : item.rarity.toUpperCase();

      card.innerHTML = `
        <div class="item-top">
          <span class="item-name">${item.name}</span>
          <span class="item-badge ${badgeClass}">${badgeLabel}</span>
        </div>
        <div class="item-desc">${item.desc}</div>
        <div class="item-actions">
          <span>Owned: <b>${owned}</b></span>
          <button class="buy-btn ${item.currency !== "cash" ? item.currency : ""}">Buy ${costText}</button>
        </div>
      `;

      card.onclick = (e) => {
        if (e.target.classList.contains("buy-btn")) {
          e.stopPropagation();
          if (buyItem(item.id)) {
            selectItem(item.id);
          }
          return;
        }
        selectItem(item.id);
      };

      frag.appendChild(card);
    });

    list.appendChild(frag);
  }

  function selectItem(id) {
    demolishMode = false;
    document.getElementById("btn-demolish").classList.remove("active");
    selectedItemId = id;
    const item = ITEM_MAP.get(id);
    document.getElementById("mode-indicator").textContent = item
      ? `Placing: ${item.name} (Owned: ${getOwnedCount(id)})`
      : "Mode: Inspect";
    renderCatalog();
  }

  function updateHUD() {
    document.getElementById("stat-cash").textContent = formatMoney(state.cash);

    const now = performance.now();
    recentEarnings = recentEarnings.filter((e) => now - e.t <= 3000);
    const cps = recentEarnings.reduce((sum, e) => sum + e.amt, 0) / 3;
    document.getElementById("stat-cps").textContent = formatMoney(cps) + "/s";

    document.getElementById("stat-retire").textContent = `${state.retirements} (${state.rp} RP)`;
    document.getElementById("stat-transcend").textContent = `${state.transcendences} (${state.ts} TS)`;
    document.getElementById("stat-ores").textContent = `${ores.length} / ${getMaxOres()}`;
    document.getElementById("stat-mult").textContent = `${getGlobalMultiplier().toFixed(2)}x`;

    document.getElementById("retire-req").textContent = `Req: ${formatMoney(getRetireCost())}`;
    document.getElementById("transcend-req").textContent = `Req: ${getTranscendReq()} Retires`;
  }

  function toast(msg) {
    const c = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }

  // Camera & Input Handling
  function updateCameraBounds() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h);
    const aspect = w / h;
    const viewH = (GRID_H + 2) / zoom;
    const viewW = viewH * aspect;
    camera.left = -viewW / 2;
    camera.right = viewW / 2;
    camera.top = viewH / 2;
    camera.bottom = -viewH / 2;
    camera.position.set(camPos.x, camPos.y, 20);
    camera.lookAt(camPos.x, camPos.y, 0);
    camera.updateProjectionMatrix();
  }

  function screenToGrid(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    const v = new THREE.Vector3(ndcX, ndcY, 0).unproject(camera);
    return { gx: Math.floor(v.x), gy: Math.floor(v.y) };
  }

  const dom = renderer.domElement;

  dom.addEventListener("contextmenu", (e) => e.preventDefault());

  dom.addEventListener("pointerdown", (e) => {
    if (e.button === 1 || (e.button === 2 && e.shiftKey)) {
      isPanning = true;
      panStart = { x: e.clientX, y: e.clientY };
      return;
    }

    const { gx, gy } = screenToGrid(e.clientX, e.clientY);

    if (e.button === 2 || demolishMode) {
      if (removeMachineFromGrid(gx, gy)) {
        updateHUD();
      }
      return;
    }

    if (e.button === 0 && selectedItemId) {
      if (placeMachineOnGrid(gx, gy, selectedItemId, selectedDir)) {
        selectItem(selectedItemId);
        updateHUD();
      }
    }
  });

  window.addEventListener("pointerup", () => { isPanning = false; });

  dom.addEventListener("pointermove", (e) => {
    if (isPanning) {
      const scale = (GRID_H + 2) / zoom / container.clientHeight;
      camPos.x -= (e.clientX - panStart.x) * scale;
      camPos.y += (e.clientY - panStart.y) * scale;
      panStart = { x: e.clientX, y: e.clientY };
      updateCameraBounds();
      return;
    }

    hoverTile = screenToGrid(e.clientX, e.clientY);
    const inBounds = hoverTile.gx >= 0 && hoverTile.gx < GRID_W && hoverTile.gy >= 0 && hoverTile.gy < GRID_H;

    // Ghost Preview
    if (inBounds && selectedItemId && !demolishMode) {
      const item = ITEM_MAP.get(selectedItemId);
      ghostMesh.material = getMachineMaterial(item).clone();
      ghostMesh.material.opacity = 0.55;
      ghostMesh.position.set(hoverTile.gx + 0.5, hoverTile.gy + 0.5, 0.5);
      ghostMesh.rotation.z = selectedDir * (Math.PI / 2);
      ghostMesh.visible = true;
    } else {
      ghostMesh.visible = false;
    }

    // Tile Tooltip
    const tooltip = document.getElementById("tooltip");
    const placed = inBounds ? state.grid[`${hoverTile.gx},${hoverTile.gy}`] : null;
    if (placed) {
      const item = ITEM_MAP.get(placed.id);
      tooltip.innerHTML = `<strong>${item.name}</strong><br/><span style="color:#94a3b8">${item.desc}</span><br/><small style="color:#38bdf8">Right-click to store</small>`;
      tooltip.style.left = `${e.clientX - document.getElementById("sidebar").offsetWidth + 14}px`;
      tooltip.style.top = `${e.clientY + 14}px`;
      tooltip.classList.remove("hidden");
    } else {
      tooltip.classList.add("hidden");
    }
  });

  dom.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoom = Math.max(0.6, Math.min(2.6, zoom * (e.deltaY < 0 ? 1.12 : 0.9)));
    updateCameraBounds();
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (document.activeElement.tagName === "INPUT") return;
    keysHeld[e.key.toLowerCase()] = true;

    if (e.key.toLowerCase() === "r") {
      selectedDir = (selectedDir + 3) % 4; // Clockwise
      if (ghostMesh.visible) ghostMesh.rotation.z = selectedDir * (Math.PI / 2);
    } else if (e.key.toLowerCase() === "x") {
      toggleDemolish();
    } else if (e.key === "Escape") {
      selectedItemId = null;
      demolishMode = false;
      ghostMesh.visible = false;
      document.getElementById("btn-demolish").classList.remove("active");
      document.getElementById("mode-indicator").textContent = "Mode: Inspect";
      renderCatalog();
    }
  });

  window.addEventListener("keyup", (e) => {
    keysHeld[e.key.toLowerCase()] = false;
  });

  function toggleDemolish() {
    demolishMode = !demolishMode;
    document.getElementById("btn-demolish").classList.toggle("active", demolishMode);
    if (demolishMode) {
      selectedItemId = null;
      ghostMesh.visible = false;
      document.getElementById("mode-indicator").textContent = "Mode: Store Machine (Click tiles to pick up)";
    } else {
      document.getElementById("mode-indicator").textContent = "Mode: Inspect";
    }
  }

  // Save / Load
  function saveGame() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      state = Object.assign(createFreshState(), parsed);
      state.perks = Object.assign(createFreshState().perks, parsed.perks || {});
      Object.entries(state.grid).forEach(([key, placed]) => {
        const [gx, gy] = key.split(",").map(Number);
        if (ITEM_MAP.has(placed.id)) {
          spawnMachineMesh(gx, gy, placed.id, placed.dir);
        }
      });
      return true;
    } catch (_) {
      return false;
    }
  }

  function placeStarterLine() {
    placeMachineOnGrid(6, 8, "drop_1", 0, true);
    placeMachineOnGrid(7, 8, "belt_1", 0, true);
    placeMachineOnGrid(8, 8, "upg_1", 0, true);
    placeMachineOnGrid(9, 8, "belt_1", 0, true);
    placeMachineOnGrid(10, 8, "melt_1", 0, true);
  }

  // Bind UI Events
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.onclick = () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      currentCategory = tab.dataset.cat;
      renderCatalog();
    };
  });

  document.getElementById("search-input").oninput = renderCatalog;
  document.getElementById("filter-owned").onchange = renderCatalog;
  document.getElementById("btn-rotate").onclick = () => {
    selectedDir = (selectedDir + 3) % 4;
    toast("Rotated placement direction.");
  };
  document.getElementById("btn-demolish").onclick = toggleDemolish;
  document.getElementById("btn-clear").onclick = clearAllMachines;
  document.getElementById("btn-save").onclick = () => { saveGame(); toast("Game saved!"); };
  document.getElementById("btn-retire").onclick = openRetireModal;
  document.getElementById("btn-transcend").onclick = openTranscendModal;
  document.getElementById("modal-close").onclick = closeModal;
  window.addEventListener("resize", updateCameraBounds);

  // Main Loop
  buildGridFloor();
  if (!loadGame()) {
    placeStarterLine();
  }
  updateCameraBounds();
  renderCatalog();
  updateHUD();

  let lastTime = performance.now();
  let hudTimer = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Keyboard camera pan
    const panSpd = 10 / zoom;
    let moved = false;
    if (keysHeld["w"] || keysHeld["arrowup"]) { camPos.y += panSpd * dt; moved = true; }
    if (keysHeld["s"] || keysHeld["arrowdown"]) { camPos.y -= panSpd * dt; moved = true; }
    if (keysHeld["a"] || keysHeld["arrowleft"]) { camPos.x -= panSpd * dt; moved = true; }
    if (keysHeld["d"] || keysHeld["arrowright"]) { camPos.x += panSpd * dt; moved = true; }
    if (moved) updateCameraBounds();

    updateSimulation(dt);
    renderer.render(scene, camera);

    hudTimer += dt;
    if (hudTimer >= 0.2) {
      hudTimer = 0;
      updateHUD();
    }
  }

  setInterval(saveGame, 15000);
  requestAnimationFrame(animate);
})();