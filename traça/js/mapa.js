/* Traça · mapa: dibuix de les etapes, ancoratges i gestos sobre el camí. */
(() => {
const G = T.geo, S = T.estat, V = T.serveis, M = (T.mapa = {});
let mapa, llest = false, dibuixa = false, tria = null, aprop = [], propostes = [], propAct = 0, goma = null, histIds = null, fetPts = null, espera = null, pins = [], aqui, wps = [], popup;
const FC = (f) => ({ type: 'FeatureCollection', features: f });
const linia = (c, p = {}) => ({ type: 'Feature', properties: p, geometry: { type: 'MultiLineString', coordinates: c } });
const punt = (q, p = {}) => ({ type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: [q.x, q.y] } });
const trams = (pts) => { const r = []; let t = []; for (const p of pts) { if (p.g) { r.push(t); t = []; } t.push([p.x, p.y]); } r.push(t); return r.filter((x) => x.length > 1); };

M.inicia = () => {
    let v = { center: [1.75, 41.7], zoom: 8.2 };
    try { v = JSON.parse(localStorage.getItem('traca.vista')) || v; } catch {}
    mapa = M.gl = new maplibregl.Map({ container: 'mapa', style: V.mapes[S.mapa].estil, ...v, attributionControl: { compact: true }, maxPitch: 75, locale: { 'AttributionControl.ToggleAttribution': 'Fonts del mapa', 'Popup.Close': 'Tanca' } });
    mapa.addControl(new maplibregl.ScaleControl(), 'bottom-right');
    mapa.on('style.load', posa);
    mapa.on('error', (e) => console.warn('mapa:', e.error?.message));
    mapa.on('moveend', () => { const c = mapa.getCenter(); try { localStorage.setItem('traca.vista', JSON.stringify({ center: [c.lng, c.lat], zoom: mapa.getZoom() })); } catch {} });
    aqui = new maplibregl.Marker({ element: Object.assign(document.createElement('div'), { className: 'aqui' }) });
    gestos();
    mapa.on('dragstart', () => T.enArrossegar?.());
    /* Si el mapa triat no respon, se'n posa un altre: mai no ha de quedar en blanc. */
    let prova = 0; const mira = () => setTimeout(() => { if (!llest && !document.hidden) { const l = ['clar', 'mon', 'igntopo', 'topo'].filter((k) => k !== S.mapa); if (prova < l.length) { M.base(l[prova++]); T.app.diu('Aquest mapa no respon. N’he posat un altre.'); } } }, 9000);
    M.vigila = mira; mira();
};

function posa() {
    /* Noms de lloc en català quan n'hi ha. */
    for (const l of mapa.getStyle().layers) {
        if (l.type === 'symbol' && /"name/.test(JSON.stringify(l.layout?.['text-field'] ?? ''))) mapa.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:ca'], ['get', 'name']]);
    }
    M.capes();
    const f = (id, tolerance = 0.375) => mapa.addSource(id, { type: 'geojson', data: FC([]), tolerance });
    f('etapes'); f('tria'); f('guia'); f('ancores', 0); f('aprop', 0); f('lent', 0); f('kms'); f('prop'); f('fet'); f('hist'); f('zona'); f('prec');
    mapa.addSource('relleu', { type: 'raster-dem', tiles: [V.altitud], tileSize: 512, maxzoom: 12, encoding: 'terrarium', attribution: '© <a href="https://mapterhorn.com/attribution">Mapterhorn</a>' });
    const ju = { 'line-join': 'round', 'line-cap': 'round' }, act = ['get', 'act'];
    mapa.addLayer({ id: 'zona', type: 'fill', source: 'zona', paint: { 'fill-color': '#d9410f', 'fill-opacity': 0.13 } });
    mapa.addLayer({ id: 'zona-v', type: 'line', source: 'zona', paint: { 'line-color': '#d9410f', 'line-width': 2, 'line-dasharray': [3, 2] } });
    mapa.addLayer({ id: 'prec', type: 'fill', source: 'prec', paint: { 'fill-color': '#2f7df6', 'fill-opacity': 0.16 } });
    mapa.addLayer({ id: 'hist', type: 'line', source: 'hist', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['case', ['get', 'sel'], '#d9410f', '#1c5a4f'], 'line-width': ['case', ['get', 'sel'], 6, 3.5], 'line-opacity': ['case', ['get', 'sel'], 1, 0.6] } });
    mapa.addLayer({ id: 'et-vora', type: 'line', source: 'etapes', layout: ju, paint: { 'line-color': '#fff', 'line-width': ['case', act, 10, 7], 'line-opacity': ['case', act, 1, 0.8] } });
    mapa.addLayer({ id: 'et', type: 'line', source: 'etapes', layout: ju, paint: { 'line-color': ['get', 'color'], 'line-width': ['case', act, 5.5, 3.5] } });
    mapa.addLayer({ id: 'lent', type: 'line', source: 'lent', layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 6.5 } });
    mapa.addLayer({ id: 'prop-vora', type: 'line', source: 'prop', layout: ju, paint: { 'line-color': '#fff', 'line-width': ['case', ['get', 'act'], 11, 8] } });
    mapa.addLayer({ id: 'prop', type: 'line', source: 'prop', layout: ju, paint: { 'line-color': ['get', 'color'], 'line-width': ['case', ['get', 'act'], 6.5, 4], 'line-opacity': ['case', ['get', 'act'], 1, 0.75] } });
    mapa.addLayer({ id: 'fet', type: 'line', source: 'fet', layout: ju, paint: { 'line-color': '#1769e0', 'line-width': 4 } });
    if (mapa.getStyle().glyphs) {
        mapa.addLayer({ id: 'fletxes', type: 'symbol', source: 'etapes', filter: act, layout: { 'symbol-placement': 'line', 'symbol-spacing': 90, 'text-field': '>', 'text-font': ['Noto Sans Bold'], 'text-size': 15, 'text-keep-upright': false, 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#fff', 'text-halo-color': '#20241f', 'text-halo-width': 1.4 } });
        mapa.addLayer({ id: 'kms', type: 'symbol', source: 'kms', layout: { 'text-field': ['get', 'km'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-padding': 6 }, paint: { 'text-color': '#20241f', 'text-halo-color': '#fff', 'text-halo-width': 3 } });
    }
    mapa.addLayer({ id: 'tria', type: 'line', source: 'tria', layout: ju, paint: { 'line-color': '#20241f', 'line-width': 5.5 } });
    mapa.addLayer({ id: 'guia', type: 'line', source: 'guia', paint: { 'line-color': '#20241f', 'line-width': 2.5, 'line-dasharray': [2, 2] } });
    mapa.addLayer({ id: 'et-toc', type: 'line', source: 'etapes', paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 22 } });
    mapa.addLayer({ id: 'aprop', type: 'circle', source: 'aprop', paint: { 'circle-radius': 8, 'circle-color': ['get', 'color'], 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' } });
    mapa.addLayer({ id: 'ancores', type: 'circle', source: 'ancores', paint: { 'circle-radius': 6.5, 'circle-color': '#fff', 'circle-stroke-width': 3, 'circle-stroke-color': '#20241f' } });
    llest = true;
    if (M.es3d) mapa.setTerrain({ source: 'relleu', exaggeration: 1.2 });
    M.pinta();
}

M.pinta = () => {
    pintaWps();
    if (!llest) return;
    const vis = (M.apartada ? [] : S.et).filter((e) => e.vis && e.pts.length > 1).sort((a, b) => (a.id === S.activa) - (b.id === S.activa));
    mapa.getSource('etapes').setData(FC(vis.map((e) => linia(trams(e.pts), { id: e.id, color: T.colors[e.color], act: e.id === S.activa }))));
    const a = T.etapa();
    const c = !M.apartada && a?.pts.length > 1 && a.vis ? T.calc(a) : null, l = c && S.lentMapa && T.lents.de(a), rg = [];
    if (l) for (let i = 1; i < a.pts.length; i++) { const p = a.pts[i - 1], q = a.pts[i], k = l.color(a, c, i), u = rg.at(-1); if (q.g) continue; if (u && u.k === k && u.i === i - 1) { u.c.push([q.x, q.y]); u.i = i; } else rg.push({ k, i, c: [[p.x, p.y], [q.x, q.y]] }); }
    mapa.getSource('lent').setData(FC(rg.map((r) => linia([r.c], { color: r.k }))));
    const ks = [];
    if (c && S.kms) { const u = [1, 2, 5, 10, 20, 50].find((q) => c.km / q < 40) || 100; for (let k = u; k < c.km; k += u) ks.push(punt(a.pts[G.cerca(c.d, k * 1000)], { km: String(k) })); }
    mapa.getSource('kms').setData(FC(ks));
    mapa.getSource('prop').setData(FC(propostes.map((p, i) => linia(trams(p.pts), { color: T.colors[(i + 3) % 6], act: i === propAct }))));
    mapa.getSource('hist').setData(FC(histIds || S.histo ? T.bib.index.filter((r) => (histIds ? histIds.includes(r.id) : r.id !== S.rid)).map((r) => { const c = []; for (let i = 0; i < r.mini.length; i += 2) c.push([r.mini[i], r.mini[i + 1]]); return linia([c], { id: r.id, sel: r.id === M.sel }); }) : []));
    pintaFet(); mapa.getSource('zona').setData(FC(zona || []));
    mapa.getSource('ancores').setData(FC(dibuixa && a ? a.pts.flatMap((p, i) => (p.k ? [punt(p, { i })] : [])) : []));
    mapa.getSource('tria').setData(FC(tria && a ? [linia(trams(a.pts.slice(tria[0], tria[1] + 1)))] : []));
    mapa.getSource('aprop').setData(FC(aprop.map((p, i) => punt(p, { i, color: V.menes[p.mena].c }))));
};
/* Demana un punt: el proper clic al mapa el dona. */
const cercle = (p, r) => { const c = [], k = Math.cos((p.y * Math.PI) / 180); for (let i = 0; i <= 64; i++) { const a = (i / 64) * 2 * Math.PI; c.push([p.x + (Math.sin(a) * r) / 111195 / k, p.y + (Math.cos(a) * r) / 111195]); } return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [c] } }; };
let zona = null;
/* Zona per on passaria la volta que s'està planificant: el mapa respon mentre es mouen els controls. */
M.zona = (p, km, rumb) => {
    zona = null;
    if (p) { const R = (km * 1000) / 8.4, k = Math.cos((p.y * Math.PI) / 180), a = ((rumb ?? 0) * Math.PI) / 180, c = rumb == null ? p : { x: p.x + (Math.sin(a) * R) / 111195 / k, y: p.y + (Math.cos(a) * R) / 111195 }; zona = [cercle(c, rumb == null ? R * 2 : R)]; }
    if (llest) mapa.getSource('zona').setData(FC(zona || []));
    if (zona) { clearTimeout(M._z); M._z = setTimeout(() => zona && M.enquadra([{ pts: zona[0].geometry.coordinates[0].map(([x, y]) => ({ x, y })) }]), 250); }
};
M.precisio = (p, r) => llest && mapa.getSource('prec').setData(FC(p && r > 15 ? [cercle(p, Math.min(r, 3000))] : []));
const pintaFet = () => llest && mapa.getSource('fet').setData(FC(fetPts?.length > 1 ? [linia(trams(fetPts))] : []));
M.fet = (l) => { fetPts = l; pintaFet(); if (!l) M.precisio(null); };
M.segueix = (p, ara) => mapa.easeTo({ center: [p.x, p.y], zoom: ara || mapa.getZoom() < 14 ? Math.max(15.5, mapa.getZoom()) : mapa.getZoom(), duration: ara ? 500 : 900, easing: (t) => t }, { propi: true });
/* Rutes de la biblioteca que es veuen al mapa mentre es miren al plafó. */
M.biblioteca = (ids, sel) => { histIds = ids; M.sel = sel; if (llest) M.pinta(); };
M.demana = (f) => { espera = f; mapa.getCanvas().style.cursor = 'crosshair'; };
M.pins = (l) => { pins.forEach((m) => m.remove()); pins = l.map((p) => { const el = document.createElement('div'); el.className = 'pin'; el.textContent = p.text || ''; el.style.setProperty('--c', p.color || '#16241f'); const m = new maplibregl.Marker({ element: el, anchor: 'bottom', draggable: !!p.mou }).setLngLat([p.x, p.y]).addTo(mapa); if (p.mou) m.on('dragend', () => { const l = m.getLngLat(); p.mou({ x: l.lng, y: l.lat }); }); return m; }); };
M.propostes = (l, i = 0) => { propostes = l; propAct = i; M.pinta(); };
/* Capes superposades, sota les etapes. */
M.capes = () => {
    if (!mapa.getStyle()) return;
    if (!mapa.getSource('relleu2')) mapa.addSource('relleu2', { type: 'raster-dem', tiles: [V.altitud], tileSize: 512, maxzoom: 12, encoding: 'terrarium' });
    const sota = mapa.getLayer('et-vora') ? 'et-vora' : undefined;
    for (const l of mapa.getStyle().layers) if (l.id.startsWith('capa-') && !S.capes[l.id.slice(5)]) mapa.removeLayer(l.id);
    for (const k in V.capes) {
        if (!S.capes[k]) continue;
        const id = 'capa-' + k;
        if (!mapa.getLayer(id)) {
            if (k === 'ombra') mapa.addLayer({ id, type: 'hillshade', source: 'relleu2', paint: { 'hillshade-exaggeration': 0.5 } }, sota);
            else { if (!mapa.getSource(id)) mapa.addSource(id, { type: 'raster', tileSize: 256, ...V.capes[k].font }); mapa.addLayer({ id, type: 'raster', source: id }, sota); }
        }
        if (k !== 'ombra') mapa.setPaintProperty(id, 'raster-opacity', S.opac);
    }
};
/* Goma: el rectangle que es dibuixa a continuació esborra els punts de dins. */
M.goma = () => { goma = {}; mapa.getCanvas().style.cursor = 'crosshair'; };
M.imatge = () => new Promise((ok) => { mapa.once('render', () => { try { ok(mapa.getCanvas().toDataURL('image/jpeg', 0.85)); } catch { ok(null); } }); mapa.triggerRepaint(); });
M.tria = (t) => { tria = t; if (llest) M.pinta(); };
M.aprop = (l) => { aprop = l; T.aprop = l; popup?.remove(); M.pinta(); };
M.aqui = (p, color) => { if (!p) return aqui.remove(); aqui.getElement().style.setProperty('--c', color); aqui.setLngLat([p.x, p.y]).addTo(mapa); };

function pintaWps() {
    wps.forEach((m) => m.remove()); wps = [];
    for (const e of M.apartada ? [] : S.et) if (e.vis) for (const w of e.wps) {
        const el = document.createElement('div'); el.className = 'wp'; el.style.setProperty('--c', T.colors[e.color]);
        const b = document.createElement('b'); b.textContent = w.nom; if (w.foto) { const im = new Image(); im.src = w.foto; im.alt = ''; el.append(im); } el.append(b, document.createElement('i'));
        const m = new maplibregl.Marker({ element: el, anchor: 'bottom', draggable: true }).setLngLat([w.x, w.y]).addTo(mapa);
        let mogut = false;
        m.on('dragstart', () => (mogut = true));
        m.on('dragend', () => { const l = m.getLngLat(); T.fita(); e.wps = e.wps.map((q) => (q.id === w.id ? { ...q, x: l.lng, y: l.lat } : q)); T.avisa(); });
        el.addEventListener('click', (ev) => { ev.stopPropagation(); if (mogut) return (mogut = false); T.app.menuPunt(e, w, ev); });
        wps.push(m);
    }
}

M.enquadra = (llista, net) => {
    const p = (llista || S.et.filter((e) => e.vis)).flatMap((e) => e.pts);
    if (!p.length) return;
    const b = new maplibregl.LngLatBounds();
    p.forEach((q) => b.extend([q.x, q.y]));
    mapa.resize();
    const W = mapa.getContainer().clientWidth, H = mapa.getContainer().clientHeight, k = W < 560;
    const pad = net ? { top: 30, bottom: 30, left: 30, right: 30 } : { top: Math.min(78, H * 0.3), bottom: Math.min(k ? 30 : 48, H * 0.12), left: Math.min(k ? 28 : 56, W * 0.1), right: Math.min(k ? 62 : 84, W * 0.2) };
    mapa.fitBounds(b, { padding: pad, maxZoom: 15.5, duration: net ? 0 : 600 });
};
M.vola = (l) => { mapa.resize(); if (l.caixa) { const [s, n, w, e] = l.caixa; mapa.fitBounds([[w, s], [e, n]], { maxZoom: 15, padding: 80 }); } else mapa.flyTo({ center: [l.x, l.y], zoom: 14 }); };
M.centre = () => { const c = mapa.getCenter(); return { x: c.lng, y: c.lat }; };
M.base = (k) => { S.mapa = k; llest = false; mapa.setStyle(V.mapes[k].estil, { diff: false }); M.vigila?.(); T.avisa('mapa'); };
M.tres = () => { M.es3d = !M.es3d; if (llest) mapa.setTerrain(M.es3d ? { source: 'relleu', exaggeration: 1.2 } : null); mapa.easeTo({ pitch: M.es3d ? 62 : 0, bearing: M.es3d ? mapa.getBearing() : 0, duration: 900 }); return M.es3d; };
M.dibuixant = () => dibuixa;
M.dibuixa = (si) => {
    dibuixa = si;
    document.getElementById('mapa').classList.toggle('dibuixant', si);
    const e = T.etapa();
    /* Una ruta importada no té ancoratges: se'n posen als punts que en defineixen la forma. */
    if (si && e && e.pts.length > 12 && e.pts.some((p) => p.k)) e.pts = M.ancora(e.pts);
    if (si && e && e.pts.length > 1 && !e.pts.some((p) => p.k)) {
        let tol = 25, k = G.simplifica(e.pts, tol);
        while (k.length > 45 && tol < 5e4) k = G.simplifica(e.pts, (tol *= 1.6));
        const s = new Set(k);
        e.pts = e.pts.map((p, i) => (s.has(i) ? { ...p, k: 1 } : p));
    }
    M.pinta(); T.avisa('mode');
};

/* ---- Edició: cada canvi recalcula només el tram afectat ---- */
let cua = Promise.resolve();
const enCua = (f) => (cua = cua.then(async () => {
    document.body.classList.add('pensant');
    try { await f(); } catch (e) { T.app.diu(e.message || 'No s’ha pogut fer.', e.accio); }
    finally { document.body.classList.remove('pensant'); guia(null); }
}));
const guia = (c) => llest && mapa.getSource('guia').setData(FC(c ? [linia([c.map((p) => [p.x, p.y])])] : []));
const marca = (p) => { const r = p.slice(); r[0] = { ...r[0], k: 1 }; r[r.length - 1] = { ...r[r.length - 1], k: 1 }; return r; };

M.allarga = (q) => {
    const id = S.activa;
    enCua(async () => {
        let e = T.etapa(id);
        if (!e) { T.fita(); e = T.nova(); }
        const u = e.pts[e.pts.length - 1];
        if (!u) { T.fita(); e.pts = [{ ...q, k: 1 }]; return T.avisa(); }
        guia([u, q]);
        let n;
        try { n = await V.ruta([u, q], e.mode); }
        catch (err) {
            if (e.mode !== 'recta') err.accio = ['Uneix-los en línia recta', () => enCua(async () => afegeix(id, await V.ruta([u, q], 'recta')))];
            throw err;
        }
        afegeix(id, n);
    });
};
function afegeix(id, n) {
    const e = T.etapa(id);
    if (!e || n.length < 2) return;
    T.fita();
    /* Si només hi havia el primer punt, es posa on comença el camí. */
    e.pts = e.pts.length < 2 ? marca(n) : [...e.pts, ...marca(n).slice(1)];
    T.avisa();
}
/* Mou o insereix un ancoratge entre els veïns `a` i `b` (índexs), passant per q; q nul l'elimina. */
const refa = (id, a, b, q) => enCua(async () => {
    const e = T.etapa(id), p = e.pts;
    if (a == null && b == null) return;
    const via = [a != null ? p[a] : null, q, b != null ? p[b] : null].filter(Boolean);
    if (via.length < 2) { T.fita(); e.pts = a == null ? p.slice(b) : p.slice(0, a + 1); return T.avisa(); }
    guia(via);
    let n = marca(await V.ruta(via, e.mode));
    if (via.length === 3) { const k = G.proper(n, q); n[k] = { ...n[k], k: 1 }; }
    T.fita();
    const net = ({ g, ...r }) => r;
    n = n.map(net);
    if (a != null && p[a].g) n[0].g = 1;
    e.pts = [...(a != null ? p.slice(0, a) : []), ...n, ...(b != null ? p.slice(b + 1) : [])];
    T.avisa();
});
const veins = (p, i, propi) => {
    let a = propi ? i - 1 : i, b = i + 1;
    while (a >= 0 && !p[a].k) a--;
    while (b < p.length && !p[b].k) b++;
    return [a >= 0 ? a : null, b < p.length ? b : null];
};
M.treuAncora = (i) => { const e = T.etapa(), [a, b] = veins(e.pts, i, true); refa(e.id, a, b, null); };
/* Afegeix el camí fins a un punt o entre llocs (per a les ordres). */
/* Substitueix el camí de l'etapa per una altra proposta amb els mateixos extrems. */
M.canviaPer = (id, pts) => { const e = T.etapa(id); if (!e) return; T.fita(); e.pts = M.marca(pts); T.avisa(); };
/* Prou ancoratges perquè la ruta conservi la forma quan s'edita o es recalcula (imprescindible en les voltes). */
M.ancora = (pts, max = 12) => {
    if (pts.filter((p) => p.k).length > 3 || pts.length < 12) return pts;
    let tol = 40, k = G.simplifica(pts, tol); while (k.length > max && tol < 5e4) k = G.simplifica(pts, (tol *= 1.35));
    if (k.length < 5) { let d = 0; const c = pts.map((p, i) => (d += i ? G.dist(pts[i - 1], p) : 0)); k = [0.25, 0.5, 0.75].map((f) => G.cerca(c, d * f)); }
    const s = new Set(k); return marca(pts).map((p, i) => (s.has(i) ? { ...p, k: 1 } : p));
};
M.marca = (p) => M.ancora(marca(p));
M.uneix = (via, mode, nom) => new Promise((ok) => enCua(async () => {
    const n = marca(await V.ruta(via, mode));
    T.fita(); const e = T.nova({ nom, mode, pts: n }); T.avisa(); M.enquadra([e]); ok(e);
}));

function gestos() {
    const de = (ev) => ({ x: ev.lngLat.lng, y: ev.lngLat.lat });
    const toca = (pt, capes, m = 9) => llest ? mapa.queryRenderedFeatures([[pt.x - m, pt.y - m], [pt.x + m, pt.y + m]], { layers: capes }) : [];
    let arr = null, mogut = false;
    const baixa = (ev) => {
        if (goma) { ev.preventDefault(); goma = { a: de(ev) }; return; }
        if (!dibuixa || (ev.originalEvent.button ?? 0) !== 0 || ev.originalEvent.touches?.length > 1) return;
        const e = T.etapa(); if (!e || e.pts.length < 2) return;
        const an = toca(ev.point, ['ancores'])[0], li = !an && toca(ev.point, ['et-toc'], 2).find((f) => f.properties.id === e.id);
        if (!an && !li) return;
        ev.preventDefault();
        const i = an ? an.properties.i : G.proper(e.pts, de(ev));
        arr = { id: e.id, pts: e.pts, i, an: !!an, v: veins(e.pts, i, !!an), o: ev.point }; mogut = false;
        if (!an && e.pts[i].k) { arr.an = true; arr.v = veins(e.pts, i, true); }
    };
    const mou = (ev) => {
        if (goma) { if (goma.a) { goma.b = de(ev); const { a, b } = goma; guia([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }, a]); } return; }
        if (!arr) return;
        if (!mogut && Math.hypot(ev.point.x - arr.o.x, ev.point.y - arr.o.y) < 5) return;
        mogut = true;
        const [a, b] = arr.v, q = de(ev);
        arr.q = q;
        guia([a != null ? arr.pts[a] : null, q, b != null ? arr.pts[b] : null].filter(Boolean));
    };
    const puja = () => {
        if (goma?.a) { const { a, b } = goma; goma = null; guia(null); mapa.getCanvas().style.cursor = ''; if (b) { mogut = true; setTimeout(() => (mogut = false), 60); T.app.esborraZona(a, b); } return; }
        if (!arr) return;
        const r = arr; arr = null;
        if (mogut && T.etapa(r.id)?.pts === r.pts) { refa(r.id, r.v[0], r.v[1], r.q); setTimeout(() => (mogut = false), 60); }
        else guia(null);
    };
    mapa.on('mousedown', baixa); mapa.on('touchstart', baixa);
    mapa.on('mousemove', mou); mapa.on('touchmove', mou);
    mapa.on('mouseup', puja); mapa.on('touchend', puja);

    mapa.on('click', (ev) => {
        if (mogut) return (mogut = false);
        T.app.tancaMenu();
        if (espera) { const f = espera; espera = null; mapa.getCanvas().style.cursor = ''; return f(de(ev)); }
        const ap = toca(ev.point, ['aprop'])[0];
        if (ap) return fitxa(aprop[ap.properties.i]);
        if (dibuixa) {
            const an = toca(ev.point, ['ancores'])[0];
            if (an) return T.app.menu(ev.originalEvent, [['Treu aquest punt', () => M.treuAncora(an.properties.i)], ['Divideix aquí', () => T.app.divideix(an.properties.i)]]);
            return M.allarga(de(ev));
        }
        const l = toca(ev.point, ['et-toc'], 1)[0];
        if (!l) { const hs = S.histo && toca(ev.point, ['hist'], 4)[0]; if (hs) return histIds ? T.vistes.triaRuta(hs.properties.id) : T.app.obreRuta(hs.properties.id); T.cinta.fixa(null); return T.visor || M.apartada || T.grava.estat ? null : T.app.fitxaLloc(de(ev)); }
        const e = T.etapa(l.properties.id);
        if (S.activa !== e.id) { S.activa = e.id; T.avisa(); }
        T.cinta.fixa(G.proper(e.pts, de(ev)));
    });
    const context = (ev) => {
        if (T.visor) return;
        const q = de(ev), e = T.etapa();
        T.app.menu(ev.originalEvent, [
            ...(e?.pts.length ? [['Vine fins aquí', () => M.allarga(q)]] : []),
            ['Fes una volta des d’aquí', () => T.app.volta(q)],
            ['Fins aquí des d’on soc', () => T.app.finsA(q)],
            ['Comença una etapa aquí', () => { T.fita(); T.nova({ pts: [{ ...q, k: 1 }] }); M.dibuixa(true); T.avisa(); }],
            ...(e ? [['Posa-hi un punt d’interès', () => T.app.nouPunt(q)]] : []),
            ['Copia les coordenades', () => T.app.copia(`${q.y.toFixed(5)}, ${q.x.toFixed(5)}`, 'Coordenades copiades.')],
        ]);
    };
    mapa.on('contextmenu', context);
    let premut;
    mapa.on('touchstart', (ev) => { clearTimeout(premut); if (ev.originalEvent.touches.length === 1) premut = setTimeout(() => { if (!arr) { mogut = true; context(ev); setTimeout(() => (mogut = false), 700); } }, 600); });
    for (const n of ['touchmove', 'touchend', 'touchcancel', 'movestart']) mapa.on(n, () => clearTimeout(premut));
    mapa.on('mousemove', (ev) => {
        if (arr || goma || !llest) return;
        const e = T.etapa(), l = e && toca(ev.point, ['et-toc'], 1).some((f) => f.properties.id === e.id);
        mapa.getCanvas().style.cursor = l || toca(ev.point, ['aprop', 'ancores']).length ? 'pointer' : '';
        if (l) T.cinta.passa(G.proper(e.pts, de(ev))); else T.cinta.passa(null);
    });
}
function fitxa(p) {
    const el = document.createElement('div'), b = document.createElement('b'), bt = document.createElement('button');
    b.textContent = p.nom; bt.className = 'af'; bt.textContent = 'Afegeix-lo a l’etapa';
    el.append(b, V.menes[p.mena].un + (p.km != null ? ` · km ${T.num(p.km, 1)}` : ''), document.createElement('br'), bt);
    bt.onclick = () => { popup.remove(); T.fita(); const e = T.etapa(); e.wps = [...e.wps, { id: T.id(), x: p.x, y: p.y, nom: p.nom }]; T.avisa(); };
    popup?.remove();
    popup = new maplibregl.Popup({ offset: 12, padding: { top: 78, bottom: 10, left: 10, right: 70 } }).setLngLat([p.x, p.y]).setDOMContent(el).addTo(mapa);
}
})();
