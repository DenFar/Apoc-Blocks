// Звуки синтезируются через WebAudio — без файлов и без зависимостей.
let ctx = null, master = null, noiseBuf = null, muted = false;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ctx = null; }
}

export function resumeAudio() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.55;
}

function tone(freq, dur, type = 'square', vol = 0.15, to = null, delay = 0) {
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.01, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, vol, ftype = 'lowpass', freq = 1000, delay = 0, freqTo = null, attack = 0.005) {
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const fl = ctx.createBiquadFilter();
  fl.type = ftype;
  fl.frequency.setValueAtTime(freq, t0);
  if (freqTo) fl.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(fl).connect(g).connect(master);
  src.start(t0, Math.random());
  src.stop(t0 + dur + 0.05);
}

export function sfx(name) {
  if (!ctx || muted) return;
  const r = Math.random;
  switch (name) {
    case 'move': tone(240, 0.035, 'square', 0.035); break;
    case 'rotate': tone(420, 0.06, 'triangle', 0.08, 640); break;
    case 'lock': noise(0.07, 0.18, 'lowpass', 500); tone(120, 0.08, 'sine', 0.16, 70); break;
    case 'drop': tone(170, 0.14, 'sine', 0.28, 50); noise(0.1, 0.22, 'lowpass', 700); break;
    case 'thud': tone(90, 0.12, 'sine', 0.22, 50); break;
    case 'clear1': case 'clear2': case 'clear3': case 'clear4': {
      const n = +name.slice(5);
      [523, 659, 784, 1047, 1319].slice(0, n + 1).forEach((f, i) => tone(f, 0.16, 'square', 0.07, null, i * 0.06));
      break;
    }
    case 'geiger': noise(0.006, 0.45, 'highpass', 2500 + r() * 2000, 0, null, 0.001); break;
    case 'zap': tone(1300, 0.18, 'sawtooth', 0.08, 180); noise(0.15, 0.2, 'bandpass', 3000); break;
    case 'alarm': tone(660, 0.18, 'square', 0.06); tone(880, 0.18, 'square', 0.06, null, 0.2); tone(660, 0.18, 'square', 0.06, null, 0.4); break;
    case 'rumbleWarn': noise(3.2, 0.35, 'lowpass', 60, 0, 140, 2.5); break;
    case 'quake': noise(2.3, 0.6, 'lowpass', 160, 0, 60, 0.05); tone(45, 2.0, 'sine', 0.3, 30); break;
    case 'bubble': tone(110 + r() * 160, 0.09, 'sine', 0.14, 260 + r() * 200); break;
    case 'lava': noise(1.5, 0.25, 'lowpass', 300, 0, 900, 0.4); break;
    case 'burn': noise(0.9, 0.4, 'bandpass', 600, 0, 2500, 0.02); tone(80, 0.6, 'sawtooth', 0.12, 40); break;
    case 'creak': tone(70 + r() * 40, 0.25, 'sawtooth', 0.06, 50); break;
    case 'thump': tone(75, 0.25, 'sine', 0.45, 40); noise(0.2, 0.25, 'lowpass', 250); break;
    case 'whistleWarn': tone(1700, 1.4, 'sine', 0.05, 1100); break;
    case 'whistle': tone(1500, 0.45, 'sine', 0.06, 450); break;
    case 'impact': noise(0.3, 0.4, 'lowpass', 600, 0, 120); tone(95, 0.2, 'sine', 0.3, 40); break;
    case 'over': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.14, null, i * 0.18)); break;
    case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.18, 'square', 0.08, null, i * 0.11)); break;
    case 'anomWarn': tone(90, 3.2, 'sine', 0.16, 150); tone(94, 3.2, 'sine', 0.16, 156); tone(700, 3.0, 'triangle', 0.025, 350); break;
    case 'warp': tone(160, 0.8, 'sawtooth', 0.05, 520); tone(240, 0.8, 'sine', 0.08, 110); break;
    case 'morph': tone(880, 0.12, 'square', 0.06, 440); tone(1320, 0.1, 'triangle', 0.05, null, 0.06); break;
    case 'intercept': noise(0.25, 0.3, 'bandpass', 2500, 0, 600); [784, 1175].forEach((f, i) => tone(f, 0.12, 'square', 0.07, null, i * 0.07)); break;
    case 'nitro': noise(0.9, 0.35, 'highpass', 5000, 0, 1500, 0.02); tone(1600, 0.5, 'sine', 0.06, 2400); break;
    case 'nitroEnd': tone(1200, 0.25, 'triangle', 0.06, 500); break;
    case 'click': tone(520, 0.05, 'triangle', 0.08); break;
    case 'build': [392, 523, 659].forEach((f, i) => tone(f, 0.12, 'square', 0.07, null, i * 0.07)); noise(0.15, 0.2, 'bandpass', 1500); break;
  }
}
