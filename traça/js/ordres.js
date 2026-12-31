/* Traça · ordres escrites en català. */
(() => {
const O = (T.ordres = {}), S = T.estat;
const pla = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").trim();
O.pla = pla;
/* [text que es veu, explicació, paraules clau, acció, cal una etapa?] */
O.llista = () => {
    const A = T.app;
    return [
        ['Dibuixa o edita la ruta', 'clica el mapa per traçar', 'dibuixa tracar edita editar', () => A.fes('dibuixa')],
        ['Obre fitxers', 'GPX, FIT, TCX, KML…', 'obre obrir importa carrega fitxer', () => A.fes('obre')],
        ['Etapa nova', '', 'etapa nova afegeix', () => A.fes('nova')],
        ['Baixa la ruta', 'GPX, TCX, KML…', 'desa exporta baixa descarrega gpx guarda', () => A.exporta(S.et), 1],
        ['Copia un enllaç per compartir', '', 'comparteix enllac link envia copia', () => A.comparteix(), 1],
        ['Explica’m la ruta', 'un resum escrit', "explica'm relat resum descripcio", () => A.relat(), 1],
        ['Inverteix el sentit', '', 'inverteix gira reves sentit contrari', () => A.inverteix(), 1],
        ['Anada i tornada', 'torna pel mateix camí', 'anada tornada', () => A.anadaTornada(), 1],
        ['Torna a l’inici', 'tanca la volta', 'torna inici tanca volta circular', () => A.tornaInici(), 1],
        ['Divideix en 3 etapes', 'o el nombre que vulguis', 'divideix dies etapes parts', () => A.divideixEn(3), 1],
        ['Uneix totes les etapes', '', 'uneix ajunta combina fusiona', () => A.uneixTotes(), 1],
        ['Fonts i aigua a prop', '', 'fonts aigua beure', () => A.aprop('aigua'), 1],
        ['Refugis i aixoplucs a prop', '', 'refugis aixopluc dormir cabana', () => A.aprop('refugi'), 1],
        ['Bars, forns i botigues a prop', '', 'menjar bar forn botiga restaurant dinar', () => A.aprop('menjar'), 1],
        ['Aparcament a prop', '', 'aparcament a prop prop', () => A.aprop('parking'), 1],
        ['Transport públic a prop', '', 'transport public a prop prop', () => A.aprop('bus'), 1],
        ['Miradors i llocs a prop', '', 'miradors i llocs a prop prop', () => A.aprop('mirador'), 1],
        ['Lavabos a prop', '', 'lavabos a prop prop', () => A.aprop('lavabo'), 1],
        ['On dormir a prop', '', 'on dormir a prop prop', () => A.aprop('camping'), 1],
        ['Farmàcies i CAP a prop', '', 'farmacies i cap a prop prop', () => A.aprop('salut'), 1],
        ['Tallers de bici a prop', '', 'tallers de bici a prop prop', () => A.aprop('bici'), 1],
        ['Surt a les 8', 'canvia l’hora de sortida', 'surt sortida hora', () => A.surt('08:00'), 1],
        ['Alleugereix la ruta', 'menys punts, mateixa forma', 'alleugereix simplifica redueix punts', () => A.alleuja(), 1],
        ['Corregeix l’altitud', 'amb el model del terreny', 'altitud elevacio alcada corregeix desnivell', () => A.altitud(), 1],
        ['Quin temps farà?', 'previsió al llarg de la ruta', 'temps previsio pluja vent meteo', () => A.temps(), 1],
        ['Quan hi vaig?', 'el millor dia i hora', 'quan millor hora dia sortir', () => A.millorHora(), 1],
        ['Fes una volta', 'o escriu «volta de 12 km»', "inventa'm inventa volta circular proposa", () => A.volta()],
        ['Compara alternatives', 'altres camins', 'compara alternatives altres camins opcions', () => A.alternatives(), 1],
        ['Analitza la ruta', 'ferm, pujades, zones', 'analisi analitza estadistiques ferm pujades', () => A.analisi(), 1],
        ['Segueix la ruta', 'amb el GPS', "guia'm guia vaig navega segueix gps comenca", () => A.guia(), 1],
        ['Totes les eines', '', 'totes eines opcions funcions', () => T.vista('eines')],
        ['Neteja el registre GPS', '', 'neteja salts gps', () => A.neteja(), 1],
        ['Esborra una zona', '', 'esborra zona goma', () => A.goma(), 1],
        ['Reconeix els camins', 'ferm i tipus de via', 'reconeix camins ferm', () => A.reconeix(), 1],
        ['Quadern per imprimir', '', 'imprimeix quadern pdf paper', () => A.quadern(), 1],
        ['Posa el mapa al teu web', '', 'incrusta web iframe', () => A.incrusta(), 1],
        ['Baixa el mapa', 'per anar sense cobertura', 'baixa mapa offline connexio cobertura', () => A.offline(), 1],
        ['Capa pròpia', '', 'capa propia wms afegeix', () => A.capaPropia()],
        ['Ruta nova', 'comença de zero', 'ruta nova comenca zero', () => { A.novaRuta(); T.vista('inici'); }],
        ['D’un lloc a un altre', 'amb parades', 'lloc altre anar parades planifica', () => T.vista('anar')],
        ['Les meves rutes', '', 'meves rutes biblioteca', () => T.vista('rutes')],
        ['El meu diari', '', 'diari estadistiques objectiu', () => T.vista('diari')],
        ['Ajustos', '', 'ajustos configuracio preferencies pes', () => T.vista('ajustos')],
        ['Què poso a la motxilla?', 'segons temps i durada', 'motxilla material equip', () => T.vista('ruta', { pest: 'sortida' }), 1],
        ['Avisa algú del meu pla', '', 'avisa familia seguretat pla', () => A.avisaAlgu(), 1],
        ['SOS: on soc?', 'coordenades i 112', 'sos emergencia 112 coordenades on soc ajuda', () => A.sos()],
        ['Posa fotos al mapa', '', 'fotos imatges', () => document.getElementById('fotos').click(), 1],
        ['Grava una sortida', 'amb el GPS', 'grava enregistra gps', () => A.grava()],
        ['Relleu en 3D', '', '3d relleu tres dimensions', () => A.fes('tres')],
        ...Object.entries(T.serveis.mapes).map(([k, m]) => [`Mapa: ${m.nom}`, m.nota || '', `mapa ${m.nom} ${k === 'orto' ? 'satel·lit foto aeria satellit' : ''}`, () => T.mapa.base(k)]),
        ['Canvia el tema', 'clar o fosc', 'fosc clar tema nit', () => A.tema()],
        ['Desfés', 'Ctrl Z', 'desfes enrere', () => A.fes('desfes')],
        ['Ajuda', '', 'ajuda com funciona dreceres', () => A.ajuda()],
    ].filter((o) => !o[4] || S.et.some((e) => e.pts.length > 1));
};
const num = { un: 1, una: 1, dues: 2, dos: 2, tres: 3, quatre: 4, cinc: 5, sis: 6, set: 7, vuit: 8, nou: 9, deu: 10 };
const modes = [[/\b(btt|muntanya)\b/, 'btt'], [/\bgravel\b/, 'gravel'], [/\bcarretera\b/, 'carretera'], [/\b(bici|bicicleta|amb bici|en bici)\b/, 'bici'], [/\b(corrent|correr|correns)\b/, 'correr'], [/\b(a peu|caminant)\b/, 'peu']];

/* Interpreta frases amb paràmetres. Torna {text, fes} o null. */
O.entén = (cru) => {
    const s = pla(cru), A = T.app, ruta = S.et.some((e) => e.pts.length > 1);
    let m;
    if (ruta && (m = s.match(/^(?:divideix|parteix|reparteix)(?:-?la|-?ho)?(?: la ruta)? (?:en|per a|a)?\s*(\d+|[a-z]+)/))) {
        const n = +m[1] || num[m[1]];
        if (n > 1 && n <= 30) return { text: `Divideix en ${n} etapes`, fes: () => A.divideixEn(n) };
    }
    if ((m = s.match(/^(?:surt|surto|sortim|sortir|sortida)(?: a)?(?: les| la)?\s*(\d{1,2}|[a-z]+)(?:[:.h ]\s*(\d{2}))?(.*)$/))) {
        let h = isNaN(m[1]) ? num[m[1]] : +m[1];
        if (h != null && h < 24) {
            if (/tarda|vespre/.test(m[3]) && h < 12) h += 12;
            const mi = m[2] || (/ i mitja/.test(m[3]) ? '30' : /quart/.test(m[3]) ? '15' : '00'), t = `${String(h).padStart(2, '0')}:${mi}`;
            return { text: `Surt a les ${t}`, fes: () => A.surt(t) };
        }
    }
    if (ruta && /\btotes\b/.test(s)) { for (const [re, f, t] of [[/^(inverteix|gira)/, 'inverteix', 'Inverteix totes les etapes'], [/^(alleugereix|simplifica|redueix)/, 'alleuja', 'Alleugereix totes les etapes'], [/^neteja/, 'neteja', 'Neteja totes les etapes'], [/^corregeix/, 'altitud', 'Corregeix l’altitud de totes les etapes'], [/^reconeix/, 'reconeix', 'Reconeix els camins de totes les etapes']]) if (re.test(s)) return { text: t, fes: () => A.atotes(f) }; }
    let mode = S.mode, net = cru.trim();
    for (const [re, k] of modes) if (re.test(s)) { mode = k; break; }
    net = net.replace(/\s+(a peu|caminant|corrent|(amb|en) (bici\S*|btt|gravel)( de \S+)?|btt|gravel)\s*$/i, '');
    if ((m = s.match(/(?:volta|circular|ruta|passeig|vuelta)\b.*?(\d+(?:[.,]\d+)?)\s*(?:km|quilometres|k)\b/))) { const k = parseFloat(m[1].replace(',', '.')); if (k >= 1 && k <= 200) return { text: `Fes una volta de ${m[1]} km`, nota: T.geo.activitats[mode].nom.toLowerCase(), fes: () => A.volta(null, k, mode === 'recta' ? 'peu' : mode) }; }
    if ((m = net.match(/^(?:vull anar |ves |v[ée]s |anem |vaig )?(?:de |des de |d['’]|del )(.+?) (?:fins a |fins al |cap a |a |al |a l['’])(.+)$/i)))
        return { text: `De ${m[1]} a ${m[2]}`, nota: T.geo.activitats[mode].nom.toLowerCase(), fes: () => A.deA(m[1], m[2], mode) };
    if (/^(a peu|corrent|btt|gravel|bici|bicicleta|en bici|amb bici|carretera|linia recta)$/.test(s)) { const k = s === 'linia recta' ? 'recta' : mode; return { text: `Vaig ${T.geo.activitats[k].nom.toLowerCase()}`, fes: () => A.mode(k) }; }
    return null;
};
O.lloc = (cru) => cru.trim().replace(/^(ves|v[ée]s|anem|porta['’]?m|cerca|busca|on [ée]s|mostra['’]?m)( (cap )?(a|al|fins a)( l['’])?)?\s+/i, '');

O.inicia = () => {
    const f = document.getElementById('ordre'), i = document.getElementById('diu'), l = document.getElementById('suggeriments');
    let ops = [], k = 0;
    const frases = ['Cerca un lloc o demana el que vulguis', 'volta de 12 km a peu', 'de Monistrol a Sant Jeroni a peu', 'divideix en 3 etapes', 'surt a les 7 i mitja', 'fonts a prop'];
    let n = 0;
    if (innerWidth < 700) i.placeholder = 'Cerca un lloc o una acció';
    setInterval(() => { if (document.activeElement !== i && innerWidth > 800) i.placeholder = frases[(n = (n + 1) % frases.length)]; }, 5000);
    const tanca = () => { l.hidden = true; };
    const fes = async (o) => { tanca(); i.value = ''; i.blur(); await o.fes(); };
    const pinta = () => {
        const s = pla(i.value), w = s.split(/\s+/).filter(Boolean), e = s && O.entén(i.value);
        ops = e ? [e] : [];
        const tr = O.llista().map((o) => { const c = pla(o[0] + ' ' + o[2]); return [o, w.filter((x) => c.split(/\s+/).some((y) => y.startsWith(x))).length]; }).filter(([, p]) => p === w.length);
        if (!e || w.length < 3) ops.push(...tr.map(([o]) => ({ text: o[0], nota: o[1], fes: o[3] })));
        if (s && s.length > 1) { const q = O.lloc(i.value), c = { text: `Ves a «${q}»`, nota: 'cerca al mapa', fes: () => T.app.vesA(q) }; ops.length ? ops.push(c) : ops.unshift(c); }
        k = 0;
        l.replaceChildren(...ops.map((o, j) => {
            const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'option');
            b.append(Object.assign(document.createElement('b'), { textContent: o.text }), Object.assign(document.createElement('span'), { textContent: o.nota || '' }));
            b.className = j === k ? 'tria' : ''; b.onmousedown = (ev) => ev.preventDefault(); b.onclick = () => fes(o);
            return b;
        }));
        l.hidden = !ops.length;
    };
    /* Llista de llocs trobats, per triar-ne un. */
    O.tria = (llocs) => new Promise((ok) => {
        i.focus(); ops = llocs.map((p) => ({ text: p.nom, nota: p.tot.split(',').slice(1, 3).join(','), fes: () => ok(p) })); k = 0;
        l.replaceChildren(...ops.map((o) => { const b = document.createElement('button'); b.type = 'button'; b.append(Object.assign(document.createElement('b'), { textContent: o.text }), Object.assign(document.createElement('span'), { textContent: o.nota })); b.onmousedown = (ev) => ev.preventDefault(); b.onclick = () => fes(o); return b; }));
        l.children[0].className = 'tria'; l.hidden = false;
    });
    i.addEventListener('focus', pinta); i.addEventListener('input', pinta); i.addEventListener('blur', tanca);
    i.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') return i.blur();
        const d = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
        if (!d || !ops.length) return;
        ev.preventDefault(); l.children[k].className = ''; k = (k + d + ops.length) % ops.length; l.children[k].className = 'tria'; l.children[k].scrollIntoView({ block: 'nearest' });
    });
    f.addEventListener('submit', (ev) => { ev.preventDefault(); if (ops[k]) fes(ops[k]); });
};
})();
