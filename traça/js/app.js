/* Traça · la interfície: banderoles, tauler, menús i accions sobre les etapes. */
(() => {
const S = T.estat, G = T.geo, V = T.serveis, A = (T.app = {}), $ = (s) => document.querySelector(s);
T.num = (n, d = 0) => (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toLocaleString('ca', { minimumFractionDigits: d, maximumFractionDigits: d });
T.durada = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const h = (t, p = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(p)) k.startsWith('on') ? (e[k] = v) : k === 'class' ? (e.className = v) : v === true ? e.setAttribute(k, '') : v !== false && v != null && e.setAttribute(k, v); e.append(...f.filter((x) => x != null)); return e; };
const plena = (e) => e && e.pts.length > 1;

/* ---- Avisos, menús i fulls ---- */
A.diu = (t, accio, temps = 6000) => {
    const d = h('div', {}, h('span', {}, t));
    if (accio) d.append(h('button', { onclick: () => { d.remove(); accio[1](); } }, accio[0]));
    $('#avisos').append(d); while ($('#avisos').children.length > 1) $('#avisos').firstChild.remove();
    setTimeout(() => d.remove(), accio ? 10000 : temps);
    return d;
};
A.tancaMenu = () => ($('#menu').hidden = true);
const obreMenu = (on, ...f) => {
    const m = $('#menu'); m.replaceChildren(...f); m.hidden = false;
    let x, y;
    if (on instanceof Element) { const r = on.getBoundingClientRect(); x = r.right + 8; y = r.top; if (x + m.offsetWidth > innerWidth - 8) x = r.left - m.offsetWidth - 8; }
    else { const p = on.touches?.[0] || on.changedTouches?.[0] || on; x = p.clientX + 6; y = p.clientY + 6; }
    m.style.left = Math.max(8, Math.min(x, innerWidth - m.offsetWidth - 8)) + 'px';
    m.style.top = Math.max(8, Math.min(y, innerHeight - m.offsetHeight - 8)) + 'px';
};
const op = (t, f, p = {}) => h('button', { class: 'op' + (p.perill ? ' perill' : ''), 'aria-pressed': p.pres, onclick: () => { A.tancaMenu(); f(); } }, t, p.nota ? h('small', {}, p.nota) : null);
A.menu = (on, l) => obreMenu(on, ...l.map(([t, f]) => op(t, f)));
const full = (...f) => { const d = $('#full'); d.replaceChildren(...f); if (!d.open) d.showModal(); return d; };
const tanca = (t = 'Tanca') => h('button', { class: 'bt', onclick: () => $('#full').close() }, t);
A.copia = async (t, ok) => { try { await navigator.clipboard.writeText(t); A.diu(ok); } catch { full(h('h2', {}, 'Copia aquest text'), h('p', { style: 'overflow-wrap:anywhere;user-select:all' }, t), h('div', { class: 'fila' }, tanca())); } };
const pensa = async (f) => { document.body.classList.add('pensant'); try { return await f(); } catch (e) { A.diu(e.message || 'No s’ha pogut fer.'); } finally { document.body.classList.remove('pensant'); } };

A.eines = { h, op, obreMenu, full, tanca, pensa, plena };

/* ---- Banderoles ---- */
const TINTA = ['#fff', '#20241f', '#fff', '#fff', '#fff', '#fff'];
function banderoles() {
    $('#banderoles').replaceChildren(...S.et.map((e) => {
        const c = plena(e) ? T.calc(e) : null, act = e.id === S.activa;
        return h('div', { class: 'bdf' },
            h('button', { class: 'bd' + (act ? ' act' : '') + (e.vis ? '' : ' fora'), style: `--c:${T.colors[e.color]};--t:${TINTA[e.color]}`, 'aria-current': act ? 'true' : null, onclick: () => { if (!act) { S.activa = e.id; if (T.mapa.dibuixant()) T.mapa.dibuixa(true); T.cinta.fixa(null); T.mapa.aprop([]); T.avisa(); } T.mapa.enquadra([e]); }, ondblclick: (ev) => menuEtapa(e, ev.currentTarget) },
                h('b', {}, e.nom), h('span', {}, c ? `${T.num(c.km, 1)} km · +${T.num(c.puja)} m · ${T.durada(c.temps)}` : 'Clica el mapa per començar')),
            act ? h('button', { class: 'mes', title: 'Opcions de l’etapa', 'aria-label': 'Opcions de l’etapa', onclick: (ev) => { ev.stopPropagation(); menuEtapa(e, ev.currentTarget); } }, '…') : null);
    }), ...(S.et.length ? [h('button', { class: 'afegir', onclick: () => A.fes('nova') }, '+ Etapa')] : []));
}
function menuEtapa(e, on) {
    const i = S.et.indexOf(e), nom = h('input', { type: 'text', value: e.nom, 'aria-label': 'Nom de l’etapa', maxlength: 80 });
    nom.onchange = () => { const v = nom.value.trim(); if (v && v !== e.nom) { T.fita(); T.etapa(e.id).nom = v; T.avisa(); } };
    nom.onkeydown = (ev) => { if (ev.key === 'Enter') { nom.blur(); A.tancaMenu(); } };
    const mou = (d) => { T.fita(); const l = S.et.slice(); l.splice(i + d, 0, l.splice(i, 1)[0]); S.et = l; T.avisa(); };
    obreMenu(on, nom,
        h('div', { class: 'pots' }, ...T.colors.map((c, k) => h('button', { style: `--c:${c}`, 'aria-label': `Color ${k + 1}`, 'aria-pressed': String(k === e.color), onclick: () => { T.fita(); T.etapa(e.id).color = k; T.avisa(); A.tancaMenu(); } }))),
        ...(plena(e) ? [op('Inverteix el sentit', A.inverteix), op('Anada i tornada', A.anadaTornada), op('Torna a l’inici', A.tornaInici), h('hr'), op('Desa’n el GPX', () => A.exporta([e])), op('Explica-me-la', A.relat)] : []),
        op(e.vis ? 'Amaga-la' : 'Mostra-la', () => { T.fita(); T.etapa(e.id).vis = !e.vis; T.avisa(); }),
        ...(i > 0 ? [op('Mou-la amunt', () => mou(-1))] : []), ...(i < S.et.length - 1 ? [op('Mou-la avall', () => mou(1)), ...(plena(e) && plena(S.et[i + 1]) ? [op('Uneix-la amb la següent', () => uneix([e, S.et[i + 1]]))] : [])] : []),
        h('hr'), op('Elimina-la', () => { T.fita(); S.et = S.et.filter((q) => q.id !== e.id); if (S.activa === e.id) S.activa = S.et[Math.min(i, S.et.length - 1)]?.id ?? null; T.cinta.fixa(null); T.mapa.aprop([]); T.avisa(); A.diu(`S’ha eliminat «${e.nom}».`, ['Desfés', () => T.desfes()]); }, { perill: true }));
}
A.menuPunt = (e, w, on) => {
    const n = h('input', { type: 'text', value: w.nom, 'aria-label': 'Nom del punt', maxlength: 80 }), posa = () => { const v = n.value.trim(); if (v && v !== w.nom) { T.fita(); e = T.etapa(e.id); e.wps = e.wps.map((q) => (q.id === w.id ? { ...q, nom: v } : q)); T.avisa(); } };
    n.onchange = posa; n.onkeydown = (ev) => { if (ev.key === 'Enter') { n.blur(); A.tancaMenu(); } };
    obreMenu(on, n, op('Elimina el punt', () => { T.fita(); e = T.etapa(e.id); e.wps = e.wps.filter((q) => q.id !== w.id); T.avisa(); }, { perill: true }));
    n.select();
};
A.nouPunt = (p) => {
    const e = T.etapa(); if (!e) return;
    T.fita(); const w = { id: T.id(), x: p.x, y: p.y, ...(p.e != null && { e: p.e }), nom: `Punt ${e.wps.length + 1}` };
    e.wps = [...e.wps, w]; T.avisa();
    const q = T.mapa.gl.project([p.x, p.y]), r = $('#mapa').getBoundingClientRect();
    setTimeout(() => A.menuPunt(e, w, { clientX: r.left + q.x, clientY: r.top + q.y }), 0);
};

/* ---- Tauler ---- */
function tauler() {
    const e = T.etapa(), on = $('#tauler');
    document.body.classList.toggle('sensecinta', !e);
    $('#benvinguda').hidden = S.et.length > 0;
    const te = plena(e), b = (t, f, p) => h('button', { onclick: (ev) => { ev.stopPropagation(); f(ev.currentTarget); }, 'aria-pressed': p }, t);
    $('#eines').replaceChildren(...(te ? [b('Vaig-hi', () => A.guia()), b('Meteo', () => A.temps(), String(!!T.meteo.per(e))), b('Quan hi vaig?', () => A.millorHora()), b('Anàlisi', () => A.analisi()), b('Explica-me-la', () => A.relat()), b('Desa', () => A.exporta(S.et)), b('Més eines', (x) => A.resta(x)), Object.assign(b(T.lents.de(e).nom, (x) => A.lents(x)), { className: 'lent', title: 'Què mostren els colors' })] : [b('Inventa’m una volta', () => A.volta()), b('Grava el recorregut', () => A.guia())]));
    if (!e) return on.replaceChildren();
    const c = plena(e) ? T.calc(e) : { km: 0, puja: 0, baixa: 0, temps: 0 }, t0 = plena(e) ? T.sortida(e) : 0;
    const dt = (n, v, u, k) => h('div', { class: k }, h('dt', {}, n), h('dd', {}, v, u ? h('small', {}, ' ' + u) : null));
    let fosc = 0;
    if (plena(e)) for (let i = 1; i < e.pts.length; i += 1) if (G.sol(t0 + c.t[i] * 1000, e.pts[i].y, e.pts[i].x) < -4) fosc += c.d[i] - c.d[i - 1];
    const d = new Date(t0 || Date.now()), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const sel = h('select', { 'aria-label': 'Com hi vas', onchange: (ev) => A.mode(ev.target.value) }, ...Object.entries(G.activitats).map(([k, a]) => h('option', { value: k, selected: k === e.mode }, a.nom)));
    const hs = [];
    if (plena(e)) {
        if (c.gravat) hs.push(h('span', {}, `Gravada el ${d.toLocaleDateString('ca', { day: 'numeric', month: 'long' })}`), h('button', { class: 'bt', style: 'height:34px', onclick: () => { T.fita(); T.etapa().pts = e.pts.map(({ t, ...p }) => p); T.avisa(); } }, 'Planifica-la de nou'));
        else hs.push('Surts', h('input', { type: 'time', value: S.surt, 'aria-label': 'Hora de sortida', onchange: (ev) => ev.target.value && A.surt(ev.target.value) }), h('input', { type: 'date', value: iso, 'aria-label': 'Dia', onchange: (ev) => { const v = ev.target.value; if (!v) return; const n = S.et.filter(plena).indexOf(e), q = new Date(v + 'T00:00'); q.setDate(q.getDate() - n); S.dia = `${q.getFullYear()}-${String(q.getMonth() + 1).padStart(2, '0')}-${String(q.getDate()).padStart(2, '0')}`; T.avisa(); } }),
            h('button', { class: 'bt', style: 'height:34px;padding:0 10px', title: 'Ajusta el teu ritme', onclick: (ev) => { const r = [[0.75, 'Tranquil'], [1, 'Normal'], [1.25, 'Lleuger'], [1.5, 'Ràpid']]; obreMenu(ev.currentTarget, ...r.map(([v, t]) => op(t, () => { S.ritme = v; T.avisa(); }, { pres: String(S.ritme === v) }))); } }, { 0.75: 'Tranquil', 1: 'Normal', 1.25: 'Lleuger', 1.5: 'Ràpid' }[S.ritme] || 'Ritme'));
        if (fosc > 60) hs.push(h('span', { class: 'nit' }, `${T.num(fosc / 1000, 1)} km de nit`));
    } else hs.push(h('span', {}, T.mapa.dibuixant() ? 'Clica el mapa on vulguis començar.' : 'Prem «Dibuixa» i clica el mapa.'));
    const [pd, pr] = T.potDesfer(), mob = innerWidth < 801;
    on.replaceChildren(
        h('dl', { class: 'xifres' }, dt('Distància', T.num(c.km, c.km < 100 ? 1 : 0), 'km'), dt('Pujada', T.num(c.puja), 'm'), dt('Baixada', T.num(c.baixa), 'm', mob ? 'sec' : ''), dt('Temps', T.durada(c.temps)), dt('Arribada', plena(e) ? T.hora(t0 + c.temps * 1000) : '–'), dt('Cim', c.alt ? T.num(c.e[c.max]) : '–', c.alt ? 'm' : '', 'sec')),
        h('div', { class: 'horari' }, ...hs),
        h('div', { class: 'fila' },
            h('button', { class: 'bt' + (T.mapa.dibuixant() ? '' : ' fort'), 'aria-pressed': String(T.mapa.dibuixant()), title: 'Tecla D', onclick: () => A.fes('dibuixa') }, T.mapa.dibuixant() ? 'Fet' : 'Dibuixa'), sel,
            h('button', { class: 'bt', style: 'padding:0 12px', disabled: !pd, title: 'Desfés (Ctrl Z)', 'aria-label': 'Desfés', onclick: () => T.desfes() }, '↶'),
            h('button', { class: 'bt', style: 'padding:0 12px', disabled: !pr, title: 'Refés (Ctrl Y)', 'aria-label': 'Refés', onclick: () => T.refes() }, '↷')));
    if (S.et.filter(plena).length > 1) on.querySelector('.horari').append(h('button', { class: 'bt', style: 'height:34px;padding:0 10px', 'aria-pressed': String(S.totes), title: 'Mostra totes les etapes seguides a la cinta', onclick: () => { S.totes = !S.totes; T.avisa(); } }, 'Tot el viatge'));
}

/* ---- Accions sobre les etapes ---- */
const canvia = (f) => { const e = T.etapa(); if (!plena(e)) return; T.fita(); f(e); T.avisa(); };
const senseHora = (p) => p.map(({ t, ...q }) => q);
const vora = (p) => { const r = p.slice(); if (!r.length) return r; const { g, ...q } = r[0]; r[0] = q; if (p.some((x) => x.k)) { r[0] = { ...r[0], k: 1 }; r[r.length - 1] = { ...r[r.length - 1], k: 1 }; } return r; };
A.inverteix = () => canvia((e) => { const p = senseHora(e.pts).reverse(); e.pts = p.map(({ g, ...q }, i) => (i && p[i - 1].g ? { ...q, g: 1 } : q)); });
A.anadaTornada = () => canvia((e) => { const p = senseHora(e.pts), t = p.slice().reverse(); e.pts = [...p, ...t.map(({ g, ...q }, i) => (i && t[i - 1].g ? { ...q, g: 1 } : q)).slice(1)]; });
A.tornaInici = () => { const e = T.etapa(); if (!plena(e)) return; if (G.dist(e.pts[0], e.pts.at(-1)) < 30) return A.diu('La ruta ja acaba on comença.'); T.mapa.allarga({ x: e.pts[0].x, y: e.pts[0].y }); };
A.retalla = (a, b) => canvia((e) => { e.pts = vora(e.pts.slice(a, b + 1)); });
A.treuTram = (a, b) => canvia((e) => {
    const x = e.pts.slice(0, a + 1), y = e.pts.slice(b);
    if (x.length < 2 && y.length < 2) return;
    e.pts = x.length < 2 ? vora(y) : y.length < 2 ? vora(x) : [...x, { ...y[0], g: 1 }, ...y.slice(1)];
    if (e.pts.some((p) => p.g)) A.diu('El camí ha quedat tallat en dos trams.');
});
const reparteix = (e, talls) => { // talls: índexs interiors on es divideix
    const l = [0, ...talls, e.pts.length - 1], parts = [];
    for (let i = 0; i < l.length - 1; i++) if (l[i + 1] > l[i]) parts.push(vora(e.pts.slice(l[i], l[i + 1] + 1)));
    const w = parts.map(() => []);
    e.wps.forEach((p) => { let m = Infinity, k = 0; parts.forEach((q, i) => { const d = G.dist(p, q[G.proper(q, p)]); if (d < m) { m = d; k = i; } }); w[k].push(p); });
    const pos = S.et.indexOf(e), noves = parts.map((pts, i) => ({ ...e, id: i ? T.id() : e.id, nom: `${e.nom} · ${i + 1}`, color: (e.color + i) % T.colors.length, pts, wps: w[i] }));
    S.et = [...S.et.slice(0, pos), ...noves, ...S.et.slice(pos + 1)]; S.activa = noves[0].id;
};
A.divideix = (i) => { canvia((e) => i > 0 && i < e.pts.length - 1 && reparteix(e, [i])); T.mapa.aprop([]); };
A.divideixEn = (n) => { canvia((e) => { const c = T.calc(e), t = []; for (let k = 1; k < n; k++) t.push(G.cerca(c.t, (c.temps * k) / n)); reparteix(e, t); S.totes = true; }); T.mapa.aprop([]); A.diu(`Ruta repartida en ${n} etapes de durada semblant, una per dia.`, ['Desfés', () => T.desfes()]); };
A.separa = (a, b) => canvia((e) => { const n = T.nova({ nom: `${e.nom} (tram)`, mode: e.mode, pts: vora(e.pts.slice(a, b + 1)) }); S.activa = n.id; });
A.comenca = (i) => canvia((e) => { const p = senseHora(e.pts); e.pts = vora([...p.slice(i), ...p.slice(1, i + 1)]); });
const uneix = (l) => {
    if (l.length < 2) return A.diu('Cal més d’una etapa per unir-les.');
    T.fita();
    const pts = []; l.forEach((e) => e.pts.forEach((p, i) => { if (!i && pts.length) { if (G.dist(p, pts.at(-1)) < 60) return; p = { ...p, g: 1 }; } pts.push(p); }));
    const [e] = l, n = { ...e, nom: e.nom.replace(/ · \d+$/, ''), pts, wps: l.flatMap((q) => q.wps) };
    S.et = S.et.map((q) => (q === e ? n : q)).filter((q) => q === n || !l.includes(q)); S.activa = n.id; T.avisa();
};
A.uneixTotes = () => uneix(S.et.filter(plena));
A.alleuja = () => canvia((e) => { const a = e.pts.length, k = G.simplifica(e.pts, 4), s = new Set(k); e.pts = e.pts.filter((p, i) => s.has(i) || p.k); A.diu(`De ${T.num(a)} punts a ${T.num(e.pts.length)}, amb la mateixa forma.`, ['Desfés', () => T.desfes()]); });
A.altitud = () => pensa(async () => { const e = T.etapa(); if (!plena(e)) return; let p; try { p = await V.alcades(e.pts); } catch { throw new Error('No s’han pogut obtenir les altituds.'); } if (T.etapa(e.id)?.pts !== e.pts) return; T.fita(); T.etapa(e.id).pts = p; T.avisa(); A.diu('Altituds corregides amb el model del terreny.'); });
A.mode = (m) => { S.mode = m; const e = T.etapa(); if (e) { T.fita(); e.mode = m; } T.avisa(); if (plena(e) && T.mapa.dibuixant()) A.diu('Els trams nous seguiran aquesta activitat; els que ja hi ha no canvien.'); };
A.surt = (t) => { S.surt = t; T.avisa(); };
A.tema = () => { S.tema = document.documentElement.dataset.tema === 'fosc' ? 'clar' : 'fosc'; tema(); T.avisa('tema'); };
const tema = () => { document.documentElement.dataset.tema = S.tema || (matchMedia('(prefers-color-scheme:dark)').matches ? 'fosc' : 'clar'); };
A.buida = () => { T.fita(); S.et = []; S.activa = null; T.mapa.dibuixa(false); T.mapa.aprop([]); T.cinta.fixa(null); T.avisa(); A.diu('S’ha esborrat tot.', ['Desfés', () => T.desfes()]); };

A.aprop = (mena) => pensa(async () => {
    const e = T.etapa(); if (!plena(e)) return A.diu('Primer cal una ruta.');
    const c = T.calc(e), l = (await V.aprop(e.pts, mena)).map((p) => ({ ...p, km: c.d[G.proper(e.pts, p)] / 1000 })).sort((a, b) => a.km - b.km);
    if (S.activa !== e.id) return;
    T.mapa.aprop(l); T.cinta.pinta();
    const n = { aigua: ['font', 'fonts'], refugi: ['refugi o aixopluc', 'refugis i aixoplucs'], menjar: ['lloc per menjar o comprar', 'llocs per menjar o comprar'] }[mena];
    A.diu(l.length ? `${l.length} ${n[l.length > 1 ? 1 : 0]} a prop: ${l.slice(0, 4).map((p) => 'km ' + T.num(p.km, 1)).join(', ')}${l.length > 4 ? '…' : ''}` : `No hi consta cap ${n[0]} a prop de la ruta.`, l.length ? ['Amaga-ho', () => { T.mapa.aprop([]); T.cinta.pinta(); }] : null);
});

A.vesA = (q) => pensa(async () => { const l = await V.lloc(q, T.mapa.centre()); if (!l.length) return A.diu(`No s’ha trobat «${q}».`); const p = l.length > 1 ? null : l[0]; if (p) return T.mapa.vola(p); T.mapa.vola(l[0]); T.ordres.tria(l).then((x) => T.mapa.vola(x)); });
A.deA = (a, b, mode) => pensa(async () => {
    const [x] = await V.lloc(a, T.mapa.centre()); if (!x) return A.diu(`No s’ha trobat «${a}».`);
    await new Promise((r) => setTimeout(r, 1100)); // el cercador demana com a màxim una consulta per segon
    const [y] = await V.lloc(b, x); if (!y) return A.diu(`No s’ha trobat «${b}».`);
    const km = G.dist(x, y) / 1000; if (km > 250) return A.diu(`Entre ${x.nom} i ${y.nom} hi ha ${T.num(km)} km: és massa lluny per calcular-ho d’un sol cop.`);
    S.mode = mode; T.mapa.uneix([x, y], mode, `${x.nom} – ${y.nom}`);
});

/* ---- Fitxers i compartir ---- */
A.obre = async (fs) => {
    const noves = []; let mal = 0;
    for (const f of fs) try {
        const { et, wps } = await T.formats.llegeix(f);
        if (!et.length) { mal++; continue; }
        et[0].wps = wps; noves.push(...et);
    } catch { mal++; }
    if (noves.length) { T.fita(); S.et = S.et.filter(plena); const ids = noves.map((e) => T.nova(e)); S.activa = ids[0].id; T.mapa.dibuixa(false); T.avisa(); T.mapa.enquadra(ids); }
    if (mal) A.diu(mal > 1 ? `${mal} fitxers no contenen cap ruta que es pugui llegir.` : 'Aquest fitxer no conté cap ruta que es pugui llegir.');
};
A.exporta = (l) => {
    l = l.filter(plena); if (!l.length) return;
    const nom = h('input', { type: 'text', value: l.length > 1 ? 'La meva ruta' : l[0].nom, 'aria-label': 'Nom del fitxer', style: 'width:100%;height:46px;border:1px solid var(--ratlla);border-radius:3px;padding:0 12px;background:var(--pla);font-weight:600;font-size:18px' });
    const hores = h('input', { type: 'checkbox', style: 'width:20px;height:20px;accent-color:var(--gr)' });
    const fm = h('select', { class: 'camp', 'aria-label': 'Format', style: 'margin-top:12px' }, ...Object.entries(T.formats.mes).map(([k, m]) => h('option', { value: k }, m[0])));
    const baixa = () => {
        const t = hores.checked ? l.map((e) => { const c = T.calc(e), t0 = T.sortida(e); return c.t.map((s) => t0 + s * 1000); }) : null, [, tipus, fes] = T.formats.mes[fm.value];
        const u = URL.createObjectURL(new Blob([fes(l, t)], { type: tipus }));
        const a = h('a', { href: u, download: (nom.value.trim() || 'ruta').replace(/[\\/:*?"<>|]/g, '-') + '.' + fm.value }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
        $('#full').close();
    };
    full(h('h2', {}, 'Desa la ruta'), nom, fm, h('label', { style: 'display:flex;gap:10px;align-items:center;margin-top:14px;min-height:44px' }, hores, 'Inclou-hi l’hora prevista de pas per cada punt'), h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: baixa }, 'Baixa el fitxer'), h('button', { class: 'bt', onclick: () => { $('#full').close(); A.comparteix(); } }, 'Copia un enllaç'), tanca('Cancel·la')));
};
A.comparteix = () => pensa(async () => { const l = S.et.filter(plena); if (!l.length) return; if (!window.CompressionStream) throw new Error('Aquest navegador no permet crear enllaços. Desa el GPX i envia’l.'); A.copia(location.href.split('#')[0] + '#r' + (await G.empaqueta(l)), 'Enllaç copiat. Qui l’obri veurà la ruta.'); });

/* ---- Relat: la ruta explicada ---- */
A.textRelat = (e) => {
    const c = T.calc(e), t0 = T.sortida(e), volta = G.dist(e.pts[0], e.pts.at(-1)) < 120, r = [], ms = t0 + c.temps * 1000, H = (m) => T.hora(m);
    const pc = c.puja / Math.max(0.5, c.km);
    r.push(`${e.nom} és una ruta ${volta ? 'circular' : 'lineal'} de ${T.num(c.km, 1)} km, amb ${T.num(c.puja)} m de pujada i ${T.num(c.baixa)} m de baixada. ${pc < 12 ? 'El terreny és gairebé pla.' : pc < 35 ? 'El desnivell és suau.' : pc < 70 ? 'Té un desnivell considerable per a la distància.' : 'És una ruta de muntanya costeruda.'}`);
    const pu = G.pujades(c);
    if (c.alt && pu.length) {
        const p = pu[0]; let s = `La pujada principal va del km ${T.num(p.a, 1)} al ${T.num(p.b, 1)}: ${T.num(p.g)} m de desnivell a una mitjana del ${T.num(p.pc)} %.`;
        if (pu.length > 1) s += ` N’hi ha ${pu.length - 1} més de destacad${pu.length > 2 ? 'es' : 'a'}.`;
        r.push(s + ` El punt més alt és a ${T.num(c.e[c.max])} m, al km ${T.num(c.d[c.max] / 1000, 1)}.`);
    }
    const dia = G.dia(t0, e.pts.at(-1).y, e.pts.at(-1).x), A1 = G.activitats[e.mode].nom.toLowerCase();
    let s = c.gravat ? `Es va fer en ${T.durada(c.temps)}, de les ${H(t0)} a les ${H(ms)}.` : `${e.mode === 'recta' ? 'Caminant' : A1[0].toUpperCase() + A1.slice(1)} i sense comptar parades, es fa en ${T.durada(c.temps).replace(/ h 00$/, ' h')}. Sortint a les ${H(t0)}, s’arriba cap a les ${H(ms)}.`;
    if (dia.pon) { const q = (dia.pon - ms) / 60000; s += q < 0 ? ` El sol es pon a les ${H(dia.pon)}: l’últim tram és a les fosques, cal dur frontal.` : q < 60 ? ` El sol es pon a les ${H(dia.pon)}, amb només ${Math.round(q)} minuts de marge.` : ` El sol es pon a les ${H(dia.pon)}, i queda marge de sobres.`; }
    const mt = T.meteo.valora(e, t0); if (mt) s += ` La previsió és d’entre ${Math.round(mt.min)}° i ${Math.round(mt.max)}° de sensació${mt.que.length ? `, amb ${mt.que.join(', ')}` : ', sense pluja ni vent destacables'}.`;
    if (dia.surt && t0 < dia.surt) s += ` Se surt abans de l’alba, que és a les ${H(dia.surt)}.`;
    r.push(s);
    const fe = T.lents.totes.ferm; if (fe.hi(e, c)) { const q = T.lents.reparteix(fe, e).filter((x) => x.pc >= 8 && x.nom !== 'Sense dades'); if (q.length) r.push('El ferm és ' + q.map((x) => `${x.nom.toLowerCase()} (${T.num(x.pc)} %)`).join(', ') + '.'); }
    if (e.wps.length) r.push('Pel camí: ' + e.wps.map((w) => [c.d[G.proper(e.pts, w)] / 1000, w.nom]).sort((a, b) => a[0] - b[0]).map(([k, n]) => `${n} (km ${T.num(k, 1)})`).join(', ') + '.');
    return r;
};
A.relat = () => { const e = T.etapa(); if (!plena(e)) return; const r = A.textRelat(e); full(h('h2', {}, e.nom), ...r.map((t) => h('p', {}, t)), h('p', { style: 'color:var(--suau);font-size:15px' }, 'Els horaris són una estimació. Comproveu sempre la previsió del temps i l’estat dels camins.'), h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => { $('#full').close(); A.copia(r.join('\n\n'), 'Text copiat.'); } }, 'Copia el text'), tanca())); };

A.ajuda = () => {
    const a = (t, u) => h('a', { href: u, target: '_blank', rel: 'noopener' }, t), c = (l) => h('dl', {}, ...l.flatMap(([x, y]) => [h('dt', {}, x), h('dd', {}, y)]));
    full(h('h2', {}, 'Traça'), h('p', {}, 'Una eina per dibuixar rutes i preparar sortides. Tot es queda al teu navegador: no hi ha registre ni publicitat.'),
        h('h3', {}, 'Dibuixar'), h('p', {}, 'Prem «Dibuixa» i clica el mapa: el camí ressegueix els senders. Arrossega un punt blanc per moure’l, o qualsevol tram per fer-lo passar per un altre lloc.'),
        h('h3', {}, 'La cinta'), h('p', {}, 'És el perfil de la ruta sota el cel que hi haurà quan hi passis. Canvia l’hora de sortida i veuràs on t’enxampa la posta. El color del terreny indica el pendent: verd suau, taronja fort, granat molt fort. Clica-hi per dividir la ruta, o arrossega per triar-ne un tram.'),
        h('h3', {}, 'Parlar-hi'), h('p', {}, 'A la barra de dalt pots escriure un lloc o una ordre, com ara «de Vic a Rupit a peu», «divideix en 3 etapes» o «surt a les 7 i mitja».'),
        h('h3', {}, 'Temps i hora de sortida'), h('p', {}, '«Meteo» posa a la cinta la previsió de cada lloc a l’hora que hi passaràs. «Quan hi vaig?» compara totes les hores de sortida dels pròxims dies.'),
        h('h3', {}, 'Sobre el terreny'), h('p', {}, '«Vaig-hi» et guia amb el GPS, t’avisa si et desvies i grava el recorregut. Cal tenir la pantalla encesa. Abans de sortir, baixa’t el mapa des de «Més eines».'),
        h('h3', {}, 'Dreceres'), c([['/', 'Escriure una ordre'], ['D', 'Dibuixar o deixar de fer-ho'], ['Ctrl Z', 'Desfer'], ['Ctrl S', 'Desar el GPX'], ['Botó dret', 'Més opcions en un punt del mapa']]),
        h('h3', {}, 'Dades'), h('p', { style: 'font-size:15px' }, 'Mapes i camins © col·laboradors d’', a('OpenStreetMap', 'https://www.openstreetmap.org/copyright'), '. Mapes d’', a('OpenFreeMap', 'https://openfreemap.org'), ', ', a('ICGC', 'https://www.icgc.cat'), ' i ', a('OpenTopoMap', 'https://opentopomap.org'), '. Rutes de ', a('BRouter', 'https://brouter.de'), ', altituds de ', a('Mapterhorn', 'https://mapterhorn.com'), ', previsió d’', a('Open-Meteo', 'https://open-meteo.com'), ' i mapa dibuixat amb ', a('MapLibre', 'https://maplibre.org'), '. Per calcular rutes i mostrar mapes s’envien a aquests serveis els punts i les zones que consultes.'),
        h('div', { class: 'fila' }, tanca('Entesos')));
};

/* ---- Botons, teclat i arrencada ---- */
A.fes = (q, on) => ({
    mes: () => T.mapa.gl.zoomIn(), menys: () => T.mapa.gl.zoomOut(),
    soc: () => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => T.mapa.vola({ x: p.coords.longitude, y: p.coords.latitude }), () => A.diu('No s’ha pogut saber on ets. Comprova el permís d’ubicació.'), { timeout: 10000, enableHighAccuracy: true }) : A.diu('Aquest navegador no dona la ubicació.'),
    tres: () => $('[data-fa=tres]').setAttribute('aria-pressed', String(T.mapa.tres())),
    mapes: () => A.mapes(on), volta: () => A.volta(),
    aprop: () => obreMenu(on, ...Object.entries(V.menes).map(([k, m]) => op(m.nom, () => A.aprop(k))), ...(T.aprop?.length ? [h('hr'), op('Amaga-ho', () => { T.mapa.aprop([]); T.cinta.pinta(); })] : [])),
    dibuixa: () => { if (!T.mapa.dibuixant() && !T.etapa()) { T.fita(); T.nova(); } T.mapa.dibuixa(!T.mapa.dibuixant()); T.avisa(); },
    nova: () => { const b = S.et.find((e) => !e.pts.length); T.fita(); if (b) S.activa = b.id; else T.nova(); T.mapa.aprop([]); T.mapa.dibuixa(true); T.avisa(); },
    obre: () => $('#fitxer').click(),
    exemple: () => { T.fita(); T.nova({ nom: T.exemple.nom, mode: 'peu', color: 0, pts: G.desplega(T.exemple.p), wps: [{ x: 1.8115, y: 41.60537, nom: 'Mirador' }] }); T.avisa(); T.mapa.enquadra(); },
    desfes: () => T.desfes(),
}[q]?.());

(async () => {
    T.visor = new URLSearchParams(location.search).has('visor');
    document.documentElement.classList.toggle('visor', T.visor);
    if (!T.visor) await T.recupera();
    const compartit = location.hash.startsWith('#r') && location.hash.length > 20 ? location.hash.slice(2) : null;
    tema(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tema);
    T.mapa.inicia(); T.cinta.inicia(); T.ordres.inicia();
    T.quan((q) => { if (q === 'mode') return tauler(); if (q === 'tema' || q === 'mapa') return; banderoles(); tauler(); T.mapa.gl.resize(); T.mapa.pinta(); T.cinta.pinta(); });
    if (compartit) {
        try { const l = await G.desempaqueta(compartit); if (!l.length) throw 0; T.fita(); const n = l.map((e) => T.nova(e)); S.activa = n[0].id; setTimeout(() => T.mapa.enquadra(n), 300); }
        catch { A.diu('Aquest enllaç està incomplet i no s’ha pogut obrir.'); }
        if (!T.visor) history.replaceState(null, '', location.pathname + location.search);
    }
    T.avisa();
    Promise.all(['600 13px Barlow', '600 14px Barlow'].map((f) => document.fonts.load(f))).then(() => T.cinta.pinta(), () => {});
    addEventListener('click', (e) => { const b = e.target.closest('[data-fa]'); if (b) { e.stopPropagation(); A.fes(b.dataset.fa, b); } });
    addEventListener('pointerdown', (e) => { if (!e.target.closest('#menu')) A.tancaMenu(); }, true);
    $('#marca').onclick = A.ajuda;
    $('#full').addEventListener('click', (e) => { if (e.target === $('#full')) $('#full').close(); });
    $('#fitxer').onchange = (e) => { A.obre([...e.target.files]); e.target.value = ''; };
    addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { A.tancaMenu(); if (!$('#full').open && !/INPUT|SELECT/.test(e.target.tagName)) { T.cinta.fixa(null); if (T.mapa.dibuixant()) T.mapa.dibuixa(false); } return; }
        if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || $('#full').open) return;
        const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
        const f = c ? { z: () => (e.shiftKey ? T.refes() : T.desfes()), y: () => T.refes(), s: () => A.exporta(S.et), o: () => A.fes('obre') }[k] : { '/': () => $('#diu').focus(), d: () => A.fes('dibuixa'), delete: () => { const r = T.cinta.rang(); if (r) { A.treuTram(...r); T.cinta.fixa(null); } } }[k];
        if (f) { e.preventDefault(); f(); }
    });
    let n = 0;
    addEventListener('dragenter', (e) => { if (e.dataTransfer?.types.includes('Files')) { n++; $('#deixa').hidden = false; } });
    addEventListener('dragleave', () => { if (--n <= 0) { n = 0; $('#deixa').hidden = true; } });
    addEventListener('dragover', (e) => e.preventDefault());
    addEventListener('drop', (e) => { e.preventDefault(); n = 0; $('#deixa').hidden = true; if (e.dataTransfer.files.length) A.obre([...e.dataTransfer.files]); });
})();
})();
