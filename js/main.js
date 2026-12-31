// Экраны, мета-цикл и игровой цикл.
import { Game } from './game.js';
import { Renderer } from './render.js';
import { initAudio, resumeAudio, setAudioSettings, setMusicMode, setMusicIntensity, sfx } from './audio.js';
import { bindInput } from './input.js';
import * as M from './meta.js';
import { CAT_INFO, availableFor, newThreatFor, nextThreatIn, UNLOCK } from './cataclysms.js';
import { ICONS, dogSVG, dogSuitSVG, dogFrozenSVG, dogPortalSVG, dogStairsSVG, dogDigSVG, dogTntSVG, dogSailorSVG, dogBigFreezeSVG, dogChillSVG } from './icons.js';
import { HIDDEN, setRows, setDims, FORCED_AD, DIFF, NITRO_AD, NITRO_AD_PER_DAY, NITRO_PACK, LOSS_RES_SHARE, LOSS_GRACE_STREAK, WHEEL, WHEEL_FREE, WHEEL_ADS, CAPSULE_PACK, CAPSULES_PER_MISSION, DYN_PACK, TORP_PACK, TORP_SHOTS, DIM } from './config.js';

const $ = s => document.querySelector(s);
const DEBUG = new URLSearchParams(location.search).has('debug') || window.__FORCE_DEBUG === true; // отладочная сборка включает панель сама

let meta = M.loadMeta();
let save = M.loadSlot(meta.current) || M.defaults();
const audioCfg = () => ({ sfxOn: meta.sfxOn, sfxVol: meta.sfxVol, musicOn: meta.musicOn, musicVol: meta.musicVol });
setAudioSettings(audioCfg());
// Звук можно включить только после первого касания — так требуют браузеры.
const unlockAudio = () => { initAudio(); resumeAudio(); setAudioSettings(audioCfg()); };
window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
window.addEventListener('keydown', unlockAudio, { once: true, capture: true });

// Вибрация. В браузере на iPhone её нет — заработает в нативной обёртке (Capacitor Haptics).
const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
const HAPTIC = {
  lock: 8, drop: 18, thud: 15, clear1: 30, clear2: 40, clear3: 50, clear4: [40, 30, 60],
  alarm: [60, 50, 60], quake: [220, 80, 220], impact: 45, thump: 45, zap: 20, burn: 80,
  intercept: [20, 30, 20], boom: [80, 40, 160], warp: 30, over: [100, 60, 250], win: [40, 40, 40, 40, 80],
};
function haptic(name) {
  if (!meta.vibrate || !canVibrate || !HAPTIC[name]) return;
  try { navigator.vibrate(HAPTIC[name]); } catch (e) { /* нет так нет */ }
}
const gameSfx = name => { sfx(name); haptic(name); };
let game = null;

// Иконки на кнопках управления
document.querySelectorAll('.ctl button').forEach(b => { b.innerHTML = ICONS[b.dataset.act]; });
$('#pauseBtn').innerHTML = ICONS.pause;

const renderer = new Renderer($('#field'), $('#next'));
function layout() {
  const r = $('#fieldWrap').getBoundingClientRect();
  renderer.resize(r.width, r.height);
}
new ResizeObserver(layout).observe($('#fieldWrap'));
window.addEventListener('orientationchange', () => setTimeout(layout, 300));
layout();

bindInput({ getGame: () => game, fieldEl: $('#field'), cellSize: () => renderer.s, onPause: togglePause });
$('#pauseBtn').addEventListener('click', togglePause);
$('#nitroBtn .ic').innerHTML = ICONS.nitro;
function useNitro() {
  if (!game || game.isTutorial || save.nitro <= 0) return;
  if (game.demoWait === 'nitro') endDemo();
  if (!game.useNitro()) return;
  $('#nitroBtn').classList.remove('intro');
  save.nitro--;
  save.nitroUsed = (save.nitroUsed || 0) + 1;
  persist();
  checkAch();
}
$('#nitroBtn').addEventListener('pointerdown', e => { e.preventDefault(); useNitro(); });
window.addEventListener('keydown', e => { if (e.code === 'KeyN') useNitro(); });

// ---------- Динамит ----------
$('#dynBtn .ic').innerHTML = ICONS.dynamite;
function useDynamite() {
  if (!game || save.dynamite <= 0) return;
  const demo = game.demoWait === 'dyn';
  if (demo) endDemo();
  if (!game.useDynamite(demo)) return;
  $('#dynBtn').classList.remove('intro');
  save.dynamite--;
  save.dynUsed = (save.dynUsed || 0) + 1;
  persist();
  checkAch();
}
$('#dynBtn').addEventListener('pointerdown', e => { e.preventDefault(); useDynamite(); });
window.addEventListener('keydown', e => { if (e.code === 'KeyT') useDynamite(); });

function dynHud() {
  const g = game, on = g && !g.isTutorial && !g.endless && (save.dynamite > 0 || g.dyn);
  $('#dynBtn').classList.toggle('hidden', !on);
  if (!on) return;
  const ic = g.act === 2 ? 'mine' : 'dynamite'; // в ковчеге тот же запас — глубинные мины
  if ($('#dynBtn').dataset.ic !== ic) { $('#dynBtn').dataset.ic = ic; $('#dynBtn .ic').innerHTML = ICONS[ic]; $('#dynBtn').classList.toggle('mine', ic === 'mine'); }
  $('#dynCount').textContent = save.dynamite;
  $('#dynTime').textContent = g.dyn ? Math.max(1, Math.ceil(g.dyn.fuse)) + 'с' : '';
  $('#dynBtn').classList.toggle('active', !!g.dyn);
  $('#dynBtn').disabled = save.dynamite <= 0 || (!g.canDynamite() && g.demoWait !== 'dyn');
}

// ---------- Торпеды (ковчег) ----------
// Одна кнопка: сначала включает торпедный отсек (тратит залп из запаса), потом стреляет «Пли!» по пентамино.
$('#torpBtn .ic').innerHTML = ICONS.torpedo;
function useTorpedo() {
  const g = game;
  if (!g || g.act !== 2) return;
  if (g.torp) { if (g.fire()) { $('#torpBtn').classList.remove('intro'); haptic('intercept'); } return; }
  if (save.torpedoes <= 0) return;
  if (g.demoWait === 'torp') endDemo();
  if (!g.startTorpedoes()) return;
  save.torpedoes--;
  save.torpUsed = (save.torpUsed || 0) + 1;
  persist();
}
$('#torpBtn').addEventListener('pointerdown', e => { e.preventDefault(); useTorpedo(); });
window.addEventListener('keydown', e => { if (e.code === 'KeyF') useTorpedo(); });
function torpHud() {
  const g = game, on = g && g.act === 2 && !g.isTutorial && !g.endless && (save.torpedoes > 0 || g.torp);
  const b = $('#torpBtn');
  b.classList.toggle('hidden', !on);
  if (!on) return;
  const armed = !!g.torp;
  b.classList.toggle('armed', armed);
  $('#torpCount').textContent = armed ? g.torp.shots : save.torpedoes;
  b.classList.toggle('ready', armed && g.canFire());
  b.disabled = g.demoWait === 'torp' ? false : armed ? !g.canFire() : (save.torpedoes <= 0 || !g.canTorpedo());
}

// ---------- Знакомство с расходниками: единый формат ----------
// Всё замирает, кнопка расходника мигает, над стаканом табличка со стрелкой. Пауза и подсказки отключены;
// игра идёт дальше только после нажатия на эту кнопку. Начинается лишь в затишье — без катаклизмов.
const calm = g => g && g.state === 'play' && !g.isTutorial && !g.endless && !g.demoWait && g.cat.phase === 'idle' && !g.dyn && !g.piece?.bite;
function startDemo(kind, btnSel, icon, title, text) {
  const g = game;
  g.pause();
  g.demoWait = kind;
  nitroHud(); dynHud();
  const btn = $(btnSel);
  btn.classList.remove('hidden');
  btn.disabled = false;
  btn.classList.add('intro');
  const r = btn.getBoundingClientRect();
  const el = $('#dynDemo');
  el.innerHTML = `<div class="dd-arrow" style="left:${r.left + r.width / 2}px;top:${r.bottom + 6}px"></div><div class="dd-card" style="top:${r.bottom + 50}px"><div class="coach-ic">${ICONS[icon]}</div><b>${title}</b><span>${text}</span></div>`;
  el.classList.remove('hidden');
}
function endDemo() {
  game.demoWait = null;
  $('#dynDemo').classList.add('hidden');
  game.resume();
}

// Динамит: одна шашка в подарок, когда стакан впервые забит наполовину (с третьей миссии).
// Показной бросок мощный и точный; угроз нет, пока шашка не рванёт.
function dynIntro() {
  const g = game;
  if (!calm(g) || save.dynGift || save.mission < 2 || g.freeRows() > DIM.H / 2) return;
  save.dynGift = true;
  save.dynamite++;
  persist();
  if (isArk()) startDemo('dyn', '#dynBtn', 'mine', 'Тесно? Выпускай глубинную мину!', 'Она всплывёт туда, где рванёт сильнее всего: под навес или на поверхность кучи. Придави её фигурой — или подожди 8 секунд. Жми на мигающую мину.');
  else startDemo('dyn', '#dynBtn', 'dynamite', 'Стакан забивается — пора рвануть!', 'Держи динамит. Жми на мигающую шашку.');
}

// Торпеды: в ковчеге со второй миссии, когда падает первое пентамино. Залп в подарок.
function torpIntro() {
  const g = game;
  if (!calm(g) || g.act !== 2 || save.torpGift || save.mission < 1 || g.piece?.cells.length !== 5 || g.piece.y < HIDDEN) return;
  save.torpGift = true;
  save.torpedoes++;
  persist();
  startDemo('torp', '#torpBtn', 'torpedo', 'Пентамино на подходе — торпеды к бою!', `Держи залп: ${TORP_SHOTS} торпед. Жми на мигающую кнопку, а потом «Пли!», когда падает пентамино: от него останется кусок поменьше.`);
}

// Азот: со второй миссии, когда стакан впервые заполнен на треть. Если капсул нет — одна в подарок.
function nitroIntro() {
  const g = game;
  if (!calm(g) || save.nitroIntro || save.mission < 1 || g.freeRows() > DIM.H * 0.67) return;
  save.nitroIntro = true;
  if (save.nitro <= 0) save.nitro = 1;
  persist();
  startDemo('nitro', '#nitroBtn', 'nitro', 'Фигуры разогнались — остуди их!', `Жидкий азот на ${30} секунд замедлит падение. Жми на мигающую снежинку. Ещё азот — на колесе фортуны и в магазине.`);
}

function nitroHud() {
  const g = game, on = g && !g.isTutorial;
  $('#nitroBtn').classList.toggle('hidden', !on);
  if (!on) return;
  $('#nitroCount').textContent = save.nitro;
  $('#nitroTime').textContent = g.nitro > 0 ? Math.ceil(g.nitro) + 'с' : g.endless && save.nitro > 0 ? '+' + g.nextNitroSec + 'с' : '';
  $('#nitroBtn').classList.toggle('active', g.nitro > 0);
  $('#nitroBtn').disabled = save.nitro <= 0;
  if (save.nitro !== nitroHud.last) { nitroHud.last = save.nitro; renderStock(); }
}

// Ежедневные бесплатные капсулы (по локальной дате).
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
// Новый день: обнуляется счётчик азота за рекламу. Бесплатного ежедневного азота больше нет —
// его заменила бесплатная прокрутка колеса фортуны.
function dailyReset() {
  const t = todayStr();
  if (save.nitroDay === t) return;
  save.nitroDay = t;
  save.nitroAds = 0;
  persist();
}

// ---------- Игровой цикл ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game) {
    game.update(dt);
    renderer.draw(game, now / 1000);
    hud();
    alarm(game.pressure, game.boosted, game.d.boostAt);
    if (game.boosted && game.state === 'play') coach('boost');
    nitroHud();
    dynHud();
    torpHud();
    nitroIntro();
    dynIntro();
    torpIntro();
    setMusicIntensity(game.pressure);
    tip();
    document.body.classList.toggle('morphing', game.morphing);
  } else {
    renderer.drawIdle(now / 1000);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function alarm(p, hot, boostAt = 0.7) {
  $('#alarm .track').style.setProperty('--boost', boostAt * 100 + '%');
  const fill = $('#alarmFill');
  fill.style.width = (p * 100).toFixed(1) + '%';
  fill.style.backgroundColor = `hsl(${Math.round(120 * (1 - p))} 85% 52%)`;
  $('#alarm').classList.toggle('hot', !!hot);
}

let lastTip = '';
function tip() {
  const el = $('#tip'), t = game?.tut;
  const busy = game && game.cat.phase !== 'idle'; // во время катаклизма говорит баннер
  const html = t && !t.done && !busy ? `<small>Обучение · шаг ${Math.min(t.i + 1, t.total)} из ${t.total}</small>${t.text}` : '';
  if (html === lastTip) return;
  lastTip = html;
  el.classList.toggle('hidden', !html);
  el.innerHTML = html;
}

let lastHud = '';
function hud() {
  const g = game;
  const key = [g.score, g.lines, g.target, g.multActive, g.queue.map(q => q.key + q.rot + (q.anom ? '*' : '')).join(), g.cat.phase, g.cat.curId, g.cat.boost, Math.ceil(g.cat.t)].join('|');
  if (key === lastHud) return;
  lastHud = key;
  $('#score').textContent = g.score;
  $('#lines').textContent = g.endless ? `${fmtM(g.depth)} м` : `${g.lines}/${g.target}`;
  $('#linesLabel').textContent = g.endless ? 'Глубина' : 'Линии';
  $('#mult').classList.toggle('hidden', !g.multActive);
  renderer.drawNext(g.queue);
  const m = g.cat, bn = $('#banner');
  if (m.phase === 'idle' || !m.curId) { bn.classList.add('hidden'); return; }
  const info = CAT_INFO[m.curId];
  const boost = m.boost ? '<span class="boost">усилено</span>' : '';
  bn.classList.remove('hidden');
  bn.style.setProperty('--c', info.color);
  bn.classList.toggle('active', m.phase === 'active');
  bn.innerHTML = m.phase === 'warn'
    ? `<span class="bi">${ICONS[info.icon]}</span><span><b>${info.name}${boost}</b><small>${info.hint}</small></span><span class="cd">${Math.max(1, Math.ceil(m.t))}</span>`
    : `<span class="bi">${ICONS[info.icon]}</span><span><b>${info.name}!${boost}</b><small>Линии сейчас дают ×2</small></span>`;
}

// ---------- Оверлеи ----------
const overlay = $('#overlay');
function show(html, bind) {
  overlay.innerHTML = `<div class="panel">${html}</div>`;
  overlay.classList.remove('hidden');
  overlay.querySelectorAll('button').forEach(b => b.addEventListener('click', () => sfx('click')));
  bind?.();
}
function hide() { overlay.classList.add('hidden'); overlay.innerHTML = ''; }
const on = (sel, fn) => { const el = overlay.querySelector(sel); if (el) el.addEventListener('click', fn); };

function persist() { M.saveSlot(meta.current, save); }

// ---------- Акты ----------
const act = () => save.act || 1;
const isArk = () => act() === 2;
const MODS = () => M.modulesFor(act());
const COSTS_ = () => M.costsFor(act());
const missionTarget = () => (isArk() ? Math.min(26, 12 + 2 * save.mission) : Math.min(24, 10 + 2 * save.mission));
// Стакан и облик текущего акта: бункер 10×10, ковчег 14×12.
// Тема фона страницы: бункер тёплый, ковчег прохладный.
const applyTheme = () => document.body.classList.toggle('theme-ark', isArk());
function actField() {
  applyTheme();
  if (isArk()) { setDims(14, 12); renderer.skin = 'ark'; } else { setDims(10, 10); renderer.skin = 'bunker'; }
  layout();
}
const placeName = () => (isArk() ? 'ковчег' : 'бункер');
function persistMeta() { M.saveMeta(meta); }

function resetHud() {
  game = null;
  setDims(10, 10); // бункерный стакан
  renderer.skin = 'bunker';
  layout();
  $('#linesLabel').textContent = 'Линии';
  document.body.classList.remove('tutorial', 'morphing', 'ready', 'playing');
  tip();
  lastHud = '';
  $('#banner').classList.add('hidden');
  $('#score').textContent = '0';
  $('#lines').textContent = '—';
  $('#mult').classList.add('hidden');
  $('#ready').classList.add('hidden');
  $('#nitroBtn').classList.add('hidden');
  $('#dynBtn').classList.add('hidden');
  alarm(0, false);
  setMusicMode('menu');
  setMusicIntensity(0);
}

// ---------- Машинный телеграф выбора сложности ----------
// Вид сверху на колесо: латунная шкала с тремя ходами, слева на оси — ручка, которая смотрит на выбранный ход.
const TG_ANGLE = { easy: -52, normal: 0, hard: 52 };
function telegraphSVG(cur) {
  const rows = Object.entries(DIFF);
  const segH = 40, top = 12;
  const seg = rows.map(([k, d], i) => {
    const y = top + i * (segH + 3);
    return `<g class="tg-seg ${k === cur ? 'on' : ''} tg-${k}" data-diff="${k}">
      <rect x="44" y="${y}" width="72" height="${segH}" rx="7"/>
      <text x="80" y="${y + 18}" class="tg-name">${d.name}</text>
      <text x="80" y="${y + 32}" class="tg-score">очки ×${d.score}</text>
    </g>`;
  }).join('');
  return `<svg class="telegraph" viewBox="0 0 124 150" role="group" aria-label="Сложность">
    <defs>
      <linearGradient id="tgBrass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d27a"/><stop offset=".5" stop-color="#d9a441"/><stop offset="1" stop-color="#a8741f"/></linearGradient>
      <radialGradient id="tgKnob" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#ff9a7a"/><stop offset="1" stop-color="#c8341b"/></radialGradient>
    </defs>
    <rect x="36" y="4" width="86" height="142" rx="16" fill="url(#tgBrass)" stroke="#1d1b2e" stroke-width="3"/>
    <rect x="41" y="9" width="78" height="132" rx="11" fill="#1f2440" stroke="#1d1b2e" stroke-width="2"/>
    ${[1, 2].map(i => `<path d="M44 ${top + i * (segH + 3) - 1.5} H116" stroke="#d9a441" stroke-width="2"/>`).join('')}
    ${seg}
    <circle cx="40" cy="12" r="2.6" fill="#7a5216"/><circle cx="40" cy="138" r="2.6" fill="#7a5216"/>
    <g class="tg-lever" style="transform: rotate(${TG_ANGLE[cur]}deg)">
      <path d="M14 70 L46 72.5 L46 77.5 L14 80 Z" fill="url(#tgBrass)" stroke="#1d1b2e" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="42" y="69" width="9" height="12" rx="3" fill="#1d1b2e"/>
      <circle cx="47" cy="75" r="4.5" fill="url(#tgKnob)" stroke="#1d1b2e" stroke-width="2"/>
    </g>
    <circle cx="14" cy="75" r="11" fill="url(#tgBrass)" stroke="#1d1b2e" stroke-width="3"/>
    <circle cx="14" cy="75" r="4" fill="#1d1b2e"/>
  </svg>`;
}

// Строка под телеграфом есть всегда (своя для каждой сложности), чтобы меню не прыгало при переключении.
function diffHint(k, done) {
  if (k === 'hard') return save.hardOnly && !done && !isArk() ? 'Пройди весь бункер на «Сложно» — получишь кое-что латунное.' : 'Быстро и зло — для тех, кто не ищет лёгких путей.';
  if (k === 'easy') return !done && save.diffsUsed.every(d => d === 'easy') ? 'Спокойный темп и капсулы без лимита. Пройди так всю игру — будет сюрприз.' : 'Спокойный темп: фигуры медленнее, катаклизмы реже, капсулы без лимита.';
  return 'Так игра задумана: честный баланс скорости и угроз.';
}

function showMenu() {
  applyTheme();
  if (!meta.tutorialSeen) return showWelcome();
  resetHud();
  dailyReset();
  const ready = M.readiness(save), pct = Math.round(ready * 100);
  const nt = newThreatFor(save.mission, act()), nin = nextThreatIn(save.mission, act());
  let notice;
  if (save.mission === 0 && isArk()) notice = `<div class="notice"><span class="ni">${ICONS.flood}</span><span>Первая угроза ковчега — коралловый риф. Стакан шире, фигуры до пяти клеток. Ковчег откроется для стройки после первой миссии.</span></div>`;
  else if (save.mission === 0) notice = `<div class="notice">Первая угроза — ${CAT_INFO.quake.name.toLowerCase()}. Перед каждым катаклизмом будет предупреждение. Бункер откроется после первой миссии.</div>`;
  else if (nt) notice = `<div class="notice new"><span class="ni">${ICONS[CAT_INFO[nt].icon]}</span><span><b>Новая угроза: ${CAT_INFO[nt].name}</b><br>${CAT_INFO[nt].hint}</span></div>`;
  else if (nin) notice = `<div class="notice"><span class="ni">${ICONS.help}</span><span>Новая угроза через ${nin} ${plural(nin, 'миссию', 'миссии', 'миссий')}…</span></div>`;
  else notice = '';
  const done = ready >= 1;
  // Достроено: кнопка стройки превращается в золотую табличку с датой — эпопея акта пройдена.
  const doneKey = isArk() ? 'arkDoneAt' : 'bunkerDoneAt';
  if (done && !save[doneKey]) { save[doneKey] = Date.now(); persist(); }
  const doneDate = done ? new Date(save[doneKey]).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '') : '';
  const doneNote = !done ? '' : isArk()
    ? `<div class="muted">Океан пережили. Но земная кора трещит по швам… Акт III — скоро.</div>`
    : `<button class="btn big ark-go" id="bArk">${ICONS.ark}<span>Акт II · Ковчег</span></button>`;
  show(`
    <div class="menu-head">
      <h1 class="title">APOCALYPTIC<br><span>BLOCKS</span></h1>
      <button class="round-btn left" id="bSettings" aria-label="Настройки">${ICONS.gear}</button>
      <button class="round-btn right" id="bHelpMenu" aria-label="Помощь">${ICONS.help}</button>
    </div>
    <div class="act">${isArk() ? 'Акт II · Ковчег' : 'Акт I · Бункер'} · Игра ${meta.current}</div>
    <div class="hero">
      <div class="hero-l">${dogSVG(done && save.pure)}
        <div class="hero-row">
          <div class="res" title="Ресурсы"><span class="ni">${ICONS.res}</span><b>${save.res}</b></div>
          <button class="round-btn mini" id="bWheel" aria-label="Колесо фортуны">${ICONS.wheel}${wheelState().free > 0 ? '<i class="dot"></i>' : ''}</button>
          <button class="round-btn mini" id="bShop" aria-label="Магазин">${ICONS.shop}</button>
        </div>
      </div>
      ${telegraphSVG(save.diff)}
    </div>
    ${doneNote}
    <div class="ready"><span>Готовность ${isArk() ? 'ковчега' : 'бункера'}: ${pct}%</span><div class="bar"><i style="width:${pct}%"></i></div></div>
    ${notice}
    <div class="muted diff-hint">${diffHint(save.diff, done)}</div>
    <button class="btn big" id="bPlay">Миссия ${save.mission + 1}</button>
    <div class="row eq menu-pair">
      ${done ? `<button class="btn plaque" id="bBunker">${isArk() ? 'Ковчег' : 'Бункер'} достроен<small>${doneDate}</small></button>`
        : `<button class="btn" id="bBunker" ${save.mission === 0 ? 'disabled' : ''}>${save.mission === 0 ? (isArk() ? 'Ковчег' : 'Бункер') + '<small>после первой миссии</small>' : 'Строить<small>' + placeName() + '</small>'}</button>`}
      ${digUnlocked() ? `<button class="btn dig" id="bDig">Рытьё<small>${save.digBest ? 'рекорд ' + save.digBest + ' м' : 'вглубь до упора'}</small></button>`
        : `<button class="btn dig" disabled>🔒 Рытьё<small>${digLockText()}</small></button>`}
    </div>
    ${save.best ? `<div class="muted">Рекорд: ${save.best}</div>` : ''}
    ${meta.amnestyUntil > Date.now() ? `<div class="muted">Без рекламы между миссиями ещё ${amnestyLeft()}</div>` : ''}
  `, () => {
    on('#bPlay', showReady);
    on('#bDig', showDigReady);
    // Машинный телеграф: ручка проворачивается к выбранной сложности, потом меню обновляется.
    overlay.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.diff;
      if (k === save.diff) return;
      const tg = overlay.querySelector('.telegraph');
      tg.querySelector('.tg-lever').style.transform = `rotate(${TG_ANGLE[k]}deg)`;
      tg.querySelectorAll('.tg-seg').forEach(s => s.classList.toggle('on', s.dataset.diff === k));
      sfx('click');
      save.diff = k;
      persist();
      // Меню не перерисовываем — меняем на месте только то, что зависит от сложности.
      overlay.querySelector('.diff-hint').textContent = diffHint(k, done);
    }));
    on('#bBunker', showBunker);
    on('#bArk', showArkIntro);
    on('#bWheel', () => showWheel(showMenu));
    on('#bShop', () => showShop(showMenu));
    on('#bSettings', showSettings);
    on('#bHelpMenu', showHelpMenu);
  });
}

function showSettings() {
  const sw = (id, onv, label) => `<label class="set-row"><span>${label}</span><input type="checkbox" class="switch" id="${id}" ${onv ? 'checked' : ''}></label>`;
  const vol = (id, v, dis) => `<input type="range" class="vol" id="${id}" min="0" max="100" value="${Math.round(v * 100)}" ${dis ? 'disabled' : ''}>`;
  show(`
    <h2>Настройки</h2>
    <button class="btn small" id="bSlots">Игра ${meta.current} из ${M.SLOTS} · сменить или начать заново</button>
    <div class="set-box">
      ${sw('sSfx', meta.sfxOn, 'Звуки')}
      ${vol('vSfx', meta.sfxVol, !meta.sfxOn)}
      ${sw('sMusic', meta.musicOn, 'Музыка')}
      ${vol('vMusic', meta.musicVol, !meta.musicOn)}
      ${sw('sVib', meta.vibrate && canVibrate, 'Вибрация')}
      ${sw('sTut', meta.adaptiveTut, 'Подсказки по ходу игры')}
      ${canVibrate ? '' : '<div class="muted">На этом устройстве браузер вибрацию не поддерживает (так на iPhone). В приложении из магазина она будет.</div>'}
    </div>
    <button class="btn" id="bBack">Назад</button>
  `, () => {
    on('#bBack', showMenu);
    on('#bSlots', showSlots);
    const bind = (id, key, after) => {
      const el = overlay.querySelector('#' + id);
      el.addEventListener(el.type === 'range' ? 'input' : 'change', () => {
        meta[key] = el.type === 'range' ? el.value / 100 : el.checked;
        persistMeta();
        setAudioSettings(audioCfg());
        after?.(el);
      });
    };
    bind('sSfx', 'sfxOn', el => { overlay.querySelector('#vSfx').disabled = !el.checked; });
    bind('vSfx', 'sfxVol');
    overlay.querySelector('#vSfx').addEventListener('change', () => sfx('rotate'));
    bind('sMusic', 'musicOn', el => { overlay.querySelector('#vMusic').disabled = !el.checked; });
    bind('vMusic', 'musicVol');
    const vib = overlay.querySelector('#sVib');
    if (!canVibrate) vib.disabled = true;
    bind('sVib', 'vibrate', el => { if (el.checked) haptic('alarm'); });
    bind('sTut', 'adaptiveTut');
  });
}

// ---------- Запасы, колесо фортуны, магазин ----------
function renderStock() {
  const st = wheelState();
  $('#stock').innerHTML = `
    <div class="stk"><span class="si">${ICONS.nitro}</span><b>${save.nitro}</b><small>азот</small></div>
    <div class="stk"><span class="si">${ICONS.capsule}</span><b>${save.capsules}</b><small>капсулы</small></div>
    ${save.dynGift ? `<div class="stk"><span class="si">${ICONS[isArk() ? 'mine' : 'dynamite']}</span><b>${save.dynamite}</b><small>${isArk() ? 'мины' : 'динамит'}</small></div>` : ''}
    ${isArk() && (save.torpGift || save.torpedoes) ? `<div class="stk"><span class="si">${ICONS.torpedo}</span><b>${save.torpedoes}</b><small>торпеды</small></div>` : ''}
    <button class="stk stk-btn" id="sWheel"><span class="si">${ICONS.wheel}</span><small>колесо</small>${st.free > 0 ? '<i class="dot"></i>' : ''}</button>
    <button class="stk stk-btn" id="sShop"><span class="si">${ICONS.shop}</span><small>магазин</small></button>`;
  $('#sWheel').addEventListener('click', () => { sfx('click'); showWheel(showReady); });
  $('#sShop').addEventListener('click', () => { sfx('click'); showShop(showReady); });
}

function wheelState() {
  const t = todayStr();
  if (meta.wheelDay !== t) { meta.wheelDay = t; meta.wheelFree = 0; meta.wheelAds = 0; persistMeta(); }
  return { free: WHEEL_FREE - meta.wheelFree, ads: WHEEL_ADS - meta.wheelAds, adFree: meta.adFreeDay === t };
}

const PRIZE = {
  res: { icon: 'res', color: '#ffb85c', name: n => `${n} ресурсов` },
  nitro: { icon: 'nitro', color: '#a8e6ff', name: n => `азот ×${n}` },
  cap: { icon: 'capsule', color: '#d9c6ff', name: n => `капсула времени ×${n}` },
  dyn: { icon: 'dynamite', color: '#ffb3b3', name: n => (isArk() ? `глубинная мина ×${n}` : `динамит ×${n}`) },
  torp: { icon: 'torpedo', color: '#cfe0ea', name: n => `торпедный залп ×${n}` },
};

function wheelSVG() {
  const R = 100, n = WHEEL.length, step = 360 / n;
  const pt = (a, r) => { const t = (a - 90) * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; };
  return `<svg viewBox="-108 -108 216 216">${WHEEL.map((w, i) => {
    const [x0, y0] = pt(i * step, R), [x1, y1] = pt((i + 1) * step, R), mid = i * step + step / 2;
    const fill = w.jackpot ? '#ffbe0b' : PRIZE[w.t].color; // джекпот — золотой, со звёздочками
    const z = w.jackpot ? 26 : 20;
    const icon = ICONS[PRIZE[w.t].icon].replace('<svg viewBox="0 0 24 24">', `<svg x="${-z / 2}" y="${-z - 2}" width="${z}" height="${z}" viewBox="0 0 24 24">`);
    return `<path d="M0 0 L${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${fill}" stroke="#1d1b2e" stroke-width="2.5"/>
      ${w.jackpot ? `<g transform="rotate(${mid})"><path d="M-6 -90 l2 -5 2 5 5 2 -5 2 -2 5 -2 -5 -5 -2z M8 -40 l1.5 -4 1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5z M-12 -45 l1.2 -3 1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2z" fill="#fff"/></g>` : ''}
      <g transform="rotate(${mid}) translate(0 -66)">${icon}<text y="12" text-anchor="middle" font-size="${w.jackpot ? 17 : 15}" font-weight="900" fill="#1d1b2e">${w.t === 'res' ? w.n : '×' + w.n}</text></g>`;
  }).join('')}<circle r="${R}" fill="none" stroke="#1d1b2e" stroke-width="5"/><circle r="15" fill="#ff5a32" stroke="#1d1b2e" stroke-width="4"/></svg>`;
}

let wheelRot = 0;
function showWheel(back, won) {
  const st = wheelState();
  const canFree = st.free > 0, canAd = st.ads > 0;
  show(`
    <h2>Колесо фортуны</h2>
    <div class="wheel-wrap"><div class="pointer"></div><div class="wheel-clip"><div id="wheel" style="transform: rotate(${wheelRot}deg)">${wheelSVG()}</div></div></div>
    ${won ? `<div class="notice done"><b>Выпало: ${PRIZE[won.t].name(won.n)}!</b></div>` : ''}
    <div class="muted">Все 12 секторов одинаковые: шанс каждого приза — 1 из 12.</div>
    <button class="btn big" id="bSpin" ${canFree || canAd ? '' : 'disabled'}>${canFree ? 'Крутить бесплатно' : canAd ? `Крутить за рекламу · ${st.ads} из ${WHEEL_ADS}` : 'Завтра снова'}</button>
    ${st.adFree ? '<div class="notice done">Колесо прокручено до конца — сегодня без обязательной рекламы.</div>'
      : `<div class="muted">Прокрути все ${WHEEL_FREE + WHEEL_ADS} раз — и до конца дня без обязательной рекламы.</div>`}
    <button class="btn small" id="bBack">Назад</button>
  `, () => {
    on('#bBack', back);
    on('#bSpin', () => {
      if (canFree) { meta.wheelFree++; persistMeta(); spin(back); }
      else if (canAd) showAd(() => { meta.wheelAds++; persistMeta(); spin(back); });
    });
  });
}

function spin(back) {
  const idx = Math.floor(Math.random() * WHEEL.length), step = 360 / WHEEL.length;
  const want = (360 - (idx * step + step / 2)) % 360;          // сектор idx под стрелкой
  const cur = ((wheelRot % 360) + 360) % 360;
  wheelRot += 360 * 5 + ((want - cur + 360) % 360) + (Math.random() - 0.5) * step * 0.7;
  overlay.querySelectorAll('button').forEach(b => { b.disabled = true; });
  const el = overlay.querySelector('#wheel');
  el.style.transition = 'transform 4s cubic-bezier(.15,.7,.2,1)';
  requestAnimationFrame(() => { el.style.transform = `rotate(${wheelRot}deg)`; });
  sfx('rotate');
  setTimeout(() => {
    const w = WHEEL[idx];
    if (w.t === 'res') save.res += w.n;
    if (w.t === 'nitro') save.nitro += w.n;
    if (w.t === 'cap') save.capsules += w.n;
    if (w.t === 'dyn') { save.dynamite += w.n; save.dynGift = true; }
    if (w.t === 'torp') save.torpedoes += w.n;
    persist();
    if (wheelState().free + wheelState().ads <= 0) { meta.adFreeDay = todayStr(); persistMeta(); }
    sfx(w.jackpot ? 'win' : 'build');
    haptic(w.jackpot ? 'win' : 'clear1');
    showWheel(back, w);
  }, 4100);
}

function showShop(back) {
  const left = NITRO_AD_PER_DAY - save.nitroAds;
  const buy = (title, fn) => showAd(() => { fn(); meta.purchaseDay = todayStr(); persist(); persistMeta(); showShop(back); }, 'Покупка', 'Здесь будет оплата через магазин приложений');
  show(`
    <h2>Магазин</h2>
    <div class="stock-row">
      <span title="Азот">${ICONS.nitro}<b>${save.nitro}</b><small>азот</small></span>
      <span title="Капсулы времени">${ICONS.capsule}<b>${save.capsules}</b><small>капсулы</small></span>
      <span title="Динамит / глубинные мины">${ICONS[isArk() ? 'mine' : 'dynamite']}<b>${save.dynamite}</b><small>${isArk() ? 'мины' : 'динамит'}</small></span>
      <span title="Торпедные залпы">${ICONS.torpedo}<b>${save.torpedoes}</b><small>торпеды</small></span>
    </div>
    <div class="shop">
      <div class="item"><span class="ni">${ICONS.nitro}</span><span><b>Азот ×${NITRO_AD}</b><small>за рекламу · ${left} из ${NITRO_AD_PER_DAY} сегодня</small></span><button class="btn small ad" id="bNAd" ${left > 0 ? '' : 'disabled'}>Смотреть</button></div>
      <div class="item"><span class="ni">${ICONS.nitro}</span><span><b>Азот ×${NITRO_PACK}</b><small>пак</small></span><button class="btn small" id="bNPack">Купить</button></div>
      <div class="item"><span class="ni">${ICONS.torpedo}</span><span><b>Торпедные залпы ×${TORP_PACK}</b><small>по ${TORP_SHOTS} торпед против пентамино, в ковчеге</small></span><button class="btn small" id="bTPack">Купить</button></div>
      <div class="item"><span class="ni">${ICONS.dynamite}</span><span><b>Динамит ×${DYN_PACK}</b><small>в ковчеге — глубинные мины · расчистить стакан, когда прижало</small></span><button class="btn small" id="bDPack">Купить</button></div>
      <div class="item"><span class="ni">${ICONS.capsule}</span><span><b>Капсулы времени ×${CAPSULE_PACK}</b><small>отмена проигрыша без рекламы</small></span><button class="btn small" id="bCPack">Купить</button></div>
      <div class="item"><span class="ni">${ICONS.pause}</span><span><b>Без обязательной рекламы</b><small>навсегда. Ролики за награды остаются — по твоему желанию</small></span>${meta.noAds ? '<span class="maxed">Куплено</span>' : '<button class="btn small" id="bNoAds">Купить</button>'}</div>
    </div>
    <div class="muted">Покупки пока заглушки: деньги не списываются.</div>
    <button class="btn" id="bBack">Назад</button>
  `, () => {
    on('#bBack', back);
    on('#bNAd', () => showAd(() => { save.nitroAds++; save.nitro += NITRO_AD; persist(); showShop(back); }));
    on('#bNPack', () => buy('', () => { save.nitro += NITRO_PACK; }));
    on('#bCPack', () => buy('', () => { save.capsules += CAPSULE_PACK; }));
    on('#bDPack', () => buy('', () => { save.dynamite += DYN_PACK; save.dynGift = true; }));
    on('#bTPack', () => buy('', () => { save.torpedoes += TORP_PACK; }));
    on('#bNoAds', () => buy('', () => { meta.noAds = true; }));
  });
}

// ---------- Бесконечное рытьё ----------
function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
}

// Открывается, когда все угрозы акта I уже встречались.
const DIG_FROM = 5; // рытьё открывается после 5 пройденных миссий
// Рытьё — шахта бункера: угрозы и защита берутся из акта I, даже когда игрок уже в ковчеге.
function knownThreats() {
  const b = M.bunkerOf(save);
  const seen = new Set([...(b.mission > 0 ? availableFor(b.mission - 1) : []), ...(b.met || [])]);
  return UNLOCK.filter(k => seen.has(k));
}
function digUnlocked() { return act() >= 2 || save.mission >= DIG_FROM; }
function digLockText() {
  const n = DIG_FROM - save.mission;
  const w = n % 10 === 1 && n % 100 !== 11 ? 'миссию' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'миссии' : 'миссий';
  return `откроется через ${n} ${w}`;
}
// Бур: 0,4 м за ряд + 0,6 × доля встреченных угроз акта (1 из 6 → 0,5 м, все 6 → 1 м).
function digRate() { return Math.round((0.4 + 0.6 * knownThreats().length / UNLOCK.length) * 10) / 10; }
const fmtM = x => (Math.round(x * 10) / 10).toLocaleString('ru-RU', { maximumFractionDigits: 1 });

function showDigReady() {
  hide();
  resetHud();
  setDims(10, 12);
  document.body.classList.remove('theme-ark'); // шахта — это бункер, там тепло
  renderer.skin = 'mine';
  layout();
  document.body.classList.add('ready');
  $('#linesLabel').textContent = 'Глубина';
  $('#lines').textContent = '0 м';
  const top = meta.digTop.slice(0, 3).map((t, i) => `${i + 1}. ${fmtM(t.depth)} м`).join(' · ');
  const el = $('#ready');
  el.innerHTML = `
    <div class="ready-card">
      <b>Бесконечное рытьё</b> · ${DIFF[save.diff].name}${save.digBest ? ` · твой рекорд ${fmtM(save.digBest)} м` : ''}
      <small>Угрозы: ${knownThreats().map(k => CAT_INFO[k].name.toLowerCase()).join(', ')} — новые добавятся по мере прохождения акта. Стакан на 2 ряда выше. Капсулы времени не работают — запасайся азотом.${top ? ' Лучшие: ' + top + '.' : ''}</small>
    </div>
    <div class="ready-card shaft"><b>Шахта бункера: ${fmtM(save.digTotal || 0)} м · бур ${fmtM(digRate())} м за ряд</b><div class="bar"><i style="width:${Math.min(100, (save.digTotal || 0) / 122.62)}%"></i></div><small>До Кольской сверхглубокой — ${fmtM(Math.max(0, 12262 - (save.digTotal || 0)))} м. ${digRate() < 1 ? 'Каждая новая угроза в акте делает бур мощнее на 0,1 м.' : 'Бур на полной мощности.'}</small></div>
    <button class="btn big start" id="bStart">Копать!</button>
    <button class="btn small" id="bReadyBack">Назад в меню</button>`;
  el.classList.remove('hidden');
  renderStock();
  el.querySelector('#bStart').addEventListener('click', () => { sfx('click'); startDig(); });
  el.querySelector('#bReadyBack').addEventListener('click', () => { sfx('click'); showMenu(); });
}

function startDig() {
  initAudio();
  resumeAudio();
  hide();
  resetHud();
  setDims(10, 12);
  document.body.classList.remove('theme-ark'); // шахта — это бункер, там тепло
  renderer.skin = 'mine';
  layout();
  setMusicMode('game');
  document.body.classList.add('playing');
  renderStock();
  const bk = M.bunkerOf(save), dmg = isArk() ? null : save.damaged;
  game = new Game({ mission: bk.mission, endless: true, threats: knownThreats(), digRate: digRate(), modules: { ...bk.modules, ...(dmg ? { [dmg]: 0 } : {}) }, diff: save.diff, sfx: gameSfx, onEnd: r => setTimeout(() => showResult(r), 700), onEvent: gameEvent });
  if (DEBUG) window.__game = game;
  coach('dig');
}

function showDigResult(r) {
  const depth = r.depth;
  const record = depth > (save.digBest || 0);
  save.digBest = Math.max(save.digBest || 0, depth);
  save.digTotal = Math.round(((save.digTotal || 0) + depth) * 10) / 10;
  if (r.score > save.best) save.best = r.score;
  save.damaged = null; // поломка была на одно погружение
  persist();
  meta.digTop = [...meta.digTop, { depth, score: r.score, slot: meta.current, date: todayStr() }]
    .sort((a, b) => b.depth - a.depth || b.score - a.score).slice(0, 10);
  persistMeta();
  const place = meta.digTop.findIndex(t => t.depth === depth && t.score === r.score) + 1;
  const reward = Math.floor(r.raw / 10);
  const board = meta.digTop.map((t, i) => `<li class="${i + 1 === place ? 'me' : ''}"><b>${fmtM(t.depth)} м</b><span>${t.score} очков · игра ${t.slot}</span></li>`).join('');
  show(`
    <h2>${record ? 'Новый рекорд глубины!' : 'Засыпало!'}</h2>
    <div class="score-big">${fmtM(depth)} м</div>
    <div class="muted">${r.lines} рядов × бур ${fmtM(r.depth / Math.max(1, r.lines))} м · ${r.score} очков · шахта бункера: ${fmtM(save.digTotal)} м</div>
    <ol class="leader">${board}</ol>
    <div class="muted">Таблица рекордов пока только на этом устройстве.</div>
    <div class="muted">Рытьё — честное соревнование: без рекламных бонусов и капсул времени.</div>
    <button class="btn big" id="bTake">Забрать +${reward}</button>
  `, () => {
    on('#bTake', () => { save.res += reward; persist(); afterMission(() => { showMenu(); checkAch(); }); });
  });
}

// ---------- Последствия проигрыша ----------
// Считаем заранее, чтобы показать на экране проигрыша до выбора «капсула / забрать».
function planLossPenalty(diffKey) {
  const kind = DIFF[diffKey]?.penalty || 'none';
  if (kind === 'none') return { kind: 'none' };
  if ((save.lossStreak || 0) + 1 >= LOSS_GRACE_STREAK) return { kind: 'grace' };
  const built = MODS().filter(m => save.modules[m.id] > 0);
  const mod = built.length ? built[Math.floor(Math.random() * built.length)] : null;
  const cost = kind === 'full' ? Math.floor(save.res * LOSS_RES_SHARE) : 0;
  return { kind, mod, cost };
}

function applyLossPenalty(p) {
  save.lossStreak = p.kind === 'grace' ? 0 : (save.lossStreak || 0) + 1;
  save.damaged = p.mod ? p.mod.id : null;
  if (p.cost) save.res = Math.max(0, save.res - p.cost);
  persist();
}

function penaltyText(p) {
  if (p.kind === 'none') return '';
  if (p.kind === 'grace') return '<div class="notice">Передышка: третий проигрыш подряд — на этот раз без последствий. Попробуй азот или сложность пониже.</div>';
  const parts = [];
  if (p.mod) parts.push(`${isArk() ? 'пробоина' : 'обрушение'} — «${p.mod.name}» не будет работать следующую миссию`);
  if (p.cost) parts.push(`${p.cost} ресурсов уйдёт на ремонт`);
  return parts.length ? `<div class="notice new"><span><b>Если не отмотать время:</b> ${parts.join(', ')}.</span></div>` : '';
}

// ---------- Ачивки ----------
const ACHS = [
  { id: 'over_the_top', name: 'Over the top!', art: () => dogSVG(true), desc: 'Весь бункер без единого проигрыша.',
    hint: s => s.pure ? 'Дострой бункер, ни разу не проиграв.' : 'В этой игре уже был проигрыш.', done: s => (s.act || 1) === 1 && M.readiness(s) >= 1 && s.pure },
  { id: 'brass_balls', name: 'Brass balls', art: () => dogSuitSVG, desc: 'Весь бункер построен на «Сложно».',
    hint: s => s.hardOnly ? 'Проходи все миссии на «Сложно».' : 'В этой игре были миссии не на «Сложно».', done: s => (s.act || 1) === 1 && M.readiness(s) >= 1 && s.hardOnly && s.mission > 0 },
  { id: 'take_it_easy', name: 'Take It Easy', art: () => dogChillSVG, desc: 'Вся игра пройдена на «Легко».',
    hint: s => s.diffsUsed.every(d => d === 'easy') ? 'Проходи все миссии на «Легко» до самого конца.' : 'В этой игре были миссии не на «Легко».',
    done: s => (s.act || 1) === 2 && M.readiness(s) >= 1 && s.diffsUsed.length > 0 && s.diffsUsed.every(d => d === 'easy') },
  { id: 'waterworld', name: 'Waterworld', art: () => dogSailorSVG, desc: 'Ковчег достроен: океан пережит.',
    hint: s => (s.act || 1) >= 2 ? 'Дострой ковчег.' : 'Сначала — бункер, потом в море.', done: s => (s.act || 1) === 2 && M.readiness(s) >= 1 },
  { id: 'stairway', name: 'Stairway to Heaven', art: () => dogStairsSVG, global: true,
    desc: 'Бункер пройден на всех трёх сложностях — в разных играх, каждая целиком на своей.',
    steps: () => Object.keys(DIFF).map(k => [DIFF[k].name, !!meta.completedOn[k]]),
    done: () => Object.keys(DIFF).every(k => meta.completedOn[k]) },
  { id: 'six_feet', name: 'Six Feet Under', art: () => dogDigSVG('1,8 м'), desc: 'Закопался в бесконечном рытье на два метра.',
    hint: () => 'Открой бесконечное рытьё и выкопай 2 м.', done: s => (s.digBest || 0) >= 2 },
  { id: 'deeper', name: 'Deeper Underground', art: () => dogDigSVG('106 м'), desc: 'За одно погружение — 106 м, глубже самой глубокой станции метро.',
    goal: 106, count: s => s.digBest || 0, done: s => (s.digBest || 0) >= 106 },
  { id: 'kola', name: 'Кольская сверхглубокая', art: () => dogDigSVG('12 262 м', 1), desc: 'Всего выкопано 12 262 м — как самая глубокая скважина на Земле.',
    goal: 12262, count: s => s.digTotal || 0, done: s => (s.digTotal || 0) >= 12262 },
  { id: 'hell_freezes', name: 'Hell Freezes Over', art: () => dogFrozenSVG, desc: 'Использовано 50 капсул жидкого азота.',
    goal: 50, count: s => s.nitroUsed || 0, done: s => (s.nitroUsed || 0) >= 50 },
  { id: 'big_freeze', name: 'Big Freeze', art: () => dogBigFreezeSVG, desc: 'Использовано 100 капсул жидкого азота — холоднее уже не бывает.',
    goal: 100, count: s => s.nitroUsed || 0, done: s => (s.nitroUsed || 0) >= 100 },
  { id: 'tnt', name: 'T.N.T.', art: () => dogTntSVG, desc: 'Взорвано 100 шашек динамита или глубинных мин.',
    goal: 100, count: s => s.dynUsed || 0, done: s => (s.dynUsed || 0) >= 100 },
  { id: 'ill_be_back', name: "I'll be back", art: () => dogPortalSVG, desc: 'Использовано 100 капсул времени.',
    goal: 100, count: s => s.capsulesUsed || 0, done: s => (s.capsulesUsed || 0) >= 100 },
];

// Ачивка с global: true общая на все слоты и хранится в настройках.
const hasAch = a => (a.global ? meta.ach : save.ach).includes(a.id);

function checkAch() {
  // Бункер достроен, и все миссии этой игры — на одной сложности: засчитываем её для «Stairway to Heaven».
  if (act() === 1 && M.readiness(save) >= 1 && save.diffsUsed.length === 1 && DIFF[save.diffsUsed[0]] && !meta.completedOn[save.diffsUsed[0]]) {
    meta.completedOn[save.diffsUsed[0]] = true;
    persistMeta();
  }
  const fresh = ACHS.filter(a => !hasAch(a) && a.done(save));
  if (!fresh.length) return;
  for (const a of fresh) (a.global ? meta.ach : save.ach).push(a.id);
  persist();
  persistMeta();
  fresh.forEach((a, i) => setTimeout(() => toast(a), i * 3800));
}

function toast(a) {
  const el = $('#toast');
  el.innerHTML = `<span class="art">${a.art()}</span><span><b>Ачивка: ${a.name}</b><small>${a.desc}</small></span>`;
  el.classList.remove('hidden');
  sfx('win');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.add('hidden'), 3500);
}

function showAchievements() {
  const rows = ACHS.map(a => {
    const got = hasAch(a);
    const prog = a.goal ? Math.min(a.goal, a.count(save)) : null;
    return `<div class="ach ${got ? '' : 'locked'}">
      <span class="art">${a.art()}</span>
      <span><b>${a.name}</b><small>${got ? a.desc : (a.goal ? a.desc.replace('Использовано', 'Использовать') : a.hint ? a.hint(save) : a.desc)}</small>
      ${!got && a.steps ? `<span class="steps">${a.steps().map(([n, ok]) => `<i class="${ok ? 'on' : ''}">${ok ? '✓ ' : ''}${n}</i>`).join('')}</span>` : ''}
      ${!got && a.goal ? `<div class="prog"><i style="width:${prog / a.goal * 100}%"></i></div><small>${prog} из ${a.goal}</small>` : ''}</span>
    </div>`;
  }).join('');
  show(`
    <h2>Ачивки</h2>
    <div class="muted">Игра ${meta.current}</div>
    <div class="achs">${rows}</div>
    <button class="btn" id="bBack">Назад</button>
  `, () => on('#bBack', showHelpMenu));
}

function showHelpMenu() {
  show(`
    <h2>Помощь</h2>
    <button class="btn" id="bHelp">Как играть</button>
    <button class="btn" id="bTut">Обучение</button>
    <button class="btn" id="bAch">Ачивки · ${ACHS.filter(hasAch).length} из ${ACHS.length}</button>
    <button class="btn small" id="bBack">Назад</button>
  `, () => {
    on('#bAch', showAchievements);
    on('#bHelp', showHelp);
    on('#bTut', startTutorial);
    on('#bBack', showMenu);
  });
}

// Экран перед миссией: пустой стакан и большая кнопка «Старт».
function showReady() {
  hide();
  resetHud();
  actField();
  document.body.classList.add('ready');
  const target = missionTarget();
  $('#lines').textContent = `0/${target}`;
  const nt = newThreatFor(save.mission, act());
  const threats = availableFor(save.mission, act()).map(k => CAT_INFO[k].name.toLowerCase()).join(', ');
  const el = $('#ready');
  el.innerHTML = `
    <div class="ready-card">
      <b>Миссия ${save.mission + 1}</b> · ${DIFF[save.diff].name} · цель: ${target} линий
      <small>${nt ? `Новая угроза: ${CAT_INFO[nt].name.toLowerCase()}. ` : ''}Угрозы: ${threats}.</small>
      ${save.damaged && MODS().find(m => m.id === save.damaged) ? `<small class="dmg">Не работает после ${isArk() ? 'пробоины' : 'обрушения'}: «${MODS().find(m => m.id === save.damaged).name}». Починится после этой миссии.</small>` : ''}
    </div>
    <button class="btn big start" id="bStart">Старт</button>
    <button class="btn small" id="bReadyBack">Назад в меню</button>`;
  el.classList.remove('hidden');
  renderStock();
  el.querySelector('#bStart').addEventListener('click', () => { sfx('click'); startMission(); });
  el.querySelector('#bReadyBack').addEventListener('click', () => { sfx('click'); showMenu(); });
}

function slotSummary(s) {
  const pct = Math.round(M.readiness(s) * 100);
  const date = s.updated ? new Date(s.updated).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) : '';
  return `${(s.act || 1) >= 2 ? 'Ковчег' : 'Бункер'} · миссия ${s.mission + 1} · готовность ${pct}% · ресурсы ${s.res}${date ? ' · ' + date : ''}`;
}

function showSlots() {
  const cards = Array.from({ length: M.SLOTS }, (_, i) => {
    const n = i + 1, s = M.loadSlot(n), cur = n === meta.current;
    return `<div class="slot ${cur ? 'cur' : ''}">
      <div class="sl-head"><b>Игра ${n}</b>${cur ? '<span class="tag">сейчас</span>' : ''}</div>
      <div class="sl-info">${s ? slotSummary(s) : 'Пусто'}</div>
      <div class="row">
        ${s && !cur ? `<button class="btn small" data-play="${n}">Продолжить</button>` : ''}
        <button class="btn small ${s ? 'danger' : ''}" data-new="${n}">${s ? 'Начать заново' : 'Новая игра'}</button>
      </div>
    </div>`;
  }).join('');
  show(`
    <h2>Игры</h2>
    <div class="slots">${cards}</div>
    <button class="btn" id="bBack">Назад</button>
  `, () => {
    on('#bBack', showMenu);
    overlay.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => switchSlot(+b.dataset.play)));
    overlay.querySelectorAll('[data-new]').forEach(b => b.addEventListener('click', () => {
      const n = +b.dataset.new, s = M.loadSlot(n);
      if (!s) return newGame(n);
      show(`
        <h2>Начать заново?</h2>
        <p>Прогресс в слоте <b>«Игра ${n}»</b> будет обнулён:<br>${slotSummary(s)}.</p>
        <p class="muted">Отменить это будет нельзя.</p>
        <button class="btn danger" id="bYes">Да, обнулить и начать</button>
        <button class="btn" id="bNo">Отмена</button>
      `, () => {
        on('#bYes', () => newGame(n));
        on('#bNo', showSlots);
      });
    }));
  });
}

function switchSlot(n) {
  meta.current = n;
  persistMeta();
  save = M.loadSlot(n) || M.defaults();
  showMenu();
}

function newGame(n) {
  M.clearSlot(n);
  meta.current = n;
  persistMeta();
  save = M.defaults();
  persist(); // слот сразу занят, даже если игрок ещё не сыграл
  showMenu();
}

function showHelp() {
  show(`
    <h2>Как играть</h2>
    <ul class="help">
      <li><b>Тап по стакану</b> или <b>⟳</b> — повернуть фигуру.</li>
      <li><b>Тянуть пальцем</b> влево-вправо — двигать.</li>
      <li><b>Тянуть вниз</b> или держать <b>▼</b> — ускорить, <b>резкий свайп вниз</b> — сбросить.</li>
      <li>Перед катаклизмом мигает рамка и звучит сирена — у тебя есть пара секунд подготовиться.</li>
      <li>Во время катаклизма и сразу после него линии дают <b>×2 очков</b>.</li>
      <li>Во время <b>гравитационной аномалии</b> фигура может перестроиться на лету. Пока она дрожит, она не падает и не прилипает, а кнопки вниз не работают.</li>
      <li><b>Проигрыш</b> на «Нормально» выводит из строя одну защиту на следующую миссию, на «Сложно» ещё и забирает 10% ресурсов на ремонт. Капсула времени отменяет проигрыш вместе с последствиями. Третий проигрыш подряд — без последствий.</li>
      <li><b>Жидкий азот</b> (снежинка вверху, клавиша N): 30 секунд фигуры падают в 1,6 раза медленнее. На сдвиги вбок и метеориты не действует. Азот выпадает на колесе фортуны, его дают за рекламу и продают в магазине.</li>
      <li><b>Глубинная мина</b> (ковчег, тот же запас, что и динамит): всплывает снизу сквозь кучу — под первый навес или на её поверхность, туда, где взрыв снесёт больше. Придави её фигурой — рванёт сразу, вместе с фигурой; не придавил — через 8 секунд рванёт сама.</li>
      <li><b>Торпеды</b> (ковчег, клавиша F): кнопка включает залп из ${TORP_SHOTS} торпед, потом она же — «Пли!», когда падает пентамино. От фигуры остаётся кусок из 2–4 клеток, а иногда она разлетается в щепки.</li>
      <li><b>Динамит</b> (красная шашка вверху, клавиша T): падает на самую высокую кучу и через 5 секунд взрывает всё в радиусе двух клеток, а иногда и трёх — как повезёт. Очков за взорванное нет, зато линии, сложившиеся после обвала, засчитываются. На поле — одна шашка за раз, в рытье не работает.</li>
      <li><b>Тревога</b> растёт, пока ты не собираешь линии. Чем она выше, тем чаще катаклизмы и быстрее падают фигуры, а за отметкой 70% катаклизмы ещё и сильнее. Линия снимает тревогу, но линия под ×2 — вдвое слабее.</li>
      <li>Собери нужное число линий, получи ресурсы и строй защиту: она ослабляет катаклизмы.</li>
    </ul>
    <p class="muted">Клавиатура: ← → двигать, ↑ повернуть, ↓ ускорить, пробел — сбросить, P — пауза.</p>
    <button class="btn" id="bBack">Понятно</button>
  `, () => on('#bBack', showMenu));
}

function showBunker() {
  const pct = Math.round(M.readiness(save) * 100);
  // Защита — только от угроз, которые игрок уже видел: из пройденных миссий или встреченных в бою.
  const known = [...(save.mission > 0 ? availableFor(save.mission - 1, act()) : []), ...(save.met || [])];
  const isKnown = m => m.threats.some(t => known.includes(t));
  const rows = [...MODS()].sort((a, b) => isKnown(b) - isKnown(a)).map(m => {
    if (!m.threats.some(t => known.includes(t))) {
      return `<div class="mod locked"><span class="mi">${ICONS.help}</span><span class="md"><b>???</b><small>Откроется, когда столкнёмся с новой угрозой</small></span></div>`;
    }
    const lvl = save.modules[m.id];
    const max = lvl >= M.MAX_LVL;
    const cost = max ? 0 : COSTS_()[lvl];
    const pips = Array.from({ length: M.MAX_LVL }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
    return `<div class="mod">
      <span class="mi">${ICONS[m.icon]}</span>
      <span class="md"><b>${m.name}</b><small>${m.desc}</small>${save.damaged === m.id ? `<small class="dmg">${isArk() ? 'Пробоина' : 'Обрушение'}: не работает следующую миссию</small>` : ''}<span class="pips">${pips}</span></span>
      ${max ? `<span class="maxed">Готово</span>` : `<button class="btn small build" data-id="${m.id}" ${save.res < cost ? 'disabled' : ''}>${cost}</button>`}
    </div>`;
  }).join('');
  show(`
    <h2>${isArk() ? 'Ковчег' : 'Бункер'}</h2>
    <div class="res"><span>Ресурсы</span><b>${save.res}</b></div>
    <div class="ready"><span>Готовность: ${pct}%</span><div class="bar"><i style="width:${pct}%"></i></div></div>
    <div class="mods">${rows}</div>
    <p class="muted">Защита ослабляет угрозы, но не отменяет их полностью.</p>
    <button class="btn" id="bBack">Назад</button>
  `, () => {
    on('#bBack', showMenu);
    overlay.querySelectorAll('.build').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.id, lvl = save.modules[id] || 0, cost = COSTS_()[lvl];
      if (lvl >= M.MAX_LVL || save.res < cost) return;
      save.res -= cost;
      save.modules[id] = lvl + 1;
      persist();
      sfx('build');
      showBunker();
      checkAch();
    }));
  });
}

// Переход в акт II. Бункер остаётся: в его шахте можно копать дальше.
function showArkIntro() {
  show(`
    <div class="coach-ic">${ICONS.ark}</div>
    <h2>Акт II · Ковчег</h2>
    <p>Бункер выстоял. Но ледники тают, и мега-цунами смывает материки. Строим ковчег!</p>
    <ul class="help">
      <li>Стакан шире — 14 клеток, и в игру входят фигуры из пяти клеток.</li>
      <li>Угрозы все новые: коралловый риф, ураган, оледенение, мегалодон и цунами.</li>
      <li>Ресурсы, азот, капсулы, динамит и ачивки плывут с тобой. Бункер остаётся на берегу — в его шахте можно копать дальше.</li>
    </ul>
    <button class="btn big" id="bSail">Поднять паруса!</button>
    <button class="btn small" id="bLater">Позже</button>
  `, () => {
    on('#bSail', () => { M.startArk(save); persist(); sfx('build'); showMenu(); });
    on('#bLater', showMenu);
  });
}

function showWelcome() {
  game = null;
  show(`
    <h1 class="title">APOCALYPTIC<br><span>BLOCKS</span></h1>
    ${dogSVG(false)}
    <p>Конец света по расписанию. Укладывай блоки, переживай катаклизмы и строй бункер.</p>
    <button class="btn big" id="bTutStart">Пройти обучение</button>
    <div class="muted">1–2 минуты. Потом его можно повторить из меню.</div>
    <button class="btn small" id="bSkip">Пропустить</button>
  `, () => {
    on('#bTutStart', () => { meta.tutorialSeen = true; persistMeta(); startTutorial(); });
    on('#bSkip', () => { meta.tutorialSeen = true; persistMeta(); showMenu(); });
  });
}

function startTutorial() {
  initAudio();
  resumeAudio();
  hide();
  resetHud();
  document.body.classList.add('tutorial');
  setMusicMode('game');
  game = new Game({ mission: 0, modules: {}, sfx: gameSfx, tutorial: true, onEnd: r => setTimeout(() => showResult(r), 900) });
  if (DEBUG) window.__game = game;
}

function startMission() {
  initAudio();
  resumeAudio();
  hide();
  resetHud();
  actField();
  setMusicMode('game');
  document.body.classList.add('playing');
  renderStock();
  game = new Game({ act: act(), mission: save.mission, modules: { ...save.modules, ...(save.damaged ? { [save.damaged]: 0 } : {}) }, diff: save.diff, sfx: gameSfx, onEnd: r => setTimeout(() => showResult(r), 700), onEvent: gameEvent });
  if (DEBUG) window.__game = game;
  coach('controls');
  if (isArk()) coach('ark');
}

// ---------- Адаптивное обучение: подсказка в момент, когда что-то случилось впервые ----------
const COACH = {
  controls: { title: 'Управление', text: '◀ ▶ — двигать, ⟳ или тап по стакану — повернуть, ▼ — ускорить, ⤓ или резкий свайп вниз — сбросить. Собери нужное число линий.' },
  quake: { icon: 'quake', title: 'Землетрясение', text: 'Пара рядов сдвинется вбок, а всё, что повиснет без опоры, осыплется вниз. Не оставляй нависающих кусков. Защита — «Стабилизаторы».' },
  radiation: { icon: 'radiation', title: 'Радиация', text: 'Выжжет несколько клеток внизу, иногда — в падающей фигуре. Дыры удобно затыкать мелкими фигурами. Защита — «Свинцовая обшивка».' },
  meteors: { icon: 'meteor', title: 'Метеоритный дождь', text: 'Метеориты упадут в подсвеченные колонки и рассыплются. Подставь под них фигуру — сгорят, а тебе бонус. Защита — «Противометеорная сетка».' },
  magma: { icon: 'magma', title: 'Магма', text: 'Затопит нижние ряды — играть придётся вслепую, — а потом сожжёт их без очков. Защита — «Дренаж и затворы».' },
  garbage: { icon: 'garbage', title: 'Выброс снизу', text: 'Снизу поднимутся мусорные ряды с одной дыркой — её и нужно заткнуть. Защита — «Дренаж и затворы».' },
  anomaly: { icon: 'anomaly', title: 'Гравитационная аномалия', text: 'Фигуры вылетают как попало и иногда перестраиваются на лету. Пока фигура дрожит, она не падает и не прилипает. Защита — «Гравитационный якорь».' },
  x2: { title: 'Очки ×2', text: 'Катаклизм позади! Ещё 4 секунды линии дают двойные очки — самое время собрать пару.' },
  dig: { title: 'Бесконечное рытьё', text: 'Целей нет — копаем, пока не засыплет. Каждая линия — шаг вглубь: бур проходит 0,4–1 м за ряд, и чем больше угроз ты уже встретил в акте, тем он мощнее. Каждые 10 рядов угрозы злее. Работают все угрозы, которые ты уже встретил в акте, стакан выше на два ряда. Рекорд — за одно погружение, а вся выкопанная глубина копится в шахту бункера. Капсулы времени тут не помогут, а вот азот — ещё как, но капсулы подряд слабеют: 30, 25, 20… секунд. Пока азот не действует, каждые 5 рядов возвращают ему силу.' },
  ark: { icon: 'ark', title: 'Ковчег', text: 'Стакан шире — 14 клеток, и на борт пошли фигуры из пяти клеток. Линии длиннее, зато крупные фигуры закрывают их быстрее. Скорость сразу выше, чем в бункере.' },
  flood: { icon: 'flood', title: 'Коралловый риф', text: 'Мутная вода поднимется снизу: под ней стакана не видно, только твоя фигура. Потом ряды под водой окаменеют кораллом и уйдут на дно — без очков. Защита — «Трюмные помпы».' },
  storm: { icon: 'storm', title: 'Ураган', text: 'Порывы ветра будут сносить падающую фигуру на клетку вбок, а к концу урагана ветер может развернуться. Подправляй фигуру до самого приземления. Защита — «Тяжёлый киль».' },
  shark: { icon: 'shark', title: 'Мегалодон', text: 'Вокруг ковчега кружит плавник. Потом из темноты вынырнет пасть: падающая фигура замрёт, и её проглотят. Стакан цел, но фигуры — минус, а крупные она любит больше. Защита — «Гарпунная пушка».' },
  ice: { icon: 'ice', title: 'Оледенение', text: 'Верхние клетки куч замёрзнут. Ряд со льдом не сгорит, даже если собран, — он дождётся оттепели и сгорит сам. Защита — «Котельная».' },
  tsunami: { icon: 'tsunami', title: 'Цунами', text: 'Волна перевернёт ковчег вверх дном: верх станет низом, и всё осыплется заново. Ровный стакан переживает переворот лучше дырявого. Защита — «Балластные цистерны»: с ними ковчег чаще только кренится.' },
  boost: { title: 'Тревога', text: 'Ты давно не собирал линий — тревога перевалила за отметку. Катаклизмы стали чаще и злее, фигуры быстрее. Любая линия её снижает.' },
};

function coach(key) {
  if (game && (game.demoWait || game.dynDemo)) return; // не перебиваем показ расходника
  if (isArk() && COACH[key + '_ark']) key += '_ark'; // в ковчеге у общих угроз свои защиты
  if (!meta.adaptiveTut || !game || game.isTutorial || save.seen.includes(key)) return;
  save.seen.push(key);
  persist();
  game.pause();
  const c = COACH[key];
  show(`
    ${c.icon ? `<div class="coach-ic">${ICONS[c.icon]}</div>` : ''}
    <h2>${c.title}</h2>
    <p>${c.text}</p>
    <button class="btn big" id="bGotIt">Понятно</button>
    <div class="muted">Подсказки отключаются в настройках.</div>
  `, () => on('#bGotIt', () => { hide(); game.resume(); }));
}

function gameEvent(type, id) {
  if (type === 'warn' && !game.isTutorial && !save.met.includes(id)) { save.met.push(id); persist(); }
  if (type === 'warn') coach(id);
  if (type === 'catEnd') setTimeout(() => { if (game && game.state === 'play') coach('x2'); }, 50);
}

function showResult(r) {
  if (r.endless) return showDigResult(r);
  if (r.tutorial) {
    const first = !save.tutorialRewarded;
    show(`
      <h2>Обучение пройдено!</h2>
      ${dogSVG(true)}
      <p>Дальше всё по-настоящему: фигуры от 2 до 4 клеток, катаклизмы приходят сами, а тревога растёт, пока ты не собираешь линии.</p>
      ${first ? '<div class="res"><span>Ресурсы на стройку бункера</span><b>+150</b></div>' : '<div class="muted">Ресурсы за обучение выдаются один раз — их ты уже получил.</div>'}
      <button class="btn big" id="bGo">В бункер</button>
    `, () => on('#bGo', () => {
      if (first) { save.res += 150; save.tutorialRewarded = true; persist(); }
      showMenu();
    }));
    return;
  }
  const reward = Math.floor(r.raw / 10);
  const dname = `${DIFF[r.diff].name}, очки ×${DIFF[r.diff].score}`;
  if (r.score > save.best) { save.best = r.score; persist(); }
  if (r.win) {
    show(`
      <h2>Миссия выполнена!</h2>
      <div class="score-big">${r.score}</div>
      <div class="muted">очков · линий: ${r.lines} · ${dname}</div>
      <div class="row eq">
        <button class="btn" id="bTake">Забрать<br><b>+${reward}</b></button>
        <button class="btn ad" id="bX2">Реклама ×2<br><b>+${reward * 2}</b></button>
      </div>
    `, () => {
      const take = amount => {
        save.res += amount;
        save.mission++;
        if (r.diff !== 'hard') save.hardOnly = false;
        if (!save.diffsUsed.includes(r.diff)) save.diffsUsed.push(r.diff);
        save.damaged = null; // поломка была на одну миссию
        save.lossStreak = 0;
        persist();
        afterMission(() => { showMenu(); checkAch(); });
      };
      on('#bTake', () => take(reward));
      on('#bX2', () => showAd(() => take(reward * 2)));
    });
  } else {
    const half = Math.floor(reward / 2);
    save.pure = false; // проигрыш закрывает «Over the top!», даже если потом спасла капсула
    persist();
    const pen = planLossPenalty(r.diff);
    // Капсула времени: при первом проигрыше — одна в подарок, и кнопка мигает, как у других расходников.
    const capGift = !save.capGift && !game.capsuleUsed;
    // На «Легко» лимита нет: это режим, который можно просто пройти и посмотреть, что дальше.
    const easyCaps = r.diff === 'easy';
    if (capGift) { save.capGift = true; save.capsules++; persist(); }
    show(`
      <h2>${isArk() ? 'Ковчег черпнул бортом!' : 'Бункер завален!'}</h2>
      <div class="score-big">${r.score}</div>
      <div class="muted">очков · линий: ${r.lines} из ${game.target} · ${dname}</div>
      ${capGift ? `<div class="notice gift"><span class="ni">${ICONS.capsule}</span><span><b>Не беда — держи капсулу времени!</b><br>Она отмотает время: стакан опустеет, а очки и линии останутся. Жми на мигающую кнопку.</span></div>` : ''}
      ${!easyCaps && game.capsuleUses >= CAPSULES_PER_MISSION ? `<div class="muted">В этой миссии время уже отматывали ${CAPSULES_PER_MISSION} раза — больше нельзя.</div>`
        : save.capsules > 0 ? `<button class="btn cap ${capGift ? 'intro' : ''}" id="bCapItem">Капсула времени · у тебя ${save.capsules}<br><small>${game.capsuleUses && !easyCaps ? 'последний шанс в этой миссии' : 'пустой стакан, очки сохраняются'}</small></button>`
        : game.capsuleUses === 0 || easyCaps ? `<button class="btn ad" id="bCapsule">Капсула времени за рекламу<br><small>пустой стакан, очки сохраняются</small></button>`
        : `<button class="btn cap" id="bCapBuy">Купить капсулы ×${CAPSULE_PACK} и отмотать<br><small>последний шанс в этой миссии · ещё ${CAPSULE_PACK - 1} останутся в запасе</small></button>`}
      ${(game.capsuleUses === 0 || easyCaps) && save.capsules > 0 ? `<button class="btn ad" id="bCapsule">Капсула времени за рекламу<br><small>свои капсулы останутся в запасе</small></button>` : ''}
      <button class="btn" id="bHalf">Забрать половину: +${half}</button>
      ${penaltyText(pen)}
    `, () => {
      const rewind = () => { hide(); game.useCapsule(); save.capsulesUsed = (save.capsulesUsed || 0) + 1; persist(); checkAch(); };
      on('#bCapItem', () => { save.capsules--; rewind(); });
      on('#bCapsule', () => showAd(rewind));
      on('#bCapBuy', () => showAd(() => { meta.purchaseDay = todayStr(); persistMeta(); save.capsules += CAPSULE_PACK - 1; rewind(); }, 'Покупка', 'Здесь будет оплата через магазин приложений'));
      on('#bHalf', () => { save.res += half; save.damaged = null; applyLossPenalty(pen); afterMission(showMenu, true); });
    });
  }
}

// Заглушка рекламы: здесь потом будет вызов рекламного SDK.
// ---------- Принудительная реклама между миссиями ----------
// Подошёл ли по расписанию очередной показ.
function forcedAdDue() {
  const F = FORCED_AD;
  return meta.playedCount > F.graceMissions          // первые миссии после установки — без неё (счётчик общий на все слоты)
    && meta.sinceForced >= F.everyMissions
    && Date.now() - meta.lastForced >= F.minGapMin * 60e3
    && Date.now() - meta.lastRewarded >= F.minGapMin * 60e3; // сразу после добровольного ролика — никогда
}

// Есть ли сейчас право не смотреть.
function forcedAdExempt() {
  return meta.noAds                         // купил «без рекламы» — навсегда
    || meta.purchaseDay === todayStr()       // любая другая покупка — до конца суток
    || meta.adFreeDay === todayStr()         // колесо прокручено до конца
    || meta.amnestyUntil > Date.now();       // сделка «два ролика»
}

// Вызывается, когда игрок закрыл экран результата миссии.
// lost: после проигрыша не показываем ролик — даём стикер от таксы, а показ записываем в долг.
// Долг отдаётся по одному ролику после следующих успешных миссий (но не чаще minGapMin).
function afterMission(next, lost = false) {
  meta.playedCount++;
  meta.sinceForced++;
  if (forcedAdExempt()) { meta.adDebt = 0; persistMeta(); return next(); } // купил, колесо, сделка — долг прощён
  const due = forcedAdDue();
  const payDebt = !lost && meta.adDebt > 0 && Date.now() - Math.max(meta.lastForced, meta.lastRewarded) >= FORCED_AD.minGapMin * 60e3;
  if (!due && !payDebt) { persistMeta(); return next(); }
  meta.sinceForced = 0; // и долг, и плановый показ — дальше расписание считается от этого момента
  if (lost) { // подошёл показ, но человек только что проиграл
    meta.adDebt = Math.min(FORCED_AD.maxDebt, meta.adDebt + 1);
    persistMeta();
    return showCheer(next);
  }
  if (!due) meta.adDebt--;
  meta.lastForced = Date.now();
  if (meta.adCredits > 0) { // каждый добровольный ролик гасит один принудительный показ (или долг)
    meta.adCredits--;
    persistMeta();
    return next();
  }
  persistMeta();
  showAd(() => {
    // Сразу после надоевшей рекламы — честная сделка.
    show(`
      <h2>Надоела реклама?</h2>
      <p>Посмотри два ролика подряд сейчас — и ${FORCED_AD.amnestyHours} часа никакой рекламы между миссиями. Отсчёт идёт сразу, даже если выйдешь из игры.</p>
      <button class="btn ad" id="bDeal">Два ролика — и ${FORCED_AD.amnestyHours} часа тишины</button>
      <button class="btn small" id="bNoDeal">Нет, спасибо</button>
      <div class="muted">Каждый ролик за награду (×2, колесо, азот) тоже отменяет один такой показ.</div>
    `, () => {
      on('#bNoDeal', next);
      on('#bDeal', () => showAd(() => showAd(() => { meta.amnestyUntil = Date.now() + FORCED_AD.amnestyHours * 3600e3; persistMeta(); next(); }, 'Реклама', 'Ролик 2 из 2', false), 'Реклама', 'Ролик 1 из 2', false));
    });
  }, 'Реклама между миссиями', 'Здесь будет обязательный ролик');
}

const CHEERS = [
  'Не отступать и не сдаваться!',
  'Таксы не сдаются. Отряхнись — и снова в бой!',
  'Конец света подождёт. Ещё разок!',
  'Упал — встал. Бункер сам себя не построит.',
  'Кто падает, тот и поднимается. Гав!',
];
function amnestyLeft() {
  const m = Math.ceil((meta.amnestyUntil - Date.now()) / 60e3);
  return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${m} мин`;
}
function showCheer(next) {
  show(`
    ${dogSVG(true)}
    <div class="cheer">${CHEERS[Math.floor(Math.random() * CHEERS.length)]}</div>
    <button class="btn big" id="bCheer">Ещё разок!</button>
  `, () => on('#bCheer', next));
}

// credit: добровольный ролик за награду гасит один будущий принудительный показ (у роликов сделки — нет, за них часы тишины).
function showAd(done, title = 'Реклама', text = 'Здесь будет ролик рекламной сети', credit = true) {
  if (title === 'Реклама') { meta.lastRewarded = Date.now(); if (credit) { if (meta.adDebt > 0) meta.adDebt--; else meta.adCredits++; } persistMeta(); } // сначала гасим долг
  const el = $('#ad');
  el.classList.remove('hidden');
  let n = 3;
  const tick = () => {
    el.innerHTML = `<div class="adbox"><b>${title}</b><span>${text} (заглушка)</span><span class="cd">${n}</span></div>`;
    if (n-- <= 0) { el.classList.add('hidden'); done(); return; }
    setTimeout(tick, 1000);
  };
  tick();
}

function togglePause() {
  if (!game || game.demoWait) return; // во время показа расходника пауза не нужна — игра и так стоит
  if (game.state === 'paused') { hide(); game.resume(); return; }
  if (game.state !== 'play' && game.state !== 'clearing') return;
  game.pause();
  show(`
    <h2>Пауза</h2>
    <button class="btn big" id="bResume">Продолжить</button>
    <button class="btn small" id="bQuit">Выйти в меню (без награды)</button>
  `, () => {
    on('#bResume', () => { hide(); game.resume(); });
    on('#bQuit', () => {
      if (!game.isTutorial) { // выход из миссии = проигрыш, с теми же последствиями
        save.pure = false;
        save.damaged = null;
        applyLossPenalty(planLossPenalty(game.diff));
      }
      showMenu();
    });
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game && (game.state === 'play' || game.state === 'clearing')) togglePause();
});

// Отладочная панель: ?debug в адресе.
if (DEBUG) {
  // Отладочная панель: свёрнута в кнопку 🛠 в левом нижнем углу, чтобы не мешать игре.
  const tog = document.createElement('button');
  tog.id = 'dbgToggle';
  tog.textContent = '🛠';
  document.body.appendChild(tog);
  const p = document.createElement('div');
  p.id = 'debug';
  p.className = 'hidden';
  document.body.appendChild(p);
  const full = list => Object.fromEntries(list.map(m => [m.id, M.MAX_LVL]));
  const leaveGame = () => { if (game) { game.state = 'over'; game = null; } hide(); };
  const B = (k, t) => `<button data-k="${k}">${t}</button>`;
  const render = () => {
    const threats = game ? Object.keys(CAT_INFO).filter(k => availableFor(99, game.endless ? 1 : game.act).includes(k)) : [];
    p.innerHTML = `
      <div class="dbg-head"><b>Отладка</b> · ${isArk() ? 'Акт II' : 'Акт I'}, миссия ${save.mission + 1}, ресурсы ${save.res}</div>
      <div class="dbg-sec"><i>Акты</i>${B('a1new', 'Акт I с нуля')}${B('a1done', 'Акт I: бункер готов')}${B('a2new', 'Акт II с нуля')}${B('a2done', 'Акт II: ковчег готов')}</div>
      <div class="dbg-sec"><i>Миссия</i>${B('m-5', '−5')}${B('m-1', '−1')}${B('m+1', '+1')}${B('m+5', '+5')}${B('m15', '№16')}${B('m20', '№21')}</div>
      <div class="dbg-sec"><i>Запасы</i>${B('res', '+1000 рес.')}${B('nit', '+5 азота')}${B('cap', '+5 капсул')}${B('dyn', '+5 динамита')}${B('torp', '+5 торпед')}</div>
      <div class="dbg-sec"><i>Знакомства</i>${B('intro', 'Сбросить знакомства и подсказки')}${B('ad', 'Принуд. реклама')}</div>
      ${game ? `<div class="dbg-sec"><i>В игре</i>${B('win', 'Почти победа')}${B('fill', 'Забить стакан наполовину')}${threats.map(k => B('cat:' + k, CAT_INFO[k].name)).join('')}</div>` : ''}`;
  };
  tog.addEventListener('click', () => { render(); p.classList.toggle('hidden'); });
  p.addEventListener('click', e => {
    const k = e.target.dataset.k;
    if (!k) return;
    const toMenu = () => { leaveGame(); persist(); showMenu(); p.classList.add('hidden'); };
    if (k === 'a1new') { Object.assign(save, { act: 1, bunker: null, mission: 0, modules: Object.fromEntries(M.MODULES.map(m => [m.id, 0])), met: [], damaged: null }); return toMenu(); }
    if (k === 'a1done') { Object.assign(save, { act: 1, bunker: null, mission: 30, modules: full(M.MODULES), met: [...UNLOCK], damaged: null }); return toMenu(); }
    if (k === 'a2new' || k === 'a2done') {
      if (isArk()) Object.assign(save, { act: 1, mission: 30, modules: full(M.MODULES), met: [...UNLOCK] });
      else Object.assign(save, { mission: Math.max(save.mission, 30), modules: full(M.MODULES), met: [...UNLOCK] });
      M.startArk(save);
      if (k === 'a2done') Object.assign(save, { mission: 25, modules: full(M.ARK_MODULES), met: availableFor(99, 2) });
      return toMenu();
    }
    if (k[0] === 'm') { save.mission = k === 'm15' ? 15 : k === 'm20' ? 20 : Math.max(0, save.mission + +k.slice(1)); return toMenu(); }
    if (k === 'res') { save.res += 1000; return toMenu(); }
    if (k === 'nit') { save.nitro += 5; persist(); render(); return; }
    if (k === 'cap') { save.capsules += 5; persist(); render(); return; }
    if (k === 'dyn') { save.dynamite += 5; save.dynGift = true; persist(); render(); return; }
    if (k === 'torp') { save.torpedoes += 5; persist(); render(); return; }
    if (k === 'intro') { Object.assign(save, { seen: [], dynGift: false, nitroIntro: false, capGift: false, torpGift: false }); persist(); render(); return; }
    if (k === 'ad') { Object.assign(meta, { playedCount: 99, sinceForced: 99, lastForced: 0, adCredits: 0, adDebt: 0, amnestyUntil: 0, adFreeDay: '', purchaseDay: '', noAds: false }); persistMeta(); p.classList.add('hidden'); leaveGame(); afterMission(showMenu); return; }
    if (!game) return;
    if (k === 'win') { game.lines = game.target - 1; return; }
    if (k === 'fill') { const H = game.grid.length; for (let y = H - Math.floor(DIM.H / 2); y < H; y++) for (let x = 0; x < DIM.W; x++) game.grid[y][x] = (x + y) % 9 ? 1 + ((x + y) % 7) : 0; return; }
    if (k.startsWith('cat:')) { p.classList.add('hidden'); game.cat.force(k.slice(4)); }
  });
  window.__save = () => save;
  window.__meta = () => meta;
}

// Тестовая сборка «Акт II с начала»: пустой слот сразу получает достроенный бункер и стоит в начале ковчега.
if (window.__START_ACT2 && (save.act || 1) === 1 && save.mission === 0 && M.readiness(save) === 0) {
  Object.assign(save, { mission: 30, modules: Object.fromEntries(M.MODULES.map(m => [m.id, M.MAX_LVL])), met: [...UNLOCK], tutorialRewarded: true, dynGift: true, nitroIntro: true, capGift: true });
  M.startArk(save);
  persist();
  meta.tutorialSeen = true; // обучение акта I тут ни к чему
  persistMeta();
}

showMenu();
