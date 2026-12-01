/* Musiktrainer: „Von meiner Lehrkraft“ (Schüler) und „Für Lehrkräfte“ (Noten hochladen)
   Ablauf: Die Lehrkraft lädt eine PDF/MusicXML hoch → die Datei wird hier im Browser mit dem öffentlichen Schlüssel der
   Lieder-Seite verschlüsselt → ein kleiner Weiterleiter (LK_API) legt sie bei GitHub ab → eine GitHub Action macht daraus
   Übungsmelodien und veröffentlicht sie pro Klasse verschlüsselt (lieder.grammarbox.de/lk/<ordner>/list.bin).
   Schüler geben einmal den Klassencode ein, dann holt die App die Stücke. Es werden keine Schülerdaten übertragen. */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), esc = MT.esc;

/* ---------- Einstellungen ---------- */
const LK_API = '';   // Adresse des Weiterleiters (Cloudflare Worker), z. B. 'https://musiktrainer.NAME.workers.dev/'
const LK_DATA = 'https://lieder.grammarbox.de/lk/';
const PUBKEY = 'MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA3dBci/WONqK7rr74Gp4fZ+ggJzudJB5lMKgV0+nKXKZmO8X3gCf+/wvpq3Nf1N+OhQuOL09qq98+N44HmYPXf7HI35erGNYy9W5WLpd0rxONoBl3HAFHW4jj0yqxhCk4VI+IB2OnKCKJPfHGZap6LLMPHTbjcmbuYqA7I7ExxuBG29+XmsDbathvl8fMnZxKzSpz31u4/UDCGNmuQlIU1yMc2au7pGNQHUtaOOde0Sc+fPeaV8IGC6VULCXlGZsfRe8d11uLL4YKwO5EzoyJ44qNvzwr0TJZe7RXDIfUWq0ZtuutvgLXRESkIToQcLjCnMDXO1UGWgUSkJjMsNQEC3i/xzrR/7+7Jh4gPiU85N0Fk6amv6CV2NerCJIZtQvvf0Jy536vkzKy2/kXhj719Nqd5n1SfBFfMK4EcP16eA3SSHPKDm5YwmJKSz5MRVGfo9MEVQlQfkIzgAsPEoywv8Sa/SqMPnFWCQW17C1VMbxJe3wBsVmXCDC10hl5vK2bAgMBAAE=';
const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const AREA_NAME = { sing: 'Sänger', blas: 'Bläser', allg: 'Musik allgemein' };
const MODUL_NAME = { noten: 'Mit Noten üben', auswendig: 'Auswendig lernen' };
const api = () => (new URLSearchParams(location.search).get('lkapi') || LK_API || '').replace(/\/?$/, '/');
const hasApi = () => !!(new URLSearchParams(location.search).get('lkapi') || LK_API);

/* ---------- Hilfen ---------- */
const enc = new TextEncoder(), dec = new TextDecoder();
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const fmtCode = c => { c = normCode(c); return c.length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : c; };
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, '0')).join('');
const randCode = () => { const r = crypto.getRandomValues(new Uint8Array(8)); return [...r].map(b => B32[b & 31]).join(''); };
const DB = () => { const d = MT.db(); if (!d.lk) d.lk = { klassen: [], lehrer: null, stand: {} }; if (!Array.isArray(d.lk.klassen)) d.lk.klassen = []; if (!d.lk.stand) d.lk.stand = {}; return d.lk; };
const keyCache = {};
async function classKeys(code) {
  code = normCode(code);
  if (keyCache[code]) return keyCache[code];
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('musiktrainer-lk'), iterations: 150000, hash: 'SHA-256' }, base, 320));
  const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['decrypt']);
  return (keyCache[code] = { key, dir: hex(bits.slice(32, 40)) });
}
/* Liste einer Klasse holen: null = (noch) keine Stücke, sonst {stuecke:[…]} */
async function fetchClass(code) {
  const { key, dir } = await classKeys(code);
  const r = await fetch(LK_DATA + dir + '/list.bin?t=' + Date.now(), { cache: 'no-store' });
  if (r.status === 404) return { stuecke: [] };
  if (!r.ok) throw new Error('Die Stücke konnten nicht geladen werden.');
  const b = new Uint8Array(await r.arrayBuffer());
  if (dec.decode(b.slice(0, 3)) !== 'LK1') throw new Error('Unbekanntes Format.');
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(3, 15) }, key, b.slice(15));
  return JSON.parse(dec.decode(plain));
}
/* Umschlag für die GitHub Action verschlüsseln (gleiches Format wie chorcrypt.pk_encrypt: CHORPK1) */
async function pkEncrypt(bytes) {
  const pub = await crypto.subtle.importKey('spki', unb64(PUBKEY), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const raw = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, bytes));
  const wk = new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, raw));
  const out = new Uint8Array(7 + 2 + wk.length + 12 + ct.length);
  out.set(enc.encode('CHORPK1'), 0); out[7] = wk.length >> 8; out[8] = wk.length & 255;
  out.set(wk, 9); out.set(iv, 9 + wk.length); out.set(ct, 21 + wk.length);
  return out;
}
async function call(what, body) {
  let r;
  try { r = await fetch(api() + what, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  catch (e) { throw new Error('Keine Verbindung zum Upload-Dienst. Bitte Internet prüfen.'); }
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok || !j.ok) throw new Error(j.fehler || 'Das hat nicht geklappt (' + r.status + ').');
  return j;
}
async function signatur(secret, kuerzel) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const b = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode('lk:' + kuerzel)));
  let s = ''; for (let i = 0; i < 8; i++) s += B32[b[i] & 31]; return s;
}

/* ---------- Schüler: Klassen und Stücke ---------- */
/* Stücke einer Klasse in die Melodien der App übernehmen (ids bleiben gleich → Fortschritt bleibt erhalten) */
function applyClass(code, data) {
  const d = MT.db(), lk = DB(); code = normCode(code);
  const keep = [];
  (data.stuecke || []).forEach(st => (st.melodien || []).forEach(m => {
    if (typeof m.s !== 'string' || MT.parseMel(m.s).error) return;
    keep.push({ id: m.id, t: String(m.t || st.titel).slice(0, 60), s: m.s, lk: code, lkInfo: { titel: st.titel, stimme: m.stimme || '', bereiche: st.bereiche || [], modul: st.modul || 'noten', stueck: st.stueck, zeit: st.zeit || '' } });
  }));
  const ids = new Set(keep.map(x => x.id));
  d.custom = d.custom.filter(c => c.lk !== code || ids.has(c.id));
  keep.forEach(x => { const i = d.custom.findIndex(c => c.id === x.id); if (i >= 0) d.custom[i] = x; else d.custom.push(x); });
  lk.stand[code] = Date.now();
  MT.save();
}
async function syncAll(force) {
  const lk = DB(); let err = null;
  for (const k of lk.klassen) {
    if (!force && lk.stand[k.code] && Date.now() - lk.stand[k.code] < 10 * 60e3) continue;
    try { applyClass(k.code, await fetchClass(k.code)); } catch (e) { err = e; }
  }
  return err;
}
function removeClass(code) {
  const d = MT.db(), lk = DB(); code = normCode(code);
  lk.klassen = lk.klassen.filter(k => k.code !== code); delete lk.stand[code];
  d.custom = d.custom.filter(c => c.lk !== code); MT.save();
}
async function addClass(code, silent) {
  code = normCode(code);
  if (code.length !== 8) { if (!silent) MT.toast('Der Klassencode hat 8 Zeichen, z. B. ABCD-EF23.'); return false; }
  const lk = DB();
  if (!lk.klassen.some(k => k.code === code)) lk.klassen.push({ code });
  MT.save();
  try { const data = await fetchClass(code); applyClass(code, data); MT.toast((data.stuecke || []).length ? 'Klasse hinzugefügt – die Stücke deiner Lehrkraft sind da.' : 'Klasse hinzugefügt. Sobald deine Lehrkraft Stücke hochlädt, erscheinen sie hier.'); }
  catch (e) { MT.toast('Klasse gespeichert. Die Stücke konnten gerade nicht geladen werden – bitte später „Aktualisieren“.'); }
  return true;
}
function myItems() {
  const ar = MT.area();
  return MT.db().custom.filter(c => c.lk && (!c.lkInfo || !c.lkInfo.bereiche.length || c.lkInfo.bereiche.includes(ar)));
}
function homeInfo() {
  const el = $('#homeK'); if (!el) return;
  const lk = DB(), n = new Set(myItems().map(c => (c.lkInfo && c.lkInfo.stueck) || c.id)).size;
  el.textContent = !lk.klassen.length ? 'Klassencode eingeben' : n ? n + (n === 1 ? ' Stück' : ' Stücke') : 'Noch keine Stücke für diesen Bereich';
}
function renderStudent() {
  const v = $('#v-lk'), lk = DB(), items = myItems(), ar = MT.area();
  const groups = {};
  items.forEach(c => { const g = (c.lkInfo && c.lkInfo.stueck) || c.id; (groups[g] = groups[g] || []).push(c); });
  const back = MT.P() ? '<button class="btn small ghost back" id="lkBack">← Menü</button>' : '';
  v.innerHTML = back + `<h1>Von meiner Lehrkraft</h1>
    <p class="lead">Hier findest du die Stücke, die deine Lehrkraft für deine Klasse hochgeladen hat – im Bereich <b>${esc(AREA_NAME[ar] || ar)}</b>. Geübt wird mit Noten oder auswendig${ar === 'blas' ? ', automatisch in der Stimmung deines Instruments' : ''}.</p>
    ${lk.klassen.length ? '' : '<div class="panel"><h2>Klassencode eingeben</h2><p class="lead" style="margin-bottom:10px">Den Code bekommst du von deiner Lehrkraft (8 Zeichen, z. B. ABCD-EF23).</p><div class="row"><input type="text" id="lkCode" maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="ABCD-EF23" style="max-width:180px"><button class="btn primary" id="lkAdd">Hinzufügen</button></div></div>'}
    <div class="plist" style="margin-top:16px">${Object.values(groups).map(list => {
      const info = list[0].lkInfo || {};
      return `<div class="cust"><div><b>${esc(info.titel || list[0].t)}</b><div class="meta">${esc(MODUL_NAME[info.modul] || '')}${list.length > 1 ? ' · ' + list.length + ' Teile/Stimmen' : ''}</div></div>
        <div class="plist">${list.map(c => { const d = MT.done(c.id), mel = MT.parseMel(c.s), n = mel.error ? 0 : mel.notes.filter(x => !x.rest && !x.tied).length;
          return `<div class="row" style="justify-content:space-between;align-items:center;gap:8px"><span>${esc(list.length > 1 ? (c.t.replace((info.titel || '') + ' – ', '')) : (c.lkInfo && c.lkInfo.stimme) || 'Melodie')} <small class="meta">${n} Töne</small>${d ? ` <span style="color:var(--ok);font-weight:800">✓ ${d}×</span>` : ''}</span><button class="btn small primary" data-lkplay="${esc(c.id)}">Üben</button></div>`; }).join('')}</div></div>`;
    }).join('') || (lk.klassen.length ? '<p class="lead">Für diesen Bereich hat deine Lehrkraft noch keine Stücke hochgeladen.</p>' : '')}</div>
    ${lk.klassen.length ? `<div class="panel"><h2>Meine Klasse${lk.klassen.length > 1 ? 'n' : ''}</h2>
      <div class="plist">${lk.klassen.map(k => `<div class="row" style="justify-content:space-between;align-items:center"><span><b>${esc(fmtCode(k.code))}</b> <small class="meta">${lk.stand[k.code] ? 'aktualisiert ' + new Date(lk.stand[k.code]).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</small></span><button class="btn small ghost" data-lkdel="${esc(k.code)}">Entfernen</button></div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn small" id="lkSync">Aktualisieren</button><input type="text" id="lkCode" maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="weiterer Code" style="max-width:150px"><button class="btn small ghost" id="lkAdd">Hinzufügen</button></div></div>` : ''}`;
  if ($('#lkBack')) $('#lkBack').onclick = () => MT.show('home');
  const add = $('#lkAdd'); if (add) add.onclick = async () => { add.disabled = true; if (await addClass($('#lkCode').value)) renderStudent(); else add.disabled = false; };
  const code = $('#lkCode'); if (code) code.onkeydown = e => { if (e.key === 'Enter') add.click(); };
  const sy = $('#lkSync'); if (sy) sy.onclick = async () => { sy.disabled = true; sy.textContent = 'Lädt …'; const e = await syncAll(true); MT.toast(e ? e.message : 'Auf dem neuesten Stand.'); renderStudent(); };
  v.querySelectorAll('[data-lkdel]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich entfernen?'; return; } removeClass(b.dataset.lkdel); renderStudent(); });
  v.querySelectorAll('[data-lkplay]').forEach(b => b.onclick = () => {
    const c = MT.db().custom.find(x => x.id === b.dataset.lkplay); if (!c) return;
    MT.practice(c.id);
    if (c.lkInfo && c.lkInfo.modul === 'auswendig') setTimeout(() => MT.toast('Deine Lehrkraft möchte, dass du dieses Stück auswendig lernst.'), 300);
  });
}

/* ---------- Lehrkraft ---------- */
let tState = { list: {}, pending: [], loading: false, msg: '' };
function teacher() { return DB().lehrer; }
async function loadTeacherLists() {
  const t = teacher(); if (!t) return;
  tState.loading = true;
  for (const k of t.klassen || []) {
    try { tState.list[k.code] = await fetchClass(k.code); } catch (e) { tState.list[k.code] = { fehler: e.message, stuecke: [] }; }
  }
  try { tState.pending = (await call('liste', { code: t.code })).ids || []; } catch (e) { tState.pending = []; }
  tState.loading = false;
}
function renderTeacher() {
  const v = $('#v-lkt'), t = teacher();
  const back = `<button class="btn small ghost back" id="lktBack">← ${MT.P() ? 'Menü' : 'Zurück'}</button>`;
  let h = back + '<h1>Für Lehrkräfte</h1>';
  if (!hasApi()) {
    h += '<p class="lead">Der Upload für Lehrkräfte wird gerade eingerichtet und ist bald verfügbar.</p>';
  } else if (!t) {
    h += `<p class="lead">Lade Noten für deine Klasse hoch (PDF aus Sibelius oder Finale, oder MusicXML aus jedem Notenprogramm). Daraus werden automatisch Übungen – die Schüler geben nur einmal den Klassencode ein.</p>
      <div class="panel"><h2>Anmelden</h2><div class="form"><label>Lehrkraft-Code <input type="text" id="ltCode" autocomplete="off" autocapitalize="off" placeholder="z. B. mueller-ABCD2345"></label>
      <p class="lead" style="margin:0;font-size:14px">Den Code bekommst du von der Person, die den Musiktrainer an deiner Schule betreut. Es wird kein Konto angelegt und keine E-Mail-Adresse gespeichert.</p>
      <p class="ferr" id="ltErr" hidden></p><div class="row"><button class="btn primary" id="ltLogin">Anmelden</button></div></div></div>`;
  } else {
    const kl = t.klassen || [];
    h += `<p class="lead">Angemeldet als <b>${esc(t.kuerzel)}</b>. <button class="btn small ghost" id="ltLogout">Abmelden</button></p>
      <div class="panel"><h2>Meine Klassen</h2>
        <p class="lead" style="margin-bottom:10px">Jede Klasse hat einen eigenen Code. Gib ihn deinen Schülern (oder teile den Link) – sie tippen ihn einmal unter „Von meiner Lehrkraft“ ein.</p>
        <div class="plist">${kl.map(k => `<div class="cust"><div><b>${esc(k.name || 'Klasse')}</b> <span class="meta">Code <b style="font-size:16px;letter-spacing:1px">${esc(fmtCode(k.code))}</b></span></div>
          <div class="row"><button class="btn small primary" data-ltshare="${esc(k.code)}">Link für Schüler teilen</button><button class="btn small ghost" data-ltdel="${esc(k.code)}">Von diesem Gerät entfernen</button></div><input type="text" readonly hidden></div>`).join('') || '<p class="lead" style="margin:0">Noch keine Klasse angelegt.</p>'}</div>
        <div class="row" style="margin-top:10px"><input type="text" id="ltKName" maxlength="30" placeholder="Name, z. B. 6b Bläser" style="max-width:200px"><button class="btn small" id="ltKNew">+ Neue Klasse</button></div>
        <details class="help" style="margin-top:8px"><summary>Klasse schon auf einem anderen Gerät angelegt?</summary><div class="row" style="margin-top:8px"><input type="text" id="ltKCode" maxlength="12" placeholder="ABCD-EF23" style="max-width:150px"><input type="text" id="ltKName2" maxlength="30" placeholder="Name" style="max-width:160px"><button class="btn small ghost" id="ltKAdd">Hinzufügen</button></div></details>
      </div>
      ${kl.length ? `<div class="panel"><h2>Noten hochladen</h2><div class="form">
        <label>Klasse <select id="ltKl">${kl.map(k => `<option value="${esc(k.code)}">${esc((k.name || 'Klasse') + ' (' + fmtCode(k.code) + ')')}</option>`).join('')}</select></label>
        <label>Datei <input type="file" id="ltFile" accept=".pdf,.musicxml,.xml,.mxl,application/pdf"></label>
        <p class="lead" style="margin:-6px 0 0;font-size:14px">PDFs, die direkt aus <b>Sibelius oder Finale</b> gespeichert wurden, oder <b>MusicXML</b> (z. B. aus MuseScore: Datei → Exportieren → MusicXML). Scans und Handyfotos gehen noch nicht.</p>
        <label>Titel (optional) <input type="text" id="ltTitle" maxlength="60" placeholder="sonst aus der Datei"></label>
        <div><b>Wo soll geübt werden?</b><div class="row" style="margin-top:6px">${Object.entries(AREA_NAME).map(([k, n]) => `<label class="chk"><input type="checkbox" name="ltAr" value="${k}" checked>${n}</label>`).join('')}</div></div>
        <div><b>Wie soll geübt werden?</b><div class="row" style="margin-top:6px">${Object.entries(MODUL_NAME).map(([k, n], i) => `<label class="chk"><input type="radio" name="ltMod" value="${k}"${i ? '' : ' checked'}>${n}</label>`).join('')}</div>
          <p class="lead" style="margin:4px 0 0;font-size:14px">Bläser üben in der Stimmung ihres Instruments (wird automatisch umgeschrieben). Sänger bekommen die Melodie in ihrer Stimmlage.</p></div>
        <label>Welche Stimmen? <input type="text" id="ltVoices" maxlength="20" placeholder="leer = alle Stimmen, z. B. 1 oder 1,3"></label>
        <p class="ferr" id="ltUpErr" hidden></p>
        <div class="row"><button class="btn primary" id="ltUp">Hochladen</button></div></div></div>` : ''}
      <div class="panel"><h2>Hochgeladene Stücke</h2>${tState.msg ? `<p class="lead">${esc(tState.msg)}</p>` : ''}${tState.loading ? '<p class="lead">Lädt …</p>' : teacherPieces()}
        <div class="row" style="margin-top:10px"><button class="btn small" id="ltReload">Aktualisieren</button></div></div>`;
  }
  h += `<details class="help" style="margin-top:20px"><summary>Für die Betreuung: Lehrkraft-Codes erzeugen</summary><div class="form" style="margin-top:10px">
      <label>Geheimwort <input type="password" id="ltSecret" autocomplete="off"></label>
      <label>Kürzel der Lehrkraft (2–16 Kleinbuchstaben/Ziffern) <input type="text" id="ltKz" maxlength="16" autocapitalize="off" placeholder="z. B. mueller"></label>
      <div class="row"><button class="btn small" id="ltGen">Code erzeugen</button></div><p class="lead" id="ltGenOut" style="margin:0"></p></div></details>`;
  v.innerHTML = h;
  $('#lktBack').onclick = () => MT.show(MT.P() ? 'home' : 'start');
  const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };
  on('ltLogin', async () => {
    const code = $('#ltCode').value.trim().toLowerCase().replace(/\s+/g, ''), err = $('#ltErr'); err.hidden = true;
    try { const j = await call('pruefen', { code }); DB().lehrer = { code, kuerzel: j.kuerzel, klassen: [] }; MT.save(); MT.toast('Angemeldet.'); renderTeacher(); }
    catch (e) { err.textContent = e.message; err.hidden = false; }
  });
  on('ltLogout', () => { DB().lehrer = null; MT.save(); renderTeacher(); });
  on('ltKNew', () => { const t = teacher(); t.klassen.push({ code: randCode(), name: ($('#ltKName').value || '').trim() || 'Klasse ' + (t.klassen.length + 1) }); MT.save(); renderTeacher(); });
  on('ltKAdd', () => { const c = normCode($('#ltKCode').value); if (c.length !== 8) return MT.toast('Der Klassencode hat 8 Zeichen.'); const t = teacher(); if (!t.klassen.some(k => k.code === c)) t.klassen.push({ code: c, name: ($('#ltKName2').value || '').trim() || 'Klasse' }); MT.save(); refreshTeacher(); });
  on('ltReload', refreshTeacher);
  on('ltUp', upload);
  on('ltGen', async () => {
    const s = $('#ltSecret').value, k = ($('#ltKz').value || '').trim().toLowerCase(), out = $('#ltGenOut');
    if (!s || !/^[a-z0-9]{2,16}$/.test(k)) { out.textContent = 'Bitte Geheimwort und ein Kürzel aus 2–16 Kleinbuchstaben oder Ziffern eingeben.'; return; }
    out.innerHTML = `Lehrkraft-Code für <b>${esc(k)}</b>: <b style="font-size:18px;letter-spacing:1px">${esc(k + '-' + await signatur(s, k))}</b><br><small>Das Geheimwort muss genau dem beim Weiterleiter eingetragenen entsprechen, sonst funktioniert der Code nicht.</small>`;
  });
  v.querySelectorAll('[data-ltshare]').forEach(b => b.onclick = () => {
    const code = b.dataset.ltshare, url = location.origin + location.pathname + '#klasse=' + fmtCode(code);
    if (!MT.canShareLinks()) return MT.toast('Teilen geht, wenn die App über ihre Internetadresse geöffnet ist.');
    MT.shareLink('Stücke zum Üben – Klassencode ' + fmtCode(code), url, b.closest('.cust').querySelector('input'));
  });
  v.querySelectorAll('[data-ltdel]').forEach(b => b.onclick = () => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich? (Code vorher notieren!)'; return; }
    const t = teacher(); t.klassen = t.klassen.filter(k => k.code !== b.dataset.ltdel); MT.save(); renderTeacher();
  });
  v.querySelectorAll('[data-ltrm]').forEach(b => b.onclick = async () => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; }
    b.disabled = true;
    try { await call('loeschen', { code: teacher().code, id: b.dataset.ltrm }); tState.msg = 'Gelöscht. In ein paar Minuten verschwindet das Stück auch bei den Schülern.'; tState.pending = tState.pending.filter(x => x !== b.dataset.ltrm); renderTeacher(); }
    catch (e) { MT.toast(e.message); b.disabled = false; }
  });
  v.querySelectorAll('[data-ltplay]').forEach(b => b.onclick = () => {
    const [code, i, j] = b.dataset.ltplay.split('|'), m = tState.list[code].stuecke[+i].melodien[+j], mel = MT.parseMel(m.s);
    if (mel.error) return MT.toast(mel.error);
    const box = b.closest('.cust').querySelector('.sheet'), svg = box.querySelector('svg');
    box.hidden = false; const ms = mel.notes.filter(n => !n.rest).map(n => n.m), avg = ms.reduce((a, x) => a + x, 0) / ms.length;
    const draw = hl => MT.drawSheet(svg, mel.notes, mel.beats, avg < 57 ? 'bass' : 'treble', { names: true, hl });
    draw(-1); MT.playNotes(mel.notes, draw, 60 / ((MT.P() && MT.P().bpm) || 90));
  });
}
function teacherPieces() {
  const t = teacher(), kl = t.klassen || [], mine = new Set(), rows = [];
  kl.forEach(k => {
    const data = tState.list[k.code]; if (!data) return;
    (data.stuecke || []).forEach((st, i) => {
      if (st.lehrkraft !== t.kuerzel) return;
      mine.add(st.stueck);
      const status = st.fehler ? `<p class="ferr" style="margin:0">${esc(st.fehler)}</p>` :
        `<div class="meta">${(st.melodien || []).length} ${(st.melodien || []).length === 1 ? 'Melodie' : 'Melodien'} · ${esc((st.bereiche || []).map(b => AREA_NAME[b]).join(', '))} · ${esc(MODUL_NAME[st.modul] || '')}</div>` +
        ((st.hinweise || []).length ? `<div class="meta">Hinweis: ${esc(st.hinweise.join(' '))}</div>` : '');
      rows.push(`<div class="cust"><div><b>${esc(st.titel || st.datei)}</b> <span class="meta">· ${esc(k.name || fmtCode(k.code))}</span>${status}</div>
        ${(st.melodien || []).length ? `<div class="row">${st.melodien.map((m, j) => `<button class="btn small ghost" data-ltplay="${esc(k.code)}|${i}|${j}">▶ ${esc(st.melodien.length > 1 ? m.t.replace((st.titel || '') + ' – ', '') : (m.stimme || 'Melodie'))}</button>`).join('')}</div><div class="sheet" hidden><svg role="img" aria-label="Noten"></svg></div>` : ''}
        <div class="row"><button class="btn small ghost" data-ltrm="${esc(st.stueck)}">Löschen</button></div></div>`);
    });
  });
  const pend = tState.pending.filter(id => !mine.has(id));
  pend.forEach(id => rows.unshift(`<div class="cust"><div><b>Wird verarbeitet …</b> <span class="meta">hochgeladen ${esc(id.slice(6, 8) + '.' + id.slice(4, 6) + '. ' + id.slice(8, 10) + ':' + id.slice(10, 12))} (UTC)</span><div class="meta">Das dauert meist ein paar Minuten. Dann auf „Aktualisieren“ tippen.</div></div><div class="row"><button class="btn small ghost" data-ltrm="${esc(id)}">Abbrechen und löschen</button></div></div>`));
  return rows.length ? '<div class="plist">' + rows.join('') + '</div>' : '<p class="lead" style="margin:0">Noch nichts hochgeladen.</p>';
}
async function refreshTeacher() { tState.loading = true; renderTeacher(); await loadTeacherLists(); renderTeacher(); }
async function upload() {
  const t = teacher(), err = $('#ltUpErr'), btn = $('#ltUp'), f = $('#ltFile').files[0];
  err.hidden = true;
  const fail = m => { err.textContent = m; err.hidden = false; btn.disabled = false; btn.textContent = 'Hochladen'; };
  if (!f) return fail('Bitte zuerst eine Datei wählen.');
  if (!/\.(pdf|musicxml|xml|mxl)$/i.test(f.name)) return fail('Bitte eine PDF- oder MusicXML-Datei wählen.');
  if (f.size > 10 * 1024 * 1024) return fail('Die Datei ist zu groß (höchstens 10 MB).');
  const areas = [...document.querySelectorAll('input[name=ltAr]:checked')].map(x => x.value);
  if (!areas.length) return fail('Bitte mindestens einen Bereich ankreuzen.');
  const modul = (document.querySelector('input[name=ltMod]:checked') || {}).value || 'noten';
  const vs = ($('#ltVoices').value || '').split(/[^0-9]+/).filter(Boolean).map(n => +n - 1).filter(n => n >= 0);
  btn.disabled = true; btn.textContent = 'Wird verschlüsselt und hochgeladen …';
  try {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const env = { v: 1, klasse: $('#ltKl').value, titel: ($('#ltTitle').value || '').trim(), bereiche: areas, modul, stimmen: vs.length ? vs : null, datei: f.name, zeit: new Date().toISOString(), daten: b64(bytes) };
    const blob = await pkEncrypt(enc.encode(JSON.stringify(env)));
    const j = await call('hochladen', { code: t.code, daten: b64(blob) });
    tState.pending.push(j.id); tState.msg = 'Hochgeladen! In ein paar Minuten ist das Stück fertig – dann auf „Aktualisieren“ tippen.';
    renderTeacher();
  } catch (e) { fail(e.message || 'Hochladen hat nicht geklappt.'); }
}

/* ---------- Einbindung ---------- */
function fromHash() {
  const m = location.hash.match(/^#klasse=([A-Za-z0-9-]{8,12})$/);
  if (m) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    addClass(m[1]).then(() => { if (MT.P()) MT.show('lk'); }); return; }
  if (/^#lehrkraft$/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} MT.show('lkt'); }
}
window.LK = {
  show(v) {
    if (v === 'home') { homeInfo(); syncAll(false).then(homeInfo); }
    if (v === 'lk') { renderStudent(); syncAll(false).then(() => { if (MT.view() === 'lk') renderStudent(); }); }
    if (v === 'lkt') { tState.msg = ''; if (teacher() && hasApi()) refreshTeacher(); else renderTeacher(); }
  }
};
window.addEventListener('hashchange', fromHash);
fromHash();
if (MT.view() === 'home') LK.show('home');
})();
