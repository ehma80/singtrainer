/* Musiktrainer: Anmeldung für Chor und Band (Benutzerverwaltung)
   - Lehrkräfte legen in der Lehrerverwaltung Zugänge an (Martin 8.12.): Benutzername = 3 Buchstaben Nachname + 3 Buchstaben Vorname
     + Klasse oder Zahl (z. B. EhrMar5e), Passwort-Code wie gp67-fw3u. Schüler gehören zu Klassen/Gruppen (mehrfach möglich, z. B. 7a + Chor).
     Ältere Zugänge (vorname.nachname.Zahl, Codes ABCD-1234) gelten weiter.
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
// Gruppen: chor (Unsere Lieder), band (Unsere Band-Songs), bigband (Unsere Bigband-Songs, Bläser), klavier (Unsere Klaviersongs),
// schlagzeug (Unsere Schlagzeug-Songs) – beliebig kombinierbar. Nur wer in der Gruppe ist, sieht das Modul (Martin 9.12.).
const GRUPPEN = [['chor', '🎵 Chor', 'Chor', 'Unsere Lieder'], ['band', '🎸 Band', 'Band', 'Unsere Band-Songs'], ['bigband', '🎺 Bigband', 'Bigband', 'Unsere Bigband-Songs'], ['klavier', '🎹 Klavier', 'Klavier', 'Unsere Klaviersongs'], ['schlagzeug', '🥁 Schlagzeug', 'Schlagzeug', 'Unsere Schlagzeug-Songs']];
// Räume nur mit Anmeldung (Schlüssel im Zugang k.<gruppe>, für Lehrkräfte verpackt im Raum): siehe schule.js
const ADMG = ['bigband', 'klavier', 'schlagzeug'];
const grpOk = g => g === 'chor' ? LIEDER_ON : g === 'band' ? !!window.BAND : !!SYNC;
const ALLE = () => GRUPPEN.map(x => x[0]).filter(grpOk);
const gInfo = g => GRUPPEN.find(x => x[0] === g) || [g, g, g, g];
const gList = gruppe => gruppe === 'lehrer' ? ALLE() : gruppe === 'beide' ? ['chor', 'band'] : String(gruppe || '').split('+').filter(x => GRUPPEN.some(y => y[0] === x));
const gNames = (g, i) => (g || []).map(x => gInfo(x)[i || 2]).join(' + ');
/* Die 6 Module als Gruppen (Martin 8.12./9.12.): Chor/Band/Bigband/Klavier/Schlagzeug schalten zusätzlich ihr „Unsere …“-Modul frei (Feld g).
   „Musik allgemein“ ist ein Gruppen-Name in der Liste (kl) – nicht mehr automatisch für alle, nur wenn zugeordnet. */
const MODG = [['chor', '🎵 Chor', 'Chor'], ['band', '🎸 Band', 'Band'], ['bigband', '🎺 Bigband', 'Bigband'], ['klavier', '🎹 Klavier', 'Klavier'], ['schlagzeug', '🥁 Schlagzeug', 'Schlagzeug'], ['allg', '🎼 Musik allgemein', 'Musik allgemein']];
const LMOD = ['allg'], OLDMOD = ['klavier', 'schlagzeug'], ALLG = 'Musik allgemein';
const modLabel = k => (MODG.find(m => m[0] === k) || [])[2];
const modOk = k => LMOD.includes(k) || (GRUPPEN.some(g => g[0] === k) && grpOk(k));
const isClass = k => /^\d{1,2}\s?[a-zäöü]?$/i.test(String(k || '').trim());
const lc = s => String(s || '').trim().toLowerCase();
// Gruppen eines Schüler-Zugangs: Gruppen-Namen aus der Liste + Module aus g (Chor/Band/Bigband/Klavier/Schlagzeug)
function memb(x) {
  if (!x || x.r === 'l') return [];
  const out = [];
  [...(x.kl || []).filter(k => !isClass(k)), ...(x.g || []).map(modLabel).filter(Boolean)].forEach(k => { if (!out.some(o => lc(o) === lc(k))) out.push(k); });
  return out;
}
// Namen vergleichen: Wörter sortiert, ohne Umlaute/Akzente – „Freitag, Susanne“ = „Susanne Freitag“
const nameKey = n => String(n || '').split(/[\s,]+/).map(translit).filter(Boolean).sort().join(' ');
function dupsOf(names) {
  const all = (MT.db().konten && MT.db().konten.liste) || [], seen = new Map(), out = [];
  names.forEach(n => { const k = nameKey(n), x = all.find(y => nameKey(y.name) === k);
    if (x) out.push({ name: n, x }); else if (seen.has(k)) out.push({ name: n, x: { name: seen.get(k), user: 'neu', kl: [] }, self: true }); else seen.set(k, n); });
  return out;
}
const classesOf = x => !x || x.r === 'l' ? [] : (x.kl || []).filter(isClass);
/* Jahrgangsstufe aus den Klassen/Gruppen-Namen (Martin 10.12.: Theorie/Musikgeschichte zeigen Schülern nur ihre Jahrgangsstufe).
   „7b“, „Bandklasse 5e“, „10“ → 7/5/10; „Chor alle 2026“ → keine. Steht verschlüsselt im Zugang als d.j. */
const jgOf = kl => { for (const k of (kl || [])) { const m = /(?:^|[^\d])(\d{1,2})\s?[a-zäöü]?(?![\dA-Za-zäöüß])/i.exec(String(k || '')); if (m && +m[1] >= 5 && +m[1] <= 13) return +m[1]; } return 0; };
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
const CODE_CH = 'abcdefghjkmnpqrstuvwxyz23456789';   // Codes wie gp67-fw3u (beim Prüfen egal ob groß/klein)
const newCode = () => { const r = crypto.getRandomValues(new Uint8Array(8)); let c = ''; r.forEach((b, i) => { c += CODE_CH[b % CODE_CH.length]; if (i === 3) c += '-'; }); return c; };
const translit = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[łŁ]/g, 'l').replace(/[øØ]/g, 'o').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '');
/* Benutzernamen (Martin 8.12.): Nachname[0..3] + Vorname[0..3] + Klasse (z. B. 5e) oder Zahl – z. B. EhrMar5e.
   Groß/klein ist beim Anmelden egal. Vorname = erstes Wort, Nachname = Rest. */
const cap1 = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const part3 = s => cap1(translit(s).replace(/-/g, '').slice(0, 3)) || 'X';
const splitName = name => { const w = String(name || '').trim().split(/\s+/).filter(Boolean); return { vor: w[0] || '', nach: w.slice(1).join(' ') }; };
const baseOf = name => { const n = splitName(name); return part3(n.nach || 'x') + part3(n.vor || 'x'); };
// Kürzel einer Klasse für den Benutzernamen: „Bandklasse 5e“ → 5e, „7a“ → 7a, „Chor“ → '' (dann eine Zahl)
const klSuffix = kl => { const m = /(\d{1,2})\s*([a-z])?(?![a-zäöüß])/i.exec(String(kl || '')); return m ? m[1] + (m[2] ? m[2].toLowerCase() : '') : ''; };
const normKl = s => String(s || '').split(/[,;]+/).map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean).filter((x, i, a) => a.findIndex(y => y.toLowerCase() === x.toLowerCase()) === i).slice(0, 8);
// Mögliche Benutzernamen zu einem Namen (zum Wiederfinden): neue Form mit Zahl 1–99 bzw. Klasse 1–13 + a–z, alte Form vorname.nachname.10–99
function userCands(name, mitKlassen) {
  const b = baseOf(name), n = splitName(name), out = [];
  for (let i = 1; i < 100; i++) out.push(b + i);
  if (mitKlassen) for (let g = 1; g <= 13; g++) for (const l of ['', ...'abcdefghijklmnopqrstuvwxyz']) for (const z of ['', '2', '3']) out.push(b + g + l + z);
  const vor = translit(n.vor), nach = translit(n.nach.replace(/\s+/g, '-')) || 'x';
  for (let i = 10; i < 100; i++) out.push(vor + '.' + nach + '.' + i);
  return out;
}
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
  if (k && S && S.adm && !t) ADMG.forEach(r => { if (k[r]) S.adm(r).setKey(b64d(k[r])); });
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
// Angemeldete Lehrkraft (auch Master) bleibt nach Neustart von Safari/App im Lehrkräfte-Bereich – sonst schicken Notenspieler, Foto-Scan, Band und Texttrainer zurück
try { if (ME && (ME.rolle === 'd' || (ME.rolle === 'l' && ADMIN))) sessionStorage.setItem('mtLehrkraftOffen', '1'); } catch (e) {}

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
    const wasReg = REG; KONTEN = k || null; setAktiv(!!k); REG = !!(f.paket && f.paket.reg); REGNUR = !!(f.paket && f.paket.regNur); if (f.paket) { const nf = f.paket.frei || {}, nl = f.paket.ln || {}, n2 = f.paket.ln2 || {}, nff = f.paket.lnf || {}; if (JSON.stringify(nf) !== JSON.stringify(FREI) || JSON.stringify(nl) !== JSON.stringify(LN) || JSON.stringify(n2) !== JSON.stringify(LN2) || JSON.stringify(nff) !== JSON.stringify(LNF)) { FREI = nf; LN = nl; LN2 = n2; LNF = nff; lsSet('mtFrei', JSON.stringify(FREI)); lsSet('mtLn', JSON.stringify(LN)); lsSet('mtLn2', JSON.stringify(LN2)); lsSet('mtLnf', JSON.stringify(LNF)); try { window.dispatchEvent(new Event('mt-frei')); } catch (er) {} } }
    if (wasReg !== REG && was === AKTIV) { const v = MT.view(); if (v === 'lkt' && window.LK && window.LK.rerender && !document.activeElement?.closest?.('form')) window.LK.rerender(); }
    if (was !== AKTIV) { const v = MT.view(); if (v === 'lkt' && window.LK && window.LK.rerender) window.LK.rerender(); else if (v === 'lieder' || v === 'band' || v === 'chords' || v === 'bigband' || v === 'klavsongs' || v === 'drumsongs') MT.show(v); }
    if (ME && k && !k[await idOf(ME.user)]) { logout(); MT.toast('Dein Zugang gilt nicht mehr. Frag deine Lehrkraft nach einem neuen.'); }
    // Gruppen geändert (z. B. Klavier dazu)? Schüler mit Passwort vom Zettel bekommen die neuen Module ohne neues Anmelden
    else if (ME && k && ME.rolle === 's' && LAST && LAST.typ === 'c' && LAST.code && normUser(LAST.user) === normUser(ME.user)) {
      const e = k[await idOf(ME.user)];
      if (e && e.w && !e.o && !e.p) try { const d = await openEntry(e, LAST.code); if ((d.g || []).slice().sort().join() !== ME.g.slice().sort().join() || (+d.j || 0) !== (ME.j || 0)) await apply(d, LAST.user, { typ: 'c', code: LAST.code }); } catch (er) { /* Passwort geändert – bleibt wie es ist */ }
    }
    if (k) ensureDemo2().catch(e => console.warn(e));
    if (ADMIN && k && !isTest()) ensureSwitched().then(ensureDemo).then(sweepPw).then(syncListe).then(markVorab).then(migOldMods).then(migJ).catch(e => console.warn(e));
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
  // Lehrkraft hat sich mit ihrem Code angemeldet → Zugang ist eingerichtet (kein Übernehmen mit Name + Kollegiums-Code mehr)
  if (d.r === 'l' && e.vb && ADMIN) saveKonten(k => { if (k[id]) { delete k[id].vb; k[id].ein = 1; } }).catch(er => console.warn(er));
  return ME;
}
/* Selbst als Lehrkraft registrieren (Martin 6.12.): mit dem Kollegiums-Code, den eine Lehrkraft einmal festlegt.
   Im Feld „reg“ von schul_konten liegen die Lehrkräfte-Schlüssel, verschlüsselt mit dem Kollegiums-Code. */
const normReg = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '');
/* Freigaben (Martin 15.12.): Lehrkraft gibt für eine Klasse (Kürzel wie 7b) Blöcke in Theorie und Musik – Mensch – Zeit frei.
   Liegt offen im Paket (p.frei = { '7b': { theo: [...], mg: [...] } }), enthält nur Kürzel und Lektions-IDs, keine Namen. */
let FREI = {}; try { FREI = JSON.parse(lsGet('mtFrei') || '{}') || {}; } catch (e) { FREI = {}; }
/* Leistungsnachweise (Martin 15.12.): Freischaltung je Klasse ('7b') oder Gruppe ('@chor') mit Zeitraum, offen im Paket:
   p.ln = { '7b': { 'theo:l1': { von: '2026-12-16', bis: '2026-12-22', by, t } } } – nur Kürzel, Block-IDs und Daten. */
let LN = {}; try { LN = JSON.parse(lsGet('mtLn') || '{}') || {}; } catch (e) { LN = {}; }
/* Zweite Chance von Hand (Martin 15.12.): p.ln2 = { Zugangs-ID: { 'theo:l1': { von, bis, by, t } } } – nur IDs und Daten, keine Namen */
let LN2 = {}; try { LN2 = JSON.parse(lsGet('mtLn2') || '{}') || {}; } catch (e) { LN2 = {}; }
/* Eigene Fassungen (Martin 16.12.): Lehrkraft sieht den Leistungsnachweis vorher, tauscht Fragen oder Aufgabenformen.
   Die Fassung liegt unter einem eigenen Code „lnf_…“ (sync.php wie bisher); offen im Paket nur der Verweis:
   p.lnf = { Benutzername der Lehrkraft: { 'theo:l1': 'lnf_…' } }. Jede gespeicherte Fassung bekommt einen neuen Code,
   damit angefangene/abgegebene Tests ihre Fragen behalten. */
let LNF = {}; try { LNF = JSON.parse(lsGet('mtLnf') || '{}') || {}; } catch (e) { LNF = {}; }
const lnfMem = {};
async function lnfGet(code) {
  if (!code || !/^lnf_[a-z0-9]{6,20}$/.test(code)) return null; if (lnfMem[code]) return lnfMem[code];
  try { const c = localStorage.getItem('mtLnfD_' + code); if (c) return (lnfMem[code] = JSON.parse(c)); } catch (e) {}
  if (!SYNC) return null;
  const r = await fetch(SYNC + '?code=' + code + '&t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('Die Fassung der Lehrkraft ließ sich nicht laden. Bitte Internet prüfen.');
  const j = await r.json(), d = j.paket && j.paket.ln; if (!d) return null; lnfMem[code] = d; try { localStorage.setItem('mtLnfD_' + code, JSON.stringify(d)); } catch (e) {} return d;
}
async function lnfSave(key, data) {
  if (!ADMIN) throw new Error('Bitte als Lehrkraft anmelden.');
  const rnd = [...crypto.getRandomValues(new Uint8Array(12))].map(b => (b % 36).toString(36)).join(''), code = 'lnf_' + rnd;
  const body = { code, key: await adminWrite(code), paket: { stuecke: [], v: 1, ln: Object.assign({}, data, { by: meU(), z: Date.now() }) } };
  const r = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }); let j = {}; try { j = await r.json(); } catch (e) {}
  if (r.status === 413) throw new Error('Die Fassung ist zu groß zum Speichern.');
  if (!r.ok || !j.ok) throw new Error('Speichern auf dem Webspace hat nicht geklappt' + (j.fehler ? ' (' + j.fehler + ')' : '') + '.');
  lnfMem[code] = body.paket.ln; try { localStorage.setItem('mtLnfD_' + code, JSON.stringify(body.paket.ln)); } catch (e) {}
  await lnfSet(key, code); return code;
}
async function lnfSet(key, code) {
  const me = meU(); await saveKonten(() => {}, p => { const f = p.lnf || {}; f[me] = f[me] || {}; if (code) f[me][key] = code; else delete f[me][key]; if (!Object.keys(f[me]).length) delete f[me];
    if (Object.keys(f).length) p.lnf = f; else delete p.lnf; LNF = JSON.parse(JSON.stringify(f)); lsSet('mtLnf', JSON.stringify(LNF)); });
}
let MYID = '', MYIDU = '';
const myId = () => { if (!ME || ME.rolle !== 's') return ''; if (MYIDU !== ME.user) { MYIDU = ME.user; MYID = ''; idOf(ME.user).then(i => { MYID = i; try { window.dispatchEvent(new Event('mt-frei')); } catch (e) {} }); } return MYID; };
const lnKeyOf = () => { if (!ME || ME.rolle !== 's') return ''; const u = normUser(ME.user), i = u.search(/\d/); if (i < 0) return ''; const r = u.slice(i);
  return Object.keys(LN).filter(k => k[0] !== '@' && (r === k || (/[a-z]$/.test(k) && r.startsWith(k) && /^\d+$/.test(r.slice(k.length))))).sort((a, b) => b.length - a.length)[0] || ''; };
function lnMine() {
  if (!ME || ME.rolle !== 's') return {}; const out = {}, tg = [lnKeyOf(), ...(ME.g || []).map(g => '@' + g)].filter(k => k && LN[k]);
  tg.forEach(t => Object.entries(LN[t] || {}).forEach(([k, x]) => { if (x && x.von && x.bis && (!out[k] || x.bis > out[k].bis)) out[k] = Object.assign({ tg: t }, x); }));
  const id = myId(); if (id && LN2[id]) Object.entries(LN2[id]).forEach(([k, x]) => { if (x && x.von && x.bis) out[k] = Object.assign({}, out[k] || {}, { z2: { von: x.von, bis: x.bis } }); });
  return out;
}
// Chor (Martin 15.12.): Theorie und „Musik – Mensch – Zeit“ sehen Schüler im Chor erst, wenn eine Lehrkraft sie freigibt
// (in der Benutzerverwaltung für den ganzen Chor oder in der Lektionsliste Blöcke für ihre Klasse)
// Mein Lehrplan (Martin 17.12.): Hat die Lehrkraft für die Klasse oder das Kind einen Plan gespeichert, sieht der Schüler ein Modul nur,
// wenn der Plan Blöcke daraus enthält. Ein eigener Plan für das Kind geht dem Plan der Klasse vor.
const freiEntry = () => { if (!ME || ME.rolle !== 's') return null; const id = myId(); if (id && FREI['#' + id]) return FREI['#' + id]; const k = freiKey(); return k ? FREI[k] : null; };
const lernFrei = mode => { if (!ME || ME.rolle !== 's') return true; const e = freiEntry(); if (e && Array.isArray(e.o)) return Array.isArray(e[mode]) && e[mode].length > 0;
  if (!(ME.g || []).includes('chor')) return true; const c = FREI['@chor'];
  if (c && c[mode]) return true; const k = freiKey(), f = k && FREI[k] && FREI[k][mode]; return Array.isArray(f) && f.length > 0; };
const freiKey = () => { if (!ME || ME.rolle !== 's') return ''; const u = normUser(ME.user), i = u.search(/\d/); if (i < 0) return ''; const r = u.slice(i);
  return Object.keys(FREI).filter(k => r === k || (/[a-z]$/.test(k) && r.startsWith(k) && /^\d+$/.test(r.slice(k.length)))).sort((a, b) => b.length - a.length)[0] || ''; };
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
  const k = KONTEN || {}, todo = db().liste.filter(x => x.r === 'l' && !x.pwSet && !x.o && !x.m && k[x.id] && !k[x.id].vb && !k[x.id].o && !k[x.id].x && !k[x.id].ein);
  if (!todo.length) return;
  await saveKonten(kk => todo.forEach(x => { if (kk[x.id] && !kk[x.id].o && !kk[x.id].x) kk[x.id].vb = 1; }));
}
// Kandidaten für einen Namen: neue Form NacVor1–99, alte Form vorname.nachname.10–99
async function idsForName(name) {
  const out = []; for (const u of userCands(name, false)) out.push({ user: u, id: await idOf(u) });
  return out;
}
const MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/* Registrieren (Martin 8.12.): Vorname, Nachname, E-Mail (für „Passwort vergessen“) + Kollegiums-Code.
   Die App vergibt Benutzername (z. B. EhrMar1) und Passwort-Code (z. B. gp67-fw3u); die Lehrkraft sieht beides später in ihrer Liste. */
async function register(vor, nach, email, regCode) {
  if (!SYNC) throw new Error('Für die Registrierung braucht die App einen Webspace.');
  vor = String(vor || '').trim().replace(/\s+/g, ' '); nach = String(nach || '').trim().replace(/\s+/g, ' '); email = String(email || '').trim();
  if (!vor || !nach) throw new Error('Bitte Vorname und Nachname eintragen.');
  if (!MAIL_RE.test(email)) throw new Error('Bitte eine gültige E-Mail-Adresse eintragen – damit bekommst du deine Zugangsdaten zurück, wenn du sie vergisst.');
  const name = vor.split(' ')[0] + ' ' + nach;
  const f = await fetchKonten(), p = f.paket;
  if (!p || !p.konten) throw new Error('Die Anmeldung ist an dieser Schule noch nicht eingerichtet.');
  if (!p.reg) throw new Error('An dieser Schule ist noch kein Kollegiums-Code festgelegt. Frag eine Lehrkraft, die schon einen Zugang hat.');
  let d; try { d = await openEntry(p.reg, normReg(regCode)); } catch (x) { throw new Error('Der Kollegiums-Code stimmt nicht.'); }
  if (!d.k || !d.k.admin) throw new Error('Der Kollegiums-Code ist beschädigt. Bitte neu festlegen lassen.');
  const prev = ADMIN; ADMIN = b64d(d.k.admin); KONTEN = p.konten;
  try {
    // Vom Master vorab angelegt? Dann diesen Zugang übernehmen (gleicher Benutzername), sonst – nur wenn erlaubt – neu anlegen.
    const pre = (await idsForName(name)).filter(c => p.konten[c.id] && p.konten[c.id].vb && !p.konten[c.id].o && !p.konten[c.id].ein);
    for (const c of pre.slice()) { const e = p.konten[c.id]; if (e.n && e.p && await fetchPw(pwCode(c.id, e.n)).catch(() => null)) pre.splice(pre.indexOf(c), 1); }   // hat schon ein eigenes Passwort
    if (pre.length > 1) throw new Error('Zu diesem Namen gibt es mehrere vorab angelegte Zugänge. Bitte den Master fragen.');
    if (!pre.length && p.regNur) throw new Error('Für „' + name + '“ ist noch kein Lehrkräfte-Zugang angelegt (oder er ist schon eingerichtet). Bitte Namen genau so schreiben, wie der Master ihn angelegt hat, oder ihn fragen.');
    let remote = []; if (p.liste) { try { remote = await decList(p.liste); } catch (e) { remote = []; } }
    const old = pre.length ? [...remote, ...db().liste].find(x => x && x.id === pre[0].id) : null;
    const user = pre.length ? (old && old.user) || pre[0].user : await userFor(name, new Set([...remote, ...db().liste].map(x => normUser(x && x.user))), '');
    const id = await idOf(user), g = d.g || ALLE(), code = newCode();
    const dd = { r: 'l', g, k: d.k, ps: rndHex(16), u: user, vn: vor.split(' ')[0] };
    const spx = pre.length && p.konten[id].sp ? await spOpen(p.konten[id].sp).catch(() => null) : null;
    if (spx) { dd.k = { admin: d.k.admin, lieder: spx.lieder, band: spx.band }; dd.t = spx.t; }
    const entry = Object.assign(await makeEntry(code, dd), { ein: 1 }); if (spx) entry.sp = p.konten[id].sp;
    await saveKonten(k => { k[id] = entry; });
    NEWUSER = user;
    await apply(dd, normUser(user), { typ: 'c', code });
    const L0 = db(); L0.liste = L0.liste.filter(x => x.id !== id);
    L0.liste.push(Object.assign({}, old || {}, { name, user, code, g, r: 'l', id, zeit: (old && old.zeit) || Date.now(), upd: Date.now(), by: (old && old.by) || normUser(user), pwSet: 0 }, spx ? { sp: spx, t: spx.t } : {}));
    delete L0.liste[L0.liste.length - 1].o; MT.save(); syncListe();
    await setMail(email).catch(x => MT.toast('E-Mail: ' + x.message));
    return { user, code, name };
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
  const cands = /\s/.test(q) ? userCands(q.replace(/\s+/g, ' '), true) : [q];
  for (const u of cands) { const id = await idOf(u); if (k[id] && !out.some(o => o.id === id)) out.push({ user: u, id }); }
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
  return `<div class="panel" style="border-color:#2c6e9e"><h2>🔎 ${f.length === 1 ? '1 Zugang' : f.length + ' Zugänge'} ohne Namen auf diesem Gerät</h2>
    <p class="lead" style="margin:0 0 8px">Diese Zugänge gibt es auf dem Webspace, ihre Namen wurden aber auf einem anderen Gerät angelegt. Auf dem Webspace liegen aus Datenschutzgründen keine Namen. <b>Gib den Namen (oder Benutzernamen) ein</b> – die App findet den passenden Zugang, holt ihn in deine Liste, und du kannst ihm einen neuen Code geben oder ihn sperren.</p>
    <form class="row" id="ktFind" style="align-items:center"><input type="text" id="ktFindQ" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="z. B. Anna Muster oder anna.muster.23" style="flex:1;min-width:200px;max-width:320px"><select id="ktFindG">${[['chor'], ['band'], ['bigband'], ['chor+band'], ['chor+bigband'], ['band+bigband'], ['chor+band+bigband']].map(([k]) => k.split('+')).filter(g => g.every(grpOk)).map(g => `<option value="${g.join('+')}">${esc(gNames(g, g.length > 1 ? 2 : 1))}</option>`).join('')}<option value="lehrer">🎓 Lehrkraft</option></select><button class="btn primary" type="submit">Suchen</button></form>
    <div class="plist" style="margin-top:10px">${f.map(x => `<div class="cust"><div><b>${lab(x)}</b><div class="meta" style="font-family:ui-monospace,Menlo,monospace">Kennung ${esc(x.id.slice(0, 8))}…</div></div><div class="row">${x.demo ? '' : `<button class="btn small ghost" data-ktfdel="${esc(x.id)}" type="button">🗑️ Löschen</button>`}</div></div>`).join('')}</div>
    <p class="meta" style="margin:8px 0 0">Tipp: „Löschen“ entfernt den Zugang ganz. Weißt du nicht, wem ein Zugang gehört, und braucht ihn niemand mehr, kannst du ihn so aufräumen.</p></div>`;
}
function masterHTML() {
  const m = db().liste.find(x => x.m);
  return `<div class="panel" style="border-color:#2c6e9e"><h2>👑 Master-Zugang</h2><p class="lead" style="margin:0 0 8px">Ein Zugang mit Benutzername und Passwort deiner Wahl, der <b>auf jedem Gerät</b> gilt und alles darf: Musik verwalten, alle Zugänge sehen, sperren und zurücksetzen – auch deinen eigenen. Andere Lehrkräfte können ihn nicht sperren.</p>
    <p class="meta" style="margin:0 0 6px">${m ? `✅ Master-Zugang: <b style="font-family:ui-monospace,Menlo,monospace">${esc(m.user)}</b>. Du kannst Benutzername oder Passwort hier neu festlegen.` : 'Noch kein Master-Zugang festgelegt.'}</p>
    <form class="form" id="ktMasterForm" autocomplete="off"><input type="text" id="ktMasterU" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Benutzername (z. B. deine E-Mail-Adresse)" value="${m ? esc(m.user) : ''}" style="max-width:340px"><input type="text" id="ktMasterP" class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Master-Passwort (mind. 8 Zeichen)" style="max-width:340px"><input type="text" id="ktMasterP2" class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Passwort wiederholen" style="max-width:340px"><div class="row"><button class="btn primary" type="submit">${m ? 'Neu festlegen' : 'Master-Zugang anlegen'}</button></div></form>
    <p class="meta" style="margin:6px 0 0">Tipp: Melde dich danach einmal mit dem Master-Zugang an und hinterlege unter „Angemeldet als …“ deine E-Mail-Adresse – dann kannst du ihn per „Passwort vergessen?“ zurückholen.</p></div>`;
}
function regHTML() {
  const inp = (a, ph, extra) => `<input type="text" ${a} autocomplete="off" autocapitalize="${extra === 'mail' ? 'none' : 'words'}" autocorrect="off" spellcheck="false"${extra === 'mail' ? ' inputmode="email"' : ''} placeholder="${ph}">`;
  return `<form class="form kt-reg" data-ktreg autocomplete="off"><h3 style="margin:0 0 6px">🎓 Als Lehrkraft registrieren</h3><p class="meta" style="margin:0 0 8px">${REGNUR ? 'Hat dich der Master angelegt? Dann trage deinen Namen <b>genau wie angelegt</b> ein.' : 'Mit dem <b>Kollegiums-Code</b>, den ihr im Kollegium bekommt.'} Die App gibt dir einen <b>Benutzernamen</b> (z. B. EhrMar1) und ein <b>Passwort</b> (z. B. gp67-fw3u). Beides siehst du später jederzeit in deiner Benutzerverwaltung.</p>
    <label>Vorname ${inp('data-krv', 'z. B. Anna')}</label>
    <label>Nachname ${inp('data-krn', 'z. B. Muster')}</label>
    <label>E-Mail (für „Passwort vergessen“) ${inp('data-krm', 'name@schule.de', 'mail')}</label>
    <label>Kollegiums-Code <input type="text" data-krc class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
    <p class="ferr" data-krerr hidden></p><div class="row"><button class="btn primary" type="submit">Registrieren</button></div></form>`;
}
// Ein Zettel mit Benutzername + Passwort (nach dem Registrieren, für die eigenen Unterlagen)
function ownSlipHTML(r) {
  return `<div class="panel" style="border-color:#1f4580;margin:0"><h3 style="margin:0 0 6px">✅ Du bist als Lehrkraft registriert</h3><p class="lead" style="margin:0 0 8px">Damit meldest du dich auf jedem Gerät an:</p>
    <p class="lead" style="margin:0 0 8px">Benutzername: <b style="font-family:ui-monospace,Menlo,monospace;font-size:18px">${esc(r.user)}</b><br>Passwort: <b style="font-family:ui-monospace,Menlo,monospace;font-size:18px">${esc(r.code)}</b></p>
    <p class="meta" style="margin:0 0 8px">Du siehst beides jederzeit in der Lehrerverwaltung → Verwaltung → Benutzerverwaltung. Vergessen? „Passwort oder Benutzername vergessen?“ schickt dir beides an deine E-Mail-Adresse.</p>
    <button class="btn small" type="button" data-ktslip>🖨️ Als Zettel drucken</button></div>`;
}
function bindReg(root, after) {
  (root || document).querySelectorAll('[data-ktreg]').forEach(f => f.onsubmit = async e => {
    e.preventDefault(); const er = f.querySelector('[data-krerr]'), b = f.querySelector('button[type=submit]'), v = s => f.querySelector(s).value;
    const bad = m => { er.textContent = m; er.hidden = false; b.disabled = false; b.textContent = 'Registrieren'; };
    er.hidden = true; b.disabled = true; b.textContent = 'Registriere …';
    try {
      const r = await register(v('[data-krv]'), v('[data-krn]'), v('[data-krm]'), v('[data-krc]'));
      f.innerHTML = ownSlipHTML(r);
      const sl = f.querySelector('[data-ktslip]'); if (sl) sl.onclick = () => printSheet([{ name: r.name, user: r.user, code: r.code, r: 'l', g: [] }], 'Lehrkraft', true);
      MT.toast('Registriert! Dein Benutzername: ' + r.user); if (after) after(r.user);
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
  if (L.typ === 'c') return `<div class="panel" style="margin:0 0 16px;border-color:#1f4580"><h2 style="margin:0 0 6px">🔑 Dein Zugang</h2><p class="lead" style="margin:0 0 8px">Benutzername: <b style="font-family:ui-monospace,Menlo,monospace">${esc((L.d && L.d.u) || L.user)}</b><br>Passwort: <b style="font-family:ui-monospace,Menlo,monospace">${esc(String(L.code || '').toLowerCase())}</b></p><button class="btn primary" type="button" data-ktrsc>Damit anmelden</button></div>`;
  return `<div class="panel" style="margin:0 0 16px;border-color:#1f4580"><h2 style="margin:0 0 6px">🔑 Neues Passwort festlegen</h2><p class="lead" style="margin:0 0 8px">Dein Benutzername: <b style="font-family:ui-monospace,Menlo,monospace">${esc(L.user)}</b></p>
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
  for (const room of ['lieder', 'band', 'bigband', 'klavier', 'drum']) {
    const nk = await adminWrite('schul_' + room);
    w = await masterPost({ code: 'schul_' + room, key: nk, neuKey: nk, masterwort: wort });   // 400 = Raum gibt es noch nicht
  }
  const d0 = db(); d0.liste = d0.liste.filter(x => !x.m); d0.liste.push({ name: '👑 Master-Zugang', user, code: '', g, r: 'l', id, zeit: Date.now(), upd: Date.now(), pwSet: 1, o: 1, m: 1 }); MT.save();
  switched = true; KONTEN = np.konten; setAktiv(true);
  await apply(dd, user, { typ: 'o' });
  if (S && S.adm) for (const r of ADMG) await S.adm(r).ensure().catch(e => console.warn(e));   // Bigband-/Klavier-/Schlagzeug-Schlüssel neu verpacken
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
  const first = d.vn || (/\./.test(user) ? user.split('.')[0] : '') || d.u || user;
  ME = { user, anz: d.u || user, vorname: first.charAt(0).toUpperCase() + first.slice(1), rolle: d.r === 'l' ? 'l' : d.r === 'd' ? 'd' : 's', g: Array.isArray(d.g) ? d.g : [] }; if (d.m && d.r === 'l') ME.m = 1; if (d.j && d.r !== 'l') ME.j = +d.j;
  lsSet(KK, JSON.stringify(ME));
  VIEW = null; try { sessionStorage.removeItem('mtSpaceView'); } catch (e) {}
  if (window.SCHUL && window.SCHUL.setSpace) window.SCHUL.setSpace(d.r === 'd' ? '' : d.t || '');
  if (d.k && d.k.lieder && window.TEXTT && window.TEXTT.setKey) window.TEXTT.setKey(b64d(d.k.lieder));
  if (d.k && d.k.band && window.SCHUL && window.SCHUL.setBandKey) window.SCHUL.setBandKey(b64d(d.k.band));
  if (d.k && window.SCHUL && window.SCHUL.adm) ADMG.forEach(r => { if (d.k[r]) window.SCHUL.adm(r).setKey(b64d(d.k[r])); });
  if (ME.rolle === 'd') try { sessionStorage.setItem('mtLehrkraftOffen', '1'); } catch (e) {}
  if (ME.rolle === 'l' && d.k && d.k.admin) { ADMIN = b64d(d.k.admin); lsSet(ADM, d.k.admin); try { sessionStorage.setItem('mtLehrkraftOffen', '1'); } catch (e) {} }
  if (ADMIN) setTimeout(() => syncListe(), 0);
  refresh(); if (d.r !== 'd') setTimeout(() => ensureDemo2().catch(() => {}), 0);
  if (window.SCHUL) { if (window.SCHUL.rawKey('lieder')) window.SCHUL.load('lieder', true).catch(() => {}); if (window.SCHUL.bandOpen()) window.SCHUL.load('band', true).catch(() => {}); if (window.SCHUL.adm) ADMG.forEach(r => { const A = window.SCHUL.adm(r); if (A.open()) window.SCHUL.load(r, true).catch(() => {}); else if (ADMIN) setTimeout(() => A.ensure().then(() => window.SCHUL.load(r, true)).catch(() => {}), 0); }); }
}
function logout() {
  try { document.dispatchEvent(new CustomEvent('mt-logout', { detail: { rolle: ME && ME.rolle } })); } catch (e) {}   // fortschritt.js: letzten Stand hochladen, Profil vom Gerät nehmen
  const wasL = ME && (ME.rolle === 'l' || ME.rolle === 'd');
  ME = null; ADMIN = null; LAST = null; lsDel(KK); lsDel(ADM); lsDel(KK + 'D'); lsDel(KK + 'M');
  VIEW = null; try { sessionStorage.removeItem('mtSpaceView'); } catch (e) {} if (window.SCHUL && window.SCHUL.setSpace) window.SCHUL.setSpace('');
  if (window.TEXTT && window.TEXTT.forgetKey) window.TEXTT.forgetKey();
  if (window.SCHUL && window.SCHUL.bandForget) window.SCHUL.bandForget();
  if (window.SCHUL && window.SCHUL.adm) ADMG.forEach(r => window.SCHUL.adm(r).forget());
  if (wasL) try { sessionStorage.removeItem('mtLehrkraftOffen'); } catch (e) {}
  refresh();
}
/* Schlüssel für den verschlüsselten Fortschritt auf dem Webspace (fortschritt.js).
   Schüler mit Passwort vom Zettel: Benutzer + Code (so kann die Lehrkraft mitlesen, wie bisher).
   Alle anderen Angemeldeten (Lehrkräfte, Master, Schüler mit eigenem Passwort – Martin 15.12.): Benutzer + das geheime
   Zufallswort ps aus dem eigenen Zugang. Das kennt nur, wer sich anmelden kann; so gleicht sich der Fortschritt auch bei
   ihnen automatisch auf allen Geräten ab. Demo-Zugang: nie. */
function fortSrc() {
  if (!ME || ME.rolle === 'd' || isTest() || !LAST || normUser(LAST.user) !== normUser(ME.user)) return '';
  if (ME.rolle === 's' && LAST.typ === 'c' && LAST.code) return LAST.code;
  return LAST.d && LAST.d.ps ? 'PS' + String(LAST.d.ps) : '';
}
const teacherSession = () => { try { return sessionStorage.getItem('mtLehrkraftOffen') === '1'; } catch (e) { return false; } };
// Darf dieses Gerät das Modul sehen? (vor der Einrichtung: wie bisher mit Passwort)
function sichtbar(modul) {
  if (!AKTIV) return !ADMG.includes(modul) || teacherSession();
  if (ME && (ME.rolle === 'l' || ME.rolle === 'd')) return true;
  if (teacherSession()) return true;
  return !!(ME && ME.g.includes(modul === 'band' || ADMG.includes(modul) ? modul : 'chor'));
}

/* ---------- Anmelde-Formular (Startseite, Unsere Lieder, Band, Lehrerverwaltung) ---------- */
let FN = 0;
function loginHTML(title, text) {
  const n = ++FN;
  return `<div class="panel kt-login" style="border-color:#1f4580">${title === '' ? '' : `<h2>${title || '🔑 Anmelden'}</h2>`}<p class="lead" style="margin:0 0 10px">${text || 'Mit deinem Benutzernamen und Passwort von deinem Zettel.'}${school() ? ' Auf diesem Leihgerät meldest du dich jedes Mal neu an.' : ' Auf deinem eigenen Gerät nur einmal.'}</p>
    <form class="form" data-ktform="${n}" autocomplete="off"><label>Benutzername <input type="text" data-ktu autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="z. B. EhrMar5e"></label>
    <label>Passwort <input type="text" data-ktc class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="z. B. gp67-fw3u"></label>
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
  if (ME && NEWUSER && normUser(NEWUSER) === normUser(ME.user) && LAST && LAST.code) return ownSlipHTML({ user: ME.anz || NEWUSER, code: String(LAST.code).toLowerCase() }).replace('margin:0"', 'margin:0 0 16px"');
  if (ME) return `<div class="panel" style="margin:0 0 16px;border-color:#1f4580">${NEWUSER === ME.user ? `<p class="lead" style="margin:0 0 8px">🎉 Du bist als Lehrkraft registriert. <b>Bitte notiere deinen Benutzernamen:</b> <b style="font-family:ui-monospace,Menlo,monospace">${esc(ME.anz || ME.user)}</b> – damit und mit deinem Passwort meldest du dich auf weiteren Geräten an. Beides steht auch in deiner Benutzerverwaltung.</p>` : ''}<div class="row" style="justify-content:space-between;align-items:center"><span>✅ Angemeldet als <b>${esc(ME.anz || ME.user)}</b>${isTest() ? ' (Test-Zugang)' : ME.m ? ' (Master)' : ME.rolle === 'l' ? ' (Lehrkraft)' : ME.rolle === 'd' ? ' (Demo – nur ansehen)' : ME.g.length ? ' · ' + gNames(ME.g) : ''}</span><button class="btn small ghost" type="button" data-ktout>Abmelden</button></div>${mailBoxHTML()}</div>`;
  if (skipped() && !MODE) return `<div class="row" style="margin:0 0 12px;justify-content:flex-end"><span class="meta">Ohne Anmeldung ·</span><button class="btn small ghost" type="button" data-ktmode="login">🔑 Anmelden</button></div>`;
  const btn = (m, t) => `<button type="button" class="btn${MODE === m ? ' primary' : ''}" data-ktmode="${m}">${t}</button>`;
  let h = `<div class="panel" style="margin:0 0 16px;border-color:#1f4580"><h2 style="margin:0 0 6px">🔑 Anmelden</h2><p class="lead" style="margin:0 0 10px">Mit deinem Zugang siehst du auch die Musik deiner Lehrkraft (Chor, Band oder Bigband). Alles andere kannst du auch ohne Anmeldung üben.</p>
    <div class="row" style="gap:8px">${btn('login', '🔑 Anmelden')}${btn('reg', '📝 Registrieren')}<button type="button" class="btn ghost" data-ktskip>Ohne Anmeldung weiter →</button></div>`;
  if (MODE === 'login') h += loginHTML('', AKTIV ? ' ' : 'Die Anmeldung wird gerade an deiner Schule eingerichtet. Wenn du schon einen Zugang hast, gib ihn hier ein.').replace('class="panel kt-login"', 'class="kt-login" style="margin-top:12px"');
  if (MODE === 'reg') h += `<div style="margin-top:12px"><p class="lead" style="margin:0 0 8px"><b>Schülerinnen und Schüler:</b> Deinen Zugang (Benutzername und Passwort) bekommst du auf einem Zettel von deiner Lehrkraft. Selbst registrieren geht nicht – so bleiben eure Namen nur bei der Lehrkraft und nicht im Internet.</p><p class="lead" style="margin:0 0 8px"><b>Lehrkräfte:</b> ${REG ? 'Registriere dich hier mit dem Kollegiums-Code.' : 'Deinen Zugang legt die Lehrkraft an, die den Musiktrainer an eurer Schule verwaltet. Frag sie danach.'}</p>${REG ? regHTML() : ''}</div>`;
  return h + '</div>';
}
function fillBoxes() {
  document.querySelectorAll('.ktBox').forEach(el => {
    el.innerHTML = boxHTML(); if (RESET) bindReset(el);
    el.querySelectorAll('[data-ktmode]').forEach(b => b.onclick = () => { MODE = MODE === b.dataset.ktmode && !skipped() ? '' : b.dataset.ktmode; fillBoxes(); const u = el.querySelector('[data-ktu]'); if (u) u.focus(); });
    const sl = el.querySelector('[data-ktslip]'); if (sl) { sl.onclick = () => printSheet([{ name: ME.vorname || '', user: ME.anz || ME.user, code: LAST && LAST.code, r: 'l', g: [] }], 'Lehrkraft');
      const ok = document.createElement('button'); ok.className = 'btn small primary'; ok.type = 'button'; ok.textContent = 'Notiert – weiter'; ok.style.marginLeft = '8px'; ok.onclick = () => { NEWUSER = ''; fillBoxes(); }; sl.after(ok); }
    const sk = el.querySelector('[data-ktskip]'); if (sk) sk.onclick = () => { setSkip(true); MODE = ''; fillBoxes(); };
    const lk = el.querySelector('[data-ktlk]'); if (lk) lk.onclick = () => { MODE = ''; if (window.LK && window.LK.openUsers) window.LK.openUsers(); else MT.show('lkt'); };
    const o = el.querySelector('[data-ktout]'); if (o) o.onclick = () => { if (!o.dataset.sure) { o.dataset.sure = 1; o.textContent = 'Wirklich abmelden?'; return; } logout(); MT.toast('Abgemeldet.'); };
    bindLogin(el, () => { MODE = ''; setSkip(false); refresh(); document.dispatchEvent(new Event('mt-login')); }); bindMail(el);
    bindReg(el, () => { setSkip(false); MODE = ''; refresh(); document.dispatchEvent(new Event('mt-login')); });
  });
}
// Module ein-/ausblenden
function lfHide() { const hide = (sel, on) => document.querySelectorAll(sel).forEach(el => { if (on) el.dataset.ktHidden = '1'; else delete el.dataset.ktHidden; });
  hide('#v-home [data-go="theo"]:not([data-gs]), [data-lgo="theo"]', !lernFrei('theo'));
  hide('#v-home [data-go="mg"], [data-lgo="mg"]', !lernFrei('mg')); }
window.addEventListener('mt-frei', () => { try { lfHide(); } catch (e) {} });
function refresh() {
  fillBoxes(); try { demoStyle(); } catch (e) {}
  const hide = (sel, on) => document.querySelectorAll(sel).forEach(el => { if (on) el.dataset.ktHidden = '1'; else delete el.dataset.ktHidden; });
  lfHide();
  hide('#homeSongs', !sichtbar('lieder'));
  hide('#v-home [data-go="band"]', !sichtbar('band'));
  hide('#v-home [data-go="bigband"]', !sichtbar('bigband'));
  hide('#v-home [data-go="klavsongs"]', !sichtbar('klavier'));
  hide('#v-home [data-go="drumsongs"]', !sichtbar('schlagzeug'));
  hide('#homeBSongs', !sichtbar('lieder'));
  let st = $('#ktStyle'); if (!st) { st = document.createElement('style'); st.id = 'ktStyle'; st.textContent = '[data-kt-hidden]{display:none!important}'; document.head.appendChild(st); }
  if (window.TEXTT && window.TEXTT.refresh) try { window.TEXTT.refresh(); } catch (e) {}
}


/* ================= Schulkopf für Leistungsnachweise (Martin 15.12.) =================
   Eine Lehrkraft lädt den Schulkopf als JPEG/PNG oder PDF hoch; die App macht daraus ein Bild (bei PDF: erste Seite,
   oberer Teil bis zur ersten großen Lücke) und legt es offen unter dem Code „schul_kopf“ auf dem Webspace ab (sync.php wie bisher).
   Der Kopf steht oben auf jedem Ausdruck eines Leistungsnachweises. */
const KOPF = 'schul_kopf';
let KOPFD = null; try { KOPFD = lsGet('mtKopf') || null; } catch (e) {}
let kopfLoaded = 0;
async function kopfGet(force) {
  if (!SYNC) return KOPFD || '';
  if (!force && kopfLoaded && Date.now() - kopfLoaded < 300000) return KOPFD || '';
  try { const r = await fetch(SYNC + '?code=' + KOPF + '&t=' + Date.now(), { cache: 'no-store' }); kopfLoaded = Date.now();
    if (r.status === 404) { KOPFD = null; lsDel('mtKopf'); return ''; }
    if (r.ok) { const j = await r.json(); KOPFD = (j.paket && j.paket.kopf) || null; if (KOPFD) { try { localStorage.setItem('mtKopf', KOPFD); } catch (e) {} } else lsDel('mtKopf'); } } catch (e) {}
  return KOPFD || '';
}
async function kopfSet(d) {
  if (!ADMIN) throw new Error('Bitte als Lehrkraft anmelden.');
  const body = d ? { code: KOPF, key: await adminWrite(KOPF), paket: { stuecke: [], v: 1, kopf: d } } : { code: KOPF, key: await adminWrite(KOPF), loeschen: true };
  const r = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }); let j = {}; try { j = await r.json(); } catch (e) {}
  if (r.status === 409) throw new Error('Der Schulkopf wurde mit einem anderen Lehrkräfte-Zugang angelegt.');
  if (!r.ok || !j.ok) throw new Error('Speichern auf dem Webspace hat nicht geklappt' + (j.fehler ? ' (' + j.fehler + ')' : '') + '.');
  KOPFD = d || null; kopfLoaded = Date.now(); if (d) { try { localStorage.setItem('mtKopf', d); } catch (e) {} } else lsDel('mtKopf');
}
// Datei → Leinwand (PDF: erste Seite mit MuPDF, sonst Bild)
async function kopfCanvas(file) {
  const cv = document.createElement('canvas'), cx = cv.getContext('2d');
  if (/pdf/i.test(file.type) || /\.pdf$/i.test(file.name)) {
    const mupdf = await import(new URL('lib/mupdf/mupdf.js', location.href).href), doc = mupdf.Document.openDocument(new Uint8Array(await file.arrayBuffer()), 'application/pdf');
    const page = doc.loadPage(0), b = page.getBounds(), z = 1600 / Math.max(1, b[2] - b[0]), pix = page.toPixmap(mupdf.Matrix.scale(z, z), mupdf.ColorSpace.DeviceRGB, false);
    const png = pix.asPNG().slice(); pix.destroy && pix.destroy(); doc.destroy && doc.destroy();
    const img = await createImageBitmap(new Blob([png], { type: 'image/png' })); cv.width = img.width; cv.height = img.height; cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0); return { cv, pdf: true };
  }
  const img = await createImageBitmap(file), sc = Math.min(1, 1600 / img.width); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height); return { cv, pdf: false };
}
// Oberer Rand weg, Ende des Kopfs = erste große weiße Lücke nach dem Inhalt (in % der Höhe)
function kopfAuto(cv) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data, ink = new Array(h).fill(false);
  for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x += 2) { const i = (y * w + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 690) n++; } ink[y] = n > 1; }
  let top = ink.indexOf(true); if (top < 0) return { top: 0, end: 100 }; let gap = 0, last = top, end = h; const need = Math.max(16, Math.round(h * 0.05));
  for (let y = top; y < h; y++) { if (ink[y]) { last = y; gap = 0; } else if (++gap >= need && last - top > h * 0.02) { end = last + 8; break; } }
  return { top: Math.max(0, top - 6) / h * 100, end: Math.min(h, end) / h * 100 };
}
function kopfCut(cv, top, end) { const h = cv.height, y0 = Math.round(h * top / 100), y1 = Math.max(y0 + 10, Math.round(h * end / 100)), o = document.createElement('canvas'); o.width = cv.width; o.height = y1 - y0; o.getContext('2d').drawImage(cv, 0, y0, cv.width, y1 - y0, 0, 0, cv.width, y1 - y0); return o.toDataURL('image/jpeg', 0.85); }
const KV = { src: null, top: 0, end: 100, busy: false };
function kopfHTML() {
  const cur = KOPFD;
  return `<details class="cust" style="display:block;margin:0 0 10px;border-color:#1f4580"${KV.src ? ' open' : ''} id="ktKopfD"><summary style="cursor:pointer"><b>🏫 Schulkopf für Leistungsnachweise</b> <span class="meta">${cur ? '– hinterlegt' : '– noch keiner'}</span></summary>
    <p class="meta" style="margin:4px 0 8px">Der Schulkopf steht oben auf jedem Ausdruck eines Leistungsnachweises (mit Name, Klasse, Datum). Lade ihn als PDF oder Bild (JPEG/PNG) hoch. Bei einer PDF nimmt die App den oberen Teil der ersten Seite – unten kannst du die Höhe anpassen.</p>
    ${cur && !KV.src ? `<div style="border:1px solid #c7cfdb;border-radius:8px;padding:6px;background:#fff;margin:0 0 8px"><img src="${cur}" alt="Schulkopf" style="display:block;max-width:100%;max-height:160px"></div>` : ''}
    ${KV.src ? `<div style="border:2px solid #1f4580;border-radius:8px;padding:6px;background:#fff;margin:0 0 8px"><img id="ktKopfPrev" src="${kopfCut(KV.src, KV.top, KV.end)}" alt="Vorschau" style="display:block;max-width:100%;max-height:220px"></div>
      <label class="meta" style="display:block">Oben abschneiden <input type="range" id="ktKopfT" min="0" max="60" step="0.5" value="${KV.top}" style="width:100%"></label>
      <label class="meta" style="display:block">Unten abschneiden (Höhe des Kopfs) <input type="range" id="ktKopfE" min="3" max="100" step="0.5" value="${KV.end}" style="width:100%"></label>
      <div class="row" style="gap:6px;margin-top:6px"><button class="btn small primary" type="button" id="ktKopfOk"${KV.busy ? ' disabled' : ''}>💾 Schulkopf speichern</button><button class="btn small ghost" type="button" id="ktKopfX">Abbrechen</button></div>`
    : `<div class="row" style="gap:6px"><label class="btn small${cur ? ' ghost' : ' primary'}" style="cursor:pointer">📄 ${cur ? 'Neuen Schulkopf hochladen' : 'Schulkopf hochladen (PDF oder Bild)'}<input type="file" id="ktKopfF" accept="application/pdf,.pdf,image/jpeg,image/png" hidden></label>${cur ? '<button class="btn small ghost" type="button" id="ktKopfDel">🗑️ Entfernen</button>' : ''}</div>`}
    ${KV.busy ? '<p class="meta">Wird verarbeitet …</p>' : ''}</details>`;
}
function kopfBind(root, rerender) {
  const f = root.querySelector('#ktKopfF'); if (f) f.onchange = async () => { const file = f.files && f.files[0]; if (!file) return; KV.busy = true; rerender();
    try { const { cv, pdf } = await kopfCanvas(file); const a = pdf ? kopfAuto(cv) : { top: 0, end: 100 }; Object.assign(KV, { src: cv, top: Math.round(a.top * 2) / 2, end: Math.round(a.end * 2) / 2 }); }
    catch (e) { console.warn(e); MT.toast('Die Datei ließ sich nicht öffnen. Bitte eine PDF oder ein JPEG/PNG nehmen.'); } KV.busy = false; rerender(); };
  const t = root.querySelector('#ktKopfT'), e = root.querySelector('#ktKopfE'), pv = root.querySelector('#ktKopfPrev');
  const upd = () => { KV.top = +t.value; KV.end = Math.max(+e.value, KV.top + 2); if (pv) pv.src = kopfCut(KV.src, KV.top, KV.end); };
  if (t) t.oninput = upd; if (e) e.oninput = upd;
  const ok = root.querySelector('#ktKopfOk'); if (ok) ok.onclick = async () => { ok.disabled = true; try { let d = kopfCut(KV.src, KV.top, KV.end); if (d.length > 900000) { const c = document.createElement('canvas'), im = await createImageBitmap(await (await fetch(d)).blob()); c.width = Math.round(im.width / 2); c.height = Math.round(im.height / 2); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); d = c.toDataURL('image/jpeg', 0.8); }
    await kopfSet(d); KV.src = null; MT.toast('🏫 Schulkopf gespeichert – er steht jetzt auf jedem Ausdruck.'); } catch (er) { MT.toast(er.message || 'Speichern hat nicht geklappt.'); } rerender(); };
  const x = root.querySelector('#ktKopfX'); if (x) x.onclick = () => { KV.src = null; rerender(); };
  const del = root.querySelector('#ktKopfDel'); if (del) del.onclick = async () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Wirklich entfernen?'; return; } try { await kopfSet(null); MT.toast('Schulkopf entfernt.'); } catch (er) { MT.toast(er.message || 'Hat nicht geklappt.'); } rerender(); };
  const dd = root.querySelector('#ktKopfD'); if (dd && !kopfLoaded) kopfGet().then(() => { if (KOPFD && dd.isConnected) rerender(); });
}

/* ================= Mein Bereich (Martin 15.12.) =================
   Jede Lehrkraft sieht oben nur ihre eigenen Klassen und Gruppen (selbst angelegt oder als Lehrkraft der Gruppe eingetragen)
   und kommt mit einem Tipp zu Schülern, Fortschritt und Noten der Leistungsnachweise. Der Master wählt eine Lehrkraft aus. */
function meinBereichHTML(L) {
  const master = !!(ME && ME.m), tl = master ? L.filter(x => x.r === 'l').sort((a, b) => a.name.localeCompare(b.name, 'de')) : [];
  if (master && V.lk && !tl.some(x => normUser(x.user) === V.lk)) V.lk = '';
  const kids = L.filter(x => x.r !== 'l' && lkHit(x)); if (!kids.length && !master) return '';
  const tiles = [], add = (typ, k, lab) => { const n = kids.filter(x => (typ === 'c' ? classesOf(x) : memb(x)).some(z => lc(z) === lc(k))).length; if (n && !tiles.some(t => t.typ === typ && lc(t.k) === lc(k))) tiles.push({ typ, k, lab, n }); };
  [...new Set(kids.flatMap(classesOf))].sort((a, b) => a.localeCompare(b, 'de', { numeric: true })).forEach(k => add('c', k, 'Klasse ' + k));
  kids.forEach(x => memb(x).forEach(k => add('g', k, k)));
  const who = master ? (V.lk ? (tl.find(x => normUser(x.user) === V.lk) || {}).name : '') : '';
  return `<div class="panel" style="border-color:#0f5e9c"><h2>🏫 ${master ? (who ? 'Bereich von ' + esc(who) : 'Bereiche der Lehrkräfte') : 'Mein Bereich: meine Klassen und Gruppen'}</h2>
    ${master ? `<label class="meta" style="display:block;font-weight:600;margin:0 0 8px">Lehrkraft<select id="ktLk" style="display:block;margin-top:4px;min-width:220px;font-size:16px;padding:6px 8px;border-radius:10px;border:1px solid #c7cfdb;background:#fff"><option value="">Alle Lehrkräfte</option>${tl.map(x => `<option value="${esc(normUser(x.user))}"${normUser(x.user) === V.lk ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : '<p class="meta" style="margin:0 0 8px">Hier siehst du nur deine eigenen Klassen und Gruppen. Tippe darauf: Dann siehst du die Schülerinnen und Schüler mit ihrem Fortschritt, ihren Übungszeiten und den Noten der Leistungsnachweise. Dort kannst du auch die zweite Chance freischalten.</p>'}
    ${tiles.length ? mbGrid(tiles) : '<p class="meta" style="margin:0">Noch keine Klassen oder Gruppen.</p>'}</div>`;
}
/* ================= Meine Planung von Leistungsnachweisen (Martin 15.12.) =================
   Die Lehrkraft lädt ihren Stundenplan hoch (PDF, Foto oder Scan). Die App liest ihn im Browser (Text der PDF über MuPDF,
   sonst Texterkennung mit Tesseract aus lib/ocr – nichts geht an fremde Server) und findet Wochentage, Stunden, Uhrzeiten
   und Klassen. Danach lässt sich alles von Hand nachbessern. Gespeichert wird nur die Tabelle (Tag × Stunde → Klasse/Gruppe)
   mit den Uhrzeiten und Ferien – verschlüsselt wie die Namensliste (p.plaene, nur für Lehrkräfte lesbar).
   Damit plant sie je Klasse und Block: „Lektionen geschafft bis“ (lz) + Test in einer echten Musikstunde → p.ln. */
const PL_TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
const PL_Z = [['08:00', '08:45'], ['08:45', '09:30'], ['09:50', '10:35'], ['10:35', '11:20'], ['11:35', '12:20'], ['12:20', '13:05'], ['13:15', '14:00'], ['14:00', '14:45'], ['14:45', '15:30'], ['15:30', '16:15']];
const PV = { open: false, edit: false, g: null, img: '', busy: '', msg: '', tg: '', m: 'theo', jg: null, rows: {}, start: '', wo: 3 };
const plDb = () => { const k = db(); if (!k.plaene || typeof k.plaene !== 'object' || Array.isArray(k.plaene)) k.plaene = {}; return k.plaene; };
const plMine = () => { const x = plDb()[meU()]; return x && !x.del && x.s ? x : null; };
function plSave(pl) { plDb()[meU()] = { z: pl.z, s: pl.s, f: pl.f || '', upd: Date.now() }; MT.save(); syncListe(); }
const plYmd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const plAdd = (ymd, n) => { const d = new Date(ymd + 'T12:00'); d.setDate(d.getDate() + n); return plYmd(d); };
const plWd = ymd => (new Date(ymd + 'T12:00').getDay() + 6) % 7;
const plDE = ymd => { const [, m, d] = ymd.split('-'); return ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][plWd(ymd)] + ' ' + +d + '.' + +m + '.'; };
const plHM = s => { const m = /(\d{1,2})[:.](\d{2})/.exec(String(s || '')); return m ? m[1].padStart(2, '0') + ':' + m[2] : ''; };
const plPlus = (hm, min) => { const [h, m] = hm.split(':').map(Number), t = h * 60 + m + min; return String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
// Ferien und freie Tage: je Zeile „23.12.2026–09.01.2027“ oder ein Datum („06.01.2027“); Jahr darf fehlen
function plFerien(txt) {
  const out = [], yr = new Date().getFullYear(), dt = (d, m, y) => { y = y ? (+y < 100 ? 2000 + +y : +y) : (+m >= 8 ? yr : yr + 1); if (!y) return ''; return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); };
  String(txt || '').split(/\n|;/).forEach(l => { const ds = [...l.matchAll(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})?/g)].map(m => dt(m[1], m[2], m[3])).filter(Boolean); if (ds.length) out.push([ds[0], ds[1] || ds[0]]); });
  return out;
}
const plFrei = (pl, ymd) => plFerien(pl.f).some(([a, b]) => ymd >= a && ymd <= b);
// Lernfrist: letzter Schultag vor dem Test (kein Wochenende, keine Ferien)
const plVorher = (pl, ymd) => { let d = plAdd(ymd, -1); for (let i = 0; i < 30 && (plWd(d) > 4 || (pl && plFrei(pl, d))); i++) d = plAdd(d, -1); return d; };
// Ziel (Klasse '7b' oder Gruppe '@chor') aus dem Text einer Zelle
const PL_GRP = MODG.filter(m => m[0] !== 'allg');
function plKey(txt) {
  const t = ' ' + String(txt || '').toLowerCase().replace(/ä/g, 'ae') + ' ', out = [];
  for (const m of t.matchAll(/(?:^|[^0-9a-z])(\d{1,2})\s?([a-h])[a-h\/]*(?![a-z])/g)) { const k = +m[1] + m[2]; if (+m[1] >= 5 && +m[1] <= 13 && !out.includes(k)) out.push(k); }
  if (!out.length) for (const [g, , n] of PL_GRP) if (new RegExp('(^|[^a-z])(' + g + '|' + lc(n) + (g === 'chor' ? '|cho' : '') + ')([^a-z]|$)').test(t)) { out.push('@' + g); break; }
  return out.join(',');
}
const plTgs = v => String(v || '').split(',').filter(Boolean);
const plMusik = txt => /(^|[^a-zäöü])(mu|mus|musik|chor|band|bigband|bläser|blaeser|klavier|schlagzeug|instr\w*)([^a-zäöü]|$)/i.test(String(txt || ''));
function plTargets() {
  const K = window.KONTO || {}; let ks = [], gs = []; try { ks = K.klassen ? K.klassen() : []; } catch (e) {} try { gs = K.lnGruppen ? K.lnGruppen() : []; } catch (e) {}
  return ks.map(x => ({ key: x.key, label: lc(x.label) === x.key ? 'Klasse ' + x.key : x.label, j: x.j || jgOf([x.key]) })).concat(gs.map(x => ({ key: x.key, label: String(x.label).replace(/^Gruppe: /, ''), j: 0 })));
}
const plLabel = k => { const t = plTargets().find(x => x.key === k); return t ? t.label : k[0] === '@' ? (modLabel(k.slice(1)) || k.slice(1)) : 'Klasse ' + k; };
const plShort = k => k[0] === '@' ? (modLabel(k.slice(1)) || k.slice(1)) : k;
// Alle Musikstunden einer Klasse/Gruppe ab einem Tag (ohne Ferien)
function plStunden(pl, tg, from, weeks) {
  const out = []; let ymd = from;
  for (let i = 0; i < weeks * 7; i++, ymd = plAdd(ymd, 1)) { const wd = plWd(ymd); if (wd > 4 || plFrei(pl, ymd)) continue;
    for (let h = 0; h < pl.z.length; h++) if (plTgs(pl.s[wd + '-' + h]).includes(tg) && pl.z[h][0] && pl.z[h][1]) out.push({ ymd, h, von: ymd + 'T' + pl.z[h][0], bis: ymd + 'T' + pl.z[h][1] }); }
  return out;
}
const plStLab = x => `${plDE(x.ymd)}, ${x.h + 1}. Std. (${x.von.slice(11)}–${x.bis.slice(11)})`;
/* ---------- Stundenplan erkennen ---------- */
let PLW = null, PLP = null;
async function plInit() {
  if (!PLW) {
    if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/ocr/tesseract.min.js'; s.onload = ok; s.onerror = () => no(new Error('Texterkennung nicht geladen')); document.head.appendChild(s); });
    const base = new URL('lib/ocr/', location.href).href;
    PLW = await window.Tesseract.createWorker('deu', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: true, cacheMethod: 'none', workerBlobURL: false,
      logger: m => { if (PLP && m && m.progress != null && /recogn/i.test(m.status || '')) PLP(Math.round(m.progress * 100)); } });
    await PLW.setParameters({ tessedit_pageseg_mode: '11' });
  }
}
async function plOcr(cv, onProg, raw) {
  await plInit(); PLP = onProg || null;
  const pc = raw ? plCanvas(cv, raw) : plPrep(cv), k = cv.width / pc.width, r = await PLW.recognize(pc, {}, { blocks: true }), out = [];
  (r.data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => (l.words || []).forEach(w => { if (w.text && w.text.trim() && (w.confidence == null || w.confidence > 20)) out.push({ t: w.text.trim(), x0: w.bbox.x0 * k, y0: w.bbox.y0 * k, x1: w.bbox.x1 * k, y1: w.bbox.y1 * k }); }))));
  return out;
}
// Für die Texterkennung: gerade gedreht, groß genug, grau, Tabellenlinien weiß (sonst liest Tesseract „|8:40“ als „18:40“)
function plSkew(src) {
  const k = Math.min(1, 700 / src.width), w = Math.round(src.width * k), h = Math.round(src.height * k), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 130) pts.push(x - w / 2, y - h / 2); }
  if (pts.length < 200) return 0; let best = 0, bv = -1;
  for (let deg = -4; deg <= 4.001; deg += 0.25) { const r = deg * Math.PI / 180, sn = Math.sin(r), cs = Math.cos(r), bins = new Float64Array(h * 2 + 4);
    for (let i = 0; i < pts.length; i += 2) { const yy = Math.round(-pts[i] * sn + pts[i + 1] * cs + h); if (yy >= 0 && yy < bins.length) bins[yy]++; }
    let v = 0; for (let i = 0; i < bins.length; i++) v += bins[i] * bins[i]; if (v > bv) { bv = v; best = r; } }
  return Math.abs(best) < 0.002 ? 0 : best;
}
function plPrep(src) {
  const sc = Math.min(3, Math.max(1, 2400 / src.width)), cv = document.createElement('canvas'); cv.width = Math.round(src.width * sc); cv.height = Math.round(src.height * sc);
  const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  // schief fotografiert? Winkel suchen, bei dem die Tabellenlinien am geradesten liegen (Zeilensummen am „spitzesten“)
  const a = plSkew(src); if (a) { g.translate(cv.width / 2, cv.height / 2); g.rotate(-a); g.translate(-cv.width / 2, -cv.height / 2); }
  g.drawImage(src, 0, 0, cv.width, cv.height); g.setTransform(1, 0, 0, 1, 0, 0);
  const W = cv.width, H = cv.height, id = g.getImageData(0, 0, W, H), d = id.data, y8 = new Uint8ClampedArray(W * H);
  for (let i = 0; i < W * H; i++) { const v = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) | 0; y8[i] = v; }
  const dark = v => v < 150, rowD = new Array(H).fill(0), colD = new Array(W).fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dark(y8[y * W + x])) { rowD[y]++; colD[x]++; }
  for (let y = 0; y < H; y++) if (rowD[y] > W * 0.45) for (let x = 0; x < W; x++) y8[y * W + x] = 255;
  for (let x = 0; x < W; x++) if (colD[x] > H * 0.45) for (let y = 0; y < H; y++) y8[y * W + x] = 255;
  for (let i = 0; i < W * H; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = y8[i]; d[i * 4 + 3] = 255; } g.putImageData(id, 0, 0); return cv;
}
function plCanvas(img, maxW) { const sc = Math.min(1, maxW / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height); return cv; }
const plPrev = cv => { const c = plCanvas(cv, 1400); return c.toDataURL('image/jpeg', 0.75); };
async function plWords(file, onProg) {
  if (/pdf/i.test(file.type) || /\.pdf$/i.test(file.name)) {
    const mupdf = await import(new URL('lib/mupdf/mupdf.js', location.href).href), doc = mupdf.Document.openDocument(new Uint8Array(await file.arrayBuffer()), 'application/pdf');
    const page = doc.loadPage(0), b = page.getBounds(), W = [];
    let cur = null; const flush = () => { if (cur && cur.t.trim()) W.push(cur); cur = null; };
    page.toStructuredText('preserve-whitespace').walk({
      beginLine() { flush(); },
      onChar(c, o, font, size, q) { const x0 = Math.min(q[0], q[2], q[4], q[6]), x1 = Math.max(q[0], q[2], q[4], q[6]), y0 = Math.min(q[1], q[3], q[5], q[7]), y1 = Math.max(q[1], q[3], q[5], q[7]);
        if (!c.trim()) { flush(); return; } if (cur && x0 - cur.x1 > Math.max(2, size * 0.35)) flush();
        if (!cur) cur = { t: '', x0, y0, x1, y1 }; cur.t += c; cur.x1 = Math.max(cur.x1, x1); cur.y0 = Math.min(cur.y0, y0); cur.y1 = Math.max(cur.y1, y1); },
      endLine() { flush(); }
    });
    const z = 2.5, pix = page.toPixmap(mupdf.Matrix.scale(z, z), mupdf.ColorSpace.DeviceRGB, false), png = pix.asPNG().slice();
    const img = await createImageBitmap(new Blob([png], { type: 'image/png' })), cv = plCanvas(img, 3000), k = cv.width / Math.max(1, b[2] - b[0]);
    if (W.reduce((a, w) => a + w.t.length, 0) > 25) return { words: W.map(w => ({ t: w.t, x0: (w.x0 - b[0]) * k, x1: (w.x1 - b[0]) * k, y0: (w.y0 - b[1]) * k, y1: (w.y1 - b[1]) * k })), img: plPrev(cv), ocr: false };
    return Object.assign(await plOcrBest(cv, onProg), { img: plPrev(cv), ocr: true });
  }
  const img = await createImageBitmap(file), cv = plCanvas(img, 2600);
  return Object.assign(await plOcrBest(cv, onProg), { img: plPrev(cv), ocr: true });
}
/* Mehrere Versuche, das beste Ergebnis zählt: Bildschirmfotos mit großer Schrift lesen sich verkleinert am besten,
   Fotos und kleine Schrift vergrößert, gerade gedreht und ohne Tabellenlinien */
const plScore = (w, ln) => { const P = plParse(w, ln); return P ? P.days * 10 + P.rows * 8 + Object.keys(P.s).length * 3 : w.length / 100; };
// Waagrechte Tabellenlinien (für Pläne ohne lesbare Stunden-Nummern, z. B. Bildschirmfotos aus dem Stundenplan-Programm)
function plLines(cv) {
  const W = cv.width, H = cv.height, d = cv.getContext('2d').getImageData(0, 0, W, H).data, out = []; let run = null;
  for (let y = 0; y < H; y++) { let n = 0; for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 200) n++; }
    if (n > W / 2 * 0.6) { if (run && y - run[1] <= 2) run[1] = y; else { if (run) out.push((run[0] + run[1]) / 2); run = [y, y]; } } }
  if (run) out.push((run[0] + run[1]) / 2); return out;
}
async function plOcrBest(cv, onProg) {
  const ln = plLines(cv);
  const tries = [0, cv.width > 900 ? 820 : -1, cv.width > 1600 ? 1300 : -1].filter(x => x >= 0); let best = null, bs = -1;
  for (let i = 0; i < tries.length; i++) { const w = await plOcr(cv, onProg && (p => onProg(Math.round((i + p / 100) / tries.length * 100))), tries[i]), sc = plScore(w, ln);
    if (sc > bs) { bs = sc; best = w; } }
  const P = best && plParse(best, ln); let cells = null;
  if (P && P.grid) { try { cells = await plZellen(cv, P.grid, onProg && (p => onProg('Zellen ' + p))); } catch (e) { console.warn(e); } }
  return { words: best || [], lines: ln, cells };
}
const PL_WD = [/^mo(ntag)?\.?$/i, /^di(enstag)?\.?$/i, /^mi(ttwoch)?\.?$/i, /^do(nnerstag)?\.?$/i, /^fr(eitag)?\.?$/i];
const plMed = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
// Wörter mit Lage → { s: {'Tag-Stunde': Ziel}, n: {'Tag-Stunde': Text}, z: [[von, bis]] } oder null
function plParse(words, lines) {
  const W = words.map(w => ({ t: String(w.t).trim().replace(/^[|([]+|[|)\],;:]+$/g, ''), x0: w.x0, x1: w.x1, y0: w.y0, y1: w.y1 })).filter(w => w.t).map(w => Object.assign(w, { cx: (w.x0 + w.x1) / 2, cy: (w.y0 + w.y1) / 2 }));
  const hg = plMed(W.map(w => w.y1 - w.y0)) || 10, cand = PL_WD.map(re => W.filter(w => re.test(w.t)));
  let best = null;
  cand.flat().forEach(c => { const pick = cand.map(cs => cs.filter(w => Math.abs(w.cy - c.cy) < hg * 1.5).sort((a, b) => Math.abs(a.cy - c.cy) - Math.abs(b.cy - c.cy))[0] || null);
    const xs = pick.filter(Boolean).map(w => w.cx); if (xs.some((x, i) => i && x <= xs[i - 1])) return; const n = xs.length; if (!best || n > best.n) best = { n, pick }; });
  if (!best || best.n < 3) return null;
  // fehlende Tage aus dem Abstand der gefundenen ergänzen
  const known = best.pick.map((w, i) => w ? [i, w.cx] : null).filter(Boolean), [i0, x0] = known[0], [i1, x1] = known[known.length - 1], step = (x1 - x0) / Math.max(1, i1 - i0);
  const xs = best.pick.map((w, i) => w ? w.cx : x0 + (i - i0) * step), hy = Math.max(...best.pick.filter(Boolean).map(w => w.y1));
  const bnd = d => [d ? (xs[d - 1] + xs[d]) / 2 : xs[0] - step / 2, d < 4 ? (xs[d] + xs[d + 1]) / 2 : xs[4] + step / 2], left = bnd(0)[0];
  const body = W.filter(w => w.cy > hy + hg * 0.3), L = body.filter(w => w.cx < left);
  // Stunden: Nummern 1–12 links, sonst Uhrzeiten links
  const times = []; L.forEach(w => [...w.t.matchAll(/(\d{1,2})[:.,](\d{2})/g)].forEach((m, k, all) => { let hh = +m[1]; if (hh > 17 && hh % 10 >= 6) hh = hh % 10; if (hh >= 6 && hh <= 18 && +m[2] < 60) times.push({ hm: String(hh).padStart(2, '0') + ':' + m[2], cx: w.x0 + (w.x1 - w.x0) * (k + 0.5) / all.length, cy: w.cy }); }));
  let rows = [];
  const nums = L.filter(w => /^\d{1,2}\.?$/.test(w.t) && +w.t.replace('.', '') >= 1 && +w.t.replace('.', '') <= 12 && !times.some(t => Math.abs(t.cy - w.cy) < hg * 0.3 && Math.abs(t.cx - w.cx) < hg * 2));
  nums.sort((a, b) => a.cy - b.cy).forEach(w => { const n = +w.t.replace('.', ''); if (!rows.some(r => r.n === n) && (!rows.length || n > rows[rows.length - 1].n)) rows.push({ n, cy: w.cy }); });
  // Mitte jeder Zeile: Nummer und die Uhrzeiten darunter zusammen (die Nummer steht oft oben in der Zelle)
  rows.forEach((r, i) => { const nx = rows[i + 1], tm = times.filter(t => t.cy > r.cy - hg * 0.6 && (nx ? t.cy < nx.cy - hg * 0.6 : t.cy < r.cy + hg * 4)); if (tm.length) { r.tm = tm; r.cy = (r.cy + Math.max(...tm.map(t => t.cy))) / 2; } });
  if (rows.length < 3 && times.length >= 3) { // keine Nummern: Uhrzeiten zu Zeilen bündeln
    rows = []; const ts = times.slice().sort((a, b) => a.cy - b.cy); let grp = [];
    const done = () => { if (grp.length) rows.push({ n: rows.length + 1, cy: grp.reduce((a, t) => a + t.cy, 0) / grp.length, tm: grp }); grp = []; };
    ts.forEach(t => { if (grp.length && t.cy - grp[grp.length - 1].cy > hg * 1.6) done(); grp.push(t); }); done();
    if (rows.length && rows.every(r => r.tm.length === 1) && rows.length % 2 === 0) rows = rows.filter((r, i) => i % 2 === 0).map((r, i) => ({ n: i + 1, cy: (r.cy + rows[i * 2 + 1].cy) / 2, tm: [r.tm[0], rows[i * 2 + 1].tm[0]] }));
  }
  if (rows.length < 3 && lines && lines.length > 3) { // Stunden aus den Tabellenlinien (Nummern nicht gelesen)
    const hs = lines.filter(y => y > hy - hg * 0.2).sort((a, b) => a - b), iv = [];
    for (let i = 1; i < hs.length; i++) if (hs[i] - hs[i - 1] > hg * 1.3) iv.push([hs[i - 1], hs[i]]);
    // erster Streifen unter der Kopfzeile kann noch Datum o. Ä. enthalten: nur Streifen, in denen links eine Nummer steht oder die so hoch sind wie die übrigen
    const med = plMed(iv.map(x => x[1] - x[0])), use = iv.filter(x => x[1] - x[0] > med * 0.45);
    if (use.length >= 3) rows = use.map((x, i) => { const nm = nums.find(w => w.cy > x[0] && w.cy < x[1]); return { n: nm ? +nm.t.replace('.', '') : i + 1, cy: (x[0] + x[1]) / 2, b: x }; });
    // Datumszeile unter den Tagen gehört nicht zu den Stunden
    if (rows.length > 1 && !nums.some(w => w.cy > rows[0].b[0] && w.cy < rows[0].b[1]) && W.some(w => w.cy > rows[0].b[0] && w.cy < rows[0].b[1] && /^\d{1,2}\.\d{1,2}\.?$/.test(w.t))) rows = rows.slice(1).map((r, i) => Object.assign(r, { n: nums.find(w => w.cy > r.b[0] && w.cy < r.b[1]) ? r.n : i + 1 }));
  }
  if (rows.length < 2) return null;
  const rb = i => { if (rows[i].b) return rows[i].b; const c = rows[i].cy, up = i ? (rows[i - 1].cy + c) / 2 : hy, dn = i < rows.length - 1 ? (c + rows[i + 1].cy) / 2 : c + (c - rows[i - 1].cy) / 2; return [up, dn]; };
  const rowOf = y => rows.findIndex((r, i) => { const [a, b] = rb(i); return y >= a && y < b; });
  const nMax = rows.some(r => r.tm && r.tm.length) ? rows[rows.length - 1].n : Math.max(PL_Z.length, rows[rows.length - 1].n), z = PL_Z.slice(0, nMax).map(x => x.slice()); while (z.length < nMax) z.push(['', '']);
  rows.forEach((r, i) => { const tm = (r.tm || times.filter(t => rowOf(t.cy) === i)).slice().sort((a, b) => a.cy - b.cy || a.cx - b.cx).map(t => t.hm);
    if (tm[0]) z[r.n - 1] = [tm[0], tm[1] && tm[1] > tm[0] ? tm[1] : plPlus(tm[0], 45)]; });
  const n = {};
  body.filter(w => w.cx >= left).sort((a, b) => a.cy - b.cy || a.cx - b.cx).forEach(w => { const d = [0, 1, 2, 3, 4].find(d => { const [a, b] = bnd(d); return w.cx >= a && w.cx < b; }), i = rowOf(w.cy);
    if (d == null || i < 0) return; const k = d + '-' + (rows[i].n - 1); n[k] = (n[k] ? n[k] + ' ' : '') + w.t; });
  const zt = rows.some(r => r.tm && r.tm.length), grid = { cols: [0, 1, 2, 3, 4].map(bnd), rows: rows.map((r, i) => [r.n - 1, ...rb(i)]) };
  return { s: plMusikZellen(n), n, z, zt, days: best.n, rows: rows.length, grid };
}
// Zellen-Text → Musikstunden: gibt es Zellen mit „Mu“, zählen nur diese (dazu Chor/Band …), sonst alle mit Klasse
function plMusikZellen(n) {
  const keyed = Object.entries(n).map(([k, t]) => [k, plKey(t), plMusik(t)]).filter(x => x[1]), mu = keyed.some(x => x[2]), s = {};
  keyed.forEach(([k, tg, m]) => { if (!mu || m || tg[0] === '@') s[k] = tg; }); return s;
}
// beide Lesungen einer Zelle zusammen (was die eine verschluckt, hat oft die andere)
const plMix = (a, b) => { const o = {}; new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { const x = b[k] || '', y = a[k] || ''; o[k] = x && y && x !== y ? x + ' · ' + y : x || y; }); return o; };
// Zweiter Durchgang bei Bildern: jede Zelle einzeln lesen (deutlich genauer als die ganze Seite auf einmal)
async function plZellen(cv, grid, onProg) {
  const n = {}, cells = []; grid.rows.forEach(([h, a, b]) => grid.cols.forEach(([x0, x1], d) => cells.push([d + '-' + h, x0, a, x1, b])));
  await plInit(); PLP = null; await PLW.setParameters({ tessedit_pageseg_mode: '6' });
  try {
    for (let i = 0; i < cells.length; i++) { const [k, x0, y0, x1, y1] = cells[i], pad = 3, w = Math.max(4, x1 - x0 - 2 * pad), h = Math.max(4, y1 - y0 - 2 * pad);
      const sc = Math.min(3, Math.max(1, 360 / w)), c = document.createElement('canvas'); c.width = Math.round(w * sc) + 40; c.height = Math.round(h * sc) + 40;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(cv, x0 + pad, y0 + pad, w, h, 20, 20, w * sc, h * sc);
      // fast leere Zellen überspringen
      const d = g.getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let j = 0; j < d.length; j += 16) if (d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11 < 160) ink++;
      if (ink > 8) { const r = await PLW.recognize(c); const t = String(r.data.text || '').replace(/\s+/g, ' ').trim(); if (t) n[k] = t; }
      onProg && onProg(Math.round((i + 1) / cells.length * 100)); }
  } finally { await PLW.setParameters({ tessedit_pageseg_mode: '11' }); }
  return n;
}
/* ---------- Ansicht ---------- */
function planHTML() {
  if (!ME || VIEW || !ADMIN || !window.THEO || !THEO.lnBlocks) return '';
  const pl = plMine(), G = PV.g, tgs = plTargets(), all = (window.KONTO && KONTO.lnAll ? KONTO.lnAll() : {}) || {};
  const sel = 'font-size:16px;padding:5px 8px;border-radius:10px;border:1px solid #c7cfdb;background:#fff';
  let h = `<details class="panel" id="plD" style="border-color:#0e7a4f"${PV.open || PV.edit ? ' open' : ''}><summary style="cursor:pointer"><h2 style="display:inline">📅 Meine Planung von Leistungsnachweisen</h2></summary>
  <p class="meta" style="margin:6px 0 10px">Lade deinen Stundenplan hoch (PDF, Foto oder Scan). Die App sucht darin deine Musikstunden mit Tag, Uhrzeit und Klasse – alles bleibt auf deinem Gerät, nichts geht an fremde Server. Danach legst du je Klasse fest, <b>bis wann ein Block geschafft sein muss</b> und <b>in welcher Stunde</b> der Leistungsnachweis geschrieben wird. Die Schüler sehen die Frist für die Lektionen sofort, den Test selbst erst in der Stunde.</p>
  <h3 style="margin:8px 0 6px">1. Mein Stundenplan</h3>`;
  if (PV.busy) h += `<p class="lead">⏳ ${esc(PV.busy)}</p>`;
  if (G) {
    const dl = tgs.map(t => `<option value="${esc(plShort(t.key))}">`).join('');
    h += `${PV.msg ? `<p class="lead" style="margin:0 0 8px">${PV.msg}</p>` : ''}${PV.img ? `<details style="margin:0 0 8px" open><summary class="meta" style="cursor:pointer">Hochgeladener Stundenplan zum Vergleichen</summary><img src="${PV.img}" alt="Stundenplan" style="display:block;max-width:100%;max-height:460px;border:1px solid #c7cfdb;border-radius:8px;margin-top:6px"></details>` : ''}
    <p class="meta" style="margin:0 0 6px">Trage in jede Zelle mit Musik die Klasse (z. B. <b>7b</b>) oder Gruppe (z. B. <b>Chor</b>) ein. Leere Zellen sind keine Musikstunden. Grau steht, was die App sonst noch gelesen hat.</p>
    <div style="overflow-x:auto"><table class="pl-tab" style="border-collapse:collapse;font-size:14px"><tr><th>Std.</th><th>von</th><th>bis</th>${PL_TAGE.map(t => `<th>${t}</th>`).join('')}</tr>
    ${G.z.map((z, i) => `<tr><td style="text-align:center"><b>${i + 1}.</b></td><td><input type="time" data-plz="${i}|0" value="${esc(z[0])}" style="width:6.6em"></td><td><input type="time" data-plz="${i}|1" value="${esc(z[1])}" style="width:6.6em"></td>${PL_TAGE.map((t, d) => { const k = d + '-' + i, v = G.s[k] ? plTgs(G.s[k]).map(plShort).join(', ') : '';
      return `<td><input type="text" list="plTgL" data-pls="${k}" value="${esc(v)}" placeholder="${esc(!v && G.n && G.n[k] ? G.n[k].slice(0, 14) : '')}" title="${esc(G.n && G.n[k] || '')}" autocomplete="off" style="width:7.6em${v ? ';background:#e8f5ee;font-weight:700' : ''}"></td>`; }).join('')}</tr>`).join('')}
    </table></div><datalist id="plTgL">${dl}</datalist>
    <div class="row" style="gap:6px;margin:6px 0"><button type="button" class="btn small ghost" id="plRowAdd">➕ Stunde</button>${G.z.length > 6 ? '<button type="button" class="btn small ghost" id="plRowDel">➖ letzte Stunde</button>' : ''}</div>
    <label class="meta" style="display:block;font-weight:600;margin:8px 0 4px">Ferien und freie Tage – eine Zeile je Zeitraum, z. B. „23.12.2026–09.01.2027“ oder „06.01.2027“<textarea id="plF" class="tt-ed" style="min-height:80px;margin-top:4px" placeholder="23.12.2026–09.01.2027&#10;15.02.2027–19.02.2027">${esc(G.f || '')}</textarea></label>
    <div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn primary" id="plOk">💾 Stundenplan speichern</button><button type="button" class="btn ghost" id="plX">Abbrechen</button></div>`;
  } else if (pl) {
    const by = {}; Object.entries(pl.s).forEach(([k, v]) => { const [d, i] = k.split('-').map(Number); plTgs(v).forEach(tg => (by[tg] = by[tg] || []).push([d, i])); });
    const ks = Object.keys(by).sort((a, b) => (a[0] === '@') - (b[0] === '@') || a.localeCompare(b, 'de', { numeric: true }));
    h += ks.length ? `<div style="display:grid;gap:4px;margin:0 0 8px">${ks.map(tg => `<div><b>${esc(plLabel(tg))}:</b> ${by[tg].sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([d, i]) => `${PL_TAGE[d]} ${i + 1}. Std. (${esc(pl.z[i] ? pl.z[i][0] : '')}–${esc(pl.z[i] ? pl.z[i][1] : '')})`).join(', ')}</div>`).join('')}</div>` : '<p class="meta">Im Stundenplan sind noch keine Musikstunden eingetragen.</p>';
    if (plFerien(pl.f).length) h += `<p class="meta" style="margin:0 0 8px">Ferien/freie Tage: ${plFerien(pl.f).map(([a, b]) => a === b ? plDE(a) : plDE(a) + '–' + plDE(b)).join(' · ')}</p>`;
    h += `<div class="row" style="gap:6px"><button type="button" class="btn small" id="plEd">✏️ Stundenplan bearbeiten</button><label class="btn small ghost" style="cursor:pointer">📄 Neuen Stundenplan hochladen<input type="file" id="plFile" accept="application/pdf,.pdf,image/*" hidden></label></div>`;
  } else h += `<p class="meta" style="margin:0 0 8px">Noch kein Stundenplan hinterlegt. Am besten klappt eine PDF aus dem Stundenplan-Programm. Ein Foto bitte gerade von oben, hell und so nah, dass der Plan das ganze Bild füllt.</p><div class="row" style="gap:6px"><label class="btn small primary" style="cursor:pointer">📄 Stundenplan hochladen (PDF, Foto oder Scan)<input type="file" id="plFile" accept="application/pdf,.pdf,image/*" hidden></label><button type="button" class="btn small ghost" id="plEd">✏️ Von Hand eintragen</button></div>`;
  // 2. Planung je Klasse/Gruppe
  const ptg = pl && !G ? [...new Set(Object.values(pl.s).flatMap(plTgs))].sort((a, b) => (a[0] === '@') - (b[0] === '@') || a.localeCompare(b, 'de', { numeric: true })) : [];
  if (ptg.length) {
    if (!ptg.includes(PV.tg)) { PV.tg = ptg[0]; PV.jg = null; }
    const tg = PV.tg, t = tgs.find(x => x.key === tg), jgDef = (t && t.j) || jgOf([tg]) || 0, jg = PV.jg != null ? PV.jg : FREI[tg] && tg[0] !== '@' ? 'lp' : jgDef;
    const today = plYmd(new Date()), st = plStunden(pl, tg, today, 44), cur = all[tg] || {};
    const blocks = plBlocks(PV.m, tg, jg);
    h += `<h3 style="margin:16px 0 6px">2. Leistungsnachweise planen</h3>
    <div class="row" style="gap:10px;align-items:flex-end;margin:0 0 8px">
      <label class="meta" style="display:block;font-weight:600">Klasse oder Gruppe<select id="plTg" style="display:block;margin-top:4px;${sel}">${ptg.map(k => `<option value="${esc(k)}"${k === tg ? ' selected' : ''}>${esc(plLabel(k))}</option>`).join('')}</select></label>
      <label class="meta" style="display:block;font-weight:600">Modul<select id="plM" style="display:block;margin-top:4px;${sel}"><option value="theo"${PV.m === 'theo' ? ' selected' : ''}>Theorie</option><option value="mg"${PV.m === 'mg' ? ' selected' : ''}>Musik – Mensch – Zeit</option></select></label>
      <label class="meta" style="display:block;font-weight:600">Blöcke der<select id="plJg" style="display:block;margin-top:4px;${sel}">${FREI[tg] && tg[0] !== '@' ? `<option value="lp"${jg === 'lp' ? ' selected' : ''}>📋 Mein Lehrplan</option>` : ''}<option value="0"${!jg ? ' selected' : ''}>alle Jahrgangsstufen</option>${[5, 6, 7, 8, 9, 10].map(j => `<option value="${j}"${jg === j ? ' selected' : ''}>${j}. Klasse</option>`).join('')}</select></label>
    </div>`;
    if (!st.length) h += '<p class="meta">Für diese Klasse findet die App in den nächsten Wochen keine Musikstunde – bitte den Stundenplan prüfen.</p>';
    else if (!blocks.length) h += '<p class="meta">Für diese Jahrgangsstufe gibt es in diesem Modul noch keine Blöcke.</p>';
    else {
      const opt = (v, cv) => `<option value="${esc(v)}"${v === cv ? ' selected' : ''}>`;
      h += `<div class="cust" style="display:block;margin:0 0 8px;border-color:#c7cfdb"><b>⚡ Vorschlag für alle noch nicht geplanten Blöcke</b><div class="row" style="gap:8px;align-items:flex-end;margin-top:6px"><label class="meta" style="display:block">ab<input type="date" id="plS" value="${esc(PV.start || today)}" style="display:block;margin-top:4px;${sel}"></label><label class="meta" style="display:block">je Block<select id="plW" style="display:block;margin-top:4px;${sel}">${[1, 2, 3, 4, 5, 6, 8].map(n => `<option value="${n}"${+PV.wo === n ? ' selected' : ''}>${n} ${n === 1 ? 'Woche' : 'Wochen'}</option>`).join('')}</select></label><button type="button" class="btn small" id="plAuto">Vorschlag eintragen</button></div><p class="meta" style="margin:6px 0 0">Der Test kommt in die erste Musikstunde nach der Lernzeit (Ferien werden übersprungen). Die Lektionen müssen bis zum Schultag davor geschafft sein. Alles lässt sich danach noch ändern.</p></div>
      <div style="overflow-x:auto"><table class="pl-tab" style="border-collapse:collapse;font-size:14px;width:100%"><tr><th style="text-align:left">Block</th><th>Lektionen geschafft bis</th><th>Leistungsnachweis in der Stunde</th><th></th></tr>
      ${blocks.map(b => { const sv = cur[b.key], d = PV.rows[tg + '|' + b.key], lz = d ? d.lz : sv && sv.lz || '', sl = d ? d.st : sv ? sv.von + '|' + sv.bis : '';
        const past = sv && sl === sv.von + '|' + sv.bis && !st.some(x => x.von + '|' + x.bis === sl);
        return `<tr${d ? ' style="background:#fff8e1"' : ''}><td style="text-align:left"><b>${esc(b.name)}</b><span class="meta" style="display:block">${b.n} Lektionen${b.g ? ' · ' + esc(String(b.g)) + '. Kl.' : ''}${sv ? ' · ✅ geplant' : ''}${d ? ' · ✏️ noch nicht gespeichert' : ''}</span></td>
          <td><input type="date" data-pllz="${esc(b.key)}" value="${esc(lz)}" style="${sel}"></td>
          <td><select data-plst="${esc(b.key)}" style="${sel};max-width:280px"><option value="">– noch nicht –</option>${past ? opt(sl, sl) + esc(lnFmtK(sv.von, sv.bis)) + ' (vorbei)</option>' : ''}${st.map(x => opt(x.von + '|' + x.bis, sl) + esc(plStLab(x)) + '</option>').join('')}</select></td>
          <td>${sv || d ? `<button type="button" class="btn small ghost" data-plx="${esc(b.key)}" title="Planung für diesen Block entfernen">✕</button>` : ''}</td></tr>`; }).join('')}
      </table></div>
      <div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn primary" id="plSave"${Object.keys(PV.rows).some(k => k.startsWith(tg + '|')) ? '' : ' disabled'}>💾 Planung speichern</button>${Object.keys(PV.rows).some(k => k.startsWith(tg + '|')) ? '<button type="button" class="btn ghost" id="plUndo">Änderungen verwerfen</button>' : ''}</div>
      <p class="meta" style="margin:6px 0 0">Beim Speichern wird der Block für die Klasse auch freigegeben, falls du dort nur bestimmte Blöcke freigegeben hast (beim Chor: Theorie bzw. „Musik – Mensch – Zeit“).</p>`;
    }
  }
  // 3. Übersicht
  const me = meU(), mine = []; Object.entries(all).forEach(([t, o]) => Object.entries(o || {}).forEach(([k, x]) => { if (x && x.von && (normUser(x.by || '') === me || ptg.includes(t))) mine.push([t, k, x]); }));
  if (mine.length) { const now = Date.now(); mine.sort((a, b) => String(a[2].von).localeCompare(String(b[2].von)));
    h += `<h3 style="margin:16px 0 6px">Alle geplanten Leistungsnachweise</h3><div style="display:grid;gap:4px">${mine.map(([t, k, x]) => { const vb = new Date(String(x.bis).includes('T') ? x.bis : x.bis + 'T23:59').getTime() < now;
      return `<div class="cust" style="display:block;padding:6px 10px${vb ? ';opacity:.6' : ''}"><b>${esc(lnFmtK(x.von, x.bis))}</b> · ${esc(plLabel(t))} · ${esc(window.THEO.lnModeName(k))}: ${esc(window.THEO.lnName(k))}${x.lz ? `<span class="meta" style="display:block">📚 Lektionen bis ${esc(plDE(x.lz))}${vb ? ' · vorbei' : ''}</span>` : vb ? '<span class="meta" style="display:block">vorbei</span>' : ''}</div>`; }).join('')}</div>`; }
  return h + '</details>';
}
const lnFmtK = (a, b) => { try { return window.THEO.lnFmt(a, b); } catch (e) { return a + ' – ' + b; } };
function planBind(root, rerender) {
  const D = root.querySelector('#plD'); if (!D) return; D.ontoggle = () => { PV.open = D.open; };
  const q = s => root.querySelector(s), on = (s, f) => { const e = q(s); if (e) e.onclick = f; };
  const blank = () => ({ z: PL_Z.map(x => x.slice()), s: {}, n: {}, f: '' });
  on('#plEd', () => { const pl = plMine(); PV.g = pl ? { z: pl.z.map(x => x.slice()), s: Object.assign({}, pl.s), n: {}, f: pl.f || '' } : blank(); PV.img = ''; PV.msg = ''; rerender(); });
  const f = q('#plFile'); if (f) f.onchange = async () => { const file = f.files && f.files[0]; if (!file) return; PV.open = true; PV.busy = 'Stundenplan wird gelesen …'; rerender();
    try { const r = await plWords(file, p => { PV.busy = String(p).startsWith('Zellen') ? 'Jede Zelle genau lesen … ' + p.slice(7) + ' %' : 'Texterkennung läuft … ' + p + ' %'; const b = document.querySelector('#plD .lead'); if (b) b.textContent = '⏳ ' + PV.busy; });
      const P = plParse(r.words, r.lines), old = plMine(); if (P && r.cells) { P.n = plMix(P.n, r.cells); P.s = plMusikZellen(P.n); }
      PV.img = r.img;
      if (P) { PV.g = { z: P.z, s: P.s, n: P.n, f: old ? old.f || '' : '' }; const c = Object.keys(P.s).length;
        PV.msg = c ? `✅ Erkannt: ${P.days} Tage, ${P.rows} Stunden und <b>${c} Musikstunde${c === 1 ? '' : 'n'}</b> (grün). Bitte vergleiche mit dem Bild und bessere aus, was nicht stimmt.${P.zt ? '' : ' <b>Uhrzeiten stehen nicht im Plan – bitte die Zeiten deiner Stunden links eintragen.</b>'}` : `Die App hat Tage und Stunden erkannt, aber keine Klassen mit Musik. Bitte trage deine Musikstunden selbst ein.`; }
      else { PV.g = old ? { z: old.z.map(x => x.slice()), s: Object.assign({}, old.s), n: {}, f: old.f || '' } : blank(); PV.msg = '⚠️ Die App konnte in der Datei keine Tabelle mit Wochentagen finden. Bitte trage deine Musikstunden selbst ein – das Bild siehst du zum Vergleichen darüber.'; }
    } catch (e) { console.warn(e); MT.toast('Die Datei ließ sich nicht lesen. Bitte eine PDF oder ein Foto (JPEG/PNG) nehmen.'); }
    PV.busy = ''; rerender(); };
  // Editor
  const keepG = () => { const G = PV.g; if (!G) return;
    root.querySelectorAll('[data-plz]').forEach(i => { const [r, c] = i.dataset.plz.split('|').map(Number); if (G.z[r]) G.z[r][c] = i.value; });
    const bad = [], T = plTargets();
    root.querySelectorAll('[data-pls]').forEach(i => { const ks = []; i.value.split(/[,;+&]| und /).map(x => x.trim()).filter(Boolean).forEach(v => { const t = T.find(x => lc(plShort(x.key)) === lc(v) || lc(x.label) === lc(v)), k = t ? t.key : plKey(v); if (k) plTgs(k).forEach(x => { if (!ks.includes(x)) ks.push(x); }); else bad.push(v); }); if (ks.length) G.s[i.dataset.pls] = ks.join(','); else delete G.s[i.dataset.pls]; });
    const fe = q('#plF'); if (fe) G.f = fe.value; return bad; };
  root.querySelectorAll('[data-pls]').forEach(i => i.onchange = () => { i.style.background = i.value.trim() ? '#e8f5ee' : ''; i.style.fontWeight = i.value.trim() ? '700' : ''; });
  on('#plRowAdd', () => { keepG(); const z = PV.g.z, l = z[z.length - 1]; z.push(l && l[1] ? [l[1], plPlus(l[1], 45)] : ['', '']); rerender(); });
  on('#plRowDel', () => { keepG(); const n = PV.g.z.length - 1; PV.g.z.pop(); PL_TAGE.forEach((t, d) => delete PV.g.s[d + '-' + n]); rerender(); });
  on('#plX', () => { PV.g = null; PV.img = ''; PV.msg = ''; rerender(); });
  on('#plOk', () => { const unk = keepG(); if (unk.length) { MT.toast(`„${unk[0]}“ ist keine Klasse oder Gruppe – bitte z. B. 7b oder Chor eintragen (oder die Zelle leeren).`); return; } const G = PV.g, bad = G.z.findIndex((z, i) => Object.keys(G.s).some(k => +k.split('-')[1] === i) && !(z[0] && z[1] && z[1] > z[0]));
    if (bad >= 0) { MT.toast(`Bitte für die ${bad + 1}. Stunde Uhrzeit von und bis eintragen.`); return; }
    plSave(G); PV.g = null; PV.img = ''; PV.msg = ''; PV.open = true; MT.toast('📅 Stundenplan gespeichert.'); rerender(); });
  // Planung
  const sTg = q('#plTg'); if (sTg) sTg.onchange = () => { PV.tg = sTg.value; PV.jg = null; rerender(); };
  const sM = q('#plM'); if (sM) sM.onchange = () => { PV.m = sM.value; rerender(); };
  const sJ = q('#plJg'); if (sJ) sJ.onchange = () => { PV.jg = sJ.value === 'lp' ? 'lp' : +sJ.value; rerender(); };
  const pl = plMine(), tg = PV.tg, all = (window.KONTO && KONTO.lnAll ? KONTO.lnAll() : {}) || {};
  const rowOf = key => { const k = tg + '|' + key; if (!PV.rows[k]) { const sv = (all[tg] || {})[key]; PV.rows[k] = { lz: sv && sv.lz || '', st: sv ? sv.von + '|' + sv.bis : '' }; } return PV.rows[k]; };
  const today = plYmd(new Date()), st = pl ? plStunden(pl, tg, today, 44) : [];
  root.querySelectorAll('[data-pllz]').forEach(i => i.onchange = () => { const r = rowOf(i.dataset.pllz); r.lz = i.value; if (i.value && (!r.st || r.st.slice(0, 10) <= i.value)) { const x = st.find(x => x.ymd > i.value); if (x) r.st = x.von + '|' + x.bis; } rerender(); });
  root.querySelectorAll('[data-plst]').forEach(s => s.onchange = () => { const r = rowOf(s.dataset.plst); r.st = s.value; if (s.value && (!r.lz || r.lz >= s.value.slice(0, 10))) r.lz = plVorher(pl, s.value.slice(0, 10)); rerender(); });
  root.querySelectorAll('[data-plx]').forEach(b => b.onclick = () => { const r = rowOf(b.dataset.plx); r.lz = ''; r.st = ''; rerender(); });
  const sS = q('#plS'), sW = q('#plW'); if (sS) sS.onchange = () => { PV.start = sS.value; }; if (sW) sW.onchange = () => { PV.wo = +sW.value; };
  on('#plAuto', () => { const from = (sS && sS.value) || today, wo = +((sW && sW.value) || 3); PV.start = from; PV.wo = wo;
    const t = plTargets().find(x => x.key === tg), jg = PV.jg != null ? PV.jg : FREI[tg] && tg[0] !== '@' ? 'lp' : (t && t.j) || jgOf([tg]) || 0, cur = all[tg] || {}; let c = from, n = 0;
    plBlocks(PV.m, tg, jg).forEach(b => { const d = PV.rows[tg + '|' + b.key]; if (d ? d.st : cur[b.key]) { if (d && d.st) c = d.st.slice(0, 10) > c ? d.st.slice(0, 10) : c; else if (cur[b.key] && String(cur[b.key].von).slice(0, 10) > c) c = String(cur[b.key].von).slice(0, 10); return; }
      const x = plStunden(pl, tg, plAdd(c, wo * 7), 30)[0]; if (!x) return; PV.rows[tg + '|' + b.key] = { lz: plVorher(pl, x.ymd), st: x.von + '|' + x.bis }; c = x.ymd; n++; });
    MT.toast(n ? `⚡ ${n} ${n === 1 ? 'Block' : 'Blöcke'} vorgeschlagen – prüfen und speichern.` : 'Alle Blöcke sind schon geplant.'); rerender(); });
  on('#plUndo', () => { Object.keys(PV.rows).filter(k => k.startsWith(tg + '|')).forEach(k => delete PV.rows[k]); rerender(); });
  on('#plSave', async () => { const b = q('#plSave'); const list = Object.entries(PV.rows).filter(([k]) => k.startsWith(tg + '|')).map(([k, r]) => { const key = k.slice(tg.length + 1); if (!r.st) return { key, del: true }; const [von, bis] = r.st.split('|'); return { key, von, bis, lz: r.lz || '' }; });
    if (list.some(x => !x.del && x.lz && x.lz >= x.von.slice(0, 10))) { MT.toast('Die Lektionen müssen vor dem Tag des Leistungsnachweises geschafft sein.'); return; }
    b.disabled = true; try { await setLnMany(tg, list); Object.keys(PV.rows).filter(k => k.startsWith(tg + '|')).forEach(k => delete PV.rows[k]); MT.toast('📅 Planung gespeichert – die Schüler sehen die Fristen beim nächsten Öffnen.'); } catch (e) { MT.toast(e.message || 'Speichern hat nicht geklappt.'); } rerender(); });
}
// Mehrere Leistungsnachweise einer Klasse/Gruppe auf einmal speichern (mit Lernfrist lz) und die Blöcke dabei freigeben
async function setLnMany(tg, list) {
  tg = String(tg || '').toLowerCase(); if (!tg) throw new Error('Bitte eine Klasse oder Gruppe wählen.');
  await saveKonten(() => {}, p => { const f = p.ln || {}, fr = p.frei || {}; f[tg] = f[tg] || {};
    list.forEach(x => { if (x.del) { delete f[tg][x.key]; return; } const o = { von: x.von, bis: x.bis, by: meU(), t: Date.now() }; if (x.lz) o.lz = x.lz; f[tg][x.key] = o;
      const md = x.key.slice(0, x.key.indexOf(':')) === 'mg' ? 'mg' : 'theo', bid = x.key.slice(x.key.indexOf(':') + 1);
      if (tg === '@chor') { fr['@chor'] = fr['@chor'] || {}; fr['@chor'][md] = 1; }
      else if (fr[tg] && Array.isArray(fr[tg][md]) && !fr[tg][md].includes(bid)) { fr[tg][md].push(bid); if (Array.isArray(fr[tg].o) && !fr[tg].o.includes(x.key)) fr[tg].o.push(x.key); } });
    if (!Object.keys(f[tg]).length) delete f[tg]; if (Object.keys(f).length) p.ln = f; else delete p.ln; LN = JSON.parse(JSON.stringify(f)); lsSet('mtLn', JSON.stringify(LN));
    if (Object.keys(fr).length) { p.frei = fr; FREI = JSON.parse(JSON.stringify(fr)); lsSet('mtFrei', JSON.stringify(FREI)); } });
  try { window.dispatchEvent(new Event('mt-frei')); } catch (e) {}
}

// Übersichtlich (Martin 16.12.): Klassen nach Jahrgangsstufe 5–10 in Zeilen, darunter die Gruppen
function mbGrid(tiles) {
  const btn = t => `<button type="button" class="btn" data-ktmb="${t.typ}|${esc(t.k)}" style="flex:0 0 auto;min-width:86px;text-align:left;padding:6px 12px"><b>${esc(t.typ === 'c' ? klSuffix(t.k) || t.k : t.lab)}</b><span class="meta" style="display:block;font-weight:400">${t.n} ${t.n === 1 ? 'Kind' : 'Kinder'}</span></button>`;
  const cls = tiles.filter(t => t.typ === 'c'), grp = tiles.filter(t => t.typ !== 'c'), by = {};
  cls.forEach(t => { const j = jgOf([t.k]) || 0; (by[j] = by[j] || []).push(t); });
  const row = (lab, ts) => `<div style="display:flex;gap:10px;align-items:center;padding:6px 0;border-top:1px solid #e3e8ef"><b style="flex:0 0 84px">${lab}</b><div style="display:flex;flex-wrap:wrap;gap:6px">${ts.map(btn).join('')}</div></div>`;
  const js = Object.keys(by).map(Number).sort((a, b) => (a || 99) - (b || 99));
  return (cls.length ? `<h3 style="margin:4px 0 2px">🎒 Klassen</h3>${js.map(j => row(j ? j + '. Klasse' : 'Sonstige', by[j].sort((a, b) => a.k.localeCompare(b.k, 'de', { numeric: true })))).join('')}` : '')
    + (grp.length ? `<h3 style="margin:12px 0 2px">👥 Gruppen</h3><div style="display:flex;flex-wrap:wrap;gap:6px;padding:6px 0;border-top:1px solid #e3e8ef">${grp.sort((a, b) => a.lab.localeCompare(b.lab, 'de')).map(btn).join('')}</div>` : '')
    + '<p class="meta" style="margin:8px 0 0">Antippen: Schülerinnen und Schüler mit Fortschritt, Übungszeiten und Noten der Leistungsnachweise.</p>';
}
/* ================= Benutzerverwaltung (Lehrkräfte) ================= */
const V = { gEdit: null, eigen: false, tab: 'list', gruppe: '', mods: [], rolle: 's', kl: '', kf: '', kc: '', all: false, print: null, text: '', busy: '', err: '', neu: null, filter: '' };
const db = () => { const d = MT.db(); if (!d.konten || !Array.isArray(d.konten.liste)) d.konten = { liste: [] }; return d.konten; };
/* Gruppen mit mehreren Lehrkräften (Martin 8.12.): z. B. „Großer Chor“ mit drei Lehrkräften. Gespeichert wie die Namensliste
   (nur auf Lehrkräfte-Geräten + verschlüsselt auf dem Webspace): { name, l: [Benutzernamen der Lehrkräfte], g: [chor|band|bigband], by, upd } */
const grpDb = () => { const k = db(); if (!k.gruppen || typeof k.gruppen !== 'object' || Array.isArray(k.gruppen)) k.gruppen = {}; return k.gruppen; };
const grpKey = n => String(n || '').trim().toLowerCase();
const grpGet = n => { const x = grpDb()[grpKey(n)]; return x && !x.del ? x : null; };
function grpSet(n, patch) { n = String(n || '').trim(); const k = grpKey(n), o = grpDb()[k] || { l: [], by: meU() }; const x = Object.assign({}, o, patch, { name: n, upd: Date.now() }); delete x.del; grpDb()[k] = x; MT.save(); syncListe(); }
const myGroups = () => { const me = meU(); return Object.values(grpDb()).filter(x => x && !x.del && (x.l || []).includes(me)).map(x => grpKey(x.name)); };
// Filter der Liste (Martin 8.12.): nach Gruppe und/oder Klasse – die Liste erscheint erst nach Filter, Suche oder „Alle anzeigen“
const lkHit = x => { if (!V.lk || x.r === 'l') return true; if (normUser(x.by || '') === V.lk) return true; const gs = Object.values(grpDb()).filter(g => g && !g.del && (g.l || []).includes(V.lk)).map(g => grpKey(g.name)); return [...memb(x), ...classesOf(x)].some(k => gs.includes(grpKey(k))); };
const inF = x => lkHit(x) && (V.kf === '__l' ? x.r === 'l' : V.kf === '__0' ? x.r !== 'l' && !(x.kl || []).length : !V.kf || memb(x).some(k => lc(k) === lc(V.kf))) && (!V.kc || classesOf(x).some(k => lc(k) === lc(V.kc)));
const inQ = x => { const q = lc(V.filter); return !q || x.name.toLowerCase().includes(q) || x.user.toLowerCase().includes(q); };
const fActive = () => !!(V.kf || V.kc || lc(V.filter) || V.all || V.lk);
const fTitle = () => [V.kf === '__l' ? 'Lehrkräfte' : V.kf === '__0' ? 'Ohne Klasse' : V.kf, V.kc].filter(Boolean).join(' · ') || 'Alle Zugänge';
const tKey = () => V.kf && V.kf[0] !== '_' ? V.kf : V.kc || '';
const grpCanEdit = g => !!(ME && ME.m && !VIEW) || !g || !g.by || g.by === meU();
// Welche Zugänge sieht die angemeldete Lehrkraft? Eigene + selbst angelegte, Master alle – dazu alle Schüler der Gruppen, denen sie zugewiesen ist.
function mine(x) {
  const own = curSpace(), me = meU();
  if (ME && ME.m && !VIEW) return true;
  if (((x.t || '') === own || (x.sp && x.sp.t === own && own)) && (VIEW || !x.by || normUser(x.by) === me || normUser(x.user) === me)) return true;
  if (x.r !== 'l' && !VIEW) { const mg = myGroups(); return [...memb(x), ...classesOf(x)].some(k => mg.includes(grpKey(k))); }
  return false;
}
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
let listing = false, listAgain = false;
async function syncListe() {
  if (!ADMIN || school() || isTest()) return; if (listing) { listAgain = true; return; } listing = true; listAgain = false;
  try {
    const f = await fetchKonten(), p = f.paket; if (!p || !p.konten) return;
    let remote = []; if (p.liste) { try { remote = await decList(p.liste); } catch (e) { remote = []; } }
    const t = x => x.upd || x.zeit || 0, map = new Map();
    for (const x of [...remote, ...db().liste]) { if (!x || !x.id || !p.konten[x.id]) continue; const o = map.get(x.id); if (!o || t(x) > t(o)) map.set(x.id, x); }
    const merged = [...map.values()].sort((a, b) => (a.zeit || 0) - (b.zeit || 0));
    const sig = l => JSON.stringify(l.map(x => [x.id, t(x), x.code, !!x.pwSet]));
    const localChanged = sig(merged) !== sig(db().liste);
    if (localChanged) { db().liste = merged; MT.save(); }
    let rg = {}; if (p.gruppen) { try { rg = await decList(p.gruppen) || {}; } catch (e) { rg = {}; } }
    const lg = grpDb(), mg = {};
    for (const k of new Set([...Object.keys(rg), ...Object.keys(lg)])) { const a = rg[k], b = lg[k]; mg[k] = !a ? b : !b ? a : (b.upd || 0) >= (a.upd || 0) ? b : a; }
    const gs = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k].upd || 0]));
    const gLocal = gs(mg) !== gs(lg); if (gLocal) { db().gruppen = mg; MT.save(); }
    // Stundenpläne der Lehrkräfte (Planung von Leistungsnachweisen): je Lehrkraft, neuere Fassung gewinnt
    let rpl = {}; if (p.plaene) { try { rpl = await decList(p.plaene) || {}; } catch (e) { rpl = {}; } }
    const lpl = plDb(), mpl = {};
    for (const k of new Set([...Object.keys(rpl), ...Object.keys(lpl)])) { const a = rpl[k], b = lpl[k]; mpl[k] = !a ? b : !b ? a : (b.upd || 0) >= (a.upd || 0) ? b : a; }
    const plLocal = gs(mpl) !== gs(lpl); if (plLocal) { db().plaene = mpl; MT.save(); }
    if (sig(merged) !== sig(remote) || gs(mg) !== gs(rg) || gs(mpl) !== gs(rpl)) {
      p.liste = await encList(merged); if (Object.keys(mg).length) p.gruppen = await encList(mg); if (Object.keys(mpl).length) p.plaene = await encList(mpl);
      await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code: CODE, key: await adminWrite(CODE), paket: p }) });
    }
    if ((localChanged || gLocal || plLocal) && MT.view() === 'lkt' && window.LK && window.LK.rerender) window.LK.rerender();
  } catch (e) { console.warn(e); } finally { listing = false; if (listAgain) setTimeout(syncListe, 50); }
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
  ADMG.forEach(r => { const gk = window.SCHUL && window.SCHUL.rawKey ? window.SCHUL.rawKey(r) : null; if ((g.includes(r) || rolle === 'l') && gk) k[r] = b64e(gk); });
  if (rolle === 'l') k.admin = b64e(ADMIN);
  return k;
}
// Benutzername (Martin 8.12.): NacVor + Klasse (z. B. EhrMar5e; belegt → EhrMar5e2 …) oder NacVor + Zahl (EhrMar1, EhrMar2 …)
async function userFor(name, taken, kl) {
  const b = baseOf(name), suf = klSuffix(kl), cands = [];
  if (suf) { cands.push(b + suf); for (let i = 2; i < 100; i++) cands.push(b + suf + i); }
  else for (let i = 1; i < 1000; i++) cands.push(b + i);
  for (const u of cands) {
    if (taken.has(normUser(u))) continue;
    const id = await idOf(u); if (KONTEN && KONTEN[id]) continue;
    if (DEMO && DEMO.user && normUser(DEMO.user) === normUser(u)) continue;
    taken.add(normUser(u)); return u;
  }
  throw new Error('Für „' + name + '“ ist kein Benutzername mehr frei.');
}
const meU = () => ME ? normUser(ME.user) : '';
async function addPeople(names, g, rolle, onp, eigen, bereich, kl, fix) {   // fix: { user, code } – fester Name/Passwort (Test-Schüler)
  eigen = !!eigen; kl = rolle === 'l' ? [] : normKl(Array.isArray(kl) ? kl.join(',') : kl);
  if (g.includes('chor') && !(window.TEXTT && window.TEXTT.rawKey())) throw new Error('Bitte zuerst einmal das Passwort von „Unsere Lieder“ eintragen (Verwaltung), damit die App den Schlüssel für den Chor hat.');
  if (g.includes('band') && !(window.SCHUL && window.SCHUL.rawKey('band'))) await ensureBandKey();
  await admReady(g);
  const f = await fetchKonten(); KONTEN = (f.paket && f.paket.konten) || {};
  const taken = new Set(db().liste.map(x => normUser(x.user))), out = [];
  for (let i = 0; i < names.length; i++) {
    const name = names[i], user = fix ? fix.user : await userFor(name, taken, kl[0] || ''), code = fix ? fix.code : newCode();
    const n = rndHex(4), ps = rndHex(16), sp = rolle === 'l' && bereich ? newSpace() : null, t = curSpace();
    const data = { r: rolle, g, k: keysFor(g, rolle), ps, u: user, vn: splitName(name).vor }; if (rolle !== 'l' && jgOf(kl)) data.j = jgOf(kl); if (sp) { data.k = { admin: b64e(ADMIN), lieder: sp.lieder, band: sp.band }; data.t = sp.t; } else if (t) data.t = t;
    const entry = await makeEntry(code, data);
    if (eigen) Object.assign(entry, { n, p: 1 }); if (rolle === 'l') entry.vb = 1; if (sp) entry.sp = await spWrap(sp);
    out.push(Object.assign({ name, user, code, g: g.slice(), r: rolle, id: await idOf(user), zeit: Date.now(), by: meU(), entry }, kl.length ? { kl: kl.slice() } : {}, data.j ? { jv: data.j } : {}, eigen ? { n, ps, p: 1 } : {}, t ? { t } : {}, sp ? { sp } : {}, fix ? { test: 1 } : {}));
    if (onp) onp(i + 1, names.length);
    await new Promise(r => setTimeout(r, 0));
  }
  await saveKonten(k => out.forEach(x => { k[x.id] = x.entry; }));
  out.forEach(x => { delete x.entry; db().liste.push(x); }); MT.save(); syncListe();
  return out;
}
// Daten für einen neuen Code: gleicher Bereich (eigener Bereich einer Lehrkraft bzw. Bereich der Schüler)
function entryData(x, g) {
  if (x.t && !x.sp && x.t !== curSpace()) throw new Error('Dieser Zugang gehört zum Bereich einer anderen Lehrkraft. Bitte zuerst „📂 Bereich öffnen“.');
  const d = { r: x.r, g, k: keysFor(g, x.r), ps: rndHex(16), u: x.user, vn: splitName(x.name).vor };
  if (x.r !== 'l' && jgOf(x.kl)) d.j = jgOf(x.kl);
  if (x.sp) { d.k = { admin: b64e(ADMIN), lieder: x.sp.lieder, band: x.sp.band }; d.t = x.sp.t; } else if (x.t) d.t = x.t;
  return d;
}
// Klassen/Gruppen-Namen eines Zugangs ändern (nur in der Liste, Code bleibt gleich)
function setKlassen(id, kl) {
  const x = db().liste.find(y => y.id === id); if (!x) return;
  const k = normKl(kl); if (k.length) x.kl = k; else delete x.kl; x.upd = Date.now(); MT.save(); syncListe();
  if ((x.jv || 0) !== jgOf(x.kl)) setTimeout(() => migJ().catch(e => console.warn(e)), 1500);
}
/* Jahrgangsstufe in den Zugang schreiben (Martin 10.12.): nur wo die Lehrkraft das Passwort vom Zettel kennt – Benutzername und
   Passwort bleiben gleich. Schüler mit eigenem Passwort: Die App liest die Klasse aus dem Benutzernamen (EhrMar7b) oder fragt einmal. */
let JRUN = false;
async function migJ() {
  if (JRUN || !ADMIN || isTest() || isDemo()) return; JRUN = true;
  try {
    const todo = db().liste.filter(x => x.r !== 'l' && !x.m && !x.pwSet && x.code && (x.t || '') === curSpace() && (x.jv || 0) !== jgOf(x.kl)).slice(0, 40);
    if (!todo.length) return;
    const f = await fetchKonten(); KONTEN = (f.paket && f.paket.konten) || {};
    const upd = {}, done = [];
    for (const x of todo) {
      const e = KONTEN[x.id], j = jgOf(x.kl); if (!e || e.o || e.x) continue;
      let d = null; try { d = await openEntry(e, normCode(x.code)); } catch (er) { continue; }
      if ((d.j || 0) !== j) { if (j) d.j = j; else delete d.j; const en = await makeEntry(x.code, d); if (e.n && e.p) Object.assign(en, { n: e.n, p: 1 }); upd[x.id] = en; }
      done.push([x, j]); await new Promise(r => setTimeout(r, 0));
    }
    if (Object.keys(upd).length) await saveKonten(k => Object.assign(k, upd));
    done.forEach(([x, j]) => { if (j) x.jv = j; else delete x.jv; });
    if (done.length) { MT.save(); syncListe(); }
  } finally { JRUN = false; }
}
const ADMOK = {};
// Schlüssel für Bigband/Klavier/Schlagzeug holen (oder anlegen), bevor ein Zugang mit dieser Gruppe entsteht
async function admReady(g) { const S = window.SCHUL; if (!S || !S.adm) return; for (const r of ADMG) if (g.includes(r) && (!S.rawKey(r) || !ADMOK[r])) { await S.adm(r).ensure(); ADMOK[r] = true; } }
// Gruppen eines Schüler-Zugangs ändern (z. B. Bigband dazu). Mit bekanntem Code bleibt der Code gleich;
// hat die Person schon ein eigenes Passwort, geht es nur mit neuem Code (den Zugang kann nur sie selbst entschlüsseln).
async function setGroups(id, g, keep) {
  const x = db().liste.find(y => y.id === id); if (!x || x.r === 'l') return null;
  if (g.slice().sort().join() === (x.g || []).slice().sort().join()) return { neu: false, gleich: true };
  if (g.includes('chor') && !(window.TEXTT && window.TEXTT.rawKey())) throw new Error('Bitte zuerst einmal das Passwort von „Unsere Lieder“ eintragen (Verwaltung).');
  if (g.includes('band') && !(window.SCHUL && window.SCHUL.rawKey('band'))) await ensureBandKey();
  await admReady(g);
  const f = await fetchKonten(); KONTEN = (f.paket && f.paket.konten) || {};
  const e = KONTEN[id]; let d = null;
  if (e && !e.o && !e.x && x.code) try { d = await openEntry(e, normCode(x.code)); } catch (er) { d = null; }
  if (!d && keep) return { neu: false, skip: true };   // keep: nie ein neues Passwort vergeben
  if (!d) { x.g = g.slice(); MT.save(); await newCodeFor(id); return { neu: true }; }
  const nd = entryData(x, g); nd.ps = d.ps || nd.ps;
  const entry = await makeEntry(x.code, Object.assign({}, d, nd));
  if (e.n && e.p) Object.assign(entry, { n: e.n, p: 1 });
  await saveKonten(k => { k[id] = entry; }); x.g = g.slice(); x.upd = Date.now(); if (nd.j) x.jv = nd.j; else delete x.jv; MT.save(); syncListe();
  return { neu: false };
}
/* Umstellung (Martin 9.12.): Klavier/Schlagzeug waren bis jetzt nur Gruppen-Namen in der Liste. Jetzt schalten sie „Unsere Klaviersongs“/
   „Unsere Schlagzeug-Songs“ frei (Feld g + Schlüssel im Zugang). Läuft still auf dem Gerät einer angemeldeten Lehrkraft – nur wo Benutzername
   und Passwort gleich bleiben. Sonst bleibt der Gruppen-Name stehen; die Lehrkraft speichert dann unter „✏️ Klassen & Gruppen“. */
let MIGRUN = false;
async function migOldMods() {
  if (MIGRUN || !ADMIN || isTest() || isDemo() || !window.SCHUL || !window.SCHUL.adm) return; MIGRUN = true;
  const isLab = (k, m) => lc(k) === lc(modLabel(m));
  const todo = db().liste.filter(x => x.r !== 'l' && !x.m && (x.kl || []).some(k => OLDMOD.some(m => isLab(k, m) && !(x.g || []).includes(m))));
  for (const x of todo) {
    if (x.pwSet || !x.code || (x.t || '') !== curSpace()) continue;
    const add = OLDMOD.filter(m => x.kl.some(k => isLab(k, m))), g = GRUPPEN.map(y => y[0]).filter(y => (x.g || []).includes(y) || add.includes(y));
    try { const r = await setGroups(x.id, g, true); if (r && !r.skip) setKlassen(x.id, x.kl.filter(k => !add.some(m => isLab(k, m))).join(',')); } catch (e) { console.warn(e); }
  }
}
async function removePeople(ids) {
  await saveKonten(k => ids.forEach(id => { delete k[id]; }));
  for (const x of db().liste.filter(y => ids.includes(y.id))) await wipePw(x);
  const d = db(), gone = d.liste.filter(x => ids.includes(x.id) && x.r === 'l').map(x => normUser(x.user));
  d.liste = d.liste.filter(x => !ids.includes(x.id)); MT.save();
  // Gelöschte Lehrkräfte aus den Gruppen/Klassen nehmen
  if (gone.length) Object.values(grpDb()).forEach(g => { if (g && !g.del && (g.l || []).some(u => gone.includes(u))) grpSet(g.name, { l: g.l.filter(u => !gone.includes(u)) }); });
  syncListe();
}
async function newCodeFor(id) {
  const x = db().liste.find(y => y.id === id); if (!x) return;
  const old = Object.assign({}, x), code = newCode(), n = rndHex(4), data = entryData(x, x.g || []), ps = data.ps, entry = await makeEntry(code, data);
  if (x.p) Object.assign(entry, { n, p: 1 });
  if (x.sp) entry.sp = await spWrap(x.sp);
  await saveKonten(k => { k[x.id] = entry; }); x.code = code; x.ps = ps; if (x.p) x.n = n; x.pwSet = 0; delete x.o; x.upd = Date.now(); MT.save(); syncListe();
  await wipePw(old);
  // Eigener Zugang: gleich mit dem neuen Code angemeldet bleiben (und „Passwort vergessen“ auf den neuen Stand bringen)
  if (ME && normUser(x.user) === meU()) { const mail = lsGet(KK + 'M'); await apply(data, normUser(x.user), { typ: 'c', code: normCode(code) }); if (mail) await setMail(mail).catch(() => {}); }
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
  await login(x.user, x.code); x.by = normUser(x.user); MT.save();
  await ensureSwitched();
  await ensureDemo().catch(e => console.warn(e));
  return x;
}
// Schul-Bibliothek: ab jetzt schreiben nur Lehrkräfte (Schreibschlüssel aus dem Lehrkräfte-Schlüssel)
let switched = false;
async function ensureSwitched() {
  const S = window.SCHUL; if (switched || !S || !ADMIN || inSpace()) return;
  for (const room of ['lieder', 'band']) { const raw = S.rawKey(room); if (raw) await S.switchWriteKey(room, raw, await adminWrite('schul_' + room)); }
  if (S.adm && SYNC) for (const r of ADMG) await S.adm(r).ensure().catch(e => console.warn(e));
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
  const k = keysFor(ALLE(), 'd'), nk = Object.keys(k).length, sig = hex(await sha([DEMO.user, DEMO.code, k.lieder || '', k.band || ''].concat(ADMG.filter(r => k[r]).map(r => k[r])).join('|'))).slice(0, 24);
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
const LK_VIEWS = ['lkt', 'bandlk', 'bigbandlk', 'klavsongslk', 'drumsongslk', 'np', 'ttx'];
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
  st.textContent = isDemo() || isTest() || VIEW ? '.kt-demo-bar{position:sticky;top:var(--hh,0px);z-index:50;background:#fff4d6;border:1px solid #e9a514;border-radius:10px;padding:8px 12px;margin:0 0 12px;font-weight:600}' : '';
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
    const mu = await import(new URL('lib/mupdf/mupdf.js', location.href).href);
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

/* ---------- Listen mit mehreren Gruppen (Martin 8.12., Beispiel „Chor alle 2026“) ----------
   Spalten mit Überschrift (z. B. „5c Chorklasse“, „6c Chorklasse“, „Großer Chor“), darunter nummerierte Einträge
   „1 Nachname, Vorname [+] [Klasse]“. Jede Spalte wird eine Gruppe, die Klasse hinter dem Namen (6a, 10b) kommt dazu. */
const ENTRY_RE = /^\s*\d{1,3}[.)]?\s+(\p{L}.*)$/u;
function parseEntry(t, commaStyle) {
  const m = ENTRY_RE.exec(String(t || '').replace(/\s+/g, ' ')); if (!m) return null;
  let s = m[1].replace(/(^|\s)[+*]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim(), cls = '';
  const c = /\s(\d{1,2}\s?[a-z]?)$/i.exec(s); if (c) { cls = c[1].replace(/\s/g, '').toLowerCase(); s = s.slice(0, c.index).trim(); }
  let vor, nach;
  if (s.includes(',')) { const i = s.indexOf(','); nach = s.slice(0, i).trim(); vor = s.slice(i + 1).trim(); }
  else { const w = s.split(' '); if (w.length < 2) return null; if (commaStyle) { nach = w[0]; vor = w.slice(1).join(' '); } else { vor = w[0]; nach = w.slice(1).join(' '); } }
  vor = vor.split(' ').filter(x => !/^\p{L}\.?$/u.test(x)).join(' '); // Einzelbuchstaben wie „Anna M“ weglassen
  const name = (vor + ' ' + nach).replace(/\s+/g, ' ').trim(), w = name.split(' ');
  if (!vor || !nach || w.length < 2 || w.length > 5 || !w.every(x => NAME_RE.test(x))) return null;
  return { name, cls };
}
// items: [{ p: Seite, x, y, t }] – aus PDF (Position) oder Tabellen (Spalte/Zeile)
function groupsFromItems(items) {
  items = items.map(i => Object.assign({}, i, { t: String(i.t || '').replace(/\s+/g, ' ').trim() })).filter(i => i.t);
  const isE = i => ENTRY_RE.test(i.t);
  const ents = items.filter(isE); if (ents.length < 3) return null;
  const commaStyle = ents.filter(i => i.t.includes(',')).length > ents.length / 2;
  const pages = [...new Set(items.map(i => i.p))].sort((a, b) => a - b), out = new Map();
  let heads = null;
  for (const p of pages) {
    const pe = ents.filter(i => i.p === p); if (!pe.length) continue;
    const y0 = Math.min(...pe.map(i => i.y)), above = items.filter(i => i.p === p && !isE(i) && i.y < y0);
    if (above.length) { const yh = Math.max(...above.map(i => i.y)), hs = above.filter(i => Math.abs(i.y - yh) <= 4).sort((a, b) => a.x - b.x); if (hs.length >= 2) heads = hs.map(h => ({ x: h.x, name: h.t.replace(/[:：]\s*$/, '').trim() })); }
    if (!heads) return null;
    for (const e of pe) {
      const pr = parseEntry(e.t, commaStyle); if (!pr) continue;
      let h = heads.filter(k => k.x <= e.x + 15).pop() || heads[0];
      if (!out.has(h.name)) out.set(h.name, []);
      const arr = out.get(h.name); if (!arr.some(z => z.name === pr.name)) arr.push(pr);
    }
  }
  const groups = [...out.entries()].filter(([, a]) => a.length).map(([name, people]) => ({ name, people }));
  return groups.length >= 2 ? groups : null;
}
function itemsFromRows(rows) {
  const items = [];
  rows.forEach((r, y) => { const c = r.map(v => String(v || '').trim());
    for (let i = 0; i < c.length; i++) { let t = c[i]; if (/^\d{1,3}[.)]?$/.test(t) && c[i + 1] && /^\p{L}/u.test(c[i + 1])) { t = t + ' ' + c[i + 1]; c[i + 1] = ''; } if (t) items.push({ p: 0, x: i * 100, y, t }); } });
  return items;
}
async function itemsFromFile(f) {
  if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
    const mu = await import(new URL('lib/mupdf/mupdf.js', location.href).href);
    const doc = mu.Document.openDocument(new Uint8Array(await f.arrayBuffer()), 'application/pdf'), items = [];
    for (let i = 0; i < Math.min(doc.countPages(), 30); i++) { const j = JSON.parse(doc.loadPage(i).toStructuredText('preserve-whitespace').asJSON());
      (j.blocks || []).forEach(b => (b.lines || []).forEach(l => items.push({ p: i, x: l.bbox.x, y: l.bbox.y, t: l.text }))); }
    return items;
  }
  return itemsFromRows(await rowsFromFile(f));
}
// Bereiche passend zum Gruppennamen vorschlagen: „Großer Chor“ → Chor (Unsere Lieder), „Bigband“ → Bigband, „Band 7“ → Band
const autoG = name => { const n = String(name || '').toLowerCase(); return (/bigband/.test(n) ? ['bigband'] : /band/.test(n) ? ['band'] : /chor/.test(n) ? ['chor'] : /klavier|piano|keyboard/.test(n) ? ['klavier'] : /schlagzeug|drum|percussion/.test(n) ? ['schlagzeug'] : []).filter(modOk); };

/* ---------- Liste zum Ausdrucken / als Datei ---------- */
const appUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
/* Zugangsliste + Passwortzettel (Martin 8.12., wie im Beispiel „Zugänge für Bandklasse 5e“):
   Seite 1 Übersicht für die Lehrkraft, ab Seite 2 je ein Zettel pro Kind zum Ausschneiden. Gedruckt wird direkt aus der App (oder als PDF sichern). */
const pwOf = x => x.m || x.pwSet ? 'eigenes Passwort' : x.code ? (x.test ? String(x.code) : String(x.code).toLowerCase()) : '– (neues Passwort geben)';
const host = () => appUrl().replace(/^https?:\/\//, '');
function sheetHTML(list, titel) {
  const mix = list.some(x => x.r === 'l') || new Set(list.map(x => (x.kl || []).join(', '))).size > 1;
  const kl = x => x.r === 'l' ? 'Lehrkraft' : (x.kl || []).join(', ');
  return `<div class="kts"><h1>${esc(titel)} – Zugänge</h1>
    <table><thead><tr><th></th><th>Kennung</th><th>Passwort</th><th>Name</th>${mix ? '<th>Klasse / Gruppe</th>' : ''}</tr></thead><tbody>${list.map((x, i) => `<tr><td>${i + 1}</td><td class="m">${esc(x.user)}</td><td class="m">${esc(pwOf(x))}</td><td>${esc(x.name)}</td>${mix ? `<td>${esc(kl(x))}</td>` : ''}</tr>`).join('')}</tbody></table>
    <p class="foot">Anmeldung unter ${esc(host())} · Dieses Blatt gehört nicht in Schülerhände.</p>
    <div class="cuts">${list.map(x => slipHTML(x, titel)).join('')}</div></div>`;
}
/* Kärtchen zum Ausschneiden (Martin 15.12.): schöner Rahmen, passt ins Mäppchen (etwa Visitenkarten-Größe, 10 pro Seite),
   mit Name, Kennung, Passwort und Anleitung „Gehe auf musik-trainer.de und wähle Chorklasse“ – je nach Zuordnung. */
const KLNAME = { chor: 'Chorklasse', band: 'Bandklasse', bigband: 'Bläserklasse', klavier: 'Klavierklasse', schlagzeug: 'Schlagzeugklasse', allg: 'Musik Allgemein' };
function klassenWahl(x) {
  if (!x || x.r === 'l') return [];
  const ks = [...(x.g || [])];
  (x.kl || []).forEach(k => { const n = lc(k);
    if (n === lc(ALLG) || /allgemein/.test(n)) ks.push('allg');
    else ks.push(/bigband|bläser|blaeser/.test(n) ? 'bigband' : /band/.test(n) ? 'band' : /chor/.test(n) ? 'chor' : /klavier|piano|keyboard/.test(n) ? 'klavier' : /schlagzeug|drum|percussion/.test(n) ? 'schlagzeug' : ''); });
  return ['chor', 'band', 'bigband', 'klavier', 'schlagzeug', 'allg'].filter(k => ks.includes(k)).map(k => KLNAME[k]);
}
const slipLabel = (x, titel) => x.r === 'l' ? 'Lehrkraft' : (V.kf && V.kf[0] !== '_' && (x.kl || []).includes(V.kf) ? V.kf : (x.kl || []).find(k => ((V.print && V.print.gr) || []).includes(k)) || (x.kl || [])[0] || titel);
const site = () => host().replace(/\/+$/, '');
// Anleitung als Teile [Text, fett?] – gleich für Drucken (HTML) und PDF
function slipSteps(x) {
  const w = klassenWahl(x), q = n => [['„', 0], [n, 1], ['“', 0]];
  const wahl = x.r === 'l' ? [['tippe oben auf ', 0], ['„Anmeldung“', 1]]
    : !w.length ? [['wähle deine Klasse', 0]]
    : [['wähle ', 0], ...w.flatMap((n, i) => [...(i ? [[i === w.length - 1 ? ' oder ' : ', ', 0]] : []), ...q(n)])];
  return [['Gehe auf ', 0], [site(), 1], [' und ', 0], ...wahl, ['. Melde dich dann mit Kennung und Passwort an.', 0]];
}
function slipHTML(x, titel) {
  const st = slipSteps(x).map(([t, b]) => b ? `<b>${esc(t)}</b>` : esc(t)).join('');
  return `<div class="slip"><div class="in"><div class="hd"><span class="lg">♫</span><span class="tt">Musiktrainer</span><span class="k">${esc(slipLabel(x, titel))}</span></div>
    <div class="nm">${esc(x.name)}</div><div class="cr"><div><span>Kennung</span><b class="m">${esc(x.user)}</b></div><div><span>Passwort</span><b class="m">${esc(pwOf(x))}</b></div></div>
    <p class="st">${st}</p><small>Gut aufbewahren und niemandem weitergeben.</small></div></div>`;
}
function printCss() {
  if ($('#ktPrintCss')) return;
  const st = document.createElement('style'); st.id = 'ktPrintCss';
  st.textContent = `#ktPrintRoot{display:none}@media print{body.kt-printing>*:not(#ktPrintRoot){display:none!important}body.kt-printing #ktPrintRoot{display:block}body.kt-printing{background:#fff!important}}
.kts{font:14px/1.4 system-ui,-apple-system,sans-serif;color:#111;background:#fff;padding:12px;border-radius:12px}.kts h1{font-size:20px;margin:0 0 10px;padding-bottom:6px;border-bottom:2px solid #111}
.kts table{border-collapse:collapse;width:100%}.kts th{font-size:11px;letter-spacing:.12em;text-transform:uppercase;text-align:left;padding:6px;border-bottom:1px solid #bbb}.kts td{padding:6px;border-bottom:1px solid #e5e5e5}
.kts .m{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:16px}.kts .foot{font-size:12px;color:#444;margin:8px 0 0}
.kts .cuts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px;break-before:page;page-break-before:always}
.kts .slip{border:1px dashed #9aa3b2;padding:5px;break-inside:avoid;page-break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.kts .slip .in{border:2.5px solid #16325c;border-radius:10px;box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3.5px #f2b632;overflow:hidden;background:#fff;padding:0 12px 8px}
.kts .slip .hd{display:flex;align-items:center;gap:6px;background:#16325c;color:#fff;margin:0 -12px 6px;padding:5px 12px}.kts .slip .lg{color:#f2b632;font-size:16px;line-height:1}.kts .slip .tt{font-weight:700;font-size:14px}
.kts .slip .k{margin-left:auto;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#f2b632;font-weight:700;text-align:right}
.kts .slip .nm{font-size:16px;font-weight:700;color:#111;margin:0 0 5px}.kts .slip .cr{display:flex;gap:8px;background:#eef3fb;border-radius:6px;padding:5px 8px}.kts .slip .cr>div{flex:1}
.kts .slip .cr span{display:block;font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:#555}.kts .slip .m{font-size:17px;font-weight:700;color:#16325c}
.kts .slip .st{font-size:11.5px;line-height:1.35;margin:6px 0 3px;color:#222}.kts .slip small{display:block;color:#666;font-size:9px}
@media print{.kts .cuts{gap:0}@page{margin:10mm}}
.ktc table{table-layout:auto}.ktc th,.ktc td{border:1px solid #888;padding:4px 6px}.ktc th{letter-spacing:0;text-transform:none;font-size:11px}.ktc td.nm{white-space:nowrap}.ktc .bx{width:30px;min-width:30px}.ktc tbody tr{height:26px}.ktc tr{break-inside:avoid;page-break-inside:avoid}
@media print{.ktc{padding:0}.ktc thead{display:table-header-group}@page{margin:12mm}}`;
  document.head.appendChild(st);
}
/* Namensliste mit Kästchen zum Abhaken (Martin 8.12.): je Gruppe, nach Nachnamen sortiert, ohne Passwörter */
const byNach = (a, b) => { const x = splitName(a.name), y = splitName(b.name); return x.nach.localeCompare(y.nach, 'de') || x.vor.localeCompare(y.vor, 'de'); };
function checkHTML(C) {
  const list = C.list.filter(x => x.r !== 'l').slice().sort(byNach), n = Math.max(1, Math.min(20, +C.n || 10)), heads = String(C.cols || '').split(/[,;]/).map(x => x.trim());
  const mix = new Set(list.map(x => (x.kl || []).filter(k => k !== C.titel).join(', '))).size > 1;
  return `<div class="kts ktc"><h1>${esc(C.ueb || C.titel)}</h1><p class="foot" style="margin:-4px 0 8px">${esc(C.ueb && C.ueb !== C.titel ? C.titel + ' · ' : '')}${list.length} Namen</p>
    <table><thead><tr><th>Nr.</th><th>Name</th>${mix ? '<th>Klasse</th>' : ''}${Array.from({ length: n }, (_, i) => `<th class="bx">${esc(heads[i] || '')}</th>`).join('')}</tr></thead>
    <tbody>${list.map((x, i) => { const p = splitName(x.name); return `<tr><td>${i + 1}</td><td class="nm"><b>${esc(p.nach)}</b>, ${esc(p.vor)}</td>${mix ? `<td>${esc((x.kl || []).filter(k => k !== C.titel).join(', '))}</td>` : ''}${'<td class="bx"></td>'.repeat(n)}</tr>`; }).join('')}</tbody></table></div>`;
}
function checkViewHTML(C) {
  printCss();
  return `<div class="panel"><h2>📝 Liste mit Kästchen – ${esc(C.titel)}</h2><p class="lead" style="margin:0 0 10px">Namen nach Nachnamen sortiert, ohne Passwörter – zum Abhaken (z. B. Anwesenheit, Noten abgegeben).</p>
    <div class="row" style="gap:10px;align-items:flex-end;margin:0 0 10px"><label class="meta" style="display:block">Überschrift<input type="text" id="ktcUeb" value="${esc(C.ueb || '')}" placeholder="${esc(C.titel)}" style="display:block;margin-top:4px;min-width:220px"></label>
    <label class="meta" style="display:block">Kästchen<input type="number" id="ktcN" min="1" max="20" value="${esc(String(C.n))}" style="display:block;margin-top:4px;width:80px"></label>
    <label class="meta" style="display:block;flex:1;min-width:220px">Spalten beschriften (optional, mit Komma)<input type="text" id="ktcCols" value="${esc(C.cols || '')}" placeholder="z. B. 9.12., 16.12., 13.1." style="display:block;margin-top:4px;width:100%"></label></div>
    <div class="row"><button class="btn primary" type="button" id="ktcDo">🖨️ Drucken</button><button class="btn ghost" type="button" id="ktcBack">Zurück zur Liste</button></div></div><div id="ktcPrev">${checkHTML(C)}</div>`;
}
function printHtml(html) {
  printCss();
  let r = $('#ktPrintRoot'); if (!r) { r = document.createElement('div'); r.id = 'ktPrintRoot'; document.body.appendChild(r); }
  r.innerHTML = html; document.body.classList.add('kt-printing');
  const done = () => { document.body.classList.remove('kt-printing'); r.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { try { window.print(); } catch (e) { MT.toast('Drucken geht hier nicht – bitte im Browser-Menü „Drucken“ wählen.'); } setTimeout(() => { if (!window.matchMedia || !window.matchMedia('print').matches) done(); }, 1500); }, 50);
}
function printSheet(list, titel) {
  printCss();
  let r = $('#ktPrintRoot'); if (!r) { r = document.createElement('div'); r.id = 'ktPrintRoot'; document.body.appendChild(r); }
  r.innerHTML = sheetHTML(list, titel); document.body.classList.add('kt-printing');
  const done = () => { document.body.classList.remove('kt-printing'); r.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { try { window.print(); } catch (e) { MT.toast('Drucken geht hier nicht – bitte im Browser-Menü „Drucken“ wählen.'); } setTimeout(() => { if (!window.matchMedia || !window.matchMedia('print').matches) done(); }, 1500); }, 50);
}
function printViewHTML(list, titel) {
  printCss();
  return `<div class="panel"><h2>Zugänge für ${esc(titel)}</h2><p class="lead" style="margin:0 0 10px">Oben die Übersicht für dich, danach je ein Kärtchen pro Kind zum Ausschneiden (passt ins Mäppchen).</p>
    <div class="panel" style="background:#fdf6e3;border-color:#e9a514;margin:0 0 10px"><p class="lead" style="margin:0"><b>Bitte jetzt drucken oder als PDF speichern.</b> Die Passwörter gelten ab sofort. Du findest sie später jederzeit wieder über „Passwortzettel drucken“ in deiner Liste.</p></div>
    <div class="row"><button class="btn primary" type="button" data-ktpdo>🖨️ Drucken</button><button class="btn" type="button" data-ktppdf>📄 Als PDF speichern</button><button class="btn" type="button" data-ktpcsv>💾 Als Datei sichern</button><button class="btn ghost" type="button" data-ktpback>Zurück zur Klasse</button></div></div>${sheetHTML(list, titel)}`;
}
function saveCsv(list) {
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const csv = '﻿Name;Kennung;Passwort;Klassen und Gruppen;Zugang\n' + list.map(x => [x.name, x.user, pwOf(x), (x.kl || []).join(', '), x.r === 'l' ? 'Lehrkraft' : gNames(x.g)].map(q).join(';')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'Musiktrainer-Zugaenge.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

/* ---------- Als PDF speichern (Martin 15.12.): echtes PDF, direkt im Browser gebaut – ohne Fremd-Server, ohne Zusatz-Datei.
   Seite 1 (ff.) Übersicht für die Lehrkraft, danach 10 Kärtchen pro A4-Seite mit Schnittlinien. Schriften: Helvetica/Courier (in jedem PDF-Leser). */
const HW = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const HB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
const WIN = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 };
const pdfTxt = t => [...String(t)].map(c => { const n = c.charCodeAt(0); return n >= 32 && n < 127 ? c : n >= 160 && n < 256 ? c : WIN[c] ? String.fromCharCode(WIN[c]) : c === '­' ? '' : '?'; }).join('');
const pdfEsc = t => pdfTxt(t).replace(/[\\()]/g, m => '\\' + m);
const BASE = { 'ä': 'a', 'ö': 'o', 'ü': 'u', 'Ä': 'A', 'Ö': 'O', 'Ü': 'U', 'ß': 'B', 'é': 'e', 'è': 'e', 'á': 'a', 'à': 'a', '„': ',', '“': '"', '–': '-' };
function tw(t, size, f) {   // Breite in pt
  if (f === 'C') return [...String(t)].length * 0.6 * size;
  const tb = f === 'B' ? HB : HW, Q = { '„': f === 'B' ? 500 : 333, '“': f === 'B' ? 500 : 333, '–': 556, '…': 1000 };
  let w = 0; for (const c of String(t)) { const b = BASE[c] || c, n = b.charCodeAt(0); w += Q[c] || (n >= 32 && n < 127 ? tb[n - 32] : 556); }
  return w / 1000 * size;
}
function fit(t, size, f, max) { t = String(t); if (tw(t, size, f) <= max) return t; while (t.length > 1 && tw(t + '…', size, f) > max) t = t.slice(0, -1); return t + '…'; }
// Wörter mit fett/normal umbrechen → Zeilen aus Teilen [text, fett]
function wrapParts(parts, size, max) {
  const toks = []; parts.forEach(([t, b]) => String(t).split(/(\s+)/).forEach(w => { if (w) toks.push([w, b]); }));
  const grp = []; toks.forEach(k => { const sp = /^\s+$/.test(k[0]), last = grp[grp.length - 1];   // „Chorklasse“ bleibt zusammen
    if (!sp && last && !last.sp) last.t.push(k); else grp.push({ sp, t: [k] }); });
  const lines = [[]]; let x = 0;
  grp.forEach(g => { const ww = g.t.reduce((a, [w, b]) => a + tw(w, size, b ? 'B' : 'H'), 0);
    if (!g.sp && x + ww > max && lines[lines.length - 1].length) { lines.push([]); x = 0; }
    if (g.sp && !x) return; lines[lines.length - 1].push(...g.t); x += ww; });
  return lines;
}
function makePdf(list, titel) {
  const W = 595.28, H = 841.89, pages = [], col = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(v => v.toFixed(3)).join(' '); };
  let c = [];
  const F = { H: '/F1', B: '/F2', C: '/F3' };
  const T = (x, y, t, size, f, rgb) => c.push(`BT ${F[f || 'H']} ${size} Tf ${rgb ? col(rgb) : '0 0 0'} rg ${x.toFixed(2)} ${(H - y).toFixed(2)} Td (${pdfEsc(t)}) Tj ET`);
  const rr = (x, y, w, h, r) => { const k = 0.5523 * r, Y = H - y - h; return `${x + r} ${Y} m ${x + w - r} ${Y} l ${x + w - r + k} ${Y} ${x + w} ${Y + r - k} ${x + w} ${Y + r} c ${x + w} ${Y + h - r} l ${x + w} ${Y + h - r + k} ${x + w - r + k} ${Y + h} ${x + w - r} ${Y + h} c ${x + r} ${Y + h} l ${x + r - k} ${Y + h} ${x} ${Y + h - r + k} ${x} ${Y + h - r} c ${x} ${Y + r} l ${x} ${Y + r - k} ${x + r - k} ${Y} ${x + r} ${Y} c h`; };
  const page = () => { if (c.length) pages.push(c.join('\n')); c = []; };
  // Übersicht
  const mix = list.some(x => x.r === 'l') || new Set(list.map(x => (x.kl || []).join(', '))).size > 1, M = 40;
  const cols = [[M, 'Nr.'], [M + 26, 'KENNUNG'], [M + 140, 'PASSWORT'], [M + 240, 'NAME']].concat(mix ? [[M + 400, 'KLASSE / GRUPPE']] : []);
  let y = 0;
  const head = first => { y = M + 10; if (first) { T(M, y + 10, titel + ' – Zugänge', 18, 'B'); y += 22; c.push(`0 0 0 RG 1.5 w ${M} ${H - y} m ${W - M} ${H - y} l S`); y += 18; } else y += 4;
    cols.forEach(([x, t]) => T(x, y, t, 8, 'B', '#444444')); y += 6; c.push(`0.7 0.7 0.7 RG 0.6 w ${M} ${H - y} m ${W - M} ${H - y} l S`); y += 15; };
  head(true);
  list.forEach((x, i) => {
    if (y > H - M - 30) { page(); head(false); }
    T(M, y, String(i + 1), 10); T(M + 26, y, x.user, 11, 'C'); T(M + 140, y, pwOf(x), 11, 'C');
    T(M + 240, y, fit(x.name, 10, 'H', mix ? 152 : 270), 10); if (mix) T(M + 400, y, fit(x.r === 'l' ? 'Lehrkraft' : (x.kl || []).join(', '), 10, 'H', W - M - (M + 400)), 10);
    c.push(`0.9 0.9 0.9 RG 0.5 w ${M} ${H - y - 6} m ${W - M} ${H - y - 6} l S`); y += 19;
  });
  T(M, y + 8, 'Anmeldung unter ' + site() + ' · Dieses Blatt gehört nicht in Schülerhände.', 9, 'H', '#444444');
  page();
  // Kärtchen: 2 × 5 pro Seite, gestrichelte Schnittlinien
  const MX = 28, MY = 34, CW = (W - 2 * MX) / 2, CH = (H - 2 * MY) / 5;
  list.forEach((x, i) => {
    const j = i % 10; if (!j) { if (i) page(); T(MX, MY - 12, 'Entlang der gestrichelten Linien ausschneiden – passt ins Mäppchen.', 8, 'H', '#777777'); }
    const X = MX + (j % 2) * CW, Y = MY + Math.floor(j / 2) * CH, p = 6, ix = X + p, iy = Y + p, iw = CW - 2 * p, ih = CH - 2 * p;
    c.push(`q [3 3] 0 d 0.6 0.64 0.7 RG 0.5 w ${X} ${H - Y - CH} ${CW} ${CH} re S Q`);
    c.push(`q 1 1 1 rg ${rr(ix, iy, iw, ih, 9)} f Q`);
    c.push(`q ${col('#16325c')} rg ${rr(ix, iy, iw, 24, 9)} f ${ix} ${H - iy - 24} ${iw} 12 re f Q`);
    c.push(`q ${col('#16325c')} RG 2.2 w ${rr(ix, iy, iw, ih, 9)} S ${col('#f2b632')} RG 0.9 w ${rr(ix + 3.2, iy + 3.2, iw - 6.4, ih - 6.4, 6.5)} S Q`);
    // kleine goldene Achtelnoten im Kopf
    const nx = ix + 12, ny = H - iy - 18;
    c.push(`q ${col('#f2b632')} rg ${col('#f2b632')} RG 1.1 w ${nx + 3.2} ${ny + 1} m ${nx + 3.2} ${ny + 13} l S ${nx + 11.2} ${ny + 2.5} m ${nx + 11.2} ${ny + 14.5} l S ${nx + 2.6} ${ny + 12} m ${nx + 11.8} ${ny + 13.5} l ${nx + 11.8} ${ny + 16} l ${nx + 2.6} ${ny + 14.5} l h f`
      + ` ${nx + 3.4} ${ny + 1} m ${nx + 3.4} ${ny + 2.6} ${nx + 1.6} ${ny + 3.6} ${nx} ${ny + 3} c ${nx - 1.6} ${ny + 2.4} ${nx - 1.8} ${ny + 0.4} ${nx - 0.4} ${ny - 0.3} c ${nx + 1.2} ${ny - 1} ${nx + 3.4} ${ny - 0.4} ${nx + 3.4} ${ny + 1} c f`
      + ` ${nx + 11.4} ${ny + 2.5} m ${nx + 11.4} ${ny + 4.1} ${nx + 9.6} ${ny + 5.1} ${nx + 8} ${ny + 4.5} c ${nx + 6.4} ${ny + 3.9} ${nx + 6.2} ${ny + 1.9} ${nx + 7.6} ${ny + 1.2} c ${nx + 9.2} ${ny + 0.5} ${nx + 11.4} ${ny + 1.1} ${nx + 11.4} ${ny + 2.5} c f Q`);
    T(ix + 30, iy + 16.5, 'Musiktrainer', 11.5, 'B', '#ffffff');
    const lab = fit(String(slipLabel(x, titel)).toUpperCase(), 7.5, 'B', iw - 120); T(ix + iw - 10 - tw(lab, 7.5, 'B'), iy + 15.5, lab, 7.5, 'B', '#f2b632');
    T(ix + 11, iy + 40, fit(x.name, 13, 'B', iw - 22), 13, 'B', '#111111');
    c.push(`q ${col('#eef3fb')} rg ${rr(ix + 9, iy + 47, iw - 18, 33, 5)} f Q`);
    T(ix + 16, iy + 57, 'KENNUNG', 6.5, 'B', '#555555'); T(ix + 16 + (iw - 18) / 2, iy + 57, 'PASSWORT', 6.5, 'B', '#555555');
    T(ix + 16, iy + 73, x.user, 12.5, 'C', '#16325c'); T(ix + 16 + (iw - 18) / 2, iy + 73, pwOf(x), 12.5, 'C', '#16325c');
    T(ix + 16.3, iy + 73, x.user, 12.5, 'C', '#16325c'); T(ix + 16.3 + (iw - 18) / 2, iy + 73, pwOf(x), 12.5, 'C', '#16325c');   // etwas kräftiger
    const fs = 9, lines = wrapParts(slipSteps(x), fs, iw - 22).slice(0, 3);
    lines.forEach((ln, k) => { let lx = ix + 11; ln.forEach(([t, b]) => { T(lx, iy + 93 + k * 11, t, fs, b ? 'B' : 'H', '#222222'); lx += tw(t, fs, b ? 'B' : 'H'); }); });
    T(ix + 11, iy + ih - 7, 'Gut aufbewahren und niemandem weitergeben.', 6.5, 'H', '#666666');
  });
  page();
  // PDF zusammenbauen
  const obj = [], add = s => { obj.push(s); return obj.length; };
  add('<< /Type /Catalog /Pages 2 0 R >>'); add('');
  const fonts = ['Helvetica', 'Helvetica-Bold', 'Courier-Bold'].map(n => add(`<< /Type /Font /Subtype /Type1 /BaseFont /${n} /Encoding /WinAnsiEncoding >>`));
  const res = `<< /Font << /F1 ${fonts[0]} 0 R /F2 ${fonts[1]} 0 R /F3 ${fonts[2]} 0 R >> >>`;
  const kids = pages.map(pc => { const sc = add(`<< /Length ${pc.length} >>\nstream\n${pc}\nendstream`); return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources ${res} /Contents ${sc} 0 R >>`); });
  obj[1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
  const info = add(`<< /Title (${pdfEsc(titel + ' – Zugänge')}) /Producer (Musiktrainer) >>`);
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const off = [];
  obj.forEach((s, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${s}\nendobj\n`; });
  const xr = out.length;
  out += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xr}\n%%EOF`;
  const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return new Blob([bytes], { type: 'application/pdf' });
}
async function savePdf(list, titel) {
  const blob = makePdf(list, titel), name = ('Passwortzettel ' + titel).replace(/[^\wäöüÄÖÜß -]+/g, '').trim().replace(/\s+/g, '-') + '.pdf';
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  try { const f = new File([blob], name, { type: 'application/pdf' });   // iPad/iPhone: Teilen-Menü → „In Dateien sichern“
    if (ios && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  MT.toast('PDF gespeichert: ' + name);
}

/* ---------- Liste mit Gruppen einlesen (Martin 8.12.) ---------- */
const teachersAll = () => db().liste.filter(x => x.r === 'l').sort((a, b) => a.name.localeCompare(b.name, 'de'));
const tName = u => { const x = db().liste.find(y => y.r === 'l' && normUser(y.user) === u); return x ? x.name : u; };
function importHTML() {
  const I = V.imp; if (!I) return '';
  const T = teachersAll(), ex = new Set(db().liste.filter(x => x.r !== 'l').map(x => x.name.toLowerCase())), all = new Set();
  I.groups.forEach(g => { if (g.on) g.people.forEach(p => all.add(p.name.toLowerCase())); });
  const vorh = [...all].filter(n => ex.has(n)).length;
  return `<div class="panel" style="border-color:#16a34a"><h2>📄 Liste „${esc(I.titel)}“ einlesen</h2>
    <p class="lead" style="margin:0 0 8px">Die App hat <b>${I.groups.length} Gruppen</b> mit zusammen <b>${all.size} Namen</b> gefunden. Bitte kurz prüfen: Gruppenname, was die Gruppe nach dem Anmelden sieht, und welche Lehrkräfte die Gruppe betreuen.</p>
    <p class="meta" style="margin:0 0 10px">Steht ein Kind in mehreren Spalten, bekommt es <b>einen</b> Zugang mit allen Gruppen. Eine Klasse hinter dem Namen (z. B. 7a) kommt in den Benutzernamen. ${vorh ? `<b>${vorh} ${vorh === 1 ? 'Name hat' : 'Namen haben'} schon einen Zugang</b> – sie behalten Benutzername und Passwort und bekommen nur die Gruppe dazu.` : ''}</p>
    <div class="plist">${I.groups.map((g, i) => `<div class="cust" style="display:block${g.on ? '' : ';opacity:.55'}">
      <div class="row" style="gap:8px;align-items:center"><input type="checkbox" data-ktimon="${i}"${g.on ? ' checked' : ''} aria-label="Gruppe übernehmen"><input type="text" data-ktimn="${i}" value="${esc(g.name)}" maxlength="40" style="flex:1;min-width:160px;max-width:300px;font-weight:700"><span class="meta">${g.people.length} Namen</span></div>
      ${g.on ? `<p class="meta" style="margin:8px 0 4px">Sieht nach dem Anmelden:</p><div class="row" style="gap:6px">${MODG.filter(([k]) => modOk(k)).map(([k, n]) => `<button type="button" class="btn small${g.g.includes(k) ? ' primary' : ' ghost'}" data-ktimg="${i}:${k}" aria-pressed="${g.g.includes(k)}">${n}</button>`).join('')}</div>
      <p class="meta" style="margin:8px 0 4px">Lehrkräfte dieser Gruppe (sehen die Zugänge, Passwortzettel und den Fortschritt):</p>
      <div class="row" style="gap:4px 14px">${T.map(t => `<label class="meta" style="display:flex;gap:5px;align-items:center"><input type="checkbox" data-ktiml="${i}" value="${esc(normUser(t.user))}"${g.l.includes(normUser(t.user)) ? ' checked' : ''}> ${esc(t.name)}</label>`).join('') || '<span class="meta">Noch keine Lehrkräfte angelegt.</span>'}</div>
      <details style="margin-top:6px"><summary class="meta">Namen ansehen</summary><p class="meta" style="margin:4px 0 0">${g.people.map(p => esc(p.name) + (p.cls ? ' (' + esc(p.cls) + ')' : '')).join(', ')}</p></details>` : ''}</div>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn primary" id="ktImpGo" type="button">✅ Gruppen und Zugänge anlegen</button><button class="btn ghost" id="ktImpX" type="button">Abbrechen</button></div>
    <p class="lead" id="ktBusy" style="margin:8px 0 0" ${V.busy ? '' : 'hidden'}>${esc(V.busy)}</p><p class="ferr" id="ktErr" ${V.err ? '' : 'hidden'}>${esc(V.err)}</p></div>`;
}
async function runImport(I, onp) {
  const gs = I.groups.filter(g => g.on && g.name.trim());
  if (!gs.length) throw new Error('Bitte mindestens eine Gruppe auswählen.');
  const P = new Map();
  for (const g of gs) for (const p of g.people) {
    const k = p.name.toLowerCase(), o = P.get(k) || { name: p.name, cls: '', kl: [], g: [] };
    if (p.cls && !o.cls) o.cls = p.cls; o.kl.push(g.name.trim()); g.g.forEach(x => { if (!o.g.includes(x)) o.g.push(x); }); P.set(k, o);
  }
  const ord = g => GRUPPEN.map(x => x[0]).filter(x => g.includes(x));
  const ex = new Map(db().liste.filter(x => x.r !== 'l').map(x => [x.name.toLowerCase(), x])), batches = new Map(), upd = [];
  for (const [k, o] of P) {
    const kl = normKl([o.cls, ...o.kl, ...o.g.filter(x => LMOD.includes(x)).map(modLabel)].filter(Boolean).join(',')), g = ord(o.g);
    if (ex.has(k)) { upd.push({ x: ex.get(k), kl, g }); continue; }
    const key = JSON.stringify([kl, g]); if (!batches.has(key)) batches.set(key, { kl, g, names: [] }); batches.get(key).names.push(o.name);
  }
  const total = [...batches.values()].reduce((a, b) => a + b.names.length, 0), neu = [], neuPw = []; let done = 0;
  for (const b of batches.values()) { neu.push(...await addPeople(b.names, b.g, 's', i => onp(done + i, total), false, false, b.kl)); done += b.names.length; }
  for (const u of upd) {
    setKlassen(u.x.id, normKl([...(u.x.kl || []), ...u.kl].join(',')).join(','));
    const g = ord([...(u.x.g || []), ...u.g]);
    if (g.length !== (u.x.g || []).length) { const r = await setGroups(u.x.id, g); if (r && r.neu) { const y = db().liste.find(z => z.id === u.x.id); if (y) neuPw.push(y); } }
  }
  for (const g of gs) grpSet(g.name, { l: g.l.slice(), g: g.g.slice() });
  return { neu, alt: upd.length, neuPw, gr: gs.map(g => g.name.trim()) };
}
// Kasten über der Liste, wenn eine Gruppe gewählt ist: Lehrkräfte der Gruppe ansehen und zuweisen
function grpTeacherHTML(kf) {
  if (!kf || kf[0] === '_') return '';
  const G = grpGet(kf), l = (G && G.l) || [], edit = V.gl === kf;
  const can = grpCanEdit(G), was = isClass(kf) ? 'Klasse' : 'Gruppe';
  if (edit && can) return `<div class="cust" style="display:block;border-color:#7c3aed;margin:0 0 8px"><b>🎓 Lehrkräfte der ${was} „${esc(kf)}“</b><p class="meta" style="margin:2px 0 6px">Sie sehen die Zugänge dieser ${was}, können Passwortzettel drucken und den Fortschritt ansehen.</p>
    <div class="row" style="gap:4px 14px">${teachersAll().map(t => `<label class="meta" style="display:flex;gap:5px;align-items:center"><input type="checkbox" data-ktgl value="${esc(normUser(t.user))}"${l.includes(normUser(t.user)) ? ' checked' : ''}> ${esc(t.name)}</label>`).join('')}</div>
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn small primary" type="button" id="ktGlSave">Speichern</button><button class="btn small ghost" type="button" id="ktGlX">Abbrechen</button></div></div>`;
  return `<div class="row" style="gap:6px;align-items:center;margin:0 0 8px"><span class="meta">🎓 Lehrkräfte der ${was} „${esc(kf)}“: ${l.length ? l.map(u => '<b>' + esc(tName(u)) + '</b>').join(', ') : 'noch keine zugewiesen'}</span>${can ? `<button class="btn small ghost" type="button" id="ktGlEdit">✏️ Lehrkräfte zuweisen</button>` : ''}</div>`;
}
function bindImport(root, rerender, say, fail) {
  const I = V.imp;
  root.querySelectorAll('[data-ktimn]').forEach(e => e.oninput = () => { if (I) I.groups[+e.dataset.ktimn].name = e.value; });
  root.querySelectorAll('[data-ktimon]').forEach(e => e.onchange = () => { if (I) { I.groups[+e.dataset.ktimon].on = e.checked; rerender(); } });
  root.querySelectorAll('[data-ktimg]').forEach(b => b.onclick = () => { if (!I) return; const [i, k] = b.dataset.ktimg.split(':'), g = I.groups[+i]; g.g = g.g.includes(k) ? g.g.filter(x => x !== k) : MODG.map(x => x[0]).filter(x => x === k || g.g.includes(x)); rerender(); });
  root.querySelectorAll('[data-ktiml]').forEach(e => e.onchange = () => { if (!I) return; const g = I.groups[+e.dataset.ktiml]; g.l = e.checked ? [...new Set(g.l.concat(e.value))] : g.l.filter(x => x !== e.value); });
  const x = root.querySelector('#ktImpX'); if (x) x.onclick = () => { V.imp = null; V.err = ''; rerender(); };
  const go = root.querySelector('#ktImpGo'); if (go) go.onclick = async () => {
    if (!I) return; V.err = ''; go.disabled = true;
    try { const r = await runImport(I, (i, n) => say(`Erstelle Zugänge … ${i} von ${n}`)); V.imp = null; V.busy = ''; V.kf = r.gr[0];
      const list = r.neu.concat(r.neuPw); if (list.length) V.print = { list, titel: I.titel, gr: r.gr };
      MT.toast(`${r.gr.length} ${r.gr.length === 1 ? 'Gruppe' : 'Gruppen'} angelegt · ${r.neu.length} neue Zugänge` + (r.alt ? ` · ${r.alt} vorhandene ergänzt` : '') + '.'); rerender(); window.scrollTo(0, 0); }
    catch (er) { fail(er.message); }
  };
  const ge = root.querySelector('#ktGlEdit'); if (ge) ge.onclick = () => { V.gl = tKey(); rerender(); };
  const gx = root.querySelector('#ktGlX'); if (gx) gx.onclick = () => { V.gl = null; rerender(); };
  const gsv = root.querySelector('#ktGlSave'); if (gsv) gsv.onclick = () => { const l = [...root.querySelectorAll('[data-ktgl]')].filter(e => e.checked).map(e => e.value), k = tKey(), G = grpGet(k); if (!k) return;
    grpSet(k, { l, g: G && G.g ? G.g : [] }); V.gl = null; MT.toast('Lehrkräfte gespeichert.'); rerender(); };
}

/* ---------- Ansicht in der Lehrerverwaltung ---------- */
// Zugang vergessen? Auf dem Gerät, auf dem die Zugänge angelegt wurden, liegen sie in der Liste (geschützt durch das Lehrkräfte-Passwort dieses Geräts)
/* ================= Mein Lehrplan (Martin 17.12.) =================
   Je Klasse (Kürzel wie '7b') steht der Lehrplan Musik der bayerischen Realschule (LehrplanPLUS) mit den Blöcken der Jahrgangsstufe aus
   Theorie und „Musik – Mensch – Zeit“. Die Lehrkraft ändert die Reihenfolge, nimmt Blöcke heraus oder holt Blöcke anderer Jahrgangsstufen
   dazu – auch als eigenen Plan für einzelne Schüler. Gespeichert offen im Paket wie die Freigaben (nur Kürzel, Zugangs-IDs, Block-IDs):
   p.frei['7b'] = { o: ['theo:l1', 'mg:lg1', …], theo: ['l1', …], mg: ['lg1', …], t }, einzelne Schüler unter p.frei['#' + Zugangs-ID].
   Schüler sehen genau diesen Plan in dieser Reihenfolge (gehoer.js 'fr+') und arbeiten ihn der Reihe nach ab. */
const LP = { k: '', w: '', o: null, src: '', am: 'theo', ag: null, open: false, dirty: false };
// Klassen der Lehrkraft: Schüler, die sie angelegt hat oder deren Klasse/Gruppe ihr zugewiesen ist (Master: alle)
function myKlassen() {
  if (!ME || ME.rolle === 's') return []; const out = {};
  db().liste.filter(x => x.r !== 'l' && mine(x)).forEach(x => (x.kl || []).forEach(l => { const k = klSuffix(l); if (k && !out[k]) out[k] = { key: k, label: l, j: jgOf([l]) }; }));
  return Object.values(out).sort((a, b) => a.key.localeCompare(b.key, 'de', { numeric: true }));
}
const lpKids = key => db().liste.filter(x => x.r !== 'l' && !x.m && mine(x) && (x.kl || []).some(l => klSuffix(l) === key)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
const lpAll = () => { try { return window.THEO && THEO.planBlocks ? [...THEO.planBlocks('theo'), ...THEO.planBlocks('mg')] : []; } catch (e) { console.warn(e); return []; } };
const lpGr = b => b.jg ? b.jg.map(Number) : b.g ? [+b.g] : [];
const lpGrT = b => lpGr(b).length ? lpGr(b).join('./') + '. Kl.' : 'Extra';
// Standard: Blöcke der Jahrgangsstufe, Theorie und „Musik – Mensch – Zeit“ gleichmäßig über das Schuljahr gemischt
function lpStd(j) {
  const A = lpAll(), t = A.filter(b => b.m === 'theo' && lpGr(b).includes(+j)), m = A.filter(b => b.m === 'mg' && lpGr(b).includes(+j)), out = [];
  let i = 0, k = 0; while (i < t.length || k < m.length) { if (k >= m.length || (i < t.length && (i + 1) / (t.length + 1) <= (k + 1) / (m.length + 1))) out.push(t[i++].key); else out.push(m[k++].key); }
  return out;
}
// Gespeicherter Plan; ältere Freigaben (nur theo/mg) werden mit dem Lehrplan für das andere Modul ergänzt
function lpLoad(key, j) {
  const f = FREI[key]; if (!f) return null; if (Array.isArray(f.o)) return f.o.slice(); const std = lpStd(j);
  const part = m => Array.isArray(f[m]) && f[m].length ? f[m].map(i => m + ':' + i) : std.filter(x => x.startsWith(m + ':'));
  return [...part('theo'), ...part('mg')];
}
async function setPlan(key, o) {
  key = String(key || '').toLowerCase(); if (!key || key[0] === '@') throw new Error('Bitte eine Klasse wählen.');
  await saveKonten(() => {}, p => { const f = p.frei || {};
    if (o) { const ok = o.filter((x, i) => /^(theo|mg):[a-z0-9]+$/i.test(x) && o.indexOf(x) === i);
      f[key] = { o: ok, theo: ok.filter(x => x.startsWith('theo:')).map(x => x.slice(5)), mg: ok.filter(x => x.startsWith('mg:')).map(x => x.slice(3)), t: Date.now() }; }
    else delete f[key];
    if (Object.keys(f).length) p.frei = f; else delete p.frei; FREI = JSON.parse(JSON.stringify(f)); lsSet('mtFrei', JSON.stringify(FREI)); });
  try { window.dispatchEvent(new Event('mt-frei')); } catch (e) {}
}
// Blöcke für die Planung der Leistungsnachweise: 'lp' = in der Reihenfolge des Lehrplans der Klasse
function plBlocks(m, tg, jg) {
  if (jg !== 'lp') return THEO.lnBlocks(m, jg || 0);
  const o = lpLoad(tg, jgOf([tg])) || [], all = THEO.lnBlocks(m, 0);
  return o.map(k => all.find(b => b.key === k)).filter(Boolean);
}
// Benutzerverwaltung und Verwaltung sieht nur der Master (Martin 17.12.) – solange es keinen Master gibt, alle Lehrkräfte wie bisher
function verwaltungOk() {
  if (!AKTIV || (ME && ME.m)) return true;
  const hatMaster = KONTEN ? Object.values(KONTEN).some(x => x && x.m) : db().liste.some(x => x.m);
  return !hatMaster;
}
function lehrplanHTML() {
  if (!ME || VIEW || !ADMIN || !window.THEO || !THEO.planBlocks) return '';
  const ks = myKlassen(), sel = 'display:block;margin-top:4px;font-size:16px;padding:5px 8px;border-radius:10px;border:1px solid #c7cfdb;background:#fff';
  let h = `<details class="panel" id="lpD" style="border-color:#6d28d9"${LP.open ? ' open' : ''}><summary style="cursor:pointer"><h2 style="display:inline">📋 Mein Lehrplan</h2></summary>
  <p class="meta" style="margin:6px 0 10px">Für jede deiner Klassen steht hier der Lehrplan Musik der bayerischen Realschule (LehrplanPLUS) mit den passenden Blöcken aus <b>Theorie</b> und <b>„Musik – Mensch – Zeit“</b>. Ändere die Reihenfolge mit ↑ ↓, nimm Blöcke heraus oder hol Blöcke aus anderen Jahrgangsstufen dazu. Nach dem Speichern sehen deine Schülerinnen und Schüler genau diesen Plan in dieser Reihenfolge und arbeiten ihn der Reihe nach ab. Für einzelne Schüler kannst du einen eigenen Plan festlegen.</p>`;
  if (!ks.length) return h + '<p class="meta" style="margin:0">Noch keine Klassen. Sobald dir Schülerinnen und Schüler mit Klasse (z. B. „7b“) zugeordnet sind, erscheinen sie hier.</p></details>';
  if (!ks.some(k => k.key === LP.k)) { LP.k = ks[0].key; LP.w = ''; LP.o = null; LP.ag = null; }
  const k = ks.find(x => x.key === LP.k), j = k.j || jgOf([k.key]), kids = lpKids(k.key);
  if (LP.w && !kids.some(x => x.id === LP.w)) { LP.w = ''; LP.o = null; }
  const tk = LP.w ? '#' + LP.w : k.key, saved = lpLoad(tk, j), cls = lpLoad(k.key, j) || lpStd(j);
  if (!LP.o || LP.src !== tk) { LP.o = saved || cls.slice(); LP.src = tk; LP.dirty = false; }
  const A = lpAll(), by = {}; A.forEach(b => { by[b.key] = b; }); LP.o = LP.o.filter(x => by[x]);
  const kid = LP.w ? kids.find(x => x.id === LP.w) : null, n = LP.o.length;
  h += `<div class="row" style="gap:10px;align-items:flex-end;margin:0 0 8px">
    <label class="meta" style="display:block;font-weight:600">Klasse<select id="lpK" style="${sel};min-width:140px">${ks.map(x => `<option value="${esc(x.key)}"${x.key === k.key ? ' selected' : ''}>${esc(x.label)}${FREI[x.key] ? ' ✅' : ''}</option>`).join('')}</select></label>
    <label class="meta" style="display:block;font-weight:600">Plan für<select id="lpW" style="${sel};min-width:220px"><option value="">die ganze Klasse (${kids.length})</option>${kids.map(x => `<option value="${esc(x.id)}"${x.id === LP.w ? ' selected' : ''}>${esc(x.name)}${FREI['#' + x.id] ? ' ⭐ eigener Plan' : ''}</option>`).join('')}</select></label></div>
  <p class="meta" style="margin:0 0 8px">${kid ? (saved ? `⭐ <b>${esc(kid.name)}</b> hat einen eigenen Plan – der Plan der Klasse gilt für dieses Kind nicht.` : `Für <b>${esc(kid.name)}</b> gilt zurzeit der Plan der Klasse. Ändere ihn hier und speichere – dann gilt er nur für dieses Kind.`) : FREI[k.key] ? `✅ Dein eigener Lehrplan für die Klasse ${esc(k.label)} ist gespeichert.` : `Zurzeit gilt der Lehrplan der ${j ? j + '. Klasse' : 'Jahrgangsstufe'} (LehrplanPLUS). Passe ihn an und speichere.`}${LP.dirty ? ' <b style="color:#b45309">Noch nicht gespeichert.</b>' : ''}</p>`;
  const bt = 'min-width:36px;padding:4px 8px';
  h += n ? `<ol style="list-style:none;padding:0;margin:0 0 8px;display:grid;gap:4px">${LP.o.map((key, i) => { const b = by[key], other = j && !lpGr(b).includes(j);
    return `<li style="display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #d6dbe4;border-radius:10px;background:${other ? '#fffbeb' : '#fff'}"><b style="min-width:2em;text-align:right">${i + 1}.</b><span style="font-size:12px;font-weight:700;color:#fff;border-radius:999px;padding:1px 8px;background:${b.m === 'mg' ? '#0f766e' : '#6a3fa0'}">${b.m === 'mg' ? 'MMZ' : 'Theorie'}</span><span style="flex:1;min-width:0">${esc(b.name)} <span class="meta">· ${b.test ? 'Abschlusstest' : b.n + ' Lektionen'} · ${lpGrT(b)}${other ? ' · aus anderer Jahrgangsstufe' : ''}</span></span>
      <button type="button" class="btn small ghost" style="${bt}" data-lpu="${i}"${i ? '' : ' disabled'} aria-label="nach oben">↑</button><button type="button" class="btn small ghost" style="${bt}" data-lpd="${i}"${i < n - 1 ? '' : ' disabled'} aria-label="nach unten">↓</button><button type="button" class="btn small ghost" style="${bt}" data-lpx="${i}" aria-label="aus dem Plan nehmen" title="aus dem Plan nehmen">✕</button></li>`; }).join('')}</ol>` : '<p class="lead" style="margin:0 0 8px">Der Plan ist leer – füge unten Blöcke hinzu.</p>';
  const ag = LP.ag != null ? LP.ag : String(j || ''), pool = A.filter(b => b.m === LP.am && (ag === '' || (ag === 'x' ? !lpGr(b).length : lpGr(b).includes(+ag)))), avail = pool.filter(b => !LP.o.includes(b.key));
  h += `<div style="margin:10px 0;padding:8px 10px;border:1px dashed #a78bfa;border-radius:10px"><b>➕ Block hinzufügen</b>
    <div class="row" style="gap:10px;align-items:flex-end;margin:6px 0">
      <label class="meta" style="display:block;font-weight:600">Modul<select id="lpAm" style="${sel}"><option value="theo"${LP.am === 'theo' ? ' selected' : ''}>Theorie</option><option value="mg"${LP.am === 'mg' ? ' selected' : ''}>Musik – Mensch – Zeit</option></select></label>
      <label class="meta" style="display:block;font-weight:600">Jahrgangsstufe<select id="lpAg" style="${sel}"><option value=""${ag === '' ? ' selected' : ''}>alle</option>${[5, 6, 7, 8, 9, 10].map(g => `<option value="${g}"${ag === String(g) ? ' selected' : ''}>${g}. Klasse</option>`).join('')}${LP.am === 'theo' ? `<option value="x"${ag === 'x' ? ' selected' : ''}>Extra</option>` : ''}</select></label></div>
    ${avail.length ? `<div style="display:grid;gap:4px;max-height:280px;overflow:auto">${avail.map(b => `<button type="button" class="btn small ghost" style="justify-content:flex-start;text-align:left" data-lpa="${esc(b.key)}">➕ ${esc(b.name)} <span class="meta">· ${lpGrT(b)}</span></button>`).join('')}</div>` : `<p class="meta" style="margin:0">${pool.length ? 'Alle Blöcke dieser Auswahl sind schon im Plan.' : 'Für diese Jahrgangsstufe gibt es in diesem Modul keine Blöcke.'}</p>`}</div>
  <div class="row" style="gap:6px"><button type="button" class="btn primary" id="lpSave">💾 ${kid ? 'Plan für ' + esc(kid.name.split(' ')[0]) + ' speichern' : 'Lehrplan speichern'}</button><button type="button" class="btn ghost" id="lpStd">↺ ${kid ? 'Plan der Klasse übernehmen' : j ? 'Lehrplan der ' + j + '. Klasse laden' : 'Lehrplan laden'}</button>${saved ? `<button type="button" class="btn ghost" id="lpDel">🗑️ ${kid ? 'Eigenen Plan löschen' : 'Eigenen Plan löschen (LehrplanPLUS gilt wieder)'}</button>` : ''}</div></details>`;
  return h;
}
function lehrplanBind(root, rerender) {
  const q = s => root.querySelector(s), d = q('#lpD'); if (!d) return;
  d.ontoggle = () => { LP.open = d.open; };
  const ch = (s, f) => { const e = q(s); if (e) e.onchange = () => { f(e.value); LP.open = true; rerender(); }; };
  ch('#lpK', v => { if (LP.dirty && !confirm('Der geänderte Plan ist noch nicht gespeichert. Trotzdem wechseln?')) return; LP.k = v; LP.w = ''; LP.o = null; LP.ag = null; });
  ch('#lpW', v => { if (LP.dirty && !confirm('Der geänderte Plan ist noch nicht gespeichert. Trotzdem wechseln?')) return; LP.w = v; LP.o = null; });
  ch('#lpAm', v => { LP.am = v === 'mg' ? 'mg' : 'theo'; if (LP.ag === 'x' && LP.am === 'mg') LP.ag = ''; });
  ch('#lpAg', v => { LP.ag = v; });
  const ed = f => { f(LP.o); LP.dirty = true; LP.open = true; rerender(); };
  root.querySelectorAll('[data-lpu]').forEach(b => b.onclick = () => ed(o => { const i = +b.dataset.lpu; o.splice(i - 1, 0, o.splice(i, 1)[0]); }));
  root.querySelectorAll('[data-lpd]').forEach(b => b.onclick = () => ed(o => { const i = +b.dataset.lpd; o.splice(i + 1, 0, o.splice(i, 1)[0]); }));
  root.querySelectorAll('[data-lpx]').forEach(b => b.onclick = () => ed(o => { o.splice(+b.dataset.lpx, 1); }));
  root.querySelectorAll('[data-lpa]').forEach(b => b.onclick = () => ed(o => { if (!o.includes(b.dataset.lpa)) o.push(b.dataset.lpa); }));
  const sv = q('#lpSave'); if (sv) sv.onclick = async () => { if (!LP.o.length) { MT.toast('Bitte mindestens einen Block in den Plan nehmen.'); return; } sv.disabled = true;
    try { await setPlan(LP.src, LP.o); LP.dirty = false; MT.toast(LP.w ? '⭐ Eigener Plan gespeichert – das Kind sieht ihn beim nächsten Öffnen.' : '📋 Lehrplan gespeichert – deine Klasse sieht ihn beim nächsten Öffnen.'); } catch (e) { MT.toast(e.message || 'Speichern hat nicht geklappt.'); } rerender(); };
  const st = q('#lpStd'); if (st) st.onclick = () => { const k = myKlassen().find(x => x.key === LP.k), j = k ? k.j || jgOf([k.key]) : 0; LP.o = LP.w ? (lpLoad(LP.k, j) || lpStd(j)) : lpStd(j); LP.dirty = true; LP.open = true; rerender(); };
  const dl = q('#lpDel'); if (dl) dl.onclick = async () => { if (!dl.dataset.sure) { dl.dataset.sure = 1; dl.textContent = 'Wirklich löschen?'; return; } dl.disabled = true;
    try { await setPlan(LP.src, null); LP.o = null; MT.toast(LP.w ? 'Eigener Plan gelöscht – es gilt wieder der Plan der Klasse.' : 'Eigener Plan gelöscht – es gilt wieder der Lehrplan der Jahrgangsstufe.'); } catch (e) { MT.toast(e.message || 'Löschen hat nicht geklappt.'); } rerender(); };
}
function ownTeacherHTML() {
  const L = db().liste.filter(x => x.r === 'l');
  if (!L.length) return '';
  return `<div class="panel" style="border-color:#1f4580"><h2>🔑 Lehrkräfte-Zugänge auf diesem Gerät</h2><p class="lead" style="margin:0 0 8px">Diese Zugänge wurden auf diesem Gerät angelegt. Tippe auf „Damit anmelden“.</p>
    <div class="plist">${L.map(x => `<div class="cust"><div><b>${esc(x.name)}</b><div class="meta"><span style="font-family:ui-monospace,Menlo,monospace">${esc(x.user)}</span> · ${x.pwSet ? '🔒 eigenes Passwort' : `${x.p ? 'Start-Code' : 'Code'} <b style="font-family:ui-monospace,Menlo,monospace">${esc(x.code)}</b>`}</div></div>${x.pwSet ? '' : `<button class="btn small primary" type="button" data-ktown="${esc(x.id)}">Damit anmelden</button>`}</div>`).join('')}</div></div>`;
}
function adminHTML(only) {
  if (!SYNC) return '<div class="panel"><p class="lead" style="margin:0">Für die Benutzerverwaltung braucht die App einen Webspace (Einstellung „syncAdresse“).</p></div>';
  if (school()) return '<div class="panel"><p class="lead" style="margin:0">Die Benutzerverwaltung geht nur auf deinem eigenen Gerät – die Namensliste wird dort gespeichert, auf einem Leihgerät ginge sie verloren.</p></div>';
  const intro = '<p class="lead" style="margin:0 0 10px">Jede Schülerin und jeder Schüler bekommt einen eigenen Zugang: Benutzername (z. B. EhrMar5e: 3 Buchstaben Nachname, 3 Buchstaben Vorname, Klasse) und Passwort (z. B. gp67-fw3u). Du ordnest sie Klassen und Gruppen zu und druckst je Klasse eine Übersicht und Passwortzettel. Jeder Zugang braucht mindestens eine Klasse oder Gruppe. Erst nach der Anmeldung erscheinen – nur für die Gruppe und ganz oben – „Unsere Lieder“ (Chor), „Unsere Band-Songs“ (Band), „Unsere Bigband-Songs“ (Bigband, Blasinstrument), „Unsere Klaviersongs“ (Klavier) und „Unsere Schlagzeug-Songs“ (Schlagzeug). Gruppen lassen sich kombinieren; „Musik allgemein“ bekommt nur, wer zugeordnet ist.</p><details class="help" style="margin:0 0 12px"><summary>Datenschutz – wo liegen die Namen?</summary><p class="meta" style="margin:6px 0 0">Die Namensliste mit den Codes liegt auf den Geräten der angemeldeten Lehrkräfte. Damit alle Lehrkräfte-Geräte dieselbe Liste sehen, liegt sie zusätzlich <b>verschlüsselt</b> auf dem Webspace – lesen können sie nur angemeldete Lehrkräfte, auf dem Webspace selbst ist nichts lesbar. Sichere die Liste als Datei (z. B. im ByCS Drive), sonst ist sie weg, wenn das Gerät verloren geht. Bitte die Nutzung mit der Schulleitung abstimmen.</p></details>';
  if (!AKTIV && !ADMIN) {
    return `<div class="panel" style="border-color:#1f4580"><h2>👥 Benutzerverwaltung einrichten</h2>${intro}
      <p class="lead" style="margin:0 0 10px">Einmal einrichten: Du bekommst als Erstes deinen eigenen <b>Lehrkräfte-Zugang</b>. Ab dann sehen nur angemeldete Schüler „Unsere Lieder“ und „Unsere Band-Songs“; die bisherigen gemeinsamen Passwörter gelten in der App nicht mehr. ${LIEDER_ON && !(window.TEXTT && window.TEXTT.rawKey()) ? '<b>Vorher bitte unter „Verwaltung“ einmal das Passwort von „Unsere Lieder“ eintragen.</b>' : ''}</p>
      <form class="row" id="ktSetup" style="align-items:center"><input type="text" id="ktSetupName" maxlength="60" placeholder="Dein Name, z. B. Martin Ehrensberger" style="flex:1;min-width:200px;max-width:320px"><button class="btn primary" type="submit">Einrichten</button></form>
      <p class="lead" id="ktBusy" style="margin:8px 0 0" ${V.busy ? '' : 'hidden'}>${esc(V.busy)}</p><p class="ferr" id="ktErr" ${V.err ? '' : 'hidden'}>${esc(V.err)}</p></div>`;
  }
  if (isTest()) return `<div class="panel" style="border-color:#e9a514"><h2>👥 Benutzerverwaltung</h2><p class="lead" style="margin:0 0 8px">🧪 Du bist mit dem <b>Test-Zugang</b> angemeldet. Du darfst alles ansehen, ausprobieren und Musik hinzufügen. Löschen und die Benutzerverwaltung sind für diesen Zugang gesperrt.</p><button class="btn small ghost" type="button" data-ktout>Abmelden</button></div>`;
  if (isDemo()) return `<div class="panel" style="border-color:#e9a514"><h2>👥 Benutzerverwaltung</h2>${intro}<p class="lead" style="margin:0">🎭 Du bist mit dem <b>Demo-Zugang</b> angemeldet. Hier legen Lehrkräfte die Zugänge an – im Demo-Zugang ist das gesperrt.</p></div>`;
  if (!ADMIN) return `<div class="panel" style="border-color:#1f4580"><h2>👥 Benutzerverwaltung</h2>${intro}<p class="lead" style="margin:0 0 6px">Die Benutzerverwaltung ist eingerichtet. Melde dich mit deinem <b>Lehrkräfte-Zugang</b> an – den bekommst du von der Lehrkraft, die sie eingerichtet hat.</p></div>` + ownTeacherHTML() + (REG ? '<div class="panel">' + regHTML() + '</div>' : '') + loginHTML('🔑 Als Lehrkraft anmelden', 'Mit deinem Lehrkräfte-Zugang (Benutzername und Code).');
  const own = curSpace(), me = meU(), seeAll = !!(ME && ME.m && !VIEW);
  // Jede Lehrkraft sieht ihren eigenen Zugang und die Zugänge, die sie angelegt hat; der Master sieht alle.
  const L = db().liste.filter(mine);
  if (V.gruppe === 'lehrer') { V.rolle = 'l'; V.gruppe = ''; }
  V.gruppe = gList(V.gruppe).filter(grpOk).join('+');
  const KL = [...new Set(L.flatMap(x => x.kl || []))].sort((a, b) => a.localeCompare(b, 'de', { numeric: true }));
  // Gruppen: zuerst die Module (Reihenfolge wie MODG), dann eigene Gruppen; Klassen getrennt
  const GRS = []; L.forEach(x => memb(x).forEach(k => { if (!GRS.some(o => lc(o) === lc(k))) GRS.push(k); }));
  const mi = k => { const i = MODG.findIndex(m => lc(m[2]) === lc(k)); return i < 0 ? 99 : i; };
  GRS.sort((a, b) => mi(a) - mi(b) || a.localeCompare(b, 'de', { numeric: true }));
  const KLS = [...new Set(L.flatMap(classesOf))].sort((a, b) => a.localeCompare(b, 'de', { numeric: true }));
  if (V.kf && V.kf !== '__l' && V.kf !== '__0' && !GRS.some(k => lc(k) === lc(V.kf))) V.kf = '';
  if (V.kc && !KLS.some(k => lc(k) === lc(V.kc))) V.kc = '';
  const shown = fActive() ? L.filter(x => inF(x) && inQ(x)) : [];
  const kfTitel = fTitle();
  if (V.print) return printViewHTML(V.print.list, V.print.titel);
  if (V.chk) return checkViewHTML(V.chk);
  if (V.fort && window.FORT) return FORT.teacherHTML(shown, kfTitel);
  // Eigene Seite „Meine Klassenverwaltung“ (Martin 16.12.): nur Klassen/Gruppen und die Planung der Leistungsnachweise
  if (only === 'klassen') return VIEW ? '<div class="panel"><p class="lead" style="margin:0">Du bist gerade im Bereich einer anderen Lehrkraft – wechsle in der Benutzerverwaltung zurück zu deinem Bereich.</p></div>' : meinBereichHTML(L) + lehrplanHTML() + planHTML();
  const mono = 'font-family:ui-monospace,Menlo,monospace';
  const pwCell = x => x.m || x.pwSet ? '🔒 eigenes Passwort' : !x.code ? 'Passwort unbekannt – „Neues Passwort“ geben' : `Passwort <span class="ktcode" data-ktshow="${esc(x.id)}" style="${mono};cursor:pointer;font-weight:700" title="Antippen zum Anzeigen">••••-••••</span>`;
  const tag = t => `<span style="display:inline-block;border:1px solid #c7cfdb;border-radius:999px;padding:0 8px;margin:2px 2px 0 0;font-size:12px">${esc(t)}</span>`;
  let h = `<div class="panel" style="border-color:#1f4580"><h2>👥 Benutzerverwaltung</h2>${intro}<p class="meta" style="margin:0">Angemeldet als <b>${esc(ME ? ME.anz || ME.user : '')}</b> (${ME && ME.m ? '👑 Master – du siehst alle Zugänge' : 'Lehrkraft – du siehst deinen Zugang und deine Schüler'}) · ${L.length} ${L.length === 1 ? 'Zugang' : 'Zugänge'} · ${KONTEN ? Object.keys(KONTEN).length : '…'} insgesamt auf dem Webspace</p></div>`;
  if (!VIEW) h += '<p class="meta" style="margin:0 0 12px">🏫 Deine Klassen und Gruppen mit Fortschritt, Noten und der Planung der Leistungsnachweise findest du jetzt im Menü unter <b>„Meine Klassenverwaltung“</b>.</p>';
  if (!own || (ME && ME.m)) h += fremdHTML();
  if (VIEW) h += `<div class="panel" style="border-color:#7c3aed"><p class="lead" style="margin:0 0 8px">📂 Du bist gerade im Bereich von <b>${esc(VIEW.name)}</b>. Was du jetzt hochlädst oder anlegst, landet dort.</p><button class="btn primary" type="button" id="ktSpBack">↩ Zurück zu meinem Bereich</button></div>`;
  // Neue Zugänge
  // Martin 17.12.: Jede Lehrkraft legt Zugänge für ihre Klassen und Gruppen selbst an; Lehrkräfte, Kollegiums-Code und Demo nur der Master
  const MV = verwaltungOk(); if (!MV) V.rolle = 's';
  const S = V.rolle !== 'l';
  if (V.imp) h += importHTML(); else
  h += `<div class="panel" style="border-color:#1f4580"><h2>➕ Neue Zugänge anlegen</h2>
    ${MV ? `<div class="row" style="gap:6px;margin:0 0 10px"><button type="button" class="btn small${S ? ' primary' : ' ghost'}" data-ktrole="s">👧 Schülerinnen und Schüler</button><button type="button" class="btn small${S ? ' ghost' : ' primary'}" data-ktrole="l">🎓 Lehrkraft</button></div>` : ''}
    ${S ? `<label style="display:block;font-weight:600;margin:0 0 4px">Klasse oder Gruppe <input type="text" id="ktKl" list="ktKlList" autocomplete="off" value="${esc(V.kl || '')}" placeholder="z. B. 7a – oder mehrere: 7a, Chor" style="display:block;width:100%;max-width:360px;margin-top:4px"></label><datalist id="ktKlList">${KL.map(k => `<option value="${esc(k)}">`).join('')}</datalist>
    <p class="meta" style="margin:0 0 8px">Mehrere mit Komma trennen – ein Kind kann in mehreren Klassen und Gruppen sein (z. B. „7a, Chor“). Die erste Klasse kommt in den Benutzernamen: <span id="ktEx" style="${mono}">Anna Muster in 7a → MusAnn7a</span>. Ohne Klassen-Kürzel bekommt der Name eine Zahl (MusAnn1).</p>
    <p class="meta" style="margin:0 0 4px">Module – die Schüler kommen in diese Gruppen. Chor, Band, Bigband, Klavier und Schlagzeug schalten außerdem „Unsere Lieder“, „Unsere Band-Songs“, „Unsere Bigband-Songs“, „Unsere Klaviersongs“ bzw. „Unsere Schlagzeug-Songs“ frei – nur wer in der Gruppe ist, sieht das Modul (ganz oben). <b>Pflicht: mindestens eine Klasse oder Gruppe.</b></p>
    <div class="row" style="gap:6px;margin:0 0 8px">${MODG.filter(([k]) => modOk(k)).map(([k, n]) => { const on = gList(V.gruppe).includes(k) || V.mods.includes(k); return `<button type="button" class="btn small${on ? ' primary' : ' ghost'}" data-ktg="${k}" aria-pressed="${on}">${n}</button>`; }).join('')}</div>` : `<p class="meta" style="margin:0 0 8px">Lehrkräfte bekommen ebenfalls Benutzername (z. B. EhrMar1) und Passwort (z. B. gp67-fw3u) und kommen damit in die Lehrerverwaltung. Mit Name + Kollegiums-Code können sie sich auch selbst registrieren.</p><label class="row" style="margin:0 0 8px;gap:6px;align-items:center;font-weight:600"><input type="checkbox" id="ktBereich"${V.bereich !== false ? ' checked' : ''}> Eigener leerer Bereich (eigene „Unsere Lieder“, „Band-Songs“, „Bigband-Songs“ – nur für ihre Schüler)</label>`}
    <p class="meta" style="margin:0 0 6px">Ein Name pro Zeile – oder eine Datei mit der Namensliste wählen (Word, Excel, PDF oder Text). Die App erkennt „Vorname Nachname“ und „Nachname, Vorname“. Hat die Liste mehrere Spalten mit Überschrift (z. B. „5c Chorklasse“, „Großer Chor“), wird jede Spalte eine eigene Gruppe – dann kannst du jeder Gruppe auch Lehrkräfte zuweisen.</p>
    <textarea id="ktNames" class="tt-ed" style="min-height:140px" placeholder="Anna Muster&#10;Ben Beispiel&#10;Huber, Clara">${esc(V.text)}</textarea>
    <div class="row" style="margin-top:8px"><label class="btn small" for="ktFile" tabindex="0">📄 Datei mit Namen wählen</label><input type="file" id="ktFile" accept=".docx,.xlsx,.pdf,.txt,.csv,application/pdf" hidden><span class="meta" id="ktCount"></span></div>
    ${V.dup ? `<div class="cust" id="ktDup" style="display:block;border-color:#e9a514;background:#fdf6e3;margin-top:10px"><b>⚠️ ${V.dup.length === 1 ? 'Diesen Namen gibt es schon' : 'Diese Namen gibt es schon'}:</b><ul style="margin:6px 0 8px;padding-left:20px">${V.dup.map(d => `<li>${esc(d.name)} – schon da als <b>${esc(d.x.name)}</b> (<span style="${mono}">${esc(d.x.user)}</span>${d.x.r === 'l' ? ', Lehrkraft' : (d.x.kl || []).length ? ', ' + esc(d.x.kl.join(', ')) : ''})${d.self ? ' – steht doppelt in deiner Eingabe' : ''}</li>`).join('')}</ul><div class="row" style="gap:6px"><button class="btn small primary" type="button" id="ktDupSkip">Doppelte weglassen</button><button class="btn small" type="button" id="ktDupAll">Trotzdem alle anlegen</button><button class="btn small ghost" type="button" id="ktDupX">Abbrechen</button></div></div>` : ''}
    <div class="row" style="margin-top:10px"><button class="btn primary" id="ktAdd" type="button">Zugänge erstellen</button></div>
    <p class="lead" id="ktBusy" style="margin:8px 0 0" ${V.busy ? '' : 'hidden'}>${esc(V.busy)}</p><p class="ferr" id="ktErr" ${V.err ? '' : 'hidden'}>${esc(V.err)}</p></div>`;
  // Test-Schüler (Martin 15.12.): eigener Benutzername + eigenes Passwort, um die Schüler-Sicht auszuprobieren
  if (!V.imp) h += `<div class="panel" style="border-color:#16a34a"><h2>🧪 Test-Schüler anlegen</h2><p class="lead" style="margin:0 0 8px">Damit siehst du, was deine Schülerinnen und Schüler sehen. Name, Benutzername und Passwort wählst du selbst. Danach kannst du den Test-Schüler unten in der Liste (Gruppe „Test“) mit <b>✏️ Klassen &amp; Gruppen</b> jederzeit anderen Modulen und Klassen zuordnen – Benutzername und Passwort bleiben gleich. Zum Ausprobieren in einem anderen Browser oder privaten Fenster anmelden.</p>
    <div class="row" style="gap:10px;align-items:flex-end"><label class="meta" style="display:block;font-weight:600">Name<input type="text" id="ktTsN" value="${esc(V.tsN || 'Max Muster')}" style="display:block;margin-top:4px;min-width:180px"></label><label class="meta" style="display:block;font-weight:600">Benutzername<input type="text" id="ktTsU" value="${esc(V.tsU || 'Max.Muster')}" autocomplete="off" autocapitalize="off" style="display:block;margin-top:4px;min-width:160px"></label><label class="meta" style="display:block;font-weight:600">Passwort<input type="text" id="ktTsP" value="" autocomplete="off" autocapitalize="off" placeholder="selbst wählen" style="display:block;margin-top:4px;min-width:140px"></label><button class="btn primary" id="ktTsGo" type="button">Anlegen</button></div>
    <p class="meta" style="margin:6px 0 0">Bitte nicht an Schüler weitergeben – das Passwort ist absichtlich einfach. Löschen geht wie bei jedem Zugang.</p></div>`;
  // Liste
  const nOf = f => L.filter(f).length, opt = (k, t, n, cur) => `<option value="${esc(k)}"${lc(cur) === lc(k) ? ' selected' : ''}>${esc(t)}${n != null ? ' (' + n + ')' : ''}</option>`;
  const nL = nOf(x => x.r === 'l'), n0 = nOf(x => x.r !== 'l' && !(x.kl || []).length);
  const selSt = 'display:block;margin-top:4px;min-width:200px;font-size:16px;padding:6px 8px;border-radius:10px;border:1px solid #c7cfdb;background:#fff';
  h += `<div class="panel"><h2>📋 Meine Klassen und Zugänge</h2>
    <div class="row" style="gap:10px;align-items:flex-end;margin:0 0 8px">
      <label class="meta" style="display:block;font-weight:600">Gruppe<select id="ktFg" style="${selSt}">${opt('', 'Alle Gruppen', null, V.kf)}${GRS.map(k => opt(k, (MODG.find(m => lc(m[2]) === lc(k)) || [, k])[1], nOf(x => memb(x).some(z => lc(z) === lc(k))), V.kf)).join('')}${nL ? opt('__l', '🎓 Lehrkräfte', nL, V.kf) : ''}${n0 ? opt('__0', 'Ohne Klasse und Gruppe', n0, V.kf) : ''}</select></label>
      <label class="meta" style="display:block;font-weight:600">Klasse<select id="ktFc" style="${selSt}">${opt('', 'Alle Klassen', null, V.kc)}${KLS.map(k => opt(k, k, nOf(x => classesOf(x).some(z => lc(z) === lc(k))), V.kc)).join('')}</select></label>
      <label class="meta" style="display:block;font-weight:600;flex:1;min-width:200px">Suchen<input type="search" id="ktQ" placeholder="🔍 Name oder Kennung" value="${esc(V.filter)}" style="${selSt};width:100%;max-width:320px;box-sizing:border-box"></label>
    </div>
    ${tKey() ? grpTeacherHTML(tKey()) : ''}
    ${!VIEW && L.some(x => x.r !== 'l' && (x.g || []).includes('chor')) ? (() => { const c = FREI['@chor'] || {}, b = (m, t) => `<button type="button" class="btn small${c[m] ? ' primary' : ' ghost'}" data-ktlf="${m}" aria-pressed="${!!c[m]}">${c[m] ? '🔓' : '🔒'} ${t}</button>`;
      return `<div class="cust" style="display:block;margin:0 0 10px;border-color:#1f4580"><b>🎵 Chor: Theorie-Module freigeben</b><p class="meta" style="margin:4px 0 8px">Schülerinnen und Schüler im Chor sehen zuerst nur die Praxis-Module. Theorie und „Musik – Mensch – Zeit“ erscheinen erst, wenn du sie hier freigibst (oder in der Lektionsliste Blöcke für ihre Klasse freigibst).</p><div class="row" style="gap:6px">${b('theo', 'Theorie')}${b('mg', 'Musik – Mensch – Zeit')}</div></div>`; })() : ''}
    ${!VIEW && ADMIN ? kopfHTML() : ''}
    ${!fActive() ? `<div class="row" style="gap:8px;align-items:center;margin:0 0 6px"><p class="meta" style="margin:0">Wähle eine Gruppe oder Klasse oder suche einen Namen. Insgesamt ${L.length} ${L.length === 1 ? 'Zugang' : 'Zugänge'}.</p>${L.length ? `<button class="btn small ghost" type="button" id="ktAll">Alle anzeigen</button>` : ''}</div>` : `<p class="meta" style="margin:0 0 6px">${shown.length} ${shown.length === 1 ? 'Zugang' : 'Zugänge'} – ${esc(kfTitel)}${V.kf || V.kc || V.filter || V.all ? ' · <a href="#" id="ktFx">Filter zurücksetzen</a>' : ''}</p>`}
    ${seeAll && shown.length ? `<div class="row" style="margin:0 0 8px;gap:6px;align-items:center">${V.sel ? `<button class="btn small ghost" type="button" id="ktSelAll">Alle ${shown.filter(x => !x.m && normUser(x.user) !== me).length} auswählen</button><button class="btn small" type="button" id="ktSelDel" style="border-color:#c62828;color:#c62828"${V.sel.length ? '' : ' disabled'}>🗑️ ${V.sel.length} ausgewählte löschen</button><button class="btn small ghost" type="button" id="ktSelX">Abbrechen</button>` : `<button class="btn small ghost" type="button" id="ktSel">☑️ Mehrere auswählen und löschen</button>`}</div>` : ''}
    ${shown.length ? `<div class="row" style="margin:0 0 8px"><button class="btn small primary" id="ktPrintKf" type="button">🖨️ Passwortzettel drucken – ${esc(kfTitel)}</button><button class="btn small" id="ktChkKf" type="button">📝 Liste mit Kästchen</button><button class="btn small" id="ktCsvKf" type="button">💾 Als Datei sichern</button>${window.FORT ? `<button class="btn small" id="ktFort" type="button">📈 Statistik &amp; Fortschritt</button>` : ''}</div>` : ''}
    <div class="plist">${shown.map(x => `<div class="cust"><div><b>${esc(x.name)}</b>${normUser(x.user) === me ? ' <span class="meta">(du)</span>' : ''}<div class="meta">Kennung <span style="${mono};font-weight:700">${esc(x.user)}</span> · ${pwCell(x)}</div><div>${x.test ? tag('🧪 Test-Schüler') : ''}${x.r === 'l' ? tag(x.m ? '👑 Master' : '🎓 Lehrkraft') : ''}${(x.kl || []).map(tag).join('')}${x.r !== 'l' ? (x.g || []).map(g => tag(gInfo(g)[1])).join('') : ''}</div></div><div class="row">${x.sp && ME && ME.m && !VIEW ? `<button class="btn small" data-ktsp="${esc(x.id)}" type="button">📂 Bereich öffnen</button>` : ''}${x.r !== 'l' && !x.m && window.FORT ? `<button class="btn small" data-ktfp="${esc(x.id)}" type="button">📈 Fortschritt</button>` : ''}${x.r !== 'l' && !x.m ? `<button class="btn small ghost" data-ktgr="${esc(x.id)}" type="button">✏️ Klassen &amp; Gruppen</button>` : ''}${x.m ? '' : `<button class="btn small ghost" data-ktnew="${esc(x.id)}" type="button">🔁 Neues Passwort</button>${normUser(x.user) === me ? '' : `<button class="btn small ghost" data-ktdel="${esc(x.id)}" type="button">🗑️ Löschen</button>`}`}${V.sel && !x.m && normUser(x.user) !== me ? `<label class="btn small ghost" style="gap:6px"><input type="checkbox" data-ktsel="${esc(x.id)}"${V.sel.includes(x.id) ? ' checked' : ''}> auswählen</label>` : ''}</div>${V.gEdit && V.gEdit.id === x.id ? `<div style="flex-basis:100%;margin-top:6px"><label class="meta" style="display:block;margin:0 0 6px">Klassen und Gruppen (mit Komma trennen) <input type="text" id="ktGkl" list="ktKlList2" value="${esc(V.gEdit.kl)}" style="display:block;width:100%;max-width:360px;margin-top:4px"></label><datalist id="ktKlList2">${KL.map(k => `<option value="${esc(k)}">`).join('')}</datalist><div class="row" style="gap:6px">${GRUPPEN.filter(([k]) => grpOk(k)).map(([k, n]) => `<button type="button" class="btn small${V.gEdit.g.includes(k) ? ' primary' : ' ghost'}" data-ktgt="${k}">${n}</button>`).join('')}${LMOD.map(k => { const on = normKl(V.gEdit.kl).some(z => lc(z) === lc(modLabel(k))); return `<button type="button" class="btn small${on ? ' primary' : ' ghost'}" data-ktgm="${k}">${(MODG.find(m => m[0] === k) || [])[1]}</button>`; }).join('')}<button type="button" class="btn small" data-ktgs="${esc(x.id)}">Speichern</button><button type="button" class="btn small ghost" data-ktgx>Abbrechen</button></div><p class="meta" style="margin:4px 0 0">Benutzername und Passwort bleiben gleich.${x.pwSet || !x.code ? ' Nur wenn du Chor/Band/Bigband/Klavier/Schlagzeug änderst, bekommt diese Person ein neues Passwort.' : ' Ändert sich Chor/Band/Bigband/Klavier/Schlagzeug, meldet sich die Person einmal ab und wieder an.'}</p></div>` : ''}</div>`).join('') || (fActive() ? '<p class="meta" style="margin:0">Keine Treffer.</p>' : '')}</div>
    <p class="meta" style="margin:8px 0 0">Passwort vergessen? Tippe auf die Punkte, dann siehst du es. „Neues Passwort“ macht das alte ungültig. „Löschen“ entfernt den Zugang ganz (Webspace und Liste auf allen Lehrkräfte-Geräten) – das lässt sich nicht rückgängig machen.</p></div>`;
  if (MV) h += masterHTML();
  if (MV) h += `<div class="panel" style="border-color:#7c3aed"><h2>🎓 Kollegiums-Code</h2><p class="lead" style="margin:0 0 8px">Ein gemeinsamer Code fürs Kollegium (z. B. per Schulmanager verschicken). Lehrkräfte, die du oben unter „Neue Zugänge → 🎓 Lehrkraft“ angelegt hast, melden sich beim ersten Mal mit <b>Vorname, Nachname, E-Mail + Kollegiums-Code</b> an (Startseite → Registrieren) und bekommen Benutzername und Passwort angezeigt – Zettel brauchst du dann nicht zu verteilen. Gib ihn nur im Kollegium weiter, nicht an Schüler.</p>
    <p class="meta" style="margin:0 0 6px">${REG ? (REGNUR ? '✅ Ein Kollegiums-Code ist festgelegt. Nur von dir angelegte Lehrkräfte kommen damit hinein.' : '✅ Ein Kollegiums-Code ist festgelegt. Damit kann sich jede Lehrkraft selbst registrieren, auch ohne dass du sie angelegt hast.') + ' Du kannst ihn hier ändern (bisherige Zugänge bleiben gültig).' : 'Noch kein Kollegiums-Code festgelegt – Anmelden mit Name + Code ist aus.'}</p>
    <form class="row" id="ktRegForm" style="align-items:center"><input type="text" id="ktRegCode" class="pwdots" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Neuer Kollegiums-Code (mind. 6 Zeichen)" style="flex:1;min-width:200px;max-width:320px"><label class="meta" style="flex-basis:100%;display:flex;gap:6px;align-items:center"><input type="checkbox" id="ktRegOffen"${REG && !REGNUR ? ' checked' : ''}> Auch Lehrkräfte, die ich nicht angelegt habe, dürfen sich damit selbst registrieren</label><button class="btn primary" type="submit">${REG ? 'Ändern' : 'Festlegen'}</button>${REG ? '<button class="btn ghost" type="button" id="ktRegOff">Registrierung ausschalten</button>' : ''}</form></div>`;
  if (MV && DEMO && DEMO.user) h += `<div class="panel"><h2>🎭 Demo-Zugang</h2><p class="lead" style="margin:0 0 8px">Benutzername <b style="font-family:ui-monospace,Menlo,monospace">${esc(DEMO.user)}</b> · Code <b style="font-family:ui-monospace,Menlo,monospace">${esc(DEMO.code)}</b> ${DEMO.voll ? '– Test-Zugang: sieht alles, darf ausprobieren und hochladen, aber <b>nichts löschen</b>; die Benutzerverwaltung ist für ihn gesperrt. Nur an ausgewählte Testpersonen weitergeben.' : '– zum Vorführen: sieht alle Module, kann aber nichts hochladen, ändern oder löschen. Achtung: Wer diesen Zugang kennt, sieht auch die Noten und Aufnahmen von „Unsere Lieder“.'}</p><button class="btn small ghost" type="button" id="ktDemo">${db().demoAus ? '▶ Demo-Zugang einschalten' : '⏸ Demo-Zugang ausschalten'}</button></div>`;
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
    try { const x = await setup(n); V.busy = ''; V.print = { list: [x], titel: 'Lehrkraft' }; MT.toast('Eingerichtet! Notiere dir deinen Lehrkräfte-Zugang.'); rerender(); }
    catch (x) { fail(x.message); }
  };
  const keep = () => { const t = root.querySelector('#ktNames'), k = root.querySelector('#ktKl'); if (t) V.text = t.value; if (k) V.kl = k.value; };
  root.querySelectorAll('[data-ktrole]').forEach(b => b.onclick = () => { keep(); V.rolle = b.dataset.ktrole; rerender(); });
  root.querySelectorAll('[data-ktg]').forEach(b => b.onclick = () => { keep(); const k = b.dataset.ktg;
    if (LMOD.includes(k)) { V.mods = V.mods.includes(k) ? V.mods.filter(x => x !== k) : V.mods.concat(k); rerender(); return; }
    const cur = gList(V.gruppe), nx = cur.includes(k) ? cur.filter(x => x !== k) : cur.concat(k);
    V.gruppe = GRUPPEN.map(x => x[0]).filter(x => nx.includes(x)).join('+'); rerender(); });
  const ta = root.querySelector('#ktNames'), cnt = root.querySelector('#ktCount'), kli = root.querySelector('#ktKl'), ex = root.querySelector('#ktEx');
  const example = () => { if (!ex) return; const n = (ta && linesToNames(ta.value)[0]) || 'Anna Muster', k = normKl(kli ? kli.value : '')[0] || '', suf = klSuffix(k);
    ex.textContent = n + (k ? ' in ' + k : '') + ' → ' + baseOf(n) + (suf || '1'); };
  const count = () => { if (!ta || !cnt) return; const n = linesToNames(ta.value).length; cnt.textContent = n ? n + (n === 1 ? ' Name erkannt' : ' Namen erkannt') : ''; };
  if (ta) { ta.oninput = () => { V.text = ta.value; count(); example(); }; count(); }
  if (kli) { kli.oninput = () => { V.kl = kli.value; example(); };
    // Heißt eine Gruppe „Chor“, „Band“ oder „Bigband“, wird der passende Bereich gleich mit freigeschaltet
    kli.onchange = () => { V.kl = kli.value; const add = normKl(kli.value).map(x => x.toLowerCase()).filter(x => GRUPPEN.some(g => g[0] === x) && grpOk(x)), cur = gList(V.gruppe);
      if (add.some(x => !cur.includes(x))) { keep(); V.gruppe = GRUPPEN.map(x => x[0]).filter(x => cur.includes(x) || add.includes(x)).join('+'); rerender(); } }; }
  example();
  bindImport(root, rerender, say, fail);
  const fi = root.querySelector('#ktFile'); if (fi) fi.onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; V.err = ''; say('Lese „' + f.name + '“ …');
    try { const gr = await itemsFromFile(f).then(groupsFromItems).catch(() => null);
      if (gr) { const me = meU(); V.imp = { titel: f.name.replace(/\.[a-z0-9]+$/i, ''), groups: gr.map(g => ({ name: g.name, people: g.people, on: true, g: autoG(g.name), l: me ? [me] : [] })) }; V.busy = ''; rerender(); MT.toast(gr.length + ' Gruppen gefunden – bitte kurz prüfen.'); return; }
      const names = namesFromRows(await rowsFromFile(f)); if (!names.length) throw new Error('In der Datei wurden keine Namen gefunden. Bitte die Namen einfügen – ein Name pro Zeile.');
      V.text = (V.text.trim() ? V.text.trim() + '\n' : '') + names.join('\n'); V.busy = ''; rerender(); MT.toast(names.length + ' Namen gefunden – bitte kurz prüfen.'); }
    catch (x) { fail(x.message); }
  };
  const runAdd = async mode => {
    keep(); let names = linesToNames(ta.value); if (!names.length) return fail('Bitte mindestens einen Namen eintragen (Vorname Nachname).');
    // Doppelte Namen (Martin 8.12.): vorher warnen – gleiche Wörter in beliebiger Reihenfolge, groß/klein und Umlaute egal
    if (!mode) { const d = dupsOf(names); if (d.length) { V.err = ''; V.dup = d; rerender(); const e = root.querySelector('#ktDup'); if (e) e.scrollIntoView({ block: 'center' }); return; } }
    if (mode === 'skip') { const skip = new Set((V.dup || []).map(d => d.name)); names = names.filter(n => !skip.has(n)); if (!names.length) { V.dup = null; V.text = ''; rerender(); return MT.toast('Alle Namen gibt es schon – nichts angelegt.'); } }
    V.dup = null;
    if (names.length > 300) return fail('Höchstens 300 Namen auf einmal.');
    const lehr = V.rolle === 'l', g = lehr ? ALLE() : gList(V.gruppe), kl = normKl([V.kl, ...V.mods.map(modLabel)].join(','));
    if (!lehr && !kl.length && !g.length) return fail('Bitte eine Klasse oder Gruppe eintragen (z. B. 7a) oder ein Modul wählen.');
    V.err = ''; root.querySelector('#ktAdd').disabled = true;
    try { V.neu = await addPeople(names, g, lehr ? 'l' : 's', (i, n) => say(`Erstelle Zugänge … ${i} von ${n}`), false, lehr && V.bereich !== false, kl); V.text = ''; V.busy = '';
      const t0 = kl[0] || modLabel(g[0]) || 'Zugänge'; if (!lehr) { V.kf = isClass(t0) ? '' : t0; V.kc = isClass(t0) ? t0 : ''; } else { V.kf = '__l'; V.kc = ''; } V.print = { list: V.neu.slice(), titel: lehr ? 'Lehrkräfte' : t0 };
      MT.toast(V.neu.length + (V.neu.length === 1 ? ' Zugang erstellt.' : ' Zugänge erstellt.')); rerender(); window.scrollTo(0, 0); }
    catch (x) { fail(x.message); }
  };
  on('#ktAdd', () => runAdd());
  on('#ktTsGo', async () => {
    const b = root.querySelector('#ktTsGo'), n = root.querySelector('#ktTsN').value.trim(), u = root.querySelector('#ktTsU').value.trim(), pw = root.querySelector('#ktTsP').value.trim();
    V.tsN = n; V.tsU = u;
    if (!n || !u) return MT.toast('Bitte Name und Benutzername eintragen.');
    if (normCode(pw).length < 4) return MT.toast('Das Passwort braucht mindestens 4 Buchstaben oder Ziffern.');
    if (db().liste.some(x => normUser(x.user) === normUser(u))) return MT.toast('Diesen Benutzernamen gibt es schon. Bitte einen anderen wählen.');
    if ((await fetchKonten().then(f => (f.paket && f.paket.konten) || {}).catch(() => ({})))[await idOf(u)]) return MT.toast('Diesen Benutzernamen gibt es schon. Bitte einen anderen wählen.');
    b.disabled = true; b.textContent = 'Lege an …';
    try { await addPeople([n], [], 's', null, false, false, ['Test'], { user: u, code: pw }); keep(); V.kf = 'Test'; V.kc = ''; V.tsN = ''; V.tsU = ''; MT.toast('Test-Schüler angelegt. Ordne ihn jetzt mit „✏️ Klassen & Gruppen“ den Modulen zu.'); }
    catch (x) { MT.toast(x.message); }
    rerender();
  });
  on('#ktDupSkip', () => runAdd('skip'));
  on('#ktDupAll', () => runAdd('all'));
  on('#ktDupX', () => { V.dup = null; rerender(); });
  // Klassen-Filter, Drucken
  kopfBind(root, rerender);
  planBind(root, rerender);
  lehrplanBind(root, rerender);
  root.querySelectorAll('[data-ktlf]').forEach(b => b.onclick = async () => { const m = b.dataset.ktlf, on = !(FREI['@chor'] || {})[m]; b.disabled = true;
    try { await saveKonten(() => {}, p => { const f = p.frei || {}, c = f['@chor'] || {}; if (on) c[m] = 1; else delete c[m]; if (Object.keys(c).length) f['@chor'] = c; else delete f['@chor']; if (Object.keys(f).length) p.frei = f; else delete p.frei; FREI = JSON.parse(JSON.stringify(f)); lsSet('mtFrei', JSON.stringify(FREI)); });
      MT.toast(on ? '🔓 Freigegeben – der Chor sieht das Modul beim nächsten Öffnen der App.' : '🔒 Für den Chor wieder ausgeblendet.'); } catch (e) { MT.toast(e.message || 'Speichern hat nicht geklappt.'); } rerender(); });
  const fg = root.querySelector('#ktFg'), fc = root.querySelector('#ktFc');
  if (fg) fg.onchange = () => { keep(); V.kf = fg.value; V.gEdit = null; V.gl = null; rerender(); };
  if (fc) fc.onchange = () => { keep(); V.kc = fc.value; V.gEdit = null; V.gl = null; rerender(); };
  on('#ktAll', () => { keep(); V.all = true; rerender(); });
  const fx = root.querySelector('#ktFx'); if (fx) fx.onclick = e => { e.preventDefault(); keep(); V.kf = ''; V.kc = ''; V.filter = ''; V.all = false; V.gl = null; rerender(); };
  const curList = () => fActive() ? db().liste.filter(x => mine(x) && inF(x) && inQ(x)) : [];
  const kfT = fTitle;
  on('#ktPrintKf', () => { keep(); V.print = { list: curList(), titel: kfT() }; rerender(); window.scrollTo(0, 0); });
  on('#ktCsvKf', () => saveCsv(curList()));
  on('#ktChkKf', () => { keep(); V.chk = { list: curList(), titel: kfT(), n: 10, cols: '', ueb: '' }; rerender(); window.scrollTo(0, 0); });
  if (V.chk) {
    const C = V.chk, upd = () => { const u = root.querySelector('#ktcUeb'), n = root.querySelector('#ktcN'), c = root.querySelector('#ktcCols'); C.ueb = u.value; C.n = n.value; C.cols = c.value; const pv = root.querySelector('#ktcPrev'); if (pv) pv.innerHTML = checkHTML(C); };
    ['#ktcUeb', '#ktcN', '#ktcCols'].forEach(sel => { const e = root.querySelector(sel); if (e) e.oninput = upd; });
    on('#ktcDo', () => { upd(); printHtml(checkHTML(C)); });
    on('#ktcBack', () => { V.chk = null; rerender(); });
  }
  on('#ktFort', () => { keep(); V.fort = true; rerender(); window.scrollTo(0, 0); });
  root.querySelectorAll('[data-ktmb]').forEach(b => b.onclick = () => { keep(); const [t, k] = b.dataset.ktmb.split('|'); V.kc = t === 'c' ? k : ''; V.kf = t === 'g' ? k : ''; V.filter = ''; V.all = false; V.fort = true; rerender(); window.scrollTo(0, 0); });
  const lk = root.querySelector('#ktLk'); if (lk) lk.onchange = () => { keep(); V.lk = lk.value; rerender(); };
  root.querySelectorAll('[data-ktfp]').forEach(btn => btn.onclick = () => { keep(); V.fort = true; if (window.FORT && FORT.openKid) FORT.openKid(btn.dataset.ktfp); rerender(); window.scrollTo(0, 0); });   // Martin 9.12.: Schüler antippen → Fortschritt
  if (V.fort && window.FORT) FORT.bindTeacher(root, rerender, () => { V.fort = false; rerender(); });
  on('[data-ktpdo]', () => printSheet(V.print.list, V.print.titel));
  on('[data-ktppdf]', () => savePdf(V.print.list, V.print.titel).catch(e => MT.toast('PDF ging nicht: ' + e.message)));
  on('[data-ktpcsv]', () => saveCsv(V.print.list));
  on('[data-ktpback]', () => { V.print = null; V.neu = null; rerender(); });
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
  root.querySelectorAll('[data-ktfdel]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen? (nicht rückgängig)'; return; } b.disabled = true; try { await saveKonten(k => { delete k[b.dataset.ktfdel]; }); FREMD.ids = null; MT.toast('Zugang gelöscht.'); } catch (er) { MT.toast(er.message); } rerender(); });
  const kb = root.querySelector('#ktBereich'); if (kb) kb.onchange = () => { V.bereich = kb.checked; };
  on('#ktSpBack', () => { closeSpace(); MT.toast('Zurück in deinem Bereich.'); rerender(); });
  root.querySelectorAll('[data-ktsp]').forEach(b => b.onclick = () => { const x = db().liste.find(y => y.id === b.dataset.ktsp); if (!x) return; openSpace(x); MT.toast('Du bist jetzt im Bereich von ' + x.name + '.'); rerender(); });
  const q = root.querySelector('#ktQ'); if (q) q.oninput = () => { V.filter = q.value; const p = q.selectionStart; rerender(); const n = root.querySelector('#ktQ'); if (n) { n.focus(); n.setSelectionRange(p, p); } };
  root.querySelectorAll('[data-ktshow]').forEach(s => s.onclick = () => { const x = db().liste.find(y => y.id === s.dataset.ktshow); if (x) s.textContent = s.textContent === pwOf(x) ? '••••-••••' : pwOf(x); });
  root.querySelectorAll('[data-ktdel]').forEach(b => b.onclick = async () => {
    const x = db().liste.find(y => y.id === b.dataset.ktdel); if (!x) return;
    if (ME && normUser(x.user) === meU()) return MT.toast('Deinen eigenen Zugang kannst du hier nicht löschen.');
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `Wirklich „${x.name}“ löschen? (nicht rückgängig)`; b.style.borderColor = '#c62828'; b.style.color = '#c62828'; return; }
    b.disabled = true; try { await removePeople([x.id]); MT.toast('„' + x.name + '“ ist gelöscht.'); } catch (er) { MT.toast(er.message); } rerender();
  });
  // Master: mehrere Zugänge auf einmal löschen (z. B. doppelt angelegte Lehrkräfte, alte Klassen)
  on('#ktSel', () => { keep(); V.sel = []; rerender(); });
  on('#ktSelX', () => { V.sel = null; rerender(); });
  root.querySelectorAll('[data-ktsel]').forEach(c => c.onchange = () => { if (!V.sel) return; const id = c.dataset.ktsel; V.sel = c.checked ? [...new Set(V.sel.concat(id))] : V.sel.filter(y => y !== id); rerender(); });
  on('#ktSelAll', () => { const me = meU(); V.sel = curList().filter(x => !x.m && normUser(x.user) !== me).map(x => x.id); rerender(); });
  on('#ktSelDel', async () => { const b = root.querySelector('#ktSelDel'), ids = (V.sel || []).slice(); if (!ids.length) return;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `Wirklich ${ids.length} ${ids.length === 1 ? 'Zugang' : 'Zugänge'} löschen? (nicht rückgängig)`; return; }
    b.disabled = true; b.textContent = 'Lösche …'; try { await removePeople(ids); V.sel = null; MT.toast(ids.length + (ids.length === 1 ? ' Zugang gelöscht.' : ' Zugänge gelöscht.')); } catch (er) { MT.toast(er.message); } rerender(); });
  root.querySelectorAll('[data-ktnew]').forEach(b => b.onclick = async () => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Altes Passwort gilt dann nicht mehr – sicher?'; return; }
    b.disabled = true; try { await newCodeFor(b.dataset.ktnew); const x = db().liste.find(y => y.id === b.dataset.ktnew); if (x) { V.print = { list: [x], titel: x.r === 'l' ? 'Lehrkraft' : (x.kl || [])[0] || x.name }; window.scrollTo(0, 0); } MT.toast('Neues Passwort erstellt' + (x ? ': ' + pwOf(x) : '') + '.'); } catch (er) { MT.toast(er.message); } rerender();
  });
  root.querySelectorAll('[data-ktgr]').forEach(b => b.onclick = () => { const x = db().liste.find(y => y.id === b.dataset.ktgr); if (!x) return; V.gEdit = V.gEdit && V.gEdit.id === x.id ? null : { id: x.id, g: (x.g || []).slice(), kl: (x.kl || []).join(', ') }; rerender(); });
  root.querySelectorAll('[data-ktgt]').forEach(b => b.onclick = () => { const k = b.dataset.ktgt, G = V.gEdit; if (!G) return; const ki = root.querySelector('#ktGkl'); if (ki) G.kl = ki.value; G.g = G.g.includes(k) ? G.g.filter(y => y !== k) : GRUPPEN.map(y => y[0]).filter(y => y === k || G.g.includes(y)); rerender(); });
  root.querySelectorAll('[data-ktgm]').forEach(b => b.onclick = () => { const G = V.gEdit; if (!G) return; const ki = root.querySelector('#ktGkl'); if (ki) G.kl = ki.value; const lab = modLabel(b.dataset.ktgm), cur = normKl(G.kl);
    G.kl = (cur.some(z => lc(z) === lc(lab)) ? cur.filter(z => lc(z) !== lc(lab)) : cur.concat(lab)).join(', '); rerender(); });
  root.querySelectorAll('[data-ktgx]').forEach(b => b.onclick = () => { V.gEdit = null; rerender(); });
  root.querySelectorAll('[data-ktgs]').forEach(b => b.onclick = async () => { b.disabled = true; b.textContent = 'Speichere …';
    try { const ki = root.querySelector('#ktGkl'); if (!normKl(ki ? ki.value : V.gEdit.kl).length && !V.gEdit.g.length) throw new Error('Bitte mindestens eine Klasse oder Gruppe angeben.');
      setKlassen(b.dataset.ktgs, ki ? ki.value : V.gEdit.kl);
      const r = await setGroups(b.dataset.ktgs, V.gEdit.g); const x = db().liste.find(y => y.id === b.dataset.ktgs); V.gEdit = null;
      if (r && r.neu) { if (x) V.print = { list: [x], titel: (x.kl || [])[0] || x.name }; MT.toast('Gespeichert – neues Passwort erstellt (Zettel drucken).'); } else MT.toast('Gespeichert. Benutzername und Passwort bleiben gleich.'); }
    catch (er) { MT.toast(er.message); } rerender(); });
  root.querySelectorAll('[data-ktout]').forEach(o => o.onclick = () => { if (!o.dataset.sure) { o.dataset.sure = 1; o.textContent = 'Wirklich abmelden?'; return; } logout(); rerender(); });
}

window.KONTO = {
  aktiv: () => !!(SYNC && AKTIV), me: () => ME,
  // Jahrgangsstufe eines angemeldeten Schülers: aus dem Zugang, sonst aus dem Benutzernamen (EhrMar7b, EhrMar7b2); 0 = unbekannt
  jg: () => { if (!ME || ME.rolle !== 's') return 0; if (ME.j) return ME.j; const m = /[a-zäöü](\d{1,2})[a-zäöü]\d{0,2}$/i.exec(ME.anz || ME.user || ''); return m && +m[1] >= 5 && +m[1] <= 13 ? +m[1] : 0; },
  lehrkraft: () => !!(ME && (ME.rolle === 'l' || ME.rolle === 'd')) || teacherSession(),
  // Freigaben: Schüler bekommen die freigegebenen Blöcke ihrer Klasse (null = keine Freigabe, dann gilt die Jahrgangsstufe)
  lernFrei: mode => lernFrei(mode),
  frei: mode => { const e = freiEntry(); if (!e) return null; const f = e[mode]; if (Array.isArray(f) && f.length) return f; return Array.isArray(e.o) ? [] : null; },
  planOf: key => !!FREI[String(key || '').toLowerCase()], setPlan, master: () => !!(ME && ME.m), verwaltungOk,
  freiOf: (key, mode) => { const f = FREI[key] && FREI[key][mode]; return Array.isArray(f) ? f : null; },
  // Klassen der angemeldeten Lehrkraft (Master: alle) als Kürzel aus den Klassen-Namen
  klassen: () => myKlassen(),
  setFrei: async (key, mode, ids) => { key = String(key || '').toLowerCase(); if (!key) throw new Error('Bitte eine Klasse wählen.'); await saveKonten(() => {}, p => { const f = p.frei || {}; f[key] = f[key] || {}; if (ids && ids.length) f[key][mode] = ids; else delete f[key][mode]; if (Array.isArray(f[key].o)) { const keep = f[key].o.filter(x => !x.startsWith(mode + ':') || (ids || []).includes(x.slice(mode.length + 1))); (ids || []).forEach(i => { if (!keep.includes(mode + ':' + i)) keep.push(mode + ':' + i); }); f[key].o = keep; if (!keep.length) delete f[key]; } if (!Object.keys(f[key]).length) delete f[key]; if (Object.keys(f).length) p.frei = f; else delete p.frei; FREI = JSON.parse(JSON.stringify(f)); lsSet('mtFrei', JSON.stringify(FREI)); }); },
  // Leistungsnachweise: Schüler – meine Freischaltungen; Lehrkraft – alle, freischalten, Gruppen, Schulkopf
  lnMine, lnAll: () => LN,
  lnGruppen: () => { if (!ME || ME.rolle === 's') return []; const me = normUser(ME.user), gs = new Set(); db().liste.filter(x => x.r !== 'l' && (ME.m || !x.by || x.by === me)).forEach(x => (x.g || []).forEach(g => gs.add(g))); return [...gs].filter(g => modLabel(g)).map(g => ({ key: '@' + g, label: 'Gruppe: ' + modLabel(g) })); },
  setLn: async (tg, key, x) => { tg = String(tg || '').toLowerCase(); if (!tg) throw new Error('Bitte eine Klasse oder Gruppe wählen.');
    await saveKonten(() => {}, p => { const f = p.ln || {}; f[tg] = f[tg] || {}; if (x) f[tg][key] = { von: x.von, bis: x.bis, by: meU(), t: Date.now() }; else delete f[tg][key]; if (!Object.keys(f[tg]).length) delete f[tg];
      if (Object.keys(f).length) p.ln = f; else delete p.ln; LN = JSON.parse(JSON.stringify(f)); lsSet('mtLn', JSON.stringify(LN)); }); },
  lnfOf: (by, key) => (LNF[normUser(by || '')] || {})[key] || '', lnfMine: key => (LNF[meU()] || {})[key] || '', lnfGet, lnfSave, lnfSet, me_u: () => meU(),
  _mb: L => meinBereichHTML(L), _pl: { mz: plMusikZellen, mix: plMix, parse: plParse, words: plWords, lines: plLines, prep: plPrep, ocr: plOcr, key: plKey, st: plStunden, html: planHTML }, ln2Of: (id, key) => (LN2[id] || {})[key] || null,
  setLn2: async (id, key, x) => { if (!id) throw new Error('Kein Zugang gewählt.');
    await saveKonten(() => {}, p => { const f = p.ln2 || {}; f[id] = f[id] || {}; if (x) f[id][key] = { von: x.von, bis: x.bis, by: meU(), t: Date.now() }; else delete f[id][key]; if (!Object.keys(f[id]).length) delete f[id];
      if (Object.keys(f).length) p.ln2 = f; else delete p.ln2; LN2 = JSON.parse(JSON.stringify(f)); lsSet('mtLn2', JSON.stringify(LN2)); }); },
  kopf: () => kopfGet(), kopfSet: (d) => kopfSet(d), _kopfPrep: async f => { const { cv, pdf } = await kopfCanvas(f); const a = pdf ? kopfAuto(cv) : { top: 0, end: 100 }; return { a, w: cv.width, h: cv.height, img: kopfCut(cv, a.top, a.end) }; },
  // Fortschritt (fortschritt.js): nur Schüler mit Passwort vom Zettel – Lehrkraft kennt es und kann so mitlesen
  fortKey: async () => { const c = fortSrc(); return c ? { id: await idOf(LAST.user), code: c } : null; }, fortAuto: () => !!(SYNC && fortSrc()), lehrer: () => !!(ME && ME.rolle === 'l' && ADMIN), demo: isDemo, adminKey: () => ADMIN, adminWrite,
  sichtbar, login, logout, check, loginHTML, bindLogin, refresh, regHTML, bindReg, regOn: () => !!REG, register, masterSetup,
  adminHTML, bindAdmin, subOpen: () => !!(V.fort || V.print || V.chk), subClose() { V.fort = false; V.print = null; V.chk = null; }, namesFromRows, linesToNames, rowsFromFile,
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
