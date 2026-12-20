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

  function pickDropperArchetype(name, idx) {
    const n = name.toLowerCase();
    if (n.includes("chute") || n.includes("spout") || n.includes("dropper")) return "chute";
    if (n.includes("hopper") || n.includes("funnel") || n.includes("loader") || n.includes("sifter")) return "hopper";
    if (n.includes("drill") || n.includes("bore") || n.includes("shaft") || n.includes("quarry")) return "drill";
    if (n.includes("press") || n.includes("crusher") || n.includes("cutter") || n.includes("mill")) return "press";
    if (n.includes("smelter") || n.includes("kiln") || n.includes("forge") || n.includes("magma") || n.includes("cinder") || n.includes("brimstone")) return "magma";
    if (n.includes("cryo") || n.includes("frost") || n.includes("glacier") || n.includes("permafrost") || n.includes("hail")) return "cryo";
    if (n.includes("tesla") || n.includes("volt") || n.includes("arc") || n.includes("plasma") || n.includes("ion")) return "tesla";
    if (n.includes("uranium") || n.includes("thorium") || n.includes("plutonium") || n.includes("isotope") || n.includes("radium") || n.includes("vat")) return "reactor";
    if (n.includes("photon") || n.includes("laser") || n.includes("prism") || n.includes("spectrum") || n.includes("aurora")) return "laser";
    if (n.includes("ruby") || n.includes("sapphire") || n.includes("emerald") || n.includes("amethyst") || n.includes("citrine") || n.includes("amber") || n.includes("topaz") || n.includes("garnet") || n.includes("opal") || n.includes("jade")) return "crystal";
    if (n.includes("solar") || n.includes("giant") || n.includes("supernova") || n.includes("hypernova") || n.includes("magnetar")) return "solar";
    if (n.includes("nebula") || n.includes("pulsar") || n.includes("quasar") || n.includes("comet") || n.includes("meteor")) return "nebula";
    if (n.includes("void") || n.includes("dark") || n.includes("singularity") || n.includes("chrono") || n.includes("aether")) return "void";
    const fallbacks = ["chute", "hopper", "drill", "press", "crystal", "reactor", "laser"];
    return fallbacks[idx % fallbacks.length];
  }

  function pickOreShape(archetype, idx) {
    if (archetype === "crystal" || archetype === "laser" || archetype === "cryo") return "crystal";
    if (archetype === "press" || archetype === "magma") return "ingot";
    if (archetype === "solar" || archetype === "nebula" || archetype === "tesla") return "orb";
    if (archetype === "void" || archetype === "reactor") return "cylinder";
    const shapes = ["cube", "ingot", "crystal", "cylinder"];
    return shapes[idx % shapes.length];
  }

  const DROPPERS = [];

  STANDARD_NAMES.forEach((name, idx) => {
    const num = idx + 1;
    const tier = Math.min(10, Math.floor(idx / 8.5) + 1);
    const cost = idx === 0 ? 25 : Math.floor(35 * Math.pow(2.35, idx));
    const oreValue = idx === 0 ? 5 : Math.floor(6 * Math.pow(2.12, idx));
    // Smooth monotonic interval decrease (fixes old idx % 12 slowdown bug)
    const interval = Math.max(0.45, Number((2.15 - idx * 0.0202).toFixed(2)));
    const hueShift = (idx * 29 + 15) % 360;
    const oreColor = hslToHex(hueShift, 0.74, 0.56);
    const baseColor = TIER_COLORS[tier - 1];
    // Give each dropper a slightly shifted accent so neighbors in the same tier differ visibly
    const accentColor = hslToHex((hueShift + 120) % 360, 0.65, 0.58);
    const archetype = pickDropperArchetype(name, idx);
    const oreShape = pickOreShape(archetype, idx);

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
      color: baseColor,
      accentColor,
      oreColor,
      archetype,
      oreShape,
      variant: idx,
      special: null,
      desc: `Drops $${formatShort(oreValue)} ${oreShape} ore every ${interval}s.`
    });
  });

  // 5 Retired-Exclusive Droppers (86-90)
  const RETIRED_DROPPERS = [
    { name: "Relic Vault Dropper", cost: 2, oreValue: 2e6, interval: 1.05, color: 0xf59e0b, accentColor: 0xfef08a, oreColor: 0xfde047, archetype: "relic", oreShape: "ingot", desc: "Retired Tier I. High base ore value." },
    { name: "Veteran Quarry", cost: 5, oreValue: 5e8, interval: 0.95, color: 0xd97706, accentColor: 0xfde68a, oreColor: 0xfbbf24, archetype: "drill", oreShape: "ingot", desc: "Retired Tier II. Dense metallic ingots." },
    { name: "Legacy Foundry", cost: 12, oreValue: 2e11, interval: 0.85, color: 0xf59e0b, accentColor: 0xfef9c3, oreColor: 0xfef08a, archetype: "magma", oreShape: "crystal", desc: "Retired Tier III. Forged gilded cores." },
    { name: "Elder Alloy Rig", cost: 25, oreValue: 1e14, interval: 0.72, color: 0xeab308, accentColor: 0xf59e0b, oreColor: 0xfef9c3, archetype: "reactor", oreShape: "orb", desc: "Retired Tier IV. Ancient alloy veins." },
    { name: "Sovereign Mine", cost: 50, oreValue: 5e16, interval: 0.62, color: 0xca8a04, accentColor: 0xfde047, oreColor: 0xffffff, archetype: "relic", oreShape: "star", desc: "Retired Tier V. Royal high-yield ore." }
  ];

  RETIRED_DROPPERS.forEach((d, i) => {
    DROPPERS.push({
      id: `drop_${86 + i}`,
      category: "dropper",
      tier: 11,
      rarity: "retired",
      currency: "rp",
      variant: 85 + i,
      special: null,
      ...d
    });
  });

  // 5 Transcendent-Exclusive Droppers (91-95)
  const TRANSCEND_DROPPERS = [
    { name: "Astral Loom", cost: 1, oreValue: 1e20, interval: 0.78, color: 0x9333ea, accentColor: 0xf0abfc, oreColor: 0xe879f9, archetype: "astral", oreShape: "crystal", desc: "Transcendent I. Weaves starlight ore." },
    { name: "Celestial Forge", cost: 3, oreValue: 5e24, interval: 0.68, color: 0xa855f7, accentColor: 0x38bdf8, oreColor: 0xc084fc, archetype: "solar", oreShape: "orb", desc: "Transcendent II. Pure celestial mass." },
    { name: "Zenith Conduit", cost: 7, oreValue: 5e29, interval: 0.58, color: 0x7e22ce, accentColor: 0xe879f9, oreColor: 0xf0abfc, archetype: "void", oreShape: "star", desc: "Transcendent III. Peak cosmic density." },
    { name: "Nirvana Engine", cost: 15, oreValue: 1e35, interval: 0.52, color: 0xc026d3, accentColor: 0xfde047, oreColor: 0xf5d0fe, archetype: "nebula", oreShape: "orb", desc: "Transcendent IV. Effortless creation." },
    { name: "Omniverse Spout", cost: 30, oreValue: 1e42, interval: 0.45, color: 0xd946ef, accentColor: 0xffffff, oreColor: 0xffffff, archetype: "astral", oreShape: "star", desc: "Transcendent V. Infinite matter stream." }
  ];

  TRANSCEND_DROPPERS.forEach((d, i) => {
    DROPPERS.push({
      id: `drop_${91 + i}`,
      category: "dropper",
      tier: 12,
      rarity: "transcendent",
      currency: "ts",
      variant: 90 + i,
      special: null,
      ...d
    });
  });

  // 5 Special Mechanics Droppers (96-100)
  const SPECIAL_DROPPERS = [
    {
      id: "drop_96", name: "Twin-Stream Dropper", currency: "cash", cost: 5e6,
      oreValue: 18000, interval: 1.15, color: 0xec4899, accentColor: 0x38bdf8, oreColor: 0xf472b6,
      archetype: "dual", oreShape: "cube", variant: 95,
      special: "dual", desc: "SPECIAL: Drops 2 ores at once every cycle."
    },
    {
      id: "drop_97", name: "Volatile Core", currency: "rp", cost: 4,
      oreValue: 2e7, interval: 0.98, color: 0xf43f5e, accentColor: 0xfacc15, oreColor: 0xfb7185,
      archetype: "volatile", oreShape: "orb", variant: 96,
      special: "volatile", desc: "SPECIAL: Ore value rolls randomly from 1x to 10x."
    },
    {
      id: "drop_98", name: "Radiant Prism", currency: "rp", cost: 10,
      oreValue: 5e9, interval: 0.88, color: 0x14b8a6, accentColor: 0xfef08a, oreColor: 0x5eead4,
      archetype: "crystal", oreShape: "crystal", variant: 97,
      special: "radiant", desc: "SPECIAL: Spawns Radiant Ores boosted strongly on Special machines."
    },
    {
      id: "drop_99", name: "Quantum Cascade", currency: "ts", cost: 2,
      oreValue: 1e18, interval: 0.82, color: 0x06b6d4, accentColor: 0xa855f7, oreColor: 0x67e8f9,
      archetype: "nebula", oreShape: "star", variant: 98,
      special: "scaling", desc: "SPECIAL: Base value multiplies by (1 + total placed machines)."
    },
    {
      id: "drop_100", name: "Golden Goose Rig", currency: "ts", cost: 8,
      oreValue: 1e26, interval: 0.78, color: 0xf59e0b, accentColor: 0xffffff, oreColor: 0xfef08a,
      archetype: "jackpot", oreShape: "star", variant: 99,
      special: "jackpot", desc: "SPECIAL: Every 5th ore is a Golden Radiant worth 25x!"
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
    if (!Number.isFinite(n)) return "MAX";
    if (n < 1e3) return Math.floor(n).toString();
    const s = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
    const e = Math.floor(Math.log10(n) / 3);
    if (e - 1 < s.length) return (n / Math.pow(10, e * 3)).toFixed(1) + s[e - 1];
    return n.toExponential(1);
  }

  window.DROPPERS = DROPPERS;
})();