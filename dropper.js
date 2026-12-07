// 100 Original Droppers: 85 Shop Progression + 5 Retired + 5 Transcendent + 5 Special
(function () {
  const STANDARD_NAMES = [
    // Tier 1-2 (1-15)
    "Tin Chute", "Copper Chute", "Bronze Hopper", "Iron Dispenser", "Brass Funnel",
    "Steel Extractor", "Zinc Spout", "Nickel Loader", "Lead Chute", "Pewter Dropper",
    "Quartz Sifter", "Slate Crusher", "Basalt Drill", "Granite Bore", "Marble Cutter",
    // Tier 3-4 (16-35)
    "Silver Press", "Sterling Mine", "Cobalt Feeder", "Tungsten Rig", "Chrome Spigot",
    "Amber Tap", "Topaz Mint", "Garnet Kiln", "Opal Well", "Jade Quarry",
    "Gold Smelter", "Bullion Mint", "Electrum Forge", "Platinum Rig", "Palladium Vat",
    "Ruby Vein", "Sapphire Well", "Emerald Core", "Amethyst Spout", "Citrine Tap",
    // Tier 5-6 (36-55)
    "Titanium Bore", "Iridium Mill", "Osmium Tap", "Rhodium Shaft", "Vanadium Rig",
    "Obsidian Chute", "Magma Injector", "Cinder Vent", "Brimstone Pit", "Ash Extractor",
    "Cryo Dispenser", "Frost Emitter", "Glacier Core", "Permafrost Rig", "Hailstone Tap",
    "Volt Dynamo", "Tesla Coil", "Arc Generator", "Plasma Spout", "Ion Dispenser",
    // Tier 7-8 (56-75)
    "Uranium Cell", "Thorium Core", "Plutonium Rig", "Isotope Tap", "Radium Mill",
    "Photon Emitter", "Laser Foundry", "Prism Core", "Spectrum Tap", "Aurora Mill",
    "Neutron Forge", "Quark Sifter", "Positron Rig", "Tachyon Vent", "Higgs Extractor",
    "Nebula Core", "Pulsar Rig", "Quasar Spout", "Comet Bore", "Meteor Mill",
    // Tier 9-10 (76-85)
    "Solar Corona", "Red Giant Tap", "Supernova Rig", "Magnetar Core", "Hypernova Vat",
    "Void Conduit", "Dark Matter Rig", "Singularity Tap", "Chrono Foundry", "Aether Engine"
  ];

  const TIER_COLORS = [
    0x94a3b8, 0xb45309, 0x64748b, 0x38bdf8, 0xfacc15,
    0xf97316, 0x22d3ee, 0x84cc16, 0xa855f7, 0xf43f5e
  ];

  const DROPPERS = [];

  STANDARD_NAMES.forEach((name, idx) => {
    const num = idx + 1;
    const tier = Math.min(10, Math.floor(idx / 8.5) + 1);
    const cost = idx === 0 ? 25 : Math.floor(35 * Math.pow(2.42, idx));
    const oreValue = idx === 0 ? 5 : Math.floor(6 * Math.pow(2.26, idx));
    const interval = Math.max(0.45, Number((2.2 - (idx % 12) * 0.11 - tier * 0.05).toFixed(2)));
    const hueShift = (idx * 29) % 360;
    const oreColor = new THREE.Color().setHSL(hueShift / 360, 0.72, 0.56).getHex();

    DROPPERS.push({
      id: `drop_${num}`,
      category: "dropper",
      name,
      tier,
      rarity: "standard",
      currency: "cash",
      cost,
      oreValue,
      interval,
      color: TIER_COLORS[tier - 1],
      oreColor,
      special: null,
      desc: `Drops $${formatShort(oreValue)} ore every ${interval}s.`
    });
  });

  // 5 Retired-Exclusive Droppers (86-90)
  const RETIRED_DROPPERS = [
    { name: "Relic Vault Dropper", cost: 2, oreValue: 2.5e7, interval: 1.1, color: 0xf59e0b, oreColor: 0xfde047, desc: "Retired Tier I. High base ore value." },
    { name: "Veteran Quarry", cost: 5, oreValue: 8e10, interval: 0.95, color: 0xd97706, oreColor: 0xfbbf24, desc: "Retired Tier II. Dense metallic ingots." },
    { name: "Legacy Foundry", cost: 12, oreValue: 4e14, interval: 0.85, color: 0xf59e0b, oreColor: 0xfef08a, desc: "Retired Tier III. Forged gilded cores." },
    { name: "Elder Alloy Rig", cost: 25, oreValue: 2e19, interval: 0.75, color: 0xeab308, oreColor: 0xfef9c3, desc: "Retired Tier IV. Ancient alloy veins." },
    { name: "Sovereign Mine", cost: 50, oreValue: 1e25, interval: 0.65, color: 0xca8a04, oreColor: 0xffffff, desc: "Retired Tier V. Royal high-yield ore." }
  ];

  RETIRED_DROPPERS.forEach((d, i) => {
    DROPPERS.push({
      id: `drop_${86 + i}`,
      category: "dropper",
      tier: 11,
      rarity: "retired",
      currency: "rp",
      special: null,
      ...d
    });
  });

  // 5 Transcendent-Exclusive Droppers (91-95)
  const TRANSCEND_DROPPERS = [
    { name: "Astral Loom", cost: 1, oreValue: 1e32, interval: 0.8, color: 0x9333ea, oreColor: 0xe879f9, desc: "Transcendent I. Weaves starlight ore." },
    { name: "Celestial Forge", cost: 3, oreValue: 1e42, interval: 0.7, color: 0xa855f7, oreColor: 0xc084fc, desc: "Transcendent II. Pure celestial mass." },
    { name: "Zenith Conduit", cost: 7, oreValue: 1e54, interval: 0.6, color: 0x7e22ce, oreColor: 0xf0abfc, desc: "Transcendent III. Peak cosmic density." },
    { name: "Nirvana Engine", cost: 15, oreValue: 1e68, interval: 0.55, color: 0xc026d3, oreColor: 0xf5d0fe, desc: "Transcendent IV. Effortless creation." },
    { name: "Omniverse Spout", cost: 30, oreValue: 1e85, interval: 0.45, color: 0xd946ef, oreColor: 0xffffff, desc: "Transcendent V. Infinite matter stream." }
  ];

  TRANSCEND_DROPPERS.forEach((d, i) => {
    DROPPERS.push({
      id: `drop_${91 + i}`,
      category: "dropper",
      tier: 12,
      rarity: "transcendent",
      currency: "ts",
      special: null,
      ...d
    });
  });

  // 5 Special Mechanics Droppers (96-100)
  const SPECIAL_DROPPERS = [
    {
      id: "drop_96", name: "Twin-Stream Dropper", currency: "cash", cost: 5e6,
      oreValue: 25000, interval: 1.2, color: 0xec4899, oreColor: 0xf472b6,
      special: "dual", desc: "SPECIAL: Drops 2 ores at once every cycle."
    },
    {
      id: "drop_97", name: "Volatile Core", currency: "rp", cost: 4,
      oreValue: 1e9, interval: 1.0, color: 0xf43f5e, oreColor: 0xfb7185,
      special: "volatile", desc: "SPECIAL: Ore value rolls randomly from 1x to 15x."
    },
    {
      id: "drop_98", name: "Radiant Prism", currency: "rp", cost: 10,
      oreValue: 5e12, interval: 0.9, color: 0x14b8a6, oreColor: 0x5eead4,
      special: "radiant", desc: "SPECIAL: Spawns Radiant Ores that gain huge bonuses on Special machines."
    },
    {
      id: "drop_99", name: "Quantum Cascade", currency: "ts", cost: 2,
      oreValue: 1e28, interval: 0.85, color: 0x06b6d4, oreColor: 0x67e8f9,
      special: "scaling", desc: "SPECIAL: Base value multiplies by (1 + total placed machines)."
    },
    {
      id: "drop_100", name: "Golden Goose Rig", currency: "ts", cost: 8,
      oreValue: 1e45, interval: 0.8, color: 0xf59e0b, oreColor: 0xfef08a,
      special: "jackpot", desc: "SPECIAL: Every 5th ore is a Golden Radiant worth 50x!"
    }
  ];

  SPECIAL_DROPPERS.forEach((d) => {
    DROPPERS.push({
      category: "dropper",
      tier: 13,
      rarity: "special",
      ...d
    });
  });

  function formatShort(n) {
    if (n < 1e3) return Math.floor(n).toString();
    const s = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
    const e = Math.floor(Math.log10(n) / 3);
    if (e - 1 < s.length) return (n / Math.pow(10, e * 3)).toFixed(1) + s[e - 1];
    return n.toExponential(1);
  }

  window.DROPPERS = DROPPERS;
})();