// Операции над сеткой. grid[y][x], y = 0 — верх (скрытые ряды), значение — индекс цвета или 0.
import { HIDDEN, DIM, ICE } from './config.js';

export const emptyRow = () => new Array(DIM.W).fill(0);
export const makeGrid = () => Array.from({ length: DIM.HT }, emptyRow);

export function collides(grid, cells, px, py) {
  for (const [cx, cy] of cells) {
    const x = px + cx, y = py + cy;
    if (x < 0 || x >= DIM.W || y >= DIM.HT) return true;
    if (y >= 0 && grid[y][x]) return true;
  }
  return false;
}

export function merge(grid, cells, px, py, color) {
  for (const [cx, cy] of cells) {
    const x = px + cx, y = py + cy;
    if (y >= 0 && y < DIM.HT && x >= 0 && x < DIM.W) grid[y][x] = color;
  }
}

export function fullRows(grid) {
  const rows = [];
  grid.forEach((row, i) => { if (row.every(v => v) && !row.some(v => v >= ICE)) rows.push(i); }); // ряд со льдом ждёт оттепели
  return rows;
}

export function removeRows(grid, rows) {
  const set = new Set(rows);
  const keep = grid.filter((_, i) => !set.has(i));
  while (keep.length < DIM.HT) keep.unshift(emptyRow());
  grid.splice(0, DIM.HT, ...keep);
}

export function removeBottom(grid, n) {
  grid.splice(DIM.HT - n, n);
  for (let i = 0; i < n; i++) grid.unshift(emptyRow());
}

// Сдвиг ряда на dir клеток; клетка, ушедшая за край, теряется.
export function shiftRow(grid, r, dir) {
  const row = grid[r], nr = emptyRow();
  for (let x = 0; x < DIM.W; x++) {
    const nx = x + dir;
    if (nx >= 0 && nx < DIM.W) nr[nx] = row[x];
  }
  grid[r] = nr;
}

export function pushGarbage(grid, color, gap) {
  grid.shift();
  const row = new Array(DIM.W).fill(color);
  row[gap] = 0;
  grid.push(row);
}

export function hiddenFilled(grid) {
  for (let y = 0; y < HIDDEN; y++) if (grid[y].some(v => v)) return true;
  return false;
}

// Сколько видимых рядов сверху полностью свободны.
export function freeRows(grid) {
  let n = 0;
  for (let y = HIDDEN; y < DIM.HT; y++) {
    if (grid[y].some(v => v)) break;
    n++;
  }
  return n;
}

// «Липкая» гравитация: связные куски клеток падают целиком, пока им есть куда.
// Возвращает true, если что-то сдвинулось.
export function chunkGravity(grid) {
  let any = false;
  for (let guard = 0; guard < 3000; guard++) {
    const comp = Array.from({ length: DIM.HT }, () => new Array(DIM.W).fill(-1));
    const comps = [];
    for (let y = 0; y < DIM.HT; y++) for (let x = 0; x < DIM.W; x++) {
      if (!grid[y][x] || comp[y][x] >= 0) continue;
      const id = comps.length, cells = [], stack = [[x, y]];
      comp[y][x] = id;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        cells.push([cx, cy]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || nx >= DIM.W || ny < 0 || ny >= DIM.HT) continue;
          if (grid[ny][nx] && comp[ny][nx] < 0) { comp[ny][nx] = id; stack.push([nx, ny]); }
        }
      }
      comps.push(cells);
    }
    const order = comps.map((c, i) => [i, Math.max(...c.map(p => p[1]))]).sort((a, b) => b[1] - a[1]);
    let moved = false;
    for (const [id] of order) {
      const cells = comps[id];
      const can = cells.every(([x, y]) => y + 1 < DIM.HT && (grid[y + 1][x] === 0 || comp[y + 1][x] === id));
      if (!can) continue;
      const colors = cells.map(([x, y]) => grid[y][x]);
      for (const [x, y] of cells) grid[y][x] = 0;
      cells.forEach(([x, y], i) => { grid[y + 1][x] = colors[i]; });
      moved = any = true;
      break; // карта компонент устарела — пересчитываем
    }
    if (!moved) break;
  }
  return any;
}

// Цунами переворачивает видимую часть стакана вверх дном; потом всё оседает липкой гравитацией.
export function flipVertical(grid) {
  const rows = grid.slice(HIDDEN, DIM.HT).reverse();
  for (let i = 0; i < rows.length; i++) grid[HIDDEN + i] = rows[i];
}
// Крен: каждый ряд зеркалится слева направо.
export function flipHorizontal(grid) {
  for (let y = HIDDEN; y < DIM.HT; y++) grid[y].reverse();
}
