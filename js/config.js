// Общие константы. Над видимыми рядами — 2 скрытых для появления фигур.
export const HIDDEN = 2;
// Размер стакана меняется по режиму (бункер 10×10, рытьё 10×12, ковчег 14×12), поэтому живёт в объекте.
export const DIM = { W: 10, H: 10, HT: 10 + HIDDEN };
export function setRows(h) { DIM.H = h; DIM.HT = h + HIDDEN; }
export function setDims(w, h) { DIM.W = w; setRows(h); }

// Индексы цветов клеток. 0 — пусто.
export const GARBAGE = 8;
export const METEOR = 9;
export const DYN = 10; // шашка динамита, лежащая в стакане
// Лёд (акт II): замёрзшая клетка хранится как ICE + её цвет. Ряд со льдом не сгорает, пока лёд не растает.
export const ICE = 20;
export const baseColor = v => (v >= ICE ? v - ICE : v);
// Акт II: на сколько «уровней» сложности ковчег злее бункера с самого начала (скорость падения и т.п.).
export const ACT2_LEVEL = 6;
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
  '#d7263d', // 10 динамит
];

// Динамит: падает на самую высокую кучу (±1 колонка), через DYN_FUSE с после броска взрывается.
export const DYN_FUSE = 5;   // секунд от броска до взрыва
export const DYN_R = 2;      // обычный радиус взрыва (круг, 13 клеток)
export const DYN_R_BIG = 3;  // «как рванёт»: иногда радиус больше (круг, 29 клеток)
export const DYN_BIG_CHANCE = 0.3; // шанс мощного взрыва; решается в момент взрыва
export const DYN_FALL = 9;   // скорость падения, рядов в секунду
export const DYN_PACK = 3;

// Торпеды (только ковчег): залп из TORP_SHOTS торпед по падающим пентамино. От фигуры остаётся
// кусок из 2, 3 или 4 клеток, а иногда она разлетается в щепки.
export const TORP_SHOTS = 5;
export const TORP_PACK = 3;
export const TORP_OUTCOME = [[2, 0.3], [3, 0.4], [4, 0.2], [0, 0.1]]; // [клеток останется, шанс]
// «Легко» в ковчеге: разгон скорости меньше, пентамино в мешке вдвое меньше.
export const ACT2_LEVEL_EASY = 2;   // пак за деньги; бесплатного нет, кроме одной шашки при знакомстве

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
// В рытье капсулы подряд слабеют: 30, 25, 20, 15, 10, 5, 5… с. Пока азот не действует,
// каждые NITRO_RECOVER_ROWS рядов снимают один шаг штрафа.
export const NITRO_FADE_STEP = 5;
export const NITRO_MIN_SEC = 5;
export const NITRO_RECOVER_ROWS = 5;
export const NITRO_AD = 3;         // за один рекламный ролик
export const NITRO_AD_PER_DAY = 2; // роликов в сутки
export const NITRO_PACK = 10;      // пак за деньги

// Колесо фортуны: 12 равных секторов, шанс каждого — 1/12. Только бесплатно и за рекламу, никогда за деньги.
// t: res — ресурсы, nitro — азот, cap — капсула времени.
export const WHEEL = [
  { t: 'res', n: 30 }, { t: 'nitro', n: 1 }, { t: 'res', n: 50 }, { t: 'cap', n: 1 },
  { t: 'res', n: 100 }, { t: 'dyn', n: 1, jackpot: true }, { t: 'res', n: 75 }, { t: 'nitro', n: 1 },
  { t: 'res', n: 300 }, { t: 'nitro', n: 2 }, { t: 'torp', n: 1 }, { t: 'cap', n: 1 },
];
export const WHEEL_FREE = 1;   // бесплатных прокруток в сутки
export const WHEEL_ADS = 5;    // ещё столько — по ролику за каждую
export const CAPSULE_PACK = 3;
// Капсул на одну миссию: первая — из запаса или за рекламу, вторая — только из запаса или покупкой.
// Больше нельзя: отсрочку купить можно, победу — нет.
export const CAPSULES_PER_MISSION = 2; // пак капсул времени за деньги

// Принудительная реклама между миссиями — только для тех, кто не покупает и не смотрит ролики за награду.
export const FORCED_AD = {
  graceMissions: 4,        // первые миссии после установки (по всем слотам) — без неё
  everyMissions: 3,        // не чаще раза в столько миссий
  minGapMin: 4,            // и не чаще раза в столько минут
  amnestyHours: 2,         // «два ролика подряд» — столько часов без неё; таймер идёт и когда игра закрыта
  maxDebt: 5,              // после проигрыша ролик не показываем, а записываем в долг (не больше стольких)
};

export const DIFF = {
  easy:   { name: 'Легко',     penalty: 'none',   score: 1,   fall: [950, 7, 8, 320],   fill: 85, gap: 13, first: 15, interval: 1.35, speedup: 0.1,  boostAt: 0.85 },
  normal: { name: 'Нормально', penalty: 'damage', score: 1.5, fall: [800, 10, 13, 240], fill: 65, gap: 10, first: 12, interval: 1.15, speedup: 0.18, boostAt: 0.75 },
  hard:   { name: 'Сложно',    penalty: 'full',   score: 2.5, fall: [640, 20, 30, 180], fill: 50, gap: 8,  first: 9,  interval: 1,    speedup: 0.35, boostAt: 0.7 },
};
