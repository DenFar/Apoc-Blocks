// Управление: кнопки на экране, жесты по стакану, клавиатура.
// Жесты: тап — поворот, тянуть влево/вправо — сдвиг, тянуть вниз — ускорить, резкий свайп вниз — сбросить.
import { resumeAudio } from './audio.js';

export function bindInput({ getGame, fieldEl, cellSize, onPause }) {
  const live = () => { const g = getGame(); return g && g.state === 'play' ? g : null; };
  const act = {
    left: () => live()?.move(-1),
    right: () => live()?.move(1),
    rotate: () => live()?.rotate(),
    hard: () => live()?.hardDrop(),
    soft: () => live()?.softStep(),
  };
  const setSoft = v => { const g = getGame(); if (g) g.softDrop = v && g.state === 'play'; };

  document.querySelectorAll('.ctl button').forEach(btn => {
    const a = btn.dataset.act;
    let t1 = null, t2 = null;
    const stop = () => {
      clearTimeout(t1); clearInterval(t2);
      btn.classList.remove('down');
      if (a === 'soft') setSoft(false);
    };
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      btn.classList.add('down');
      resumeAudio();
      if (a === 'soft') { setSoft(true); return; }
      act[a]();
      if (a === 'left' || a === 'right') t1 = setTimeout(() => { t2 = setInterval(act[a], 55); }, 170);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, stop);
    btn.addEventListener('contextmenu', e => e.preventDefault());
  });

  let st = null;
  fieldEl.addEventListener('pointerdown', e => {
    e.preventDefault();
    resumeAudio();
    try { fieldEl.setPointerCapture(e.pointerId); } catch (_) {}
    st = { x: e.clientX, y: e.clientY, ax: e.clientX, ay: e.clientY, t: performance.now(), moved: false };
  });
  fieldEl.addEventListener('pointermove', e => {
    if (!st) return;
    const cs = cellSize();
    let dx = e.clientX - st.ax;
    while (Math.abs(dx) >= cs * 0.8) {
      const d = Math.sign(dx);
      act[d < 0 ? 'left' : 'right']();
      st.ax += d * cs * 0.8;
      dx = e.clientX - st.ax;
      st.moved = true;
    }
    const dy = e.clientY - st.ay;
    if (performance.now() - st.t > 140 && dy >= cs * 0.9) {
      act.soft();
      st.ay += cs * 0.9;
      st.moved = true;
    }
  });
  const end = e => {
    if (!st) return;
    const cs = cellSize();
    const dt = performance.now() - st.t, tdx = e.clientX - st.x, tdy = e.clientY - st.y;
    if (dt < 260 && tdy > cs * 2 && tdy > Math.abs(tdx) * 1.5) act.hard();
    else if (!st.moved && dt < 300 && Math.hypot(tdx, tdy) < 12) act.rotate();
    st = null;
  };
  fieldEl.addEventListener('pointerup', end);
  fieldEl.addEventListener('pointercancel', () => { st = null; });

  const keys = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rotate', KeyX: 'rotate', KeyZ: 'rotate', Space: 'hard' };
  window.addEventListener('keydown', e => {
    resumeAudio();
    if (e.code === 'ArrowDown') { e.preventDefault(); setSoft(true); return; }
    if (e.code === 'KeyP' || e.code === 'Escape') { onPause(); return; }
    const a = keys[e.code];
    if (!a) return;
    e.preventDefault();
    if (e.repeat && (a === 'rotate' || a === 'hard')) return;
    act[a]();
  });
  window.addEventListener('keyup', e => { if (e.code === 'ArrowDown') setSoft(false); });
}
