// Встроенные SVG-иконки: одинаково выглядят на любом телефоне, в отличие от эмодзи.
const INK = '#1d1b2e';

export const ICONS = {
  radiation: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#ffd400" stroke="${INK}" stroke-width="1.6"/><g fill="${INK}"><circle cx="12" cy="12" r="2"/><path d="M12 12 L7.6 4.4 A8.8 8.8 0 0 1 16.4 4.4 Z" transform="rotate(0 12 12)"/><path d="M12 12 L7.6 4.4 A8.8 8.8 0 0 1 16.4 4.4 Z" transform="rotate(120 12 12)"/><path d="M12 12 L7.6 4.4 A8.8 8.8 0 0 1 16.4 4.4 Z" transform="rotate(240 12 12)"/></g><circle cx="12" cy="12" r="3.4" fill="none" stroke="#ffd400" stroke-width="1.2"/></svg>`,
  quake: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#e0a83a" stroke="${INK}" stroke-width="1.6"/><path d="M3 13 L7 13 L9 7 L12 18 L14 10 L16 14 L21 14" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
  magma: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#ffcf6b" stroke="${INK}" stroke-width="1.6"/><path d="M4 20 L10 9 L14 9 L20 20 Z" fill="#7a4a3a" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 9 Q12 12 14 9 L13 14 Q12 12 11 15 Z" fill="#ff4d1f" stroke="${INK}" stroke-width="1"/><circle cx="9" cy="5" r="1.6" fill="#ff4d1f"/><circle cx="15" cy="4" r="1.2" fill="#ff4d1f"/></svg>`,
  meteor: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#ffd9b8" stroke="${INK}" stroke-width="1.6"/><path d="M4 4 L12 12 M8 3 L14 9 M3 8 L9 14" stroke="#ff8a3d" stroke-width="2.2" stroke-linecap="round"/><circle cx="15" cy="15" r="5" fill="#7a4a3a" stroke="${INK}" stroke-width="1.5"/><circle cx="14" cy="14" r="1.3" fill="${INK}" opacity=".5"/></svg>`,
  garbage: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#d7dae2" stroke="${INK}" stroke-width="1.6"/><path d="M12 4 L17 10 L14 10 L14 14 L10 14 L10 10 L7 10 Z" fill="#ff5a32" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><rect x="4" y="16" width="16" height="4" rx="1" fill="#8a8f9e" stroke="${INK}" stroke-width="1.3"/><rect x="13" y="16" width="3" height="4" fill="#d7dae2"/></svg>`,
  anomaly: `<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#d9c6ff" stroke="${INK}" stroke-width="1.6"/><path d="M12.5 12 a1.2 1.2 0 1 1 -1.5 -1.2 a3 3 0 1 1 -1.8 4.6 a5.2 5.2 0 1 1 8.6 -5.6" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><rect x="15.5" y="4" width="4" height="4" rx="1" fill="#b388ff" stroke="${INK}" stroke-width="1.2" transform="rotate(20 17.5 6)"/></svg>`,
  left: `<svg viewBox="0 0 24 24"><path d="M15 5 L8 12 L15 19" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  right: `<svg viewBox="0 0 24 24"><path d="M9 5 L16 12 L9 19" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  rotate: `<svg viewBox="0 0 24 24"><path d="M19 12 A7 7 0 1 1 15.5 5.9" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M13 2.5 L17.5 5.5 L13.5 9.2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  soft: `<svg viewBox="0 0 24 24"><path d="M6 9 L12 15 L18 9" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  hard: `<svg viewBox="0 0 24 24"><path d="M6 5 L12 11 L18 5 M6 11 L12 17 L18 11" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 20.5 H19" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`,
  pause: `<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/></svg>`,
};

// Такса-талисман (оригинальный рисунок). capBack — кепка козырьком назад.
export function dogSVG(capBack = false, cls = 'dog') {
  const cap = capBack
    ? `<path d="M150 34 Q170 14 192 32 Z" fill="#ff5a32" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M152 33 L132 37" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M152 33 L133 37" stroke="#ff5a32" stroke-width="3.5" stroke-linecap="round"/>`
    : `<path d="M150 34 Q170 14 192 32 Z" fill="#ff5a32" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M190 32 L210 36" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M190 32 L209 36" stroke="#ff5a32" stroke-width="3.5" stroke-linecap="round"/>`;
  return `<svg class="${cls}" viewBox="0 0 230 120" aria-hidden="true">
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
    ${cap}
  </svg>`;
}
