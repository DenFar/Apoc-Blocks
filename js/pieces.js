// Фигуры от 2 до 4 клеток. В акте I основа — домино и тримино, тетрамино — редкость.
export const SHAPES = {
  D2: { cells: [[0, 0], [1, 0]], color: 1 },
  I3: { cells: [[0, 0], [1, 0], [2, 0]], color: 4 },
  L3: { cells: [[0, 0], [0, 1], [1, 1]], color: 3 },
  I4: { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], color: 7 },
  O4: { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], color: 2 },
  T4: { cells: [[0, 0], [1, 0], [2, 0], [1, 1]], color: 5 },
  S4: { cells: [[1, 0], [2, 0], [0, 1], [1, 1]], color: 6 },
  Z4: { cells: [[0, 0], [1, 0], [1, 1], [2, 1]], color: 1 },
  L4: { cells: [[0, 0], [1, 0], [2, 0], [0, 1]], color: 6 },
  J4: { cells: [[0, 0], [1, 0], [2, 0], [2, 1]], color: 4 },
  // Пентамино — с акта II, в широком стакане ковчега.
  I5: { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], color: 7 },
  L5: { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1]], color: 6 },
  J5: { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]], color: 4 },
  P5: { cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], color: 5 },
  T5: { cells: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], color: 2 },
  U5: { cells: [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]], color: 3 },
  V5: { cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], color: 1 },
  N5: { cells: [[1, 0], [1, 1], [0, 2], [1, 2], [0, 3]], color: 6 },
};

const SMALL = ['D2', 'I3', 'L3'];
const TETRO = ['I4', 'O4', 'T4', 'S4', 'Z4', 'L4', 'J4'];
const PENTO = ['I5', 'L5', 'J5', 'P5', 'T5', 'U5', 'V5', 'N5'];
const PENTO_EASY = ['I5', 'L5', 'P5', 'U5']; // самые покладистые

export function normalize(cells) {
  const mx = Math.min(...cells.map(c => c[0]));
  const my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]);
}

export function bounds(cells) {
  const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
  return { w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 };
}

// По часовой на экране (y вниз).
export function rotateCW(cells) {
  return normalize(cells.map(([x, y]) => [-y, x]));
}

const pick = a => a[Math.floor(Math.random() * a.length)];

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// mode 'small' — только мелочь (обучение).
// mode 'full' — «мешок» из всех 10 фигур: каждая выпадает ровно раз за 10, мелких ~треть.
export class Randomizer {
  constructor(mode = 'full') {
    this.mode = mode;
    this.bag = [];
    this.hist = [];
  }
  next() {
    let k;
    if (this.mode === 'small') {
      for (let i = 0; i < 6; i++) {
        k = pick(SMALL);
        if (!(this.hist[0] === k && this.hist[1] === k)) break; // не больше двух одинаковых подряд
      }
    } else {
      if (!this.bag.length) {
        this.bag = shuffle(this.mode === 'ark' ? [...SMALL, ...TETRO, ...PENTO] : this.mode === 'arkEasy' ? [...SMALL, ...TETRO, ...PENTO_EASY] : [...SMALL, ...TETRO]); // ковчег: 18 фигур, пентамино почти половина; на «Легко» — 4 из 14
        const n = this.bag.length;
        if (this.bag[n - 1] === this.hist[0]) [this.bag[0], this.bag[n - 1]] = [this.bag[n - 1], this.bag[0]];
      }
      k = this.bag.pop();
    }
    this.hist.unshift(k);
    this.hist.length = Math.min(this.hist.length, 2);
    return k;
  }
}
