/* Traça · lents: maneres de mirar la ruta. Cada lent dona un color per a cada punt. */
(() => {
const L = (T.lents = {}), G = T.geo;
const GR = ['#3f8f4f', '#b3b52b', '#ef9a1a', '#dd3b22', '#7c1530'], FRED = ['#2f6fd0', '#38a7c9', '#57b36a', '#e0b62c', '#e8732a', '#c8263a'];
const FERM = { dur: ['Asfalt i formigó', '#6b7280'], ferm: ['Terra compactada i grava', '#d99a2b'], tou: ['Terra, roca i herba', '#3f8f4f'], cap: ['Sense dades', '#c3c9bf'] };
const ferm = (s) => !s ? 'cap' : /asphalt|concrete|paved|paving|sett|cobble|metal|wood|chipseal/.test(s) && !/unpaved/.test(s) ? 'dur' : /compacted|gravel|unpaved|pebble/.test(s) ? 'ferm' : 'tou';
const VIA = { sender: ['Sender', '#3f8f4f'], pista: ['Pista', '#d99a2b'], vianants: ['Camí de vianants', '#38a7c9'], graons: ['Graons', '#8a3fd1'], bici: ['Carril bici', '#1769e0'], carrer: ['Carrer', '#8b95a1'], carretera: ['Carretera', '#dd3b22'], cap: ['Sense dades', '#c3c9bf'] };
const via = (v) => !v ? 'cap' : /^(path|bridleway|via_ferrata)$/.test(v) ? 'sender' : v === 'track' ? 'pista' : /^(footway|pedestrian|corridor)$/.test(v) ? 'vianants' : v === 'steps' ? 'graons' : v === 'cycleway' ? 'bici' : /^(residential|living_street|service)$/.test(v) ? 'carrer' : 'carretera';
const DIF = { hiking: ['T1 · Senderisme', '#3f8f4f'], mountain_hiking: ['T2 · De muntanya', '#b3b52b'], demanding_mountain_hiking: ['T3 · Exigent', '#ef9a1a'], alpine_hiking: ['T4 · Alpí', '#dd3b22'], demanding_alpine_hiking: ['T5 · Alpí exigent', '#a01c3c'], difficult_alpine_hiking: ['T6 · Alpí difícil', '#4a1030'], cap: ['Sense classificar', '#c3c9bf'] };
const classe = (nom, taula, de) => ({ nom, taula, hi: (e) => e.pts.some((p) => de(p) !== 'cap'), clau: (e, c, i) => de(e.pts[i]), color: (e, c, i) => (taula[de(e.pts[i])] || taula.cap)[1] });

const memo = new WeakMap();
const serie = (e, k, f) => { let m = memo.get(e.pts); if (!m) memo.set(e.pts, (m = {})); return (m[k] ??= f()); };
const veloc = (e, c) => serie(e, 'v', () => { const n = e.pts.length, r = new Array(n); for (let i = 0, a = 0, b = 0; i < n; i++) { while (a < i && c.t[i] - c.t[a] > 15) a++; while (b < n - 1 && c.t[b] - c.t[i] < 15) b++; const t = c.t[b] - c.t[a]; r[i] = t > 0 ? ((c.d[b] - c.d[a]) / t) * 3.6 : 0; } return r; });
const xifra = (nom, u, camp) => {
    const val = (e, c, i) => (camp ? e.pts[i].hasOwnProperty(camp) ? e.pts[i][camp] : null : veloc(e, c)[i]);
    const lim = (e, c) => serie(e, 'l' + camp, () => { const v = e.pts.map((_, i) => val(e, c, i)).filter((x) => x != null).sort((a, b) => a - b); return v.length ? [v[(v.length * 0.03) | 0], v[Math.min(v.length - 1, (v.length * 0.97) | 0)]] : [0, 1]; });
    return { nom, u, val, lim, hi: (e, c) => (camp ? e.pts.some((p) => p[camp] != null) : c.gravat), color: (e, c, i) => { const v = val(e, c, i); if (v == null) return '#c3c9bf'; const [a, b] = lim(e, c); return FRED[Math.max(0, Math.min(5, Math.floor(((v - a) / (b - a || 1)) * 6)))]; } };
};
L.totes = {
    pendent: { nom: 'Pendent', hi: (e, c) => c.alt, taula: { a: ['Menys del 4 %', GR[0]], b: ['4–9 %', GR[1]], c: ['9–15 %', GR[2]], d: ['15–22 %', GR[3]], e: ['Més del 22 %', GR[4]] }, clau: (e, c, i) => { const p = Math.abs(c.pend[i]); return p < 4 ? 'a' : p < 9 ? 'b' : p < 15 ? 'c' : p < 22 ? 'd' : 'e'; }, color: (e, c, i) => L.totes.pendent.taula[L.totes.pendent.clau(e, c, i)][1] },
    ferm: classe('Ferm', FERM, (p) => ferm(p.s)),
    via: classe('Tipus de via', VIA, (p) => via(p.v)),
    dificultat: classe('Dificultat', DIF, (p) => (DIF[p.q] ? p.q : 'cap')),
    velocitat: xifra('Velocitat', 'km/h'),
    pols: xifra('Pulsacions', 'ppm', 'h'),
    cadencia: xifra('Cadència', 'rpm', 'c'),
    potencia: xifra('Potència', 'W', 'w'),
    temperatura: xifra('Temperatura', '°C', 'm'),
};
L.disponibles = (e) => { const c = T.calc(e); return Object.entries(L.totes).filter(([, l]) => l.hi(e, c)); };
L.de = (e) => { const l = L.totes[T.estat.lent]; return l && l.hi(e, T.calc(e)) ? l : L.totes.pendent; };
/* Metres de cada classe d'una lent. */
L.reparteix = (l, e) => { const c = T.calc(e), r = {}; for (let i = 1; i < e.pts.length; i++) { const k = l.clau(e, c, i); r[k] = (r[k] || 0) + c.d[i] - c.d[i - 1]; } const tot = c.km * 1000 || 1; return Object.keys(l.taula).filter((k) => r[k] > 0).map((k) => ({ nom: l.taula[k][0], color: l.taula[k][1], m: r[k], pc: (r[k] / tot) * 100 })); };
L.velocitats = veloc;
})();
