// Procedural sound: ocean ambience + small UI/object effects (Web Audio, no files).
// Off by default; it starts only when the visitor turns it on with the sound button.

export function createAudio() {
  let ctx = null, master = null, amb = null, sfx = null;
  let muted = true, started = false;
  const noise = {};
  const listeners = new Set();

  function makeNoise(kind, seconds = 6) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let b0 = 0, b1 = 0, b2 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'white') d[i] = w;
        else if (kind === 'pink') { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 2.2; }
        else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // brown
      }
    }
    return buf;
  }

  function src(kind, loop = false) {
    const s = ctx.createBufferSource();
    s.buffer = noise[kind]; s.loop = loop;
    return s;
  }

  // ---------------- ocean ----------------
  // Real surf is irregular: waves arrive in sets with lulls between them, each one has its own size,
  // length and position along the shore, the crash is sudden and the backwash fizzles out unevenly.
  const rnd = (a, b) => a + Math.random() * (b - a);

  // slowly wandering random value (used to modulate gains/filters so nothing loops audibly)
  function wander(param, base, depth, minDt, maxDt) {
    let t = ctx.currentTime;
    param.setValueAtTime(base, t);
    const step = () => {
      const dt = rnd(minDt, maxDt);
      t = Math.max(t, ctx.currentTime) + dt;
      param.linearRampToValueAtTime(Math.max(0.0001, base + rnd(-depth, depth)), t);
      setTimeout(step, dt * 900);
    };
    step();
  }

  function startOcean() {
    // distant surf bed: two independent rumbles, slightly off-centre and modulated separately
    for (const [panV, f0] of [[-0.55, 300], [0.65, 420]]) {
      const r = src('brown', true);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f0;
      const g = ctx.createGain(); g.gain.value = 0.16;
      const pn = ctx.createStereoPanner(); pn.pan.value = panV;
      r.connect(lp).connect(g).connect(pn).connect(amb);
      r.start(0, rnd(0, 5));
      wander(g.gain, 0.17, 0.08, 1.5, 4.5);
      wander(lp.frequency, f0, f0 * 0.35, 2, 6);
    }
    // wind with irregular gusts
    const wind = src('pink', true);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
    const wg = ctx.createGain(); wg.gain.value = 0.02;
    const wp = ctx.createStereoPanner(); wp.pan.value = -0.2;
    wind.connect(bp).connect(wg).connect(wp).connect(amb);
    wind.start();
    wander(wg.gain, 0.022, 0.018, 1.2, 5);
    wander(bp.frequency, 900, 450, 1.5, 5);
    wander(wp.pan, 0, 0.6, 3, 8);
    scheduleSet(0.4);
    scheduleFar(rnd(2, 5));
  }

  // a set of 1–4 waves of growing then fading size, followed by a lull
  function scheduleSet(delay) {
    const n = 1 + Math.floor(Math.random() * 4);
    const peak = rnd(0.7, 1.15);
    let t = delay;
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 1 : 1 - Math.abs(i / (n - 1) - 0.4) * 0.6; // biggest wave near the middle of the set
      breakingWave(t, peak * k * rnd(0.85, 1.1));
      t += rnd(3.2, 7.5);
    }
    const lull = rnd(1.5, 8);
    setTimeout(() => scheduleSet(0.05), (t + lull) * 1000);
  }

  function breakingWave(delay, size) {
    const t = ctx.currentTime + delay;
    // the break travels along the beach: pan glides from one point to another
    const p0 = rnd(-0.2, 0.95), p1 = Math.max(-1, Math.min(1, p0 + rnd(-0.7, 0.5)));
    const build = rnd(1.2, 3.2), crash = rnd(0.08, 0.35), wash = rnd(3, 7.5);
    const tc = t + build;
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(p0, t); pan.pan.linearRampToValueAtTime(p1, tc + wash);
    pan.connect(amb);

    // body: rising swell then a sudden broadband crash
    const body = src('pink');
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = rnd(0.4, 1.1);
    f.frequency.setValueAtTime(rnd(180, 320), t);
    f.frequency.exponentialRampToValueAtTime(rnd(500, 800), tc - 0.05);
    f.frequency.exponentialRampToValueAtTime(rnd(1500, 2600) * size, tc + crash);
    f.frequency.exponentialRampToValueAtTime(rnd(350, 650), tc + wash);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12 * size, tc - 0.1);
    g.gain.linearRampToValueAtTime(rnd(0.45, 0.65) * size, tc + crash);
    g.gain.setTargetAtTime(0.0001, tc + crash, wash * rnd(0.18, 0.3));
    body.connect(f).connect(g).connect(pan);
    body.start(t, rnd(0, 6)); body.stop(tc + wash + 1);

    // foam / backwash fizz: bandpassed hiss with uneven "bubbling" flutter
    const hiss = src('white');
    const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 0.5;
    hp.frequency.setValueAtTime(rnd(2800, 4500), tc);
    hp.frequency.linearRampToValueAtTime(rnd(5000, 7500), tc + wash);
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.0001, tc);
    hg.gain.linearRampToValueAtTime(0.06 * size, tc + crash + 0.15);
    let tt = tc + crash + 0.15, lvl = 0.06 * size;
    while (tt < tc + wash) { // irregular decay
      tt += rnd(0.12, 0.5);
      lvl *= rnd(0.72, 0.98);
      hg.gain.linearRampToValueAtTime(lvl * rnd(0.6, 1.25), tt);
    }
    hg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.4);
    hiss.connect(hp).connect(hg).connect(pan);
    hiss.start(tc, rnd(0, 3)); hiss.stop(tt + 0.5);
  }

  // softer, duller waves breaking further along the bay, out of sync with the main surf
  function scheduleFar(delay) {
    const t = ctx.currentTime + delay;
    const b = src('pink');
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = rnd(350, 600);
    const g = ctx.createGain();
    const up = rnd(1.5, 3), down = rnd(3, 6), lvl = rnd(0.05, 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(lvl, t + up);
    g.gain.exponentialRampToValueAtTime(0.0001, t + up + down);
    const pn = ctx.createStereoPanner(); pn.pan.value = Math.random() < 0.5 ? rnd(-1, -0.5) : rnd(0.6, 1);
    b.connect(lp).connect(g).connect(pn).connect(amb);
    b.start(t, rnd(0, 6)); b.stop(t + up + down + 0.2);
    setTimeout(() => scheduleFar(0.05), (delay + rnd(2.5, 9)) * 1000);
  }

  // ---------------- effects ----------------
  function env(node, t, a, peak, d) {
    node.gain.setValueAtTime(0.0001, t);
    node.gain.linearRampToValueAtTime(peak, t + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function burst({ at = 0, kind = 'white', type = 'bandpass', freq = 2000, freq2 = null, q = 1, gain = 0.3, a = 0.006, d = 0.15 }) {
    const t = ctx.currentTime + at;
    const s = src(kind);
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + a + d);
    const g = ctx.createGain(); env(g, t, a, gain, d);
    s.connect(f).connect(g).connect(sfx);
    s.start(t, Math.random() * 3); s.stop(t + a + d + 0.05);
  }
  function tone({ at = 0, type = 'sine', freq = 440, freq2 = null, gain = 0.2, a = 0.005, d = 0.2 }) {
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (freq2) o.frequency.exponentialRampToValueAtTime(freq2, t + a + d);
    const g = ctx.createGain(); env(g, t, a, gain, d);
    o.connect(g).connect(sfx);
    o.start(t); o.stop(t + a + d + 0.05);
  }

  const FX = {
    hover() { tone({ freq: 1250, freq2: 900, gain: 0.035, d: 0.06 }); },
    // leather menu: soft thud + the cover opening + a page
    experience() {
      tone({ freq: 140, freq2: 70, gain: 0.25, d: 0.14 });
      burst({ freq: 900, q: 0.8, gain: 0.22, d: 0.12 });
      burst({ at: 0.16, freq: 1800, freq2: 3500, q: 0.9, gain: 0.18, a: 0.03, d: 0.2 });
    },
    // book: two page flips
    projects() {
      burst({ freq: 1200, freq2: 4200, q: 0.8, gain: 0.26, a: 0.04, d: 0.22 });
      burst({ at: 0.24, freq: 1400, freq2: 4600, q: 0.8, gain: 0.2, a: 0.04, d: 0.2 });
      burst({ at: 0.5, kind: 'pink', freq: 600, q: 0.7, gain: 0.12, d: 0.08 });
    },
    // phone: buzz + notification chime
    skills() {
      tone({ type: 'sawtooth', freq: 160, gain: 0.05, d: 0.09 });
      tone({ at: 0.13, type: 'sawtooth', freq: 160, gain: 0.05, d: 0.09 });
      tone({ at: 0.32, freq: 1318.5, gain: 0.16, d: 0.35 });
      tone({ at: 0.46, freq: 1760, gain: 0.14, d: 0.5 });
    },
    // envelope: wax seal cracking + paper rustle
    contact() {
      burst({ type: 'highpass', freq: 3000, gain: 0.35, a: 0.002, d: 0.03 });
      tone({ freq: 220, freq2: 110, gain: 0.15, d: 0.06 });
      for (let i = 0; i < 4; i++) burst({ at: 0.12 + i * 0.07 + Math.random() * 0.03, freq: 2500 + Math.random() * 2000, q: 1.2, gain: 0.1 + Math.random() * 0.08, d: 0.06 + Math.random() * 0.05 });
    },
    // caipirinha: ice cubes clinking against glass, then a little "ahh" of fizz
    caipirinha() {
      for (let i = 0; i < 5; i++) {
        const at = 0.05 + i * 0.09 + Math.random() * 0.05, f = 2600 + Math.random() * 1800;
        tone({ at, freq: f, gain: 0.07 + Math.random() * 0.04, a: 0.002, d: 0.18 + Math.random() * 0.15 });
        tone({ at, freq: f * 2.76, gain: 0.025, a: 0.002, d: 0.08 });
      }
      burst({ at: 0.5, kind: 'white', type: 'highpass', freq: 5000, gain: 0.05, a: 0.05, d: 0.5 });
    },
    close() { tone({ freq: 180, freq2: 90, gain: 0.14, d: 0.12 }); burst({ freq: 1500, q: 0.7, gain: 0.06, d: 0.08 }); },
    candle() { burst({ kind: 'pink', type: 'lowpass', freq: 500, gain: 0.25, a: 0.02, d: 0.35 }); },
  };

  function start() {
    if (started) return;
    started = true;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    // the sea is heard from inside the restaurant: quieter, with the highs softened by the room
    const room = ctx.createBiquadFilter(); room.type = 'lowpass'; room.frequency.value = 2400; room.Q.value = 0.5;
    const shelf = ctx.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 1200; shelf.gain.value = -5;
    room.connect(shelf); shelf.connect(master);
    amb = ctx.createGain(); amb.gain.value = 0; amb.connect(room);
    sfx = ctx.createGain(); sfx.gain.value = 0.9; sfx.connect(master);
    noise.white = makeNoise('white', 4); noise.pink = makeNoise('pink', 11); noise.brown = makeNoise('brown', 13);
    startOcean();
    amb.gain.setTargetAtTime(0.4, ctx.currentTime, 1.5); // fade the sea in (background level, under the UI sounds)
    listeners.forEach((fn) => fn());
  }

  return {
    get started() { return started; },
    get muted() { return muted; },
    onStart(fn) { listeners.add(fn); },
    // sound is opt-in: only the sound button calls this (browsers need a user gesture anyway)
    setMuted(m) {
      muted = m;
      if (!m && !started) start();
      if (ctx) {
        if (!m) ctx.resume();
        master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.25);
      }
    },
    play(name) { if (started && !muted && FX[name]) FX[name](); },
  };
}
