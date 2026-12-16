/* ==========================================================================
   FunkoBox Studio Web · pdf-exporter.js
   Rasteriza SVG a 300 DPI exactos y genera un PDF multipágina (en mm)
   con un escritor PDF mínimo propio: no requiere librerías externas.
   ========================================================================== */
(function (global) {
  'use strict';
  const MM = 72 / 25.4;

  function svgToCanvas(svg, pxW, pxH) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = pxW; c.height = pxH;
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, pxW, pxH);
        x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, pxW, pxH);
        URL.revokeObjectURL(url); resolve(c);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo rasterizar el SVG')); };
      img.src = url;
    });
  }
  const toBlob = (canvas, type, q) => new Promise(r => canvas.toBlob(r, type, q));
  const mmToPx = (mm, dpi) => Math.round(mm / 25.4 * dpi);

  /* pages: [{ jpeg: Uint8Array, wPx, hPx, wMM, hMM }] */
  function buildPDF(pages) {
    const enc = new TextEncoder(), chunks = [], offsets = []; let off = 0;
    const push = d => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); off += b.length; };
    const obj = (n, fn) => { offsets[n] = off; push(`${n} 0 obj\n`); fn(); push('\nendobj\n'); };
    push('%PDF-1.4\n');
    const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`));
    pages.forEach((p, i) => {
      const po = 3 + i * 3, co = po + 1, io = po + 2, w = (p.wMM * MM).toFixed(2), h = (p.hMM * MM).toFixed(2);
      obj(po, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${io} 0 R >> >> /Contents ${co} 0 R >>`));
      const content = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
      obj(co, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
      obj(io, () => {
        push(`<< /Type /XObject /Subtype /Image /Width ${p.wPx} /Height ${p.hPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
        push(p.jpeg); push('\nendstream');
      });
    });
    const xref = off, n = 3 + pages.length * 3;
    push(`xref\n0 ${n}\n0000000000 65535 f \n`);
    for (let i = 1; i < n; i++) push(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    push(`trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  async function exportPDF(pageSvgs, wMM, hMM, dpi, onProgress) {
    const pages = [], wPx = mmToPx(wMM, dpi), hPx = mmToPx(hMM, dpi);
    for (let i = 0; i < pageSvgs.length; i++) {
      onProgress && onProgress(i, pageSvgs.length);
      const canvas = await svgToCanvas(pageSvgs[i], wPx, hPx);
      const blob = await toBlob(canvas, 'image/jpeg', 0.93);
      pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), wPx, hPx, wMM, hMM });
      canvas.width = canvas.height = 1;
    }
    return buildPDF(pages);
  }

  async function exportPNG(svg, wMM, hMM, dpi) {
    const canvas = await svgToCanvas(svg, mmToPx(wMM, dpi), mmToPx(hMM, dpi));
    return toBlob(canvas, 'image/png');
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  global.PDFExporter = { exportPDF, exportPNG, download, svgToCanvas };
})(window);
