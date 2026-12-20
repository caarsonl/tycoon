// 100 Original Upgraders: 85 Shop Progression + 5 Retired + 5 Transcendent + 5 Special
(function () {
  const STANDARD_NAMES = [
    // Tier 1-2 (1-15)
    "Wire Brush", "Sandblaster", "Acid Wash", "Steam Jet", "Polish Wheel",
    "Heat Lamp", "Kiln Tunnel", "Induction Arch", "Torch Gate", "Forge Tunnel",
    "Magnet Gate", "Static Arch", "Copper Coil", "Spark Rail", "Fuse Tunnel",
    // Tier 3-4 (16-35)
    "Cryo Mist", "Frost Gate", "Chill Arch", "Nitrogen Bath", "Subzero Tunnel",
    "Laser Etcher", "Ruby Beam", "Focus Lens", "Mirror Gate", "Prism Arch",
    "Alloy Infuser", "Carbon Coater", "Chrome Plater", "Gold Gilder", "Silver Glaze",
    "Pressure Gate", "Vacuum Seal", "Sonic Cleaner", "Ultrasonic Arch", "Resonance Gate",
    // Tier 5-6 (36-55)
    "Gamma Wash", "X-Ray Tunnel", "Isotope Bath", "Isotope Gate", "Fission Arch",
    "Plasma Curtain", "Ion Stream", "Arc Welder", "Bolt Tunnel", "Lightning Gate",
    "Magma Spray", "Lava Curtain", "Ember Tunnel", "Pyro Arch", "Solar Flare",
    "Crystal Pulse", "Diamond Dust", "Sapphire Mist", "Emerald Glow", "Amethyst Beam",
    // Tier 7-8 (56-75)
    "Gravity Press", "Kinetic Gate", "Momentum Arch", "Inertia Tunnel", "Velocity Beam",
    "Quantum Tunnel", "Phase Shifter", "Entangler Gate", "Wave Arch", "Flux Tunnel",
    "Nebula Wash", "Starlight Gate", "Comet Dust", "Pulsar Beam", "Quasar Tunnel",
    "Photon Matrix", "Tachyon Gate", "Warp Tunnel", "Rift Arch", "Horizon Beam",
    // Tier 9-10 (76-85)
    "Antimatter Gate", "Positron Field", "Boson Tunnel", "Singularity Lens", "Void Gate",
    "Chrono Dilator", "Aether Gate", "Reality Loom", "Cosmos Arch", "Infinity Tunnel"
  ];

  const TIER_COLORS = [
    0x3b82f6, 0x0ea5e9, 0x10b981, 0x84cc16, 0xeab308,
    0xf97316, 0xef4444, 0xec4899, 0xa855f7, 0x6366f1
  ];

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const toByte = (v) => Math.round((v + m) * 255);
    return (toByte(r) << 16) | (toByte(g) << 8) | toByte(b);
  }

  function pickUpgraderArchetype(name, idx) {
    const n = name.toLowerCase();
    if (n.includes("tunnel")) return "tunnel";
    if (n.includes("coil") || n.includes("magnet") || n.includes("static") || n.includes("spark") || n.includes("lightning") || n.includes("bolt") || n.includes("arc")) return "coil";
    if (n.includes("laser") || n.includes("beam") || n.includes("lens") || n.includes("prism") || n.includes("mirror") || n.includes("photon")) return "laser";
    if (n.includes("cryo") || n.includes("frost") || n.includes("chill") || n.includes("nitrogen") || n.includes("subzero")) return "cryo";
    if (n.includes("press") || n.includes("vacuum") || n.includes("pressure") || n.includes("gravity")) return "press";
    if (n.includes("wash") || n.includes("bath") || n.includes("mist") || n.includes("spray") || n.includes("curtain") || n.includes("dust")) return "spray";
    if (n.includes("void") || n.includes("warp") || n.includes("rift") || n.includes("singularity") || n.includes("quantum") || n.includes("chrono") || n.includes("aether") || n.includes("reality")) return "portal";
    if (n.includes("brush") || n.includes("wheel") || n.includes("sand") || n.includes("steam") || n.includes("sonic")) return "roller";
    const fallbacks = ["arch", "laser", "coil", "tunnel", "press", "spray"];
    return fallbacks[idx % fallbacks.length];
  }

  const UPGRADERS = [];

  STANDARD_NAMES.forEach((name, idx) => {
    const num = idx + 1;
    const tier = Math.min(10, Math.floor(idx / 8.5) + 1);
    const cost = idx === 0 ? 60 : Math.floor(85 * Math.pow(2.38, idx));
    // Smooth monotonic multiplier curve (no idx % 8 dips)
    const mult = Number((1.35 + idx * 0.065 + (tier - 1) * 0.05).toFixed(2));
    const addFlat = idx < 10 ? Math.floor(8 * Math.pow(2.05, idx)) : 0;
    const maxCap = Math.pow(10, Math.min(240, 4 + Math.floor(idx * 0.95)));
    const maxUses = idx % 5 === 0 ? 2 : 1;
    const archetype = pickUpgraderArchetype(name, idx);
    const hueShift = (idx * 37 + 190) % 360;
    const accentColor = hslToHex(hueShift, 0.78, 0.62);

    UPGRADERS.push({
      id: `upg_${num}`,
      category: "upgrader",
      name,
      tier,
      rarity: "standard",
      currency: "cash",
      cost,
      mult,
      addFlat,
      maxCap,
      maxUses,
      color: TIER_COLORS[tier - 1],
      accentColor,
      archetype,
      variant: idx,
      special: null,
      desc: `${addFlat ? `+$${formatShort(addFlat)} & ` : ""}${mult}x value (Cap: $${formatShort(maxCap)}, Max ${maxUses}x/ore).`
    });
  });

  // 5 Retired-Exclusive Upgraders (86-90)
  const RETIRED_UPGRADERS = [
    { name: "Veteran Polish", cost: 2, mult: 3.5, maxCap: 1e30, maxUses: 1, color: 0xf59e0b, accentColor: 0xfef08a, archetype: "roller", desc: "Retired I: 3.5x ore value up to $1e30." },
    { name: "Relic Refiner", cost: 6, mult: 5.5, maxCap: 1e45, maxUses: 1, color: 0xd97706, accentColor: 0xfde68a, archetype: "arch", desc: "Retired II: 5.5x ore value up to $1e45." },
    { name: "Legacy Infuser", cost: 14, mult: 8.5, maxCap: 1e65, maxUses: 1, color: 0xeab308, accentColor: 0xfef9c3, archetype: "laser", desc: "Retired III: 8.5x ore value up to $1e65." },
    { name: "Sovereign Gate", cost: 28, mult: 14.0, maxCap: 1e90, maxUses: 2, color: 0xca8a04, accentColor: 0xfde047, archetype: "portal", desc: "Retired IV: 14x ore value (usable 2x per ore!)." },
    { name: "Elder Amplifier", cost: 55, mult: 22.0, maxCap: 1e120, maxUses: 1, color: 0xfbbf24, accentColor: 0xffffff, archetype: "coil", desc: "Retired V: 22x ore value up to $1e120." }
  ];

  RETIRED_UPGRADERS.forEach((u, i) => {
    UPGRADERS.push({
      id: `upg_${86 + i}`,
      category: "upgrader",
      tier: 11,
      rarity: "retired",
      currency: "rp",
      addFlat: 0,
      variant: 85 + i,
      special: null,
      ...u
    });
  });

  // 5 Transcendent-Exclusive Upgraders (91-95)
  const TRANSCEND_UPGRADERS = [
    { name: "Astral Gate", cost: 1, mult: 30, maxCap: 1e155, maxUses: 1, color: 0x9333ea, accentColor: 0xf0abfc, archetype: "portal", desc: "Transcendent I: 30x ore value (huge cap)." },
    { name: "Celestial Prism", cost: 3, mult: 60, maxCap: 1e190, maxUses: 1, color: 0xa855f7, accentColor: 0x38bdf8, archetype: "laser", desc: "Transcendent II: 60x ore value." },
    { name: "Zenith Amplifier", cost: 7, mult: 120, maxCap: 1e225, maxUses: 1, color: 0x7e22ce, accentColor: 0xfde047, archetype: "coil", desc: "Transcendent III: 120x ore value." },
    { name: "Nirvana Arch", cost: 15, mult: 260, maxCap: 1e260, maxUses: 2, color: 0xc026d3, accentColor: 0xf5d0fe, archetype: "tunnel", desc: "Transcendent IV: 260x ore value (2x/ore)." },
    { name: "Omniverse Beam", cost: 30, mult: 600, maxCap: 1e295, maxUses: 1, color: 0xd946ef, accentColor: 0xffffff, archetype: "portal", desc: "Transcendent V: 600x ore value, near-infinite cap." }
  ];

  TRANSCEND_UPGRADERS.forEach((u, i) => {
    UPGRADERS.push({
      id: `upg_${91 + i}`,
      category: "upgrader",
      tier: 12,
      rarity: "transcendent",
      currency: "ts",
      addFlat: 0,
      variant: 90 + i,
      special: null,
      ...u
    });
  });

  // 5 Special Mechanics Upgraders (96-100)
  const SPECIAL_UPGRADERS = [
    {
      id: "upg_96", name: "Memory Wiper", currency: "rp", cost: 5,
      mult: 1.25, maxCap: 1e295, maxUses: 1, color: 0xec4899, accentColor: 0xfce7f3, archetype: "portal", variant: 95,
      special: "resetTags", desc: "SPECIAL: Resets all other upgrader limits on ore (1x/ore; cannot re-clone)!"
    },
    {
      id: "upg_97", name: "Ore Duplicator", currency: "cash", cost: 2.5e7,
      mult: 1.0, maxCap: 1e295, maxUses: 1, color: 0x06b6d4, accentColor: 0x67e8f9, archetype: "press", variant: 96,
      special: "clone", desc: "SPECIAL: Clones passing ore into 2 identical ores (1x per ore)."
    },
    {
      id: "upg_98", name: "Overclock Gate", currency: "rp", cost: 12,
      mult: 1.8, maxCap: 1e295, maxUses: 1, color: 0xf43f5e, accentColor: 0xfde047, archetype: "coil", variant: 97,
      special: "tagScale", desc: "SPECIAL: Multiplies value by (1.8 + 0.45 * upgrades already on ore)."
    },
    {
      id: "upg_99", name: "Cap Breaker", currency: "ts", cost: 4,
      mult: 10.0, maxCap: 1e305, maxUses: 1, color: 0x10b981, accentColor: 0x5eead4, archetype: "laser", variant: 98,
      special: "capBreaker", desc: "SPECIAL: No value cap! 10x boost & marks ore as Radiant."
    },
    {
      id: "upg_100", name: "Radiant Enhancer", currency: "ts", cost: 9,
      mult: 3.0, maxCap: 1e305, maxUses: 1, color: 0x14b8a6, accentColor: 0xffffff, archetype: "cryo", variant: 99,
      special: "radiantBoost", desc: "SPECIAL: 3x normal ores, or 25x if the ore is Radiant!"
    }
  ];

  SPECIAL_UPGRADERS.forEach((u) => {
    UPGRADERS.push({
      category: "upgrader",
      tier: 13,
      rarity: "special",
      addFlat: 0,
      ...u
    });
  });

  function formatShort(n) {
    if (!Number.isFinite(n)) return "MAX";
    if (n < 1e3) return Math.floor(n).toString();
    const s = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
    const e = Math.floor(Math.log10(n) / 3);
    if (e - 1 < s.length) return (n / Math.pow(10, e * 3)).toFixed(1) + s[e - 1];
    return n.toExponential(1);
  }

  window.UPGRADERS = UPGRADERS;
})();