/* Traça · estat: etapes, historial i desament al navegador. Els punts no es modifiquen mai: se substitueixen. */
(() => {
const S = (T.estat = { et: [], activa: null, mode: 'peu', surt: '08:00', dia: null, ritme: 1, mapa: 'clar', totes: false, lent: 'pendent', lentMapa: false, kms: true, capes: {}, opac: 0.8, propies: [], pols: 185, pes: 70, objectiu: 1000, veu: true, lloc: null, rid: null, nom: '', mot: {}, motPropi: [], histo: false, tema: null, vist: null });
T.colors = ['#e0242f', '#f5b800', '#12924f', '#1769e0', '#8a3fd1', '#e8590c'];
const oients = [];
T.quan = (f) => oients.push(f);
let marcat = null;
T.avisa = (que = 'tot') => { oients.forEach((f) => f(que)); clearTimeout(marcat); marcat = setTimeout(desa, 500); };

const passat = [], futur = [];
const foto = () => ({ et: S.et.map((e) => ({ ...e, wps: e.wps.slice() })), activa: S.activa });
T.fita = () => { passat.push(foto()); if (passat.length > 80) passat.shift(); futur.length = 0; };
const salta = (de, a) => { if (!de.length) return false; a.push(foto()); Object.assign(S, de.pop()); T.avisa(); return true; };
T.desfes = () => salta(passat, futur);
T.refes = () => salta(futur, passat);
T.potDesfer = () => [passat.length > 0, futur.length > 0];

T.id = () => Math.random().toString(36).slice(2, 9);
T.etapa = (id = S.activa) => S.et.find((e) => e.id === id);
T.nova = (o = {}) => {
    const usats = S.et.map((e) => e.color);
    let c = T.colors.findIndex((_, i) => !usats.includes(i));
    if (c < 0) c = S.et.length % T.colors.length;
    const e = { id: T.id(), nom: `Etapa ${S.et.length + 1}`, color: c, mode: S.mode, vis: true, pts: [], wps: [], ...o };
    e.color = ((e.color % T.colors.length) + T.colors.length) % T.colors.length;
    e.wps = e.wps.map((w) => ({ id: T.id(), ...w }));
    S.et = [...S.et, e]; S.activa = e.id;
    return e;
};
T.calc = (e) => T.geo.calcula(e, S.ritme);
/* Moment en què comença cada etapa: una per dia, a l'hora de sortida. */
T.sortida = (e) => {
    const c = T.calc(e);
    if (c.gravat) return c.inici;
    const [h, m] = S.surt.split(':').map(Number), d = S.dia ? new Date(S.dia + 'T00:00') : new Date();
    d.setHours(h || 0, m || 0, 0, 0);
    d.setDate(d.getDate() + Math.max(0, S.et.filter((x) => x.pts.length > 1).indexOf(e)));
    return +d;
};

/* Desament: IndexedDB, que no té el límit de mida de localStorage. */
let base; const bd = () => base ||= new Promise((ok, no) => { const r = indexedDB.open('traca', 2); r.onupgradeneeded = () => { for (const n of ['k', 'rutes']) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); }; r.onblocked = () => no(new Error('bd')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const net = (o) => JSON.parse(JSON.stringify(o));
const demana = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const magatzem = async (n, m = 'readonly') => (await bd()).transaction(n, m).objectStore(n);
async function desa() {
    if (T.visor) return;
    try {
        const plenes = S.et.filter((e) => e.pts.length > 1);
        if (plenes.length) {
            if (!S.rid) { S.rid = T.id() + Date.now().toString(36); }
            const B = T.bib, ant = B.index.find((r) => r.id === S.rid) || {}, r = resum(plenes, ant);
            if (JSON.stringify(ant) !== JSON.stringify(r)) { await demana((await magatzem('rutes', 'readwrite')).put(net({ ...r, et: plenes }), r.id)); B.index = [r, ...B.index.filter((x) => x.id !== r.id)]; oients.forEach((f) => f('bib')); }
        }
        await demana((await magatzem('k', 'readwrite')).put(net(S), 'estat'));
        T.falla = false;
    } catch (e) { if (!T.falla) { T.falla = true; T.app?.diu('El navegador no deixa desar les rutes. Baixa’n una còpia per no perdre-les.'); } }
}
/* Fitxa lleugera d'una ruta: el que cal per llistar-la i dibuixar-ne la miniatura. */
const resum = (et, ant = {}) => {
    const c = et.map(T.calc), G = T.geo, pts = et.flatMap((e) => e.pts), pas = Math.max(1, Math.floor(pts.length / 70)), alt = c.flatMap((x) => x.e), pa = Math.max(1, Math.floor(alt.length / 60)), f3 = (v) => +v.toFixed(5);
    const gr = c.find((x) => x.gravat), suma = (k) => +c.reduce((a, x) => a + x[k], 0).toFixed(3);
    return { id: S.rid, nom: S.nom || et[0].nom, km: suma('km'), puja: Math.round(suma('puja')), temps: Math.round(suma('temps')), mode: et[0].mode, n: et.length, volta: G.dist(pts[0], pts.at(-1)) < 200, mini: pts.filter((_, i) => i % pas === 0 || i === pts.length - 1).flatMap((p) => [f3(p.x), f3(p.y)]), perfil: alt.filter((_, i) => i % pa === 0).map(Math.round), creat: ant.creat || Date.now(), feta: ant.feta ?? (gr ? gr.inici : null), fav: ant.fav || false, nota: ant.nota || '', v: et.reduce((a, e) => a + e.pts.length * 7 + e.wps.length * 3 + e.color, 0) + et.map((e) => e.nom + e.wps.map((w) => w.nom + w.x)).join('') };
};
T.bib = {
    index: [],
    async carrega() { try { const t = await demana((await magatzem('rutes')).getAll()); this.index = t.map(({ et, ...r }) => r).sort((a, b) => (b.feta || b.creat) - (a.feta || a.creat)); } catch {} },
    llegeix: async (id) => demana((await magatzem('rutes')).get(id)),
    async canvia(id, o) { const m = await magatzem('rutes', 'readwrite'), r = await demana(m.get(id)); if (!r) return; Object.assign(r, o); await demana(m.put(r, id)); this.index = this.index.map((x) => (x.id === id ? { ...x, ...o } : x)); oients.forEach((f) => f('bib')); },
    async treu(id) { await demana((await magatzem('rutes', 'readwrite')).delete(id)); this.index = this.index.filter((x) => x.id !== id); if (S.rid === id) { S.rid = null; S.et = []; S.activa = null; T.oblidaHistorial(); } T.avisa(); oients.forEach((f) => f('bib')); },
    /* Desa una ruta nova sense obrir-la. */
    async afegeix(et, nom) { const g = [S.rid, S.nom]; S.rid = T.id() + Date.now().toString(36); S.nom = nom; const r = resum(et); [S.rid, S.nom] = g; await demana((await magatzem('rutes', 'readwrite')).put(net({ ...r, et }), r.id)); this.index = [r, ...this.index]; oients.forEach((f) => f('bib')); return r; },
    async posa(r) { await demana((await magatzem('rutes', 'readwrite')).put(net(r), r.id)); },
};
T.desaAra = async () => { clearTimeout(marcat); await desa(); };
T.oblidaHistorial = () => { passat.length = futur.length = 0; };
T.recupera = async () => {
    try {
        const v = await demana((await magatzem('k')).get('estat'));
        await T.bib.carrega();
        if (v) Object.assign(S, v);
        S.propies = S.propies || []; S.capes = S.capes || {}; T.serveis.propies(); if (!T.serveis.mapes[S.mapa]) S.mapa = 'clar';
    } catch {}
};
})();
