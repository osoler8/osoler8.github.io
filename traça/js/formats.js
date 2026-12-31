/* Traça · formats: llegeix GPX, TCX, KML, KMZ, GeoJSON i FIT; escriu GPX, TCX, KML, GeoJSON i CSV.
   Camps de sensors d'un punt: h pulsacions, c cadència, w potència, m temperatura. */
(() => {
const F = (T.formats = {}), G = T.geo;
const xml = (t) => { const d = new DOMParser().parseFromString(t, 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw new Error('xml'); return d; };
const tots = (el, n) => [...el.getElementsByTagNameNS('*', n)];
const fill = (el, n) => [...el.children].find((c) => c.localName === n)?.textContent.trim();
const bo = (p) => isFinite(p.x) && isFinite(p.y) && Math.abs(p.y) <= 90 && Math.abs(p.x) <= 180;
const neteja = (p) => { for (const k in p) if (p[k] == null || Number.isNaN(p[k])) delete p[k]; return p; };
const cus = (trams) => { const r = []; for (const t of trams) t.map(neteja).filter(bo).forEach((p, i) => { if (!i && r.length) p.g = 1; r.push(p); }); return r; };
const n = (s) => (s == null || s === '' ? undefined : parseFloat(s));

function gpx(doc, base) {
    const pt = (el) => {
        const ex = [...el.children].find((c) => c.localName === 'extensions'), q = (k) => ex && tots(ex, k)[0]?.textContent;
        return { x: n(el.getAttribute('lon')), y: n(el.getAttribute('lat')), e: n(fill(el, 'ele')), t: Date.parse(fill(el, 'time') || ''), h: n(q('hr')), c: n(q('cad')), w: n(q('power') ?? q('PowerInWatts')), m: n(q('atemp')) };
    };
    const et = [], posa = (el, trams) => { const pts = cus(trams); if (pts.length > 1) et.push({ nom: fill(el, 'name') || base, pts }); };
    tots(doc, 'trk').forEach((el) => posa(el, tots(el, 'trkseg').map((s) => tots(s, 'trkpt').map(pt))));
    tots(doc, 'rte').forEach((el) => posa(el, [tots(el, 'rtept').map(pt)]));
    return { et, wps: tots(doc, 'wpt').map((el) => neteja({ x: n(el.getAttribute('lon')), y: n(el.getAttribute('lat')), e: n(fill(el, 'ele')), nom: fill(el, 'name') || 'Punt' })).filter(bo) };
}
function tcx(doc, base) {
    const pt = (el) => { const q = (k) => tots(el, k)[0]; return { x: n(q('LongitudeDegrees')?.textContent), y: n(q('LatitudeDegrees')?.textContent), e: n(q('AltitudeMeters')?.textContent), t: Date.parse(q('Time')?.textContent || ''), h: n(q('HeartRateBpm')?.textContent), c: n(q('Cadence')?.textContent ?? q('RunCadence')?.textContent), w: n(q('Watts')?.textContent) }; };
    const et = [...tots(doc, 'Activity'), ...tots(doc, 'Course')].map((a) => ({ nom: fill(a, 'Name') || base, pts: cus([tots(a, 'Trackpoint').map(pt)]) })).filter((e) => e.pts.length > 1);
    return { et, wps: tots(doc, 'CoursePoint').map((c) => ({ x: n(tots(c, 'LongitudeDegrees')[0]?.textContent), y: n(tots(c, 'LatitudeDegrees')[0]?.textContent), nom: fill(c, 'Name') || 'Punt' })).filter(bo) };
}
function kml(doc, base) {
    const co = (s) => s.trim().split(/\s+/).map((c) => { const [x, y, e] = c.split(',').map(Number); return { x, y, ...(e ? { e } : {}) }; });
    const et = [], wps = [];
    for (const pm of tots(doc, 'Placemark')) {
        const nom = fill(pm, 'name') || base, l = tots(pm, 'LineString').map((s) => co(tots(s, 'coordinates')[0]?.textContent || ''));
        const tr = tots(pm, 'Track').map((t) => { const w = tots(t, 'when').map((q) => Date.parse(q.textContent)); return tots(t, 'coord').map((q, i) => { const [x, y, e] = q.textContent.trim().split(/\s+/).map(Number); return { x, y, e, t: w[i] }; }); });
        const pts = cus([...l, ...tr]);
        if (pts.length > 1) et.push({ nom, pts });
        else { const p = tots(pm, 'Point')[0]; if (p) wps.push({ ...co(tots(p, 'coordinates')[0]?.textContent || '')[0], nom }); }
    }
    return { et, wps: wps.filter(bo) };
}
function geojson(o, base) {
    const et = [], wps = [], c = (l) => l.map(([x, y, e]) => ({ x, y, e }));
    for (const f of o.features || [o.type === 'Feature' ? o : { geometry: o, properties: {} }]) {
        const g = f.geometry, nom = String(f.properties?.name || f.properties?.nom || base);
        if (g?.type === 'Point') wps.push(neteja({ x: g.coordinates[0], y: g.coordinates[1], nom }));
        const l = g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : null;
        if (l) { const pts = cus(l.map(c)); if (pts.length > 1) et.push({ nom, pts }); }
    }
    return { et, wps };
}
/* FIT: el format binari de rellotges i ciclocomputadors. */
function fit(buf, base) {
    const v = new DataView(buf), ini = v.getUint8(0);
    if (String.fromCharCode(...new Uint8Array(buf, 8, 4)) !== '.FIT') throw new Error('fit');
    const fi = Math.min(buf.byteLength, ini + v.getUint32(4, true)), def = {}, pts = [], wps = [];
    let p = ini, ts = 0, nom;
    const llegeix = (o, mida, tipus, le) => {
        const b = tipus & 31;
        if (b === 7) return new TextDecoder().decode(new Uint8Array(buf, o, mida)).split('\0')[0];
        const u = { 0: [1, 'Uint8', 255], 1: [1, 'Int8', 127], 2: [1, 'Uint8', 255], 3: [2, 'Int16', 32767], 4: [2, 'Uint16', 65535], 5: [4, 'Int32', 2147483647], 6: [4, 'Uint32', 4294967295], 10: [1, 'Uint8', 0], 11: [2, 'Uint16', 0], 12: [4, 'Uint32', 0] }[b];
        if (!u || mida < u[0]) return;
        const x = v['get' + u[1]](o, le);
        return x === u[2] ? undefined : x;
    };
    const SC = 180 / 2 ** 31;
    while (p < fi) {
        const cap = v.getUint8(p++);
        let loc = cap & 15, comp = null;
        if (cap & 128) { loc = (cap >> 5) & 3; comp = cap & 31; }
        else if (cap & 64) {
            const le = v.getUint8(p + 1) === 0, glo = v.getUint16(p + 2, le), k = v.getUint8(p + 4); p += 5;
            const camps = []; let dev = 0;
            for (let i = 0; i < k; i++, p += 3) camps.push([v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2)]);
            if (cap & 32) { const d = v.getUint8(p++); for (let i = 0; i < d; i++, p += 3) dev += v.getUint8(p + 1); }
            def[loc] = { le, glo, camps, dev }; continue;
        }
        const d = def[loc]; if (!d) throw new Error('fit');
        const r = {};
        for (const [id, mida, tipus] of d.camps) { r[id] = llegeix(p, mida, tipus, d.le); p += mida; }
        p += d.dev;
        if (comp != null) { ts += (comp - (ts & 31) + 32) & 31; r[253] = ts; } else if (r[253] != null) ts = r[253];
        if (d.glo === 20 && r[0] != null && r[1] != null) { const a = r[78] ?? r[2]; pts.push({ x: r[1] * SC, y: r[0] * SC, e: a != null ? a / 5 - 500 : undefined, t: (ts + 631065600) * 1000, h: r[3], c: r[4], w: r[7], m: r[13] }); }
        if (d.glo === 32 && r[2] != null) wps.push({ x: r[3] * SC, y: r[2] * SC, nom: r[6] || 'Punt' });
        if (d.glo === 31 && r[5]) nom = r[5];
    }
    const q = cus([pts]);
    return { et: q.length > 1 ? [{ nom: nom || base, pts: q }] : [], wps: wps.filter(bo) };
}
/* KMZ: un ZIP amb un KML a dins. */
async function kmz(buf) {
    const v = new DataView(buf); let o = buf.byteLength - 22;
    while (o >= 0 && v.getUint32(o, true) !== 0x06054b50) o--;
    if (o < 0) throw new Error('kmz');
    let c = v.getUint32(o + 16, true);
    for (let i = v.getUint16(o + 10, true); i > 0; i--) {
        const nl = v.getUint16(c + 28, true), nom = new TextDecoder().decode(new Uint8Array(buf, c + 46, nl));
        if (/\.kml$/i.test(nom)) {
            const l = v.getUint32(c + 42, true), ini = l + 30 + v.getUint16(l + 26, true) + v.getUint16(l + 28, true), dades = new Uint8Array(buf, ini, v.getUint32(c + 20, true));
            return v.getUint16(c + 10, true) ? new Response(new Blob([dades]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(dades);
        }
        c += 46 + nl + v.getUint16(c + 30, true) + v.getUint16(c + 32, true);
    }
    throw new Error('kmz');
}
F.llegeix = async (f) => {
    const [, base, ext] = f.name.match(/^(.*?)(?:\.([^.]+))?$/), x = (ext || '').toLowerCase();
    let r;
    if (x === 'fit') r = fit(await f.arrayBuffer(), base);
    else if (x === 'kmz') r = kml(xml(await kmz(await f.arrayBuffer())), base);
    else {
        const t = (await f.text()).replace(/^\uFEFF/, '').trim();
        if (t[0] === '{') r = geojson(JSON.parse(t), base);
        else { const d = xml(t), a = d.documentElement.localName; r = a === 'gpx' ? gpx(d, base) : a === 'TrainingCenterDatabase' ? tcx(d, base) : kml(d, base); }
    }
    return r;
};
F.accepta = '.gpx,.fit,.tcx,.kml,.kmz,.geojson,.json';

/* ---- Escriptura. `hores` és una llista d'hores per etapa, o null per deixar les que ja hi ha. ---- */
const esc = (s) => String(s).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const f6 = (v) => +v.toFixed(6), iso = (t) => new Date(t).toISOString(), CAP = '<?xml version="1.0" encoding="UTF-8"?>\n';
F.mes = {
    gpx: ['GPX', 'application/gpx+xml', (l, H) => {
        const pt = (g, p, t, ex) => `<${g} lat="${f6(p.y)}" lon="${f6(p.x)}">${p.e != null ? `<ele>${+p.e.toFixed(1)}</ele>` : ''}${t != null ? `<time>${iso(t)}</time>` : ''}${ex || ''}</${g}>\n`;
        const sens = (p) => { const s = (p.m != null ? `<gpxtpx:atemp>${p.m}</gpxtpx:atemp>` : '') + (p.h != null ? `<gpxtpx:hr>${p.h}</gpxtpx:hr>` : '') + (p.c != null ? `<gpxtpx:cad>${p.c}</gpxtpx:cad>` : ''); return s || p.w != null ? `<extensions>${p.w != null ? `<power>${p.w}</power>` : ''}${s ? `<gpxtpx:TrackPointExtension>${s}</gpxtpx:TrackPointExtension>` : ''}</extensions>` : ''; };
        return CAP + '<gpx version="1.1" creator="Traça" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">\n' + l.flatMap((e) => e.wps).map((w) => pt('wpt', w, null, `<name>${esc(w.nom)}</name>`)).join('') + l.map((e, i) => `<trk><name>${esc(e.nom)}</name><trkseg>\n${e.pts.map((p, j) => (p.g ? '</trkseg><trkseg>\n' : '') + pt('trkpt', p, H ? H[i][j] : p.t, sens(p))).join('')}</trkseg></trk>\n`).join('') + '</gpx>\n';
    }],
    tcx: ['TCX (dispositius Garmin)', 'application/vnd.garmin.tcx+xml', (l, H) => CAP + '<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Courses>\n' + l.map((e, i) => {
        const c = T.calc(e), t0 = T.sortida(e), h = (j) => (H ? H[i][j] : e.pts[j].t ?? t0 + c.t[j] * 1000), pos = (p) => `<Position><LatitudeDegrees>${f6(p.y)}</LatitudeDegrees><LongitudeDegrees>${f6(p.x)}</LongitudeDegrees></Position>`, u = e.pts.length - 1;
        return `<Course><Name>${esc(e.nom.slice(0, 15))}</Name><Lap><TotalTimeSeconds>${Math.round(c.temps)}</TotalTimeSeconds><DistanceMeters>${Math.round(c.km * 1000)}</DistanceMeters>${pos(e.pts[0]).replace(/Position/g, 'BeginPosition')}${pos(e.pts[u]).replace(/Position/g, 'EndPosition')}<Intensity>Active</Intensity></Lap><Track>\n${e.pts.map((p, j) => `<Trackpoint><Time>${iso(h(j))}</Time>${pos(p)}${p.e != null ? `<AltitudeMeters>${+p.e.toFixed(1)}</AltitudeMeters>` : ''}<DistanceMeters>${c.d[j].toFixed(1)}</DistanceMeters></Trackpoint>`).join('\n')}\n</Track>${e.wps.map((w) => { const j = G.proper(e.pts, w); return `<CoursePoint><Name>${esc(w.nom.slice(0, 10))}</Name><Time>${iso(h(j))}</Time>${pos(e.pts[j])}<PointType>Generic</PointType></CoursePoint>`; }).join('')}</Course>`;
    }).join('\n') + '\n</Courses></TrainingCenterDatabase>\n'],
    kml: ['KML (Google Earth)', 'application/vnd.google-earth.kml+xml', (l) => CAP + '<kml xmlns="http://www.opengis.net/kml/2.2"><Document>\n' + l.map((e) => {
        const k = T.colors[e.color], abgr = 'ff' + k.slice(5) + k.slice(3, 5) + k.slice(1, 3), tr = [[]];
        e.pts.forEach((p) => { if (p.g) tr.push([]); tr.at(-1).push([f6(p.x), f6(p.y), +(p.e ?? 0).toFixed(1)].join(',')); });
        return `<Placemark><name>${esc(e.nom)}</name><Style><LineStyle><color>${abgr}</color><width>5</width></LineStyle></Style><MultiGeometry>${tr.map((t) => `<LineString><tessellate>1</tessellate><coordinates>${t.join(' ')}</coordinates></LineString>`).join('')}</MultiGeometry></Placemark>\n` + e.wps.map((w) => `<Placemark><name>${esc(w.nom)}</name><Point><coordinates>${f6(w.x)},${f6(w.y)}</coordinates></Point></Placemark>\n`).join('');
    }).join('') + '</Document></kml>\n'],
    geojson: ['GeoJSON', 'application/geo+json', (l) => JSON.stringify({ type: 'FeatureCollection', features: l.flatMap((e) => { const tr = [[]]; e.pts.forEach((p) => { if (p.g) tr.push([]); tr.at(-1).push(p.e != null ? [f6(p.x), f6(p.y), +p.e.toFixed(1)] : [f6(p.x), f6(p.y)]); }); return [{ type: 'Feature', properties: { name: e.nom, stroke: T.colors[e.color] }, geometry: { type: 'MultiLineString', coordinates: tr } }, ...e.wps.map((w) => ({ type: 'Feature', properties: { name: w.nom }, geometry: { type: 'Point', coordinates: [f6(w.x), f6(w.y)] } }))]; }) })],
    csv: ['CSV (full de càlcul)', 'text/csv', (l, H) => '\uFEFF' + ['etapa;km;latitud;longitud;altitud;pendent;hora;pulsacions;cadencia;potencia;temperatura', ...l.flatMap((e, i) => { const c = T.calc(e), t0 = T.sortida(e), x = (v, d = 0) => (v == null ? '' : v.toFixed(d).replace('.', ',')); return e.pts.map((p, j) => [/^[=+@-]/.test(e.nom) ? "'" + e.nom.replace(/[;\n"]/g, ' ') : e.nom.replace(/[;\n"]/g, ' '), x(c.d[j] / 1000, 3), x(p.y, 6), x(p.x, 6), x(p.e, 1), x(c.pend[j], 1), iso(H ? H[i][j] : p.t ?? t0 + c.t[j] * 1000), x(p.h), x(p.c), x(p.w), x(p.m)].join(';')); })].join('\r\n')],
};
})();
