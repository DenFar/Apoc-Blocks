// Обучение: короткая миссия по шагам. Проиграть нельзя, катаклизм один и показательный.
import { DIM } from './config.js';

function clearGrid(g) { for (const row of g.grid) row.fill(0); }

// Ряд у дна с дыркой под домино.
function presetRow(g, y, gapFrom = 4, gapLen = 2) {
  const colors = [1, 3, 4, 5, 6, 7, 2];
  for (let x = 0; x < DIM.W; x++) g.grid[y][x] = (x >= gapFrom && x < gapFrom + gapLen) ? 0 : colors[(x + y) % colors.length];
}

function giveDomino(g) {
  g.piece = null;
  g.queue.unshift(g.itemOf('D2'));
  g.spawn();
}

const STEPS = [
  { id: 'move', need: 3, text: 'Двигай фигуру: ◀ ▶ или веди пальцем по стакану.' },
  { id: 'rotate', need: 2, text: 'Поверни: ⟳ или короткий тап по стакану.' },
  { id: 'drop', need: 1, text: 'Ускорь падение: держи ▼ или тяни пальцем вниз. ⤓ или резкий свайп — сбросить сразу.' },
  {
    id: 'line', need: 1, text: 'Заполни ряд целиком — он исчезнет. Положи фигуру в дырку.',
    setup(g) { clearGrid(g); presetRow(g, DIM.HT - 1); giveDomino(g); },
  },
  {
    id: 'quake', text: 'Перед катаклизмом мигает рамка и идёт отсчёт — успей подготовиться.',
    setup(g) {
      clearGrid(g);
      for (let x = 0; x < DIM.W; x++) if (x % 3) g.grid[DIM.HT - 1][x] = 1 + (x % 7);
      for (let x = 2; x < 8; x++) if (x % 2) g.grid[DIM.HT - 2][x] = 4;
      g.cat.force('quake');
    },
  },
  {
    id: 'line', need: 1, text: 'После катаклизма линии дают ×2. Собери линию, пока горит ×2!',
    setup(g) { clearGrid(g); presetRow(g, DIM.HT - 1, 3); g.multUntil = g.time + 20; giveDomino(g); },
  },
];

export class Tutorial {
  constructor(g) {
    this.g = g;
    this.i = -1;
    this.count = 0;
    this.wait = null;
    this.done = false;
    this.next();
  }

  get total() { return STEPS.length; }
  get text() { return this.wait !== null && !this.done ? 'Отлично!' : STEPS[this.i]?.text || ''; }

  next() {
    this.i++;
    this.count = 0;
    this.wait = null;
    this.sawActive = false;
    this.landed = 0;
    if (this.i >= STEPS.length) { this.done = true; this.g.win(); return; }
    STEPS[this.i].setup?.(this.g);
  }

  event(type, n = 1) {
    const s = STEPS[this.i];
    if (this.done || this.wait !== null || !s) return;
    if (s.id === 'drop' && type === 'land' && ++this.landed >= 2) { this.wait = 0.9; return; } // не застрять навсегда
    if (s.id !== type) return;
    this.count += n;
    if (this.count >= s.need) this.wait = 0.9;
  }

  update(dt) {
    if (this.done) return;
    const s = STEPS[this.i];
    if (s.id === 'quake') {
      if (this.g.cat.phase === 'active') this.sawActive = true;
      if (this.sawActive && this.g.cat.phase === 'idle' && this.wait === null) this.wait = 1.2;
    }
    if (this.wait !== null) {
      this.wait -= dt;
      if (this.wait <= 0) this.next();
    }
  }
}
