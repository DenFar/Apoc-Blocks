// Экраны, мета-цикл и игровой цикл.
import { Game } from './game.js';
import { Renderer } from './render.js';
import { initAudio, resumeAudio, setAudioSettings, setMusicMode, setMusicIntensity, sfx } from './audio.js';
import { bindInput } from './input.js';
import * as M from './meta.js';
import { CAT_INFO, availableFor, newThreatFor } from './cataclysms.js';
import { ICONS, dogSVG, dogSuitSVG, dogFrozenSVG, dogPortalSVG, dogStairsSVG } from './icons.js';
import { DIFF, NITRO_DAILY, NITRO_AD, NITRO_AD_PER_DAY, NITRO_PACK, LOSS_RES_SHARE, LOSS_GRACE_STREAK } from './config.js';

const $ = s => document.querySelector(s);
const DEBUG = new URLSearchParams(location.search).has('debug');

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
  intercept: [20, 30, 20], warp: 30, over: [100, 60, 250], win: [40, 40, 40, 40, 80],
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
  if (!game.useNitro()) return;
  save.nitro--;
  save.nitroUsed = (save.nitroUsed || 0) + 1;
  persist();
  checkAch();
}
$('#nitroBtn').addEventListener('pointerdown', e => { e.preventDefault(); useNitro(); });
window.addEventListener('keydown', e => { if (e.code === 'KeyN') useNitro(); });

function nitroHud() {
  const g = game, on = g && !g.isTutorial;
  $('#nitroBtn').classList.toggle('hidden', !on);
  if (!on) return;
  $('#nitroCount').textContent = save.nitro;
  $('#nitroTime').textContent = g.nitro > 0 ? Math.ceil(g.nitro) + 'с' : '';
  $('#nitroBtn').classList.toggle('active', g.nitro > 0);
  $('#nitroBtn').disabled = save.nitro <= 0;
}

// Ежедневные бесплатные капсулы (по локальной дате).
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function dailyNitro() {
  const t = todayStr();
  if (save.nitroDay === t) return false;
  save.nitroDay = t;
  save.nitroAds = 0;
  save.nitro += NITRO_DAILY;
  persist();
  return true;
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
    nitroHud();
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
  $('#lines').textContent = `${g.lines}/${g.target}`;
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
function persistMeta() { M.saveMeta(meta); }

function resetHud() {
  game = null;
  document.body.classList.remove('tutorial', 'morphing', 'ready');
  tip();
  lastHud = '';
  $('#banner').classList.add('hidden');
  $('#score').textContent = '0';
  $('#lines').textContent = '—';
  $('#mult').classList.add('hidden');
  $('#ready').classList.add('hidden');
  $('#nitroBtn').classList.add('hidden');
  alarm(0, false);
  setMusicMode('menu');
  setMusicIntensity(0);
}

function showMenu() {
  if (!meta.tutorialSeen) return showWelcome();
  resetHud();
  const gift = dailyNitro();
  const ready = M.readiness(save), pct = Math.round(ready * 100);
  const nt = newThreatFor(save.mission);
  let notice;
  if (save.mission === 0) notice = `<div class="notice">Угрозы: ${availableFor(0).map(k => CAT_INFO[k].name.toLowerCase()).join(' и ')}. Перед каждой будет предупреждение.</div>`;
  else if (nt) notice = `<div class="notice new"><span class="ni">${ICONS[CAT_INFO[nt].icon]}</span><span><b>Новая угроза: ${CAT_INFO[nt].name}</b><br>${CAT_INFO[nt].hint}</span></div>`;
  else notice = '';
  const done = ready >= 1;
  show(`
    <div class="menu-head">
      <h1 class="title">APOCALYPTIC<br><span>BLOCKS</span></h1>
      <button class="round-btn left" id="bSettings" aria-label="Настройки">${ICONS.gear}</button>
      <button class="round-btn right" id="bHelpMenu" aria-label="Помощь">${ICONS.help}</button>
    </div>
    <div class="act">Акт I · Бункер · Игра ${meta.current}</div>
    ${dogSVG(done && save.pure)}
    ${done ? `<div class="notice done"><b>Бункер достроен!</b><br>Сейсмологи сообщают о мега-цунами… Акт II «Ковчег» — скоро.</div>` : ''}
    <div class="res"><span>Ресурсы</span><b>${save.res}</b></div>
    <div class="ready"><span>Готовность бункера: ${pct}%</span><div class="bar"><i style="width:${pct}%"></i></div></div>
    ${notice}
    <div class="diff">${Object.entries(DIFF).map(([k, d]) => `<button class="btn small ${save.diff === k ? 'on' : ''}" data-diff="${k}">${d.name}<small>очки ×${d.score}</small></button>`).join('')}</div>
    ${save.diff === 'hard' && save.hardOnly && !done ? '<div class="muted">Пройди весь бункер на «Сложно» — получишь кое-что латунное.</div>' : ''}
    <button class="btn big" id="bPlay">Миссия ${save.mission + 1}</button>
    <button class="btn" id="bBunker">Строить бункер</button>
    <div class="nitro-row">
      <span class="ni">${ICONS.nitro}</span>
      <span><b>Жидкий азот: ${save.nitro}</b><small>${gift ? `+${NITRO_DAILY} сегодня в подарок · ` : ''}капсула = 30 с медленного падения</small></span>
    </div>
    <div class="row eq">
      <button class="btn small ad" id="bNitroAd" ${save.nitroAds >= NITRO_AD_PER_DAY ? 'disabled' : ''}>Реклама: +${NITRO_AD}<small>${NITRO_AD_PER_DAY - save.nitroAds} из ${NITRO_AD_PER_DAY} сегодня</small></button>
      <button class="btn small" id="bNitroPack">Пак ×${NITRO_PACK}<small>покупка</small></button>
    </div>
    ${save.best ? `<div class="muted">Рекорд: ${save.best}</div>` : ''}
  `, () => {
    on('#bPlay', showReady);
    on('#bNitroAd', () => showAd(() => { save.nitroAds++; save.nitro += NITRO_AD; persist(); showMenu(); }));
    on('#bNitroPack', () => showAd(() => { save.nitro += NITRO_PACK; persist(); showMenu(); }, 'Покупка', 'Здесь будет оплата через магазин приложений'));
    overlay.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => { save.diff = b.dataset.diff; persist(); showMenu(); }));
    on('#bBunker', showBunker);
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
  });
}

// ---------- Последствия проигрыша ----------
// Считаем заранее, чтобы показать на экране проигрыша до выбора «капсула / забрать».
function planLossPenalty(diffKey) {
  const kind = DIFF[diffKey]?.penalty || 'none';
  if (kind === 'none') return { kind: 'none' };
  if ((save.lossStreak || 0) + 1 >= LOSS_GRACE_STREAK) return { kind: 'grace' };
  const built = M.MODULES.filter(m => save.modules[m.id] > 0);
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
  if (p.mod) parts.push(`обрушение — «${p.mod.name}» не будет работать следующую миссию`);
  if (p.cost) parts.push(`${p.cost} ресурсов уйдёт на ремонт`);
  return parts.length ? `<div class="notice new"><span><b>Если не отмотать время:</b> ${parts.join(', ')}.</span></div>` : '';
}

// ---------- Ачивки ----------
const ACHS = [
  { id: 'over_the_top', name: 'Over the top!', art: () => dogSVG(true), desc: 'Весь бункер без единого проигрыша.',
    hint: s => s.pure ? 'Дострой бункер, ни разу не проиграв.' : 'В этой игре уже был проигрыш.', done: s => M.readiness(s) >= 1 && s.pure },
  { id: 'brass_balls', name: 'Brass balls', art: () => dogSuitSVG, desc: 'Весь бункер построен на «Сложно».',
    hint: s => s.hardOnly ? 'Проходи все миссии на «Сложно».' : 'В этой игре были миссии не на «Сложно».', done: s => M.readiness(s) >= 1 && s.hardOnly && s.mission > 0 },
  { id: 'stairway', name: 'Stairway to Heaven', art: () => dogStairsSVG, global: true,
    desc: 'Бункер пройден на всех трёх сложностях — в разных играх, каждая целиком на своей.',
    steps: () => Object.keys(DIFF).map(k => [DIFF[k].name, !!meta.completedOn[k]]),
    done: () => Object.keys(DIFF).every(k => meta.completedOn[k]) },
  { id: 'hell_freezes', name: 'Hell Freezes Over', art: () => dogFrozenSVG, desc: 'Использовано 100 капсул жидкого азота.',
    goal: 100, count: s => s.nitroUsed || 0, done: s => (s.nitroUsed || 0) >= 100 },
  { id: 'ill_be_back', name: "I'll be back", art: () => dogPortalSVG, desc: 'Использовано 100 капсул времени.',
    goal: 100, count: s => s.capsulesUsed || 0, done: s => (s.capsulesUsed || 0) >= 100 },
];

// Ачивка с global: true общая на все слоты и хранится в настройках.
const hasAch = a => (a.global ? meta.ach : save.ach).includes(a.id);

function checkAch() {
  // Бункер достроен, и все миссии этой игры — на одной сложности: засчитываем её для «Stairway to Heaven».
  if (M.readiness(save) >= 1 && save.diffsUsed.length === 1 && DIFF[save.diffsUsed[0]] && !meta.completedOn[save.diffsUsed[0]]) {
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
  document.body.classList.add('ready');
  const target = Math.min(24, 10 + 2 * save.mission);
  $('#lines').textContent = `0/${target}`;
  const nt = newThreatFor(save.mission);
  const threats = availableFor(save.mission).map(k => CAT_INFO[k].name.toLowerCase()).join(', ');
  const el = $('#ready');
  el.innerHTML = `
    <div class="ready-card">
      <b>Миссия ${save.mission + 1}</b> · ${DIFF[save.diff].name} · цель: ${target} линий
      <small>${nt ? `Новая угроза: ${CAT_INFO[nt].name.toLowerCase()}. ` : ''}Угрозы: ${threats}.${save.nitro ? ` Азот: ${save.nitro} шт.` : ''}</small>
      ${save.damaged ? `<small class="dmg">Не работает после обрушения: «${M.MODULES.find(m => m.id === save.damaged).name}». Починится после этой миссии.</small>` : ''}
    </div>
    <button class="btn big start" id="bStart">Старт</button>
    <button class="btn small" id="bReadyBack">Назад в меню</button>`;
  el.classList.remove('hidden');
  el.querySelector('#bStart').addEventListener('click', () => { sfx('click'); startMission(); });
  el.querySelector('#bReadyBack').addEventListener('click', () => { sfx('click'); showMenu(); });
}

function slotSummary(s) {
  const pct = Math.round(M.readiness(s) * 100);
  const date = s.updated ? new Date(s.updated).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) : '';
  return `Миссия ${s.mission + 1} · бункер ${pct}% · ресурсы ${s.res}${date ? ' · ' + date : ''}`;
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
      <li><b>Жидкий азот</b> (снежинка вверху, клавиша N): 30 секунд фигуры падают в 1,6 раза медленнее. На сдвиги вбок и метеориты не действует. ${NITRO_DAILY} капсулы в день бесплатно.</li>
      <li><b>Тревога</b> растёт, пока ты не собираешь линии. Чем она выше, тем чаще катаклизмы и быстрее падают фигуры, а за отметкой 70% катаклизмы ещё и сильнее. Линия снимает тревогу, но линия под ×2 — вдвое слабее.</li>
      <li>Собери нужное число линий, получи ресурсы и строй защиту: она ослабляет катаклизмы.</li>
    </ul>
    <p class="muted">Клавиатура: ← → двигать, ↑ повернуть, ↓ ускорить, пробел — сбросить, P — пауза.</p>
    <button class="btn" id="bBack">Понятно</button>
  `, () => on('#bBack', showMenu));
}

function showBunker() {
  const pct = Math.round(M.readiness(save) * 100);
  const rows = M.MODULES.map(m => {
    const lvl = save.modules[m.id];
    const max = lvl >= M.MAX_LVL;
    const cost = max ? 0 : M.COSTS[lvl];
    const pips = Array.from({ length: M.MAX_LVL }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
    return `<div class="mod">
      <span class="mi">${ICONS[m.icon]}</span>
      <span class="md"><b>${m.name}</b><small>${m.desc}</small>${save.damaged === m.id ? '<small class="dmg">Обрушение: не работает следующую миссию</small>' : ''}<span class="pips">${pips}</span></span>
      ${max ? `<span class="maxed">Готово</span>` : `<button class="btn small build" data-id="${m.id}" ${save.res < cost ? 'disabled' : ''}>${cost}</button>`}
    </div>`;
  }).join('');
  show(`
    <h2>Бункер</h2>
    <div class="res"><span>Ресурсы</span><b>${save.res}</b></div>
    <div class="ready"><span>Готовность: ${pct}%</span><div class="bar"><i style="width:${pct}%"></i></div></div>
    <div class="mods">${rows}</div>
    <p class="muted">Защита ослабляет угрозы, но не отменяет их полностью.</p>
    <button class="btn" id="bBack">Назад</button>
  `, () => {
    on('#bBack', showMenu);
    overlay.querySelectorAll('.build').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.id, lvl = save.modules[id], cost = M.COSTS[lvl];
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
  setMusicMode('game');
  game = new Game({ mission: save.mission, modules: { ...save.modules, ...(save.damaged ? { [save.damaged]: 0 } : {}) }, diff: save.diff, sfx: gameSfx, onEnd: r => setTimeout(() => showResult(r), 700) });
  if (DEBUG) window.__game = game;
}

function showResult(r) {
  if (r.tutorial) {
    const first = !save.tutorialRewarded;
    show(`
      <h2>Обучение пройдено!</h2>
      ${dogSVG(true)}
      <p>Дальше всё по-настоящему: фигуры от 2 до 4 клеток, катаклизмы приходят сами, а тревога растёт, пока ты не собираешь линии.</p>
      ${first ? '<div class="res"><span>Ресурсы на первую постройку</span><b>+150</b></div>' : '<div class="muted">Ресурсы за обучение выдаются один раз — их ты уже получил.</div>'}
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
        showMenu();
        checkAch();
      };
      on('#bTake', () => take(reward));
      on('#bX2', () => showAd(() => take(reward * 2)));
    });
  } else {
    const half = Math.floor(reward / 2);
    save.pure = false; // проигрыш закрывает «Over the top!», даже если потом спасла капсула
    persist();
    const pen = planLossPenalty(r.diff);
    show(`
      <h2>Бункер завален!</h2>
      <div class="score-big">${r.score}</div>
      <div class="muted">очков · линий: ${r.lines} из ${game.target} · ${dname}</div>
      ${game.capsuleUsed ? '' : `<button class="btn ad" id="bCapsule">Капсула времени<br><small>реклама · пустой стакан, очки сохраняются</small></button>`}
      <button class="btn" id="bHalf">Забрать половину: +${half}</button>
      ${penaltyText(pen)}
    `, () => {
      on('#bCapsule', () => showAd(() => { hide(); game.useCapsule(); save.capsulesUsed = (save.capsulesUsed || 0) + 1; persist(); checkAch(); }));
      on('#bHalf', () => { save.res += half; save.damaged = null; applyLossPenalty(pen); showMenu(); });
    });
  }
}

// Заглушка рекламы: здесь потом будет вызов рекламного SDK.
function showAd(done, title = 'Реклама', text = 'Здесь будет ролик рекламной сети') {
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
  if (!game) return;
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
  const p = document.createElement('div');
  p.id = 'debug';
  p.innerHTML = Object.keys(CAT_INFO).map(k => `<button data-k="${k}">${CAT_INFO[k].name}</button>`).join('')
    + '<button data-k="win">Победа</button><button data-k="res">+1000 рес.</button>';
  document.body.appendChild(p);
  p.addEventListener('click', e => {
    const k = e.target.dataset.k;
    if (!k) return;
    if (k === 'res') { save.res += 1000; persist(); if (!game) showMenu(); return; }
    if (!game) return;
    if (k === 'win') { game.lines = game.target - 1; return; }
    game.cat.force(k);
  });
  window.__save = () => save;
}

showMenu();
