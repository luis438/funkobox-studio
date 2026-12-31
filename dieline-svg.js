/* ==========================================================================
   FunkoBox Studio Web · dieline-svg.js
   Generador del troquel (SVG, unidades en mm), caras, hojas y vista 3D.
   ========================================================================== */
(function (global) {
  'use strict';

  const FONT = "Impact,'Haettenschweiler','Arial Narrow Bold','Arial Black',sans-serif";
  const BODY = "'Segoe UI',Roboto,Arial,Helvetica,sans-serif";
  let CUR_TITLE = FONT, CUR_BODY = BODY, CUR_WF = 0.55, CUR_BWF = 0.60;
  const PAPER = { letter: [215.9, 279.4], a4: [210, 297] };
  const MARGIN = 10;            // margen exterior de cada hoja (marcas, etiquetas, regla)
  const PX = 96 / 25.4;         // px CSS por mm
  const QR = global.QRCode || (typeof require === 'function' ? require('./qr-code.js') : null);
  const BRAND_LOGO = global.BRAND_LOGO_URI || (typeof require === 'function' ? require('./brand-logo.js') : '');
  const POP_LOGO = global.POP_LOGO || (typeof require === 'function' ? require('./pop-logo.js') : null);
  const popAR = () => (POP_LOGO && POP_LOGO.ar) || (100 / 76);
  const QR_URL = 'https://www.instagram.com/mimo._3d?fqnt=ZnowdjdmZGdpejl2';
  let qrCache = null;
  function getQR() { return qrCache || (qrCache = QR ? QR.encode(QR_URL) : null); }

  /* ---------- utilidades ---------- */
  const f = n => Math.round(n * 1000) / 1000;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  function hex2rgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgb2hex(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
  function lum(h) { const [r, g, b] = hex2rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
  const ink = h => lum(h) > 0.62 ? '#14141c' : '#ffffff';
  function fmtNum(n) {
    let s = String(n == null ? '' : n).trim().replace(/^#/, '');
    if (/^\d$/.test(s)) s = '0' + s;
    return '#' + (s || '00');
  }

  /* ---------- layout del troquel ---------- */
  function layout(st) {
    const W = +st.W, H = +st.H, D = +st.D, t = clamp(+st.tab || 12, 5, 30);
    const x1 = D, x2 = D + W, x3 = 2 * D + W, x4 = 2 * D + 2 * W, x5 = x4 + t;
    const y0 = t, y1 = t + D, y2 = y1 + H, y3 = y2 + D, y4 = y3 + t;
    return {
      W, H, D, t, x1, x2, x3, x4, x5, y0, y1, y2, y3, y4, Wt: x5, Ht: y4,
      faces: {
        left: { x: 0, y: y1, w: D, h: H }, front: { x: x1, y: y1, w: W, h: H },
        right: { x: x2, y: y1, w: D, h: H }, back: { x: x3, y: y1, w: W, h: H },
        lid: { x: x1, y: y0, w: W, h: D }, base: { x: x1, y: y2, w: W, h: D }
      }
    };
  }

  function ctx(st, o) {
    o = o || {};
    const P = st.col.P, S = st.col.S, B = st.col.B;
    const fT = (st.fontTitleSpec && st.fontTitleSpec.family) || FONT;
    const fB = (st.fontBodySpec && st.fontBodySpec.family) || BODY;
    const wf = (st.fontTitleSpec && st.fontTitleSpec.wf) || 0.55;
    const bwf = (st.fontBodySpec && st.fontBodySpec.wf) || 0.60;
    const cT = (st.fontTitleSpec && st.fontTitleSpec.css) || '';
    const cB = (st.fontBodySpec && st.fontBodySpec.css) || '';
    const fontCss = cT && cB && cT !== cB ? `${cT}\n${cB}` : (cT || cB);
    return {
      st, L: layout(st), pid: o.pid || 'x', hq: !!o.hq, preview: !!o.preview, guides: o.guides !== false,
      fTitle: fT, fBody: fB, wf, bwf, fontCss,
      rec: o.rec || {}, off: { x: 0, y: 0 }, fr: null, art: st.art || null, num: fmtNum(st.number), numRaw: fmtNum(st.number).replace(/^#/, ''), title: String(st.title || '').toUpperCase(),
      pal: { P, S, B, dark: mix(P, '#000000', 0.72), deep: mix(P, '#000000', 0.38), inkP: ink(P), inkS: ink(S) }
    };
  }
  function withFonts(c, fn) {
    const pT = CUR_TITLE, pB = CUR_BODY, pW = CUR_WF, pBW = CUR_BWF;
    CUR_TITLE = c.fTitle || FONT; CUR_BODY = c.fBody || BODY;
    CUR_WF = c.wf || 0.55; CUR_BWF = c.bwf || 0.60;
    try { return fn(); }
    finally { CUR_TITLE = pT; CUR_BODY = pB; CUR_WF = pW; CUR_BWF = pBW; }
  }
  const artHref = c => c.art ? (c.hq ? c.art.full : c.art.url) : '';
  const artDefs = c => {
    const st = c.fontCss ? `<style>${c.fontCss}</style>` : '';
    const pop = (POP_LOGO && POP_LOGO.uri) ? `<image id="${c.pid}pop" href="${POP_LOGO.uri}" width="${f(POP_LOGO.ar)}" height="1" preserveAspectRatio="none"/>` : '';
    const im = c.art ? `<image id="${c.pid}chr" href="${artHref(c)}" width="${f(c.art.ar)}" height="1" preserveAspectRatio="none"/>` : '';
    return st + pop + im;
  };

  /* ---------- primitivas gráficas ---------- */
  function T(x, y, s, size, o) {
    o = o || {};
    const fam = o.fixed ? (o.body ? BODY : FONT) : (o.body ? CUR_BODY : CUR_TITLE);
    const base = `font-family="${fam}" font-size="${f(size)}" text-anchor="${o.anchor || 'middle'}"` +
      (o.ls ? ` letter-spacing="${f(o.ls)}"` : '') + (o.weight ? ` font-weight="${o.weight}"` : '');
    let out = '';
    if (o.shadow) out += `<text x="${f(x + size * 0.05)}" y="${f(y + size * 0.065)}" ${base} fill="${o.shadow}" stroke="${o.shadow}" stroke-width="${f(size * 0.09)}" stroke-linejoin="round">${esc(s)}</text>`;
    out += `<text x="${f(x)}" y="${f(y)}" ${base} fill="${o.fill || '#fff'}"` +
      (o.stroke ? ` stroke="${o.stroke}" stroke-width="${f(size * (o.sw || 0.07))}" stroke-linejoin="round" paint-order="stroke"` : '') +
      (o.op != null ? ` opacity="${o.op}"` : '') + `>${esc(s)}</text>`;
    return out;
  }
  function splitLines(s) {
    const w = s.split(/\s+/).filter(Boolean);
    if (w.length < 2) return [s];
    let best = null;
    for (let i = 1; i < w.length; i++) {
      const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length);
      if (!best || m < best.m) best = { m, l: [a, b] };
    }
    return best.l;
  }
  function fitName(s, availW, availH, maxSize) {
    const text = s || ' ';
    const opts = [[text]], two = splitLines(text);
    if (two.length > 1) opts.push(two);
    let best = null;
    for (const lines of opts) {
      const mx = Math.max.apply(null, lines.map(l => l.length));
      const size = Math.min(maxSize, availW / (mx * CUR_WF), availH / (lines.length * 0.98));
      const sc = size * (lines.length === 1 ? 1.12 : 1);
      if (!best || sc > best.sc) best = { lines, size, sc };
    }
    return best;
  }
  function nameText(cx, cy, s, availW, availH, maxSize, o) {
    const b = fitName(s, Math.max(availW, 4), Math.max(availH, 4), maxSize);
    const lh = b.size * 0.98, top = cy - lh * b.lines.length / 2;
    return b.lines.map((l, i) => T(cx, top + lh * i + lh * 0.84, l, b.size, o)).join('');
  }
  const bevel = (x, y, w, h, b) => `${f(x + b)},${f(y)} ${f(x + w - b)},${f(y)} ${f(x + w)},${f(y + b)} ${f(x + w)},${f(y + h - b)} ${f(x + w - b)},${f(y + h)} ${f(x + b)},${f(y + h)} ${f(x)},${f(y + h - b)} ${f(x)},${f(y + b)}`;

  function popBadge(c, x, y, w, h) {
    if (POP_LOGO && POP_LOGO.uri) {
      const ht = Math.min(h, w / POP_LOGO.ar), wd = ht * POP_LOGO.ar;
      const dx = x + (w - wd) / 2, dy = y + (h - ht) / 2;
      return `<use href="#${c.pid}pop" transform="translate(${f(dx)} ${f(dy)}) scale(${f(ht)})"/>`;
    }
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(w / 100)} ${f(h / 76)})">` +
      `<path d="M50,2 C79,2 98,15 98,33 C98,51 79,63 50,63 C43,63 37,62 32,61 L16,74 L19,57 C8,51 2,43 2,33 C2,15 21,2 50,2 Z" fill="#fff" stroke="#111" stroke-width="3.4" stroke-linejoin="round"/>` +
      `<g transform="rotate(-5 50 32)">` +
      `<text x="52" y="44.5" font-family="${FONT}" font-size="35" text-anchor="middle" letter-spacing=".8" fill="#111" stroke="#111" stroke-width="4.2" stroke-linejoin="round">POP!</text>` +
      T(50, 42, 'POP!', 35, { fill: '#f8d84e', stroke: '#111', sw: 0.12, ls: 0.8, fixed: true }) +
      `</g><rect x="27" y="45.5" width="46" height="9.2" rx="4.6" fill="#d61f2c" transform="rotate(-3 50 50.1)"/></g>`;
  }
  function softNumCircle(c, cx, cy, r, txt, style) {
    const t = String(txt || '').replace(/^#/, '') || '00', size = Math.min(r * 1.15, (r * 1.6) / (t.length * 0.56));
    let fill = '#fff', inkC = '#111', stroke = '';
    if (style === 'soft') {
      fill = mix(c.pal.P, '#fff', 0.45);
      inkC = lum(fill) > 0.62 ? mix(c.pal.P, '#000', 0.5) : '#fff';
      stroke = ` stroke="${mix(c.pal.P, '#fff', 0.72)}" stroke-opacity=".6" stroke-width="${f(r * 0.06)}"`;
    } else if (style === 'dark') {
      fill = '#111'; inkC = '#fff';
    } else {
      stroke = ` stroke="#111" stroke-width="${f(r * 0.08)}"`;
    }
    return `<g><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}"${stroke}/>` +
      T(cx, cy + size * 0.38, t, size, { fill: inkC }) + '</g>';
  }
  function stickerFilter(id, r) {
    return `<filter id="${id}" x="-22%" y="-22%" width="144%" height="144%" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
      `<feMorphology in="SourceAlpha" operator="dilate" radius="${f(r)}" result="d1"/>` +
      `<feFlood flood-color="#fff" result="cw"/><feComposite in="cw" in2="d1" operator="in" result="w1"/>` +
      `<feMorphology in="d1" operator="dilate" radius="${f(r * 0.22)}" result="d2"/>` +
      `<feFlood flood-color="#1a1a22" flood-opacity=".4" result="cb"/><feComposite in="cb" in2="d2" operator="in" result="b1"/>` +
      `<feMerge><feMergeNode in="b1"/><feMergeNode in="w1"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  }
  function rays(cx, cy, R, n, fill, op) {
    let d = '';
    for (let i = 0; i < n; i += 2) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      d += `M${f(cx)} ${f(cy)}L${f(cx + R * Math.cos(a0))} ${f(cy + R * Math.sin(a0))}L${f(cx + R * Math.cos(a1))} ${f(cy + R * Math.sin(a1))}Z`;
    }
    return `<path d="${d}" fill="${fill}" opacity="${f(op * 0.4)}"/>`;
  }
  /* iconos de advertencia (0-3 años) y reciclaje */
  function warnIcon(cx, cy, r) {
    return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="#fff" stroke="#e11d2e" stroke-width="${f(r * 0.16)}"/>` +
      T(cx, cy + r * 0.28, '0-3', r * 0.78, { fill: '#111', fixed: true }) +
      `<line x1="${f(cx - r * 0.7)}" y1="${f(cy + r * 0.7)}" x2="${f(cx + r * 0.7)}" y2="${f(cy - r * 0.7)}" stroke="#e11d2e" stroke-width="${f(r * 0.16)}" stroke-linecap="round"/>`;
  }
  function recycleIcon(cx, cy, r) {
    const tp = [0, 1, 2].map(i => { const t = -Math.PI / 2 + i * 2 * Math.PI / 3; return [cx + r * 1.1 * Math.cos(t), cy + r * 0.12 + r * 1.1 * Math.sin(t)]; });
    let s = `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="#fff"/>`;
    for (let i = 0; i < 3; i++) {
      const a = tp[i], b = tp[(i + 1) % 3], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), hs = r * 0.3;
      const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p1 = P(0.18), p2 = P(0.62), h0 = P(0.86);
      s += `<line x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}" stroke="#15803d" stroke-width="${f(r * 0.2)}" stroke-linecap="round"/>` +
        `<polygon points="${f(h0[0] + hs * 0.5 * Math.cos(ang))},${f(h0[1] + hs * 0.5 * Math.sin(ang))} ${f(h0[0] + hs * 0.8 * Math.cos(ang + 2.2) - hs * 0.5 * Math.cos(ang))},${f(h0[1] + hs * 0.8 * Math.sin(ang + 2.2) - hs * 0.5 * Math.sin(ang))} ${f(h0[0] + hs * 0.8 * Math.cos(ang - 2.2) - hs * 0.5 * Math.cos(ang))},${f(h0[1] + hs * 0.8 * Math.sin(ang - 2.2) - hs * 0.5 * Math.sin(ang))}" fill="#15803d"/>`;
    }
    return s;
  }

  /* ---------- fondos (4 estilos) ---------- */
  function bg(c, w, h, id) {
    const { P, S, B } = c.pal, style = c.st.bgStyle;
    const R = fill => `<rect width="${f(w)}" height="${f(h)}" fill="${fill}"/>`;
    let d = '', b = '';
    if (style === 'gradient') {
      d = `<linearGradient id="${id}a" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${mix(P, '#fff', 0.2)}"/><stop offset=".5" stop-color="${P}"/><stop offset="1" stop-color="${mix(S, P, 0.25)}"/></linearGradient>` +
        `<radialGradient id="${id}b" cx=".25" cy=".12" r="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>`;
      b = R(`url(#${id}a)`) + R(`url(#${id}b)`);
    } else if (style === 'pattern') {
      d = `<pattern id="${id}a" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="1.7" cy="1.7" r=".78" fill="${S}" opacity=".42"/></pattern>` +
        `<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>`;
      b = R(P) + R(`url(#${id}a)`) + R(`url(#${id}b)`);
    } else if (style === 'classic') {
      const m = clamp(Math.min(w, h) * 0.035, 1.2, 3), i2 = m * 2.3, k = m * 0.9;
      const dia = (x, y) => `<polygon points="${f(x)},${f(y - k)} ${f(x + k)},${f(y)} ${f(x)},${f(y + k)} ${f(x - k)},${f(y)}" fill="${B}" stroke="${S}" stroke-width="${f(m * 0.15)}"/>`;
      b = R(P) +
        `<rect x="${f(m)}" y="${f(m)}" width="${f(w - 2 * m)}" height="${f(h - 2 * m)}" fill="none" stroke="${B}" stroke-width="${f(m * 0.3)}"/>` +
        `<rect x="${f(i2)}" y="${f(i2)}" width="${f(w - 2 * i2)}" height="${f(h - 2 * i2)}" fill="none" stroke="${S}" stroke-width="${f(m * 0.2)}"/>` +
        dia(i2, i2) + dia(w - i2, i2) + dia(i2, h - i2) + dia(w - i2, h - i2);
    } else b = R(P);
    return `<defs>${d}</defs>${b}`;
  }

  /* ---------- personaje ---------- */
  function charUse(c, bx, by, bw, bh, o) {
    o = o || {};
    const a = c.art; if (!a) return '';
    const X = xfOf(c, o.face), q = Math.round(X.rot / 90) % 2 !== 0, ar = q ? 1 / a.ar : a.ar;
    const sc = (o.scale == null ? 100 : o.scale) / 100 * X.s / 100;
    const vh = Math.min(bh, bw / ar) * sc, vw = vh * ar, ht = q ? vw : vh;
    const cx = bx + bw / 2 + ((o.dx || 0) + X.dx) / 100 * bw, cy = by + bh - vh / 2 + ((o.dy || 0) + X.dy) / 100 * bh;
    record(c, o.face, cx, cy, ht, a.ar, X, bw, bh);
    const flat = ((X.rot % 360) + 360) % 360 === 0 && !X.fv;
    const sh = o.shadow && flat ? `<ellipse cx="${f(cx)}" cy="${f(cy + vh / 2 - vh * 0.005)}" rx="${f(vw * 0.36)}" ry="${f(Math.max(vh * 0.025, 0.4))}" fill="#000" opacity=".22"/>` : '';
    return sh + `<use href="#${c.pid}chr" transform="${imgT(a, cx, cy, ht, X)}"/>`;
  }
  /* transformaciones por imagen/cara: giro, espejo, escala y desplazamiento (en %) */
  function xfOf(c, face) {
    const x = (face && c.st.xf && c.st.xf[face]) || {};
    return { rot: +x.rot || 0, fh: !!x.fh, fv: !!x.fv, s: x.s == null ? 100 : +x.s, dx: +x.dx || 0, dy: +x.dy || 0 };
  }
  const imgT = (a, cx, cy, ht, X) => `translate(${f(cx)} ${f(cy)}) rotate(${f(X.rot)}) scale(${X.fh ? -1 : 1} ${X.fv ? -1 : 1}) scale(${f(ht)}) translate(${f(-a.ar / 2)} -0.5)`;
  function record(c, face, cx, cy, ht, ar, X, bw, bh) {
    if (face && c.fr) c.rec[face] = { cx: cx + c.off.x, cy: cy + c.off.y, ht, ar, rot: X.rot, bw, bh, fr: c.fr };
  }

  /* ---------- ventana envolvente (frente + lateral derecho) con guía de corte para acetato ---------- */
  function roundLeftPath(x, y, w, h, r, open) {
    const rr = Math.min(r, w * 0.48, h * 0.48);
    return `M${f(x + w)} ${f(y)}L${f(x + rr)} ${f(y)}A${f(rr)} ${f(rr)} 0 0 0 ${f(x)} ${f(y + rr)}L${f(x)} ${f(y + h - rr)}A${f(rr)} ${f(rr)} 0 0 0 ${f(x + rr)} ${f(y + h)}L${f(x + w)} ${f(y + h)}${open ? '' : 'Z'}`;
  }
  function roundRightPath(x, y, w, h, r, open) {
    const rr = Math.min(r, w * 0.48, h * 0.48);
    return `M${f(x)} ${f(y)}L${f(x + w - rr)} ${f(y)}A${f(rr)} ${f(rr)} 0 0 1 ${f(x + w)} ${f(y + rr)}L${f(x + w)} ${f(y + h - rr)}A${f(rr)} ${f(rr)} 0 0 1 ${f(x + w - rr)} ${f(y + h)}L${f(x)} ${f(y + h)}${open ? '' : 'Z'}`;
  }
  function acetateGlare(x0, iy, totW, ih) {
    const band = (a, b, op) => `<polygon points="${f(x0 + totW * a)},${f(iy)} ${f(x0 + totW * b)},${f(iy)} ${f(x0 + totW * (b - 0.18))},${f(iy + ih)} ${f(x0 + totW * (a - 0.18))},${f(iy + ih)}" fill="#fff" opacity="${op}"/>`;
    return `<g pointer-events="none">${band(0.42, 0.54, '.12')}${band(0.76, 0.88, '.11')}${band(0.91, 0.94, '.07')}</g>`;
  }
  function winGeom(c) {
    const W = c.L.W, H = c.L.H, D = c.L.D;
    const uF = Math.min(W / 115, H / 160), mF = 4.5 * uF, legalH = 7.5 * uF, panelBottom = Math.max(H - mF - legalH, mF + 40);
    const topH = 18 * uF, botH = 18 * uF, botY = panelBottom - botH;
    const wx = mF + 13 * uF, wy = mF + topH + 1.5 * uF, wh = Math.max(botY - 1.5 * uF - wy, 10);
    const rx = 3.2 * uF, bw = 2 * uF, fl = 0.12;
    const uR = Math.min(D / 90, H / 160), mR = 5 * uR, colRW = 22 * uR;
    const maxWrap = Math.max(bw + 4, D - mR - colRW - 2 * uR);
    const wrapW = clamp(Math.min(D - mR - colRW - 3.5 * uR, D * 0.62), Math.min(bw + 6, maxWrap), maxWrap);
    const frontIW = W - (wx + bw), sideIW = Math.max(wrapW - bw, 1);
    return { uF, mF, legalH, panelBottom, topH, botH, botY, wx, wy, wh, rx, bw, fl, uR, mR, colRW, wrapW, frontIW, sideIW, totIW: frontIW + sideIW };
  }
  function windowFrame(c, id, x, y, w, h, rx, bw, content, o) {
    o = o || {};
    const p = c.pal, mode = o.mode || 'full', fl = o.fl == null ? 0.12 : o.fl;
    const ix = mode === 'openLeft' ? x : x + bw, iy = y + bw;
    const iw = Math.max(mode === 'full' ? w - 2 * bw : w - bw, 1), ih = Math.max(h - 2 * bw, 1);
    const irx = Math.max(rx - bw * 0.5, 0.8), gy = iy + ih * (1 - fl * 0.55), fy = iy + ih * (1 - fl);
    const aceta = c.preview && c.st.acetate ? (o.glare ? o.glare(ix, iy, iw, ih) : acetateGlare(ix, iy, iw, ih)) : '';
    const outer = mode === 'openRight' ? `<path d="${roundLeftPath(x, y, w, h, rx, false)}" fill="#fff"/>`
      : mode === 'openLeft' ? `<path d="${roundRightPath(x, y, w, h, rx, false)}" fill="#fff"/>`
      : `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(rx)}" fill="#fff"/>`;
    const innerClip = mode === 'openRight' ? `<path d="${roundLeftPath(ix, iy, iw, ih, irx, false)}"/>`
      : mode === 'openLeft' ? `<path d="${roundRightPath(ix, iy, iw, ih, irx, false)}"/>`
      : `<rect x="${f(ix)}" y="${f(iy)}" width="${f(iw)}" height="${f(ih)}" rx="${f(irx)}"/>`;
    const innerFill = mode === 'openRight' ? `<path d="${roundLeftPath(ix, iy, iw, ih, irx, false)}" fill="url(#${id}g)"/>`
      : mode === 'openLeft' ? `<path d="${roundRightPath(ix, iy, iw, ih, irx, false)}" fill="url(#${id}g)"/>`
      : `<rect x="${f(ix)}" y="${f(iy)}" width="${f(iw)}" height="${f(ih)}" rx="${f(irx)}" fill="url(#${id}g)"/>`;
    const cutPath = mode === 'openRight' ? roundLeftPath(ix, iy, iw, ih, irx, true)
      : mode === 'openLeft' ? roundRightPath(ix, iy, iw, ih, irx, true) : null;
    // línea guía de corte clara para el acetato cuando guides=true, o trazo fino de borde cuando guides=false
    const cutGuide = cutPath
      ? (c.guides
        ? `<path d="${cutPath}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".95" stroke-linecap="round"/><path d="${cutPath}" fill="none" stroke="#000" stroke-width=".48" stroke-linecap="round"/>`
        : `<path d="${cutPath}" fill="none" stroke="#111" stroke-opacity=".22" stroke-width=".28"/>`)
      : `<rect x="${f(ix)}" y="${f(iy)}" width="${f(iw)}" height="${f(ih)}" rx="${f(irx)}" fill="none" stroke="${c.guides ? '#000' : '#111'}" stroke-opacity="${c.guides ? '1' : '.22'}" stroke-width="${c.guides ? '.45' : '.28'}"/>`;
    const leftShade = mode === 'openLeft' ? '' : `<rect x="${f(ix)}" y="${f(iy)}" width="${f(iw * 0.06)}" height="${f(ih)}" fill="#000" opacity=".06"/>`;
    return `<defs><clipPath id="${id}">${innerClip}</clipPath>` +
      `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(p.B, '#fff', 0.65)}"/><stop offset=".75" stop-color="${mix(p.B, '#fff', 0.2)}"/><stop offset="1" stop-color="${mix(p.B, '#000', 0.05)}"/></linearGradient></defs>` +
      `${outer}${innerFill}<g clip-path="url(#${id})">` +
      `<rect x="${f(ix)}" y="${f(iy)}" width="${f(iw)}" height="${f(ih * 0.09)}" fill="#000" opacity=".06"/>${leftShade}` +
      `<rect x="${f(ix)}" y="${f(fy)}" width="${f(iw)}" height="${f(iy + ih - fy)}" fill="${mix(p.B, '#000', 0.28)}"/>` +
      `<rect x="${f(ix)}" y="${f(fy)}" width="${f(iw)}" height="${f(Math.max(bw * 0.14, 0.3))}" fill="${mix(p.B, '#000', 0.42)}"/>` +
      `${content(ix, iy, iw, ih, gy)}${aceta}</g>${cutGuide}`;
  }
  function bgPanel(c, x, y, w, h, id) {
    return `<g transform="translate(${f(x)} ${f(y)})"><clipPath id="${id}cp"><rect width="${f(w)}" height="${f(h)}"/></clipPath><g clip-path="url(#${id}cp)">${bg(c, w, h, id)}</g></g>`;
  }
  function peekingHead(c, id, clipBox, cx, cy, ht, X, rFilter, face) {
    if (!c.art) return '';
    if (face) record(c, face, cx, cy, ht, c.art.ar, X, clipBox.w, clipBox.h);
    const flt = rFilter ? ` filter="url(#${id}f)"` : '';
    const defs = (rFilter ? stickerFilter(id + 'f', rFilter) : '') +
      `<clipPath id="${id}c"><rect x="${f(clipBox.x)}" y="${f(clipBox.y)}" width="${f(clipBox.w)}" height="${f(clipBox.h)}"/></clipPath>`;
    return `<defs>${defs}</defs><g clip-path="url(#${id}c)"><g${flt}><use href="#${c.pid}chr" transform="${imgT(c.art, cx, cy, ht, X)}"/></g></g>`;
  }
  const nameClean = (cx, cy, s, availW, availH, maxSize, fill) => nameText(cx, cy, s, availW, availH, maxSize, { fill: fill || '#fff' });

  /* ---------- CARAS (estilo plantilla de referencia) ---------- */
  function front(c, w, h, id) {
    const p = c.pal, st = c.st, G = winGeom(c), u = G.uF, m = G.mF;
    const legalH = G.legalH, panelBottom = G.panelBottom, topH = G.topH, botH = G.botH, botY = G.botY;
    let s = `<rect width="${f(w)}" height="${f(h)}" fill="#fff"/>`;
    s += bgPanel(c, m, m, w - 2 * m, topH, id + 'ht');
    s += bgPanel(c, m, m + topH, 13 * u, Math.max(botY - (m + topH), 4), id + 'lp');
    s += bgPanel(c, m, botY, w - 2 * m, botH, id + 'bt');
    // ventana envolvente: abre sobre el borde derecho hacia la cara lateral contigua
    const ww = Math.max(w - G.wx, 10);
    s += windowFrame(c, id + 'w', G.wx, G.wy, ww, G.wh, G.rx, G.bw, (ix, iy, iw, ih, gy) =>
      charUse(c, ix + iw * 0.04, iy + ih * 0.04, iw * 0.92, gy - iy - ih * 0.04, { scale: st.fScale, dx: st.fDx, dy: st.fDy, shadow: true, face: 'front' }),
      { fl: G.fl, mode: 'openRight', glare: (ix, iy, iw, ih) => acetateGlare(ix, iy, G.totIW, ih) });
    // encabezado: globo POP! izquierda, categoría centro, círculo numérico suave derecha
    const nr = 7.2 * u, ncx = w - m - nr - 2 * u, ncy = m + topH / 2;
    const bw = 25 * u, bh = 24.5 * u, cat = String(st.category || '').toUpperCase();
    const catX0 = m + bw + 1.5 * u, catX1 = ncx - nr - 2 * u, catW = Math.max(catX1 - catX0, 8 * u);
    const cs = clamp(Math.min(6.4 * u, catW / (Math.max(cat.length, 1) * CUR_WF)), 1.6, 6.4 * u);
    s += T((catX0 + catX1) / 2, ncy + cs * 0.36, cat, cs, { fill: p.inkP, ls: cs * 0.04 });
    s += softNumCircle(c, ncx, ncy, nr, c.numRaw, 'soft');
    s += popBadge(c, m + 0.5 * u, m + 0.4 * u, bw, bh);
    // busto asomado en esquina inferior izquierda (recortado arriba de la tira legal)
    let peekW = 0;
    if (c.art) {
      peekW = Math.min(w * 0.35, (c.art.ar > 0.9 ? 42 : 32) * u);
      const peekH = Math.min(h * 0.42, 62 * u), ht = Math.min(peekH / 0.70, (peekW * 1.18) / c.art.ar), wd = ht * c.art.ar;
      const pcx = m + wd * 0.44, pcy = panelBottom - ht * 0.20, fh = xfOf(c, 'front').fh;
      s += peekingHead(c, id + 'pk', { x: m, y: m, w: w - 2 * m, h: panelBottom - m }, pcx, pcy, ht, { rot: 0, fh, fv: false }, 1.25 * u);
    }
    // nombre y subtítulo en bloque inferior, alineados en la zona libre derecha del busto
    const nx0 = m + (peekW ? peekW + 2 * u : 3 * u), nx1 = w - m - 2 * u, nw = Math.max(nx1 - nx0, 18 * u), ncx2 = (nx0 + nx1) / 2;
    s += nameClean(ncx2, botY + botH * 0.40, c.title, nw, botH * 0.58, 12.5 * u, p.inkP);
    const sub = String(st.subtitle || '').toUpperCase();
    if (sub) s += T(ncx2, botY + botH * 0.84, sub, clamp(Math.min(3.1 * u, nw / (sub.length * CUR_BWF)), 1.3, 3.1 * u), { body: true, weight: 700, fill: p.inkP, op: 0.85, ls: 0.2 * u });
    // tira blanca legal limpia debajo del bloque inferior
    const ly = panelBottom + legalH * 0.55, tx0 = nx0 + 4.5 * u;
    s += `<polygon points="${f(nx0 + 2 * u)},${f(ly - 2.2 * u)} ${f(nx0 + 0.3 * u)},${f(ly + 1.2 * u)} ${f(nx0 + 3.7 * u)},${f(ly + 1.2 * u)}" fill="none" stroke="#222" stroke-width="${f(0.4 * u)}" stroke-linejoin="round"/>` +
      T(nx0 + 2 * u, ly + 0.8 * u, '!', 2.3 * u, { body: true, weight: 800, fill: '#222', fixed: true });
    if (nx1 - tx0 > 12 * u) s += T((tx0 + nx1) / 2, ly + 0.8 * u, `${cat} · ${c.num}`, clamp(Math.min(2.6 * u, (nx1 - tx0) / (Math.max(cat.length + 6, 1) * CUR_BWF)), 1.2, 2.6 * u), { body: true, weight: 700, fill: '#333', ls: 0.15 * u });
    return s;
  }

  function leftFace(c, w, h, id) {
    const p = c.pal, st = c.st, u = Math.min(w / 90, h / 160), m = 5 * u;
    let s = `<rect width="${f(w)}" height="${f(h)}" fill="#fff"/>` + bgPanel(c, m, m, w - 2 * m, h - 2 * m, id + 'b');
    const bw = Math.min((w - 2 * m) * 0.54, 35 * u), bh = bw / popAR();
    s += popBadge(c, (w - bw) / 2, m + 3 * u, bw, bh);
    // figura completa centrada con contorno blanco tipo troquel
    const fy0 = m + bh + 5 * u, fy1 = h - m - 34 * u;
    s += `<defs>${stickerFilter(id + 'lf', 1.2 * u)}</defs><g filter="url(#${id}lf)">` +
      charUse(c, m + 5 * u, fy0, w - 2 * m - 10 * u, Math.max(fy1 - fy0, 16), { scale: st.sScale, shadow: false, face: 'left' }) + `</g>`;
    // nombre debajo y círculo numérico suave al pie
    s += nameClean(w / 2, h - m - 25 * u, c.title, w - 2 * m - 6 * u, 13 * u, 11 * u, p.inkP);
    s += softNumCircle(c, w / 2, h - m - 10 * u, 7.2 * u, c.numRaw, 'soft');
    return s;
  }

  function rightFace(c, w, h, id) {
    const st = c.st, G = winGeom(c), u = G.uR, m = G.mR;
    let s = `<rect width="${f(w)}" height="${f(h)}" fill="#fff"/>`;
    // columna derecha blanca: categoría arriba, nombre vertical en negro y círculo negro numérico abajo
    const colRW = G.colRW, rcx = w - m - colRW / 2;
    const cat = String(st.category || '').toUpperCase();
    const cs = clamp(Math.min(4 * u, colRW / (Math.max(cat.length, 1) * CUR_WF)), 1.3, 4 * u);
    s += T(rcx, m + 9 * u, cat, cs, { fill: '#111', ls: cs * 0.04 });
    const nr = 8.4 * u, nyBot = h - m - nr - 1 * u;
    const ny0 = m + 14 * u, ny1 = nyBot - nr - 4 * u, ncy = (ny0 + ny1) / 2;
    s += `<g transform="rotate(90 ${f(rcx)} ${f(ncy)})">${nameClean(rcx, ncy, c.title, Math.max(ny1 - ny0, 14), colRW - 2 * u, colRW * 0.72, '#111')}</g>`;
    s += softNumCircle(c, rcx, nyBot, nr, c.numRaw, 'dark');
    // columna izquierda: globo POP! arriba de G.wy, continuación de ventana envolvente y cabeza asomada abajo
    const colW = Math.max(G.wrapW - m, 10 * u);
    const bh = clamp(G.wy - m - 1 * u, 6 * u, 21 * u), bw = Math.min(colW - 2 * u, bh * popAR()), bhh = bw / popAR();
    s += popBadge(c, m + (colW - bw) / 2, m + Math.max((G.wy - m - bhh) / 2, 0.5 * u), bw, bhh);
    s += windowFrame(c, id + 'w', 0, G.wy, G.wrapW, G.wh, G.rx, G.bw, () => '', {
      fl: G.fl, mode: 'openLeft', glare: (ix, iy, iw, ih) => acetateGlare(-G.frontIW, iy, G.totIW, ih)
    });
    if (c.art) {
      const X = xfOf(c, 'right'), headY = G.wy + G.wh + 1 * u, headH = Math.max(h - m - headY, 8 * u);
      const q = Math.round(X.rot / 90) % 2 !== 0, ar = q ? 1 / c.art.ar : c.art.ar;
      const headW = Math.min(colW * 0.9, 34 * u), ht = Math.min(headH / 0.44, headW / ar) * X.s / 100;
      const cx = m + colW / 2 + X.dx / 100 * colW, cy = (h - m) + ht * 0.08 + X.dy / 100 * headH;
      s += peekingHead(c, id + 'rk', { x: m, y: headY, w: colW, h: headH }, cx, cy, ht, X, 1.0 * u, 'right');
    }
    return s;
  }

  function backFace(c, w, h, id) {
    const p = c.pal, st = c.st, u = Math.min(w / 115, h / 160), m = 5.5 * u;
    let s = `<rect width="${f(w)}" height="${f(h)}" fill="#fff"/>` + bgPanel(c, m, m, w - 2 * m, h - 2 * m, id + 'b');
    const pw = w - 2 * m, ph = h - 2 * m, cat = String(st.category || '').toUpperCase();
    // cabecera: globo POP! izquierda, categoría derecha, círculo numérico y título
    s += popBadge(c, m + 3 * u, m + 1.8 * u, 27 * u, 22.8 * u);
    const cs = clamp(Math.min(7.5 * u, (pw * 0.56) / (Math.max(cat.length, 1) * CUR_WF)), 1.6, 7.5 * u);
    s += T(m + pw * 0.66, m + 15.5 * u, cat, cs, { fill: p.inkP, ls: cs * 0.04 });
    s += softNumCircle(c, m + 16.5 * u, m + 31.5 * u, 6.5 * u, c.numRaw, 'soft');
    s += nameClean(m + pw * 0.64, m + 30.5 * u, c.title, pw * 0.62, 13 * u, 11.5 * u, p.inkP);
    // mitad izquierda: figura protagonista grande con contorno blanco
    const figY = m + 43 * u, figH = Math.max(ph - 48 * u, 16);
    s += `<defs>${stickerFilter(id + 'bf', 1.15 * u)}</defs><g filter="url(#${id}bf)">` +
      charUse(c, m + 2 * u, figY, pw * 0.45, figH, { scale: st.sScale, shadow: false, face: 'back' }) + `</g>`;
    // mitad derecha: ficha editorial sobria (sin sección de coleccionables)
    const cx = m + pw * 0.50, cy = m + 45 * u, cw = pw * 0.46, ch = Math.max(ph - 51 * u, 30);
    s += `<rect x="${f(cx)}" y="${f(cy)}" width="${f(cw)}" height="${f(ch)}" rx="${f(3 * u)}" fill="#000" fill-opacity=".18" stroke="${p.inkP}" stroke-opacity=".28" stroke-width="${f(0.35 * u)}"/>`;
    const pad = 4 * u, tx = cx + pad, tw = cw - 2 * pad, sub = String(st.subtitle || '').toUpperCase();
    s += T(tx, cy + 7.5 * u, 'EDICIÓN COLECCIONABLE', clamp(Math.min(3 * u, tw / 12.5), 1.3, 3 * u), { anchor: 'start', body: true, weight: 800, fill: p.inkP, op: 0.78, ls: 0.25 * u });
    s += `<rect x="${f(tx)}" y="${f(cy + 10 * u)}" width="${f(Math.min(14 * u, tw))}" height="${f(0.9 * u)}" fill="${p.S}"/>`;
    s += T(tx, cy + 23 * u, c.num, Math.min(11 * u, tw * 0.45), { anchor: 'start', fill: p.inkP });
    s += nameClean(cx + cw / 2, cy + 33 * u, c.title, tw, 12 * u, 9.5 * u, p.inkP);
    if (sub) s += T(cx + cw / 2, cy + 43 * u, sub, clamp(Math.min(3.1 * u, tw / (sub.length * CUR_BWF)), 1.3, 3.1 * u), { body: true, weight: 600, fill: p.inkP, op: 0.85, ls: 0.15 * u });
    const rows = [['SERIE', cat], ['FORMATO', st.mode === 'duo' ? 'DÚO / 2-PACK' : 'INDIVIDUAL'], ['NÚMERO', c.num]];
    const rowY0 = cy + Math.max(ch * 0.56, 52 * u), rowStep = Math.min(13 * u, (cy + ch - 5 * u - rowY0) / 3);
    rows.forEach(([k, v], i) => {
      const y = rowY0 + i * rowStep;
      s += `<line x1="${f(tx)}" y1="${f(y)}" x2="${f(tx + tw)}" y2="${f(y)}" stroke="${p.inkP}" stroke-opacity=".22" stroke-width="${f(0.25 * u)}"/>` +
        T(tx, y + rowStep * 0.42, k, Math.min(2.4 * u, rowStep * 0.24), { anchor: 'start', body: true, weight: 700, fill: p.inkP, op: 0.65, ls: 0.2 * u }) +
        T(tx, y + rowStep * 0.82, v, clamp(Math.min(3.2 * u, tw / (Math.max(v.length, 1) * CUR_BWF)), 1.3, 3.2 * u), { anchor: 'start', body: true, weight: 700, fill: p.inkP });
    });
    return s;
  }

  function lidFace(c, w, h, id) {
    const p = c.pal, u = Math.min(w / 115, h / 90), m = 5 * u;
    let s = `<rect width="${f(w)}" height="${f(h)}" fill="#fff"/>` + bgPanel(c, m, m, w - 2 * m, h - 2 * m, id + 'b');
    const pw = w - 2 * m, ph = h - 2 * m;
    // globo POP! arriba-derecha y círculo numérico suave arriba-izquierda
    s += popBadge(c, w - m - 36 * u, m + 3 * u, 32 * u, 32 * u);
    s += softNumCircle(c, m + 10 * u, m + 10 * u, 6 * u, c.numRaw, 'soft');
    // cabeza asomada abajo-izquierda (interactiva en 2D)
    if (c.art) {
      const X = xfOf(c, 'lid'), boxW = pw * 0.46, boxH = ph * 0.56;
      const q = Math.round(X.rot / 90) % 2 !== 0, ar = q ? 1 / c.art.ar : c.art.ar;
      const ht = Math.min(boxH / 0.48, boxW / ar) * X.s / 100;
      const cx = m + 3 * u + boxW * 0.5 + X.dx / 100 * boxW, cy = (h - m) + ht * 0.04 + X.dy / 100 * boxH;
      s += peekingHead(c, id + 'lh', { x: m, y: m, w: pw, h: ph }, cx, cy, ht, X, 1.15 * u, 'lid');
    }
    const nx = m + pw * 0.52, nw = Math.max(pw * 0.45, 16);
    s += nameClean(nx + nw / 2, h - m - 14 * u, c.title, nw, 18 * u, 13 * u, p.inkP);
    return s;
  }

  function baseFace(c, w, h, id) {
    const p = c.pal, st = c.st, u = Math.min(w / 115, h / 50), m = 5 * u;
    let s = `<rect width="${f(w)}" height="${f(h)}" fill="#fff"/>` + bgPanel(c, m, m, w - 2 * m, h - 2 * m, id + 'b');
    const pw = w - 2 * m, ph = h - 2 * m, cat = String(st.category || '').toUpperCase();
    // derecha: código QR real con quiet-zone blanca de 4 módulos
    const qrSize = Math.min(ph - 8 * u, pw * 0.36, 40 * u);
    const qx = w - m - 3.5 * u - qrSize, qy = m + Math.max((ph - qrSize - 4.5 * u) / 2, 1.5 * u);
    const qr = getQR();
    if (qr) s += QR.toSVG(qr, qx, qy, qrSize, 4);
    s += T(qx + qrSize / 2, qy + qrSize + 3.2 * u, '@mimo._3d', Math.min(2.6 * u, qrSize / 6), { body: true, weight: 700, fill: p.inkP, op: 0.9, fixed: true });
    // izquierda: logo Mimo3D + pastilla Mimo3D + ficha e íconos limpios
    const lx0 = m + 3.5 * u, lw = Math.max(qx - 3.5 * u - lx0, 20 * u);
    const logoS = Math.min(ph * 0.58, lw * 0.46, 36 * u), ly = m + Math.max(ph * 0.08, 2 * u);
    if (BRAND_LOGO) {
      s += `<defs><clipPath id="${id}lg"><rect x="${f(lx0)}" y="${f(ly)}" width="${f(logoS)}" height="${f(logoS)}" rx="${f(2 * u)}"/></clipPath></defs>` +
        `<rect x="${f(lx0)}" y="${f(ly)}" width="${f(logoS)}" height="${f(logoS)}" rx="${f(2 * u)}" fill="#fff"/>` +
        `<g clip-path="url(#${id}lg)"><image href="${BRAND_LOGO}" x="${f(lx0 + 0.6 * u)}" y="${f(ly + 0.6 * u)}" width="${f(logoS - 1.2 * u)}" height="${f(logoS - 1.2 * u)}" preserveAspectRatio="xMidYMid meet"/></g>` +
        `<rect x="${f(lx0)}" y="${f(ly)}" width="${f(logoS)}" height="${f(logoS)}" rx="${f(2 * u)}" fill="none" stroke="#0e3449" stroke-opacity=".2" stroke-width="${f(0.35 * u)}"/>`;
    }
    const tx0 = lx0 + (BRAND_LOGO ? logoS + 2.5 * u : 0), tw = Math.max(lx0 + lw - tx0, 12 * u), tcx = tx0 + tw / 2;
    const bh = clamp(ph * 0.24, 6 * u, 11 * u), bw = Math.min(tw, 36 * u), bx = tcx - bw / 2, by = ly;
    s += `<rect x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${f(bh)}" rx="${f(1.6 * u)}" fill="#fff"/>` +
      `<rect x="${f(bx)}" y="${f(by)}" width="${f(2 * u)}" height="${f(bh)}" rx="${f(0.9 * u)}" fill="#11b3d8"/>` +
      T(bx + 2.5 * u + (bw - 2.5 * u) / 2, by + bh * 0.70, 'Mimo3D', clamp(Math.min(bh * 0.58, (bw - 5 * u) / 4.2), 1.8 * u, 7 * u), { body: true, weight: 800, fill: '#0e3449', ls: 0.15 * u, fixed: true });
    const ty1 = by + bh + Math.max(ph * 0.14, 4 * u);
    s += nameClean(tcx, ty1, c.title, tw, Math.max(ph * 0.20, 5.5 * u), 6.2 * u, p.inkP);
    s += T(tcx, ty1 + Math.max(ph * 0.13, 3.8 * u), `${cat} · ${c.num}`, clamp(Math.min(2.4 * u, tw / (Math.max(cat.length + 5, 1) * CUR_BWF)), 1.2, 2.4 * u), { body: true, weight: 700, fill: p.inkP, op: 0.85, ls: 0.12 * u });
    const ir = Math.min(4.6 * u, ph * 0.15), iy = h - m - ir - 1.5 * u;
    s += `<g>${warnIcon(lx0 + ir, iy, ir)}${recycleIcon(lx0 + 3 * ir + 2.5 * u, iy, ir)}</g>`;
    return s;
  }

  /* ---------- composición del troquel ---------- */
  const FACE_FN = { front, left: leftFace, right: rightFace, back: backFace, lid: lidFace, base: baseFace };
  function placeFace(c, name, x, y, w, h) {
    const id = `${c.pid}${name}`;
    c.off = { x, y }; c.fr = { x, y, w, h };
    return `<g transform="translate(${f(x)} ${f(y)})"><clipPath id="${id}c"><rect width="${f(w)}" height="${f(h)}"/></clipPath><g clip-path="url(#${id}c)">${FACE_FN[name](c, w, h, id)}</g></g>`;
  }
  function silhouette(L) {
    const cc = L.t * 0.45, cc2 = Math.min(cc, L.D * 0.3), g = L.t * 0.7, ft = clamp(L.t * 1.35, L.t, L.D * 0.5);
    return `M${f(L.x1)} ${f(L.y0)} L${f(L.x1 + cc)} 0 L${f(L.x2 - cc)} 0 L${f(L.x2)} ${f(L.y0)} L${f(L.x2)} ${f(L.y1)} ` +
      `L${f(L.x2 + cc2)} ${f(L.y1 - ft)} L${f(L.x3 - cc2)} ${f(L.y1 - ft)} L${f(L.x3)} ${f(L.y1)} ` +
      `L${f(L.x4)} ${f(L.y1)} L${f(L.x5)} ${f(L.y1 + g)} L${f(L.x5)} ${f(L.y2 - g)} L${f(L.x4)} ${f(L.y2)} ` +
      `L${f(L.x3)} ${f(L.y2)} L${f(L.x3 - cc2)} ${f(L.y2 + ft)} L${f(L.x2 + cc2)} ${f(L.y2 + ft)} L${f(L.x2)} ${f(L.y2)} ` +
      `L${f(L.x2)} ${f(L.y3)} L${f(L.x2 - cc)} ${f(L.y4)} L${f(L.x1 + cc)} ${f(L.y4)} L${f(L.x1)} ${f(L.y3)} L${f(L.x1)} ${f(L.y2)} ` +
      `L${f(L.x1 - cc2)} ${f(L.y2 + ft)} L${f(cc2)} ${f(L.y2 + ft)} L0 ${f(L.y2)} L0 ${f(L.y1)} ` +
      `L${f(cc2)} ${f(L.y1 - ft)} L${f(L.x1 - cc2)} ${f(L.y1 - ft)} L${f(L.x1)} ${f(L.y1)} Z`;
  }
  function group(st, o) {
    const c = ctx(st, o), L = c.L, F = L.faces;
    return withFonts(c, () => {
      const cc = L.t * 0.45, cc2 = Math.min(cc, L.D * 0.3), g = L.t * 0.7, ft = clamp(L.t * 1.35, L.t, L.D * 0.5);
      let s = `<defs>${artDefs(c)}<pattern id="${c.pid}hatch" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="2" fill="#f3f3f6"/><line x1="0" y1="0" x2="0" y2="2" stroke="#9a9aa8" stroke-width=".5"/></pattern></defs>`;
      // pestañas blancas de cierre y guardapolvos, más pestaña lateral de pegado rayada
      s += `<polygon points="${f(L.x1)},${f(L.y0)} ${f(L.x1 + cc)},0 ${f(L.x2 - cc)},0 ${f(L.x2)},${f(L.y0)}" fill="#fff"/>`;
      s += `<polygon points="${f(L.x1)},${f(L.y3)} ${f(L.x2)},${f(L.y3)} ${f(L.x2 - cc)},${f(L.y4)} ${f(L.x1 + cc)},${f(L.y4)}" fill="#fff"/>`;
      s += `<polygon points="0,${f(L.y1)} ${f(cc2)},${f(L.y1 - ft)} ${f(L.x1 - cc2)},${f(L.y1 - ft)} ${f(L.x1)},${f(L.y1)}" fill="#fff"/>`;
      s += `<polygon points="0,${f(L.y2)} ${f(L.x1)},${f(L.y2)} ${f(L.x1 - cc2)},${f(L.y2 + ft)} ${f(cc2)},${f(L.y2 + ft)}" fill="#fff"/>`;
      s += `<polygon points="${f(L.x2)},${f(L.y1)} ${f(L.x2 + cc2)},${f(L.y1 - ft)} ${f(L.x3 - cc2)},${f(L.y1 - ft)} ${f(L.x3)},${f(L.y1)}" fill="#fff"/>`;
      s += `<polygon points="${f(L.x2)},${f(L.y2)} ${f(L.x3)},${f(L.y2)} ${f(L.x3 - cc2)},${f(L.y2 + ft)} ${f(L.x2 + cc2)},${f(L.y2 + ft)}" fill="#fff"/>`;
      s += `<polygon points="${f(L.x4)},${f(L.y1)} ${f(L.x5)},${f(L.y1 + g)} ${f(L.x5)},${f(L.y2 - g)} ${f(L.x4)},${f(L.y2)}" fill="url(#${c.pid}hatch)"/>`;
      for (const n of ['lid', 'base', 'left', 'front', 'right', 'back']) s += placeFace(c, n, F[n].x, F[n].y, F[n].w, F[n].h);
      if (c.guides) {
        const fold = `M${f(L.x1)} ${f(L.y1)}V${f(L.y2)}M${f(L.x2)} ${f(L.y1)}V${f(L.y2)}M${f(L.x3)} ${f(L.y1)}V${f(L.y2)}M${f(L.x4)} ${f(L.y1)}V${f(L.y2)}` +
          `M0 ${f(L.y1)}H${f(L.x3)}M0 ${f(L.y2)}H${f(L.x3)}M${f(L.x1)} ${f(L.y0)}H${f(L.x2)}M${f(L.x1)} ${f(L.y3)}H${f(L.x2)}`;
        s += `<path d="${fold}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width=".95" stroke-linecap="round"/>`;
        s += `<path d="${fold}" fill="none" stroke="#d6007a" stroke-width=".45" stroke-dasharray="2.6 1.4" stroke-linecap="round"/>`;
        s += `<path d="${silhouette(L)}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.1" stroke-linejoin="round"/>`;
        s += `<path d="${silhouette(L)}" fill="none" stroke="#000" stroke-width=".5" stroke-linejoin="round"/>`;
      }
      return s;
    });
  }

  const NS = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';

  function ruler(x, y, label) {
    let s = `<g stroke="#111" stroke-width=".25" fill="none"><line x1="${x}" y1="${y}" x2="${x + 50}" y2="${y}"/>`;
    for (let i = 0; i <= 50; i += 5) s += `<line x1="${x + i}" y1="${y - (i % 10 === 0 ? 2 : 1.2)}" x2="${x + i}" y2="${y + (i % 10 === 0 ? 2 : 1.2)}"/>`;
    return s + `</g>` + `<text x="${x + 52}" y="${y + 0.9}" font-family="${BODY}" font-size="2.6" fill="#111">${label || '50 mm'}</text>`;
  }

  /* leyenda de guías (margen exterior, nunca sobre las caras) */
  function legend(x, y) {
    const t = (tx, s) => `<text x="${tx}" y="${y + 0.9}" font-family="${BODY}" font-size="2.4" fill="#111">${s}</text>`;
    return `<line x1="${x}" y1="${y}" x2="${x + 8}" y2="${y}" stroke="#000" stroke-width=".5"/>${t(x + 9.5, 'Corte')}` +
      `<line x1="${x + 22}" y1="${y}" x2="${x + 30}" y2="${y}" stroke="#d6007a" stroke-width=".45" stroke-dasharray="2.6 1.4"/>${t(x + 31.5, 'Doblez')}` +
      `<rect x="${x + 47}" y="${y - 1.6}" width="6" height="3.2" fill="url(#legh)" stroke="#000" stroke-width=".2"/>${t(x + 54.5, 'Pegar')}` +
      `<defs><pattern id="legh" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="2" fill="#f3f3f6"/><line x1="0" y1="0" x2="0" y2="2" stroke="#9a9aa8" stroke-width=".5"/></pattern></defs>`;
  }

  /* ---------- hojas ---------- */
  /* Zonas críticas (ventanas, personajes, nombres, cabeceras) con peso y penalización central `peak`
     para alejar los cortes del centro de las figuras y textos principales. */
  function critical(st) {
    const L = layout(st), F = L.faces, X = [], Y = [];
    const uF = Math.min(L.W / 115, L.H / 160), uS = Math.min(L.D / 90, L.H / 160), uL = Math.min(L.W / 115, L.D / 90), uB = Math.min(L.W / 115, L.D / 50);
    const R = (x0, x1, y0, y1, w, peak) => { X.push({ a: x0, b: x1, w, peak: peak || 0 }); Y.push({ a: y0, b: y1, w, peak: peak || 0 }); };
    let q = F.front; const fy1 = q.y, fy2 = q.y + q.h, mF = 4.5 * uF;
    R(q.x + mF, q.x + q.w - mF, fy1 + mF, fy1 + 22.5 * uF, 8, 4);
    R(q.x + mF + 13 * uF, q.x + q.w - mF, fy1 + 24 * uF, fy2 - 31 * uF, 5, 8);
    R(q.x + mF, q.x + q.w - mF, fy2 - 30 * uF, fy2 - mF, 10, 5);
    q = F.left; const mS = 5 * uS;
    R(q.x + mS, q.x + q.w - mS, q.y + mS + 3 * uS, q.y + mS + 36 * uS, 7, 3);
    R(q.x + mS + 5 * uS, q.x + q.w - mS - 5 * uS, q.y + mS + 38 * uS, q.y + q.h - mS - 34 * uS, 4, 5);
    R(q.x + mS, q.x + q.w - mS, q.y + q.h - mS - 32 * uS, q.y + q.h - mS, 8, 4);
    q = F.right;
    R(q.x + mS, q.x + q.w - mS, q.y + mS + 2 * uS, q.y + mS + 28 * uS, 6, 3);
    R(q.x + mS, q.x + q.w - mS, q.y + mS + 30 * uS, q.y + q.h - mS - 26 * uS, 4, 5);
    R(q.x + mS, q.x + q.w - mS, q.y + q.h - mS - 24 * uS, q.y + q.h - mS, 8, 4);
    q = F.back; const mB = 5.5 * uF;
    R(q.x + mB, q.x + q.w - mB, q.y + mB + 2 * uF, q.y + mB + 44 * uF, 9, 4);
    R(q.x + mB, q.x + q.w - mB, q.y + mB + 46 * uF, q.y + q.h - mB - 4 * uF, 4, 6);
    q = F.lid; R(q.x + 6 * uL, q.x + q.w - 6 * uL, q.y + 6 * uL, q.y + q.h - 6 * uL, 5, 3);
    q = F.base; R(q.x + 6 * uB, q.x + q.w - 6 * uB, q.y + 6 * uB, q.y + q.h - 6 * uB, 3, 2);
    return { x: X, y: Y, foldsX: [L.x1, L.x2, L.x3, L.x4], foldsY: [L.y0, L.y1, L.y2, L.y3] };
  }

  /* Cortes de hoja en un eje.
     tw > 0  : pestañas de pegado. Cada hoja imprime su ventana de diseño sin solape; la pestaña (tw mm) queda fuera
               del diseño, en el margen imprimible de la hoja anterior, y la hoja siguiente se pega sobre ella.
     tw == 0 : solape clásico de `ov` mm.
     Con smart=true usa programación dinámica 1D para alinear cortes con pliegues (coste 0) o márgenes seguros. */
  function axisCuts(total, aw, ov, crit, folds, tw, smart, relax, off) {
    const tab = tw > 0, cap = tab ? aw - tw : aw - ov;
    const firstMax = tab ? cap : aw - ov / 2, lastMax = tab ? aw : aw - ov / 2;
    if (total <= aw + 0.001) return { starts: [0], ends: [total], seams: [] };

    const evalCut = v => {
      for (const fe of folds) if (Math.abs(v - fe) <= 0.15) return { cost: 0, tier: 'fold' };
      let sum = 0;
      for (const r of crit) {
        if (v > r.a && v < r.b) {
          const mid = (r.a + r.b) / 2, half = Math.max((r.b - r.a) / 2, 1);
          sum += r.w + (r.peak || 0) * Math.max(0, 1 - Math.abs(v - mid) / half);
        }
      }
      return sum === 0 ? { cost: 0.5, tier: 'margin' } : { cost: 0.5 + sum, tier: 'cut' };
    };

    const blindN = tab ? Math.ceil((total - aw) / cap) + 1 : Math.ceil((total - ov) / cap);
    const minSpan = Math.min(35, cap * 0.25);
    const uniform = () => {
      const p = []; let e = firstMax, g = 0;
      p.push(e);
      while (total - e > lastMax + 0.001 && g++ < 50) { e += cap; if (e < total - 1) p.push(e); else break; }
      return p;
    };

    let seamsPos = null;
    if (!smart) {
      seamsPos = uniform();
    } else {
      const raw = [];
      for (const fe of folds) if (fe >= minSpan - 1e-6 && fe <= total - 5) raw.push(fe);
      for (const r of crit) {
        if (r.a >= minSpan - 1e-6 && r.a <= total - 5) raw.push(r.a);
        if (r.b >= minSpan - 1e-6 && r.b <= total - 5) raw.push(r.b);
      }
      for (let v = Math.ceil(minSpan); v <= total - 5; v += 2) raw.push(v);
      raw.sort((a, b) => a - b);
      const cands = [];
      for (const v of raw) if (!cands.length || v - cands[cands.length - 1] > 0.05) cands.push(v);
      const evals = cands.map(evalCut);

      const solveK = K => {
        const m = K - 1, nc = cands.length;
        if (m <= 0 || !nc) return null;
        let dp = new Float64Array(nc).fill(Infinity);
        const prevs = [];
        for (let i = 0; i < nc; i++) {
          const e = cands[i];
          if (e >= minSpan - 1e-6 && e <= firstMax + 1e-6) dp[i] = evals[i].cost + 1e-4 * Math.abs(e - firstMax * 0.85);
        }
        for (let s = 1; s < m; s++) {
          const nextDp = new Float64Array(nc).fill(Infinity), prev = new Int32Array(nc).fill(-1);
          for (let j = 0; j < nc; j++) {
            const cj = cands[j], ej = evals[j].cost;
            let bestV = Infinity, bestI = -1;
            for (let i = 0; i < j; i++) {
              if (dp[i] === Infinity) continue;
              const d = cj - cands[i];
              if (d < minSpan - 1e-6) break;
              if (d > cap + 1e-6) continue;
              const val = dp[i] + ej + 1e-4 * Math.abs(d - cap * 0.85);
              if (val < bestV) { bestV = val; bestI = i; }
            }
            nextDp[j] = bestV; prev[j] = bestI;
          }
          dp = nextDp; prevs.push(prev);
        }
        let bestEnd = -1, bestVal = Infinity;
        for (let i = 0; i < nc; i++) {
          if (dp[i] < bestVal && total - cands[i] <= lastMax + 1e-6) { bestVal = dp[i]; bestEnd = i; }
        }
        if (bestEnd < 0) return null;
        const idx = new Array(m); let cur = bestEnd;
        for (let s = m - 1; s >= 0; s--) { idx[s] = cur; if (s > 0) cur = prevs[s - 1][cur]; }
        const pos = idx.map(i => cands[i]);
        const realCost = idx.reduce((a, i) => a + evals[i].cost, 0);
        return { pos, cost: realCost };
      };

      let best = solveK(blindN);
      if (relax && (!best || best.cost > 0.5)) {
        const maxK = Math.min(blindN + 2, 6);
        for (let K = blindN + 1; K <= maxK; K++) {
          const sol = solveK(K);
          if (sol && (!best || sol.cost < best.cost - 1e-6)) {
            best = sol;
            if (best.cost <= 0.5) break;
          }
        }
      }
      seamsPos = best ? best.pos : uniform();
    }

    if (off && seamsPos.length) {
      const shifted = [];
      let prev = 0;
      for (let i = 0; i < seamsPos.length; i++) {
        const hi = i === 0 ? firstMax : prev + cap;
        const lo = prev + 15;
        const v = clamp(seamsPos[i] + off, Math.min(lo, hi), hi);
        if (v < total - 5) { shifted.push(v); prev = v; }
      }
      if (!shifted.length) shifted.push(clamp(firstMax, 15, total - 1));
      let g = 0;
      while (total - shifted[shifted.length - 1] > lastMax + 0.001 && g++ < 30) {
        const nxt = shifted[shifted.length - 1] + cap;
        if (nxt < total - 1) shifted.push(nxt); else break;
      }
      seamsPos = shifted;
    }

    const seams = seamsPos.map(e => {
      const info = evalCut(e);
      return { pos: e, natural: info.tier === 'fold', safe: info.tier !== 'cut', tier: info.tier, cost: info.cost };
    });
    if (tab) return { starts: [0].concat(seamsPos), ends: seamsPos.concat([total]), seams };
    const starts = [0].concat(seamsPos.map(e => e - ov / 2));
    return { starts, ends: starts.map(s => s + aw), seams };
  }
  function plan(st) {
    const L = layout(st), base = PAPER[st.paper] || PAPER.letter, ov = clamp(+st.overlap || 0, 0, 40);
    const twWant = st.glueTabs !== false ? clamp(+st.tabW || 12, 8, 25) : 0;
    const orients = st.orient === 'portrait' ? ['portrait'] : st.orient === 'landscape' ? ['landscape'] : ['portrait', 'landscape'];
    const crit = critical(st), smart = st.smartCut !== false, relax = !!st.safeCut;
    let best = null;
    for (const o of orients) {
      const pw = o === 'portrait' ? base[0] : base[1], ph = o === 'portrait' ? base[1] : base[0];
      const aw = pw - 2 * MARGIN, ah = ph - 2 * MARGIN;
      const tw = (L.Wt <= aw + 0.001 && L.Ht <= ah + 0.001) ? 0 : twWant;
      const ax = axisCuts(L.Wt, aw, ov, crit.x, crit.foldsX, tw, smart, relax, +st.cutOffX || 0);
      const ay = axisCuts(L.Ht, ah, ov, crit.y, crit.foldsY, tw, smart, relax, +st.cutOffY || 0);
      const cols = ax.starts.length, rows = ay.starts.length, n = cols * rows;
      const seams = ax.seams.concat(ay.seams), nat = seams.filter(s => s.natural).length, safe = seams.filter(s => s.safe).length;
      const cost = seams.reduce((a, s) => a + s.cost, 0);
      const better = !best || (relax
        ? (cost < best.cost - 0.1 || (Math.abs(cost - best.cost) <= 0.1 && n < best.n))
        : (n < best.n || (n === best.n && cost < best.cost)));
      if (better) best = {
        orient: o, pw, ph, aw, ah, cols, rows, n, nat, safe, cost, tw, ov: tw ? 0 : ov, Wt: L.Wt, Ht: L.Ht,
        xs: ax.starts, xe: ax.ends, ys: ay.starts, ye: ay.ends, sx: ax.seams, sy: ay.seams, nseams: seams.length
      };
    }
    return best;
  }
  const tileOffset = (p, ci, ri) => ({
    ex: p.cols === 1 ? (p.aw - p.Wt) / 2 : 0, ey: p.rows === 1 ? (p.ah - p.Ht) / 2 : 0,
    ox: p.xs[ci], oy: p.ys[ri],
    cw: p.cols === 1 ? p.aw : p.xe[ci] - p.xs[ci], ch: p.rows === 1 ? p.ah : p.ye[ri] - p.ys[ri]
  });

  function pageSVG(st, p, ci, ri, o) {
    o = o || {};
    const M = MARGIN, t = tileOffset(p, ci, ri), n = ri * p.cols + ci + 1, N = p.n, tw = p.tw, cw = t.cw, ch = t.ch;
    const g = group(st, { hq: true, guides: st.guides, pid: 'p' });
    let s = `<svg ${NS} width="${p.pw}mm" height="${p.ph}mm" viewBox="0 0 ${p.pw} ${p.ph}"><rect width="${p.pw}" height="${p.ph}" fill="#fff"/>` +
      `<defs><pattern id="tabh" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.2" height="2.2" fill="#fafafc"/><line x1="0" y1="0" x2="0" y2="2.2" stroke="#b4b4c0" stroke-width=".5"/></pattern></defs>`;
    s += `<svg x="${M}" y="${M}" width="${f(cw)}" height="${f(ch)}" viewBox="${f(t.ox)} ${f(t.oy)} ${f(cw)} ${f(ch)}" overflow="hidden"><g transform="translate(${f(t.ex)} ${f(t.ey)})">${g}</g></svg>`;
    const mk = [], lab = (x, y, txt, anchor, rot, extra) => `<text x="0" y="0" transform="translate(${f(x)} ${f(y)})${rot ? ` rotate(${rot})` : ''}" font-family="${BODY}" font-size="${(extra && extra.size) || 2.4}" text-anchor="${anchor}" fill="${(extra && extra.fill) || '#333'}"${extra && extra.bold ? ' font-weight="700" stroke="#fff" stroke-width="1" paint-order="stroke"' : ''}>${esc(txt)}</text>`;
    const X0 = M, X1 = p.pw - M, Y0 = M, Y1 = p.ph - M;
    [[X0, Y0, -1, -1], [X1, Y0, 1, -1], [X0, Y1, -1, 1], [X1, Y1, 1, 1]].forEach(([X, Y, sx, sy]) => {
      mk.push(`<line x1="${X + sx * 2}" y1="${Y}" x2="${X + sx * 8}" y2="${Y}"/><line x1="${X}" y1="${Y + sy * 2}" x2="${X}" y2="${Y + sy * 8}"/>`);
      const rx = X + sx * 5, ry = Y + sy * 5;
      mk.push(`<circle cx="${rx}" cy="${ry}" r="1.3"/><line x1="${rx - 2.2}" y1="${ry}" x2="${rx + 2.2}" y2="${ry}"/><line x1="${rx}" y1="${ry - 2.2}" x2="${rx}" y2="${ry + 2.2}"/>`);
    });
    s += `<g stroke="#111" stroke-width=".2" fill="none">${mk.join('')}</g>`;
    let tx = lab(p.pw / 2, 4.3, `FunkoBox · Hoja ${n}/${N} · Col ${ci + 1} Fila ${ri + 1}`, 'middle', 0, { size: 2.3 });
    let ticks = '', tris = '', tabs = '';
    const sc = sm => sm.tier === 'fold' ? '#16a34a' : sm.tier === 'margin' ? '#d97706' : '#ea580c';
    const nm = sm => sm.tier === 'fold' ? ' · en pliegue' : sm.tier === 'margin' ? ' · margen seguro' : '';
    const vt = (x, sm) => { tris += `<polygon fill="${sc(sm)}" points="${f(x - 1.1)},0.5 ${f(x + 1.1)},0.5 ${f(x)},2.8"/><polygon fill="${sc(sm)}" points="${f(x - 1.1)},${p.ph - 0.5} ${f(x + 1.1)},${p.ph - 0.5} ${f(x)},${p.ph - 2.8}"/>`; };
    const ht = (y, sm) => { tris += `<polygon fill="${sc(sm)}" points="0.5,${f(y - 1.1)} 0.5,${f(y + 1.1)} 2.8,${f(y)}"/><polygon fill="${sc(sm)}" points="${p.pw - 0.5},${f(y - 1.1)} ${p.pw - 0.5},${f(y + 1.1)} ${p.pw - 2.8},${f(y)}"/>`; };
    const vl = x => `<line x1="${f(x)}" y1="5.5" x2="${f(x)}" y2="${M - 1}"/><line x1="${f(x)}" y1="${p.ph - M + 1}" x2="${f(x)}" y2="${p.ph - 5.5}"/>`;
    const hl = y => `<line x1="5.5" y1="${f(y)}" x2="${M - 1}" y2="${f(y)}"/><line x1="${p.pw - M + 1}" y1="${f(y)}" x2="${p.pw - 5.5}" y2="${f(y)}"/>`;
    const L1 = ci > 0 && p.sx[ci - 1], R1 = ci < p.cols - 1 && p.sx[ci], U1 = ri > 0 && p.sy[ri - 1], D1 = ri < p.rows - 1 && p.sy[ri];
    if (L1) vt(X0 + L1.pos - p.xs[ci], L1);
    if (R1) vt(X0 + R1.pos - p.xs[ci], R1);
    if (U1) ht(Y0 + U1.pos - p.ys[ri], U1);
    if (D1) ht(Y0 + D1.pos - p.ys[ri], D1);
    if (tw > 0) {
      // pestañas reales de pegado (fuera del área de diseño) + borde de recorte de la hoja que se pega encima
      const cut = '#000', fold = '#d6007a', ch2 = Math.min(3, tw * 0.3), fs = Math.min(3.1, tw * 0.28);
      const dash = `stroke="${fold}" stroke-width=".45" stroke-dasharray="2.6 1.4"`;
      if (R1) {
        const x0 = X0 + cw, y1 = Y0 + ch;
        tabs += `<polygon points="${f(x0)},${Y0} ${f(x0 + tw)},${f(Y0 + ch2)} ${f(x0 + tw)},${f(y1 - ch2)} ${f(x0)},${f(y1)}" fill="url(#tabh)"/>` +
          `<polyline points="${f(x0)},${Y0} ${f(x0 + tw)},${f(Y0 + ch2)} ${f(x0 + tw)},${f(y1 - ch2)} ${f(x0)},${f(y1)}" fill="none" stroke="${cut}" stroke-width=".4" stroke-linejoin="round"/>` +
          `<line x1="${f(x0)}" y1="${Y0}" x2="${f(x0)}" y2="${f(y1)}" stroke="#fff" stroke-width=".9"/>` +
          `<line x1="${f(x0)}" y1="${Y0}" x2="${f(x0)}" y2="${f(y1)}" ${dash}/>` +
          lab(x0 + tw / 2 + fs * 0.35, (Y0 + y1) / 2, `Pegar bajo Hoja ${n + 1} · borde derecho`, 'middle', -90, { size: fs, bold: true });
      }
      if (D1) {
        const y0 = Y0 + ch, x1 = X0 + cw;
        tabs += `<polygon points="${X0},${f(y0)} ${f(X0 + ch2)},${f(y0 + tw)} ${f(x1 - ch2)},${f(y0 + tw)} ${f(x1)},${f(y0)}" fill="url(#tabh)"/>` +
          `<polyline points="${X0},${f(y0)} ${f(X0 + ch2)},${f(y0 + tw)} ${f(x1 - ch2)},${f(y0 + tw)} ${f(x1)},${f(y0)}" fill="none" stroke="${cut}" stroke-width=".4" stroke-linejoin="round"/>` +
          `<line x1="${X0}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y0)}" stroke="#fff" stroke-width=".9"/>` +
          `<line x1="${X0}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y0)}" ${dash}/>` +
          lab((X0 + x1) / 2, y0 + tw / 2 + fs * 0.35, `Pegar bajo Hoja ${n + p.cols} · borde inferior`, 'middle', 0, { size: fs, bold: true });
      }
      if (L1) {
        tabs += `<line x1="${X0}" y1="${Y0}" x2="${X0}" y2="${f(Y0 + ch)}" stroke="#fff" stroke-opacity=".8" stroke-width=".8"/>` +
          `<line x1="${X0}" y1="${Y0}" x2="${X0}" y2="${f(Y0 + ch)}" stroke="${cut}" stroke-width=".4"/>` +
          lab(5.5, Y0 + ch / 2, `Recortar borde · Pegar a la derecha de Hoja ${n - 1}`, 'middle', -90, { fill: '#000' });
      }
      if (U1) {
        tabs += `<line x1="${X0}" y1="${Y0}" x2="${f(X0 + cw)}" y2="${Y0}" stroke="#fff" stroke-opacity=".8" stroke-width=".8"/>` +
          `<line x1="${X0}" y1="${Y0}" x2="${f(X0 + cw)}" y2="${Y0}" stroke="${cut}" stroke-width=".4"/>` +
          lab(X0 + cw / 2, 8.4, `Recortar borde · Pegar debajo de Hoja ${n - p.cols}`, 'middle', 0, { size: 2.2, fill: '#000' });
      }
    } else {
      // solape clásico: límites del solape (azul) y etiquetas de unión
      if (L1) { ticks += vl(X0 + p.xe[ci - 1] - p.xs[ci]); tx += lab(X0, 7.6, `← Unir con hoja ${n - 1}${nm(L1)}`, 'start', 0, { size: 2.2 }); }
      if (R1) { ticks += vl(X0 + p.xs[ci + 1] - p.xs[ci]); tx += lab(X1, 7.6, `Unir con hoja ${n + 1}${nm(R1)} →`, 'end', 0, { size: 2.2 }); }
      if (U1) { ticks += hl(Y0 + p.ye[ri - 1] - p.ys[ri]); tx += lab(6, Y0 + 12, `↑ Unir con hoja ${n - p.cols}${nm(U1)}`, 'start', 90); }
      if (D1) { ticks += hl(Y0 + p.ys[ri + 1] - p.ys[ri]); tx += lab(6, Y1 - 12, `↓ Unir con hoja ${n + p.cols}${nm(D1)}`, 'start', -90); }
    }
    s += tabs + `<g stroke="#2563eb" stroke-width=".25">${ticks}</g>${tris}${tx}`;
    s += ruler(M, p.ph - 4, '50 mm · calibración');
    if (st.guides) s += legend(X1 - 66, p.ph - 4);
    return s + '</svg>';
  }

  function fullSVG(st, o) {
    o = o || {};
    const L = layout(st), pad = 6, ex = 14;
    const w = L.Wt + 2 * pad, h = L.Ht + 2 * pad + ex;
    const g = group(st, { hq: true, guides: st.guides, pid: 'p' });
    return {
      w, h, svg: `<svg ${NS} width="${f(w)}mm" height="${f(h)}mm" viewBox="0 0 ${f(w)} ${f(h)}"><rect width="${f(w)}" height="${f(h)}" fill="#fff"/><g transform="translate(${pad} ${pad})">${g}</g>${ruler(pad, h - 6, '50 mm · calibración')}${st.guides ? legend(w - pad - 66, h - 6) : ''}</svg>`
    };
  }

  /* ---------- vistas ---------- */
  function preview(st, o) {
    o = o || {};
    const L = layout(st), pad = 12;
    let minX = -pad, minY = -pad, maxX = L.Wt + pad, maxY = L.Ht + pad, over = '';
    if (o.tiles) {
      const p = plan(st);
      if (p.tw > 0) over += `<defs><pattern id="ptabh" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3" stroke="#d6007a" stroke-opacity=".35" stroke-width=".9"/></pattern></defs>`;
      for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
        const t = tileOffset(p, c, r), x = t.ox - t.ex, y = t.oy - t.ey;
        const maxR = p.tw > 0 && c < p.cols - 1 ? x + t.cw + p.tw : x + t.cw;
        const maxB = p.tw > 0 && r < p.rows - 1 ? y + t.ch + p.tw : y + t.ch;
        minX = Math.min(minX, x - 2); minY = Math.min(minY, y - 2); maxX = Math.max(maxX, maxR + 2); maxY = Math.max(maxY, maxB + 2);
        over += `<rect x="${f(x)}" y="${f(y)}" width="${f(t.cw)}" height="${f(t.ch)}" fill="none" stroke="#2563eb" stroke-width=".5" stroke-dasharray="3 2"/>`;
        if (p.tw > 0) {
          if (c < p.cols - 1) over += `<rect x="${f(x + t.cw)}" y="${f(y)}" width="${f(p.tw)}" height="${f(t.ch)}" fill="url(#ptabh)" stroke="#d6007a" stroke-width=".35" stroke-dasharray="2 1.5"/>`;
          if (r < p.rows - 1) over += `<rect x="${f(x)}" y="${f(y + t.ch)}" width="${f(t.cw)}" height="${f(p.tw)}" fill="url(#ptabh)" stroke="#d6007a" stroke-width=".35" stroke-dasharray="2 1.5"/>`;
        } else {
          if (c > 0) over += `<rect x="${f(x)}" y="${f(y)}" width="${f(p.xe[c - 1] - p.xs[c])}" height="${f(t.ch)}" fill="#2563eb" opacity=".1"/>`;
          if (r > 0) over += `<rect x="${f(x)}" y="${f(y)}" width="${f(t.cw)}" height="${f(p.ye[r - 1] - p.ys[r])}" fill="#2563eb" opacity=".1"/>`;
        }
        over += `<text x="${f(x + 3)}" y="${f(y + 7)}" font-family="${BODY}" font-size="6" font-weight="700" fill="#2563eb">Hoja ${r * p.cols + c + 1}</text>`;
      }
      const lineCol = sm => sm.tier === 'fold' ? '#16a34a' : sm.tier === 'margin' ? '#d97706' : '#ea580c';
      p.sx.forEach(sm => { over += `<line x1="${f(sm.pos)}" y1="${f(minY)}" x2="${f(sm.pos)}" y2="${f(maxY)}" stroke="${lineCol(sm)}" stroke-width=".7"${sm.tier === 'cut' ? ' stroke-dasharray="2 2"' : ''}/>`; });
      p.sy.forEach(sm => { over += `<line y1="${f(sm.pos)}" x1="${f(minX)}" y2="${f(sm.pos)}" x2="${f(maxX)}" stroke="${lineCol(sm)}" stroke-width=".7"${sm.tier === 'cut' ? ' stroke-dasharray="2 2"' : ''}/>`; });
    }
    const w = maxX - minX, h = maxY - minY;
    const rec = {};
    const g = group(st, { pid: 'v', preview: true, guides: st.guides, rec });
    lastRec = rec; lastView = { minX, minY, w, h };
    return `<svg ${NS} viewBox="${f(minX)} ${f(minY)} ${f(w)} ${f(h)}" width="${f(w * PX)}" height="${f(h * PX)}" style="display:block"><rect x="${f(minX)}" y="${f(minY)}" width="${f(w)}" height="${f(h)}" fill="#f4f4f8"/>${g}${over}</svg>`;
  }

  let lastRec = {}, lastView = null;
  /* Capa interactiva: zonas de clic por cara + contorno, asas de escala y de giro de la imagen seleccionada */
  function overlaySVG(sel, u) {
    const v = lastView; if (!v) return '';
    const corners = r => { const hw = r.ht * r.ar / 2, hh = r.ht / 2, a = r.rot * Math.PI / 180, co = Math.cos(a), si = Math.sin(a);
      return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [r.cx + x * co - y * si, r.cy + x * si + y * co]); };
    const pts = a => a.map(q => f(q[0]) + ',' + f(q[1])).join(' ');
    let defs = '', hits = '', ui = '';
    for (const n in lastRec) {
      const r = lastRec[n], fr = r.fr;
      defs += `<clipPath id="oc-${n}"><rect x="${f(fr.x)}" y="${f(fr.y)}" width="${f(fr.w)}" height="${f(fr.h)}"/></clipPath>`;
      hits += `<g clip-path="url(#oc-${n})"><polygon data-hit="${n}" points="${pts(corners(r))}" fill="#fff" fill-opacity="0" pointer-events="all" style="cursor:move"/></g>`;
    }
    if (sel && lastRec[sel]) {
      const r = lastRec[sel], c = corners(r), hs = 5 * u, a = r.rot * Math.PI / 180;
      const tx = (c[0][0] + c[1][0]) / 2, ty = (c[0][1] + c[1][1]) / 2, ox = Math.sin(a) * 22 * u, oy = -Math.cos(a) * 22 * u;
      ui += `<polygon points="${pts(c)}" fill="none" stroke="#ff4f8b" stroke-width="${f(1.6 * u)}" pointer-events="none"/>` +
        `<polygon points="${pts(c)}" fill="none" stroke="#fff" stroke-width="${f(0.6 * u)}" stroke-dasharray="${f(4 * u)} ${f(3 * u)}" pointer-events="none"/>`;
      c.forEach((q, i) => { ui += `<rect data-h="scale" x="${f(q[0] - hs)}" y="${f(q[1] - hs)}" width="${f(2 * hs)}" height="${f(2 * hs)}" fill="#fff" stroke="#ff4f8b" stroke-width="${f(1.4 * u)}" pointer-events="all" style="cursor:${i % 2 ? 'nesw' : 'nwse'}-resize"/>`; });
      ui += `<line x1="${f(tx)}" y1="${f(ty)}" x2="${f(tx + ox)}" y2="${f(ty + oy)}" stroke="#ff4f8b" stroke-width="${f(1.4 * u)}" pointer-events="none"/>` +
        `<circle data-h="rot" cx="${f(tx + ox)}" cy="${f(ty + oy)}" r="${f(hs * 1.15)}" fill="#ff4f8b" stroke="#fff" stroke-width="${f(1.2 * u)}" pointer-events="all" style="cursor:grab"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(v.minX)} ${f(v.minY)} ${f(v.w)} ${f(v.h)}" width="${f(v.w * PX)}" height="${f(v.h * PX)}" style="position:absolute;left:0;top:0;pointer-events:none;overflow:visible"><defs>${defs}</defs>${hits}${ui}</svg>`;
  }
  const getRec = () => lastRec;

  function faceSVG(st, name, pid) {
    const F = layout(st).faces[name], c = ctx(st, { pid, preview: true });
    return withFonts(c, () => `<svg ${NS} viewBox="0 0 ${f(F.w)} ${f(F.h)}" preserveAspectRatio="none" style="width:100%;height:100%;display:block"><defs>${artDefs(c)}</defs>${placeFace(c, name, 0, 0, F.w, F.h)}</svg>`);
  }

  global.DielineSVG = { overlaySVG, getRec, layout, plan, preview, pageSVG, fullSVG, faceSVG, group, fmtNum, PX, PAPER, MARGIN };
})(typeof window !== 'undefined' ? window : globalThis);

