/* ==========================================================================
   FunkoBox Studio Web · qr-code.js
   Codificador QR autónomo (ISO/IEC 18004, modo Byte UTF-8, nivel M, V1–V6).
   ========================================================================== */
(function (global) {
  'use strict';

  // Versiones 1..6 nivel M: [size, dataBytes, blocks, ecPerBlock, remBits, alignCoords]
  const VERSIONS_M = [
    null,
    [21, 16, 1, 10, 0, []],
    [25, 28, 1, 16, 7, [6, 18]],
    [29, 44, 1, 26, 7, [6, 22]],
    [33, 64, 2, 18, 7, [6, 26]],
    [37, 86, 2, 24, 7, [6, 30]],
    [41, 108, 4, 16, 7, [6, 34]]
  ];

  // Tablas GF(256) con polinomio primitivo 0x11D
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, v = 1; i < 255; i++) {
    EXP[i] = v; EXP[i + 255] = v; LOG[v] = i;
    v <<= 1; if (v & 256) v ^= 0x11d;
  }
  const gfMul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;

  function rsGenPoly(deg) {
    let poly = new Uint8Array([1]);
    for (let i = 0; i < deg; i++) {
      const next = new Uint8Array(poly.length + 1);
      const a = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], a);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (!coef) continue;
      for (let j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], coef);
    }
    return res.slice(data.length);
  }

  function utf8Bytes(str) {
    return new TextEncoder().encode(String(str));
  }

  function buildDataCodewords(bytes, cap) {
    const bits = [];
    const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    pushBits(0b0100, 4);                // modo Byte
    pushBits(bytes.length, 8);          // longitud (V1..V9 = 8 bits)
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    const maxBits = cap * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const pad = [0xec, 0x11];
    for (let pi = 0; bits.length < maxBits; pi ^= 1) pushBits(pad[pi], 8);
    const out = new Uint8Array(cap);
    for (let i = 0; i < cap; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
      out[i] = b;
    }
    return out;
  }

  function interleave(dataBytes, blocks, ecLen, remBits) {
    const perBlock = dataBytes.length / blocks;
    const dBlocks = [], eBlocks = [];
    for (let b = 0; b < blocks; b++) {
      const slice = dataBytes.subarray(b * perBlock, (b + 1) * perBlock);
      dBlocks.push(slice);
      eBlocks.push(rsRemainder(slice, ecLen));
    }
    const bits = [];
    const pushByte = v => { for (let i = 7; i >= 0; i--) bits.push((v >> i) & 1); };
    for (let i = 0; i < perBlock; i++) for (let b = 0; b < blocks; b++) pushByte(dBlocks[b][i]);
    for (let i = 0; i < ecLen; i++) for (let b = 0; b < blocks; b++) pushByte(eBlocks[b][i]);
    for (let i = 0; i < remBits; i++) bits.push(0);
    return bits;
  }

  const MASK_FN = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
    (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) === 0,
    (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) === 0
  ];

  function formatBits(mask) {
    const data = (0b00 << 3) | (mask & 7); // EC Level M = 00
    let rem = data << 10;
    for (let i = 4; i >= 0; i--) if (rem & (1 << (i + 10))) rem ^= 0x537 << i;
    return ((data << 10) | rem) ^ 0x5412;
  }

  function buildBaseMatrix(ver) {
    const [N, , , , , align] = VERSIONS_M[ver];
    const m = Array.from({ length: N }, () => new Uint8Array(N));
    const fn = Array.from({ length: N }, () => new Uint8Array(N));
    const set = (r, c, v, isFn) => {
      if (r >= 0 && r < N && c >= 0 && c < N) { m[r][c] = v ? 1 : 0; if (isFn) fn[r][c] = 1; }
    };
    const finder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
        const dark = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        set(r0 + dr, c0 + dc, dark, true);
      }
    };
    finder(0, 0); finder(0, N - 7); finder(N - 7, 0);

    for (const ar of align) for (const ac of align) {
      if ((ar === 6 && ac === 6) || (ar === 6 && ac === N - 7) || (ar === N - 7 && ac === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
        set(ar + dr, ac + dc, Math.abs(dr) === 2 || Math.abs(dc) === 2 || (!dr && !dc), true);
      }
    }

    for (let i = 8; i <= N - 9; i++) {
      set(6, i, i % 2 === 0, true);
      set(i, 6, i % 2 === 0, true);
    }
    set(N - 8, 8, 1, true);

    // Reservar zonas de formato
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) { fn[8][i] = 1; fn[i][8] = 1; }
    }
    for (let i = 0; i < 8; i++) fn[8][N - 1 - i] = 1;
    for (let i = 0; i < 7; i++) fn[N - 1 - i][8] = 1;

    return { N, m, fn };
  }

  function placeBits(base, bits) {
    const { N, m, fn } = base;
    let idx = 0, up = true;
    for (let col = N - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < N; step++) {
        const r = up ? N - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!fn[r][c] && idx < bits.length) m[r][c] = bits[idx++];
        }
      }
      up = !up;
    }
  }

  function applyMaskAndFormat(base, mask) {
    const N = base.N, m = base.m.map(row => new Uint8Array(row)), fn = base.fn, mf = MASK_FN[mask];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!fn[r][c] && mf(r, c)) m[r][c] ^= 1;
    const fmt = formatBits(mask);
    for (let k = 0; k < 15; k++) {
      const b = (fmt >> k) & 1;
      // Copia 1
      if (k < 6) m[k][8] = b;
      else if (k === 6) m[7][8] = b;
      else if (k === 7) m[8][8] = b;
      else if (k === 8) m[8][7] = b;
      else m[8][14 - k] = b;
      // Copia 2
      if (k < 8) m[8][N - 1 - k] = b;
      else m[N - 15 + k][8] = b;
    }
    return m;
  }

  function penalty(m) {
    const N = m.length;
    let score = 0, dark = 0;
    const lineScore = get => {
      let run = 0, prev = -1;
      for (let i = 0; i < N; i++) {
        const v = get(i);
        if (v === prev) run++;
        else { if (run >= 5) score += 3 + (run - 5); prev = v; run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
      for (let i = 0; i <= N - 11; i++) {
        const a = get(i) === 1 && get(i + 1) === 0 && get(i + 2) === 1 && get(i + 3) === 1 && get(i + 4) === 1 && get(i + 5) === 0 && get(i + 6) === 1 &&
          !get(i + 7) && !get(i + 8) && !get(i + 9) && !get(i + 10);
        const b = !get(i) && !get(i + 1) && !get(i + 2) && !get(i + 3) &&
          get(i + 4) === 1 && get(i + 5) === 0 && get(i + 6) === 1 && get(i + 7) === 1 && get(i + 8) === 1 && get(i + 9) === 0 && get(i + 10) === 1;
        if (a || b) score += 40;
      }
    };
    for (let r = 0; r < N; r++) {
      lineScore(c => m[r][c]);
      lineScore(c => m[c][r]);
      for (let c = 0; c < N; c++) {
        dark += m[r][c];
        if (r < N - 1 && c < N - 1 && m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1]) score += 3;
      }
    }
    score += 10 * Math.floor(Math.abs(dark * 100 / (N * N) - 50) / 5);
    return score;
  }

  function encode(text) {
    const bytes = utf8Bytes(text);
    let ver = 0;
    for (let v = 1; v < VERSIONS_M.length; v++) {
      if (bytes.length + 2 <= VERSIONS_M[v][1]) { ver = v; break; }
    }
    if (!ver) throw new Error('Texto demasiado largo para QR V1–V6 nivel M');
    const [size, dataCap, blocks, ecLen, remBits] = VERSIONS_M[ver];
    const data = buildDataCodewords(bytes, dataCap);
    const bits = interleave(data, blocks, ecLen, remBits);
    const base = buildBaseMatrix(ver);
    placeBits(base, bits);

    let bestMask = 0, bestScore = Infinity, bestM = null;
    for (let mask = 0; mask < 8; mask++) {
      const m = applyMaskAndFormat(base, mask);
      const sc = penalty(m);
      if (sc < bestScore) { bestScore = sc; bestMask = mask; bestM = m; }
    }
    return { version: ver, size, mask: bestMask, modules: bestM };
  }

  const f = n => Math.round(n * 1000) / 1000;

  function toSVG(qrOrText, x, y, boxSize, quiet) {
    const qr = typeof qrOrText === 'string' ? encode(qrOrText) : qrOrText;
    const q = quiet == null ? 4 : Math.max(4, quiet);
    const tot = qr.size + 2 * q, s = boxSize / tot;
    const ox = x + q * s, oy = y + q * s;
    let d = '';
    for (let r = 0; r < qr.size; r++) {
      let c = 0;
      while (c < qr.size) {
        if (!qr.modules[r][c]) { c++; continue; }
        let c1 = c + 1;
        while (c1 < qr.size && qr.modules[r][c1]) c1++;
        const px = ox + c * s, py = oy + r * s, pw = (c1 - c) * s;
        d += `M${f(px)} ${f(py)}h${f(pw)}v${f(s)}h${f(-pw)}z`;
        c = c1;
      }
    }
    return `<g><rect x="${f(x)}" y="${f(y)}" width="${f(boxSize)}" height="${f(boxSize)}" fill="#fff"/>` +
      `<path d="${d}" fill="#000" shape-rendering="crispEdges"/></g>`;
  }

  const api = { encode, toSVG, VERSIONS_M };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.QRCode = api;
})(typeof window !== 'undefined' ? window : globalThis);
