// Сохранение (3 слота) и постройки бункера.
// Тестовые сборки (например, «сразу акт II») хранят сохранения отдельно, чтобы не трогать основную игру.
const PFX = (typeof window !== 'undefined' && window.__SAVE_PREFIX) || 'apocblocks';
const OLD_KEY = 'apocblocks.save.v1'; // до слотов — переносится в слот 1
const META_KEY = `${PFX}.meta`;
const slotKey = n => `${PFX}.slot.${n}`;
export const SLOTS = 3;
// Версия формата сохранения. Меняешь формат — поднимай версию и добавляй шаг в migrate().
// Правило: миграция только добавляет и пересчитывает, но никогда не отнимает у игрока прогресс.
export const SAVE_VERSION = 1;

function migrate(s) {
  const v = s.v || 0;
  // v0 → v1: до версий; все нужные поля уже дополняются значениями по умолчанию при загрузке.
  if (v < 1) s.v = 1;
  return s;
}

export const MODULES = [
  { id: 'shield', threats: ['radiation'], name: 'Свинцовая обшивка',      desc: 'Радиация выжигает меньше клеток',          icon: 'radiation' },
  { id: 'stab',   threats: ['quake'], name: 'Стабилизаторы',          desc: 'Землетрясение сдвигает меньше рядов',      icon: 'quake' },
  { id: 'drain',  threats: ['magma', 'garbage'], name: 'Дренаж и затворы',       desc: 'Магма и выбросы снизу слабее',            icon: 'magma' },
  { id: 'net',    threats: ['meteors'], name: 'Противометеорная сетка', desc: 'Меньше метеоритов',                        icon: 'meteor' },
  { id: 'anchor', threats: ['anomaly'], name: 'Гравитационный якорь',   desc: 'Аномалия короче, фигуры реже перестраиваются', icon: 'anomaly' },
];
export const COSTS = [600, 1500, 3000];

// Акт II. В океане все угрозы новые — у каждой своя постройка.
export const ARK_MODULES = [
  { id: 'pumps',   threats: ['flood'],   name: 'Трюмные помпы',       desc: 'Муть мельче, кораллы нарастают дольше',        icon: 'flood' },
  { id: 'keel',    threats: ['storm'],   name: 'Тяжёлый киль',        desc: 'Ураган короче, порывы реже',                   icon: 'storm' },
  { id: 'boiler',  threats: ['ice'],     name: 'Котельная',           desc: 'Замерзает меньше клеток, лёд тает быстрее',    icon: 'ice' },
  { id: 'harpoon', threats: ['shark'],   name: 'Гарпунная пушка',     desc: 'Мегалодон кусает реже и чаще уходит после первого укуса', icon: 'shark' },
  { id: 'ballast', threats: ['tsunami'], name: 'Балластные цистерны', desc: 'Цунами чаще только кренит, а не переворачивает', icon: 'tsunami' },
]
export const ARK_COSTS = [800, 2000, 4000];
export const modulesFor = act => (act === 2 ? ARK_MODULES : MODULES);
export const costsFor = act => (act === 2 ? ARK_COSTS : COSTS);
export const MAX_LVL = 3;

export function defaults() {
  return { act: 1, bunker: null, res: 0, mission: 0, modules: { shield: 0, stab: 0, drain: 0, net: 0, anchor: 0 }, best: 0, pure: true, tutorialRewarded: false, diff: 'normal', hardOnly: true, nitro: 0, nitroDay: '', nitroAds: 0, nitroUsed: 0, capsulesUsed: 0, ach: [], diffsUsed: [], damaged: null, lossStreak: 0, capsules: 0, dynamite: 0, torpedoes: 0, torpGift: false, dynGift: false, nitroIntro: false, capGift: false, dynUsed: 0, seen: [], met: [], digBest: 0, digTotal: 0 };
}

function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* хранилище недоступно */ } }

// Общие настройки: текущий слот, звук, видел ли игрок приветствие.
export function loadMeta() {
  let m = read(META_KEY);
  if (!m) {
    m = { current: 1, tutorialSeen: false };
    const old = read(OLD_KEY);
    if (old) { write(slotKey(1), old); m.muted = !!old.muted; m.tutorialSeen = !!old.tutorialSeen; }
    write(META_KEY, m);
  }
  const d = { current: 1, tutorialSeen: false, completedOn: {}, ach: [], wheelDay: '', wheelFree: 0, wheelAds: 0, adFreeDay: '', noAds: false, adaptiveTut: true, digTop: [],
    purchaseDay: '', adCredits: 0, adDebt: 0, lastRewarded: 0, lastForced: 0, sinceForced: 0, playedCount: 0, amnestyUntil: 0, sfxOn: true, sfxVol: 0.8, musicOn: true, musicVol: 0.5, vibrate: true };
  if (m.muted !== undefined && m.sfxOn === undefined) { m.sfxOn = !m.muted; m.musicOn = !m.muted; } // старая настройка «звук выкл»
  delete m.muted;
  return { ...d, ...m };
}
export function saveMeta(m) { write(META_KEY, m); }

// null — слот пуст.
export function loadSlot(n) {
  const s = read(slotKey(n));
  if (!s) return null;
  migrate(s);
  const d = defaults();
  if (s.hardOnly === undefined) s.hardOnly = !s.mission; // старые сохранения: миссии до сложности не в счёт
  if (!s.diffsUsed) s.diffsUsed = s.mission ? ['?'] : []; // старые миссии — сложность неизвестна
  return { ...d, ...s, modules: (s.act || 1) >= 2 ? { ...(s.modules || {}) } : { ...d.modules, ...(s.modules || {}) } };
}
export function saveSlot(n, s) { s.updated = Date.now(); s.v = SAVE_VERSION; write(slotKey(n), s); }
export function clearSlot(n) { try { localStorage.removeItem(slotKey(n)); } catch (e) { /* хранилище недоступно */ } }

// Готовность текущего акта (бункера или ковчега).
export function readiness(s) {
  const list = modulesFor(s.act || 1);
  const sum = list.reduce((a, m) => a + (s.modules[m.id] || 0), 0);
  return sum / (list.length * MAX_LVL);
}
export const bunkerDone = s => (s.act || 1) >= 2 || readiness(s) >= 1;

// Переход в акт II: прогресс бункера уходит в архив (он нужен рытью и истории), ковчег начинается с нуля.
// Ресурсы, запасы, ачивки и рекорды остаются при игроке.
export function startArk(s) {
  if ((s.act || 1) >= 2) return;
  s.bunker = { mission: s.mission, modules: { ...s.modules }, met: [...(s.met || [])] };
  s.act = 2;
  s.mission = 0;
  s.modules = Object.fromEntries(ARK_MODULES.map(m => [m.id, 0]));
  s.met = [];
  s.damaged = null;
  s.lossStreak = 0;
}
// Бункерная часть сохранения — для рытья: в акте II она лежит в архиве.
export const bunkerOf = s => ((s.act || 1) >= 2 && s.bunker ? s.bunker : s);
