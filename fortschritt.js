/* Musiktrainer: Übungszeit und Fortschritt (Martin 8.12.)
   - Uhr oben in der Kopfzeile: aktive Übungszeit dieser Sitzung. Läuft nur in einem Modul und nur bei Eingabe; nach 3 Minuten
     ohne Eingabe oder beim Schließen der App wieder 0 (Martin 10.12.). Antippen zeigt heute / 7 Tage.
   - Je Modul: Übungszeit pro Tag + die letzten Ergebnisse (welche Übung, geschafft oder nicht).
   - Angemeldete Schüler (Zugang mit Passwort vom Zettel): Der Fortschritt liegt zusätzlich VERSCHLÜSSELT auf dem Webspace der
     Schule (sync.php). Den Schlüssel kennen nur der Schüler (sein Passwort) und die Lehrkraft (sie sieht das Passwort in ihrer
     Liste). Auf dem Webspace stehen weder Namen noch lesbare Daten. Auch auf Leihgeräten (dort wird lokal nichts gespeichert).
   - Lehrkraft: Übersicht in der Benutzerverwaltung (je Klasse): heute, 7 Tage, gesamt, richtig/falsch, Details je Kind
     (Martin 9.12.: dazu Stand in jedem Modul und richtig/falsch je Modul).
   - 9.12.: Auch das Profil (Flammen, geschaffte Übungen, „Weitermachen“-Stand) hängt am Konto – siehe unten „Profil am Konto“. */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, esc = MT.esc, $ = s => document.querySelector(s);
const SYNC = String((window.EINSTELLUNGEN || {}).syncAdresse || '').trim();
const te = new TextEncoder(), td = new TextDecoder();
const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, '0')).join('');
const b64e = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(s)));
const ymd = d => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const school = () => !!(MT.school && MT.school());
const TICK = 15, IDLE = 180, KEEP_DAYS = 400, KEEP_LOG = 150, KEEP_SES = 400;
// Ansichten, die nicht als Üben zählen (Start, Bereichswahl, Menü, Stimme/Mikrofontest, Erfolge, Profil, Lehrerverwaltung)
const NOCOUNT = new Set(['start', 'area', 'home', 'voice', 'test', 'win', 'prof', 'lkt', 'lehrkraft', 'np', 'ttx', 'bandlk']);
const NAMES = { home: 'Menü', mel: 'Melodie', har: 'Harmonie', mem: 'Auswendig', rhy: 'Rhythmus', not: 'Noten', lieder: 'Unsere Lieder', cust: 'Eigene Melodien', bl: 'Bläser-Übungen', inst: 'Instrument', gehoer: 'Gehörbildung', theo: 'Theorie', mg: 'Musik – Mensch – Zeit', kt: 'Klaviertrainer', dr: 'Schlagzeugtrainer', drk: 'Mein Schlagzeug', beat: 'Beat-Generator', klav: 'Mein Klavier', komp: 'Melodie komponieren', band: 'Band', bigband: 'Bigband', chords: 'Leadsheets', tt: 'Texttrainer', win: 'Erfolge', prof: 'Profil' };
const modName = m => NAMES[m] || m;

/* ---------- lokaler Speicher (im Geräte-Speicher der App; Leihgerät: nur für diese Sitzung) ---------- */
function F() {
  const d = MT.db(); if (!d.fort || typeof d.fort !== 'object') d.fort = {};
  const f = d.fort; if (!f.dev) f.dev = hex(crypto.getRandomValues(new Uint8Array(4))); if (!f.days) f.days = {}; if (!Array.isArray(f.log)) f.log = []; if (!Array.isArray(f.ses)) f.ses = [];
  return f;
}
const save = () => { try { MT.save(); } catch (e) {} };
function prune(f) {
  const ks = Object.keys(f.days).sort(); while (ks.length > KEEP_DAYS) delete f.days[ks.shift()];
  if (f.log.length > KEEP_LOG) f.log = f.log.slice(-KEEP_LOG);
  if (f.ses.length > 40) { const n = f.ses.length; f.ses = f.ses.filter((x, i) => i >= n - 3 || x[2] >= 20 || x[3] + x[4]); }
  if (f.ses.length > KEEP_SES) f.ses = f.ses.slice(-KEEP_SES);
}
/* ---------- Übungssitzungen (Martin 15.12.: wer wann wie oft was übt) ----------
   Eine Sitzung = zusammenhängendes Üben in einem Modul: [Start (Minute seit 1970), Modul, aktive Sekunden, ✓, ✗, letzte Minute].
   Neue Sitzung beim Modulwechsel oder nach mehr als 3 Minuten Pause. So sieht die Lehrkraft Datum, Uhrzeit, Dauer und Ergebnis. */
const nowMin = () => Math.floor(Date.now() / 60000);
function sesCur(f, mod, make) {
  const s = f.ses[f.ses.length - 1], m = nowMin();
  if (s && s[1] === mod && m - s[5] <= IDLE / 60) { s[5] = m; return s; }
  if (!make) return null;
  const n = [m, mod, 0, 0, 0, m]; f.ses.push(n); prune(f); return n;
}
const daySecs = (days, k) => { const o = days[k] || {}; return Object.values(o).reduce((a, b) => a + b, 0); };
const todaySecs = () => daySecs(F().days, ymd());
const fmtMin = s => { const m = Math.floor(s / 60); return m < 60 ? m + ' Min' : Math.floor(m / 60) + ' Std ' + (m % 60) + ' Min'; };

/* ---------- Zeit messen (Martin 10.12.: nur aktive Zeit) ----------
   Die Uhr oben in der Kopfzeile läuft nur, solange man aktiv in einem Modul übt (nicht im Menü, auf der Startseite oder in
   der Lehrerverwaltung). Aktiv = in den letzten 3 Minuten getippt, gescrollt, geschrieben – oder es läuft gerade Ton
   (Vorlesen, Aufnahme anhören, Video). Länger als 3 Minuten keine Eingabe oder App geschlossen → die Uhr steht wieder auf 0.
   Die gesammelte aktive Zeit je Modul bleibt für die Lehrkraft erhalten (f.days). */
let lastAct = Date.now(), dirty = false, ticks = 0, unsaved = false;
const SK = 'mtAktiv';
let SESS = 0;
try { const o = JSON.parse(sessionStorage.getItem(SK) || 'null'); if (o && Date.now() - (o.t || 0) < IDLE * 1000) SESS = o.s || 0; } catch (e) {}
const sessSave = () => { try { sessionStorage.setItem(SK, JSON.stringify({ s: SESS, t: Date.now() })); } catch (e) {} };
function idleCheck() { if (Date.now() - lastAct >= IDLE * 1000 && SESS) { SESS = 0; sessSave(); } }
function act() { idleCheck(); lastAct = Date.now(); }
['pointerdown', 'keydown', 'touchstart', 'wheel', 'input'].forEach(ev => window.addEventListener(ev, act, { passive: true, capture: true }));
window.addEventListener('scroll', act, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { idleCheck(); clock(); } });
// Läuft gerade Ton (Vorlesen, Original-Aufnahme, Video)? Dann zählt Zuhören als aktiv.
function playing() {
  try { if (window.speechSynthesis && speechSynthesis.speaking) return true; } catch (e) {}
  return [...document.querySelectorAll('audio,video')].some(m => !m.paused && !m.ended);
}
// Ist man gerade in einem Modul? (für alle – die Uhr oben läuft auch bei Lehrkräften, gespeichert wird aber nur für Schüler)
function inModule() {
  if (document.visibilityState !== 'visible') return false;
  const v = MT.view && MT.view(); return !!(v && !NOCOUNT.has(v));
}
// Wird die Zeit für den Fortschritt gespeichert? (Profil oder angemeldeter Schüler, keine Lehrkraft)
function logging() {
  if (!MT.P || (!MT.P() && !(window.KONTO && window.KONTO.me && window.KONTO.me()))) return false;
  const me = window.KONTO && window.KONTO.me && window.KONTO.me(); return !(me && me.rolle !== 's');   // Lehrkräfte zählen nicht
}
function counting() {
  if (!inModule()) return false;
  if (playing()) lastAct = Date.now();
  return Date.now() - lastAct < IDLE * 1000;
}
setInterval(() => {
  idleCheck();
  if (counting()) {
    SESS++; sessSave();
    if (logging()) { const f = F(), d = ymd(), v = MT.view(); (f.days[d] = f.days[d] || {})[v] = (f.days[d][v] || 0) + 1; sesCur(f, v, true)[2]++; dirty = true; unsaved = true; if (++ticks % TICK === 0) { save(); unsaved = false; } }
  }
  clock();
}, 1000);
// Beim Wegwechseln das Gezählte sofort sichern
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && unsaved) { save(); unsaved = false; } });
window.addEventListener('pagehide', () => { if (unsaved) { save(); unsaved = false; } });

/* ---------- Ergebnisse (von den Modulen gemeldet) ---------- */
// MT.fortLog('mel', 'Melodie 12', true)
function log(mod, titel, ok) {
  try { const f = F(); f.log.push([Date.now(), String(mod || ''), String(titel || '').slice(0, 60), ok ? 1 : 0]); if (logging()) sesCur(f, String(mod || ''), true)[ok ? 3 : 4]++; prune(f); dirty = true; save(); } catch (e) {}
}
MT.fortLog = log;

/* ---------- Uhr in der Kopfzeile ----------
   Zeigt die aktive Übungszeit dieser Sitzung (mm:ss). Außerhalb der Module und in einer Pause ist sie blass.
   Antippen: heute / letzte 7 Tage geübt. (Die frühere kleine Uhr unten rechts ist damit entfallen.) */
const pad = n => String(n).padStart(2, '0');
function clock() {
  const el = document.getElementById('hClockT'), chip = document.getElementById('hClock'); if (!el) return;
  const s = SESS, h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  el.textContent = h ? h + ':' + pad(m) + ':' + pad(s % 60) : m + ':' + pad(s % 60);
  if (chip) { const on = inModule() && Date.now() - lastAct < IDLE * 1000; chip.style.opacity = on ? '1' : '.55';
    chip.title = on ? 'Aktive Übungszeit – läuft' : (inModule() ? 'Pause – tippe, um weiterzumachen' : 'Läuft, sobald du ein Modul übst'); }
}
document.addEventListener('click', e => {
  if (!(e.target.closest && e.target.closest('#hClock'))) return;
  const intro = 'In dieser Sitzung aktiv geübt: ' + fmtMin(SESS) + '.';
  if (!logging()) { MT.toast('🕒 ' + intro + ' Die Uhr läuft nur in den Modulen und steht nach 3 Minuten ohne Eingabe wieder auf 0.'); return; }
  const f = F(), now = new Date(); let w = 0; for (let i = 0; i < 7; i++) { const d = new Date(now); d.setDate(d.getDate() - i); w += daySecs(f.days, ymd(d)); }
  MT.toast('🕒 ' + intro + ' Heute insgesamt: ' + fmtMin(todaySecs()) + ', letzte 7 Tage: ' + fmtMin(w) + '.');
});
{ const c = document.getElementById('hClock'); if (c) { c.style.cursor = 'pointer'; c.setAttribute('role', 'button'); c.setAttribute('tabindex', '0'); c.setAttribute('aria-label', 'Aktive Übungszeit'); } }
{ const old = document.getElementById('fortUhr'); if (old) old.remove(); }

/* ---------- Webspace (nur angemeldete Schüler mit Passwort vom Zettel) ---------- */
const normCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
async function chan(id, code) {
  const c = normCode(code), base = id + ':' + c;
  const name = 'fp_' + hex(await sha('mt-fortc:' + base)).slice(0, 16), key = hex(await sha('mt-fortw:' + base));
  const aes = await crypto.subtle.importKey('raw', await sha('mt-forta:' + base), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { name, key, aes };
}
async function fetchRec(ch) {
  const r = await fetch(SYNC + '?code=' + ch.name + '&t=' + Date.now(), { cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Webspace ' + r.status);
  const j = await r.json(); const s = j.paket && j.paket.f; if (!s) return null;
  const [iv, ct] = String(s).split('.');
  return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(iv) }, ch.aes, b64d(ct))));
}
async function encRec(ch, o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64e(iv) + '.' + b64e(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ch.aes, te.encode(JSON.stringify(o))))); }
/* ---------- Profil am Konto (Martin 9.12.) ----------
   Zusätzlich zur Übungszeit liegt das ganze Profil (Flammen, geschaffte Übungen, Stand in jedem Modul) im verschlüsselten
   Datensatz (Feld p). So kann ein angemeldetes Kind auf jedem Gerät weitermachen – auch auf einem Leihgerät.
   Beim Abmelden wird zuletzt noch hochgeladen und das Profil dann vom Gerät gelöscht. */
let KEY = null;                       // zuletzt benutzter Schlüssel (für das Hochladen beim Abmelden)
const getKey = async () => { const k = window.KONTO && window.KONTO.fortKey ? await window.KONTO.fortKey().catch(() => null) : null; if (k) KEY = k; return k; };
const myProf = k => { const P = MT.P && MT.P(); return P && k && P.acct === k.id ? P : null; };
const vorname = () => { const me = window.KONTO && window.KONTO.me && window.KONTO.me(); return me ? me.vorname || '' : ''; };
const clone = o => JSON.parse(JSON.stringify(o));
// Was nicht auf den Webspace muss (Gerät/Mikrofon) – und Schutz vor zu großen Paketen
function profOut(P) {
  const p = clone(P); delete p.micSens; delete p.sensBy;
  if (JSON.stringify(p).length > 150000) { if (p.dr) delete p.dr.recs; if (p.tt) Object.values(p.tt).forEach(x => { if (x && x.rec) delete x.rec; }); }
  return p;
}
let profSig = '';
// Laden beim Anmelden bzw. beim Öffnen: Stand vom Webspace mit dem Gerät zusammenführen
let lastPull = 0, lastOk = 0, pulling = null;
async function pull(nurMitStand) {
  if (!SYNC) return null;
  if (pulling) return pulling;
  pulling = (async () => {
    const k = await getKey(); if (!k) return null;
    lastPull = Date.now();
    let rec = null, ok = false; try { rec = await fetchRec(await chan(k.id, k.code)); ok = true; } catch (e) { console.warn(e); }
    if (ok) lastOk = Date.now();
    if (MT.acctBind && !(nurMitStand && !(rec && rec.p))) MT.acctBind(k.id, rec && rec.p, vorname());
    status();
    return rec;
  })();
  try { return await pulling; } finally { pulling = null; }
}
/* ---------- Automatischer Abgleich zwischen Geräten (Martin 15.12.) ----------
   Für alle Angemeldeten (Schüler, Lehrkräfte, Master): Beim Öffnen, beim Zurückkehren in die App und alle paar Minuten
   wird der Stand vom Webspace geholt und mit dem Gerät zusammengeführt; Änderungen gehen nach spätestens etwa 1–2 Minuten
   und beim Verlassen der App sofort hoch. QR-Code/Link/Datei braucht es nur noch ohne Anmeldung. */
const auto = () => !!(SYNC && window.KONTO && window.KONTO.fortAuto && window.KONTO.fortAuto());
const hhmm = t => { const d = new Date(t); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
function status() {
  const el = document.getElementById('moveAutoT'); if (!el) return;
  el.textContent = lastOk ? 'Zuletzt abgeglichen: heute ' + hhmm(lastOk) + ' Uhr.' : (navigator.onLine === false ? 'Gerade kein Internet – der Abgleich läuft automatisch, sobald wieder Verbindung besteht.' : '');
}
async function syncNow(force) {
  if (!auto()) return false;
  const k = await getKey(); if (!k) return false;
  const P = MT.P && MT.P();
  // Bisher nur auf diesem Gerät (z. B. schon vor dieser Neuerung angemeldet): das gerade benutzte Profil wird das Konto-Profil
  if (P && !P.acct && !(MT.db().profiles || []).some(x => x.acct === k.id)) { P.acct = k.id; save(); }
  // Noch gar kein Profil auf diesem Gerät: nur übernehmen, wenn es auf dem Webspace schon einen Stand gibt
  if (!P) { await pull(true); if (!(MT.P && MT.P())) return false; }
  else if (!(MT.P() && MT.P().acct)) return false;
  else await pull();
  await push(!!force);
  status();
  return true;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - lastPull > 20000) syncNow(false).catch(() => {}); });
window.addEventListener('online', () => syncNow(false).catch(() => {}));
setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastPull > 180000) syncNow(false).catch(() => {}); }, 30000);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#moveAutoGo'); if (!b) return;
  b.disabled = true; const el = document.getElementById('moveAutoT'); if (el) el.textContent = 'Wird abgeglichen …';
  syncNow(true).then(ok => { MT.toast(ok ? '☁️ Abgeglichen – dein Fortschritt ist auf dem neuesten Stand.' : 'Abgleich gerade nicht möglich. Bitte Internet prüfen.'); }).catch(() => MT.toast('Abgleich gerade nicht möglich. Bitte Internet prüfen.')).finally(() => { b.disabled = false; status(); });
});
let pushing = false, lastPush = 0, merged = '';
async function push(force) {
  if (!SYNC || pushing) return;
  const k = await getKey(); if (!k) return;
  if (!myProf(k) && !logging()) return;   // Lehrkraft ohne Profil auf diesem Gerät: nichts zu sichern
  const P0 = myProf(k), sig = P0 ? JSON.stringify(P0) : '';
  if (!force && !dirty && merged === k.id && sig === profSig) return;
  if (!force && Date.now() - lastPush < 90000 && merged === k.id) return;
  pushing = true;
  try { await pushWith(k, F(), true); } catch (e) { console.warn(e); } finally { pushing = false; }
}
// live = true: mit dem aktuellen Profil auf dem Gerät zusammenführen; sonst feste Kopie (beim Abmelden)
async function pushWith(k, f, live, snap) {
  const ch = await chan(k.id, k.code);
  // Anderer Schüler auf demselben Gerät (z. B. Leihgerät): die Zeit des vorigen Kindes nicht mitschicken
  if (live && f.owner !== k.id) { if (f.owner) { f.days = {}; f.log = []; f.ses = []; f.dev = hex(crypto.getRandomValues(new Uint8Array(4))); } f.owner = k.id; save(); clock(); }
  let rec = null; try { rec = await fetchRec(ch); } catch (e) { console.warn(e); return false; }   // Webspace nicht erreichbar: lieber nichts überschreiben
  rec = rec && rec.dev ? rec : { v: 1, dev: {} };
  // Profil: Stand vom Webspace (anderes Gerät) einarbeiten, dann zurückschreiben
  if (live) { if (rec.p && MT.acctBind && myProf(k)) MT.acctBind(k.id, rec.p, vorname()); const P = myProf(k); if (P) rec.p = profOut(P); }
  else if (snap) rec.p = rec.p && MT.mergeProfiles ? profOut(MT.mergeProfiles(snap, rec.p)) : profOut(snap);
  // Leihgerät: frühere Sitzungen dieses Geräts liegen nur auf dem Webspace – nichts überschreiben, eigene Sitzung als eigenes „Gerät“
  rec.dev[f.dev] = { t: Date.now(), days: f.days, log: f.log.slice(-KEEP_LOG), ses: f.ses.slice(-KEEP_SES), s: school() ? 1 : 0 };
  const ids = Object.keys(rec.dev).sort((a, b) => (rec.dev[b].t || 0) - (rec.dev[a].t || 0));
  // höchstens 12 Geräte/Sitzungen; ältere zusammenfassen statt wegwerfen
  if (ids.length > 12) { const keep = ids.slice(0, 11), old = ids.slice(11), sum = { t: 0, days: {}, log: [], ses: [] };
    for (const i of old) { const x = rec.dev[i]; sum.t = Math.max(sum.t, x.t || 0); for (const [d, o] of Object.entries(x.days || {})) for (const [m, s] of Object.entries(o)) { (sum.days[d] = sum.days[d] || {})[m] = (sum.days[d][m] || 0) + s; } sum.log = sum.log.concat(x.log || []); sum.ses = sum.ses.concat(x.ses || []); delete rec.dev[i]; }
    sum.log = sum.log.sort((a, b) => a[0] - b[0]).slice(-KEEP_LOG); sum.ses = sum.ses.sort((a, b) => a[0] - b[0]).slice(-KEEP_SES); rec.dev['alt'] = rec.dev['alt'] && keep.includes('alt') ? rec.dev['alt'] : sum; }
  // Größe im Blick (sync.php nimmt höchstens 300 KB): notfalls die ältesten Sitzungen der anderen Geräte kürzen
  for (let i = 0; i < 6 && JSON.stringify(rec).length > 190000; i++) Object.values(rec.dev).forEach(x => { if (x.ses && x.ses.length > 50) x.ses = x.ses.slice(-Math.floor(x.ses.length * 0.7)); });
  rec.pt = Date.now();
  const body = JSON.stringify({ code: ch.name, key: ch.key, paket: { stuecke: [], v: 1, f: await encRec(ch, rec) } });
  const r = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, keepalive: body.length < 60000 });
  if (r.ok) lastOk = Date.now();
  if (r.ok && live) { dirty = false; lastPush = Date.now(); merged = k.id; const P = myProf(k); profSig = P ? JSON.stringify(P) : ''; }
  return r.ok;
}
setInterval(() => push(false), 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(true); });
setTimeout(() => push(false), 5000);
// Beim Öffnen: angemeldet und Profil schon da → Stand von anderen Geräten holen
setTimeout(() => { if (auto()) syncNow(false).catch(() => {}); else getKey(); }, 1500);
document.addEventListener('mt-login', () => { setTimeout(() => getKey(), 0); });
// Abmelden: letzten Stand hochladen (Kopie), dann Profil + Übungszeit vom Gerät löschen
document.addEventListener('mt-logout', () => {
  const k = KEY, P = MT.P && MT.P(), snap = k && P && P.acct === k.id ? clone(P) : null, f = clone(F());
  KEY = null; merged = ''; profSig = '';
  if (k && SYNC && (snap || f.owner === k.id)) pushWith(k, f, false, snap).catch(e => console.warn(e));
  if (MT.acctDrop) MT.acctDrop();
  try { sessionStorage.removeItem('mtWhoOk'); } catch (e) {}
});

/* ---------- „Bist du …?“ beim Öffnen (Martin 9.12.) ----------
   Auf einem geteilten Gerät bleibt man jetzt angemeldet. Damit niemand im Konto des Vorgängers übt, fragt die App
   einmal pro Sitzung: „Bist du Max?“ – „Nein“ meldet ab. */
function whoAsk() {
  const K = window.KONTO, me = K && K.me && K.me();
  if (!me || me.rolle !== 's') return;
  try { if (sessionStorage.getItem('mtWhoOk') === '1') return; } catch (e) {}
  if (document.getElementById('mtWho')) return;
  const d = document.createElement('div'); d.id = 'mtWho';
  d.style.cssText = 'position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,20,40,.55)';
  d.innerHTML = `<div class="panel" role="dialog" aria-modal="true" style="width:min(92vw,460px);margin:0;box-shadow:0 20px 60px rgba(0,0,0,.35)"><h2 style="margin:0 0 6px">Bist du ${esc(me.vorname || me.anz)}?</h2>
    <p class="lead" style="margin:0 0 4px">Angemeldet ist: <b>${esc(me.anz || me.user)}</b></p><p class="meta" style="margin:0 0 12px">Dein Fortschritt wird in deinem Konto gespeichert – auf jedem Gerät.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" data-wy>Ja, das bin ich</button><button type="button" class="btn ghost" data-wn>Nein – abmelden</button></div></div>`;
  document.body.appendChild(d);
  const ok = () => { try { sessionStorage.setItem('mtWhoOk', '1'); } catch (e) {} d.remove(); };
  d.querySelector('[data-wy]').onclick = ok;
  d.querySelector('[data-wn]').onclick = () => { ok(); try { sessionStorage.removeItem('mtWhoOk'); } catch (e) {} K.logout(); if (MT.landing) MT.landing(); MT.toast('Abgemeldet. Melde dich mit deinem eigenen Zugang an.'); };
}
setTimeout(whoAsk, 700);
// Kopfzeile: 👤 Name antippen → Abmelden (Martin 9.12.: gut sichtbarer Abmelde-Knopf, wichtig auf Leihgeräten)
document.addEventListener('click', e => {
  const u = e.target.closest && e.target.closest('#hUser'); if (!u) return;
  const K = window.KONTO, me = K && K.me && K.me(); if (!me || document.getElementById('mtOut')) return;
  const d = document.createElement('div'); d.id = 'mtOut';
  d.style.cssText = 'position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,20,40,.55)';
  d.innerHTML = `<div class="panel" role="dialog" aria-modal="true" style="width:min(92vw,440px);margin:0;box-shadow:0 20px 60px rgba(0,0,0,.35)"><h2 style="margin:0 0 6px">👤 ${esc(me.anz || me.user)}</h2>
    <p class="lead" style="margin:0 0 12px">${me.rolle === 's' ? 'Dein Fortschritt ist in deinem Konto gespeichert. Auf einem Leihgerät bitte immer abmelden, wenn du fertig bist.' : 'Du bist angemeldet.'}</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" data-oy>Abmelden</button><button type="button" class="btn ghost" data-on>Zurück</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector('[data-on]').onclick = () => d.remove(); d.onclick = ev => { if (ev.target === d) d.remove(); };
  d.querySelector('[data-oy]').onclick = () => { d.remove(); K.logout(); if (MT.landing) MT.landing(); MT.toast('Abgemeldet.'); };
});
{ const u = document.getElementById('hUser'); if (u) { u.style.cursor = 'pointer'; u.setAttribute('role', 'button'); u.setAttribute('tabindex', '0'); } }
document.addEventListener('mt-login', () => { try { sessionStorage.setItem('mtWhoOk', '1'); } catch (e) {} });

/* ---------- Übersicht für Lehrkräfte ---------- */
/* Stand je Modul aus dem Profil (Martin 9.12.: beim Antippen eines Schülers sehen, was er wo geschafft hat) */
function profRows(p) {
  if (!p || !p.done) return [];
  const n = o => Object.keys(o || {}).length, rows = [];
  const cur = k => (p.cur && p.cur[k] || 0) + 1;
  [['m', 'Melodie'], ['h', 'Harmonie'], ['a', 'Auswendig'], ['r', 'Rhythmus']].forEach(([k, t]) => { const c = n(p.done[k]); if (c || (p.cur && p.cur[k])) rows.push([t, c + ' Übungen geschafft', 'zuletzt Übung ' + cur(k)]); });
  if (p.bl && p.bl.done) Object.entries(p.bl.done).forEach(([inst, d]) => { const s = ['a', 'm', 'h'].map(m => n(d[m])), c = (p.bl.cur || {})[inst] || {};
    if (s[0] + s[1] + s[2]) rows.push(['Bläser (' + inst + ')', `Ansatz ${s[0]} · Melodie ${s[1]} · Harmonie ${s[2]} geschafft`, `zuletzt Ansatz ${(c.a || 0) + 1}, Melodie ${(c.m || 0) + 1}, Harmonie ${(c.h || 0) + 1}`]); });
  if (p.kt && (n(p.kt.done) || p.kt.cur > 1)) rows.push(['Klaviertrainer', n(p.kt.done) + ' von 250 geschafft', 'zuletzt Übung ' + (p.kt.cur || 1)]);
  if (p.dr && (n(p.dr.done) || p.dr.cur > 1)) rows.push(['Schlagzeugtrainer', n(p.dr.done) + ' von 250 geschafft', 'zuletzt Übung ' + (p.dr.cur || 1)]);
  if (p.th && p.th.d && n(p.th.d)) { const d = p.th.d, ok = Object.values(d).filter(x => x && (x.s || 0) >= 70).length; let last = '';
    const pt = p.pos && p.pos.theo; if (pt && pt.id) { try { const L = window.THEO && window.THEO._build(pt.id); last = L ? 'zuletzt: ' + L.t : ''; } catch (e) {} }
    rows.push(['Theorie', ok + ' von ' + n(d) + ' Lektionen bestanden (ab 70 %)', last]); }
  if (p.mg && p.mg.d && n(p.mg.d)) { const d = p.mg.d, ok = Object.values(d).filter(x => x && (x.ok || (x.ok == null && (x.s || 0) >= 70))).length; rows.push(['Musik – Mensch – Zeit', ok + ' von ' + n(d) + ' Lektionen bestanden', '']); }
  if (p.gh) { const nm = { iv: 'Intervalle', dm: 'Akkorde', sc: 'Tonleitern', kd: 'Kadenzen', rd: 'Rhythmus-Diktat' }, s = Object.entries(nm).filter(([k]) => p.gh[k] && (p.gh[k].lvl || 1) > 1).map(([k, t]) => t + ' Stufe ' + p.gh[k].lvl);
    if (s.length) rows.push(['Gehörbildung', s.join(' · '), '']); }
  if (p.done.c && n(p.done.c)) rows.push(['Eigene Melodien / Lieder', n(p.done.c) + ' geübt', '']);
  if (p.tt) { const k = Object.keys(p.tt).filter(x => x !== 'vorschau' && p.tt[x] && typeof p.tt[x] === 'object'); if (k.length) rows.push(['Texttrainer', k.length + (k.length === 1 ? ' Lied' : ' Lieder') + ' begonnen', '']); }
  return rows;
}
function profHTML(p) {
  if (!p || !p.done) return '<b style="display:block;margin-top:8px">Stand in den Modulen</b><div class="meta">Noch kein gespeicherter Stand (wird ab der nächsten Anmeldung mitgeschickt).</div>';
  const rows = profRows(p);
  return `<b style="display:block;margin-top:8px">Stand in den Modulen</b><div class="meta" style="margin:2px 0 4px">🔥 ${p.flames || 0} Flammen · ${p.solved || 0} Übungen insgesamt geschafft${p.crowns ? ' · 👑 ' + p.crowns : ''}</div>
    ${rows.length ? `<table style="width:100%;border-collapse:collapse;font-size:13px">${rows.map(r => `<tr style="border-top:1px solid #e5e9f0"><td style="padding:4px 6px 4px 0;font-weight:700;white-space:nowrap">${esc(r[0])}</td><td style="padding:4px 6px">${esc(r[1])}</td><td class="meta" style="padding:4px 0">${esc(r[2])}</td></tr>`).join('')}</table>` : '<div class="meta">Noch keine Übung geschafft.</div>'}`;
}
// Je Modul (Martin 10.12.): welche Module, wie lange aktiv geübt, wie erfolgreich
function modTableHTML(d) {
  const by = {}, wkT = Date.now() - 7 * 864e5, M = m => by[m] = by[m] || { w: 0, all: 0, ok7: 0, bad7: 0, ok: 0, bad: 0, last: '' };
  for (const [k, o] of Object.entries(d.days)) for (const [m, s] of Object.entries(o)) { if (!s) continue; const x = M(m); x.all += s; if (k > x.last) x.last = k; }
  for (const [m, s] of Object.entries(d.wk)) M(m).w += s;
  d.log.forEach(l => { const x = M(l[1]); l[3] ? x.ok++ : x.bad++; if (l[0] > wkT) l[3] ? x.ok7++ : x.bad7++; const k = ymd(new Date(l[0])); if (k > x.last) x.last = k; });
  const e = Object.entries(by).filter(([m, x]) => m !== 'home' && (x.all >= 30 || x.ok + x.bad)).sort((a, b) => b[1].w - a[1].w || b[1].all - a[1].all);
  if (!e.length) return '<b style="display:block;margin-top:8px">Module</b><div class="meta">Noch nichts geübt.</div>';
  const mn = s => s < 60 ? (s ? '< 1 Min' : '–') : Math.round(s / 60) + ' Min';
  const res = (ok, bad) => { const n = ok + bad; if (!n) return '<span class="meta">–</span>'; const q = Math.round(ok / n * 100), col = q >= 70 ? '#0e7a4f' : q >= 40 ? '#a15c00' : '#b42318';
    return `<span style="color:#0e7a4f">✓ ${ok}</span> <span style="color:#b42318">✗ ${bad}</span> <b style="color:${col}">${q} %</b>`; };
  const td = 'padding:4px 6px;white-space:nowrap';
  return `<b style="display:block;margin-top:8px">Module: aktive Zeit und Erfolg</b><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">
    <thead><tr style="text-align:left;border-bottom:1px solid #c7cfdb"><th style="${td};padding-left:0">Modul</th><th style="${td}">Zeit 7 Tage</th><th style="${td}">Zeit gesamt</th><th style="${td}">Ergebnisse 7 Tage</th><th style="${td}">Ergebnisse gesamt</th><th style="${td}">Zuletzt</th></tr></thead>
    <tbody>${e.map(([m, x]) => `<tr style="border-top:1px solid #e5e9f0"><td style="${td};padding-left:0;font-weight:700">${esc(modName(m))}</td><td style="${td}">${mn(x.w)}</td><td style="${td}">${mn(x.all)}</td><td style="${td}">${res(x.ok7, x.bad7)}</td><td style="${td}">${res(x.ok, x.bad)}</td><td style="${td}" class="meta">${dDE(x.last)}</td></tr>`).join('')}</tbody></table></div>
    <div class="meta" style="margin-top:2px">Gezählt wird nur aktive Zeit in den Modulen (Pause nach 3 Minuten ohne Eingabe). Erfolg = Anteil der geschafften Übungen.</div>`;
}

const FV = { data: {}, open: '', busy: false, sig: '', range: '7', sort: 'zeit', von: '', bis: '', last: null };
function sumRec(rec) {
  const days = {}, log = [], ses = [];
  for (const x of Object.values((rec && rec.dev) || {})) { for (const [d, o] of Object.entries(x.days || {})) for (const [m, s] of Object.entries(o)) { (days[d] = days[d] || {})[m] = (days[d][m] || 0) + s; } log.push(...(x.log || [])); ses.push(...(x.ses || [])); }
  log.sort((a, b) => a[0] - b[0]); ses.sort((a, b) => a[0] - b[0]);
  const now = new Date(); let w = 0, all = 0; const wk = {};
  for (let i = 0; i < 7; i++) { const d = new Date(now); d.setDate(d.getDate() - i); const k = ymd(d); w += daySecs(days, k); for (const [m, s] of Object.entries(days[k] || {})) wk[m] = (wk[m] || 0) + s; }
  for (const k of Object.keys(days)) all += daySecs(days, k);
  const last7 = log.filter(l => l[0] > Date.now() - 7 * 864e5), ok = last7.filter(l => l[3]).length;
  const lastDay = Object.keys(days).filter(k => daySecs(days, k) > 0).sort().pop() || '';
  return { days, log, ses, heute: daySecs(days, ymd()), w, all, wk, ok, bad: last7.length - ok, lastDay, p: (rec && rec.p) || null };
}
async function load(list) {
  if (FV.busy) return; FV.busy = true;
  try {
    const todo = list.filter(x => x.r !== 'l' && x.code && !x.pwSet), q = todo.slice();
    const worker = async () => { while (q.length) { const x = q.shift(); try { const rec = await fetchRec(await chan(x.id, x.code)); FV.data[x.id] = rec ? sumRec(rec) : { leer: 1 }; } catch (e) { FV.data[x.id] = { err: 1 }; } } };
    await Promise.all([1, 2, 3, 4, 5].map(worker));
  } finally { FV.busy = false; }
}
const dDE = k => { if (!k) return '–'; const [y, m, d] = k.split('-'); return k === ymd() ? 'heute' : d + '.' + m + '.'; };

/* ---------- Statistik für Lehrkräfte (Martin 15.12.: wer wann wie oft was übt, auch für die ganze Gruppe) ---------- */
const WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const wdi = x => (x.getDay() + 6) % 7;
const kDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const dLong = k => { const x = kDate(k); return WT[wdi(x)] + ' ' + String(x.getDate()).padStart(2, '0') + '.' + String(x.getMonth() + 1).padStart(2, '0') + '.' + (x.getFullYear() !== new Date().getFullYear() ? x.getFullYear() : ''); };
const hm = min => { const x = new Date(min * 60000); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };
const sesDay = s => ymd(new Date(s[0] * 60000));
const minTxt = s => s < 60 ? (s >= 20 ? '< 1 Min' : '–') : fmtMin(s);
const RANGES = [['1', 'Heute'], ['7', '7 Tage'], ['30', '30 Tage'], ['sj', 'Schuljahr'], ['all', 'Alles'], ['frei', 'Zeitraum wählen']];
const TZ = [[0, 8, 'vor 8 Uhr'], [8, 13, '8–13 Uhr'], [13, 17, '13–17 Uhr'], [17, 20, '17–20 Uhr'], [20, 24, 'ab 20 Uhr']];
function rangeOf() {
  const t = new Date(), to = ymd(t), back = n => { const d = new Date(); d.setDate(d.getDate() - n + 1); return ymd(d); };
  const r = FV.range;
  if (r === '1') return { from: to, to, label: 'heute' };
  if (r === '7' || r === '30') return { from: back(+r), to, label: 'letzte ' + r + ' Tage' };
  if (r === 'sj') { const y = t.getMonth() >= 8 ? t.getFullYear() : t.getFullYear() - 1; return { from: y + '-09-01', to, label: 'Schuljahr ' + y + '/' + String(y + 1).slice(2) }; }
  if (r === 'frei') { let a = FV.von || back(30), b = FV.bis || to; if (a > b) [a, b] = [b, a]; const f = k => k.split('-').reverse().join('.'); return { from: a, to: b, label: f(a) + ' bis ' + f(b) }; }
  return { from: '2000-01-01', to, label: 'seit Beginn der Aufzeichnung' };
}
// Zahlen eines Kindes im gewählten Zeitraum
function stat(d, R) {
  const inK = k => k >= R.from && k <= R.to;
  let secs = 0, tage = 0; const mods = {}, perDay = {};
  for (const [k, o] of Object.entries(d.days)) { if (!inK(k)) continue; let s = 0; for (const [m, v] of Object.entries(o)) { if (m === 'home' || !v) continue; mods[m] = (mods[m] || 0) + v; s += v; } if (s) perDay[k] = s; secs += s; if (s >= 60) tage++; }
  const ses = (d.ses || []).filter(x => inK(sesDay(x)) && (x[2] >= 30 || x[3] + x[4]));
  // Ergebnisse: aus der Liste der letzten Ergebnisse; was älter ist, aus den Sitzungen
  const lg0 = d.log.length ? d.log[0][0] : Infinity; let ok = 0, bad = 0;
  d.log.forEach(l => { if (inK(ymd(new Date(l[0])))) l[3] ? ok++ : bad++; });
  ses.forEach(x => { if (x[0] * 60000 < lg0) { ok += x[3]; bad += x[4]; } });
  return { secs, tage, mods, perDay, ses, ok, bad };
}
const quote = (ok, bad) => ok + bad ? Math.round(ok / (ok + bad) * 100) : -1;
const resTxt = (ok, bad) => { const q = quote(ok, bad); if (q < 0) return '<span class="meta">–</span>'; const col = q >= 70 ? '#0e7a4f' : q >= 40 ? '#a15c00' : '#b42318';
  return `<span style="color:#0e7a4f">✓ ${ok}</span> <span style="color:#b42318">✗ ${bad}</span> <b style="color:${col}">${q} %</b>`; };
const topOf = (mods, n) => Object.entries(mods).filter(([, s]) => s >= 30).sort((a, b) => b[1] - a[1]).slice(0, n);
function hbars(items, unit) {   // [[Text, Wert, Zusatz]]
  const mx = Math.max(1, ...items.map(x => x[1]));
  return items.map(([t, v, z]) => `<div style="display:flex;align-items:center;gap:6px;font-size:13px;margin:2px 0"><span style="width:118px;flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t)}</span><span style="flex:1;background:#eef2f7;border-radius:4px;height:14px;overflow:hidden"><span style="display:block;height:100%;width:${Math.round(v / mx * 100)}%;background:#2f6fd0"></span></span><span style="width:150px;flex:none" class="meta">${unit(v)}${z ? ' · ' + esc(z) : ''}</span></div>`).join('');
}
function tile(icon, val, txt) { return `<div style="flex:1 1 140px;border:1px solid #dbe3ee;border-radius:10px;padding:8px 10px;background:#f7f9fc"><div style="font-size:20px;font-weight:800">${icon} ${val}</div><div class="meta">${txt}</div></div>`; }
// Übersicht über die ganze Gruppe
function groupHTML(rows, R, total) {
  const ready = rows.filter(r => r.st), act = ready.filter(r => r.st.secs >= 60);
  if (!ready.length) return '';
  const sum = ready.reduce((a, r) => a + r.st.secs, 0), sitz = ready.reduce((a, r) => a + r.st.ses.length, 0);
  // Verlauf: Minuten der Gruppe je Tag (bei langen Zeiträumen je Woche)
  let from = R.from; if (from < '2001') from = ready.reduce((a, r) => Object.keys(r.st.perDay).reduce((b, k) => k < b ? k : b, a), R.to);
  const dayK = []; for (let x = kDate(from), e = kDate(R.to); x <= e && dayK.length < 800; x.setDate(x.getDate() + 1)) dayK.push(ymd(x));
  const weekly = dayK.length > 45, bins = [];
  dayK.forEach(k => { const x = kDate(k); if (!weekly || !bins.length || wdi(x) === 0) bins.push({ k, s: 0, kids: new Set() }); const b = bins[bins.length - 1]; ready.forEach((r, i) => { const s = r.st.perDay[k] || 0; if (s) { b.s += s; if (s >= 60) b.kids.add(i); } }); });
  const mx = Math.max(60, ...bins.map(b => b.s));
  const chart = bins.length > 1 ? `<b style="display:block;margin-top:10px">Übungszeit der Gruppe ${weekly ? 'je Woche' : 'je Tag'}</b><div style="display:flex;gap:2px;align-items:flex-end;height:80px;margin:4px 0 2px">${bins.map(b => `<div title="${weekly ? 'Woche ab ' : ''}${dLong(b.k)}: ${Math.round(b.s / 60)} Min, ${b.kids.size} ${b.kids.size === 1 ? 'Kind' : 'Kinder'}" style="flex:1;min-width:2px;background:${b.s ? '#2f6fd0' : '#e5e9f0'};height:${Math.max(3, Math.round(b.s / mx * 76))}px;border-radius:3px 3px 0 0"></div>`).join('')}</div><div class="meta" style="display:flex;justify-content:space-between"><span>${dLong(bins[0].k)}</span><span>${dLong(R.to)}</span></div>` : '';
  // Wann wird geübt? Wochentag (aus den Minuten je Tag) und Uhrzeit (aus den Sitzungen)
  const wd = [0, 0, 0, 0, 0, 0, 0], tz = TZ.map(() => 0); let tzN = 0;
  ready.forEach(r => { for (const [k, s] of Object.entries(r.st.perDay)) wd[wdi(kDate(k))] += s; r.st.ses.forEach(x => { const h = new Date(x[0] * 60000).getHours(); tz[TZ.findIndex(z => h >= z[0] && h < z[1])] += x[2]; tzN++; }); });
  const mods = {}, modKids = {}; ready.forEach(r => { for (const [m, s] of Object.entries(r.st.mods)) { mods[m] = (mods[m] || 0) + s; if (s >= 60) modKids[m] = (modKids[m] || 0) + 1; } });
  const mm = s => Math.round(s / 60) + ' Min';
  const never = rows.filter(r => (r.st && r.st.secs < 60) || (r.d && r.d.leer)).map(r => r.x.name).sort((a, b) => a.localeCompare(b, 'de'));
  return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0">${tile('👥', act.length + ' von ' + total, 'haben ' + esc(R.label) + ' geübt (mind. 1 Min)')}${tile('🕒', fmtMin(sum), 'aktive Übungszeit zusammen')}${tile('⌀', fmtMin(Math.round(sum / ready.length)), 'je Kind (alle ' + ready.length + ' gerechnet)')}${tile('🔁', sitz, 'Übungssitzungen' + (act.length ? ' · ⌀ ' + (Math.round(ready.reduce((a, r) => a + r.st.tage, 0) / act.length * 10) / 10) + ' Übungstage je übendem Kind' : ''))}</div>
    ${chart}
    <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:10px"><div style="flex:1 1 300px"><b>Beliebteste Module</b>${hbars(topOf(mods, 8).map(([m, s]) => [modName(m), s, (modKids[m] || 0) + ' Kinder']), mm) || '<div class="meta">–</div>'}</div>
    <div style="flex:1 1 300px"><b>An welchen Tagen?</b>${hbars(WT.map((t, i) => [t, wd[i]]), mm)}<b style="display:block;margin-top:8px">Um welche Uhrzeit?</b>${tzN ? hbars(TZ.map((z, i) => [z[2], tz[i]]), mm) : '<div class="meta">Uhrzeiten werden seit dem 15.12.2026 erfasst – sobald geübt wird, erscheinen sie hier.</div>'}</div></div>
    ${never.length ? `<details style="margin-top:10px"><summary><b>${never.length} ${never.length === 1 ? 'Kind hat' : 'Kinder haben'} ${esc(R.label)} nicht geübt</b></summary><div class="meta" style="margin-top:4px">${never.map(esc).join(', ')}</div></details>` : ''}`;
}
function teacherHTML(list, titel) {
  const kids = list.filter(x => x.r !== 'l');
  const sig = kids.map(x => x.id).join(',');
  if (sig !== FV.sig) { FV.sig = sig; setTimeout(() => load(kids).then(() => { if (window.LK && window.LK.rerender && MT.view() === 'lkt') window.LK.rerender(); }), 0); }
  const R = rangeOf();
  const rows = kids.map(x => { const d = FV.data[x.id]; return { x, d, st: d && d.days ? stat(d, R) : null }; });
  const nm = (a, b) => a.x.name.localeCompare(b.x.name, 'de');
  const K = { zeit: r => r.st.secs, tage: r => r.st.tage, sitz: r => r.st.ses.length, erfolg: r => quote(r.st.ok, r.st.bad), zuletzt: r => r.d.lastDay || '' };
  const by = K[FV.sort];
  rows.sort((a, b) => (!!b.st - !!a.st) || (a.st && by ? (by(a) < by(b) ? 1 : by(a) > by(b) ? -1 : nm(a, b)) : nm(a, b)));
  FV.last = { rows, R, titel };
  const loading = kids.some(x => x.code && !x.pwSet && !FV.data[x.id]);
  const row = (r, i) => { const { x, d, st } = r;
    const cells = !x.code || x.pwSet ? '<td colspan="7" class="meta">eigenes Passwort – Fortschritt nicht sichtbar (gib ein neues Passwort)</td>'
      : !d ? '<td colspan="7" class="meta">lädt …</td>' : d.err ? '<td colspan="7" class="meta">nicht erreichbar</td>' : d.leer ? '<td colspan="7" class="meta">noch nicht geübt (oder noch nicht angemeldet)</td>'
      : `<td>${minTxt(st.secs)}</td><td>${st.tage}</td><td>${st.ses.length}</td><td class="meta">${esc(topOf(st.mods, 3).map(([m]) => modName(m)).join(', ') || '–')}</td><td>${resTxt(st.ok, st.bad)}</td><td>${dDE(d.lastDay)}</td>`;
    return `<tr data-fpopen="${esc(x.id)}" style="cursor:pointer;border-top:1px solid #e5e9f0${FV.open === x.id ? ';background:#eef4fc' : ''}"><td class="meta" style="padding:6px 4px">${st && FV.sort !== 'name' ? i + 1 + '.' : ''}</td><td style="padding:6px 4px"><b>${esc(x.name)}</b><div class="meta" style="font-family:ui-monospace,Menlo,monospace">${esc(x.user)}</div></td>${cells}</tr>${FV.open === x.id && st ? `<tr><td colspan="8">${detailHTML(d, st, R, x)}</td></tr>` : ''}`; };
  const th = (k, t) => `<th style="padding:6px 4px;white-space:nowrap"><button type="button" class="btn small${FV.sort === k ? ' primary' : ' ghost'}" style="padding:2px 8px" data-fpsort="${k}">${t}${FV.sort === k && k !== 'name' ? ' ▼' : ''}</button></th>`;
  return `<div class="panel" style="border-color:#0f5e9c"><h2>📈 Statistik – ${esc(titel)}</h2>
    <p class="lead" style="margin:0 0 8px">Wer hat wann, wie oft, wie lange und was geübt? Gezählt wird nur aktive Zeit in den Modulen (nach 3 Minuten ohne Eingabe macht die Uhr Pause). Tippe auf einen Namen für Kalender und alle Übungssitzungen.</p>
    <div class="row" style="margin:0 0 6px;gap:6px;flex-wrap:wrap">${RANGES.map(([k, t]) => `<button type="button" class="btn small${FV.range === k ? ' primary' : ' ghost'}" data-fprange="${k}">${t}</button>`).join('')}</div>
    ${FV.range === 'frei' ? `<div class="row" style="margin:0 0 6px;gap:8px;align-items:center;flex-wrap:wrap"><label class="meta">von <input type="date" data-fpvon value="${esc(R.from)}"></label><label class="meta">bis <input type="date" data-fpbis value="${esc(R.to)}"></label></div>` : ''}
    <div class="row" style="margin:0 0 8px;gap:6px;flex-wrap:wrap"><button class="btn small" type="button" data-fpreload>🔄 Neu laden</button><button class="btn small" type="button" data-fpcsv>💾 Statistik als Datei (Excel)</button><button class="btn small" type="button" data-fpcsv2>💾 Alle Übungssitzungen als Datei</button><button class="btn small ghost" type="button" data-fpback>Zurück zur Liste</button></div>
    <p class="meta" style="margin:0 0 4px">Zeitraum: <b>${esc(R.label)}</b>${loading ? ' · lädt …' : ''}</p>
    ${groupHTML(rows, R, kids.length)}
    ${lnGroupHTML(rows)}
    <b style="display:block;margin-top:12px">Rangliste – sortieren nach:</b>
    <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="text-align:left;border-bottom:1px solid #c7cfdb"><th></th>${th('name', 'Name')}${th('zeit', 'Zeit')}${th('tage', 'Übungstage')}${th('sitz', 'Sitzungen')}<th style="padding:6px 4px">Module</th>${th('erfolg', 'Erfolg')}${th('zuletzt', 'Zuletzt')}</tr></thead>
    <tbody>${rows.map(row).join('') || '<tr><td colspan="8" class="meta">Keine Schüler in dieser Auswahl.</td></tr>'}</tbody></table></div>
    <p class="meta" style="margin:8px 0 0">Übungstag = an dem Tag mindestens 1 Minute geübt. Sitzung = zusammenhängendes Üben in einem Modul (neue Sitzung nach Modulwechsel oder 3 Minuten Pause). Erfolg = Anteil der geschafften Übungen. Uhrzeiten der Sitzungen gibt es ab dem 15.12.2026.</p>
    <p class="meta" style="margin:6px 0 0">🔒 Der Fortschritt liegt verschlüsselt auf dem Webspace der Schule. Lesen können ihn nur das Kind selbst und Lehrkräfte, die sein Passwort kennen. Nach „Neues Passwort“ beginnt die Aufzeichnung neu.</p></div>`;
}
// Kalender: die letzten 21 Wochen, ein Kästchen je Tag (je dunkler, desto länger geübt)
function heatHTML(d) {
  const W = 21, t = new Date(), today = ymd(t), st = new Date(t); st.setDate(t.getDate() - wdi(t) - (W - 1) * 7);
  const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const col = s => s < 60 ? '#e5e9f0' : s < 600 ? '#bcd3f5' : s < 1200 ? '#7aa7ea' : s < 2400 ? '#2f6fd0' : '#123f86';
  let h = `<div style="display:grid;grid-template-rows:14px repeat(7,13px);gap:3px;font-size:10px" class="meta"><div></div>${WT.map((w, i) => `<div style="line-height:13px">${i % 2 ? '' : w}</div>`).join('')}</div>`;
  for (let w = 0; w < W; w++) {
    let c = '', lab = '';
    for (let i = 0; i < 7; i++) { const x = new Date(st); x.setDate(st.getDate() + w * 7 + i); const k = ymd(x);
      if (x.getDate() === 1 || (w === 0 && i === 0)) lab = MON[x.getMonth()];
      const s = k > today ? -1 : daySecs(d.days, k);
      c += `<div title="${dLong(k)}: ${s > 0 ? Math.round(s / 60) + ' Min' : 'nicht geübt'}" style="width:13px;height:13px;border-radius:3px;background:${s < 0 ? 'transparent' : col(s)}${k === today ? ';outline:2px solid #e9a514' : ''}"></div>`; }
    h += `<div style="display:grid;grid-template-rows:14px repeat(7,13px);gap:3px"><div class="meta" style="font-size:10px;white-space:nowrap;width:13px;overflow:visible">${lab}</div>${c}</div>`;
  }
  return `<b style="display:block">Kalender (letzte ${W} Wochen)</b><div style="overflow-x:auto"><div style="display:flex;gap:3px;margin:4px 0">${h}</div></div>
    <div class="meta" style="display:flex;gap:4px;align-items:center;font-size:11px">weniger ${[0, 300, 900, 1800, 3000].map(s => `<span style="display:inline-block;width:11px;height:11px;border-radius:2px;background:${col(s)}"></span>`).join('')} mehr · hell: unter 10 Min, dunkel: über 40 Min am Tag</div>`;
}
/* ---------- Leistungsnachweise (Martin 15.12.): Noten je Kind, Übersicht der Gruppe, Ausdruck ---------- */
const TH = () => window.THEO && window.THEO.lnSummary ? window.THEO : null;
const lnCol = n => n <= 2 ? '#0e7a4f' : n <= 4 ? '#a15c00' : '#b42318';
const lnD = t => t ? new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
function lnKidHTML(d, x) {
  const T = TH(); if (!T || !d.p) return ''; const L = T.lnSummary(d.p); if (!L.length) return '';
  return `<div style="margin-top:10px"><b>📝 Leistungsnachweise</b>${L.map(o => `<div style="border:1px solid #dbe3ee;border-radius:10px;padding:6px 10px;margin:6px 0;background:#fff">
    <div><b>${esc(o.modus)}: ${esc(o.name)}</b>${o.best ? ` · zählt: <b style="color:${lnCol(o.best.n)}">Note ${o.best.n}</b> (${o.best.pt}/${T.LN_MAX} P.)` : ''}${o.cur ? ' · <i>schreibt gerade</i>' : ''}</div>
    ${o.a.map(a => `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px;font-size:14px"><span>${a.v === 'B' ? '2. Versuch' : '1. Versuch'}${a.w && T.lnFmt ? ' (Stunde ' + esc(T.lnFmt(a.w[0], a.w[1])) + ')' : ''} am ${lnD(a.e)}, ${new Date(a.e).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr: <b style="color:${lnCol(a.n)}">Note ${a.n}</b> (${a.pt}/${T.LN_MAX} P.)</span>
      <button type="button" class="btn small ghost" data-lnp="${esc(x.id)}|${esc(o.key)}|${a.v}|0">🖨 Ausdruck</button><button type="button" class="btn small ghost" data-lnp="${esc(x.id)}|${esc(o.key)}|${a.v}|1">🖨 mit Lösungen</button></div>${a.v === 'A' && a.n >= 4 && !o.a.some(z => z.v === 'B') ? ln2Box(x, o, a) : ''}
      <details style="font-size:13px"><summary>Antworten ansehen</summary>${(a.r || []).map((r, i) => `<div style="padding:2px 0;border-top:1px solid #eef1f5"><b>${i + 1}.</b> ${esc(r[0])}<br><span style="color:${r[3] >= r[4] ? '#0e7a4f' : r[3] ? '#a15c00' : '#b42318'}">Antwort: ${esc(r[1])} · ${r[3]}/${r[4]} P.</span>${r[3] < r[4] ? `<br><span class="meta">Lösung: ${esc(r[2])}</span>` : ''}</div>`).join('')}</details>`).join('')}</div>`).join('')}</div>`;
}
// Zweite Chance (Martin 15.12.): Die Lehrkraft schaltet sie je Kind mit Zeitraum frei
function ln2Box(x, o, a) {
  const K = window.KONTO, z = K && K.ln2Of ? K.ln2Of(x.id, o.key) : null, T = TH(), day = 864e5, d0 = new Date(a.e); d0.setHours(0, 0, 0, 0);
  const iso = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const de = k => k.split('-').reverse().join('.');
  if (z) return `<div style="margin:6px 0;padding:6px 8px;border-radius:8px;background:#eef6ff;font-size:14px">🔁 Zweite Chance freigeschaltet: <b>${de(z.von)} bis ${de(z.bis)}</b> <button type="button" class="btn small ghost" data-ln2del="${esc(x.id)}|${esc(o.key)}">Zurücknehmen</button></div>`;
  const auto = T && T.LN_AUTO2, a0 = d0.getTime() + 14 * day;
  return `<div style="margin:6px 0;padding:6px 8px;border-radius:8px;background:#fff7e6;font-size:14px">🔁 <b>Zweite Chance</b> ${auto ? `kommt automatisch vom ${de(iso(a0))} bis ${de(iso(a0 + 2 * day))}. Du kannst sie auch selbst freischalten:` : 'freischalten:'}
    <span style="display:inline-flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:4px"><label class="meta">von <input type="date" data-ln2von value="${iso(Math.max(Date.now(), a0 - 14 * day + day))}"></label><label class="meta">bis <input type="date" data-ln2bis value="${iso(Math.max(Date.now(), a0 - 14 * day + day) + 2 * day)}"></label><button type="button" class="btn small primary" data-ln2="${esc(x.id)}|${esc(o.key)}">Freischalten</button></span></div>`;
}
function lnGroupHTML(rows) {
  const T = TH(); if (!T) return ''; const cols = {}, data = rows.map(r => { const L = r.d && r.d.p ? T.lnSummary(r.d.p) : []; L.forEach(o => { cols[o.key] = cols[o.key] || o.modus + ': ' + o.name; }); return { r, L }; });
  const ks = Object.keys(cols); if (!ks.length) return '';
  FV.lnLast = { data, ks, cols };
  const avg = k => { const ns = data.map(x => (x.L.find(o => o.key === k) || {}).best).filter(Boolean).map(b => b.n); return ns.length ? (ns.reduce((a, b) => a + b, 0) / ns.length).toFixed(2).replace('.', ',') : '–'; };
  return `<details style="margin-top:12px" open><summary><b>📝 Leistungsnachweise – Notenliste</b></summary><div style="overflow-x:auto"><table style="border-collapse:collapse;font-size:14px;margin-top:6px"><thead><tr style="text-align:left;border-bottom:1px solid #c7cfdb"><th style="padding:4px 6px">Name</th>${ks.map(k => `<th style="padding:4px 6px;max-width:180px">${esc(cols[k])}</th>`).join('')}</tr></thead>
    <tbody>${data.map(({ r, L }) => `<tr style="border-top:1px solid #e5e9f0"><td style="padding:4px 6px"><b>${esc(r.x.name)}</b></td>${ks.map(k => { const o = L.find(z => z.key === k); if (!o) return '<td class="meta" style="padding:4px 6px">–</td>'; const b = o.best;
      return `<td style="padding:4px 6px">${b ? `<b style="color:${lnCol(b.n)}">${b.n}</b> <span class="meta">(${b.pt} P.${o.a.length > 1 ? ', 2 Versuche' : ''})</span>` : ''}${o.cur ? ' <i class="meta">schreibt</i>' : ''}</td>`; }).join('')}</tr>`).join('')}
    <tr style="border-top:2px solid #c7cfdb"><td style="padding:4px 6px" class="meta">Durchschnitt</td>${ks.map(k => `<td style="padding:4px 6px">${avg(k)}</td>`).join('')}</tr></tbody></table></div>
    <div class="row" style="margin-top:6px"><button class="btn small" type="button" data-lncsv>💾 Notenliste als Datei (Excel)</button></div>
    <p class="meta" style="margin:4px 0 0">Es zählt jeweils die bessere Note. Tippe auf einen Namen in der Rangliste für Antworten und Ausdruck (mit Schulkopf, Name, Klasse, Datum – auch mit Lösungen). Wer nicht in der Liste steht, hat noch nicht geschrieben.</p></details>`;
}
function lnCsv() {
  const L = FV.lnLast, T = TH(); if (!L || !T) return;
  const head = ['Name', 'Kennung'].concat(L.ks.flatMap(k => [L.cols[k] + ' Note', 'Punkte', '1. Versuch', '2. Versuch']));
  const lines = L.data.map(({ r, L: ls }) => [r.x.name, r.x.user].concat(L.ks.flatMap(k => { const o = ls.find(z => z.key === k); if (!o || !o.best) return ['', '', '', ''];
    const v = w => { const a = o.a.find(z => z.v === w); return a ? 'Note ' + a.n + ' (' + a.pt + ' P., ' + lnD(a.e) + ')' : ''; }; return [o.best.n, o.best.pt, v('A'), v('B')]; })));
  saveFile([head, ...lines].map(l => l.map(csvQ).join(';')).join('\n'), ('Notenliste ' + (FV.last ? FV.last.titel : '')).replace(/[^\wäöüÄÖÜß -]+/g, '').trim().replace(/\s+/g, '-') + '.csv');
}
function detailHTML(d, st, R, x) {
  const res = d.log.slice(-40).reverse();
  const fmtT = t => { const x = new Date(t); return x.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + x.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); };
  const n = st.ses.length, avg = n ? Math.round(st.ses.reduce((a, x) => a + x[2], 0) / n) : 0;
  const tz = TZ.map(() => 0); st.ses.forEach(x => { const h = new Date(x[0] * 60000).getHours(); tz[TZ.findIndex(z => h >= z[0] && h < z[1])] += x[2]; });
  const tzMax = n ? TZ[tz.indexOf(Math.max(...tz))][2] : '';
  // Übungssitzungen nach Tagen (neueste zuerst); Tage ohne Sitzungs-Daten (vor dem 15.12.) mit Minuten je Modul
  const dayKs = [...new Set([...Object.keys(st.perDay), ...st.ses.map(sesDay)])].sort().reverse();
  const MAXD = 30;
  const days = dayKs.slice(0, MAXD).map(k => { const ss = st.ses.filter(x => sesDay(x) === k);
    const body = ss.length ? ss.map(x => `<div style="display:flex;gap:8px;flex-wrap:wrap;padding:1px 0 1px 10px"><span style="font-family:ui-monospace,Menlo,monospace">${hm(x[0])}–${hm(Math.max(x[5], x[0] + Math.ceil(x[2] / 60)))}</span><b>${esc(modName(x[1]))}</b><span>${minTxt(x[2])}</span>${x[3] + x[4] ? `<span>${resTxt(x[3], x[4])}</span>` : ''}</div>`).join('')
      : `<div class="meta" style="padding:1px 0 1px 10px">${esc(Object.entries(d.days[k] || {}).filter(([m, s]) => m !== 'home' && s >= 30).sort((a, b) => b[1] - a[1]).map(([m, s]) => modName(m) + ' ' + minTxt(s)).join(' · ') || '–')} <i>(Uhrzeit noch nicht erfasst)</i></div>`;
    return `<div style="margin:4px 0"><b>${dLong(k)}</b> <span class="meta">· ${minTxt(st.perDay[k] || 0)}</span>${body}</div>`; }).join('');
  return `<div style="padding:8px 0 12px">
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px">${tile('🕒', minTxt(st.secs), 'geübt (' + esc(R.label) + ')')}${tile('📅', st.tage, 'Übungstage')}${tile('🔁', n, 'Sitzungen' + (n ? ', ⌀ ' + minTxt(avg) : ''))}${tile('⏰', tzMax || '–', 'meistens geübt')}</div>
    ${heatHTML(d)}
    <b style="display:block;margin-top:10px">Wann und was geübt (${esc(R.label)})</b>${days || '<div class="meta">In diesem Zeitraum nicht geübt.</div>'}${dayKs.length > MAXD ? `<div class="meta">… und ${dayKs.length - MAXD} weitere Tage (alle in „Alle Übungssitzungen als Datei“).</div>` : ''}
    ${x ? lnKidHTML(d, x) : ''}${modTableHTML(d)}${profHTML(d.p)}
    <details style="margin-top:8px"><summary><b>Letzte Ergebnisse</b></summary>${res.length ? `<div style="font-size:13px">${res.map(l => `<div>${l[3] ? '<span style="color:#0e7a4f">✓ geschafft</span>' : '<span style="color:#b42318">✗ nicht geschafft</span>'} · ${esc(modName(l[1]))}${l[2] ? ' – ' + esc(l[2]) : ''} <span class="meta">(${fmtT(l[0])})</span></div>`).join('')}</div>` : '<div class="meta">Noch keine Ergebnisse.</div>'}</details></div>`;
}
/* ---------- Als Datei (CSV für Excel/Numbers) ---------- */
async function saveFile(text, name) {
  const blob = new Blob(['﻿' + text], { type: 'text/csv' });
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  try { const f = new File([blob], name, { type: 'text/csv' }); if (ios && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
  MT.toast('Gespeichert: ' + name);
}
const csvQ = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
const fileName = (t, R) => ('Statistik ' + t + ' ' + R.from + ' bis ' + R.to).replace(/[^\wäöüÄÖÜß -]+/g, '').trim().replace(/\s+/g, '-') + '.csv';
function csvStat() {
  const L = FV.last; if (!L) return;
  const deD = k => k ? k.split('-').reverse().join('.') : '';
  const head = ['Name', 'Kennung', 'Zeitraum', 'Minuten', 'Übungstage', 'Sitzungen', 'geschafft', 'nicht geschafft', 'Erfolg %', 'zuletzt geübt', 'Module (Minuten)'];
  const lines = L.rows.map(r => { const st = r.st; if (!st) return [r.x.name, r.x.user, L.R.label, '', '', '', '', '', '', '', r.d && r.d.leer ? 'noch nicht geübt' : 'nicht lesbar'];
    const q = quote(st.ok, st.bad); return [r.x.name, r.x.user, L.R.label, Math.round(st.secs / 60), st.tage, st.ses.length, st.ok, st.bad, q < 0 ? '' : q, deD(r.d.lastDay), topOf(st.mods, 20).map(([m, s]) => modName(m) + ' ' + Math.round(s / 60)).join(', ')]; });
  saveFile([head, ...lines].map(l => l.map(csvQ).join(';')).join('\n'), fileName(L.titel, L.R));
}
function csvSes() {
  const L = FV.last; if (!L) return;
  const head = ['Name', 'Kennung', 'Datum', 'Wochentag', 'Beginn', 'Ende', 'Modul', 'Minuten', 'geschafft', 'nicht geschafft'], lines = [];
  L.rows.forEach(r => { if (!r.st) return; r.st.ses.forEach(x => { const k = sesDay(x); lines.push([x[0], [r.x.name, r.x.user, k.split('-').reverse().join('.'), WT[wdi(kDate(k))], hm(x[0]), hm(Math.max(x[5], x[0] + Math.ceil(x[2] / 60))), modName(x[1]), String(Math.round(x[2] / 6) / 10).replace('.', ','), x[3], x[4]]]); }); });
  lines.sort((a, b) => a[0] - b[0]);
  if (!lines.length) { MT.toast('In diesem Zeitraum gibt es noch keine Übungssitzungen mit Uhrzeit (erfasst ab 15.12.2026).'); return; }
  saveFile([head, ...lines.map(l => l[1])].map(l => l.map(csvQ).join(';')).join('\n'), fileName('Sitzungen ' + L.titel, L.R));
}
function bindTeacher(root, rerender, back) {
  root.querySelectorAll('[data-fpopen]').forEach(r => r.onclick = () => { FV.open = FV.open === r.dataset.fpopen ? '' : r.dataset.fpopen; rerender(); });
  root.querySelectorAll('[data-fprange]').forEach(b => b.onclick = () => { FV.range = b.dataset.fprange; rerender(); });
  root.querySelectorAll('[data-fpsort]').forEach(b => b.onclick = e => { e.stopPropagation(); FV.sort = b.dataset.fpsort; rerender(); });
  const dv = root.querySelector('[data-fpvon]'), db = root.querySelector('[data-fpbis]');
  if (dv) dv.onchange = () => { if (dv.value) { FV.von = dv.value; rerender(); } };
  if (db) db.onchange = () => { if (db.value) { FV.bis = db.value; rerender(); } };
  const c1 = root.querySelector('[data-fpcsv]'); if (c1) c1.onclick = () => csvStat();
  const c2 = root.querySelector('[data-fpcsv2]'); if (c2) c2.onclick = () => csvSes();
  const rl = root.querySelector('[data-fpreload]'); if (rl) rl.onclick = () => { FV.data = {}; FV.sig = ''; rerender(); };
  const lc = root.querySelector('[data-lncsv]'); if (lc) lc.onclick = () => lnCsv();
  root.querySelectorAll('[data-ln2]').forEach(b => b.onclick = async e => { e.stopPropagation(); const [id, key] = b.dataset.ln2.split('|'), box = b.closest('div'), von = box.querySelector('[data-ln2von]').value, bis = box.querySelector('[data-ln2bis]').value;
    if (!von || !bis || bis < von) { MT.toast('Bitte einen gültigen Zeitraum wählen.'); return; } b.disabled = true;
    try { await window.KONTO.setLn2(id, key, { von, bis }); MT.toast('🔁 Zweite Chance freigeschaltet – das Kind sieht sie beim nächsten Öffnen der App.'); } catch (er) { MT.toast(er.message || 'Speichern hat nicht geklappt.'); } rerender(); });
  root.querySelectorAll('[data-ln2del]').forEach(b => b.onclick = async e => { e.stopPropagation(); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich?'; return; } const [id, key] = b.dataset.ln2del.split('|'); b.disabled = true;
    try { await window.KONTO.setLn2(id, key, null); MT.toast('Zweite Chance zurückgenommen.'); } catch (er) { MT.toast(er.message || 'Hat nicht geklappt.'); } rerender(); });
  root.querySelectorAll('[data-ln2von],[data-ln2bis]').forEach(i => i.onclick = e => e.stopPropagation());
  root.querySelectorAll('[data-lnp]').forEach(b => b.onclick = e => { e.stopPropagation(); const [id, key, v, sol] = b.dataset.lnp.split('|'), d = FV.data[id], T = TH(); if (!d || !d.p || !T) return;
    const a = ((d.p.ln || {})[key] || { a: [] }).a.find(z => z.v === v), r = (FV.last ? FV.last.rows : []).find(z => z.x.id === id); if (!a) return; const x = r ? r.x : {};
    T.lnPrint({ key, ar: a.ar, s: a.s, v: a.v, f: a.f, ans: a.ans, pt: a.pt, n: a.n, e: a.e, w: a.w, name: x.name || '', klasse: (x.kl || []).join(', '), loes: sol === '1' }); });
  const bk = root.querySelector('[data-fpback]'); if (bk) bk.onclick = () => { FV.open = ''; back(); };
}

window.FORT = { _fv: FV, auto, syncNow, status, _add(sec, v) { const f = F(), d = ymd(); (f.days[d] = f.days[d] || {})[v || 'mel'] = (f.days[d][v || 'mel'] || 0) + sec; dirty = true; save(); clock(); }, log, todaySecs, teacherHTML, bindTeacher, push, pull, openKid(id) { FV.open = id; }, show(v) { clock(); if (v === 'home') push(false); } };
setTimeout(clock, 500);
})();
