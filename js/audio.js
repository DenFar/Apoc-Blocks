// Звуки и музыка синтезируются через WebAudio — без файлов и без зависимостей.
let ctx = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
const cfg = { sfxOn: true, sfxVol: 0.8, musicOn: true, musicVol: 0.5 };

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(ctx.destination);
    sfxBus = ctx.createGain();
    musicBus = ctx.createGain();
    sfxBus.connect(master);
    musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyCfg();
  } catch (e) { ctx = null; }
}

export function resumeAudio() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

// Свёрнутая вкладка или приложение — тишина.
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else ctx.resume();
});

export function setAudioSettings(s) {
  Object.assign(cfg, s);
  applyCfg();
}

function applyCfg() {
  if (!ctx) return;
  sfxBus.gain.value = cfg.sfxOn ? cfg.sfxVol : 0;
  musicBus.gain.value = cfg.musicOn ? cfg.musicVol * 0.9 : 0;
  if (cfg.musicOn) startMusic(); else stopMusic();
}

function tone(freq, dur, type = 'square', vol = 0.15, to = null, delay = 0, bus = sfxBus, at = null) {
  const t0 = (at ?? ctx.currentTime) + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.01, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(bus);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, vol, ftype = 'lowpass', freq = 1000, delay = 0, freqTo = null, attack = 0.005, bus = sfxBus, at = null) {
  const t0 = (at ?? ctx.currentTime) + delay;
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
  src.connect(fl).connect(g).connect(bus);
  src.start(t0, Math.random());
  src.stop(t0 + dur + 0.05);
}

// ---------- Музыка: зацикленный чиптюн ля-минор, Am–F–G–Em ----------
// В меню спокойно (бас и арпеджио), в игре с барабанами; темп растёт вместе с тревогой.
const CHORDS = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]];
const mf = n => 440 * 2 ** ((n - 69) / 12);
const mus = { timer: null, step: 0, next: 0, mode: 'menu', intensity: 0 };

export function setMusicMode(mode) { mus.mode = mode; }
export function setMusicIntensity(x) { mus.intensity = Math.max(0, Math.min(1, x)); }

function startMusic() {
  if (!ctx || mus.timer) return;
  mus.next = ctx.currentTime + 0.1;
  mus.timer = setInterval(schedule, 25);
}
function stopMusic() { clearInterval(mus.timer); mus.timer = null; }

function schedule() {
  if (ctx.state !== 'running') return;
  const game = mus.mode === 'game';
  const spb = 60 / ((game ? 104 : 84) + (game ? 36 * mus.intensity : 0)) / 4; // длительность шестнадцатой
  if (mus.next < ctx.currentTime) mus.next = ctx.currentTime + 0.05;
  while (mus.next < ctx.currentTime + 0.15) {
    playStep(mus.step, mus.next, spb, game);
    mus.next += spb;
    mus.step = (mus.step + 1) % 64;
  }
}

function playStep(step, t, spb, game) {
  const ch = CHORDS[Math.floor(step / 16)], s = step % 16, B = musicBus;
  if (game) {
    if (s % 2 === 0) tone(mf(ch[0] - 24 + (s % 8 === 6 ? 12 : 0)), spb * 1.6, 'square', 0.06, null, 0, B, t);
    tone(mf(ch[s % 3] + 12), spb * 0.9, 'triangle', 0.035, null, 0, B, t);
    if (s % 8 === 0) tone(130, 0.14, 'sine', 0.32, 45, 0, B, t);
    if (s % 8 === 4) noise(0.11, 0.1, 'bandpass', 1900, 0, null, 0.003, B, t);
    if (s % 2 === 1) noise(0.03, 0.04, 'highpass', 7000, 0, null, 0.002, B, t);
  } else {
    if (s % 8 === 0) tone(mf(ch[0] - 24), spb * 7.5, 'triangle', 0.2, null, 0, B, t);
    if (s % 2 === 0) tone(mf(ch[(s / 2) % 3] + 12), spb * 1.8, 'sine', 0.045, null, 0, B, t);
  }
}

export function sfx(name) {
  if (!ctx || !cfg.sfxOn) return;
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
    case 'drip': tone(900 + r() * 500, 0.06, 'sine', 0.12, 300); break;
    case 'splash': noise(1.6, 0.35, 'lowpass', 500, 0, 1600, 0.2); tone(120, 0.5, 'sine', 0.12, 60); break;
    case 'wash': noise(1.2, 0.45, 'bandpass', 900, 0, 300, 0.05); break;
    case 'windWarn': noise(2.5, 0.18, 'bandpass', 500, 0, 1400, 0.6); break;
    case 'storm': noise(3, 0.25, 'bandpass', 700, 0, 1800, 0.3); tone(70, 1.5, 'sine', 0.12, 50); break;
    case 'gust': noise(0.45, 0.25, 'bandpass', 1200, 0, 500, 0.05); break;
    case 'frost': tone(2400 + r() * 1200, 0.05, 'triangle', 0.06, 1800); break;
    case 'freeze': noise(0.7, 0.3, 'highpass', 3000, 0, 6000, 0.01); tone(1600, 0.4, 'triangle', 0.08, 3200); break;
    case 'melt': tone(500, 0.35, 'sine', 0.12, 200); tone(700, 0.25, 'sine', 0.08, 300, 0.1); break;
    case 'petrify': noise(0.9, 0.3, 'bandpass', 2200, 0, 700, 0.05); tone(260, 0.6, 'triangle', 0.08, 180); break;
    case 'sink': tone(90, 1.1, 'sine', 0.3, 35); noise(1.0, 0.3, 'lowpass', 400, 0, 80, 0.05); break;
    case 'sharkWarn': noise(3.5, 0.25, 'lowpass', 120, 0, 260, 1.2); tone(1400, 0.4, 'sine', 0.1, 1350); tone(1400, 0.4, 'sine', 0.08, 1350, 1.4); tone(1400, 0.4, 'sine', 0.06, 1350, 2.8); break; // гул глубины и эхолот
    case 'sharkRise': noise(0.8, 0.35, 'lowpass', 200, 0, 900, 0.4); tone(55, 0.8, 'sawtooth', 0.12, 40); break;
    case 'chomp': noise(0.25, 0.7, 'lowpass', 1500, 0, 200, 0.002); tone(120, 0.2, 'square', 0.2, 50); noise(0.5, 0.35, 'highpass', 3000, 0.08, 6000, 0.002); break;
    case 'waveWarn': noise(4, 0.3, 'lowpass', 200, 0, 700, 1.5); break;
    case 'wave': noise(1.8, 0.7, 'lowpass', 1200, 0, 200, 0.05); tone(55, 1.4, 'sine', 0.3, 30); break;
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
    case 'whistle': tone(700, 0.7, 'sine', 0.07, 2200); tone(900, 0.6, 'sine', 0.05, 2600, 0.15); break;
    case 'pop': noise(0.35, 0.35, 'bandpass', 2500, 0, 800, 0.002); noise(0.5, 0.12, 'highpass', 5000, 0.05, 8000, 0.01); break;
    case 'mineRise': noise(1.4, 0.2, 'lowpass', 300, 0, 900, 0.3); tone(110, 0.6, 'sine', 0.12, 220); break;
    case 'fuse': noise(0.6, 0.25, 'highpass', 3500, 0, 2000, 0.01); break;
    case 'tick': tone(1250, 0.04, 'square', 0.06); break;
    case 'boom': noise(1.4, 0.9, 'lowpass', 900, 0, 60, 0.002); tone(70, 0.9, 'sine', 0.5, 28); noise(0.25, 0.5, 'bandpass', 1800); break;
    case 'nitroEnd': tone(1200, 0.25, 'triangle', 0.06, 500); break;
    case 'torpArm': tone(300, 0.15, 'square', 0.08, 600); tone(600, 0.15, 'square', 0.08, 900, 0.15); break;
    case 'torpFire': noise(0.4, 0.3, 'lowpass', 900, 0, 200, 0.02); tone(180, 0.35, 'sawtooth', 0.08, 60); break;
    case 'torpHit': noise(0.5, 0.6, 'lowpass', 1500, 0, 150, 0.002); tone(90, 0.4, 'sine', 0.3, 40); break;
    case 'click': tone(520, 0.05, 'triangle', 0.08); break;
    case 'build': [392, 523, 659].forEach((f, i) => tone(f, 0.12, 'square', 0.07, null, i * 0.07)); noise(0.15, 0.2, 'bandpass', 1500); break;
  }
}
