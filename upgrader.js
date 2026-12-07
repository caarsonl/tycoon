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

  const UPGRADERS = [];

  STANDARD_NAMES.forEach((name, idx) => {
    const num = idx + 1;
    const tier = Math.min(10, Math.floor(idx / 8.5) + 1);
    const cost = idx === 0 ? 60 : Math.floor(80 * Math.pow(2.45, idx));
    const mult = Number((1.25 + tier * 0.22 + (idx % 8) * 0.08).toFixed(2));
    const addFlat = idx < 10 ? Math.floor(10 * Math.pow(2.2, idx)) : 0;
    const maxCap = Math.pow(10, Math.min(280, 4 + Math.floor(idx * 1.15)));
    const maxUses = idx % 5 === 0 ? 2 : 1;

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
      special: null,
      desc: `${addFlat ? `+$${addFlat} & ` : ""}${mult}x value (Cap: $${formatShort(maxCap)}, Max ${maxUses}x/ore).`
    });
  });

  // 5 Retired-Exclusive Upgraders (86-90)
  const RETIRED_UPGRADERS = [
    { name: "Veteran Polish", cost: 2, mult: 4.5, maxCap: 1e35, maxUses: 1, color: 0xf59e0b, desc: "Retired I: 4.5x ore value up to $1e35." },
    { name: "Relic Refiner", cost: 6, mult: 7.0, maxCap: 1e55, maxUses: 1, color: 0xd97706, desc: "Retired II: 7x ore value up to $1e55." },
    { name: "Legacy Infuser", cost: 14, mult: 12.0, maxCap: 1e80, maxUses: 1, color: 0xeab308, desc: "Retired III: 12x ore value up to $1e80." },
    { name: "Sovereign Gate", cost: 28, mult: 20.0, maxCap: 1e115, maxUses: 2, color: 0xca8a04, desc: "Retired IV: 20x ore value (usable 2x per ore!)." },
    { name: "Elder Amplifier", cost: 55, mult: 35.0, maxCap: 1e160, maxUses: 1, color: 0xfbbf24, desc: "Retired V: 35x ore value up to $1e160." }
  ];

  RETIRED_UPGRADERS.forEach((u, i) => {
    UPGRADERS.push({
      id: `upg_${86 + i}`,
      category: "upgrader",
      tier: 11,
      rarity: "retired",
      currency: "rp",
      addFlat: 0,
      special: null,
      ...u
    });
  });

  // 5 Transcendent-Exclusive Upgraders (91-95)
  const TRANSCEND_UPGRADERS = [
    { name: "Astral Gate", cost: 1, mult: 50, maxCap: 1e200, maxUses: 1, color: 0x9333ea, desc: "Transcendent I: 50x ore value (huge cap)." },
    { name: "Celestial Prism", cost: 3, mult: 120, maxCap: 1e240, maxUses: 1, color: 0xa855f7, desc: "Transcendent II: 120x ore value." },
    { name: "Zenith Amplifier", cost: 7, mult: 300, maxCap: 1e275, maxUses: 1, color: 0x7e22ce, desc: "Transcendent III: 300x ore value." },
    { name: "Nirvana Arch", cost: 15, mult: 800, maxCap: 1e295, maxUses: 2, color: 0xc026d3, desc: "Transcendent IV: 800x ore value (2x/ore)." },
    { name: "Omniverse Beam", cost: 30, mult: 2500, maxCap: 1e304, maxUses: 1, color: 0xd946ef, desc: "Transcendent V: 2,500x ore value, near-infinite cap." }
  ];

  TRANSCEND_UPGRADERS.forEach((u, i) => {
    UPGRADERS.push({
      id: `upg_${91 + i}`,
      category: "upgrader",
      tier: 12,
      rarity: "transcendent",
      currency: "ts",
      addFlat: 0,
      special: null,
      ...u
    });
  });

  // 5 Special Mechanics Upgraders (96-100)
  const SPECIAL_UPGRADERS = [
    {
      id: "upg_96", name: "Memory Wiper", currency: "rp", cost: 5,
      mult: 1.5, maxCap: 1e300, maxUses: 1, color: 0xec4899,
      special: "resetTags", desc: "SPECIAL: Resets all other upgrader limits on the ore (1x per ore) for looping!"
    },
    {
      id: "upg_97", name: "Ore Duplicator", currency: "cash", cost: 2.5e7,
      mult: 1.1, maxCap: 1e300, maxUses: 1, color: 0x06b6d4,
      special: "clone", desc: "SPECIAL: Clones passing ore into 2 identical ores (1x per ore)."
    },
    {
      id: "upg_98", name: "Overclock Gate", currency: "rp", cost: 12,
      mult: 2.0, maxCap: 1e300, maxUses: 1, color: 0xf43f5e,
      special: "tagScale", desc: "SPECIAL: Multiplies value by (2 + 0.75 * upgrades already on ore)."
    },
    {
      id: "upg_99", name: "Cap Breaker", currency: "ts", cost: 4,
      mult: 15.0, maxCap: 1e305, maxUses: 1, color: 0x10b981,
      special: "capBreaker", desc: "SPECIAL: No value cap! 15x boost & marks ore as Radiant."
    },
    {
      id: "upg_100", name: "Radiant Enhancer", currency: "ts", cost: 9,
      mult: 5.0, maxCap: 1e305, maxUses: 1, color: 0x14b8a6,
      special: "radiantBoost", desc: "SPECIAL: 5x normal ores, or 100x if the ore is Radiant!"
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
    if (n < 1e3) return Math.floor(n).toString();
    const s = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
    const e = Math.floor(Math.log10(n) / 3);
    if (e - 1 < s.length) return (n / Math.pow(10, e * 3)).toFixed(1) + s[e - 1];
    return n.toExponential(1);
  }

  window.UPGRADERS = UPGRADERS;
})();