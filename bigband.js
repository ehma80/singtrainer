/* Musiktrainer: „Unsere Bigband-Songs“ im Bereich Blasinstrument (Martin 6.12.)
   Lehrkräfte laden in der Lehrerverwaltung je Song hoch: Noten (PDF oder Fotos, eine Datei je Stimme), eine Aufnahme und ein Leadsheet mit Akkorden.
   Sehen dürfen es nur angemeldete Schüler der Gruppe „Bigband“ (Benutzerverwaltung) und Lehrkräfte – ohne Klassen-Code, ohne gemeinsames Passwort.
   Ablage verschlüsselt über sync.php (Code „schul_bigband“, siehe schule.js).
   - Noten: die Stimme, die zum eigenen Instrument passt, steht oben („Deine Stimme“). PDFs werden im Browser als Bilder gezeigt (MuPDF).
   - Leadsheet: Akkorde automatisch in der Stimmung des eigenen Instruments (B, Es, C), umschaltbar auf klingend.
   - Aufnahme: zum Mitspielen, Tempo 50–100 % ohne Tonhöhenänderung, Abschnitt wiederholen. */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], esc = MT.esc;
const SCH = () => window.SCHUL || null, KT = () => (window.KONTO && window.KONTO.aktiv() ? window.KONTO : null);
const teacherOk = () => { try { return sessionStorage.getItem('mtLehrkraftOffen') === '1'; } catch (e) { return false; } };
const fmt = s => { s = Math.max(0, s || 0); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');

/* ---------- Instrumente ---------- */
// trans: so viele Halbtöne höher als klingend wird notiert (wie im übrigen Bläser-Bereich)
const INSTS = { trp: ['Trompete', 'in B', 2], kla: ['Klarinette', 'in B', 2], thr: ['Tenorhorn', 'in B', 2], sax: ['Altsaxophon', 'in Es', 9], flt: ['Querflöte', 'in C', 0] };
const myInst = () => { const P = MT.P && MT.P(); return P && INSTS[P.inst] ? P.inst : null; };
// Welche Stimme passt zu welchem Instrument? (Dateiname wie „Trompete 1“, „Alto Sax 2“, „Clarinet in Bb“)
const PART_RE = {
  trp: /tromp|trump|\btpt?\b|\btr\b|fl(ue|ü)gelh|flgh/,
  kla: /klarin|clarin|\bcl(ar)?\b|\bkl\b/,
  thr: /tenorh|tenor ?horn|barit(o|h)n(?!.*sax)|euphon/,
  sax: /alt.?sax|alto|altsax|\bas\b|e(s|b) ?sax/,
  flt: /fl(oe|ö|o|u)te|flute|\bfl\b|piccolo/
};
function partInst(name) {
  const n = norm(name);
  if (/sax/.test(n) && !/alt|alto|\bas\b/.test(n)) return null;   // Tenor-/Baritonsax gehören nicht zur Bläserklasse
  for (const k of Object.keys(PART_RE)) if (PART_RE[k].test(n)) return k;
  return null;
}

/* ---------- Ansichten anlegen ---------- */
const CSS = `
.bb-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.bb-chip{font-size:13px;font-weight:700;border-radius:999px;padding:2px 10px;background:var(--line)}
.bb-part{display:flex;justify-content:space-between;align-items:center;gap:8px;border:2px solid var(--line);border-radius:14px;padding:10px 12px;margin:0 0 8px;background:var(--card)}
.bb-part.mine{border-color:#b45309;box-shadow:0 0 0 3px color-mix(in srgb,#b45309 20%,transparent)}
.bb-pages img{display:block;width:100%;max-width:1000px;margin:0 auto 10px;background:#fff;border-radius:6px;box-shadow:0 1px 6px rgba(0,0,0,.15)}
.bb-player{display:grid;gap:8px}.bb-player audio{width:100%}.bb-up{display:grid;gap:6px;margin:8px 0}.bb-up input[type=text]{width:100%}
`;
function setup() {
  if ($('#v-bigband')) return;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const home = $('#v-home');
  ['bigband', 'bigbandlk'].forEach(v => { const s = document.createElement('section'); s.id = 'v-' + v; s.className = 'view'; s.hidden = true; home.parentNode.insertBefore(s, home.nextSibling); });
}

/* ---------- Abspielen ---------- */
const PL = { url: '', song: null, rate: 1, a: null, b: null, urls: [] };
function audioEl() { return $('#bbAudio'); }
function stopAll() { const a = audioEl(); if (a && !a.paused) a.pause(); }
function freeUrls() { PL.urls.forEach(u => URL.revokeObjectURL(u)); PL.urls = []; }
const objUrl = blob => { const u = URL.createObjectURL(blob); PL.urls.push(u); return u; };

/* ---------- Schüler: Liste und Song ---------- */
const S = { song: null, part: null, lsShift: null, pages: null, busy: '' };
function allowed() { const K = KT(); if (teacherOk()) return true; return !!(K && K.sichtbar('bigband')); }
async function render() {
  setup(); const v = $('#v-bigband'), sc = SCH();
  const head = (back, t) => `<button class="btn small ghost back" id="bbBack">${back}</button><h1>${t}</h1>`;
  if (!allowed()) {
    const K = KT();
    v.innerHTML = head('← Menü', '🎺 Unsere Bigband-Songs') + (K ? '<p class="lead">Nur mit Anmeldung. Deinen Zugang bekommst du von deiner Lehrkraft – sie schaltet dafür die Gruppe <b>Bigband</b> frei.</p>' + K.loginHTML()
      : '<p class="lead">„Unsere Bigband-Songs“ gibt es nur mit persönlicher Anmeldung. Deine Lehrkraft richtet die Zugänge ein.</p>');
    $('#bbBack').onclick = () => MT.show('home');
    if (K) K.bindLogin(v, () => { homeInfo(); render(); });
    return;
  }
  if (!sc || !sc.on()) { v.innerHTML = head('← Menü', '🎺 Unsere Bigband-Songs') + '<p class="lead">Dafür braucht die App einen Webspace (Einstellung „syncAdresse“).</p>'; $('#bbBack').onclick = () => MT.show('home'); return; }
  if (!sc.bigOpen() && window.KONTO && window.KONTO.adminKey && window.KONTO.adminKey()) await sc.bigEnsure().catch(() => {});
  if (!sc.bigOpen()) {
    v.innerHTML = head('← Menü', '🎺 Unsere Bigband-Songs') + `<div class="panel"><p class="lead" style="margin:0">${teacherOk() ? 'Bitte mit deinem <b>Lehrkräfte-Zugang</b> anmelden (Lehrerverwaltung → Verwaltung → Benutzerverwaltung).' : 'Dein Zugang hat noch keinen Schlüssel für die Bigband. Bitte deine Lehrkraft, bei deinem Zugang unter <b>✏️ Gruppen</b> einmal „Bigband“ zu speichern. Dann ab- und wieder anmelden.'}</p></div>`;
    $('#bbBack').onclick = () => MT.show('home'); return;
  }
  if (!S.song) v.innerHTML = head('← Menü', '🎺 Unsere Bigband-Songs') + '<p class="meta">Lade …</p>', $('#bbBack').onclick = () => MT.show('home');
  await sc.load('bigband').catch(() => {});
  if (MT.view() !== 'bigband') return;
  const d = sc.bigband(), songs = d.songs.slice().sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
  const song = S.song && songs.find(x => x.id === S.song);
  if (S.song && !song) S.song = null;
  if (!song) return renderList(v, songs, sc.R.bigband.state);
  renderSong(v, song);
}
function chipsOf(s) {
  const c = [];
  if ((s.noten || []).length) c.push('🎼 ' + s.noten.length + (s.noten.length === 1 ? ' Stimme' : ' Stimmen'));
  if (s.audio) c.push('🎧 Aufnahme');
  if (s.ls) c.push('🎸 Leadsheet');
  return c;
}
function renderList(v, songs, state) {
  const inst = myInst();
  v.innerHTML = `<button class="btn small ghost back" id="bbBack">← Menü</button><h1>🎺 Unsere Bigband-Songs</h1>
    <p class="lead">Die Stücke eurer Bigband: Noten für deine Stimme, die Aufnahme zum Mitspielen (auch langsamer) und das Leadsheet mit Akkorden${inst ? ' – automatisch für <b>' + esc(INSTS[inst][0] + ' ' + INSTS[inst][1]) + '</b>' : ''}.</p>
    <div class="plist">${songs.map(s => `<div class="cust"><div><b>${esc(s.titel)}</b><div class="bb-chips">${chipsOf(s).map(c => `<span class="bb-chip">${esc(c)}</span>`).join('')}</div></div><div class="row"><button class="btn small primary" data-bbopen="${esc(s.id)}">Öffnen</button></div></div>`).join('')
      || `<p class="lead" style="margin:0">${state === 'ok' ? 'Noch kein Song. Deine Lehrkraft stellt die Stücke hier bereit.' : 'Die Songs lassen sich gerade nicht laden. Bitte Internet prüfen.'}</p>`}</div>`;
  $('#bbBack').onclick = () => MT.show('home');
  $$('[data-bbopen]').forEach(b => b.onclick = () => { S.song = b.dataset.bbopen; S.part = null; S.pages = null; S.lsShift = null; freeUrls(); render(); window.scrollTo(0, 0); });
}
function lsShift() { if (S.lsShift != null) return S.lsShift; const i = myInst(); return i ? INSTS[i][2] : 0; }
function lsHTML(s) {
  const A = window.AKKORDE; if (!A || !s.ls) return '';
  const sh = lsShift(), de = A.guessDe(s.ls), k = A.keyOf(s.ls, de);
  const keyName = k ? A.noteName(k.pc + sh, null, de) + (k.minor ? '-Moll' : '-Dur') : '';
  const opts = [[0, 'Klingend (C) – Klavier, Gitarre, Querflöte']].concat([[2, 'B-Instrumente – Trompete, Klarinette, Tenorhorn'], [9, 'Es-Instrumente – Altsaxophon']]);
  const sel = opts.some(o => o[0] === sh) ? sh : 'x';
  return `<div class="panel"><h2>🎸 Leadsheet</h2>
    <div class="ak-tools"><select id="bbLsInst" aria-label="Stimmung">${opts.map(([n, t]) => `<option value="${n}"${sel === n ? ' selected' : ''}>${esc(t)}</option>`).join('')}${sel === 'x' ? '<option value="x" selected>eigene Tonart</option>' : ''}</select>
      <button class="btn small" id="bbLsDn" aria-label="Halbton tiefer">−½</button><button class="btn small" id="bbLsUp" aria-label="Halbton höher">+½</button>${k ? `<span class="meta">Tonart: <b>${esc(keyName)}</b></span>` : ''}</div>
    <p class="meta" style="margin:4px 0 8px">${myInst() ? 'Die Akkorde stehen automatisch in der Stimmung deines Instruments – so, wie du sie greifst. „Klingend“ zeigt sie wie fürs Klavier.' : 'Wähle die Stimmung deines Instruments.'}</p>
    <div class="ak-view" style="--akf:18px">${A.render(s.ls, { de, shift: sh })}</div></div>`;
}
function renderSong(v, s) {
  const inst = myInst(), noten = (s.noten || []).slice();
  const mine = inst ? noten.filter(n => partInst(n.name) === inst) : [];
  const rest = noten.filter(n => !mine.includes(n));
  const partRow = (n, isMine) => `<div class="bb-part${isMine ? ' mine' : ''}"><div><b>${isMine ? '⭐ ' : ''}${esc(n.name || 'Noten')}</b>${isMine ? '<div class="meta">Deine Stimme</div>' : ''}</div><button class="btn small${isMine ? ' primary' : ''}" data-bbpart="${esc(n.id)}" type="button">${S.part === n.id ? 'Schließen' : 'Ansehen'}</button></div>${S.part === n.id ? `<div class="bb-pages" id="bbPages">${S.busy ? `<p class="meta">${esc(S.busy)}</p>` : (S.pages || []).map((u, i) => `<img src="${u}" alt="Seite ${i + 1}">`).join('')}</div>` : ''}`;
  let h = `<button class="btn small ghost back" id="bbBack">← Alle Bigband-Songs</button><h1>${esc(s.titel)}</h1>`;
  if (s.audio) h += `<div class="panel bb-player"><h2 style="margin:0">🎧 Aufnahme</h2><audio id="bbAudio" controls preload="none"></audio>
    <div class="row" style="align-items:center;gap:8px"><label class="meta" style="display:flex;gap:6px;align-items:center">Tempo <select id="bbRate">${[50, 60, 70, 75, 80, 85, 90, 100].map(n => `<option value="${n / 100}"${Math.abs(PL.rate - n / 100) < 0.001 ? ' selected' : ''}>${n} %</option>`).join('')}</select></label>
      <button class="btn small ghost" id="bbA" type="button">${PL.a != null ? 'A ' + fmt(PL.a) : 'A setzen'}</button><button class="btn small ghost" id="bbB" type="button">${PL.b != null ? 'B ' + fmt(PL.b) : 'B setzen'}</button>${PL.a != null ? '<button class="btn small ghost" id="bbAB" type="button">✕ Wiederholen aus</button>' : ''}</div>
    <p class="meta" style="margin:0">Langsamer üben: Tempo wählen – die Tonhöhe bleibt gleich. Mit A und B wiederholst du eine schwierige Stelle.</p><p class="meta" id="bbAudMsg" style="margin:0" hidden></p></div>`;
  if (noten.length) h += `<div class="panel"><h2>🎼 Noten</h2>${!inst && MT.area() === 'blas' ? '<p class="meta" style="margin:0 0 8px">Tipp: Wähle unter „Instrument wechseln“ dein Instrument – dann steht deine Stimme oben.</p>' : ''}${mine.map(n => partRow(n, true)).join('')}${rest.length && mine.length ? '<p class="meta" style="margin:6px 0">Alle anderen Stimmen:</p>' : ''}${rest.map(n => partRow(n, false)).join('')}
    <p class="meta" style="margin:6px 0 0">Die Noten sind schon für jedes Instrument geschrieben (Trompete, Klarinette und Tenorhorn in B, Altsaxophon in Es). Mit zwei Fingern kannst du vergrößern.</p></div>`;
  h += lsHTML(s);
  if (!s.audio && !noten.length && !s.ls) h += '<p class="lead">Zu diesem Song gibt es noch nichts.</p>';
  v.innerHTML = h;
  $('#bbBack').onclick = () => { stopAll(); S.song = null; S.part = null; S.pages = null; freeUrls(); PL.a = PL.b = null; render(); window.scrollTo(0, 0); };
  bindPlayer(s);
  $$('[data-bbpart]').forEach(b => b.onclick = () => openPart(s, b.dataset.bbpart));
  const ls = $('#bbLsInst');
  if (ls) ls.onchange = () => { if (ls.value !== 'x') { S.lsShift = +ls.value; renderSong(v, s); } };
  const dn = $('#bbLsDn'), up = $('#bbLsUp');
  if (dn) dn.onclick = () => { S.lsShift = (lsShift() + 11) % 12; renderSong(v, s); };
  if (up) up.onclick = () => { S.lsShift = (lsShift() + 1) % 12; renderSong(v, s); };
}
function bindPlayer(s) {
  const a = audioEl(); if (!a || !s.audio) return;
  const msg = t => { const m = $('#bbAudMsg'); if (m) { m.hidden = !t; m.textContent = t || ''; } };
  const apply = () => { a.playbackRate = PL.rate; a.defaultPlaybackRate = PL.rate; try { a.preservesPitch = true; a.webkitPreservesPitch = true; } catch (e) {} };
  const load = async () => {
    if (PL.song === s.audio.id && PL.url) { if (a.src !== PL.url) a.src = PL.url; return true; }
    msg('Aufnahme wird geladen …');
    try { const blob = await SCH().getAudio('bigband', s.audio.id, s.audio.typ); if (PL.url) URL.revokeObjectURL(PL.url); PL.url = URL.createObjectURL(blob); PL.song = s.audio.id; a.src = PL.url; msg(''); return true; }
    catch (e) { msg(e.message || 'Die Aufnahme lässt sich gerade nicht laden.'); return false; }
  };
  load().then(apply);
  apply();
  a.addEventListener('play', apply);
  a.addEventListener('timeupdate', () => { if (PL.a != null && PL.b != null && a.currentTime >= PL.b) a.currentTime = PL.a; });
  $('#bbRate').onchange = e => { PL.rate = +e.target.value; apply(); };
  $('#bbA').onclick = () => { PL.a = a.currentTime || 0; if (PL.b != null && PL.b <= PL.a) PL.b = null; renderKeep(s); };
  $('#bbB').onclick = () => { if (PL.a == null) PL.a = 0; const t = a.currentTime || 0; if (t > PL.a + 0.5) { PL.b = t; a.currentTime = PL.a; } renderKeep(s); };
  const x = $('#bbAB'); if (x) x.onclick = () => { PL.a = PL.b = null; renderKeep(s); };
}
// neu zeichnen, ohne die laufende Aufnahme abzubrechen
function renderKeep(s) {
  const a = audioEl(), t = a ? a.currentTime : 0, playing = a && !a.paused;
  renderSong($('#v-bigband'), s);
  const b = audioEl(); if (!b) return;
  if (s.audio && PL.url && PL.song === s.audio.id) { b.addEventListener('loadedmetadata', () => { b.currentTime = t; if (playing) b.play().catch(() => {}); }, { once: true }); }
}
async function openPart(s, id) {
  if (S.part === id) { S.part = null; S.pages = null; freeUrls(); return renderSong($('#v-bigband'), s); }
  const n = (s.noten || []).find(x => x.id === id); if (!n) return;
  S.part = id; S.pages = null; freeUrls(); S.busy = 'Noten werden geladen …'; renderKeep(s);
  try {
    const blob = await SCH().getAudio('bigband', n.id, n.typ);
    if (/pdf/.test(n.typ) || /\.pdf$/i.test(n.name)) {
      S.busy = 'Seiten werden vorbereitet …'; renderKeep(s);
      S.pages = await pdfPages(blob);
    } else S.pages = [objUrl(blob)];
    S.busy = '';
  } catch (e) { S.busy = e.message || 'Die Noten lassen sich gerade nicht öffnen.'; }
  if (S.part === id && MT.view() === 'bigband') { renderKeep(s); const el = $('#bbPages'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
}
let MU = null;
async function pdfPages(blob) {
  if (!MU) MU = await import(new URL('lib/mupdf/mupdf.js', location.href).href);
  const doc = MU.Document.openDocument(new Uint8Array(await blob.arrayBuffer()), 'application/pdf'), out = [], N = Math.min(doc.countPages(), 30);
  for (let i = 0; i < N; i++) {
    const page = doc.loadPage(i), pix = page.toPixmap(MU.Matrix.scale(2, 2), MU.ColorSpace.DeviceRGB, false);
    out.push(objUrl(new Blob([pix.asPNG()], { type: 'image/png' })));
    try { pix.destroy(); page.destroy(); } catch (e) {}
    await new Promise(r => setTimeout(r, 0));
  }
  try { doc.destroy(); } catch (e) {}
  return out;
}

/* ---------- Lehrkraft: hochladen und verwalten ---------- */
const T = { titel: '', open: null, files: null, busy: '', err: '', ls: null };
const fileTitle = n => String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
function partName(file, titel) {
  let n = fileTitle(file.name);
  const t = norm(titel).replace(/[^a-z0-9]/g, '');
  if (t.length > 2) { const i = norm(n).replace(/[^a-z0-9 ]/g, ' '); if (i.replace(/ /g, '').startsWith(t)) n = n.slice(Math.min(n.length, titel.length)).replace(/^[\s\-–_:.,]+/, ''); }
  return (n || fileTitle(file.name)).slice(0, 60);
}
async function renderTeacher() {
  setup(); const v = $('#v-bigbandlk'), sc = SCH(), K = window.KONTO;
  const top = '<button class="btn small ghost back" id="bltBack">← Lehrkräfte-Bereich</button><h1>🎺 Unsere Bigband-Songs</h1>';
  const back = () => { stopAll(); MT.show('lkt'); };
  if (!teacherOk()) { v.innerHTML = top + '<p class="lead">Bitte zuerst den Lehrkräfte-Bereich öffnen.</p>'; $('#bltBack').onclick = back; return; }
  if (!sc || !sc.on()) { v.innerHTML = top + '<p class="lead">Dafür braucht die App einen Webspace (Einstellung „syncAdresse“ in einstellungen.js).</p>'; $('#bltBack').onclick = back; return; }
  const demo = K && K.demo && K.demo();
  if (!demo && !(K && K.adminKey && K.adminKey())) {
    v.innerHTML = top + `<div class="panel" style="border-color:#e9a514"><p class="lead" style="margin:0 0 10px">„Unsere Bigband-Songs“ sehen nur angemeldete Schüler der Gruppe <b>Bigband</b>. Deshalb geht das Hochladen nur mit deinem <b>Lehrkräfte-Zugang</b>.${K && K.aktiv() ? '' : ' Falls es noch keine Zugänge gibt: Verwaltung → Benutzerverwaltung → Einrichten.'}</p></div>` + (K && K.aktiv() ? K.loginHTML('🔑 Als Lehrkraft anmelden', 'Mit deinem Lehrkräfte-Zugang.') : '<button class="btn primary" id="bltAdm" type="button">⚙️ Zur Benutzerverwaltung</button>');
    $('#bltBack').onclick = back;
    if (K && K.aktiv()) K.bindLogin(v, () => renderTeacher());
    const ad = $('#bltAdm'); if (ad) ad.onclick = () => { if (window.LK && window.LK.openUsers) window.LK.openUsers(); else MT.show('lkt'); };
    return;
  }
  if (!demo) { try { await sc.bigEnsure(); } catch (e) { v.innerHTML = top + `<p class="ferr">${esc(e.message)}</p>`; $('#bltBack').onclick = back; return; } }
  await sc.load('bigband', true).catch(() => {});
  if (MT.view() !== 'bigbandlk') return;
  if (T.ls) return renderLsEditor(v);
  const d = sc.bigband(), songs = d.songs.slice().sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
  let h = top + `<p class="lead">Lade je Song die Noten (PDF oder Fotos, eine Datei je Stimme), eine Aufnahme und ein Leadsheet hoch. Angemeldete Schüler der Gruppe <b>Bigband</b> sehen alles automatisch im Bereich <b>Blasinstrument → Unsere Bigband-Songs</b> – ohne Klassen-Code. Die Gruppe vergibst du in der Benutzerverwaltung (auch nachträglich mit „✏️ Gruppen“).</p>`;
  h += `<div class="panel" style="border-color:#b45309"><h2>➕ Neuer Song</h2><form class="row" id="bltNew" style="align-items:center"><input type="text" id="bltNewT" maxlength="60" placeholder="Titel, z. B. In the Mood" style="flex:1;min-width:200px;max-width:340px"><button class="btn primary" type="submit" style="background:#b45309;border-color:#b45309">Anlegen</button></form>
    <p class="meta" style="margin:6px 0 0">Oder gleich Dateien wählen – der Titel kommt dann aus dem Dateinamen:</p><div class="row" style="margin-top:6px"><label class="btn small" for="bltQuick" tabindex="0">📂 Noten, Audio oder Leadsheet wählen</label><input type="file" id="bltQuick" multiple accept=".pdf,application/pdf,image/*,audio/*,.mp3,.m4a,.wav,.aac" hidden></div></div>`;
  if (T.busy) h += `<div class="panel"><b id="bltBusy">${esc(T.busy)}</b></div>`;
  if (T.err) h += `<p class="ferr">${esc(T.err)}</p>`;
  h += songs.map(s => songPanel(s)).join('') || '<p class="lead">Noch kein Bigband-Song.</p>';
  h += '<details class="help" style="margin-top:8px"><summary>Urheberrecht – was darf ich?</summary><p class="meta">Gekaufte Noten und Aufnahmen dürfen für den eigenen Unterricht nur der eigenen Gruppe zugänglich gemacht werden (§ 60a UrhG, Noten nur in engen Grenzen). Hier sehen sie nur angemeldete Schüler der Gruppe Bigband. Unproblematisch sind eigene Arrangements, eigene Aufnahmen und freie Noten. Keine Rechtsberatung.</p></details>';
  v.innerHTML = h;
  bindTeacher(v, songs);
}
function songPanel(s) {
  const open = T.open === s.id, noten = s.noten || [];
  const f = T.files && T.files.sid === s.id ? T.files : null;
  return `<div class="panel" style="border-color:${open ? '#b45309' : 'var(--line)'}"><div class="row" style="justify-content:space-between;align-items:center"><div><b style="font-size:18px">🎺 ${esc(s.titel)}</b><div class="bb-chips">${chipsOf(s).map(c => `<span class="bb-chip">${esc(c)}</span>`).join('') || '<span class="meta">noch leer</span>'}</div></div><button class="btn small${open ? '' : ' primary'}" data-bltopen="${esc(s.id)}" type="button">${open ? 'Zuklappen' : 'Bearbeiten'}</button></div>
  ${!open ? '' : `
    <h3 style="margin:14px 0 6px">🎼 Noten (eine Datei je Stimme)</h3>
    ${noten.map(n => `<div class="bb-part"><span>${esc(n.name)} <small class="meta">${n.mb} MB${partInst(n.name) ? ' · ' + esc(INSTS[partInst(n.name)][0]) : ''}</small></span><button class="btn small ghost" data-bltdeln="${esc(s.id)}|${esc(n.id)}" type="button">🗑️ Löschen</button></div>`).join('') || '<p class="meta" style="margin:0 0 6px">Noch keine Noten.</p>'}
    ${f ? `<div class="bb-up"><p class="meta" style="margin:0">Name der Stimme prüfen – heißt sie wie das Instrument (z. B. „Trompete 1“, „Altsax 2“, „Klarinette“), sehen die Schüler sie als „Deine Stimme“.</p>${f.list.map((x, i) => `<label class="row" style="align-items:center;gap:6px"><span class="meta" style="min-width:0;flex:1 1 120px;overflow:hidden;text-overflow:ellipsis">${esc(x.file.name)}</span><input type="text" data-bltfn="${i}" maxlength="60" value="${esc(x.name)}" style="flex:2 1 180px"></label>`).join('')}<div class="row"><button class="btn primary" id="bltFUp" type="button" style="background:#b45309;border-color:#b45309">⬆️ Hochladen</button><button class="btn ghost" id="bltFX" type="button">Abbrechen</button></div></div>`
      : `<div class="row"><label class="btn small" for="bltN_${esc(s.id)}" tabindex="0">+ Noten hinzufügen (PDF oder Foto)</label><input type="file" id="bltN_${esc(s.id)}" data-bltnoten="${esc(s.id)}" multiple accept=".pdf,application/pdf,image/*" hidden></div>`}
    <h3 style="margin:14px 0 6px">🎧 Aufnahme</h3>
    ${s.audio ? `<div class="bb-part"><span>${esc(s.audio.name || 'Aufnahme')} <small class="meta">${s.audio.mb} MB</small></span><button class="btn small ghost" data-bltdela="${esc(s.id)}" type="button">🗑️ Löschen</button></div>` : ''}
    <div class="row"><label class="btn small" for="bltA_${esc(s.id)}" tabindex="0">${s.audio ? '🔁 Andere Aufnahme hochladen' : '+ Aufnahme hinzufügen (MP3, M4A, WAV)'}</label><input type="file" id="bltA_${esc(s.id)}" data-bltaudio="${esc(s.id)}" accept="audio/*,.mp3,.m4a,.wav,.aac" hidden></div>
    <h3 style="margin:14px 0 6px">🎸 Leadsheet mit Akkorden</h3>
    ${s.ls ? `<div class="bb-part"><span>Leadsheet <small class="meta">${s.ls.split('\n').length} Zeilen</small></span><div class="row"><button class="btn small ghost" data-bltls="${esc(s.id)}" type="button">✏️ Bearbeiten</button><button class="btn small ghost" data-bltdell="${esc(s.id)}" type="button">🗑️ Löschen</button></div></div>` : `<div class="row"><button class="btn small" data-bltls="${esc(s.id)}" type="button">+ Leadsheet hinzufügen</button></div>`}
    <p class="meta" style="margin:6px 0 0">Die Schüler sehen die Akkorde automatisch in der Stimmung ihres Instruments (B, Es oder C).</p>
    <div class="row" style="margin-top:14px;gap:6px"><button class="btn small ghost" data-bltren="${esc(s.id)}" type="button">✏️ Titel ändern</button><button class="btn small ghost" data-bltpre="${esc(s.id)}" type="button">👀 Wie Schüler ansehen</button><button class="btn small ghost" data-bltdel="${esc(s.id)}" type="button">🗑️ Ganzen Song löschen</button></div>`}
  </div>`;
}
function bindTeacher(v, songs) {
  const sc = SCH(), rr = () => renderTeacher();
  const say = t => { T.busy = t; const b = $('#bltBusy'); if (b) b.textContent = t; else rr(); };
  const run = async (label, fn) => { T.err = ''; say(label); try { await fn(); T.busy = ''; } catch (e) { T.busy = ''; T.err = e.message || String(e); } rr(); };
  $('#bltBack').onclick = () => { stopAll(); MT.show('lkt'); };
  $('#bltNew').onsubmit = e => { e.preventDefault(); const t = $('#bltNewT').value.trim().replace(/\s+/g, ' ');
    if (!t) return; const ex = songs.find(x => norm(x.titel) === norm(t)); if (ex) { T.open = ex.id; return rr(); }
    run('Lege an …', async () => { await sc.bigSetLs(t, ''); const s = sc.bigband().songs.find(x => norm(x.titel) === norm(t)); if (s) T.open = s.id; }); };
  $('#bltQuick').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; quickAdd(fs); };
  $$('[data-bltopen]').forEach(b => b.onclick = () => { T.open = T.open === b.dataset.bltopen ? null : b.dataset.bltopen; T.files = null; rr(); });
  $$('[data-bltnoten]').forEach(inp => inp.onchange = e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; const s = songs.find(x => x.id === inp.dataset.bltnoten); if (!s) return;
    T.files = { sid: s.id, list: fs.map(f => ({ file: f, name: partName(f, s.titel) })) }; rr(); });
  $$('[data-bltfn]').forEach(inp => inp.oninput = () => { if (T.files) T.files.list[+inp.dataset.bltfn].name = inp.value; });
  const fx = $('#bltFX'); if (fx) fx.onclick = () => { T.files = null; rr(); };
  const fu = $('#bltFUp'); if (fu) fu.onclick = () => { const F = T.files, s = songs.find(x => x.id === F.sid); if (!s) return; T.files = null;
    run('Lade Noten hoch …', async () => { for (let i = 0; i < F.list.length; i++) { const x = F.list[i]; await sc.bigAddFile(s.titel, x.file, 'noten', (x.name || '').trim() || fileTitle(x.file.name), p => say(`Lade Noten hoch … ${i + 1} von ${F.list.length} · ${p} %`)); } MT.toast('Noten sind jetzt bei den Schülern.'); }); };
  $$('[data-bltaudio]').forEach(inp => inp.onchange = e => { const f = e.target.files[0]; e.target.value = ''; const s = songs.find(x => x.id === inp.dataset.bltaudio); if (!f || !s) return;
    run('Lade Aufnahme hoch …', async () => { await sc.bigAddFile(s.titel, f, 'audio', f.name, p => say(`Lade Aufnahme hoch … ${p} %`)); MT.toast('Die Aufnahme ist jetzt bei den Schülern.'); }); });
  $$('[data-bltdeln]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } const [sid, fid] = b.dataset.bltdeln.split('|'); run('Lösche …', () => sc.bigRemove(sid, 'noten', fid)); });
  $$('[data-bltdela]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } run('Lösche …', () => sc.bigRemove(b.dataset.bltdela, 'audio')); });
  $$('[data-bltdell]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } run('Lösche …', () => sc.bigRemove(b.dataset.bltdell, 'ls')); });
  $$('[data-bltdel]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Ganzen Song wirklich löschen?'; return; } T.open = null; run('Lösche …', () => sc.bigRemove(b.dataset.bltdel)); });
  $$('[data-bltren]').forEach(b => b.onclick = () => { const s = songs.find(x => x.id === b.dataset.bltren); if (!s) return; const row = b.parentNode;
    row.innerHTML = `<form class="row" style="align-items:center;gap:6px" id="bltRenF"><input type="text" id="bltRenT" maxlength="60" value="${esc(s.titel)}" style="min-width:200px"><button class="btn small primary" type="submit">Speichern</button><button class="btn small ghost" type="button" id="bltRenX">Abbrechen</button></form>`;
    $('#bltRenX').onclick = rr; $('#bltRenF').onsubmit = e => { e.preventDefault(); const t = $('#bltRenT').value.trim(); if (!t) return; run('Speichere …', () => sc.bigRename(s.id, t)); }; });
  $$('[data-bltls]').forEach(b => b.onclick = () => { const s = songs.find(x => x.id === b.dataset.bltls); if (!s) return; T.ls = { sid: s.id, titel: s.titel, text: s.ls || '', busy: '', shift: 0 }; rr(); window.scrollTo(0, 0); });
  $$('[data-bltpre]').forEach(b => b.onclick = () => { S.song = b.dataset.bltpre; S.part = null; S.pages = null; S.lsShift = null; MT.show('bigband'); });
}
// Mehrere Dateien auf einmal: Titel aus dem Dateinamen (gleicher Anfang = gleicher Song), Art aus dem Dateityp
async function quickAdd(fs) {
  const sc = SCH(), songs = sc.bigband().songs;
  const titleOf = f => { const n = fileTitle(f.name); const s = songs.find(x => norm(n).startsWith(norm(x.titel))); return s ? s.titel : n.split(/\s+[-–]\s+/)[0].trim() || n; };
  T.err = ''; T.busy = 'Lade hoch …'; renderTeacher();
  try {
    for (let i = 0; i < fs.length; i++) {
      const f = fs[i], titel = titleOf(f), isAud = /^audio\//.test(f.type) || /\.(mp3|m4a|wav|aac)$/i.test(f.name);
      const onp = p => { T.busy = `Lade hoch … ${i + 1} von ${fs.length} · ${p} %`; const b = $('#bltBusy'); if (b) b.textContent = T.busy; };
      await sc.bigAddFile(titel, f, isAud ? 'audio' : 'noten', isAud ? f.name : partName(f, titel), onp);
      const s = sc.bigband().songs.find(x => norm(x.titel) === norm(titel)); if (s) T.open = s.id;
    }
    MT.toast(fs.length === 1 ? 'Hochgeladen – die Schüler sehen es jetzt.' : fs.length + ' Dateien hochgeladen.');
  } catch (e) { T.err = e.message || String(e); }
  T.busy = ''; renderTeacher();
}
function renderLsEditor(v) {
  const E = T.ls, A = window.AKKORDE;
  v.innerHTML = `<button class="btn small ghost back" id="bleBack">← Zurück</button><h1>🎸 Leadsheet: ${esc(E.titel)}</h1>
    <div class="panel"><div class="row"><label class="btn primary" for="bleFile" tabindex="0" style="background:#b45309;border-color:#b45309">📷 Foto, Bildschirmfotos oder PDF wählen</label><input type="file" id="bleFile" accept="image/*,.pdf,application/pdf,.txt,.cho,.chopro" multiple hidden></div>
      ${E.busy ? `<p class="lead"><b id="bleBusy">${esc(E.busy)}</b></p>` : ''}<p class="meta" style="margin:6px 0 0">Die App erkennt Text und Akkorde. Oder Text mit Akkorden unten einfügen (z. B. von einer Akkord-Seite kopiert) – Akkorde über dem Text werden automatisch übernommen. Schreib die Akkorde <b>klingend</b> (wie fürs Klavier); die App rechnet sie für jedes Instrument um.</p><p class="ferr" id="bleErr" hidden></p></div>
    <div class="form"><label>Text mit Akkorden <span class="meta">– Akkorde in eckigen Klammern vor der Silbe, z. B. <code>[Am]Hallo [G]Welt</code>. Nur Akkorde (ohne Text) geht auch: <code>[C] [Am] [F] [G]</code>.</span>
      <textarea id="bleTxt" spellcheck="false" style="min-height:220px" placeholder="[A-Teil]&#10;[C6] [Am7] [Dm7] [G7]">${esc(E.text)}</textarea></label>
      <div class="row"><button class="btn small ghost" id="bleConv" type="button">Akkorde über dem Text umwandeln</button></div>
      <h2 style="margin:12px 0 4px">Vorschau</h2>
      <div class="ak-tools"><select id="bleInst">${[[0, 'Klingend (C)'], [2, 'Trompete / Klarinette / Tenorhorn (B)'], [9, 'Altsaxophon (Es)']].map(([n, t]) => `<option value="${n}"${E.shift === n ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="ak-view" id="blePrev" style="--akf:17px"></div><p class="ferr" id="bleErr2" hidden></p>
      <div class="row" style="margin-top:12px"><button class="btn primary" id="bleSave" type="button">Speichern</button><button class="btn ghost" id="bleCancel" type="button">Abbrechen</button></div></div>`;
  const prev = () => { const t = $('#bleTxt').value; $('#blePrev').innerHTML = t.trim() && A ? A.render(t, { de: A.guessDe(t), shift: E.shift }) : '<p class="meta">Noch kein Text.</p>'; };
  prev();
  const back = () => { T.ls = null; renderTeacher(); };
  $('#bleBack').onclick = back; $('#bleCancel').onclick = back;
  $('#bleTxt').oninput = () => { E.text = $('#bleTxt').value; prev(); };
  $('#bleTxt').onpaste = () => setTimeout(() => { const ta = $('#bleTxt'), x = ta.value, c = A && A.fromPlain(x); if (c && c !== x.trim() && /\[[^\]]+\]/.test(c)) { ta.value = E.text = c; prev(); MT.toast('Akkorde über dem Text wurden übernommen – bitte kurz prüfen.'); } }, 0);
  $('#bleConv').onclick = () => { if (!A) return; const t = A.fromPlain($('#bleTxt').value); $('#bleTxt').value = E.text = t; prev(); };
  $('#bleInst').onchange = e => { E.shift = +e.target.value; prev(); };
  $('#bleFile').onchange = async e => {
    const fs = [...e.target.files].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de', { numeric: true })), f = fs[0]; e.target.value = ''; if (!f || !A) return;
    E.busy = 'Text und Akkorde werden erkannt …'; renderLsEditor(v);
    const onp = p => { E.busy = 'Text und Akkorde werden erkannt … ' + p + ' %'; const b = $('#bleBusy'); if (b) b.textContent = E.busy; };
    try {
      const r = await (fs.length > 1 && A.recognizeMany ? A.recognizeMany(fs, onp) : A.recognize(f, onp));
      E.text = r.text; E.busy = ''; renderLsEditor(v);
      if (!r.akkorde) { const el = $('#bleErr'); el.textContent = 'Es wurden keine Akkorde gefunden. Prüfe den Text und setze sie in eckige Klammern, z. B. [Am].'; el.hidden = false; }
      else MT.toast(r.akkorde + ' Akkorde erkannt – bitte kurz prüfen.');
    } catch (er) { E.busy = ''; renderLsEditor(v); const el = $('#bleErr'); el.textContent = er.message || 'Das hat nicht geklappt.'; el.hidden = false; }
  };
  $('#bleSave').onclick = async () => {
    const t = $('#bleTxt').value.trim(), er = $('#bleErr2');
    if (!t) { er.textContent = 'Bitte zuerst Text mit Akkorden einfügen.'; er.hidden = false; return; }
    if (A && !A.parse(t, A.guessDe(t)).some(l => l.type === 'line' && l.parts.some(p => p.c && p.c.root != null))) { er.textContent = 'Im Text sind keine Akkorde in eckigen Klammern, z. B. [Am].'; er.hidden = false; return; }
    const b = $('#bleSave'); b.disabled = true; b.textContent = 'Speichere …';
    try { await SCH().bigSetLs(E.titel, t); MT.toast('Gespeichert – die Schüler sehen das Leadsheet jetzt.'); back(); }
    catch (x) { er.textContent = x.message; er.hidden = false; b.disabled = false; b.textContent = 'Speichern'; }
  };
}

/* ---------- Startseite ---------- */
async function homeInfo() {
  const el = $('#homeBigN'); if (!el) return;
  const sc = SCH();
  if (!allowed()) { el.textContent = '🔑 Mit Anmeldung'; return; }
  if (!sc || !sc.bigOpen()) { el.textContent = 'Noch kein Song'; return; }
  await sc.load('bigband').catch(() => {});
  const n = sc.bigband().songs.length; el.textContent = n ? n + (n === 1 ? ' Song' : ' Songs') : 'Noch kein Song';
}

window.BIGBAND = {
  show(v) {
    if (v !== 'bigband') { stopAll(); }
    if (v === 'bigband') render();
    if (v === 'bigbandlk') renderTeacher();
    if (v === 'home') homeInfo();
  },
  songs: () => (SCH() && SCH().bigOpen() ? SCH().bigband().songs : []),
  partInst
};
window.addEventListener('mt-hush', () => stopAll());
document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll(); });
setup();
if (MT.view && MT.view() === 'home') homeInfo();
})();
