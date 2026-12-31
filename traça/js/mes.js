/* Traça · mes: temps, millor hora, voltes, alternatives, anàlisi, guiatge, quadern, capes i sense connexió. */
(() => {
const S = T.estat, G = T.geo, V = T.serveis, A = T.app, { h, op, obreMenu, full, tanca, pensa, plena } = A.eines, $ = (s) => document.querySelector(s);
const activa = () => { const e = T.etapa(); if (plena(e)) return e; A.diu('Primer cal una ruta.'); return null; };
const camp = (p) => h('input', { ...p, class: 'camp' });
const DIES = (ms) => new Date(ms).toLocaleDateString('ca', { weekday: 'short', day: 'numeric' });
const isoDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---- Temps ---- */
A.temps = () => pensa(async () => {
    const e = activa(); if (!e) return;
    if (T.meteo.per(e)) { T.meteo.oblida(); return T.avisa(); }
    await T.meteo.carrega(e); T.avisa();
    const v = T.meteo.valora(e, T.sortida(e));
    A.diu(v ? `Previsió a la cinta: de ${Math.round(v.min)}° a ${Math.round(v.max)}° de sensació${v.que.length ? ', ' + v.que.join(', ') : ', sense avisos'}.` : 'La previsió només arriba a 16 dies vista: tria un altre dia.', ['Troba la millor hora', A.millorHora]);
});
A.millorHora = () => pensa(async () => {
    const e = activa(); if (!e) return;
    if (T.calc(e).gravat) return A.diu('Aquesta ruta ja està feta. Prem «Planifica-la de nou» per buscar-hi una altra hora.');
    if (!T.meteo.per(e)) await T.meteo.carrega(e);
    const dies = [], ara = Date.now(), H = []; for (let i = 4; i <= 19; i++) H.push(i);
    let mi = null;
    for (let d = 0; d < 8; d++) {
        const f = H.map((hh) => { const t = new Date(); t.setHours(hh, 0, 0, 0); t.setDate(t.getDate() + d); const v = +t > ara ? T.meteo.valora(e, +t) : null; if (v && (!mi || v.p > mi.v.p)) mi = { v, t: +t }; return { t: +t, v }; });
        dies.push(f);
    }
    if (!mi) return A.diu('No hi ha previsió per als pròxims dies.');
    const col = (p) => `hsl(${Math.round(p * 1.3)} 62% ${p > 75 ? 36 : 45}%)`;
    const tria = (t) => { const q = new Date(t), n = S.et.filter(plena).indexOf(e); S.surt = `${String(q.getHours()).padStart(2, '0')}:00`; q.setDate(q.getDate() - n); S.dia = isoDia(q); $('#full').close(); T.avisa(); };
    const txt = (v) => (v.que.length ? v.que.join(', ') : 'bones condicions') + `, de ${Math.round(v.min)}° a ${Math.round(v.max)}° de sensació`;
    full(h('h2', {}, 'Quan hi vaig?'), h('p', {}, h('b', {}, `${new Date(mi.t).toLocaleDateString('ca', { weekday: 'long', day: 'numeric', month: 'long' })}, a les ${T.hora(mi.t)}`), ': ' + txt(mi.v) + '.'),
        h('div', { class: 'graella' }, h('div', { class: 'gh' }, h('span', {}), ...H.map((x) => h('span', {}, String(x)))), ...dies.map((f) => h('div', { class: 'gh' }, h('span', {}, DIES(f[0].t)), ...f.map(({ t, v }) => v ? h('button', { style: `background:${col(v.p)}`, title: `${T.hora(t)}: ${txt(v)}`, 'aria-label': `${DIES(t)} a les ${T.hora(t)}, ${Math.round(v.p)} de 100, ${txt(v)}`, class: t === mi.t ? 'mi' : '', onclick: () => tria(t) }, t === mi.t ? '★' : '') : h('i', {}))))),
        h('p', { class: 'nota' }, 'Cada casella és una hora de sortida. El color combina pluja, vent, temperatura i hores de nit al llarg de tot el recorregut. Verd, millor; vermell, pitjor. És una previsió: comproveu-la abans de sortir.'),
        h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => tria(mi.t) }, 'Tria la millor'), tanca()));
});

/* ---- Voltes i alternatives ---- */
A.volta = (p, km, mode) => {
    const e = T.etapa(), o = p || (e?.pts[0] ? { x: e.pts[0].x, y: e.pts[0].y } : T.mapa.centre());
    const fes = (k, m, rumb) => pensa(async () => {
        const pts = await V.volta(o, k, rumb ?? Math.random() * 360, m), n = T.mapa.marca(pts);
        T.fita(); S.mode = m; S.et = S.et.filter(plena); const q = T.nova({ nom: `Volta de ${T.num(T.geo.calcula({ pts: n, mode: m }, 1).km)} km`, mode: m, pts: n }); T.mapa.dibuixa(false); T.avisa(); T.mapa.enquadra([q]);
        A.diu('Aquí tens una proposta.', ['Una altra', () => { T.desfes(); fes(k, m); }]);
    });
    if (km) return fes(km, mode || S.mode);
    const q = camp({ type: 'number', min: 1, max: 200, value: 12, 'aria-label': 'Quilòmetres' }), m = h('select', { class: 'camp', 'aria-label': 'Com hi vas' }, ...Object.entries(G.activitats).filter(([, a]) => a.perfil).map(([k, a]) => h('option', { value: k, selected: k === S.mode }, a.nom))), r = h('select', { class: 'camp', 'aria-label': 'Cap a on' }, ...[['', 'Cap a on sigui'], [0, 'Nord'], [45, 'Nord-est'], [90, 'Est'], [135, 'Sud-est'], [180, 'Sud'], [225, 'Sud-oest'], [270, 'Oest'], [315, 'Nord-oest']].map(([v, t]) => h('option', { value: v }, t)));
    full(h('h2', {}, 'Inventa’m una volta'), h('p', {}, p ? 'Sortirà i tornarà al punt que has triat.' : e?.pts.length ? 'Sortirà i tornarà a l’inici de l’etapa activa.' : 'Sortirà i tornarà al centre del mapa.'), h('div', { class: 'camps' }, h('label', {}, 'Quilòmetres', q), h('label', {}, 'Com hi vas', m), h('label', {}, 'Direcció', r)),
        h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => { const k = +q.value; if (!(k >= 1 && k <= 200)) return q.focus(); $('#full').close(); fes(k, m.value, r.value === '' ? null : +r.value); } }, 'Proposa-me-la'), tanca('Cancel·la')));
};
A.alternatives = () => pensa(async () => {
    const e = activa(); if (!e) return;
    const mode = G.activitats[e.mode].perfil ? e.mode : 'peu', a = e.pts[0], b = e.pts.at(-1);
    let via = e.pts.filter((p) => p.k); if (via.length < 2 || via.length > 12) via = [a, b];
    if (via.length === 2 && G.dist(a, b) < 150) return A.diu('Per comparar alternatives d’una volta, divideix-la primer en dues etapes.');
    const l = [{ nom: 'La teva ruta', pts: e.pts }], calc = (p) => G.calcula({ pts: p, mode: e.mode }, S.ritme);
    for (let i = 0; i < 4; i++) { let p; try { p = await V.ruta(via, mode, i); } catch (er) { if (!i) throw er; continue; } const c = calc(p); if (!l.some((q) => { const d = calc(q.pts); return Math.abs(d.km - c.km) < 0.01 * c.km + 0.03 && Math.abs(d.puja - c.puja) < 15; })) l.push({ nom: `Opció ${l.length}`, pts: p }); }
    if (l.length < 2) return A.diu('No hi ha cap alternativa prou diferent entre aquests punts.');
    const dur = (p) => { const q = { pts: p, mode: e.mode }, r = T.lents.reparteix(T.lents.totes.ferm, q).find((x) => x.nom.startsWith('Asfalt')); return p.some((x) => x.s) ? T.num(r?.pc || 0) + ' %' : '–'; };
    let k = 1;
    const tau = $('#guiatge'), surt = () => { tau.hidden = true; T.mapa.propostes([]); };
    const pinta = () => { T.mapa.propostes(l, k); tau.hidden = false; tau.replaceChildren(h('b', {}, 'Quin camí prefereixes?'), h('div', { class: 'opcions' }, ...l.map((o, i) => { const c = calc(o.pts); return h('button', { 'aria-pressed': String(i === k), style: `--c:${T.colors[(i + 3) % 6]}`, onclick: () => { k = i; pinta(); } }, h('b', {}, o.nom), h('span', {}, `${T.num(c.km, 1)} km · +${T.num(c.puja)} m`), h('span', {}, `${T.durada(c.temps)} · asfalt ${dur(o.pts)}`)); })), h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => { const o = l[k]; surt(); if (k) T.mapa.canviaPer(e.id, o.pts); } }, 'Em quedo aquest'), h('button', { class: 'bt', onclick: surt }, 'Deixa-ho'))); };
    pinta(); T.mapa.enquadra(l);
});

/* ---- Anàlisi ---- */
const barra = (t, l, f) => l.length ? [h('h3', {}, t), h('div', { class: 'barra' }, ...l.map((x) => h('i', { style: `width:${x.pc}%;background:${x.color}`, title: x.nom }))), h('ul', { class: 'llegenda' }, ...l.map((x) => h('li', {}, h('i', { style: `background:${x.color}` }), x.nom, h('b', {}, f ? f(x) : `${T.num(x.m / 1000, 1)} km · ${T.num(x.pc)} %`))))] : [];
A.analisi = () => {
    const e = activa(); if (!e) return;
    const c = T.calc(e), L = T.lents.totes, r = [], f = [];
    for (const k of ['pendent', 'ferm', 'via', 'dificultat']) if (L[k].hi(e, c)) r.push(...barra(L[k].nom, T.lents.reparteix(L[k], e)));
    if (!L.ferm.hi(e, c)) r.push(h('p', { class: 'nota' }, 'El ferm i el tipus de via només se saben de les rutes calculades aquí. ', h('button', { class: 'enllac', onclick: () => { $('#full').close(); A.reconeix(); } }, 'Reconeix els camins d’aquesta ruta')));
    const pu = G.pujades(c);
    if (c.alt && pu.length) r.push(h('h3', {}, 'Pujades'), taula(['Del km', 'Al km', 'Desnivell', 'Pendent'], pu.slice(0, 8).map((p) => [T.num(p.a, 1), T.num(p.b, 1), `${T.num(p.g)} m`, `${T.num(p.pc, 1)} %`])));
    if (c.gravat) {
        let mov = 0; for (let i = 1; i < e.pts.length; i++) { const t = c.t[i] - c.t[i - 1]; if (t > 0 && (c.d[i] - c.d[i - 1]) / t > 0.25) mov += t; }
        const v = T.lents.velocitats(e, c); f.push(['Temps en moviment', T.durada(mov)], ['Temps aturat', T.durada(c.temps - mov)], ['Velocitat mitjana', `${T.num(c.km / (mov / 3600 || 1), 1)} km/h`], ['Ritme mitjà', ritme(mov / c.km)], ['Velocitat màxima', `${T.num(v.reduce((a, b) => Math.max(a, b), 0), 1)} km/h`]);
    }
    for (const [k, n, u] of [['h', 'Pulsacions', 'ppm'], ['c', 'Cadència', 'rpm'], ['w', 'Potència', 'W'], ['m', 'Temperatura', '°C']]) { let s = 0, q = 0, mx = -Infinity; for (const p of e.pts) if (p[k] != null && !(k === 'c' && !p[k])) { s += p[k]; q++; mx = Math.max(mx, p[k]); } if (q) f.push([n, `${T.num(s / q)} ${u} de mitjana, ${T.num(mx)} de màxima`]); }
    if (f.length) r.unshift(h('dl', {}, ...f.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])));
    if (c.gravat && L.pols.hi(e, c)) {
        const Z = [['Z1 · Molt suau', 0, 0.6, '#38a7c9'], ['Z2 · Suau', 0.6, 0.7, '#3f8f4f'], ['Z3 · Moderada', 0.7, 0.8, '#e0b62c'], ['Z4 · Forta', 0.8, 0.9, '#e8732a'], ['Z5 · Màxima', 0.9, 9, '#c8263a']], s = Z.map(() => 0); let tot = 0;
        for (let i = 1; i < e.pts.length; i++) { const p = e.pts[i].h, t = c.t[i] - c.t[i - 1]; if (p == null || t > 60) continue; s[Z.findIndex((z) => p / S.pols < z[2])] += t; tot += t; }
        const mx = camp({ type: 'number', min: 120, max: 230, value: S.pols, style: 'width:90px' }); mx.onchange = () => { const q = +mx.value; if (q >= 120 && q <= 230) { S.pols = q; T.avisa('pols'); A.analisi(); } };
        r.push(...barra('Zones de pulsacions', Z.map((z, i) => ({ nom: z[0], color: z[3], pc: (s[i] / (tot || 1)) * 100, t: s[i] })).filter((x) => x.t), (x) => `${T.durada(x.t)} · ${T.num(x.pc)} %`), h('label', { class: 'nota' }, 'Les teves pulsacions màximes: ', mx));
    }
    const pas = c.km > 60 ? 10 : c.km > 25 ? 5 : 1, fl = [];
    for (let a = 0; a < c.km - 0.05; a += pas) { const i = G.cerca(c.d, a * 1000), j = G.cerca(c.d, Math.min(c.km, a + pas) * 1000), d = (c.d[j] - c.d[i]) / 1000, t = c.t[j] - c.t[i]; if (d > 0) fl.push([`${a}–${T.num(Math.min(c.km, a + pas), a + pas > c.km ? 1 : 0)}`, `+${T.num(c.up[j] - c.up[i])} m`, `−${T.num(c.dn[j] - c.dn[i])} m`, T.durada(t), ritme(t / d)]); }
    r.push(h('h3', {}, pas > 1 ? `Cada ${pas} km` : 'Quilòmetre a quilòmetre'), taula(['Km', 'Puja', 'Baixa', 'Temps', 'Ritme'], fl));
    full(h('h2', {}, e.nom), h('p', {}, `${T.num(c.km, 1)} km · +${T.num(c.puja)} m · −${T.num(c.baixa)} m · ${T.durada(c.temps)}`), ...r, h('div', { class: 'fila' }, tanca()));
};
const ritme = (s) => (isFinite(s) ? `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')} /km` : '–');
const taula = (cap, fl) => h('table', {}, h('thead', {}, h('tr', {}, ...cap.map((x) => h('th', {}, x)))), h('tbody', {}, ...fl.map((f) => h('tr', {}, ...f.map((x) => h('td', {}, x))))));
/* Fa passar el servei de rutes per sobre d'una ruta importada, per saber-ne el ferm i el tipus de via. */
A.reconeix = () => pensa(async () => {
    const e = activa(); if (!e) return;
    if (T.calc(e).km > 150) return A.diu('Aquesta ruta és massa llarga per reconèixer-la d’un sol cop: divideix-la.');
    let tol = 12, k = G.simplifica(e.pts, tol); while (k.length > 60) k = G.simplifica(e.pts, (tol *= 1.5));
    A.diu('Reconeixent els camins…');
    const mode = G.activitats[e.mode].perfil ? e.mode : 'peu', ref = [];
    for (let i = 0; i < k.length - 1; i += 15) { const v = k.slice(i, i + 16).map((j) => e.pts[j]); if (v.length > 1) try { ref.push(...(await V.ruta(v, mode))); } catch {} }
    if (!ref.length) throw new Error('No s’han pogut reconèixer els camins.');
    const g = new Map(), cl = (p, a = 0, b = 0) => `${Math.floor(p.x * 1000) + a},${Math.floor(p.y * 1000) + b}`;
    ref.forEach((p) => { const q = cl(p); g.has(q) ? g.get(q).push(p) : g.set(q, [p]); });
    let ok = 0;
    const pts = e.pts.map((p) => { let m = 35, t = null; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of g.get(cl(p, a, b)) || []) { const d = G.dist(p, q); if (d < m) { m = d; t = q; } } if (!t) return p; ok++; const r = { ...p }; for (const c of ['s', 'v', 'q']) if (t[c]) r[c] = t[c]; return r; });
    if (T.etapa(e.id)?.pts !== e.pts) return;
    T.fita(); T.etapa(e.id).pts = pts; T.avisa(); A.diu(`Reconegut el ${T.num((ok / pts.length) * 100)} % del recorregut.`, ['Mostra l’anàlisi', A.analisi]);
});

/* ---- Lents ---- */
A.lents = (on) => {
    const e = activa(); if (!e) return;
    const act = T.lents.de(e);
    obreMenu(on, ...T.lents.disponibles(e).map(([k, l]) => op(l.nom, () => { S.lent = k; T.avisa(); }, { pres: String(l === act) })), h('hr'), op('Pinta-ho també al mapa', () => { S.lentMapa = !S.lentMapa; T.avisa(); }, { pres: String(!!S.lentMapa) }), op('Quilòmetres al mapa', () => { S.kms = !S.kms; T.avisa(); }, { pres: String(!!S.kms) }));
};

/* ---- Guiatge en directe ---- */
let vigila = null, pantalla = null, mk = null, seg = null;
const metres = (a, b, p) => { const c = Math.cos((p.y * Math.PI) / 180) * 111195, X = (q) => (q.x - p.x) * c, Y = (q) => (q.y - p.y) * 111195, dx = X(b) - X(a), dy = Y(b) - Y(a), L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, -(X(a) * dx + Y(a) * dy) / L)) : 0; return Math.hypot(X(a) + u * dx, Y(a) + u * dy); };
A.guia = () => {
    if (vigila != null) return A.deixaGuia();
    const e = T.etapa(); if (!navigator.geolocation) return A.diu('Aquest navegador no dona la ubicació.');
    seg = { id: plena(e) ? e.id : null, i: 0, fora: false, gr: [], ini: Date.now() }; T.mapa.fet = seg.gr;
    const el = $('#guiatge'); el.hidden = false; el.replaceChildren(h('b', {}, 'Buscant el senyal GPS…'), h('div', { class: 'fila' }, h('button', { class: 'bt', onclick: A.deixaGuia }, 'Atura')));
    navigator.wakeLock?.request('screen').then((w) => (pantalla = w), () => {});
    vigila = navigator.geolocation.watchPosition(posicio, (er) => { if (er.code === 1) { A.deixaGuia(); A.diu('Cal permís d’ubicació per guiar-te.'); } }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 });
};
function posicio(g) {
    const p = { x: g.coords.longitude, y: g.coords.latitude, t: g.timestamp }, el = $('#guiatge'); if (g.coords.altitude != null) p.e = g.coords.altitude;
    if (!mk) mk = new maplibregl.Marker({ element: h('div', { class: 'jo' }) });
    mk.setLngLat([p.x, p.y]).addTo(T.mapa.gl); T.mapa.gl.easeTo({ center: [p.x, p.y], zoom: Math.max(15, T.mapa.gl.getZoom()), duration: 600 });
    const u = seg.gr.at(-1); if (g.coords.accuracy < 40 && (!u || G.dist(u, p) > 6)) seg.gr.push(p);
    const e = seg.id && T.etapa(seg.id), dt = (t, v, x) => h('div', {}, h('dt', {}, t), h('dd', {}, v, h('small', {}, ' ' + x)));
    let cap, l;
    if (plena(e)) {
        const c = T.calc(e), n = e.pts.length; let m = Infinity, k = seg.i;
        const mira = (a, b) => { for (let i = Math.max(1, a); i < b; i++) { if (e.pts[i].g) continue; const d = metres(e.pts[i - 1], e.pts[i], p); if (d < m - 0.5) { m = d; k = i; } } };
        mira(seg.i - 20, Math.min(n, seg.i + 250)); if (m > 60) mira(1, n);
        if (m < 60) seg.i = k;
        const falta = (c.d[n - 1] - c.d[seg.i]) / 1000, puja = c.puja - c.up[seg.i], resta = c.temps - c.t[seg.i], prox = e.wps.map((w) => [c.d[G.proper(e.pts, w)] - c.d[seg.i], w.nom]).filter(([d]) => d > 15).sort((a, b) => a[0] - b[0])[0];
        const fora = m > Math.max(50, g.coords.accuracy * 1.5); if (fora && !seg.fora) navigator.vibrate?.([300, 120, 300]); seg.fora = fora;
        cap = fora ? `T’has desviat: el camí és a ${T.num(m)} m` : falta < 0.04 && seg.i > n / 2 ? 'Has arribat!' : prox ? `${prox[1]} a ${prox[0] < 1000 ? T.num(prox[0]) + ' m' : T.num(prox[0] / 1000, 1) + ' km'}` : e.nom;
        const f = Date.now() + resta * 1000; l = [dt('Falten', T.num(falta, 1), 'km'), dt('Per pujar', T.num(Math.max(0, puja)), 'm'), dt('Arribada', T.hora(f), '')];
        T.cinta.fixa(seg.i);
        const pon = G.dia(Date.now(), p.y, p.x).pon; if (!fora && pon && f > pon) cap += ' · arribaràs de nit';
    } else { let d = 0; for (let i = 1; i < seg.gr.length; i++) d += G.dist(seg.gr[i - 1], seg.gr[i]); cap = 'Gravant el recorregut'; l = [dt('Has fet', T.num(d / 1000, 2), 'km'), dt('Temps', T.durada((Date.now() - seg.ini) / 1000), ''), dt('Altitud', p.e != null ? T.num(p.e) : '–', 'm')]; }
    el.classList.toggle('fora', !!seg.fora); el.replaceChildren(h('b', {}, cap), h('dl', { class: 'xifres' }, ...l), h('div', { class: 'fila' }, h('button', { class: 'bt', onclick: A.deixaGuia }, 'Atura')));
    T.mapa.pinta();
}
A.deixaGuia = () => {
    if (vigila != null) navigator.geolocation.clearWatch(vigila); vigila = null; pantalla?.release?.(); pantalla = null; mk?.remove(); $('#guiatge').hidden = true; $('#guiatge').classList.remove('fora'); T.mapa.fet = null;
    const g = seg?.gr || []; seg = null; T.mapa.pinta();
    if (g.length > 5) A.diu('Vols desar el recorregut que has fet?', ['Desa’l com a etapa', () => { T.fita(); T.nova({ nom: `Gravada ${new Date(g[0].t).toLocaleDateString('ca', { day: 'numeric', month: 'long' })}`, pts: g }); T.avisa(); }]);
};

/* ---- Neteja ---- */
A.neteja = () => { const e = activa(); if (!e) return; const p = e.pts, r = [p[0]]; let sal = 0, atu = 0;
    for (let i = 1; i < p.length; i++) { const a = r.at(-1), b = p[i], q = p[i + 1]; if (b.g || b.k || i === p.length - 1) { r.push(b); continue; } const d = G.dist(a, b), v = b.t && a.t && b.t > a.t ? d / ((b.t - a.t) / 1000) : 0; if (v > 42 || (q && d > 60 && d + G.dist(b, q) > 6 * G.dist(a, q) + 60)) { sal++; continue; } if (d < 1.5 && !(b.h || b.w)) { atu++; continue; } r.push(b); }
    if (!sal && !atu) return A.diu('No hi ha res per netejar: el registre és net.');
    T.fita(); e.pts = r; T.avisa(); A.diu(`Neteja feta: ${sal} salts del GPS i ${atu} punts repetits de les aturades.`, ['Desfés', () => T.desfes()]); };
A.goma = () => { if (!activa()) return; T.mapa.goma(); A.diu('Arrossega damunt del mapa per marcar la zona que vols esborrar.'); };
A.esborraZona = (a, b) => { const e = activa(); if (!e) return; const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y), dins = (p) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1; let g = false; const r = []; for (const p of e.pts) { if (dins(p)) { g = true; continue; } r.push(g && r.length ? { ...p, g: 1 } : p); g = false; } const n = e.pts.length - r.length; if (!n && !e.wps.some(dins)) return A.diu('No hi ha cap punt de l’etapa activa en aquesta zona.'); if (r.length < 2) return A.diu('Aquesta zona conté tota l’etapa. Per treure-la, elimina-la des del menú.'); if (r[0].g) { const { g: _, ...q } = r[0]; r[0] = q; } T.fita(); e.pts = r; e.wps = e.wps.filter((w) => !dins(w)); T.avisa(); A.diu(`S’han esborrat ${T.num(n)} punts.`, ['Desfés', () => T.desfes()]); };
/* Aplica una acció a totes les etapes d'un cop. */
A.atotes = async (f) => { const act = S.activa; for (const e of S.et.filter(plena)) { S.activa = e.id; await A[f](); } S.activa = act; T.avisa(); A.diu('Fet a totes les etapes.'); };

/* ---- Mapes i capes ---- */
A.mapes = (on) => obreMenu(on, ...Object.entries(V.mapes).map(([k, m]) => op(m.nom, () => T.mapa.base(k), { nota: m.nota, pres: String(S.mapa === k) })), h('hr'),
    ...Object.entries(V.capes).map(([k, c]) => op((S.capes[k] ? '✓ ' : '+ ') + c.nom, () => { S.capes = { ...S.capes, [k]: !S.capes[k] }; T.mapa.capes(); T.avisa('capes'); })),
    h('label', { class: 'opac' }, 'Opacitat', h('input', { type: 'range', min: 0.2, max: 1, step: 0.05, value: S.opac, oninput: (ev) => { S.opac = +ev.target.value; T.mapa.capes(); T.avisa('capes'); } })), h('hr'), op('Afegeix una capa pròpia…', A.capaPropia), ...(S.propies.length ? [op('Treu les capes pròpies', () => { const ids = S.propies.map((p) => p.id); S.propies = []; ids.forEach((i) => delete S.capes[i]); V.propies(); if (!V.mapes[S.mapa]) T.mapa.base('clar'); else T.mapa.capes(); T.avisa('capes'); }, { perill: true })] : []));
A.capaPropia = () => {
    const nom = camp({ type: 'text', placeholder: 'Nom', maxlength: 40 }), url = camp({ type: 'url', placeholder: 'https://…/{z}/{x}/{y}.png' }), sob = h('input', { type: 'checkbox', checked: true });
    full(h('h2', {}, 'Capa pròpia'), h('p', {}, 'Enganxa l’adreça d’un mapa amb {z}/{x}/{y}, o la d’un servei WMS que inclogui «layers=».'), h('div', { class: 'camps u' }, h('label', {}, 'Nom', nom), h('label', {}, 'Adreça', url)), h('label', { class: 'tick' }, sob, 'Posa-la damunt del mapa, com una capa'),
        h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => { let u; try { u = new URL(url.value.trim().replace(/\{/g, '%7B').replace(/\}/g, '%7D')); } catch {} const t = url.value.trim(); if (!u || u.protocol !== 'https:' || !(/\{z\}/.test(t) || /layers=/i.test(t))) return A.diu('L’adreça ha de començar per https:// i contenir {z}/{x}/{y} o «layers=».'); const p = { id: 'p' + T.id(), nom: nom.value.trim() || u.hostname, url: t, sobre: sob.checked }; S.propies = [...S.propies, p]; V.propies(); $('#full').close(); if (p.sobre) { S.capes = { ...S.capes, [p.id]: true }; T.mapa.capes(); } else T.mapa.base(p.id); T.avisa('capes'); } }, 'Afegeix-la'), tanca('Cancel·la')));
};

/* ---- Sense connexió ---- */
A.offline = () => pensa(async () => {
    const e = activa(); if (!e) return;
    if (!navigator.serviceWorker?.controller) return A.diu('Torna a carregar la pàgina un cop i prova-ho de nou: el mode sense connexió s’activa a la segona visita.');
    const fonts = T.mapa.gl.getStyle().sources, bases = { clar: 'openmaptiles', topo: 'base', orto: 'base' }, id = bases[S.mapa];
    if (!id) return A.diu('Aquest mapa no permet baixades. Tria el mapa clar o un de l’ICGC.');
    const src = T.mapa.gl.getSource(id), url = (src?.tiles || fonts[id]?.tiles || [])[0]; if (!url) return A.diu('Espera que el mapa s’hagi carregat i torna-ho a provar.');
    const zM = id === 'base' ? 16 : 14, l = new Set(), tx = (x, z) => Math.floor(((x + 180) / 360) * 2 ** z), ty = (y, z) => { const s = Math.sin((y * Math.PI) / 180); return Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 2 ** z); };
    const k = G.simplifica(e.pts, 60), c = T.calc(e), llocs = []; for (let d = 0; d <= c.d.at(-1); d += 250) llocs.push(e.pts[G.cerca(c.d, d)]); k.forEach((i) => llocs.push(e.pts[i]));
    for (let z = 6; z <= zM; z++) for (const p of llocs) { const X = tx(p.x, z), Y = ty(p.y, z), m = z > 12 ? 1 : 0; for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) l.add(url.replace('{z}', z).replace('{x}', X + a).replace('{y}', Y + b)); }
    const u = [...l]; if (u.length > 2500) return A.diu('Aquesta ruta és massa llarga per baixar-la sencera. Divideix-la en etapes i baixa-les una per una.');
    const av = A.diu(`Baixant el mapa… 0 %`, null, 600000); let f = 0, mal = 0;
    await Promise.all(Array.from({ length: 6 }, async () => { while (u.length) { const q = u.pop(); try { const r = await fetch(q); if (!r.ok) mal++; await r.arrayBuffer(); } catch { mal++; } f++; if (f % 10 === 0) av.firstChild.textContent = `Baixant el mapa… ${Math.round((f / l.size) * 100)} %`; } }));
    av.remove(); A.diu(mal > l.size / 4 ? 'No s’ha pogut baixar tot el mapa. Torna-ho a provar.' : 'Mapa baixat. Ja pots seguir aquesta ruta sense cobertura.');
});

/* ---- Quadern de ruta per imprimir ---- */
A.quadern = () => pensa(async () => {
    const l = S.et.filter(plena); if (!l.length) return activa();
    T.mapa.enquadra(l, true); await new Promise((r) => { T.mapa.gl.once('idle', r); setTimeout(r, 6000); });
    const im = await T.mapa.imatge(), q = $('#quadern'), tot = l.map((e) => T.calc(e)), act = S.activa;
    q.replaceChildren(h('h1', {}, l.length > 1 ? `Ruta de ${l.length} etapes` : l[0].nom), h('p', {}, `${T.num(tot.reduce((a, c) => a + c.km, 0), 1)} km · +${T.num(tot.reduce((a, c) => a + c.puja, 0))} m · ${T.durada(tot.reduce((a, c) => a + c.temps, 0))}`), im ? h('img', { src: im, alt: 'Mapa' }) : null);
    for (const e of l) {
        const c = T.calc(e), t0 = T.sortida(e), pas = c.km > 40 ? 5 : c.km > 15 ? 2 : 1, fl = [[0, 'Sortida']];
        for (let k = pas; k < c.km; k += pas) fl.push([k, '']);
        e.wps.forEach((w) => fl.push([c.d[G.proper(e.pts, w)] / 1000, w.nom])); G.pujades(c).slice(0, 4).forEach((p) => { fl.push([p.a, `Comença una pujada de ${T.num(p.g)} m`]); }); if (c.alt) fl.push([c.d[c.max] / 1000, 'Punt més alt']); fl.push([c.km, 'Arribada']);
        S.activa = e.id; const tt = S.totes; S.totes = false; T.cinta.pinta(); const pf = T.cinta.imatge(); S.totes = tt;
        q.append(h('section', {}, h('h2', {}, e.nom), ...A.textRelat(e).map((t) => h('p', {}, t)), h('img', { src: pf, alt: 'Perfil' }), taula(['Km', 'Hora', 'Altitud', 'Què hi ha'], fl.sort((a, b) => a[0] - b[0]).map(([k, t]) => { const i = G.cerca(c.d, k * 1000); return [T.num(k, 1), T.hora(t0 + c.t[i] * 1000), c.alt ? `${T.num(c.e[i])} m` : '–', t]; }))));
    }
    S.activa = act; T.cinta.pinta();
    q.append(h('p', { class: 'nota' }, 'Horaris estimats, sense parades. Emergències: 112. Mapa © col·laboradors d’OpenStreetMap.'));
    await Promise.all([...q.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))); print();
});
A.incrusta = () => pensa(async () => {
    const l = S.et.filter(plena); if (!l.length) return activa();
    const t = `<iframe src="${location.origin}${location.pathname}?visor#r${await G.empaqueta(l)}" width="100%" height="560" style="border:0" allow="fullscreen" title="Mapa de la ruta"></iframe>`, a = h('textarea', { class: 'camp', rows: 5, readonly: true }, t);
    full(h('h2', {}, 'Posa el mapa al teu web'), h('p', {}, 'Enganxa aquest codi a la pàgina on vulguis que surti la ruta.'), a, h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => { $('#full').close(); A.copia(t, 'Codi copiat.'); } }, 'Copia el codi'), tanca()));
});
A.resta = (on) => obreMenu(on, op('Compara alternatives', A.alternatives), op('Inventa’m una volta', () => A.volta()), h('hr'), op('Neteja el registre GPS', A.neteja), op('Esborra una zona', A.goma), op('Alleugereix la ruta', A.alleuja), op('Corregeix l’altitud', A.altitud), op('Reconeix els camins', A.reconeix), h('hr'), op('Quadern per imprimir', A.quadern), op('Copia un enllaç', A.comparteix), op('Posa el mapa al teu web', A.incrusta), op('Baixa el mapa per anar sense cobertura', A.offline));

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
