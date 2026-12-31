/* Traça · meteo: previsió a cada lloc de la ruta i a l'hora de passar-hi (Open-Meteo). */
(() => {
const M = (T.meteo = {}), G = T.geo;
let dades = null;
M.per = (e) => (dades && dades.pts === e.pts ? dades : null);
M.oblida = () => (dades = null);
M.carrega = async (e) => {
    const c = T.calc(e), D = c.d.at(-1), n = Math.max(2, Math.min(12, Math.round(D / 2500) + 1)), i = [];
    for (let k = 0; k < n; k++) i.push(G.cerca(c.d, (D * k) / (n - 1)));
    const u = (f) => i.map(f).join(',');
    let r;
    try {
        r = await fetch(`${T.serveis.temps}?latitude=${u((k) => e.pts[k].y.toFixed(4))}&longitude=${u((k) => e.pts[k].x.toFixed(4))}${c.alt ? `&elevation=${u((k) => Math.round(c.e[k]))}` : ''}&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,wind_speed_10m,wind_gusts_10m,weather_code,cloud_cover&timeformat=unixtime&timezone=UTC&forecast_days=16`);
        if (!r.ok) throw 0;
    } catch { throw new Error('No s’ha pogut obtenir la previsió del temps.'); }
    let j = await r.json(); if (!Array.isArray(j)) j = [j];
    return (dades = { pts: e.pts, d: i.map((k) => c.d[k]), s: j.map((q) => q.hourly), i });
};
/* Temps previst a una distància i en un moment; null si queda fora de la previsió. */
M.a = (e, d, ms) => {
    const w = M.per(e); if (!w) return null;
    const s = w.s[w.d.length > 1 ? G.cerca(w.d, d) : 0], h = Math.round((ms / 1000 - s.time[0]) / 3600);
    if (h < 0 || h >= s.time.length || s.temperature_2m[h] == null) return null;
    return { t: s.temperature_2m[h], sens: s.apparent_temperature[h], pp: s.precipitation_probability[h] ?? 0, mm: s.precipitation[h] ?? 0, v: s.wind_speed_10m[h] ?? 0, r: s.wind_gusts_10m[h] ?? 0, n: s.cloud_cover[h] ?? 0, codi: s.weather_code[h] };
};
/* Resum d'una sortida: 0 (deixa-ho córrer) a 100 (ideal), i per què. */
M.valora = (e, t0) => {
    const c = T.calc(e), D = c.d.at(-1), n = 16;
    let nit = 0, pp = 0, mm = 0, r = 0, max = -99, min = 99, tem = false, ok = 0;
    for (let k = 0; k <= n; k++) {
        const i = G.cerca(c.d, (D * k) / n), ms = t0 + c.t[i] * 1000, w = M.a(e, c.d[i], ms);
        if (G.sol(ms, e.pts[i].y, e.pts[i].x) < -4) nit++;
        if (!w) continue;
        ok++; pp = Math.max(pp, w.pp); mm += w.mm; r = Math.max(r, w.r); max = Math.max(max, w.sens); min = Math.min(min, w.sens); if (w.codi >= 95) tem = true;
    }
    if (ok <= n / 2) return null;
    mm = (mm / ok) * (c.temps / 3600); nit /= n + 1;
    const p = Math.max(0, 100 - nit * 90 - pp * 0.35 - Math.min(35, mm * 9) - Math.max(0, r - 30) * 0.9 - Math.max(0, max - 25) * 3.5 - Math.max(0, 3 - min) * 2 - (tem ? 40 : 0));
    const que = [];
    if (tem) que.push('risc de tempesta'); if (pp >= 40) que.push(`pluja ${Math.round(pp)} %`); if (r >= 50) que.push(`ràfegues de ${Math.round(r)} km/h`); if (nit > 0.05) que.push('part de nit'); if (max >= 29) que.push('calor forta'); if (min <= -4) que.push('fred intens');
    return { p, que, max, min, pp, mm, r, nit, tem };
};
M.cel = (codi) => codi >= 95 ? 'tempesta' : codi >= 85 || (codi >= 71 && codi <= 77) ? 'neu' : codi >= 51 ? 'pluja' : codi >= 45 ? 'boira' : codi === 3 ? 'ennuvolat' : codi === 2 ? 'núvols i clarianes' : 'serè';
})();
