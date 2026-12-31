// Одна партия (миссия): стакан, падающая фигура, очки, катаклизмы.
import { HIDDEN, DIM, DIFF, ICE, MINE, MINE_FUSE, MINE_RISE, ACT2_LEVEL, ACT2_LEVEL_EASY, TORP_SHOTS, TORP_OUTCOME, DYN, DYN_FUSE, DYN_R, DYN_R_BIG, DYN_BIG_CHANCE, DYN_FALL, NITRO_SEC, NITRO_SLOW, NITRO_FADE_STEP, NITRO_MIN_SEC, NITRO_RECOVER_ROWS } from './config.js';
import * as B from './board.js';
import { SHAPES, rotateCW, bounds, normalize, Randomizer } from './pieces.js';
import { CataclysmManager } from './cataclysms.js';
import { Tutorial } from './tutorial.js';

const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]];
const LOCK_DELAY = 0.5;
const LINE_POINTS = [0, 100, 300, 600, 1000, 1500];
const RELIEF = 0.25, RELIEF_X2 = 0.12; // сколько снимает одна линия (обычная / под ×2)

export class Game {
  constructor({ mission = 0, modules = {}, sfx = () => {}, onEnd = () => {}, onEvent = () => {}, tutorial = false, diff = 'normal', endless = false, threats = null, digRate = 1, act = 1 } = {}) {
    this.mission = mission; // номер миссии внутри акта (от него зависят угрозы)
    this.act = act;
    this.threats = threats; // если задан — только эти угрозы (рытьё: только уже встреченные)
    this.digRate = digRate; // метров за ряд в рытье (бур мощнее, когда известно больше угроз)
    this.endless = endless;   // бесконечное рытьё: цели нет, глубина = линии, сложность растёт с глубиной
    this.baseMission = mission;
    this.onEvent = onEvent;
    this.diff = DIFF[diff] ? diff : 'normal';
    this.d = DIFF[this.diff];
    this.raw = 0; // очки без множителя сложности — из них считаются ресурсы
    this.nitro = 0; // секунд азота осталось
    this.nitroFatigue = 0; // рытьё: сколько капсул подряд (каждая следующая слабее)
    this.nitroRows = 0;    // рядов, собранных без азота, — для восстановления
    this.isTutorial = tutorial;
    this.mods = modules;
    this.sfx = sfx;
    this.onEnd = onEnd;
    this.grid = B.makeGrid();
    this.rand = new Randomizer(tutorial ? 'small' : act === 2 ? (diff === 'easy' ? 'arkEasy' : 'ark') : 'full');
    this.anom = null; // гравитационная аномалия: { left, queued, mut }
    this.queue = [this.newItem(), this.newItem(), this.newItem()];
    this.score = 0;
    this.lines = 0;
    this.target = tutorial ? 2 : endless ? Infinity : act === 2 ? Math.min(26, 12 + 2 * mission) : Math.min(24, 10 + 2 * mission);
    this.state = 'play';
    this.time = 0;
    this.fallTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.softDrop = false;
    this.multUntil = 0;
    this.particles = [];
    this.texts = [];
    this.flashes = [];
    this.shake = 0;
    this.clearRows = null;
    this.clearTimer = 0;
    this.spawnAfterClear = false;
    this.pendingLineCheck = false;
    this.capsuleUsed = false;
    this.capsuleUses = 0; // сколько раз в этой миссии отматывали время
    this.diffKey = diff;
    this.torp = null; // торпедный залп: { shots }
    this.torpShot = null; // торпеда в полёте
    this.demoWait = null; // идёт показ расходника: 'nitro' | 'dyn'
    this.dyn = null; // динамит: { x, y, state: 'fall' | 'set', fuse }
    this.piece = null;
    // Тревога 0..1: растёт со временем, падает за собранные линии.
    // Чем выше, тем чаще и злее катаклизмы и тем быстрее падают фигуры.
    this.pressure = 0;
    this.paceLines = 0; // «темп»: растёт с линиями, сбрасывается после каждого катаклизма
    this.relief = 0;    // передышка после катаклизма: падение медленнее, тает за ~10 с
    this.cat = new CataclysmManager(this);
    this.spawn();
    this.tut = tutorial ? new Tutorial(this) : null;
  }

  // Сложность (скорость, число метеоритов): ковчег стартует злее бункера.
  get level() { return this.mission + (this.act === 2 ? (this.diffKey === 'easy' ? ACT2_LEVEL_EASY : ACT2_LEVEL) : 0); }
  // Общие угрозы в ковчеге защищают свои постройки: сетку заменяет навес, якорь — гироскоп.
  lvl(id) { if (this.act === 2) id = { net: 'canopy', anchor: 'gyro' }[id] || id; return this.mods[id] || 0; }
  get multActive() { return this.cat.phase === 'active' || this.time < this.multUntil; }
  freeRows() { return B.freeRows(this.grid); }

  get depth() { return Math.round(this.lines * this.digRate * 10) / 10; }

  get boosted() { return this.pressure >= this.d.boostAt; }

  // После катаклизма темп сбрасывается — получается волна: разгон, катаклизм, передышка.
  calm() {
    if (this.isTutorial) return;
    this.paceLines = Math.max(0, this.paceLines - 4);
    this.pressure = Math.max(0, this.pressure - 0.25);
    this.relief = 1;
    this.addText(DIM.W / 2, HIDDEN + 3, 'Передышка', '#8ff0a4');
  }

  // Сколько секунд даст следующая капсула (в рытье — с учётом усталости от цепочки).
  get nextNitroSec() {
    if (!this.endless) return NITRO_SEC;
    return Math.max(NITRO_MIN_SEC, NITRO_SEC - NITRO_FADE_STEP * this.nitroFatigue);
  }

  useNitro() {
    if (this.state !== 'play' && this.state !== 'clearing') return false;
    const sec = this.nextNitroSec;
    this.nitro += sec;
    if (this.endless) { this.nitroFatigue = Math.min((NITRO_SEC - NITRO_MIN_SEC) / NITRO_FADE_STEP, this.nitroFatigue + 1); this.nitroRows = 0; }
    this.sfx('nitro');
    this.addText(DIM.W / 2, DIM.HT - DIM.H + 2, this.endless ? `Азот +${sec} с` : 'Азот! Падение медленнее', '#9fe8ff');
    return true;
  }

  // ---------- Динамит ----------
  canDynamite() { return !this.dyn && !this.endless && !this.isTutorial && (this.state === 'play' || this.state === 'clearing'); }

  // demo: показ при знакомстве — точно в самую высокую кучу и всегда мощный взрыв, угрозы ждут.
  useDynamite(demo = false) {
    if (!this.canDynamite()) return false;
    // Целится туда, где взрыв снесёт больше всего (при равенстве — в кучу повыше), но с разбросом
    // в колонку — хаотично, но почти всегда по делу.
    let most = -1, best = [];
    for (let x = 0; x < DIM.W; x++) {
      let y = HIDDEN;
      while (y < DIM.HT && !this.grid[y][x]) y++;
      const n = this.blastCount(x, y - 1, DYN_R) + (DIM.HT - y) * 0.01;
      if (n > most + 1e-9) { most = n; best = [x]; } else if (Math.abs(n - most) < 1e-9) best.push(x);
    }
    if (this.act === 2) { // ковчег: глубинная мина всплывает снизу туда, где взрыв снесёт больше всего
      let mBest = [], mMost = -1;
      for (let x = 0; x < DIM.W; x++) {
        const ry = this.mineRest(x);
        if (ry < HIDDEN) continue;
        const n = this.blastCount(x, ry, DYN_R, true);
        if (n > mMost) { mMost = n; mBest = [x]; } else if (n === mMost) mBest.push(x);
      }
      if (!mBest.length) return false;
      const x = mBest[Math.floor(Math.random() * mBest.length)];
      this.dyn = { kind: 'mine', x, y: DIM.HT + 0.5, rest: this.mineRest(x), state: 'rise', fuse: MINE_FUSE, tick: MINE_FUSE, demo };
      if (demo) this.dynDemo = true;
      this.sfx('mineRise');
      return true;
    }
    const pick = best[Math.floor(Math.random() * best.length)];
    const x = demo ? pick : Math.max(0, Math.min(DIM.W - 1, pick + Math.floor(Math.random() * 3) - 1));
    this.dyn = { x, y: 0, state: 'fall', fuse: DYN_FUSE, tick: DYN_FUSE, demo };
    if (demo) this.dynDemo = true;
    this.sfx('fuse');
    return true;
  }

  // Салют: ракеты взлетают из воронки и рассыпаются цветными звёздами.
  fireworks(x, y, n) {
    const cols = ['#ff5a5f', '#ffd166', '#6bcb77', '#4d96ff', '#ff9f43', '#c77dff', '#7fdcff'];
    for (let i = 0; i < n; i++) {
      const life = 0.45 + Math.random() * 0.4;
      this.particles.push({ x: x + 0.5, y: y + 0.5, vx: (Math.random() - 0.5) * 5, vy: -(7 + Math.random() * 3), life, max: life, color: '#fff3b0', size: 0.18, grav: 5, rocket: cols[(i + Math.floor(Math.random() * 7)) % 7], delay: i * 0.12 });
    }
    this.sfx('whistle');
  }

  // Взрыв направленный: шашка лежит сверху, поэтому центр уходит вглубь кучи.
  blastCenter(y, R, mine = false) { return mine ? y : Math.min(DIM.HT - 1, y + R - 1); } // мина рвётся там, где стоит
  // Где остановится всплывающая мина: проходит сквозь кучу снизу, а дальше — под первый навес
  // (сама находит дыры) или, если навеса нет, на поверхность кучи.
  mineRest(x) {
    let y = DIM.HT - 1;
    while (y >= HIDDEN && this.grid[y][x]) y--;
    while (y - 1 >= HIDDEN && !this.grid[y - 1][x]) y--;
    if (y - 1 < HIDDEN) { // навеса нет — колонка пуста до верха: держимся на поверхности кучи
      y = HIDDEN;
      while (y < DIM.HT && !this.grid[y][x]) y++;
      y--;
    }
    return y;
  }
  blastCount(x, y, R, mine = false) {
    const cy0 = this.blastCenter(y, R, mine);
    let n = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > R * R) continue;
      const cx = x + dx, cy = cy0 + dy;
      if (cx >= 0 && cx < DIM.W && cy >= HIDDEN && cy < DIM.HT && this.grid[cy][cx] && this.grid[cy][cx] !== DYN && this.grid[cy][cx] !== MINE) n++;
    }
    return n;
  }

  // ---------- Торпеды ----------
  canTorpedo() { return this.act === 2 && !this.endless && !this.isTutorial && !this.torp && (this.state === 'play' || this.state === 'clearing'); }
  startTorpedoes() { if (!this.canTorpedo()) return false; this.torp = { shots: TORP_SHOTS }; this.sfx('torpArm'); return true; }
  // Пли — только по пентамино, только когда торпеда не в полёте и фигуру не держит мегалодон.
  canFire() { const p = this.piece; return !!this.torp && this.torp.shots > 0 && !this.torpShot && this.state === 'play' && !!p && p.cells.length === 5 && !p.bite && !p.morph; }
  fire() {
    if (!this.canFire()) return false;
    this.torp.shots--;
    this.torpShot = { piece: this.piece, t: 0, x: this.piece.x + 2, y: DIM.HT + 0.5 };
    this.sfx('torpFire');
    return true;
  }
  updateTorpedo(dt) {
    const sh = this.torpShot;
    if (!sh) return;
    const p = this.piece;
    if (p !== sh.piece) { this.torpShot = null; return this.torpEnd(); } // цель уже легла или её съели
    const tx = p.x + p.cells.reduce((a, c) => a + c[0], 0) / 5 + 0.5, ty = p.y + p.cells.reduce((a, c) => a + c[1], 0) / 5 + 0.5;
    sh.t += dt;
    const k = Math.min(1, sh.t / 0.35); // самонаводящаяся: летит снизу к центру фигуры
    sh.cx = sh.x + (tx - sh.x) * k; sh.cy = sh.y + (ty - sh.y) * k;
    if (Math.random() < 0.8) this.particles.push({ bubble: true, x: sh.cx + (Math.random() - 0.5) * 0.3, y: sh.cy + 0.4, vx: 0, vy: -0.5, grav: -0.5, life: 0.5, max: 0.5, size: 0.06 + Math.random() * 0.05, ph: Math.random() * 6 });
    if (k < 1) return;
    this.torpShot = null;
    // Что останется от фигуры
    let r = Math.random(), keep = 0;
    for (const [n, w] of TORP_OUTCOME) { if (r < w) { keep = n; break; } r -= w; }
    const cells = p.cells.map(c => [...c]);
    let kept = [];
    if (keep > 0) { // связный кусок: растим от случайной клетки по соседям
      kept = [cells[Math.floor(Math.random() * cells.length)]];
      while (kept.length < keep) {
        const nb = cells.filter(c => !kept.includes(c) && kept.some(k2 => Math.abs(k2[0] - c[0]) + Math.abs(k2[1] - c[1]) === 1));
        kept.push(nb[Math.floor(Math.random() * nb.length)]);
      }
    }
    for (const c of cells) if (!kept.includes(c)) this.burst(p.x + c[0] + 0.5, p.y + c[1] + 0.5, p.color, 5);
    for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 4; this.particles.push({ x: tx, y: ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4, max: 0.4, color: ['#ffd166', '#ff8a3d', '#ffffff'][i % 3], size: 0.12 }); }
    this.shake = Math.max(this.shake, 0.35);
    this.sfx('torpHit');
    if (!kept.length) { this.addText(tx, ty, 'В щепки!', '#ffd166'); this.piece = null; this.spawn(); }
    else { p.cells = kept; this.addText(tx, ty, 'Осталось ' + kept.length, '#ffe9a8'); }
    this.torpEnd();
  }
  torpEnd() { if (this.torp && this.torp.shots <= 0 && !this.torpShot) { this.torp = null; this.sfx('nitroEnd'); } }

  pieceAt(x, y) { const p = this.piece; return !!p && p.cells.some(([cx, cy]) => p.x + cx === x && p.y + cy === y); }

  updateDyn(dt) {
    const d = this.dyn;
    if (!d) return;
    if (d.state === 'set') d.fuse -= dt; // отсчёт идёт, только когда шашка легла на кучу — в воздухе она не рвётся
    if (d.fuse < d.tick - 1) { d.tick = Math.ceil(d.fuse); if (d.fuse > 0) this.sfx('tick'); }
    if (Math.random() < dt * 30) this.particles.push({ x: d.x + 0.62 + (Math.random() - 0.5) * 0.2, y: Math.floor(d.y) + 0.05, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3, life: 0.35, max: 0.35, color: Math.random() < 0.5 ? '#ffd166' : '#ff8a3d', size: 0.08 });
    if (d.state === 'rise') { // мина всплывает: сквозь кучу, как призрак, до своего места
      if (!this.grid[d.rest] || this.grid[d.rest][d.x]) d.rest = this.mineRest(d.x); // место заняли — ищем заново
      d.y = Math.max(d.rest, d.y - dt * MINE_RISE);
      if (Math.random() < dt * 20) this.particles.push({ bubble: true, x: d.x + 0.3 + Math.random() * 0.4, y: d.y + 0.8, vx: 0, vy: -1, grav: -0.5, life: 0.6, max: 0.6, size: 0.06 + Math.random() * 0.05, ph: Math.random() * 6 });
      if (d.y <= d.rest) {
        if (d.rest < HIDDEN || this.pieceAt(d.x, d.rest)) return; // ждём, пока фигура уйдёт с её клетки
        this.grid[d.rest][d.x] = MINE;
        d.state = 'set';
        d.y = d.rest;
        this.sfx('thud');
      }
      return;
    }
    if (d.state === 'fall') {
      let cy = Math.floor(d.y);
      while (cy >= 0 && this.grid[cy] && this.grid[cy][d.x]) cy--; // под ней что-то прилипло — приподнимаем
      if (cy < 0) return this.explode(d.x, 0);
      const next = Math.max(cy, d.y) + dt * DYN_FALL;
      // Шашка «призрачная»: падающую фигуру пролетает насквозь и ложится только на кучу.
      while (cy < Math.floor(next) && cy + 1 < DIM.HT && !this.grid[cy + 1][d.x]) cy++;
      d.y = cy === Math.floor(next) ? next : cy;
      if ((cy + 1 >= DIM.HT || this.grid[cy + 1][d.x]) && !this.pieceAt(d.x, cy)) {
        this.grid[cy][d.x] = DYN; // легла — теперь это клетка стакана: на неё можно класть фигуры
        d.state = 'set';
        d.y = cy;
        this.sfx('thud');
        this.pendingLineCheck = true;
      }
    } else {
      // Землетрясение, гравитация и выброс снизу двигают клетки — ищем, где шашка теперь.
      let found = null;
      const cellV = d.kind === 'mine' ? MINE : DYN;
      for (let y = 0; y < DIM.HT && !found; y++) for (let x = 0; x < DIM.W; x++) if (this.grid[y][x] === cellV) { found = [x, y]; break; }
      if (!found) { this.dyn = null; this.addText(DIM.W / 2, HIDDEN + 2, 'Фитиль погас', '#cfd3dc'); return; }
      [d.x, d.y] = found;
    }
    if (d.fuse <= 0) this.explode(d.x, Math.floor(d.y));
  }

  explode(x, y) {
    let n = 0;
    const big = this.dyn?.demo || Math.random() < DYN_BIG_CHANCE, R = big ? DYN_R_BIG : DYN_R; // до последнего неизвестно, как рванёт
    const mine = this.dyn?.kind === 'mine';
    if (this.grid[y]?.[x] === DYN || this.grid[y]?.[x] === MINE) { this.grid[y][x] = 0; n++; }
    y = this.blastCenter(y, R, mine); // динамит — направленный заряд вглубь кучи, мина рвётся на месте
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > R * R) continue;
      const cx = x + dx, cy = y + dy;
      if (cx < 0 || cx >= DIM.W || cy < 0 || cy >= DIM.HT || !this.grid[cy][cx]) continue;
      this.burst(cx + 0.5, cy + 0.5, this.grid[cy][cx], 5);
      this.grid[cy][cx] = 0;
      n++;
    }
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 9, life = 0.4 + Math.random() * 0.5;
      this.particles.push({ x: x + 0.5, y: y + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life, max: life, color: ['#ffd166', '#ff8a3d', '#ff5a32', '#fff3b0'][i % 4], size: 0.12 + Math.random() * 0.2 });
    }
    this.flashes.push({ x, y, life: 0.6, color: '#ffb347', r: R + 0.5 });
    if (big) { this.addText(DIM.W / 2, Math.max(HIDDEN + 1, y - 1), 'Мощно рвануло!', '#ff8a3d'); this.shake = 1.1; }
    this.dyn = null;
    if (this.dynDemo) this.cat.wait = 0; // после показа — спокойная пауза, чтобы игрок полюбовался
    this.dynDemo = false; // показ окончен — угрозы снова могут приходить
    this.fireworks(x, y, big ? 6 : 4);
    if (!big) this.shake = 0.8;
    this.sfx('boom');
    B.chunkGravity(this.grid); // очков за взорванное нет, а вот линии, собравшиеся после обвала, — честные
    this.fixOverlap();
    this.pendingLineCheck = true;
    this.onEvent('boom', n);
  }

  addScore(pts) {
    this.raw += pts;
    const shown = Math.round(pts * this.d.score);
    this.score += shown;
    return shown;
  }

  fallInterval() {
    if (this.isTutorial) return this.softDrop ? 45 : 900;
    const [start, perLine, perMission, min] = this.d.fall;
    const byProgress = Math.max(min, start - this.paceLines * perLine - this.level * perMission);
    // Азот замедляет только падение: сдвиги вбок и метеориты не трогает.
    const base = Math.max(140, byProgress * (1 - this.d.speedup * this.pressure)) * (this.nitro > 0 ? NITRO_SLOW : 1) * (1 + 0.3 * this.relief);
    return this.softDrop ? Math.min(base, 45) : base;
  }

  itemOf(key) { return { key, cells: SHAPES[key].cells.map(c => [...c]), rot: 0, anom: false }; }
  newItem() { return this.itemOf(this.rand.next()); }

  // Фигура под аномалией: случайный разворот виден заранее в окне «Далее».
  anomalize(item) {
    const k = Math.floor(Math.random() * 4);
    for (let i = 0; i < k; i++) item.cells = rotateCW(item.cells);
    item.rot = k;
    item.anom = true;
  }

  startAnomaly(n, mut) {
    this.anom = { left: n, queued: 0, mut };
    for (const it of this.queue) {
      if (this.anom.queued >= n) break;
      this.anomalize(it);
      this.anom.queued++;
    }
  }

  get morphing() { return !!(this.piece && this.piece.morph > 0); }

  spawn() {
    const item = this.queue.shift();
    const nxt = this.newItem();
    if (this.anom && this.anom.queued < this.anom.left) { this.anomalize(nxt); this.anom.queued++; }
    this.queue.push(nxt);
    const cells = item.cells.map(c => [...c]);
    const b = bounds(cells);
    this.piece = { key: item.key, cells, color: SHAPES[item.key].color, x: Math.floor((DIM.W - b.w) / 2), y: HIDDEN - b.h + 1, rot: item.rot, morph: 0, morphAt: 0 };
    if (item.anom && this.anom) {
      this.anom.left--;
      this.anom.queued--;
      if (Math.random() < this.anom.mut) this.piece.morphAt = this.time + 0.9 + Math.random() * 1.3;
    }
    this.fallTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    if (B.collides(this.grid, cells, this.piece.x, this.piece.y)) this.gameOver();
  }

  pieceCollides(dx = 0, dy = 0, cells = this.piece.cells) {
    return B.collides(this.grid, cells, this.piece.x + dx, this.piece.y + dy);
  }
  grounded() { return this.pieceCollides(0, 1); }

  onMoved() {
    if (this.grounded() && this.lockResets < 12) { this.lockTimer = 0; this.lockResets++; }
  }

  move(d) {
    if (!this.piece || this.piece.bite || this.pieceCollides(d, 0)) return false;
    this.piece.x += d;
    this.sfx('move');
    this.tut?.event('move');
    this.onMoved();
    return true;
  }

  rotate() {
    const p = this.piece;
    if (!p || p.bite) return false;
    const nc = rotateCW(p.cells);
    const b0 = bounds(p.cells), b1 = bounds(nc);
    // Чередуем округление, чтобы фигура не «уплывала» при полном обороте.
    const f = p.rot % 2 === 0 ? Math.floor : Math.ceil;
    const bx = f((b0.w - b1.w) / 2), by = f((b0.h - b1.h) / 2);
    for (const [kx, ky] of KICKS) {
      if (!B.collides(this.grid, nc, p.x + bx + kx, p.y + by + ky)) {
        p.cells = nc;
        p.x += bx + kx;
        p.y += by + ky;
        p.rot = (p.rot + 1) % 4;
        this.sfx('rotate');
        this.tut?.event('rotate');
        this.onMoved();
        return true;
      }
    }
    return false;
  }

  softStep() {
    if (!this.piece || this.morphing || this.piece.bite || this.grounded()) return;
    this.piece.y++;
    this.piece.dropped = true;
    this.addScore(1);
    this.lockTimer = 0;
  }

  hardDrop() {
    const p = this.piece;
    if (!p || this.morphing || p.bite) return; // живой бетон капризен: пока фигура перестраивается, вниз не уронить
    let d = 0;
    while (!this.pieceCollides(0, 1)) { p.y++; d++; }
    this.addScore(d * 2);
    this.sfx('drop');
    this.shake = Math.max(this.shake, 0.25);
    for (const [cx, cy] of p.cells) this.burst(p.x + cx + 0.5, p.y + cy + 1, '#cfc6b8', 2);
    p.dropped = true;
    this.lock();
  }

  ghostY() {
    let d = 0;
    while (!this.pieceCollides(0, d + 1)) d++;
    return this.piece.y + d;
  }

  lock() {
    const p = this.piece;
    B.merge(this.grid, p.cells, p.x, p.y, p.color);
    this.sfx('lock');
    // Фигуру положили прямо на глубинную мину — придавили, и она рванула вместе с фигурой.
    const md = this.dyn;
    if (md && md.kind === 'mine' && md.state === 'set' && p.cells.some(([cx, cy]) => p.x + cx === md.x && p.y + cy === md.y - 1)) {
      this.piece = null;
      this.addText(md.x + 0.5, md.y - 1, 'Придавил!', '#ffd166');
      this.explode(md.x, md.y);
      if (B.hiddenFilled(this.grid)) return this.gameOver();
      this.spawn();
      return;
    }
    if (this.act === 2) { // ковчег: из-под вставшей фигуры поднимаются пузырьки
      for (const [cx, cy] of p.cells) for (let i = 0; i < 2; i++) {
        const life = 0.7 + Math.random() * 0.6;
        this.particles.push({ bubble: true, x: p.x + cx + 0.2 + Math.random() * 0.6, y: p.y + cy + 0.3 + Math.random() * 0.5, vx: 0, vy: -(1.2 + Math.random() * 1.3), grav: -0.6, life, max: life, size: 0.07 + Math.random() * 0.09, ph: Math.random() * 6 });
      }
    }
    this.tut?.event(p.dropped ? 'drop' : 'land');
    const topped = p.cells.some(([, cy]) => p.y + cy < HIDDEN);
    this.piece = null;
    if (this.startClear(true)) return;
    if (topped || B.hiddenFilled(this.grid)) return this.gameOver();
    this.spawn();
  }

  startClear(spawnAfter) {
    const rows = B.fullRows(this.grid);
    if (!rows.length) return false;
    this.state = 'clearing';
    this.clearRows = rows;
    this.clearTimer = 0.3;
    this.spawnAfterClear = spawnAfter;
    this.sfx('clear' + Math.min(rows.length, 4));
    return true;
  }

  finishClear() {
    const rows = this.clearRows, n = rows.length;
    const dynHit = this.dyn && this.dyn.state === 'set' && rows.includes(Math.floor(this.dyn.y)) ? [this.dyn.x, Math.floor(this.dyn.y)] : null;
    for (const r of rows) for (let x = 0; x < DIM.W; x++) this.burst(x + 0.5, r + 0.5, this.grid[r][x], 3);
    B.removeRows(this.grid, rows);
    const mult = this.multActive ? 2 : 1;
    const pts = this.addScore(LINE_POINTS[Math.min(n, 5)] * mult);
    this.lines += n;
    this.paceLines += n;
    this.pressure = Math.max(0, this.pressure - n * (mult > 1 ? RELIEF_X2 : RELIEF));
    const cy = rows.reduce((a, b) => a + b, 0) / n + 0.5;
    this.addText(DIM.W / 2, cy, (mult > 1 ? '×2  ' : '') + '+' + pts, mult > 1 ? '#ffcf33' : '#ffffff');
    this.clearRows = null;
    this.state = 'play';
    if (dynHit) { this.dyn.fuse = 0; this.dyn.state = 'gone'; this.explode(dynHit[0], dynHit[1]); this.addText(DIM.W / 2, dynHit[1], 'Сдетонировал!', '#ffd166'); }
    this.tut?.event('line', n);
    if (this.endless && this.nitro <= 0 && this.nitroFatigue > 0) {
      this.nitroRows += n;
      while (this.nitroRows >= NITRO_RECOVER_ROWS && this.nitroFatigue > 0) { this.nitroFatigue--; this.nitroRows -= NITRO_RECOVER_ROWS; }
    }
    if (this.endless) this.mission = this.baseMission + Math.floor(this.lines / 10); // каждые 10 м глубже — злее
    if (!this.tut && this.lines >= this.target) return this.win();
    if (this.spawnAfterClear) {
      if (B.hiddenFilled(this.grid)) return this.gameOver();
      this.spawn();
    } else {
      this.fixOverlap();
    }
  }

  win() {
    if (this.state === 'won') return;
    this.state = 'won';
    this.piece = null;
    this.sfx('win');
    this.onEnd({ win: true, score: this.score, raw: this.raw, lines: this.lines, diff: this.diff, tutorial: this.isTutorial });
  }

  gameOver() {
    if (this.state === 'over') return;
    if (this.tut) { // в обучении проиграть нельзя
      for (const row of this.grid) row.fill(0);
      this.state = 'play';
      this.addText(DIM.W / 2, HIDDEN + DIM.H / 2, 'Не страшно, ещё раз!', '#7fdcff');
      this.piece = null;
      this.spawn();
      return;
    }
    this.state = 'over';
    this.sfx('over');
    this.shake = 0.6;
    this.onEnd({ win: false, score: this.score, raw: this.raw, lines: this.lines, depth: this.depth, diff: this.diff, endless: this.endless });
  }

  // Капсула времени: пустой стакан, очки и линии сохраняются.
  useCapsule() {
    this.capsuleUsed = true;
    this.capsuleUses++;
    this.dyn = null;
    this.grid = B.makeGrid();
    this.pressure = Math.min(this.pressure, 0.3);
    this.cat.reset();
    this.state = 'play';
    this.piece = null;
    this.spawn();
    this.addText(DIM.W / 2, HIDDEN + DIM.H / 2, 'Время отмотано!', '#7fdcff');
  }

  // Если катаклизм загнал клетки стакана внутрь падающей фигуры — фигура их раздавливает.
  fixOverlap() {
    const p = this.piece;
    if (!p) return;
    for (const [cx, cy] of p.cells) {
      const x = p.x + cx, y = p.y + cy;
      if (y >= 0 && y < DIM.HT && this.grid[y][x]) {
        this.burst(x + 0.5, y + 0.5, this.grid[y][x], 4);
        this.grid[y][x] = 0;
      }
    }
  }

  // Одна клетка фигуры «переезжает» на другое место. Фигура остаётся связной и не залезает в стакан.
  mutatePiece() {
    const p = this.piece;
    const abs = p.cells.map(([cx, cy]) => [p.x + cx, p.y + cy]);
    const key = c => c[0] + ',' + c[1];
    const free = ([x, y]) => x >= 0 && x < DIM.W && y < DIM.HT && (y < 0 || !this.grid[y][x]);
    const connected = cells => {
      const set = new Set(cells.map(key)), seen = new Set([key(cells[0])]), st = [cells[0]];
      while (st.length) {
        const [x, y] = st.pop();
        for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          const k = key(n);
          if (set.has(k) && !seen.has(k)) { seen.add(k); st.push(n); }
        }
      }
      return seen.size === cells.length;
    };
    for (let tries = 0; tries < 30; tries++) {
      const i = Math.floor(Math.random() * abs.length);
      const rest = abs.filter((_, j) => j !== i);
      if (!rest.length || !connected(rest)) continue;
      const taken = new Set(abs.map(key));
      const cand = [];
      for (const [x, y] of rest) for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (!taken.has(key(n)) && free(n) && !cand.some(c => key(c) === key(n))) cand.push(n);
      }
      if (!cand.length) continue;
      const nc = cand[Math.floor(Math.random() * cand.length)];
      const all = [...rest, nc];
      const mx = Math.min(...all.map(c => c[0])), my = Math.min(...all.map(c => c[1]));
      p.x = mx;
      p.y = my;
      p.cells = all.map(([x, y]) => [x - mx, y - my]);
      for (const [x, y] of [abs[i], nc]) this.burst(x + 0.5, y + 0.5, '#b388ff', 6);
      this.sfx('morph');
      return;
    }
  }

  // Удалить клетку из падающей фигуры (радиация).
  removePieceCell(i) {
    const p = this.piece;
    const [cx, cy] = p.cells[i];
    const pos = [p.x + cx, p.y + cy];
    p.cells.splice(i, 1);
    const mx = Math.min(...p.cells.map(c => c[0])), my = Math.min(...p.cells.map(c => c[1]));
    p.cells = normalize(p.cells);
    p.x += mx;
    p.y += my;
    return pos;
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const life = 0.5 + Math.random() * 0.5;
      this.particles.push({
        x, y, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 5 - 1,
        life, max: life, color, size: 0.14 + Math.random() * 0.18,
      });
    }
  }

  addText(x, y, text, color) { this.texts.push({ x, y, text, color, life: 1.3 }); }

  pause() {
    if (this.state === 'play' || this.state === 'clearing') { this.prevState = this.state; this.state = 'paused'; }
  }
  resume() { if (this.state === 'paused') this.state = this.prevState; }

  update(dt) {
    this.updateFx(dt);
    if (this.state === 'clearing') {
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) this.finishClear();
      return;
    }
    if (this.state !== 'play') return;
    this.time += dt;
    if (!this.tut) this.pressure = Math.min(1, this.pressure + dt / this.d.fill);
    if (this.nitro > 0) { this.nitro = Math.max(0, this.nitro - dt); if (!this.nitro) this.sfx('nitroEnd'); }
    if (this.relief > 0) this.relief = Math.max(0, this.relief - dt / 10);
    this.cat.update(dt);
    this.updateDyn(dt);
    this.updateTorpedo(dt);
    this.tut?.update(dt);
    if (this.state !== 'play') return;
    if (this.state !== 'play') return;
    if (this.pendingLineCheck) {
      this.pendingLineCheck = false;
      if (this.startClear(false)) return;
    }
    const p = this.piece;
    if (!p) return;
    if (p.bite) return; // мегалодон схватил: фигура замерла, её судьбу решает пасть
    if (p.morphAt && (this.time >= p.morphAt || this.grounded())) {
      p.morphAt = 0;
      p.morph = 0.8;
      this.sfx('warp');
    }
    if (p.morph > 0) { // перестройка: не падает и не прилипает
      p.morph -= dt;
      if (p.morph <= 0) { p.morph = 0; this.mutatePiece(); }
      return;
    }
    if (this.grounded()) {
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY) this.lock();
    } else {
      this.fallTimer += dt * 1000;
      const iv = this.fallInterval();
      while (this.fallTimer >= iv) {
        this.fallTimer -= iv;
        if (this.grounded()) break;
        p.y++;
        this.lockTimer = 0;
        if (this.softDrop) { this.addScore(1); p.dropped = true; }
      }
    }
  }

  updateFx(dt) {
    const born = [];
    for (const p of this.particles) {
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.vy += (p.grav ?? 14) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.rocket) {
        if (Math.random() < 0.7) born.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5), vy: 1, life: 0.3, max: 0.3, color: '#ffd166', size: 0.07, grav: 2 });
        if (p.y < HIDDEN + 1.5) p.life = 0; // не улетаем за верх стакана
        if (p.life <= 0) { // хлоп — звезда
          const k = 36;
          for (let i = 0; i < k; i++) {
            const a = (i / k) * Math.PI * 2, v = 4 + Math.random() * 2.5, life = 1 + Math.random() * 0.6;
            born.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color: i % 4 ? p.rocket : '#ffffff', size: 0.2, grav: 2.2, star: true });
          }
          born.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.25, max: 0.25, color: '#ffffff', size: 1.4, grav: 0, star: true }); // вспышка
          this.sfx('pop');
        }
      }
    }
    this.particles = this.particles.filter(p => p.life > 0 || p.delay > 0).concat(born);
    for (const t of this.texts) { t.y -= dt * 1.1; t.life -= dt; }
    this.texts = this.texts.filter(t => t.life > 0);
    for (const f of this.flashes) f.life -= dt;
    this.flashes = this.flashes.filter(f => f.life > 0);
    this.shake = Math.max(0, this.shake - dt * 1.6);
  }
}
