/* Traça · mapa: dibuix de les etapes, ancoratges i gestos sobre el camí. */
(() => {
const G = T.geo, S = T.estat, V = T.serveis, M = (T.mapa = {});
let mapa, llest = false, dibuixa = false, tria = null, aprop = [], propostes = [], propAct = 0, goma = null, aqui, wps = [], popup;
const FC = (f) => ({ type: 'FeatureCollection', features: f });
const linia = (c, p = {}) => ({ type: 'Feature', properties: p, geometry: { type: 'MultiLineString', coordinates: c } });
const punt = (q, p = {}) => ({ type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: [q.x, q.y] } });
const trams = (pts) => { const r = []; let t = []; for (const p of pts) { if (p.g) { r.push(t); t = []; } t.push([p.x, p.y]); } r.push(t); return r.filter((x) => x.length > 1); };

M.inicia = () => {
    let v = { center: [1.75, 41.7], zoom: 7.6 };
    try { v = JSON.parse(localStorage.getItem('traca.vista')) || v; } catch {}
    mapa = M.gl = new maplibregl.Map({ container: 'mapa', style: V.mapes[S.mapa].estil, ...v, attributionControl: { compact: true }, maxPitch: 75, locale: { 'AttributionControl.ToggleAttribution': 'Fonts del mapa', 'Popup.Close': 'Tanca' } });
    mapa.addControl(new maplibregl.ScaleControl(), 'bottom-right');
    mapa.on('style.load', posa);
    mapa.on('error', (e) => console.warn('mapa:', e.error?.message));
    mapa.on('moveend', () => { const c = mapa.getCenter(); try { localStorage.setItem('traca.vista', JSON.stringify({ center: [c.lng, c.lat], zoom: mapa.getZoom() })); } catch {} });
    aqui = new maplibregl.Marker({ element: Object.assign(document.createElement('div'), { className: 'aqui' }) });
    gestos();
};

function posa() {
    /* Noms de lloc en català quan n'hi ha. */
    for (const l of mapa.getStyle().layers) {
        if (l.type === 'symbol' && /"name/.test(JSON.stringify(l.layout?.['text-field'] ?? ''))) mapa.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:ca'], ['get', 'name']]);
    }
    M.capes();
    const f = (id, tolerance = 0.375) => mapa.addSource(id, { type: 'geojson', data: FC([]), tolerance });
    f('etapes'); f('tria'); f('guia'); f('ancores', 0); f('aprop', 0); f('lent', 0); f('kms'); f('prop'); f('fet');
    mapa.addSource('relleu', { type: 'raster-dem', tiles: [V.altitud], tileSize: 512, maxzoom: 12, encoding: 'terrarium', attribution: '© <a href="https://mapterhorn.com/attribution">Mapterhorn</a>' });
    const ju = { 'line-join': 'round', 'line-cap': 'round' }, act = ['get', 'act'];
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
    mapa.addLayer({ id: 'aprop', type: 'circle', source: 'aprop', paint: { 'circle-radius': 8, 'circle-color': ['match', ['get', 'mena'], 'aigua', '#1769e0', 'refugi', '#8d5a2b', '#e8590c'], 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' } });
    mapa.addLayer({ id: 'ancores', type: 'circle', source: 'ancores', paint: { 'circle-radius': 6.5, 'circle-color': '#fff', 'circle-stroke-width': 3, 'circle-stroke-color': '#20241f' } });
    llest = true;
    if (M.es3d) mapa.setTerrain({ source: 'relleu', exaggeration: 1.2 });
    M.pinta();
}

M.pinta = () => {
    pintaWps();
    if (!llest) return;
    const vis = S.et.filter((e) => e.vis && e.pts.length > 1).sort((a, b) => (a.id === S.activa) - (b.id === S.activa));
    mapa.getSource('etapes').setData(FC(vis.map((e) => linia(trams(e.pts), { id: e.id, color: T.colors[e.color], act: e.id === S.activa }))));
    const a = T.etapa();
    const c = a?.pts.length > 1 && a.vis ? T.calc(a) : null, l = c && S.lentMapa && T.lents.de(a), rg = [];
    if (l) for (let i = 1; i < a.pts.length; i++) { const p = a.pts[i - 1], q = a.pts[i], k = l.color(a, c, i), u = rg.at(-1); if (q.g) continue; if (u && u.k === k && u.i === i - 1) { u.c.push([q.x, q.y]); u.i = i; } else rg.push({ k, i, c: [[p.x, p.y], [q.x, q.y]] }); }
    mapa.getSource('lent').setData(FC(rg.map((r) => linia([r.c], { color: r.k }))));
    const ks = [];
    if (c && S.kms) { const u = [1, 2, 5, 10, 20, 50].find((q) => c.km / q < 40) || 100; for (let k = u; k < c.km; k += u) ks.push(punt(a.pts[G.cerca(c.d, k * 1000)], { km: String(k) })); }
    mapa.getSource('kms').setData(FC(ks));
    mapa.getSource('prop').setData(FC(propostes.map((p, i) => linia(trams(p.pts), { color: T.colors[(i + 3) % 6], act: i === propAct }))));
    mapa.getSource('fet').setData(FC(M.fet?.length > 1 ? [linia(trams(M.fet))] : []));
    mapa.getSource('ancores').setData(FC(dibuixa && a ? a.pts.flatMap((p, i) => (p.k ? [punt(p, { i })] : [])) : []));
    mapa.getSource('tria').setData(FC(tria && a ? [linia(trams(a.pts.slice(tria[0], tria[1] + 1)))] : []));
    mapa.getSource('aprop').setData(FC(aprop.map((p, i) => punt(p, { i, mena: p.mena }))));
};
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
    for (const e of S.et) if (e.vis) for (const w of e.wps) {
        const el = document.createElement('div'); el.className = 'wp'; el.style.setProperty('--c', T.colors[e.color]);
        const b = document.createElement('b'); b.textContent = w.nom; el.append(b, document.createElement('i'));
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
    const mob = innerWidth < 801;
    mapa.fitBounds(b, { padding: net ? 40 : mob ? { top: 120, bottom: 40, left: 40, right: 64 } : { top: 125, bottom: 50, left: 320, right: 90 }, maxZoom: 15.5, duration: net ? 0 : 700 });
};
M.vola = (l) => { if (l.caixa) { const [s, n, w, e] = l.caixa; mapa.fitBounds([[w, s], [e, n]], { maxZoom: 15, padding: 80 }); } else mapa.flyTo({ center: [l.x, l.y], zoom: 14 }); };
M.centre = () => { const c = mapa.getCenter(); return { x: c.lng, y: c.lat }; };
M.base = (k) => { S.mapa = k; llest = false; mapa.setStyle(V.mapes[k].estil, { diff: false }); T.avisa('mapa'); };
M.tres = () => { M.es3d = !M.es3d; if (llest) mapa.setTerrain(M.es3d ? { source: 'relleu', exaggeration: 1.2 } : null); mapa.easeTo({ pitch: M.es3d ? 62 : 0, bearing: M.es3d ? mapa.getBearing() : 0, duration: 900 }); return M.es3d; };
M.dibuixant = () => dibuixa;
M.dibuixa = (si) => {
    dibuixa = si;
    document.getElementById('mapa').classList.toggle('dibuixant', si);
    const e = T.etapa();
    /* Una ruta importada no té ancoratges: se'n posen als punts que en defineixen la forma. */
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
M.canviaPer = (id, pts) => { const e = T.etapa(id); if (!e) return; T.fita(); e.pts = marca(pts); T.avisa(); };
M.marca = marca;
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
        const ap = toca(ev.point, ['aprop'])[0];
        if (ap) return fitxa(aprop[ap.properties.i]);
        if (dibuixa) {
            const an = toca(ev.point, ['ancores'])[0];
            if (an) return T.app.menu(ev.originalEvent, [['Treu aquest punt', () => M.treuAncora(an.properties.i)], ['Divideix aquí', () => T.app.divideix(an.properties.i)]]);
            return M.allarga(de(ev));
        }
        const l = toca(ev.point, ['et-toc'], 1)[0];
        if (!l) return T.cinta.fixa(null);
        const e = T.etapa(l.properties.id);
        if (S.activa !== e.id) { S.activa = e.id; T.avisa(); }
        T.cinta.fixa(G.proper(e.pts, de(ev)));
    });
    const context = (ev) => {
        if (T.visor) return;
        const q = de(ev), e = T.etapa();
        T.app.menu(ev.originalEvent, [
            ...(e?.pts.length ? [['Vine fins aquí', () => M.allarga(q)]] : []),
            ['Inventa’m una volta des d’aquí', () => T.app.volta(q)],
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
    popup = new maplibregl.Popup({ offset: 12 }).setLngLat([p.x, p.y]).setDOMContent(el).addTo(mapa);
}
})();
