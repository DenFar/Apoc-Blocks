// Сохранение и постройки бункера.
const KEY = 'apocblocks.save.v1';

export const MODULES = [
  { id: 'shield', name: 'Свинцовая обшивка',      desc: 'Радиация выжигает меньше клеток',          icon: 'radiation' },
  { id: 'stab',   name: 'Стабилизаторы',          desc: 'Землетрясение сдвигает меньше рядов',      icon: 'quake' },
  { id: 'drain',  name: 'Дренаж и затворы',       desc: 'Магма и выбросы снизу слабее',            icon: 'magma' },
  { id: 'net',    name: 'Противометеорная сетка', desc: 'Меньше метеоритов',                        icon: 'meteor' },
  { id: 'anchor', name: 'Гравитационный якорь',   desc: 'Аномалия короче, фигуры реже перестраиваются', icon: 'anomaly' },
];
export const COSTS = [150, 350, 700];
export const MAX_LVL = 3;

export function defaults() {
  return { res: 0, mission: 0, modules: { shield: 0, stab: 0, drain: 0, net: 0, anchor: 0 }, muted: false, best: 0, pure: true, tutorialSeen: false, tutorialRewarded: false };
}

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) { const d = defaults(); return { ...d, ...s, modules: { ...d.modules, ...(s.modules || {}) } }; }
  } catch (e) { /* хранилище недоступно */ }
  return defaults();
}

export function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* хранилище недоступно */ }
}

export function readiness(s) {
  const sum = MODULES.reduce((a, m) => a + s.modules[m.id], 0);
  return sum / (MODULES.length * MAX_LVL);
}
