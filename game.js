(() => {
  const MAX_VALUE = 1e305;
  const SAVE_KEY = "ore_forge_2d_save_v1";

  const GRID_TIERS = [
    { w: 24, h: 16, cost: 0, currency: "cash", label: "Starter Bay (24x16)" },
    { w: 28, h: 18, cost: 5e5, currency: "cash", label: "Expanded Wing (28x18)" },
    { w: 32, h: 20, cost: 1e8, currency: "cash", label: "Heavy Foundry (32x20)" },
    { w: 36, h: 24, cost: 5, currency: "rp", label: "Mega Complex (36x24)" }
  ];

  const DIRS = [
    { dx: 1, dy: 0, arrow: "\u2192", name: "Right" }, // 0: Right
    { dx: 0, dy: 1, arrow: "\u2191", name: "Up" },    // 1: Up
    { dx: -1, dy: 0, arrow: "\u2190", name: "Left" }, // 2: Left
    { dx: 0, dy: -1, arrow: "\u2193", name: "Down" }  // 3: Down
  ];

  const BELTS = [
    { id: "belt_1", category: "belt", name: "Basic Conveyor", tier: 1, rarity: "standard", currency: "cash", cost: 10, speed: 1.9, color: 0x475569, desc: "Moves ores at 1.9 tiles/sec." },
    { id: "belt_2", category: "belt", name: "Fast Conveyor", tier: 3, rarity: "standard", currency: "cash", cost: 2500, speed: 3.5, color: 0x0284c7, desc: "Moves ores at 3.5 tiles/sec." },
    { id: "belt_3", category: "belt", name: "Hyper Conveyor", tier: 6, rarity: "standard", currency: "cash", cost: 5e6, speed: 5.8, color: 0x9333ea, desc: "Moves ores at 5.8 tiles/sec." },
    { id: "belt_4", category: "belt", name: "Quantum Belt", tier: 11, rarity: "retired", currency: "rp", cost: 1, speed: 9.0, color: 0xf59e0b, desc: "Retired Belt: 9.0 tiles/sec." },
    { id: "belt_split", category: "belt", name: "Belt Splitter", tier: 2, rarity: "standard", currency: "cash", cost: 180, speed: 2.8, color: 0x10b981, desc: "Alternates passing ores to the Left & Right output tiles." },
    { id: "belt_merge", category: "belt", name: "Belt Merger", tier: 2, rarity: "standard", currency: "cash", cost: 150, speed: 3.2, color: 0x14b8a6, desc: "Pulls side feeds smoothly into one forward exit lane." },
    { id: "belt_tp_in", category: "belt", name: "Portal Sender", tier: 4, rarity: "standard", currency: "cash", cost: 25000, speed: 3.0, color: 0x06b6d4, desc: "Teleports ores to any placed Portal Receiver on the grid!" },
    { id: "belt_tp_out", category: "belt", name: "Portal Receiver", tier: 4, rarity: "standard", currency: "cash", cost: 25000, speed: 3.2, color: 0xf97316, desc: "Outputs teleported ores along its facing direction." }
  ];

  const ALL_ITEMS = [...BELTS, ...window.DROPPERS, ...window.UPGRADERS, ...window.MELTERS];
  const ITEM_MAP = new Map(ALL_ITEMS.map((item) => [item.id, item]));

  const ACHIEVEMENTS = [
    { id: "melt_1", name: "First Melt", desc: "Melt 1 ore", bonus: "+5% Cash", check: (s) => s.stats.melted >= 1, mult: 0.05 },
    { id: "melt_100", name: "Line Operator", desc: "Melt 100 ores", bonus: "+10% Cash", check: (s) => s.stats.melted >= 100, mult: 0.1 },
    { id: "melt_1k", name: "Smelter Baron", desc: "Melt 1,000 ores", bonus: "+15% Cash", check: (s) => s.stats.melted >= 1000, mult: 0.15 },
    { id: "melt_10k", name: "Ore Industrialist", desc: "Melt 10,000 ores", bonus: "+25% Cash", check: (s) => s.stats.melted >= 10000, mult: 0.25 },
    { id: "earn_10k", name: "Starter Capital", desc: "Earn $10K lifetime", bonus: "+10% Cash", check: (s) => s.stats.lifetimeCash >= 1e4, mult: 0.1 },
    { id: "earn_1m", name: "Millionaire Forge", desc: "Earn $1M lifetime", bonus: "+15% Cash", check: (s) => s.stats.lifetimeCash >= 1e6, mult: 0.15 },
    { id: "earn_1b", name: "Billionaire Rig", desc: "Earn $1B lifetime", bonus: "+20% Cash", check: (s) => s.stats.lifetimeCash >= 1e9, mult: 0.2 },
    { id: "placed_25", name: "Factory Architect", desc: "Have 25 machines placed", bonus: "+8% Speed", check: (s) => Object.keys(s.grid).length >= 25, speed: 0.08 },
    { id: "overclock_10", name: "Button Masher", desc: "Overclock 10 machines", bonus: "+10% Speed", check: (s) => s.stats.overclocks >= 10, speed: 0.1 },
    { id: "codex_15", name: "Collector I", desc: "Discover 15 unique machines", bonus: "+10% Cash", check: (s) => Object.keys(s.codex).length >= 15, mult: 0.1 },
    { id: "codex_50", name: "Collector II", desc: "Discover 50 unique machines", bonus: "+20% Cash", check: (s) => Object.keys(s.codex).length >= 50, mult: 0.2 },
    { id: "codex_120", name: "Master Curator", desc: "Discover 120 unique machines", bonus: "+35% Cash", check: (s) => Object.keys(s.codex).length >= 120, mult: 0.35 },
    { id: "expand_1", name: "Room to Grow", desc: "Expand factory grid once", bonus: "+10% Cash", check: (s) => s.gridTier >= 1, mult: 0.1 },
    { id: "retire_1", name: "Golden Watch", desc: "Retire for the first time", bonus: "+25% Cash", check: (s) => s.retirements >= 1, mult: 0.25 },
    { id: "retire_5", name: "Seasoned Veteran", desc: "Reach 5 Retirements", bonus: "+40% Cash", check: (s) => s.retirements >= 5, mult: 0.4 },
    { id: "trans_1", name: "Beyond Reality", desc: "Transcend once", bonus: "+100% Cash", check: (s) => s.transcendences >= 1, mult: 1.0 }
  ];

  const EVENTS = [
    { id: "gold_rush", icon: "\uD83D\uDCB0", name: "Golden Rush! 2.5x Cash", dur: 28, cashMult: 2.5 },
    { id: "speed_surge", icon: "\u26A1", name: "Speed Surge! 2x Droppers & Belts", dur: 26, speedMult: 2.0 },
    { id: "radiant_storm", icon: "\u2728", name: "Radiant Storm! 30% Radiant Ores", dur: 24, radiantChance: 0.3 },
    { id: "jackpot_fever", icon: "\uD83C\uDFB0", name: "Jackpot Fever! 12% 10x Crit Melts", dur: 25, critChance: 0.12 }
  ];

  function createFreshState() {
    return {
      cash: 150,
      retirements: 0,
      rp: 0,
      transcendences: 0,
      ts: 0,
      gridTier: 0,
      perks: {
        beltSpeed: 0,
        dropSpeed: 0,
        oreCap: 0,
        rpBoost: 0
      },
      inventory: {
        belt_1: 10,
        drop_1: 1,
        upg_1: 1,
        melt_1: 1
      },
      vault: {},
      grid: {},
      codex: { belt_1: 1, drop_1: 1, upg_1: 1, melt_1: 1 },
      achievements: {},
      contracts: [],
      stats: {
        melted: 0,
        upgraded: 0,
        overclocks: 0,
        lifetimeCash: 0,
        playTime: 0
      },
      settings: {
        sfx: true,
        particles: true,
        floatText: true,
        lowPower: false
      },
      lastSaved: Date.now(),
      lastCps: 0
    };
  }

  let state = createFreshState();
  let GRID_W = GRID_TIERS[0].w;
  let GRID_H = GRID_TIERS[0].h;

  // Runtime Variables
  let currentCategory = "belt";
  let selectedItemId = null;
  let selectedDir = 0;
  let toolMode = "inspect"; // "inspect" | "place" | "store" | "pan"
  let hoverTile = { gx: -1, gy: -1 };
  let ores = [];
  let particles = [];
  let machineRuntime = new Map(); // "x,y" -> { timer, mesh, anim, count, splitToggle, overclock }
  let tpOutList = [];
  let tpRoundRobin = 0;
  let recentEarnings = [];
  let undoStack = [];
  let simTime = 0;
  let activeEvent = null;
  let nextEventTimer = 45 + Math.random() * 25;
  let floatCount = 0;
  let lastSavedText = "Not saved yet";
  let catalogDirty = true;
  const catalogRefs = new Map(); // itemId -> { card, ownedEl, buyBtn, sellBtn }

  // Input & Multi-Touch state
  const activePointers = new Map(); // pointerId -> { x, y }
  let dragStartPos = null;
  let isDraggingBuild = false;
  let isRightPanning = false;
  let lastPinchDist = 0;
  let lastPinchMid = null;
  let lastPanWorld = null;
  let lastPlacedKey = "";
  const keysHeld = {};

  // Camera state
  let camPos = { x: GRID_W / 2, y: GRID_H / 2 };
  let zoom = 1.02;

  // Three.js Setup (alpha transparent so flat 2D blueprint CSS backdrop shows cleanly)
  const container = document.getElementById("canvas-container");
  const floatLayer = document.getElementById("float-layer");
  const scene = new THREE.Scene();

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);

  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 140);
  camera.up.set(0, 0, 1);

  const raycaster = new THREE.Raycaster();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const rayHit = new THREE.Vector3();

  // Crisp 2.5D Lighting
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.98);
  hemiLight.position.set(0, 0, 25);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
  keyLight.position.set(-14, -18, 28);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.38);
  rimLight.position.set(16, 18, 12);
  scene.add(rimLight);

  // 2D Blueprint Floor Mesh
  let floorMesh = null;
  let floorTex = null;

  function buildGridFloor() {
    if (floorMesh) {
      scene.remove(floorMesh);
      floorMesh.geometry.dispose();
      floorMesh.material.dispose();
    }
    if (floorTex) floorTex.dispose();

    floorTex = window.Models.createBlueprintFloorTexture(GRID_W, GRID_H);
    const geo = new THREE.PlaneGeometry(GRID_W, GRID_H);
    const mat = new THREE.MeshBasicMaterial({ map: floorTex });
    floorMesh = new THREE.Mesh(geo, mat);
    floorMesh.position.set(GRID_W / 2, GRID_H / 2, 0);
    scene.add(floorMesh);
  }

  // Cached Ghost Preview (zero memory leaks!)
  const ghostRoot = new THREE.Group();
  ghostRoot.visible = false;
  scene.add(ghostRoot);
  let ghostItemId = null;
  let ghostChild = null;
  let ghostAnim = null;

  const hoverRingGeo = new THREE.RingGeometry(0.42, 0.49, 4);
  hoverRingGeo.rotateZ(Math.PI / 4);
  const hoverRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  const hoverRing = new THREE.Mesh(hoverRingGeo, hoverRingMat);
  hoverRing.position.z = 0.03;
  hoverRing.visible = false;
  scene.add(hoverRing);

  function updateGhostMesh(item) {
    if (!item) {
      ghostRoot.visible = false;
      return;
    }
    if (ghostItemId !== item.id) {
      if (ghostChild) {
        ghostRoot.remove(ghostChild);
        window.Models.disposeMachine(ghostAnim);
        ghostChild = null;
        ghostAnim = null;
      }
      const built = window.Models.createMachineMesh(item);
      ghostChild = built.mesh;
      ghostAnim = built.anim;
      // Softly tint ghost preview by scaling down slightly / raising marginally
      ghostChild.position.z = 0.04;
      ghostChild.traverse((node) => {
        if (node.isMesh && node.material && node.material.opacity !== undefined) {
          // Avoid mutating shared cached materials! Use a wireframe ring cue instead.
        }
      });
      ghostRoot.add(ghostChild);
      ghostItemId = item.id;
    }
  }

  // Particle material cache (prevents leaks)
  const particleMatCache = new Map();
  function getParticleMat(hex) {
    if (!particleMatCache.has(hex)) {
      particleMatCache.set(hex, new THREE.MeshBasicMaterial({ color: hex }));
    }
    return particleMatCache.get(hex);
  }

  // Formatting & Math Helpers
  function formatShortNum(n) {
    if (!Number.isFinite(n)) return "MAX";
    if (Math.abs(n) < 1000) return Math.floor(n).toLocaleString();
    const suffixes = [
      "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc",
      "Ud", "Dd", "Td", "Qad", "Qid", "Sxd", "Spd", "Ocd", "Nod", "Vg"
    ];
    const exp = Math.floor(Math.log10(Math.abs(n)) / 3);
    if (exp - 1 < suffixes.length) {
      return (n / Math.pow(10, exp * 3)).toFixed(2) + suffixes[exp - 1];
    }
    return n.toExponential(2);
  }

  function formatMoney(n) {
    if (!Number.isFinite(n)) return "$MAX";
    return "$" + formatShortNum(n);
  }

  function getAchievementCashMult() {
    let bonus = 0;
    ACHIEVEMENTS.forEach((a) => {
      if (state.achievements[a.id] && a.mult) bonus += a.mult;
    });
    return 1 + bonus;
  }

  function getAchievementSpeedMult() {
    let bonus = 0;
    ACHIEVEMENTS.forEach((a) => {
      if (state.achievements[a.id] && a.speed) bonus += a.speed;
    });
    return 1 + bonus;
  }

  function getGlobalMultiplier() {
    const retireMult = 1 + state.retirements * 1.5 + (Math.pow(1.28, Math.min(state.retirements, 50)) - 1);
    const transcendMult = Math.pow(6, state.transcendences);
    const eventMult = activeEvent && activeEvent.cashMult ? activeEvent.cashMult : 1;
    return retireMult * transcendMult * getAchievementCashMult() * eventMult;
  }

  function getMaxOres() {
    return (state.settings.lowPower ? 160 : 260) + state.perks.oreCap * 50;
  }

  function getRetireCost() {
    return 1e9 * Math.pow(12, state.retirements);
  }

  function getTranscendReq() {
    return 10 + state.transcendences * 5;
  }

  function getOwnedCount(id) {
    return (state.inventory[id] || 0) + (state.vault[id] || 0);
  }

  function markCodex(id) {
    if (!state.codex[id]) {
      state.codex[id] = 1;
    }
  }

  function addOwned(id, qty = 1) {
    const item = ITEM_MAP.get(id);
    if (!item) return;
    if (item.rarity === "transcendent" || item.rarity === "special") {
      state.vault[id] = (state.vault[id] || 0) + qty;
    } else {
      state.inventory[id] = (state.inventory[id] || 0) + qty;
    }
    markCodex(id);
    catalogDirty = true;
  }

  function consumeOwned(id) {
    if ((state.inventory[id] || 0) > 0) {
      state.inventory[id]--;
      catalogDirty = true;
      return true;
    }
    if ((state.vault[id] || 0) > 0) {
      state.vault[id]--;
      catalogDirty = true;
      return true;
    }
    return false;
  }

  function rebuildTeleporterCache() {
    tpOutList = [];
    for (const [key, placed] of Object.entries(state.grid)) {
      if (placed.id === "belt_tp_out") {
        const [gx, gy] = key.split(",").map(Number);
        tpOutList.push({ gx, gy, dir: placed.dir });
      }
    }
  }

  // Placement & Grid Management
  function placeMachineOnGrid(gx, gy, id, dir, skipInventory = false, recordUndo = false) {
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
    markCodex(id);
    spawnMachineMesh(gx, gy, id, dir);
    if (id === "belt_tp_out") rebuildTeleporterCache();
    if (recordUndo) {
      undoStack.push({ type: "place", gx, gy, id, dir });
      if (undoStack.length > 40) undoStack.shift();
    }
    if (!skipInventory && window.SFX) window.SFX.place();
    catalogDirty = true;
    return true;
  }

  function spawnMachineMesh(gx, gy, id, dir) {
    const key = `${gx},${gy}`;
    const item = ITEM_MAP.get(id);
    if (!item) return;
    const built = window.Models.createMachineMesh(item);
    built.mesh.position.set(gx + 0.5, gy + 0.5, 0);
    built.mesh.rotation.z = dir * (Math.PI / 2);
    scene.add(built.mesh);
    machineRuntime.set(key, {
      timer: 0,
      mesh: built.mesh,
      anim: built.anim,
      count: 0,
      splitToggle: 0,
      overclock: 0
    });
  }

  function removeMachineFromGrid(gx, gy, recordUndo = false) {
    const key = `${gx},${gy}`;
    const placed = state.grid[key];
    if (!placed) return false;

    const rt = machineRuntime.get(key);
    if (rt) {
      scene.remove(rt.mesh);
      window.Models.disposeMachine(rt.anim);
      machineRuntime.delete(key);
    }
    delete state.grid[key];
    addOwned(placed.id, 1);
    if (placed.id === "belt_tp_out") rebuildTeleporterCache();
    if (recordUndo) {
      undoStack.push({ type: "remove", gx, gy, id: placed.id, dir: placed.dir });
      if (undoStack.length > 40) undoStack.shift();
    }
    if (window.SFX) window.SFX.remove();
    catalogDirty = true;
    return true;
  }

  function undoLastAction() {
    const act = undoStack.pop();
    if (!act) {
      toast("Nothing to undo.");
      return;
    }
    if (act.type === "place") {
      if (state.grid[`${act.gx},${act.gy}`]) {
        removeMachineFromGrid(act.gx, act.gy, false);
        toast("Undid placement.");
      }
    } else if (act.type === "remove") {
      if (!state.grid[`${act.gx},${act.gy}`] && getOwnedCount(act.id) > 0) {
        placeMachineOnGrid(act.gx, act.gy, act.id, act.dir, false, false);
        toast("Restored machine.");
      }
    }
    updateHUD();
  }

  function clearAllMachinesConfirmed() {
    Object.keys(state.grid).forEach((key) => {
      const [gx, gy] = key.split(",").map(Number);
      removeMachineFromGrid(gx, gy, false);
    });
    clearAllOres();
    undoStack = [];
    toast("All placed machines returned to inventory.");
    updateHUD();
    saveGame();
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
        if (!silent) {
          toast(`Need ${formatMoney(item.cost)}!`);
          if (window.SFX) window.SFX.error();
        }
        return false;
      }
      state.cash -= item.cost;
    } else if (item.currency === "rp") {
      if (state.rp < item.cost) {
        if (!silent) {
          toast(`Need ${item.cost} RP!`);
          if (window.SFX) window.SFX.error();
        }
        return false;
      }
      state.rp -= item.cost;
    } else if (item.currency === "ts") {
      if (state.ts < item.cost) {
        if (!silent) {
          toast(`Need ${item.cost} TS!`);
          if (window.SFX) window.SFX.error();
        }
        return false;
      }
      state.ts -= item.cost;
    }

    addOwned(id, 1);
    if (!silent) {
      toast(`Purchased ${item.name}!`);
      if (window.SFX) window.SFX.buy();
    }
    updateHUD();
    return true;
  }

  function sellItem(id) {
    const item = ITEM_MAP.get(id);
    if (!item || item.currency !== "cash") return;
    if ((state.inventory[id] || 0) <= 0) return;
    state.inventory[id]--;
    const refund = Math.floor(item.cost * 0.5);
    state.cash = Math.min(MAX_VALUE, state.cash + refund);
    toast(`Sold ${item.name} for ${formatMoney(refund)}`);
    if (window.SFX) window.SFX.buy();
    catalogDirty = true;
    updateHUD();
  }

  // World -> Screen projection for floating +$ popups
  const projVec = new THREE.Vector3();
  function spawnFloatText(wx, wy, wz, text, cls = "") {
    if (!state.settings.floatText || floatCount > 24) return;
    projVec.set(wx, wy, wz).project(camera);
    const sx = (projVec.x * 0.5 + 0.5) * container.clientWidth;
    const sy = (-projVec.y * 0.5 + 0.5) * container.clientHeight;
    if (sx < -40 || sy < -40 || sx > container.clientWidth + 40 || sy > container.clientHeight + 40) return;

    const el = document.createElement("div");
    el.className = `float-pop ${cls}`;
    el.textContent = text;
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    floatLayer.appendChild(el);
    floatCount++;
    setTimeout(() => {
      el.remove();
      floatCount--;
    }, 950);
  }

  // Ore Spawning & Simulation
  function spawnOre(x, y, value, colorHex, shape = "cube", radiant = false) {
    if (ores.length >= getMaxOres()) return null;
    const actualShape = radiant ? "star" : shape;
    const geo = window.Models.getOreGeometry(actualShape);
    const mat = window.Models.getOreMaterial(colorHex, radiant);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, 0.24);
    scene.add(mesh);

    const ore = {
      x, y, z: 0.24,
      value: Math.min(MAX_VALUE, value),
      color: colorHex,
      shape: actualShape,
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

  function spawnBurst(x, y, z, colorHex, count = 4) {
    if (!state.settings.particles || particles.length > 90) return;
    const geo = window.Models.getParticleGeometry();
    const mat = getParticleMat(colorHex);
    const actualCount = state.settings.lowPower ? Math.min(2, count) : count;
    for (let i = 0; i < actualCount; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.7 + Math.random() * 1.5;
      particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: 1.0 + Math.random() * 1.5,
        life: 0.42
      });
    }
  }

  function applyUpgrader(ore, item, rt) {
    const usedCount = ore.used[item.id] || 0;
    if (usedCount >= item.maxUses) return;

    if (item.special === "resetTags") {
      if (ore.resetUsed) return;
      ore.used = {};
      ore.resetUsed = true;
      ore.value = Math.min(MAX_VALUE, ore.value * item.mult);
      ore.upgrades++;
      state.stats.upgraded++;
      progressContract("upgrade", 1);
      if (rt && rt.anim) rt.anim.flashTimer = 1;
      spawnBurst(ore.x, ore.y, 0.32, 0xec4899, 5);
      if (window.SFX) window.SFX.upgrade();
      return;
    }

    if (item.special === "clone") {
      if (!ore.cloned && ores.length < getMaxOres()) {
        ore.cloned = true;
        ore.used[item.id] = 1;
        ore.value = Math.min(MAX_VALUE, ore.value * item.mult);
        const clone = spawnOre(ore.x, ore.y, ore.value, ore.color, ore.shape, ore.radiant);
        if (clone) {
          // Slight offset perpendicular? Keep centered along belt so it stays on track!
          clone.cloned = true;
          clone.upgrades = ore.upgrades;
          clone.used = { ...ore.used };
          clone.lastTile = ore.lastTile;
          const curPlaced = state.grid[ore.lastTile];
          if (curPlaced) {
            const d = DIRS[curPlaced.dir];
            clone.x = Math.max(0.05, Math.min(GRID_W - 0.05, ore.x - d.dx * 0.22));
            clone.y = Math.max(0.05, Math.min(GRID_H - 0.05, ore.y - d.dy * 0.22));
          }
        }
        if (rt && rt.anim) rt.anim.flashTimer = 1;
        spawnBurst(ore.x, ore.y, 0.32, 0x06b6d4, 5);
        if (window.SFX) window.SFX.upgrade();
      }
      return;
    }

    if (item.special !== "capBreaker" && ore.value >= item.maxCap) return;

    let mult = item.mult;
    if (item.special === "tagScale") {
      mult = 1.8 + 0.45 * ore.upgrades;
    } else if (item.special === "radiantBoost") {
      mult = ore.radiant ? 25 : 3;
    } else if (item.special === "capBreaker") {
      ore.radiant = true;
      ore.shape = "star";
      ore.mesh.geometry = window.Models.getOreGeometry("star");
      ore.mesh.material = window.Models.getOreMaterial(ore.color, true);
    }
    if (rt && rt.overclock > 0) mult *= 1.25; // Overclocked upgrader bonus!

    let nextVal = (ore.value + (item.addFlat || 0)) * mult;
    if (item.special !== "capBreaker") {
      nextVal = Math.min(item.maxCap, nextVal);
    }
    ore.value = Math.min(MAX_VALUE, nextVal);
    ore.upgrades++;
    ore.used[item.id] = usedCount + 1;
    state.stats.upgraded++;
    progressContract("upgrade", 1);
    if (rt && rt.anim) rt.anim.flashTimer = 1;
    spawnBurst(ore.x, ore.y, 0.34, item.color, 3);
    if (window.SFX) window.SFX.upgrade();
  }

  function applyMelter(ore, item, rt) {
    let mult = item.sellMult;
    if (rt && rt.overclock > 0) mult *= 1.3;
    let crit = false;

    if (item.special === "tagBonus") {
      mult *= 1 + 0.65 * ore.upgrades;
    } else if (item.special === "crit" && Math.random() < 0.25) {
      mult *= 10;
      crit = true;
    } else if (item.special === "rpTrickle" && Math.random() < 0.02) {
      state.rp += 1;
      spawnFloatText(ore.x, ore.y, 0.65, "+1 RP!", "crit");
    } else if (item.special === "radiantBonus" && ore.radiant) {
      mult *= 15;
    } else if (item.special === "transcendScale") {
      mult *= Math.pow(2.5, state.transcendences + 1);
    }

    if (activeEvent && activeEvent.critChance && Math.random() < activeEvent.critChance) {
      mult *= 10;
      crit = true;
    }

    const payout = Math.min(MAX_VALUE, ore.value * mult * getGlobalMultiplier());
    state.cash = Math.min(MAX_VALUE, state.cash + payout);
    state.stats.lifetimeCash = Math.min(MAX_VALUE, state.stats.lifetimeCash + payout);
    state.stats.melted += 1;
    recentEarnings.push({ t: performance.now(), amt: payout });
    progressContract("melt", 1);
    progressContract("earn", payout);

    spawnBurst(ore.x, ore.y, 0.38, crit ? 0xfef08a : 0x22c55e, crit ? 8 : 4);
    spawnFloatText(ore.x, ore.y, 0.62, crit ? `CRIT +${formatMoney(payout)}` : `+${formatMoney(payout)}`, crit ? "crit" : "");
    if (window.SFX) window.SFX.melt(crit);
  }

  function updateSimulation(dt) {
    simTime += dt;
    const evSpeed = activeEvent && activeEvent.speedMult ? activeEvent.speedMult : 1;
    const achSpeed = getAchievementSpeedMult();
    const dropSpeedMult = (1 + state.perks.dropSpeed * 0.15 + state.transcendences * 0.1) * achSpeed * evSpeed;
    const beltSpeedMult = (1 + state.perks.beltSpeed * 0.2) * achSpeed * evSpeed;
    const totalMachines = Object.keys(state.grid).length;

    window.Models.updateBeltTextures(dt, beltSpeedMult);

    // Random events timer
    if (activeEvent) {
      activeEvent.timeLeft -= dt;
      if (activeEvent.timeLeft <= 0) {
        activeEvent = null;
        document.getElementById("event-banner").classList.add("hidden");
        nextEventTimer = 65 + Math.random() * 35;
      } else {
        document.getElementById("event-timer").textContent = `${Math.ceil(activeEvent.timeLeft)}s`;
      }
    } else {
      nextEventTimer -= dt;
      if (nextEventTimer <= 0 && totalMachines >= 3) {
        const tmpl = EVENTS[Math.floor(Math.random() * EVENTS.length)];
        activeEvent = { ...tmpl, timeLeft: tmpl.dur };
        document.getElementById("event-icon").textContent = tmpl.icon;
        document.getElementById("event-text").textContent = tmpl.name;
        document.getElementById("event-timer").textContent = `${tmpl.dur}s`;
        document.getElementById("event-banner").classList.remove("hidden");
        toast(`${tmpl.icon} Event Started: ${tmpl.name}`);
      }
    }

    // 1. Droppers & machine animations
    for (const [key, placed] of Object.entries(state.grid)) {
      const item = ITEM_MAP.get(placed.id);
      if (!item) continue;
      const rt = machineRuntime.get(key);
      if (!rt) continue;

      if (rt.overclock > 0) rt.overclock = Math.max(0, rt.overclock - dt);
      window.Models.animateMachine(rt.anim, dt, simTime, rt.overclock, state.settings.lowPower);

      if (item.category !== "dropper") continue;

      const ocMult = rt.overclock > 0 ? 2.5 : 1;
      rt.timer += dt * dropSpeedMult * ocMult;

      if (rt.timer >= item.interval) {
        rt.timer -= item.interval;
        rt.count++;
        if (rt.anim) rt.anim.recoil = 1;
        const [gx, gy] = key.split(",").map(Number);
        const d = DIRS[placed.dir];
        const sx = gx + 0.5 + d.dx * 0.58;
        const sy = gy + 0.5 + d.dy * 0.58;

        if (sx < 0 || sx >= GRID_W || sy < 0 || sy >= GRID_H) continue;

        let val = item.oreValue;
        let radiant = !!(activeEvent && activeEvent.radiantChance && Math.random() < activeEvent.radiantChance);

        if (item.special === "volatile") {
          val *= 1 + Math.random() * 9;
        } else if (item.special === "radiant") {
          radiant = true;
        } else if (item.special === "scaling") {
          val *= 1 + totalMachines;
        } else if (item.special === "jackpot" && rt.count % 5 === 0) {
          val *= 25;
          radiant = true;
        }

        const shape = item.oreShape || "cube";
        spawnOre(sx, sy, val, item.oreColor, shape, radiant);
        if (item.special === "dual") {
          spawnOre(sx - d.dy * 0.14, sy + d.dx * 0.14, val, item.oreColor, shape, radiant);
        }
        if (window.SFX) window.SFX.drop();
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
        if (ore.idleTime > 4.2 || gx < -1 || gx > GRID_W || gy < -1 || gy > GRID_H) {
          scene.remove(ore.mesh);
          ores.splice(i, 1);
        }
        continue;
      }

      const item = ITEM_MAP.get(placed.id);
      if (!item) {
        scene.remove(ore.mesh);
        ores.splice(i, 1);
        continue;
      }

      const rt = machineRuntime.get(tileKey);
      const d = DIRS[placed.dir];

      if (item.category === "melter") {
        applyMelter(ore, item, rt);
        scene.remove(ore.mesh);
        ores.splice(i, 1);
        continue;
      }

      if (item.category === "belt" || item.category === "upgrader") {
        ore.idleTime = 0;

        // Teleporter sender
        if (item.id === "belt_tp_in" && ore.lastTile !== tileKey && tpOutList.length > 0) {
          const dest = tpOutList[tpRoundRobin % tpOutList.length];
          tpRoundRobin++;
          spawnBurst(ore.x, ore.y, 0.35, 0x06b6d4, 4);
          const dd = DIRS[dest.dir];
          ore.x = dest.gx + 0.5 + dd.dx * 0.48;
          ore.y = dest.gy + 0.5 + dd.dy * 0.48;
          ore.lastTile = `${dest.gx},${dest.gy}`;
          spawnBurst(ore.x, ore.y, 0.35, 0xf97316, 4);
          ore.mesh.position.set(ore.x, ore.y, ore.z);
          continue;
        }

        // Belt Splitter: alternates Perpendicular Left/Right when ore enters center
        let moveDir = d;
        if (item.id === "belt_split" && ore.lastTile !== tileKey && rt) {
          const leftDir = DIRS[(placed.dir + 1) % 4];
          const rightDir = DIRS[(placed.dir + 3) % 4];
          const pick = rt.splitToggle % 2 === 0 ? leftDir : rightDir;
          rt.splitToggle++;
          ore.lastTile = tileKey;
          ore.x = gx + 0.5 + pick.dx * 0.52;
          ore.y = gy + 0.5 + pick.dy * 0.52;
          ore.mesh.position.set(ore.x, ore.y, ore.z);
          continue;
        }

        const ocMult = rt && rt.overclock > 0 ? 1.8 : 1;
        const speed = (item.category === "belt" ? item.speed : 2.75) * beltSpeedMult * ocMult;
        ore.x += moveDir.dx * speed * dt;
        ore.y += moveDir.dy * speed * dt;

        // Smooth center alignment perpendicular to belt
        if (moveDir.dx !== 0) {
          ore.y += (gy + 0.5 - ore.y) * Math.min(1, dt * 9);
        } else {
          ore.x += (gx + 0.5 - ore.x) * Math.min(1, dt * 9);
        }

        if (item.category === "upgrader" && ore.lastTile !== tileKey) {
          ore.lastTile = tileKey;
          applyUpgrader(ore, item, rt);
        } else if (item.category === "belt" && item.id !== "belt_tp_in" && item.id !== "belt_split") {
          ore.lastTile = tileKey;
        }
      } else {
        // Stuck on dropper tile
        ore.idleTime += dt;
        if (ore.idleTime > 2.8) {
          scene.remove(ore.mesh);
          ores.splice(i, 1);
          continue;
        }
      }

      ore.mesh.position.set(ore.x, ore.y, ore.z);
      if (ore.radiant || ore.shape === "star" || ore.shape === "crystal") {
        ore.mesh.rotation.z += dt * (ore.radiant ? 3.5 : 1.4);
      }
    }

    // 3. Particles (3D spark bursts)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
      } else {
        p.vz -= 5.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z = Math.max(0.05, p.mesh.position.z + p.vz * dt);
        const s = Math.max(0.1, p.life * 2.2);
        p.mesh.scale.set(s, s, s);
      }
    }

    // Ghost gentle spin
    if (ghostRoot.visible && ghostAnim) {
      window.Models.animateMachine(ghostAnim, dt, simTime, 0, state.settings.lowPower);
    }

    state.stats.playTime += dt;
  }

  // Contracts & Achievements
  function generateContract() {
    const roll = Math.random();
    const scale = Math.max(1, state.retirements + 1 + state.transcendences * 4);
    if (roll < 0.36) {
      const target = Math.floor((35 + Math.random() * 45) * Math.min(8, scale));
      return {
        type: "melt",
        label: `Melt ${target} ores`,
        progress: 0,
        target,
        rewardType: "cash",
        reward: Math.max(1200, Math.floor(Math.max(state.cash * 0.6, 1500) * (1 + state.retirements * 0.3)))
      };
    } else if (roll < 0.68) {
      const target = Math.floor((45 + Math.random() * 50) * Math.min(6, scale));
      return {
        type: "upgrade",
        label: `Upgrade ${target} ores`,
        progress: 0,
        target,
        rewardType: state.retirements >= 1 && Math.random() < 0.4 ? "rp" : "cash",
        reward: state.retirements >= 1 ? Math.max(1, Math.floor(1 + state.retirements * 0.25)) : Math.max(2500, Math.floor(state.cash * 0.8))
      };
    } else {
      const target = Math.max(3, Math.floor(4 + Math.random() * 5));
      return {
        type: "overclock",
        label: `Overclock ${target} machines`,
        progress: 0,
        target,
        rewardType: "cash",
        reward: Math.max(1500, Math.floor(Math.max(state.cash * 0.75, 2000)))
      };
    }
  }

  function ensureContracts() {
    if (!Array.isArray(state.contracts)) state.contracts = [];
    while (state.contracts.length < 3) {
      state.contracts.push(generateContract());
    }
  }

  function progressContract(type, amt) {
    for (let i = 0; i < state.contracts.length; i++) {
      const c = state.contracts[i];
      if (c.type === type && c.progress < c.target) {
        c.progress = Math.min(c.target, c.progress + amt);
      }
    }
  }

  function claimContract(idx) {
    const c = state.contracts[idx];
    if (!c || c.progress < c.target) return;
    if (c.rewardType === "rp") {
      state.rp += c.reward;
      toast(`Contract complete! +${c.reward} RP`);
    } else {
      state.cash = Math.min(MAX_VALUE, state.cash + c.reward);
      toast(`Contract complete! +${formatMoney(c.reward)}`);
    }
    if (window.SFX) window.SFX.achievement();
    state.contracts.splice(idx, 1, generateContract());
    updateHUD();
    openGoalsModal("contracts");
  }

  function checkAchievements() {
    let unlockedAny = false;
    for (const a of ACHIEVEMENTS) {
      if (!state.achievements[a.id] && a.check(state)) {
        state.achievements[a.id] = 1;
        unlockedAny = true;
        toast(`\uD83C\uDFC6 Achievement: ${a.name} (${a.bonus})`);
      }
    }
    if (unlockedAny && window.SFX) window.SFX.achievement();
  }

  // Modals: Goals (Contracts / Achievements / Codex), Expand, Prestige, Settings, Confirm
  function openGoalsModal(activeTab = "contracts") {
    ensureContracts();
    const codexCount = Object.keys(state.codex).length;
    const totalItems = ALL_ITEMS.length;
    const achCount = Object.keys(state.achievements).length;

    let contentHtml = "";
    if (activeTab === "contracts") {
      contentHtml = state.contracts.map((c, idx) => {
        const done = c.progress >= c.target;
        const pct = Math.min(100, Math.floor((c.progress / c.target) * 100));
        const rew = c.rewardType === "rp" ? `+${c.reward} RP` : `+${formatMoney(c.reward)}`;
        return `
          <div class="ach-row ${done ? "done" : ""}">
            <div style="flex:1">
              <strong>${c.label}</strong>
              <div style="color:#94a3b8;font-size:0.68rem;">${Math.floor(c.progress)} / ${c.target} (${pct}%) &middot; Reward: ${rew}</div>
            </div>
            <button class="buy-btn claim-contract" data-idx="${idx}" ${done ? "" : "disabled"} style="${done ? "" : "opacity:0.45"}">${done ? "Claim" : "Active"}</button>
          </div>
        `;
      }).join("");
    } else if (activeTab === "achievements") {
      contentHtml = `<div style="font-size:0.75rem;color:#94a3b8;margin-bottom:6px;">Unlocked: ${achCount} / ${ACHIEVEMENTS.length} &middot; Bonus Cash: +${Math.round((getAchievementCashMult() - 1) * 100)}% &middot; Bonus Speed: +${Math.round((getAchievementSpeedMult() - 1) * 100)}%</div>` +
        ACHIEVEMENTS.map((a) => {
          const done = !!state.achievements[a.id];
          return `
            <div class="ach-row ${done ? "done" : ""}">
              <div>
                <strong>${done ? "\u2705 " : ""}${a.name}</strong>
                <div style="color:#94a3b8;font-size:0.68rem;">${a.desc}</div>
              </div>
              <span class="item-badge ${done ? "badge-retired" : ""}">${a.bonus}</span>
            </div>
          `;
        }).join("");
    } else {
      const pct = Math.round((codexCount / totalItems) * 100);
      const discovered = ALL_ITEMS.filter((i) => state.codex[i.id]);
      contentHtml = `
        <div class="perk-row">
          <span>Discovered Machines</span>
          <strong style="color:#38bdf8">${codexCount} / ${totalItems} (${pct}%)</strong>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:10px;max-height:240px;overflow-y:auto;">
          ${discovered.map((i) => `<span class="item-badge" style="border:1px solid #${i.color.toString(16).padStart(6, "0")}">${i.name}</span>`).join("")}
        </div>
      `;
    }

    showModal("Goals, Achievements & Codex", `
      <div class="modal-tabs">
        <button class="modal-tab ${activeTab === "contracts" ? "active" : ""}" data-tab="contracts">Contracts</button>
        <button class="modal-tab ${activeTab === "achievements" ? "active" : ""}" data-tab="achievements">Awards (${achCount})</button>
        <button class="modal-tab ${activeTab === "codex" ? "active" : ""}" data-tab="codex">Codex (${codexCount})</button>
      </div>
      ${contentHtml}
    `);

    document.querySelectorAll(".modal-tab").forEach((b) => {
      b.onclick = () => openGoalsModal(b.dataset.tab);
    });
    document.querySelectorAll(".claim-contract").forEach((b) => {
      b.onclick = () => claimContract(Number(b.dataset.idx));
    });
  }

  function openExpandModal() {
    const nextIdx = state.gridTier + 1;
    if (nextIdx >= GRID_TIERS.length) {
      showModal("Factory Grid", `<p style="font-size:0.86rem;color:#cbd5e1;">Your factory is already at maximum size: <b>${GRID_W} &times; ${GRID_H}</b>!</p>`);
      return;
    }
    const next = GRID_TIERS[nextIdx];
    const costLabel = next.currency === "rp" ? `${next.cost} RP` : formatMoney(next.cost);
    const canBuy = next.currency === "rp" ? state.rp >= next.cost : state.cash >= next.cost;

    showModal("Expand Factory Floor", `
      <p style="font-size:0.84rem;color:#cbd5e1;line-height:1.5;">
        Current Grid: <b>${GRID_W} &times; ${GRID_H}</b><br/>
        Next Upgrade: <b>${next.label}</b><br/>
        Adds extra room for mega-lines, loops, and splitter networks.
      </p>
      <div class="perk-row">
        <span>Expansion Cost</span>
        <strong style="color:${canBuy ? "#22c55e" : "#ef4444"}">${costLabel}</strong>
      </div>
      <button id="do-expand" class="modal-confirm" style="background:${canBuy ? "#0284c7" : "#374151"};" ${canBuy ? "" : "disabled"}>
        ${canBuy ? `Expand to ${next.w}x${next.h}` : `Need ${costLabel}`}
      </button>
    `);

    const btn = document.getElementById("do-expand");
    if (btn && canBuy) {
      btn.onclick = () => {
        if (next.currency === "rp") state.rp -= next.cost;
        else state.cash -= next.cost;
        state.gridTier = nextIdx;
        GRID_W = next.w;
        GRID_H = next.h;
        buildGridFloor();
        recenterCamera();
        checkAchievements();
        if (window.SFX) window.SFX.prestige();
        toast(`Factory expanded to ${GRID_W}x${GRID_H}!`);
        closeModal();
        updateHUD();
        saveGame();
      };
    }
  }

  function openRetireModal() {
    const req = getRetireCost();
    const canRetire = state.cash >= req;
    const bonusRp = canRetire
      ? Math.max(1, Math.floor((1 + Math.log10(state.cash / req) * 1.5) * (1 + state.perks.rpBoost * 0.5)))
      : 0;

    showModal("Retirement System", `
      <p style="font-size:0.84rem;color:#cbd5e1;line-height:1.5;">
        Retiring resets <b>Cash</b>, <b>Grid</b>, and <b>Standard Shop Items</b>.<br/>
        You gain <b>+1 Retirement</b>, <b>+${bonusRp} RP</b>, a permanent multiplier boost, and unlock <b>Retired-Tier</b> machines.
        <br/><span style="color:#c084fc;">Vault items (Transcendent &amp; Special), Codex, Achievements, and Grid Expansions are kept!</span>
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
          if (rt) {
            scene.remove(rt.mesh);
            window.Models.disposeMachine(rt.anim);
          }
        });
        machineRuntime.clear();
        state.grid = {};
        undoStack = [];
        selectedItemId = null;
        setToolMode("inspect");

        state.retirements += 1;
        state.rp += bonusRp;
        state.cash = 250 * Math.pow(10, Math.min(state.transcendences * 2, 12));
        state.inventory = { belt_1: 12, drop_1: 1, upg_1: 1, melt_1: 1 };

        if (state.retirements === 1) {
          addOwned("drop_86", 1);
          toast("First Retirement Gift: Relic Vault Dropper!");
        } else {
          toast(`Retired! Now #${state.retirements} (+${bonusRp} RP)`);
        }

        placeStarterLine();
        rebuildTeleporterCache();
        checkAchievements();
        if (window.SFX) window.SFX.prestige();
        catalogDirty = true;
        closeModal();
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
      <p style="font-size:0.84rem;color:#cbd5e1;line-height:1.5;">
        Transcending resets <b>Cash, Grid, Shop Items, Retirements, and RP</b>.<br/>
        You gain <b>+1 Transcendence</b>, <b>+${rewardTs} TS</b>, a massive <b>6x permanent multiplier</b>, and unlock <b>Transcendent &amp; Special</b> Vault items!
      </p>
      <div class="perk-row">
        <span>Requirement</span>
        <strong style="color:${canTranscend ? "#22c55e" : "#ef4444"}">${req} Retirements (Have: ${state.retirements})</strong>
      </div>
      <div class="perk-row">
        <span>Your Transcendent Shards</span>
        <strong style="color:#c084fc">${state.ts} TS</strong>
      </div>
      <h3 style="margin-top:12px;font-size:0.84rem;color:#c084fc;">Permanent Transcendent Perks</h3>
      <div class="perk-row"><span>Hyper Belts (+20% speed) [Lv ${state.perks.beltSpeed}]</span><button class="buy-btn ts perk-buy" data-perk="beltSpeed">${perkCost(state.perks.beltSpeed)} TS</button></div>
      <div class="perk-row"><span>Overclocked Droppers (+15% rate) [Lv ${state.perks.dropSpeed}]</span><button class="buy-btn ts perk-buy" data-perk="dropSpeed">${perkCost(state.perks.dropSpeed)} TS</button></div>
      <div class="perk-row"><span>Expanded Factory (+50 Ore Cap) [Lv ${state.perks.oreCap}]</span><button class="buy-btn ts perk-buy" data-perk="oreCap">${perkCost(state.perks.oreCap)} TS</button></div>
      <div class="perk-row"><span>Legacy Mastery (+50% RP gain) [Lv ${state.perks.rpBoost}]</span><button class="buy-btn ts perk-buy" data-perk="rpBoost">${perkCost(state.perks.rpBoost)} TS</button></div>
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
        if (window.SFX) window.SFX.buy();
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
          if (rt) {
            scene.remove(rt.mesh);
            window.Models.disposeMachine(rt.anim);
          }
        });
        machineRuntime.clear();
        state.grid = {};
        undoStack = [];
        selectedItemId = null;
        setToolMode("inspect");

        state.transcendences += 1;
        state.ts += rewardTs;
        state.retirements = 0;
        state.rp = 0;
        state.cash = 10000;
        state.inventory = { belt_1: 15, drop_1: 1, upg_1: 1, melt_1: 1 };

        placeStarterLine();
        rebuildTeleporterCache();
        checkAchievements();
        if (window.SFX) window.SFX.prestige();
        toast(`TRANSCENDED! Tier #${state.transcendences} (+${rewardTs} TS)`);
        catalogDirty = true;
        closeModal();
        updateHUD();
        saveGame();
      };
    }
  }

  function openSettingsModal() {
    const s = state.settings;
    showModal("Settings & Save Manager", `
      <div class="perk-row"><span>Sound Effects (Web Audio)</span><input type="checkbox" id="set-sfx" ${s.sfx ? "checked" : ""} /></div>
      <div class="perk-row"><span>3D Particle Bursts</span><input type="checkbox" id="set-particles" ${s.particles ? "checked" : ""} /></div>
      <div class="perk-row"><span>Floating +$ Popups</span><input type="checkbox" id="set-float" ${s.floatText ? "checked" : ""} /></div>
      <div class="perk-row"><span>Low-Power Mobile Mode</span><input type="checkbox" id="set-low" ${s.lowPower ? "checked" : ""} /></div>
      <h3 style="margin-top:12px;font-size:0.84rem;color:#38bdf8;">Export / Import Save Code</h3>
      <textarea id="save-code" class="save-textarea" placeholder="Click Export to generate code, or paste code and click Import..."></textarea>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
        <button id="btn-export-save" class="buy-btn">Export Save</button>
        <button id="btn-import-save" class="buy-btn rp">Import Save</button>
      </div>
      <button id="btn-hard-reset" class="modal-confirm" style="background:#991b1b;margin-top:14px;">Hard Reset All Data</button>
    `);

    const applySettings = () => {
      state.settings.sfx = document.getElementById("set-sfx").checked;
      state.settings.particles = document.getElementById("set-particles").checked;
      state.settings.floatText = document.getElementById("set-float").checked;
      state.settings.lowPower = document.getElementById("set-low").checked;
      if (window.SFX) window.SFX.setEnabled(state.settings.sfx);
      renderer.setPixelRatio(state.settings.lowPower ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      updateAudioIcons();
      saveGame();
    };
    ["set-sfx", "set-particles", "set-float", "set-low"].forEach((id) => {
      document.getElementById(id).onchange = applySettings;
    });

    document.getElementById("btn-export-save").onclick = () => {
      saveGame();
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
      const ta = document.getElementById("save-code");
      ta.value = code;
      ta.select();
      if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
      toast("Save exported!");
    };
    document.getElementById("btn-import-save").onclick = () => {
      try {
        const raw = document.getElementById("save-code").value.trim();
        if (!raw) return toast("Paste a save code first.");
        const decoded = decodeURIComponent(escape(atob(raw)));
        JSON.parse(decoded); // Validate JSON
        localStorage.setItem(SAVE_KEY, decoded);
        location.reload();
      } catch (_) {
        toast("Invalid save code!");
      }
    };
    document.getElementById("btn-hard-reset").onclick = () => {
      showModal("Confirm Hard Reset", `
        <p style="font-size:0.84rem;color:#fca5a5;">This permanently deletes ALL progress, RP, TS, Vault items, and Achievements.</p>
        <button id="confirm-hard-reset" class="modal-confirm" style="background:#dc2626;">Yes, Wipe Everything</button>
      `);
      document.getElementById("confirm-hard-reset").onclick = () => {
        localStorage.removeItem(SAVE_KEY);
        location.reload();
      };
    };
  }

  function showModal(title, html) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = html;
    document.getElementById("modal-overlay").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modal-overlay").classList.add("hidden");
  }

  // Catalog Rendering (rebuilds on tab/search/filter change; updates counts/affordability incrementally!)
  function renderCatalog(forceRebuild = true) {
    const list = document.getElementById("catalog-list");
    if (forceRebuild) {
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
      catalogRefs.clear();
      const frag = document.createDocumentFragment();

      items.forEach((item) => {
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
        const swatchHex = "#" + item.color.toString(16).padStart(6, "0");

        card.innerHTML = `
          <div class="item-top">
            <span class="item-name-wrap">
              <span class="item-swatch" style="background:${swatchHex}"></span>
              <span class="item-name">${item.name}</span>
            </span>
            <span class="item-badge ${badgeClass}">${badgeLabel}</span>
          </div>
          <div class="item-desc">${item.desc}</div>
          <div class="item-actions">
            <span>Owned: <b class="owned-val">0</b></span>
            <div class="item-btn-group">
              ${item.currency === "cash" ? `<button class="sell-btn" type="button">Sell</button>` : ""}
              <button class="buy-btn ${item.currency !== "cash" ? item.currency : ""}" type="button">Buy ${costText}</button>
            </div>
          </div>
        `;

        const buyBtn = card.querySelector(".buy-btn");
        const sellBtn = card.querySelector(".sell-btn");
        const ownedEl = card.querySelector(".owned-val");

        card.onclick = (e) => {
          if (e.target === buyBtn) {
            e.stopPropagation();
            if (buyItem(item.id)) selectItem(item.id);
            return;
          }
          if (sellBtn && e.target === sellBtn) {
            e.stopPropagation();
            sellItem(item.id);
            return;
          }
          selectItem(item.id);
          // Auto-collapse portrait mobile drawer so user can build right away
          if (window.matchMedia("(max-width: 820px) and (orientation: portrait)").matches) {
            setDrawerOpen(false);
          }
        };

        catalogRefs.set(item.id, { card, ownedEl, buyBtn, sellBtn, item });
        frag.appendChild(card);
      });

      list.appendChild(frag);
    }

    refreshCatalogStates();
    catalogDirty = false;
  }

  function refreshCatalogStates() {
    catalogRefs.forEach(({ card, ownedEl, buyBtn, sellBtn, item }, id) => {
      const owned = getOwnedCount(id);
      ownedEl.textContent = owned;
      card.classList.toggle("selected", selectedItemId === id && toolMode === "place");
      const canAfford =
        item.currency === "cash" ? state.cash >= item.cost :
        item.currency === "rp" ? state.rp >= item.cost : state.ts >= item.cost;
      buyBtn.classList.toggle("cant-afford", !canAfford);
      if (sellBtn) {
        sellBtn.style.display = (state.inventory[id] || 0) > 0 ? "inline-block" : "none";
      }
    });
  }

  function setDrawerOpen(open) {
    const sb = document.getElementById("sidebar");
    sb.classList.toggle("drawer-open", open);
    sb.classList.toggle("drawer-collapsed", !open);
  }

  function setToolMode(mode) {
    toolMode = mode;
    if (mode !== "place") {
      ghostRoot.visible = false;
    }
    document.getElementById("btn-demolish").classList.toggle("active", mode === "store");
    document.getElementById("tc-store").classList.toggle("active", mode === "store");
    document.getElementById("tc-pan").classList.toggle("active", mode === "pan");
    document.getElementById("tc-inspect").classList.toggle("active", mode === "inspect");
    updateModeIndicator();
    refreshCatalogStates();
  }

  function updateModeIndicator() {
    const el = document.getElementById("mode-indicator");
    if (toolMode === "store") {
      el.textContent = "Mode: Store (Tap/Drag machines to pick up)";
    } else if (toolMode === "pan") {
      el.textContent = "Mode: Pan (Drag to move camera, Pinch to zoom)";
    } else if (toolMode === "place" && selectedItemId) {
      const item = ITEM_MAP.get(selectedItemId);
      el.textContent = item
        ? `Placing: ${item.name} ${DIRS[selectedDir].arrow} (Owned: ${getOwnedCount(selectedItemId)})`
        : "Mode: Inspect";
    } else {
      el.textContent = "Mode: Inspect (Tap placed machines to Overclock!)";
    }
  }

  function selectItem(id) {
    selectedItemId = id;
    setToolMode("place");
    const item = ITEM_MAP.get(id);
    if (item) updateGhostMesh(item);
  }

  function rotateDir() {
    selectedDir = (selectedDir + 3) % 4;
    const arrow = DIRS[selectedDir].arrow;
    document.getElementById("dir-label").textContent = arrow;
    document.getElementById("tc-dir").textContent = arrow;
    ghostRoot.rotation.z = selectedDir * (Math.PI / 2);
    updateModeIndicator();
    if (window.SFX) window.SFX.rotate();
  }

  function updateAudioIcons() {
    const ic = state.settings.sfx ? "\uD83D\uDD0A" : "\uD83D\uDD07";
    document.getElementById("btn-audio").textContent = ic;
    document.getElementById("m-audio").textContent = ic;
  }

  function updateHUD() {
    const cashTxt = formatMoney(state.cash);
    document.getElementById("stat-cash").textContent = cashTxt;
    document.getElementById("m-cash").textContent = cashTxt;

    const now = performance.now();
    recentEarnings = recentEarnings.filter((e) => now - e.t <= 3000);
    const cps = recentEarnings.reduce((sum, e) => sum + e.amt, 0) / 3;
    state.lastCps = cps;
    const cpsTxt = formatMoney(cps) + "/s";
    document.getElementById("stat-cps").textContent = cpsTxt;
    document.getElementById("m-cps").textContent = cpsTxt;

    document.getElementById("stat-retire").textContent = `${state.retirements} (${state.rp} RP)`;
    document.getElementById("stat-transcend").textContent = `${state.transcendences} (${state.ts} TS)`;
    document.getElementById("m-rp").textContent = `${state.rp} RP`;
    document.getElementById("m-ts").textContent = `${state.ts} TS`;
    document.getElementById("stat-ores").textContent = `${ores.length} / ${getMaxOres()}`;
    document.getElementById("stat-mult").textContent = `${formatShortNum(getGlobalMultiplier())}x`;
    document.getElementById("stat-grid").textContent = `${GRID_W}\u00D7${GRID_H}`;

    const rReq = getRetireCost();
    const rPct = Math.max(0, Math.min(100, rReq > 0 && state.cash > 0 ? (Math.log10(Math.max(1, state.cash)) / Math.log10(rReq)) * 100 : 0));
    document.getElementById("retire-req").textContent = `Req: ${formatMoney(rReq)}`;
    document.getElementById("retire-progress").style.width = `${state.cash >= rReq ? 100 : rPct}%`;

    const tReq = getTranscendReq();
    const tPct = Math.max(0, Math.min(100, (state.retirements / tReq) * 100));
    document.getElementById("transcend-req").textContent = `Req: ${tReq} Retires`;
    document.getElementById("transcend-progress").style.width = `${tPct}%`;

    document.getElementById("save-indicator").textContent = lastSavedText;
    refreshCatalogStates();
    checkAchievements();
    if (toolMode === "place") updateModeIndicator();
  }

  function toast(msg) {
    const c = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => el.remove(), 2700);
  }

  // Camera & Pixel-Perfect Raycast onto Z=0 Floor Plane
  function updateCameraBounds() {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h);
    const aspect = w / h;
    const baseSpan = aspect < 0.85 ? (GRID_W + 2) / aspect * 0.72 : (GRID_H + 5);
    const viewH = Math.max(7, baseSpan / zoom);
    const viewW = viewH * aspect;
    camera.left = -viewW / 2;
    camera.right = viewW / 2;
    camera.top = viewH / 2;
    camera.bottom = -viewH / 2;
    camera.position.set(camPos.x, camPos.y - 16, 17);
    camera.lookAt(camPos.x, camPos.y, 0);
    camera.updateProjectionMatrix();
  }

  function recenterCamera() {
    camPos.x = GRID_W / 2;
    camPos.y = GRID_H / 2;
    zoom = 1.02;
    updateCameraBounds();
  }

  function screenToWorld(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x: ndcX, y: ndcY }, camera);
    const ok = raycaster.ray.intersectPlane(floorPlane, rayHit);
    if (!ok) return { x: -999, y: -999 };
    return { x: rayHit.x, y: rayHit.y };
  }

  function screenToGrid(clientX, clientY) {
    const w = screenToWorld(clientX, clientY);
    return { gx: Math.floor(w.x), gy: Math.floor(w.y) };
  }

  function showTooltipAt(clientX, clientY, html) {
    const tooltip = document.getElementById("tooltip");
    tooltip.innerHTML = html;
    tooltip.classList.remove("hidden");
    const pad = 12;
    const tw = tooltip.offsetWidth || 220;
    const th = tooltip.offsetHeight || 80;
    const left = Math.min(window.innerWidth - tw - pad, Math.max(pad, clientX + 14));
    const top = Math.min(window.innerHeight - th - pad, Math.max(pad, clientY + 14));
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function hideTooltip() {
    document.getElementById("tooltip").classList.add("hidden");
  }

  function overclockTile(gx, gy) {
    const key = `${gx},${gy}`;
    const rt = machineRuntime.get(key);
    const placed = state.grid[key];
    if (!rt || !placed) return false;
    rt.overclock = 8;
    state.stats.overclocks++;
    progressContract("overclock", 1);
    spawnBurst(gx + 0.5, gy + 0.5, 0.55, 0xfacc15, 6);
    spawnFloatText(gx + 0.5, gy + 0.5, 0.85, "BOOST!", "boost");
    if (window.SFX) window.SFX.overclock();
    return true;
  }

  // Pointer & Multi-Touch Handling
  const dom = renderer.domElement;
  dom.addEventListener("contextmenu", (e) => e.preventDefault());

  dom.addEventListener("pointerdown", (e) => {
    if (window.SFX) window.SFX.unlock();
    dom.setPointerCapture(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 2-finger pinch start
    if (activePointers.size === 2) {
      isDraggingBuild = false;
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      lastPinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      lastPanWorld = screenToWorld(lastPinchMid.x, lastPinchMid.y);
      return;
    }

    if (e.button === 1 || (e.button === 2 && e.shiftKey)) {
      isRightPanning = true;
      lastPanWorld = screenToWorld(e.clientX, e.clientY);
      return;
    }

    const { gx, gy } = screenToGrid(e.clientX, e.clientY);
    dragStartPos = { x: e.clientX, y: e.clientY, gx, gy };
    lastPlacedKey = "";

    if (e.button === 2) {
      if (removeMachineFromGrid(gx, gy, true)) updateHUD();
      return;
    }

    if (toolMode === "pan") {
      lastPanWorld = screenToWorld(e.clientX, e.clientY);
      return;
    }

    if (toolMode === "store") {
      isDraggingBuild = true;
      if (removeMachineFromGrid(gx, gy, true)) {
        lastPlacedKey = `${gx},${gy}`;
        updateHUD();
      }
      return;
    }

    if (toolMode === "place" && selectedItemId) {
      isDraggingBuild = true;
      if (placeMachineOnGrid(gx, gy, selectedItemId, selectedDir, false, true)) {
        lastPlacedKey = `${gx},${gy}`;
        updateHUD();
      }
      return;
    }

    if (toolMode === "inspect") {
      lastPanWorld = screenToWorld(e.clientX, e.clientY);
    }
  });

  dom.addEventListener("pointermove", (e) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // 2-finger pinch zoom + pan
    if (activePointers.size >= 2) {
      const pts = [...activePointers.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      if (lastPinchDist > 8) {
        zoom = Math.max(0.5, Math.min(2.8, zoom * (dist / lastPinchDist)));
        updateCameraBounds();
      }
      if (lastPanWorld) {
        const curWorld = screenToWorld(mid.x, mid.y);
        camPos.x -= curWorld.x - lastPanWorld.x;
        camPos.y -= curWorld.y - lastPanWorld.y;
        updateCameraBounds();
      }
      lastPinchDist = dist;
      lastPinchMid = mid;
      lastPanWorld = screenToWorld(mid.x, mid.y);
      return;
    }

    // Panning (middle mouse, Pan mode, or dragging in Inspect mode)
    if (isRightPanning || (activePointers.size === 1 && (toolMode === "pan" || toolMode === "inspect") && lastPanWorld)) {
      const curWorld = screenToWorld(e.clientX, e.clientY);
      camPos.x -= curWorld.x - lastPanWorld.x;
      camPos.y -= curWorld.y - lastPanWorld.y;
      camPos.x = Math.max(-4, Math.min(GRID_W + 4, camPos.x));
      camPos.y = Math.max(-4, Math.min(GRID_H + 4, camPos.y));
      updateCameraBounds();
      lastPanWorld = screenToWorld(e.clientX, e.clientY);
      hideTooltip();
      return;
    }

    hoverTile = screenToGrid(e.clientX, e.clientY);
    const inBounds = hoverTile.gx >= 0 && hoverTile.gx < GRID_W && hoverTile.gy >= 0 && hoverTile.gy < GRID_H;
    const key = `${hoverTile.gx},${hoverTile.gy}`;

    // Drag-paint placing or storing
    if (isDraggingBuild && inBounds && key !== lastPlacedKey) {
      if (toolMode === "place" && selectedItemId) {
        if (placeMachineOnGrid(hoverTile.gx, hoverTile.gy, selectedItemId, selectedDir, false, true)) {
          lastPlacedKey = key;
          updateHUD();
        }
      } else if (toolMode === "store") {
        if (removeMachineFromGrid(hoverTile.gx, hoverTile.gy, true)) {
          lastPlacedKey = key;
          updateHUD();
        }
      }
    }

    // Hover ring & ghost preview
    if (inBounds && toolMode === "place" && selectedItemId) {
      const item = ITEM_MAP.get(selectedItemId);
      updateGhostMesh(item);
      ghostRoot.position.set(hoverTile.gx + 0.5, hoverTile.gy + 0.5, 0);
      ghostRoot.rotation.z = selectedDir * (Math.PI / 2);
      ghostRoot.visible = true;
      hoverRing.visible = true;
      hoverRing.position.set(hoverTile.gx + 0.5, hoverTile.gy + 0.5, 0.03);
      hoverRingMat.color.setHex(state.grid[key] ? 0xef4444 : 0x38bdf8);
    } else if (inBounds && toolMode === "store") {
      ghostRoot.visible = false;
      hoverRing.visible = true;
      hoverRing.position.set(hoverTile.gx + 0.5, hoverTile.gy + 0.5, 0.03);
      hoverRingMat.color.setHex(0xef4444);
    } else {
      ghostRoot.visible = false;
      hoverRing.visible = inBounds;
      if (inBounds) {
        hoverRing.position.set(hoverTile.gx + 0.5, hoverTile.gy + 0.5, 0.03);
        hoverRingMat.color.setHex(0x38bdf8);
      }
    }

    // Desktop hover tooltip
    if (e.pointerType === "mouse" && inBounds) {
      const placed = state.grid[key];
      if (placed) {
        const item = ITEM_MAP.get(placed.id);
        if (item) {
          showTooltipAt(
            e.clientX,
            e.clientY,
            `<strong>${item.name}</strong><br/><span style="color:#94a3b8">${item.desc}</span><br/><small style="color:#38bdf8">Inspect-Click: Overclock &middot; Right-Click: Store</small>`
          );
          return;
        }
      }
    }
    hideTooltip();
  });

  function endPointer(e) {
    // Check if it was a short tap in Inspect mode -> Overclock machine!
    if (dragStartPos && toolMode === "inspect" && activePointers.size === 1 && !isRightPanning) {
      const moved = Math.hypot(e.clientX - dragStartPos.x, e.clientY - dragStartPos.y);
      if (moved < 9) {
        const { gx, gy } = screenToGrid(e.clientX, e.clientY);
        const placed = state.grid[`${gx},${gy}`];
        if (placed) {
          overclockTile(gx, gy);
          const item = ITEM_MAP.get(placed.id);
          if (item && e.pointerType === "touch") {
            toast(`\u26A1 Boosted ${item.name}!`);
          }
        }
      }
    }
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) lastPinchDist = 0;
    if (activePointers.size === 0) {
      isDraggingBuild = false;
      isRightPanning = false;
      lastPanWorld = null;
      dragStartPos = null;
    }
  }

  dom.addEventListener("pointerup", endPointer);
  dom.addEventListener("pointercancel", endPointer);

  dom.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoom = Math.max(0.5, Math.min(2.8, zoom * (e.deltaY < 0 ? 1.12 : 0.9)));
    updateCameraBounds();
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!document.getElementById("modal-overlay").classList.contains("hidden")) {
        closeModal();
        return;
      }
      selectedItemId = null;
      setToolMode("inspect");
      return;
    }
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    if (document.activeElement && document.activeElement.tagName === "TEXTAREA") return;

    const k = e.key.toLowerCase();
    keysHeld[k] = true;

    if ((e.ctrlKey || e.metaKey) && k === "z") {
      e.preventDefault();
      undoLastAction();
    } else if (k === "r") {
      rotateDir();
    } else if (k === "x") {
      setToolMode(toolMode === "store" ? "inspect" : "store");
    }
  });

  window.addEventListener("keyup", (e) => {
    keysHeld[e.key.toLowerCase()] = false;
  });

  // Save / Load / Offline Earnings
  function saveGame() {
    try {
      state.lastSaved = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      const d = new Date();
      lastSavedText = `Saved ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`;
      const el = document.getElementById("save-indicator");
      if (el) el.textContent = lastSavedText;
    } catch (_) {}
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const fresh = createFreshState();
      state = Object.assign(fresh, parsed);
      state.perks = Object.assign(fresh.perks, parsed.perks || {});
      state.inventory = Object.assign({}, parsed.inventory || {});
      state.vault = Object.assign({}, parsed.vault || {});
      state.grid = Object.assign({}, parsed.grid || {});
      state.codex = Object.assign({}, parsed.codex || {});
      state.achievements = Object.assign({}, parsed.achievements || {});
      state.stats = Object.assign(fresh.stats, parsed.stats || {});
      state.settings = Object.assign(fresh.settings, parsed.settings || {});
      if (window.SFX) window.SFX.setEnabled(state.settings.sfx);

      const tier = Math.max(0, Math.min(GRID_TIERS.length - 1, state.gridTier || 0));
      state.gridTier = tier;
      GRID_W = GRID_TIERS[tier].w;
      GRID_H = GRID_TIERS[tier].h;
      camPos = { x: GRID_W / 2, y: GRID_H / 2 };

      Object.entries(state.grid).forEach(([key, placed]) => {
        if (!placed || !ITEM_MAP.has(placed.id)) {
          delete state.grid[key];
          return;
        }
        const [gx, gy] = key.split(",").map(Number);
        spawnMachineMesh(gx, gy, placed.id, placed.dir || 0);
        markCodex(placed.id);
      });
      rebuildTeleporterCache();
      ensureContracts();

      // Offline Earnings popup (if away >= 60s and had positive CPS)
      const awaySec = Math.min(8 * 3600, Math.floor((Date.now() - (parsed.lastSaved || Date.now())) / 1000));
      if (awaySec >= 60 && (parsed.lastCps || 0) > 1) {
        const earned = Math.min(MAX_VALUE, parsed.lastCps * awaySec * 0.4);
        state.cash = Math.min(MAX_VALUE, state.cash + earned);
        state.stats.lifetimeCash = Math.min(MAX_VALUE, state.stats.lifetimeCash + earned);
        setTimeout(() => {
          showModal("Welcome Back!", `
            <p style="font-size:0.86rem;color:#cbd5e1;line-height:1.5;">
              Your factory kept running for <b>${Math.floor(awaySec / 60)}m ${awaySec % 60}s</b> at 40% efficiency!
            </p>
            <div class="perk-row">
              <span>Offline Earnings</span>
              <strong style="color:#22c55e">+${formatMoney(earned)}</strong>
            </div>
            <button id="ok-offline" class="modal-confirm" style="background:#16a34a;">Awesome!</button>
          `);
          document.getElementById("ok-offline").onclick = closeModal;
        }, 350);
      }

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

  // Bind UI Controls
  document.getElementById("drawer-handle").onclick = () => {
    const sb = document.getElementById("sidebar");
    setDrawerOpen(sb.classList.contains("drawer-collapsed"));
  };

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.onclick = () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      currentCategory = tab.dataset.cat;
      renderCatalog(true);
    };
  });

  document.getElementById("search-input").oninput = () => renderCatalog(true);
  document.getElementById("filter-owned").onchange = () => renderCatalog(true);
  document.getElementById("btn-rotate").onclick = rotateDir;
  document.getElementById("btn-demolish").onclick = () => setToolMode(toolMode === "store" ? "inspect" : "store");
  document.getElementById("btn-undo").onclick = undoLastAction;
  document.getElementById("btn-expand").onclick = openExpandModal;
  document.getElementById("btn-clear").onclick = () => {
    showModal("Clear Factory Grid?", `
      <p style="font-size:0.84rem;color:#cbd5e1;line-height:1.5;">
        Return all placed machines to your inventory? Your Cash, RP, TS, and Vault items are safe.
      </p>
      <button id="confirm-clear" class="modal-confirm" style="background:#dc2626;">Yes, Return All Machines</button>
    `);
    document.getElementById("confirm-clear").onclick = () => {
      clearAllMachinesConfirmed();
      closeModal();
    };
  };
  document.getElementById("btn-save").onclick = () => { saveGame(); toast("Game saved!"); };
  document.getElementById("btn-retire").onclick = openRetireModal;
  document.getElementById("btn-transcend").onclick = openTranscendModal;

  const toggleAudio = () => {
    state.settings.sfx = !state.settings.sfx;
    if (window.SFX) window.SFX.setEnabled(state.settings.sfx);
    updateAudioIcons();
    toast(state.settings.sfx ? "Sound ON" : "Sound OFF");
    saveGame();
  };
  document.getElementById("btn-audio").onclick = toggleAudio;
  document.getElementById("m-audio").onclick = toggleAudio;
  document.getElementById("btn-goals").onclick = () => openGoalsModal("contracts");
  document.getElementById("m-goals").onclick = () => openGoalsModal("contracts");
  document.getElementById("btn-settings").onclick = openSettingsModal;
  document.getElementById("m-settings").onclick = openSettingsModal;

  // Floating Touch Controls
  document.getElementById("tc-pan").onclick = () => setToolMode(toolMode === "pan" ? "inspect" : "pan");
  document.getElementById("tc-rotate").onclick = rotateDir;
  document.getElementById("tc-store").onclick = () => setToolMode(toolMode === "store" ? "inspect" : "store");
  document.getElementById("tc-inspect").onclick = () => { selectedItemId = null; setToolMode("inspect"); };
  document.getElementById("tc-zoom-in").onclick = () => { zoom = Math.min(2.8, zoom * 1.18); updateCameraBounds(); };
  document.getElementById("tc-zoom-out").onclick = () => { zoom = Math.max(0.5, zoom / 1.18); updateCameraBounds(); };
  document.getElementById("tc-center").onclick = recenterCamera;

  document.getElementById("modal-close").onclick = closeModal;
  document.getElementById("modal-overlay").onclick = (e) => {
    if (e.target.id === "modal-overlay") closeModal();
  };
  window.addEventListener("resize", updateCameraBounds);
  window.addEventListener("beforeunload", saveGame);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) saveGame();
  });

  // Boot
  const loaded = loadGame();
  buildGridFloor();
  if (!loaded) {
    placeStarterLine();
    ensureContracts();
  }
  if (state.settings.lowPower) renderer.setPixelRatio(1);
  updateAudioIcons();
  updateCameraBounds();
  renderCatalog(true);
  setToolMode("inspect");
  updateHUD();

  let lastTime = performance.now();
  let hudTimer = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    // Keyboard camera pan
    const panSpd = 12 / zoom;
    let moved = false;
    if (keysHeld["w"] || keysHeld["arrowup"]) { camPos.y += panSpd * dt; moved = true; }
    if (keysHeld["s"] || keysHeld["arrowdown"]) { camPos.y -= panSpd * dt; moved = true; }
    if (keysHeld["a"] || keysHeld["arrowleft"]) { camPos.x -= panSpd * dt; moved = true; }
    if (keysHeld["d"] || keysHeld["arrowright"]) { camPos.x += panSpd * dt; moved = true; }
    if (moved) {
      camPos.x = Math.max(-4, Math.min(GRID_W + 4, camPos.x));
      camPos.y = Math.max(-4, Math.min(GRID_H + 4, camPos.y));
      updateCameraBounds();
    }

    updateSimulation(dt);
    renderer.render(scene, camera);

    hudTimer += dt;
    if (hudTimer >= 0.25) {
      hudTimer = 0;
      updateHUD();
      if (catalogDirty) refreshCatalogStates();
    }
  }

  setInterval(saveGame, 10000);
  requestAnimationFrame(animate);
})();