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

// Уровни сложности. score — множитель очков (ресурсы считаются от очков без множителя).
// fall: [старт мс, −мс за линию, −мс за миссию, минимум мс]. fill — секунд до полной тревоги.
// gap — минимальная пауза между катаклизмами, first — до первого, interval — множитель паузы,
// speedup — насколько тревога ускоряет падение, boostAt — порог «катаклизмы злее».
// penalty — что бывает за проигрыш: none; damage — одна защита не работает следующую миссию; full — плюс 10% ресурсов на ремонт.
export const LOSS_RES_SHARE = 0.1;
export const LOSS_GRACE_STREAK = 3; // каждый такой по счёту проигрыш подряд — без последствий
// Капсула жидкого азота: на сколько секунд и во сколько раз медленнее падение.
export const NITRO_SEC = 30;
export const NITRO_SLOW = 1.6;
export const NITRO_DAILY = 2;      // бесплатно раз в сутки
export const NITRO_AD = 3;         // за один рекламный ролик
export const NITRO_AD_PER_DAY = 2; // роликов в сутки
export const NITRO_PACK = 10;      // пак за деньги

export const DIFF = {
  easy:   { name: 'Легко',     penalty: 'none',   score: 1,   fall: [950, 7, 8, 320],   fill: 85, gap: 13, first: 15, interval: 1.35, speedup: 0.1,  boostAt: 0.85 },
  normal: { name: 'Нормально', penalty: 'damage', score: 1.5, fall: [800, 10, 13, 240], fill: 65, gap: 10, first: 12, interval: 1.15, speedup: 0.18, boostAt: 0.75 },
  hard:   { name: 'Сложно',    penalty: 'full',   score: 2.5, fall: [640, 20, 30, 180], fill: 50, gap: 8,  first: 9,  interval: 1,    speedup: 0.35, boostAt: 0.7 },
};
