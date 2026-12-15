(() => {
'use strict';
const CFG = window.GC_CONFIG || {};
const store = (CFG.SUPABASE_URL && window.supabase && window.createSupabaseStore)
  ? window.createSupabaseStore(CFG) : window.createDemoStore();
const DEMO = store.mode === 'demo';

const PROV = ['Barcelona', 'Tarragona', 'Lleida', 'Girona', 'Fora de Catalunya'];
const LEV = ['Fàcil', 'Moderat', 'Difícil', 'Molt difícil', 'Sols experts/es'];
const MONTHS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
const MSHORT = ['gen', 'febr', 'març', 'abr', 'maig', 'juny', 'jul', 'ag', 'set', 'oct', 'nov', 'des'];
const WDL = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
const IMG_MAX_BYTES = 90 * 1024;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const startToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const ts = (r) => new Date(r.date).getTime();
const isUpcoming = (r) => ts(r) >= startToday();
const isFuture = (r) => ts(r) > Date.now();
const safeImg = (s) => (typeof s === 'string' && /^(https:\/\/|data:image\/)/.test(s) ? s : '');
const safeUrl = (s) => (typeof s === 'string' && /^https:\/\//i.test(s) ? s : '');
const mapsLink = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const mapsEmbed = (q) => 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&z=14&output=embed';
const deMonth = (m) => (/^[aeiou]/.test(MONTHS[m]) ? 'd’' : 'de ') + MONTHS[m];
const hour = (d) => `${d.getHours()}:${pad(d.getMinutes())}`;
const longDate = (s) => { const d = new Date(s); return `${WDL[d.getDay()]} ${d.getDate()} ${deMonth(d.getMonth())}, a les ${hour(d)}`; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function countdown(s) {
  const d = new Date(s); d.setHours(0, 0, 0, 0);
  const n = Math.round((d.getTime() - startToday()) / 864e5);
  return n <= 0 ? 'Avui' : n === 1 ? 'Demà' : `D’aquí a ${n} dies`;
}

let ME = null;
const active = () => (ME && !ME.blocked ? ME : null);
const isAdmin = () => active()?.role === 'admin';
const canEdit = (r) => !!active() && (isAdmin() || r.organizerId === ME.id);
const roleLabel = (r) => (r === 'admin' ? 'Administració' : 'Usuari registrat');

function errText(e) {
  const m = String(e?.message || e || '');
  console.error(e);
  if (/Invalid login credentials/i.test(m)) return 'El correu o la contrasenya no són correctes.';
  if (/Email not confirmed/i.test(m)) return 'Encara no has confirmat el correu. Revisa la safata d’entrada.';
  if (/already registered|already exists|Ja hi ha un compte/i.test(m)) return 'Ja hi ha un compte amb aquest correu.';
  if (/Password should|weak/i.test(m)) return 'La contrasenya és massa feble. Fes-la d’almenys 8 caràcters.';
  if (/rate limit|too many/i.test(m)) return 'Massa intents seguits. Espera uns minuts i torna-ho a provar.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'No hi ha connexió amb el servidor. Comprova la xarxa i torna-ho a provar.';
  if (e?.code === '42501' || /row-level security|permission|permís|No permès/i.test(m)) return 'No tens permís per fer això.';
  if (/espai/.test(m)) return m;
  if (/payload too large|exceeded the maximum/i.test(m)) return 'La imatge pesa massa. Prova’n una altra.';
  return 'Alguna cosa no ha funcionat. Torna-ho a provar.';
}

let toastT;
function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3400);
}
async function busy(btn, fn) {
  if (btn) btn.disabled = true;
  try { return await fn(); } finally { if (btn && btn.isConnected) btn.disabled = false; }
}

function blaze(l, withLabel = true) {
  return `<span class="blaze l${l}" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>${withLabel ? `<span class="lvl">${LEV[l]}</span>` : ''}`;
}

/* ---------------- Capçalera ---------------- */
function renderHeader() {
  const h = location.hash.slice(1) || 'inici';
  const links = [['inici', 'Sortides']];
  if (active()) links.push(['proposa', 'Proposa una sortida']);
  if (isAdmin()) links.push(['administracio', 'Administració']);
  const cur = h.startsWith('sortida-') ? 'inici' : h;
  const html = links.map(([k, t]) => `<a href="#${k}" ${cur === k ? 'aria-current="page"' : ''}>${t}</a>`).join('');
  $('#nav').innerHTML = html; $('#menu').innerHTML = html;
  $('#bar').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false');
  $('#who').innerHTML = ME
    ? `<span class="name">${esc(ME.name)}<span class="role">${ME.blocked ? 'Compte bloquejat' : roleLabel(ME.role)}</span></span><button class="btn small on-dark" id="logout">Surt</button>`
    : `<button class="btn small" id="loginBtn">Entra</button>`;
  $('#logout')?.addEventListener('click', async () => { await store.signOut(); ME = null; toast('Has sortit del compte.'); route(); });
  $('#loginBtn')?.addEventListener('click', () => openLogin());
  const b = $('#banner');
  if (ME?.blocked) { b.className = 'banner warn'; b.textContent = 'El teu compte està bloquejat. Pots consultar les sortides, però no apuntar-t’hi ni comentar. Si creus que és un error, escriu a l’organització.'; b.hidden = false; }
  else if (DEMO) {
    b.className = 'banner'; b.innerHTML = 'Mode demostració: les dades es desen només en aquest navegador. <button class="textlink" id="resetDemo">Restaura les dades d’exemple</button>'; b.hidden = false;
    $('#resetDemo').addEventListener('click', async () => { if (await confirmDlg('Es perdran les sortides, els comptes i els comentaris creats en aquest navegador.', 'Restaura les dades')) { store.resetDemo(); ME = null; location.hash = '#inici'; route(); toast('Dades d’exemple restaurades.'); } });
  } else b.hidden = true;
}

/* ---------------- Portada ---------------- */
const filt = { prov: '', lev: '' };
const statsLine = (r) => [r.km ? `${GCTrack.fmtKm(r.km)} km` : '', r.up ? `↗ ${r.up.toLocaleString('ca')} m` : ''].filter(Boolean);
function relDay(s) {
  const d = new Date(s); const d0 = new Date(s); d0.setHours(0, 0, 0, 0);
  const n = Math.round((d0.getTime() - startToday()) / 864e5);
  if (n <= 0) return 'Avui'; if (n === 1) return 'Demà';
  if (n < 7) return `Aquest ${WDL[d.getDay()]}`;
  return `D’aquí a ${n} dies`;
}
function rideRow(r, past = false) {
  const d = new Date(r.date);
  const meta = [esc(r.start || r.province), ...statsLine(r)].join(' • ');
  return `<a class="ride${past ? ' past' : ''}" href="#sortida-${esc(r.id)}">
    <img loading="lazy" decoding="async" width="800" height="400" src="${esc(safeImg(r.image))}" alt="">
    <div><span class="when">${WDL[d.getDay()]} ${d.getDate()} ${deMonth(d.getMonth())} • ${hour(d)}</span>
      <h3>${esc(r.title)}</h3><p class="meta">${meta}</p>
      <div class="facts"><span>${blaze(r.level)}</span><span>${plural(r.count, 'inscrit', 'inscrits')}</span></div></div>
    <div class="side">${r.trackData ? GCTrack.miniSvg(r.trackData) : ''}<span>Organitza ${esc(r.organizerName)}</span></div></a>`;
}
function miniCard(r, i) {
  const meta = [esc(r.start || r.province), ...statsLine(r)].join(' • ');
  return `<a class="mini" href="#sortida-${esc(r.id)}"><div class="with"><div><span class="lbl">${i === 0 ? relDay(r.date) : 'Després'}</span><h3>${esc(r.title)}</h3><p>${meta}</p></div>${r.trackData ? GCTrack.miniSvg(r.trackData) : ''}</div></a>`;
}
async function home(my) {
  const rides = await store.listRides();
  if (my !== seq) return;
  const pass = (r) => (!filt.prov || r.province === filt.prov) && (filt.lev === '' || String(r.level) === filt.lev);
  const upAll = rides.filter(isUpcoming).sort((a, b) => ts(a) - ts(b));
  const up = upAll.filter(pass);
  const past = rides.filter((r) => !isUpcoming(r)).sort((a, b) => ts(b) - ts(a)).filter(pass);
  let groups = '', cur = '';
  up.forEach((r) => {
    const d = new Date(r.date); const k = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (k !== cur) { if (cur) groups += '</div>'; groups += `<h3 class="month">${k}</h3><div class="list">`; cur = k; }
    groups += rideRow(r);
  });
  if (cur) groups += '</div>';
  const next = upAll[0];
  $('#app').innerHTML = `
    <section class="hero"><div class="wrap">
      <span class="pill">Sortides socials 100% gratuïtes</span>
      <h1>Properes <span class="grad">sortides.</span></h1>
      <p>Tria una ruta, apunta-t’hi i coneix el territori pedalant en grup. Per a tots els nivells i per totes les comarques.</p>
      <div class="ctas">${active() ? `<a class="btn" href="#proposa">Proposa una sortida</a>` : ME ? '' : `<button class="btn" id="heroLogin">Entra per apuntar-t’hi</button>`}<a class="btn dark" href="#calendari">Veure el calendari</a></div>
    </div></section>
    ${next ? `<section class="band"><div class="wrap">
      <div><span class="pill">${esc(relDay(next.date))}</span>
        <h2>${esc(next.title)}</h2>
        <p>${esc(longDate(next.date))}${next.start ? `. Sortida des de ${esc(next.start)}` : ''}. ${plural(next.count, 'persona apuntada', 'persones apuntades')}.</p>
        <a class="btn dark" href="#sortida-${esc(next.id)}">Veure la sortida</a></div>
      <div class="phone">${upAll.slice(0, 2).map(miniCard).join('')}</div>
    </div></section>` : ''}
    <section class="cal" id="calendari"><div class="wrap">
      <div class="cal-head"><h2>Calendari</h2>
        <div class="filters" role="group" aria-label="Filtres">
          <button class="chip" data-prov="" aria-pressed="${!filt.prov}">Totes</button>
          ${PROV.map((p) => `<button class="chip" data-prov="${esc(p)}" aria-pressed="${filt.prov === p}">${p}</button>`).join('')}
          <select id="levF" aria-label="Filtra per dificultat"><option value="">Qualsevol dificultat</option>${LEV.map((l, i) => `<option value="${i}" ${filt.lev === String(i) ? 'selected' : ''}>${l}</option>`).join('')}</select>
        </div></div>
      ${up.length ? groups : `<div class="empty">${upAll.length ? 'Cap sortida prevista coincideix amb aquests filtres.' : 'Encara no hi ha sortides previstes.'}${active() ? ' Per què no en proposes una?' : ''}</div>`}
      ${past.length ? `<details class="past"><summary>Sortides recents (${past.length})</summary><div class="list" style="margin-top:14px">${past.map((r) => rideRow(r, true)).join('')}</div></details>` : ''}
    </div></section>`;
  $$('.chip').forEach((b) => b.addEventListener('click', () => { filt.prov = b.dataset.prov; route(true, true); }));
  $('#levF').addEventListener('change', (e) => { filt.lev = e.target.value; route(true, true); });
  $('#heroLogin')?.addEventListener('click', () => openLogin());
  $('a[href="#calendari"]')?.addEventListener('click', (e) => { e.preventDefault(); $('#calendari').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
}

/* ---------------- Fitxa ---------------- */
async function detail(id, my) {
  const r = await store.getRide(id, !!ME);
  if (my !== seq) return;
  if (!r) { $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty">Aquesta sortida no existeix o s’ha esborrat. <a href="#inici">Torna al calendari</a></div></div>`; return; }
  const u = active(); const joined = !!u && r.participants.some((p) => p.id === u.id);
  const open = isFuture(r); const track = safeUrl(r.track);
  let joinHtml;
  if (!open) joinHtml = `<p class="muted" style="margin:0">Aquesta sortida ja s’ha fet.</p>`;
  else if (!ME) joinHtml = `<button class="btn block" id="needLogin">Entra per apuntar-t’hi</button>`;
  else if (!u) joinHtml = `<p class="muted" style="margin:0">El teu compte està bloquejat.</p>`;
  else joinHtml = `<button class="btn block ${joined ? 'ghost' : ''}" id="toggleJoin">${joined ? 'Ja no hi vinc' : 'M’hi apunto'}</button>`;

  const comments = !ME
    ? `<p class="muted">Els comentaris són visibles per a les persones registrades.</p><button class="btn ghost" id="needLogin2">Entra per veure’ls i comentar</button>`
    : (r.comments.length ? r.comments.map((c) => `<div class="comment"><div class="by"><span><b>${esc(c.name)}</b>, ${esc(new Date(c.at).toLocaleDateString('ca'))}</span>${u && (isAdmin() || c.userId === u.id) ? `<button class="linkbtn" data-delc="${esc(c.id)}">Esborra</button>` : ''}</div><p>${esc(c.text)}</p></div>`).join('') : `<p class="muted">Encara no hi ha comentaris.</p>`)
      + (u ? `<div class="field" style="margin-top:16px"><label for="cText">Afegeix un comentari</label><textarea id="cText" maxlength="1000" style="min-height:90px" placeholder="Dubtes de la ruta, cotxes compartits, punt de trobada…"></textarea><span class="err" id="cErr" hidden></span></div><button class="btn" id="cSend">Publica el comentari</button>` : '');

  const meta = [esc(r.start || r.province), ...statsLine(r)].join(' • ');
  $('#app').innerHTML = `
    <section class="dhero dark-ctx"><div class="wrap">
      <div><a class="back" href="#inici">← Totes les sortides</a><br>
        <span class="when">${open ? esc(relDay(r.date)) + ' • ' : ''}${esc(longDate(r.date))}</span>
        <h1>${esc(r.title)}</h1><p class="meta">${meta}</p>
        <div class="tags"><span class="tag">${blaze(r.level)}</span><span class="tag">${esc(r.province)}</span><span class="tag">Organitza ${esc(r.organizerName)}</span></div></div>
      <img src="${esc(safeImg(r.image))}" alt="" width="800" height="400">
    </div></section>
    <section class="section"><div class="wrap">
      ${r.trackData ? `<h2 class="section-title">Recorregut</h2><div class="card" id="trk"></div>` : ''}
      <div class="cols" style="margin-top:${r.trackData ? '28px' : '0'}">
        <div>
          <div class="card"><h2>La sortida</h2><div class="desc">${esc(r.description).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('')}</div></div>
          <div class="card"><h2>Comentaris</h2>${comments}</div>
        </div>
        <aside>
          <div class="card"><div class="big">${r.count}</div><h2 style="margin-top:4px">${open ? (r.count === 1 ? 'persona hi va' : 'persones hi van') : (r.count === 1 ? 'persona hi va anar' : 'persones hi van anar')}</h2>
            ${ME && r.participants.length ? `<ul class="people">${r.participants.map((p) => `<li>${esc(p.name)}</li>`).join('')}</ul>` : ''}
            ${joinHtml}</div>
          <div class="card"><dl class="info">
            <div><dt>Track</dt><dd>${track ? `<a href="${esc(track)}" target="_blank" rel="noopener">Obre el track a la web</a>` : esc(r.track)}</dd></div>
            ${r.start ? `<div><dt>Punt de sortida</dt><dd>${esc(r.start)}<br><a href="${esc(mapsLink(r.start))}" target="_blank" rel="noopener">Obre a Google Maps</a></dd>
              ${CFG.EMBED_MAP ? `<iframe class="map-embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Mapa del punt de sortida" src="${esc(mapsEmbed(r.start))}"></iframe>` : ''}</div>` : ''}
          </dl>
          ${canEdit(r) ? `<div class="owner-actions"><a class="btn ghost small" href="#edita-${esc(r.id)}">Edita la sortida</a>${isAdmin() ? `<button class="btn danger small" id="delRide">Esborra</button>` : ''}</div>` : ''}
          </div>
        </aside>
      </div>
    </div></section>`;
  if (r.trackData) GCTrack.render($('#trk'), r.trackData, { interactive: !!CFG.INTERACTIVE_MAP });

  $('#needLogin')?.addEventListener('click', () => openLogin());
  $('#needLogin2')?.addEventListener('click', () => openLogin());
  $('#toggleJoin')?.addEventListener('click', (e) => busy(e.currentTarget, async () => {
    try {
      if (joined) await store.leave(r.id, u.id); else await store.join(r.id, u.id);
      toast(joined ? 'T’has desapuntat de la sortida.' : 'T’has apuntat a la sortida.'); route(true);
    } catch (err) { toast(errText(err)); }
  }));
  $('#cSend')?.addEventListener('click', (e) => {
    const t = $('#cText').value.trim();
    if (!t) { const el = $('#cErr'); el.textContent = 'Escriu alguna cosa abans de publicar.'; el.hidden = false; return; }
    busy(e.currentTarget, async () => {
      try { await store.addComment(r.id, u.id, t); toast('Comentari publicat.'); route(true); } catch (err) { toast(errText(err)); }
    });
  });
  $$('[data-delc]').forEach((b) => b.addEventListener('click', async () => {
    if (!await confirmDlg('Vols esborrar aquest comentari?', 'Esborra el comentari')) return;
    try { await store.deleteComment(b.dataset.delc); toast('Comentari esborrat.'); route(true); } catch (err) { toast(errText(err)); }
  }));
  $('#delRide')?.addEventListener('click', () => deleteRide(r));
}
async function deleteRide(r) {
  if (!await confirmDlg(`Vols esborrar «${r.title}»? També s’esborraran les inscripcions i els comentaris. No es pot desfer.`, 'Esborra la sortida')) return;
  try {
    await store.deleteRide(r.id, r.imagePath); toast('Sortida esborrada.');
    if (location.hash === '#administracio') route(true); else location.hash = '#inici';
  } catch (err) { toast(errText(err)); }
}

/* ---------------- Formulari ---------------- */
async function compressImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('type');
  const src = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(file); });
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const W = 800, H = 400, c = document.createElement('canvas'); c.width = W; c.height = H;
  let sx = 0, sy = 0, sw = im.width, sh = im.height;
  if (sw / sh > W / H) { sw = sh * W / H; sx = (im.width - sw) / 2; } else { sh = sw * H / W; sy = (im.height - sh) / 2; }
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.drawImage(im, sx, sy, sw, sh, 0, 0, W, H);
  const enc = (t, q) => new Promise((r) => c.toBlob(r, t, q));
  let type = 'image/webp', b = await enc(type, 0.72);
  if (!b || b.type !== 'image/webp') { type = 'image/jpeg'; b = await enc(type, 0.74); }
  for (let q = 0.62; b && b.size > IMG_MAX_BYTES && q >= 0.4; q -= 0.08) b = await enc(type, q);
  if (!b) throw new Error('encode');
  return b;
}
const blobToDataUrl = (b) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });

async function form(id, my) {
  const u = active();
  if (!u) {
    $('#app').innerHTML = `<div class="wrap"><div class="formcard"><h1>Proposa una sortida</h1><p>${ME ? 'El teu compte està bloquejat i no pot proposar sortides.' : 'Entra amb el teu compte per proposar sortides a la comunitat.'}</p>${ME ? '' : '<button class="btn" id="fLogin">Entra</button>'}</div></div>`;
    $('#fLogin')?.addEventListener('click', () => openLogin()); return;
  }
  const [r, users] = await Promise.all([id ? store.getRide(id, true) : null, isAdmin() ? store.adminUsers() : null]);
  if (my !== seq) return;
  if (id && !r) { $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty">Aquesta sortida no existeix.</div></div>`; return; }
  if (r && !canEdit(r)) { $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty">Només l’organitzador/a o l’administració poden editar aquesta sortida.</div></div>`; return; }
  const v = r || { date: '', title: '', description: '', image: '', imagePath: '', organizerId: u.id, organizerName: u.name, track: '', trackData: null, start: '', province: '', level: -1 };
  let newBlob = null, trackData = v.trackData || null;
  const dateVal = v.date ? toLocalInput(new Date(v.date)) : '';
  $('#app').innerHTML = `<div class="wrap">
    <form class="formcard" id="rf" novalidate>
      <h1>${r ? 'Edita la sortida' : 'Proposa una sortida'}</h1>
      <p>Tots els camps són obligatoris excepte el punt de sortida i el fitxer GPX. Amb el GPX, la fitxa mostrarà el dibuix del recorregut i el perfil d’altitud.</p>
      <div class="grid2">
        <div class="field" data-f="date"><label for="fDate">Data i hora</label><input type="datetime-local" id="fDate" value="${esc(dateVal)}" ${r ? '' : `min="${toLocalInput(new Date())}"`}><span class="err" hidden></span></div>
        <div class="field"><label for="fOrg">Organitzador/a</label>
          ${users ? `<select id="fOrg">${users.filter((x) => !x.blocked || x.id === v.organizerId).map((x) => `<option value="${esc(x.id)}" ${x.id === v.organizerId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select><span class="hint">Com a administració, el pots canviar.</span>`
            : `<input type="text" id="fOrg" value="${esc(v.organizerName)}" readonly><span class="hint">S’agafa del teu compte.</span>`}</div>
      </div>
      <div class="field" data-f="title"><label for="fTitle">Títol</label><input type="text" id="fTitle" maxlength="90" value="${esc(v.title)}" placeholder="Ex.: Gravel Osona i el Ter"><span class="err" hidden></span></div>
      <div class="field" data-f="description"><label for="fDesc">Descripció</label><textarea id="fDesc" maxlength="4000" placeholder="Recorregut, quilòmetres, desnivell, ritme, parades, què cal portar…">${esc(v.description)}</textarea><span class="err" hidden></span></div>
      <div class="field" data-f="image"><label for="fImg">Imatge de portada</label>
        <div class="drop"><img id="fPrev" src="${esc(safeImg(v.image))}" alt="" ${v.image ? '' : 'hidden'}>
          <div><input type="file" id="fImg" accept="image/*"><div class="hint" id="imgHint">Es retalla en format panoràmic (2:1) i es redueix a menys de 90 KB abans de pujar-la.</div></div></div><span class="err" hidden></span></div>
      <div class="grid2">
        <div class="field" data-f="track"><label for="fTrack">Web del track</label><input type="url" id="fTrack" value="${esc(v.track)}" placeholder="https://www.komoot.com/…"><span class="hint">Enllaç a Komoot, Wikiloc, Strava, RideWithGPS…</span><span class="err" hidden></span></div>
        <div class="field"><label for="fStart">Punt de sortida <span class="opt">(opcional)</span></label><input type="text" id="fStart" maxlength="160" value="${esc(v.start)}" placeholder="Ex.: Plaça Major, Vic"><span class="hint">Escriu-lo com el buscaries a Google Maps. <a id="fMap" target="_blank" rel="noopener" ${v.start ? `href="${esc(mapsLink(v.start))}"` : 'hidden'}>Comprova’l</a></span></div>
      </div>
      <div class="field" data-f="gpx"><label for="fGpx">Fitxer GPX del track <span class="opt">(opcional, recomanat)</span></label>
        <div class="drop" id="gpxBox"></div><span class="err" hidden></span></div>
      <div class="field" data-f="province"><label for="fProv">Província</label><select id="fProv"><option value="">Tria’n una</option>${PROV.map((p) => `<option ${p === v.province ? 'selected' : ''}>${p}</option>`).join('')}</select><span class="err" hidden></span></div>
      <fieldset class="field" data-f="level"><legend>Dificultat</legend>
        <div class="levels">${LEV.map((l, i) => `<label><input type="radio" name="lev" value="${i}" ${i === v.level ? 'checked' : ''}>${blaze(i, false)}${l}</label>`).join('')}</div><span class="err" hidden></span></fieldset>
      <div class="formactions"><a class="btn ghost" href="${r ? '#sortida-' + esc(r.id) : '#inici'}">Cancel·la</a><button class="btn" type="submit" id="fSave">${r ? 'Desa els canvis' : 'Publica la sortida'}</button></div>
    </form></div>`;
  const drawGpx = () => {
    $('#gpxBox').innerHTML = trackData
      ? `${GCTrack.miniSvg(trackData)}<div class="info"><b>${esc(GCTrack.summary(trackData))}</b><span class="hint">Track desat de forma simplificada (${trackData.pts.length} punts).</span><br><button type="button" class="textlink" id="gpxDel">Treu el track</button> <label class="textlink" for="fGpx">Canvia’l</label><input type="file" id="fGpx" accept=".gpx,application/gpx+xml" hidden></div>`
      : `<div><input type="file" id="fGpx" accept=".gpx,application/gpx+xml"><div class="hint">Exporta’l des de Komoot, Wikiloc, Strava o el teu GPS. Es processa al navegador: no es puja el fitxer sencer.</div></div>`;
    $('#gpxDel')?.addEventListener('click', () => { trackData = null; drawGpx(); });
    $('#fGpx').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        if (f.size > 15 * 1024 * 1024) throw new Error('El fitxer GPX és massa gran (màxim 15 MB).');
        trackData = GCTrack.parseGpx(await f.text()); setErr('gpx', ''); drawGpx();
      } catch (err) { setErr('gpx', err.message && /GPX|track|fitxer/i.test(err.message) ? err.message : 'No s’ha pogut llegir el GPX.'); }
    });
  };
  drawGpx();

  $('#fStart').addEventListener('input', (e) => { const a = $('#fMap'); const q = e.target.value.trim(); a.hidden = !q; if (q) a.href = mapsLink(q); });
  $('#fImg').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      newBlob = await compressImage(f);
      const p = $('#fPrev'); p.src = await blobToDataUrl(newBlob); p.hidden = false;
      $('#imgHint').textContent = `Imatge preparada: ${Math.round(newBlob.size / 1024)} KB.`; setErr('image', '');
    } catch (err) { newBlob = null; setErr('image', 'No s’ha pogut llegir la imatge. Prova amb un JPG o PNG.'); }
  });
  $('#rf').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = {
      date: $('#fDate').value, title: $('#fTitle').value.trim(), description: $('#fDesc').value.trim(),
      track: $('#fTrack').value.trim(), start: $('#fStart').value.trim(), province: $('#fProv').value,
      level: Number(document.querySelector('input[name=lev]:checked')?.value ?? -1),
      organizerId: users ? $('#fOrg').value : v.organizerId,
      trackData,
    };
    const errs = {};
    if (!d.date) errs.date = 'Indica la data i l’hora.';
    else if ((!r || d.date !== dateVal) && new Date(d.date).getTime() < Date.now()) errs.date = 'La data ha de ser futura.';
    if (d.title.length < 3) errs.title = 'Posa un títol a la sortida (mínim 3 caràcters).';
    if (d.description.length < 10) errs.description = 'Explica com serà la sortida (mínim 10 caràcters).';
    if (!newBlob && !v.imagePath) errs.image = 'Afegeix una imatge de portada.';
    if (!d.track) errs.track = 'Afegeix l’enllaç al track.';
    else if (!/^https:\/\/\S+\.\S+$/i.test(d.track)) errs.track = 'L’enllaç ha de començar per https://';
    if (!d.province) errs.province = 'Tria una província.';
    if (d.level < 0) errs.level = 'Tria el nivell de dificultat.';
    ['date', 'title', 'description', 'image', 'track', 'province', 'level'].forEach((k) => setErr(k, errs[k] || ''));
    const first = Object.keys(errs)[0];
    if (first) { document.querySelector(`[data-f="${first}"]`).scrollIntoView({ block: 'center' }); return; }
    busy($('#fSave'), async () => {
      let uploaded = null;
      try {
        d.imagePath = v.imagePath;
        if (newBlob) { uploaded = await store.uploadImage(newBlob); d.imagePath = uploaded; }
        const savedId = await store.saveRide(d, r?.id, u.id);
        if (uploaded && v.imagePath && v.imagePath !== uploaded) store.removeImage(v.imagePath).catch(() => {});
        toast(r ? 'Canvis desats.' : 'Sortida publicada.');
        location.hash = '#sortida-' + savedId;
      } catch (err) {
        if (uploaded) store.removeImage(uploaded).catch(() => {});
        toast(errText(err));
      }
    });
  });
}
function setErr(k, msg) {
  const f = document.querySelector(`[data-f="${k}"]`); if (!f) return;
  const e = f.querySelector('.err'); e.textContent = msg; e.hidden = !msg; f.classList.toggle('bad', !!msg);
}

/* ---------------- Administració ---------------- */
let adminQuery = '';
async function admin(my) {
  if (!isAdmin()) { $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty">Aquesta secció és només per a l’administració.</div></div>`; return; }
  const [users, rides] = await Promise.all([store.adminUsers(), store.listRides()]);
  if (my !== seq) return;
  const q = adminQuery.toLowerCase();
  const shown = users.filter((x) => !q || x.name.toLowerCase().includes(q) || (x.email || '').toLowerCase().includes(q));
  const upcoming = rides.filter(isUpcoming);
  $('#app').innerHTML = `<div class="wrap">
    <div class="pagehead"><h1>Administració</h1><p>Gestiona les persones de la comunitat i totes les sortides.</p></div>
    <div class="stats"><div><b>${users.length}</b>persones registrades</div><div><b>${upcoming.length}</b>sortides previstes</div><div><b>${upcoming.reduce((n, r) => n + r.count, 0)}</b>inscripcions a sortides previstes</div><div><b>${users.filter((x) => x.blocked).length}</b>comptes bloquejats</div></div>
    <h2 class="section-title">Usuaris</h2>
    <input class="search" id="uq" type="search" placeholder="Cerca per nom o correu" value="${esc(adminQuery)}" aria-label="Cerca usuaris">
    <div class="tablewrap"><table><thead><tr><th>Nom</th><th>Correu</th><th>Rol</th><th>Estat</th><th>Sortides</th><th></th></tr></thead><tbody>
      ${shown.map((x) => `<tr><td><b>${esc(x.name)}</b>${x.id === ME.id ? ' (tu)' : ''}</td><td>${esc(x.email)}</td>
        <td><select data-role="${esc(x.id)}" ${x.id === ME.id ? 'disabled' : ''} aria-label="Rol de ${esc(x.name)}"><option value="user" ${x.role === 'user' ? 'selected' : ''}>Usuari registrat</option><option value="admin" ${x.role === 'admin' ? 'selected' : ''}>Administració</option></select></td>
        <td>${x.blocked ? '<span class="st blocked">Bloquejat</span>' : '<span class="st">Actiu</span>'}</td>
        <td>${x.rides}</td>
        <td>${x.id === ME.id ? '' : `<button class="btn ghost small" data-block="${esc(x.id)}" data-name="${esc(x.name)}" data-blocked="${x.blocked}">${x.blocked ? 'Desbloqueja' : 'Bloqueja'}</button>`}</td></tr>`).join('') || '<tr><td colspan="6">Cap usuari coincideix amb la cerca.</td></tr>'}
    </tbody></table></div>
    <h2 class="section-title">Sortides</h2>
    <div class="tablewrap"><table><thead><tr><th>Data</th><th>Títol</th><th>Organitza</th><th>Inscrits</th><th></th></tr></thead><tbody>
      ${rides.slice().sort((a, b) => ts(b) - ts(a)).map((r) => { const d = new Date(r.date); return `<tr><td>${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}</td><td><a href="#sortida-${esc(r.id)}">${esc(r.title)}</a></td><td>${esc(r.organizerName)}</td><td>${r.count}</td>
        <td style="white-space:nowrap"><a class="btn ghost small" href="#edita-${esc(r.id)}">Edita</a> <button class="btn danger small" data-del="${esc(r.id)}">Esborra</button></td></tr>`; }).join('') || '<tr><td colspan="5">Encara no hi ha sortides.</td></tr>'}
    </tbody></table></div></div>`;
  let qt; $('#uq').addEventListener('input', (e) => { adminQuery = e.target.value; clearTimeout(qt); qt = setTimeout(() => route(true, true), 250); });
  $$('[data-role]').forEach((s) => s.addEventListener('change', async () => {
    try { await store.adminSetUser(s.dataset.role, { role: s.value }); toast('Rol actualitzat.'); } catch (err) { toast(errText(err)); route(true); }
  }));
  $$('[data-block]').forEach((b) => b.addEventListener('click', async () => {
    const blocked = b.dataset.blocked === 'true';
    if (!blocked && !await confirmDlg(`Vols bloquejar ${b.dataset.name}? Podrà consultar sortides, però no apuntar-s’hi, comentar ni proposar-ne.`, 'Bloqueja')) return;
    try { await store.adminSetUser(b.dataset.block, { blocked: !blocked }); toast(blocked ? 'Compte desbloquejat.' : 'Compte bloquejat.'); route(true); } catch (err) { toast(errText(err)); }
  }));
  $$('[data-del]').forEach((b) => b.addEventListener('click', () => deleteRide(rides.find((r) => r.id === b.dataset.del))));
  if (adminQuery) { const i = $('#uq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}

/* ---------------- Diàlegs ---------------- */
const dlg = $('#dlg');
function confirmDlg(text, okLabel) {
  return new Promise((res) => {
    dlg.innerHTML = `<div class="dlg"><h2>Confirma-ho</h2><p></p><div class="row"><button class="btn ghost" id="cNo">Cancel·la</button><button class="btn danger" id="cYes"></button></div></div>`;
    dlg.querySelector('p').textContent = text; $('#cYes').textContent = okLabel;
    let done = false; const fin = (v) => { if (done) return; done = true; if (dlg.open) dlg.close(); res(v); };
    $('#cNo').onclick = () => fin(false); $('#cYes').onclick = () => fin(true); dlg.onclose = () => fin(false);
    dlg.showModal();
  });
}
function field(id, label, type, extra = '') {
  return `<div class="field"><label for="${id}">${label}</label><input type="${type}" id="${id}" ${extra}></div>`;
}
function openLogin(tab = 'in') {
  dlg.onclose = null;
  if (DEMO) {
    dlg.innerHTML = `<div class="dlg"><h2>Entra</h2><p>En mode demostració, tria un compte de prova o crea’n un. Amb Supabase connectat, aquí hi haurà correu i contrasenya.</p>
      <div class="accounts">${store.demoAccounts().map((x) => `<button data-u="${esc(x.id)}"><b>${esc(x.name)}</b><span>${x.blocked ? 'Compte bloquejat' : roleLabel(x.role)}</span></button>`).join('')}</div>
      <div class="sep">o crea un compte nou</div>
      <form id="regF" novalidate>${field('rName', 'Nom i cognoms', 'text', 'maxlength="60" autocomplete="name"')}${field('rMail', 'Correu electrònic', 'email', 'autocomplete="email"')}
      <p class="err" id="lErr" hidden></p><div class="row"><button type="button" class="btn ghost" id="lClose">Cancel·la</button><button class="btn" type="submit">Crea el compte</button></div></form></div>`;
    dlg.showModal();
    $$('[data-u]', dlg).forEach((b) => b.addEventListener('click', async () => { await store.demoSignIn(b.dataset.u); dlg.close(); }));
    $('#regF').addEventListener('submit', async (e) => {
      e.preventDefault(); const n = $('#rName').value.trim(), m = $('#rMail').value.trim();
      if (n.length < 2 || !/^\S+@\S+\.\S+$/.test(m)) return showLErr('Escriu el teu nom i un correu vàlid.');
      try { await store.signUp(n, m, ''); dlg.close(); } catch (err) { showLErr(errText(err)); }
    });
    $('#lClose').addEventListener('click', () => dlg.close());
    return;
  }
  const google = CFG.GOOGLE_LOGIN ? `<button class="btn ghost block" id="gBtn" type="button">Continua amb Google</button><div class="sep">o amb el correu</div>` : '';
  const views = {
    in: `<form id="authF" novalidate>${field('aMail', 'Correu electrònic', 'email', 'autocomplete="email" required')}${field('aPass', 'Contrasenya', 'password', 'autocomplete="current-password" required')}
      <p class="err" id="lErr" hidden></p><div class="row" style="justify-content:space-between;align-items:center"><button type="button" class="textlink" id="forgot">He oblidat la contrasenya</button><button class="btn" type="submit">Entra</button></div></form>`,
    up: `<form id="authF" novalidate>${field('aName', 'Nom i cognoms', 'text', 'maxlength="60" autocomplete="name" required')}${field('aMail', 'Correu electrònic', 'email', 'autocomplete="email" required')}${field('aPass', 'Contrasenya', 'password', 'autocomplete="new-password" minlength="8" required')}
      <p class="hint" style="margin-top:-8px">Mínim 8 caràcters. El teu nom serà visible a les sortides on t’apuntis.</p><p class="err" id="lErr" hidden></p><div class="row"><button class="btn" type="submit">Crea el compte</button></div></form>`,
    reset: `<form id="authF" novalidate><p class="muted" style="margin-top:0">T’enviarem un enllaç per triar una contrasenya nova.</p>${field('aMail', 'Correu electrònic', 'email', 'autocomplete="email" required')}
      <p class="err" id="lErr" hidden></p><div class="row"><button type="button" class="btn ghost" id="toIn">Torna</button><button class="btn" type="submit">Envia l’enllaç</button></div></form>`,
  };
  dlg.innerHTML = `<div class="dlg"><h2>${tab === 'up' ? 'Crea el teu compte' : tab === 'reset' ? 'Recupera l’accés' : 'Entra'}</h2>
    ${tab !== 'reset' ? `<div class="tabs" role="tablist"><button role="tab" data-tab="in" aria-selected="${tab === 'in'}">Entra</button><button role="tab" data-tab="up" aria-selected="${tab === 'up'}">Crea un compte</button></div>${google}` : ''}
    ${views[tab]}</div>`;
  if (!dlg.open) dlg.showModal();
  $$('[data-tab]', dlg).forEach((b) => b.addEventListener('click', () => openLogin(b.dataset.tab)));
  $('#forgot')?.addEventListener('click', () => openLogin('reset'));
  $('#toIn')?.addEventListener('click', () => openLogin('in'));
  $('#gBtn')?.addEventListener('click', async () => { try { await store.signInGoogle(); } catch (err) { showLErr(errText(err)); } });
  $('#authF').addEventListener('submit', (e) => {
    e.preventDefault();
    const mail = $('#aMail').value.trim(), pass = $('#aPass')?.value || '', name = $('#aName')?.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(mail)) return showLErr('Escriu un correu electrònic vàlid.');
    if (tab === 'up' && (!name || name.length < 2)) return showLErr('Escriu el teu nom i cognoms.');
    if (tab === 'up' && pass.length < 8) return showLErr('La contrasenya ha de tenir almenys 8 caràcters.');
    if (tab === 'in' && !pass) return showLErr('Escriu la contrasenya.');
    busy(e.submitter, async () => {
      try {
        if (tab === 'in') { await store.signIn(mail, pass); dlg.close(); }
        else if (tab === 'up') {
          const res = await store.signUp(name, mail, pass);
          if (res.needsConfirmation) dlg.querySelector('.dlg').innerHTML = `<h2>Revisa el correu</h2><p>T’hem enviat un enllaç a <b>${esc(mail)}</b>. Obre’l per confirmar el compte i ja podràs entrar.</p><div class="row"><button class="btn" id="okC">D’acord</button></div>`;
          else dlg.close();
          $('#okC')?.addEventListener('click', () => dlg.close());
        } else {
          await store.resetPassword(mail);
          dlg.querySelector('.dlg').innerHTML = `<h2>Revisa el correu</h2><p>Si hi ha un compte amb <b>${esc(mail)}</b>, hi rebràs un enllaç per canviar la contrasenya.</p><div class="row"><button class="btn" id="okC">D’acord</button></div>`;
          $('#okC').addEventListener('click', () => dlg.close());
        }
      } catch (err) { showLErr(errText(err)); }
    });
  });
}
function showLErr(m) { const e = $('#lErr'); if (e) { e.textContent = m; e.hidden = false; } }
function openNewPassword() {
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg"><h2>Contrasenya nova</h2><p>Tria una contrasenya nova per al teu compte.</p>
    <form id="npF" novalidate>${field('np', 'Contrasenya nova', 'password', 'autocomplete="new-password" minlength="8"')}<p class="err" id="lErr" hidden></p>
    <div class="row"><button class="btn" type="submit">Desa la contrasenya</button></div></form></div>`;
  if (!dlg.open) dlg.showModal();
  $('#npF').addEventListener('submit', (e) => {
    e.preventDefault(); const p = $('#np').value;
    if (p.length < 8) return showLErr('Ha de tenir almenys 8 caràcters.');
    busy(e.submitter, async () => { try { await store.setPassword(p); dlg.close(); toast('Contrasenya desada.'); } catch (err) { showLErr(errText(err)); } });
  });
}

/* ---------------- Encaminament ---------------- */
let seq = 0;
async function route(keepScroll = false, quiet = false) {
  const my = ++seq;
  const h = location.hash.slice(1) || 'inici';
  renderHeader();
  if (!quiet && !keepScroll) $('#app').innerHTML = '<div class="loading">Carregant…</div>';
  const y = window.scrollY;
  try {
    let m;
    if ((m = h.match(/^sortida-([A-Za-z0-9-]+)$/))) await detail(m[1], my);
    else if (h === 'proposa') await form(null, my);
    else if ((m = h.match(/^edita-([A-Za-z0-9-]+)$/))) await form(m[1], my);
    else if (h === 'administracio') await admin(my);
    else await home(my);
  } catch (err) {
    if (my !== seq) return;
    $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty"><p>${esc(errText(err))}</p><button class="btn" id="retry">Torna-ho a provar</button></div></div>`;
    $('#retry').addEventListener('click', () => route());
  }
  if (my === seq) window.scrollTo(0, keepScroll ? y : 0);
}

async function init() {
  const logo = $('#logo');
  if (CFG.LOGO_URL) { logo.onerror = () => { logo.hidden = true; $('#brand').classList.add('nologo'); }; logo.src = CFG.LOGO_URL; }
  else { logo.hidden = true; $('#brand').classList.add('nologo'); }
  $('#social').innerHTML = (CFG.COMMUNITY_LINKS || []).filter(([, u]) => safeUrl(u)).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('');
  $('#menuBtn').addEventListener('click', () => { const o = $('#bar').classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', String(o)); });
  store.onAuth(async (ev) => {
    if (ev === 'INITIAL_SESSION' || ev === 'TOKEN_REFRESHED') return;
    if (ev === 'PASSWORD_RECOVERY') openNewPassword();
    try { ME = await store.me(); } catch (e) { ME = null; }
    if (ev === 'SIGNED_IN' && ME) toast(`Hola, ${ME.name}!`);
    route(true);
  });
  try { ME = await store.me(); } catch (e) { ME = null; }
  if (/[?&](code|error)=/.test(location.search)) setTimeout(() => history.replaceState(null, '', location.pathname + location.hash), 1500);
  window.addEventListener('hashchange', () => route());
  route();
}
init();
})();
