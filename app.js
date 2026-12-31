/* ==========================================================================
   FunkoBox Studio Web · app.js  (estado, UI, vistas plana/3D, exportación)
   ========================================================================== */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const IP = window.ImageProcessor, DS = window.DielineSVG, FM = window.FontManager, PX = DS.PX;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const PRESETS = {
    std: { W: 115, H: 160, D: 90, tab: 12 }, pocket: { W: 65, H: 95, D: 50, tab: 8 },
    big: { W: 165, H: 205, D: 140, tab: 15 }, duo: { W: 205, H: 160, D: 90, tab: 12 }
  };

  const S = {
    preset: 'std', W: 115, H: 160, D: 90, tab: 12,
    mode: 'single', duoSrc: 'joint', raw: { S: null, J: null, A: null, B: null },
    removeBg: true, tol: 28, trim: true, gap: -6, relH: 100,
    fScale: 100, fDx: 0, fDy: 0, sScale: 100,
    title: 'SUPER HERO', subtitle: 'Collectible vinyl figure', category: 'ANIMATION', number: '01',
    fontTitle: 'impact', fontBody: 'segoe', fontTitleSpec: null, fontBodySpec: null,
    col: { P: '#2a5bd7', S: '#ff4f8b', B: '#ffe9a8' }, bgStyle: 'gradient',
    guides: true, acetate: true, tiles: false,
    paper: 'letter', orient: 'auto', overlap: 12, smartCut: true, glueTabs: true, tabW: 12, safeCut: false, cutOffX: 0, cutOffY: 0, art: null, view: 'flat'
  };
  /* transformaciones por cara (giro, espejo, escala, desplazamiento) y por personaje del dúo */
  const FACES = ['front', 'left', 'right', 'back', 'lid'];
  const FNAMES = { front: 'Frente', left: 'Lateral izquierdo', right: 'Lateral derecho', back: 'Reverso', lid: 'Tapa superior' };
  const defXf = () => ({ rot: 0, fh: false, fv: false, s: 100, dx: 0, dy: 0 });
  S.xf = {}; FACES.forEach(f => S.xf[f] = defXf());
  S.chx = { A: defXf(), B: defXf() }; S.sel = null; S.selTarget = 'all'; S.scopeAll = false;

  /* ---------- binding genérico ---------- */
  const getK = k => k.split('.').reduce((o, p) => o[p], S);
  function setK(k, v) { const p = k.split('.'), l = p.pop(); p.reduce((o, x) => o[x], S)[l] = v; }
  const PIPE_KEYS = ['removeBg', 'tol', 'trim', 'gap', 'relH'], SIZE_KEYS = ['W', 'H', 'D', 'tab'];

  function syncInputs() {
    $$('[data-k]').forEach(el => {
      const v = getK(el.dataset.k);
      if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
    });
    $$('[data-out]').forEach(o => { o.textContent = getK(o.dataset.out) + (o.dataset.unit || ''); });
  }
  $$('[data-k]').forEach(el => {
    el.addEventListener('input', () => {
      const k = el.dataset.k;
      let v = el.type === 'checkbox' ? el.checked : (el.type === 'number' || el.type === 'range') ? +el.value : el.value;
      if (el.type === 'number' && (!isFinite(v) || v <= 0)) return;
      setK(k, v);
      const out = $(`[data-out="${k}"]`); if (out) out.textContent = v + (out.dataset.unit || '');
      if (SIZE_KEYS.includes(k)) { S.preset = 'custom'; markPreset(); }
      if (k === 'glueTabs') updateVisibility();
      if (k === 'fontTitle' || k === 'fontBody') { onFontChange(k, v); return; }
      PIPE_KEYS.includes(k) ? schedulePipe() : scheduleRender();
    });
  });

  function markPreset() { $$('#presets button').forEach(b => b.classList.toggle('on', b.dataset.preset === S.preset)); }
  $$('#presets button').forEach(b => b.addEventListener('click', () => {
    const p = b.dataset.preset; S.preset = p;
    if (PRESETS[p]) Object.assign(S, PRESETS[p]);
    markPreset(); syncInputs(); V.auto = true; scheduleRender();
    if (p === 'custom') document.querySelector('[data-k="W"]').focus();
  }));

  /* segmentados (modo, estilo) */
  $$('[data-seg]').forEach(g => g.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    const k = g.dataset.seg; S[k] = b.dataset.val;
    g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    updateVisibility(); k === 'bgStyle' ? scheduleRender() : schedulePipe();
  })));
  function syncSegs() { $$('[data-seg]').forEach(g => g.querySelectorAll('button').forEach(b => b.classList.toggle('on', S[g.dataset.seg] === b.dataset.val))); }
  function updateVisibility() {
    $$('[data-when]').forEach(el => {
      el.hidden = !el.dataset.when.split(';').every(c => { const [k, v] = c.split('='); return String(S[k]) === v; });
    });
  }
  $('#resetFrame').addEventListener('click', () => { Object.assign(S, { fScale: 100, fDx: 0, fDy: 0, sScale: 100 }); FACES.forEach(f => S.xf[f] = defXf()); S.chx = { A: defXf(), B: defXf() }; syncInputs(); schedulePipe(); });
  $('#resetCuts').addEventListener('click', () => { S.cutOffX = 0; S.cutOffY = 0; syncInputs(); scheduleRender(); });

  /* ---------- carga de imágenes ---------- */
  $$('.slot').forEach(el => {
    const key = el.dataset.slot, label = el.querySelector('.lbl').textContent;
    el.innerHTML = `<img alt=""><div><span class="lbl">${label}</span><small>Clic o arrastra una imagen</small></div><button title="Quitar" hidden>✕</button><input type="file" accept="image/*">`;
    const img = el.querySelector('img'), inp = el.querySelector('input'), clr = el.querySelector('button'), sm = el.querySelector('small');
    img.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="54" height="54"><text x="27" y="36" font-size="26" text-anchor="middle" fill="#666">＋</text></svg>');
    const load = async file => {
      if (!file || !file.type.startsWith('image/')) return;
      try {
        S.raw[key] = await IP.loadFile(file);
        img.src = S.raw[key].toDataURL('image/jpeg', 0.6); sm.textContent = file.name; clr.hidden = false; schedulePipe();
      } catch (e) { alert('No se pudo leer la imagen.'); }
    };
    el.addEventListener('click', e => { if (e.target !== clr) inp.click(); });
    inp.addEventListener('change', () => load(inp.files[0]));
    clr.addEventListener('click', e => { e.stopPropagation(); S.raw[key] = null; inp.value = ''; sm.textContent = 'Clic o arrastra una imagen'; clr.hidden = true; img.src = img.dataset.empty || img.src; schedulePipe(); });
    img.dataset.empty = img.src;
    el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('drag'); });
    el.addEventListener('dragleave', () => el.classList.remove('drag'));
    el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('drag'); load(e.dataTransfer.files[0]); });
  });

  /* ---------- pipeline de imagen ---------- */
  let pipeT = 0;
  function schedulePipe() { clearTimeout(pipeT); pipeT = setTimeout(runPipe, 130); }
  function runPipe() {
    const o = { remove: S.removeBg, tol: S.tol, trim: S.trim };
    const get = (k, ph) => S.raw[k] ? IP.process(S.raw[k], o) : IP.trim(IP.placeholder(ph));
    let c;
    if (S.mode === 'single') c = get('S', IP.PH_A);
    else if (S.duoSrc === 'joint') c = S.raw.J ? IP.process(S.raw.J, o) : IP.composeDuo(get('A', IP.PH_A), get('B', IP.PH_B), { gap: -6, relH: 100 });
    else c = IP.composeDuo(get('A', IP.PH_A), get('B', IP.PH_B), { gap: S.gap, relH: S.relH, xa: S.chx.A, xb: S.chx.B });
    S.art = IP.finalize(c);
    scheduleRender();
  }

  /* ---------- render ---------- */
  let rafId = 0;
  function scheduleRender() { if (!rafId) rafId = requestAnimationFrame(() => { rafId = 0; render(); }); }
  const layer = $('#layer'), vp = $('#viewport');
  const V = { x: 0, y: 0, k: 1, auto: true };

  function render() {
    if (!S.art) return;
    const L = DS.layout(S), p = DS.plan(S);
    $('#dims').textContent = `Plantilla ${L.Wt.toFixed(0)} × ${L.Ht.toFixed(0)} mm · Caja ${S.W}×${S.H}×${S.D} mm`;
    const pages = p.n;
    const joinMode = p.n === 1 ? 'Cabe en 1 sola hoja' : p.tw > 0 ? `pestañas de pegado ${p.tw} mm` : `solape ${p.ov} mm`;
    const cutInfo = p.nseams > 0
      ? `<br>${p.safe === p.nseams ? `Cortes limpios: <b>${p.safe}/${p.nseams}</b> sin partir figuras ni textos` : `Cortes limpios: <b>${p.safe}/${p.nseams}</b> · activa «Permitir hoja extra» o ajusta Desplaz. X/Y`}`
      : '';
    $('#summary').innerHTML = `Hojas necesarias: <b>${pages}</b> (${p.cols} × ${p.rows})<br>${S.paper === 'a4' ? 'A4' : 'Carta'} ${p.orient === 'portrait' ? 'vertical' : 'horizontal'} · ${joinMode}<br>Plantilla: ${L.Wt.toFixed(1)} × ${L.Ht.toFixed(1)} mm${cutInfo}`;
    if (S.view === 'flat') {
      layer.innerHTML = DS.preview(S, { tiles: S.tiles });
      if (V.auto) fit(true); else applyV(true);
      updateOverlay();
    } else { build3D(); updateBar(); }
  }

  /* ---------- selección e interacción con imágenes en la plantilla 2D ---------- */
  const bar = $('#selbar');
  const duoSep = () => S.mode === 'duo' && S.duoSrc === 'sep';
  const charTarget = () => duoSep() && S.selTarget !== 'all';
  const norm = v => ((Math.round(v * 100) / 100 % 360) + 360) % 360;
  function stores() {
    if (charTarget()) return [S.chx[S.selTarget]];
    const fs = S.scopeAll ? [S.sel].concat(FACES.filter(f => f !== S.sel)) : [S.sel];
    return fs.map(f => S.xf[f]);
  }
  function updateOverlay() {
    const old = $('#ov'); if (old) old.remove();
    if (S.view === 'flat' && layer.firstElementChild) {
      layer.insertAdjacentHTML('beforeend', DS.overlaySVG(S.sel, 1 / (V.k * PX)));
      layer.lastElementChild.id = 'ov';
    }
    updateBar();
  }
  function updateBar() {
    if (!S.sel || S.view !== 'flat') { bar.hidden = true; return; }
    if (!duoSep()) S.selTarget = 'all';
    bar.hidden = false;
    $('#selName').textContent = charTarget() ? 'Personaje ' + S.selTarget : FNAMES[S.sel];
    $('#selTarget').hidden = !duoSep(); $('#selTarget').value = S.selTarget;
    $('#selAll').checked = S.scopeAll; $('#selAll').disabled = charTarget();
    const m = stores()[0];
    if (document.activeElement !== $('#selAngle')) $('#selAngle').value = Math.round(m.rot * 10) / 10;
    if (document.activeElement !== $('#selScale')) $('#selScale').value = Math.round(m.s);
  }
  function edited() { charTarget() ? schedulePipe() : scheduleRender(); updateBar(); }
  function setAll(k, v) { stores().forEach(x => x[k] = v); }
  function op(name) {
    if (name === 'close') { S.sel = null; updateOverlay(); return; }
    if (!S.sel) return;
    const st = stores(), m = st[0];
    if (name === 'rot-90') setAll('rot', norm(m.rot - 90));
    else if (name === 'rot90') setAll('rot', norm(m.rot + 90));
    else if (name === 'rot180') setAll('rot', norm(m.rot + 180));
    else if (name === 'fh') setAll('fh', !m.fh);
    else if (name === 'fv') setAll('fv', !m.fv);
    else if (name === 's+') st.forEach(x => x.s = clamp(x.s * 1.1, 10, 400));
    else if (name === 's-') st.forEach(x => x.s = clamp(x.s / 1.1, 10, 400));
    else if (name === 'reset') st.forEach(x => Object.assign(x, defXf()));
    edited();
  }
  bar.querySelectorAll('[data-op]').forEach(b => b.addEventListener('click', () => op(b.dataset.op)));
  bar.querySelectorAll('[data-nudge]').forEach(b => b.addEventListener('click', e => {
    const [a, c] = b.dataset.nudge.split(',').map(Number), k = e.shiftKey ? 5 : 1;
    stores().forEach(x => { x.dx += a * k; x.dy += c * k; }); edited();
  }));
  $('#selAngle').addEventListener('input', e => { if (e.target.value !== '') { setAll('rot', norm(+e.target.value)); edited(); } });
  $('#selScale').addEventListener('input', e => { const v = +e.target.value; if (v > 0) { setAll('s', clamp(v, 10, 400)); edited(); } });
  $('#selAll').addEventListener('change', e => { S.scopeAll = e.target.checked; updateBar(); });
  $('#selTarget').addEventListener('change', e => { S.selTarget = e.target.value; updateBar(); });
  window.addEventListener('keydown', e => {
    if (!S.sel || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === 'Escape') return op('close');
    const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (a) { e.preventDefault(); const k = e.shiftKey ? 5 : 0.5; stores().forEach(x => { x.dx += a[0] * k; x.dy += a[1] * k; }); edited(); }
  });

  function applyV(noOv) { layer.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.k})`; $('#zVal').textContent = Math.round(V.k * 100) + '%'; if (!noOv && S.sel) updateOverlay(); }
  function fit(noOv) {
    const svg = layer.firstElementChild; if (!svg) return;
    const w = parseFloat(svg.getAttribute('width')), h = parseFloat(svg.getAttribute('height')), r = vp.getBoundingClientRect();
    V.k = Math.min(r.width / w, r.height / h) * 0.94; V.x = (r.width - w * V.k) / 2; V.y = (r.height - h * V.k) / 2; applyV(noOv);
  }
  function zoomAt(f, cx, cy) {
    const r = vp.getBoundingClientRect(), mx = cx == null ? r.width / 2 : cx, my = cy == null ? r.height / 2 : cy;
    const k2 = clamp(V.k * f, 0.05, 12); V.x = mx - (mx - V.x) * k2 / V.k; V.y = my - (my - V.y) * k2 / V.k; V.k = k2; V.auto = false; applyV();
  }
  vp.addEventListener('wheel', e => { e.preventDefault(); const r = vp.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  let drag = null;
  const toMM = e => { const ov = $('#ov'); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ov.getScreenCTM().inverse()); return { x: p.x, y: p.y }; };
  vp.addEventListener('pointerdown', e => {
    const hd = e.target.closest && e.target.closest('[data-h]'), hit = e.target.closest && e.target.closest('[data-hit]');
    if ((hd && S.sel) || hit) {
      if (hit && !hd && S.sel !== hit.dataset.hit) { S.sel = hit.dataset.hit; updateOverlay(); }
      const rec = DS.getRec()[S.sel]; if (!rec || charTarget()) { e.preventDefault(); return; }
      const pt = toMM(e), sts = stores();
      drag = { mode: hd ? hd.dataset.h : 'move', p0: pt, rec, sts, st0: sts.map(x => Object.assign({}, x)), a0: Math.atan2(pt.y - rec.cy, pt.x - rec.cx), d0: Math.hypot(pt.x - rec.cx, pt.y - rec.cy) || 1 };
      vp.setPointerCapture(e.pointerId); e.preventDefault(); return;
    }
    drag = { mode: 'pan', x: e.clientX, y: e.clientY, vx: V.x, vy: V.y, moved: false }; vp.setPointerCapture(e.pointerId);
  });
  vp.addEventListener('pointermove', e => {
    if (!drag) return;
    if (drag.mode === 'pan') {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 3) drag.moved = true;
      V.x = drag.vx + e.clientX - drag.x; V.y = drag.vy + e.clientY - drag.y; V.auto = false; applyV(true); return;
    }
    const pt = toMM(e), r = drag.rec;
    if (drag.mode === 'move') drag.sts.forEach((x, i) => { x.dx = drag.st0[i].dx + (pt.x - drag.p0.x) / r.bw * 100; x.dy = drag.st0[i].dy + (pt.y - drag.p0.y) / r.bh * 100; });
    else if (drag.mode === 'scale') { const k = Math.hypot(pt.x - r.cx, pt.y - r.cy) / drag.d0; drag.sts.forEach((x, i) => x.s = clamp(drag.st0[i].s * k, 10, 400)); }
    else if (drag.mode === 'rot') {
      let d = (Math.atan2(pt.y - r.cy, pt.x - r.cx) - drag.a0) * 180 / Math.PI, v = drag.st0[0].rot + d;
      if (e.shiftKey) v = Math.round(v / 15) * 15;
      drag.sts.forEach(x => x.rot = norm(v));
    }
    edited();
  });
  vp.addEventListener('pointerup', () => { if (drag && drag.mode === 'pan' && !drag.moved && S.sel) { S.sel = null; updateOverlay(); } drag = null; });
  $('#zIn').onclick = () => zoomAt(1.25); $('#zOut').onclick = () => zoomAt(1 / 1.25);
  $('#zFit').onclick = () => { V.auto = true; fit(); };
  $('#z100').onclick = () => { const r = vp.getBoundingClientRect(); zoomAt(1 / V.k, r.width / 2, r.height / 2); };
  window.addEventListener('resize', () => { if (S.view === 'flat' && V.auto) fit(); });

  /* ---------- vista 3D (CSS) ---------- */
  const R3 = { x: -16, y: -30, z: 1 };
  const box = $('#box'), scene = $('#scene');
  function build3D() {
    const k = clamp(380 / Math.max(S.H, S.W, S.D), 0.6, 3.2) * 0.9, W = S.W * k, H = S.H * k, D = S.D * k;
    const faces = [
      ['front', W, H, `translateZ(${D / 2}px)`, 1], ['back', W, H, `rotateY(180deg) translateZ(${D / 2}px)`, 0.78],
      ['right', D, H, `rotateY(90deg) translateZ(${W / 2}px)`, 0.88], ['left', D, H, `rotateY(-90deg) translateZ(${W / 2}px)`, 0.82],
      ['lid', W, D, `rotateX(90deg) translateZ(${H / 2}px)`, 1.08], ['base', W, D, `rotateX(-90deg) translateZ(${H / 2}px)`, 0.6]
    ];
    box.innerHTML = faces.map(([n, w, h, tr, br]) =>
      `<div class="face" style="width:${w}px;height:${h}px;left:${-w / 2}px;top:${-h / 2}px;transform:${tr};filter:brightness(${br})">${DS.faceSVG(S, n, 'f3' + n)}</div>`).join('');
    apply3D();
  }
  function apply3D() { box.style.transform = `rotateX(${R3.x}deg) rotateY(${R3.y}deg) scale(${R3.z})`; }
  let d3 = null;
  scene.addEventListener('pointerdown', e => { d3 = { x: e.clientX, y: e.clientY, rx: R3.x, ry: R3.y }; scene.setPointerCapture(e.pointerId); });
  scene.addEventListener('pointermove', e => { if (!d3) return; R3.y = d3.ry + (e.clientX - d3.x) * 0.5; R3.x = clamp(d3.rx - (e.clientY - d3.y) * 0.5, -90, 90); apply3D(); });
  scene.addEventListener('pointerup', () => d3 = null);
  scene.addEventListener('wheel', e => { e.preventDefault(); R3.z = clamp(R3.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), 0.3, 3); apply3D(); }, { passive: false });
  const ROT = { front: [-8, 0], back: [-8, 180], left: [-8, 90], right: [-8, -90], top: [-80, 0] };
  $$('[data-rot]').forEach(b => b.onclick = () => { [R3.x, R3.y] = ROT[b.dataset.rot]; box.style.transition = 'transform .5s'; apply3D(); setTimeout(() => box.style.transition = '', 520); });

  $$('#viewTabs button').forEach(b => b.addEventListener('click', () => {
    S.view = b.dataset.view; $$('#viewTabs button').forEach(x => x.classList.toggle('on', x === b));
    const flat = S.view === 'flat';
    vp.hidden = !flat; scene.hidden = flat; $('#zoomCtl').hidden = !flat; $('#rotCtl').hidden = flat;
    flat ? (V.auto = true) : null; render();
    if (flat) requestAnimationFrame(fit);
  }));

  /* ---------- tipografía (catálogo + fuentes importadas) ---------- */
  const setFontStatus = msg => {
    const el = $('#fontStatus');
    el.textContent = msg || ''; el.hidden = !msg;
  };
  function syncFontSpecs() {
    S.fontTitleSpec = FM.resolve(S.fontTitle, 'impact');
    S.fontBodySpec = FM.resolve(S.fontBody, 'segoe');
  }
  function populateFontSelects() {
    const locals = FM.BUILTIN.filter(f => f.group === 'local');
    const webs = FM.BUILTIN.filter(f => f.group === 'web');
    const customs = FM.listCustom();
    const grp = (lbl, list) => list.length
      ? `<optgroup label="${lbl}">${list.map(x => `<option value="${x.id}">${x.label.replace(/</g, '&lt;')}</option>`).join('')}</optgroup>`
      : '';
    const html = grp('Clásicas locales (offline)', locals) + grp('Especiales (Web / Google Fonts)', webs) + grp('Importadas por ti', customs);
    $('#selFontTitle').innerHTML = html;
    $('#selFontBody').innerHTML = html;
    $('#selFontTitle').value = S.fontTitle;
    $('#selFontBody').value = S.fontBody;

    const chips = $('#customFonts');
    chips.innerHTML = '';
    customs.forEach(c => {
      const chip = document.createElement('span');
      chip.className = 'fchip';
      const txt = document.createElement('span');
      txt.textContent = c.label;
      txt.style.fontFamily = c.family;
      const btn = document.createElement('button');
      btn.type = 'button'; btn.title = 'Quitar fuente'; btn.textContent = '✕';
      btn.addEventListener('click', () => {
        FM.removeCustom(c.id);
        if (S.fontTitle === c.id) S.fontTitle = 'impact';
        if (S.fontBody === c.id) S.fontBody = 'segoe';
        populateFontSelects(); syncFontSpecs(); scheduleRender();
      });
      chip.append(txt, btn); chips.appendChild(chip);
    });
  }
  async function onFontChange(k, id) {
    syncFontSpecs(); scheduleRender();
    const entry = FM.BUILTIN.find(x => x.id === id);
    if (entry && entry.group === 'web') {
      setFontStatus(`Cargando ${entry.label}…`);
      const res = await FM.ensureLoaded(id);
      if (S[k] === id) {
        syncFontSpecs(); scheduleRender();
        setFontStatus(res.ok ? '' : `Sin conexión: usando fuente alternativa para ${entry.label}.`);
      }
    } else setFontStatus('');
  }
  async function handleFontFiles(files) {
    const list = [...(files || [])];
    if (!list.length) return;
    let last = null;
    for (const file of list) {
      try {
        setFontStatus(`Importando ${file.name}…`);
        last = await FM.importFile(file);
      } catch (e) {
        alert(`No se pudo importar "${file.name}": ${e.message}`);
      }
    }
    if (last) {
      S.fontTitle = last.id;
      populateFontSelects(); syncFontSpecs(); scheduleRender();
      setFontStatus(`Fuente "${last.label}" importada y aplicada a títulos.`);
    } else setFontStatus('');
  }
  const fontDrop = $('#fontDrop'), fontFile = $('#fontFile');
  fontDrop.addEventListener('click', () => fontFile.click());
  fontDrop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fontFile.click(); } });
  fontFile.addEventListener('change', () => { handleFontFiles(fontFile.files); fontFile.value = ''; });
  fontDrop.addEventListener('dragover', e => { e.preventDefault(); fontDrop.classList.add('drag'); });
  fontDrop.addEventListener('dragleave', () => fontDrop.classList.remove('drag'));
  fontDrop.addEventListener('drop', e => { e.preventDefault(); fontDrop.classList.remove('drag'); handleFontFiles(e.dataTransfer.files); });

  /* ---------- exportación ---------- */
  const busy = (on, t) => { $('#busy').hidden = !on; if (t) $('#busyTxt').textContent = t; };
  const slug = () => (S.title || 'funkobox').toLowerCase().replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'funkobox';
  const tick = () => new Promise(r => setTimeout(r, 30));

  $('#btnPdf').addEventListener('click', async () => {
    try {
      busy(true, 'Preparando fuentes y hojas…'); await tick();
      await Promise.all([FM.ensureLoaded(S.fontTitle), FM.ensureLoaded(S.fontBody)]);
      syncFontSpecs();
      const p = DS.plan(S), svgs = [];
      for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) svgs.push(DS.pageSVG(S, p, c, r));
      const blob = await PDFExporter.exportPDF(svgs, p.pw, p.ph, 300, (i, n) => { busy(true, `Renderizando hoja ${i + 1} de ${n} a 300 DPI…`); });
      PDFExporter.download(blob, `funkobox_${slug()}_${S.paper}.pdf`);
    } catch (e) { alert('Error al exportar PDF: ' + e.message); } finally { busy(false); }
  });
  $('#btnPng').addEventListener('click', async () => {
    try {
      busy(true, 'Preparando fuentes y PNG a 300 DPI…'); await tick();
      await Promise.all([FM.ensureLoaded(S.fontTitle), FM.ensureLoaded(S.fontBody)]);
      syncFontSpecs();
      const full = DS.fullSVG(S);
      const blob = await PDFExporter.exportPNG(full.svg, full.w, full.h, 300);
      PDFExporter.download(blob, `funkobox_${slug()}_300dpi.png`);
    } catch (e) { alert('Error al exportar PNG: ' + e.message); } finally { busy(false); }
  });

  /* ---------- init ---------- */
  populateFontSelects(); syncFontSpecs();
  syncInputs(); syncSegs(); markPreset(); updateVisibility(); runPipe();
  FM.loadSaved().then(list => { if (list.length) { populateFontSelects(); syncFontSpecs(); scheduleRender(); } });
})();
