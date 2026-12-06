/* Musiktrainer: Anmeldung für Chor und Band (Benutzerverwaltung)
   - Lehrkräfte legen in der Lehrerverwaltung Zugänge an: Benutzername vorname.nachname.Zahl + persönlicher Code.
   - Die Namensliste bleibt NUR auf dem Gerät der Lehrkraft. Auf dem Webspace (sync.php, Code „schul_konten“) liegt je Zugang nur:
     ein Prüfwert des Benutzernamens (SHA-256) und die Schlüssel für „Unsere Lieder“/„Unsere Band-Songs“, verschlüsselt mit dem Code.
   - Sobald die Benutzerverwaltung eingerichtet ist, sehen nur angemeldete Schüler „Unsere Lieder“ (Gruppe Chor) und
     „Unsere Band-Songs“ (Gruppe Band). Eigenes Gerät: einmal anmelden. Leihgerät: jedes Mal.
   - Schreiben in die Schul-Bibliothek dürfen dann nur Lehrkräfte (Lehrkräfte-Schlüssel, nur in Lehrkräfte-Zugängen). */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), esc = MT.esc;
const SYNC = String((window.EINSTELLUNGEN || {}).syncAdresse || '').trim();
const LIEDER_ON = !!String((window.EINSTELLUNGEN || {}).liederAdresse || '').trim();
// Gruppen: chor (Unsere Lieder), band (Unsere Band-Songs), bigband (Unsere Bigband-Songs, Bläser) – beliebig kombinierbar
const GRUPPEN = [['chor', '🎵 Chor', 'Chor', 'Unsere Lieder'], ['band', '🎸 Band', 'Band', 'Unsere Band-Songs'], ['bigband', '🎺 Bigband', 'Bigband', 'Unsere Bigband-Songs']];
const grpOk = g => g === 'chor' ? LIEDER_ON : g === 'band' ? !!window.BAND : !!SYNC;
const ALLE = () => GRUPPEN.map(x => x[0]).filter(grpOk);
const gInfo = g => GRUPPEN.find(x => x[0] === g) || [g, g, g, g];
const gList = gruppe => gruppe === 'lehrer' ? ALLE() : gruppe === 'beide' ? ['chor', 'band'] : String(gruppe || '').split('+').filter(x => GRUPPEN.some(y => y[0] === x));
const gNames = (g, i) => (g || []).map(x => gInfo(x)[i || 2]).join(' + ');
const DEMO = (window.EINSTELLUNGEN || {}).demoZugang || null; // { user, code, voll } – voll:true = darf alles wie eine Lehrkraft; – nur in der eigenen einstellungen.js, nie im Nachbau-Paket
const CODE = 'schul_konten', LEER = /\/leer\//.test(location.pathname) ? 'Leer' : '';
const KK = 'mtKonto' + LEER, AK = 'mtKontenAktiv' + LEER, ADM = 'mtAdminKey' + LEER, ITER = 100000;
const te = new TextEncoder(), td = new TextDecoder();
const b64e = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async (str, extra) => new Uint8Array(await crypto.subtle.digest('SHA-256', extra ? new Uint8Array([...te.encode(str), ...extra]) : te.encode(str)));
const school = () => !!(MT.school && MT.school());
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { if (school()) return; try { localStorage.setItem(k, v); } catch (e) {} };
const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
const normUser = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '');
const normCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const CODE_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => { const r = crypto.getRandomValues(new Uint8Array(8)); let c = ''; r.forEach((b, i) => { c += CODE_CH[b % CODE_CH.length]; if (i === 3) c += '-'; }); return c; };
const translit = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[łŁ]/g, 'l').replace(/[øØ]/g, 'o').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '');
async function pwAes(pw, salt, iter) {
  const base = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter || ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const idOf = async user => hex(await sha('mt-konto:' + normUser(user))).slice(0, 32);
// Eigenes Passwort: Nach dem ersten Anmelden mit dem Start-Code liegt der Zugang zusätzlich unter einem eigenen Code
// (kp_ + Prüfwert + Nummer), verschlüsselt mit dem selbst gewählten Passwort. Schreiben darf dort nur, wer den Start-Code kannte (ps).
const pwCode = (id, n) => 'kp_' + id.slice(0, 12) + n;
const pwWrite = async (code, ps) => hex(await sha('mt-pw:' + code + ':' + ps));
const rndHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function fetchPw(code) {
  const r = await fetch(SYNC + '?code=' + code + '&t=' + Date.now(), { cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Der Webspace antwortet nicht (' + r.status + ').');
  const j = await r.json(); return j.paket && j.paket.pw ? j.paket.pw : null;
}
const openEntry = async (e, secret) => JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(e.v) }, await pwAes(secret, b64d(e.s), e.i), b64d(e.w))));
async function wipePw(x) { if (!x || !x.p || !x.n || !x.ps) return; const code = pwCode(x.id, x.n); try { await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code, key: await pwWrite(code, x.ps), loeschen: true }) }); } catch (e) {} }
// Schreibschlüssel für sync.php, wenn Lehrkräfte angemeldet sind (statt aus dem Bibliotheks-Schlüssel abgeleitet)
const adminWrite = async (code, admin) => hex(await sha('mt-admin:' + code + ':', admin || ADMIN));
/* Eigene Bereiche (Martin 6.12.): Vom Master angelegte Kollegen bekommen einen eigenen, leeren Bereich (t + eigene Schlüssel).
   Für die erste Anmeldung mit Name + Kollegiums-Code liegt {t, lieder, band} zusätzlich mit dem Lehrkräfte-Schlüssel verpackt im Eintrag (sp). */
const inSpace = () => !!(window.SCHUL && window.SCHUL.space && window.SCHUL.space());
const curSpace = () => window.SCHUL && window.SCHUL.space ? window.SCHUL.space() : '';
const spAes = async () => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new Uint8Array([...new TextEncoder().encode('mt-space:'), ...ADMIN])), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function spWrap(o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv: b64e(iv), w: b64e(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await spAes(), new TextEncoder().encode(JSON.stringify(o))))) }; }
async function spOpen(x) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(x.iv) }, await spAes(), b64d(x.w)))); }
const newSpace = () => ({ t: rndHex(4), lieder: b64e(crypto.getRandomValues(new Uint8Array(32))), band: b64e(crypto.getRandomValues(new Uint8Array(32))) });
// Master: Bereich einer Lehrkraft ansehen/verwalten (bis „Zurück zu meinem Bereich“)
let VIEW = null; try { VIEW = JSON.parse(sessionStorage.getItem('mtSpaceView') || 'null'); } catch (e) {}
function useKeys(t, k) {
  const S = window.SCHUL, T = window.TEXTT; if (S && S.setSpace) S.setSpace(t || '');
  if (k && k.lieder && T && T.setKey) T.setKey(b64d(k.lieder));
  if (k && k.band && S && S.setBandKey) S.setBandKey(b64d(k.band));
  if (k && k.bigband && S && S.setBigKey && !t) S.setBigKey(b64d(k.bigband));
}
function openSpace(x) {
  if (!x || !x.sp) return; VIEW = { name: x.name, t: x.sp.t }; try { sessionStorage.setItem('mtSpaceView', JSON.stringify(VIEW)); } catch (e) {}
  useKeys(x.sp.t, { lieder: x.sp.lieder, band: x.sp.band }); refresh(); demoStyle();
}
function closeSpace() {
  VIEW = null; try { sessionStorage.removeItem('mtSpaceView'); } catch (e) {}
  const d = LAST && LAST.d; useKeys(d && d.t, d && d.k); refresh(); demoStyle();
}

/* ---------- Zustand ---------- */
let LAST = null; try { LAST = JSON.parse(lsGet(KK + 'D') || 'null'); } catch (e) {}
// Bereich beim Start prüfen (z. B. Master hat gestern einen fremden Bereich angesehen und die Sitzung ist vorbei)
try { if (!VIEW && LAST && LAST.d && window.SCHUL && window.SCHUL.space && window.SCHUL.space() !== (LAST.d.t || '')) useKeys(LAST.d.t, LAST.d.k); } catch (e) {}
let ME = null, ADMIN = null, AKTIV = lsGet(AK) === '1', KONTEN = null;
try { const j = JSON.parse(lsGet(KK) || 'null'); if (j && j.user) ME = j; } catch (e) {}
try { const a = lsGet(ADM); if (a && ME && ME.rolle === 'l') ADMIN = b64d(a); } catch (e) {}
try { if (ME && ME.rolle === 'd') sessionStorage.setItem('mtLehrkraftOffen', '1'); } catch (e) {}

async function fetchKonten() {
  if (!SYNC) return null;
  const r = await fetch(SYNC + '?code=' + CODE + '&t=' + Date.now(), { cache: 'no-store' });
  if (r.status === 404) return { paket: null };
  if (!r.ok) throw new Error('Der Webspace antwortet nicht (' + r.status + ').');
  const j = await r.json(); return { paket: j.paket || null };
}
function setAktiv(on) { AKTIV = !!on; if (on) lsSet(AK, '1'); else lsDel(AK); }
// Beim Start: Ist die Anmeldung eingerichtet? Gibt es meinen Zugang noch (oder wurde er gesperrt)?
async function check() {
  if (!SYNC) return;
  try {
    const f = await fetchKonten(), k = f.paket && f.paket.konten, was = AKTIV;
    const wasReg = REG; KONTEN = k || null; setAktiv(!!k); REG = !!(f.paket && f.paket.reg); REGNUR = !!(f.paket && f.paket.regNur);
    if (wasReg !== REG && was === AKTIV) { const v = MT.view(); if (v === 'lkt' && window.LK && window.LK.rerender && !document.activeElement?.closest?.('form')) window.LK.rerender(); }
    if (was !== AKTIV) { const v = MT.view(); if (v === 'lkt' && window.LK && window.LK.rerender) window.LK.rerender(); else if (v === 'lieder' || v === 'band' || v === 'chords' || v === 'bigband') MT.show(v); }
    if (ME && k && !k[await idOf(ME.user)]) { logout(); MT.toast('Dein Zugang gilt nicht mehr. Frag deine Lehrkraft nach einem neuen.'); }
    if (k) ensureDemo2().catch(e => console.warn(e));
    if (ADMIN && k && !isTest()) ensureSwitched().then(ensureDemo).then(sweepPw).then(syncListe).then(markVorab).catch(e => console.warn(e));
    refresh();
  } catch (e) { /* ohne Netz: wie zuletzt */ }
}

/* ---------- Anmelden / Abmelden ---------- */
async function login(user, code) {
  if (!SYNC) throw new Error('Für die Anmeldung braucht die App einen Webspace.');
  user = normUser(user); const raw = String(code || '').trim(), c = normCode(code);
  if (!user || !raw) throw new Error('Bitte Benutzername und Code eingeben.');
  const f = await fetchKonten(), k = f.paket && f.paket.konten;
  if (DEMO && DEMO.user && user === normUser(DEMO.user) && !(k && k[await idOf(user)])) {
    const p = await fetchDemo().catch(() => null), id = await idOf(user);
    if (p && p.demo && p.demo.id === id) { let d; try { d = await openEntry(p.demo.e, c); } catch (x) { throw new Error('Benutzername oder Code stimmt nicht.'); } if (k) { setAktiv(true); KONTEN = k; } await apply(d, user); return ME; }
  }
  if (!k) throw new Error('Die Anmeldung ist an dieser Schule noch nicht eingerichtet.');
  setAktiv(true); KONTEN = k;
  const e = k[await idOf(user)];
  const wrong = new Error('Benutzername oder Code stimmt nicht. Bitte genau so eintippen, wie es auf deinem Zettel steht.');
  if (!e) throw wrong;
  const id = await idOf(user);
  if (e.n && e.p) {
    const rec = await fetchPw(pwCode(id, e.n));
    if (rec) { let d; try { d = await openEntry(rec, raw); } catch (x) { throw new Error('Benutzername oder Passwort stimmt nicht. Passwort vergessen? Tippe auf „Passwort oder Benutzername vergessen?“ oder frag deine Lehrkraft nach einem neuen Start-Code.'); } await apply(d, user, { typ: 'p', n: e.n }); return ME; }
    if (e.x) throw wrong;
  }
  if (e.o) { let d; try { d = await openEntry(e, raw); } catch (x) { throw new Error('Benutzername oder Passwort stimmt nicht. Passwort vergessen? Tippe auf „Passwort oder Benutzername vergessen?“.'); } await apply(d, user, { typ: 'o' }); return ME; }
  if (c.length < 4) throw wrong;
  let d; try { d = await openEntry(e, c); } catch (x) { throw wrong; }
  if (e.n && e.p) { const x = new Error('Bitte wähle dein eigenes Passwort.'); x.neu = { d, user, id, n: e.n }; throw x; }
  await apply(d, user, { typ: 'c', code: c });
  return ME;
}
/* Selbst als Lehrkraft registrieren (Martin 6.12.): mit dem Kollegiums-Code, den eine Lehrkraft einmal festlegt.
   Im Feld „reg“ von schul_konten liegen die Lehrkräfte-Schlüssel, verschlüsselt mit dem Kollegiums-Code. */
const normReg = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '');
let REG = null, REGNUR = false, NEWUSER = ''; // ist ein Kollegiums-Code festgelegt? REGNUR: nur vorab angelegte Lehrkräfte (Martin 6.12.)
async function setReg(code, offen) {
  if (!ADMIN) throw new Error('Bitte als Lehrkraft anmelden.');
  if (code !== null && normReg(code).length < 6) throw new Error('Der Kollegiums-Code braucht mindestens 6 Zeichen.');
  const g = ALLE();
  const reg = code === null ? null : await makeEntryRaw(normReg(code), { k: keysFor(g, 'l'), g });
  await saveKonten(() => {}, p => { if (reg) { p.reg = reg; if (offen) delete p.regNur; else p.regNur = 1; } else { delete p.reg; delete p.regNur; } });
  REG = !!reg; REGNUR = !!reg && !offen;
  await markVorab().catch(() => {});
}
/* Vorab angelegte Lehrkräfte (noch ohne eigenes Passwort) bekommen auf dem Webspace die Markierung vb:1 (nicht „v“ – das ist der IV der Verschlüsselung). Nur solche Zugänge
   lassen sich beim ersten Mal mit Name + Kollegiums-Code übernehmen – Schüler-Zugänge und eingerichtete Zugänge nie. */
async function markVorab() {
  if (!ADMIN || isTest() || school()) return;
  const k = KONTEN || {}, todo = db().liste.filter(x => x.r === 'l' && !x.pwSet && !x.o && !x.m && k[x.id] && !k[x.id].vb && !k[x.id].o && !k[x.id].x);
  if (!todo.length) return;
  await saveKonten(kk => todo.forEach(x => { if (kk[x.id] && !kk[x.id].o && !kk[x.id].x) kk[x.id].vb = 1; }));
}
// Kandidaten für einen Namen: Benutzernamen haben die Form vorname.nachname.10–99
async function idsForName(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean), vor = translit(parts[0] || ''), nach = translit(parts.slice(1).join('-')) || 'x', out = [];
  for (let i = 10; i < 100; i++) { const u = vor + '.' + nach + '.' + i; out.push({ user: u, id: await idOf(u) }); }
  return out;
}
async function register(name, regCode, pw) {
  if (!SYNC) throw new Error('Für die Registrierung braucht die App einen Webspace.');
  name = String(name || '').trim().replace(/\s+/g, ' ');
  if (name.split(' ').length < 2) throw new Error('Bitte Vor- und Nachname eintragen.');
  if (String(pw || '').trim().length < 6) throw new Error('Das Passwort braucht mindestens 6 Zeichen.');
  const f = await fetchKonten(), p = f.paket;
  if (!p || !p.konten) throw new Error('Die Anmeldung ist an dieser Schule noch nicht eingerichtet.');
  if (!p.reg) throw new Error('An dieser Schule ist noch kein Kollegiums-Code festgelegt. Frag eine Lehrkraft, die schon einen Zugang hat.');
  let d; try { d = await openEntry(p.reg, normReg(regCode)); } catch (x) { throw new Error('Der Kollegiums-Code stimmt nicht.'); }
  if (!d.k || !d.k.admin) throw new Error('Der Kollegiums-Code ist beschädigt. Bitte neu festlegen lassen.');
  const prev = ADMIN; ADMIN = b64d(d.k.admin); KONTEN = p.konten;
  try {
    // Vom Master vorab angelegt? Dann diesen Zugang übernehmen (gleicher Benutzername), sonst – nur wenn erlaubt – neu anlegen.
    const pre = (await idsForName(name)).filter(c => p.konten[c.id] && p.konten[c.id].vb && !p.konten[c.id].o);
    for (const c of pre.slice()) { const e = p.konten[c.id]; if (e.n && e.p && await fetchPw(pwCode(c.id, e.n)).catch(() => null)) pre.splice(pre.indexOf(c), 1); }   // hat schon ein eigenes Passwort
    if (pre.length > 1) throw new Error('Zu diesem Namen gibt es mehrere vorab angelegte Zugänge. Bitte den Master fragen.');
    if (!pre.length && p.regNur) throw new Error('Für „' + name + '“ ist noch kein Lehrkräfte-Zugang angelegt (oder er ist schon eingerichtet). Bitte Namen genau so schreiben, wie der Master ihn angelegt hat, oder ihn fragen.');
    const user = pre.length ? pre[0].user : await userFor(name, new Set(db().liste.map(x => x.user))), id = await idOf(user), g = d.g || ALLE();
    const dd = { r: 'l', g, k: d.k, ps: rndHex(16) };
    const spx = pre.length && p.konten[id].sp ? await spOpen(p.konten[id].sp).catch(() => null) : null;
    if (spx) { dd.k = { admin: d.k.admin, lieder: spx.lieder, band: spx.band }; dd.t = spx.t; }
    const entry = Object.assign(await makeEntryRaw(String(pw).trim(), dd), { o: 1 }); if (spx) entry.sp = p.konten[id].sp;
    await saveKonten(k => { k[id] = entry; });
    NEWUSER = user;
    await apply(dd, user, { typ: 'o' });
    const L0 = db(); L0.liste = L0.liste.filter(x => x.id !== id); L0.liste.push(Object.assign({ name, user, code: '', g, r: 'l', id, zeit: Date.now(), upd: Date.now(), pwSet: 1, o: 1 }, spx ? { sp: spx } : {})); MT.save(); syncListe();
    return user;
  } catch (e) { if (!ME || ME.rolle !== 'l') ADMIN = prev; throw e; }
}
/* Master-Zugang (Martin 6.12.): selbst gewählter Benutzername + Passwort, gilt auf jedem Gerät, Rolle Lehrkraft mit allen Schlüsseln.
   Das Passwort tippt die Lehrkraft in der App ein – es steht nirgends im Code. Es gibt höchstens einen Master; andere Lehrkräfte
   können ihn in der Liste nicht sperren oder zurücksetzen. */
async function setMaster(user, pw, setup) {
  if (!ADMIN || (isTest() && !setup)) throw new Error('Bitte mit deinem Lehrkräfte-Zugang anmelden.');
  user = normUser(user); pw = String(pw || '').trim();
  if (user.length < 3) throw new Error('Der Benutzername braucht mindestens 3 Zeichen.');
  if (pw.length < 8) throw new Error('Das Master-Passwort braucht mindestens 8 Zeichen.');
  if (DEMO && DEMO.user && user === normUser(DEMO.user)) throw new Error('Dieser Benutzername ist schon für den Test-Zugang vergeben.');
  const id = await idOf(user), cur = (await fetchKonten()).paket, kk = (cur && cur.konten) || {};
  if (kk[id] && !kk[id].m) throw new Error('Diesen Benutzernamen gibt es schon. Bitte einen anderen wählen.');
  const g = ALLE(), dd = { r: 'l', g, k: keysFor(g, 'l'), ps: rndHex(16), m: 1 };
  const entry = Object.assign(await makeEntryRaw(pw, dd), { o: 1, m: 1 });
  await saveKonten(k => { Object.keys(k).forEach(i => { if (k[i] && k[i].m && i !== id) delete k[i]; }); k[id] = entry; });
  const d = db(); d.liste = d.liste.filter(x => !x.m && x.id !== id);
  d.liste.push({ name: '👑 Master-Zugang', user, code: '', g, r: 'l', id, zeit: Date.now(), upd: Date.now(), pwSet: 1, o: 1, m: 1 }); MT.save(); syncListe();
  return user;
}
/* Zugänge auf dem Webspace, deren Namen auf diesem Gerät fehlen (z. B. auf einem anderen Gerät angelegt, Namensliste nie abgeglichen).
   Auf dem Webspace liegt nur ein Prüfwert des Benutzernamens. Die App findet einen Zugang über den Namen wieder:
   Benutzernamen haben die Form vorname.nachname.10–99, also probiert sie alle Zahlen durch. */
let FREMD = { ids: null, sig: '' };
async function fremdIds() {
  const k = KONTEN || {}, sig = Object.keys(k).sort().join(',') + '|' + db().liste.map(x => x.id).join(',');
  if (FREMD.ids && FREMD.sig === sig) return FREMD.ids;
  const mine = new Set(db().liste.map(x => x.id)), demo = DEMO && DEMO.user ? await idOf(DEMO.user) : '';
  FREMD = { sig, ids: Object.keys(k).filter(id => !mine.has(id) && !(k[id] && k[id].m && ME && ME.m)).map(id => ({ id, demo: id === demo, m: !!(k[id] && k[id].m), o: !!(k[id] && (k[id].o || k[id].x)), p: !!(k[id] && k[id].p) })) };
  return FREMD.ids;
}
async function findUsers(q) {
  q = String(q || '').trim(); const k = KONTEN || {}, out = [];
  if (!q) return out;
  const cands = [];
  if (/\./.test(q) && !/\s/.test(q)) cands.push(normUser(q));
  else { const parts = q.split(/\s+/).filter(Boolean); const vor = translit(parts[0] || ''), nach = translit(parts.slice(1).join('-')) || 'x'; for (let i = 10; i < 100; i++) cands.push(vor + '.' + nach + '.' + i); }
  for (const u of cands) { const id = await idOf(u); if (k[id]) out.push({ user: u, id }); }
  return out;
}
async function adoptUser(name, user, id, gruppe) {
  const e = (KONTEN || {})[id]; if (!e) throw new Error('Diesen Zugang gibt es auf dem Webspace nicht mehr.');
  const g = gList(gruppe), r = gruppe === 'lehrer' ? 'l' : 's';
  const d = db(); d.liste = d.liste.filter(x => x.id !== id);
  const x = { name: name || user, user, code: '', g, r, id, zeit: Date.now(), upd: Date.now() };
  if (e.o || e.x) x.pwSet = 1; if (e.o) x.o = 1; if (e.p && e.n) { x.p = 1; x.n = e.n; }
  d.liste.push(x); MT.save(); FREMD.ids = null; syncListe(); return x;
}
function fremdHTML() {
  const f = FREMD.ids;
  if (!f) { setTimeout(() => fremdIds().then(r => { if (r.length && MT.view() === 'lkt' && window.LK && window.LK.rerender && !document.activeElement?.closest?.('form')) window.LK.rerender(); }).catch(() => {}), 0); return ''; }
  if (!f.length) return '';
  const lab = x => x.demo ? '🧪 Test-Zugang (' + esc(DEMO.user) + ')' : x.m ? '👑 Master-Zugang' : '❓ Zugang ohne Namen auf diesem Gerät' + (x.o ? ' · eigenes Passwort' : x.p ? ' · wartet auf eigenes Passwort' : '');
  return `<div class="panel" style="border-color:#b45309"><h2>🔎 ${f.length === 1 ? '1 Zugang' : f.length + ' Zugänge'} ohne Namen auf diesem Gerät</h2>
    <p class="lead" style="margin:0 0 8px">Diese Zugänge gibt es auf dem Webspace, ihre Namen wurden aber auf einem anderen Gerät angelegt. Auf dem Webspace liegen aus Datenschutzgründen keine Namen. <b>Gib den Namen (oder Benutzernamen) ein</b> – die App findet den passenden Zugang, holt ihn in deine Liste, und du kannst ihm einen neuen Code geben oder ihn sperren.</p>
    <form class="row" id="ktFind" style="align-items:center"><input type="text" id="ktFindQ" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="z. B. Anna Muster oder anna.muster.23" style="flex:1;min-width:200px;max-width:320px"><select id="ktFindG">${[['chor'], ['band'], ['bigband'], ['chor+band'], ['chor+bigband'], ['band+bigband'], ['chor+band+bigband']].map(([k]) => k.split('+')).filter(g => g.every(grpOk)).map(g => `<option value="${g.join('+')}">${esc(gNames(g, g.length > 1 ? 2 : 1))}</option>`).join('')}<option value="lehrer">🎓 Lehrkraft</option></select><button class="btn primary" type="submit">Suchen</button></form>
    <div class="plist" style="margin-top:10px">${f.map(x => `<div class="cust"><div><b>${lab(x)}</b><div class="meta" style="font-family:ui-monospace,Menlo,monospace">Kennung ${esc(x.id.slice(0, 8))}…</div></div><div class="row">${x.demo ? '' : `<button class="btn small ghost" data-ktfdel="${esc(x.id)}" type="button">⛔ Sperren</button>`}</div></div>`).join('')}</div>
    <p class="meta" style="margin:8px 0 0">Tipp: Sperren löscht den Zugang. Weißt du nicht, wem ein Zugang gehört, und braucht ihn niemand mehr, kannst du ihn so aufräumen.</p></div>`;
}
function masterHTML() {
  const m = db().liste.find(x => x.m);
  return `<div class="panel" style="border-color:#b45309"><h2>👑 Master-Zugang</h2><p class="lead" style="margin:0 0 8px">Ein Zugang mit Benutzername und Passwort deiner Wahl, der <b>auf jedem Gerät</b> gilt und alles darf: Musik verwalten, alle Zugänge sehen, sperren und zurücksetzen – auch deinen eigenen. Andere Lehrkräfte können ihn nicht sperren.</p>
    <p class="meta" style="margin:0 0 6px">${m ? `✅ Master-Zugang: <b style="font-family:ui-monospace,Menlo,monospace">${esc(m.user)}</b>. Du kannst Benutzername oder Passwort hier neu festlegen.` : 'Noch kein Master-Zugang festgelegt.'}</p>
    <form class="form" id="ktMasterForm" autocomplete="off"><input type="text" id="ktMasterU" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Benutzername (z. B. deine E-Mail-Adresse)" value="${m ? esc(m.user) : ''}" style="max-width:340px"><input type="text" id="ktMasterP" class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Master-Passwort (mind. 8 Zeichen)" style="max-width:340px"><input type="text" id="ktMasterP2" class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Passwort wiederholen" style="max-width:340px"><div class="row"><button class="btn primary" type="submit">${m ? 'Neu festlegen' : 'Master-Zugang anlegen'}</button></div></form>
    <p class="meta" style="margin:6px 0 0">Tipp: Melde dich danach einmal mit dem Master-Zugang an und hinterlege unter „Angemeldet als …“ deine E-Mail-Adresse – dann kannst du ihn per „Passwort vergessen?“ zurückholen.</p></div>`;
}
function regHTML() {
  return `<form class="form kt-reg" data-ktreg autocomplete="off"><h3 style="margin:0 0 6px">🎓 Als Lehrkraft das erste Mal anmelden</h3><p class="meta" style="margin:0 0 8px">${REGNUR ? 'Hat dich der Master angelegt? Dann gib hier deinen <b>Vor- und Nachnamen</b> (genau wie angelegt) und den <b>Kollegiums-Code</b> ein und wähle dein eigenes Passwort.' : 'Mit dem <b>Kollegiums-Code</b>, den ihr im Kollegium bekommt. Danach hast du sofort Zugriff als Lehrkraft.'}</p>
    <label>Vor- und Nachname <input type="text" data-krn autocomplete="off" placeholder="z. B. Anna Muster"></label>
    <label>Kollegiums-Code <input type="text" data-krc class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
    <label>Dein eigenes Passwort (mind. 6 Zeichen) <input type="text" data-krp1 class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
    <label>Passwort noch einmal <input type="text" data-krp2 class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
    <label>E-Mail für „Passwort vergessen“ (empfohlen) <input type="text" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" data-krm autocomplete="off" placeholder="name@schule.de"></label>
    <p class="ferr" data-krerr hidden></p><div class="row"><button class="btn primary" type="submit">Registrieren</button></div></form>`;
}
function bindReg(root, after) {
  (root || document).querySelectorAll('[data-ktreg]').forEach(f => f.onsubmit = async e => {
    e.preventDefault(); const er = f.querySelector('[data-krerr]'), b = f.querySelector('button[type=submit]'), v = s => f.querySelector(s).value;
    const bad = m => { er.textContent = m; er.hidden = false; b.disabled = false; b.textContent = 'Registrieren'; };
    if (v('[data-krp1]').trim() !== v('[data-krp2]').trim()) return bad('Die beiden Passwörter sind nicht gleich.');
    er.hidden = true; b.disabled = true; b.textContent = 'Registriere …';
    try {
      const user = await register(v('[data-krn]'), v('[data-krc]'), v('[data-krp1]'));
      const em = (f.querySelector('[data-krm]') || {}).value || ''; if (em.trim()) await setMail(em).catch(x => MT.toast('E-Mail: ' + x.message));
      f.innerHTML = `<div class="panel" style="border-color:#0e9f6e;margin:0"><h3 style="margin:0 0 6px">✅ Du bist als Lehrkraft registriert</h3><p class="lead" style="margin:0">Dein Benutzername: <b style="font-family:ui-monospace,Menlo,monospace">${esc(user)}</b><br>Bitte notieren – damit und mit deinem Passwort meldest du dich auf weiteren Geräten an.</p></div>`;
      MT.toast('Registriert! Dein Benutzername: ' + user); if (after) after(user);
    } catch (x) { bad(x.message || 'Das hat nicht geklappt. Bitte Internet prüfen.'); }
  });
}
/* ---------- „Zugang vergessen?“ per E-Mail ----------
   Die E-Mail-Adresse liegt nur in der sync.php auf dem eigenen Webspace, zusammen mit einem Wiederherstellungs-Datensatz.
   Die Mail enthält den Benutzernamen und einen Link (1 Stunde gültig), über den man ein neues Passwort festlegt. */
const mailOk = () => !!(SYNC && ME && ME.rolle !== 'd' && LAST && LAST.d && LAST.d.ps && LAST.user === ME.user);
const mailKey = async () => hex(await sha('mt-mail:' + (await idOf(LAST.user)) + ':' + LAST.d.ps));
const appUrl0 = () => location.origin + location.pathname;
async function aesR(r) { return crypto.subtle.importKey('raw', await sha('mt-reset:' + r), 'AES-GCM', false, ['encrypt', 'decrypt']); }
async function setMail(email) {
  if (!mailOk()) throw new Error('Bitte melde dich einmal neu an, dann kannst du eine E-Mail hinterlegen.');
  email = String(email || '').trim();
  const r = rndHex(16), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesR(r), te.encode(JSON.stringify(LAST))));
  const res = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code: 'mail', aktion: email ? 'mailSetzen' : 'mailLoeschen', id: await idOf(LAST.user), key: await mailKey(), email, user: LAST.user, app: appUrl0(), blob: b64e(iv) + '.' + b64e(ct), r }) });
  let j = {}; try { j = await res.json(); } catch (e) {}
  if (!res.ok || !j.ok) throw new Error(j.fehler === 'email' ? 'Das ist keine gültige E-Mail-Adresse.' : j.fehler === 'aktion' || res.status === 400 && !j.fehler ? 'Bitte die neue sync.php auf den Webspace laden.' : 'Speichern hat nicht geklappt' + (j.fehler ? ' (' + j.fehler + ')' : '') + '.');
  if (email) lsSet(KK + 'M', email); else lsDel(KK + 'M');
}
async function forgot(email) {
  const res = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code: 'mail', aktion: 'vergessen', email: String(email || '').trim() }) });
  let j = {}; try { j = await res.json(); } catch (e) {}
  if (j.fehler === 'email') throw new Error('Das ist keine gültige E-Mail-Adresse.');
  if (!res.ok || !j.ok) throw new Error('Das hat nicht geklappt. Bitte Internet prüfen.');
}
// Link aus der Mail: #neupw=…
let RESET = null;
async function redeem(tok) {
  const res = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code: 'mail', aktion: 'einloesen', token: tok }) });
  let j = {}; try { j = await res.json(); } catch (e) {}
  if (res.status === 410) throw new Error('Der Link ist abgelaufen. Bitte noch einmal „Passwort oder Benutzername vergessen?“ antippen.');
  if (!res.ok || !j.ok) throw new Error('Der Link gilt nicht mehr. Bitte noch einmal „Passwort oder Benutzername vergessen?“ antippen.');
  const [iv, ct] = j.blob.split('.');
  return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(iv) }, await aesR(j.r), b64d(ct))));
}
async function resetPw(L, pw) {
  const id = await idOf(L.user);
  if (L.typ === 'p') return setOwnPw({ d: L.d, user: L.user, id, n: L.n }, pw);
  if (L.typ === 'o') {
    const prev = ADMIN; ADMIN = b64d(L.d.k.admin);
    try { const entry = Object.assign(await makeEntryRaw(pw, L.d), { o: 1 }); await saveKonten(k => { if (!k[id]) throw new Error('Dein Zugang wurde gesperrt.'); k[id] = entry; }); }
    catch (e) { ADMIN = prev; throw e; }
    await apply(L.d, L.user, { typ: 'o' }); return ME;
  }
  throw new Error('Für diesen Zugang gibt es kein eigenes Passwort.');
}
function resetHTML() {
  if (!RESET) return '';
  if (RESET.err) return `<div class="panel" style="margin:0 0 16px;border-color:#c81e1e"><h2 style="margin:0 0 6px">🔑 Zugang wiederherstellen</h2><p class="ferr" style="margin:0">${esc(RESET.err)}</p></div>`;
  const L = RESET.L;
  if (L.typ === 'c') return `<div class="panel" style="margin:0 0 16px;border-color:#0e9f6e"><h2 style="margin:0 0 6px">🔑 Dein Zugang</h2><p class="lead" style="margin:0 0 8px">Benutzername: <b style="font-family:ui-monospace,Menlo,monospace">${esc(L.user)}</b><br>Code: <b style="font-family:ui-monospace,Menlo,monospace">${esc(L.code || '')}</b></p><button class="btn primary" type="button" data-ktrsc>Damit anmelden</button></div>`;
  return `<div class="panel" style="margin:0 0 16px;border-color:#0e9f6e"><h2 style="margin:0 0 6px">🔑 Neues Passwort festlegen</h2><p class="lead" style="margin:0 0 8px">Dein Benutzername: <b style="font-family:ui-monospace,Menlo,monospace">${esc(L.user)}</b></p>
    <form class="form" data-ktrs autocomplete="off"><label>Neues Passwort (mind. 6 Zeichen) <input type="text" data-ktr1 class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label><label>Noch einmal <input type="text" data-ktr2 class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label><p class="ferr" data-ktrerr hidden></p><div class="row"><button class="btn primary" type="submit">Passwort speichern</button></div></form></div>`;
}
function bindReset(el) {
  const c = el.querySelector('[data-ktrsc]'); if (c) c.onclick = async () => { try { const me = await login(RESET.L.user, RESET.L.code); RESET = null; MT.toast(`Hallo ${me.vorname}! Du bist angemeldet.`); refresh(); } catch (x) { MT.toast(x.message); } };
  const f = el.querySelector('[data-ktrs]'); if (f) f.onsubmit = async e => {
    e.preventDefault(); const er = f.querySelector('[data-ktrerr]'), b = f.querySelector('button[type=submit]'), a = f.querySelector('[data-ktr1]').value.trim();
    const bad = m => { er.textContent = m; er.hidden = false; b.disabled = false; b.textContent = 'Passwort speichern'; };
    if (a.length < 6) return bad('Bitte mindestens 6 Zeichen.');
    if (a !== f.querySelector('[data-ktr2]').value.trim()) return bad('Die beiden Passwörter sind nicht gleich.');
    b.disabled = true; b.textContent = 'Speichere …';
    try { await resetPw(RESET.L, a); RESET = null; MT.toast('Neues Passwort gespeichert – du bist angemeldet.'); refresh(); } catch (x) { bad(x.message); }
  };
}
async function checkResetHash() {
  const m = /[#&]neupw=([a-f0-9]{32})/.exec(location.hash); if (!m || !SYNC) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  try { RESET = { L: await redeem(m[1]) }; } catch (x) { RESET = { err: x.message }; }
  const v = MT.view(); if (v !== 'area' && v !== 'start') { try { MT.show('area'); } catch (e) {} }
  refresh(); window.scrollTo(0, 0);
}
function mailBoxHTML() {
  if (!mailOk()) return '';
  const cur = lsGet(KK + 'M') || '';
  return `<details style="margin-top:8px"><summary class="meta">✉️ ${cur ? 'E-Mail für „Passwort vergessen“: ' + esc(cur) : 'E-Mail für „Passwort vergessen“ hinterlegen (freiwillig)'}</summary>
    <form class="row" data-ktmail style="align-items:center;margin-top:6px"><input type="text" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" data-ktm value="${esc(cur)}" placeholder="name@beispiel.de" style="flex:1;min-width:200px;max-width:320px"><button class="btn small" type="submit">Speichern</button></form>
    <p class="meta" style="margin:6px 0 0">Wenn du deinen Zugang vergisst, schickt dir der Musiktrainer deinen Benutzernamen und einen Link für ein neues Passwort. Die Adresse liegt nur auf dem Webspace der Schule.${ME.rolle === 's' ? ' Du kannst auch die Adresse deiner Eltern nehmen.' : ''} Leer lassen und speichern = Adresse löschen.</p></details>`;
}
/* Master-Zugang ohne bestehenden Zugang einrichten (Martin 6.12.): Wer den Webspace verwaltet, legt dort im Ordner „daten“
   die Datei master.txt mit einem selbst gewählten Wort an. Die App sucht den Lehrkräfte-Schlüssel (dieses Gerät, hier
   angelegte Lehrkräfte-Zugänge, Test-Zugang). Findet sie ihn, bleibt alles erhalten (auch die Namensliste). Sonst erzeugt
   sie einen neuen Schlüssel und verschlüsselt die Schul-Codes mit dem Wort aus master.txt neu. */
async function masterPost(body) {
  const r = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch (e) {} return { r, j };
}
async function findAdmin(k) {
  const tries = [], keys = {};
  const take = d => { if (d && d.k) { if (d.k.lieder && !keys.lieder) keys.lieder = d.k.lieder; if (d.k.band && !keys.band) keys.band = d.k.band; if (d.k.admin) tries.push(d.k.admin); } };
  if (ADMIN) tries.push(b64e(ADMIN));
  const a = lsGet(ADM); if (a) tries.push(a);
  if (LAST && LAST.d) take(LAST.d);
  for (const x of db().liste.filter(y => y.r === 'l' && y.code)) { const e = k[x.id]; if (e && e.w) { try { take(await openEntry(e, normCode(x.code))); } catch (er) {} } }
  if (DEMO && DEMO.user && DEMO.code) {
    const e = k[await idOf(DEMO.user)]; if (e && e.w) { try { take(await openEntry(e, normCode(DEMO.code))); } catch (er) {} }
    const p = await fetchDemo().catch(() => null); if (p && p.demo && p.demo.e) { try { take(await openEntry(p.demo.e, normCode(DEMO.code))); } catch (er) {} }
  }
  return { tries: [...new Set(tries)], keys };
}
async function masterSetup(wort, user, pw, liederPw, bandPw) {
  if (!SYNC) throw new Error('Dafür braucht die App einen Webspace.');
  user = normUser(user); pw = String(pw || '').trim();
  if (user.length < 3) throw new Error('Der Benutzername braucht mindestens 3 Zeichen.');
  if (pw.length < 8) throw new Error('Das Master-Passwort braucht mindestens 8 Zeichen.');
  const t = await masterPost({ aktion: 'masterPruefen', wort });
  if (t.r.status === 404) throw new Error('Auf dem Webspace liegt keine Datei master.txt im Ordner „daten“ (oder die sync.php ist noch alt).');
  if (t.r.status === 400) throw new Error('Bitte zuerst die neue sync.php auf den Webspace laden.');
  if (!t.r.ok) throw new Error('Das Wort stimmt nicht mit der Datei master.txt überein.');
  const f = await fetchKonten(), p = f.paket && f.paket.konten ? f.paket : null, k = (p && p.konten) || {};
  const { tries, keys } = await findAdmin(k), S = window.SCHUL, T = window.TEXTT;
  // Schlüssel für Unsere Lieder / Band-Songs auf dieses Gerät holen (aus gefundenen Zugängen oder aus den alten Passwörtern)
  if (keys.lieder && T && T.setKey && !T.rawKey()) T.setKey(b64d(keys.lieder));
  if (keys.band && S && S.setBandKey && !S.rawKey('band')) S.setBandKey(b64d(keys.band));
  if (T && !T.rawKey() && String(liederPw || '').trim()) { if (!(await T.checkPw(liederPw).catch(() => false))) throw new Error('Das Passwort von „Unsere Lieder“ stimmt nicht.'); }
  if (S && !S.rawKey('band') && String(bandPw || '').trim()) { try { await S.bandUnlock(bandPw); } catch (e) { throw new Error(e.message); } }
  // 1) Lehrkräfte-Schlüssel gefunden → alles bleibt erhalten
  for (const a of tries) {
    const prev = ADMIN; ADMIN = b64d(a);
    try { await setMaster(user, pw, true); await login(user, pw); return { neu: false }; } catch (e) { ADMIN = prev; if (!/passt nicht/.test(e.message)) throw e; }
  }
  // 2) Kein Schlüssel → neuer Lehrkräfte-Schlüssel, Schul-Codes mit dem Wort aus master.txt neu verschlüsseln
  const lk = T && T.rawKey() ? b64e(T.rawKey()) : '', bk = S && S.rawKey('band') ? b64e(S.rawKey('band')) : '';
  ADMIN = crypto.getRandomValues(new Uint8Array(32));
  const g = ALLE(), kk = { admin: b64e(ADMIN) }; if (lk) kk.lieder = lk; if (bk) kk.band = bk;
  const dd = { r: 'l', g, k: kk, ps: rndHex(16), m: 1 }, id = await idOf(user);
  const entry = Object.assign(await makeEntryRaw(pw, dd), { o: 1, m: 1 });
  const np = p || { stuecke: [], v: 1, konten: {} }; delete np.liste; delete np.reg;
  Object.keys(np.konten).forEach(i => { if (np.konten[i] && np.konten[i].m) delete np.konten[i]; }); np.konten[id] = entry;
  let w = await masterPost({ code: CODE, key: await adminWrite(CODE), paket: np, masterwort: wort });
  if (!w.r.ok || !w.j.ok) { ADMIN = null; throw new Error('Speichern auf dem Webspace hat nicht geklappt' + (w.j.fehler ? ' (' + w.j.fehler + ')' : '') + '.'); }
  for (const room of ['lieder', 'band', 'bigband']) {
    const nk = await adminWrite('schul_' + room);
    w = await masterPost({ code: 'schul_' + room, key: nk, neuKey: nk, masterwort: wort });   // 400 = Raum gibt es noch nicht
  }
  const d0 = db(); d0.liste = d0.liste.filter(x => !x.m); d0.liste.push({ name: '👑 Master-Zugang', user, code: '', g, r: 'l', id, zeit: Date.now(), upd: Date.now(), pwSet: 1, o: 1, m: 1 }); MT.save();
  switched = true; KONTEN = np.konten; setAktiv(true);
  await apply(dd, user, { typ: 'o' });
  if (S && S.bigEnsure) await S.bigEnsure().catch(e => console.warn(e));   // Bigband-Schlüssel neu verpacken
  return { neu: true, lieder: !!lk, band: !!bk };
}
function masterSetupHTML() {
  return `<details class="kt-master" style="margin-top:8px"><summary class="meta" style="cursor:pointer">👑 Master-Zugang einrichten (für die Person, die den Webspace verwaltet)</summary>
    <p class="meta" style="margin:6px 0">So geht's: Lege auf dem Webspace im Ordner <b>musiktrainer/daten</b> (neben der sync.php) eine Textdatei <b>master.txt</b> an und schreibe ein Wort mit mindestens 6 Zeichen hinein. Trage das Wort hier ein, dazu Benutzername und Passwort für deinen Master-Zugang. Danach die Datei master.txt wieder löschen.</p>
    <form class="form" data-ktmaster autocomplete="off"><input type="text" class="pwdots" data-kmw autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Wort aus master.txt" style="max-width:340px"><input type="text" data-kmu autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Benutzername für den Master-Zugang" style="max-width:340px"><input type="text" class="pwdots" data-kmp autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Master-Passwort (mind. 8 Zeichen)" style="max-width:340px"><input type="text" class="pwdots" data-kmp2 autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Passwort wiederholen" style="max-width:340px"><p class="meta" style="margin:4px 0 0">Falls die App deinen bisherigen Lehrkräfte-Zugang nicht findet, braucht sie zusätzlich die alten gemeinsamen Passwörter, damit du „Unsere Lieder“ und „Unsere Band-Songs“ weiter öffnen kannst:</p><input type="text" class="pwdots" data-kml autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Lieder-Passwort (falls bekannt)" style="max-width:340px"><input type="text" class="pwdots" data-kmb autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Band-Passwort (falls bekannt)" style="max-width:340px"><div class="row"><button class="btn" type="submit">👑 Master-Zugang einrichten</button></div><p class="ferr" data-kmerr hidden></p></form></details>`;
}
function forgotHTML() {
  return `<details class="kt-forgot" style="margin-top:10px"><summary><b style="font-size:15px">🔑 Passwort oder Benutzername vergessen?</b></summary><form class="row" data-ktfg style="align-items:center;margin-top:6px"><input type="text" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" data-ktfm placeholder="Deine hinterlegte E-Mail-Adresse" style="flex:1;min-width:200px;max-width:320px"><button class="btn small" type="submit">Mail schicken</button></form><p class="meta" data-ktfmsg style="margin:6px 0 0">Klappt nur, wenn du vorher eine E-Mail hinterlegt hast. Sonst hilft dir deine Lehrkraft.</p></details>`;
}
function bindMail(root) {
  (root || document).querySelectorAll('[data-ktmaster]').forEach(f => f.onsubmit = async e => { e.preventDefault(); const q = s => f.querySelector(s), er = q('[data-kmerr]'), b = q('button'); er.hidden = true;
    if (q('[data-kmp]').value.trim() !== q('[data-kmp2]').value.trim()) { er.textContent = 'Die beiden Passwörter sind nicht gleich.'; er.hidden = false; return; }
    b.disabled = true; b.textContent = 'Einen Moment …';
    try { const r = await masterSetup(q('[data-kmw]').value, q('[data-kmu]').value, q('[data-kmp]').value, q('[data-kml]').value, q('[data-kmb]').value); MODE = ''; setSkip(false);
      MT.toast(r.neu ? 'Master-Zugang eingerichtet. Neuer Lehrkräfte-Schlüssel: Bisherige Lehrkräfte-Zugänge gelten nicht mehr, Schüler-Zugänge bleiben.' + (r.lieder ? '' : ' Für „Unsere Lieder“ fehlt noch das alte Passwort – bitte nochmal mit dem Passwort einrichten.') : 'Master-Zugang eingerichtet – alle bisherigen Zugänge bleiben erhalten. Bitte jetzt master.txt löschen.'); refresh();
    } catch (x) { er.textContent = x.message; er.hidden = false; b.disabled = false; b.textContent = '👑 Master-Zugang einrichten'; } });
  (root || document).querySelectorAll('[data-ktmail]').forEach(f => f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('button'); b.disabled = true; try { const v = f.querySelector('[data-ktm]').value; await setMail(v); MT.toast(v.trim() ? 'E-Mail gespeichert.' : 'E-Mail gelöscht.'); fillBoxes(); } catch (x) { MT.toast(x.message); b.disabled = false; } });
  (root || document).querySelectorAll('[data-ktfg]').forEach(f => f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('button'), msg = f.parentNode.querySelector('[data-ktfmsg]'); b.disabled = true; try { await forgot(f.querySelector('[data-ktfm]').value); msg.textContent = 'Wenn diese Adresse hinterlegt ist, kommt gleich eine Mail mit deinem Benutzernamen und einem Link (auch im Spam-Ordner nachsehen).'; } catch (x) { msg.textContent = x.message; } b.disabled = false; });
}
async function setOwnPw(neu, pw) {
  const code = pwCode(neu.id, neu.n), entry = await makeEntryRaw(pw, neu.d);
  const r = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code, key: await pwWrite(code, neu.d.ps || ''), paket: { stuecke: [], v: 1, pw: entry } }) });
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok || !j.ok) throw new Error('Das Passwort konnte nicht gespeichert werden' + (j.fehler ? ' (' + j.fehler + ')' : '') + '. Bitte Internet prüfen.');
  await apply(neu.d, neu.user, { typ: 'p', n: neu.n }); return ME;
}
async function apply(d, user, extra) {
  if (d.r !== 'd') { LAST = Object.assign({ d, user }, extra || {}); lsSet(KK + 'D', JSON.stringify(LAST)); }
  const first = user.split('.')[0] || user;
  ME = { user, vorname: first.charAt(0).toUpperCase() + first.slice(1), rolle: d.r === 'l' ? 'l' : d.r === 'd' ? 'd' : 's', g: Array.isArray(d.g) ? d.g : [] }; if (d.m && d.r === 'l') ME.m = 1;
  lsSet(KK, JSON.stringify(ME));
  VIEW = null; try { sessionStorage.removeItem('mtSpaceView'); } catch (e) {}
  if (window.SCHUL && window.SCHUL.setSpace) window.SCHUL.setSpace(d.r === 'd' ? '' : d.t || '');
  if (d.k && d.k.lieder && window.TEXTT && window.TEXTT.setKey) window.TEXTT.setKey(b64d(d.k.lieder));
  if (d.k && d.k.band && window.SCHUL && window.SCHUL.setBandKey) window.SCHUL.setBandKey(b64d(d.k.band));
  if (d.k && d.k.bigband && window.SCHUL && window.SCHUL.setBigKey) window.SCHUL.setBigKey(b64d(d.k.bigband));
  if (ME.rolle === 'd') try { sessionStorage.setItem('mtLehrkraftOffen', '1'); } catch (e) {}
  if (ME.rolle === 'l' && d.k && d.k.admin) { ADMIN = b64d(d.k.admin); lsSet(ADM, d.k.admin); try { sessionStorage.setItem('mtLehrkraftOffen', '1'); } catch (e) {} }
  if (ADMIN) setTimeout(() => syncListe(), 0);
  refresh(); if (d.r !== 'd') setTimeout(() => ensureDemo2().catch(() => {}), 0);
  if (window.SCHUL) { if (window.SCHUL.rawKey('lieder')) window.SCHUL.load('lieder', true).catch(() => {}); if (window.SCHUL.bandOpen()) window.SCHUL.load('band', true).catch(() => {}); if (window.SCHUL.bigOpen()) window.SCHUL.load('bigband', true).catch(() => {}); else if (ADMIN && window.SCHUL.bigEnsure) setTimeout(() => window.SCHUL.bigEnsure().then(() => window.SCHUL.load('bigband', true)).catch(() => {}), 0); }
}
function logout() {
  const wasL = ME && (ME.rolle === 'l' || ME.rolle === 'd');
  ME = null; ADMIN = null; LAST = null; lsDel(KK); lsDel(ADM); lsDel(KK + 'D'); lsDel(KK + 'M');
  VIEW = null; try { sessionStorage.removeItem('mtSpaceView'); } catch (e) {} if (window.SCHUL && window.SCHUL.setSpace) window.SCHUL.setSpace('');
  if (window.TEXTT && window.TEXTT.forgetKey) window.TEXTT.forgetKey();
  if (window.SCHUL && window.SCHUL.bandForget) window.SCHUL.bandForget();
  if (window.SCHUL && window.SCHUL.bigForget) window.SCHUL.bigForget();
  if (wasL) try { sessionStorage.removeItem('mtLehrkraftOffen'); } catch (e) {}
  refresh();
}
const teacherSession = () => { try { return sessionStorage.getItem('mtLehrkraftOffen') === '1'; } catch (e) { return false; } };
// Darf dieses Gerät das Modul sehen? (vor der Einrichtung: wie bisher mit Passwort)
function sichtbar(modul) {
  if (!AKTIV) return modul !== 'bigband' || teacherSession();
  if (ME && (ME.rolle === 'l' || ME.rolle === 'd')) return true;
  if (teacherSession()) return true;
  return !!(ME && ME.g.includes(modul === 'band' || modul === 'bigband' ? modul : 'chor'));
}

/* ---------- Anmelde-Formular (Startseite, Unsere Lieder, Band, Lehrerverwaltung) ---------- */
let FN = 0;
function loginHTML(title, text) {
  const n = ++FN;
  return `<div class="panel kt-login" style="border-color:#2563c9">${title === '' ? '' : `<h2>${title || '🔑 Anmelden'}</h2>`}<p class="lead" style="margin:0 0 10px">${text || 'Mit deinem Benutzernamen und deinem Code von deiner Lehrkraft.'}${school() ? ' Auf diesem Leihgerät meldest du dich jedes Mal neu an.' : ' Auf deinem eigenen Gerät nur einmal.'}</p>
    <form class="form" data-ktform="${n}" autocomplete="off"><label>Benutzername <input type="text" data-ktu autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="vorname.nachname.12"></label>
    <label>Code oder Passwort <input type="text" data-ktc class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Start-Code (ABCD-1234) oder dein Passwort"></label>
    <p class="ferr" data-kterr hidden></p><div class="row"><button class="btn primary" type="submit">Anmelden</button></div></form>${SYNC ? forgotHTML() + masterSetupHTML() : ''}</div>`;
}
function bindLogin(root, after) {
  bindMail(root);
  (root || document).querySelectorAll('[data-ktform]').forEach(f => f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('button[type=submit]'), er = f.querySelector('[data-kterr]');
    er.hidden = true; b.disabled = true; b.textContent = 'Prüfe …';
    const hello = me => MT.toast(me.rolle === 'l' ? `Hallo ${me.vorname}! Du bist als Lehrkraft angemeldet.` : me.rolle === 'd' ? 'Demo-Zugang: Du kannst dir alles ansehen, aber nichts ändern.' : `Hallo ${me.vorname}! Du bist angemeldet.`);
    try { const me = await login(f.querySelector('[data-ktu]').value, f.querySelector('[data-ktc]').value); hello(me); if (after) after(me); }
    catch (x) {
      if (x.neu) return choosePw(f, x.neu, me => { hello(me); if (after) after(me); });
      er.textContent = x.message || 'Das hat nicht geklappt. Bitte Internet prüfen.'; er.hidden = false; b.disabled = false; b.textContent = 'Anmelden'; }
  });
}
// Kasten auf der Startseite
// Erstes Anmelden mit Start-Code: eigenes Passwort wählen
function choosePw(f, neu, done) {
  const first = neu.user.split('.')[0] || neu.user;
  f.innerHTML = `<p class="lead" style="margin:0 0 8px">Willkommen, <b>${esc(first.charAt(0).toUpperCase() + first.slice(1))}</b>! Wähle jetzt <b>dein eigenes Passwort</b> (mindestens 6 Zeichen). Danach meldest du dich nur noch damit an – der Start-Code gilt dann nicht mehr.</p>
    <label>Neues Passwort <input type="text" data-ktp1 class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
    <label>Noch einmal <input type="text" data-ktp2 class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
    <p class="ferr" data-kterr hidden></p><div class="row"><button class="btn primary" type="submit">Passwort speichern</button></div>`;
  const p1 = f.querySelector('[data-ktp1]'); if (p1) p1.focus();
  f.onsubmit = async e => {
    e.preventDefault(); const er = f.querySelector('[data-kterr]'), b = f.querySelector('button[type=submit]');
    const a = f.querySelector('[data-ktp1]').value.trim(), c = f.querySelector('[data-ktp2]').value.trim();
    const bad = m => { er.textContent = m; er.hidden = false; };
    if (a.length < 6) return bad('Bitte mindestens 6 Zeichen.');
    if (a !== c) return bad('Die beiden Passwörter sind nicht gleich.');
    er.hidden = true; b.disabled = true; b.textContent = 'Speichere …';
    try { done(await setOwnPw(neu, a)); MT.toast('Dein Passwort ist gespeichert.'); }
    catch (x) { bad(x.message); b.disabled = false; b.textContent = 'Passwort speichern'; }
  };
}
// Kasten auf der Startseite: Anmelden · Registrieren · Ohne Anmeldung weiter
const SKIP = 'mtKontoOhne' + LEER;
const skipped = () => { try { return (school() ? sessionStorage : localStorage).getItem(SKIP) === '1'; } catch (e) { return false; } };
const setSkip = on => { try { const st = school() ? sessionStorage : localStorage; if (on) st.setItem(SKIP, '1'); else st.removeItem(SKIP); } catch (e) {} };
let MODE = '';
const SHOW_ALWAYS = !!(window.EINSTELLUNGEN || {}).anmeldungZeigen; // sonst erst, wenn die Benutzerverwaltung eingerichtet ist
function boxHTML() {
  if (RESET) return resetHTML();
  if (!SYNC || (!AKTIV && !ME && !SHOW_ALWAYS)) return '';
  if (ME) return `<div class="panel" style="margin:0 0 16px;border-color:#0e9f6e">${NEWUSER === ME.user ? `<p class="lead" style="margin:0 0 8px">🎉 Du bist als Lehrkraft registriert. <b>Bitte notiere deinen Benutzernamen:</b> <b style="font-family:ui-monospace,Menlo,monospace">${esc(ME.user)}</b> – damit und mit deinem Passwort meldest du dich auf weiteren Geräten an.</p>` : ''}<div class="row" style="justify-content:space-between;align-items:center"><span>✅ Angemeldet als <b>${esc(ME.user)}</b>${isTest() ? ' (Test-Zugang)' : ME.m ? ' (Master)' : ME.rolle === 'l' ? ' (Lehrkraft)' : ME.rolle === 'd' ? ' (Demo – nur ansehen)' : ME.g.length ? ' · ' + gNames(ME.g) : ''}</span><button class="btn small ghost" type="button" data-ktout>Abmelden</button></div>${mailBoxHTML()}</div>`;
  if (skipped() && !MODE) return `<div class="row" style="margin:0 0 12px;justify-content:flex-end"><span class="meta">Ohne Anmeldung ·</span><button class="btn small ghost" type="button" data-ktmode="login">🔑 Anmelden</button></div>`;
  const btn = (m, t) => `<button type="button" class="btn${MODE === m ? ' primary' : ''}" data-ktmode="${m}">${t}</button>`;
  let h = `<div class="panel" style="margin:0 0 16px;border-color:#2563c9"><h2 style="margin:0 0 6px">🔑 Anmelden</h2><p class="lead" style="margin:0 0 10px">Mit deinem Zugang siehst du auch die Musik deiner Lehrkraft (Chor, Band oder Bigband). Alles andere kannst du auch ohne Anmeldung üben.</p>
    <div class="row" style="gap:8px">${btn('login', '🔑 Anmelden')}${btn('reg', '📝 Registrieren')}<button type="button" class="btn ghost" data-ktskip>Ohne Anmeldung weiter →</button></div>`;
  if (MODE === 'login') h += loginHTML('', AKTIV ? ' ' : 'Die Anmeldung wird gerade an deiner Schule eingerichtet. Wenn du schon einen Zugang hast, gib ihn hier ein.').replace('class="panel kt-login"', 'class="kt-login" style="margin-top:12px"');
  if (MODE === 'reg') h += `<div style="margin-top:12px"><p class="lead" style="margin:0 0 8px"><b>Schülerinnen und Schüler:</b> Deinen Zugang (Benutzername und Code) bekommst du von deiner Lehrkraft. Selbst registrieren geht nicht – so bleiben eure Namen nur bei der Lehrkraft und nicht im Internet.</p><p class="lead" style="margin:0 0 8px"><b>Lehrkräfte:</b> ${REG ? 'Registriere dich hier mit dem Kollegiums-Code.' : 'Deinen Zugang legt die Lehrkraft an, die den Musiktrainer an eurer Schule verwaltet. Frag sie danach.'}</p>${REG ? regHTML() : ''}</div>`;
  return h + '</div>';
}
function fillBoxes() {
  document.querySelectorAll('.ktBox').forEach(el => {
    el.innerHTML = boxHTML(); if (RESET) bindReset(el);
    el.querySelectorAll('[data-ktmode]').forEach(b => b.onclick = () => { MODE = MODE === b.dataset.ktmode && !skipped() ? '' : b.dataset.ktmode; fillBoxes(); const u = el.querySelector('[data-ktu]'); if (u) u.focus(); });
    const sk = el.querySelector('[data-ktskip]'); if (sk) sk.onclick = () => { setSkip(true); MODE = ''; fillBoxes(); };
    const lk = el.querySelector('[data-ktlk]'); if (lk) lk.onclick = () => { MODE = ''; if (window.LK && window.LK.openUsers) window.LK.openUsers(); else MT.show('lkt'); };
    const o = el.querySelector('[data-ktout]'); if (o) o.onclick = () => { if (!o.dataset.sure) { o.dataset.sure = 1; o.textContent = 'Wirklich abmelden?'; return; } logout(); MT.toast('Abgemeldet.'); };
    bindLogin(el, () => { MODE = ''; setSkip(false); refresh(); }); bindMail(el);
    bindReg(el, () => { setSkip(false); MODE = ''; refresh(); });
  });
}
// Module ein-/ausblenden
function refresh() {
  fillBoxes(); try { demoStyle(); } catch (e) {}
  const hide = (sel, on) => document.querySelectorAll(sel).forEach(el => { if (on) el.dataset.ktHidden = '1'; else delete el.dataset.ktHidden; });
  hide('#homeSongs', !sichtbar('lieder'));
  hide('#v-home [data-go="band"]', !sichtbar('band'));
  hide('#v-home [data-go="bigband"]', !sichtbar('bigband'));
  let st = $('#ktStyle'); if (!st) { st = document.createElement('style'); st.id = 'ktStyle'; st.textContent = '[data-kt-hidden]{display:none!important}'; document.head.appendChild(st); }
  if (window.TEXTT && window.TEXTT.refresh) try { window.TEXTT.refresh(); } catch (e) {}
}

/* ================= Benutzerverwaltung (Lehrkräfte) ================= */
const V = { gEdit: null, eigen: false, tab: 'list', gruppe: 'chor', rolle: 's', text: '', busy: '', err: '', neu: null, filter: '' };
const db = () => { const d = MT.db(); if (!d.konten || !Array.isArray(d.konten.liste)) d.konten = { liste: [] }; return d.konten; };
async function saveKonten(mutate, mutateP) {
  if (!ADMIN) throw new Error('Bitte als Lehrkraft anmelden.');
  const f = await fetchKonten(), p = f.paket && f.paket.konten ? f.paket : { stuecke: [], v: 1, konten: {} };
  await mutate(p.konten); if (mutateP) await mutateP(p);
  const r = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code: CODE, key: await adminWrite(CODE), paket: p }) });
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (r.status === 409) throw new Error('Dein Lehrkräfte-Zugang passt nicht zur Benutzerverwaltung auf dem Webspace.');
  if (!r.ok || !d.ok) throw new Error('Speichern auf dem Webspace hat nicht geklappt' + (d.fehler ? ' (' + d.fehler + ')' : '') + '. Bitte Internet prüfen.');
  KONTEN = p.konten; setAktiv(true);
}
const makeEntry = (code, data) => makeEntryRaw(normCode(code), data);
/* Namensliste zwischen den Geräten der Lehrkräfte abgleichen (Martin 5.12.): verschlüsselt mit einem Schlüssel aus dem
   Lehrkräfte-Schlüssel – lesen können sie nur angemeldete Lehrkräfte, auf dem Webspace ist nichts lesbar. */
async function listKey() { return crypto.subtle.importKey('raw', await sha('mt-liste:', ADMIN), 'AES-GCM', false, ['encrypt', 'decrypt']); }
async function encList(list) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await listKey(), te.encode(JSON.stringify(list)))); return b64e(iv) + '.' + b64e(ct); }
async function decList(s) { const [iv, ct] = String(s).split('.'); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(iv) }, await listKey(), b64d(ct)))); }
let listing = false;
async function syncListe() {
  if (!ADMIN || school() || listing || isTest()) return; listing = true;
  try {
    const f = await fetchKonten(), p = f.paket; if (!p || !p.konten) return;
    let remote = []; if (p.liste) { try { remote = await decList(p.liste); } catch (e) { remote = []; } }
    const t = x => x.upd || x.zeit || 0, map = new Map();
    for (const x of [...remote, ...db().liste]) { if (!x || !x.id || !p.konten[x.id]) continue; const o = map.get(x.id); if (!o || t(x) > t(o)) map.set(x.id, x); }
    const merged = [...map.values()].sort((a, b) => (a.zeit || 0) - (b.zeit || 0));
    const sig = l => JSON.stringify(l.map(x => [x.id, t(x), x.code, !!x.pwSet]));
    const localChanged = sig(merged) !== sig(db().liste);
    if (localChanged) { db().liste = merged; MT.save(); }
    if (sig(merged) !== sig(remote)) {
      p.liste = await encList(merged);
      await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code: CODE, key: await adminWrite(CODE), paket: p }) });
    }
    if (localChanged && MT.view() === 'lkt' && window.LK && window.LK.rerender) window.LK.rerender();
  } catch (e) { console.warn(e); } finally { listing = false; }
}
async function makeEntryRaw(secret, data) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const w = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pwAes(secret, salt, ITER), te.encode(JSON.stringify(data))));
  return { s: b64e(salt), i: ITER, v: b64e(iv), w: b64e(w) };
}
function keysFor(g, rolle) {
  const k = {};
  const lk = window.TEXTT && window.TEXTT.rawKey ? window.TEXTT.rawKey() : null, bk = window.SCHUL ? window.SCHUL.rawKey('band') : null;
  if ((g.includes('chor') || rolle === 'l') && lk) k.lieder = b64e(lk);
  if ((g.includes('band') || rolle === 'l') && bk) k.band = b64e(bk);
  const gk = window.SCHUL && window.SCHUL.rawKey ? window.SCHUL.rawKey('bigband') : null;
  if ((g.includes('bigband') || rolle === 'l') && gk) k.bigband = b64e(gk);
  if (rolle === 'l') k.admin = b64e(ADMIN);
  return k;
}
// Benutzername: vorname.nachname.Zahl (eindeutig)
async function userFor(name, taken) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  const vor = translit(parts[0] || 'name'), nach = translit(parts.slice(1).join('-')) || 'x';
  for (let i = 0; i < 60; i++) {
    const u = vor + '.' + nach + '.' + (10 + Math.floor(Math.random() * 90));
    if (taken.has(u)) continue;
    const id = await idOf(u); if (KONTEN && KONTEN[id]) continue;
    taken.add(u); return u;
  }
  throw new Error('Für „' + name + '“ ist kein Benutzername mehr frei.');
}
async function addPeople(names, g, rolle, onp, eigen, bereich) {
  eigen = rolle === 'l' || !!eigen;
  if (g.includes('chor') && !(window.TEXTT && window.TEXTT.rawKey())) throw new Error('Bitte zuerst einmal das Passwort von „Unsere Lieder“ eintragen (Verwaltung), damit die App den Schlüssel für den Chor hat.');
  if (g.includes('band') && !(window.SCHUL && window.SCHUL.rawKey('band'))) await ensureBandKey();
  if (g.includes('bigband') && window.SCHUL && window.SCHUL.bigEnsure && (!window.SCHUL.rawKey('bigband') || !BIGOK)) { await window.SCHUL.bigEnsure(); BIGOK = true; }
  const f = await fetchKonten(); KONTEN = (f.paket && f.paket.konten) || {};
  const taken = new Set(db().liste.map(x => x.user)), out = [];
  for (let i = 0; i < names.length; i++) {
    const name = names[i], user = await userFor(name, taken), code = newCode();
    const n = rndHex(4), ps = rndHex(16), sp = rolle === 'l' && bereich ? newSpace() : null, t = curSpace();
    const data = { r: rolle, g, k: keysFor(g, rolle), ps }; if (sp) { data.k = { admin: b64e(ADMIN), lieder: sp.lieder, band: sp.band }; data.t = sp.t; } else if (t) data.t = t;
    const entry = await makeEntry(code, data);
    if (eigen) Object.assign(entry, { n, p: 1 }); if (rolle === 'l') entry.vb = 1; if (sp) entry.sp = await spWrap(sp);
    out.push(Object.assign({ name, user, code, g: g.slice(), r: rolle, id: await idOf(user), zeit: Date.now(), entry }, eigen ? { n, ps, p: 1 } : {}, t ? { t } : {}, sp ? { sp } : {}));
    if (onp) onp(i + 1, names.length);
    await new Promise(r => setTimeout(r, 0));
  }
  await saveKonten(k => out.forEach(x => { k[x.id] = x.entry; }));
  out.forEach(x => { delete x.entry; db().liste.push(x); }); MT.save(); syncListe();
  return out;
}
let BIGOK = false;
// Gruppen eines Schüler-Zugangs ändern (z. B. Bigband dazu). Mit bekanntem Code bleibt der Code gleich;
// hat die Person schon ein eigenes Passwort, geht es nur mit neuem Code (den Zugang kann nur sie selbst entschlüsseln).
async function setGroups(id, g) {
  const x = db().liste.find(y => y.id === id); if (!x || x.r === 'l') return null;
  if (!g.length) throw new Error('Bitte mindestens eine Gruppe wählen.');
  if (g.includes('chor') && !(window.TEXTT && window.TEXTT.rawKey())) throw new Error('Bitte zuerst einmal das Passwort von „Unsere Lieder“ eintragen (Verwaltung).');
  if (g.includes('band') && !(window.SCHUL && window.SCHUL.rawKey('band'))) await ensureBandKey();
  if (g.includes('bigband') && window.SCHUL && window.SCHUL.bigEnsure && (!window.SCHUL.rawKey('bigband') || !BIGOK)) { await window.SCHUL.bigEnsure(); BIGOK = true; }
  const f = await fetchKonten(); KONTEN = (f.paket && f.paket.konten) || {};
  const e = KONTEN[id]; let d = null;
  if (e && !e.o && !e.x && x.code) try { d = await openEntry(e, normCode(x.code)); } catch (er) { d = null; }
  if (!d) { x.g = g.slice(); MT.save(); await newCodeFor(id); return { neu: true }; }
  const entry = await makeEntry(x.code, Object.assign({}, d, { g, k: keysFor(g, x.r) }));
  if (e.n && e.p) Object.assign(entry, { n: e.n, p: 1 });
  await saveKonten(k => { k[id] = entry; }); x.g = g.slice(); x.upd = Date.now(); MT.save(); syncListe();
  return { neu: false };
}
async function removePeople(ids) {
  await saveKonten(k => ids.forEach(id => { delete k[id]; }));
  for (const x of db().liste.filter(y => ids.includes(y.id))) await wipePw(x);
  const d = db(); d.liste = d.liste.filter(x => !ids.includes(x.id)); MT.save(); syncListe();
}
async function newCodeFor(id) {
  const x = db().liste.find(y => y.id === id); if (!x) return;
  const old = Object.assign({}, x), code = newCode(), ps = rndHex(16), n = rndHex(4), entry = await makeEntry(code, { r: x.r, g: x.g, k: keysFor(x.g, x.r), ps });
  if (x.p) Object.assign(entry, { n, p: 1 });
  await saveKonten(k => { k[x.id] = entry; }); x.code = code; x.ps = ps; if (x.p) x.n = n; x.pwSet = 0; delete x.o; x.upd = Date.now(); MT.save(); syncListe();
  await wipePw(old);
}
async function ensureBandKey() {
  const S = window.SCHUL; if (!S) throw new Error('Band-Bereich fehlt.');
  if (S.rawKey('band')) return;
  if (await S.bandExists()) throw new Error('Für „Unsere Band-Songs“ gibt es schon ein Band-Passwort. Bitte es einmal unter Verwaltung eintragen, dann geht es weiter.');
  S.setBandKey(crypto.getRandomValues(new Uint8Array(32)));
}
// Erste Einrichtung: Lehrkräfte-Schlüssel erzeugen, eigenen Zugang anlegen, Schul-Bibliothek auf Lehrkräfte-Schlüssel umstellen
async function setup(name) {
  const S = window.SCHUL;
  if (LIEDER_ON && !(window.TEXTT && window.TEXTT.rawKey())) throw new Error('Bitte zuerst unter Verwaltung das Passwort von „Unsere Lieder“ eintragen.');
  if (window.BAND) await ensureBandKey();
  const f = await fetchKonten(); if (f.paket && f.paket.konten) throw new Error('Die Benutzerverwaltung ist schon eingerichtet. Bitte mit deinem Lehrkräfte-Zugang anmelden.');
  ADMIN = crypto.getRandomValues(new Uint8Array(32));
  let x;
  try { [x] = await addPeople([name], ['chor', 'band'].filter(grpOk), 'l'); }
  catch (e) { ADMIN = null; throw e; }
  // gleich selbst anmelden
  await apply({ r: 'l', g: x.g, k: keysFor(x.g, 'l'), ps: x.ps }, x.user, { typ: 'p', n: x.n });
  await ensureSwitched();
  await ensureDemo().catch(e => console.warn(e));
  return x;
}
// Schul-Bibliothek: ab jetzt schreiben nur Lehrkräfte (Schreibschlüssel aus dem Lehrkräfte-Schlüssel)
let switched = false;
async function ensureSwitched() {
  const S = window.SCHUL; if (switched || !S || !ADMIN || inSpace()) return;
  for (const room of ['lieder', 'band']) { const raw = S.rawKey(room); if (raw) await S.switchWriteKey(room, raw, await adminWrite('schul_' + room)); }
  if (S.bigEnsure && SYNC) await S.bigEnsure().catch(e => console.warn(e));
  switched = true;
}

/* ---------- Demo-Zugang (z. B. Musik / Musik): sieht alles, darf nichts ändern ----------
   Der Zugang enthält nur die Lese-Schlüssel für „Unsere Lieder“ und „Unsere Band-Songs“, aber KEINEN Lehrkräfte-Schlüssel.
   Damit lehnt der Webspace (sync.php) jedes Schreiben in Schul-Bibliothek und Benutzerverwaltung ab. Zusätzlich sperrt die App
   in der Lehrerverwaltung alle Knöpfe zum Hochladen, Ändern und Löschen und schickt nichts an den Webspace. */
const isDemo = () => !!(ME && ME.rolle === 'd');
// Test-Zugang mit vollen Rechten (demoZugang.voll): darf alles, nur die Benutzerverwaltung bleibt gesperrt (Martins Wunsch)
const isTest = () => !!(ME && DEMO && DEMO.user && ME.rolle === 'l' && ME.user === normUser(DEMO.user));
const demoId = () => DEMO && DEMO.user ? idOf(DEMO.user) : null;
const demoRolle = () => DEMO && DEMO.voll ? 'l' : 'd';
const demoSig = () => { const r = demoRolle(), k = keysFor(ALLE(), r); return [DEMO.user, DEMO.code, k.lieder || '', k.band || '', r].join('|'); };
/* Demo-Zugang ohne Lehrkräfte-Gerät: Jedes Gerät, das den Schlüssel von „Unsere Lieder“ hat (Lehrkraft, angemeldete Schüler,
   altes Lieder-Passwort), legt den Demo-Eintrag unter dem Code „schul_demo“ an, falls er fehlt. Schreiben darf dort nur,
   wer den Lieder-Schlüssel kennt. Der Eintrag enthält nur Lese-Schlüssel, nie den Lehrkräfte-Schlüssel. */
const DEMO_CODE = 'schul_demo';
async function fetchDemo() { const r = await fetch(SYNC + '?code=' + DEMO_CODE + '&t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); return j.paket || null; }
async function demoWrite() { const lk = window.TEXTT && window.TEXTT.rawKey ? window.TEXTT.rawKey() : null; return lk ? hex(await sha('mt-demo:', lk)) : null; }
let demo2Run = false;
async function ensureDemo2(force) {
  if (!SYNC || !DEMO || !DEMO.user || !DEMO.code || isDemo() || inSpace() || (demo2Run && !force)) return;
  const key = await demoWrite(); if (!key) return; demo2Run = true;
  const k = keysFor(ALLE(), 'd'), nk = Object.keys(k).length, sig = hex(await sha([DEMO.user, DEMO.code, k.lieder || '', k.band || ''].concat(k.bigband ? [k.bigband] : []).join('|'))).slice(0, 24);
  const p = await fetchDemo().catch(() => null);
  if (p && p.aus) return;
  const have = p && p.demo && p.sig;
  if (have && p.sig === sig) return;
  if (have && p.nk >= nk && !force) return; // jemand mit mehr Schlüsseln hat ihn schon angelegt
  const entry = await makeEntry(DEMO.code, { r: 'd', g: ALLE(), k });
  await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code: DEMO_CODE, key, paket: { stuecke: [], v: 1, sig, nk, demo: { id: await idOf(DEMO.user), e: entry } } }) }).catch(() => {});
}
async function demoAusSetzen(aus) {
  const key = await demoWrite(); if (!key) return;
  const p = (await fetchDemo().catch(() => null)) || { stuecke: [], v: 1 };
  if (aus) { p.aus = 1; delete p.demo; delete p.sig; } else delete p.aus;
  await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code: DEMO_CODE, key, paket: p }) }).catch(() => {});
  if (!aus) await ensureDemo2(true);
}
async function ensureDemo() {
  if (!DEMO || !DEMO.user || !DEMO.code || !ADMIN || school() || inSpace()) return;
  const d = db(); if (d.demoAus) return;
  const id = await demoId(), sig = demoSig(), f = await fetchKonten(), k = (f.paket && f.paket.konten) || {};
  if (k[id] && d.demoSig === sig) return;
  const oldUser = d.demoSig ? d.demoSig.split('|')[0] : '', oldId = oldUser && normUser(oldUser) !== normUser(DEMO.user) ? await idOf(oldUser) : null;
  const r = demoRolle(), entry = await makeEntry(DEMO.code, { r, g: ALLE(), k: keysFor(ALLE(), r) });
  await saveKonten(kk => { kk[id] = entry; if (oldId) delete kk[oldId]; }); d.demoSig = sig; MT.save();
}
// Hat jemand sein eigenes Passwort gewählt, entfernt die Lehrkräfte-App den Start-Code-Eintrag vom Webspace (Start-Code verfällt)
let sweeping = false;
async function sweepPw() {
  if (sweeping || !ADMIN || school()) return; sweeping = true;
  try {
    const todo = db().liste.filter(x => x.p && x.n && !x.pwSet).slice(0, 60), done = [];
    for (const x of todo) { try { if (await fetchPw(pwCode(x.id, x.n))) done.push(x); } catch (e) { break; } }
    if (!done.length) return;
    await saveKonten(k => done.forEach(x => { if (k[x.id] && k[x.id].n === x.n) k[x.id] = { n: x.n, p: 1, x: 1 }; }));
    done.forEach(x => { x.pwSet = 1; x.upd = Date.now(); }); MT.save();
    if (MT.view() === 'lkt' && window.LK && window.LK.rerender) window.LK.rerender();
  } finally { sweeping = false; }
}
async function demoOnOff(on) {
  const d = db(); d.demoAus = !on; d.demoSig = ''; MT.save();
  await demoAusSetzen(!on);
  if (on) await ensureDemo(); else { const id = await demoId(); await saveKonten(k => { delete k[id]; }); }
}
const DEMO_MSG = 'Demo-Zugang: Hier kannst du nur ansehen – Hochladen, Ändern und Löschen geht nicht.';
// Nichts an den Webspace schicken
const _fetch = window.fetch.bind(window);
window.fetch = function (u, o) {
  if (isDemo() && SYNC && o && o.method && String(o.method).toUpperCase() !== 'GET' && String((u && u.url) || u).indexOf(SYNC) === 0) return Promise.reject(new Error(DEMO_MSG));
  return _fetch(u, o);
};
// Knöpfe zum Ändern in der Lehrerverwaltung sperren
const LK_VIEWS = ['lkt', 'bandlk', 'bigbandlk', 'np', 'ttx'];
const WRITE_RE = /🗑|⛔|✏|🔁|💾|📤|speicher|lösch|loesch|entfern|sperr|verwerf|ausblend|wieder zeigen|umbenenn|bearbeit|hochlad|hinzufüg|anlegen|erstell|übernehm|bereitstell|teilen|festleg|passwort|wiederherstell|freischalt|einricht|neue[nrs]? |neu anfangen|^\s*\+|code (anlegen|kopieren|löschen)|paket|klasse|selbst schreiben|selbst eintipp|mit ki|aufnehm|aufnahme starten|umwandeln|datei wählen|einfügen|setzen|spuren trennen|zu den noten|name|stimme|chorlieder|pause|noten übernehmen|stimmt|lieber für|als schüler|änder|zur verwaltung|zur benutzerverwaltung|anderes eintragen|prüfen und merken|link kopieren|qr/i;
const blockEl = el => {
  if (!el) return false;
  if (el.closest('[data-ktform]') || el.closest('[data-ktout]')) return false;
  if (el.matches('input[type=file]') || (el.matches('label') && el.htmlFor && document.getElementById(el.htmlFor) && document.getElementById(el.htmlFor).type === 'file')) return true;
  if (el.matches('label') && el.querySelector('input[type=file]')) return true;
  if (!el.matches('button, [role=button], input[type=submit]')) return false;
  if (el.matches('.back, #lktBack, [data-ltsec], [data-go], #ltLock')) return false;
  const t = (el.textContent || el.value || '').trim();
  if (/^←/.test(t)) return false;
  const ds = Object.keys(el.dataset || {}).join(' ');
  return WRITE_RE.test(t) || /del|rm|ren|edit|save|upl|add|sure/i.test(ds) && !/sec|go|play|show|view|filt|tab/i.test(ds);
};
// Test-Zugang (Musik / Musik, Martin 6.12.): ausprobieren und hochladen ja, löschen nein
const DEL_RE = /🗑|⛔|lösch|loesch|entfern|sperr|verwerf|ausblend|ersetz|überschreib|zurücksetz|leeren|alles neu/i;
const TEST_MSG = 'Test-Zugang: Löschen ist hier gesperrt. Hochladen und Ausprobieren geht.';
const delEl = el => { if (!el || !el.matches('button, [role=button], input[type=submit]')) return false; if (el.closest('[data-ktout]') || el.matches('.back, #lktBack, [data-ltsec], [data-go]')) return false; const t = (el.textContent || el.value || '').trim(), ds = Object.keys(el.dataset || {}).join(' '); return DEL_RE.test(t) || /del|rm\b|sure/i.test(ds); };
const guard = e => {
  if (isTest() && LK_VIEWS.indexOf(MT.view()) >= 0 && e.type === 'click') { const el = e.target && e.target.closest && e.target.closest('button, [role=button], input'); if (delEl(el)) { e.preventDefault(); e.stopImmediatePropagation(); MT.toast(TEST_MSG); } return; }
  if (!isDemo() || LK_VIEWS.indexOf(MT.view()) < 0) return;
  const el = e.target && e.target.closest && e.target.closest('button, [role=button], input, label');
  if (e.type === 'submit') { if (e.target.closest && e.target.closest('[data-ktform]')) return; }
  else if (!blockEl(el)) return;
  e.preventDefault(); e.stopImmediatePropagation(); MT.toast(DEMO_MSG);
};
['click', 'submit', 'change'].forEach(t => document.addEventListener(t, e => { if (t === 'change' && !(e.target && e.target.type === 'file')) return; guard(e); }, true));
const demoStyle = () => {
  let st = $('#ktDemoStyle'); if (!st) { st = document.createElement('style'); st.id = 'ktDemoStyle'; document.head.appendChild(st); }
  st.textContent = isDemo() || isTest() || VIEW ? '.kt-demo-bar{position:sticky;top:0;z-index:50;background:#fff4d6;border:1px solid #e9a514;border-radius:10px;padding:8px 12px;margin:0 0 12px;font-weight:600}' : '';
  LK_VIEWS.forEach(v => { const s = document.getElementById('v-' + v); if (!s) return; let b = s.querySelector(':scope > .kt-demo-bar'); const txt = isDemo() ? '🎭 Demo-Zugang – nur ansehen, nichts ändern' : isTest() ? '🧪 Test-Zugang – ausprobieren und hochladen ja, löschen nein' : VIEW ? '📂 Bereich von ' + VIEW.name + ' – zurück über Benutzerverwaltung → „Zurück zu meinem Bereich“' : ''; if (txt) { if (!b) { b = document.createElement('div'); b.className = 'kt-demo-bar'; s.insertBefore(b, s.firstChild); } b.textContent = txt; } else if (b) b.remove(); });
};

/* ---------- Namen aus Word, Excel, PDF, Text ---------- */
async function unzip(buf, want) {
  const v = new DataView(buf), u8 = new Uint8Array(buf); let e = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Die Datei ist beschädigt.');
  const cnt = v.getUint16(e + 10, true), files = {}; let p = v.getUint32(e + 16, true);
  for (let k = 0; k < cnt; k++) { const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true); files[td.decode(u8.subarray(p + 46, p + 46 + nl))] = { method, csize, off }; p += 46 + nl + xl + cl; }
  const read = async f => { const ln = v.getUint16(f.off + 26, true), lx = v.getUint16(f.off + 28, true), st = f.off + 30 + ln + lx, data = u8.subarray(st, st + f.csize); if (f.method === 0) return td.decode(data);
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); };
  const out = {}; for (const n of Object.keys(files)) if (want(n)) out[n] = await read(files[n]); return out;
}
const xmlText = s => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&');
async function rowsFromFile(f) {
  const n = f.name.toLowerCase();
  if (/\.(txt|csv|tsv)$/.test(n) || /^text\//.test(f.type)) return (await f.text()).split(/\r?\n/).map(l => l.split(/[;\t]|,(?=\s*\S)/));
  if (/\.docx$/.test(n)) {
    const x = (await unzip(await f.arrayBuffer(), p => p === 'word/document.xml'))['word/document.xml'] || '';
    const rows = []; x.replace(/<w:tr[ >][\s\S]*?<\/w:tr>/g, tr => { rows.push((tr.match(/<w:tc[ >][\s\S]*?<\/w:tc>/g) || []).map(xmlText)); return ''; });
    if (rows.length) return rows;
    return (x.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).map(p => [xmlText(p)]);
  }
  if (/\.xlsx$/.test(n)) {
    const z = await unzip(await f.arrayBuffer(), p => p === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet1\.xml$/.test(p));
    const ss = (z['xl/sharedStrings.xml'] || '').match(/<si>[\s\S]*?<\/si>/g) || [], strs = ss.map(xmlText);
    const sheet = z['xl/worksheets/sheet1.xml'] || '';
    return (sheet.match(/<row[ >][\s\S]*?<\/row>/g) || []).map(r => (r.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).map(c => { const t = (c.match(/ t="(\w+)"/) || [])[1], vv = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1], is = (c.match(/<is>([\s\S]*?)<\/is>/) || [])[1];
      return t === 's' ? strs[+vv] || '' : is ? xmlText(is) : vv ? xmlText(vv) : ''; }));
  }
  if (/\.pdf$/.test(n) || f.type === 'application/pdf') {
    const mu = await import(new URL('../lib/mupdf/mupdf.js', location.href).href);
    const doc = mu.Document.openDocument(new Uint8Array(await f.arrayBuffer()), 'application/pdf'), rows = [];
    for (let i = 0; i < Math.min(doc.countPages(), 30); i++) { const t = doc.loadPage(i).toStructuredText('preserve-whitespace').asText(); t.split(/\n/).forEach(l => rows.push(l.split(/\t| {3,}/))); }
    return rows;
  }
  if (/\.(doc|xls)$/.test(n)) throw new Error('Alte Word-/Excel-Dateien (.doc/.xls) gehen nicht. Bitte als .docx/.xlsx speichern oder die Namen einfügen.');
  throw new Error('Bitte eine Word-, Excel-, PDF- oder Textdatei wählen.');
}
const HEAD_RE = /^(nr\.?|name|namen|vorname|nachname|familienname|klasse|kl\.?|schüler(in)?|stimme|gruppe|geburtsdatum|e-?mail)$/i;
const NAME_RE = /^[\p{L}][\p{L}'’.-]*$/u;
// Aus Tabellenzeilen Namen „Vorname Nachname“ machen
function namesFromRows(rows) {
  rows = rows.map(r => r.map(c => String(c || '').replace(/\s+/g, ' ').trim().replace(/^\d+[.)]\s+(?=\p{L})/u, '')));
  let iV = -1, iN = -1;
  const h = rows.findIndex(r => r.some(c => /^vorname$/i.test(c)) && r.some(c => /^(nach|familien)name$/i.test(c)));
  if (h >= 0) { iV = rows[h].findIndex(c => /^vorname$/i.test(c)); iN = rows[h].findIndex(c => /^(nach|familien)name$/i.test(c)); }
  const out = [];
  rows.forEach((r, ri) => {
    if (ri === h) return;
    let n = '';
    if (iV >= 0) n = (r[iV] || '') + ' ' + (r[iN] || '');
    else {
      let cells = r.filter(c => c && !HEAD_RE.test(c) && !/\d/.test(c) && !/@/.test(c));
      if (!cells.length) return;
      if (cells.length === 1 && /,/.test(cells[0])) { const [a, b] = cells[0].split(','); n = (b || '').trim() + ' ' + a.trim(); }
      else if (cells.length >= 2 && cells.every(c => c.split(' ').length === 1) && r.some(c => /,$/.test(c))) n = cells[1] + ' ' + cells[0].replace(/,$/, '');
      else n = cells.slice(0, 2).join(' ');
    }
    n = n.replace(/^\s*\d+[.)]?\s*/, '').replace(/\s+/g, ' ').trim();
    const w = n.split(' ');
    if (w.length < 2 || w.length > 5 || !w.every(x => NAME_RE.test(x)) || HEAD_RE.test(n)) return;
    if (!out.includes(n)) out.push(n);
  });
  return out;
}
const linesToNames = t => namesFromRows(String(t || '').split(/\r?\n/).map(l => /\t|;/.test(l) ? l.split(/[\t;]/) : [l]));

/* ---------- Liste zum Ausdrucken / als Datei ---------- */
const appUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
function printList(list, titel) {
  const w = window.open('', '_blank'); if (!w) { MT.toast('Bitte Pop-ups für diese Seite erlauben.'); return; }
  const cards = list.map(x => `<div class="c"><b>${esc(x.name)}</b><div>Musiktrainer – ${x.r === 'l' ? 'Lehrkräfte-Zugang' : esc(gNames(x.g, 3))}</div><div>Adresse: <b>${esc(appUrl())}</b></div><div>Benutzername: <b class="m">${esc(x.user)}</b></div><div>${x.p ? 'Start-Code' : 'Code'}: <b class="m">${esc(x.code)}</b></div><small>Auf der Startseite „Anmelden“ tippen.${x.p ? ' Beim ersten Anmelden wählst du dein eigenes Passwort.' : ''} Den Code nicht weitergeben.</small></div>`).join('');
  w.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${esc(titel || 'Zugänge')}</title><style>body{font:14px/1.4 system-ui,sans-serif;margin:16px}h1{font-size:18px}table{border-collapse:collapse;width:100%;margin:0 0 20px}td,th{border:1px solid #999;padding:4px 6px;text-align:left}.m{font-family:ui-monospace,Menlo,monospace;font-size:15px}.cs{display:grid;grid-template-columns:1fr 1fr;gap:8px}.c{border:1px dashed #555;padding:8px;break-inside:avoid}.c b{font-size:15px}small{color:#555}@media print{button{display:none}}</style></head><body>
    <button onclick="print()">🖨️ Drucken</button><h1>${esc(titel || 'Zugänge Musiktrainer')}</h1>
    <table><tr><th>Name</th><th>Benutzername</th><th>Code</th><th>Zugang</th></tr>${list.map(x => `<tr><td>${esc(x.name)}</td><td class="m">${esc(x.user)}</td><td class="m">${esc(x.code)}</td><td>${x.r === 'l' ? 'Lehrkraft' : esc(gNames(x.g))}</td></tr>`).join('')}</table>
    <h1>Zum Ausschneiden</h1><div class="cs">${cards}</div></body></html>`);
  w.document.close();
}
function saveCsv(list) {
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const csv = '﻿Name;Benutzername;Code;Zugang\n' + list.map(x => [x.name, x.user, x.code, x.r === 'l' ? 'Lehrkraft' : gNames(x.g)].map(q).join(';')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'Musiktrainer-Zugaenge.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

/* ---------- Ansicht in der Lehrerverwaltung ---------- */
// Zugang vergessen? Auf dem Gerät, auf dem die Zugänge angelegt wurden, liegen sie in der Liste (geschützt durch das Lehrkräfte-Passwort dieses Geräts)
function ownTeacherHTML() {
  const L = db().liste.filter(x => x.r === 'l');
  if (!L.length) return '';
  return `<div class="panel" style="border-color:#0e9f6e"><h2>🔑 Lehrkräfte-Zugänge auf diesem Gerät</h2><p class="lead" style="margin:0 0 8px">Diese Zugänge wurden auf diesem Gerät angelegt. Tippe auf „Damit anmelden“.</p>
    <div class="plist">${L.map(x => `<div class="cust"><div><b>${esc(x.name)}</b><div class="meta"><span style="font-family:ui-monospace,Menlo,monospace">${esc(x.user)}</span> · ${x.pwSet ? '🔒 eigenes Passwort' : `${x.p ? 'Start-Code' : 'Code'} <b style="font-family:ui-monospace,Menlo,monospace">${esc(x.code)}</b>`}</div></div>${x.pwSet ? '' : `<button class="btn small primary" type="button" data-ktown="${esc(x.id)}">Damit anmelden</button>`}</div>`).join('')}</div></div>`;
}
function adminHTML() {
  if (!SYNC) return '<div class="panel"><p class="lead" style="margin:0">Für die Benutzerverwaltung braucht die App einen Webspace (Einstellung „syncAdresse“).</p></div>';
  if (school()) return '<div class="panel"><p class="lead" style="margin:0">Die Benutzerverwaltung geht nur auf deinem eigenen Gerät – die Namensliste wird dort gespeichert, auf einem Leihgerät ginge sie verloren.</p></div>';
  const intro = '<p class="lead" style="margin:0 0 10px">Jede Schülerin und jeder Schüler bekommt einen eigenen Zugang: Benutzername (vorname.nachname.Zahl) und persönlicher Code. Erst nach der Anmeldung erscheinen „Unsere Lieder“ (Chor), „Unsere Band-Songs“ (Band) bzw. „Unsere Bigband-Songs“ (Bigband, im Bereich Blasinstrument). Gruppen lassen sich kombinieren.</p><details class="help" style="margin:0 0 12px"><summary>Datenschutz – wo liegen die Namen?</summary><p class="meta" style="margin:6px 0 0">Die Namensliste mit den Codes liegt auf den Geräten der angemeldeten Lehrkräfte. Damit alle Lehrkräfte-Geräte dieselbe Liste sehen, liegt sie zusätzlich <b>verschlüsselt</b> auf dem Webspace – lesen können sie nur angemeldete Lehrkräfte, auf dem Webspace selbst ist nichts lesbar. Sichere die Liste als Datei (z. B. im ByCS Drive), sonst ist sie weg, wenn das Gerät verloren geht. Bitte die Nutzung mit der Schulleitung abstimmen.</p></details>';
  if (!AKTIV && !ADMIN) {
    return `<div class="panel" style="border-color:#2563c9"><h2>👥 Benutzerverwaltung einrichten</h2>${intro}
      <p class="lead" style="margin:0 0 10px">Einmal einrichten: Du bekommst als Erstes deinen eigenen <b>Lehrkräfte-Zugang</b>. Ab dann sehen nur angemeldete Schüler „Unsere Lieder“ und „Unsere Band-Songs“; die bisherigen gemeinsamen Passwörter gelten in der App nicht mehr. ${LIEDER_ON && !(window.TEXTT && window.TEXTT.rawKey()) ? '<b>Vorher bitte unter „Verwaltung“ einmal das Passwort von „Unsere Lieder“ eintragen.</b>' : ''}</p>
      <form class="row" id="ktSetup" style="align-items:center"><input type="text" id="ktSetupName" maxlength="60" placeholder="Dein Name, z. B. Martin Ehrensberger" style="flex:1;min-width:200px;max-width:320px"><button class="btn primary" type="submit">Einrichten</button></form>
      <p class="lead" id="ktBusy" style="margin:8px 0 0" ${V.busy ? '' : 'hidden'}>${esc(V.busy)}</p><p class="ferr" id="ktErr" ${V.err ? '' : 'hidden'}>${esc(V.err)}</p></div>`;
  }
  if (isTest()) return `<div class="panel" style="border-color:#e9a514"><h2>👥 Benutzerverwaltung</h2><p class="lead" style="margin:0 0 8px">🧪 Du bist mit dem <b>Test-Zugang</b> angemeldet. Du darfst alles ansehen, ausprobieren und Musik hinzufügen. Löschen und die Benutzerverwaltung sind für diesen Zugang gesperrt.</p><button class="btn small ghost" type="button" data-ktout>Abmelden</button></div>`;
  if (isDemo()) return `<div class="panel" style="border-color:#e9a514"><h2>👥 Benutzerverwaltung</h2>${intro}<p class="lead" style="margin:0">🎭 Du bist mit dem <b>Demo-Zugang</b> angemeldet. Hier legen Lehrkräfte die Zugänge an – im Demo-Zugang ist das gesperrt.</p></div>`;
  if (!ADMIN) return `<div class="panel" style="border-color:#2563c9"><h2>👥 Benutzerverwaltung</h2>${intro}<p class="lead" style="margin:0 0 6px">Die Benutzerverwaltung ist eingerichtet. Melde dich mit deinem <b>Lehrkräfte-Zugang</b> an – den bekommst du von der Lehrkraft, die sie eingerichtet hat.</p></div>` + ownTeacherHTML() + (REG ? '<div class="panel">' + regHTML() + '</div>' : '') + loginHTML('🔑 Als Lehrkraft anmelden', 'Mit deinem Lehrkräfte-Zugang (Benutzername und Code).');
  const own = curSpace(), L = db().liste.filter(x => (ME && ME.m && !VIEW) || (x.t || '') === own || (x.sp && x.sp.t === own && own)), q = V.filter.toLowerCase();
  if (V.gruppe !== 'lehrer') { const c = gList(V.gruppe).filter(grpOk); V.gruppe = (c.length ? c : ALLE().slice(0, 1)).join('+') || 'lehrer'; }
  const shown = L.filter(x => !q || x.name.toLowerCase().includes(q) || x.user.includes(q));
  const grp = x => x.r === 'l' ? '🎓 Lehrkraft' : gNames(x.g, 1);
  let h = `<div class="panel" style="border-color:#2563c9"><h2>👥 Benutzerverwaltung</h2>${intro}<p class="meta" style="margin:0">Angemeldet als <b>${esc(ME ? ME.user : '')}</b> (${ME && ME.m ? '👑 Master' : 'Lehrkraft'}) · ${L.length} ${L.length === 1 ? 'Zugang' : 'Zugänge'} auf diesem Gerät · ${KONTEN ? Object.keys(KONTEN).length : '…'} insgesamt auf dem Webspace</p></div>`;
  if (!own || (ME && ME.m)) h += fremdHTML();
  if (VIEW) h += `<div class="panel" style="border-color:#7c3aed"><p class="lead" style="margin:0 0 8px">📂 Du bist gerade im Bereich von <b>${esc(VIEW.name)}</b>. Was du jetzt hochlädst oder anlegst, landet dort.</p><button class="btn primary" type="button" id="ktSpBack">↩ Zurück zu meinem Bereich</button></div>`;
  // Neue Zugänge
  h += `<div class="panel" style="border-color:#0e9f6e"><h2>➕ Neue Zugänge anlegen</h2>
    <div class="row" style="gap:6px;margin:0 0 8px">${GRUPPEN.filter(([k]) => grpOk(k)).map(([k, n]) => `<button type="button" class="btn small${V.gruppe !== 'lehrer' && gList(V.gruppe).includes(k) ? ' primary' : ' ghost'}" data-ktg="${k}" aria-pressed="${V.gruppe !== 'lehrer' && gList(V.gruppe).includes(k)}">${n}</button>`).join('')}<button type="button" class="btn small${V.gruppe === 'lehrer' ? ' primary' : ' ghost'}" data-ktg="lehrer">🎓 Lehrkraft</button></div>
    ${V.gruppe !== 'lehrer' ? '<p class="meta" style="margin:-4px 0 6px">Mehrere Gruppen antippen = Zugang für alle (z. B. Chor + Bigband).</p>' : ''}
    <p class="meta" style="margin:0 0 6px">${V.gruppe === 'lehrer' ? 'Lehrkräfte kommen mit ihrem Zugang in die Lehrerverwaltung und dürfen Musik bereitstellen und Zugänge anlegen.' : 'Ein Name pro Zeile – oder eine Datei mit der Namensliste wählen (Word, Excel, PDF oder Text). Die App erkennt „Vorname Nachname“ und „Nachname, Vorname“.'}</p>
    <textarea id="ktNames" class="tt-ed" style="min-height:140px" placeholder="Anna Muster&#10;Ben Beispiel&#10;Huber, Clara">${esc(V.text)}</textarea>
    <div class="row" style="margin-top:8px"><label class="btn small" for="ktFile" tabindex="0">📄 Datei mit Namen wählen</label><input type="file" id="ktFile" accept=".docx,.xlsx,.pdf,.txt,.csv,application/pdf" hidden><span class="meta" id="ktCount"></span></div>
    ${V.gruppe === 'lehrer' ? `<p class="meta" style="margin:8px 0 0">🔒 Lehrkräfte wählen beim ersten Anmelden ihr eigenes Passwort (mit Start-Code oder mit Name + Kollegiums-Code).</p><label class="row" style="margin:6px 0 0;gap:6px;align-items:center;font-weight:600"><input type="checkbox" id="ktBereich"${V.bereich !== false ? ' checked' : ''}> Eigener leerer Bereich (eigene „Unsere Lieder“, „Band-Songs“, „Bigband-Songs“ – nur für ihre Schüler)</label>` : `<label class="row" style="margin:8px 0 0;gap:6px;align-items:center;font-weight:600"><input type="checkbox" id="ktEigen"${V.eigen ? ' checked' : ''}> Schüler wählen beim ersten Anmelden ein eigenes Passwort (sonst bleibt der Code vom Zettel)</label>`}
    <div class="row" style="margin-top:10px"><button class="btn primary" id="ktAdd" type="button">Zugänge erstellen</button></div>
    <p class="lead" id="ktBusy" style="margin:8px 0 0" ${V.busy ? '' : 'hidden'}>${esc(V.busy)}</p><p class="ferr" id="ktErr" ${V.err ? '' : 'hidden'}>${esc(V.err)}</p></div>`;
  if (V.neu && V.neu.length) h += `<div class="panel" style="border-color:#e9a514"><h2>✅ ${V.neu.length === 1 ? '1 neuer Zugang' : V.neu.length + ' neue Zugänge'}</h2><p class="lead" style="margin:0 0 8px">Gib jeder Person ihren Zettel. Die Liste bleibt unten gespeichert.</p><div class="row"><button class="btn primary" id="ktPrintNew" type="button">🖨️ Liste drucken</button><button class="btn" id="ktCsvNew" type="button">💾 Als Datei speichern</button></div></div>`;
  // Liste
  h += `<div class="panel"><h2>📋 Alle Zugänge auf diesem Gerät</h2>${L.length > 8 ? `<input type="search" id="ktQ" placeholder="🔍 Name suchen" value="${esc(V.filter)}" style="margin:0 0 6px;width:100%;max-width:320px">` : ''}
    <div class="plist">${shown.map(x => `<div class="cust"><div><b>${esc(x.name)}</b><div class="meta"><span style="font-family:ui-monospace,Menlo,monospace">${esc(x.user)}</span> · ${x.m ? '👑 Master · ' : ''}${x.pwSet ? '🔒 eigenes Passwort' : !x.code ? 'Code unbekannt – „Neuer Code“ geben' : `${x.p ? 'Start-Code' : 'Code'} <span class="ktcode" data-ktshow="${esc(x.id)}" style="font-family:ui-monospace,Menlo,monospace;cursor:pointer">••••-••••</span>`} · ${grp(x)}</div></div><div class="row">${x.sp && ME && ME.m && !VIEW ? `<button class="btn small" data-ktsp="${esc(x.id)}" type="button">📂 Bereich öffnen</button>` : ''}${x.r !== 'l' && !x.m ? `<button class="btn small ghost" data-ktgr="${esc(x.id)}" type="button">✏️ Gruppen</button>` : ''}${x.m ? '' : `<button class="btn small ghost" data-ktnew="${esc(x.id)}" type="button">🔁 ${x.p ? 'Neuer Start-Code' : 'Neuer Code'}</button><button class="btn small ghost" data-ktdel="${esc(x.id)}" type="button">⛔ Sperren</button>`}</div>${V.gEdit && V.gEdit.id === x.id ? `<div style="flex-basis:100%;margin-top:6px"><div class="row" style="gap:6px">${GRUPPEN.filter(([k]) => grpOk(k)).map(([k, n]) => `<button type="button" class="btn small${V.gEdit.g.includes(k) ? ' primary' : ' ghost'}" data-ktgt="${k}">${n}</button>`).join('')}<button type="button" class="btn small" data-ktgs="${esc(x.id)}">Speichern</button><button type="button" class="btn small ghost" data-ktgx>Abbrechen</button></div><p class="meta" style="margin:4px 0 0">${x.pwSet || !x.code ? 'Diese Person hat schon ein eigenes Passwort (oder der Code ist unbekannt): Beim Speichern bekommt sie einen neuen Start-Code.' : 'Der Code bleibt gleich. Die Person meldet sich einmal ab und wieder an, dann sieht sie die neuen Bereiche.'}</p></div>` : ''}</div>`).join('') || '<p class="meta" style="margin:0">Noch keine Zugänge.</p>'}</div>
    ${L.length ? '<div class="row" style="margin-top:10px"><button class="btn small" id="ktPrintAll" type="button">🖨️ Alle drucken</button><button class="btn small" id="ktCsvAll" type="button">💾 Liste als Datei sichern</button></div>' : ''}
    <p class="meta" style="margin:8px 0 0">„Sperren“ löscht den Zugang auf dem Webspace: Die Person kann sich nicht mehr anmelden, und beim nächsten Öffnen der App mit Internet verschwinden die Module auch auf ihrem Gerät.</p></div>`;
  h += masterHTML();
  h += `<div class="panel" style="border-color:#7c3aed"><h2>🎓 Kollegiums-Code</h2><p class="lead" style="margin:0 0 8px">Ein gemeinsamer Code fürs Kollegium (z. B. per Schulmanager verschicken). Lehrkräfte, die du oben unter „Neue Zugänge → 🎓 Lehrkraft“ angelegt hast, melden sich beim ersten Mal mit <b>Vor- und Nachname + Kollegiums-Code</b> an (Startseite → Registrieren) und wählen ihr eigenes Passwort – einzelne Start-Codes brauchst du dann nicht zu verteilen. Gib ihn nur im Kollegium weiter, nicht an Schüler.</p>
    <p class="meta" style="margin:0 0 6px">${REG ? (REGNUR ? '✅ Ein Kollegiums-Code ist festgelegt. Nur von dir angelegte Lehrkräfte kommen damit hinein.' : '✅ Ein Kollegiums-Code ist festgelegt. Damit kann sich jede Lehrkraft selbst registrieren, auch ohne dass du sie angelegt hast.') + ' Du kannst ihn hier ändern (bisherige Zugänge bleiben gültig).' : 'Noch kein Kollegiums-Code festgelegt – Anmelden mit Name + Code ist aus.'}</p>
    <form class="row" id="ktRegForm" style="align-items:center"><input type="text" id="ktRegCode" class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Neuer Kollegiums-Code (mind. 6 Zeichen)" style="flex:1;min-width:200px;max-width:320px"><label class="meta" style="flex-basis:100%;display:flex;gap:6px;align-items:center"><input type="checkbox" id="ktRegOffen"${REG && !REGNUR ? ' checked' : ''}> Auch Lehrkräfte, die ich nicht angelegt habe, dürfen sich damit selbst registrieren</label><button class="btn primary" type="submit">${REG ? 'Ändern' : 'Festlegen'}</button>${REG ? '<button class="btn ghost" type="button" id="ktRegOff">Registrierung ausschalten</button>' : ''}</form></div>`;
  if (DEMO && DEMO.user) h += `<div class="panel"><h2>🎭 Demo-Zugang</h2><p class="lead" style="margin:0 0 8px">Benutzername <b style="font-family:ui-monospace,Menlo,monospace">${esc(DEMO.user)}</b> · Code <b style="font-family:ui-monospace,Menlo,monospace">${esc(DEMO.code)}</b> ${DEMO.voll ? '– Test-Zugang: sieht alles, darf ausprobieren und hochladen, aber <b>nichts löschen</b>; die Benutzerverwaltung ist für ihn gesperrt. Nur an ausgewählte Testpersonen weitergeben.' : '– zum Vorführen: sieht alle Module, kann aber nichts hochladen, ändern oder löschen. Achtung: Wer diesen Zugang kennt, sieht auch die Noten und Aufnahmen von „Unsere Lieder“.'}</p><button class="btn small ghost" type="button" id="ktDemo">${db().demoAus ? '▶ Demo-Zugang einschalten' : '⏸ Demo-Zugang ausschalten'}</button></div>`;
  h += `<div class="row" style="margin-top:6px"><button class="btn small ghost" type="button" data-ktout>Als Lehrkraft abmelden</button></div>`;
  return h;
}
function bindAdmin(root, rerender) {
  const on = (sel, f) => { const e = root.querySelector(sel); if (e) e.onclick = f; };
  const say = t => { V.busy = t; const b = root.querySelector('#ktBusy'); if (b) { b.hidden = !t; b.textContent = t; } };
  const fail = m => { V.busy = ''; V.err = m; rerender(); };
  bindLogin(root, () => rerender());
  bindReg(root, () => setTimeout(rerender, 5000));
  root.querySelectorAll('[data-ktown]').forEach(b => b.onclick = async () => {
    const x = db().liste.find(y => y.id === b.dataset.ktown); if (!x) return; b.disabled = true; b.textContent = 'Prüfe …';
    try { const me = await login(x.user, x.code); MT.toast(`Hallo ${me.vorname}! Du bist als Lehrkraft angemeldet.`); rerender(); }
    catch (er) {
      if (er.neu) { const f = root.querySelector('[data-ktform]'); if (f) { choosePw(f, er.neu, () => rerender()); f.scrollIntoView({ block: 'center' }); return; } }
      MT.toast(er.message); b.disabled = false; b.textContent = 'Damit anmelden';
    }
  });
  const sf = root.querySelector('#ktSetup'); if (sf) sf.onsubmit = async e => {
    e.preventDefault(); const n = root.querySelector('#ktSetupName').value.trim().replace(/\s+/g, ' ');
    if (n.split(' ').length < 2) return fail('Bitte Vor- und Nachname eintragen.');
    V.err = ''; say('Richte ein … (dauert ein paar Sekunden)');
    try { const x = await setup(n); V.busy = ''; V.neu = [x]; MT.toast('Eingerichtet! Notiere dir deinen Lehrkräfte-Zugang.'); rerender(); }
    catch (x) { fail(x.message); }
  };
  root.querySelectorAll('[data-ktg]').forEach(b => b.onclick = () => { V.text = (root.querySelector('#ktNames') || {}).value || V.text; const k = b.dataset.ktg;
    if (k === 'lehrer') V.gruppe = 'lehrer';
    else { const cur = V.gruppe === 'lehrer' ? [] : gList(V.gruppe), nx = cur.includes(k) ? cur.filter(x => x !== k) : cur.concat(k); V.gruppe = (nx.length ? GRUPPEN.map(x => x[0]).filter(x => nx.includes(x)) : [k]).join('+'); }
    rerender(); });
  const ei = root.querySelector('#ktEigen'); if (ei) ei.onchange = () => { V.eigen = ei.checked; };
  const ta = root.querySelector('#ktNames'), cnt = root.querySelector('#ktCount');
  const count = () => { if (!ta || !cnt) return; const n = linesToNames(ta.value).length; cnt.textContent = n ? n + (n === 1 ? ' Name erkannt' : ' Namen erkannt') : ''; };
  if (ta) { ta.oninput = () => { V.text = ta.value; count(); }; count(); }
  const fi = root.querySelector('#ktFile'); if (fi) fi.onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; V.err = ''; say('Lese „' + f.name + '“ …');
    try { const names = namesFromRows(await rowsFromFile(f)); if (!names.length) throw new Error('In der Datei wurden keine Namen gefunden. Bitte die Namen einfügen – ein Name pro Zeile.');
      V.text = (V.text.trim() ? V.text.trim() + '\n' : '') + names.join('\n'); V.busy = ''; rerender(); MT.toast(names.length + ' Namen gefunden – bitte kurz prüfen.'); }
    catch (x) { fail(x.message); }
  };
  on('#ktAdd', async () => {
    const names = linesToNames(ta.value); if (!names.length) return fail('Bitte mindestens einen Namen eintragen (Vorname Nachname).');
    if (names.length > 300) return fail('Höchstens 300 Namen auf einmal.');
    const g = gList(V.gruppe); if (!g.length) return fail('Bitte eine Gruppe antippen.');
    V.err = ''; root.querySelector('#ktAdd').disabled = true;
    try { V.neu = await addPeople(names, g, V.gruppe === 'lehrer' ? 'l' : 's', (i, n) => say(`Erstelle Zugänge … ${i} von ${n}`), V.eigen, V.gruppe === 'lehrer' && V.bereich !== false); V.text = ''; V.busy = ''; MT.toast(V.neu.length + (V.neu.length === 1 ? ' Zugang erstellt.' : ' Zugänge erstellt.')); rerender(); }
    catch (x) { fail(x.message); }
  });
  on('#ktDemo', async () => { const b = root.querySelector('#ktDemo'); b.disabled = true; try { await demoOnOff(!!db().demoAus); MT.toast(db().demoAus ? 'Demo-Zugang ausgeschaltet.' : 'Demo-Zugang ist eingeschaltet.'); } catch (x) { MT.toast(x.message); } rerender(); });
  const rf = root.querySelector('#ktRegForm'); if (rf) rf.onsubmit = async e => { e.preventDefault(); const c = root.querySelector('#ktRegCode').value, of = !!(root.querySelector('#ktRegOffen') || {}).checked; try { await setReg(c, of); MT.toast('Kollegiums-Code gespeichert. Gib ihn im Kollegium weiter.'); } catch (x) { MT.toast(x.message); } rerender(); };
  on('#ktRegOff', async () => { const b = root.querySelector('#ktRegOff'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich ausschalten?'; return; } try { await setReg(null); MT.toast('Selbst-Registrierung ist aus.'); } catch (x) { MT.toast(x.message); } rerender(); });
  const mf = root.querySelector('#ktMasterForm'); if (mf) mf.onsubmit = async e => { e.preventDefault(); const u = root.querySelector('#ktMasterU').value, p1 = root.querySelector('#ktMasterP').value, p2 = root.querySelector('#ktMasterP2').value;
    if (p1.trim() !== p2.trim()) return MT.toast('Die beiden Passwörter sind nicht gleich.');
    const btn = mf.querySelector('button'); btn.disabled = true; try { const user = await setMaster(u, p1); MT.toast('Master-Zugang gespeichert: ' + user + ' – gilt ab sofort auf jedem Gerät.'); } catch (x) { MT.toast(x.message); } rerender(); };
  const ff = root.querySelector('#ktFind'); if (ff) ff.onsubmit = async e => { e.preventDefault(); const q = root.querySelector('#ktFindQ').value.trim(), g = root.querySelector('#ktFindG').value, b = ff.querySelector('button'); if (!q) return; b.disabled = true; b.textContent = 'Suche …';
    try { const hits = await findUsers(q); if (!hits.length) { MT.toast('Kein Zugang mit diesem Namen gefunden. Schreibweise prüfen (wie auf dem Zettel).'); }
      else { const name = /\s/.test(q) ? q.replace(/\s+/g, ' ') : ''; for (const h of hits) await adoptUser(name, h.user, h.id, g); MT.toast(hits.length === 1 ? 'Gefunden: ' + hits[0].user + ' – steht jetzt in deiner Liste unten.' : hits.length + ' Zugänge gefunden – stehen jetzt in deiner Liste unten.'); V.filter = ''; }
    } catch (x) { MT.toast(x.message); } rerender(); };
  root.querySelectorAll('[data-ktfdel]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich sperren?'; return; } b.disabled = true; try { await saveKonten(k => { delete k[b.dataset.ktfdel]; }); FREMD.ids = null; MT.toast('Zugang gesperrt.'); } catch (er) { MT.toast(er.message); } rerender(); });
  const kb = root.querySelector('#ktBereich'); if (kb) kb.onchange = () => { V.bereich = kb.checked; };
  on('#ktSpBack', () => { closeSpace(); MT.toast('Zurück in deinem Bereich.'); rerender(); });
  root.querySelectorAll('[data-ktsp]').forEach(b => b.onclick = () => { const x = db().liste.find(y => y.id === b.dataset.ktsp); if (!x) return; openSpace(x); MT.toast('Du bist jetzt im Bereich von ' + x.name + '.'); rerender(); });
  on('#ktPrintNew', () => printList(V.neu, 'Neue Zugänge Musiktrainer'));
  on('#ktCsvNew', () => saveCsv(V.neu));
  on('#ktPrintAll', () => printList(db().liste, 'Zugänge Musiktrainer'));
  on('#ktCsvAll', () => saveCsv(db().liste));
  const q = root.querySelector('#ktQ'); if (q) q.oninput = () => { V.filter = q.value; const p = q.selectionStart; rerender(); const n = root.querySelector('#ktQ'); if (n) { n.focus(); n.setSelectionRange(p, p); } };
  root.querySelectorAll('[data-ktshow]').forEach(s => s.onclick = () => { const x = db().liste.find(y => y.id === s.dataset.ktshow); if (x) s.textContent = s.textContent === x.code ? '••••-••••' : x.code; });
  root.querySelectorAll('[data-ktdel]').forEach(b => b.onclick = async () => {
    const x = db().liste.find(y => y.id === b.dataset.ktdel); if (!x) return;
    if (ME && x.user === ME.user) return MT.toast('Deinen eigenen Zugang kannst du hier nicht sperren.');
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich sperren?'; return; }
    b.disabled = true; try { await removePeople([x.id]); MT.toast('„' + x.name + '“ ist gesperrt.'); } catch (er) { MT.toast(er.message); } rerender();
  });
  root.querySelectorAll('[data-ktnew]').forEach(b => b.onclick = async () => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Alter Code gilt dann nicht mehr – sicher?'; return; }
    b.disabled = true; try { await newCodeFor(b.dataset.ktnew); const x = db().liste.find(y => y.id === b.dataset.ktnew); V.neu = x ? [x] : null; MT.toast('Neuer Code erstellt.'); } catch (er) { MT.toast(er.message); } rerender();
  });
  root.querySelectorAll('[data-ktgr]').forEach(b => b.onclick = () => { const x = db().liste.find(y => y.id === b.dataset.ktgr); if (!x) return; V.gEdit = V.gEdit && V.gEdit.id === x.id ? null : { id: x.id, g: (x.g || []).slice() }; rerender(); });
  root.querySelectorAll('[data-ktgt]').forEach(b => b.onclick = () => { const k = b.dataset.ktgt, G = V.gEdit; if (!G) return; G.g = G.g.includes(k) ? G.g.filter(y => y !== k) : GRUPPEN.map(y => y[0]).filter(y => y === k || G.g.includes(y)); rerender(); });
  root.querySelectorAll('[data-ktgx]').forEach(b => b.onclick = () => { V.gEdit = null; rerender(); });
  root.querySelectorAll('[data-ktgs]').forEach(b => b.onclick = async () => { b.disabled = true; b.textContent = 'Speichere …';
    try { const r = await setGroups(b.dataset.ktgs, V.gEdit.g); const x = db().liste.find(y => y.id === b.dataset.ktgs); V.gEdit = null; if (r && r.neu) { V.neu = x ? [x] : null; MT.toast('Gruppen geändert – neuer Start-Code erstellt (Zettel drucken).'); } else MT.toast('Gruppen geändert. Der Code bleibt gleich.'); }
    catch (er) { MT.toast(er.message); } rerender(); });
  root.querySelectorAll('[data-ktout]').forEach(o => o.onclick = () => { if (!o.dataset.sure) { o.dataset.sure = 1; o.textContent = 'Wirklich abmelden?'; return; } logout(); rerender(); });
}

window.KONTO = {
  aktiv: () => !!(SYNC && AKTIV), me: () => ME, lehrer: () => !!(ME && ME.rolle === 'l' && ADMIN), demo: isDemo, adminKey: () => ADMIN, adminWrite,
  sichtbar, login, logout, check, loginHTML, bindLogin, refresh, regHTML, bindReg, regOn: () => !!REG, register, masterSetup,
  adminHTML, bindAdmin, namesFromRows, linesToNames, rowsFromFile,
  show(v) { if (v === 'area' || v === 'start' || v === 'home') refresh(); demoStyle(); }
};
// Kästen auf Startseite und Bereichsauswahl
['#v-area #areaDev', '#v-start #devPanel'].forEach(sel => { const el = $(sel); if (el && !el.previousElementSibling?.classList.contains('ktBox')) { const d = document.createElement('div'); d.className = 'ktBox'; el.parentNode.insertBefore(d, el); } });
refresh();
setTimeout(check, 800);
checkResetHash();
window.addEventListener('hashchange', checkResetHash);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
})();
