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

  const MELTERS = [];

  STANDARD_NAMES.forEach((name, idx) => {
    const num = idx + 1;
    const tier = Math.min(10, Math.floor(idx / 8.5) + 1);
    const cost = idx === 0 ? 40 : Math.floor(75 * Math.pow(2.48, idx));
    const sellMult = idx === 0 ? 1.0 : Number((1.2 * Math.pow(1.26, idx)).toFixed(2));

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
      special: null,
      desc: `Melts ores for ${formatMult(sellMult)}x cash value.`
    });
  });

  // 5 Retired-Exclusive Melters (86-90)
  const RETIRED_MELTERS = [
    { name: "Veteran Furnace", cost: 3, sellMult: 150, color: 0xf59e0b, desc: "Retired I: Melts ores for 150x value." },
    { name: "Relic Crucible", cost: 8, sellMult: 1200, color: 0xd97706, desc: "Retired II: Melts ores for 1.2Kx value." },
    { name: "Legacy Smelter", cost: 16, sellMult: 15000, color: 0xeab308, desc: "Retired III: Melts ores for 15Kx value." },
    { name: "Sovereign Vat", cost: 32, sellMult: 250000, color: 0xca8a04, desc: "Retired IV: Melts ores for 250Kx value." },
    { name: "Elder Forge", cost: 60, sellMult: 5e6, color: 0xfbbf24, desc: "Retired V: Melts ores for 5Mx value." }
  ];

  RETIRED_MELTERS.forEach((m, i) => {
    MELTERS.push({
      id: `melt_${86 + i}`,
      category: "melter",
      tier: 11,
      rarity: "retired",
      currency: "rp",
      special: null,
      ...m
    });
  });

  // 5 Transcendent-Exclusive Melters (91-95)
  const TRANSCEND_MELTERS = [
    { name: "Astral Crucible", cost: 1, sellMult: 1e8, color: 0x9333ea, desc: "Transcendent I: 100Mx sell multiplier." },
    { name: "Celestial Maw", cost: 3, sellMult: 1e11, color: 0xa855f7, desc: "Transcendent II: 100Bx sell multiplier." },
    { name: "Zenith Furnace", cost: 7, sellMult: 1e15, color: 0x7e22ce, desc: "Transcendent III: 1Qax sell multiplier." },
    { name: "Nirvana Core", cost: 16, sellMult: 1e20, color: 0xc026d3, desc: "Transcendent IV: 100Qix sell multiplier." },
    { name: "Omniverse Vat", cost: 35, sellMult: 1e26, color: 0xd946ef, desc: "Transcendent V: 1e26x sell multiplier." }
  ];

  TRANSCEND_MELTERS.forEach((m, i) => {
    MELTERS.push({
      id: `melt_${91 + i}`,
      category: "melter",
      tier: 12,
      rarity: "transcendent",
      currency: "ts",
      special: null,
      ...m
    });
  });

  // 5 Special Mechanics Melters (96-100)
  const SPECIAL_MELTERS = [
    {
      id: "melt_96", name: "Upgrade Devourer", currency: "cash", cost: 1e7,
      sellMult: 25, color: 0xec4899,
      special: "tagBonus", desc: "SPECIAL: 25x base, multiplied further by (1 + 1.5 * ore upgrade count)!"
    },
    {
      id: "melt_97", name: "Critical Crucible", currency: "rp", cost: 6,
      sellMult: 400, color: 0xf43f5e,
      special: "crit", desc: "SPECIAL: 400x base with a 25% chance for a 25x CRITICAL payout!"
    },
    {
      id: "melt_98", name: "Legacy Mint", currency: "rp", cost: 15,
      sellMult: 2000, color: 0xf59e0b,
      special: "rpTrickle", desc: "SPECIAL: 2,000x payout & 2% chance per ore to mint +1 Retirement Point."
    },
    {
      id: "melt_99", name: "Elemental Reactor", currency: "ts", cost: 3,
      sellMult: 5e7, color: 0x14b8a6,
      special: "radiantBonus", desc: "SPECIAL: 50Mx normal, or 50x MORE on Radiant Ores!"
    },
    {
      id: "melt_100", name: "Transcendence Altar", currency: "ts", cost: 10,
      sellMult: 1e12, color: 0xa855f7,
      special: "transcendScale", desc: "SPECIAL: 1Tx base multiplied by 5^(Transcendences + 1)!"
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
    if (n < 1e3) return n.toFixed(1);
    const s = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc"];
    const e = Math.floor(Math.log10(n) / 3);
    if (e - 1 < s.length) return (n / Math.pow(10, e * 3)).toFixed(1) + s[e - 1];
    return n.toExponential(1);
  }

  window.MELTERS = MELTERS;
})();