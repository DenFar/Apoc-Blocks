// Катаклизмы акта I. У каждого: предупреждение (warn, сек) → активная фаза.
// Во время активной фазы и 4 секунды после неё очки за линии удваиваются.
import { W, HIDDEN, GARBAGE, METEOR, DIM } from './config.js';
import * as B from './board.js';

export const CAT_INFO = {
  quake:     { name: 'Землетрясение',     color: '#e0a83a', icon: 'quake',     hint: 'Ряды сдвинутся, незакреплённое осыплется' },
  radiation: { name: 'Радиация',          color: '#8cff3a', icon: 'radiation', hint: 'Выжжет случайные клетки' },
  meteors:   { name: 'Метеоритный дождь', color: '#ff8a3d', icon: 'meteor',    hint: 'Метеориты упадут в отмеченные колонки' },
  magma:     { name: 'Магма',             color: '#ff4d1f', icon: 'magma',     hint: 'Затопит низ, потом сожжёт ряды без очков' },
  garbage:   { name: 'Выброс снизу',      color: '#a8adb8', icon: 'garbage',   hint: 'Снизу поднимутся мусорные ряды' },
  anomaly:   { name: 'Гравитационная аномалия', color: '#b388ff', icon: 'anomaly', hint: 'Фигуры вылетают как попало и перестраиваются на лету' },
};

// Миссия 1: землетрясение и радиация, дальше по одной новой угрозе за миссию.
// С какой миссии (индекс с нуля) встречается угроза. Новая — раз в две миссии, чтобы успевать строить защиту.
export const UNLOCK_AT = { quake: 0, radiation: 5, meteors: 10, magma: 15, garbage: 20, anomaly: 25 };
export const UNLOCK = Object.keys(UNLOCK_AT);
export const availableFor = m => UNLOCK.filter(k => UNLOCK_AT[k] <= m);
export const newThreatFor = m => (m > 0 && UNLOCK.find(k => UNLOCK_AT[k] === m)) || null;
// Через сколько миссий следующая новая угроза (null — все уже известны).
export const nextThreatIn = m => { const n = UNLOCK.map(k => UNLOCK_AT[k]).filter(i => i > m); return n.length ? Math.min(...n) - m : null; };
// Миссия, с которой видны все угрозы акта (для бесконечного режима).
export const LAST_UNLOCK = Math.max(...Object.values(UNLOCK_AT));

const rint = n => Math.floor(Math.random() * n);
const pick = a => a[rint(a.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function quakeShift(g, nrows) {
  const cand = [];
  for (let y = HIDDEN; y < DIM.HT; y++) if (g.grid[y].some(v => v)) cand.push(y);
  for (const r of shuffle(cand).slice(0, nrows)) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const edge = dir < 0 ? 0 : W - 1;
    if (g.grid[r][edge]) g.burst(edge + 0.5, r + 0.5, g.grid[r][edge], 5);
    B.shiftRow(g.grid, r, dir);
  }
  if (B.chunkGravity(g.grid)) g.sfx('thud');
  g.fixOverlap();
  g.pendingLineCheck = true;
}

function zap(g, d) {
  const p = g.piece;
  if (d.pieceHit && p && p.cells.length > 1) {
    d.pieceHit = false;
    const [x, y] = g.removePieceCell(rint(p.cells.length));
    g.flashes.push({ x, y, life: 0.5, color: '#b6ff6a' });
    g.burst(x + 0.5, y + 0.5, '#9dff4a', 8);
    g.sfx('zap');
    return;
  }
  const collect = from => {
    const out = [];
    for (let y = from; y < DIM.HT; y++) for (let x = 0; x < W; x++) if (g.grid[y][x]) out.push([x, y]);
    return out;
  };
  let cells = collect(HIDDEN + Math.floor(DIM.H / 2)); // по задумке бьёт по нижней части
  if (!cells.length) cells = collect(HIDDEN);
  if (!cells.length) return;
  const [x, y] = pick(cells);
  g.grid[y][x] = 0;
  g.flashes.push({ x, y, life: 0.5, color: '#b6ff6a' });
  g.burst(x + 0.5, y + 0.5, '#9dff4a', 8);
  g.sfx('zap');
}

function pieceAt(g, x, y) {
  const p = g.piece;
  return !!p && p.cells.some(([cx, cy]) => p.x + cx === x && p.y + cy === y);
}

function hitsPiece(g, cells, px, py) {
  const p = g.piece;
  if (!p) return false;
  const set = new Set(p.cells.map(([cx, cy]) => (p.x + cx) + ',' + (p.y + cy)));
  return cells.some(([cx, cy]) => set.has((px + cx) + ',' + (py + cy)));
}

// При ударе метеорит рассыпается: каждый обломок падает по своей колонке до первой опоры.
// Так он засыпает верх стакана, а не висит целым куском над дырами.
function landMeteor(g, mt) {
  const cells = mt.cells.map(([cx, cy]) => [mt.x + cx, mt.y + cy]).sort((a, b) => b[1] - a[1]);
  for (let [x, y] of cells) {
    if (y < 0) continue;
    while (y + 1 < DIM.HT && !g.grid[y + 1][x] && !pieceAt(g, x, y + 1)) y++;
    if (y < HIDDEN || g.grid[y][x]) continue; // сгорел в атмосфере — над стаканом не копим
    g.grid[y][x] = METEOR;
    g.burst(x + 0.5, y + 0.5, '#ff8a3d', 6);
  }
  g.shake = Math.max(g.shake, 0.35);
  g.sfx('impact');
  g.pendingLineCheck = true;
  mt.state = 'done';
}

const DEFS = {
  anomaly: {
    warn: 3.5,
    safe: () => true,
    warnStart(g) { g.sfx('anomWarn'); },
    begin(g, m) {
      const l = g.lvl('anchor');
      g.startAnomaly([7, 6, 5, 4][l] + (m.boost ? 2 : 0), [0.6, 0.5, 0.4, 0.3][l] + (m.boost ? 0.15 : 0));
    },
    update(g, m) {
      const p = g.piece;
      const busy = p && (p.morph > 0 || p.morphAt);
      return (!g.anom || g.anom.left <= 0) && !busy || m.data.t > 45;
    },
    finish(g) { g.anom = null; },
  },

  quake: {
    warn: 3.5,
    safe: f => f >= 3,
    warnStart(g) { g.sfx('rumbleWarn'); },
    warnUpdate(g, m) { g.shake = Math.max(g.shake, 0.04 + 0.14 * (1 - m.t / 3.5)); },
    begin(g, m) {
      const l = g.lvl('stab');
      m.data.times = l >= 2 ? [0.6] : [0.5, 1.5];
      m.data.rows = [3, 2, 2, 1][l] + (m.boost ? 1 : 0);
      m.data.i = 0;
      g.sfx('quake');
    },
    update(g, m) {
      const d = m.data;
      if (d.t < 2.1) g.shake = Math.max(g.shake, 0.7);
      while (d.i < d.times.length && d.t >= d.times[d.i]) { quakeShift(g, d.rows); d.i++; }
      return d.t >= 2.4;
    },
  },

  radiation: {
    warn: 4,
    safe: () => true,
    warnUpdate(g, m, dt) { if (Math.random() < (1.5 + (4 - m.t) * 5) * dt) g.sfx('geiger'); },
    begin(g, m) {
      const l = g.lvl('shield');
      m.data.hits = [4, 3, 2, 1][l] + (g.mission >= 4 ? 1 : 0) + (m.boost ? 2 : 0);
      m.data.next = 0.25;
      m.data.pieceHit = Math.random() < 0.35;
      m.data.doneAt = null;
    },
    update(g, m, dt) {
      const d = m.data;
      if (Math.random() < 30 * dt) g.sfx('geiger');
      d.next -= dt;
      if (d.hits > 0 && d.next <= 0) {
        d.next = 0.4;
        d.hits--;
        zap(g, d);
        if (d.hits === 0) d.doneAt = d.t + 0.5;
      }
      if (d.doneAt !== null && d.t >= d.doneAt) {
        if (B.chunkGravity(g.grid)) g.sfx('thud');
        g.fixOverlap();
        g.pendingLineCheck = true;
        return true;
      }
      return false;
    },
  },

  magma: {
    warn: 4,
    safe: f => f >= 4,
    warnUpdate(g, m, dt) { if (Math.random() < 3 * dt) g.sfx('bubble'); },
    begin(g, m) {
      const l = g.lvl('drain');
      m.data.rows = Math.min(4, [3, 2, 2, 1][l] + (m.boost ? 1 : 0));
      m.data.hold = [8, 7, 6, 5][l];
      m.data.burnT = null;
      g.sfx('lava');
    },
    update(g, m, dt) {
      const d = m.data;
      if (d.burnT === null) {
        m.magma = d.rows * Math.min(1, d.t / 1.5);
        if (Math.random() < 2.5 * dt) g.sfx('bubble');
        if (d.t >= 1.5 + d.hold) {
          for (let y = DIM.HT - d.rows; y < DIM.HT; y++) for (let x = 0; x < W; x++) {
            if (g.grid[y][x]) g.burst(x + 0.5, y + 0.5, '#ffb02e', 3);
          }
          B.removeBottom(g.grid, d.rows);
          g.sfx('burn');
          g.addText(W / 2, DIM.HT - d.rows - 0.5, 'Сгорело рядов: ' + d.rows, '#ff9a5c');
          g.shake = Math.max(g.shake, 0.4);
          d.burnT = d.t;
        }
        return false;
      }
      m.magma = d.rows * Math.max(0, 1 - (d.t - d.burnT) / 0.7);
      return m.magma <= 0;
    },
  },

  garbage: {
    warn: 3,
    safe: f => f >= 5,
    warnUpdate(g, m, dt) { g.shake = Math.max(g.shake, 0.06); if (Math.random() < 2 * dt) g.sfx('creak'); },
    begin(g, m) {
      const l = g.lvl('drain');
      m.data.n = [2, 2, 1, 1][l] + (m.boost ? 1 : 0);
      m.data.done = 0;
      m.data.gap = rint(W);
    },
    update(g, m) {
      const d = m.data;
      while (d.done < d.n && d.t >= d.done * 0.35) {
        B.pushGarbage(g.grid, GARBAGE, d.gap);
        d.done++;
        g.sfx('thump');
        g.shake = Math.max(g.shake, 0.35);
        const p = g.piece;
        if (p && B.collides(g.grid, p.cells, p.x, p.y) && !B.collides(g.grid, p.cells, p.x, p.y - 1)) p.y--;
        g.fixOverlap();
        if (B.hiddenFilled(g.grid)) { g.gameOver(); return true; }
      }
      return d.done >= d.n && d.t >= d.n * 0.35 + 0.3;
    },
  },

  meteors: {
    warn: 3.5,
    safe: f => f >= 4,
    warnStart(g, m) {
      const l = g.lvl('net');
      const n = Math.min(6, [3, 2, 2, 1][l] + Math.floor(g.mission / 3) + (m.boost ? 1 : 0));
      const shapes = [[[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1]]];
      m.meteors = [];
      const cols = new Set();
      for (let i = 0; i < n; i++) {
        const cells = pick(shapes);
        const w = Math.max(...cells.map(c => c[0])) + 1;
        const x = rint(W - w + 1);
        cells.forEach(([cx]) => cols.add(x + cx));
        m.meteors.push({ cells, x, y: -3, fy: -3, delay: i * 0.4, state: 'wait' });
      }
      m.marks = [...cols];
      g.sfx('whistleWarn');
    },
    begin() {},
    update(g, m, dt) {
      let all = true;
      for (const mt of m.meteors) {
        if (mt.state === 'done') continue;
        all = false;
        if (mt.delay > 0) { mt.delay -= dt; continue; }
        if (mt.state === 'wait') { mt.state = 'fall'; g.sfx('whistle'); }
        mt.fy += 20 * dt;
        const target = Math.floor(mt.fy);
        while (mt.y < target) {
          const ny = mt.y + 1;
          if (B.collides(g.grid, mt.cells, mt.x, ny)) { landMeteor(g, mt); break; }
          if (hitsPiece(g, mt.cells, mt.x, ny)) {
            // Метеорит сгорает о падающую фигуру: ей не вредит, игроку — бонус.
            for (const [cx, cy] of mt.cells) {
              g.burst(mt.x + cx + 0.5, mt.y + cy + 0.5, '#ffd166', 10);
              g.flashes.push({ x: mt.x + cx, y: mt.y + cy, life: 0.5, color: '#fff3b0' });
            }
            const bonus = g.addScore(50 * mt.cells.length);
            g.addText(mt.x + 1, mt.y + 1, 'Сбит! +' + bonus, '#ffd166');
            g.shake = Math.max(g.shake, 0.2);
            g.sfx('intercept');
            mt.state = 'done';
            break;
          }
          mt.y = ny;
        }
      }
      if (all) { m.marks = []; return true; }
      return false;
    },
  },
};

export class CataclysmManager {
  constructor(g) {
    this.g = g;
    this.reset();
    this.base = g.d.first + (g.mission === 0 ? 4 : 0); // первый катаклизм — зависит от сложности; в первой миссии чуть позже
    // Новая угроза этой миссии встретится минимум дважды подряд, чтобы игрок успел её понять.
    this.introId = g.isTutorial || g.endless ? null : UNLOCK.find(k => UNLOCK_AT[k] === g.mission) || null;
    this.introLeft = this.introId ? 2 : 0;
  }

  reset() {
    this.phase = 'idle';
    this.cur = null;
    this.curId = null;
    this.wait = 0;
    this.base = 10;
    this.boost = false;
    this.t = 0;
    this.data = {};
    this.magma = 0;
    this.meteors = [];
    this.marks = [];
  }

  interval() { return (Math.max(11, 22 - this.g.mission * 1.2) + Math.random() * 5) * this.g.d.interval * (this.g.mission === 0 ? 1.2 : 1); }

  // Пауза до следующего катаклизма сжимается к 8 с по мере роста тревоги.
  threshold() { const gap = this.g.d.gap; return gap + Math.max(0, this.base - gap) * (1 - this.g.pressure); }

  update(dt) {
    if (this.phase === 'idle') {
      if (this.g.isTutorial) return; // в обучении катаклизмы вызываются по сценарию
      this.wait += dt;
      if (this.wait >= this.threshold()) this.pick();
    } else if (this.phase === 'warn') {
      this.t -= dt;
      this.cur.warnUpdate?.(this.g, this, dt);
      if (this.t <= 0) {
        this.phase = 'active';
        this.data.t = 0;
        this.cur.begin(this.g, this);
      }
    } else if (this.phase === 'active') {
      this.data.t += dt;
      if (this.cur.update(this.g, this, dt)) this.end();
    }
  }

  pick(forced) {
    const free = this.g.freeRows();
    let id = forced;
    if (!id && this.introLeft > 0 && DEFS[this.introId].safe(free)) id = this.introId;
    if (!id) {
      const safe = (this.g.threats || availableFor(this.g.mission)).filter(k => DEFS[k].safe(free));
      if (!safe.length) { this.wait = Math.max(0, this.threshold() - 3); return; } // стакан почти полон — не добиваем игрока
      const fresh = safe.filter(k => k !== this.last); // не повторяем подряд, если есть из чего выбрать
      id = pick(fresh.length ? fresh : safe);
    }
    this.curId = id;
    this.cur = DEFS[id];
    this.phase = 'warn';
    this.t = this.cur.warn;
    this.data = {};
    this.boost = this.g.boosted;
    this.g.sfx('alarm');
    this.g.onEvent('warn', id);
    this.cur.warnStart?.(this.g, this);
  }

  end() {
    if (this.g.state === 'over') return;
    this.cur?.finish?.(this.g, this);
    this.phase = 'idle';
    this.g.multUntil = this.g.time + 4;
    this.g.onEvent('catEnd', this.curId);
    this.g.calm();
    if (this.curId === this.introId && this.introLeft > 0) this.introLeft--;
    this.last = this.curId;
    this.cur = null;
    this.curId = null;
    this.magma = 0;
    this.marks = [];
    this.wait = 0;
    this.base = this.introLeft > 0 ? 10 + Math.random() * 3 : this.interval();
  }

  force(id) { if (this.phase === 'idle') this.pick(id); }
}
