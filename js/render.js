// Мультяшная отрисовка стакана на canvas.
import { HIDDEN, COLORS, GARBAGE, METEOR, DYN, MINE, DIM, ICE } from './config.js';
import { SHAPES } from './pieces.js';
import { CAT_INFO } from './cataclysms.js';

const INK = '#1d1b2e';

function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export function drawCell(ctx, x, y, s, ci, alpha = 1) {
  if (ci === MINE) { // глубинная мина: тёмный шар с шипами и красным огоньком
    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = x + s / 2, cy = y + s / 2, r = s * 0.3;
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, s * 0.07); ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a) * s * 0.47, cy + Math.sin(a) * s * 0.47); ctx.stroke(); }
    ctx.fillStyle = '#d9a441';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * s * 0.47, cy + Math.sin(a) * s * 0.47, s * 0.05, 0, Math.PI * 2); ctx.fill(); }
    const gr = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.1, cx, cy, r);
    gr.addColorStop(0, '#6f7f8c'); gr.addColorStop(1, '#2a333b');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff5a32';
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (ci >= ICE) { // замёрзшая клетка: свой цвет подо льдом, сверху голубая корка с бликом и трещинкой
    drawCell(ctx, x, y, s, ci - ICE, alpha);
    ctx.save();
    ctx.globalAlpha = alpha;
    rr(ctx, x + s * 0.04, y + s * 0.04, s * 0.92, s * 0.92, s * 0.24);
    ctx.fillStyle = 'rgba(210,245,255,0.62)';
    ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.06);
    ctx.strokeStyle = '#e9fbff';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(80,150,190,0.7)';
    ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.beginPath(); ctx.moveTo(x + s * 0.3, y + s * 0.25); ctx.lineTo(x + s * 0.5, y + s * 0.5); ctx.lineTo(x + s * 0.42, y + s * 0.72); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(x + s * 0.68, y + s * 0.26, s * 0.12, s * 0.06, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const col = COLORS[ci];
  if (!col) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const p = Math.max(0.5, s * 0.04), r = s * 0.26;
  rr(ctx, x + p, y + p, s - 2 * p, s - 2 * p, r);
  ctx.fillStyle = INK;
  ctx.fill();
  const b = Math.max(1.5, s * 0.08);
  const ix = x + p + b, iy = y + p + b, is = s - 2 * (p + b);
  rr(ctx, ix, iy, is, is, r * 0.7);
  const gr = ctx.createLinearGradient(0, iy, 0, iy + is);
  gr.addColorStop(0, shade(col, 0.18));
  gr.addColorStop(1, shade(col, -0.22));
  ctx.fillStyle = gr;
  ctx.fill();
  if (ci === GARBAGE) {
    ctx.fillStyle = 'rgba(29,27,46,0.55)';
    for (const [ox, oy] of [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]]) {
      ctx.beginPath(); ctx.arc(x + s * ox, y + s * oy, s * 0.055, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(29,27,46,0.45)';
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.beginPath(); ctx.moveTo(x + s * 0.35, y + s * 0.45); ctx.lineTo(x + s * 0.5, y + s * 0.55); ctx.lineTo(x + s * 0.62, y + s * 0.48); ctx.stroke();
  } else if (ci === DYN) { // шашка: красная с тёмными полосками и белой надписью
    ctx.fillStyle = 'rgba(29,27,46,0.55)';
    ctx.fillRect(ix, iy + is * 0.18, is, is * 0.1);
    ctx.fillRect(ix, iy + is * 0.72, is, is * 0.1);
    ctx.fillStyle = '#fff3d6';
    ctx.font = `900 ${Math.round(s * 0.24)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('TNT', x + s / 2, y + s * 0.5);
  } else if (ci === METEOR) {
    ctx.fillStyle = 'rgba(29,27,46,0.45)';
    for (const [ox, oy, rad] of [[0.38, 0.4, 0.1], [0.65, 0.62, 0.07], [0.4, 0.7, 0.05]]) {
      ctx.beginPath(); ctx.arc(x + s * ox, y + s * oy, s * rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,140,60,0.8)';
    ctx.lineWidth = Math.max(1, s * 0.06);
    rr(ctx, ix, iy, is, is, r * 0.7);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.ellipse(x + s * 0.36, y + s * 0.32, s * 0.13, s * 0.075, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(x + s * 0.6, y + s * 0.26, s * 0.04, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export class Renderer {
  constructor(canvas, nextCanvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.nc = nextCanvas;
    this.nctx = nextCanvas.getContext('2d');
    this.s = 24;
    this.f = 10;
    this.dpr = 1;
  }

  resize(availW, availH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.s = Math.max(12, Math.floor(Math.min(availW / (DIM.W + 0.8), availH / (DIM.H + 0.8))));
    this.f = Math.round(this.s * 0.4);
    this.cw = DIM.W * this.s + 2 * this.f;
    this.ch = DIM.H * this.s + 2 * this.f;
    Object.assign(this.c.style, { width: this.cw + 'px', height: this.ch + 'px' });
    this.c.width = Math.round(this.cw * dpr);
    this.c.height = Math.round(this.ch * dpr);
    this.dpr = dpr;
    const ncw = window.innerWidth < 360 ? 84 : 112, nch = 38; // на узких телефонах очередь компактнее
    Object.assign(this.nc.style, { width: ncw + 'px', height: nch + 'px' });
    this.nc.width = ncw * dpr;
    this.nc.height = nch * dpr;
    this.ncw = ncw;
    this.nch = nch;
  }

  // Деревянная крепь старой шахты: доски, балки с гвоздями, раскосы в углах.
  drawMineFrame(t, m) {
    const { ctx, cw, ch, s, f } = this;
    rr(ctx, 0, 0, cw, ch, s * 0.25);
    const gr = ctx.createLinearGradient(0, 0, cw, 0);
    gr.addColorStop(0, '#8a5a2b');
    gr.addColorStop(0.5, '#a06a36');
    gr.addColorStop(1, '#7a4e24');
    ctx.fillStyle = gr;
    ctx.fill();
    let stroke = INK;
    if (m && m.phase === 'warn' && Math.floor(t * 6) % 2 === 0) stroke = CAT_INFO[m.curId].color;
    ctx.lineWidth = Math.max(2, s * 0.12);
    ctx.strokeStyle = stroke;
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = 'rgba(40,22,8,0.45)';
    ctx.lineWidth = Math.max(1, s * 0.04);
    // Волокна досок на стойках
    for (const x0 of [0, cw - f]) for (let i = 1; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(x0 + f * i / 3, f); ctx.lineTo(x0 + f * i / 3, ch - f); ctx.stroke();
    }
    // Верхняя и нижняя балки — темнее, с гвоздями
    for (const by of [0, ch - f]) {
      ctx.fillStyle = '#5e3a1a';
      ctx.fillRect(s * 0.15, by + s * 0.06, cw - s * 0.3, f - s * 0.12);
      ctx.beginPath(); ctx.moveTo(s * 0.15, by + f / 2); ctx.lineTo(cw - s * 0.15, by + f / 2); ctx.stroke();
      ctx.fillStyle = '#c9c2b4';
      for (let x = f * 0.6; x < cw; x += s * 1.6) { ctx.beginPath(); ctx.arc(x, by + f / 2, s * 0.06, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }

  // Борт ковчега: горизонтальные доски, латунные заклёпки и иллюминаторы по бокам.
  drawArkFrame(t, m) {
    const { ctx, cw, ch, s, f } = this;
    rr(ctx, 0, 0, cw, ch, s * 0.35);
    const gr = ctx.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#8a5a2e');
    gr.addColorStop(1, '#5a3518');
    ctx.fillStyle = gr;
    ctx.fill();
    let stroke = INK;
    if (m && m.phase === 'warn' && Math.floor(t * 6) % 2 === 0) stroke = CAT_INFO[m.curId].color;
    ctx.lineWidth = Math.max(2, s * 0.12);
    ctx.strokeStyle = stroke;
    ctx.stroke();
    ctx.save();
    rr(ctx, 0, 0, cw, ch, s * 0.35);
    ctx.clip();
    ctx.strokeStyle = 'rgba(40,20,6,0.5)';
    ctx.lineWidth = Math.max(1, s * 0.05);
    for (let y = s * 0.55; y < ch; y += s * 0.55) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(f, y); ctx.moveTo(cw - f, y); ctx.lineTo(cw, y); ctx.stroke(); }
    // Верхний и нижний брус с латунными заклёпками
    for (const by of [0, ch - f]) {
      ctx.fillStyle = '#4a2b12';
      ctx.fillRect(0, by + s * 0.06, cw, f - s * 0.12);
      ctx.fillStyle = '#e0b04a';
      for (let x = f * 0.7; x < cw - f * 0.3; x += s * 1.4) { ctx.beginPath(); ctx.arc(x, by + f / 2, s * 0.07, 0, Math.PI * 2); ctx.fill(); }
    }
    // Иллюминаторы
    for (const x of [f / 2, cw - f / 2]) for (const y of [ch * 0.3, ch * 0.7]) {
      ctx.beginPath(); ctx.arc(x, y, f * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = '#e0b04a'; ctx.fill();
      ctx.lineWidth = Math.max(1, s * 0.05); ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, f * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#5fb0d8'; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(x - f * 0.07, y - f * 0.07, f * 0.06, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Морская глубина за стаканом ковчега: тёмная вода и медленные волны.
  drawArkBack(t, fx, fy, fw, fh) {
    const { ctx, s } = this;
    ctx.save();
    ctx.strokeStyle = 'rgba(140,200,255,0.06)';
    ctx.lineWidth = Math.max(1, s * 0.06);
    for (let i = 0; i < 7; i++) {
      const y0 = fy + fh * (i + 0.5) / 7;
      ctx.beginPath();
      for (let x = 0; x <= fw; x += 4) { const y = y0 + Math.sin(x / (s * 1.3) + t * 0.8 + i) * s * 0.12; x ? ctx.lineTo(fx + x, y) : ctx.moveTo(fx, y); }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Мутная вода потопа: непрозрачная, под ней стакана не видно.
  drawFlood(t, rows, fx, fy) {
    const { ctx, s } = this;
    const fw = DIM.W * s, bottom = fy + DIM.H * s, top = bottom - rows * s;
    const wave = x => top + Math.sin(x / (s * 0.8) + t * 2.2) * s * 0.12 + Math.sin(x / (s * 0.31) - t * 3.5) * s * 0.05;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(fx, bottom);
    for (let x = 0; x <= fw; x += 3) ctx.lineTo(fx + x, wave(x));
    ctx.lineTo(fx + fw, bottom);
    ctx.closePath();
    const gr = ctx.createLinearGradient(0, top, 0, bottom);
    gr.addColorStop(0, '#5d8a8c');
    gr.addColorStop(0.3, '#3f6563');
    gr.addColorStop(1, '#24382f');
    ctx.fillStyle = gr;
    ctx.fill();
    ctx.fillStyle = 'rgba(160,140,90,0.25)'; // муть
    for (let i = 0; i < 10; i++) {
      const bx = fx + ((i * 83 + t * 6 * (1 + i % 3)) % fw), by = top + s * 0.4 + ((i * 53) % Math.max(1, rows * s - s * 0.5));
      ctx.beginPath(); ctx.ellipse(bx, by, s * 0.45, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 7; i++) {
      const ph = (t * 0.5 + i * 0.41) % 1, bx = fx + ((i * 151.3) % fw), by = bottom - ph * rows * s;
      ctx.strokeStyle = `rgba(220,245,255,${0.6 * (1 - ph)})`;
      ctx.lineWidth = Math.max(1, s * 0.04);
      ctx.beginPath(); ctx.arc(bx, by, s * (0.05 + 0.07 * (1 - ph)), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.beginPath();
    for (let x = 0; x <= fw; x += 3) (x ? ctx.lineTo(fx + x, wave(x)) : ctx.moveTo(fx, wave(0)));
    ctx.strokeStyle = '#d8f3ff';
    ctx.lineWidth = Math.max(2, s * 0.08);
    ctx.stroke();
    ctx.restore();
  }

  // Окаменение: нижние ряды становятся коралловой плитой — розово-серый камень с полипами.
  drawCoral(grid, rows, fx, fy, py) {
    const s = this.s;
    for (let y = DIM.HT - Math.ceil(rows); y < DIM.HT; y++) for (let x = 0; x < DIM.W; x++) if (grid[y][x]) this.coralCell(fx + x * s, py(y), (x * 7 + y * 13) % 5);
  }
  coralCell(x, y, v, a = 1) {
    const { ctx, s } = this;
    ctx.save();
    ctx.globalAlpha = a;
    rr(ctx, x + s * 0.03, y + s * 0.03, s * 0.94, s * 0.94, s * 0.2);
    ctx.fillStyle = ['#d98c8c', '#c98f7e', '#e2a0a6', '#bf8a86', '#d79a8a'][v];
    ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.strokeStyle = '#6b3b3b';
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,230,225,0.75)';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + s * (0.25 + 0.25 * ((v + i) % 3)), y + s * (0.3 + 0.2 * i), s * 0.07, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // Плита уходит на дно: опускается за нижний край стакана и тает.
  drawSink(rows, k, fx, fy, fw, fh) {
    const { ctx, s } = this;
    ctx.save();
    ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
    const top = fy + fh - rows.length * s + k * rows.length * s; // плита уходит ровно под нижний край
    for (let r = 0; r < rows.length; r++) for (let x = 0; x < DIM.W; x++) if (rows[r][x]) this.coralCell(fx + x * s, top + r * s, (x * 7 + r * 13) % 5, 1 - k * 0.5);
    ctx.restore();
  }

  // Мегалодон заходит: плавник режет стакан туда-сюда.
  drawFin(t, fin, fx, fy, fh) {
    const { ctx, s } = this;
    const x = fx + fin.x * s, y = fy + fh * 0.62 + Math.sin(t * 3) * s * 0.2;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#4b5d68';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, s * 0.08);
    ctx.beginPath();
    ctx.moveTo(x - fin.dir * s * 0.9, y);
    ctx.quadraticCurveTo(x - fin.dir * s * 0.2, y - s * 1.6, x + fin.dir * s * 0.7, y - s * 1.9);
    ctx.quadraticCurveTo(x + fin.dir * s * 0.3, y - s * 0.9, x + fin.dir * s * 0.8, y);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,240,255,0.6)';
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.beginPath(); ctx.moveTo(x - s * 1.4, y + s * 0.1); ctx.quadraticCurveTo(x, y - s * 0.15, x + s * 1.4, y + s * 0.1); ctx.stroke();
    ctx.restore();
  }

  // Пасть из темноты: экран темнеет и мутнеет, пасть растёт прямо в камеру и захлопывается на фигуре.
  drawJaw(t, j, cx, cy) {
    const { ctx, s, cw, ch } = this;
    const k = j.t;
    const fade = k < 0.3 ? k / 0.3 : k > 1 ? Math.max(0, 1 - (k - 1) / 0.3) : 1;
    ctx.save();
    const vg = ctx.createRadialGradient(cx, cy, s * 0.5, cx, cy, Math.max(cw, ch));
    vg.addColorStop(0, `rgba(5,10,18,${0.25 * fade})`);
    vg.addColorStop(0.45, `rgba(5,10,18,${0.75 * fade})`);
    vg.addColorStop(1, `rgba(0,0,0,${0.95 * fade})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, cw, ch);
    // «Блюр»: дымка мути поверх всего стакана
    ctx.fillStyle = `rgba(30,50,60,${0.25 * fade})`;
    ctx.fillRect(0, 0, cw, ch);
    const grow = k < 0.45 ? 0.35 + 0.65 * (k / 0.45) : k < 0.75 ? 1 : 1 + (k - 0.75) * 0.8; // наезд в камеру
    const R = Math.min(cw, ch) * 0.48 * grow;
    const open = k < 0.5 ? 1 : k < 0.75 ? 1 - (k - 0.5) / 0.25 : 0;
    const h = R * 0.62 * open + R * 0.04;
    ctx.globalAlpha = fade;
    ctx.translate(cx, cy);
    // голова-тень
    ctx.fillStyle = '#26333b';
    ctx.beginPath(); ctx.ellipse(0, 0, R * 1.25, R * 0.95 + h * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    // глотка
    ctx.fillStyle = '#12070b';
    ctx.beginPath(); ctx.ellipse(0, 0, R, h, 0, 0, Math.PI * 2); ctx.fill();
    // дёсны
    ctx.strokeStyle = '#8b2d3a';
    ctx.lineWidth = R * 0.09;
    ctx.beginPath(); ctx.ellipse(0, 0, R, h, 0, 0, Math.PI * 2); ctx.stroke();
    // зубы: два ряда треугольников по краю пасти
    ctx.fillStyle = '#f4efe2';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1, s * 0.05);
    const N = 11;
    for (const sgn of [-1, 1]) for (let i = 0; i < N; i++) {
      const a0 = Math.PI * (i / N), a1 = Math.PI * ((i + 1) / N), am = (a0 + a1) / 2;
      const p = a => [Math.cos(a) * R * (sgn < 0 ? 1 : -1), sgn * Math.sin(a) * h * -1];
      const [x0, y0] = p(a0), [x1, y1] = p(a1), [xm, ym] = p(am);
      const tip = R * (0.12 + 0.06 * Math.sin(i * 1.7)) * (1 - Math.abs(Math.cos(am)) * 0.5);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(xm * 0.9, ym + sgn * tip); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    // глаз
    ctx.fillStyle = '#0a0a0a';
    ctx.beginPath(); ctx.arc(R * 0.95, -R * 0.55 - h * 0.3, R * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(R * 0.97, -R * 0.57 - h * 0.3, R * 0.02, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Трещина на «стекле»: лучи от места укуса, тают за пару секунд.
  drawCrack(c, cx, cy) {
    const { ctx, s, cw } = this;
    const a = c.t < 1.6 ? 1 : Math.max(0, 1 - (c.t - 1.6));
    let seed = c.seed;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    ctx.save();
    ctx.globalAlpha = a;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [col, w] of [['rgba(20,30,40,0.8)', 3.2], ['rgba(235,250,255,0.95)', 1.4]]) {
      seed = c.seed;
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1, s * 0.04 * w);
      for (let r = 0; r < 8; r++) {
        let ang = (r / 8) * Math.PI * 2 + rnd() * 0.5, x = cx, y = cy;
        ctx.beginPath(); ctx.moveTo(x, y);
        const L = cw * (0.25 + rnd() * 0.3);
        for (let k = 0; k < 4; k++) { ang += (rnd() - 0.5) * 0.7; x += Math.cos(ang) * L / 4; y += Math.sin(ang) * L / 4; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.9, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // Шторм: косые полосы ветра бегут поперёк стакана.
  drawWind(t, dir, pow, fx, fy, fw, fh) {
    const { ctx, s } = this;
    ctx.save();
    ctx.strokeStyle = `rgba(230,240,255,${0.25 * pow})`;
    ctx.lineWidth = Math.max(1.5, s * 0.06);
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const sp = (t * (1.2 + (i % 3) * 0.4) + i * 0.37) % 1;
      const x = dir > 0 ? fx - s * 2 + sp * (fw + s * 4) : fx + fw + s * 2 - sp * (fw + s * 4);
      const y = fy + ((i * 97.7) % fh);
      const len = s * (1.2 + (i % 4) * 0.5);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dir * len, y + s * 0.15); ctx.stroke();
    }
    ctx.restore();
  }

  // Цунами: стена воды проходит слева направо.
  drawWave(t, k, fx, fy, fw, fh) {
    const { ctx, s } = this;
    const cx = fx - fw * 0.3 + k * fw * 1.6;
    ctx.save();
    ctx.globalAlpha = 0.85 * Math.sin(Math.PI * k);
    const gr = ctx.createLinearGradient(cx - fw * 0.5, 0, cx, 0);
    gr.addColorStop(0, 'rgba(30,110,200,0)');
    gr.addColorStop(1, 'rgba(60,150,230,0.95)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(cx - fw * 0.5, fy + fh);
    ctx.lineTo(cx - fw * 0.5, fy + fh * 0.2);
    ctx.quadraticCurveTo(cx - s, fy - s * 0.5, cx + s * 0.8, fy + fh * 0.18);
    ctx.lineTo(cx, fy + fh);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(cx + s * 0.4 - i * s * 0.35, fy + fh * 0.12 + Math.sin(t * 9 + i) * s * 0.15 + i * s * 0.05, s * (0.25 - i * 0.02), 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  drawFrame(t, m) {
    if (this.skin === 'mine') return this.drawMineFrame(t, m);
    if (this.skin === 'ark') return this.drawArkFrame(t, m);
    const { ctx, cw, ch, s, f } = this;
    rr(ctx, 0, 0, cw, ch, s * 0.35);
    const gr = ctx.createLinearGradient(0, 0, 0, ch);
    gr.addColorStop(0, '#767a8c');
    gr.addColorStop(1, '#4b4e5e');
    ctx.fillStyle = gr;
    ctx.fill();
    let stroke = INK;
    if (m && m.phase === 'warn' && Math.floor(t * 6) % 2 === 0) stroke = CAT_INFO[m.curId].color;
    ctx.lineWidth = Math.max(2, s * 0.12);
    ctx.strokeStyle = stroke;
    ctx.stroke();
    // Полоса «опасность» сверху и снизу.
    for (const by of [s * 0.07, ch - f + s * 0.09]) {
      ctx.save();
      const bh = f - s * 0.16;
      rr(ctx, s * 0.3, by, cw - s * 0.6, bh, bh / 2);
      ctx.clip();
      ctx.fillStyle = '#ffcc33';
      ctx.fillRect(0, by, cw, bh);
      ctx.fillStyle = INK;
      for (let x = -bh; x < cw + bh; x += bh * 1.6) {
        ctx.beginPath();
        ctx.moveTo(x, by + bh); ctx.lineTo(x + bh * 0.8, by + bh); ctx.lineTo(x + bh * 1.6, by); ctx.lineTo(x + bh * 0.8, by);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(29,27,46,0.5)';
    for (const [rx, ry] of [[f / 2, ch / 3], [f / 2, ch * 2 / 3], [cw - f / 2, ch / 3], [cw - f / 2, ch * 2 / 3]]) {
      ctx.beginPath(); ctx.arc(rx, ry, s * 0.08, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawMagma(t, rows, fx, fy) {
    const { ctx, s } = this;
    const fw = DIM.W * s, bottom = fy + DIM.H * s, top = bottom - rows * s;
    const wave = x => top + Math.sin(x / (s * 0.6) + t * 3) * s * 0.1 + Math.sin(x / (s * 0.27) - t * 5) * s * 0.04;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(fx, bottom);
    for (let x = 0; x <= fw; x += 3) ctx.lineTo(fx + x, wave(x));
    ctx.lineTo(fx + fw, bottom);
    ctx.closePath();
    const gr = ctx.createLinearGradient(0, top, 0, bottom);
    gr.addColorStop(0, '#ffb02e');
    gr.addColorStop(0.22, '#ff5a1f');
    gr.addColorStop(1, '#8a1205');
    ctx.fillStyle = gr;
    ctx.globalAlpha = 0.97;
    ctx.fill();
    ctx.globalAlpha = 1;
    // Корочка
    ctx.fillStyle = 'rgba(90,10,0,0.35)';
    for (let i = 0; i < 6; i++) {
      const bx = fx + ((i * 97 + t * 8 * (1 + i % 2)) % fw);
      const by = top + s * (0.5 + (i % 3) * 0.8);
      if (by < bottom - s * 0.2) { ctx.beginPath(); ctx.ellipse(bx, by, s * 0.5, s * 0.14, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    // Пузыри
    for (let i = 0; i < 9; i++) {
      const ph = (t * 0.6 + i * 0.37) % 1;
      const bx = fx + ((i * 137.5) % fw);
      const by = bottom - ph * rows * s;
      ctx.fillStyle = `rgba(255,225,130,${0.85 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(bx, by, s * (0.04 + 0.08 * (1 - ph)), 0, Math.PI * 2); ctx.fill();
    }
    // Светящаяся кромка
    ctx.beginPath();
    for (let x = 0; x <= fw; x += 3) (x ? ctx.lineTo(fx + x, wave(x)) : ctx.moveTo(fx, wave(0)));
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = Math.max(2, s * 0.08);
    ctx.shadowColor = '#ff7b00';
    ctx.shadowBlur = s * 0.6;
    ctx.stroke();
    ctx.restore();
  }

  draw(g, t) {
    const { ctx, s, f, dpr } = this;
    const m = g.cat;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.cw, this.ch);
    if (g.shake > 0.01) {
      const a = Math.min(1, g.shake) * s * 0.22;
      ctx.translate((Math.random() * 2 - 1) * a, (Math.random() * 2 - 1) * a * 0.6);
    }
    this.drawFrame(t, m);
    const fx = f, fy = f, fw = DIM.W * s, fh = DIM.H * s;
    const py = y => fy + (y - HIDDEN) * s;

    ctx.save();
    rr(ctx, fx, fy, fw, fh, s * 0.18);
    ctx.clip();
    const mine = this.skin === 'mine', ark = this.skin === 'ark';
    const bg = ctx.createLinearGradient(0, fy, 0, fy + fh);
    bg.addColorStop(0, mine ? '#3b2a1c' : ark ? '#1d3d5a' : '#3a2a35'); // бункер — тёплый, с красным отливом
    bg.addColorStop(1, mine ? '#1f150d' : ark ? '#0c1c2e' : '#22161d');
    ctx.fillStyle = bg;
    ctx.fillRect(fx, fy, fw, fh);
    if (mine) this.drawMineBack(t, fx, fy, fw, fh);
    if (ark) this.drawArkBack(t, fx, fy, fw, fh);
    ctx.fillStyle = mine ? 'rgba(255,214,160,0.07)' : 'rgba(255,255,255,0.07)';
    for (let y = 1; y < DIM.H; y++) for (let x = 1; x < DIM.W; x++) {
      ctx.beginPath(); ctx.arc(fx + x * s, fy + y * s, Math.max(1, s * 0.04), 0, Math.PI * 2); ctx.fill();
    }

    // Колонки, куда упадут метеориты
    if (m.marks.length) {
      ctx.fillStyle = `rgba(255,90,50,${0.13 + 0.09 * Math.sin(t * 10)})`;
      for (const c of m.marks) ctx.fillRect(fx + c * s, fy, s, fh);
    }

    // Стакан
    const clr = g.state === 'clearing' ? new Set(g.clearRows) : null;
    const flashOn = Math.floor(t * 20) % 2 === 0;
    // Коралловая плита тонет — весь стакан плавно оседает вслед за ней (в данных он уже опустился).
    const sinkOff = m.sinkGrid ? -(1 - m.sink) * m.sinkGrid.length * s : 0;
    if (m.sinkGrid) { ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip(); this.drawSink(m.sinkGrid, m.sink, fx, fy, fw, fh); }
    for (let y = HIDDEN; y < DIM.HT; y++) for (let x = 0; x < DIM.W; x++) {
      const v = g.grid[y][x];
      if (!v) continue;
      if (clr && clr.has(y)) {
        rr(ctx, fx + x * s + 1, py(y) + 1, s - 2, s - 2, s * 0.2);
        ctx.fillStyle = flashOn ? '#ffffff' : '#ffe9a8';
        ctx.fill();
      } else drawCell(ctx, fx + x * s, py(y) + sinkOff, s, v);
    }
    if (m.sinkGrid) ctx.restore();

    // Тень и падающая фигура
    const p = g.piece;
    const live = p && g.state !== 'over' && g.state !== 'won';
    if (live) {
      const gy = g.ghostY();
      if (gy !== p.y) {
        ctx.save();
        ctx.strokeStyle = COLORS[p.color];
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = Math.max(1.5, s * 0.07);
        ctx.setLineDash([s * 0.18, s * 0.12]);
        for (const [cx, cy] of p.cells) { rr(ctx, fx + (p.x + cx) * s + s * 0.12, py(gy + cy) + s * 0.12, s * 0.76, s * 0.76, s * 0.2); ctx.stroke(); }
        ctx.restore();
      }
    }
    // Потоп закрывает стакан и тень, но саму фигуру видно — куда кладёшь, ты знаешь, а на что — нет.
    if (m.coral > 0) this.drawCoral(g.grid, m.coral, fx, fy, py);
    if (m.flood > 0) this.drawFlood(t, m.flood, fx, fy);
    if (m.fin && !m.jaw) this.drawFin(t, m.fin, fx, fy, fh);
    if (m.windPow > 0) this.drawWind(t, m.wind, m.windPow, fx, fy, fw, fh);
    if (live) {
      if (p.morph > 0) { // перестройка: фигура дрожит и светится фиолетовым
        for (const [cx, cy] of p.cells) {
          const jx = (Math.random() - 0.5) * s * 0.12, jy = (Math.random() - 0.5) * s * 0.12;
          drawCell(ctx, fx + (p.x + cx) * s + jx, py(p.y + cy) + jy, s, p.color, 0.6 + 0.4 * Math.random());
          rr(ctx, fx + (p.x + cx) * s, py(p.y + cy), s, s, s * 0.26);
          ctx.fillStyle = `rgba(179,136,255,${0.3 + 0.25 * Math.sin(t * 40)})`;
          ctx.fill();
        }
      } else {
        for (const [cx, cy] of p.cells) drawCell(ctx, fx + (p.x + cx) * s, py(p.y + cy), s, p.color);
      }
    }

    // Динамит: в полёте рисуем саму шашку, а над лежащей — фитиль и обратный отсчёт
    const dy = g.dyn;
    if (dy && g.state !== 'over' && g.state !== 'won') {
      const x0 = fx + dy.x * s, y0 = py(dy.y);
      if (dy.kind === 'mine') { // мина: всплывает полупрозрачной, в гнезде мигает огонёк; отсчёт запасного фитиля
        if (dy.state === 'rise') drawCell(ctx, x0, y0, s, MINE, 0.75);
        else if (Math.floor(t * 4) % 2) { ctx.fillStyle = 'rgba(255,90,50,0.35)'; ctx.beginPath(); ctx.arc(x0 + s / 2, y0 + s / 2, s * 0.55, 0, Math.PI * 2); ctx.fill(); }
      } else if (dy.state === 'fall') drawCell(ctx, x0, y0, s, DYN);
      ctx.save();
      if (dy.kind !== 'mine') {
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, s * 0.09); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0 + s * 0.5, y0 + s * 0.08); ctx.quadraticCurveTo(x0 + s * 0.48, y0 - s * 0.2, x0 + s * 0.68, y0 - s * 0.26); ctx.stroke();
      const fl = 0.7 + 0.3 * Math.sin(t * 40);
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x0 + s * 0.7, y0 - s * 0.28, s * 0.13 * fl, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff5a32'; ctx.beginPath(); ctx.arc(x0 + s * 0.7, y0 - s * 0.28, s * 0.06, 0, Math.PI * 2); ctx.fill();
      }
      const n = Math.max(1, Math.ceil(dy.fuse));
      ctx.font = `900 ${Math.round(s * (0.7 + 0.15 * (1 - (dy.fuse % 1))))}px system-ui, -apple-system, Roboto, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = s * 0.16; ctx.strokeStyle = INK;
      const tyy = Math.max(fy + s * 0.5, y0 - s * 0.85);
      ctx.strokeText(n, x0 + s / 2, tyy);
      ctx.fillStyle = n <= 2 ? '#ff5a32' : '#ffd166';
      ctx.fillText(n, x0 + s / 2, tyy);
      ctx.restore();
    }

    // Метеориты в полёте
    for (const mt of m.meteors) {
      if (mt.state !== 'fall') continue;
      const yy = Math.min(mt.fy, mt.y + 0.6);
      for (const [cx, cy] of mt.cells) {
        const x0 = fx + (mt.x + cx) * s, y0 = py(yy + cy);
        const tr = ctx.createLinearGradient(0, y0 - s * 2, 0, y0 + s * 0.5);
        tr.addColorStop(0, 'rgba(255,200,80,0)');
        tr.addColorStop(1, 'rgba(255,120,40,0.75)');
        ctx.fillStyle = tr;
        ctx.beginPath();
        ctx.moveTo(x0 + s * 0.2, y0 + s * 0.4); ctx.lineTo(x0 + s * 0.5, y0 - s * 2); ctx.lineTo(x0 + s * 0.8, y0 + s * 0.4);
        ctx.closePath(); ctx.fill();
        drawCell(ctx, x0, y0, s, METEOR);
      }
    }

    for (const fl of g.flashes) {
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life / 0.5));
      ctx.fillStyle = fl.color;
      if (fl.r) { // вспышка взрыва: круг, расходящийся от шашки
        ctx.beginPath(); ctx.arc(fx + (fl.x + 0.5) * s, py(fl.y) + s / 2, s * fl.r * (1.2 - fl.life), 0, Math.PI * 2); ctx.fill();
      } else {
        rr(ctx, fx + fl.x * s, py(fl.y), s, s, s * 0.25);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    if (m.magma > 0) this.drawMagma(t, m.magma, fx, fy);
    if (m.wave > 0) this.drawWave(t, m.wave, fx, fy, fw, fh);

    if (g.nitro > 0) { // иней по краям, пока действует азот
      const a = Math.min(1, g.nitro / 3);
      for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[fx, 0, fx + s * 1.2, 0, fx, fy, s * 1.2, fh], [fx + fw, 0, fx + fw - s * 1.2, 0, fx + fw - s * 1.2, fy, s * 1.2, fh]]) {
        const gr = ctx.createLinearGradient(x0, y0, x1, y1);
        gr.addColorStop(0, `rgba(170,235,255,${0.45 * a})`);
        gr.addColorStop(1, 'rgba(170,235,255,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(rx, ry, rw, rh);
      }
    }

    if (m.curId === 'radiation') {
      const a = m.phase === 'warn' ? 0.05 + 0.05 * Math.sin(t * 8) : 0.16 + 0.06 * Math.sin(t * 25);
      ctx.fillStyle = `rgba(140,255,60,${a})`;
      ctx.fillRect(fx, fy, fw, fh);
    }
    if (m.curId === 'garbage' && m.phase === 'warn') {
      const gr = ctx.createLinearGradient(0, fy + fh - s * 2, 0, fy + fh);
      gr.addColorStop(0, 'rgba(255,60,40,0)');
      gr.addColorStop(1, `rgba(255,60,40,${0.35 + 0.2 * Math.sin(t * 12)})`);
      ctx.fillStyle = gr;
      ctx.fillRect(fx, fy + fh - s * 2, fw, s * 2);
    }
    if (m.curId === 'magma' && m.phase === 'warn') {
      const gr = ctx.createLinearGradient(0, fy + fh - s * 1.5, 0, fy + fh);
      gr.addColorStop(0, 'rgba(255,110,0,0)');
      gr.addColorStop(1, `rgba(255,110,0,${0.3 + 0.2 * Math.sin(t * 6)})`);
      ctx.fillStyle = gr;
      ctx.fillRect(fx, fy + fh - s * 1.5, fw, s * 1.5);
    }

    for (const pt of g.particles) {
      if (pt.delay > 0) continue;
      if (pt.bubble) { // пузырёк: колечко с бликом, покачивается и тает на подъёме
        const a = Math.max(0, pt.life / pt.max);
        const cx = fx + (pt.x + Math.sin(t * 6 + pt.ph) * 0.08) * s, cy = py(pt.y), r = pt.size * s * (0.7 + 0.3 * (1 - a));
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = '#d8f3ff';
        ctx.lineWidth = Math.max(1, s * 0.035);
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(cx - r * 0.35, cy - r * 0.35, r * 0.25, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      if (pt.star) { // салют: круглые звёзды со свечением и мерцанием
        const a = Math.max(0, pt.life / pt.max) * (0.75 + 0.25 * Math.sin(t * 40 + pt.x * 7));
        const cx = fx + pt.x * s, cy = py(pt.y), r = pt.size * s * 0.5;
        ctx.globalCompositeOperation = 'lighter'; // звёзды светятся поверх стакана
        ctx.globalAlpha = a * 0.45;
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(cx, cy, r * 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a;
        ctx.beginPath(); ctx.arc(cx, cy, r * 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        continue;
      }
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = COLORS[typeof pt.color === 'number' && pt.color >= ICE ? pt.color - ICE : pt.color] || pt.color;
      const sz = pt.size * s;
      ctx.fillRect(fx + pt.x * s - sz / 2, py(pt.y) - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(s * 0.62)}px system-ui, -apple-system, Roboto, sans-serif`;
    ctx.lineJoin = 'round';
    for (const tx of g.texts) {
      ctx.globalAlpha = Math.min(1, tx.life * 2);
      ctx.lineWidth = s * 0.16;
      ctx.strokeStyle = INK;
      ctx.strokeText(tx.text, fx + tx.x * s, py(tx.y));
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, fx + tx.x * s, py(tx.y));
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (g.torpShot && g.torpShot.cx !== undefined) { // торпеда в полёте: серое тело, красная головная часть
      const sh = g.torpShot, x = fx + sh.cx * s, y = py(sh.cy);
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#8fa3b3'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, s * 0.06);
      ctx.scale(1.5, 1.5); ctx.beginPath(); ctx.ellipse(0, s * 0.25, s * 0.16, s * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff5a5f'; ctx.beginPath(); ctx.ellipse(0, -s * 0.05, s * 0.16, s * 0.14, 0, Math.PI, 0); ctx.fill();
      ctx.restore();
    }
    if (m.jaw) this.drawJaw(t, m.jaw, fx + m.jaw.x * s, py(m.jaw.y));
    if (m.crack) this.drawCrack(m.crack, fx + m.crack.x * s, py(m.crack.y));

    // Стрелки над колонками метеоритов
    if (m.marks.length) {
      ctx.fillStyle = Math.floor(t * 8) % 2 ? '#ff5a32' : '#ffd166';
      for (const c of m.marks) {
        const cx = fx + c * s + s / 2;
        ctx.beginPath(); ctx.moveTo(cx - s * 0.25, s * 0.05); ctx.lineTo(cx + s * 0.25, s * 0.05); ctx.lineTo(cx, f - s * 0.02); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
  }

  // Фон шахты: тёплый свет фонаря сверху и раскосы крепи в верхних углах.
  drawMineBack(t, fx, fy, fw, fh) {
    const { ctx, s } = this;
    const flick = 0.9 + 0.1 * Math.sin(t * 7) * Math.sin(t * 3.1);
    const lamp = ctx.createRadialGradient(fx + fw / 2, fy, s * 0.3, fx + fw / 2, fy, fh * 0.9);
    lamp.addColorStop(0, `rgba(255,196,110,${0.22 * flick})`);
    lamp.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(fx, fy, fw, fh);
    ctx.save();
    ctx.fillStyle = '#6e4520';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, s * 0.06);
    for (const dir of [1, -1]) {
      const x0 = dir > 0 ? fx : fx + fw;
      ctx.beginPath();
      ctx.moveTo(x0, fy); ctx.lineTo(x0 + dir * s * 1.3, fy); ctx.lineTo(x0, fy + s * 1.3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // Лампа на крючке
    ctx.strokeStyle = 'rgba(29,27,46,0.8)';
    ctx.beginPath(); ctx.moveTo(fx + fw / 2, fy); ctx.lineTo(fx + fw / 2, fy + s * 0.25); ctx.stroke();
    ctx.fillStyle = `rgba(255,214,120,${0.85 * flick})`;
    ctx.beginPath(); ctx.arc(fx + fw / 2, fy + s * 0.38, s * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawIdle(t) {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.cw, this.ch);
    this.drawFrame(t, null);
    const { f, s } = this;
    rr(ctx, f, f, DIM.W * s, DIM.H * s, s * 0.18);
    ctx.fillStyle = this.skin === 'mine' ? '#2e2116' : this.skin === 'ark' ? '#14304a' : '#2c1d25';
    ctx.fill();
    if (this.skin === 'ark') { ctx.save(); rr(ctx, f, f, DIM.W * s, DIM.H * s, s * 0.18); ctx.clip(); this.drawArkBack(t, f, f, DIM.W * s, DIM.H * s); ctx.restore(); }
    if (this.skin === 'mine') { ctx.save(); rr(ctx, f, f, DIM.W * s, DIM.H * s, s * 0.18); ctx.clip(); this.drawMineBack(t, f, f, DIM.W * s, DIM.H * s); ctx.restore(); }
  }

  drawNext(queue) {
    const { nctx: ctx, dpr, ncw, nch } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ncw, nch);
    const slot = ncw / 3;
    queue.slice(0, 3).forEach((item, i) => {
      const sh = { cells: item.cells, color: SHAPES[item.key].color };
      const w = Math.max(...sh.cells.map(c => c[0])) + 1, h = Math.max(...sh.cells.map(c => c[1])) + 1;
      if (item.anom) { rr(ctx, i * slot + 1, 1, slot - 2, nch - 2, 8); ctx.fillStyle = 'rgba(179,136,255,0.35)'; ctx.fill(); }
      const cs = Math.min(i === 0 ? 11 : 8.5, (slot - 6) / w, (nch - 6) / h);
      const ox = i * slot + (slot - w * cs) / 2, oy = (nch - h * cs) / 2;
      if (i === 0) { rr(ctx, 1, 1, slot - 2, nch - 2, 8); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill(); }
      for (const [cx, cy] of sh.cells) drawCell(ctx, ox + cx * cs, oy + cy * cs, cs, sh.color, i === 0 ? 1 : 0.7);
    });
  }
}
