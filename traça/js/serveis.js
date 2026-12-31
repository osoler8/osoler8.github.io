/* Traça · serveis externs. Tots són públics i gratuïts; si el web té molt trànsit, canvieu aquí les adreces. */
(() => {
const V = (T.serveis = {
    rutes: 'https://brouter.de/brouter',
    altitud: 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',
    punts: 'https://overpass-api.de/api/interpreter',
    temps: 'https://api.open-meteo.com/v1/forecast',
    llocs: 'https://nominatim.openstreetmap.org/search',
});
const G = T.geo;
const icgc = (c) => `https://geoserveis.icgc.cat/servei/catalunya/mapa-base/wmts/${c}/MON3857NW/{z}/{x}/{y}.png`;
const ign = (s, c) => `https://www.ign.es/wmts/${s}?layer=${c}&style=default&tilematrixset=GoogleMapsCompatible&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg&TileMatrix={z}&TileCol={x}&TileRow={y}`;
const raster = (url, maxzoom, attribution) => ({
    version: 8,
    sources: { base: { type: 'raster', tiles: [url], tileSize: 256, maxzoom, attribution } },
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    layers: [{ id: 'base', type: 'raster', source: 'base' }],
});
V.mapes = {
    clar: { nom: 'Clar', estil: 'https://tiles.openfreemap.org/styles/liberty' },
    topo: { nom: 'Topogràfic ICGC', nota: 'Catalunya', estil: raster(icgc('topografic'), 20, '© <a href="https://www.icgc.cat">ICGC</a>') },
    orto: { nom: 'Ortofoto ICGC', nota: 'Catalunya', estil: raster(icgc('orto'), 20, '© <a href="https://www.icgc.cat">ICGC</a>') },
    mon: { nom: 'Topogràfic mundial', estil: raster('https://tile.opentopomap.org/{z}/{x}/{y}.png', 17, '© <a href="https://opentopomap.org">OpenTopoMap</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>') },
    igntopo: { nom: 'Topogràfic IGN', nota: 'Espanya', estil: raster(ign('mapa-raster', 'MTN'), 17, '© <a href="https://www.ign.es">IGN</a>') },
    ignorto: { nom: 'Ortofoto PNOA', nota: 'Espanya', estil: raster(ign('pnoa-ma', 'OI.OrthoimageCoverage'), 19, '© <a href="https://www.ign.es">IGN</a>') },
    ciclosm: { nom: 'Ciclista', nota: 'món', estil: raster('https://a.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png', 18, '<a href="https://www.cyclosm.org">CyclOSM</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>') },
};
const wmt = (k) => ({ tiles: [`https://tile.waymarkedtrails.org/${k}/{z}/{x}/{y}.png`], maxzoom: 17, attribution: '© <a href="https://waymarkedtrails.org">Waymarked Trails</a>' });
V.capes = { peu: { nom: 'Senders senyalitzats', font: wmt('hiking') }, bici: { nom: 'Rutes ciclistes', font: wmt('cycling') }, btt: { nom: 'Rutes de BTT', font: wmt('mtb') }, ombra: { nom: 'Ombres del relleu' } };
V.raster = raster;
/* Capes afegides per l'usuari: adreça amb {z}/{x}/{y}, o un servei WMS. */
V.propies = () => {
    for (const t of [V.mapes, V.capes]) for (const k in t) if (t[k].propia) delete t[k];
    for (const p of T.estat.propies) {
        let u = p.url;
        if (!/\{z\}|\{bbox/.test(u)) { const q = new URL(u), f = q.searchParams.get('layers') || q.searchParams.get('LAYERS') || ''; u = `${q.origin}${q.pathname}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${encodeURIComponent(f)}&STYLES=&SRS=EPSG:3857&FORMAT=image/png&TRANSPARENT=true&WIDTH=256&HEIGHT=256&BBOX={bbox-epsg-3857}`; }
        if (p.sobre) V.capes[p.id] = { nom: p.nom, propia: 1, font: { tiles: [u], maxzoom: 19 } }; else V.mapes[p.id] = { nom: p.nom, propia: 1, estil: raster(u, 19, '') };
    }
};

/* Torna els punts del camí que passa per `via`. */
const demana = async (q, perfil, alt = 0) => {
    let res;
    try { res = await fetch(`${V.rutes}?${q}&profile=${perfil}&alternativeidx=${alt}&format=geojson`); }
    catch { throw new Error('No s’ha pogut connectar amb el servei de rutes.'); }
    const txt = await res.text();
    if (!res.ok || txt[0] !== '{') {
        if (/not mapped/.test(txt)) throw new Error('No hi ha cap camí a prop d’aquest punt.');
        if (/no track|island/.test(txt)) throw new Error('No hi ha cap camí que uneixi aquests punts.');
        throw new Error('El servei de rutes no ha pogut calcular el camí.');
    }
    const f = JSON.parse(txt).features[0], ms = f.properties?.messages || [], cap = ms[0] || [], iX = cap.indexOf('Longitude'), iY = cap.indexOf('Latitude'), iT = cap.indexOf('WayTags');
    /* Cada missatge descriu el tram que acaba a la seva posició. */
    let k = 1;
    const etq = ms.map((m, i) => (i && iT >= 0 ? Object.fromEntries(m[iT].split(' ').map((s) => s.split('='))) : {}));
    return f.geometry.coordinates.map((c) => {
        const t = etq[Math.min(k, ms.length - 1)] || {}, p = { x: c[0], y: c[1] };
        if (c[2] != null) p.e = c[2];
        if (t.surface) p.s = t.surface; if (t.highway) p.v = t.highway; if (t.sac_scale) p.q = t.sac_scale;
        if (k < ms.length && Math.round(c[0] * 1e6) === +ms[k][iX] && Math.round(c[1] * 1e6) === +ms[k][iY]) k++;
        return p;
    });
};
const llista = (via) => 'lonlats=' + via.map((p) => `${p.x.toFixed(6)},${p.y.toFixed(6)}`).join('|');
V.ruta = async (via, mode, alt = 0) => {
    const A = G.activitats[mode];
    if (!A.perfil) {
        const r = [];
        for (let i = 0; i < via.length - 1; i++) {
            const n = Math.min(400, Math.max(1, Math.round(G.dist(via[i], via[i + 1]) / 40)));
            for (let k = 0; k < n; k++) r.push({ x: via[i].x + ((via[i + 1].x - via[i].x) * k) / n, y: via[i].y + ((via[i + 1].y - via[i].y) * k) / n });
        }
        const u = via[via.length - 1];
        r.push({ x: u.x, y: u.y });
        return V.alcades(r).catch(() => r);
    }
    return demana(llista(via), A.perfil, alt);
};
/* Volta que surt i torna al mateix punt, d'uns `km` quilòmetres cap a un rumb. */
V.volta = async (p, km, rumb, mode) => {
    const perfil = G.activitats[mode].perfil || 'hiking-mountain';
    let r = (km * 1000) / 5.8, millor = null;
    for (let k = 0; k < 4; k++) {
        const pts = await demana(`${llista([p])}&engineMode=4&roundTripDistance=${Math.round(r)}&direction=${Math.round(rumb)}`, perfil);
        let d = 0; for (let i = 1; i < pts.length; i++) d += G.dist(pts[i - 1], pts[i]) / 1000;
        if (!millor || Math.abs(d - km) < Math.abs(millor.d - km)) millor = { d, pts };
        if (!d || Math.abs(d - km) / km < 0.12) break;
        r = Math.max(80, r * Math.max(0.35, Math.min(2.5, km / d)));
    }
    return millor.pts;
};

/* Omple l'altitud de cada punt a partir del model del terreny. */
const Z = 12, tes = new Map();
const tessela = (x, y) => {
    const k = x + '/' + y;
    if (!tes.has(k)) tes.set(k, (async () => {
        const r = await fetch(V.altitud.replace('{z}', Z).replace('{x}', x).replace('{y}', y));
        if (!r.ok) throw new Error('altitud');
        const b = await createImageBitmap(await r.blob()), c = document.createElement('canvas');
        c.width = b.width; c.height = b.height;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(b, 0, 0);
        return g.getImageData(0, 0, b.width, b.height);
    })().catch((e) => { tes.delete(k); throw e; }));
    return tes.get(k);
};
V.alcades = (pts) => Promise.all(pts.map(async (p) => {
    const n = 2 ** Z, X = ((p.x + 180) / 360) * n, s = Math.sin((p.y * Math.PI) / 180), Y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
    const im = await tessela(Math.floor(X), Math.floor(Y)), w = im.width;
    const fx = Math.max(0, Math.min(w - 1.001, (X % 1) * w - 0.5)), fy = Math.max(0, Math.min(w - 1.001, (Y % 1) * w - 0.5)), x0 = Math.floor(fx), y0 = Math.floor(fy);
    const v = (a, b) => { const i = (b * w + a) * 4; return im.data[i] * 256 + im.data[i + 1] + im.data[i + 2] / 256 - 32768; };
    const u = fx - x0, z = fy - y0;
    return { ...p, e: Math.round((v(x0, y0) * (1 - u) * (1 - z) + v(x0 + 1, y0) * u * (1 - z) + v(x0, y0 + 1) * (1 - u) * z + v(x0 + 1, y0 + 1) * u * z) * 10) / 10 };
}));

V.lloc = async (text, centre) => {
    const c = centre, vb = c ? `&viewbox=${c.x - 1.5},${c.y + 1.2},${c.x + 1.5},${c.y - 1.2}` : '';
    let r;
    try { r = await fetch(`${V.llocs}?format=jsonv2&limit=5&accept-language=ca&q=${encodeURIComponent(text)}${vb}`); if (!r.ok) throw 0; }
    catch { throw new Error('No s’ha pogut consultar el cercador de llocs.'); }
    return (await r.json()).map((o) => ({ x: +o.lon, y: +o.lat, nom: o.name || o.display_name.split(',')[0], tot: o.display_name, caixa: o.boundingbox?.map(Number) }));
};

V.menes = {
    aigua: { nom: 'Fonts i aigua', un: 'Font', q: ['[amenity=drinking_water]', '[natural=spring][drinking_water!=no]'], radi: 250 },
    refugi: { nom: 'Refugis i aixoplucs', un: 'Refugi', q: ['[tourism~"^(alpine_hut|wilderness_hut)$"]', '[amenity=shelter][shelter_type!=public_transport]'], radi: 600 },
    menjar: { nom: 'Bars, forns i botigues', un: 'Lloc per menjar', q: ['[amenity~"^(restaurant|cafe|bar)$"]', '[shop~"^(bakery|supermarket|convenience)$"]'], radi: 350 },
};
V.aprop = async (pts, mena) => {
    let tol = 30, k = G.simplifica(pts, tol);
    while (k.length > 70) k = G.simplifica(pts, (tol *= 1.7));
    const m = V.menes[mena], l = k.map((i) => pts[i].y.toFixed(5) + ',' + pts[i].x.toFixed(5)).join(',');
    let r;
    try {
        r = await fetch(V.punts, { method: 'POST', body: new URLSearchParams({ data: `[out:json][timeout:25];(${m.q.map((q) => `nwr${q}(around:${m.radi},${l});`).join('')});out center 150;` }) });
        if (!r.ok) throw 0;
    } catch { throw new Error('El servei de punts d’interès no respon. Torneu-ho a provar d’aquí a una estona.'); }
    return (await r.json()).elements.map((o) => ({ x: o.lon ?? o.center?.lon, y: o.lat ?? o.center?.lat, nom: o.tags?.['name:ca'] || o.tags?.name || m.un, mena })).filter((p) => p.x != null);
};
})();
