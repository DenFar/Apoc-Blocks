// Общие константы. Стакан акта I: 10×10 видимых рядов + 2 скрытых сверху для появления фигур.
export const W = 10;
export const H = 10;
export const HIDDEN = 2;
export const HT = H + HIDDEN;

// Индексы цветов клеток. 0 — пусто.
export const GARBAGE = 8;
export const METEOR = 9;
export const COLORS = [
  null,
  '#ff6b6b', // 1 коралловый
  '#ffd93d', // 2 жёлтый
  '#6bcb77', // 3 зелёный
  '#4d96ff', // 4 синий
  '#c77dff', // 5 фиолетовый
  '#ff9f43', // 6 оранжевый
  '#2ec4b6', // 7 бирюзовый
  '#8a8f9e', // 8 мусор
  '#7a4a3a', // 9 метеорит
];
