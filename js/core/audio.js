// =====================================================================
//  audio.js — синтезированные звуки (WebAudio, без файлов)
// =====================================================================
G.Audio = (() => {
  let ctx = null, master = null;
  let enabled = G.Storage.get('sound');

  /** Вызывать из обработчика жеста пользователя (нужно для iOS/Android) */
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = enabled ? 0.5 : 0;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, dur, { type = 'sine', vol = 0.3, slide = 0, delay = 0 } = {}) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(dur, { vol = 0.3, freq = 1200, q = 1, delay = 0 } = {}) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(master);
    src.start(t);
  }

  // Пентатоника — звучит «по-степному»
  const SCALE = [293.7, 329.6, 392, 440, 493.9, 587.3, 659.3];
  const pluck = (f, delay = 0, vol = 0.2) => {
    tone(f, 0.5, { type: 'triangle', vol, delay });
    tone(f * 2, 0.25, { type: 'sine', vol: vol * 0.3, delay });
  };

  const sfx = {
    shoot()    { noise(0.18, { vol: 0.25, freq: 2500, q: 0.7 }); tone(500, 0.1, { type: 'triangle', vol: 0.08, slide: -300 }); },
    hit()      { noise(0.08, { vol: 0.4, freq: 400 }); tone(180, 0.12, { type: 'square', vol: 0.08, slide: -80 }); },
    bullseye() { pluck(SCALE[4]); pluck(SCALE[6], 0.08); },
    wolfHit()  { noise(0.1, { vol: 0.35, freq: 600 }); tone(420, 0.2, { type: 'sawtooth', vol: 0.08, slide: 300 }); },
    wolfDie()  { tone(500, 0.6, { type: 'sawtooth', vol: 0.08, slide: -380 }); },
    hurt()     { noise(0.2, { vol: 0.45, freq: 250 }); tone(120, 0.25, { type: 'square', vol: 0.12, slide: -60 }); },
    howl()     { tone(380, 1.6, { type: 'sine', vol: 0.06, slide: 250 }); tone(386, 1.6, { type: 'sine', vol: 0.04, slide: 240, delay: 0.05 }); },
    relic()    { [0, 2, 4, 6].forEach((n, i) => pluck(SCALE[n], i * 0.09)); },
    correct()  { pluck(SCALE[2]); pluck(SCALE[4], 0.1); pluck(SCALE[6], 0.2, 0.25); },
    wrong()    { tone(220, 0.35, { type: 'square', vol: 0.07, slide: -60 }); },
    pickup()   { pluck(SCALE[5], 0, 0.15); pluck(SCALE[6], 0.06, 0.15); },
    heal()     { [0, 1, 2].forEach(i => tone(400 + i * 120, 0.3, { type: 'sine', vol: 0.08, delay: i * 0.08 })); },
    click()    { tone(800, 0.05, { type: 'square', vol: 0.04 }); },
    jump()     { tone(220, 0.25, { type: 'triangle', vol: 0.12, slide: 260 }); },
    talk()     { pluck(SCALE[3], 0, 0.12); pluck(SCALE[1], 0.07, 0.12); },
    sheep()    { tone(520, 0.3, { type: 'sawtooth', vol: 0.05, slide: -70 }); },
    hoof()     { noise(0.04, { vol: 0.12, freq: 180 + Math.random() * 60, q: 3 }); },
    win()      { [0, 2, 4, 3, 5, 6].forEach((n, i) => pluck(SCALE[n], i * 0.14, 0.22)); },
    lose()     { [4, 3, 1, 0].forEach((n, i) => pluck(SCALE[n] / 2, i * 0.2, 0.2)); },
  };

  return {
    unlock,
    play(name) { try { sfx[name] && sfx[name](); } catch (e) { /* без звука */ } },
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      G.Storage.set('sound', enabled);
      if (master) master.gain.value = enabled ? 0.5 : 0;
      return enabled;
    },
  };
})();
