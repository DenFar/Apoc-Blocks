// Одна партия (миссия): стакан, падающая фигура, очки, катаклизмы.
import { W, H, HIDDEN, HT } from './config.js';
import * as B from './board.js';
import { SHAPES, rotateCW, bounds, normalize, Randomizer } from './pieces.js';
import { CataclysmManager } from './cataclysms.js';

const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]];
const LOCK_DELAY = 0.5;
const LINE_POINTS = [0, 100, 300, 600, 1000, 1500];
export const PRESSURE_FILL_SEC = 50;   // от нуля до максимума без линий
export const PRESSURE_BOOST = 0.7;     // выше — катаклизмы получают +1 к силе
const RELIEF = 0.25, RELIEF_X2 = 0.12; // сколько снимает одна линия (обычная / под ×2)

export class Game {
  constructor({ mission = 0, modules = {}, sfx = () => {}, onEnd = () => {} } = {}) {
    this.mission = mission;
    this.mods = modules;
    this.sfx = sfx;
    this.onEnd = onEnd;
    this.grid = B.makeGrid();
    this.rand = new Randomizer(Math.min(0.16, 0.04 + mission * 0.02));
    this.queue = [this.rand.next(), this.rand.next(), this.rand.next()];
    this.score = 0;
    this.lines = 0;
    this.target = Math.min(24, 10 + 2 * mission);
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
    this.piece = null;
    // Тревога 0..1: растёт со временем, падает за собранные линии.
    // Чем выше, тем чаще и злее катаклизмы и тем быстрее падают фигуры.
    this.pressure = 0;
    this.cat = new CataclysmManager(this);
    this.spawn();
  }

  lvl(id) { return this.mods[id] || 0; }
  get multActive() { return this.cat.phase === 'active' || this.time < this.multUntil; }
  freeRows() { return B.freeRows(this.grid); }

  get boosted() { return this.pressure >= PRESSURE_BOOST; }

  fallInterval() {
    const byProgress = Math.max(200, 850 - this.lines * 25 - this.mission * 35);
    const base = Math.max(140, byProgress * (1 - 0.35 * this.pressure));
    return this.softDrop ? Math.min(base, 45) : base;
  }

  spawn() {
    const key = this.queue.shift();
    this.queue.push(this.rand.next());
    const s = SHAPES[key];
    const cells = s.cells.map(c => [...c]);
    const b = bounds(cells);
    this.piece = { key, cells, color: s.color, x: Math.floor((W - b.w) / 2), y: HIDDEN - b.h + 1, rot: 0 };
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
    if (!this.piece || this.pieceCollides(d, 0)) return false;
    this.piece.x += d;
    this.sfx('move');
    this.onMoved();
    return true;
  }

  rotate() {
    const p = this.piece;
    if (!p) return false;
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
        this.onMoved();
        return true;
      }
    }
    return false;
  }

  softStep() {
    if (!this.piece || this.grounded()) return;
    this.piece.y++;
    this.score += 1;
    this.lockTimer = 0;
  }

  hardDrop() {
    const p = this.piece;
    if (!p) return;
    let d = 0;
    while (!this.pieceCollides(0, 1)) { p.y++; d++; }
    this.score += d * 2;
    this.sfx('drop');
    this.shake = Math.max(this.shake, 0.25);
    for (const [cx, cy] of p.cells) this.burst(p.x + cx + 0.5, p.y + cy + 1, '#cfc6b8', 2);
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
    for (const r of rows) for (let x = 0; x < W; x++) this.burst(x + 0.5, r + 0.5, this.grid[r][x], 3);
    B.removeRows(this.grid, rows);
    const mult = this.multActive ? 2 : 1;
    const pts = LINE_POINTS[Math.min(n, 5)] * mult;
    this.score += pts;
    this.lines += n;
    this.pressure = Math.max(0, this.pressure - n * (mult > 1 ? RELIEF_X2 : RELIEF));
    const cy = rows.reduce((a, b) => a + b, 0) / n + 0.5;
    this.addText(W / 2, cy, (mult > 1 ? '×2  ' : '') + '+' + pts, mult > 1 ? '#ffcf33' : '#ffffff');
    this.clearRows = null;
    this.state = 'play';
    if (this.lines >= this.target) return this.win();
    if (this.spawnAfterClear) {
      if (B.hiddenFilled(this.grid)) return this.gameOver();
      this.spawn();
    } else {
      this.fixOverlap();
    }
  }

  win() {
    this.state = 'won';
    this.piece = null;
    this.sfx('win');
    this.onEnd({ win: true, score: this.score, lines: this.lines });
  }

  gameOver() {
    if (this.state === 'over') return;
    this.state = 'over';
    this.sfx('over');
    this.shake = 0.6;
    this.onEnd({ win: false, score: this.score, lines: this.lines });
  }

  // Капсула времени: пустой стакан, очки и линии сохраняются.
  useCapsule() {
    this.capsuleUsed = true;
    this.grid = B.makeGrid();
    this.pressure = Math.min(this.pressure, 0.3);
    this.cat.reset();
    this.state = 'play';
    this.piece = null;
    this.spawn();
    this.addText(W / 2, HIDDEN + H / 2, 'Время отмотано!', '#7fdcff');
  }

  // Если катаклизм загнал клетки стакана внутрь падающей фигуры — фигура их раздавливает.
  fixOverlap() {
    const p = this.piece;
    if (!p) return;
    for (const [cx, cy] of p.cells) {
      const x = p.x + cx, y = p.y + cy;
      if (y >= 0 && y < HT && this.grid[y][x]) {
        this.burst(x + 0.5, y + 0.5, this.grid[y][x], 4);
        this.grid[y][x] = 0;
      }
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
    this.pressure = Math.min(1, this.pressure + dt / PRESSURE_FILL_SEC);
    this.cat.update(dt);
    if (this.state !== 'play') return;
    if (this.pendingLineCheck) {
      this.pendingLineCheck = false;
      if (this.startClear(false)) return;
    }
    const p = this.piece;
    if (!p) return;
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
        if (this.softDrop) this.score += 1;
      }
    }
  }

  updateFx(dt) {
    for (const p of this.particles) { p.vy += 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const t of this.texts) { t.y -= dt * 1.1; t.life -= dt; }
    this.texts = this.texts.filter(t => t.life > 0);
    for (const f of this.flashes) f.life -= dt;
    this.flashes = this.flashes.filter(f => f.life > 0);
    this.shake = Math.max(0, this.shake - dt * 1.6);
  }
}
