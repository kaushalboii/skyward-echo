(() => {
  const SCALE = [
    220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33,
    659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760
  ];

  const CHORDS = [
    [45, 52, 55, 59, 60],
    [41, 48, 52, 57],
    [48, 52, 55, 59],
    [40, 47, 50, 55]
  ];

  let ctx = null;
  let masterGain = null;
  let roomConv = null;
  let hallConv = null;
  let roomGain = null;
  let hallGain = null;
  let noiseBuf = null;
  let musicState = null;

  let soundEnabled = true;
  let musicWanted = false;
  const lastPlayed = new Map();

  function makeImpulse(context, duration, decay) {
    const len = Math.floor(context.sampleRate * duration);
    const buf = context.createBuffer(2, len, context.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (2 * Math.random() - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function ensureContext() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.8;
        masterGain.connect(ctx.destination);

        roomConv = ctx.createConvolver();
        roomConv.buffer = makeImpulse(ctx, 0.9, 3);
        roomGain = ctx.createGain();
        roomGain.gain.value = 0.5;
        roomConv.connect(roomGain).connect(masterGain);

        hallConv = ctx.createConvolver();
        hallConv.buffer = makeImpulse(ctx, 3.2, 2.2);
        hallGain = ctx.createGain();
        hallGain.gain.value = 0.6;
        hallConv.connect(hallGain).connect(masterGain);
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function getBus(dryNode, hallNode) {
    const c = ensureContext();
    if (!c || !masterGain || !roomConv || !hallConv) return null;
    return {
      c,
      dry: dryNode || masterGain,
      room: roomConv,
      hall: hallNode || hallConv
    };
  }

  function nowBus() {
    const b = getBus();
    return b ? { b, t: b.c.currentTime + 0.005 } : null;
  }

  function playTone(bus, freq, start, dur, opts = {}) {
    const { c } = bus;
    const osc = c.createOscillator();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, start + dur);
    if (opts.detune) osc.detune.value = opts.detune;

    const gain = c.createGain();
    const attack = opts.attack ?? 0.005;
    const peak = opts.peak ?? 0.3;
    gain.gain.setValueAtTime(1e-4, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(1e-4, start + attack + dur);

    let out = osc;
    if (opts.lowpass) {
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = opts.lowpass;
      osc.connect(lp);
      out = lp;
    }

    out.connect(gain);
    gain.connect(bus.dry);

    if (opts.wet) {
      const wg = c.createGain();
      wg.gain.value = opts.wet;
      gain.connect(wg).connect(bus.room);
    }
    if (opts.hallWet) {
      const hg = c.createGain();
      hg.gain.value = opts.hallWet;
      gain.connect(hg).connect(bus.hall);
    }

    osc.start(start);
    osc.stop(start + attack + dur + 0.05);
  }

  function playBell(bus, freq, start, dur, peak = 0.22, wet = 0.5, hallWet = 0) {
    playTone(bus, freq, start, dur, { peak, wet, hallWet });
    playTone(bus, 2.76 * freq, start, 0.45 * dur, { peak: 0.18 * peak, wet, hallWet });
    playTone(bus, 5.4 * freq, start, 0.2 * dur, { peak: 0.06 * peak, wet, hallWet });
  }

  function playFM(bus, freq, start, dur, peak = 0.18, wet = 0.5, hallWet = 0) {
    const { c } = bus;
    const car = c.createOscillator();
    const mod = c.createOscillator();
    const modGain = c.createGain();
    car.frequency.value = freq;
    mod.frequency.value = 3.5 * freq;
    modGain.gain.setValueAtTime(1.2 * freq, start);
    modGain.gain.exponentialRampToValueAtTime(1, start + dur);
    mod.connect(modGain).connect(car.frequency);

    const gain = c.createGain();
    gain.gain.setValueAtTime(1e-4, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(1e-4, start + dur);

    car.connect(gain).connect(bus.dry);
    const wg = c.createGain();
    wg.gain.value = wet;
    gain.connect(wg).connect(bus.room);
    if (hallWet) {
      const hg = c.createGain();
      hg.gain.value = hallWet;
      gain.connect(hg).connect(bus.hall);
    }

    car.start(start);
    mod.start(start);
    car.stop(start + dur + 0.05);
    mod.stop(start + dur + 0.05);
  }

  function getNoiseBuffer(c) {
    if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
    const len = 2 * c.sampleRate;
    noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = 2 * Math.random() - 1;
    return noiseBuf;
  }

  function playNoise(bus, start, dur, opts) {
    const { c } = bus;
    const src = c.createBufferSource();
    src.buffer = getNoiseBuffer(c);
    src.loop = true;

    const filter = c.createBiquadFilter();
    filter.type = opts.filter || "bandpass";
    filter.Q.value = opts.q ?? 1;
    filter.frequency.setValueAtTime(opts.from, start);
    if (opts.to) filter.frequency.exponentialRampToValueAtTime(opts.to, start + dur);

    const gain = c.createGain();
    const attack = opts.attack ?? 0.01;
    gain.gain.setValueAtTime(1e-4, start);
    gain.gain.exponentialRampToValueAtTime(opts.peak ?? 0.2, start + attack);
    gain.gain.exponentialRampToValueAtTime(1e-4, start + attack + dur);

    src.connect(filter).connect(gain).connect(bus.dry);
    if (opts.wet) {
      const wg = c.createGain();
      wg.gain.value = opts.wet;
      gain.connect(wg).connect(bus.room);
    }
    if (opts.hallWet) {
      const hg = c.createGain();
      hg.gain.value = opts.hallWet;
      gain.connect(hg).connect(bus.hall);
    }

    src.start(start, Math.random());
    src.stop(start + attack + dur + 0.05);
  }

  const noteAt = (idx) => SCALE[Math.max(0, Math.min(SCALE.length - 1, idx))];
  const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const SFX = {
    tap: () => {
      const n = nowBus();
      if (n) playFM(n.b, 1318.5, n.t, 0.09, 0.08, 0.3);
    },
    toggle: () => {
      const n = nowBus();
      if (n) playTone(n.b, 1760, n.t, 0.05, { peak: 0.06, wet: 0.2 });
    },
    open: () => {
      const n = nowBus();
      if (n) playNoise(n.b, n.t, 0.22, { from: 600, to: 2400, q: 2, attack: 0.08, peak: 0.08, wet: 0.5 });
    },
    close: () => {
      const n = nowBus();
      if (n) playNoise(n.b, n.t, 0.2, { from: 2400, to: 600, q: 2, attack: 0.02, peak: 0.07, wet: 0.5 });
    },
    bounce: () => {
      const n = nowBus();
      if (n) playNoise(n.b, n.t, 0.07, { filter: "lowpass", from: 900, peak: 0.08, wet: 0.2 });
    },
    spring: () => {
      const n = nowBus();
      if (n) playTone(n.b, 262, n.t, 0.28, { to: 784, peak: 0.12, wet: 0.4 });
    },
    crumble: () => {
      const n = nowBus();
      if (n) playNoise(n.b, n.t, 0.12, { from: 1400, to: 500, q: 3, attack: 0.002, peak: 0.22, wet: 0.2 });
    },
    vanish: () => {
      const n = nowBus();
      if (n) playNoise(n.b, n.t, 0.18, { filter: "lowpass", from: 1200, to: 300, peak: 0.08, wet: 0.5 });
    },
    light: () => {
      const n = nowBus();
      if (n) {
        [0, 0.03, 0.06, 0.1].forEach((offset, idx) => {
          playFM(n.b, noteAt(11 + idx), n.t + offset, 0.08, 0.04, 0.5);
        });
      }
    },
    fall: () => {
      const n = nowBus();
      if (n) {
        playTone(n.b, 90, n.t, 0.35, { to: 50, peak: 0.3, wet: 0.3 });
        playTone(n.b, 440, n.t, 0.4, { to: 220, peak: 0.05, wet: 0.5 });
      }
    },
    step: () => {
      const n = nowBus();
      if (n) {
        [5, 7, 10].forEach((s, idx) => {
          playBell(n.b, noteAt(s), n.t + 0.09 * idx, 0.3, 0.1);
        });
      }
    },
    best: () => {
      const n = nowBus();
      if (n) {
        playTone(n.b, 440, n.t, 0.5, { to: 880, attack: 0.25, peak: 0.07, wet: 0.6 });
        playBell(n.b, 1760, n.t + 0.32, 0.6, 0.1);
      }
    }
  };

  function startAmbientMusic() {
    if (musicState) return;
    const c = ensureContext();
    if (!c || !masterGain) return;

    const padGain = c.createGain();
    padGain.gain.setValueAtTime(1e-4, c.currentTime);
    padGain.gain.linearRampToValueAtTime(0.32, c.currentTime + 2.5);
    padGain.connect(masterGain);

    const localHall = c.createConvolver();
    localHall.buffer = makeImpulse(c, 3.2, 2.2);
    const localHallGain = c.createGain();
    localHallGain.gain.value = 0.6;
    localHall.connect(localHallGain).connect(padGain);

    const bus = getBus(padGain, localHall);
    if (!bus) return;

    let chordIdx = 0;
    let nextChord = bus.c.currentTime + 0.1;
    let nextChime = nextChord + 2;

    const tick = () => {
      const horizon = bus.c.currentTime + 0.6;
      while (nextChord < horizon) {
        for (const midi of CHORDS[chordIdx % CHORDS.length]) {
          const lp = bus.c.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 900;
          const g = bus.c.createGain();
          g.gain.setValueAtTime(1e-4, nextChord);
          g.gain.linearRampToValueAtTime(0.05, nextChord + 3.15);
          g.gain.linearRampToValueAtTime(1e-4, nextChord + 9);
          for (const detune of [-6, 6]) {
            const osc = bus.c.createOscillator();
            osc.type = "triangle";
            osc.frequency.value = midiToHz(midi);
            osc.detune.value = detune;
            osc.connect(lp);
            osc.start(nextChord);
            osc.stop(nextChord + 9.1);
          }
          lp.connect(g);
          g.connect(padGain);
          const hg = bus.c.createGain();
          hg.gain.value = 0.7;
          g.connect(hg).connect(bus.hall);
        }
        chordIdx++;
        nextChord += 8;
      }
      while (nextChime < horizon) {
        if (Math.random() < 0.7) {
          playBell(bus, pick(SCALE.slice(6, 14)), nextChime, 1.4, 0.05, 0, 0.8);
        }
        nextChime += 1.2 + 2.2 * Math.random();
      }
    };

    tick();
    musicState = { gain: padGain, timer: setInterval(tick, 200) };
  }

  function stopAmbientMusic() {
    const state = musicState;
    musicState = null;
    if (!state) return;
    clearInterval(state.timer);
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime;
    state.gain.gain.cancelScheduledValues(t);
    state.gain.gain.setValueAtTime(state.gain.gain.value, t);
    state.gain.gain.linearRampToValueAtTime(1e-4, t + 1);
    setTimeout(() => {
      try {
        state.gain.disconnect();
      } catch {}
    }, 1200);
  }

  function unlock() {
    ensureContext();
    if (musicWanted && soundEnabled) startAmbientMusic();
  }

  function setSoundEnabled(enabled) {
    soundEnabled = !!enabled;
    if (soundEnabled) {
      if (musicWanted) startAmbientMusic();
    } else {
      stopAmbientMusic();
    }
  }

  function setHomeMusicWanted(wanted) {
    musicWanted = !!wanted;
    if (musicWanted && soundEnabled) startAmbientMusic();
    else stopAmbientMusic();
  }

  function play(name, arg) {
    if (!soundEnabled) return;
    const now = performance.now();
    if (now - (lastPlayed.get(name) ?? -1e9) < 40) return;
    lastPlayed.set(name, now);
    try {
      SFX[name]?.(arg);
    } catch {}
  }

  window.SkyHopAudio = {
    unlock,
    setSoundEnabled,
    setHomeMusicWanted,
    play
  };
})();
