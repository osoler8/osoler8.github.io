/* Traça · la cinta: el perfil de la ruta sota el cel que hi haurà a cada punt. */
(() => {
const G = T.geo, S = T.estat, C = (T.cinta = {});
let DALT = 74;
let cel, damunt, llenc, W = 0, H = 0, clips = [], min = 0, max = 1, passa = null, fix = null, rang = null, xs = [];
const BAIX = 24;

const CEL = [[-90, 16, 18, 48], [-14, 22, 25, 66], [-7, 56, 58, 122], [-3, 150, 96, 140], [0, 240, 140, 98], [4, 255, 196, 122], [10, 190, 220, 238], [25, 140, 199, 240], [90, 112, 184, 238]];
const to = C.color = (a) => { let i = 1; while (i < CEL.length - 1 && a > CEL[i][0]) i++; const p = CEL[i - 1], q = CEL[i], u = Math.max(0, Math.min(1, (a - p[0]) / (q[0] - p[0]))); return [1, 2, 3].map((k) => Math.round(p[k] + (q[k] - p[k]) * u)); };

C.inicia = () => {
    [cel, damunt, llenc] = ['cel', 'damunt', 'llenc'].map((i) => document.getElementById(i));
    new ResizeObserver(() => C.pinta()).observe(llenc);
    let ini = null;
    const x = (e) => e.clientX - llenc.getBoundingClientRect().left;
    llenc.addEventListener('pointerdown', (e) => { if (T.visor || e.target.closest('#accions, #lent') || e.button) return; const k = clipA(x(e)); if (!k) return; if (k.e.id !== S.activa) { S.activa = k.e.id; T.avisa(); } ini = { x: x(e), i: idx(x(e)) }; rang = null; fix = null; acc(); llenc.setPointerCapture(e.pointerId); });
    llenc.addEventListener('pointermove', (e) => {
        const px = x(e);
        if (ini && Math.abs(px - ini.x) > 5) { const j = idx(px); rang = [Math.min(ini.i, j), Math.max(ini.i, j)]; if (rang[0] === rang[1]) rang = null; T.mapa.tria(rang); }
        const k = clipA(px);
        passa = k ? { k, i: G.cerca(k.c.d, ((px - k.x) / k.w) * k.c.d.at(-1)) } : null;
        if (passa) T.mapa.aqui(k.e.pts[passa.i], T.colors[k.e.color]);
        sobre();
    });
    const fi = () => { if (!ini) return; if (!rang) { fix = ini.i; T.mapa.tria(null); } ini = null; acc(); sobre(); };
    llenc.addEventListener('pointerup', fi); llenc.addEventListener('pointercancel', fi);
    llenc.addEventListener('pointerleave', () => { passa = null; torna(); sobre(); });
};
const clipA = (x) => clips.find((k) => x >= k.x - 4 && x <= k.x + k.w + 4);
const actiu = () => clips.find((k) => k.e.id === S.activa);
const idx = (x) => { const k = actiu(); return G.cerca(k.c.d, Math.max(0, Math.min(1, (x - k.x) / k.w)) * k.c.d.at(-1)); };
const torna = () => { const k = actiu(); if (fix != null && k) T.mapa.aqui(k.e.pts[fix], T.colors[k.e.color]); else T.mapa.aqui(null); };
C.passa = (i) => { const k = actiu(); if (i == null) { if (passa?.m) { passa = null; torna(); sobre(); } return; } if (!k) return; passa = { k, i, m: true }; T.mapa.aqui(k.e.pts[i], T.colors[k.e.color]); sobre(); };
C.fixa = (i) => { fix = i; rang = null; T.mapa.tria(null); torna(); acc(); sobre(); };
C.rang = () => rang;
C.marca = (a, b) => { if (b <= a) return; fix = null; rang = [a, b]; T.mapa.tria(rang); acc(); sobre(); };
C.passaA = (i) => { const k = actiu(); if (!k) return; passa = null; fix = i; el0(); sobre(); };
const el0 = () => document.getElementById('accions').replaceChildren();

const X = (k, i) => k.x + (k.c.d[i] / (k.c.d.at(-1) || 1)) * k.w;
const Y = (e) => H - BAIX - 8 - ((e - min) / (max - min)) * (H - DALT - BAIX - 14);
const hora = (ms) => new Date(ms).toLocaleTimeString('ca', { hour: '2-digit', minute: '2-digit' });
T.hora = hora;

C.pinta = () => {
    const r = llenc.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; DALT = H < 170 ? 46 : 74;
    if (!W || !H) return;
    for (const c of [cel, damunt]) { c.width = W * dpr; c.height = H * dpr; c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
    const g = cel.getContext('2d');
    g.clearRect(0, 0, W, H);
    const l = (S.totes ? S.et.filter((e) => e.vis) : [T.etapa()]).filter((e) => e && e.pts.length > 1);
    const cs = l.map((e) => ({ e, c: T.calc(e), t0: T.sortida(e) })), tot = cs.reduce((a, k) => a + (k.c.d.at(-1) || 1), 0);
    const gap = 5, util = W - gap * (cs.length - 1);
    let x = 0;
    clips = cs.map((k) => { const w = (util * (k.c.d.at(-1) || 1)) / tot, o = { ...k, x, w }; x += w + gap; return o; });
    if (!clips.length) { sobre(); acc(); return; }
    let lo = Infinity, hi = -Infinity;
    clips.forEach((k) => { lo = Math.min(lo, k.c.e[k.c.min]); hi = Math.max(hi, k.c.e[k.c.max]); });
    const marge = Math.max(60, hi - lo); min = lo - marge * 0.12; max = Math.max(hi, lo + marge);
    clips.forEach((k) => dibuixaClip(g, k));
    const a = actiu();
    if (rang && (!a || rang[1] >= a.e.pts.length)) { rang = null; T.mapa.tria(null); }
    if (fix != null && (!a || fix >= a.e.pts.length)) fix = null;
    acc(); sobre();
};

function dibuixaClip(g, k) {
    const { e, c, x, w, t0 } = k, lent = T.lents.de(e), act = e.id === S.activa, D = c.d.at(-1) || 1;
    g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip();
    /* Cel: alçada del sol a l'hora de pas per cada columna. */
    const pas = 4, sols = [];
    for (let px = 0; px <= w + pas; px += pas) {
        const dd = (Math.min(px, w) / w) * D, i = G.cerca(c.d, dd), j = c.d[i] < dd ? Math.min(i + 1, c.d.length - 1) : Math.max(0, i - 1), u = c.d[j] === c.d[i] ? 0 : (dd - c.d[i]) / (c.d[j] - c.d[i]), a = G.sol(t0 + (c.t[i] + (c.t[j] - c.t[i]) * u) * 1000, e.pts[i].y, e.pts[i].x);
        sols.push([px, a, i]);
        const m = T.meteo.a(e, c.d[i], t0 + c.t[i] * 1000), nu = m ? (m.n / 100) * 0.75 : 0, gris = a > -4 ? [168, 176, 184] : [44, 46, 60], [r, v, b] = to(a).map((q, z) => q + (gris[z] - q) * nu), gr = g.createLinearGradient(0, 0, 0, H - BAIX);
        gr.addColorStop(0, `rgb(${r * 0.86 | 0},${v * 0.9 | 0},${b * 0.96 | 0})`);
        gr.addColorStop(1, `rgb(${Math.min(255, r + 34)},${Math.min(255, v + 26)},${Math.min(255, b + 14)})`);
        g.fillStyle = gr; g.fillRect(x + px, 0, pas + 0.6, H);
    }
    /* Pluja prevista. */
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.3;
    for (const [px, , i] of sols) { const m = T.meteo.a(e, c.d[i], t0 + c.t[i] * 1000); if (!m || m.pp < 30 || m.mm < 0.05) continue; const q = Math.min(5, 1 + Math.round(m.mm * 1.5)); for (let z = 0; z < q; z++) { const y = 34 + ((px * 29 + z * 47) % (H - BAIX - 60)); g.beginPath(); g.moveTo(x + px + 3, y); g.lineTo(x + px, y + 9); g.stroke(); } }
    /* Estels a les hores fosques. */
    for (const [px, a, i] of sols) if (a < -8 && i % 2 === 0) { g.fillStyle = 'rgba(255,255,255,.85)'; const y = ((px * 37 + i * 13) % (H * 0.55)); g.fillRect(x + px, y, i % 3 ? 1.2 : 2, i % 3 ? 1.2 : 2); }
    /* Recorregut del sol. */
    g.setLineDash([2, 6]); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath();
    let obert = false;
    for (const [px, a] of sols) { if (a < -1) { obert = false; continue; } const y = ySol(a); obert ? g.lineTo(x + px, y) : g.moveTo(x + px, y); obert = true; }
    g.stroke(); g.setLineDash([]);

    /* Terreny, acolorit segons el pendent. */
    const n = c.d.length, salt = Math.max(1, Math.floor(n / (w * 1.2)));
    const base = H - BAIX;
    let i = 0;
    while (i < n - 1) {
        const col = lent.color(e, c, i);
        let j = i;
        g.beginPath(); g.moveTo(X(k, i), base); g.lineTo(X(k, i), Y(c.e[i]));
        do { j = Math.min(n - 1, j + salt); g.lineTo(X(k, j), Y(c.e[j])); } while (j < n - 1 && lent.color(e, c, j) === col);
        g.lineTo(X(k, j) + 0.5, Y(c.e[j])); g.lineTo(X(k, j) + 0.5, base); g.closePath(); g.fillStyle = col; g.fill();
        i = j;
    }
    g.beginPath(); for (let q = 0; q < n; q += salt) g[q ? 'lineTo' : 'moveTo'](X(k, q), Y(c.e[q])); g.lineTo(X(k, n - 1), Y(c.e[n - 1]));
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
    /* Corba de la dada triada (velocitat, pulsacions...). */
    if (lent.val) {
        const [a, b] = lent.lim(e, c); let ob = false;
        g.beginPath();
        for (let q = 0; q < n; q += salt) { const v = lent.val(e, c, q); if (v == null) { ob = false; continue; } const y = base - 8 - Math.max(0, Math.min(1.08, (v - a) / (b - a || 1))) * (base - 70); g[ob ? 'lineTo' : 'moveTo'](X(k, q), y); ob = true; }
        g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#20241f'; g.lineWidth = 1.8; g.stroke();
    }
    if (!act) { g.fillStyle = 'rgba(255,255,255,.34)'; g.fillRect(x, 0, w, H - BAIX); }

    /* Escala de quilòmetres i hores de pas. */
    g.fillStyle = '#16241f'; g.fillRect(x, base, w, BAIX);
    g.fillStyle = T.colors[e.color]; g.fillRect(x, base, w, 3);
    g.font = '600 13px Hanken'; g.fillStyle = '#fff'; g.textBaseline = 'middle';
    const km = D / 1000, u = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500].find((q) => (q / km) * w > 92) || 1000;
    let lliure = x + 6;
    const posa = (t, px, al = 'center') => { const m = g.measureText(t).width; let a = al === 'left' ? px : al === 'right' ? px - m : px - m / 2; if (a < lliure || a + m > x + w - 4) return; g.textAlign = 'left'; g.fillText(t, a, base + BAIX / 2 + 2); lliure = a + m + 14; };
    posa(S.totes && clips.length > 1 ? `${e.nom} · ${hora(t0)}` : hora(t0), x + 8, 'left');
    const fiT = hora(t0 + c.temps * 1000), fiW = g.measureText(fiT).width;
    for (let q = u; q < km; q += u) { const px = x + (q / km) * w; if (px + 50 > x + w - fiW - 20) break; posa(`${T.num(q, u < 1 ? 1 : 0)} km · ${hora(t0 + c.t[G.cerca(c.d, q * 1000)] * 1000)}`, px); }
    posa(fiT, x + w - 8, 'right');

    /* Cim, posta de sol, punts d'interès i serveis propers. */
    const eti = (t, px, y, fons = 'rgba(32,36,31,.86)', tin = '#fff') => { g.font = '600 13px Hanken'; g.textAlign = 'left'; const m = g.measureText(t).width + 14, a = Math.max(x + 4, Math.min(x + w - m - 4, px - m / 2)); g.fillStyle = fons; g.fillRect(a, y, m, 21); g.fillStyle = tin; g.fillText(t, a + 7, y + 11.5); };
    if (c.alt && w > 90) { const px = X(k, c.max), prop = e.wps.some((p) => Math.abs(X(k, G.proper(e.pts, p)) - px) < 40); eti(`${T.num(c.e[c.max])} m`, px, Y(c.e[c.max]) - (prop ? 43 : 27)); }
    for (let q = 1; q < sols.length; q++) {
        const [p0, a0] = sols[q - 1], [p1, a1] = sols[q], posta = a0 >= -0.833 && a1 < -0.833, alba = a0 < -0.833 && a1 >= -0.833;
        if (!posta && !alba) continue;
        g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + p1, 26); g.lineTo(x + p1, base); g.stroke();
        eti(`${posta ? 'Es pon el sol' : 'Surt el sol'} · ${hora(t0 + c.t[sols[q][2]] * 1000)}`, x + p1, 6, '#fff', '#20241f');
    }
    const met = T.meteo.per(e);
    if (met && w > 160) { const u = Math.max(1, Math.ceil((met.d.length * 74) / w)); met.d.forEach((d, z) => { if (z % u) return; const m = T.meteo.a(e, d, t0 + c.t[G.cerca(c.d, d)] * 1000); if (m) eti(`${Math.round(m.t)}°${m.pp >= 30 ? ` · ${Math.round(m.pp)} %` : ''}`, x + (d / D) * w, base - 27, '#ffffffe8', m.pp >= 30 ? '#0f4fb0' : '#20241f'); }); }
    for (const p of e.wps) { const i = G.proper(e.pts, p), px = X(k, i), y = Y(c.e[i]); g.fillStyle = '#4b4032'; g.fillRect(px - 1.5, y - 17, 3, 17); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(px - 1.5, y - 18); g.lineTo(px + 15, y - 13); g.lineTo(px - 1.5, y - 8); g.fill(); }
    if (act) for (const p of T.aprop || []) { const px = x + ((p.km * 1000) / D) * w; g.fillStyle = T.serveis.menes[p.mena].c; g.beginPath(); g.arc(px, base - 7, 4.5, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
    g.restore();
}
const ySol = (a) => DALT + 8 - Math.min(1, Math.max(0, a) / 60) * (DALT - 12);

function sobre() {
    const g = damunt.getContext('2d');
    g.clearRect(0, 0, W, H);
    const k = actiu();
    if (rang && k) {
        const a = X(k, rang[0]), b = X(k, rang[1]);
        g.fillStyle = 'rgba(32,36,31,.5)'; g.fillRect(k.x, 0, a - k.x, H - BAIX); g.fillRect(b, 0, k.x + k.w - b, H - BAIX);
        g.fillStyle = '#fff'; g.fillRect(a - 1.5, 0, 3, H - BAIX); g.fillRect(b - 1.5, 0, 3, H - BAIX);
        const c = k.c, up = c.up[rang[1]] - c.up[rang[0]], dn = c.dn[rang[1]] - c.dn[rang[0]];
        nota(g, [`${T.num((c.d[rang[1]] - c.d[rang[0]]) / 1000, 2)} km`, `+${T.num(up)} m  −${T.num(dn)} m`, T.durada(c.t[rang[1]] - c.t[rang[0]])], (a + b) / 2, k);
        if (!passa) return;
    }
    const p = passa || (fix != null && k ? { k, i: fix } : null);
    if (!p) return;
    const { c, e, t0 } = p.k, x = X(p.k, p.i), ms = t0 + c.t[p.i] * 1000, a = G.sol(ms, e.pts[p.i].y, e.pts[p.i].x);
    if (a > -1) { const y = ySol(a); g.fillStyle = 'rgba(255,240,190,.45)'; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.fillStyle = '#ffdf6b'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); }
    g.fillStyle = '#20241f'; g.fillRect(x - 1, 0, 2, H - BAIX);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, Y(c.e[p.i]), 6, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#20241f'; g.stroke();
    if (!rang) nota(g, [`km ${T.num(c.d[p.i] / 1000, 1)}`, ...(c.alt ? [`${T.num(c.e[p.i])} m`, `${T.num(c.pend[p.i])} %`] : []), hora(ms), ...extra(p, ms)], x, p.k);
}
const extra = ({ k: { e, c }, i }, ms) => { const l = T.lents.de(e), r = [], m = T.meteo.a(e, c.d[i], ms); if (l.val) { const v = l.val(e, c, i); if (v != null) r.push(`${T.num(v, l.u === 'km/h' ? 1 : 0)} ${l.u}`); } else if (l.taula && l !== T.lents.totes.pendent) r.push(l.taula[l.clau(e, c, i)][0]); if (m) r.push(`${Math.round(m.t)}° ${T.meteo.cel(m.codi)}`, `vent ${Math.round(m.v)} km/h`); return r; };
C.imatge = () => cel.toDataURL('image/png');
function nota(g, l, x, k) {
    const t = l.join('   '); g.font = '600 14px Hanken'; g.textBaseline = 'middle'; g.textAlign = 'left';
    const m = g.measureText(t).width + 18, a = Math.max(k.x + 3, Math.min(Math.min(W, k.x + k.w) - m - 3, x - m / 2)), b = Math.max(3, Math.min(W - m - 3, a));
    g.fillStyle = '#20241f'; g.fillRect(b, H - BAIX - 28, m, 25); g.fillStyle = '#fff'; g.fillText(t, b + 9, H - BAIX - 15);
}

/* Accions que surten just on s'ha tocat. */
function acc() {
    const el = document.getElementById('accions'), k = actiu();
    el.replaceChildren();
    if (!k || (fix == null && !rang)) return;
    const A = T.app, l = rang
        ? [['Queda’t només això', () => A.retalla(...rang)], ['Treu aquest tram', () => A.treuTram(...rang)], ['Fes-ne una etapa', () => A.separa(...rang)]]
        : [...(fix > 0 && fix < k.e.pts.length - 1 ? [['Divideix aquí', () => A.divideix(fix)]] : []), ['Posa-hi un punt', () => A.nouPunt(k.e.pts[fix])], ...(G.dist(k.e.pts[0], k.e.pts.at(-1)) < 120 && fix > 0 ? [['Comença la volta aquí', () => A.comenca(fix)]] : [])];
    for (const [t, f] of l) { const b = document.createElement('button'); b.textContent = t; b.onclick = (ev) => { ev.stopPropagation(); f(); C.fixa(null); }; el.append(b); }
    const x = rang ? (X(k, rang[0]) + X(k, rang[1])) / 2 : X(k, fix), m = el.offsetWidth / 2 + 8;
    el.style.left = Math.max(m, Math.min(W - m, x)) + 'px';
}
})();
