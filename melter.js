// 100 Original Melters (Furnaces): 85 Shop Progression + 5 Retired + 5 Transcendent + 5 Special
(function () {
  const STANDARD_NAMES = [
    // Tier 1-2 (1-15)
    "Campfire Pit", "Clay Kiln", "Brick Furnace", "Iron Stove", "Coal Smelter",
    "Foundry Vat", "Blast Furnace", "Crucible Pit", "Coke Oven", "Slag Melter",
    "Oil Burner", "Gas Furnace", "Propane Kiln", "Refinery Vat", "Tar Pit",
    // Tier 3-4 (16-35)
    "Induction Vat", "Arc Furnace", "Electric Kiln", "Resistor Pit", "Carbon Furnace",
    "Solar Mirror", "Thermal Tower", "Fresnel Pit", "Heliostat Vat", "Sun Melter",
    "Magma Basin", "Lava Crucible", "Caldera Pit", "Volcano Vat", "Geothermal Core",
    "Plasma Vat", "Ion Incinerator", "Torch Pit", "Corona Vat", "Lightning Core",
    // Tier 5-6 (36-55)
    "Laser Smelter", "Optical Pit", "Photon Furnace", "Mirror Vat", "Prism Core",
    "Fission Core", "Reactor Pit", "Isotope Vat", "Plutonium Kiln", "Meltdown Pit",
    "Fusion Core", "Tokamak Pit", "Stellarator Vat", "Deuterium Kiln", "Sunspot Core",
    "Cryo Shatter", "Kelvin Crusher", "Frost Pit", "Glacier Vat", "Zero Core",
    // Tier 7-8 (56-75)
    "Sonic Melter", "Resonance Pit", "Harmonic Vat", "Pulse Kiln", "Echo Core",
    "Gravity Crusher", "Density Pit", "Neutron Vat", "Dwarf Star Kiln", "Pulsar Core",
    "Quantum Pit", "Wave Dissolver", "Entangle Vat", "Planck Kiln", "Flux Core",
    "Rift Furnace", "Warp Pit", "Portal Vat", "Dimension Kiln", "Wormhole Core",
    // Tier 9-10 (76-85)
    "Antimatter Pit", "Annihilator Vat", "Positron Kiln", "Gamma Core", "Void Maw",
    "Black Hole Pit", "Event Horizon", "Singularity Vat", "Chrono Furnace", "Aether Maw"
  ];

  const TIER_COLORS = [
    0xdc2626, 0xea580c, 0xd97706, 0xca8a04, 0x16a34a,
    0x0d9488, 0x2563eb, 0x7c3aed, 0xc026d3, 0xe11d48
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

  function pickMelterArchetype(name, idx) {
    const n = name.toLowerCase();
    if (n.includes("kiln") || n.includes("oven") || n.includes("stove")) return "kiln";
    if (n.includes("vat") || n.includes("crucible") || n.includes("basin")) return "vat";
    if (n.includes("tower") || n.includes("solar") || n.includes("mirror") || n.includes("sun")) return "tower";
    if (n.includes("reactor") || n.includes("fission") || n.includes("fusion") || n.includes("tokamak") || n.includes("isotope")) return "reactor";
    if (n.includes("black hole") || n.includes("singularity") || n.includes("horizon") || n.includes("maw") || n.includes("wormhole") || n.includes("rift") || n.includes("portal")) return "blackhole";
    if (n.includes("cryo") || n.includes("frost") || n.includes("glacier") || n.includes("zero") || n.includes("kelvin")) return "cryo";
    if (n.includes("pit") || n.includes("campfire") || n.includes("caldera")) return "pit";
    const fallbacks = ["furnace", "vat", "kiln", "pit", "reactor", "tower"];
    return fallbacks[idx % fallbacks.length];
  }

  const MELTERS = [];

  STANDARD_NAMES.forEach((name, idx) => {
    const num = idx + 1;
    const tier = Math.min(10, Math.floor(idx / 8.5) + 1);
    const cost = idx === 0 ? 40 : Math.floor(70 * Math.pow(2.4, idx));
    const sellMult = idx === 0 ? 1.0 : Number((1.15 * Math.pow(1.075, idx)).toFixed(2));
    const archetype = pickMelterArchetype(name, idx);
    const hueShift = (idx * 31 + 20) % 360;
    const accentColor = hslToHex(hueShift, 0.85, 0.6);

    MELTERS.push({
      id: `melt_${num}`,
      category: "melter",
      name,
      tier,
      rarity: "standard",
      currency: "cash",
      cost,
      sellMult,
      color: TIER_COLORS[tier - 1],
      accentColor,
      archetype,
      variant: idx,
      special: null,
      desc: `Melts ores for ${formatMult(sellMult)}x cash value.`
    });
  });

  // 5 Retired-Exclusive Melters (86-90)
  const RETIRED_MELTERS = [
    { name: "Veteran Furnace", cost: 3, sellMult: 25, color: 0xf59e0b, accentColor: 0xfef08a, archetype: "furnace", desc: "Retired I: Melts ores for 25x value." },
    { name: "Relic Crucible", cost: 8, sellMult: 90, color: 0xd97706, accentColor: 0xfde68a, archetype: "vat", desc: "Retired II: Melts ores for 90x value." },
    { name: "Legacy Smelter", cost: 16, sellMult: 350, color: 0xeab308, accentColor: 0xfef9c3, archetype: "kiln", desc: "Retired III: Melts ores for 350x value." },
    { name: "Sovereign Vat", cost: 32, sellMult: 1500, color: 0xca8a04, accentColor: 0xfde047, archetype: "tower", desc: "Retired IV: Melts ores for 1.5Kx value." },
    { name: "Elder Forge", cost: 60, sellMult: 7500, color: 0xfbbf24, accentColor: 0xffffff, archetype: "reactor", desc: "Retired V: Melts ores for 7.5Kx value." }
  ];

  RETIRED_MELTERS.forEach((m, i) => {
    MELTERS.push({
      id: `melt_${86 + i}`,
      category: "melter",
      tier: 11,
      rarity: "retired",
      currency: "rp",
      variant: 85 + i,
      special: null,
      ...m
    });
  });

  // 5 Transcendent-Exclusive Melters (91-95)
  const TRANSCEND_MELTERS = [
    { name: "Astral Crucible", cost: 1, sellMult: 4e4, color: 0x9333ea, accentColor: 0xf0abfc, archetype: "vat", desc: "Transcendent I: 40Kx sell multiplier." },
    { name: "Celestial Maw", cost: 3, sellMult: 3e5, color: 0xa855f7, accentColor: 0x38bdf8, archetype: "blackhole", desc: "Transcendent II: 300Kx sell multiplier." },
    { name: "Zenith Furnace", cost: 7, sellMult: 3e6, color: 0x7e22ce, accentColor: 0xfde047, archetype: "tower", desc: "Transcendent III: 3Mx sell multiplier." },
    { name: "Nirvana Core", cost: 16, sellMult: 4e7, color: 0xc026d3, accentColor: 0xf5d0fe, archetype: "reactor", desc: "Transcendent IV: 40Mx sell multiplier." },
    { name: "Omniverse Vat", cost: 35, sellMult: 1e9, color: 0xd946ef, accentColor: 0xffffff, archetype: "blackhole", desc: "Transcendent V: 1Bx sell multiplier." }
  ];

  TRANSCEND_MELTERS.forEach((m, i) => {
    MELTERS.push({
      id: `melt_${91 + i}`,
      category: "melter",
      tier: 12,
      rarity: "transcendent",
      currency: "ts",
      variant: 90 + i,
      special: null,
      ...m
    });
  });

  // 5 Special Mechanics Melters (96-100)
  const SPECIAL_MELTERS = [
    {
      id: "melt_96", name: "Upgrade Devourer", currency: "cash", cost: 1e7,
      sellMult: 3.5, color: 0xec4899, accentColor: 0xfde047, archetype: "blackhole", variant: 95,
      special: "tagBonus", desc: "SPECIAL: 3.5x base, multiplied by (1 + 0.65 * ore upgrades)!"
    },
    {
      id: "melt_97", name: "Critical Crucible", currency: "rp", cost: 6,
      sellMult: 60, color: 0xf43f5e, accentColor: 0xfef08a, archetype: "vat", variant: 96,
      special: "crit", desc: "SPECIAL: 60x base with a 25% chance for a 10x CRITICAL payout!"
    },
    {
      id: "melt_98", name: "Legacy Mint", currency: "rp", cost: 15,
      sellMult: 200, color: 0xf59e0b, accentColor: 0xffffff, archetype: "tower", variant: 97,
      special: "rpTrickle", desc: "SPECIAL: 200x payout & 2% chance per ore to mint +1 RP."
    },
    {
      id: "melt_99", name: "Elemental Reactor", currency: "ts", cost: 3,
      sellMult: 2e4, color: 0x14b8a6, accentColor: 0x5eead4, archetype: "reactor", variant: 98,
      special: "radiantBonus", desc: "SPECIAL: 20Kx normal, or 15x MORE on Radiant Ores!"
    },
    {
      id: "melt_100", name: "Transcendence Altar", currency: "ts", cost: 10,
      sellMult: 1e6, color: 0xa855f7, accentColor: 0xfef08a, archetype: "altar", variant: 99,
      special: "transcendScale", desc: "SPECIAL: 1Mx base multiplied by 2.5^(Transcendences + 1)!"
    }
  ];

  SPECIAL_MELTERS.forEach((m) => {
    MELTERS.push({
      category: "melter",
      tier: 13,
      rarity: "special",
      ...m
    });
  });

  function formatMult(n) {
    if (!Number.isFinite(n)) return "MAX";
    if (n < 1e3) return n.toFixed(1);
    const s = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc"];
    const e = Math.floor(Math.log10(n) / 3);
    if (e - 1 < s.length) return (n / Math.pow(10, e * 3)).toFixed(1) + s[e - 1];
    return n.toExponential(1);
  }

  window.MELTERS = MELTERS;
})();