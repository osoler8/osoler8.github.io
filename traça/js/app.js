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

/* Icona vectorial. */
T.ic = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = T.icones[n] || ''; return s; };
A.eines = { h, op, obreMenu, full, tanca, pensa, plena };

/* ---- Menús d'etapa i de punt ---- */
A.menuEtapa = (e, on) => {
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
};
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
/* Canviar d'activitat recalcula el camí entre els punts d'ancoratge, perquè el mapa mostri el que diu el plafó. */
A.mode = (m) => {
    S.mode = m; const e = T.etapa(); if (!e || e.mode === m) return T.avisa();
    const vell = e.mode, base = e.pts.some((p) => p.k) ? T.mapa.ancora(e.pts) : e.pts, k = base.filter((p) => p.k), per = (x) => G.activitats[x].perfil; T.fita(); e.mode = m; T.avisa();
    if (!plena(e) || k.length < 2 || k.length > 40 || e.pts.some((p) => p.g) || T.calc(e).gravat || per(m) === per(vell)) return;
    pensa(async () => { let r = []; for (let i = 0; i < k.length - 1; i += 9) { const q = k.slice(i, i + 10), t = await V.ruta(q, m); q.forEach((p) => { const j = G.proper(t, p); t[j] = { ...t[j], k: 1 }; }); r = r.length ? [...r, ...t.slice(1)] : t; } const x = T.etapa(e.id); if (!x || x.mode !== m) return; x.pts = r.map((p, i) => (i && i < r.length - 1 ? p : { ...p, k: 1 })); T.avisa(); A.diu('Camí recalculat per a aquesta activitat.', ['Desfés', () => T.desfes()]); });
};
A.surt = (t) => { S.surt = t; T.avisa(); };
A.tema = () => { S.tema = document.documentElement.dataset.tema === 'fosc' ? 'clar' : 'fosc'; tema(); T.avisa('tema'); };
const tema = A.aplicaTema = () => { document.documentElement.dataset.tema = S.tema || (matchMedia('(prefers-color-scheme:dark)').matches ? 'fosc' : 'clar'); };


A.aprop = (mena) => pensa(async () => {
    const e = T.etapa(); if (!plena(e)) return A.diu('Primer cal una ruta.');
    const c = T.calc(e), l = (await V.aprop(e.pts, mena)).map((p) => ({ ...p, km: c.d[G.proper(e.pts, p)] / 1000 })).sort((a, b) => a.km - b.km);
    if (S.activa !== e.id) return;
    T.mapa.aprop(l); T.cinta.pinta();
    T.vista('ruta', { pest: 'aprop', mena }); if (!l.length) A.diu(`${V.menes[mena].nom}: no hi consta res a prop de la ruta.`);
});

A.vesA = (q) => pensa(async () => { const l = await V.lloc(q, T.mapa.centre()); if (!l.length) return A.diu(`No s’ha trobat «${q}».`); const p = l.length > 1 ? null : l[0]; if (p) return T.mapa.vola(p); T.mapa.vola(l[0]); T.ordres.tria(l).then((x) => T.mapa.vola(x)); });
A.deA = (a, b, mode) => pensa(async () => {
    const [x] = await V.lloc(a, T.mapa.centre()); if (!x) return A.diu(`No s’ha trobat «${a}».`);
    await new Promise((r) => setTimeout(r, 1100)); // el cercador demana com a màxim una consulta per segon
    const [y] = await V.lloc(b, x); if (!y) return A.diu(`No s’ha trobat «${b}».`);
    const km = G.dist(x, y) / 1000; if (km > 250) return A.diu(`Entre ${x.nom} i ${y.nom} hi ha ${T.num(km)} km: és massa lluny per calcular-ho d’un sol cop.`);
    S.mode = mode; const pts = T.mapa.marca(await V.ruta([x, y], mode)); await A.posaRuta({ nom: `${x.nom} – ${y.nom}`, mode, pts });
});

/* ---- Fitxers i compartir ---- */
A.obre = (fs) => pensa(async () => {
    const gr = []; let mal = 0;
    for (const f of fs) try { const { et, wps } = await T.formats.llegeix(f); if (!et.length) { mal++; continue; } et[0].wps = wps; gr.push(et); } catch { mal++; }
    if (mal) A.diu(mal > 1 ? `${mal} fitxers no contenen cap ruta que es pugui llegir.` : 'Aquest fitxer no conté cap ruta que es pugui llegir.');
    if (!gr.length) return;
    const junt = async (l) => { await A.novaRuta(); S.nom = l[0].nom; const n = l.map((e) => T.nova(e)); S.activa = n[0].id; S.totes = n.length > 1 && !n.some((e) => T.calc(e).gravat); T.avisa(); T.vista('ruta'); setTimeout(() => T.mapa.enquadra(n), 60); };
    if (gr.length === 1) return junt(gr[0]);
    full(h('h2', {}, `Has obert ${gr.length} fitxers`), h('p', {}, 'Són etapes d’una mateixa ruta, o rutes diferents?'), h('div', { class: 'fila' },
        h('button', { class: 'bt fort', onclick: () => { $('#full').close(); pensa(async () => { for (const et of gr) await T.bib.afegeix(et.map((e, i) => ({ id: T.id(), color: i % T.colors.length, mode: S.mode, vis: true, ...e, wps: (e.wps || []).map((w) => ({ id: T.id(), ...w })) })), et[0].nom); T.vista('rutes'); A.diu(`${gr.length} rutes desades.`); }); } }, 'Rutes diferents'),
        h('button', { class: 'bt', onclick: () => { $('#full').close(); junt(gr.flat()); } }, 'Etapes d’una ruta'), tanca('Cancel·la')));
});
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
    full(h('h2', {}, 'Com funciona Traça'),
        h('h3', {}, 'La cinta del cel'), h('p', {}, 'És el perfil de la ruta sota el cel que hi haurà quan hi passis. Clica-hi per dividir la ruta o posar-hi un punt; arrossega per triar-ne un tram. El botó de la dreta canvia què mostren els colors.'),
        h('h3', {}, 'Dibuixar'), h('p', {}, 'Prem «Edita» i clica el mapa: el camí ressegueix els senders. Arrossega un punt blanc o qualsevol tram per fer-lo passar per un altre lloc.'),
        h('h3', {}, 'Parlar-hi'), h('p', {}, 'A la barra de cerca pots escriure «de Vic a Rupit a peu», «volta de 12 km», «divideix en 3 etapes» o «surt a les 7 i mitja».'),
        h('h3', {}, 'Sobre el terreny'), h('p', {}, '«Comença» et guia amb el GPS, t’avisa si et desvies i grava el recorregut. Cal tenir la pantalla encesa. Abans de sortir, baixa’t el mapa des d’«Eines».'),
        h('h3', {}, 'Dreceres'), c([['/ o Ctrl K', 'Cercar'], ['N', 'Començar de nou'], ['V', 'Fer una volta'], ['D', 'Editar el camí'], ['Ctrl Z', 'Desfer'], ['Ctrl S', 'Baixar la ruta'], ['Botó dret', 'Més opcions en un punt del mapa']]),
        h('h3', {}, 'Dades i privacitat'), h('p', {}, 'Les teves rutes es queden en aquest navegador. Per calcular camins i mostrar mapes s’envien als serveis següents els punts i les zones que consultes.'),
        h('p', { class: 'nota' }, 'Mapes i camins © col·laboradors d’', a('OpenStreetMap', 'https://www.openstreetmap.org/copyright'), '. Mapes d’', a('OpenFreeMap', 'https://openfreemap.org'), ', ', a('ICGC', 'https://www.icgc.cat'), ', ', a('IGN', 'https://www.ign.es'), ', ', a('OpenTopoMap', 'https://opentopomap.org'), ', ', a('CyclOSM', 'https://www.cyclosm.org'), ' i ', a('Waymarked Trails', 'https://waymarkedtrails.org'), '. Rutes de ', a('BRouter', 'https://brouter.de'), ', altituds de ', a('Mapterhorn', 'https://mapterhorn.com'), ', previsió d’', a('Open-Meteo', 'https://open-meteo.com'), ', mapa amb ', a('MapLibre', 'https://maplibre.org'), ' i icones de ', a('Lucide', 'https://lucide.dev'), '.'),
        h('div', { class: 'fila' }, tanca('Entesos')));
};

/* ---- Rutes: nova, obrir ---- */
const buit = () => { T.oblidaHistorial(); T.mapa.dibuixa(false); T.mapa.aprop([]); T.mapa.propostes([]); T.mapa.pins([]); T.cinta.fixa(null); T.meteo.oblida(); };
A.novaRuta = async () => { await T.desaAra(); S.et = []; S.activa = null; S.rid = null; S.nom = ''; S.totes = false; S.dia = null; buit(); T.avisa(); };
A.obreRuta = (id) => pensa(async () => { await T.desaAra(); const r = await T.bib.llegeix(id); if (!r) return A.diu('Aquesta ruta ja no hi és.'); S.et = r.et; S.activa = r.et[0].id; S.rid = r.id; S.nom = r.nom; S.totes = r.et.length > 1; buit(); T.avisa(); T.vista('ruta'); setTimeout(() => T.mapa.enquadra(), 60); });
/* Posa una etapa nova a la ruta oberta, o en comença una si no n'hi ha cap. */
A.posaRuta = async (o, afegeix) => { if (!afegeix && S.et.some(plena)) await A.novaRuta(); T.fita(); S.et = S.et.filter(plena); if (!S.et.length) S.nom = o.nom; const e = T.nova(o); T.mapa.propostes([]); T.mapa.pins([]); T.mapa.dibuixa(false); T.avisa(); T.vista('ruta'); setTimeout(() => T.mapa.enquadra([e]), 60); return e; };

/* ---- Botons, teclat i arrencada ---- */
A.ubica = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => { const q = { x: p.coords.longitude, y: p.coords.latitude, ac: p.coords.accuracy, ...(p.coords.altitude != null && { e: p.coords.altitude }) }; S.lloc = { x: +q.x.toFixed(4), y: +q.y.toFixed(4) }; T.avisa('lloc'); ok(q); }, (e) => { if (e.code === 1) T.grava.permis(); no(new Error(e.code === 1 ? 'La ubicació està bloquejada en aquest navegador.' : 'Ara mateix no arriba la ubicació. Torna-ho a provar a cel obert.')); }, { timeout: 15000, enableHighAccuracy: true, maximumAge: 30000 }) : no(new Error('Aquest navegador no dona la ubicació.')));
A.fes = (q, on) => ({
    mes: () => T.mapa.gl.zoomIn(), menys: () => T.mapa.gl.zoomOut(),
    soc: () => pensa(async () => { const p = await A.ubica(); T.mapa.vola(p); T.mapa.pins([{ ...p, text: 'Ets aquí', color: '#2f7df6' }]); }),
    tres: () => { const v = T.mapa.tres(); $('[data-fa=tres]').setAttribute('aria-pressed', String(v)); },
    mapes: () => A.mapes(on), volta: () => A.volta(),
    dibuixa: async () => { if (T.mapa.dibuixant()) { T.mapa.dibuixa(false); return T.avisa(); } if (!T.etapa()) { T.fita(); T.nova({ nom: 'Ruta nova' }); } T.mapa.propostes([]); T.mapa.pins([]); T.mapa.dibuixa(true); T.avisa(); T.vista('ruta', {}, 'baix'); },
    nova: () => { const b = S.et.find((e) => !e.pts.length); T.fita(); if (b) S.activa = b.id; else T.nova(); T.mapa.aprop([]); T.mapa.dibuixa(true); T.avisa(); T.vista('ruta', {}, 'baix'); },
    obre: () => $('#fitxer').click(), desfes: () => T.desfes(),
}[q]?.());

A.arrenca = async () => {
    T.visor = new URLSearchParams(location.search).has('visor');
    document.documentElement.classList.toggle('visor', T.visor);
    if (!T.visor) await T.recupera();
    const compartit = location.hash.startsWith('#r') && location.hash.length > 20 ? location.hash.slice(2) : null;
    tema(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tema);
    T.mapa.inicia(); T.cinta.inicia(); T.ordres.inicia(); T.vistes.inicia();
    T.quan((q) => {
        document.documentElement.classList.toggle('sensecinta', !plena(T.etapa()));
        if (q === 'mode') return T.vistes.repinta('mode');
        if (q === 'tema' || q === 'mapa' || q === 'capes' || q === 'lloc') return T.vistes.repinta(q);
        if (q === 'ajust') return; T.vistes.repinta(q); if (q === 'bib') return S.histo && T.mapa.pinta();
        T.mapa.gl.resize(); T.mapa.pinta(); T.cinta.pinta();
        const e = T.etapa(); if (plena(e)) $('#lent').replaceChildren(T.ic('lent'), T.lents.de(e).nom);
    });
    let hiHa = false;
    if (compartit) {
        try { const l = await G.desempaqueta(compartit); if (!l.length) throw 0; if (!T.visor) { S.et = []; S.rid = null; S.nom = l[0].nom; } const n = l.map((e) => T.nova(e)); S.activa = n[0].id; hiHa = true; setTimeout(() => T.mapa.enquadra(n), 400); }
        catch { A.diu('Aquest enllaç està incomplet i no s’ha pogut obrir.'); }
        if (!T.visor) history.replaceState(null, '', location.pathname + location.search);
    }
    T.vista(hiHa ? 'ruta' : 'inici'); T.avisa(); if (!T.visor) T.grava.recupera();
    ['600 13px Hanken', '600 14px Hanken'].forEach((f) => document.fonts.load(f).then(() => { T.cinta.pinta(); T.vistes.repinta('lloc'); }, () => {}));
    addEventListener('click', (e) => { const b = e.target.closest('[data-fa]'); if (b) { e.stopPropagation(); A.fes(b.dataset.fa, b); } });
    addEventListener('pointerdown', (e) => { if (!e.target.closest('#menu')) A.tancaMenu(); }, true);
    $('#lent').onclick = (e) => { e.stopPropagation(); A.lents(e.currentTarget); };
    $('#full').addEventListener('click', (e) => { if (e.target === $('#full')) $('#full').close(); });
    $('#fitxer').onchange = (e) => { A.obre([...e.target.files]); e.target.value = ''; };
    addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { A.tancaMenu(); if (!$('#full').open && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { T.cinta.fixa(null); if (T.mapa.dibuixant()) { T.mapa.dibuixa(false); T.avisa(); } } return; }
        const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
        if (c && k === 'k') { e.preventDefault(); return $('#diu').focus(); }
        if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || $('#full').open || T.visor) return;
        const f = c ? { z: () => (e.shiftKey ? T.refes() : T.desfes()), y: () => T.refes(), s: () => A.exporta(S.et), o: () => A.fes('obre') }[k] : { '/': () => $('#diu').focus(), d: () => A.fes('dibuixa'), n: () => { A.novaRuta(); T.vista('inici'); }, v: () => A.volta(), delete: () => { const r = T.cinta.rang(); if (r) { A.treuTram(...r); T.cinta.fixa(null); } } }[k];
        if (f) { e.preventDefault(); f(); }
    });
    let n = 0;
    addEventListener('dragenter', (e) => { if (e.dataTransfer?.types.includes('Files')) { n++; $('#deixa').hidden = false; } });
    addEventListener('dragleave', () => { if (--n <= 0) { n = 0; $('#deixa').hidden = true; } });
    addEventListener('dragover', (e) => e.preventDefault());
    addEventListener('drop', (e) => { e.preventDefault(); n = 0; $('#deixa').hidden = true; const f = [...e.dataTransfer.files], im = f.filter((x) => /image\/jpeg/.test(x.type)), al = f.filter((x) => !im.includes(x)); if (im.length) A.fotos(im); if (al.length) A.obre(al); });
};
})();
