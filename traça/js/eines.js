/* Traça · eines: motxilla, energia, seguretat, fotos, vol, coordenades i còpies de seguretat. */
(() => {
const S = T.estat, G = T.geo, V = T.serveis, A = T.app, { h, full, tanca, pensa, plena } = A.eines, $ = (s) => document.querySelector(s);
const bici = (m) => /btt|gravel|bici|carretera/.test(m);

/* ---- Energia i motxilla ---- */
A.energia = (e) => {
    const c = T.calc(e), k = bici(e.mode) ? 0.32 : e.mode === 'correr' ? 1 : 0.72, m = T.meteo.valora(e, T.sortida(e)), H = c.temps / 3600;
    const calor = m ? Math.max(0, m.max - 18) * 0.03 : 0;
    return { kcal: Math.round((S.pes * c.km * k + S.pes * c.puja * 0.0094) / 10) * 10, aigua: Math.max(0.5, Math.round(H * (0.4 + calor) * 2) / 2) };
};
A.motxilla = (e) => {
    const c = T.calc(e), t0 = T.sortida(e), H = c.temps / 3600, q = A.energia(e), m = T.meteo.valora(e, t0), u = e.pts.at(-1), pon = G.dia(t0, u.y, u.x).pon, fi = t0 + c.temps * 1000, B = bici(e.mode), l = [];
    const p = (id, t, per) => l.push({ id, t, per });
    p('aigua', `${T.num(q.aigua, 1)} litres d’aigua`, `per a ${T.durada(c.temps)}`);
    if (H > 1.5) p('menjar', H > 4 ? 'Dinar i alguna cosa per picar' : 'Alguna cosa per picar', `gastaràs unes ${T.num(q.kcal)} kcal`);
    p('mobil', H > 4 ? 'Mòbil carregat i bateria externa' : 'Mòbil carregat', 'per seguir la ruta i trucar al 112');
    if (pon && fi > pon - 3600000) p('frontal', 'Llum frontal', fi > pon ? 'arribaràs de nit' : 'arribaràs just abans de la posta');
    if (m) { if (m.pp >= 25) p('pluja', 'Impermeable', `pluja probable: ${Math.round(m.pp)} %`); if (m.min < 8) p('abric', m.min < 0 ? 'Abric gruixut, guants i gorro' : 'Una capa d’abric', `sensació de ${Math.round(m.min)}°`); if (m.max > 20) p('solar', 'Crema solar i gorra', `fins a ${Math.round(m.max)}° de sensació`); if (m.r > 40) p('vent', 'Tallavent', `ràfegues de ${Math.round(m.r)} km/h`); }
    else { p('capa', 'Una capa d’abric o impermeable', 'consulta la previsió per afinar-ho'); }
    if (B) { p('casc', 'Casc'); p('punxada', 'Càmera o kit antipunxades i manxa'); if (pon && fi > pon - 5400000) p('llums', 'Llums de bici davant i darrere'); } else if (c.puja > 600) p('bastons', 'Bastons', `${T.num(c.puja)} m de pujada`);
    if (!B && (c.km > 5 || c.puja > 300)) p('calcat', 'Calçat de muntanya amb bona sola');
    if (H > 2) p('farmaciola', 'Farmaciola petita i manta tèrmica');
    S.motPropi.forEach((t, i) => l.push({ id: 'x' + i + t, t, propi: i }));
    return l;
};

/* ---- Coordenades ---- */
A.utm = (p) => {
    const z = Math.floor((p.x + 180) / 6) + 1, r = Math.PI / 180, a = 6378137, f = 1 / 298.257222101, k0 = 0.9996, e2 = f * (2 - f), ep = e2 / (1 - e2), la = p.y * r, L = (p.x - (z * 6 - 183)) * r;
    const N = a / Math.sqrt(1 - e2 * Math.sin(la) ** 2), t = Math.tan(la) ** 2, c = ep * Math.cos(la) ** 2, B = Math.cos(la) * L;
    const M = a * ((1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256) * la - ((3 * e2) / 8 + (3 * e2 ** 2) / 32 + (45 * e2 ** 3) / 1024) * Math.sin(2 * la) + ((15 * e2 ** 2) / 256 + (45 * e2 ** 3) / 1024) * Math.sin(4 * la) - ((35 * e2 ** 3) / 3072) * Math.sin(6 * la));
    const E = k0 * N * (B + ((1 - t + c) * B ** 3) / 6 + ((5 - 18 * t + t * t + 72 * c - 58 * ep) * B ** 5) / 120) + 500000;
    let Y = k0 * (M + N * Math.tan(la) * (B * B / 2 + ((5 - t + 9 * c + 4 * c * c) * B ** 4) / 24 + ((61 - 58 * t + t * t + 600 * c - 330 * ep) * B ** 6) / 720)); if (p.y < 0) Y += 1e7;
    return `${z}${p.y >= 0 ? 'N' : 'S'} ${Math.round(E)} ${Math.round(Y)}`;
};
const gms = (v, a, b) => { const q = Math.abs(v), g = Math.floor(q), m = Math.floor((q - g) * 60), s = ((q - g) * 60 - m) * 60; return `${g}° ${m}′ ${s.toFixed(1).replace('.', ',')}″ ${v >= 0 ? a : b}`; };
A.sos = () => {
    const c = h('div', {}, h('p', {}, 'Buscant la teva posició…'));
    full(h('h2', {}, 'Emergència'), h('a', { class: 'bt fort ple', href: 'tel:112', style: 'text-decoration:none;font-size:20px;min-height:60px' }, T.ic('sos'), 'Truca al 112'), h('p', { class: 'nota', style: 'margin-top:12px' }, 'Digues què ha passat, quantes persones sou i on sou. No pengis fins que t’ho diguin.'), c, h('div', { class: 'fila' }, tanca()));
    A.ubica().then((p) => { const t = `${p.y.toFixed(5)}, ${p.x.toFixed(5)}`; c.replaceChildren(h('dl', { class: 'dades' }, ...[['Coordenades', t], ['Graus', `${gms(p.y, 'N', 'S')}, ${gms(p.x, 'E', 'O')}`], ['UTM', A.utm(p)], ['Precisió', `${Math.round(p.ac)} m`], ...(p.e != null ? [['Altitud', `${Math.round(p.e)} m`]] : [])].flatMap(([a, b]) => [h('dt', {}, a), h('dd', { style: 'color:inherit;font-weight:650' }, b)])), h('div', { class: 'fila' }, h('button', { class: 'bt', onclick: () => envia('Necessito ajuda', `Necessito ajuda. Soc aquí: ${t} (https://www.openstreetmap.org/?mlat=${p.y.toFixed(5)}&mlon=${p.x.toFixed(5)}#map=16/${p.y.toFixed(5)}/${p.x.toFixed(5)})`) }, T.ic('comparteix'), 'Envia la meva posició'))); }, (e) => c.replaceChildren(h('p', {}, e.message)));
};
const envia = async (titol, text) => { if (navigator.share) try { await navigator.share({ title: titol, text }); return; } catch (e) { if (e.name === 'AbortError') return; } $('#full').close(); A.copia(text, 'Text copiat. Enganxa’l en un missatge.'); };
A.avisaAlgu = () => pensa(async () => {
    const l = S.et.filter(plena), e = T.etapa(); if (!plena(e)) return A.diu('Primer cal una ruta.');
    const c = T.calc(e), t0 = c.gravat ? Date.now() : T.sortida(e), fi = t0 + c.temps * 1000, marge = Math.max(3600000, c.temps * 250), enl = location.origin + location.pathname + '#r' + (await G.empaqueta(l));
    const t = `Vaig a fer «${S.nom || e.nom}» (${T.num(c.km, 1)} km, ${G.activitats[e.mode].nom.toLowerCase()}).\nSurto ${new Date(t0).toLocaleDateString('ca', { weekday: 'long', day: 'numeric', month: 'long' })} a les ${T.hora(t0)} i compto acabar cap a les ${T.hora(fi)}.\nSi no saps res de mi a les ${T.hora(fi + marge)}, truca’m; si no contesto, avisa el 112.\nLa ruta: ${enl}`;
    const a = h('textarea', { class: 'camp', rows: 9, 'aria-label': 'Missatge' }, t);
    full(h('h2', {}, 'Avisa algú del teu pla'), h('p', {}, 'Repassa el missatge i envia’l a qui vulguis abans de sortir.'), a, h('div', { class: 'fila' }, h('button', { class: 'bt fort', onclick: () => envia('El meu pla', a.value) }, T.ic('comparteix'), 'Envia-ho'), tanca()));
});

/* ---- Fitxa d'un lloc del mapa ---- */
A.fitxaLloc = (p) => {
    const alt = h('span', {}, 'altitud…'), tm = h('span', {}), d = G.dia(Date.now(), p.y, p.x), el = h('div', {}, h('b', {}, `${p.y.toFixed(5)}, ${p.x.toFixed(5)}`), h('div', {}, alt, d.pon ? ` · posta ${T.hora(d.pon)}` : ''), tm, h('div', { class: 'nota' }, 'UTM ' + A.utm(p)), h('div', { class: 'fila' },
        h('button', { class: 'bt', onclick: () => { po.remove(); A.volta(p); } }, 'Volta des d’aquí'), h('button', { class: 'bt', onclick: () => { po.remove(); A.finsA(p); } }, 'Ves-hi'), h('button', { class: 'bt', onclick: () => { po.remove(); T.fita(); T.nova({ nom: S.et.length ? undefined : 'Ruta nova', pts: [{ ...p, k: 1 }] }); const e = T.etapa(); if (!e.nom) e.nom = `Etapa ${S.et.length}`; T.mapa.dibuixa(true); T.avisa(); T.vista('ruta', {}, 'baix'); } }, 'Dibuixa des d’aquí'), h('button', { class: 'bt', onclick: () => { po.remove(); A.copia(`${p.y.toFixed(5)}, ${p.x.toFixed(5)}`, 'Coordenades copiades.'); } }, 'Copia')));
    const po = new maplibregl.Popup({ offset: 6, maxWidth: '330px', padding: { top: 78, bottom: 10, left: 10, right: 70 } }).setLngLat([p.x, p.y]).setDOMContent(el).addTo(T.mapa.gl);
    V.alcades([p]).then(([q]) => (alt.textContent = `${T.num(q.e)} m`), () => (alt.textContent = 'altitud no disponible'));
    V.tempsLloc(p).then((w) => { const i = Math.round((Date.now() / 1000 - w.time[0]) / 3600); tm.textContent = `Ara: ${Math.round(w.temperature_2m[i])}°, ${T.meteo.cel(w.weather_code[i])}, ràfegues de ${Math.round(w.wind_gusts_10m[i])} km/h`; }, () => {});
};
A.finsA = (p) => T.vista('anar', { fi: p });

/* ---- Fotos geolocalitzades ---- */
const exif = (b) => {
    const v = new DataView(b); if (v.getUint16(0) !== 0xffd8) return null;
    let o = 2;
    while (o < v.byteLength - 4) {
        const m = v.getUint16(o), l = v.getUint16(o + 2);
        if (m === 0xffe1 && v.getUint32(o + 4) === 0x45786966) {
            const t = o + 10, le = v.getUint16(t) === 0x4949, u16 = (q) => v.getUint16(q, le), u32 = (q) => v.getUint32(q, le);
            const taula = (q) => { const r = {}, n = u16(q); for (let i = 0; i < n; i++) { const e = q + 2 + i * 12; r[u16(e)] = e; } return r; };
            const d0 = taula(t + u32(t + 4)); if (!d0[0x8825]) return null;
            const g = taula(t + u32(d0[0x8825] + 8)); if (!g[2] || !g[4]) return null;
            const gr = (e) => { const q = t + u32(e + 8), f = (k) => u32(q + k * 8) / (u32(q + k * 8 + 4) || 1); return f(0) + f(1) / 60 + f(2) / 3600; }, ll = (e) => String.fromCharCode(v.getUint8(e + 8));
            const p = { y: gr(g[2]) * (ll(g[1]) === 'S' ? -1 : 1), x: gr(g[4]) * (ll(g[3]) === 'W' ? -1 : 1) };
            return isFinite(p.x) && isFinite(p.y) && (p.x || p.y) ? p : null;
        }
        if ((m & 0xff00) !== 0xff00) return null;
        o += 2 + l;
    }
    return null;
};
A.fotos = (fs) => pensa(async () => {
    const e = T.etapa(); if (!plena(e)) return A.diu('Obre primer la ruta on vols posar les fotos.');
    const n = []; let mal = 0;
    for (const f of fs) try { const p = exif(await f.arrayBuffer()); if (!p) { mal++; continue; } const b = await createImageBitmap(f, { resizeWidth: 420, resizeQuality: 'medium' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); n.push({ id: T.id(), ...p, nom: f.name.replace(/\.[^.]+$/, '').slice(0, 24), foto: c.toDataURL('image/jpeg', 0.74) }); } catch { mal++; }
    if (n.length) { T.fita(); const q = T.etapa(e.id); q.wps = [...q.wps, ...n]; T.avisa(); }
    A.diu(n.length ? `${n.length} ${n.length > 1 ? 'fotos posades' : 'foto posada'} al mapa.${mal ? ` ${mal} no porten ubicació.` : ''}` : 'Aquestes fotos no porten la ubicació. Fes servir els originals: moltes aplicacions l’esborren.');
});

/* ---- Vol en 3D ---- */
A.sobrevola = () => {
    const e = T.etapa(); if (!plena(e)) return A.diu('Primer cal una ruta.');
    T.mapa.dibuixa(false); T.vista('ruta', {}, 'baix');
    const el = $('#guiatge'), c = T.calc(e), r = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Posició del vol' }), x = h('span', {}), pb = h('button', { class: 'bt', onclick: () => pb.replaceChildren(T.ic(vol.pausa() ? 'play' : 'pausa')), 'aria-label': 'Pausa o continua' }, T.ic('pausa'));
    const vol = T.mapa.vol(e, (u, i) => { r.value = u * 1000; x.textContent = `km ${T.num(c.d[i] / 1000, 1)}${c.alt ? ` · ${T.num(c.e[i])} m · ${T.num(c.pend[i])} %` : ''}`; T.cinta.passa(i); }, () => { el.hidden = true; T.cinta.passa(null); T.mapa.aqui(null); setTimeout(() => T.mapa.enquadra([e]), 950); });
    r.oninput = () => vol.ves(r.value / 1000);
    el.hidden = false; el.classList.remove('fora'); el.replaceChildren(h('b', {}, x), r, h('div', { class: 'fila' }, pb, h('button', { class: 'bt', onclick: () => vol.atura() }, 'Acaba')));
};

/* ---- Còpia de seguretat ---- */
A.copiaSeg = () => pensa(async () => { await T.desaAra(); const t = []; for (const r of T.bib.index) t.push(await T.bib.llegeix(r.id)); const u = URL.createObjectURL(new Blob([JSON.stringify({ traca: 1, data: new Date().toISOString(), ajustos: { pes: S.pes, pols: S.pols, ritme: S.ritme, objectiu: S.objectiu }, rutes: t })], { type: 'application/json' })), a = h('a', { href: u, download: `traca-copia-${new Date().toLocaleDateString('sv')}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); A.diu(`Còpia feta: ${t.length} rutes.`); });
A.restaura = (f) => pensa(async () => { let o; try { o = JSON.parse(await f.text()); } catch {} if (o?.traca !== 1 || !Array.isArray(o.rutes)) throw new Error('Aquest fitxer no és una còpia de Traça.'); let n = 0; for (const r of o.rutes) if (r?.id && Array.isArray(r.et) && Array.isArray(r.mini) && Array.isArray(r.perfil) && r.et.every((e) => Array.isArray(e.pts) && Array.isArray(e.wps) && G.activitats[e.mode])) { await T.bib.posa(r); n++; } await T.bib.carrega(); T.avisa('bib'); A.diu(`${n} rutes recuperades.`); });
$('#fotos').onchange = (e) => { A.fotos([...e.target.files]); e.target.value = ''; };
})();
