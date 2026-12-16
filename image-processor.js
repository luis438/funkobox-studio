/* ==========================================================================
   FunkoBox Studio Web · image-processor.js
   Carga, eliminación de fondo, auto-trim, composición de dúo y marcadores.
   ========================================================================== */
(function (global) {
  'use strict';
  const MAXD = 1400;

  function mk(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }

  async function loadFile(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const nw = img.naturalWidth || 800, nh = img.naturalHeight || 800;
      const s = Math.min(1, MAXD / Math.max(nw, nh));
      const c = mk(nw * s, nh * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c;
    } finally { URL.revokeObjectURL(url); }
  }

  /* Quita fondo uniforme conectado a los bordes (flood fill) con tolerancia 0-100 */
  function removeBackground(src, tol) {
    const w = src.width, h = src.height, out = mk(w, h);
    const cx = out.getContext('2d', { willReadFrequently: true });
    cx.drawImage(src, 0, 0);
    const im = cx.getImageData(0, 0, w, h), d = im.data;
    const hist = {}; let transparent = 0, total = 0;
    const visit = (x, y) => {
      const i = (y * w + x) * 4; total++;
      if (d[i + 3] < 20) { transparent++; return; }
      const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
      const e = hist[k] || (hist[k] = { n: 0, r: 0, g: 0, b: 0 });
      e.n++; e.r += d[i]; e.g += d[i + 1]; e.b += d[i + 2];
    };
    for (let x = 0; x < w; x++) { visit(x, 0); visit(x, h - 1); }
    for (let y = 1; y < h - 1; y++) { visit(0, y); visit(w - 1, y); }
    if (transparent / total > 0.5) return out;             // ya tiene transparencia
    let best = null;
    for (const k in hist) if (!best || hist[k].n > best.n) best = hist[k];
    if (!best) return out;
    const br = best.r / best.n, bg = best.g / best.n, bb = best.b / best.n;
    const thr = tol * 2.6, thr2 = thr * thr;
    const dist2 = i => { const a = d[i] - br, b = d[i + 1] - bg, c = d[i + 2] - bb; return a * a + b * b + c * c; };
    const match = p => { const i = p * 4; return d[i + 3] < 20 || dist2(i) <= thr2; };
    const vis = new Uint8Array(w * h), stack = new Int32Array(w * h); let sp = 0;
    const seed = p => { if (!vis[p] && match(p)) { vis[p] = 1; stack[sp++] = p; } };
    for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
    while (sp) {
      const p = stack[--sp], x = p % w, y = (p / w) | 0;
      if (x > 0) seed(p - 1); if (x < w - 1) seed(p + 1);
      if (y > 0) seed(p - w); if (y < h - 1) seed(p + w);
    }
    for (let p = 0; p < w * h; p++) if (vis[p]) d[p * 4 + 3] = 0;
    // suavizado del contorno: píxeles vecinos al fondo con color casi de fondo
    const soft = [];
    for (let p = 0; p < w * h; p++) {
      if (vis[p]) continue;
      const x = p % w, y = (p / w) | 0;
      if ((x > 0 && vis[p - 1]) || (x < w - 1 && vis[p + 1]) || (y > 0 && vis[p - w]) || (y < h - 1 && vis[p + w])) soft.push(p);
    }
    for (const p of soft) {
      const dd = Math.sqrt(dist2(p * 4));
      if (dd < thr * 1.7) d[p * 4 + 3] = Math.round(d[p * 4 + 3] * Math.min(1, Math.max(0.1, (dd - thr * 0.5) / (thr * 1.2))));
    }
    cx.putImageData(im, 0, 0);
    return out;
  }

  /* Recorte estricto al contorno (bounding box del alfa) */
  function trim(src, padPct) {
    const w = src.width, h = src.height;
    const d = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return src;
    const pad = Math.round(Math.max(w, h) * (padPct || 0));
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const out = mk(x1 - x0 + 1, y1 - y0 + 1);
    out.getContext('2d').drawImage(src, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }

  function process(raw, o) {
    let c = raw;
    if (o.remove) c = removeBackground(c, o.tol);
    if (o.trim) c = trim(c, 0.004);
    return c;
  }

  /* Aplica giro (grados) y espejo a un canvas; devuelve uno nuevo con el recuadro ampliado */
  function transformCanvas(src, x) {
    if (!x || (!x.rot && !x.fh && !x.fv)) return src;
    const a = (x.rot || 0) * Math.PI / 180, co = Math.abs(Math.cos(a)), si = Math.abs(Math.sin(a));
    const out = mk(src.width * co + src.height * si, src.height * co + src.width * si), g = out.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.translate(out.width / 2, out.height / 2); g.rotate(a); g.scale(x.fh ? -1 : 1, x.fv ? -1 : 1);
    g.drawImage(src, -src.width / 2, -src.height / 2);
    return out;
  }

  /* Une dos personajes: gap en % del ancho medio (negativo = se solapan), relH = altura de B en %.
     o.xa / o.xb: transformaciones individuales {rot,fh,fv,s,dx,dy}. */
  function composeDuo(a, b, o) {
    const H = 1000, xa = o.xa || {}, xb = o.xb || {};
    const A = transformCanvas(a, xa), B = transformCanvas(b, xb);
    const ha = H * (xa.s == null ? 100 : xa.s) / 100, hb = H * (o.relH / 100) * (xb.s == null ? 100 : xb.s) / 100;
    const wa = A.width * ha / A.height, wb = B.width * hb / B.height;
    const gap = (o.gap / 100) * (wa + wb) / 2;
    const ax = (xa.dx || 0) / 100 * wa, ay = -ha + (xa.dy || 0) / 100 * ha;
    const bx = wa + gap + (xb.dx || 0) / 100 * wb, by = -hb + (xb.dy || 0) / 100 * hb;
    const x0 = Math.min(ax, bx), y0 = Math.min(ay, by), x1 = Math.max(ax + wa, bx + wb), y1 = Math.max(ay + ha, by + hb);
    const W = x1 - x0, HH = y1 - y0, scale = Math.min(1, MAXD / Math.max(W, HH));
    const out = mk(W * scale, HH * scale), c = out.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(A, (ax - x0) * scale, (ay - y0) * scale, wa * scale, ha * scale);
    c.drawImage(B, (bx - x0) * scale, (by - y0) * scale, wb * scale, hb * scale);
    return out;
  }

  /* Personaje de muestra vectorial (con brazo extendido hacia su pareja en dúo) */
  function placeholder(v) {
    const c = mk(360, 560), x = c.getContext('2d');
    const line = '#1d1d29';
    x.lineWidth = 8; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = line;
    const rr = (px, py, w, h, r, fill) => { x.beginPath(); x.roundRect(px, py, w, h, r); x.fillStyle = fill; x.fill(); x.stroke(); };
    // brazos
    x.lineWidth = 46; x.strokeStyle = line; const arm = (x1, y1, x2, y2, col) => {
      x.lineWidth = 54; x.strokeStyle = line; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
      x.lineWidth = 40; x.strokeStyle = col; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
    };
    const side = v.side === 'L' ? -1 : 1, sx = side === 1 ? 262 : 98, free = side === 1 ? 98 : 262;
    arm(free, 320, free + (free < 180 ? -14 : 14), 430, v.body);
    arm(sx, 320, side === 1 ? 336 : 24, 352, v.body);
    x.lineWidth = 8; x.strokeStyle = line;
    x.beginPath(); x.arc(side === 1 ? 338 : 22, 356, 26, 0, 7); x.fillStyle = v.skin; x.fill(); x.stroke();
    // piernas y cuerpo
    rr(110, 440, 62, 100, 24, v.legs); rr(188, 440, 62, 100, 24, v.legs);
    rr(88, 262, 184, 200, 46, v.body);
    // cabeza
    rr(36, 6, 288, 262, 80, v.skin);
    x.beginPath(); x.roundRect(36, 6, 288, 110, [80, 80, 20, 20]); x.fillStyle = v.hair; x.fill(); x.stroke();
    x.fillStyle = line; [[128, 168], [232, 168]].forEach(([ex, ey]) => { x.beginPath(); x.ellipse(ex, ey, 24, 36, 0, 0, 7); x.fill(); });
    x.fillStyle = '#fff'; [[136, 154], [240, 154]].forEach(([ex, ey]) => { x.beginPath(); x.arc(ex, ey, 8, 0, 7); x.fill(); });
    x.lineWidth = 7; x.beginPath(); x.arc(180, 205, 26, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
    return c;
  }
  const PH_A = { skin: '#f6d2b0', body: '#ff5d73', legs: '#33344d', hair: '#3a2a22', side: 'R' };
  const PH_B = { skin: '#f6d2b0', body: '#ffc93c', legs: '#4a3a8f', hair: '#c4572a', side: 'L' };

  function finalize(canvas) {
    const small = (() => {
      const s = Math.min(1, 900 / Math.max(canvas.width, canvas.height));
      if (s >= 1) return canvas;
      const c = mk(canvas.width * s, canvas.height * s); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(canvas, 0, 0, c.width, c.height); return c;
    })();
    let full = null;
    return {
      canvas, ar: canvas.width / canvas.height, url: small.toDataURL('image/png'),
      get full() { return full || (full = canvas.toDataURL('image/png')); }
    };
  }

  global.ImageProcessor = { loadFile, removeBackground, trim, process, composeDuo, placeholder, PH_A, PH_B, finalize, mk };
})(window);
