// Встроенные SVG-иконки: одинаково выглядят на любом телефоне, в отличие от эмодзи.
const INK = '#1d1b2e';

export const ICONS = {
  radiation: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#ffd400" stroke="${INK}" stroke-width="1.6"/><g fill="${INK}"><circle cx="12" cy="12" r="2"/><path d="M12 12 L7.6 4.4 A8.8 8.8 0 0 1 16.4 4.4 Z" transform="rotate(0 12 12)"/><path d="M12 12 L7.6 4.4 A8.8 8.8 0 0 1 16.4 4.4 Z" transform="rotate(120 12 12)"/><path d="M12 12 L7.6 4.4 A8.8 8.8 0 0 1 16.4 4.4 Z" transform="rotate(240 12 12)"/></g><circle cx="12" cy="12" r="3.4" fill="none" stroke="#ffd400" stroke-width="1.2"/></svg>`,
  quake: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#e0a83a" stroke="${INK}" stroke-width="1.6"/><path d="M3 13 L7 13 L9 7 L12 18 L14 10 L16 14 L21 14" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
  magma: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#ffcf6b" stroke="${INK}" stroke-width="1.6"/><path d="M4 20 L10 9 L14 9 L20 20 Z" fill="#7a4a3a" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 9 Q12 12 14 9 L13 14 Q12 12 11 15 Z" fill="#ff4d1f" stroke="${INK}" stroke-width="1"/><circle cx="9" cy="5" r="1.6" fill="#ff4d1f"/><circle cx="15" cy="4" r="1.2" fill="#ff4d1f"/></svg>`,
  meteor: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#ffd9b8" stroke="${INK}" stroke-width="1.6"/><path d="M4 4 L12 12 M8 3 L14 9 M3 8 L9 14" stroke="#ff8a3d" stroke-width="2.2" stroke-linecap="round"/><circle cx="15" cy="15" r="5" fill="#7a4a3a" stroke="${INK}" stroke-width="1.5"/><circle cx="14" cy="14" r="1.3" fill="${INK}" opacity=".5"/></svg>`,
  garbage: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#d7dae2" stroke="${INK}" stroke-width="1.6"/><path d="M12 4 L17 10 L14 10 L14 14 L10 14 L10 10 L7 10 Z" fill="#ff5a32" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><rect x="4" y="16" width="16" height="4" rx="1" fill="#8a8f9e" stroke="${INK}" stroke-width="1.3"/><rect x="13" y="16" width="3" height="4" fill="#d7dae2"/></svg>`,
  anomaly: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#d9c6ff" stroke="${INK}" stroke-width="1.6"/><path d="M12.5 12 a1.2 1.2 0 1 1 -1.5 -1.2 a3 3 0 1 1 -1.8 4.6 a5.2 5.2 0 1 1 8.6 -5.6" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><rect x="15.5" y="4" width="4" height="4" rx="1" fill="#b388ff" stroke="${INK}" stroke-width="1.2" transform="rotate(20 17.5 6)"/></svg>`,
  flood: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#cdeefc" stroke="${INK}" stroke-width="1.6"/><path d="M12 3 C9 7.5 7.5 9.5 7.5 11.5 A4.5 4.5 0 0 0 16.5 11.5 C16.5 9.5 15 7.5 12 3 Z" fill="#4fb3d9" stroke="${INK}" stroke-width="1.4"/><path d="M2 18 Q5 15.5 8 18 T14 18 T20 18 T23 17" fill="none" stroke="${INK}" stroke-width="1.8"/><path d="M2 18 Q5 15.5 8 18 T14 18 T20 18 L22 22 L2 22 Z" fill="#5d8a8c" opacity=".8"/></svg>`,
  storm: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#dfe8ee" stroke="${INK}" stroke-width="1.6"/><path d="M3 8 H14 A2.6 2.6 0 1 0 11.6 4.6 M3 12.5 H18.5 A2.6 2.6 0 1 1 16 16 M3 17 H11" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></svg>`,
  ice: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#e6f8ff" stroke="${INK}" stroke-width="1.6"/><rect x="5" y="9" width="14" height="11" rx="2.5" fill="#bfefff" stroke="${INK}" stroke-width="1.5"/><path d="M8 12 L11 15 L9.5 18" fill="none" stroke="#4f9fc8" stroke-width="1.2"/><path d="M12 2.5 V8 M9.5 4 L14.5 6.5 M9.5 6.5 L14.5 4" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="15.5" cy="11.5" rx="1.6" ry=".8" fill="#fff"/></svg>`,
  shark: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#c9d6dd" stroke="${INK}" stroke-width="1.6"/><path d="M3 15 Q8 9 15 9.5 Q19 10 21 13 Q19 17 13 17.5 Q7 18 3 15 Z" fill="#5c7380" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M10 9.8 L12.5 4.5 L14.5 9.6 Z" fill="#5c7380" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><path d="M14 15 L20 14.2" stroke="${INK}" stroke-width="1.2"/><path d="M15 15 l.7 -1 .7 1 .7 -1 .7 1 .7 -1" fill="none" stroke="#fff" stroke-width=".9"/><circle cx="17.3" cy="12" r=".9" fill="${INK}"/></svg>`,
  tsunami: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#cfe6ff" stroke="${INK}" stroke-width="1.6"/><path d="M2.5 20 C4 12 9 5 15.5 5 C19 5 21 7.5 20.5 10 C18 8 15 9 15 12 C15 15 18 16 21.5 15 L21.5 20 Z" fill="#2d8cff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M15 12 C15 10 16.8 9 18.4 9.6" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  ark: `<svg viewBox="0 0 24 24"><path d="M12 2.5 V13 M12 3.5 L18.5 11 H12 Z" fill="#fff3d6" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M2.5 13.5 H21.5 L18.5 19 H5.5 Z" fill="#a0562a" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="8.5" cy="16" r="1" fill="#e0b04a"/><circle cx="12" cy="16" r="1" fill="#e0b04a"/><circle cx="15.5" cy="16" r="1" fill="#e0b04a"/><path d="M1.5 21.5 Q4.5 19.5 7.5 21.5 T13.5 21.5 T19.5 21.5 T22.5 21" fill="none" stroke="#2d8cff" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  nitro: `<svg viewBox="0 0 24 24"><g stroke="#1d1b2e" stroke-width="2.6" stroke-linecap="round"><path d="M12 2.5 V21.5 M3.8 7.2 L20.2 16.8 M3.8 16.8 L20.2 7.2"/><path d="M9.5 4 L12 6.5 L14.5 4 M9.5 20 L12 17.5 L14.5 20"/></g></svg>`,
  torpedo: `<svg viewBox="0 0 24 24"><g transform="rotate(-35 12 12)"><path d="M4 12 Q4 9 7 9 H17 Q21 9 22 12 Q21 15 17 15 H7 Q4 15 4 12 Z" fill="#8fa3b3" stroke="#1d1b2e" stroke-width="1.6"/><path d="M17 9 Q21 9 22 12 Q21 15 17 15 Z" fill="#ff5a5f" stroke="#1d1b2e" stroke-width="1.4"/><path d="M4 12 L1.5 9 M4 12 L1.5 15" stroke="#1d1b2e" stroke-width="1.8" stroke-linecap="round"/><path d="M8 10.5 H14" stroke="#fff" stroke-width="1.2" opacity=".7"/></g></svg>`,
  mine: `<svg viewBox="0 0 24 24"><g stroke="#1d1b2e" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5M5.3 5.3l2.5 2.5M16.2 16.2l2.5 2.5M5.3 18.7l2.5-2.5M16.2 7.8l2.5-2.5"/></g><circle cx="12" cy="12" r="6.5" fill="#3b4650" stroke="#1d1b2e" stroke-width="1.8"/><circle cx="12" cy="12" r="1.8" fill="#ff5a32"/><circle cx="9.6" cy="9.6" r="1.3" fill="#8fa3b3"/></svg>`,
  dynamite: `<svg viewBox="0 0 24 24"><g transform="rotate(-20 12 13)"><rect x="7" y="7" width="10" height="15" rx="2.5" fill="#d7263d" stroke="#1d1b2e" stroke-width="1.8"/><path d="M7 10.5 H17 M7 18.5 H17" stroke="#1d1b2e" stroke-width="1.6"/><path d="M12 7 Q11.5 4 14.5 2.8" fill="none" stroke="#1d1b2e" stroke-width="1.8" stroke-linecap="round"/></g><circle cx="16.3" cy="2.9" r="2.2" fill="#ffd166" stroke="#ff5a32" stroke-width="1"/></svg>`,
  gear: `<svg viewBox="0 0 24 24"><path d="M10.3 2.5h3.4l.5 2.6 1.7.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.7 2.6.5v3.4l-2.6.5-.8 1.7 1.5 2.2-2.4 2.4-2.2-1.5-1.7.8-.5 2.6h-3.4l-.5-2.6-1.7-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.7-2.6-.5v-3.4l2.6-.5.8-1.7-1.5-2.2 2.4-2.4 2.2 1.5 1.7-.8z" fill="#ffd166" stroke="#1d1b2e" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.3" fill="#fff3d6" stroke="#1d1b2e" stroke-width="1.6"/></svg>`,
  help: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#7fdcff" stroke="#1d1b2e" stroke-width="1.6"/><path d="M8.8 9.2a3.3 3.3 0 1 1 4.6 3c-.9.4-1.4 1-1.4 2v.6" fill="none" stroke="#1d1b2e" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="18" r="1.4" fill="#1d1b2e"/></svg>`,
  capsule: `<svg viewBox="0 0 24 24"><path d="M6 2.5 H18 M6 21.5 H18" stroke="#1d1b2e" stroke-width="2.4" stroke-linecap="round"/><path d="M7.5 3 C7.5 9 11 10 11 12 C11 14 7.5 15 7.5 21 H16.5 C16.5 15 13 14 13 12 C13 10 16.5 9 16.5 3 Z" fill="#d9c6ff" stroke="#1d1b2e" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.3 19.5 C10 17 11.4 16.3 12 16.3 C12.6 16.3 14 17 14.7 19.5 Z M10 7 H14 L12 10 Z" fill="#b388ff"/></svg>`,
  res: `<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2" fill="#d99a4e" stroke="#1d1b2e" stroke-width="1.8"/><path d="M3 11 H21 M9 7 V20 M15 7 V20" stroke="#1d1b2e" stroke-width="1.4"/><path d="M7 7 L9 3.5 H15 L17 7" fill="#ffd166" stroke="#1d1b2e" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  wheel: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12.5" r="9.5" fill="#fff3d6" stroke="#1d1b2e" stroke-width="1.8"/><path d="M12 3 V22 M2.5 12.5 H21.5 M5.3 5.8 L18.7 19.2 M18.7 5.8 L5.3 19.2" stroke="#1d1b2e" stroke-width="1.2"/><path d="M12 3 A9.5 9.5 0 0 1 18.7 5.8 L12 12.5 Z M21.5 12.5 A9.5 9.5 0 0 1 18.7 19.2 L12 12.5 Z M12 22 A9.5 9.5 0 0 1 5.3 19.2 L12 12.5 Z M2.5 12.5 A9.5 9.5 0 0 1 5.3 5.8 L12 12.5 Z" fill="#ff8a5c"/><circle cx="12" cy="12.5" r="2.2" fill="#ffd166" stroke="#1d1b2e" stroke-width="1.4"/><path d="M9.5 0.8 H14.5 L12 4 Z" fill="#1d1b2e"/></svg>`,
  shop: `<svg viewBox="0 0 24 24"><path d="M4 8 H20 L18.5 21 H5.5 Z" fill="#6bcb77" stroke="#1d1b2e" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 10 V6.5 A3.5 3.5 0 0 1 15.5 6.5 V10" fill="none" stroke="#1d1b2e" stroke-width="1.8" stroke-linecap="round"/><path d="M9.5 14 H14.5" stroke="#1d1b2e" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  left: `<svg viewBox="0 0 24 24"><path d="M15 5 L8 12 L15 19" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  right: `<svg viewBox="0 0 24 24"><path d="M9 5 L16 12 L9 19" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  rotate: `<svg viewBox="0 0 24 24"><path d="M19 12 A7 7 0 1 1 15.5 5.9" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M13 2.5 L17.5 5.5 L13.5 9.2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  soft: `<svg viewBox="0 0 24 24"><path d="M6 9 L12 15 L18 9" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  hard: `<svg viewBox="0 0 24 24"><path d="M6 5 L12 11 L18 5 M6 11 L12 17 L18 11" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 20.5 H19" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`,
  pause: `<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/></svg>`,
};

// Такса в деловом костюме держит в зубах два латунных шара (ачивка «Brass balls»). Оригинальный рисунок.
export const dogSuitSVG = `<svg class="dog" viewBox="0 0 230 140" aria-hidden="true">
  <path d="M34 66 Q12 60 8 40" stroke="${INK}" stroke-width="11" fill="none" stroke-linecap="round"/>
  <path d="M34 66 Q12 60 8 40" stroke="#a0562a" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${[40, 62, 122, 142].map(x => `<rect x="${x}" y="80" width="14" height="26" rx="6" fill="#2d3040" stroke="${INK}" stroke-width="4"/><rect x="${x - 2}" y="100" width="18" height="8" rx="4" fill="#111" stroke="${INK}" stroke-width="2"/>`).join('')}
  <rect x="28" y="50" width="138" height="42" rx="21" fill="#3a3d4f" stroke="${INK}" stroke-width="4"/>
  <path d="M60 52 L60 90 M100 52 L100 90" stroke="#4a4e63" stroke-width="2"/>
  <path d="M120 60 l16 0 l-2 6 l-12 0 Z" fill="#fff" stroke="${INK}" stroke-width="1.5"/>
  <path d="M146 52 L166 52 L160 80 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M154 54 L159 54 L161 74 L156 80 L152 74 Z" fill="#8b1e2d" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M146 52 L156 64 L140 70 Z M166 52 L158 64 L170 68 Z" fill="#2d3040" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="172" cy="46" rx="27" ry="23" fill="#a0562a" stroke="${INK}" stroke-width="4"/>
  <ellipse cx="200" cy="56" rx="20" ry="12" fill="#a0562a" stroke="${INK}" stroke-width="4"/>
  <circle cx="217" cy="52" r="6" fill="${INK}"/>
  <path d="M174 40 l12 -2" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
  <circle cx="180" cy="44" r="4" fill="${INK}"/>
  <path d="M158 34 Q144 48 152 70 Q162 66 166 46 Z" fill="#6e3516" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M202 66 L194 112 M208 66 L216 112" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M196 64 Q205 70 212 64" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="192" cy="122" r="11" fill="#d4a017" stroke="${INK}" stroke-width="3"/>
  <circle cx="217" cy="122" r="11" fill="#d4a017" stroke="${INK}" stroke-width="3"/>
  <ellipse cx="188" cy="117" rx="3.5" ry="2" fill="#fff3b0" transform="rotate(-30 188 117)"/>
  <ellipse cx="213" cy="117" rx="3.5" ry="2" fill="#fff3b0" transform="rotate(-30 213 117)"/>
</svg>`;

// Такса-талисман (оригинальный рисунок). capBack — кепка козырьком назад.
export function dogSVG(capBack = false, cls = 'dog') {
  return `<svg class="${cls}" viewBox="0 0 230 120" aria-hidden="true">${dogBody(capBack)}</svg>`;
}

// Содержимое рисунка таксы (без обёртки svg), чтобы вставлять в другие сцены.
export function dogBody(capBack = false) {
  const cap = capBack
    ? `<path d="M150 34 Q170 14 192 32 Z" fill="#ff5a32" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M152 33 L132 37" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M152 33 L133 37" stroke="#ff5a32" stroke-width="3.5" stroke-linecap="round"/>`
    : `<path d="M150 34 Q170 14 192 32 Z" fill="#ff5a32" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M190 32 L210 36" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M190 32 L209 36" stroke="#ff5a32" stroke-width="3.5" stroke-linecap="round"/>`;
  return `
    <path d="M34 66 Q12 60 8 40" stroke="${INK}" stroke-width="11" fill="none" stroke-linecap="round"/>
    <path d="M34 66 Q12 60 8 40" stroke="#a0562a" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${[40, 62, 122, 142].map(x => `<rect x="${x}" y="80" width="14" height="26" rx="6" fill="#8b4a22" stroke="${INK}" stroke-width="4"/>`).join('')}
    <rect x="28" y="50" width="138" height="42" rx="21" fill="#a0562a" stroke="${INK}" stroke-width="4"/>
    <path d="M60 60 Q95 54 130 60" stroke="#c27a45" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse cx="172" cy="50" rx="27" ry="23" fill="#a0562a" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="200" cy="60" rx="20" ry="12" fill="#a0562a" stroke="${INK}" stroke-width="4"/>
    <circle cx="217" cy="56" r="6" fill="${INK}"/>
    <circle cx="180" cy="44" r="5" fill="${INK}"/><circle cx="182" cy="42" r="1.8" fill="#fff"/>
    <path d="M158 38 Q144 52 152 74 Q162 70 166 50 Z" fill="#6e3516" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M196 70 Q204 74 212 68" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${cap}`;
}

// «Stairway to Heaven»: такса поднимается по лестнице из блоков к свету в облаках.
export const dogStairsSVG = `<svg class="dog" viewBox="0 0 250 150" aria-hidden="true">
  <defs><radialGradient id="heavG" cx=".78" cy=".12" r=".6"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffe9a8" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs>
  <rect x="0" y="0" width="250" height="150" fill="url(#heavG)"/>
  ${[[196, 18, 30], [226, 26, 22], [168, 26, 18]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.45}" fill="#fff" stroke="${INK}" stroke-width="3"/>`).join('')}
  ${[0, 1, 2, 3, 4].map(i => `<rect x="${18 + i * 42}" y="${126 - i * 20}" width="44" height="${24 + i * 20}" rx="6" fill="${['#6bcb77', '#4d96ff', '#ffd93d', '#ff9f43', '#ff6b6b'][i]}" stroke="${INK}" stroke-width="3.5"/>`).join('')}
  <g transform="translate(30 52) scale(.5)">${dogBody(true)}</g>
</svg>`;

// Такса в яме с лопатой; рядом табличка глубины. Для ачивок бесконечного рытья.
export function dogDigSVG(label, deep = 0) {
  const layers = ['#a0703c', '#8a5a2b', '#6e4520', '#57361a', '#3f2713'];
  return `<svg class="dog" viewBox="0 0 250 150" aria-hidden="true">
    <rect x="0" y="0" width="250" height="44" fill="#bfe6ff"/>
    ${layers.map((c, i) => `<rect x="0" y="${44 + i * 22}" width="250" height="22" fill="${c}"/>`).join('')}
    ${deep ? '<path d="M150 150 L150 60 L176 60 L176 150 Z" fill="#9aa0a6" stroke="#1d1b2e" stroke-width="3"/><path d="M140 60 L186 60 L163 14 Z" fill="none" stroke="#1d1b2e" stroke-width="4" stroke-linejoin="round"/><path d="M149 45 L177 45 M155 32 L171 32" stroke="#1d1b2e" stroke-width="3"/>' : ''}
    <path d="M8 150 L8 96 Q60 70 120 96 L120 150 Z" fill="#2a1a0e" opacity=".55"/>
    <g transform="translate(6 74) scale(.5)">${dogBody(true)}</g>
    <path d="M104 64 L132 30" stroke="#1d1b2e" stroke-width="6" stroke-linecap="round"/><path d="M104 64 L132 30" stroke="#c27a45" stroke-width="3" stroke-linecap="round"/>
    <path d="M128 26 L140 22 L138 36 Z" fill="#9aa0a6" stroke="#1d1b2e" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="${deep ? 190 : 160}" y="10" width="${deep ? 56 : 80}" height="26" rx="5" fill="#fff3d6" stroke="#1d1b2e" stroke-width="3"/>
    <text x="${deep ? 218 : 200}" y="29" text-anchor="middle" font-size="${deep ? 12 : 15}" font-weight="900" fill="#1d1b2e">${label}</text>
  </svg>`;
}

// «Hell Freezes Over»: такса вмёрзла в глыбу льда, по льду бегут трещины.
export const dogFrozenSVG = `<svg class="dog" viewBox="0 0 250 150" aria-hidden="true">
  <defs><linearGradient id="iceG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6f8ff"/><stop offset="1" stop-color="#8fd3f4"/></linearGradient></defs>
  <g transform="translate(10 18)" opacity=".9">${dogBody(false)}</g>
  <rect x="6" y="10" width="238" height="128" rx="14" fill="url(#iceG)" fill-opacity=".62" stroke="${INK}" stroke-width="4"/>
  <path d="M20 22 L70 24 M24 34 L44 35" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
  <path d="M150 10 L140 40 L156 58 L146 86 M140 40 L120 48 M156 58 L180 64 M198 138 L204 112 L190 96" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M150 10 L140 40 L156 58 L146 86 M198 138 L204 112 L190 96" fill="none" stroke="#3b8fc0" stroke-width="1" stroke-linejoin="round"/>
  ${[[224, 30], [30, 120], [212, 124]].map(([x, y]) => `<g transform="translate(${x} ${y})" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M0 -8 V8 M-7 -4 L7 4 M-7 4 L7 -4"/></g>`).join('')}
</svg>`;

// «I'll be back»: такса уходит в светящийся портал — видны только задние лапы и хвост.
export const dogPortalSVG = `<svg class="dog" viewBox="0 0 250 150" aria-hidden="true">
  <defs>
    <radialGradient id="portG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#bff3ff"/><stop offset=".75" stop-color="#4d96ff"/><stop offset="1" stop-color="#2a2f7a"/></radialGradient>
    <clipPath id="portClip"><rect x="0" y="0" width="140" height="150"/></clipPath>
  </defs>
  <ellipse cx="172" cy="76" rx="46" ry="68" fill="#4d96ff" opacity=".3"/>
  <ellipse cx="172" cy="76" rx="34" ry="58" fill="url(#portG)"/>
  ${[30, 42, 52].map((r, i) => `<path d="M${172 - r * 0.55} ${76 - r} A${r * 0.55} ${r} 0 0 1 ${172 + r * 0.5} ${76 + r * 0.3}" fill="none" stroke="#fff" stroke-width="2" opacity="${0.5 + i * 0.15}"/>`).join('')}
  <g clip-path="url(#portClip)"><g transform="translate(-2 20)">${dogBody(true)}</g></g>
  <ellipse cx="172" cy="76" rx="34" ry="58" fill="none" stroke="${INK}" stroke-width="4"/>
  <path d="M172 18 A34 58 0 0 1 172 134" fill="none" stroke="#bff3ff" stroke-width="3" opacity=".9"/>
  ${[[226, 40], [232, 104], [214, 128]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#7fdcff"/>`).join('')}
</svg>`;

// T.N.T.: такса гордо сидит рядом с ящиком динамита, на ящике горит фитиль.
export const dogTntSVG = `<svg class="dog" viewBox="0 0 260 130" aria-hidden="true">
  <g transform="translate(0 6)">${dogBody(true)}</g>
  <g transform="translate(196 52)">
    <rect x="0" y="22" width="56" height="52" rx="6" fill="#c98a4b" stroke="${INK}" stroke-width="4"/>
    <path d="M0 40 H56" stroke="${INK}" stroke-width="3"/>
    <text x="28" y="64" text-anchor="middle" font-size="18" font-weight="900" fill="#d7263d" font-family="system-ui, sans-serif">TNT</text>
    <rect x="8" y="2" width="12" height="24" rx="3" fill="#d7263d" stroke="${INK}" stroke-width="3"/>
    <rect x="22" y="0" width="12" height="26" rx="3" fill="#d7263d" stroke="${INK}" stroke-width="3"/>
    <rect x="36" y="4" width="12" height="22" rx="3" fill="#d7263d" stroke="${INK}" stroke-width="3"/>
    <path d="M28 0 Q26 -12 38 -16" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="40" cy="-17" r="6" fill="#ffd166" stroke="#ff5a32" stroke-width="2.5"/>
  </g>
</svg>`;

// «Waterworld»: такса-мореход на тримаране с латаным парусом посреди океана; за ушами — жабры.
export const dogSailorSVG = `<svg class="dog" viewBox="0 0 250 150" aria-hidden="true">
  <defs><linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a8"/><stop offset=".55" stop-color="#bfe6ff"/><stop offset=".56" stop-color="#2d8cff"/><stop offset="1" stop-color="#1b4f8f"/></linearGradient></defs>
  <rect x="0" y="0" width="250" height="150" rx="14" fill="url(#seaG)"/>
  <circle cx="206" cy="30" r="16" fill="#ffd166" stroke="${INK}" stroke-width="3"/>
  <path d="M132 112 V18" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <path d="M136 22 Q186 46 182 100 L136 100 Z" fill="#f3e3c0" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
  <rect x="148" y="52" width="16" height="14" fill="#c9a36a" stroke="${INK}" stroke-width="2"/><rect x="156" y="76" width="18" height="12" fill="#a7c4d8" stroke="${INK}" stroke-width="2"/>
  <path d="M30 112 H210 L198 124 H42 Z" fill="#8a5a2e" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M14 126 Q26 120 40 126 L36 132 H18 Z M100 128 Q120 120 140 128 L136 134 H104 Z M196 126 Q210 120 226 126 L222 132 H200 Z" fill="#c9c2b4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <g transform="translate(14 60) scale(.5)">${dogBody(true)}<path d="M152 64 q6 5 0 10 M160 62 q6 5 0 10 M168 64 q6 5 0 10" fill="none" stroke="#2e7d6b" stroke-width="4" stroke-linecap="round"/></g>
  <path d="M0 138 Q20 130 40 138 T80 138 T120 138 T160 138 T200 138 T250 136 V150 H0 Z" fill="#5fb0ff" stroke="${INK}" stroke-width="3"/>
</svg>`;

// «Big Freeze» — тепловая смерть Вселенной: последние тусклые звёзды, такса в шарфе на ледяном астероиде,
// у неё замерзает дыхание, а градусник показывает абсолютный ноль.
export const dogBigFreezeSVG = `<svg class="dog" viewBox="0 0 250 150" aria-hidden="true">
  <defs>
    <linearGradient id="bfSpace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07061a"/><stop offset="1" stop-color="#1b1646"/></linearGradient>
    <radialGradient id="bfDwarf" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a8453a"/><stop offset=".6" stop-color="#5a1f22"/><stop offset="1" stop-color="#5a1f22" stop-opacity="0"/></radialGradient>
    <linearGradient id="bfIce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8fbff"/><stop offset="1" stop-color="#7fb9d8"/></linearGradient>
  </defs>
  <rect x="0" y="0" width="250" height="150" rx="14" fill="url(#bfSpace)"/>
  <circle cx="196" cy="34" r="26" fill="url(#bfDwarf)"/>
  <circle cx="196" cy="34" r="9" fill="#8c3a33" opacity=".85"/>
  ${[[22, 18, 1.4, .5], [60, 40, 1, .35], [110, 14, 1.2, .45], [150, 52, .9, .3], [232, 84, 1.1, .4], [16, 70, .9, .3], [128, 34, .8, .25], [88, 24, 1.3, .5]].map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#cfd8ff" opacity="${o}"/>`).join('')}
  <path d="M28 134 Q30 112 60 106 Q96 98 132 104 Q166 110 170 130 Q150 146 96 146 Q44 146 28 134 Z" fill="url(#bfIce)" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M44 128 l4 10 4 -10 M118 138 l3 7 3 -7 M140 132 l3 9 3 -9" fill="#e8fbff" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M52 114 Q70 110 86 112" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
  <g transform="translate(32 47) scale(.6)">
    ${dogBody(false)}
    <path d="M70 52 q10 -6 22 -2 q8 -5 18 0 M120 50 q8 -4 16 0 M28 40 q4 -4 8 0" fill="none" stroke="#e8fbff" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    <path d="M130 50 Q142 60 152 50 L156 64 Q142 74 128 64 Z" fill="#ff5a5f" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M133 55 L136 67 M141 58 L142 70 M149 55 L149 67" stroke="#fff3d6" stroke-width="3.5"/>
    <path d="M136 66 L130 96 L142 96 L144 68 Z" fill="#ff5a5f" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M132 80 H143 M131 88 H142" stroke="#fff3d6" stroke-width="3.5"/>
    <path d="M88 98 l3 10 3 -10 M112 98 l2.5 8 2.5 -8" fill="#e8fbff" stroke="${INK}" stroke-width="2"/>
  </g>
  <g fill="none" stroke="#e8fbff" stroke-width="2" stroke-linecap="round" opacity=".9">
    <circle cx="166" cy="78" r="3.5"/><circle cx="175" cy="70" r="5"/><circle cx="187" cy="61" r="6.5"/>
  </g>
  <g transform="translate(222 98)">
    <rect x="-6" y="-48" width="12" height="52" rx="6" fill="#f4f7ff" stroke="${INK}" stroke-width="3"/>
    <circle cx="0" cy="8" r="10" fill="#4d96ff" stroke="${INK}" stroke-width="3"/>
    <rect x="-2.5" y="-2" width="5" height="6" fill="#4d96ff"/>
    <path d="M6 -40 H10 M6 -28 H10 M6 -16 H10 M6 -4 H10" stroke="${INK}" stroke-width="2"/>
    <text x="0" y="36" text-anchor="middle" font-size="13" font-weight="900" fill="#cfe9ff" font-family="system-ui, sans-serif">−273°</text>
  </g>
</svg>`;

// «Take It Easy»: такса в тёмных очках развалилась в шезлонге на палубе с коктейлем, вокруг штиль.
export const dogChillSVG = `<svg class="dog" viewBox="0 0 250 150" aria-hidden="true">
  <defs><linearGradient id="chSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe0ff"/><stop offset=".6" stop-color="#d8f4ff"/><stop offset=".61" stop-color="#4fb3e8"/><stop offset="1" stop-color="#2d8cff"/></linearGradient></defs>
  <rect x="0" y="0" width="250" height="150" rx="14" fill="url(#chSky)"/>
  <circle cx="34" cy="30" r="14" fill="#ffd166" stroke="${INK}" stroke-width="3"/>
  <path d="M0 116 H250 V150 H0 Z" fill="#b07a45"/>
  <path d="M0 116 H250 M0 130 H250 M60 116 V150 M140 116 V150 M210 116 V150" stroke="${INK}" stroke-width="2.5" opacity=".6"/>
  <path d="M60 116 L84 72 L196 72 L216 116" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M84 72 L104 112 M196 72 L176 112" stroke="${INK}" stroke-width="4"/>
  <path d="M74 98 Q140 112 206 96 L196 74 Q140 86 86 74 Z" fill="#ff8fa3" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M96 78 Q102 92 108 100 M124 82 Q128 94 132 104 M152 82 Q154 94 156 104 M178 78 Q178 90 180 100" stroke="#fff3d6" stroke-width="5" fill="none"/>
  <g transform="translate(62 32) scale(.62) rotate(-8 115 60)">${dogBody(true)}
    <path d="M158 46 L136 40" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="171" cy="48" rx="13" ry="9.5" fill="${INK}"/>
    <path d="M164 44 L170 42" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
  </g>
  <g transform="translate(214 66)">
    <path d="M-12 0 L12 0 L4 18 L-4 18 Z" fill="#ffe0a3" fill-opacity=".9" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M0 18 V34 M-8 34 H8" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M6 0 L14 -16" stroke="#ff5a5f" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M-12 -2 Q-6 -12 2 -4 Z" fill="#6bcb77" stroke="${INK}" stroke-width="2"/>
  </g>
</svg>`;
