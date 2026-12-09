/* Musiktrainer: Übungszeit und Fortschritt (Martin 8.12.)
   - Schüler: kleine Uhr unten rechts mit den heute geübten Minuten („🕒 12 Min“). Gezählt wird nur, solange die App offen ist
     und benutzt wird (nach 3 Minuten ohne Tippen macht die Uhr Pause).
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
const TICK = 15, IDLE = 180, KEEP_DAYS = 120, KEEP_LOG = 150;
// Ansichten, die nicht als Üben zählen (Start, Bereichswahl, Lehrerverwaltung)
const NOCOUNT = new Set(['start', 'area', 'lkt', 'lehrkraft', 'np', 'ttx', 'bandlk']);
const NAMES = { home: 'Menü', mel: 'Melodie', har: 'Harmonie', mem: 'Auswendig', rhy: 'Rhythmus', not: 'Noten', lieder: 'Unsere Lieder', cust: 'Eigene Melodien', bl: 'Bläser-Übungen', inst: 'Instrument', gehoer: 'Gehörbildung', theo: 'Theorie', mg: 'Musikgeschichte', kt: 'Klaviertrainer', dr: 'Schlagzeugtrainer', drk: 'Mein Schlagzeug', beat: 'Beat-Generator', klav: 'Mein Klavier', komp: 'Melodie komponieren', band: 'Band', bigband: 'Bigband', chords: 'Leadsheets', tt: 'Texttrainer', win: 'Erfolge', prof: 'Profil' };
const modName = m => NAMES[m] || m;

/* ---------- lokaler Speicher (im Geräte-Speicher der App; Leihgerät: nur für diese Sitzung) ---------- */
function F() {
  const d = MT.db(); if (!d.fort || typeof d.fort !== 'object') d.fort = {};
  const f = d.fort; if (!f.dev) f.dev = hex(crypto.getRandomValues(new Uint8Array(4))); if (!f.days) f.days = {}; if (!Array.isArray(f.log)) f.log = [];
  return f;
}
const save = () => { try { MT.save(); } catch (e) {} };
function prune(f) {
  const ks = Object.keys(f.days).sort(); while (ks.length > KEEP_DAYS) delete f.days[ks.shift()];
  if (f.log.length > KEEP_LOG) f.log = f.log.slice(-KEEP_LOG);
}
const daySecs = (days, k) => { const o = days[k] || {}; return Object.values(o).reduce((a, b) => a + b, 0); };
const todaySecs = () => daySecs(F().days, ymd());
const fmtMin = s => { const m = Math.floor(s / 60); return m < 60 ? m + ' Min' : Math.floor(m / 60) + ' Std ' + (m % 60) + ' Min'; };

/* ---------- Zeit messen ---------- */
let lastAct = Date.now(), dirty = false;
['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(ev => window.addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
function counting() {
  if (document.visibilityState !== 'visible') return false;
  if (!MT.P || (!MT.P() && !(window.KONTO && window.KONTO.me && window.KONTO.me()))) return false;
  const me = window.KONTO && window.KONTO.me && window.KONTO.me(); if (me && me.rolle !== 's') return false;   // Lehrkräfte zählen nicht
  const v = MT.view && MT.view(); if (!v || NOCOUNT.has(v)) return false;
  return Date.now() - lastAct < IDLE * 1000;
}
setInterval(() => {
  if (!counting()) { clock(); return; }
  const f = F(), d = ymd(), v = MT.view(); (f.days[d] = f.days[d] || {})[v] = (f.days[d][v] || 0) + TICK; dirty = true; save(); clock();
}, TICK * 1000);

/* ---------- Ergebnisse (von den Modulen gemeldet) ---------- */
// MT.fortLog('mel', 'Melodie 12', true)
function log(mod, titel, ok) {
  try { const f = F(); f.log.push([Date.now(), String(mod || ''), String(titel || '').slice(0, 60), ok ? 1 : 0]); prune(f); dirty = true; save(); } catch (e) {}
}
MT.fortLog = log;

/* ---------- Uhr für Schüler ---------- */
function clock() {
  let el = $('#fortUhr');
  const v = MT.view && MT.view(), me = window.KONTO && window.KONTO.me && window.KONTO.me();
  const on = !!(MT.P && (MT.P() || (me && me.rolle === 's'))) && !(me && me.rolle !== 's') && v && !NOCOUNT.has(v);
  if (!on) { if (el) el.hidden = true; return; }
  if (!el) {
    el = document.createElement('button'); el.id = 'fortUhr'; el.type = 'button'; el.setAttribute('aria-label', 'Heute geübt');
    el.style.cssText = 'position:fixed;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:60;border:1px solid #c7cfdb;background:rgba(255,255,255,.95);color:#1d2433;border-radius:999px;padding:5px 11px;font:600 14px/1.2 system-ui,-apple-system,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.12);cursor:pointer';
    el.onclick = () => { const f = F(), now = new Date(); let w = 0; for (let i = 0; i < 7; i++) { const d = new Date(now); d.setDate(d.getDate() - i); w += daySecs(f.days, ymd(d)); }
      MT.toast('🕒 Heute hast du schon ' + fmtMin(todaySecs()) + ' geübt. In den letzten 7 Tagen: ' + fmtMin(w) + '.'); };
    document.body.appendChild(el);
  }
  el.hidden = false; el.textContent = '🕒 ' + Math.floor(todaySecs() / 60) + ' Min'; el.style.opacity = counting() ? '1' : '.6';
}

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
async function pull() {
  if (!SYNC) return null;
  const k = await getKey(); if (!k) return null;
  let rec = null; try { rec = await fetchRec(await chan(k.id, k.code)); } catch (e) { console.warn(e); }
  if (MT.acctBind) MT.acctBind(k.id, rec && rec.p, vorname());
  return rec;
}
let pushing = false, lastPush = 0, merged = '';
async function push(force) {
  if (!SYNC || pushing) return;
  const k = await getKey(); if (!k) return;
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
  if (live && f.owner !== k.id) { if (f.owner) { f.days = {}; f.log = []; f.dev = hex(crypto.getRandomValues(new Uint8Array(4))); } f.owner = k.id; save(); clock(); }
  let rec = null; try { rec = await fetchRec(ch); } catch (e) { console.warn(e); return false; }   // Webspace nicht erreichbar: lieber nichts überschreiben
  rec = rec && rec.dev ? rec : { v: 1, dev: {} };
  // Profil: Stand vom Webspace (anderes Gerät) einarbeiten, dann zurückschreiben
  if (live) { if (rec.p && MT.acctBind && myProf(k)) MT.acctBind(k.id, rec.p, vorname()); const P = myProf(k); if (P) rec.p = profOut(P); }
  else if (snap) rec.p = rec.p && MT.mergeProfiles ? profOut(MT.mergeProfiles(snap, rec.p)) : profOut(snap);
  // Leihgerät: frühere Sitzungen dieses Geräts liegen nur auf dem Webspace – nichts überschreiben, eigene Sitzung als eigenes „Gerät“
  rec.dev[f.dev] = { t: Date.now(), days: f.days, log: f.log.slice(-KEEP_LOG), s: school() ? 1 : 0 };
  const ids = Object.keys(rec.dev).sort((a, b) => (rec.dev[b].t || 0) - (rec.dev[a].t || 0));
  // höchstens 12 Geräte/Sitzungen; ältere zusammenfassen statt wegwerfen
  if (ids.length > 12) { const keep = ids.slice(0, 11), old = ids.slice(11), sum = { t: 0, days: {}, log: [] };
    for (const i of old) { const x = rec.dev[i]; sum.t = Math.max(sum.t, x.t || 0); for (const [d, o] of Object.entries(x.days || {})) for (const [m, s] of Object.entries(o)) { (sum.days[d] = sum.days[d] || {})[m] = (sum.days[d][m] || 0) + s; } sum.log = sum.log.concat(x.log || []); delete rec.dev[i]; }
    sum.log = sum.log.sort((a, b) => a[0] - b[0]).slice(-KEEP_LOG); rec.dev['alt'] = rec.dev['alt'] && keep.includes('alt') ? rec.dev['alt'] : sum; }
  rec.pt = Date.now();
  const body = JSON.stringify({ code: ch.name, key: ch.key, paket: { stuecke: [], v: 1, f: await encRec(ch, rec) } });
  const r = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, keepalive: body.length < 60000 });
  if (r.ok && live) { dirty = false; lastPush = Date.now(); merged = k.id; const P = myProf(k); profSig = P ? JSON.stringify(P) : ''; }
  return r.ok;
}
setInterval(() => push(false), 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(true); });
setTimeout(() => push(false), 5000);
// Beim Öffnen: angemeldet und Profil schon da → Stand von anderen Geräten holen
setTimeout(() => { const P = MT.P && MT.P(); if (P && P.acct) pull().catch(() => {}); else getKey(); }, 1500);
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
  if (p.mg && p.mg.d && n(p.mg.d)) { const d = p.mg.d, ok = Object.values(d).filter(x => x && (x.ok || (x.ok == null && (x.s || 0) >= 70))).length; rows.push(['Musikgeschichte', ok + ' von ' + n(d) + ' Lektionen bestanden', '']); }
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
// Ergebnisse je Modul (7 Tage): richtig/falsch
function modResHTML(log) {
  const wk = log.filter(l => l[0] > Date.now() - 7 * 864e5), by = {};
  wk.forEach(l => { const o = by[l[1]] = by[l[1]] || [0, 0]; o[l[3] ? 0 : 1]++; });
  const e = Object.entries(by).sort((a, b) => (b[1][0] + b[1][1]) - (a[1][0] + a[1][1]));
  return e.length ? `<b style="display:block;margin-top:8px">Richtig / falsch je Modul (7 Tage)</b><div class="meta">${e.map(([m, [ok, bad]]) => `${esc(modName(m))}: <span style="color:#0e7a4f">✓ ${ok}</span> <span style="color:#b42318">✗ ${bad}</span>`).join(' · ')}</div>` : '';
}

const FV = { data: {}, open: '', busy: false, sig: '' };
function sumRec(rec) {
  const days = {}, log = [];
  for (const x of Object.values((rec && rec.dev) || {})) { for (const [d, o] of Object.entries(x.days || {})) for (const [m, s] of Object.entries(o)) { (days[d] = days[d] || {})[m] = (days[d][m] || 0) + s; } log.push(...(x.log || [])); }
  log.sort((a, b) => a[0] - b[0]);
  const now = new Date(); let w = 0, all = 0; const wk = {};
  for (let i = 0; i < 7; i++) { const d = new Date(now); d.setDate(d.getDate() - i); const k = ymd(d); w += daySecs(days, k); for (const [m, s] of Object.entries(days[k] || {})) wk[m] = (wk[m] || 0) + s; }
  for (const k of Object.keys(days)) all += daySecs(days, k);
  const last7 = log.filter(l => l[0] > Date.now() - 7 * 864e5), ok = last7.filter(l => l[3]).length;
  const lastDay = Object.keys(days).filter(k => daySecs(days, k) > 0).sort().pop() || '';
  return { days, log, heute: daySecs(days, ymd()), w, all, wk, ok, bad: last7.length - ok, lastDay, p: (rec && rec.p) || null };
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
function teacherHTML(list, titel) {
  const kids = list.filter(x => x.r !== 'l');
  const sig = kids.map(x => x.id).join(',');
  if (sig !== FV.sig) { FV.sig = sig; setTimeout(() => load(kids).then(() => { if (window.LK && window.LK.rerender && MT.view() === 'lkt') window.LK.rerender(); }), 0); }
  const m = s => s == null ? '…' : Math.round(s / 60) + ' Min';
  const row = x => { const d = FV.data[x.id];
    const cells = !x.code || x.pwSet ? '<td colspan="5" class="meta">eigenes Passwort – Fortschritt nicht sichtbar (gib ein neues Passwort)</td>'
      : !d ? '<td colspan="5" class="meta">lädt …</td>' : d.err ? '<td colspan="5" class="meta">nicht erreichbar</td>' : d.leer ? '<td colspan="5" class="meta">noch nicht geübt (oder noch nicht angemeldet)</td>'
      : `<td>${m(d.heute)}</td><td><b>${m(d.w)}</b></td><td>${m(d.all)}</td><td>${dDE(d.lastDay)}</td><td>${d.ok + d.bad ? `<span style="color:#0e7a4f">✓ ${d.ok}</span> · <span style="color:#b42318">✗ ${d.bad}</span>` : '–'}</td>`;
    return `<tr data-fpopen="${esc(x.id)}" style="cursor:pointer"><td><b>${esc(x.name)}</b><div class="meta" style="font-family:ui-monospace,Menlo,monospace">${esc(x.user)}</div></td>${cells}</tr>${FV.open === x.id && d && d.days ? `<tr><td colspan="6">${detailHTML(d)}</td></tr>` : ''}`; };
  return `<div class="panel" style="border-color:#0f5e9c"><h2>📈 Fortschritt – ${esc(titel)}</h2>
    <p class="lead" style="margin:0 0 8px">Übungszeit und Ergebnisse deiner Schülerinnen und Schüler. Gezählt wird nur, solange sie angemeldet sind und die App benutzen. Tippe auf einen Namen für Details.</p>
    <div class="row" style="margin:0 0 8px"><button class="btn small" type="button" data-fpreload>🔄 Neu laden</button><button class="btn small ghost" type="button" data-fpback>Zurück zur Liste</button></div>
    <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="text-align:left;border-bottom:1px solid #c7cfdb"><th style="padding:6px 4px">Name</th><th>Heute</th><th>7 Tage</th><th>Gesamt</th><th>Zuletzt</th><th>Ergebnisse (7 Tage)</th></tr></thead>
    <tbody>${kids.map(row).join('') || '<tr><td colspan="6" class="meta">Keine Schüler in dieser Auswahl.</td></tr>'}</tbody></table></div>
    <p class="meta" style="margin:8px 0 0">🔒 Der Fortschritt liegt verschlüsselt auf dem Webspace der Schule. Lesen können ihn nur das Kind selbst und Lehrkräfte, die sein Passwort kennen. Nach „Neues Passwort“ beginnt die Aufzeichnung neu.</p></div>`;
}
function detailHTML(d) {
  const mods = Object.entries(d.wk).sort((a, b) => b[1] - a[1]);
  const res = d.log.slice(-40).reverse();
  const fmtT = t => { const x = new Date(t); return x.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + x.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); };
  const days = []; for (let i = 13; i >= 0; i--) { const x = new Date(); x.setDate(x.getDate() - i); const k = ymd(x); days.push([k, daySecs(d.days, k)]); }
  const mx = Math.max(60, ...days.map(x => x[1]));
  return `<div style="padding:6px 0 10px"><b>Letzte 14 Tage</b><div style="display:flex;gap:3px;align-items:flex-end;height:60px;margin:4px 0 2px">${days.map(([k, s]) => `<div title="${dDE(k)}: ${Math.round(s / 60)} Min" style="flex:1;background:${s ? '#2563c9' : '#e5e9f0'};height:${Math.max(3, Math.round(s / mx * 56))}px;border-radius:3px 3px 0 0"></div>`).join('')}</div><div class="meta" style="display:flex;justify-content:space-between"><span>${dDE(days[0][0])}</span><span>heute</span></div>
    <b style="display:block;margin-top:8px">Was geübt wurde (7 Tage)</b>${mods.length ? `<div class="meta">${mods.map(([k, s]) => `${esc(modName(k))}: <b>${Math.round(s / 60)} Min</b>`).join(' · ')}</div>` : '<div class="meta">–</div>'}
    ${modResHTML(d.log)}${profHTML(d.p)}
    <b style="display:block;margin-top:8px">Letzte Ergebnisse</b>${res.length ? `<div style="font-size:13px">${res.map(l => `<div>${l[3] ? '<span style="color:#0e7a4f">✓ geschafft</span>' : '<span style="color:#b42318">✗ nicht geschafft</span>'} · ${esc(modName(l[1]))}${l[2] ? ' – ' + esc(l[2]) : ''} <span class="meta">(${fmtT(l[0])})</span></div>`).join('')}</div>` : '<div class="meta">Noch keine Ergebnisse.</div>'}</div>`;
}
function bindTeacher(root, rerender, back) {
  root.querySelectorAll('[data-fpopen]').forEach(r => r.onclick = () => { FV.open = FV.open === r.dataset.fpopen ? '' : r.dataset.fpopen; rerender(); });
  const rl = root.querySelector('[data-fpreload]'); if (rl) rl.onclick = () => { FV.data = {}; FV.sig = ''; rerender(); };
  const bk = root.querySelector('[data-fpback]'); if (bk) bk.onclick = () => { FV.open = ''; back(); };
}

window.FORT = { _add(sec, v) { const f = F(), d = ymd(); (f.days[d] = f.days[d] || {})[v || 'mel'] = (f.days[d][v || 'mel'] || 0) + sec; dirty = true; save(); clock(); }, log, todaySecs, teacherHTML, bindTeacher, push, pull, openKid(id) { FV.open = id; }, show(v) { clock(); if (v === 'home') push(false); } };
setTimeout(clock, 500);
})();
