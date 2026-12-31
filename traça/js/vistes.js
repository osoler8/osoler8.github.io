/* Traça · vistes del plafó: inici, planificadors, ruta, rutes, diari i ajustos. */
(() => {
const S = T.estat, G = T.geo, V = T.serveis, A = T.app, { h, op, obreMenu, full, tanca, pensa, plena } = A.eines, $ = (s) => document.querySelector(s), ic = T.ic;
const W = (T.vistes = {});
let on = 'inici', par = {}, net = null; // vista activa, paràmetres i neteja en sortir
const mq = matchMedia('(max-width:699px)'), mob = () => mq.matches;
const NS = 'http://www.w3.org/2000/svg', svg = (t, a = {}, ...f) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); e.append(...f); return e; };

/* Miniatures: la forma de la ruta i el seu perfil. */
const forma = (m, w, hh, c = 'var(--foc2)') => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const k = Math.cos((m[1] * Math.PI) / 180);
    for (let i = 0; i < m.length; i += 2) { x0 = Math.min(x0, m[i] * k); x1 = Math.max(x1, m[i] * k); y0 = Math.min(y0, m[i + 1]); y1 = Math.max(y1, m[i + 1]); }
    const s = Math.min((w - 16) / (x1 - x0 || 1e-6), (hh - 16) / (y1 - y0 || 1e-6)), a = (w - (x1 - x0) * s) / 2, b = (hh - (y1 - y0) * s) / 2, p = [];
    for (let i = 0; i < m.length; i += 2) p.push(`${(a + (m[i] * k - x0) * s).toFixed(1)} ${(b + (y1 - m[i + 1]) * s).toFixed(1)}`);
    const [cx, cy] = p[0].split(' ');
    return svg('svg', { class: 'mini', viewBox: `0 0 ${w} ${hh}`, 'aria-hidden': 'true' }, svg('path', { d: 'M' + p.join('L'), stroke: c, 'stroke-width': 3 }), svg('circle', { cx, cy, r: 3.5, fill: 'var(--tinta)' }));
};
const perfil = (e, c = 'var(--pi2)') => { const a = Math.min(...e), b = Math.max(a + 40, ...e), n = e.length - 1 || 1; return svg('svg', { class: 'pf', viewBox: '0 0 200 26', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { d: `M0 26L${e.map((v, i) => `${((i / n) * 200).toFixed(1)} ${(24 - ((v - a) / (b - a)) * 21).toFixed(1)}`).join('L')}L200 26Z`, fill: c, opacity: 0.55 })); };
const mostra = (pts, n = 70) => { const k = Math.max(1, Math.floor(pts.length / n)); return pts.filter((_, i) => i % k === 0 || i === pts.length - 1); };

/* ---- Navegació i full del mòbil ---- */
const SEC = [['inici', 'Inici'], ['ruta', 'Ruta', 'planifica'], ['rutes', 'Rutes'], ['eines', 'Eines', 'eina'], ['diari', 'Diari'], ['ajustos', 'Ajustos']];
const carril = () => {
    const act = ['volta', 'anar'].includes(on) ? 'inici' : on === 'compara' ? 'ruta' : on;
    $('#carril').replaceChildren(h('div', { class: 'marca' }, h('img', { src: 'icona.svg', alt: 'Traça' })), ...SEC.map(([k, t, i]) => h('button', { class: 'n n-' + k, 'aria-current': k === act ? 'page' : null, onclick: () => { if (on === k && mob()) return obert(estatFull() === 'baix' ? 'mig' : estatFull() === 'mig' ? 'alt' : 'mig'); T.vista(k); } }, ic(i || k), t)), ...(T.grava.estat && on !== 'grava' ? [h('button', { class: 'n gravant', onclick: () => T.vista('grava') }, ic('grava'), 'Gravant')] : []));
};
const alçada = () => innerHeight - $('#carril').offsetHeight - 66, estatFull = () => $('#plafo').dataset.o || 'mig';
let tm = 0;
/* El mapa acaba on comença el full: així sempre se'n veu tota l'àrea útil. */
const obert = (q) => {
    const p = $('#plafo'), H = alçada(), te = (on === 'ruta' || on === 'grava') && !/sensecinta|planificant/.test(document.documentElement.className), curt = innerHeight < 620;
    p.dataset.o = q;
    const px = Math.round(q === 'alt' ? H : q === 'mig' ? Math.min(H, Math.max(curt ? 250 : 320, H * (on === 'grava' ? 0.5 : 0.56))) : Math.min(H, te ? 214 : 118)), peu = Math.max(0, Math.min(px, H * 0.62) - 18), vell = parseFloat($('#escena').style.getPropertyValue('--peu')) || 0;
    p.style.setProperty('--obert', px + 'px');
    const posa = () => { $('#escena').style.setProperty('--peu', peu + 'px'); };
    clearTimeout(tm); if (peu <= vell || matchMedia('(prefers-reduced-motion:reduce)').matches) posa(); else tm = setTimeout(posa, 260);
};
W.obert = obert;
W.es = (p) => on === 'ruta' && par.pest === p;
/* Deixa veure el mapa quan una acció del plafó hi té efecte. */
W.veuMapa = () => { if (mob() && estatFull() === 'alt') obert('mig'); };
const PLA = { inici: 'mig', ruta: 'mig', rutes: 'mig', volta: 'mig', anar: 'mig', compara: 'mig', grava: 'mig', eines: 'alt', diari: 'alt', ajustos: 'alt' };
T.vista = (v, p = {}, o) => {
    if (T.grava.estat && v !== 'grava' && ['volta', 'anar'].includes(v)) { A.diu('Acaba primer la sortida que estàs gravant.'); v = 'grava'; }
    const abans = on; net?.(); net = null;
    if (v !== on || !p.pest) par = {};
    on = v; par = { ...par, ...p };
    /* Mentre es planifica o es grava, la ruta oberta s'aparta perquè no confongui. */
    const ap = v === 'volta' || v === 'anar' || (v === 'grava' && !T.grava.dades()?.ruta);
    document.documentElement.classList.toggle('planificant', ap); if (ap) T.mapa.dibuixa(false);
    T.mapa.apartada = ap || v === 'rutes' || v === 'diari' || v === 'compara'; T.cinta.fixa(null);
    if (v !== 'rutes' && v !== 'diari') T.mapa.biblioteca(null);
    document.documentElement.dataset.vista = v; if (abans !== v) $('#avisos').replaceChildren();
    carril(); if (mob()) obert(o || PLA[v]);
    pinta(); $('#vista').scrollTop = 0; barraEdicio();
    T.mapa.gl?.resize(); T.mapa.pinta(); if (!ap) T.cinta.pinta();
    if (v === 'ruta' && abans !== 'ruta' && abans !== 'grava' && !T.mapa.dibuixant()) setTimeout(() => on === 'ruta' && T.mapa.enquadra(), mob() ? 300 : 30);
};
W.repinta = (q) => {
    if (q === 'mode') { barraEdicio(); if (on !== 'ruta') return; }
    if (q === 'bib' && !['inici', 'rutes', 'diari'].includes(on)) return;
    if ((q === 'mapa' || q === 'tema' || q === 'capes') && on !== 'ajustos') return;
    if (q === 'lloc' && on !== 'inici') return;
    if (['volta', 'anar', 'grava', 'eines', 'compara'].includes(on)) return;
    if (q === 'tot' && !['ruta', 'inici'].includes(on)) return;
    if (q === 'tot') { barraEdicio(); if (mob()) obert(estatFull()); }
    const af = document.activeElement; if ($('#vista').contains(af) && (af.tagName === 'TEXTAREA' || (af.tagName === 'INPUT' && /text|search|number/.test(af.type))) && q !== 'tot') return;
    const s = $('#vista').scrollTop, sel = '#vista .xips, #vista .hores', xs = [...document.querySelectorAll(sel)].map((e) => e.scrollLeft); pinta(); $('#vista').scrollTop = s;
    [...document.querySelectorAll(sel)].forEach((e, i) => (e.scrollLeft = xs[i] || 0));
};
/* Barra d'edició damunt del mapa: les ordres de dibuix són on es dibuixa. */
const barraEdicio = () => {
    const el = $('#edicio'), e = T.etapa(), si = T.mapa.dibuixant() && !!e; el.hidden = !si; if (!si) return;
    const [pd, pr] = T.potDesfer(), te = plena(e), b = (i, t, f, x) => h('button', { onclick: f, 'aria-label': t, title: t, class: 'b-' + i, ...x }, ic(i), h('span', {}, t));
    el.replaceChildren(h('p', {}, !e.pts.length ? 'Toca el mapa on vols començar' : !te ? 'Ara toca on vols anar' : 'Toca per allargar. Arrossega per canviar.'),
        h('div', {}, h('select', { 'aria-label': 'Com hi vas', onchange: (ev) => A.mode(ev.target.value) }, ...Object.entries(G.activitats).map(([k, a]) => h('option', { value: k, selected: k === e.mode }, a.nom))), b('desfes', 'Desfés', () => T.desfes(), { disabled: !pd }), b('refes', 'Refés', () => T.refes(), { disabled: !pr }), b('volta', 'Tanca la volta', A.tornaInici, { disabled: !te }), h('button', { class: 'fet', onclick: () => { A.fes('dibuixa'); if (mob()) obert('mig'); } }, ic('ok'), 'Fet')));
};
const VIS = {};
const pinta = () => $('#vista').replaceChildren(...[VIS[on](par)].flat(3).filter(Boolean));
W.inicia = () => {
    document.querySelector('.lupa').append(ic('cerca'));
    const b = (f, t, i, x) => h('button', { 'data-fa': f, title: t, 'aria-label': t, ...x }, ic(i));
    $('#controls').append(h('div', { class: 'zoom' }, b('mes', 'Apropa', 'mes'), b('menys', 'Allunya', 'menys')), h('div', {}, b('soc', 'On soc', 'soc')), h('div', {}, b('mapes', 'Mapes i capes', 'capes'), b('tres', 'Relleu en 3D', 'tres', { 'aria-pressed': 'false' })));
    const lloc = () => { const c = $('#cinta'), d = T.visor || !mob() ? $('#escena') : $('#plafo'); if (c.parentElement !== d) d === $('#plafo') ? $('#nansa').after(c) : d.append(c); if (mob()) obert(estatFull()); else $('#escena').style.removeProperty('--peu'); T.mapa.gl.resize(); T.cinta.pinta(); };
    lloc(); let tr = 0; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(lloc, 80); });
    new ResizeObserver(() => T.mapa.gl.resize()).observe($('#mapa'));
    /* Arrossegar el full. */
    const n = $('#nansa'), p = $('#plafo'); let g = null;
    n.addEventListener('pointerdown', (e) => { g = { y: e.clientY, o: parseFloat(getComputedStyle(p).getPropertyValue('--obert')), m: 0 }; p.classList.add('arrossega'); n.setPointerCapture(e.pointerId); });
    n.addEventListener('pointermove', (e) => { if (!g) return; g.m = g.y - e.clientY; p.style.setProperty('--obert', Math.max(80, Math.min(alçada(), g.o + g.m)) + 'px'); });
    const fi = () => { if (!g) return; const v = g.o + g.m, H = alçada(), m = g.m; g = null; p.classList.remove('arrossega'); const o = p.dataset.o; if (Math.abs(m) < 6) return obert(o === 'baix' ? 'mig' : o === 'mig' ? 'alt' : 'baix'); obert(m > 40 && o === 'baix' ? (v > H * 0.7 ? 'alt' : 'mig') : m < -40 && o === 'alt' ? (v < H * 0.35 ? 'baix' : 'mig') : v > H * 0.75 ? 'alt' : v > H * 0.36 ? 'mig' : 'baix'); };
    n.addEventListener('pointerup', fi); n.addEventListener('pointercancel', fi);
};
const cap = (t, ...x) => h('div', { class: 'cap' }, h('button', { class: 'rod', 'aria-label': 'Torna', onclick: () => T.vista('inici') }, ic('enrere')), h('h1', {}, t), ...x);
const xip = (t, pres, f, i) => h('button', { class: 'xip', 'aria-pressed': String(!!pres), onclick: f }, i ? ic(i) : null, t);
const activitats = (v, f, recta) => h('div', { class: 'xips' }, ...Object.entries(G.activitats).filter(([k, a]) => a.perfil || recta).map(([k, a]) => xip(a.nom, k === v, () => f(k), k)));

/* ---- Inici ---- */
let tl = null;
const avui = () => {
    const p = S.lloc || { x: 1.75, y: 41.7 }, c = h('canvas', {}), d = G.dia(Date.now(), p.y, p.x), hh = new Date().getHours(), resta = d.pon && (d.pon - Date.now()) / 1000;
    const t2 = h('span', {}), salut = hh < 6 ? 'Bona nit' : hh < 14 ? 'Bon dia' : hh < 21 ? 'Bona tarda' : 'Bona nit';
    const llum = Date.now() < d.surt ? `El sol surt a les ${T.hora(d.surt)}` : resta > 0 ? `Et queden ${T.durada(resta)} de llum` : 'Ja s’ha post el sol';
    const el = h('button', { id: 'avui', 'aria-label': 'El dia d’avui', onclick: () => { if (!S.lloc || !tl) pensa(async () => { await A.ubica(); tl = null; W.repinta('lloc'); }); } }, c, h('div', { class: 't' }, h('b', {}, salut), h('span', {}, llum), h('br'), t2));
    const dib = () => {
        const w = el.clientWidth, H = el.clientHeight; if (!w) return; const q = Math.min(2, devicePixelRatio || 1); c.width = w * q; c.height = H * q; const g = c.getContext('2d'); g.scale(q, q);
        const z = new Date().setHours(0, 0, 0, 0), X = (ms) => ((ms - z) / 864e5) * w, base = H - 46, alt = (ms) => G.sol(ms, p.y, p.x), Y = (a) => base - (a / 75) * (H - 88), w0 = tl?.w;
        for (let x = 0; x < w; x += 3) { const a = alt(z + (x / w) * 864e5), [r, v, b] = T.cinta.color(a), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgb(${r * 0.72 | 0},${v * 0.78 | 0},${b * 0.86 | 0})`); gr.addColorStop(1, `rgb(${r},${v},${b})`); g.fillStyle = gr; g.fillRect(x, 0, 4, H); }
        g.beginPath(); for (let x = 0; x <= w; x += 3) g.lineTo(x, Math.min(H, Y(alt(z + (x / w) * 864e5)))); g.strokeStyle = '#ffffffb0'; g.lineWidth = 2; g.setLineDash([2, 6]); g.stroke(); g.setLineDash([]);
        g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= w + 6; x += 6) g.lineTo(x, base + 6 - Math.max(0, Math.sin(x / 47) * 9 + Math.sin(x / 19 + 2) * 5 + Math.sin(x / 110 + 1) * 14)); g.lineTo(w + 6, H); g.fillStyle = '#123d36'; g.fill();
        const nx = X(Date.now()), na = alt(Date.now()); g.fillStyle = '#ffffff40'; g.fillRect(nx - 1, 0, 2, H); if (na > -1) { g.fillStyle = '#ffe9a855'; g.beginPath(); g.arc(nx, Y(na), 19, 0, 7); g.fill(); g.fillStyle = '#ffdf6b'; g.beginPath(); g.arc(nx, Y(na), 11, 0, 7); g.fill(); }
        g.font = '650 13px Hanken'; g.fillStyle = '#fff'; g.textAlign = 'center';
        for (let k = 3; k < 24; k += 3) { const x = (k / 24) * w; let s = `${k} h`; if (w0) { const i = Math.round(((z + k * 36e5) / 1000 - w0.time[0]) / 3600), v = w0.temperature_2m[i]; if (v != null) { g.font = '750 15px Hanken'; g.fillText(`${Math.round(v)}°`, x, H - 23); } } g.font = '550 13px Hanken'; g.fillText(s, x, H - 7); }
    };
    if (!S.lloc) t2.textContent = 'Toca per veure el temps d’on ets';
    else if (tl) { const i = Math.round((Date.now() / 1000 - tl.w.time[0]) / 3600), pl = []; for (let k = i; k < i + 12; k++) if ((tl.w.precipitation_probability[k] || 0) >= 40) { pl.push(k); break; } t2.textContent = `${Math.round(tl.w.temperature_2m[i])}° i ${T.meteo.cel(tl.w.weather_code[i])}${pl[0] > i ? ` · pluja cap a les ${T.hora(tl.w.time[pl[0]] * 1000)}` : pl.length ? '' : ' · sense pluja'}`; }
    else V.tempsLloc(S.lloc).then((w) => { if (!w?.time) throw 0; tl = { w }; if (on === 'inici') W.repinta('lloc'); }, () => (t2.textContent = '')).catch(() => {});
    requestAnimationFrame(dib); return el;
};
const quan = (r) => new Date(r.feta || r.creat).toLocaleDateString('ca', { day: 'numeric', month: 'short', year: new Date(r.feta || r.creat).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
const fitxa = (r, act) => h('div', { class: 'fitxa' + (act || r.id === W.sel ? ' act' : ''), 'data-id': r.id, onmouseenter: () => (on === 'rutes' || on === 'diari') && !mob() && T.mapa.biblioteca(W.filtre, r.id) }, h('button', { class: 'obre', 'aria-label': `Obre ${r.nom}`, onclick: () => (r.id === S.rid && S.et.some(plena) ? T.vista('ruta') : A.obreRuta(r.id)) }, forma(r.mini, 76, 66), h('span', { style: 'min-width:0' }, h('b', {}, r.nom), h('span', { class: 'd' }, `${T.num(r.km, 1)} km · +${T.num(r.puja)} m · ${T.durada(r.temps)}`), h('span', { class: 'd' }, `${r.feta ? '✓ ' : ''}${quan(r)}${r.n > 1 ? ` · ${r.n} etapes` : ''}`))), h('button', { class: 'rod', 'aria-label': `Opcions de ${r.nom}`, onclick: (ev) => menuRuta(r, ev.currentTarget) }, ic('punts')));
const menuRuta = (r, el) => obreMenu(el, op(r.fav ? 'Treu de preferides' : 'Marca com a preferida', () => T.bib.canvia(r.id, { fav: !r.fav })), op(r.feta ? 'Marca com a pendent' : 'Ja l’he feta', () => T.bib.canvia(r.id, { feta: r.feta ? null : Date.now() })), op('Fes-ne una còpia', () => pensa(async () => { await T.desaAra(); const q = await T.bib.llegeix(r.id); await T.bib.afegeix(q.et, `${r.nom} (còpia)`); })), h('hr'), op('Elimina-la', () => full(h('h2', {}, `Vols eliminar «${r.nom}»?`), h('p', {}, 'S’esborrarà d’aquest navegador i no es podrà recuperar.'), h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => { $('#full').close(); T.bib.treu(r.id); } }, 'Elimina-la'), tanca('No, deixa-la'))), { perill: true }));
VIS.inici = () => {
    const l = T.bib.index, te = S.et.some(plena), act = l.find((r) => r.id === S.rid), altres = l.filter((r) => r !== act).slice(0, 3);
    const q = h('input', { type: 'text', placeholder: 'On vols anar?', 'aria-label': 'On vols anar?', enterkeyhint: 'search', maxlength: 120 });
    const vés = () => { const t = q.value.trim(); if (!t) return T.vista('anar'); const o = T.ordres.entén(t); if (o) return o.fes(); T.vista('anar', { text: t }); };
    q.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); vés(); } };
    const a = (i, t, d, f, c) => h('button', { class: 'accio' + (c ? ' ' + c : ''), onclick: f }, h('i', {}, ic(i)), h('span', {}, h('b', {}, t), h('small', {}, d)));
    return [avui(), h('div', { class: 'desti' }, q, h('button', { 'aria-label': 'Busca el camí', onclick: vés }, ic('fletxa'))),
        h('div', { class: 'accions' }, a('volta', 'Fes una volta', 'Surts i tornes al mateix lloc', () => T.vista('volta')), a('grava', 'Grava ara', 'Amb el GPS del mòbil', () => A.grava(), 'viu'), a('llapis', 'Dibuixa', 'Tocant el mapa', async () => { if (te) await A.novaRuta(); A.fes('dibuixa'); }), a('obre', 'Obre un fitxer', 'GPX, FIT, TCX, KML', () => A.fes('obre'))),
        ...(act && te ? [h('h2', {}, 'Continua amb'), fitxa(act, true)] : []),
        ...(altres.length ? [h('div', { class: 'cap' }, h('h2', { style: 'flex:1' }, 'Últimes rutes'), h('button', { class: 'enllac', onclick: () => T.vista('rutes') }, 'Totes')), h('div', { class: 'llista' }, ...altres.map((r) => fitxa(r)))] : []),
        h('button', { class: 'bt ple', onclick: () => T.vista('eines') }, ic('eina'), 'Totes les eines'), h('button', { class: 'bt ple', onclick: () => T.vista('ajustos') }, ic('ajustos'), 'Ajustos')];
};

/* ---- Fer una volta ---- */
const RB = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
const vv = { per: 'km', km: 10, h: 2, rumb: null, cims: 'igual', o: null, nom: '', res: null, k: 0, cerca: 0, ok: 0 };
VIS.volta = (p) => {
    if (p.p) { vv.o = p.p; vv.nom = 'El punt del mapa'; delete p.p; vv.res = null; }
    if (p.km) { vv.per = 'km'; vv.km = p.km; delete p.km; } if (p.mode) { S.mode = p.mode; delete p.mode; }
    if (S.mode === 'recta') S.mode = 'peu';
    net = () => { clearTimeout(vv.t); vv.cerca++; vv.busca = false; T.mapa.zona(null); T.mapa.propostes([]); T.mapa.pins([]); vv.res = null; };
    const max = /bici|carretera|gravel/.test(S.mode) ? 150 : S.mode === 'btt' ? 80 : 40;
    if (vv.per === 'km') vv.km = Math.min(vv.km, Math.max(max, vv.km));
    const re = () => { const s = $('#vista').scrollTop; pinta(); $('#vista').scrollTop = s; };
    const orig = () => vv.o || S.lloc || T.mapa.centre(), kmV = () => (vv.per === 'km' ? vv.km : V.kmDe(vv.h * 3600, S.mode, null));
    const alMapa = () => { T.mapa.pins([{ ...orig(), text: 'Sortida', color: '#123d36', mou: (q) => { vv.o = q; vv.nom = 'El punt del mapa'; canvi(); re(); } }]); T.mapa.zona(vv.res?.length ? null : orig(), kmV(), vv.rumb); };
    /* Qualsevol canvi es veu de seguida; si ja hi havia propostes, se'n busquen de noves. */
    const canvi = () => { const tenia = vv.res?.length || vv.busca; vv.cerca++; vv.busca = false; vv.res = null; T.mapa.propostes([]); alMapa(); clearTimeout(vv.t); if (tenia) vv.t = setTimeout(() => on === 'volta' && busca(), 700); };
    alMapa();
    const aqui = () => pensa(async () => { const q = await A.ubica(); vv.o = q; vv.nom = 'On soc ara'; if (on === 'volta') { canvi(); re(); } });
    const n = vv.per === 'km' ? vv.km : vv.h, gran = h('div', { class: 'gran' }), posa = (v) => gran.replaceChildren(vv.per === 'km' ? T.num(v) : T.durada(v * 3600).replace(/ h 00$/, ' h'), vv.per === 'km' ? h('small', {}, 'km') : ''); posa(n);
    const rosa = svg('svg', { class: 'rosa', viewBox: '-60 -60 120 120', role: 'group', 'aria-label': 'Direcció' });
    RB.forEach((t, i) => { const a = ((i * 45 - 22.5 - 90) * Math.PI) / 180, b = a + Math.PI / 4, m = (a + b) / 2, q = vv.rumb === i * 45, f = () => { vv.rumb = q ? null : i * 45; canvi(); re(); }; const w = svg('path', { d: `M${19 * Math.cos(a)} ${19 * Math.sin(a)}L${57 * Math.cos(a)} ${57 * Math.sin(a)}A57 57 0 0 1 ${57 * Math.cos(b)} ${57 * Math.sin(b)}L${19 * Math.cos(b)} ${19 * Math.sin(b)}A19 19 0 0 0 ${19 * Math.cos(a)} ${19 * Math.sin(a)}`, class: q ? 'on' : '', tabindex: 0, role: 'button', 'aria-pressed': q, 'aria-label': t }); w.onclick = f; w.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; const x = svg('text', { x: 40 * Math.cos(m), y: 40 * Math.sin(m) + 4, class: q ? 'on' : '' }); x.textContent = t; rosa.append(w, x); });
    const busca = () => pensa(async () => {
        if (!vv.o) { try { const q = await A.ubica(); vv.o = q; vv.nom = 'On soc ara'; } catch { vv.o = T.mapa.centre(); vv.nom = 'El centre del mapa'; A.diu('No sé on ets: surto del centre del mapa. Pots canviar-ho a «Des d’on».'); } }
        const id = ++vv.cerca, mode = S.mode, mida = vv.per === 'km' ? vv.km : vv.h * 3600, mes = vv.per === 'km' ? V.llarg : (pts) => G.calcula({ pts, mode }, S.ritme).temps;
        vv.res = []; vv.busca = true; T.mapa.propostes([]); alMapa(); re();
        const ini = Math.random() * 360, rs = vv.rumb != null ? [0, -22, 22, 40, -40] : [0, 72, 144, 216, 288]; let er;
        for (const d of rs) {
            if (vv.cerca !== id) return;
            try { const q = await V.volta(vv.o, mida, (vv.rumb ?? ini) + d, mode, mes), c = G.calcula({ pts: q.pts, mode }, S.ritme), m = mes(q.pts); if (vv.cerca !== id) return; if (Math.abs(m - mida) / mida < 0.45 && q.rep < 0.6) { vv.res.push({ ...q, c, err: Math.abs(m - mida) / mida }); } } catch (e) { er = e; if (/connectar/.test(e.message)) break; }
            const cl = (x) => x.err * 1.4 + x.rep + (vv.cims === 'pla' ? x.c.puja / x.c.km / 40 : vv.cims === 'cims' ? -x.c.puja / x.c.km / 60 : 0);
            vv.res.sort((a, b) => cl(a) - cl(b)); vv.k = 0; T.mapa.propostes(vv.res.slice(0, 3), 0); T.mapa.zona(null); if (vv.res.length === 1) { W.veuMapa(); T.mapa.enquadra(vv.res); } if (vv.res.length) re();
        }
        if (vv.cerca !== id) return; vv.busca = false; vv.res = vv.res.slice(0, 3); if (!vv.res.length) { vv.res = null; re(); throw er && !/recta|unir/.test(er.message) ? er : new Error('No he trobat cap volta d’aquesta mida des d’aquí. Prova una altra distància o un altre punt de sortida.'); }
        T.mapa.propostes(vv.res, 0); T.mapa.enquadra(vv.res); re(); { const a = $('#propostes'); if (a) $('#vista').scrollTo({ top: a.offsetTop - $('#vista').offsetTop - 8, behavior: 'smooth' }); }
    });
    if (p.ja) { delete p.ja; setTimeout(busca, 0); }
    const q = h('input', { class: 'camp', type: 'text', placeholder: 'Poble, carrer, refugi…', 'aria-label': 'Des d’on surts', enterkeyhint: 'search', value: vv.nom }), tr = h('div', {});
    q.onfocus = () => q.select(); q.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); const t = q.value.trim(); if (t) pensa(async () => { const l = await V.lloc(t, T.mapa.centre()); tria(tr, l, (x) => { vv.o = { x: x.x, y: x.y }; vv.nom = x.nom; canvi(); re(); }); }); } };
    const C = ['#e0242f', '#1769e0', '#8a3fd1'];
    return [cap('Fes una volta'), activitats(S.mode, (k) => { S.mode = k; T.avisa('ajust'); canvi(); re(); }),
        h('div', { class: 'caixa' }, h('div', { class: 'seg' }, ...[['km', 'Per quilòmetres'], ['h', 'Per temps']].map(([k, t]) => h('button', { 'aria-pressed': String(vv.per === k), onclick: () => { vv.per = k; canvi(); re(); } }, t))), gran, vv.per === 'km' ? h('input', { type: 'range', min: 2, max: Math.max(max, vv.km), step: 1, value: vv.km, 'aria-label': 'Quilòmetres', oninput: (e) => { posa((vv.km = +e.target.value)); canvi(); }, onchange: re }) : h('input', { type: 'range', min: 0.5, max: 8, step: 0.25, value: vv.h, 'aria-label': 'Hores', oninput: (e) => { posa((vv.h = +e.target.value)); canvi(); }, onchange: re })),
        h('div', { class: 'caixa' }, h('h3', {}, 'Des d’on'), q, tr, h('div', { class: 'fila' }, h('button', { class: 'bt petit', onclick: aqui }, ic('soc'), 'On soc'), h('button', { class: 'bt petit', onclick: () => { A.diu('Toca el mapa on vols començar.'); if (mob()) obert('baix'); T.mapa.demana((x) => { vv.o = x; vv.nom = 'El punt del mapa'; if (mob()) obert('mig'); canvi(); re(); }); } }, ic('aqui'), 'Tria-ho al mapa'))),
        h('div', { class: 'caixa dos' }, h('div', { style: 'display:grid;gap:9px' }, h('h3', {}, 'Terreny'), ...[['pla', 'Com més pla, millor'], ['igual', 'M’és igual'], ['cims', 'Amb pujades']].map(([k, t]) => h('label', { class: 'tick', style: 'min-height:32px' }, h('input', { type: 'radio', name: 'cims', checked: vv.cims === k, style: 'width:20px;height:20px;accent-color:var(--foc)', onchange: () => { vv.cims = k; canvi(); re(); } }), t))), h('div', { style: 'display:grid;gap:7px;text-align:center' }, h('h3', {}, 'Cap a on'), rosa, h('span', { class: 'nota' }, vv.rumb == null ? 'On sigui' : 'Toca’l per treure’l'))),
        h('div', { class: vv.res?.length ? '' : 'fix' }, h('button', { class: 'bt ple' + (vv.res?.length ? '' : ' fort'), style: 'min-height:54px;font-size:17px', disabled: !!vv.busca, onclick: () => { clearTimeout(vv.t); busca(); } }, ic('volta'), vv.busca ? 'Buscant voltes…' : vv.res ? 'Busca’n unes altres' : 'Busca voltes')),
        ...(vv.res?.length ? [h('h2', { id: 'propostes' }, 'Tria la que més t’agradi'), h('div', { class: 'llista' }, ...vv.res.slice(0, 3).map((r, i) => h('button', { class: 'proposta', style: `--c:${T.colors[(i + 3) % 6]}`, 'aria-pressed': String(i === vv.k), onclick: () => { vv.k = i; T.mapa.propostes(vv.res.slice(0, 3), i); T.mapa.enquadra([vv.res[i]]); re(); } }, forma(mostra(r.pts).flatMap((z) => [z.x, z.y]), 92, 82, T.colors[(i + 3) % 6]), h('div', { style: 'min-width:0' }, h('b', {}, `${T.num(r.c.km, 1)} km`), h('span', {}, `${T.durada(r.c.temps)} · +${T.num(r.c.puja)} m`), h('br'), h('span', { class: 'sub' }, r.rep < 0.05 ? 'Sense repetir camí' : `Repeteix un ${T.num(r.rep * 100)} % del camí`), perfil(mostra(r.c.e, 60)))))),
            h('button', { class: 'bt fort ple', style: 'min-height:54px;font-size:17px', disabled: vv.busca, onclick: () => { const r = vv.res[vv.k], n = vv.nom && !/^(On soc|El punt|El centre)/.test(vv.nom) ? `Volta des de ${vv.nom}` : `Volta de ${T.num(r.c.km)} km`; A.posaRuta({ nom: n, mode: S.mode, pts: T.mapa.marca(r.pts) }); } }, ic('ok'), 'Tria aquesta volta')] : [])];
};
const tria = (el, l, f) => { if (!l.length) { el.replaceChildren(h('p', { class: 'nota' }, 'No s’ha trobat cap lloc amb aquest nom.')); return; } el.replaceChildren(h('div', { class: 'trobats', style: 'margin:0' }, ...l.map((x) => h('button', { onclick: () => f(x) }, h('b', {}, x.nom), h('span', {}, x.tot.split(',').slice(1, 4).join(',')))))); };

/* ---- Anar a un lloc ---- */
const an = { l: [null, null], res: null, k: 0, txt: ['', ''], n: 0 };
VIS.anar = (p) => {
    if (p.text) { const t = p.text; an.l = [an.l[0] && an.txt[0] !== 'On soc ara' ? an.l[0] : null, null]; an.txt = [an.l[0] ? an.txt[0] : '', t]; an.res = null; delete p.text; setTimeout(() => { pensa(async () => { const l = await V.lloc(t, S.lloc || T.mapa.centre()); const f = (x) => { posa(1, { x: x.x, y: x.y }, x.nom); if (!an.l[0]) A.ubica().then((q) => posa(0, q, 'On soc ara'), () => A.diu('Digues des d’on surts.')); }; if (l.length === 1) f(l[0]); else tria($('#vista .parades').lastElementChild, l, f); }); }, 0); }
    if (p.fi) { an.l = [an.l[0], p.fi]; an.txt = [an.txt[0], 'El punt del mapa']; an.res = null; delete p.fi; if (!an.l[0]) setTimeout(() => aqui(0), 0); else setTimeout(calcula, 0); }
    net = () => { an.n++; T.mapa.propostes([]); T.mapa.pins([]); an.res = null; };
    const re = () => { const s = $('#vista').scrollTop; pinta(); $('#vista').scrollTop = s; };
    T.mapa.pins(an.l.map((q, i) => q && { ...q, text: String.fromCharCode(65 + i), color: i === an.l.length - 1 ? '#d9410f' : '#123d36', mou: (n) => posa(i, n, 'El punt del mapa') }).filter(Boolean));
    const posa = (i, q, t) => { an.l[i] = q; an.txt[i] = t; an.res = null; re(); if (an.l.every(Boolean)) calcula(); else T.mapa.vola(q); };
    function aqui(i) { pensa(async () => { const q = await A.ubica(); posa(i, q, 'On soc ara'); }); }
    function calcula() { pensa(async () => {
        const via = an.l.filter(Boolean), id = ++an.n, mode = S.mode; if (via.length < 2) return;
        const km = via.slice(1).reduce((a, q, i) => a + G.dist(via[i], q) / 1000, 0); if (km > 300) throw new Error('Aquests llocs són massa lluny per calcular-ho d’un sol cop.');
        an.res = []; const r = [];
        for (let i = 0; i < (G.activitats[mode].perfil ? 3 : 1); i++) { let pts; try { pts = await V.ruta(via, mode, i); } catch (e) { if (!i) { an.res = null; throw e; } continue; } if (id !== an.n) return; const c = G.calcula({ pts, mode }, S.ritme); if (r.some((x) => Math.abs(x.c.km - c.km) < 0.01 * c.km + 0.05 && Math.abs(x.c.puja - c.puja) < 20)) continue; r.push({ pts, c }); an.res = r; an.k = 0; T.mapa.propostes(r, 0); if (r.length === 1) { W.veuMapa(); T.mapa.enquadra(r); } re(); } const t = $('#camins'); if (t && id === an.n) $('#vista').scrollTo({ top: t.offsetTop - $('#vista').offsetTop - 8, behavior: 'smooth' });
    }); }
    return [cap('Vés a un lloc'), activitats(S.mode, (k) => { S.mode = k; T.avisa('ajust'); re(); calcula(); }, true),
        h('div', { class: 'caixa' }, h('div', { class: 'parades' }, ...an.l.flatMap((q, i) => {
            const tr = h('div', {}), n = an.l.length, c = h('input', { class: 'camp', type: 'text', value: an.txt[i] || '', placeholder: i === 0 ? 'Des d’on surts' : i === n - 1 ? 'On vols arribar' : 'Passant per…', 'aria-label': i === 0 ? 'Sortida' : i === n - 1 ? 'Arribada' : `Parada ${i}`, enterkeyhint: 'search' });
            c.onfocus = () => c.select(); c.oninput = () => (an.txt[i] = c.value); c.onkeydown = (e) => { if (e.key === 'Enter' && c.value.trim()) { e.preventDefault(); pensa(async () => { const l = await V.lloc(c.value.trim(), an.l.find(Boolean) || T.mapa.centre()); if (l.length === 1) posa(i, { x: l[0].x, y: l[0].y }, l[0].nom); else tria(tr, l, (x) => posa(i, { x: x.x, y: x.y }, x.nom)); }); } };
            return [h('div', { class: 'parada' }, h('i', { style: i === n - 1 ? 'background:var(--foc)' : '' }, String.fromCharCode(65 + i)), c, h('button', { class: 'rod', 'aria-label': 'Opcions de la parada', onclick: (ev) => obreMenu(ev.currentTarget, op('On soc ara', () => aqui(i)), op('Tria-ho al mapa', () => { A.diu('Toca el mapa.'); if (mob()) obert('baix'); T.mapa.demana((x) => { if (mob()) obert('mig'); posa(i, x, 'El punt del mapa'); }); }), ...(n > 2 ? [op('Treu aquesta parada', () => { an.l.splice(i, 1); an.txt.splice(i, 1); re(); calcula(); }, { perill: true })] : [])) }, ic('punts'))), tr];
        })), h('p', { class: 'nota' }, 'Escriu un nom i prem Retorn, toca els tres punts, o arrossega les marques del mapa.'), h('div', { class: 'fila' }, h('button', { class: 'bt petit', disabled: an.l.length > 8, onclick: () => { an.l.splice(-1, 0, null); an.txt.splice(-1, 0, ''); re(); } }, ic('mes'), 'Parada'), h('button', { class: 'bt petit', onclick: () => { an.l.reverse(); an.txt.reverse(); re(); calcula(); } }, ic('inverteix'), 'Inverteix'), an.l.every(Boolean) ? h('button', { class: 'bt petit', onclick: () => { an.l.push({ x: an.l[0].x, y: an.l[0].y }); an.txt.push(an.txt[0]); re(); calcula(); } }, ic('volta'), 'I torna') : null)),
        ...(an.res?.length ? [h('h2', { id: 'camins' }, an.res.length > 1 ? 'Quin camí prefereixes?' : 'El teu camí'), h('div', { class: 'llista' }, ...an.res.map((r, i) => h('button', { class: 'proposta', style: `--c:${T.colors[(i + 3) % 6]}`, 'aria-pressed': String(i === an.k), onclick: () => { an.k = i; T.mapa.propostes(an.res, i); T.mapa.enquadra([an.res[i]]); re(); } }, forma(mostra(r.pts).flatMap((z) => [z.x, z.y]), 92, 82, T.colors[(i + 3) % 6]), h('div', { style: 'min-width:0' }, h('b', {}, `${T.num(r.c.km, 1)} km`), h('span', {}, `${T.durada(r.c.temps)} · +${T.num(r.c.puja)} m`), perfil(mostra(r.c.e, 60)))))), h('button', { class: 'bt pi ple', style: 'min-height:54px;font-size:17px', onclick: () => { const c = (t) => (!t || /^(On soc|El punt)/.test(t) ? null : t), a = c(an.txt[0]), b = c(an.txt.at(-1)); const r = an.res[an.k]; A.posaRuta({ nom: a && b && a !== b ? `${a} – ${b}` : b ? `Fins a ${b}` : 'Ruta nova', mode: S.mode, pts: T.mapa.marca(r.pts), wps: an.l.slice(1, -1).map((q, i) => q && { x: q.x, y: q.y, nom: an.txt[i + 1] || `Parada ${i + 1}` }).filter(Boolean) }); } }, ic('ok'), 'Fes servir aquest camí')] : [])];
};

/* ---- Comparar alternatives ---- */
VIS.compara = (p) => {
    if (!p.l) { setTimeout(() => T.vista('ruta'), 0); return []; }
    net = () => T.mapa.propostes([]); T.mapa.propostes(p.l, p.k);
    return [h('div', { class: 'cap' }, h('button', { class: 'rod', 'aria-label': 'Torna a la ruta', onclick: () => T.vista('ruta') }, ic('enrere')), h('h1', {}, 'Quin camí prefereixes?')),
        h('div', { class: 'llista' }, ...p.l.map((o, i) => { const c = G.calcula({ pts: o.pts, mode: p.mode }, S.ritme), as = o.pts.some((x) => x.s) ? T.lents.reparteix(T.lents.totes.ferm, { pts: o.pts, mode: p.mode }).find((x) => x.nom.startsWith('Asfalt'))?.pc || 0 : null; return h('button', { class: 'proposta', style: `--c:${T.colors[(i + 3) % 6]}`, 'aria-pressed': String(i === p.k), onclick: () => { p.k = i; T.mapa.enquadra([o]); pinta(); } }, forma(mostra(o.pts).flatMap((z) => [z.x, z.y]), 92, 82, T.colors[(i + 3) % 6]), h('div', { style: 'min-width:0' }, h('b', {}, o.nom), h('span', {}, `${T.num(c.km, 1)} km · +${T.num(c.puja)} m · ${T.durada(c.temps)}`), as != null ? h('span', { class: 'sub', style: 'display:block' }, `Asfalt: ${T.num(as)} %`) : null, perfil(mostra(c.e, 60)))); })),
        h('div', { class: 'fix' }, h('button', { class: 'bt fort ple gros', onclick: () => { const o = p.l[p.k], k = p.k, id = p.id; T.vista('ruta'); if (k) { T.mapa.canviaPer(id, o.pts); T.mapa.enquadra(); } } }, ic('ok'), p.k ? 'Tria aquest camí' : 'Deixa-la com està'))];
};

/* ---- Sortida en directe ---- */
let dg = null;
W.dades = (tot) => { if (on !== 'grava') return tot && carril(); if (tot || !dg) return pinta(); const d = T.grava.dades(); if (!d) return; dg(d); };
VIS.grava = () => {
    const d = T.grava.dades(); if (!d) { dg = null; setTimeout(() => T.vista('inici'), 0); return []; }
    const x = (t, u) => { const v = h('dd', {}, '–'); return [h('div', {}, h('dt', {}, t), v), (a) => v.replaceChildren(a, u ? h('small', {}, ' ' + u) : '')]; };
    const est = h('div', { class: 'estat' }), avis = h('div', { class: 'avisat', hidden: true }), guia = h('div', { class: 'guia' });
    const D = x('Distància', 'km'), P = x('Temps'), Q = x(S.mode === 'correr' ? 'Ritme' : 'Velocitat', S.mode === 'correr' ? '/km' : 'km/h'), U = x('Pujada', 'm'), E = x('Altitud', 'm'), F = x('Falten', 'km'), Y = x('Per pujar', 'm'), Z = x('Arribada'), r = !!d.ruta;
    dg = (k) => {
        est.className = 'estat ' + k.estat; est.replaceChildren(h('i', {}), { cerca: 'Buscant el GPS…', grava: r ? 'Seguint la ruta i gravant' : 'Gravant', pausa: 'En pausa' }[k.estat], h('span', {}, k.ac ? `± ${T.num(k.ac)} m` : ''));
        avis.hidden = !k.avis; if (k.avis) avis.replaceChildren(ic('info'), k.avis);
        D[1](T.num(k.d, 2)); const s = Math.floor(k.temps), H = Math.floor(s / 3600); P[1](`${H ? H + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(H ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`);
        Q[1](S.mode === 'correr' ? (k.v > 2 ? `${Math.floor(60 / k.v)}:${String(Math.floor((3600 / k.v) % 60)).padStart(2, '0')}` : '–') : T.num(k.v, 1)); U[1](T.num(k.puja)); E[1](k.e != null ? T.num(k.e) : '–');
        if (r) { guia.className = 'guia' + (k.fora ? ' fora' : ''); guia.textContent = k.text || 'Esperant la primera posició…'; F[1](k.falta != null ? T.num(k.falta, 1) : '–'); Y[1](k.queda != null ? T.num(k.queda) : '–'); Z[1](k.eta ? T.hora(k.eta) : '–'); }
    };
    dg(d);
    return [est, r ? guia : null, avis, h('dl', { class: 'xifres viu' }, D[0], P[0], ...(r ? [F[0], Z[0]] : [Q[0], U[0]])),
        h('div', { class: 'botons' }, h('button', { class: 'bt gros', onclick: T.grava.pausa }, ic(d.estat === 'pausa' ? 'play' : 'pausa'), d.estat === 'pausa' ? 'Continua' : 'Pausa'), h('button', { class: 'bt fort gros', onclick: T.grava.acaba }, ic('atura'), 'Acaba')),
        d.segueix ? null : h('button', { class: 'bt pi ple', onclick: T.grava.centra }, ic('soc'), 'Torna a centrar-me al mapa'),
        h('dl', { class: 'xifres' }, ...(r ? [Q[0], U[0], Y[0]] : [E[0]])),
        d.n ? null : activitats(S.mode, (k) => { S.mode = k; T.avisa('ajust'); pinta(); }),
        h('p', { class: 'nota' }, 'Deixa la pantalla encesa: els navegadors aturen el GPS quan es bloqueja el mòbil. Si passa, en tornar continuo des d’on siguis.'), h('button', { class: 'bt ple', onclick: A.sos }, ic('sos'), 'SOS: on soc i 112')];
};

/* ---- La ruta ---- */
const PEST = [['resum', 'Resum', 'text'], ['sortida', 'Preparar', 'motxilla'], ['aprop', 'A prop', 'aqui'], ['analisi', 'Dades', 'dades'], ['eines', 'Canviar', 'eina']];
VIS.ruta = (p) => {
    const e = T.etapa();
    if (!e) return [h('h1', {}, 'Encara no hi ha cap ruta oberta'), h('p', { class: 'sub' }, 'Quan en facis o n’obris una, aquí veuràs el camí, el temps, què tens a prop i com canviar-la.'), h('button', { class: 'bt fort ple gros', onclick: () => T.vista('volta') }, ic('volta'), 'Fes una volta'), h('button', { class: 'bt ple gros', onclick: () => T.vista('anar') }, ic('ab'), 'Vés a un lloc'), h('button', { class: 'bt ple gros', onclick: () => A.fes('dibuixa') }, ic('llapis'), 'Dibuixa-la'), T.bib.index.length ? h('button', { class: 'bt ple gros', onclick: () => T.vista('rutes') }, ic('rutes'), 'Obre’n una de les meves') : null];
    const pl = S.et.filter(plena), dib = T.mapa.dibuixant(), r = T.bib.index.find((x) => x.id === S.rid), [pd, pr] = T.potDesfer();
    const nom = h('input', { class: 'nomruta', value: S.nom || e.nom, 'aria-label': 'Nom de la ruta', maxlength: 80 }); nom.onkeydown = (ev) => ev.key === 'Enter' && nom.blur(); nom.onchange = () => { const v = nom.value.trim(); if (!v) return; S.nom = v; if (S.et.length === 1) S.et[0].nom = v; T.avisa(); };
    const dt = (n, v, u) => h('div', {}, h('dt', {}, n), h('dd', {}, v, u ? h('small', {}, ' ' + u) : null)), b = (i, t, f, x = {}) => h('button', { onclick: f, ...x }, ic(i), t);
    const fav = r ? h('button', { class: 'rod', 'aria-label': 'Preferida', 'aria-pressed': String(!!r.fav), onclick: async () => { await T.bib.canvia(r.id, { fav: !r.fav }); W.repinta('tot'); } }, ic('estrella')) : null;
    if (!pl.length || (dib && !plena(e))) return [h('div', { class: 'cap' }, nom), h('p', { style: 'font-size:17px' }, dib ? (e.pts.length ? 'Ara toca el mapa on vols anar. El camí ressegueix els senders.' : 'Toca el mapa on vols començar.') : 'Aquesta ruta encara és buida.'), dib ? null : h('button', { class: 'bt fort ple gros', onclick: () => A.fes('dibuixa') }, ic('llapis'), 'Dibuixa')];
    const act = plena(e) ? e : pl[0], cs = S.totes && pl.length > 1 ? pl.map(T.calc) : [T.calc(act)], sm = (k) => cs.reduce((a, c) => a + c[k], 0), pe = p.pest || 'resum';
    const capR = [h('div', { class: 'cap' }, nom, fav), h('dl', { class: 'xifres' }, dt('Distància', T.num(sm('km'), 1), 'km'), dt('Pujada', T.num(sm('puja')), 'm'), dt('Durada', T.durada(sm('temps')))),
        h('div', { class: 'accions4' }, b('guia', 'Comença', () => A.guia(), { class: 'p' }), b(dib ? 'ok' : 'llapis', dib ? 'Fet' : 'Edita', () => A.fes('dibuixa'), { 'aria-pressed': String(dib) }), b('comparteix', 'Envia', (ev) => obreMenu(ev.currentTarget, op('Copia un enllaç', A.comparteix), op('Avisa algú del meu pla', A.avisaAlgu), op('Posa el mapa al teu web', A.incrusta), op('Quadern per imprimir', A.quadern))), b('desa', 'Baixa', () => A.exporta(S.et))),
        h('div', { class: 'pest', role: 'tablist' }, ...PEST.map(([k, t, i]) => h('button', { role: 'tab', 'aria-selected': String(k === pe), onclick: () => { T.vista('ruta', { pest: k }, mob() ? (estatFull() === 'baix' ? 'mig' : estatFull()) : null); } }, ic(i), t)))];
    return [...capR, ...PES[pe](act, p)];
};
const PES = {};
PES.resum = (e) => {
    const c = T.calc(e), r = T.bib.index.find((x) => x.id === S.rid), q = A.energia(e);
    return [h('div', { class: 'caixa' }, ...A.textRelat(e).map((t) => h('p', {}, t)), h('div', { class: 'fila' }, h('button', { class: 'bt petit', onclick: () => A.copia(A.textRelat(e).join('\n\n'), 'Text copiat.') }, ic('copia'), 'Copia el text'), r ? h('button', { class: 'bt petit', 'aria-pressed': String(!!r.feta), onclick: async () => { await T.bib.canvia(r.id, { feta: r.feta ? null : Date.now() }); W.repinta('tot'); A.diu(r.feta ? 'Torna a estar pendent.' : 'Apuntada al diari.'); } }, ic('ok'), r.feta ? 'Feta' : 'Ja l’he feta') : null)),
        h('div', { class: 'cap' }, h('h2', { style: 'flex:1' }, S.et.length > 1 ? `${S.et.length} etapes` : 'Etapes'), S.et.filter(plena).length > 1 ? h('button', { class: 'bt petit', 'aria-pressed': String(S.totes), onclick: () => { S.totes = !S.totes; T.avisa(); } }, 'Tot seguit') : null, h('button', { class: 'rod', 'aria-label': 'Afegeix una etapa', onclick: () => A.fes('nova') }, ic('mes'))),
        h('div', { class: 'llista' }, ...S.et.map((x) => { const k = plena(x) ? T.calc(x) : null; return h('div', { class: 'etapa' + (x.id === S.activa ? ' act' : '') + (x.vis ? '' : ' fora'), style: `--c:${T.colors[x.color]}` }, h('i', {}), h('button', { class: 'obre', onclick: () => { if (S.activa !== x.id) { S.activa = x.id; T.cinta.fixa(null); T.mapa.aprop([]); if (T.mapa.dibuixant()) T.mapa.dibuixa(true); T.avisa(); } W.veuMapa(); T.mapa.enquadra([x]); } }, h('b', {}, x.nom), h('span', {}, k ? `${T.num(k.km, 1)} km · +${T.num(k.puja)} m · ${T.durada(k.temps)}` : 'Buida')), h('button', { class: 'rod', style: 'border:0', 'aria-label': `Opcions de ${x.nom}`, onclick: (ev) => { S.activa = x.id; A.menuEtapa(x, ev.currentTarget); } }, ic('punts'))); })),
        h('div', { class: 'cap' }, h('h2', { style: 'flex:1' }, 'Punts i fotos'), h('button', { class: 'bt petit', onclick: () => $('#fotos').click() }, ic('foto'), 'Fotos')),
        e.wps.length ? h('div', { class: 'caixa', style: 'gap:0;padding:6px 16px' }, ...e.wps.map((w) => [c.d[G.proper(e.pts, w)] / 1000, w]).sort((a, b) => a[0] - b[0]).map(([k, w]) => h('button', { class: 'lloc', onclick: (ev) => { W.veuMapa(); T.mapa.vola(w); A.menuPunt(e, w, ev.currentTarget); } }, w.foto ? h('img', { src: w.foto, alt: '', style: 'width:38px;height:38px;border-radius:9px;object-fit:cover' }) : h('i', { style: `--c:${T.colors[e.color]}` }, ic('aqui')), h('span', { style: 'min-width:0;color:inherit;font-size:16px' }, h('b', {}, w.nom)), h('span', {}, `km ${T.num(k, 1)}`)))) : h('p', { class: 'nota' }, 'Clica la cinta o el botó dret del mapa per posar-hi un punt.'),
        h('div', { class: 'caixa' }, h('dl', { class: 'xifres' }, ...[['Baixada', T.num(c.baixa), 'm'], ['Cim', c.alt ? T.num(c.e[c.max]) : '–', 'm'], ['Energia', T.num(q.kcal), 'kcal']].map(([a, b, u]) => h('div', {}, h('dt', {}, a), h('dd', { style: 'font-size:20px' }, b, h('small', {}, ' ' + u)))))),
        r ? h('label', { style: 'display:grid;gap:6px;font-weight:650' }, 'Notes', (() => { const t = h('textarea', { class: 'camp', rows: 3, placeholder: 'On vas aparcar, amb qui hi anaves, què repetiries…' }, r.nota || ''); t.onchange = () => T.bib.canvia(r.id, { nota: t.value }); return t; })()) : null];
};
PES.sortida = (e) => {
    const c = T.calc(e), t0 = T.sortida(e), d = new Date(t0), iso = d.toLocaleDateString('sv'), n = S.et.filter(plena).indexOf(e), m = T.meteo.per(e), v = m && T.meteo.valora(e, t0), u = e.pts.at(-1), sol = G.dia(t0, u.y, u.x), fi = t0 + c.temps * 1000, mot = A.motxilla(e), out = [];
    if (c.gravat) out.push(h('div', { class: 'caixa' }, h('h3', {}, `Feta el ${d.toLocaleDateString('ca', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`), h('p', { class: 'sub' }, `De les ${T.hora(t0)} a les ${T.hora(fi)}.`), h('button', { class: 'bt', onclick: () => { T.fita(); T.etapa(e.id).pts = e.pts.map(({ t, ...p }) => p); T.avisa(); } }, 'Planifica-la de nou')));
    else {
        const dia = h('input', { type: 'date', value: iso }); dia.onchange = () => { if (!dia.value) return; const q = new Date(dia.value + 'T00:00'); q.setDate(q.getDate() - n); S.dia = q.toLocaleDateString('sv'); T.avisa(); };
        out.push(h('div', { class: 'caixa' }, h('div', { class: 'camps' }, h('label', {}, 'Dia', dia), h('label', {}, 'Surts a les', h('input', { type: 'time', value: S.surt, onchange: (ev) => ev.target.value && A.surt(ev.target.value) }))), h('div', { style: 'display:grid;gap:7px' }, h('h3', {}, 'El teu ritme'), h('div', { class: 'seg' }, ...[[0.75, 'Tranquil'], [1, 'Normal'], [1.25, 'Lleuger'], [1.5, 'Ràpid']].map(([k, t]) => h('button', { 'aria-pressed': String(S.ritme === k), onclick: () => { S.ritme = k; T.avisa(); } }, t)))),
            h('p', { style: 'font-size:17px' }, 'Arribes cap a les ', h('b', {}, T.hora(fi)), sol.pon ? (fi > sol.pon ? `, ${T.durada((fi - sol.pon) / 1000)} després de la posta.` : `, amb ${T.durada((sol.pon - fi) / 1000)} de llum de marge.`) : '.'),
            h('button', { class: 'bt fort ple', onclick: A.millorHora }, ic('calendari'), 'Troba el millor moment')));
    }
    out.push(h('div', { class: 'cap' }, h('h2', { style: 'flex:1' }, 'El temps durant la ruta'), h('button', { class: 'bt petit', 'aria-pressed': String(!!m), onclick: A.temps }, m ? 'Amaga’l' : 'Mostra’l')));
    if (m) {
        const hs = m.d.map((q, i) => { const k = G.cerca(c.d, q), ms = t0 + c.t[k] * 1000, w = T.meteo.a(e, q, ms); if (!w) return null; const s = G.sol(ms, e.pts[k].y, e.pts[k].x), [r, g, b] = T.cinta.color(s).map((x) => Math.round(x * 0.62)), n = T.meteo.cel(w.codi); return h('button', { class: 'hora', style: `background:rgb(${r},${g},${b})`, onclick: () => { T.cinta.fixa(k); W.veuMapa(); T.mapa.vola(e.pts[k]); } }, T.hora(ms), ic({ tempesta: 'tempesta', neu: 'neu', pluja: 'pluja', boira: 'boira', ennuvolat: 'nuvol', serè: s > 0 ? 'sol' : 'lluna' }[n] || 'clar'), h('b', {}, `${Math.round(w.t)}°`), `${Math.round(w.pp)} %`, h('span', {}, `${Math.round(w.v)} km/h`), h('span', {}, `km ${T.num(q / 1000, 1)}`)); }).filter(Boolean);
        out.push(hs.length ? h('div', { class: 'hores' }, ...hs) : h('p', { class: 'nota' }, 'La previsió només arriba a 16 dies vista.'));
        if (v) out.push(h('div', { class: 'avisat' + (v.que.length ? '' : ' be') }, ic(v.que.length ? 'info' : 'ok'), v.que.length ? `Compte: ${v.que.join(', ')}.` : 'Bones condicions durant tota la ruta.'));
    }
    const nou = h('input', { class: 'camp', type: 'text', placeholder: 'Afegeix-hi alguna cosa', maxlength: 60, 'aria-label': 'Afegeix a la motxilla' }); nou.onkeydown = (ev) => { if (ev.key === 'Enter' && nou.value.trim()) { S.motPropi = [...S.motPropi, nou.value.trim()]; T.avisa(); } };
    const fets = mot.filter((x) => S.mot[x.id]).length;
    out.push(h('div', { class: 'cap' }, h('h2', { style: 'flex:1' }, 'La motxilla'), h('span', { class: 'sub' }, `${fets} de ${mot.length}`)), h('div', { class: 'caixa motx', style: 'gap:0;padding:8px 16px 14px' }, ...mot.map((x) => h('label', { class: 'tick', style: 'min-height:52px' }, h('input', { type: 'checkbox', checked: !!S.mot[x.id], onchange: (ev) => { S.mot = { ...S.mot, [x.id]: ev.target.checked }; T.avisa(); } }), h('span', { style: 'flex:1' }, x.t, x.per ? h('small', {}, x.per) : null), x.propi != null ? h('button', { class: 'rod', style: 'border:0', 'aria-label': `Treu ${x.t}`, onclick: () => { S.motPropi = S.motPropi.filter((_, i) => i !== x.propi); T.avisa(); } }, ic('tanca')) : null)), h('div', { style: 'margin-top:12px' }, nou), fets ? h('button', { class: 'enllac', style: 'margin-top:12px;justify-self:start', onclick: () => { S.mot = {}; T.avisa(); } }, 'Desmarca-ho tot') : null),
        h('h2', {}, 'Abans de sortir'), h('div', { class: 'eines' }, ...[['persona', 'Avisa algú', A.avisaAlgu], ['offline', 'Baixa el mapa', A.offline], ['transport', 'Com arribar-hi', comArribar], ['sos', 'SOS', A.sos]].map(([i, t, f]) => eina([i, t, '', f]))));
    return out;
};
PES.aprop = (e, p) => {
    const l = T.aprop || [], mena = l[0]?.mena || p.mena;
    return [h('p', { class: 'sub' }, 'Què vols trobar al llarg de la ruta?'), h('div', { class: 'xips salta' }, ...Object.entries(V.menes).map(([k, m]) => xip(m.nom, k === mena && l.length, () => { if (k === mena && l.length) { T.mapa.aprop([]); T.cinta.pinta(); p.mena = null; return W.repinta('tot'); } A.aprop(k); }, m.ic))),
        l.length ? h('div', { class: 'caixa', style: 'gap:0;padding:6px 16px' }, ...l.slice(0, 60).map((q) => h('div', { class: 'lloc' }, h('i', { style: `--c:${V.menes[q.mena].c}` }, ic(V.menes[q.mena].ic)), h('button', { style: 'text-align:left;min-width:0', onclick: () => { W.veuMapa(); T.cinta.fixa(G.proper(e.pts, q)); T.mapa.vola(q); } }, h('b', {}, q.nom), h('span', {}, `km ${T.num(q.km, 1)} · a ${T.num(G.dist(q, e.pts[G.proper(e.pts, q)]))} m del camí`)), h('button', { class: 'rod', 'aria-label': `Afegeix ${q.nom} a la ruta`, onclick: () => { T.fita(); const x = T.etapa(e.id); x.wps = [...x.wps, { id: T.id(), x: q.x, y: q.y, nom: q.nom }]; T.avisa(); A.diu(`«${q.nom}» afegit a la ruta.`); } }, ic('mes'))))) : null,
        l.length ? null : h('p', { class: 'nota' }, 'Les dades són d’OpenStreetMap. Que una font hi surti no vol dir que ragi: porta aigua de reserva.')];
};
PES.analisi = (e) => [h('div', { class: 'caixa', style: 'gap:14px' }, ...A.nodesAnalisi(e)), h('button', { class: 'bt ple', onclick: (ev) => A.lents(ev.currentTarget) }, ic('lent'), 'Pinta la ruta amb aquestes dades')];
/* [icona, nom, què fa, acció, cal ruta?, surt a «Canviar»?] */
const CAT = () => [
    ['Planificar', [['volta', 'Fes una volta', 'Circular, per quilòmetres o temps', () => T.vista('volta')], ['ab', 'Vés a un lloc', 'Amb parades i alternatives', () => T.vista('anar')], ['llapis', 'Dibuixa una ruta', 'Tocant el mapa', async () => { if (S.et.some(plena)) await A.novaRuta(); A.fes('dibuixa'); }], ['obre', 'Obre fitxers', 'GPX, FIT, TCX, KML, GeoJSON', () => A.fes('obre')], ['grava', 'Grava una sortida', 'Amb el GPS', () => A.grava()]]],
    ['El camí', [['llapis', 'Edita el camí', 'Allarga’l o arrossega’l', () => A.fes('dibuixa'), 1, 1], ['compara', 'Altres camins', 'Compara fins a quatre opcions', () => A.alternatives(), 1, 1], ['inverteix', 'Inverteix', 'Fes-la al revés', () => A.inverteix(), 1, 1], ['tornada', 'Anada i tornada', 'Torna pel mateix camí', () => A.anadaTornada(), 1, 1], ['volta', 'Tanca la volta', 'Torna a l’inici', () => A.tornaInici(), 1, 1], ['tisores', 'Divideix-la', 'En etapes de durada semblant', () => divideix(), 1, 1], ['uneix', 'Uneix etapes', 'Totes en una de sola', () => A.uneixTotes(), 1, 1], ['etapes', 'Afegeix una etapa', 'A la ruta oberta', () => A.fes('nova'), 1, 1]]],
    ['Preparar la sortida', [['nuvol', 'El temps', 'A cada punt i a cada hora', () => { T.vista('ruta', { pest: 'sortida' }); if (!T.meteo.per(T.etapa())) A.temps(); }, 1], ['calendari', 'Quan hi vaig?', 'El millor dia i la millor hora', () => A.millorHora(), 1], ['motxilla', 'La motxilla', 'Què has de dur', () => T.vista('ruta', { pest: 'sortida' }), 1], ['transport', 'Com arribar-hi', 'Obre Google Maps', () => comArribar(), 1], ['rellotge', 'Afegeix-la al calendari', 'Amb hores i enllaç', () => ics(), 1], ['offline', 'Baixa el mapa', 'Per anar sense cobertura', () => A.offline(), 1], ['persona', 'Avisa algú', 'On vas i quan tornes', () => A.avisaAlgu(), 1], ['sos', 'SOS', 'On soc i 112', () => A.sos()]]],
    ['A prop de la ruta', Object.entries(V.menes).map(([k, m]) => [m.ic, m.nom, m.un, () => A.aprop(k), 1])],
    ['Dades', [['dades', 'Anàlisi completa', 'Ferm, pujades, zones, quilòmetres', () => T.vista('ruta', { pest: 'analisi' }), 1], ['lent', 'Acoloreix la ruta', 'Pendent, ferm, pulsacions…', (b) => A.lents(b), 1], ['reconeix', 'Reconeix els camins', 'Ferm d’una ruta importada', () => A.reconeix(), 1, 1], ['altitud', 'Corregeix l’altitud', 'Amb el model del terreny', () => A.altitud(), 1, 1], ['neteja', 'Neteja el GPS', 'Treu salts i aturades', () => A.neteja(), 1, 1], ['goma', 'Esborra una zona', 'Marca-la al mapa', () => { W.veuMapa(); if (mob()) obert('baix'); A.goma(); }, 1, 1], ['alleuja', 'Alleugereix-la', 'Menys punts, mateixa forma', () => A.alleuja(), 1, 1]]],
    ['Mapa', [['capes', 'Tria el mapa', 'Topogràfic, ortofoto, ciclista…', (b) => A.mapes(b)], ['tres', 'Relleu en 3D', 'Activa’l o desactiva’l', () => { A.fes('tres'); W.veuMapa(); }], ['mapesc', 'Capa pròpia', 'WMS o tessel·les', () => A.capaPropia()], ['historial', 'Totes les meves rutes', 'Al mapa, alhora', () => { S.histo = !S.histo; T.avisa(); W.veuMapa(); A.diu(S.histo ? 'Totes les teves rutes són al mapa. Toca’n una per obrir-la.' : 'Al mapa només hi ha la ruta oberta.'); }], ['foto', 'Fotos al mapa', 'Les que porten ubicació', () => $('#fotos').click(), 1]]],
    ['Compartir', [['enllac', 'Copia un enllaç', 'La ruta va dins l’adreça', () => A.comparteix(), 1], ['desa', 'Baixa la ruta', 'GPX, TCX, KML, GeoJSON, CSV', () => A.exporta(S.et), 1], ['imprimeix', 'Quadern imprès', 'Mapa, perfil i horari', () => A.quadern(), 1], ['web', 'Posa-la al teu web', 'Codi per incrustar', () => A.incrusta(), 1], ['copia', 'Còpia de seguretat', 'De totes les rutes', () => A.copiaSeg()]]],
];
const comArribar = () => { const q = T.etapa().pts[0]; h('a', { href: `https://www.google.com/maps/dir/?api=1&destination=${q.y.toFixed(5)},${q.x.toFixed(5)}`, target: '_blank', rel: 'noopener' }).click(); };
const eina = ([i, n, d, f, cal]) => { const no = cal && !plena(T.etapa()); return h('button', { class: 'eina' + (no ? ' no' : ''), onclick: (ev) => { ev.stopPropagation(); if (no) return A.diu('Primer obre o fes una ruta.'); f(ev.currentTarget); } }, h('i', {}, ic(i)), h('span', {}, h('b', {}, n), h('small', {}, no ? 'Cal una ruta oberta' : d))); };
let qe = '';
VIS.eines = () => {
    const L = h('div', { style: 'display:grid;gap:18px' }), pinta1 = () => { const q = T.ordres.pla(qe), g = CAT().map(([t, l]) => [t, l.filter((x) => !q || T.ordres.pla(`${x[1]} ${x[2]} ${t}`).includes(q))]).filter(([, l]) => l.length); L.replaceChildren(...(g.length ? g.map(([t, l]) => h('section', { class: 'grup' }, h('h2', {}, t), h('div', { class: 'eines' }, ...l.map(eina)))) : [h('p', { class: 'sub' }, 'No hi ha cap eina amb aquest nom.')])); };
    pinta1(); return [h('div', { class: 'cap' }, h('h1', {}, 'Eines'), h('button', { class: 'rod', 'aria-label': 'Ajustos', title: 'Ajustos', onclick: () => T.vista('ajustos') }, ic('ajustos'))), h('input', { class: 'camp', type: 'search', value: qe, placeholder: 'Què vols fer?', 'aria-label': 'Busca una eina', oninput: (e) => { qe = e.target.value; pinta1(); } }), L];
};
PES.eines = () => [h('div', { class: 'eines' }, ...CAT().flatMap(([, l]) => l).filter((x) => x[5]).map(eina)), h('button', { class: 'bt ple', onclick: () => T.vista('eines') }, 'Totes les eines')];
const divideix = () => { const n = h('input', { class: 'camp', type: 'number', min: 2, max: 30, value: 2, 'aria-label': 'Nombre d’etapes' }); full(h('h2', {}, 'En quantes etapes?'), h('p', {}, 'Es reparteix en parts de durada semblant, una per dia. Per triar el punt exacte, clica la cinta.'), n, h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => { const k = Math.round(+n.value); if (!(k >= 2 && k <= 30)) return n.focus(); $('#full').close(); A.divideixEn(k); T.vista('ruta', { pest: 'resum' }); } }, 'Divideix-la'), tanca('Cancel·la'))); };
/* Esdeveniment de calendari amb l'enllaç a la ruta. */
const ics = () => pensa(async () => {
    const l = S.et.filter(plena), f = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ''), es = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), u = location.origin + location.pathname + '#r' + (await G.empaqueta(l));
    const plega = (s) => s.replace(/(.{60})(?=.)/gu, '$1\r\n '), t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Traca//CA', ...l.flatMap((e) => { const t0 = T.sortida(e); return ['BEGIN:VEVENT', `UID:${T.id()}${Date.now()}@traca`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(t0)}`, `DTEND:${f(t0 + T.calc(e).temps * 1000)}`, `SUMMARY:${es(e.nom)}`, `GEO:${e.pts[0].y.toFixed(5)};${e.pts[0].x.toFixed(5)}`, `DESCRIPTION:${es(A.textRelat(e).join('\n\n') + '\n\n' + u)}`, 'END:VEVENT']; }), 'END:VCALENDAR'].map(plega).join('\r\n');
    const b = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })), a = h('a', { href: b, download: 'ruta.ics' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(b), 5000);
});

/* ---- Les meves rutes ---- */
const ptsDe = (r) => { const p = []; for (let i = 0; i < r.mini.length; i += 2) p.push({ x: r.mini[i], y: r.mini[i + 1] }); return { pts: p }; };
const veuTot = (ids) => { const l = T.bib.index.filter((r) => ids.includes(r.id)); if (l.length) T.mapa.enquadra(l.map(ptsDe)); };
/* Tocar una ruta al mapa la marca a la llista, i a l'inrevés. */
W.triaRuta = (id) => { W.sel = id; T.mapa.biblioteca(W.filtre, id); const r = T.bib.index.find((x) => x.id === id); if (!r) return; pinta(); T.mapa.enquadra([ptsDe(r)]); const f = $(`#vista [data-id="${id}"]`); f?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };

const fr = { q: '', f: 'totes', o: 'data' };
VIS.rutes = () => {
    const L = h('div', { class: 'llista' }), n = h('span', { class: 'sub' });
    const llista = () => { const q = T.ordres.pla(fr.q); let l = T.bib.index.filter((r) => (!q || T.ordres.pla(r.nom + ' ' + r.nota).includes(q)) && (fr.f === 'totes' || (fr.f === 'fav' && r.fav) || (fr.f === 'feta' && r.feta) || (fr.f === 'pend' && !r.feta) || (fr.f === 'volta' && r.volta) || r.mode === fr.f)); const k = { data: (r) => -(r.feta || r.creat), km: (r) => -r.km, puja: (r) => -r.puja, curta: (r) => r.km }[fr.o]; l = l.sort((a, b) => k(a) - k(b)); W.filtre = l.map((r) => r.id); T.mapa.biblioteca(W.filtre, W.sel); n.textContent = `${l.length} ${l.length === 1 ? 'ruta' : 'rutes'} · ${T.num(l.reduce((a, r) => a + r.km, 0))} km`; L.replaceChildren(...l.map((r) => fitxa(r)), ...(l.length ? [] : [h('p', { class: 'sub' }, T.bib.index.length ? 'Cap ruta no coincideix amb la cerca.' : 'Aquí s’aniran desant totes les rutes que facis o obris.')])); };
    const md = [...new Set(T.bib.index.map((r) => r.mode))].filter((m) => G.activitats[m]); net = () => { W.sel = null; T.mapa.biblioteca(null); }; llista(); if (!par.vist) { par.vist = 1; setTimeout(() => on === 'rutes' && veuTot(W.filtre), mob() ? 300 : 30); }
    return [h('div', { class: 'cap' }, h('h1', {}, 'Les meves rutes'), h('button', { class: 'rod', 'aria-label': 'Obre fitxers', title: 'Obre fitxers', onclick: () => A.fes('obre') }, ic('obre')), h('button', { class: 'rod', 'aria-label': 'Veure-les totes al mapa', title: 'Veure-les totes al mapa', onclick: () => { W.sel = null; pinta(); W.veuMapa(); veuTot(W.filtre); } }, ic('rutes'))),
        h('input', { class: 'camp', type: 'search', placeholder: 'Busca pel nom o les notes', value: fr.q, 'aria-label': 'Busca', oninput: (e) => { fr.q = e.target.value; llista(); } }),
        h('div', { class: 'xips' }, ...[['totes', 'Totes'], ['fav', 'Preferides'], ['pend', 'Pendents'], ['feta', 'Fetes'], ['volta', 'Circulars'], ...md.map((m) => [m, G.activitats[m].nom])].map(([k, t]) => xip(t, fr.f === k, () => { fr.f = k; W.sel = null; par.vist = 0; pinta(); }))),
        h('div', { class: 'cap' }, h('div', { style: 'flex:1' }, n), h('select', { class: 'camp', style: 'width:auto;height:40px', 'aria-label': 'Ordre', onchange: (e) => { fr.o = e.target.value; llista(); } }, ...[['data', 'Més recents'], ['km', 'Més llargues'], ['curta', 'Més curtes'], ['puja', 'Més desnivell']].map(([k, t]) => h('option', { value: k, selected: fr.o === k }, t)))), L];
};

/* ---- Diari ---- */
VIS.diari = () => {
    const ara = new Date(), y = ara.getFullYear(), F = T.bib.index.filter((r) => r.feta).sort((a, b) => b.feta - a.feta), de = F.filter((r) => new Date(r.feta).getFullYear() === y), sm = (l, k) => l.reduce((a, r) => a + r[k], 0), km = sm(de, 'km'), pc = Math.min(100, (km / S.objectiu) * 100), me = Array(12).fill(0), di = {};
    de.forEach((r) => { const d = new Date(r.feta); me[d.getMonth()] += r.km; }); F.forEach((r) => { const k = new Date(r.feta).toLocaleDateString('sv'); di[k] = (di[k] || 0) + r.km; });
    W.filtre = F.map((r) => r.id); W.sel = null; T.mapa.biblioteca(W.filtre); net = () => T.mapa.biblioteca(null); if (!par.vist) { par.vist = 1; setTimeout(() => on === 'diari' && veuTot(W.filtre), mob() ? 300 : 30); }
    const mx = Math.max(1, ...me), any = [], d0 = new Date(ara); d0.setDate(d0.getDate() - 7 * 26 + (7 - ((ara.getDay() + 6) % 7)) - 0); d0.setHours(12); for (let i = 0; i < 26 * 7; i++) { const d = new Date(d0); d.setDate(d0.getDate() + i); const k = di[d.toLocaleDateString('sv')] || 0; any.push(h('i', { class: k > 20 ? 'f3' : k > 8 ? 'f2' : k ? 'f1' : '', style: d > ara ? 'visibility:hidden' : null, title: `${d.toLocaleDateString('ca', { day: 'numeric', month: 'long' })}: ${T.num(k, 1)} km` })); }
    const dies = Math.max(1, Math.ceil((ara - new Date(y, 0, 1)) / 864e5)), prev = (km / dies) * 365;
    const x = (a, b, u) => h('div', {}, h('dt', {}, a), h('dd', {}, b, u ? h('small', {}, ' ' + u) : null)), gran = (k, t, f) => { const r = F.reduce((a, q) => (!a || q[k] > a[k] ? q : a), null); return r && h('button', { class: 'lloc', onclick: () => A.obreRuta(r.id) }, h('i', { style: '--c:var(--pi2)' }, ic({ km: 'dist', puja: 'puja', temps: 'rellotge' }[k])), h('span', { style: 'min-width:0' }, t, h('b', { style: 'color:var(--tinta);font-size:16px' }, r.nom)), h('b', {}, f(r[k]))); };
    return [h('h1', {}, `El teu ${y}`), h('div', { class: 'caixa' }, h('dl', { class: 'xifres' }, x('Distància', T.num(km), 'km'), x('Pujada', T.num(sm(de, 'puja')), 'm'), x('Sortides', String(de.length))), h('div', { class: 'prog' }, h('i', { style: `width:${pc}%` })), h('p', { class: 'sub' }, `${T.num(pc)} % de l’objectiu de ${T.num(S.objectiu)} km. `, de.length > 2 && dies > 20 ? `A aquest ritme en faràs ${T.num(prev)}. ` : '', h('button', { class: 'enllac', onclick: () => T.vista('ajustos') }, 'Canvia’l'))),
        h('h2', {}, 'Mes a mes'), h('div', { class: 'caixa' }, h('div', { class: 'mesos' }, ...me.map((v, i) => h('div', { title: `${T.num(v)} km` }, h('i', { style: `height:${(v / mx) * 82}%` }), 'GFMAMJJASOND'[i])))),
        h('h2', {}, 'Els últims sis mesos'), h('div', { class: 'caixa' }, h('div', { class: 'any' }, ...any)),
        ...(F.length ? [h('h2', {}, 'Rècords'), h('div', { class: 'caixa', style: 'gap:0;padding:6px 16px' }, gran('km', 'La més llarga', (v) => `${T.num(v, 1)} km`), gran('puja', 'La que més puja', (v) => `${T.num(v)} m`), gran('temps', 'La més llarga en temps', T.durada)), h('h2', {}, 'Sortides'), h('div', { class: 'llista' }, ...F.slice(0, 40).map((r) => fitxa(r, r.id === S.rid)))] : [h('div', { class: 'avisat be' }, ic('info'), 'Obre els fitxers del teu rellotge, grava una sortida o marca una ruta com a feta, i sortirà aquí.')])];
};

/* ---- Ajustos ---- */
VIS.ajustos = () => {
    const nu = (k, a, b, u) => { const i = h('input', { type: 'number', min: a, max: b, value: S[k] }); i.onchange = () => { const v = +i.value; if (v >= a && v <= b) { S[k] = v; T.avisa('ajust'); } else i.value = S[k]; }; return h('label', {}, u, i); }, tk = (k, t, f) => h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: !!S[k], onchange: (e) => { S[k] = e.target.checked; T.avisa(f || 'ajust'); } }), t);
    const rest = h('input', { type: 'file', accept: '.json', hidden: true, onchange: (e) => e.target.files[0] && A.restaura(e.target.files[0]) }), et = S.tema || 'auto';
    return [h('h1', {}, 'Ajustos'), h('div', { class: 'caixa' }, h('h2', {}, 'Tu'), h('div', { class: 'camps' }, nu('pes', 30, 200, 'Pes (kg)'), nu('pols', 120, 230, 'Pulsacions màximes'), nu('objectiu', 10, 50000, 'Objectiu anual (km)')), h('p', { class: 'nota' }, 'Serveixen per calcular l’energia, les zones i el progrés. No surten del navegador.')),
        h('div', { class: 'caixa' }, h('h2', {}, 'Aparença'), h('div', { class: 'seg' }, ...[['auto', 'Automàtic'], ['clar', 'Clar'], ['fosc', 'Fosc']].map(([k, t]) => h('button', { 'aria-pressed': String(et === k), onclick: () => { S.tema = k === 'auto' ? null : k; A.aplicaTema(); T.avisa('tema'); } }, t)))),
        h('div', { class: 'caixa', style: 'gap:2px' }, h('h2', {}, 'Mapa i avisos'), tk('kms', 'Quilòmetres sobre la ruta', 'tot'), tk('lentMapa', 'Colors de la cinta també al mapa', 'tot'), tk('histo', 'Totes les meves rutes al mapa', 'tot'), tk('veu', 'Avisos de veu quan em guia'), h('div', { class: 'fila', style: 'margin-top:8px' }, h('button', { class: 'bt', onclick: (e) => { e.stopPropagation(); A.mapes(e.currentTarget); } }, ic('capes'), 'Mapes i capes'))),
        h('div', { class: 'caixa' }, h('h2', {}, 'Còpia de seguretat'), h('p', { class: 'sub' }, `Tens ${T.bib.index.length} rutes en aquest navegador. Si n’esborres les dades, es perden: fes-ne una còpia de tant en tant.`), h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: A.copiaSeg }, ic('desa'), 'Fes-ne una còpia'), h('button', { class: 'bt', onclick: () => rest.click() }, 'Recupera’n una'), rest)),
        h('button', { class: 'bt ple', onclick: A.ajuda }, ic('info'), 'Com funciona i d’on surten les dades')];
};
A.arrenca();
})();
