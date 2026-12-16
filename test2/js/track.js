// Tracks: llegeix GPX al navegador, en calcula distància i desnivell,
// el redueix a ~400 punts (≈10 KB) i el dibuixa com a mapa + perfil.
window.GCTrack = (() => {
  const RAD = Math.PI / 180;
  const hav = (a, b) => {
    const dLa = (b[0] - a[0]) * RAD, dLo = (b[1] - a[1]) * RAD;
    const s = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(dLo / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(s));
  };
  const r5 = (n) => Math.round(n * 1e5) / 1e5;
  const MAX_POINTS = 400;

  function fromPoints(raw) {
    raw = raw.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (raw.length < 2) throw new Error('El fitxer no té prou punts de track.');
    const cum = [0];
    for (let i = 1; i < raw.length; i++) cum[i] = cum[i - 1] + hav(raw[i - 1], raw[i]);
    const total = cum[cum.length - 1];
    if (total < 0.2) throw new Error('El track és massa curt.');
    const hasEle = raw.filter((p) => Number.isFinite(p[2])).length > raw.length * 0.6;
    let up = 0, down = 0;
    if (hasEle) {
      let ref = raw.find((p) => Number.isFinite(p[2]))[2];
      for (const p of raw) {
        if (!Number.isFinite(p[2])) continue;
        const d = p[2] - ref;
        if (d >= 4) { up += d; ref = p[2]; } else if (d <= -4) { down -= d; ref = p[2]; }
      }
    }
    const N = Math.min(MAX_POINTS, raw.length);
    const pts = []; let j = 0;
    for (let k = 0; k < N; k++) {
      const target = (total * k) / (N - 1);
      while (j < cum.length - 2 && cum[j + 1] < target) j++;
      const seg = cum[j + 1] - cum[j], f = seg > 0 ? Math.min(1, Math.max(0, (target - cum[j]) / seg)) : 0;
      const a = raw[j], b = raw[j + 1];
      const lat = a[0] + (b[0] - a[0]) * f, lon = a[1] + (b[1] - a[1]) * f;
      let ele = null;
      if (hasEle) { const ea = Number.isFinite(a[2]) ? a[2] : b[2], eb = Number.isFinite(b[2]) ? b[2] : a[2]; ele = Math.round(ea + (eb - ea) * f); }
      pts.push([r5(lat), r5(lon), ele]);
    }
    return { pts, km: Math.round(total * 10) / 10, up: Math.round(up), down: Math.round(down), loop: hav(raw[0], raw[raw.length - 1]) < 0.6 };
  }

  function parseGpx(text) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('El fitxer no és un GPX vàlid.');
    let nodes = [...doc.getElementsByTagName('trkpt')];
    if (!nodes.length) nodes = [...doc.getElementsByTagName('rtept')];
    if (!nodes.length) throw new Error('El GPX no conté cap track.');
    return fromPoints(nodes.map((n) => {
      const e = n.getElementsByTagName('ele')[0];
      return [parseFloat(n.getAttribute('lat')), parseFloat(n.getAttribute('lon')), e ? parseFloat(e.textContent) : NaN];
    }));
  }

  const fmtKm = (n) => n.toLocaleString('ca', { maximumFractionDigits: 1, minimumFractionDigits: n < 100 ? 1 : 0 });
  const summary = (t) => `${fmtKm(t.km)} km${t.up ? ` • ↗ ${t.up.toLocaleString('ca')} m` : ''} • ${t.loop ? 'circular' : 'lineal'}`;

  function project(pts, W, H, padX, padY) {
    const mLat = pts.reduce((s, p) => s + p[0], 0) / pts.length, k = Math.cos(mLat * RAD);
    const xs = pts.map((p) => p[1] * k), ys = pts.map((p) => -p[0]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const s = Math.min((W - 2 * padX) / (maxX - minX || 1e-6), (H - 2 * padY) / (maxY - minY || 1e-6));
    const ox = (W - (maxX - minX) * s) / 2, oy = (H - (maxY - minY) * s) / 2;
    return pts.map((_, i) => [Math.round((ox + (xs[i] - minX) * s) * 10) / 10, Math.round((oy + (ys[i] - minY) * s) * 10) / 10]);
  }

  // Miniatura del track: un camí SVG de ~60 punts (≈1 KB) que es desa a part
  // perquè la portada no hagi de descarregar el track sencer.
  function thumbPath(t) {
    const step = Math.max(1, Math.floor(t.pts.length / 60));
    const pts = t.pts.filter((_, i) => i % step === 0 || i === t.pts.length - 1);
    const xy = project(pts, 200, 120, 12, 12);
    return 'M' + xy.map((p) => `${Math.round(p[0])} ${Math.round(p[1])}`).join('L');
  }
  const SAFE_PATH = /^M[\d .L-]+$/;
  function miniSvg(src, cls = 'trk-mini') {
    const d = typeof src === 'string' ? src : thumbPath(src);
    if (!SAFE_PATH.test(d)) return '';
    const m = d.match(/^M(-?[\d.]+) (-?[\d.]+)/);
    return `<svg class="${cls}" viewBox="0 0 200 120" aria-hidden="true"><path d="${d}" class="trk-halo"/><path d="${d}" class="trk-line"/><circle cx="${m[1]}" cy="${m[2]}" r="7" class="trk-start"/></svg>`;
  }
  // Miniatura quan no hi ha GPX
  function noGpxMini(cls = 'trk-mini none') {
    return `<span class="${cls}"><svg viewBox="0 0 200 120" aria-hidden="true"><path d="M20 96 C70 96 60 30 110 40 S160 96 186 30" class="trk-dash"/></svg><b>Sense GPX</b></span>`;
  }
  // Mapa + perfil interactius a la fitxa
  function render(el, t, opts = {}) {
    const W = 640, H = 380;
    const xy = project(t.pts, W, H, 34, 34);
    const d = 'M' + xy.map((p) => p.join(' ')).join('L');
    const cum = [0];
    for (let i = 1; i < t.pts.length; i++) cum[i] = cum[i - 1] + hav(t.pts[i - 1], t.pts[i]);
    const total = cum[cum.length - 1] || 1;
    const hasEle = t.pts.every((p) => Number.isFinite(p[2]));
    const end = xy[xy.length - 1];
    let prof = '';
    let minE = 0, maxE = 0;
    if (hasEle) {
      const es = t.pts.map((p) => p[2]); minE = Math.min(...es); maxE = Math.max(...es);
      const lo = minE - (maxE - minE) * 0.12 - 5, hi = maxE + (maxE - minE) * 0.08 + 5;
      const PW = 600, PH = 150;
      const line = t.pts.map((p, i) => `${(cum[i] / total * PW).toFixed(1)} ${(PH - (p[2] - lo) / (hi - lo) * PH).toFixed(1)}`);
      prof = `<div class="trk-prof"><svg viewBox="0 0 ${PW} ${PH}" preserveAspectRatio="none" aria-hidden="true">
          <path class="trk-area" d="M0 ${PH}L${line.join('L')}L${PW} ${PH}Z"/><path class="trk-pline" d="M${line.join('L')}"/></svg>
        <span class="trk-ax top">${maxE.toLocaleString('ca')} m</span><span class="trk-ax bottom">${minE.toLocaleString('ca')} m</span>
        <span class="trk-ax km0">0</span><span class="trk-ax km1">${fmtKm(t.km)} km</span>
        <div class="trk-cursor" hidden></div><div class="trk-tip" hidden></div></div>`;
    }
    el.innerHTML = `
      <div class="trk-stats">
        <div><b>${fmtKm(t.km)}</b><span>km</span></div>
        ${t.up ? `<div><b>${t.up.toLocaleString('ca')}</b><span>m de desnivell +</span></div>` : ''}
        ${hasEle ? `<div><b>${maxE.toLocaleString('ca')}</b><span>m d’altitud màxima</span></div>` : ''}
        <div><b>${t.loop ? 'Circular' : 'Lineal'}</b><span>tipus de ruta</span></div>
      </div>
      <div class="trk-map">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dibuix del recorregut">
          <path d="${d}" class="trk-halo"/><path d="${d}" class="trk-line"/>
          ${t.loop ? '' : `<circle cx="${end[0]}" cy="${end[1]}" r="9" class="trk-end"/>`}
          <circle cx="${xy[0][0]}" cy="${xy[0][1]}" r="10" class="trk-start"/>
          <circle r="8" class="trk-dot" cx="-50" cy="-50"/>
        </svg>
        <span class="trk-legend"><i class="s"></i>Sortida${t.loop ? ' i arribada' : '<i class="e"></i>Arribada'}</span>
        ${opts.interactive ? `<button type="button" class="btn small trk-open">Mapa interactiu</button>` : ''}
      </div>
      ${prof || '<p class="muted trk-noele">Aquest track no inclou altituds.</p>'}`;

    const dot = el.querySelector('.trk-dot');
    let leafletMarker = null;
    const setIndex = (i) => {
      if (i == null) { dot.setAttribute('cx', -50); if (leafletMarker) leafletMarker.setStyle({ opacity: 0, fillOpacity: 0 }); return; }
      dot.setAttribute('cx', xy[i][0]); dot.setAttribute('cy', xy[i][1]);
      if (leafletMarker) { leafletMarker.setLatLng([t.pts[i][0], t.pts[i][1]]); leafletMarker.setStyle({ opacity: 1, fillOpacity: 1 }); }
    };
    const box = el.querySelector('.trk-prof');
    if (box) {
      const cur = box.querySelector('.trk-cursor'), tip = box.querySelector('.trk-tip');
      const move = (clientX) => {
        const r = box.getBoundingClientRect();
        const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
        const target = f * total; let i = 0;
        while (i < cum.length - 1 && cum[i] < target) i++;
        cur.hidden = false; tip.hidden = false;
        cur.style.left = (f * 100) + '%';
        tip.style.left = Math.min(85, Math.max(15, f * 100)) + '%';
        tip.textContent = `km ${fmtKm(cum[i])} • ${t.pts[i][2].toLocaleString('ca')} m`;
        setIndex(i);
      };
      const leave = () => { cur.hidden = true; tip.hidden = true; setIndex(null); };
      box.addEventListener('pointermove', (e) => move(e.clientX));
      box.addEventListener('pointerdown', (e) => move(e.clientX));
      box.addEventListener('pointerleave', leave);
    }
    const openBtn = el.querySelector('.trk-open');
    openBtn?.addEventListener('click', async () => {
      openBtn.disabled = true; openBtn.textContent = 'Carregant el mapa…';
      try {
        await loadLeaflet();
        const host = el.querySelector('.trk-map');
        host.innerHTML = '<div class="trk-leaflet"></div>';
        const L = window.L;
        const map = L.map(host.firstChild, { scrollWheelZoom: false });
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenStreetMap' }).addTo(map);
        const line = L.polyline(t.pts.map((p) => [p[0], p[1]]), { color: '#00BAAD', weight: 5, opacity: 0.95 }).addTo(map);
        L.circleMarker([t.pts[0][0], t.pts[0][1]], { radius: 8, color: '#fff', weight: 3, fillColor: '#14161D', fillOpacity: 1 }).addTo(map);
        leafletMarker = L.circleMarker([t.pts[0][0], t.pts[0][1]], { radius: 7, color: '#fff', weight: 3, fillColor: '#00BAAD', opacity: 0, fillOpacity: 0 }).addTo(map);
        map.fitBounds(line.getBounds(), { padding: [24, 24] });
      } catch (e) { openBtn.disabled = false; openBtn.textContent = 'No s’ha pogut carregar. Torna-ho a provar'; }
    });
  }

  let leafletP = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    if (leafletP) return leafletP;
    leafletP = new Promise((res, rej) => {
      const css = document.createElement('link'); css.rel = 'stylesheet';
      css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(css);
      const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
      s.onload = () => res(); s.onerror = () => { leafletP = null; rej(new Error('leaflet')); }; document.head.appendChild(s);
    });
    return leafletP;
  }

  return { parseGpx, fromPoints, summary, miniSvg, noGpxMini, thumbPath, render, fmtKm };
})();
