/* Traça · càlculs: distàncies, desnivells, horaris, sol i fitxers GPX.
   Un punt és {x: longitud, y: latitud, e: altitud, t: hora, k: ancoratge, g: inici de tram separat}. */
window.T = window.T || {};
(() => {
const R = 6371008.8, rad = Math.PI / 180;
const G = (T.geo = {});

G.dist = (a, b) => {
    const s1 = Math.sin(((b.y - a.y) * rad) / 2), s2 = Math.sin(((b.x - a.x) * rad) / 2);
    return 2 * R * Math.asin(Math.sqrt(s1 * s1 + Math.cos(a.y * rad) * Math.cos(b.y * rad) * s2 * s2));
};

/* Velocitat en pla (km/h), i metres de pujada i de baixada per hora. */
G.activitats = {
    peu: { nom: 'A peu', perfil: 'hiking-mountain', pla: 4.2, puja: 380, baixa: 560 },
    correr: { nom: 'Corrent', perfil: 'hiking-mountain', pla: 9, puja: 850, baixa: 1700 },
    btt: { nom: 'BTT', perfil: 'mtb', pla: 14, puja: 600, baixa: 0 },
    gravel: { nom: 'Gravel', perfil: 'gravel', pla: 19, puja: 700, baixa: 0 },
    bici: { nom: 'Bicicleta', perfil: 'trekking', pla: 18, puja: 600, baixa: 0 },
    carretera: { nom: 'Bici de carretera', perfil: 'fastbike', pla: 26, puja: 800, baixa: 0 },
    recta: { nom: 'Línia recta', perfil: null, pla: 4.2, puja: 380, baixa: 560 },
};

/* Suavitza l'altitud amb una finestra d'uns 80 m, perquè el soroll del GPS no infli el desnivell. */
function suavitza(p, d) {
    const n = p.length, e = new Array(n);
    let ult = p.find((q) => q.e != null)?.e ?? 0;
    const cru = p.map((q) => (ult = q.e ?? ult));
    let i = 0, j = 0, s = 0;
    for (let k = 0; k < n; k++) {
        while (j < n && d[j] <= d[k] + 40) s += cru[j++];
        while (d[i] < d[k] - 40) s -= cru[i++];
        e[k] = s / (j - i);
    }
    return e;
}

const memo = new WeakMap();
G.calcula = (et, ritme) => {
    const clau = et.mode + '|' + ritme, vell = memo.get(et.pts);
    if (vell && vell.clau === clau) return vell;
    const p = et.pts, n = p.length, d = new Array(n), t = new Array(n), pend = new Array(n).fill(0);
    d[0] = 0;
    for (let i = 1; i < n; i++) d[i] = d[i - 1] + (p[i].g ? 0 : G.dist(p[i - 1], p[i]));
    const e = suavitza(p, d), alt = p.some((q) => q.e != null);
    let puja = 0, baixa = 0, ref = e[0] || 0;
    const up = new Array(n).fill(0), dn = new Array(n).fill(0);
    for (let i = 1; i < n; i++) {
        const x = e[i] - ref;
        if (Math.abs(x) >= 3) { x > 0 ? (puja += x) : (baixa -= x); ref = e[i]; }
        up[i] = puja; dn[i] = baixa;
    }
    for (let i = 0, a = 0, b = 0; i < n; i++) {
        while (a < i && d[i] - d[a] > 110) a++;
        while (b < n - 1 && d[b] - d[i] < 110) b++;
        pend[i] = d[b] - d[a] > 10 ? ((e[b] - e[a]) / (d[b] - d[a])) * 100 : 0;
    }
    /* Horari: si el fitxer ja porta hores s'usen; si no, s'estima combinant pla i desnivell. */
    const gravat = n > 1 && p.every((q) => q.t != null) && p[n - 1].t > p[0].t;
    const A = G.activitats[et.mode] || G.activitats.peu;
    t[0] = 0;
    for (let i = 1; i < n; i++) {
        if (gravat) { t[i] = (p[i].t - p[0].t) / 1000; continue; }
        const h = (d[i] - d[i - 1]) / 1000 / A.pla, dz = e[i] - e[i - 1];
        const v = dz > 0 ? dz / A.puja : A.baixa ? -dz / A.baixa : 0;
        t[i] = t[i - 1] + ((Math.max(h, v) + Math.min(h, v) / 2) * 3600) / ritme;
    }
    let max = 0, min = 0;
    for (let i = 1; i < n; i++) { if (e[i] > e[max]) max = i; if (e[i] < e[min]) min = i; }
    const r = { clau, d, e, t, pend, up, dn, alt, gravat, km: (d[n - 1] || 0) / 1000, puja, baixa, temps: t[n - 1] || 0, max, min, inici: gravat ? p[0].t : null };
    memo.set(p, r);
    return r;
};

G.cerca = (arr, v) => { // índex del valor més proper en una llista creixent
    let a = 0, b = arr.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; arr[m] < v ? (a = m) : (b = m); }
    return b < 0 ? 0 : v - arr[a] <= arr[b] - v ? a : b;
};
G.proper = (pts, q) => {
    let m = Infinity, k = 0;
    const c = Math.cos(q.y * rad);
    for (let i = 0; i < pts.length; i++) {
        const u = (pts[i].x - q.x) * c, v = pts[i].y - q.y, s = u * u + v * v;
        if (s < m) { m = s; k = i; }
    }
    return k;
};

/* Pujades destacades: guany de 80 m o més sense perdre'n 25 pel camí. */
G.pujades = (c) => {
    const out = [];
    let a = 0, z = 0;
    const tanca = () => {
        const g = c.e[z] - c.e[a], l = c.d[z] - c.d[a];
        if (g >= 80 && l > 0) out.push({ a: c.d[a] / 1000, b: c.d[z] / 1000, g, pc: (g / l) * 100 });
    };
    for (let i = 1; i < c.e.length; i++) {
        if (c.e[i] > c.e[z]) z = i;
        else if (c.e[z] - c.e[i] > 25) { tanca(); a = z = i; }
        if (c.e[i] < c.e[a] && z === a) a = z = i;
        if (z === a && c.e[i] <= c.e[a]) a = z = i;
    }
    if (c.e.length) tanca();
    return out.sort((x, y) => y.g - x.g);
};

/* Simplificació de Douglas-Peucker; torna els índexs que es conserven. */
G.simplifica = (p, tol) => {
    const n = p.length, k = new Uint8Array(n);
    if (n < 3) return p.map((_, i) => i);
    const cx = Math.cos(p[0].y * rad) * 111195, X = p.map((q) => q.x * cx), Y = p.map((q) => q.y * 111195);
    k[0] = k[n - 1] = 1;
    for (let i = 1; i < n; i++) if (p[i].g) k[i] = k[i - 1] = 1;
    const pila = [[0, n - 1]];
    while (pila.length) {
        const [a, b] = pila.pop();
        const dx = X[b] - X[a], dy = Y[b] - Y[a], L = dx * dx + dy * dy;
        let m = 0, q = -1;
        for (let i = a + 1; i < b; i++) {
            const u = L ? Math.max(0, Math.min(1, ((X[i] - X[a]) * dx + (Y[i] - Y[a]) * dy) / L)) : 0;
            const h = Math.hypot(X[i] - X[a] - u * dx, Y[i] - Y[a] - u * dy);
            if (h > m) { m = h; q = i; }
        }
        if (q > 0 && m > tol) { k[q] = 1; pila.push([a, q], [q, b]); }
    }
    const r = [];
    for (let i = 0; i < n; i++) if (k[i]) r.push(i);
    return r;
};

/* Alçada del sol en graus. */
G.sol = (ms, y, x) => {
    const D = ms / 86400000 + 2440587.5 - 2451545;
    const g = (357.529 + 0.98560028 * D) * rad, q = 280.459 + 0.98564736 * D;
    const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, o = (23.439 - 3.6e-7 * D) * rad;
    const ra = Math.atan2(Math.cos(o) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(o) * Math.sin(L));
    const st = (18.697374558 + 24.06570982441908 * D) * 15 * rad + x * rad - ra;
    return Math.asin(Math.sin(y * rad) * Math.sin(dec) + Math.cos(y * rad) * Math.cos(dec) * Math.cos(st)) / rad;
};
/* Sortida i posta del sol del dia (hora local) en un lloc. */
G.dia = (ms, y, x) => {
    const d = new Date(ms); d.setHours(0, 0, 0, 0);
    let s = null, p = null, abans = G.sol(+d, y, x) + 0.833;
    for (let m = 2; m <= 1440; m += 2) {
        const a = G.sol(+d + m * 60000, y, x) + 0.833;
        if (abans < 0 && a >= 0) s = +d + m * 60000;
        if (abans >= 0 && a < 0) p = +d + m * 60000;
        abans = a;
    }
    return { surt: s, pon: p };
};

/* ---- Enllaç per compartir: la ruta comprimida dins de l'adreça ---- */
const b64 = (u) => { let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const passa = async (dades, flux) => new Uint8Array(await new Response(new Blob([dades]).stream().pipeThrough(flux)).arrayBuffer());
G.empaqueta = async (etapes) => {
    const o = etapes.map((e) => {
        let tol = 4, k = G.simplifica(e.pts, tol);
        while (k.length > 900) k = G.simplifica(e.pts, (tol *= 1.6));
        let a = 0, b = 0, c = 0;
        const p = [];
        k.forEach((i) => {
            const q = e.pts[i], x = Math.round(q.x * 1e5), y = Math.round(q.y * 1e5), z = Math.round(q.e ?? 0);
            p.push(x - a, y - b, z - c); a = x; b = y; c = z;
        });
        return { n: e.nom, c: e.color, m: e.mode, p, w: e.wps.map((w) => [+w.x.toFixed(5), +w.y.toFixed(5), w.nom]) };
    });
    return b64(await passa(JSON.stringify(o), new CompressionStream('deflate-raw')));
};
G.desplega = (p) => {
    let a = 0, b = 0, c = 0;
    const r = [];
    for (let i = 0; i + 2 < p.length; i += 3) r.push({ x: (a += p[i]) / 1e5, y: (b += p[i + 1]) / 1e5, e: (c += p[i + 2]) });
    return r;
};
G.desempaqueta = async (s) => {
    const u = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const o = JSON.parse(new TextDecoder().decode(await passa(u, new DecompressionStream('deflate-raw'))));
    return o.map((e) => ({ nom: String(e.n), color: e.c | 0, mode: G.activitats[e.m] ? e.m : 'peu', pts: G.desplega(e.p.map(Number)), wps: (e.w || []).map((w) => ({ x: +w[0], y: +w[1], nom: String(w[2]) })) })).filter((e) => e.pts.length > 1);
};
})();
