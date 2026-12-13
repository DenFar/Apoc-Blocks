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
};

const SMALL = ['D2', 'I3', 'L3'];
const TETRO = ['I4', 'O4', 'T4', 'S4', 'Z4', 'L4', 'J4'];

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

export class Randomizer {
  constructor(tetroChance) {
    this.tc = tetroChance;
    this.hist = [];
  }
  next() {
    let k;
    for (let i = 0; i < 6; i++) {
      k = Math.random() < this.tc ? pick(TETRO) : pick(SMALL);
      if (!(this.hist[0] === k && this.hist[1] === k)) break; // не больше двух одинаковых подряд
    }
    this.hist.unshift(k);
    this.hist.length = Math.min(this.hist.length, 2);
    return k;
  }
}
