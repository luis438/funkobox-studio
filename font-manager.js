/* ==========================================================================
   FunkoBox Studio Web · font-manager.js
   Catálogo de fuentes locales, Google Fonts embebibles (base64 para PDF/PNG)
   e importación de fuentes personalizadas (.ttf, .otf, .woff, .woff2).
   ========================================================================== */
(function (global) {
  'use strict';

  const STORE_KEY = 'funkobox_fonts_v1';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const BUILTIN = [
    // Clásicas locales (100 % offline)
    { id: 'impact',      group: 'local', label: 'Clásica Funko (Impact)',       family: "Impact,'Haettenschweiler','Arial Narrow Bold',sans-serif", wf: 0.55 },
    { id: 'arial-black', group: 'local', label: 'Display Gruesa (Arial Black)', family: "'Arial Black','Segoe UI Black',sans-serif",                wf: 0.72 },
    { id: 'trebuchet',   group: 'local', label: 'Moderna Sans (Trebuchet)',     family: "'Trebuchet MS','Segoe UI',sans-serif",                     wf: 0.62 },
    { id: 'segoe',       group: 'local', label: 'Limpia Estudio (Segoe/Arial)', family: "'Segoe UI',Roboto,Arial,Helvetica,sans-serif",             wf: 0.60 },
    { id: 'comic',       group: 'local', label: 'Cómic / Divertida (Comic)',    family: "'Comic Sans MS','Chalkboard SE',cursive,sans-serif",       wf: 0.68 },
    { id: 'georgia',     group: 'local', label: 'Elegante Serif (Georgia)',     family: "Georgia,'Times New Roman',serif",                          wf: 0.66 },
    { id: 'palatino',    group: 'local', label: 'Cine / Póster (Palatino)',     family: "'Palatino Linotype','Book Antiqua',Palatino,serif",        wf: 0.66 },
    { id: 'consolas',    group: 'local', label: 'Retro / Tech (Consolas)',      family: "Consolas,'Courier New',monospace",                         wf: 0.64 },
    { id: 'script',      group: 'local', label: 'Manuscrita (Brush / Script)',  family: "'Segoe Script','Brush Script MT',cursive",                 wf: 0.70 },

    // Especiales Web (Google Fonts descargadas y embebidas en base64)
    { id: 'g-bangers',    group: 'web', label: 'Bangers (Cómic Pop)',   gf: 'Bangers',             gfName: 'Bangers',       family: "'Bangers',Impact,sans-serif",                  wf: 0.58 },
    { id: 'g-anton',      group: 'web', label: 'Anton (Condensada)',    gf: 'Anton',               gfName: 'Anton',         family: "'Anton',Impact,sans-serif",                    wf: 0.55 },
    { id: 'g-bebas',      group: 'web', label: 'Bebas Neue (Póster)',   gf: 'Bebas+Neue',          gfName: 'Bebas Neue',    family: "'Bebas Neue',Impact,sans-serif",               wf: 0.50 },
    { id: 'g-luckiest',   group: 'web', label: 'Luckiest Guy (Cartoon)',gf: 'Luckiest+Guy',        gfName: 'Luckiest Guy',  family: "'Luckiest Guy','Arial Black',sans-serif",      wf: 0.68 },
    { id: 'g-bungee',     group: 'web', label: 'Bungee (Urbana)',       gf: 'Bungee',              gfName: 'Bungee',        family: "'Bungee','Arial Black',sans-serif",            wf: 0.76 },
    { id: 'g-fredoka',    group: 'web', label: 'Fredoka Bold (Redonda)',gf: 'Fredoka:wght@700',    gfName: 'Fredoka',       family: "'Fredoka','Trebuchet MS',sans-serif",          wf: 0.64 },
    { id: 'g-righteous',  group: 'web', label: 'Righteous (Retro Pop)', gf: 'Righteous',           gfName: 'Righteous',     family: "'Righteous','Trebuchet MS',sans-serif",        wf: 0.66 },
    { id: 'g-orbitron',   group: 'web', label: 'Orbitron (Sci-Fi)',     gf: 'Orbitron:wght@700',   gfName: 'Orbitron',      family: "'Orbitron',Consolas,sans-serif",               wf: 0.78 },
    { id: 'g-creepster',  group: 'web', label: 'Creepster (Terror)',    gf: 'Creepster',           gfName: 'Creepster',     family: "'Creepster',Impact,sans-serif",                wf: 0.58 },
    { id: 'g-pressstart', group: 'web', label: 'Press Start 2P (Pixel)',gf: 'Press+Start+2P',      gfName: 'Press Start 2P',family: "'Press Start 2P',Consolas,monospace",          wf: 0.96 },
    { id: 'g-montserrat', group: 'web', label: 'Montserrat Bold',       gf: 'Montserrat:wght@700', gfName: 'Montserrat',      family: "'Montserrat','Segoe UI',sans-serif",           wf: 0.66 },
    { id: 'g-oswald',     group: 'web', label: 'Oswald Bold',           gf: 'Oswald:wght@700',     gfName: 'Oswald',          family: "'Oswald',Impact,sans-serif",                   wf: 0.54 },
    { id: 'g-titan',      group: 'web', label: 'Titan One (Gruesa Pop)',gf: 'Titan+One',           gfName: 'Titan One',       family: "'Titan One','Arial Black',sans-serif",         wf: 0.68 },
    { id: 'g-blackops',   group: 'web', label: 'Black Ops One (Militar)',gf: 'Black+Ops+One',      gfName: 'Black Ops One',   family: "'Black Ops One',Impact,sans-serif",            wf: 0.72 },
    { id: 'g-russo',      group: 'web', label: 'Russo One (Gamer)',     gf: 'Russo+One',           gfName: 'Russo One',       family: "'Russo One','Trebuchet MS',sans-serif",        wf: 0.68 },
    { id: 'g-marker',     group: 'web', label: 'Permanent Marker',      gf: 'Permanent+Marker',    gfName: 'Permanent Marker',family: "'Permanent Marker','Comic Sans MS',cursive",   wf: 0.64 },
    { id: 'g-lobster',    group: 'web', label: 'Lobster (Retro Script)',gf: 'Lobster',             gfName: 'Lobster',         family: "'Lobster',Georgia,cursive",                    wf: 0.58 },
    { id: 'g-cinzel',     group: 'web', label: 'Cinzel Bold (Épica)',   gf: 'Cinzel:wght@700',     gfName: 'Cinzel',          family: "'Cinzel',Georgia,serif",                       wf: 0.72 },
    { id: 'g-chakra',     group: 'web', label: 'Chakra Petch (Cyber)',  gf: 'Chakra+Petch:wght@700',gfName: 'Chakra Petch',   family: "'Chakra Petch','Trebuchet MS',sans-serif",     wf: 0.66 },
    { id: 'g-rubikmono',  group: 'web', label: 'Rubik Mono One (Bloque)',gf: 'Rubik+Mono+One',     gfName: 'Rubik Mono One',  family: "'Rubik Mono One','Arial Black',sans-serif",    wf: 0.86 },
    { id: 'g-bungee-in',  group: 'web', label: 'Bungee Inline (Doble)', gf: 'Bungee+Inline',       gfName: 'Bungee Inline',   family: "'Bungee Inline','Arial Black',sans-serif",     wf: 0.76 }
  ];

  const customFonts = [];
  const webCssCache = new Map();
  const webPending = new Map();

  const EXT_MAP = {
    ttf:   { mime: 'font/ttf',   fmt: 'truetype' },
    otf:   { mime: 'font/otf',   fmt: 'opentype' },
    woff:  { mime: 'font/woff',  fmt: 'woff' },
    woff2: { mime: 'font/woff2', fmt: 'woff2' }
  };

  function bufToBase64(buf) {
    const bytes = new Uint8Array(buf);
    const chunk = 0x8000;
    let bin = '';
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function sanitizeLabel(name) {
    return String(name || 'Fuente')
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/["'<>;&]/g, '')
      .trim()
      .slice(0, 36) || 'Fuente personalizada';
  }

  function makeFontFaceCss(family, dataUri, fmt) {
    return `@font-face{font-family:'${family}';src:url(${dataUri}) format('${fmt}');font-weight:100 900;font-style:normal;font-display:swap;}`;
  }

  function measureWf(family) {
    try {
      if (typeof document === 'undefined') return 0.62;
      const cv = document.createElement('canvas');
      const cx = cv.getContext('2d');
      if (!cx) return 0.62;
      const sample = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789';
      cx.font = `100px '${family}', sans-serif`;
      const w = cx.measureText(sample).width;
      if (!isFinite(w) || w <= 0) return 0.62;
      return Math.round(clamp(w / (sample.length * 100), 0.45, 1.05) * 100) / 100;
    } catch (e) {
      return 0.62;
    }
  }

  function syncHeadStyle() {
    if (typeof document === 'undefined' || !document.head) return;
    let st = document.getElementById('fbDynFonts');
    if (!st) {
      st = document.createElement('style');
      st.id = 'fbDynFonts';
      document.head.appendChild(st);
    }
    st.textContent = customFonts.map(f => f.css).join('\n');
  }

  async function registerBrowserFont(family, source, opts) {
    if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts) return;
    const ff = new FontFace(family, source, Object.assign({ weight: '100 900' }, opts || {}));
    await ff.load();
    document.fonts.add(ff);
  }

  function findById(id) {
    return customFonts.find(x => x.id === id) || BUILTIN.find(x => x.id === id) || null;
  }

  function saveCustom() {
    try {
      if (typeof localStorage === 'undefined') return;
      const data = customFonts.map(({ id, label, family, css, wf, mime, fmt }) => ({ id, label, family, css, wf, mime, fmt }));
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
    } catch (e) {
      // Si se supera cuota de localStorage, se mantiene solo en memoria en la sesión actual
    }
  }

  async function loadSaved() {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      for (const item of arr) {
        if (!item || !item.id || !item.family || !item.css) continue;
        if (customFonts.some(x => x.id === item.id)) continue;
        const m = item.css.match(/url\((data:[^)]+)\)/);
        if (m) {
          try { await registerBrowserFont(item.family.replace(/^'|'.*$/g, ''), `url(${m[1]})`); } catch (e) {}
        }
        customFonts.push({
          id: item.id, group: 'custom', label: item.label || 'Fuente importada',
          family: item.family, css: item.css, wf: clamp(+item.wf || 0.62, 0.45, 1.05),
          mime: item.mime || 'font/woff2', fmt: item.fmt || 'woff2'
        });
      }
      syncHeadStyle();
    } catch (e) {}
    return customFonts.slice();
  }

  async function importFile(file) {
    if (!file) throw new Error('Archivo inválido');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const info = EXT_MAP[ext];
    if (!info) throw new Error('Formato no compatible. Usa .ttf, .otf, .woff o .woff2');

    const buf = await file.arrayBuffer();
    const id = 'u-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const famKey = 'FBUser_' + id.replace(/[^a-zA-Z0-9_]/g, '');
    const dataUri = `data:${info.mime};base64,${bufToBase64(buf)}`;
    await registerBrowserFont(famKey, buf.slice(0));

    const wf = measureWf(famKey);
    const entry = {
      id,
      group: 'custom',
      label: sanitizeLabel(file.name),
      family: `'${famKey}',sans-serif`,
      css: makeFontFaceCss(famKey, dataUri, info.fmt),
      wf,
      mime: info.mime,
      fmt: info.fmt
    };
    customFonts.push(entry);
    syncHeadStyle();
    saveCustom();
    return entry;
  }

  function removeCustom(id) {
    const idx = customFonts.findIndex(x => x.id === id);
    if (idx >= 0) {
      customFonts.splice(idx, 1);
      syncHeadStyle();
      saveCustom();
      return true;
    }
    return false;
  }

  function listCustom() {
    return customFonts.slice();
  }

  async function fetchWebFontCss(entry) {
    const cssUrl = `https://fonts.googleapis.com/css2?family=${entry.gf}&display=swap`;
    const res = await fetch(cssUrl);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const cssText = await res.text();

    // Extraer bloques @font-face (preferir latin y latin-ext para acentos/ñ)
    const blocks = [];
    const re = /(?:\/\*\s*([^*]+?)\s*\*\/\s*)?@font-face\s*\{([^}]+)\}/g;
    let m;
    let hasSubsets = false;
    while ((m = re.exec(cssText)) !== null) {
      const subset = (m[1] || '').trim().toLowerCase();
      if (subset) hasSubsets = true;
      blocks.push({ subset, body: m[2] });
    }
    const chosen = hasSubsets
      ? blocks.filter(b => b.subset === 'latin' || b.subset === 'latin-ext')
      : blocks;
    const useBlocks = chosen.length ? chosen : blocks;

    const outCss = [];
    for (const b of useBlocks) {
      const urlM = b.body.match(/url\((https:\/\/[^)]+\.(?:woff2|woff|ttf|otf))\)/i);
      if (!urlM) continue;
      const fUrl = urlM[1];
      const fExt = (fUrl.split('.').pop() || 'woff2').toLowerCase();
      const fInfo = EXT_MAP[fExt] || EXT_MAP.woff2;
      const fRes = await fetch(fUrl);
      if (!fRes.ok) continue;
      const fBuf = await fRes.arrayBuffer();
      const dataUri = `data:${fInfo.mime};base64,${bufToBase64(fBuf)}`;
      const replaced = b.body
        .replace(urlM[0], `url(${dataUri})`)
        .replace(/font-weight\s*:\s*[^;]+;/i, 'font-weight: 100 900;');
      outCss.push(`@font-face{${replaced}}`);
      try {
        const rangeM = b.body.match(/unicode-range\s*:\s*([^;]+)/i);
        const opts = { weight: '100 900' };
        if (rangeM) opts.unicodeRange = rangeM[1].trim();
        await registerBrowserFont(entry.gfName, fBuf.slice(0), opts);
      } catch (e) {}
    }
    if (!outCss.length) throw new Error('Sin bloques @font-face');
    return outCss.join('\n');
  }

  async function ensureLoaded(id) {
    const entry = findById(id);
    if (!entry) return { ok: false, id };
    if (entry.group !== 'web') return { ok: true, id, entry };
    if (webCssCache.has(id)) return { ok: true, id, entry };
    if (webPending.has(id)) return webPending.get(id);

    const p = fetchWebFontCss(entry)
      .then(css => {
        webCssCache.set(id, css);
        webPending.delete(id);
        return { ok: true, id, entry };
      })
      .catch(() => {
        webPending.delete(id);
        return { ok: false, id, entry };
      });
    webPending.set(id, p);
    return p;
  }

  function resolve(id, fallbackId) {
    const entry = findById(id) || findById(fallbackId) || BUILTIN[0];
    const css = entry.group === 'custom'
      ? (entry.css || '')
      : (entry.group === 'web' ? (webCssCache.get(entry.id) || '') : '');
    return {
      id: entry.id,
      group: entry.group,
      label: entry.label,
      family: entry.family,
      wf: entry.wf || 0.6,
      css
    };
  }

  const api = {
    BUILTIN,
    importFile,
    removeCustom,
    listCustom,
    loadSaved,
    ensureLoaded,
    resolve
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.FontManager = api;
})(typeof window !== 'undefined' ? window : globalThis);
