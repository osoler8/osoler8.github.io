/* Traça · vistes del plafó: inici, planificadors, ruta, rutes, diari i ajustos. */
(() => {
const S = T.estat, G = T.geo, V = T.serveis, A = T.app, { h, op, obreMenu, full, tanca, pensa, plena } = A.eines, $ = (s) => document.querySelector(s), ic = T.ic;
const W = (T.vistes = {});
let on = 'inici', par = {}, net = null; // vista activa, paràmetres i neteja en sortir
const mob = () => innerWidth < 900;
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
const SEC = [['inici', 'Inici'], ['ruta', 'Ruta', 'planifica'], ['rutes', 'Rutes'], ['diari', 'Diari'], ['ajustos', 'Ajustos']];
const carril = () => {
    const act = ['volta', 'anar'].includes(on) ? 'inici' : on;
    $('#carril').replaceChildren(h('div', { class: 'marca' }, h('img', { src: 'icona.svg', alt: 'Traça' })), ...SEC.map(([k, t, i]) => h('button', { class: 'n' + (k === 'ajustos' ? ' baix' : ''), 'aria-current': k === act ? 'page' : null, onclick: () => { if (on === k && mob()) return obert($('#plafo').dataset.o === 'baix' ? 'mig' : 'baix'); T.vista(k); } }, ic(i || k), t)));
};
const alçada = () => innerHeight - $('#carril').offsetHeight - 66;
const obert = (q) => {
    const p = $('#plafo'), H = alçada(), te = $('#plafo #cinta') && !/sensecinta|planificant/.test(document.documentElement.className);
    p.dataset.o = q; const px = q === 'alt' ? H : q === 'mig' ? Math.min(H, Math.max(300, H * 0.58)) : te ? 252 : 96;
    p.style.setProperty('--obert', px + 'px'); $('#escena').style.setProperty('--peu', Math.min(px, H * 0.6) + 'px');
};
W.obert = obert;
T.vista = (v, p = {}, o) => {
    net?.(); net = null;
    if (v !== on || !p.pest) par = {};
    on = v; par = { ...par, ...p }; carril();
    /* Mentre es planifica, la ruta oberta s'aparta perquè no confongui. */
    const pla = v === 'volta' || v === 'anar'; if (pla !== T.mapa.apartada) { T.mapa.apartada = pla; document.documentElement.classList.toggle('planificant', pla); if (pla) T.mapa.dibuixa(false); T.mapa.gl?.resize(); T.mapa.pinta(); if (!pla) T.cinta.pinta(); }
    /* La cinta va dins del full al mòbil i sota el mapa a l'ordinador. */
    pinta(); $('#vista').scrollTop = 0;
    if (mob()) requestAnimationFrame(() => obert(o || (v === 'ruta' ? 'mig' : v === 'inici' || v === 'rutes' || v === 'diari' || v === 'ajustos' ? 'alt' : 'mig')));
};
W.repinta = (q) => {
    if (q === 'mode' && on !== 'ruta') return;
    if (q === 'bib' && !['inici', 'rutes', 'diari'].includes(on)) return;
    if ((q === 'mapa' || q === 'tema' || q === 'capes') && on !== 'ajustos') return;
    if (q === 'lloc' && on !== 'inici') return;
    if (['volta', 'anar'].includes(on)) return;
    if (q === 'tot' && !['ruta', 'inici'].includes(on)) return;
    if ($('#vista').contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'range' && q === 'bib') return;
    const s = $('#vista').scrollTop, xs = [...document.querySelectorAll('#vista .xips, #vista .pest, #vista .hores')].map((e) => e.scrollLeft); pinta(); $('#vista').scrollTop = s;
    [...document.querySelectorAll('#vista .xips, #vista .pest, #vista .hores')].forEach((e, i) => (e.scrollLeft = xs[i] || 0));
};
const VIS = {};
const pinta = () => $('#vista').replaceChildren(...[VIS[on](par)].flat(3).filter(Boolean));
W.inicia = () => {
    document.querySelector('.lupa').append(ic('cerca'));
    const b = (f, t, i, x) => h('button', { 'data-fa': f, title: t, 'aria-label': t, ...x }, ic(i));
    $('#controls').append(h('div', { class: 'zoom' }, b('mes', 'Apropa', 'mes'), b('menys', 'Allunya', 'menys')), h('div', {}, b('soc', 'On soc', 'soc')), h('div', {}, b('mapes', 'Mapes i capes', 'capes'), b('tres', 'Relleu en 3D', 'tres', { 'aria-pressed': 'false' })));
    const lloc = () => { const c = $('#cinta'), d = T.visor || !mob() ? $('#escena') : $('#plafo'); if (c.parentElement !== d) d === $('#plafo') ? $('#nansa').after(c) : d.append(c); if (mob()) obert($('#plafo').dataset.o || 'mig'); T.mapa.gl.resize(); T.cinta.pinta(); };
    lloc(); addEventListener('resize', lloc);
    /* Arrossegar el full. */
    const n = $('#nansa'), p = $('#plafo'); let g = null;
    n.addEventListener('pointerdown', (e) => { g = { y: e.clientY, o: parseFloat(getComputedStyle(p).getPropertyValue('--obert')), m: 0 }; p.classList.add('arrossega'); n.setPointerCapture(e.pointerId); });
    n.addEventListener('pointermove', (e) => { if (!g) return; g.m = g.y - e.clientY; p.style.setProperty('--obert', Math.max(90, Math.min(alçada(), g.o + g.m)) + 'px'); });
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
        const z = new Date().setHours(0, 0, 0, 0), X = (ms) => ((ms - z) / 864e5) * w, base = H - 50, alt = (ms) => G.sol(ms, p.y, p.x), Y = (a) => base - (a / 75) * (H - 88), w0 = tl?.w;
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
const ART = {
    volta: '<path d="M-10 60C40 30 70 70 120 40S190 20 220 40M-10 85C50 60 80 95 130 66S200 50 220 62" stroke="#ffffff30" stroke-width="2"/><path d="M58 62C40 22 96 8 126 24s40 44 6 56-62 12-74-18z" stroke="#fff" stroke-width="6"/><circle cx="58" cy="62" r="8" fill="#ffd36e" stroke="#fff" stroke-width="4"/>',
    anar: '<path d="M-10 40C40 10 90 50 130 20S200 10 220 20M-10 70C40 46 100 84 140 52S200 50 220 58" stroke="#ffffff66" stroke-width="2"/><path d="M32 74c40 0 26-44 62-44s32 34 74-4" stroke="#123d36" stroke-width="6" stroke-dasharray="1 12"/><circle cx="32" cy="74" r="8" fill="#123d36"/><path d="M168 6c-10 0-16 7-16 16 0 11 16 22 16 22s16-11 16-22c0-9-6-16-16-16z" fill="#f04e23"/><circle cx="168" cy="22" r="6" fill="#fff"/>',
    dibuixa: '<path d="M-10 30C60 60 90 0 140 30S200 60 220 40M-10 60C60 90 90 34 140 62S200 90 220 72" stroke="#ffffff80" stroke-width="2"/><path d="M26 66c20-40 44-40 58-14s36 20 52-14" stroke="#8a3b00" stroke-width="6"/><path d="M134 40l26-32 16 13-26 32-19 6z" fill="#fff" stroke="#8a3b00" stroke-width="4"/>',
    obre: '<path d="M30 84V26h34l10 12h54v46z" fill="#ffffff90"/><path d="M58 70c14 0 10-20 26-20s12-14 30-14" stroke="#4a3cb0" stroke-width="6"/><circle cx="58" cy="70" r="6" fill="#4a3cb0"/><circle cx="114" cy="36" r="6" fill="#f04e23"/><path d="M160 20v40m-15-14l15 15 15-15" stroke="#4a3cb0" stroke-width="6"/>',
};
const rajola = (k, t, s, c, tx, f) => { const a = svg('svg', { class: 'art', viewBox: '0 0 200 120', preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' }); a.innerHTML = ART[k]; return h('button', { class: 'rajola', style: `--c:${c};--t:${tx}`, onclick: f }, a, h('b', {}, t), h('span', {}, s)); };
const quan = (r) => new Date(r.feta || r.creat).toLocaleDateString('ca', { day: 'numeric', month: 'short', year: new Date(r.feta || r.creat).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
const fitxa = (r, act) => h('div', { class: 'fitxa' + (act ? ' act' : '') }, h('button', { class: 'obre', 'aria-label': `Obre ${r.nom}`, onclick: () => (r.id === S.rid && S.et.some(plena) ? T.vista('ruta') : A.obreRuta(r.id)) }, forma(r.mini, 76, 66), h('span', { style: 'min-width:0' }, h('b', {}, r.nom), h('span', { class: 'd' }, `${T.num(r.km, 1)} km · +${T.num(r.puja)} m · ${T.durada(r.temps)}`), h('span', { class: 'd' }, `${r.feta ? '✓ ' : ''}${quan(r)}${r.n > 1 ? ` · ${r.n} etapes` : ''}`))), h('button', { class: 'rod', 'aria-label': `Opcions de ${r.nom}`, onclick: (ev) => menuRuta(r, ev.currentTarget) }, ic('punts')));
const menuRuta = (r, el) => obreMenu(el, op(r.fav ? 'Treu de preferides' : 'Marca com a preferida', () => T.bib.canvia(r.id, { fav: !r.fav })), op(r.feta ? 'Marca com a pendent' : 'Ja l’he feta', () => T.bib.canvia(r.id, { feta: r.feta ? null : Date.now() })), op('Fes-ne una còpia', () => pensa(async () => { await T.desaAra(); const q = await T.bib.llegeix(r.id); await T.bib.afegeix(q.et, `${r.nom} (còpia)`); })), h('hr'), op('Elimina-la', () => full(h('h2', {}, `Vols eliminar «${r.nom}»?`), h('p', {}, 'S’esborrarà d’aquest navegador i no es podrà recuperar.'), h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => { $('#full').close(); T.bib.treu(r.id); } }, 'Elimina-la'), tanca('No, deixa-la'))), { perill: true }));
VIS.inici = () => {
    const l = T.bib.index.slice(0, 4), te = S.et.some(plena);
    return [avui(), h('h2', {}, 'Què vols fer?'),
        h('div', { class: 'rajoles' },
            rajola('volta', 'Fer una volta', 'I tornes on has sortit', '#1c6b5c', '#fff', () => T.vista('volta')),
            rajola('anar', 'Anar a un lloc', 'Amb parades, si vols', '#a8d8ef', '#0d2f3f', () => T.vista('anar')),
            rajola('dibuixa', 'Dibuixar-la', 'Clic a clic al mapa', '#ffc46b', '#4a2500', async () => { if (te) await A.novaRuta(); A.fes('dibuixa'); }),
            rajola('obre', 'Obrir fitxers', 'GPX, FIT, TCX, KML…', '#cfc8f7', '#231a66', () => A.fes('obre')),
            h('button', { class: 'rajola ampla', style: '--c:var(--foc);--t:var(--sobre)', onclick: async () => { if (te) await A.novaRuta(); A.guia(); if (mob()) obert('baix'); } }, ic('grava'), h('div', {}, h('b', {}, 'Gravar una sortida ara'), h('span', {}, 'Amb el GPS del mòbil')))),
        ...(l.length ? [h('div', { class: 'cap' }, h('h2', { style: 'flex:1' }, 'Últimes rutes'), h('button', { class: 'enllac', onclick: () => T.vista('rutes') }, 'Totes')), h('div', { class: 'llista' }, ...l.map((r) => fitxa(r, r.id === S.rid)))] : [])];
};

/* ---- Fer una volta ---- */
const RB = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
const vv = { per: 'km', km: 10, h: 2, rumb: null, cims: 'igual', o: null, nom: '', res: null, k: 0, cerca: 0, ok: 0 };
VIS.volta = (p) => {
    if (p.p) { vv.o = p.p; vv.nom = 'El punt del mapa'; delete p.p; vv.res = null; }
    if (p.km) { vv.per = 'km'; vv.km = p.km; delete p.km; } if (p.mode) { S.mode = p.mode; delete p.mode; }
    if (S.mode === 'recta') S.mode = 'peu';
    net = () => { vv.cerca++; vv.ok = 0; T.mapa.propostes([]); T.mapa.pins([]); vv.res = null; };
    const max = /bici|carretera|gravel/.test(S.mode) ? 150 : S.mode === 'btt' ? 80 : 40;
    if (vv.per === 'km') vv.km = Math.min(vv.km, Math.max(max, vv.km));
    const re = () => { const s = $('#vista').scrollTop; pinta(); $('#vista').scrollTop = s; };
    if (vv.o) T.mapa.pins([{ ...vv.o, text: 'Sortida', color: '#123d36' }]);
    const aqui = () => pensa(async () => { const q = await A.ubica(); vv.o = q; vv.nom = 'On soc ara'; vv.res = null; T.mapa.vola(q); if (on === 'volta') re(); });
    const n = vv.per === 'km' ? vv.km : vv.h, gran = h('div', { class: 'gran' }), posa = (v) => gran.replaceChildren(vv.per === 'km' ? T.num(v) : T.durada(v * 3600).replace(/ h 00$/, ' h'), vv.per === 'km' ? h('small', {}, 'km') : ''); posa(n);
    const rosa = svg('svg', { class: 'rosa', viewBox: '-60 -60 120 120', role: 'group', 'aria-label': 'Direcció' });
    RB.forEach((t, i) => { const a = ((i * 45 - 22.5 - 90) * Math.PI) / 180, b = a + Math.PI / 4, m = (a + b) / 2, q = vv.rumb === i * 45, f = () => { vv.rumb = q ? null : i * 45; re(); }; const w = svg('path', { d: `M${19 * Math.cos(a)} ${19 * Math.sin(a)}L${57 * Math.cos(a)} ${57 * Math.sin(a)}A57 57 0 0 1 ${57 * Math.cos(b)} ${57 * Math.sin(b)}L${19 * Math.cos(b)} ${19 * Math.sin(b)}A19 19 0 0 0 ${19 * Math.cos(a)} ${19 * Math.sin(a)}`, class: q ? 'on' : '', tabindex: 0, role: 'button', 'aria-pressed': q, 'aria-label': t }); w.onclick = f; w.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; const x = svg('text', { x: 40 * Math.cos(m), y: 40 * Math.sin(m) + 4, class: q ? 'on' : '' }); x.textContent = t; rosa.append(w, x); });
    const busca = () => pensa(async () => {
        if (!vv.o) { try { const q = await A.ubica(); vv.o = q; vv.nom = 'On soc ara'; } catch { vv.o = T.mapa.centre(); vv.nom = 'El centre del mapa'; A.diu('No sé on ets: surto del centre del mapa. Pots canviar-ho a «Des d’on».'); } }
        const id = ++vv.cerca, mode = S.mode, mida = vv.per === 'km' ? vv.km : vv.h * 3600, mes = vv.per === 'km' ? V.llarg : (pts) => G.calcula({ pts, mode }, S.ritme).temps;
        vv.res = []; vv.ok = 0; vv.busca = true; T.mapa.propostes([]); re();
        const ini = Math.random() * 360, rs = vv.rumb != null ? [0, -22, 22, 40, -40] : [0, 72, 144, 216, 288]; let er;
        for (const d of rs) {
            if (vv.cerca !== id) return;
            try { const q = await V.volta(vv.o, mida, (vv.rumb ?? ini) + d, mode, mes), c = G.calcula({ pts: q.pts, mode }, S.ritme), m = mes(q.pts); if (vv.cerca !== id) return; if (Math.abs(m - mida) / mida < 0.45 && q.rep < 0.6) { vv.res.push({ ...q, c, err: Math.abs(m - mida) / mida }); } } catch (e) { er = e; if (/connectar/.test(e.message)) break; }
            const cl = (x) => x.err * 1.4 + x.rep + (vv.cims === 'pla' ? x.c.puja / x.c.km / 40 : vv.cims === 'cims' ? -x.c.puja / x.c.km / 60 : 0);
            vv.res.sort((a, b) => cl(a) - cl(b)); vv.k = 0; T.mapa.propostes(vv.res.slice(0, 3), 0); if (vv.res.length === 1) { T.mapa.enquadra(vv.res); if (mob()) obert('mig'); } re();
        }
        vv.busca = false; vv.res = vv.res.slice(0, 3); if (!vv.res.length) { vv.res = null; re(); throw er && !/recta|unir/.test(er.message) ? er : new Error('No he trobat cap volta d’aquesta mida des d’aquí. Prova una altra distància o un altre punt de sortida.'); }
        T.mapa.propostes(vv.res, 0); T.mapa.enquadra(vv.res); re(); $('#propostes')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    if (p.ja) { delete p.ja; setTimeout(busca, 0); }
    const q = h('input', { class: 'camp', type: 'text', placeholder: 'Poble, carrer, refugi…', 'aria-label': 'Des d’on surts', enterkeyhint: 'search', value: vv.nom }), tr = h('div', {});
    q.onfocus = () => q.select(); q.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); const t = q.value.trim(); if (t) pensa(async () => { const l = await V.lloc(t, T.mapa.centre()); tria(tr, l, (x) => { vv.o = { x: x.x, y: x.y }; vv.nom = x.nom; vv.res = null; T.mapa.propostes([]); T.mapa.vola(vv.o); re(); }); }); } };
    const C = ['#e0242f', '#1769e0', '#8a3fd1'];
    return [cap('Fer una volta'), activitats(S.mode, (k) => { S.mode = k; vv.res = null; T.mapa.propostes([]); T.avisa('ajust'); re(); }),
        h('div', { class: 'caixa' }, h('div', { class: 'seg' }, ...[['km', 'Per quilòmetres'], ['h', 'Per temps']].map(([k, t]) => h('button', { 'aria-pressed': String(vv.per === k), onclick: () => { vv.per = k; re(); } }, t))), gran, vv.per === 'km' ? h('input', { type: 'range', min: 2, max: Math.max(max, vv.km), step: 1, value: vv.km, 'aria-label': 'Quilòmetres', oninput: (e) => posa((vv.km = +e.target.value)) }) : h('input', { type: 'range', min: 0.5, max: 8, step: 0.25, value: vv.h, 'aria-label': 'Hores', oninput: (e) => posa((vv.h = +e.target.value)) })),
        h('div', { class: 'caixa' }, h('h3', {}, 'Des d’on'), q, tr, h('div', { class: 'fila' }, h('button', { class: 'bt petit', onclick: aqui }, ic('soc'), 'On soc'), h('button', { class: 'bt petit', onclick: () => { A.diu('Fes clic al mapa on vols començar.'); if (mob()) obert('baix'); T.mapa.demana((x) => { vv.o = x; vv.nom = 'El punt del mapa'; vv.res = null; if (mob()) obert('mig'); re(); }); } }, ic('aqui'), 'Tria-ho al mapa'))),
        h('div', { class: 'caixa dos' }, h('div', { style: 'display:grid;gap:9px' }, h('h3', {}, 'Terreny'), ...[['pla', 'Com més pla, millor'], ['igual', 'M’és igual'], ['cims', 'Amb pujades']].map(([k, t]) => h('label', { class: 'tick', style: 'min-height:32px' }, h('input', { type: 'radio', name: 'cims', checked: vv.cims === k, style: 'width:20px;height:20px;accent-color:var(--foc)', onchange: () => (vv.cims = k) }), t))), h('div', { style: 'display:grid;gap:7px;text-align:center' }, h('h3', {}, 'Cap a on'), rosa, h('span', { class: 'nota' }, vv.rumb == null ? 'On sigui' : 'Toca’l per treure’l'))),
        h('div', { class: vv.res?.length ? '' : 'fix' }, h('button', { class: 'bt ple' + (vv.res?.length ? '' : ' fort'), style: 'min-height:54px;font-size:17px', disabled: vv.busca && !!vv.res, onclick: busca }, ic('volta'), vv.busca && vv.res ? 'Buscant voltes…' : vv.res ? 'Busca’n unes altres' : 'Busca voltes')),
        ...(vv.res?.length ? [h('h2', { id: 'propostes' }, 'Tria la que més t’agradi'), h('div', { class: 'llista' }, ...vv.res.slice(0, 3).map((r, i) => h('button', { class: 'proposta', style: `--c:${T.colors[(i + 3) % 6]}`, 'aria-pressed': String(i === vv.k), onclick: () => { vv.k = i; T.mapa.propostes(vv.res.slice(0, 3), i); re(); } }, forma(mostra(r.pts).flatMap((z) => [z.x, z.y]), 92, 82, T.colors[(i + 3) % 6]), h('div', { style: 'min-width:0' }, h('b', {}, `${T.num(r.c.km, 1)} km`), h('span', {}, `${T.durada(r.c.temps)} · +${T.num(r.c.puja)} m`), h('br'), h('span', { class: 'sub' }, r.rep < 0.05 ? 'Sense repetir camí' : `Repeteix un ${T.num(r.rep * 100)} % del camí`), perfil(mostra(r.c.e, 60)))))),
            h('button', { class: 'bt fort ple', style: 'min-height:54px;font-size:17px', disabled: vv.busca, onclick: () => { const r = vv.res[vv.k], n = vv.nom && !/^(On soc|El punt|El centre)/.test(vv.nom) ? `Volta des de ${vv.nom}` : `Volta de ${T.num(r.c.km)} km`; A.posaRuta({ nom: n, mode: S.mode, pts: T.mapa.marca(r.pts) }); } }, ic('ok'), 'Em quedo aquesta')] : [])];
};
const tria = (el, l, f) => { if (!l.length) { el.replaceChildren(h('p', { class: 'nota' }, 'No s’ha trobat cap lloc amb aquest nom.')); return; } el.replaceChildren(h('div', { class: 'trobats', style: 'margin:0' }, ...l.map((x) => h('button', { onclick: () => f(x) }, h('b', {}, x.nom), h('span', {}, x.tot.split(',').slice(1, 4).join(',')))))); };

/* ---- Anar a un lloc ---- */
const an = { l: [null, null], res: null, k: 0, txt: ['', ''], n: 0 };
VIS.anar = (p) => {
    if (p.fi) { an.l = [an.l[0], p.fi]; an.txt = [an.txt[0], 'El punt del mapa']; an.res = null; delete p.fi; if (!an.l[0]) setTimeout(() => aqui(0), 0); else setTimeout(calcula, 0); }
    net = () => { an.n++; T.mapa.propostes([]); T.mapa.pins([]); an.res = null; };
    const re = () => { const s = $('#vista').scrollTop; pinta(); $('#vista').scrollTop = s; };
    T.mapa.pins(an.l.map((q, i) => q && { ...q, text: String.fromCharCode(65 + i), color: i === an.l.length - 1 ? '#d9410f' : '#123d36' }).filter(Boolean));
    const posa = (i, q, t) => { an.l[i] = q; an.txt[i] = t; an.res = null; re(); if (an.l.every(Boolean)) calcula(); else T.mapa.vola(q); };
    function aqui(i) { pensa(async () => { const q = await A.ubica(); posa(i, q, 'On soc ara'); }); }
    function calcula() { pensa(async () => {
        const via = an.l.filter(Boolean), id = ++an.n, mode = S.mode; if (via.length < 2) return;
        const km = via.slice(1).reduce((a, q, i) => a + G.dist(via[i], q) / 1000, 0); if (km > 300) throw new Error('Aquests llocs són massa lluny per calcular-ho d’un sol cop.');
        an.res = []; const r = [];
        for (let i = 0; i < (G.activitats[mode].perfil ? 3 : 1); i++) { let pts; try { pts = await V.ruta(via, mode, i); } catch (e) { if (!i) { an.res = null; throw e; } continue; } if (id !== an.n) return; const c = G.calcula({ pts, mode }, S.ritme); if (r.some((x) => Math.abs(x.c.km - c.km) < 0.01 * c.km + 0.05 && Math.abs(x.c.puja - c.puja) < 20)) continue; r.push({ pts, c }); an.res = r; an.k = 0; T.mapa.propostes(r, 0); if (r.length === 1) T.mapa.enquadra(r); re(); }
    }); }
    return [cap('Anar a un lloc'), activitats(S.mode, (k) => { S.mode = k; T.avisa('ajust'); re(); calcula(); }, true),
        h('div', { class: 'caixa' }, h('div', { class: 'parades' }, ...an.l.flatMap((q, i) => {
            const tr = h('div', {}), n = an.l.length, c = h('input', { class: 'camp', type: 'text', value: an.txt[i] || '', placeholder: i === 0 ? 'Des d’on surts' : i === n - 1 ? 'On vols arribar' : 'Passant per…', 'aria-label': i === 0 ? 'Sortida' : i === n - 1 ? 'Arribada' : `Parada ${i}`, enterkeyhint: 'search' });
            c.onfocus = () => c.select(); c.oninput = () => (an.txt[i] = c.value); c.onkeydown = (e) => { if (e.key === 'Enter' && c.value.trim()) { e.preventDefault(); pensa(async () => { const l = await V.lloc(c.value.trim(), an.l.find(Boolean) || T.mapa.centre()); if (l.length === 1) posa(i, { x: l[0].x, y: l[0].y }, l[0].nom); else tria(tr, l, (x) => posa(i, { x: x.x, y: x.y }, x.nom)); }); } };
            return [h('div', { class: 'parada' }, h('i', { style: i === n - 1 ? 'background:var(--foc)' : '' }, String.fromCharCode(65 + i)), c, h('button', { class: 'rod', 'aria-label': 'Opcions de la parada', onclick: (ev) => obreMenu(ev.currentTarget, op('On soc ara', () => aqui(i)), op('Tria-ho al mapa', () => { A.diu('Fes clic al mapa.'); if (mob()) obert('baix'); T.mapa.demana((x) => { if (mob()) obert('mig'); posa(i, x, 'El punt del mapa'); }); }), ...(n > 2 ? [op('Treu aquesta parada', () => { an.l.splice(i, 1); an.txt.splice(i, 1); re(); calcula(); }, { perill: true })] : [])) }, ic('punts'))), tr];
        })), h('p', { class: 'nota' }, 'Escriu un nom i prem Retorn, o toca els tres punts.'), h('div', { class: 'fila' }, h('button', { class: 'bt petit', disabled: an.l.length > 8, onclick: () => { an.l.splice(-1, 0, null); an.txt.splice(-1, 0, ''); re(); } }, ic('mes'), 'Parada'), h('button', { class: 'bt petit', onclick: () => { an.l.reverse(); an.txt.reverse(); re(); calcula(); } }, ic('inverteix'), 'Inverteix'), an.l.every(Boolean) ? h('button', { class: 'bt petit', onclick: () => { an.l.push({ x: an.l[0].x, y: an.l[0].y }); an.txt.push(an.txt[0]); re(); calcula(); } }, ic('volta'), 'I torna') : null)),
        ...(an.res?.length ? [h('h2', {}, an.res.length > 1 ? 'Quin camí prefereixes?' : 'El teu camí'), h('div', { class: 'llista' }, ...an.res.map((r, i) => h('button', { class: 'proposta', style: `--c:${T.colors[(i + 3) % 6]}`, 'aria-pressed': String(i === an.k), onclick: () => { an.k = i; T.mapa.propostes(an.res, i); re(); } }, forma(mostra(r.pts).flatMap((z) => [z.x, z.y]), 92, 82, T.colors[(i + 3) % 6]), h('div', { style: 'min-width:0' }, h('b', {}, `${T.num(r.c.km, 1)} km`), h('span', {}, `${T.durada(r.c.temps)} · +${T.num(r.c.puja)} m`), perfil(mostra(r.c.e, 60)))))), h('button', { class: 'bt pi ple', style: 'min-height:54px;font-size:17px', onclick: () => { const c = (t) => (!t || /^(On soc|El punt)/.test(t) ? null : t), a = c(an.txt[0]), b = c(an.txt.at(-1)); const r = an.res[an.k]; A.posaRuta({ nom: a && b && a !== b ? `${a} – ${b}` : b ? `Fins a ${b}` : 'Ruta nova', mode: S.mode, pts: T.mapa.marca(r.pts), wps: an.l.slice(1, -1).map((q, i) => q && { x: q.x, y: q.y, nom: an.txt[i + 1] || `Parada ${i + 1}` }).filter(Boolean) }); } }, ic('ok'), 'Fes servir aquest camí')] : [])];
};

/* ---- La ruta ---- */
const PEST = [['resum', 'Resum'], ['sortida', 'Sortida'], ['aprop', 'A prop'], ['analisi', 'Anàlisi'], ['eines', 'Eines']];
VIS.ruta = (p) => {
    const e = T.etapa();
    if (!e) return [h('h1', {}, 'Encara no tens cap ruta oberta'), h('p', { class: 'sub' }, 'Comença’n una o obre’n una de les teves.'), h('button', { class: 'bt fort ple', onclick: () => T.vista('volta') }, ic('volta'), 'Fer una volta'), h('button', { class: 'bt ple', onclick: () => T.vista('anar') }, ic('ab'), 'Anar a un lloc'), h('button', { class: 'bt ple', onclick: () => A.fes('dibuixa') }, ic('llapis'), 'Dibuixar-la'), h('button', { class: 'bt ple', onclick: () => T.vista('rutes') }, ic('rutes'), 'Les meves rutes')];
    const pl = S.et.filter(plena), dib = T.mapa.dibuixant(), r = T.bib.index.find((x) => x.id === S.rid), [pd, pr] = T.potDesfer();
    const nom = h('input', { class: 'nomruta', value: S.nom || e.nom, 'aria-label': 'Nom de la ruta', maxlength: 80 }); nom.onkeydown = (ev) => ev.key === 'Enter' && nom.blur(); nom.onchange = () => { const v = nom.value.trim(); if (!v) return; S.nom = v; if (S.et.length === 1) S.et[0].nom = v; T.avisa(); };
    const dt = (n, v, u) => h('div', {}, h('dt', {}, n), h('dd', {}, v, u ? h('small', {}, ' ' + u) : null)), b = (i, t, f, x = {}) => h('button', { onclick: f, ...x }, ic(i), t);
    const fav = r ? h('button', { class: 'rod', 'aria-label': 'Preferida', 'aria-pressed': String(!!r.fav), onclick: async () => { await T.bib.canvia(r.id, { fav: !r.fav }); W.repinta('tot'); } }, ic('estrella')) : null;
    if (!pl.length || (dib && !plena(e))) return [h('div', { class: 'cap' }, nom), h('div', { class: 'avisat be' }, ic('aqui'), e.pts.length ? 'Ara fes clic on vols anar: el camí ressegueix els senders.' : 'Fes clic al mapa on vulguis començar.'), h('h3', {}, 'Com hi vas'), activitats(e.mode, A.mode, true), h('div', { class: 'fila' }, h('button', { class: 'bt', disabled: !pd, onclick: () => T.desfes() }, ic('desfes'), 'Desfés'), dib ? null : h('button', { class: 'bt fort', onclick: () => A.fes('dibuixa') }, ic('llapis'), 'Dibuixa'))];
    const act = plena(e) ? e : pl[0], cs = S.totes && pl.length > 1 ? pl.map(T.calc) : [T.calc(act)], sm = (k) => cs.reduce((a, c) => a + c[k], 0), pe = p.pest || 'resum';
    const capR = [h('div', { class: 'cap' }, nom, fav), h('dl', { class: 'xifres' }, dt('Distància', T.num(sm('km'), 1), 'km'), dt('Pujada', T.num(sm('puja')), 'm'), dt('Durada', T.durada(sm('temps')))),
        h('div', { class: 'accions4' }, b('guia', 'Vaig-hi', () => { A.guia(); if (mob()) obert('baix'); }, { class: 'p' }), b(dib ? 'ok' : 'llapis', dib ? 'Fet' : 'Edita', () => A.fes('dibuixa'), { 'aria-pressed': String(dib) }), b('vol', 'Vola-hi', A.sobrevola), b('comparteix', 'Envia', (ev) => obreMenu(ev.currentTarget, op('Copia un enllaç', A.comparteix), op('Baixa el fitxer', () => A.exporta(S.et)), op('Avisa algú del meu pla', A.avisaAlgu), op('Quadern per imprimir', A.quadern), op('Posa el mapa al teu web', A.incrusta)))),
        dib ? h('div', { class: 'caixa' }, h('h3', {}, 'Com hi vas'), activitats(e.mode, A.mode, true), h('div', { class: 'fila' }, h('button', { class: 'bt petit', disabled: !pd, onclick: () => T.desfes() }, ic('desfes'), 'Desfés'), h('button', { class: 'bt petit', disabled: !pr, onclick: () => T.refes() }, ic('refes'), 'Refés'), h('button', { class: 'bt petit', onclick: A.tornaInici }, ic('volta'), 'Torna a l’inici'))) : null,
        h('div', { class: 'pest', role: 'tablist' }, ...PEST.map(([k, t]) => h('button', { role: 'tab', 'aria-selected': String(k === pe), onclick: () => T.vista('ruta', { pest: k }, $('#plafo').dataset.o === 'baix' ? 'mig' : $('#plafo').dataset.o) }, t)))];
    return [...capR, ...PES[pe](act, p)];
};
const PES = {};
PES.resum = (e) => {
    const c = T.calc(e), r = T.bib.index.find((x) => x.id === S.rid), q = A.energia(e);
    return [h('div', { class: 'caixa' }, ...A.textRelat(e).map((t) => h('p', {}, t)), h('div', { class: 'fila' }, h('button', { class: 'bt petit', onclick: () => A.copia(A.textRelat(e).join('\n\n'), 'Text copiat.') }, ic('copia'), 'Copia el text'), r ? h('button', { class: 'bt petit', 'aria-pressed': String(!!r.feta), onclick: async () => { await T.bib.canvia(r.id, { feta: r.feta ? null : Date.now() }); W.repinta('tot'); A.diu(r.feta ? 'Torna a estar pendent.' : 'Apuntada al diari.'); } }, ic('ok'), r.feta ? 'Feta' : 'Ja l’he feta') : null)),
        h('div', { class: 'cap' }, h('h2', { style: 'flex:1' }, S.et.length > 1 ? `${S.et.length} etapes` : 'Etapes'), S.et.filter(plena).length > 1 ? h('button', { class: 'bt petit', 'aria-pressed': String(S.totes), onclick: () => { S.totes = !S.totes; T.avisa(); } }, 'Tot seguit') : null, h('button', { class: 'rod', 'aria-label': 'Afegeix una etapa', onclick: () => A.fes('nova') }, ic('mes'))),
        h('div', { class: 'llista' }, ...S.et.map((x) => { const k = plena(x) ? T.calc(x) : null; return h('div', { class: 'etapa' + (x.id === S.activa ? ' act' : '') + (x.vis ? '' : ' fora'), style: `--c:${T.colors[x.color]}` }, h('i', {}), h('button', { class: 'obre', onclick: () => { if (S.activa !== x.id) { S.activa = x.id; T.cinta.fixa(null); T.mapa.aprop([]); if (T.mapa.dibuixant()) T.mapa.dibuixa(true); T.avisa(); } T.mapa.enquadra([x]); } }, h('b', {}, x.nom), h('span', {}, k ? `${T.num(k.km, 1)} km · +${T.num(k.puja)} m · ${T.durada(k.temps)}` : 'Buida')), h('button', { class: 'rod', style: 'border:0', 'aria-label': `Opcions de ${x.nom}`, onclick: (ev) => { S.activa = x.id; A.menuEtapa(x, ev.currentTarget); } }, ic('punts'))); })),
        h('div', { class: 'cap' }, h('h2', { style: 'flex:1' }, 'Punts i fotos'), h('button', { class: 'bt petit', onclick: () => $('#fotos').click() }, ic('foto'), 'Fotos')),
        e.wps.length ? h('div', { class: 'caixa', style: 'gap:0;padding:6px 16px' }, ...e.wps.map((w) => [c.d[G.proper(e.pts, w)] / 1000, w]).sort((a, b) => a[0] - b[0]).map(([k, w]) => h('button', { class: 'lloc', onclick: (ev) => { T.mapa.vola(w); A.menuPunt(e, w, ev.currentTarget); } }, w.foto ? h('img', { src: w.foto, alt: '', style: 'width:38px;height:38px;border-radius:9px;object-fit:cover' }) : h('i', { style: `--c:${T.colors[e.color]}` }, ic('aqui')), h('span', { style: 'min-width:0;color:inherit;font-size:16px' }, h('b', {}, w.nom)), h('span', {}, `km ${T.num(k, 1)}`)))) : h('p', { class: 'nota' }, 'Clica la cinta o el botó dret del mapa per posar-hi un punt.'),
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
    out.push(h('div', { class: 'cap' }, h('h2', { style: 'flex:1' }, 'El temps pel camí'), h('button', { class: 'bt petit', 'aria-pressed': String(!!m), onclick: A.temps }, m ? 'Amaga’l' : 'Mostra’l')));
    if (m) {
        const hs = m.d.map((q, i) => { const k = G.cerca(c.d, q), ms = t0 + c.t[k] * 1000, w = T.meteo.a(e, q, ms); if (!w) return null; const s = G.sol(ms, e.pts[k].y, e.pts[k].x), [r, g, b] = T.cinta.color(s).map((x) => Math.round(x * 0.62)), n = T.meteo.cel(w.codi); return h('div', { class: 'hora', style: `background:rgb(${r},${g},${b})` }, T.hora(ms), ic({ tempesta: 'tempesta', neu: 'neu', pluja: 'pluja', boira: 'boira', ennuvolat: 'nuvol', serè: s > 0 ? 'sol' : 'lluna' }[n] || 'clar'), h('b', {}, `${Math.round(w.t)}°`), `${Math.round(w.pp)} %`, h('span', {}, `${Math.round(w.v)} km/h`), h('span', {}, `km ${T.num(q / 1000, 1)}`)); }).filter(Boolean);
        out.push(hs.length ? h('div', { class: 'hores' }, ...hs) : h('p', { class: 'nota' }, 'La previsió només arriba a 16 dies vista.'));
        if (v) out.push(h('div', { class: 'avisat' + (v.que.length ? '' : ' be') }, ic(v.que.length ? 'info' : 'ok'), v.que.length ? `Compte: ${v.que.join(', ')}.` : 'Bones condicions durant tota la ruta.'));
    }
    const nou = h('input', { class: 'camp', type: 'text', placeholder: 'Afegeix-hi alguna cosa', maxlength: 60, 'aria-label': 'Afegeix a la motxilla' }); nou.onkeydown = (ev) => { if (ev.key === 'Enter' && nou.value.trim()) { S.motPropi = [...S.motPropi, nou.value.trim()]; T.avisa(); } };
    const fets = mot.filter((x) => S.mot[x.id]).length;
    out.push(h('div', { class: 'cap' }, h('h2', { style: 'flex:1' }, 'La motxilla'), h('span', { class: 'sub' }, `${fets} de ${mot.length}`)), h('div', { class: 'caixa motx', style: 'gap:0;padding:8px 16px 14px' }, ...mot.map((x) => h('label', { class: 'tick', style: 'min-height:52px' }, h('input', { type: 'checkbox', checked: !!S.mot[x.id], onchange: (ev) => { S.mot = { ...S.mot, [x.id]: ev.target.checked }; T.avisa(); } }), h('span', { style: 'flex:1' }, x.t, x.per ? h('small', {}, x.per) : null), x.propi != null ? h('button', { class: 'rod', style: 'border:0', 'aria-label': `Treu ${x.t}`, onclick: () => { S.motPropi = S.motPropi.filter((_, i) => i !== x.propi); T.avisa(); } }, ic('tanca')) : null)), h('div', { style: 'margin-top:12px' }, nou), fets ? h('button', { class: 'enllac', style: 'margin-top:12px;justify-self:start', onclick: () => { S.mot = {}; T.avisa(); } }, 'Desmarca-ho tot') : null),
        h('h2', {}, 'Abans de sortir'), h('div', { class: 'eines' }, ...[['persona', 'Avisa algú', A.avisaAlgu], ['offline', 'Baixa el mapa', A.offline], ['transport', 'Com arribar-hi', () => { const q = e.pts[0]; h('a', { href: `https://www.google.com/maps/dir/?api=1&destination=${q.y.toFixed(5)},${q.x.toFixed(5)}`, target: '_blank', rel: 'noopener' }).click(); }], ['sos', 'SOS', A.sos]].map(([i, t, f]) => h('button', { onclick: f }, ic(i), t))));
    return out;
};
PES.aprop = (e, p) => {
    const l = T.aprop || [], mena = l[0]?.mena || p.mena;
    return [h('p', { class: 'sub' }, 'Què vols trobar al llarg de la ruta?'), h('div', { class: 'xips salta' }, ...Object.entries(V.menes).map(([k, m]) => xip(m.nom, k === mena && l.length, () => { if (k === mena && l.length) { T.mapa.aprop([]); T.cinta.pinta(); p.mena = null; return W.repinta('tot'); } A.aprop(k); }, m.ic))),
        l.length ? h('div', { class: 'caixa', style: 'gap:0;padding:6px 16px' }, ...l.slice(0, 60).map((q) => h('div', { class: 'lloc' }, h('i', { style: `--c:${V.menes[q.mena].c}` }, ic(V.menes[q.mena].ic)), h('button', { style: 'text-align:left;min-width:0', onclick: () => { T.mapa.vola(q); if (mob()) obert('baix'); } }, h('b', {}, q.nom), h('span', {}, `km ${T.num(q.km, 1)} · a ${T.num(G.dist(q, e.pts[G.proper(e.pts, q)]))} m del camí`)), h('button', { class: 'rod', 'aria-label': `Afegeix ${q.nom} a la ruta`, onclick: () => { T.fita(); const x = T.etapa(e.id); x.wps = [...x.wps, { id: T.id(), x: q.x, y: q.y, nom: q.nom }]; T.avisa(); A.diu(`«${q.nom}» afegit a la ruta.`); } }, ic('mes'))))) : null,
        l.length ? null : h('p', { class: 'nota' }, 'Les dades són d’OpenStreetMap. Que una font hi surti no vol dir que ragi: porta aigua de reserva.')];
};
PES.analisi = (e) => [h('div', { class: 'caixa', style: 'gap:14px' }, ...A.nodesAnalisi(e)), h('button', { class: 'bt ple', onclick: (ev) => A.lents(ev.currentTarget) }, ic('lent'), 'Pinta la ruta amb aquestes dades')];
const GRUPS = [
    ['Forma', [['llapis', 'Edita el camí', () => A.fes('dibuixa')], ['inverteix', 'Inverteix', () => A.inverteix()], ['tornada', 'Anada i tornada', () => A.anadaTornada()], ['volta', 'Torna a l’inici', () => A.tornaInici()], ['compara', 'Alternatives', () => A.alternatives()], ['tisores', 'Divideix en etapes', () => divideix()], ['uneix', 'Uneix etapes', () => A.uneixTotes()], ['etapes', 'Etapa nova', () => A.fes('nova')]]],
    ['Neteja i dades', [['neteja', 'Neteja el GPS', () => A.neteja()], ['goma', 'Esborra una zona', () => { A.goma(); if (mob()) obert('baix'); }], ['alleuja', 'Alleugereix', () => A.alleuja()], ['altitud', 'Corregeix altitud', () => A.altitud()], ['reconeix', 'Reconeix camins', () => A.reconeix()]]],
    ['Mapa', [['vol', 'Vola-hi en 3D', () => A.sobrevola()], ['lent', 'Colors', (b) => A.lents(b)], ['capes', 'Mapes i capes', (b) => A.mapes(b)], ['mapesc', 'Capa pròpia', () => A.capaPropia()], ['foto', 'Posa-hi fotos', () => $('#fotos').click()], ['historial', 'Totes les meves', () => { S.histo = !S.histo; T.avisa(); A.diu(S.histo ? 'Al mapa hi ha totes les teves rutes. Toca’n una per obrir-la.' : 'Només es veu la ruta oberta.'); }]]],
    ['Treu-la d’aquí', [['desa', 'Baixa el fitxer', () => A.exporta(S.et)], ['enllac', 'Copia un enllaç', () => A.comparteix()], ['imprimeix', 'Quadern imprès', () => A.quadern()], ['web', 'Al teu web', () => A.incrusta()], ['offline', 'Sense cobertura', () => A.offline()], ['persona', 'Avisa algú', () => A.avisaAlgu()], ['calendari', 'Al calendari', () => ics()], ['sos', 'SOS', () => A.sos()]]],
];
PES.eines = () => GRUPS.flatMap(([t, l]) => [h('h3', {}, t), h('div', { class: 'eines' }, ...l.map(([i, n, f]) => h('button', { onclick: (ev) => { ev.stopPropagation(); f(ev.currentTarget); } }, ic(i), n)))]);
const divideix = () => { const n = h('input', { class: 'camp', type: 'number', min: 2, max: 30, value: 2, 'aria-label': 'Nombre d’etapes' }); full(h('h2', {}, 'En quantes etapes?'), h('p', {}, 'Es reparteix en parts de durada semblant, una per dia. Per triar el punt exacte, clica la cinta.'), n, h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => { const k = Math.round(+n.value); if (!(k >= 2 && k <= 30)) return n.focus(); $('#full').close(); A.divideixEn(k); T.vista('ruta', { pest: 'resum' }); } }, 'Divideix-la'), tanca('Cancel·la'))); };
/* Esdeveniment de calendari amb l'enllaç a la ruta. */
const ics = () => pensa(async () => {
    const l = S.et.filter(plena), f = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ''), es = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), u = location.origin + location.pathname + '#r' + (await G.empaqueta(l));
    const plega = (s) => s.replace(/(.{60})(?=.)/gu, '$1\r\n '), t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Traca//CA', ...l.flatMap((e) => { const t0 = T.sortida(e); return ['BEGIN:VEVENT', `UID:${T.id()}${Date.now()}@traca`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(t0)}`, `DTEND:${f(t0 + T.calc(e).temps * 1000)}`, `SUMMARY:${es(e.nom)}`, `GEO:${e.pts[0].y.toFixed(5)};${e.pts[0].x.toFixed(5)}`, `DESCRIPTION:${es(A.textRelat(e).join('\n\n') + '\n\n' + u)}`, 'END:VEVENT']; }), 'END:VCALENDAR'].map(plega).join('\r\n');
    const b = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })), a = h('a', { href: b, download: 'ruta.ics' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(b), 5000);
});

/* ---- Les meves rutes ---- */
const fr = { q: '', f: 'totes', o: 'data' };
VIS.rutes = () => {
    const L = h('div', { class: 'llista' }), n = h('span', { class: 'sub' });
    const llista = () => { const q = T.ordres.pla(fr.q); let l = T.bib.index.filter((r) => (!q || T.ordres.pla(r.nom + ' ' + r.nota).includes(q)) && (fr.f === 'totes' || (fr.f === 'fav' && r.fav) || (fr.f === 'feta' && r.feta) || (fr.f === 'pend' && !r.feta) || (fr.f === 'volta' && r.volta) || r.mode === fr.f)); const k = { data: (r) => -(r.feta || r.creat), km: (r) => -r.km, puja: (r) => -r.puja, curta: (r) => r.km }[fr.o]; l = l.sort((a, b) => k(a) - k(b)); n.textContent = `${l.length} ${l.length === 1 ? 'ruta' : 'rutes'} · ${T.num(l.reduce((a, r) => a + r.km, 0))} km`; L.replaceChildren(...l.map((r) => fitxa(r, r.id === S.rid)), ...(l.length ? [] : [h('p', { class: 'sub' }, T.bib.index.length ? 'Cap ruta no coincideix amb la cerca.' : 'Aquí s’aniran desant totes les rutes que facis o obris.')])); };
    const md = [...new Set(T.bib.index.map((r) => r.mode))].filter((m) => G.activitats[m]); llista();
    return [h('div', { class: 'cap' }, h('h1', {}, 'Les meves rutes'), h('button', { class: 'rod', 'aria-label': 'Obre fitxers', title: 'Obre fitxers', onclick: () => A.fes('obre') }, ic('obre')), h('button', { class: 'rod', 'aria-label': 'Totes al mapa', title: 'Totes al mapa', 'aria-pressed': String(S.histo), onclick: () => { S.histo = !S.histo; T.avisa(); pinta(); if (S.histo && mob()) obert('baix'); } }, ic('historial'))),
        h('input', { class: 'camp', type: 'search', placeholder: 'Busca pel nom o les notes', value: fr.q, 'aria-label': 'Busca', oninput: (e) => { fr.q = e.target.value; llista(); } }),
        h('div', { class: 'xips' }, ...[['totes', 'Totes'], ['fav', 'Preferides'], ['pend', 'Pendents'], ['feta', 'Fetes'], ['volta', 'Circulars'], ...md.map((m) => [m, G.activitats[m].nom])].map(([k, t]) => xip(t, fr.f === k, () => { fr.f = k; pinta(); }))),
        h('div', { class: 'cap' }, h('div', { style: 'flex:1' }, n), h('select', { class: 'camp', style: 'width:auto;height:40px', 'aria-label': 'Ordre', onchange: (e) => { fr.o = e.target.value; llista(); } }, ...[['data', 'Més recents'], ['km', 'Més llargues'], ['curta', 'Més curtes'], ['puja', 'Més desnivell']].map(([k, t]) => h('option', { value: k, selected: fr.o === k }, t)))), L];
};

/* ---- Diari ---- */
VIS.diari = () => {
    const ara = new Date(), y = ara.getFullYear(), F = T.bib.index.filter((r) => r.feta).sort((a, b) => b.feta - a.feta), de = F.filter((r) => new Date(r.feta).getFullYear() === y), sm = (l, k) => l.reduce((a, r) => a + r[k], 0), km = sm(de, 'km'), pc = Math.min(100, (km / S.objectiu) * 100), me = Array(12).fill(0), di = {};
    de.forEach((r) => { const d = new Date(r.feta); me[d.getMonth()] += r.km; }); F.forEach((r) => { const k = new Date(r.feta).toLocaleDateString('sv'); di[k] = (di[k] || 0) + r.km; });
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
        h('div', { class: 'caixa', style: 'gap:2px' }, h('h2', {}, 'Mapa i guiatge'), tk('kms', 'Quilòmetres sobre la ruta', 'tot'), tk('lentMapa', 'Colors de la cinta també al mapa', 'tot'), tk('histo', 'Totes les meves rutes al mapa', 'tot'), tk('veu', 'Avisos de veu quan em guia'), h('div', { class: 'fila', style: 'margin-top:8px' }, h('button', { class: 'bt', onclick: (e) => { e.stopPropagation(); A.mapes(e.currentTarget); } }, ic('capes'), 'Mapes i capes'))),
        h('div', { class: 'caixa' }, h('h2', {}, 'Còpia de seguretat'), h('p', { class: 'sub' }, `Tens ${T.bib.index.length} rutes en aquest navegador. Si n’esborres les dades, es perden: fes-ne una còpia de tant en tant.`), h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: A.copiaSeg }, ic('desa'), 'Fes-ne una còpia'), h('button', { class: 'bt', onclick: () => rest.click() }, 'Recupera’n una'), rest)),
        h('button', { class: 'bt ple', onclick: A.ajuda }, ic('info'), 'Com funciona i d’on surten les dades')];
};
A.arrenca();
})();
