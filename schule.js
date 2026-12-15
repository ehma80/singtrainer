/* Musiktrainer: gemeinsame Bibliothek der Schule („Unsere Lieder“ und „Unsere Band-Songs“)
   Lehrkräfte laden in der Lehrerverwaltung hoch – die Schüler sehen es automatisch, ohne Klassen-Code.
   Ablage: sync.php auf dem Webspace der Schule unter den Codes „schul_lieder“ und „schul_band“.
   Alles ist im Browser mit dem Schüler-Passwort verschlüsselt (AES-GCM); auf dem Webspace liegt nichts Lesbares.
   - Unsere Lieder: Schlüssel = Schlüssel der Chor-Seite (dasselbe Passwort wie „Unsere Lieder“).
   - Unsere Band-Songs: eigener Schlüssel, mit dem Band-Passwort verpackt (legt eine Lehrkraft fest).
   Schreiben darf, wer das Passwort kennt (Schreibschlüssel wird aus dem Schlüssel abgeleitet). */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT;
const SYNC = String((window.EINSTELLUNGEN || {}).syncAdresse || '').trim();
const CODE = { lieder: 'schul_lieder', band: 'schul_band', bigband: 'schul_bigband', klavier: 'schul_klavier', schlagzeug: 'schul_drum' };
const LEER = /\/leer\//.test(location.pathname) ? 'Leer' : '', BK = 'mtBandKey' + LEER, GK = 'mtBigKey' + LEER, CACHE = 'mtSchul_';
const te = new TextEncoder(), td = new TextDecoder();
const b64e = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const MAGIC = te.encode('MTENC1');
/* Eigene Bereiche (Martin 6.12.): Jede vom Master angelegte Lehrkraft hat ihre eigenen, anfangs leeren Räume
   (Unsere Lieder, Band-Songs, Bigband-Songs) unter schul_lieder_<t> usw., mit eigenen Schlüsseln. Ihre Schüler bekommen
   im Zugang dasselbe t und dieselben Schlüssel. SPACE = '' ist der Bereich des Masters (mit der Chor-Seite). */
const SK = 'mtSpace' + LEER;
let SPACE = ''; try { SPACE = (localStorage.getItem(SK) || '').replace(/[^a-z0-9]/g, '').slice(0, 8); } catch (e) {}
const code = room => CODE[room] + (SPACE ? '_' + SPACE : '');

const R = {}; Object.keys(CODE).forEach(r => { R[r] = { data: null, state: 'idle', zeit: '' }; });
/* Räume nur mit Anmeldung (kein gemeinsames Passwort): Bigband, Klavier, Schlagzeug (Martin 6.12./9.12.).
   Schlüssel je Raum: bei Schülern der Gruppe im Zugang (k.<raum>), für Lehrkräfte mit dem Lehrkräfte-Schlüssel verpackt (paket.zugang.adm). */
const ADMR = { bigband: { ls: GK, pre: 'mt-bigband:', name: 'Unsere Bigband-Songs' }, klavier: { ls: 'mtKlavKey' + LEER, pre: 'mt-klavier:', name: 'Unsere Klaviersongs' }, schlagzeug: { ls: 'mtDrumKey' + LEER, pre: 'mt-schlagzeug:', name: 'Unsere Schlagzeug-Songs' } };
const ADM_ROOMS = Object.keys(ADMR);
let bandRaw = null;
try { const k = localStorage.getItem(BK); if (k) bandRaw = b64d(k); } catch (e) {}
ADM_ROOMS.forEach(r => { const A = ADMR[r]; A.raw = null; A.ok = false; try { const k = localStorage.getItem(A.ls); if (k) A.raw = b64d(k); } catch (e) {} });

function rawKey(room) {
  if (room === 'band') return bandRaw;
  if (ADMR[room]) return ADMR[room].raw;
  return window.TEXTT && window.TEXTT.rawKey ? window.TEXTT.rawKey() : null;
}
const aes = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function encBytes(raw, u8) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(raw), u8)); const out = new Uint8Array(6 + 12 + ct.length); out.set(MAGIC); out.set(iv, 6); out.set(ct, 18); return out; }
async function decBytes(raw, u8) { if (td.decode(u8.subarray(0, 6)) !== 'MTENC1') throw new Error('format'); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.subarray(6, 18) }, await aes(raw), u8.subarray(18))); }
async function writeKey(room, raw) { const K = window.KONTO; if (K && K.adminKey && K.adminKey()) return K.adminWrite(code(room)); return roomWriteKey(room, raw); }
async function roomWriteKey(room, raw) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...te.encode('mt-schul:' + room + ':'), ...raw]))); return [...h].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function pwAes(pw, salt, iter) {
  const base = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter || 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const empty = room => room === 'band' ? { v: 1, songs: [], ls: [], vids: [] } : ADMR[room] ? { v: 1, songs: [] } : { v: 1, lieder: [] };

async function fetchRoom(room) {
  if (!SYNC) return null;
  const r = await fetch(SYNC + '?code=' + code(room) + '&t=' + Date.now(), { cache: 'no-store' });
  if (r.status === 404) return { paket: null };
  if (!r.ok) throw new Error('Der Webspace antwortet nicht (' + r.status + ').');
  const j = await r.json(); return { paket: j.paket || null, zeit: j.zeit };
}
async function openData(room, paket, raw) {
  if (!paket || !paket.enc) return empty(room);
  const d = JSON.parse(td.decode(await decBytes(raw, b64d(paket.enc))));
  return Object.assign(empty(room), d);
}
// Laden (Schüler und Lehrkräfte). Ohne Netz: letzte Fassung aus dem Speicher
async function load(room, force) {
  const S = R[room], raw = rawKey(room);
  if (!raw || !SYNC) { S.state = raw ? 'off' : 'locked'; return null; }
  if (S.state === 'loading') return S.data;
  if (S.data && !force && Date.now() - (S.t || 0) < 60e3) return S.data;
  S.state = 'loading';
  let paket = null, zeit = '';
  try { const f = await fetchRoom(room); paket = f.paket; zeit = f.zeit || ''; if (!MT.school()) try { localStorage.setItem(CACHE + room + SPACE, JSON.stringify({ paket, zeit })); } catch (e) {} }
  catch (e) { try { const c = JSON.parse(localStorage.getItem(CACHE + room + SPACE) || 'null'); if (c) { paket = c.paket; zeit = c.zeit; } } catch (e2) {} }
  try { S.data = await openData(room, paket, raw); S.zeit = zeit; S.state = 'ok'; S.t = Date.now(); }
  catch (e) { S.data = null; S.state = 'wrongkey'; if (room === 'band') forgetBand(); if (ADMR[room]) admForget(room); }
  if (room === 'lieder') syncPractice();
  return S.data;
}
// Ändern (nur Lehrkräfte): neueste Fassung holen, ändern, verschlüsselt zurückschreiben
async function save(room, mutate) {
  if (ADMR[room] && !ADMR[room].ok) await admEnsure(room);
  const raw = rawKey(room); if (!raw) throw new Error(ADMR[room] ? 'Für „' + ADMR[room].name + '“ bitte mit deinem Lehrkräfte-Zugang anmelden.' : room === 'band' ? 'Bitte zuerst in der Verwaltung das Band-Passwort eintragen.' : 'Bitte zuerst in der Verwaltung das Passwort für „Unsere Lieder“ eintragen.');
  if (!SYNC) throw new Error('Für die Schul-Bibliothek braucht die App einen Webspace (Einstellung „syncAdresse“).');
  const f = await fetchRoom(room), d = await openData(room, f.paket, raw);
  const res = await mutate(d);
  const paket = { stuecke: [], enc: b64e(await encBytes(raw, te.encode(JSON.stringify(d)))) };
  if (f.paket && f.paket.zugang) paket.zugang = f.paket.zugang;
  if (res && res.zugang) paket.zugang = res.zugang;
  await post({ code: code(room), key: await writeKey(room, raw), paket });
  R[room].data = d; R[room].state = 'ok'; R[room].t = Date.now();
  if (room === 'lieder') syncPractice();
  return d;
}
async function post(body) {
  const r = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) });
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (r.status === 409) throw new Error(window.KONTO && window.KONTO.aktiv() && !window.KONTO.lehrer() ? 'In die Schul-Bibliothek dürfen nur angemeldete Lehrkräfte schreiben. Bitte mit deinem Lehrkräfte-Zugang anmelden (Lehrerverwaltung → Benutzerverwaltung).' : 'Das Passwort passt nicht zur Schul-Bibliothek auf dem Webspace. Bitte das aktuelle Passwort eintragen.');
  if (r.status === 413) throw new Error('Die Schul-Bibliothek ist zu groß geworden. Bitte alte Stücke löschen.');
  if (!r.ok || !d.ok) throw new Error('Speichern auf dem Webspace hat nicht geklappt' + (d.fehler ? ' (' + d.fehler + ')' : '') + '. Bitte Internet prüfen.');
  return d;
}
// Audio (verschlüsselt) hochladen
async function putAudio(room, blob, onp) {
  const raw = rawKey(room); if (!raw) throw new Error('Kein Passwort eingetragen.');
  // Der Code muss auf dem Webspace schon existieren
  const f = await fetchRoom(room); if (!f.paket) await save(room, () => {});
  const id = rid().replace(/[^a-z0-9]/g, ''), data = await encBytes(raw, new Uint8Array(await blob.arrayBuffer())), key = await writeKey(room, raw);
  if (data.length > 40e6) throw new Error('Die Datei ist zu groß (höchstens 40 MB).');
  await new Promise((ok, no) => {
    const x = new XMLHttpRequest(); x.open('POST', SYNC + '?code=' + code(room) + '&audio=' + id); x.setRequestHeader('Content-Type', 'text/plain');
    x.upload.onprogress = e => { if (e.lengthComputable && onp) onp(Math.round(e.loaded / e.total * 100)); };
    x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch (e) {} if (x.status === 200 && d.ok) return ok();
      no(new Error(x.status === 413 ? 'Die Datei ist zu groß für den Webspace' + (d.max ? ' (der Server erlaubt ' + d.max + ')' : '') + '.' : x.status === 409 ? 'Das Passwort passt nicht zur Schul-Bibliothek.' : x.status === 507 ? 'Der Speicher der Schul-Bibliothek ist voll. Bitte alte Aufnahmen löschen.' : x.status === 415 ? 'Die neue sync.php fehlt noch auf dem Webspace.' : 'Hochladen hat nicht geklappt (' + x.status + '). Bitte Internet prüfen.')); };
    x.onerror = () => no(new Error('Hochladen hat nicht geklappt. Bitte Internet prüfen.'));
    x.send(new Blob([key + '\n', data]));
  });
  return id;
}
const AUDC = {};
async function getAudio(room, id, typ) {
  if (AUDC[room + id]) return AUDC[room + id];
  const raw = rawKey(room); if (!raw) throw new Error('Kein Passwort eingetragen.');
  const r = await fetch(SYNC + '?code=' + code(room) + '&audio=' + encodeURIComponent(id));
  if (!r.ok) throw new Error(r.status === 404 ? 'Diese Aufnahme gibt es nicht mehr.' : 'Die Aufnahme konnte nicht geladen werden. Bitte Internet prüfen.');
  const blob = new Blob([await decBytes(raw, new Uint8Array(await r.arrayBuffer()))], { type: typ || 'audio/mpeg' });
  AUDC[room + id] = blob; return blob;
}
async function delAudio(room, id) { const raw = rawKey(room); if (!raw || !id) return; try { await post({ code: code(room), key: await writeKey(room, raw), audioLoeschen: id }); } catch (e) { console.warn(e); } }

/* ---------- Band-Passwort ---------- */
function keepBand(raw) { bandRaw = raw; if (!MT.school()) try { localStorage.setItem(BK, b64e(raw)); } catch (e) {} }
function forgetBand() { bandRaw = null; try { localStorage.removeItem(BK); } catch (e) {} }
async function bandUnlock(pw) {
  const f = await fetchRoom('band'), z = f && f.paket && f.paket.zugang;
  if (!z) throw new Error('Für die Band gibt es noch kein Passwort. Deine Lehrkraft legt es in der Lehrerverwaltung fest.');
  const tryPw = async p => { try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(z.iv) }, await pwAes(p, b64d(z.salt), z.iter), b64d(z.wrap))); } catch (e) { return null; } };
  const raw = (await tryPw(pw)) || (pw.trim() !== pw ? await tryPw(pw.trim()) : null);
  if (!raw) throw new Error('Das Band-Passwort stimmt nicht.');
  keepBand(raw); R.band.data = null; R.band.state = 'idle'; await load('band', true);
  return true;
}
const bandExists = async () => { const f = await fetchRoom('band'); return !!(f && f.paket && f.paket.zugang); };
// Lehrkraft: Band-Passwort festlegen (erstes Mal) oder ändern (Schlüssel bleibt, nur neu verpackt)
async function bandSetPw(neu) {
  if (!SYNC) throw new Error('Dafür braucht die App einen Webspace.');
  const f = await fetchRoom('band');
  let raw = bandRaw;
  if (f.paket && f.paket.zugang && !raw) throw new Error('Bitte zuerst das bisherige Band-Passwort eintragen.');
  if (!f.paket || !f.paket.zugang) raw = crypto.getRandomValues(new Uint8Array(32));
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 150000;
  const wrap = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pwAes(neu, salt, iter), raw));
  const zugang = { v: 1, salt: b64e(salt), iv: b64e(iv), iter, wrap: b64e(wrap) };
  const old = bandRaw; keepBand(raw);
  try { await save('band', () => ({ zugang })); } catch (e) { if (old) keepBand(old); else forgetBand(); throw e; }
  try { localStorage.setItem('mtBandPwNotiz', neu); } catch (e) {}
}

/* ---------- Unsere Lieder: Inhalte ---------- */
// Lied zum Titel finden oder anlegen
function liedFor(d, titel) { let L = d.lieder.find(x => norm(x.titel) === norm(titel)); if (!L) { L = { id: rid(), titel: String(titel).slice(0, 60) }; d.lieder.push(L); } return L; }
const pruneLied = d => { d.lieder = d.lieder.filter(L => (L.melodien && L.melodien.length) || (L.text && L.text.length) || L.audio); };
// Abgleich mit den Noten der Chor-Seite (gleicher Titel): Sekunde je Taktanfang, damit die Noten zur Aufnahme mitlaufen
const LIEDER = (() => { const a = String((window.EINSTELLUNGEN || {}).liederAdresse || '').trim(); return a ? a.replace(/\/?$/, '/') : ''; })();
function loadScript(src) { return new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Konnte ' + src + ' nicht laden.')); document.head.appendChild(s); }); }
async function alignAudio(titel, blob) {
  if (!LIEDER || SPACE) return null;   // eigener Bereich: ohne Chor-Seite
  try {
    let list = null; try { list = JSON.parse(localStorage.getItem('chorTitles') || 'null'); } catch (e) {}
    if (!Array.isArray(list) || !list.some(x => norm(x.title) === norm(titel))) { const r = await fetch(LIEDER + 'titles.json', { cache: 'no-cache' }); if (r.ok) list = await r.json(); }
    const t = (Array.isArray(list) ? list : []).find(x => x && norm(x.title) === norm(titel)); if (!t) return null;
    if (!window.AUFSYNC) await loadScript('aufsync.js');
    const score = await window.AUFSYNC.loadChorScore(t.id, rawKey('lieder'), LIEDER);
    const audio = await window.AUFSYNC.decode(await blob.arrayBuffer());
    const r = window.AUFSYNC.sync(audio, score);
    return r && Array.isArray(r.takte) && r.takte.length >= 2 ? { lied: String(t.id), takte: r.takte.map(x => Math.round(x * 100) / 100) } : null;
  } catch (e) { console.warn('Abgleich', e); return null; }
}
// onp(Prozent) beim Hochladen, onp('sync') beim Abgleich mit den Noten
async function addAudio(titel, blob, onp) {
  const id = await putAudio('lieder', blob, onp); let old = null;
  if (onp) onp('sync');
  await new Promise(r => setTimeout(r, 30));
  const al = await alignAudio(titel, blob);
  await save('lieder', d => { const L = liedFor(d, titel); old = L.audio && L.audio.id; L.audio = Object.assign({ id, typ: blob.type || 'audio/mpeg', mb: +(blob.size / 1e6).toFixed(1) }, al || {}); });
  if (old) delAudio('lieder', old);
  return { abgleich: !!al };
}
async function setNoten(titel, melodien, src) { await save('lieder', d => { const L = liedFor(d, titel); L.melodien = melodien.map(m => Object.assign({ t: m.t, s: m.s, stimme: m.stimme || '' }, Number.isInteger(m.k) ? { k: m.k } : {})); if (src) L.src = src; }); }
async function setText(titel, stimmen) { await save('lieder', d => { const L = liedFor(d, titel); L.text = stimmen.map(x => ({ name: x.name, text: x.text })); }); }
async function removeLied(id, part) {
  let aud = null, orig = [];
  await save('lieder', d => { const L = d.lieder.find(x => x.id === id); if (!L) return; if (!part || part === 'audio') { aud = L.audio && L.audio.id; delete L.audio; } if (!part || part === 'noten') { orig = (L.orig || []).map(o => o.id); delete L.melodien; delete L.orig; } if (!part || part === 'text') delete L.text; pruneLied(d); });
  if (aud) delAudio('lieder', aud);
  orig.forEach(x => delAudio('lieder', x));
}
// Originalnoten (Foto/Scan, Martin 9.12.): die Seiten als Bilder verschlüsselt beim Lied ablegen – Schüler sehen sie zum Mitsingen
async function setOrig(titel, pages, onp) {
  pages = (pages || []).filter(b => b && b.size > 0);
  if (!rawKey('lieder') || !SYNC || !pages.length) return false;
  const neu = [];
  for (let i = 0; i < pages.length; i++) { const b = pages[i]; neu.push({ id: await putAudio('lieder', b, onp ? x => onp(i, pages.length, x) : null), typ: b.type || 'image/jpeg', mb: +(b.size / 1e6).toFixed(2) }); }
  let drop = [];
  await save('lieder', d => { const L = liedFor(d, titel); drop = (L.orig || []).map(o => o.id); L.orig = neu; });
  drop.forEach(x => delAudio('lieder', x));
  return true;
}
// Umbenennen: passt der neue Titel zu einem Lied (Noten der Chor-Seite oder eigene), kommt das Audio dorthin und wird neu abgeglichen
async function renameLied(id, neu, onp) {
  neu = String(neu || '').trim().replace(/\s+/g, ' ').slice(0, 60); if (!neu) return null;
  const cur = (R.lieder.data || { lieder: [] }).lieder.find(x => x.id === id);
  let blob = null; if (cur && cur.audio) { if (onp) onp('sync'); blob = await getAudio('lieder', cur.audio.id, cur.audio.typ).catch(() => null); }
  const al = blob ? await alignAudio(neu, blob) : null;
  let drop = null, merged = false;
  await save('lieder', d => {
    const L = d.lieder.find(x => x.id === id); if (!L) return;
    const T = d.lieder.find(x => x !== L && norm(x.titel) === norm(neu));
    if (T) {
      merged = true;
      if (L.audio) { if (T.audio && T.audio.id !== L.audio.id) drop = T.audio.id; T.audio = Object.assign({}, L.audio); }
      if (L.melodien && L.melodien.length && !(T.melodien && T.melodien.length)) T.melodien = L.melodien;
      if (L.text && L.text.length && !(T.text && T.text.length)) T.text = L.text;
      if (L.orig && L.orig.length && !(T.orig && T.orig.length)) T.orig = L.orig;
      d.lieder = d.lieder.filter(x => x !== L);
    } else L.titel = neu;
    const tg = T || L;
    if (tg.audio) { delete tg.audio.lied; delete tg.audio.takte; if (al) Object.assign(tg.audio, al); }
  });
  if (drop) delAudio('lieder', drop);
  return { abgleich: !!al, merged };
}
async function renameSong(id, neu) { neu = String(neu || '').trim().slice(0, 60); if (!neu) return; await save('band', d => { const s = d.songs.find(x => x.id === id); if (s) s.titel = neu; }); }
// „Meine Noten – Singen“ (Noten schreiben, Foto-Scan) automatisch nach Unsere Lieder
async function syncAuto(p) {
  if (!rawKey('lieder') || !SYNC) return;
  const drop = [];
  try {
    await save('lieder', d => {
      const ids = new Set(p.stuecke.map(st => st.id));
      p.stuecke.forEach(st => { const L = liedFor(d, st.titel); L.melodien = st.melodien.map(m => Object.assign({ t: m.t, s: m.s, stimme: m.stimme || '' }, Number.isInteger(m.k) ? { k: m.k } : {})); L.src = 'auto:' + st.id; });
      d.lieder.forEach(L => { if (L.src && L.src.startsWith('auto:') && !ids.has(L.src.slice(5))) { (L.orig || []).forEach(o => drop.push(o.id)); delete L.melodien; delete L.src; delete L.orig; } });
      pruneLied(d);
    });
    drop.forEach(x => delAudio('lieder', x));
  } catch (e) { console.warn(e); MT.toast('Unsere Lieder: ' + e.message); }
}
// Melodien zum Üben in die App (wie Eigene Melodien, aber unsichtbar dort): id „schul_<lied>_<i>“
function syncPractice() {
  const d = R.lieder.data, db = MT.db(); if (!db || !Array.isArray(db.custom)) return;
  const keep = [];
  if (d) d.lieder.forEach(L => (L.melodien || []).forEach((m, i) => { if (!MT.parseMel(m.s).error) keep.push({ id: 'schul_' + L.id + '_' + i, t: m.t || L.titel, s: m.s, lk: 'schul' }); }));
  const ids = new Set(keep.map(x => x.id)), before = JSON.stringify(db.custom.filter(c => c.lk === 'schul'));
  db.custom = db.custom.filter(c => c.lk !== 'schul' || ids.has(c.id));
  keep.forEach(x => { const i = db.custom.findIndex(c => c.id === x.id); if (i >= 0) db.custom[i] = x; else db.custom.push(x); });
  if (JSON.stringify(db.custom.filter(c => c.lk === 'schul')) !== before) MT.save();
}

/* ---------- Unsere Band-Songs: Inhalte ---------- */
async function addSong(titel, mtbandBlob, info, onp) {
  const id = await putAudio('band', mtbandBlob, onp);
  await save('band', d => { d.songs = d.songs.filter(s => norm(s.titel) !== norm(titel) || (delAudio('band', s.audio), false)); d.songs.push({ id: rid(), titel: String(titel).slice(0, 60), audio: id, mb: +(mtbandBlob.size / 1e6).toFixed(1), spuren: info || [] }); });
}
async function removeSong(id) { let aud = null; await save('band', d => { const s = d.songs.find(x => x.id === id); if (s) aud = s.audio; d.songs = d.songs.filter(x => x.id !== id); }); if (aud) delAudio('band', aud); }
async function saveLs(a) { await save('band', d => { const i = d.ls.findIndex(x => x.id === a.id); const v = { id: a.id || rid(), titel: String(a.titel || 'Leadsheet').slice(0, 60), text: String(a.text || '').slice(0, 20000) }; if (i >= 0) d.ls[i] = v; else d.ls.push(v); }); }
async function removeLs(id) { await save('band', d => { d.ls = d.ls.filter(x => x.id !== id); }); }
// Videos zum Üben: nur YouTube-Links (Video bleibt bei YouTube, wird eingebettet)
async function saveVid(a) { await save('band', d => { d.vids = d.vids || []; const v = { id: a.id || rid(), titel: String(a.titel || 'Video').slice(0, 60), yt: String(a.yt || '').replace(/[^\w-]/g, '').slice(0, 11) }; if (v.yt.length !== 11) return; const i = d.vids.findIndex(x => x.id === v.id); if (i >= 0) d.vids[i] = v; else d.vids.push(v); }); }
async function removeVid(id) { await save('band', d => { d.vids = (d.vids || []).filter(x => x.id !== id); }); }

/* ---------- Unsere Bigband-Songs / Klaviersongs / Schlagzeug-Songs ----------
   Nur mit Anmeldung (Martin 6.12., 9.12.): kein gemeinsames Passwort. Der Schlüssel des Raums liegt
   - bei Schülern der passenden Gruppe in ihrem Zugang (k.bigband, k.klavier, k.schlagzeug),
   - für alle Lehrkräfte verpackt mit dem Lehrkräfte-Schlüssel in paket.zugang.adm (so braucht keine Lehrkraft einen neuen Zugang).
   Inhalt: songs [{ id, titel, audio:{id,typ,mb,name}, noten:[{id,name,typ,mb}], ls:'Leadsheet-Text' }] */
function admKeep(room, raw) { const A = ADMR[room]; A.raw = raw; if (!MT.school()) try { localStorage.setItem(A.ls, b64e(raw)); } catch (e) {} }
function admForget(room) { const A = ADMR[room]; A.raw = null; A.ok = false; R[room].data = null; R[room].state = 'idle'; try { localStorage.removeItem(A.ls); } catch (e) {} }
async function admAes(room, admin) { const h = await crypto.subtle.digest('SHA-256', new Uint8Array([...te.encode(ADMR[room].pre), ...admin])); return crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']); }
async function admWrap(room, raw, admin) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { adm: { iv: b64e(iv), wrap: b64e(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await admAes(room, admin), raw))) } }; }
// Lehrkraft: Schlüssel holen (oder beim allerersten Mal anlegen)
async function admEnsure(room) {
  const A = ADMR[room], K = window.KONTO, admin = K && K.adminKey ? K.adminKey() : null;
  if (!SYNC) throw new Error('Für „' + A.name + '“ braucht die App einen Webspace (Einstellung „syncAdresse“).');
  if (!admin) throw new Error(K && K.aktiv() ? 'Für „' + A.name + '“ bitte mit deinem Lehrkräfte-Zugang anmelden.' : '„' + A.name + '“ gibt es nur mit Anmeldung. Bitte zuerst die Benutzerverwaltung einrichten (Lehrerverwaltung → Verwaltung → Benutzerverwaltung).');
  const f = await fetchRoom(room), z = f.paket && f.paket.zugang && f.paket.zugang.adm;
  if (z) {
    try { admKeep(room, new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(z.iv) }, await admAes(room, admin), b64d(z.wrap)))); A.ok = true; return A.raw; }
    catch (e) {}
    // Lehrkräfte-Schlüssel wurde neu angelegt (Master-Einrichtung): neu verpacken. Ohne den alten Schlüssel ist der alte Inhalt
    // nicht mehr lesbar – dann beginnt der Raum leer (klappt nur mit dem aktuellen Lehrkräfte-Schlüssel, sonst lehnt der Webspace ab).
    const fresh = !A.raw, raw = A.raw || crypto.getRandomValues(new Uint8Array(32)), zugang = await admWrap(room, raw, admin);
    const paket = fresh ? { stuecke: [], enc: b64e(await encBytes(raw, te.encode(JSON.stringify(empty(room))))), zugang } : Object.assign({}, f.paket, { zugang });
    await post({ code: code(room), key: await K.adminWrite(code(room)), paket }); admKeep(room, raw); A.ok = true; return raw;
  }
  if (f.paket && f.paket.enc && !A.raw) throw new Error('„' + A.name + '“ lässt sich gerade nicht öffnen.');
  const raw = A.raw || crypto.getRandomValues(new Uint8Array(32)), zugang = await admWrap(room, raw, admin);
  const paket = { stuecke: [], enc: b64e(await encBytes(raw, te.encode(JSON.stringify(f.paket && f.paket.enc ? await openData(room, f.paket, raw) : empty(room))))), zugang };
  await post({ code: code(room), key: await K.adminWrite(code(room)), paket });
  admKeep(room, raw); A.ok = true; return raw;
}
const admSong = (d, titel) => { let s = d.songs.find(x => norm(x.titel) === norm(titel)); if (!s) { s = { id: rid(), titel: String(titel).slice(0, 60), noten: [] }; d.songs.push(s); } if (!Array.isArray(s.noten)) s.noten = []; return s; };
// Datei hochladen: kind 'audio' (eine Aufnahme je Song, ersetzt die alte) oder 'noten' (beliebig viele Stimmen, gleicher Name ersetzt)
async function admAddFile(room, titel, file, kind, name, onp) {
  if (!ADMR[room].ok) await admEnsure(room);
  const id = await putAudio(room, file, onp), drop = [];
  const info = { id, typ: file.type || (kind === 'audio' ? 'audio/mpeg' : 'application/pdf'), mb: +(file.size / 1e6).toFixed(1), name: String(name || file.name || '').slice(0, 60) };
  await save(room, d => {
    const s = admSong(d, titel);
    if (kind === 'audio') { if (s.audio) drop.push(s.audio.id); s.audio = info; }
    else { s.noten = s.noten.filter(n => norm(n.name) !== norm(info.name) || (drop.push(n.id), false)); s.noten.push(info); s.noten.sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })); }
  });
  drop.forEach(x => delAudio(room, x));
}
async function admSetLs(room, titel, text) { await save(room, d => { const s = admSong(d, titel); s.ls = String(text || '').slice(0, 20000); if (!s.ls) delete s.ls; }); }
// Teil löschen: part 'audio' | 'ls' | 'noten' (mit fileId) | leer = ganzer Song
async function admRemove(room, songId, part, fileId) {
  const drop = [];
  await save(room, d => {
    const s = d.songs.find(x => x.id === songId); if (!s) return;
    if (!part || part === 'audio') { if (s.audio) drop.push(s.audio.id); delete s.audio; }
    if (!part || part === 'ls') delete s.ls;
    if (!part || part === 'noten') { s.noten = (s.noten || []).filter(n => (fileId && n.id !== fileId) || (drop.push(n.id), false)); }
    if (!part || (!s.audio && !s.ls && !(s.noten || []).length)) d.songs = d.songs.filter(x => x !== s);
  });
  drop.forEach(x => delAudio(room, x));
}
async function admRename(room, songId, neu) { neu = String(neu || '').trim().slice(0, 60); if (!neu) return; await save(room, d => { const s = d.songs.find(x => x.id === songId); if (s) s.titel = neu; }); }
// Einheitlicher Zugriff je Raum (für band.js: Bigband, Klavier, Schlagzeug)
const adm = room => ({
  songs: () => (R[room].data || empty(room)).songs, open: () => !!ADMR[room].raw, forget: () => admForget(room), ensure: () => admEnsure(room),
  addFile: (t, f, k, n, p) => admAddFile(room, t, f, k, n, p), setLs: (t, x) => admSetLs(room, t, x), remove: (i, p, f) => admRemove(room, i, p, f), rename: (i, n) => admRename(room, i, n),
  setKey(raw) { admKeep(room, raw); R[room].data = null; R[room].state = 'idle'; }
});

function setSpace(t) {
  t = String(t || '').replace(/[^a-z0-9]/g, '').slice(0, 8);
  if (t === SPACE) return false;
  SPACE = t; try { if (t && !MT.school()) localStorage.setItem(SK, t); else localStorage.removeItem(SK); } catch (e) {}
  Object.keys(CODE).forEach(r => { R[r].data = null; R[r].state = 'idle'; R[r].t = 0; });
  ADM_ROOMS.forEach(admForget); Object.keys(AUDC).forEach(k => delete AUDC[k]);
  return true;
}
window.SCHUL = {
  space: () => SPACE, setSpace,
  on: () => !!SYNC, R, norm, load, rawKey, getAudio,
  lieder: () => (R.lieder.data ? R.lieder.data.lieder : []),
  band: () => (R.band.data || empty('band')),
  addAudio, setNoten, setText, setOrig, removeLied, syncAuto, renameLied, renameSong,
  bandUnlock, bandSetPw, bandExists, bandOpen: () => !!bandRaw, bandForget: forgetBand,
  setBandKey(raw) { keepBand(raw); R.band.data = null; R.band.state = 'idle'; },
  // Benutzerverwaltung: Schreibschlüssel auf den Lehrkräfte-Schlüssel umstellen
  async switchWriteKey(room, raw, neu) {
    const f = await fetchRoom(room); if (!f || !f.paket) return;
    const r = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code: code(room), key: await roomWriteKey(room, raw), neuKey: neu }) });
    let d = {}; try { d = await r.json(); } catch (e) {}
    if (r.status === 409) return; // schon umgestellt
    if (!r.ok || !d.ok) throw new Error(r.status === 400 ? 'Bitte zuerst die neue sync.php auf den Webspace laden.' : 'Umstellen der Schul-Bibliothek hat nicht geklappt. Bitte Internet prüfen.');
  },
  addSong, removeSong, saveLs, removeLs, saveVid, removeVid,
  ADM_ROOMS, adm, admName: room => (ADMR[room] || {}).name || '',
  bigband: () => (R.bigband.data || empty('bigband')), bigOpen: () => !!ADMR.bigband.raw, bigForget: () => admForget('bigband'), bigEnsure: () => admEnsure('bigband'),
  bigAddFile: (t, f, k, n, p) => admAddFile('bigband', t, f, k, n, p), bigSetLs: (t, x) => admSetLs('bigband', t, x), bigRemove: (i, p, f) => admRemove('bigband', i, p, f), bigRename: (i, n) => admRename('bigband', i, n),
  setBigKey(raw) { admKeep('bigband', raw); R.bigband.data = null; R.bigband.state = 'idle'; }
};
// beim Start leise laden, damit Unsere Lieder und Band schnell da sind
setTimeout(() => { if (rawKey('lieder')) load('lieder').then(() => { if (window.TEXTT && window.TEXTT.refresh) window.TEXTT.refresh(); }); if (bandRaw) load('band'); ADM_ROOMS.forEach(r => { if (ADMR[r].raw) load(r); }); }, 1200);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (rawKey('lieder')) load('lieder'); if (bandRaw) load('band'); ADM_ROOMS.forEach(r => { if (ADMR[r].raw) load(r); }); } });
})();
