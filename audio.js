// Lightweight synthesized Web Audio SFX manager (no external assets)
(function () {
  let ctx = null;
  let enabled = true;
  const lastPlayed = Object.create(null);

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function throttle(key, minMs) {
    const now = performance.now();
    if (lastPlayed[key] && now - lastPlayed[key] < minMs) return false;
    lastPlayed[key] = now;
    return true;
  }

  function tone(freq, dur, type = "sine", vol = 0.08, slideTo = null, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  const SFX = {
    setEnabled(val) {
      enabled = !!val;
    },
    isEnabled() {
      return enabled;
    },
    unlock() {
      ensureContext();
    },
    place() {
      if (!throttle("place", 40)) return;
      tone(220, 0.09, "triangle", 0.09, 340);
    },
    remove() {
      if (!throttle("remove", 45)) return;
      tone(260, 0.08, "sawtooth", 0.05, 110);
    },
    rotate() {
      if (!throttle("rotate", 40)) return;
      tone(520, 0.05, "sine", 0.05, 640);
    },
    buy() {
      if (!throttle("buy", 70)) return;
      tone(523.25, 0.08, "triangle", 0.07);
      tone(659.25, 0.12, "triangle", 0.07, null, 0.06);
    },
    error() {
      if (!throttle("error", 160)) return;
      tone(150, 0.14, "sawtooth", 0.05, 110);
    },
    drop() {
      if (!throttle("drop", 180)) return;
      tone(140, 0.045, "sine", 0.025, 95);
    },
    upgrade() {
      if (!throttle("upgrade", 110)) return;
      tone(440 + Math.random() * 140, 0.09, "sine", 0.04, 880);
    },
    melt(crit = false) {
      if (crit) {
        if (!throttle("crit", 120)) return;
        tone(784, 0.12, "triangle", 0.08);
        tone(1046.5, 0.18, "triangle", 0.08, null, 0.06);
        tone(1318.5, 0.22, "sine", 0.07, null, 0.12);
        return;
      }
      if (!throttle("melt", 140)) return;
      tone(660, 0.08, "sine", 0.04, 990);
    },
    overclock() {
      if (!throttle("overclock", 100)) return;
      tone(300, 0.14, "square", 0.045, 760);
      tone(620, 0.18, "triangle", 0.05, 1120, 0.07);
    },
    achievement() {
      if (!throttle("ach", 250)) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.18, "triangle", 0.07, null, i * 0.07);
      });
    },
    prestige() {
      [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, i) => {
        tone(f, 0.28, "triangle", 0.08, f * 1.01, i * 0.08);
      });
    }
  };

  window.SFX = SFX;
})();
