/* Traça · sortida en directe: gravar amb el GPS i seguir una ruta. */
(() => {
const S = T.estat, G = T.geo, A = T.app, { h, full, tanca, pensa, plena } = A.eines;
const R = (T.grava = { estat: null });
let g = null, vigila = null, rellotge = null, pantalla = null, mk = null, segueix = true, ultim = 0;
const nou = (ruta) => ({ ruta, pts: [], d: 0, puja: 0, ref: null, actiu: 0, mou: 0, tic: Date.now(), ini: Date.now(), i: 0, pos: null, avis: null, fora: false, kf: null });
A.veu = (t) => { try { if (!S.veu || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().find((x) => /^ca/i.test(x.lang)); u.lang = 'ca-ES'; if (v) u.voice = v; speechSynthesis.speak(u); } catch {} };
const metres = (a, b, p) => { const c = Math.cos((p.y * Math.PI) / 180) * 111195, X = (q) => (q.x - p.x) * c, Y = (q) => (q.y - p.y) * 111195, dx = X(b) - X(a), dy = Y(b) - Y(a), L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, -(X(a) * dx + Y(a) * dy) / L)) : 0; return Math.hypot(X(a) + u * dx, Y(a) + u * dy); };

/* ---- Inici, pausa i final ---- */
R.comenca = (ambRuta) => {
    if (g) return T.vista('grava');
    if (!window.isSecureContext) return A.diu('El GPS només funciona si obres el web per https://.');
    if (!navigator.geolocation) return A.diu('Aquest navegador no dona la ubicació.');
    const e = T.etapa();
    g = nou(ambRuta && plena(e) ? e.id : null); R.estat = 'cerca'; segueix = true; T.mapa.dibuixa(false);
    T.vista('grava'); escolta(); desperta();
    clearInterval(rellotge); rellotge = setInterval(tic, 1000);
};
const desperta = () => navigator.wakeLock?.request('screen').then((w) => (pantalla = w), () => {});
/* Primer una posició ràpida per situar el mapa; després, el seguiment precís. */
const escolta = () => {
    navigator.geolocation.getCurrentPosition(posicio, () => {}, { enableHighAccuracy: false, maximumAge: 60000, timeout: 8000 });
    if (vigila != null) navigator.geolocation.clearWatch(vigila);
    ultim = Date.now();
    vigila = navigator.geolocation.watchPosition(posicio, falla, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
};
const falla = (e) => {
    if (!g) return;
    if (e.code === 1) { atura(); g = null; R.estat = null; T.vista('inici'); return permis(); }
    g.avis = 'Sense senyal GPS. Hi continuo provant: surt a cel obert o activa la ubicació del dispositiu.'; T.vistes.dades();
};
const permis = () => full(h('h2', {}, 'Cal permís per saber on ets'), h('p', {}, 'El navegador té la ubicació bloquejada per a aquest web. Per activar-la:'), h('dl', {},
    ...[['Android (Chrome)', 'Toca la icona a l’esquerra de l’adreça → Permisos → Ubicació → Permet.'], ['iPhone (Safari)', 'Configuració → Privacitat i seguretat → Localització → Llocs web del Safari → «En fer servir l’app», amb la ubicació precisa activada.'], ['Ordinador', 'Clica la icona a l’esquerra de l’adreça i permet la ubicació.']].flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])), h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => location.reload() }, 'Ja està, torna a carregar'), tanca()));
R.permis = permis;
const atura = () => { if (vigila != null) navigator.geolocation.clearWatch(vigila); vigila = null; clearInterval(rellotge); pantalla?.release?.().catch(() => {}); pantalla = null; mk?.remove(); T.mapa.fet(null); };
R.pausa = () => { if (!g) return; if (R.estat === 'pausa') { R.estat = g.pts.length ? 'grava' : 'cerca'; g.tic = Date.now(); g.salt = true; escolta(); desperta(); } else { R.estat = 'pausa'; } T.vistes.dades(true); };
R.centra = () => { segueix = true; if (g?.pos) mou(g.pos, true); T.vistes.dades(true); };
T.enArrossegar = () => { if (g && segueix) { segueix = false; T.vistes.dades(true); } };
R.acaba = () => {
    if (!g) return;
    const p = g.pts, q = g;
    if (p.length < 2) { atura(); g = null; R.estat = null; oblida(); T.vista(q.ruta ? 'ruta' : 'inici'); return A.diu('No s’ha desat res: encara no t’havies mogut.'); }
    const era = R.estat; R.estat = 'pausa'; T.vistes.dades(true);
    const nom = h('input', { class: 'camp', type: 'text', maxlength: 80, value: q.ruta && T.etapa(q.ruta) ? (S.nom || T.etapa(q.ruta).nom) : `${G.activitats[S.mode].nom} · ${new Date(q.ini).toLocaleDateString('ca', { day: 'numeric', month: 'long' })}`, 'aria-label': 'Nom' }), mode = h('select', { class: 'camp', 'aria-label': 'Activitat' }, ...Object.entries(G.activitats).filter(([, a]) => a.perfil).map(([k, a]) => h('option', { value: k, selected: k === S.mode }, a.nom)));
    const surt = () => { atura(); g = null; R.estat = null; oblida(); };
    full(h('h2', {}, 'Bona feina!'), h('p', {}, `${T.num(q.d / 1000, 2)} km en ${T.durada(q.actiu)}.`), h('div', { class: 'camps u' }, h('label', {}, 'Nom', nom), h('label', {}, 'Activitat', mode)), h('div', { class: 'fila' },
        h('button', { class: 'bt fort', onclick: () => { document.getElementById('full').close(); pensa(async () => { const n = nom.value.trim() || 'Sortida'; let pts = p; if (!p.every((x) => x.e != null)) try { pts = await T.serveis.alcades(p); } catch {} const r = await T.bib.afegeix([{ id: T.id(), nom: n, color: 0, mode: mode.value, vis: true, pts, wps: [] }], n); surt(); await A.obreRuta(r.id); A.diu('Desada. També la tens al diari.'); }); } }, 'Desa-la'),
        h('button', { class: 'bt', onclick: () => { document.getElementById('full').close(); R.estat = era; R.estat === 'pausa' && R.pausa(); g.tic = Date.now(); T.vistes.dades(true); } }, 'Continua gravant'),
        h('button', { class: 'bt', onclick: () => { document.getElementById('full').close(); surt(); T.vista(q.ruta ? 'ruta' : 'inici'); } }, 'Descarta-la')));
};

/* ---- Posicions ---- */
const mou = (p, ara) => T.mapa.segueix(p, ara);
function posicio(q) {
    if (!g) return;
    const c = q.coords, p = { x: c.longitude, y: c.latitude, t: q.timestamp || Date.now() }; if (c.altitude != null) p.e = c.altitude;
    ultim = Date.now(); g.pos = { ...p, ac: c.accuracy, v: c.speed, rumb: c.heading }; S.lloc = { x: +p.x.toFixed(4), y: +p.y.toFixed(4) };
    if (!mk) mk = new maplibregl.Marker({ element: h('div', { class: 'jo' }, h('i', {})), rotationAlignment: 'map' });
    mk.setLngLat([p.x, p.y]).addTo(T.mapa.gl); if (c.heading != null && c.speed > 0.6) { mk.setRotation(c.heading); mk.getElement().classList.add('va'); } else mk.getElement().classList.remove('va');
    T.mapa.precisio(p, c.accuracy); if (segueix) mou(p);
    g.avis = c.accuracy > 60 ? `Precisió baixa (± ${T.num(c.accuracy)} m). A cel obert millorarà.` : null;
    if (R.estat === 'cerca') { R.estat = 'grava'; g.tic = Date.now(); }
    if (R.estat === 'grava') {
        const u = g.pts.at(-1), d = u ? G.dist(u, p) : 0, dt = u ? (p.t - u.t) / 1000 : 0;
        /* S'accepta el punt si no és soroll: el moviment ha de superar una part de la imprecisió. Mai no es deixa de gravar per poca precisió. */
        const llindar = Math.max(3, Math.min(40, c.accuracy * (c.accuracy > 60 ? 0.6 : 0.3)));
        if (!u) g.pts.push(p);
        else if (g.salt) { g.pts.push({ ...p, g: 1 }); g.salt = false; }
        else if (d >= llindar && dt > 0 && d / dt < 70) {
            g.pts.push(p); g.d += d; g.mou = Date.now();
            if (p.e != null) { if (g.ref == null) g.ref = p.e; else if (p.e - g.ref > 5) { g.puja += p.e - g.ref; g.ref = p.e; } else if (g.ref - p.e > 5) g.ref = p.e; }
            if (g.pts.length % 5 === 0) guarda();
        }
        T.mapa.fet(g.pts);
    }
    if (g.ruta) guia(p, c.accuracy);
    T.vistes.dades();
}
function guia(p, ac) {
    const e = T.etapa(g.ruta); if (!plena(e)) return;
    const c = T.calc(e), n = e.pts.length; let m = Infinity, k = g.i;
    const mira = (a, b) => { for (let i = Math.max(1, a); i < b; i++) { if (e.pts[i].g) continue; const d = metres(e.pts[i - 1], e.pts[i], p); if (d < m - 0.5) { m = d; k = i; } } };
    mira(g.i - 20, Math.min(n, g.i + 250)); if (m > 60) mira(1, g.pts.length < 4 ? Math.ceil(n / 2) + 1 : n);
    if (m < 60) g.i = k;
    const falta = (c.d[n - 1] - c.d[g.i]) / 1000, fora = m > Math.max(50, ac * 1.5), w = e.wps.map((x) => [c.d[G.proper(e.pts, x)] - c.d[g.i], x.nom]).filter(([d]) => d > 15).sort((a, b) => a[0] - b[0])[0];
    if (fora && !g.fora) { navigator.vibrate?.([300, 120, 300]); if (g.haEntrat) A.veu(`T’has desviat del camí. És a ${Math.round(m)} metres.`); }
    if (!fora) { if (g.fora && g.haEntrat) A.veu('Tornes a ser al camí.'); g.haEntrat = true; }
    const kf = Math.floor(falta); if (g.kf == null) g.kf = kf; else if (kf < g.kf && !fora) { g.kf = kf; A.veu(kf ? `Falten ${kf + 1} quilòmetres.` : 'Falta un quilòmetre.'); }
    g.fora = fora; g.falta = falta; g.queda = Math.max(0, c.puja - c.up[g.i]); g.eta = Date.now() + (c.temps - c.t[g.i]) * 1000; g.lluny = m;
    const pon = G.dia(Date.now(), p.y, p.x).pon;
    g.text = fora ? (g.haEntrat ? `T’has desviat: el camí és a ${T.num(m)} m` : `L’inici és a ${m < 1000 ? T.num(m) + ' m' : T.num(m / 1000, 1) + ' km'}`) : falta < 0.04 && g.i > n / 2 ? 'Has arribat!' : w ? `${w[1]}, a ${w[0] < 1000 ? T.num(w[0]) + ' m' : T.num(w[0] / 1000, 1) + ' km'}` : pon && g.eta > pon ? 'Vas bé, però arribaràs de nit' : 'Vas bé';
    T.cinta.passaA(g.i);
}
const tic = () => {
    if (!g) return;
    const ara = Date.now(); if (R.estat === 'grava') g.actiu += Math.min(120, (ara - g.tic) / 1000); g.tic = ara;
    if (R.estat !== 'pausa' && ara - ultim > 25000) { g.avis = 'Fa estona que no arriba senyal GPS. Hi continuo provant.'; escolta(); }
    T.vistes.dades();
};
document.addEventListener('visibilitychange', () => { if (!g || R.estat === 'pausa') return; if (document.hidden) guarda(); else { desperta(); escolta(); } });

/* ---- Còpia per si es tanca el navegador ---- */
const guarda = () => { try { localStorage.setItem('traca.gravant', JSON.stringify({ ...g, pos: null, pts: g.pts.map((p) => [+p.x.toFixed(6), +p.y.toFixed(6), p.t, p.e == null ? null : +p.e.toFixed(1), p.g ? 1 : 0]) })); } catch {} };
const oblida = () => { try { localStorage.removeItem('traca.gravant'); } catch {} };
R.recupera = () => {
    let o; try { o = JSON.parse(localStorage.getItem('traca.gravant')); } catch {} if (!o?.pts?.length) return;
    const pts = o.pts.map(([x, y, t, e, s]) => ({ x, y, t, ...(e != null && { e }), ...(s && { g: 1 }) }));
    full(h('h2', {}, 'Tenies una sortida a mig gravar'), h('p', {}, `${T.num(o.d / 1000, 2)} km, començada ${new Date(o.ini).toLocaleString('ca', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.`), h('div', { class: 'fila' },
        h('button', { class: 'bt fort', onclick: () => { document.getElementById('full').close(); g = { ...nou(T.etapa(o.ruta) ? o.ruta : null), ...o, pts, tic: Date.now(), salt: true }; R.estat = 'grava'; segueix = true; T.vista('grava'); T.mapa.fet(pts); escolta(); desperta(); rellotge = setInterval(tic, 1000); } }, 'Continua'),
        h('button', { class: 'bt', onclick: () => { document.getElementById('full').close(); g = { ...nou(null), ...o, ruta: null, pts }; R.estat = 'pausa'; R.acaba(); } }, 'Acaba-la i desa-la'), h('button', { class: 'bt', onclick: () => { document.getElementById('full').close(); oblida(); } }, 'Descarta-la')));
};

/* ---- Dades per al plafó ---- */
R.dades = () => {
    if (!g) return null;
    const v = g.pos?.v != null && g.pos.v >= 0 ? g.pos.v * 3.6 : (() => { const p = g.pts.slice(-6); if (p.length < 2 || Date.now() - g.mou > 15000) return 0; let d = 0; for (let i = 1; i < p.length; i++) d += G.dist(p[i - 1], p[i]); return (d / Math.max(1, (p.at(-1).t - p[0].t) / 1000)) * 3.6; })();
    return { estat: R.estat, segueix, ruta: g.ruta && T.etapa(g.ruta), d: g.d / 1000, temps: g.actiu, v: R.estat === 'grava' ? v : 0, puja: g.puja, e: g.pos?.e, ac: g.pos?.ac, avis: g.avis, fora: g.fora && g.haEntrat, text: g.text, falta: g.falta, queda: g.queda, eta: g.eta, n: g.pts.length };
};
A.guia = () => R.comenca(true);
A.grava = () => R.comenca(false);
})();
