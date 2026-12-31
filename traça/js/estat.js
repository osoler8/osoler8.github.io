/* Traça · estat: etapes, historial i desament al navegador. Els punts no es modifiquen mai: se substitueixen. */
(() => {
const S = (T.estat = { et: [], activa: null, mode: 'peu', surt: '08:00', dia: null, ritme: 1, mapa: 'clar', totes: false, lent: 'pendent', lentMapa: false, kms: true, capes: {}, opac: 0.8, propies: [], pols: 185, tema: null, vist: null });
T.colors = ['#e0242f', '#f5b800', '#12924f', '#1769e0', '#8a3fd1', '#e8590c'];
const oients = [];
T.quan = (f) => oients.push(f);
let marcat = null;
T.avisa = (que = 'tot') => { oients.forEach((f) => f(que)); clearTimeout(marcat); marcat = setTimeout(desa, 400); };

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
const bd = () => new Promise((ok, no) => { const r = indexedDB.open('traca', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function desa() { if (T.visor) return; try { const b = await bd(); b.transaction('k', 'readwrite').objectStore('k').put(JSON.parse(JSON.stringify(S)), 'estat'); } catch {} }
T.recupera = async () => {
    try {
        const b = await bd();
        const v = await new Promise((ok) => { const r = b.transaction('k').objectStore('k').get('estat'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
        if (v) Object.assign(S, v);
        S.propies = S.propies || []; S.capes = S.capes || {}; T.serveis.propies(); if (!T.serveis.mapes[S.mapa]) S.mapa = 'clar';
    } catch {}
};
})();
