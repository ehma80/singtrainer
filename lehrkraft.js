/* Musiktrainer: „Für Lehrkräfte“ (Übungspakete erstellen) und „Von meiner Lehrkraft“ (Pakete üben)
   Alles läuft auf dem Gerät: Die Lehrkraft liest eine Noten-PDF (Sibelius/Finale) oder MusicXML ein, die App macht daraus
   Übungsmelodien. Das Paket teilt die Lehrkraft selbst – als Link, QR-Code oder Datei (z. B. über ByCS Drive oder mebis).
   Es gibt keinen Server und keine Anmeldung. Einzige Ausnahme: Legt die Lehrkraft einen Klassen-Code an, speichert die App
   den Paket-Link (nur Noten, keine Schülerdaten) beim kostenlosen Kurzlink-Dienst is.gd unter „mt_<code>“. */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), esc = MT.esc;
const AREA_NAME = { sing: 'Sänger', blas: 'Bläser', allg: 'Musik allgemein' };
const MODUL_NAME = { noten: 'Mit Noten üben', auswendig: 'Auswendig lernen' };
const enc = new TextEncoder(), dec = new TextDecoder();
const rid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const LK = () => { const d = MT.db(); if (!d.lk || Array.isArray(d.lk.klassen)) d.lk = { pakete: [], erhalten: [] }; d.lk.pakete = d.lk.pakete || []; d.lk.erhalten = d.lk.erhalten || []; return d.lk; };
const bpm = () => (MT.P() && MT.P().bpm) || 90;

/* ---------- Paket ↔ Link/Datei ---------- */
const b64u = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
async function pipe(u8, stream) { const r = new Response(new Blob([u8]).stream().pipeThrough(stream)); return new Uint8Array(await r.arrayBuffer()); }
function slim(p) { return { v: 1, id: p.id, name: p.name, zeit: new Date().toISOString().slice(0, 10), stuecke: p.stuecke.map(st => ({ id: st.id, titel: st.titel, bereiche: st.bereiche, modul: st.modul, melodien: st.melodien.map(m => Object.assign({ t: m.t, s: m.s, stimme: m.stimme }, Number.isInteger(m.k) ? { k: m.k } : {})) })), ...(p.texte && p.texte.length ? { texte: p.texte.map(t => ({ id: t.id, titel: t.titel, stimmen: t.stimmen.map(x => ({ name: x.name, text: x.text })) })) } : {}), ...(p.akkorde && p.akkorde.length ? { akkorde: p.akkorde.map(a => ({ id: a.id, titel: a.titel, text: a.text })) } : {}), ...(p.audios && p.audios.length ? { audios: p.audios.map(a => ({ id: a.id, sid: a.sid || '', titel: a.titel })) } : {}), ...(!p.auto && ausList().length ? { aus: ausList() } : {}) }; }
// Fest eingebaute Lieder („Unsere Lieder“ von der Chor-Seite), die die Lehrkraft ausgeblendet hat: gilt auf diesem Gerät und reist mit ihren Paketen zu den Schülern
const AUS_RE = /^(chor|ctext):[A-Za-z0-9_.-]{1,60}$/;
const ausList = () => { const lk = LK(); return Array.isArray(lk.aus) ? lk.aus.filter(x => AUS_RE.test(x)) : []; };
async function packLink(p) {
  const raw = enc.encode(JSON.stringify(slim(p)));
  let code;
  if (window.CompressionStream) { try { code = 'z' + b64u(await pipe(raw, new CompressionStream('deflate-raw'))); } catch (e) {} }
  if (!code) code = 'j' + b64u(raw);
  return location.origin + location.pathname + '#paket=' + code;
}
async function unpackCode(code) {
  const kind = code[0], data = unb64u(code.slice(1));
  if (kind === 'z') { if (!window.DecompressionStream) throw new Error('Dieser Browser ist zu alt für diesen Link. Bitte die Paket-Datei nehmen.'); return JSON.parse(dec.decode(await pipe(data, new DecompressionStream('deflate-raw')))); }
  if (kind === 'j') return JSON.parse(dec.decode(data));
  throw new Error('Unbekannter Link.');
}
/* ---------- Klassen-Code (Kurzlink bei is.gd, ohne eigenen Server) ---------- */
const CODE_PRE = 'mt_', CODE_MAX_URL = 5000;
const normKlCode = s => String(s || '').trim().toLowerCase().replace(/^(https?:\/\/)?is\.gd\//, '').replace(/^mt_/, '').replace(/[\s-]+/g, '_').replace(/[^a-z0-9_]/g, '').slice(0, 24);
const strHash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length.toString(36); };
function jsonp(url) {
  return new Promise((ok, no) => {
    const cb = 'mtJp' + rid(), sc = document.createElement('script');
    const done = () => { clearTimeout(t); try { delete window[cb]; } catch (e) { window[cb] = undefined; } sc.remove(); };
    const t = setTimeout(() => { done(); no(new Error('Der Kurzlink-Dienst antwortet nicht. Bitte Internet prüfen und nochmal versuchen.')); }, 12000);
    window[cb] = d => { done(); ok(d || {}); };
    sc.onerror = () => { done(); no(new Error('Der Kurzlink-Dienst ist gerade nicht erreichbar. Bitte später nochmal versuchen.')); };
    sc.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb; document.head.appendChild(sc);
  });
}
const packHash = p => strHash(JSON.stringify([p.name, slim(p).stuecke].concat(p.texte && p.texte.length ? [p.texte] : [], p.akkorde && p.akkorde.length ? [p.akkorde] : [], p.audios && p.audios.length ? [p.audios.map(a => a.id + a.sid + a.titel)] : [], !p.auto && ausList().length ? [ausList()] : [])));
async function createKlCode(code, url) {
  const d = await jsonp('https://is.gd/create.php?format=json&logstats=0&url=' + encodeURIComponent(url) + '&shorturl=' + encodeURIComponent(CODE_PRE + code));
  if (d.shorturl) return d.shorturl;
  const msg = String(d.errormessage || '');
  if (/exist|already|taken|use/i.test(msg)) throw new Error(`Den Code „${code}“ gibt es schon. Bitte einen anderen wählen, z. B. mit Schulort oder Jahr: ${code}_${new Date().getFullYear() % 100}.`);
  if (d.errorcode == 2 || /rate|limit/i.test(msg)) throw new Error('Zu viele Codes in kurzer Zeit. Bitte in ein paar Minuten nochmal versuchen.');
  throw new Error('Der Code konnte nicht angelegt werden' + (msg ? ': ' + msg : '.'));
}
async function openKlCode(code) {
  if (SYNC) {
    let s = null; try { s = await syncGet(code); } catch (e) { console.warn(e); }
    if (s && s.paket) return importPackage(s.paket, { code, szeit: s.zeit, geprueft: Date.now() });
  }
  let d;
  try { d = await jsonp('https://is.gd/forward.php?format=json&shorturl=' + encodeURIComponent(CODE_PRE + code)); }
  catch (e) { location.href = 'https://is.gd/' + CODE_PRE + code; return null; } // Notlösung: direkt weiterleiten lassen
  const m = String(d.url || '').match(/#paket=([A-Za-z0-9_-]+)$/);
  if (!m) throw new Error(`Den Klassen-Code „${code}“ gibt es nicht. Bitte genau so eintippen, wie ihn deine Lehrkraft angibt.`);
  return importPackage(await unpackCode(m[1]));
}
/* ---------- Klassen-Code mit automatischer Aktualisierung (sync.php auf dem eigenen Webspace, siehe Ordner sync/) ---------- */
const SYNC = String((window.EINSTELLUNGEN || {}).syncAdresse || '').trim();
const syncKey = () => { const lk = LK(); if (!lk.syncKey) { lk.syncKey = [...crypto.getRandomValues(new Uint8Array(18))].map(b => b.toString(16).padStart(2, '0')).join(''); MT.save(); } return lk.syncKey; };
async function syncGet(code, seit) {
  const r = await fetch(SYNC + '?code=' + encodeURIComponent(code) + (seit ? '&seit=' + encodeURIComponent(seit) : ''), { cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Der Server für Klassen-Codes antwortet nicht (' + r.status + ').');
  return r.json();
}
async function syncPost(body) {
  // text/plain: kein Vorab-Request nötig
  const r = await fetch(SYNC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(Object.assign({ key: syncKey() }, body)) });
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (r.status === 409) throw new Error(`Den Code „${body.code}“ gibt es schon (vielleicht auf einem anderen Gerät angelegt). Bitte einen anderen wählen, z. B. ${body.code}_${new Date().getFullYear() % 100}.`);
  if (r.status === 413) throw new Error('Das Paket ist zu groß für einen Code. Bitte aufteilen oder als Datei weitergeben.');
  if (!r.ok || !d.ok) throw new Error('Der Code konnte nicht gespeichert werden' + (d.fehler ? ' (' + d.fehler + ')' : '') + '. Bitte Internet prüfen.');
  return d;
}
// Paket weg → Code auf dem Server löschen (wer das Paket hat, behält die letzte Fassung)
function dropCode(p) { if (SYNC && p && p.sync && p.code) syncPost({ code: p.code, loeschen: true }).catch(e => console.warn(e)); }
let pushing = false;
// Geänderte Pakete mit Klassen-Code von selbst hochladen
async function pushChanged() {
  if (!SYNC || pushing || !navigator.onLine || demo()) return;
  const todo = LK().pakete.filter(p => p.sync && p.code && p.codeHash !== packHash(p) && !(p.syncErr && Date.now() - (p.syncTry || 0) < 30000)); if (!todo.length) return;
  pushing = true;
  try { for (const p of todo) { const h = packHash(p); p.syncTry = Date.now(); try { await syncPost({ code: p.code, paket: slim(p) }); p.codeHash = h; p.syncErr = ''; } catch (e) { p.syncErr = e.message; } } MT.save(); }
  finally { pushing = false; }
  if (T.open && $('#ltKlBox')) renderTeacher();
}
// Schüler: Pakete mit Klassen-Code höchstens einmal pro Stunde auf neue Fassung prüfen
async function pullUpdates(force) {
  if (!SYNC || !navigator.onLine) return;
  const lk = LK(), due = lk.erhalten.filter(x => x.code && (force || Date.now() - (x.geprueft || 0) > 3600e3)); if (!due.length) return;
  let changed = [];
  for (const x of due) {
    try {
      const d = await syncGet(x.code, x.szeit); x.geprueft = Date.now();
      if (d && d.paket && !(d.neu === false)) { const r = importPackage(d.paket, { code: x.code, szeit: d.zeit, geprueft: Date.now() }); changed.push(r.p.name); }
    } catch (e) { console.warn(e); }
  }
  MT.save();
  if (changed.length) { MT.toast(changed.length === 1 ? `Paket „${changed[0]}“ wurde aktualisiert.` : changed.length + ' Pakete wurden aktualisiert.'); if (MT.view() === 'lk') renderStudent(); if (MT.view() === 'home') homeInfo(); }
}
function validPackage(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.stuecke)) throw new Error('Das ist kein Übungspaket des Musiktrainers.');
  return {
    id: String(p.id || rid()).replace(/[^a-z0-9]/gi, '').slice(0, 20) || rid(), name: String(p.name || 'Übungspaket').slice(0, 60), zeit: String(p.zeit || '').slice(0, 10),
    stuecke: p.stuecke.slice(0, 60).map(st => ({
      id: String(st.id || rid()).replace(/[^a-z0-9]/gi, '').slice(0, 20) || rid(), titel: String(st.titel || 'Stück').slice(0, 60),
      bereiche: (Array.isArray(st.bereiche) ? st.bereiche : []).filter(b => AREA_NAME[b]), modul: MODUL_NAME[st.modul] ? st.modul : 'noten',
      melodien: (Array.isArray(st.melodien) ? st.melodien : []).slice(0, 40).filter(m => m && typeof m.s === 'string' && m.s.length < 9000 && !MT.parseMel(m.s).error)
        .map(m => Object.assign({ t: String(m.t || st.titel || 'Melodie').slice(0, 60), s: m.s, stimme: String(m.stimme || '').slice(0, 40) }, Number.isInteger(m.k) && Math.abs(m.k) <= 7 ? { k: m.k } : {}))
    })).filter(st => st.melodien.length),
    texte: validTexte(p.texte),
    akkorde: validAkk(p.akkorde),
    audios: validAud(p.audios),
    aus: (Array.isArray(p.aus) ? p.aus : []).slice(0, 200).map(String).filter(x => AUS_RE.test(x))
  };
}
// Liedtexte für den Texttrainer
function validTexte(list) {
  return (Array.isArray(list) ? list : []).slice(0, 20).map(t => t && typeof t === 'object' ? {
    id: String(t.id || rid()).replace(/[^a-z0-9]/gi, '').slice(0, 20) || rid(), titel: String(t.titel || 'Lied').slice(0, 60),
    stimmen: (Array.isArray(t.stimmen) ? t.stimmen : []).slice(0, 8).filter(x => x && typeof x.text === 'string' && x.text.trim()).map(x => ({ name: String(x.name || 'Stimme').slice(0, 40), text: x.text.slice(0, 12000) }))
  } : null).filter(t => t && t.stimmen.length);
}

// Leadsheets mit Akkorden (Band)
function validAkk(list) {
  return (Array.isArray(list) ? list : []).slice(0, 40).map(a => a && typeof a === 'object' && typeof a.text === 'string' && a.text.trim() ? {
    id: String(a.id || rid()).replace(/[^a-z0-9]/gi, '').slice(0, 20) || rid(), titel: String(a.titel || 'Leadsheet').slice(0, 60), text: a.text.slice(0, 20000) } : null).filter(Boolean);
}

// Audios (liegen auf dem Webspace beim Klassen-Code, im Paket steht nur der Verweis)
function validAud(list) {
  return (Array.isArray(list) ? list : []).slice(0, 30).map(a => a && typeof a === 'object' && /^[a-z0-9]{4,24}$/.test(String(a.id)) ? { id: String(a.id), sid: String(a.sid || '').replace(/[^a-z0-9]/gi, '').slice(0, 20), titel: String(a.titel || 'Aufnahme').slice(0, 60) } : null).filter(Boolean);
}
const audUrl = (code, id) => SYNC + '?code=' + encodeURIComponent(code) + '&audio=' + encodeURIComponent(id);
function uploadAudio(code, id, file, onp) {
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest(); x.open('POST', audUrl(code, id)); x.setRequestHeader('Content-Type', 'text/plain');
    x.upload.onprogress = e => { if (e.lengthComputable && onp) onp(Math.round(e.loaded / e.total * 100)); };
    x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch (e) {}
      if (x.status === 200 && d.ok) return ok();
      no(new Error(x.status === 413 ? 'Die Datei ist zu groß für den Webspace (höchstens 25 MB' + (d.max ? ', der Server erlaubt ' + d.max : '') + '). Tipp: als MP3 speichern.' : x.status === 415 ? 'Das ist keine Audiodatei. Bitte MP3, M4A, WAV oder OGG nehmen.' : x.status === 507 ? 'Für diesen Klassen-Code sind schon 30 Audios gespeichert. Lösche zuerst eine.' : x.status === 409 ? 'Dieser Klassen-Code wurde auf einem anderen Gerät angelegt.' : x.status === 404 ? 'Den Klassen-Code gibt es auf dem Webspace noch nicht. Bitte kurz warten und noch einmal versuchen.' : 'Hochladen hat nicht geklappt (' + x.status + '). Bitte Internet prüfen.')); };
    x.onerror = () => no(new Error('Hochladen hat nicht geklappt. Bitte Internet prüfen.'));
    x.send(new Blob([syncKey() + '\n', file]));
  });
}
const AUDC = {};
async function playAudio(code, id, box, btn) {
  if (!code) return MT.toast('Diese Aufnahme gibt es nur, wenn du das Paket mit dem Klassen-Code geöffnet hast.');
  if (!box.hidden && box.innerHTML) { box.hidden = true; const a = box.querySelector('audio'); if (a) a.pause(); return; }
  const lbl = btn.textContent;
  if (!AUDC[code + id]) { btn.disabled = true; btn.textContent = 'Lade Aufnahme …';
    try { const r = await fetch(audUrl(code, id)); if (!r.ok) throw new Error(r.status === 404 ? 'Diese Aufnahme gibt es nicht mehr.' : 'Die Aufnahme konnte nicht geladen werden.'); AUDC[code + id] = URL.createObjectURL(await r.blob()); }
    catch (e) { btn.disabled = false; btn.textContent = lbl; return MT.toast(e.message.includes('Aufnahme') ? e.message : 'Die Aufnahme konnte nicht geladen werden. Bitte Internet prüfen.'); }
    btn.disabled = false; btn.textContent = lbl; }
  box.innerHTML = `<audio controls preload="auto" style="width:100%;margin-top:6px"></audio><div class="row" style="gap:6px;margin-top:4px"><span class="meta">Tempo:</span>${[0.75, 0.9, 1].map(r => `<button type="button" class="btn small${r === 1 ? ' primary' : ' ghost'}" data-aurate="${r}">${r === 1 ? 'normal' : Math.round(r * 100) + ' %'}</button>`).join('')}</div>`;
  const a = box.querySelector('audio'); a.src = AUDC[code + id]; a.preservesPitch = true; a.webkitPreservesPitch = true; box.hidden = false; a.play().catch(() => {});
  box.querySelectorAll('[data-aurate]').forEach(b => b.onclick = () => { a.playbackRate = +b.dataset.aurate; box.querySelectorAll('[data-aurate]').forEach(x => x.className = 'btn small' + (x === b ? ' primary' : ' ghost')); });
}
const audBtn = (pid, aid, label) => `<div class="lkAud"><button class="btn small" type="button" data-lkaud="${esc(pid)}|${esc(aid)}">${label}</button><div class="lkAudBox" hidden></div></div>`;
function bindAud(root) { root.querySelectorAll('[data-lkaud]').forEach(b => b.onclick = () => { const [pid, aid] = b.dataset.lkaud.split('|'), lk = LK(), x = lk.erhalten.find(y => y.id === pid), own = lk.pakete.find(y => y.id === pid); playAudio((x && x.code) || (own && own.sync && own.code) || '', aid, b.closest('.lkAud').querySelector('.lkAudBox'), b); }); }

/* ---------- Schüler: Paket übernehmen ---------- */
function importPackage(raw, extra) {
  const p = validPackage(raw), d = MT.db(), lk = LK();
  if (!p.stuecke.length && !p.texte.length && !p.akkorde.length && !p.aus.length && !p.audios.length) throw new Error('In diesem Paket sind keine Melodien, Liedtexte oder Leadsheets.');
  const keep = [];
  p.stuecke.forEach(st => st.melodien.forEach((m, i) => keep.push({ id: 'lk_' + p.id + '_' + st.id + '_' + i, t: m.t, s: m.s, lk: p.id,
    lkInfo: { paket: p.name, titel: st.titel, stimme: m.stimme, bereiche: st.bereiche, modul: st.modul, stueck: st.id } })));
  const ids = new Set(keep.map(x => x.id));
  const isNew = !lk.erhalten.some(x => x.id === p.id);
  d.custom = d.custom.filter(c => c.lk !== p.id || ids.has(c.id));
  keep.forEach(x => { const i = d.custom.findIndex(c => c.id === x.id); if (i >= 0) d.custom[i] = x; else d.custom.push(x); });
  const old = lk.erhalten.find(x => x.id === p.id), keepSync = old && old.code ? { code: old.code, szeit: old.szeit, geprueft: old.geprueft } : {};
  lk.erhalten = lk.erhalten.filter(x => x.id !== p.id); lk.erhalten.push(Object.assign({ id: p.id, name: p.name, zeit: p.zeit, geladen: Date.now() }, p.texte.length ? { texte: p.texte } : {}, p.akkorde.length ? { akkorde: p.akkorde } : {}, p.audios.length ? { audios: p.audios } : {}, p.aus.length ? { aus: p.aus } : {}, keepSync, extra || {}));
  MT.save(); ausChanged();
  return { p, isNew };
}
function removePackage(id) { const d = MT.db(), lk = LK(); lk.erhalten = lk.erhalten.filter(x => x.id !== id); d.custom = d.custom.filter(c => c.lk !== id); MT.save(); ausChanged(); }
const isHidden = (kind, id) => { const k = kind + ':' + id, lk = LK(); return ausList().includes(k) || lk.erhalten.some(x => Array.isArray(x.aus) && x.aus.includes(k)); };
function ausChanged() { if (MT.songChips) MT.songChips(); if (window.TEXTT && window.TEXTT.refresh) window.TEXTT.refresh(); }
function setHidden(kind, id, on) { const lk = LK(), k = kind + ':' + id; lk.aus = ausList().filter(x => x !== k); if (on) lk.aus.push(k); MT.save(); ausChanged(); pushChanged(); }
/* Eigene Noten direkt in ein Modul dieses Geräts („Von meiner Lehrkraft“): je Modul ein Paket „Meine Noten – Singen/Blasinstrument“ */
const ZIEL = { sing: 'Singen', blas: 'Blasinstrument' };
function autoPack(ziel) {
  const lk = LK(); let p = lk.pakete.find(x => x.auto === ziel);
  if (!p) { p = { id: rid(), name: 'Meine Noten – ' + ZIEL[ziel], auto: ziel, stuecke: [] }; lk.pakete.push(p); MT.save(); }
  return p;
}
function syncAuto(p) { if (!p || !p.auto) return; if (p.stuecke.length) importPackage(slim(p)); else removePackage(p.id); if (p.auto === 'sing' && window.SCHUL) return window.SCHUL.syncAuto(p); }
// Ein Stück (oder ein ganzes Paket) aus den Modulen dieses Geräts löschen; bei eigenen Noten auch aus „Meine Noten“
function removeFromModules(pid, sid) {
  const d = MT.db(), lk = LK();
  d.custom = d.custom.filter(c => !(c.lk === pid && (!sid || (c.lkInfo && c.lkInfo.stueck === sid))));
  if (!sid || !d.custom.some(c => c.lk === pid)) lk.erhalten = lk.erhalten.filter(x => x.id !== pid);
  const own = lk.pakete.find(x => x.id === pid && x.auto);
  if (own) { if (sid) own.stuecke = own.stuecke.filter(st => st.id !== sid); else own.stuecke = []; if (!own.stuecke.length) { lk.pakete = lk.pakete.filter(x => x !== own); dropCode(own); } }
  MT.save();
}
/* „Unsere Lieder“: was in welchem Bereich und Modul steht – mit einem Klick entfernen bzw. ausblenden */
const LIEDER_URL = (() => { const a = String((window.EINSTELLUNGEN || {}).liederAdresse || '').trim(); return a ? a.replace(/\/?$/, '/') : ''; })();
let titlesFetched = false;
function chorTitles() {
  let list = null; try { list = JSON.parse(localStorage.getItem('chorTitles') || 'null'); } catch (e) {}
  if (LIEDER_URL && !titlesFetched) { titlesFetched = true;
    fetch(LIEDER_URL + 'titles.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(l => { if (!Array.isArray(l)) return; const old = localStorage.getItem('chorTitles'); try { localStorage.setItem('chorTitles', JSON.stringify(l)); } catch (e) {} if (old !== JSON.stringify(l) && T.sec === 'del' && MT.view() === 'lkt') renderTeacher(); }).catch(() => {}); }
  return Array.isArray(list) ? list : null;
}
// Passwort für „Unsere Lieder“: legt die Chorleitung beim Einrichten der Chor-Seite fest; Lehrkräfte notieren es hier zum Nachsehen
const PWN = 'mtChorPwNotiz';
const pwNote = () => { try { return localStorage.getItem(PWN) || ''; } catch (e) { return ''; } };
function chorPwHTML() {
  if (!LIEDER_URL) return '';
  const n = pwNote(), canSet = !!SYNC;
  return `<div class="panel" id="ltChorPw" style="border-color:#1f4580"><h2>🔑 Passwort für „Unsere Lieder“</h2>
    <p class="lead" style="margin:0 0 8px">Ohne dieses Passwort können Schüler „Unsere Lieder“ nicht öffnen. Wer es vergessen hat, wird gebeten, dir zu schreiben – hier kannst du es nachsehen.</p>
    ${n ? `<div class="row" style="align-items:center"><b id="ltChorPwT" style="font-size:20px;letter-spacing:1px">••••••••</b><button class="btn small" id="ltChorPwShow" type="button">👁️ Zeigen</button><button class="btn small ghost" id="ltChorPwEdit" type="button">Anderes eintragen</button></div>
      ${canSet ? `<details class="help" style="margin-top:10px"><summary>Neues Passwort für alle festlegen</summary>
        <p class="meta" style="margin:6px 0">Gilt sofort für alle Schüler und Lehrkräfte. Wer „Unsere Lieder“ schon geöffnet hat, bleibt drin. Andere Lehrkräfte tragen danach das neue Passwort hier ein.</p>
        <form class="row" id="ltChorNeuForm" style="align-items:center"><input type="text" id="ltChorNeuIn" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="z. B. Musik" style="flex:1;min-width:160px;max-width:280px"><button class="btn primary" id="ltChorNeuGo" type="submit">Festlegen</button></form><p class="ferr" id="ltChorNeuErr" hidden></p></details>` : ''}`
      : `<p class="meta" style="margin:0 0 6px">Trag das Passwort einmal ein (von der Chorleitung oder einer Kollegin/einem Kollegen). Es wird geprüft und nur auf diesem Gerät im Lehrkräfte-Bereich gespeichert.${canSet ? ' Danach kannst du hier auch ein neues Passwort für alle festlegen.' : ''}</p><form class="row" id="ltChorPwForm" style="align-items:center"><input type="text" id="ltChorPwIn" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Passwort von „Unsere Lieder“" style="flex:1;min-width:160px;max-width:280px"><button class="btn primary" id="ltChorPwGo" type="submit">Prüfen und merken</button></form><p class="ferr" id="ltChorPwErr" hidden></p>`}
    </div>`;
}
let pwNoteChecked = false;
function bindChorPw() {
  // gemerktes Passwort einmal prüfen – eine andere Lehrkraft könnte inzwischen ein neues festgelegt haben
  const n0 = pwNote(); if (n0 && !pwNoteChecked && !(window.TEXTT && window.TEXTT.checkPw)) setTimeout(() => { if ($('#ltChorPw')) bindChorPw(); }, 400);
  else if (n0 && !pwNoteChecked) { pwNoteChecked = true;
    window.TEXTT.checkPw(n0).then(ok => { if (ok || pwNote() !== n0) return; try { localStorage.removeItem(PWN); } catch (e) {} MT.toast('Das Passwort für „Unsere Lieder“ wurde geändert – bitte das neue eintragen.'); if ($('#ltChorPw')) renderTeacher(); }).catch(() => {}); }
  const sh = $('#ltChorPwShow'); if (sh) sh.onclick = () => { const t = $('#ltChorPwT'); if (t.dataset.on) { t.textContent = '••••••••'; delete t.dataset.on; sh.textContent = '👁️ Zeigen'; } else { t.textContent = pwNote(); t.dataset.on = 1; sh.textContent = 'Verbergen'; } };
  const ed = $('#ltChorPwEdit'); if (ed) ed.onclick = () => { try { localStorage.removeItem(PWN); } catch (e) {} renderTeacher(); };
  const nf = $('#ltChorNeuForm'); if (nf) nf.onsubmit = async e => {
    e.preventDefault(); const neu = $('#ltChorNeuIn').value.trim(), b = $('#ltChorNeuGo'), er = $('#ltChorNeuErr'); er.hidden = true;
    if (neu.length < 4) { er.textContent = 'Bitte mindestens 4 Zeichen.'; er.hidden = false; return; }
    b.disabled = true; b.textContent = 'Speichere …';
    try { await window.TEXTT.setPw(pwNote(), neu); try { localStorage.setItem(PWN, neu); } catch (e2) {} MT.toast('Neues Passwort gilt ab sofort für alle.'); renderTeacher(); }
    catch (err) { er.textContent = /stimmt nicht/.test(err.message) ? 'Das gemerkte Passwort stimmt nicht mehr – bitte mit „Anderes eintragen“ das aktuelle eintragen.' : err.message; er.hidden = false; b.disabled = false; b.textContent = 'Festlegen'; }
  };
  const f = $('#ltChorPwForm'); if (f) f.onsubmit = async e => {
    e.preventDefault(); const pw = $('#ltChorPwIn').value.trim(), b = $('#ltChorPwGo'), er = $('#ltChorPwErr'); if (!pw) return;
    b.disabled = true; b.textContent = 'Prüfe …'; er.hidden = true;
    try {
      const ok = window.TEXTT && window.TEXTT.checkPw ? await window.TEXTT.checkPw(pw) : false;
      if (!ok) { er.textContent = 'Das Passwort stimmt nicht.'; er.hidden = false; b.disabled = false; b.textContent = 'Prüfen und merken'; return; }
      try { localStorage.setItem(PWN, pw); } catch (e2) { er.textContent = 'Auf diesem Gerät kann nichts gespeichert werden.'; er.hidden = false; return; }
      pwNoteChecked = true; MT.toast('Passwort gemerkt.'); renderTeacher();
    } catch (err) { er.textContent = 'Das hat nicht geklappt. Bitte Internet prüfen.'; er.hidden = false; b.disabled = false; b.textContent = 'Prüfen und merken'; }
  };
}
function bindLieder() {
  const confirm2 = (b, fn) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich entfernen?'; return; } fn(); };
  document.querySelectorAll('[data-lthide]').forEach(b => b.onclick = () => confirm2(b, () => { const [k, id] = b.dataset.lthide.split('|'); setHidden(k, id, true); renderTeacher(); MT.toast('Ausgeblendet.'); }));
  document.querySelectorAll('[data-ltshow]').forEach(b => b.onclick = () => { const [k, id] = b.dataset.ltshow.split('|'); setHidden(k, id, false); renderTeacher(); MT.toast('Wird wieder gezeigt.'); });
  document.querySelectorAll('[data-ltulrm]').forEach(b => b.onclick = () => confirm2(b, () => { const [pid, i] = b.dataset.ltulrm.split('|'), p = LK().pakete.find(x => x.id === pid); if (p && p.texte) { p.texte.splice(+i, 1); MT.save(); pushChanged(); } renderTeacher(); MT.toast('Entfernt.'); }));
  document.querySelectorAll('[data-ltulrx]').forEach(b => b.onclick = () => confirm2(b, () => { const [pid, i] = b.dataset.ltulrx.split('|'), x = LK().erhalten.find(y => y.id === pid); if (x && x.texte) { x.texte.splice(+i, 1); MT.save(); ausChanged(); } renderTeacher(); MT.toast('Gelöscht.'); }));
  const ad = $('#ltUlAdd'); if (ad) ad.onclick = () => {
    const full = window.TEXTT && window.TEXTT.chorFull && window.TEXTT.chorFull(); if (!full) return;
    const lk = LK(); let p = lk.pakete.find(x => x.id === $('#ltUlPack').value && !x.auto);
    if (!p) { p = { id: rid(), name: 'Chorlieder', stuecke: [] }; lk.pakete.push(p); }
    p.texte = p.texte || []; let n = 0;
    full.filter(t => !isHidden('ctext', t.id)).forEach(t => { const v = validTexte([t])[0]; if (!v) return; const i = p.texte.findIndex(x => x.id === v.id || x.titel === v.titel); if (i >= 0) p.texte[i] = v; else p.texte.push(v); n++; });
    MT.save(); pushChanged(); MT.toast(n + (n === 1 ? ' Chorlied' : ' Chorlieder') + ' im Paket „' + p.name + '“ – jetzt das Paket teilen.'); T.open = p.id; renderTeacher(); window.scrollTo(0, 0);
  };
  const tt = $('#ltUlTx'); if (tt) tt.onclick = e => { e.preventDefault(); MT.show('text'); window.scrollTo(0, 0); };
}
const myItems = () => { const ar = MT.area(); return MT.db().custom.filter(c => c.lk && c.lkInfo && (!c.lkInfo.bereiche.length || c.lkInfo.bereiche.includes(ar))); };
function homeInfo() {
  const n = new Set(myItems().map(c => c.lk + c.lkInfo.stueck)).size;
  const nt = LK().erhalten.reduce((a, x) => a + (x.texte ? x.texte.length : 0), 0), ar = MT.area();
  const t = !LK().erhalten.length ? 'Noch kein Paket' : n ? n + (n === 1 ? ' Stück' : ' Stücke') + ' von der Lehrkraft' : nt && ar === 'sing' ? nt + (nt === 1 ? ' Liedtext' : ' Liedtexte') + ' im Texttrainer' : 'Nichts für diesen Bereich';
  document.querySelectorAll('.homeK').forEach(el => { el.textContent = t; });
  // Kachel „Von meiner Lehrkraft“ nur, wenn ein Paket da ist (oder eigene Melodien gespeichert sind)
  const own = MT.db().custom.filter(c => !c.lk).length, tile = $('#homeLk');
  if (tile) { tile.hidden = !(LK().erhalten.length || (own && ar !== 'allg' && ar !== 'band')); const o = $('#homeLkOwn'); if (o) o.textContent = own && ar !== 'allg' && ar !== 'band' ? ' · ' + own + (own === 1 ? ' eigene Melodie' : ' eigene Melodien') : ''; }
}
async function openFileAsPackage(file) {
  if (file.size > 3e6) throw new Error('Diese Datei ist zu groß für ein Übungspaket.');
  let j; try { j = JSON.parse(await file.text()); } catch (e) { throw new Error('Das ist keine Paket-Datei des Musiktrainers.'); }
  return j;
}
function renderStudent() {
  const v = $('#v-lk'), lk = LK(), items = myItems(), ar = MT.area();
  const byPack = {};
  items.forEach(c => { const P = byPack[c.lk] = byPack[c.lk] || {}; (P[c.lkInfo.stueck] = P[c.lkInfo.stueck] || []).push(c); });
  let h = (MT.P() ? '<button class="btn small ghost back" id="lkBack">← Menü</button>' : '') + (ar !== 'allg' && ar !== 'band' ? '<div class="mtabs" role="tablist"><button type="button" role="tab" aria-selected="false" id="lkTabC">Eigene Melodien</button><button type="button" role="tab" aria-selected="true">Von meiner Lehrkraft</button></div>' : '') + `<h1>Von meiner Lehrkraft</h1>
    <p class="lead">Hier übst du die Stücke aus den Übungspaketen deiner Lehrkraft – im Bereich <b>${esc(AREA_NAME[ar] || ar)}</b>${ar === 'blas' ? ', automatisch in der Stimmung deines Instruments' : ''}. Ein Paket bekommst du als Klassen-Code, Link, QR-Code oder Datei.</p>`;
  h += lk.erhalten.map(pk => {
    const P = byPack[pk.id]; if (!P) return '';
    return `<h2 style="margin:18px 0 8px">${esc(pk.name)}</h2><div class="plist">` + Object.values(P).map(list => {
      const info = list[0].lkInfo;
      const own = lk.pakete.some(x => x.id === pk.id);
      return `<div class="cust"><div><b>${esc(info.titel)}</b><div class="meta">${esc(MODUL_NAME[info.modul] || '')}</div></div><div class="plist">` + list.map(c => {
        const d = MT.done(c.id), mel = MT.parseMel(c.s), n = mel.error ? 0 : mel.notes.filter(x => !x.rest && !x.tied).length;
        const label = list.length > 1 ? c.t.replace(info.titel + ' – ', '') : (info.stimme || 'Melodie');
        return `<div class="row" style="justify-content:space-between;align-items:center;gap:8px"><span>${esc(label)} <small class="meta">${n} Töne</small>${d ? ` <span style="color:var(--ok);font-weight:800">✓ ${d}×</span>` : ''}</span><button class="btn small primary" data-lkplay="${esc(c.id)}">Üben</button></div>`;
      }).join('') + '</div>' + (pk.audios || []).filter(a => a.sid === info.stueck).map(a => audBtn(pk.id, a.id, '🎧 Aufnahme anhören')).join('') + (own ? `<div class="row"><button class="btn small ghost" data-lkrmst="${esc(pk.id)}|${esc(info.stueck)}" type="button">🗑️ Stück löschen</button></div>` : '') + '</div>';
    }).join('') + '</div>';
  }).join('');
  if (ar === 'sing') lk.erhalten.forEach(pk => { const sids = new Set(pk.stuecke ? [] : MT.db().custom.filter(c => c.lk === pk.id && c.lkInfo).map(c => c.lkInfo.stueck)), free = (pk.audios || []).filter(a => !a.sid || !sids.has(a.sid));
    if (free.length) h += `<h2 style="margin:18px 0 8px">🎧 Aufnahmen – ${esc(pk.name)}</h2><div class="plist">` + free.map(a => `<div class="cust"><div><b>${esc(a.titel)}</b></div>${audBtn(pk.id, a.id, '🎧 Anhören')}</div>`).join('') + '</div>'; });
  if (lk.erhalten.length && !items.length && !lk.erhalten.some(x => x.audios && x.audios.length)) h += '<p class="lead" style="margin-top:12px">In deinen Paketen ist nichts für diesen Bereich. Wechsle im Menü den Bereich oder frag deine Lehrkraft.</p>';
  h += `<div class="panel"><h2>${lk.erhalten.length ? 'Pakete' : 'Paket öffnen'}</h2>
    <p class="lead" style="margin-bottom:10px">Hast du einen <b>Klassen-Code</b> bekommen, tippe ihn hier ein. Du kannst auch auf den Link deiner Lehrkraft tippen, den QR-Code mit der Kamera scannen oder eine Paket-Datei (z. B. aus ByCS Drive oder mebis) öffnen.</p>
    <form class="row" id="lkCodeForm" style="margin-bottom:10px;align-items:center"><input type="text" id="lkCode" placeholder="z. B. 7b_blas" autocomplete="off" autocapitalize="none" spellcheck="false" style="flex:1;min-width:180px;max-width:280px"><button class="btn primary" type="submit" id="lkCodeGo">Öffnen</button></form>
    ${lk.erhalten.length ? '<div class="plist" style="margin-bottom:10px">' + lk.erhalten.map(pk => `<div class="row" style="justify-content:space-between;align-items:center"><span><b>${esc(pk.name)}</b> <small class="meta">${pk.zeit ? 'vom ' + esc(pk.zeit.split('-').reverse().join('.')) : ''}</small></span><button class="btn small ghost" data-lkdel="${esc(pk.id)}">Entfernen</button></div>`).join('') + '</div>' : ''}
    <label class="btn" for="lkFile" tabindex="0">Paket-Datei öffnen</label><input type="file" id="lkFile" accept=".json,application/json" hidden></div>`;
  v.innerHTML = h;
  bindAud(v);
  if ($('#lkBack')) $('#lkBack').onclick = () => MT.show('home');
  if ($('#lkTabC')) $('#lkTabC').onclick = () => MT.show('cust');
  $('#lkCodeForm').onsubmit = async e => {
    e.preventDefault(); const code = normKlCode($('#lkCode').value), b = $('#lkCodeGo');
    if (code.length < 2) return MT.toast('Bitte den Klassen-Code deiner Lehrkraft eintippen.');
    b.disabled = true; b.textContent = 'Öffne …';
    try { const r = await openKlCode(code); if (r) { MT.toast(r.isNew ? `Paket „${r.p.name}“ ist da – viel Spaß beim Üben!` : `Paket „${r.p.name}“ wurde aktualisiert.`); renderStudent(); } }
    catch (err) { MT.toast(err.message || 'Das hat nicht geklappt.'); b.disabled = false; b.textContent = 'Öffnen'; }
  };
  $('#lkFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const r = importPackage(await openFileAsPackage(f)); MT.toast(r.isNew ? `Paket „${r.p.name}“ ist da – viel Spaß beim Üben!` : `Paket „${r.p.name}“ wurde aktualisiert.`); renderStudent(); } catch (err) { MT.toast(err.message); } };
  v.querySelectorAll('[data-lkrmst]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } const [pid, sid] = b.dataset.lkrmst.split('|'); removeFromModules(pid, sid); renderStudent(); MT.toast('Gelöscht.'); });
  v.querySelectorAll('[data-lkdel]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich entfernen?'; return; } removePackage(b.dataset.lkdel); renderStudent(); });
  v.querySelectorAll('[data-lkplay]').forEach(b => b.onclick = () => {
    const c = MT.db().custom.find(x => x.id === b.dataset.lkplay); if (!c) return;
    MT.practice(c.id);
    if (c.lkInfo.modul === 'auswendig') setTimeout(() => MT.toast('Deine Lehrkraft möchte, dass du dieses Stück auswendig lernst.'), 300);
  });
}

/* ---------- Lehrkraft: eigenes Passwort pro Gerät ---------- */
// Jede Lehrkraft legt beim ersten Öffnen ihr eigenes Passwort fest. Gespeichert wird nur ein Prüfwert (PBKDF2) auf diesem Gerät.
const PWKEY = 'mtLehrkraftPw';
const pwRec = () => { try { return JSON.parse(localStorage.getItem(PWKEY) || 'null'); } catch (e) { return null; } };
let sessionOpen = false;
try { sessionOpen = sessionStorage.getItem('mtLehrkraftOffen') === '1'; } catch (e) {}
const unlocked = () => (sessionOpen && !!pwRec()) || !!(window.KONTO && (window.KONTO.lehrer() || window.KONTO.demo()));
const demo = () => !!(window.KONTO && window.KONTO.demo && window.KONTO.demo());
async function pwHash(pw, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' }, base, 256));
  return [...bits].map(b => b.toString(16).padStart(2, '0')).join('');
}
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() { const r = crypto.getRandomValues(new Uint8Array(12)); let c = ''; r.forEach((b, i) => { c += CODE_CH[b % CODE_CH.length]; if (i % 4 === 3 && i < 11) c += '-'; }); return c; }
const normCode = c => { const x = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return x.length === 12 ? x.match(/.{4}/g).join('-') : x; };
function openSession() { sessionOpen = true; try { sessionStorage.setItem('mtLehrkraftOffen', '1'); } catch (e) {} }
/* kleine Bilder für die Anleitung */
const PIC = {
  pdf: '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect x="12" y="6" width="36" height="48" rx="4" fill="#fff" stroke="#1f4580" stroke-width="3"/><g stroke="#1f4580" stroke-width="1.6"><line x1="18" y1="18" x2="42" y2="18"/><line x1="18" y1="22" x2="42" y2="22"/><line x1="18" y1="26" x2="42" y2="26"/><line x1="18" y1="30" x2="42" y2="30"/><line x1="18" y1="34" x2="42" y2="34"/></g><ellipse cx="26" cy="31" rx="3.2" ry="2.4" fill="#1f4580"/><line x1="29" y1="31" x2="29" y2="16" stroke="#1f4580" stroke-width="1.6"/><ellipse cx="36" cy="27" rx="3.2" ry="2.4" fill="#1f4580"/><line x1="39" y1="27" x2="39" y2="13" stroke="#1f4580" stroke-width="1.6"/><rect x="30" y="40" width="26" height="16" rx="4" fill="#e5484d"/><text x="43" y="52" font-size="10" font-weight="800" fill="#fff" text-anchor="middle" font-family="system-ui,sans-serif">PDF</text></svg>',
  pick: '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect x="6" y="8" width="52" height="48" rx="8" fill="#fff" stroke="#1f4580" stroke-width="3"/><rect x="14" y="17" width="10" height="10" rx="2.5" fill="#1f7a52"/><path d="M16.5 22l2.3 2.3 4-4.6" stroke="#fff" stroke-width="2" fill="none"/><line x1="29" y1="22" x2="50" y2="22" stroke="#1f4580" stroke-width="3" stroke-linecap="round"/><rect x="14" y="31" width="10" height="10" rx="2.5" fill="#1f7a52"/><path d="M16.5 36l2.3 2.3 4-4.6" stroke="#fff" stroke-width="2" fill="none"/><line x1="29" y1="36" x2="46" y2="36" stroke="#1f4580" stroke-width="3" stroke-linecap="round"/><rect x="14" y="45" width="10" height="10" rx="2.5" fill="none" stroke="#1f4580" stroke-width="2"/><line x1="29" y1="50" x2="42" y2="50" stroke="#1f4580" stroke-width="3" stroke-linecap="round"/></svg>',
  share: '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect x="4" y="10" width="26" height="26" rx="3" fill="#fff" stroke="#1f4580" stroke-width="3"/><g fill="#1f4580"><rect x="9" y="15" width="6" height="6"/><rect x="19" y="15" width="6" height="6"/><rect x="9" y="25" width="6" height="6"/><rect x="18" y="24" width="3" height="3"/><rect x="22" y="28" width="3" height="3"/></g><rect x="38" y="6" width="22" height="40" rx="5" fill="#fff" stroke="#1f4580" stroke-width="3"/><circle cx="49" cy="40" r="2" fill="#1f4580"/><path d="M44 18l4 4 7-8" stroke="#1f7a52" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M14 46c4 8 14 10 22 4" stroke="#e5484d" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M33 46l4 3.5-4.5 2.5" stroke="#e5484d" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'
};
const STEPS = [['pdf', 'Noten wählen', 'PDF, MusicXML oder selbst schreiben'], ['pick', 'Einstellen', 'Stimmen, Bereich, Übungsart'], ['share', 'Weitergeben', 'Link, QR-Code oder Datei']];
const stepsHTML = (cur = 0) => `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:6px 0 4px">${STEPS.map(([pic, t, d], i) => `<div style="border:2px solid ${cur === i + 1 ? '#1f4580' : 'var(--line)'};${cur && cur !== i + 1 ? 'opacity:.55;' : ''}border-radius:14px;padding:10px 6px;background:var(--card);display:grid;justify-items:center;align-content:start;text-align:center;gap:3px"><div style="position:relative;width:52px;height:52px">${PIC[pic].replace(/width="64" height="64"/, 'width="52" height="52"')}<b style="position:absolute;top:-6px;left:-8px;background:#1f4580;color:#fff;border-radius:999px;width:22px;height:22px;display:grid;place-items:center;font-size:13px">${i + 1}</b></div><b style="font-size:15px;line-height:1.2">${t}</b><span class="meta" style="font-size:12.5px;line-height:1.3">${d}</span></div>`).join('')}</div>`;

/* ---------- Lehrkraft: Pakete erstellen ---------- */
let T = { open: null, draft: null, busy: '', qr: null };
// „Noten schreiben“ ohne Paket: erst beim Speichern wird gefragt, ob für Singen oder Blasinstrument
const TMP = { id: 'neu', name: 'Neue Noten', stuecke: [], tmp: true };
const pack = id => id === TMP.id ? TMP : LK().pakete.find(p => p.id === id);
const BLAS_TR = { trp: ['Trompete in B', 2], kla: ['Klarinette in B', 2], thr: ['Tenorhorn in B', 14], sax: ['Altsaxophon in Es', 9], flt: ['Querflöte in C', 0] };
function loadScript(src) { return new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Konnte ' + src + ' nicht laden. Bitte Internet prüfen.')); document.head.appendChild(s); }); }
async function recognize(file) {
  await loadScript('notenleser.js');
  const N = window.Notenleser, name = file.name.toLowerCase();
  let score;
  if (name.endsWith('.pdf')) {
    try { score = await N.read(new Uint8Array(await file.arrayBuffer()), { base: new URL('lib/mupdf/', location.href).href }); }
    catch (e) { console.warn(e); score = null; }
    if (!score || score.voices.reduce((a, v) => a + v.notes.length, 0) < 4)
      throw new Error('In dieser PDF wurden keine Noten erkannt. Im Moment gehen nur PDFs, die direkt aus Sibelius (oder dem älteren Finale) gespeichert wurden – keine Scans, Fotos und noch keine PDFs aus Dorico oder MuseScore. Tipp: Im Notenprogramm als MusicXML exportieren und diese Datei nehmen – oder die Melodie mit „Noten selbst schreiben“ eintippen.');
  } else if (/\.(musicxml|xml|mxl)$/.test(name)) {
    const xml = name.endsWith('.mxl') ? await MT.unzipMxl(await file.arrayBuffer()) : await file.text();
    score = N.readMusicXML(xml);
    if (!score.voices.length) throw new Error('In dieser MusicXML-Datei wurden keine Noten gefunden.');
  } else throw new Error('Bitte eine PDF- oder MusicXML-Datei wählen.');
  return { score, file: file.name.replace(/\.[^.]+$/, '') };
}
function draftMelodies() {
  const dr = T.draft, N = window.Notenleser;
  if (dr.kind === 'edit') {
    const tr = dr.ziel === 'blas' && BLAS_TR[dr.inst] ? BLAS_TR[dr.inst][1] : 0;
    if (tr && window.NotenEditor && window.NotenEditor.transpose) { const st = window.NotenEditor.transpose(dr.ed, -tr); return { title: dr.titel, melodien: [{ t: dr.titel, s: window.NotenEditor.toText(st), stimme: '', k: st.k }], hinweise: ['Wird klingend gespeichert (für ' + BLAS_TR[dr.inst][0] + ' geschrieben).'] }; }
    return { title: dr.titel, melodien: [{ t: dr.titel, s: dr.text, stimme: '', k: dr.ed.k }], hinweise: [] };
  }
  const r = N.toMelodies(dr.score, { title: dr.titel || dr.score.title || dr.file, stimmen: dr.stimmen });
  return r;
}
function syncBoxHTML(p) {
  const badge = c => `<b style="font-size:1.4em;letter-spacing:.03em;background:#efe9fb;color:#4b2d91;border-radius:8px;padding:2px 10px">${esc(c)}</b>`;
  if (p.sync && p.code) {
    const st = p.syncErr ? `⚠️ ${esc(p.syncErr)} Wird beim nächsten Öffnen nochmal versucht.` : p.codeHash === packHash(p) ? '✓ Aktuell. Änderungen am Paket gehen automatisch an alle, die den Code eingegeben haben (sie bekommen sie beim nächsten Öffnen der App, höchstens einmal pro Stunde).' : '⏳ Änderungen werden übertragen …';
    return `<p class="lead" style="margin:0 0 8px">Code: ${badge(p.code)}</p><p class="lead" style="margin:0 0 10px;font-size:15px">${st}</p>
      <div class="row"><button class="btn small ghost" id="ltSyncDel" type="button">Code löschen</button></div>
      <p class="meta" style="margin:8px 0 0;font-size:13px">Löschen: Neue Schüler können den Code nicht mehr eingeben, wer das Paket schon hat, behält die letzte Fassung. Den Code kannst du nur auf diesem Gerät ändern.</p>`;
  }
  return `<p class="lead" style="margin:0 0 10px;font-size:15px">Gib einen kurzen Code aus, den die Schüler unter „Von meiner Lehrkraft“ eintippen, z. B. <b>7b_blas</b> oder <b>chor_sopran</b>. Änderst du später das Paket (Stücke dazu, ändern, löschen), bekommen alle die neue Fassung automatisch.</p>
    <form class="row" id="ltSyncForm" style="align-items:center"><input type="text" id="ltKlCode" placeholder="z. B. 7b_blas" autocomplete="off" autocapitalize="none" spellcheck="false" style="flex:1;min-width:160px;max-width:240px"><button class="btn small" type="submit" id="ltKlGo">Code anlegen</button></form>
    <details style="margin-top:8px"><summary class="meta" style="cursor:pointer">So funktioniert der Klassen-Code</summary><p class="lead" style="font-size:14px;margin:6px 0 0">Das Paket wird unter dem Code auf dem Webspace der Schule gespeichert (${esc(SYNC.replace(/^https?:\/\//, '').split('/')[0])}). Dort liegen nur die Noten und Titel, keine Namen, kein Fortschritt und keine Schülerdaten. Erlaubt sind Buchstaben, Zahlen und Unterstrich.</p></details>`;
}
/* ---------- Lehrkräfte-Bereich in Ebenen: Musik hinzufügen / Musik löschen / Verwaltung ---------- */
const LT_AREAS = [['sing', 'ar-sing', '🎤 Singen', 'Noten und Liedtexte für den Singtrainer'], ['blas', 'ar-blas', '🎺 Blasinstrument', 'Noten für die Bläserklasse – automatisch in der Stimmung jedes Instruments, dazu Unsere Bigband-Songs'], ['band', 'ar-band', '🎸 Band', 'Songs in Spuren trennen, Leadsheets mit Akkorden'], ['allg', 'ar-allg', '🎼 Musik allgemein', 'Noten für den Bereich Musik allgemein'], ['klav', 'ar-klav', '🎹 Klavier', 'Unsere Klaviersongs: Noten, Aufnahme und Leadsheets für die Gruppe Klavier'], ['drum', 'ar-drum', '🥁 Schlagzeug', 'Unsere Schlagzeug-Songs: Noten und Aufnahme für die Gruppe Schlagzeug']];
const ltPanel = (color, title, text, btns) => `<div class="panel" style="border-color:${color}"><h2>${title}</h2><p class="lead" style="margin:0 0 10px">${text}</p>${btns}</div>`;
const ltBtn = (id, label, color) => `<button class="btn primary" id="${id}" type="button"${color ? ` style="background:${color};border-color:${color}"` : ''}>${label}</button>`;
const ownPacks = () => LK().pakete.filter(p => !p.auto && !p.tmp);
/* Bibliothek: je Stück, in welchem Bereich Noten, Text und Audio bereitstehen */
const LIB_AR = [['sing', '🎤 Singen', ['noten', 'text', 'audio']], ['blas', '🎺 Blasinstrument', ['noten']], ['allg', '🎼 Musik allgemein', ['noten']], ['band', '🎸 Band', ['spuren', 'leadsheet']]];
const LIB_ART = { noten: '🎼 Noten', text: '📝 Text', audio: '🎧 Audio', spuren: '🎚️ Spuren', leadsheet: '🎸 Leadsheet' };
async function libCollect() {
  const lk = LK(), d = MT.db(), map = new Map();
  const add = (titel, ar, art, wo) => { const k = audNorm(titel) || titel; if (!map.has(k)) map.set(k, { titel, has: {}, wo: new Set() }); const e = map.get(k); (e.has[ar] = e.has[ar] || {})[art] = true; if (wo) e.wo.add(wo); };
  const pw = p => 'Paket „' + p.name + '“' + (p.code ? ' (' + p.code + ')' : '');
  lk.pakete.filter(p => !p.tmp).forEach(p => {
    p.stuecke.forEach(st => (st.bereiche.length ? st.bereiche : ['sing', 'blas', 'allg']).forEach(b => add(st.titel, b, 'noten', pw(p))));
    (p.texte || []).forEach(t => add(t.titel, 'sing', 'text', pw(p)));
    (p.audios || []).forEach(a => { const st = p.stuecke.find(x => x.id === a.sid); add(st ? st.titel : a.titel, 'sing', 'audio', pw(p)); });
    (p.akkorde || []).forEach(a => add(a.titel, 'band', 'leadsheet', pw(p)));
  });
  lk.erhalten.filter(x => !lk.pakete.some(p => p.id === x.id)).forEach(x => {
    const wo = 'erhalten: „' + x.name + '“', seen = {};
    d.custom.filter(c => c.lk === x.id && c.lkInfo).forEach(c => { const i = c.lkInfo; if (seen[i.stueck]) return; seen[i.stueck] = 1; (i.bereiche.length ? i.bereiche : ['sing', 'blas', 'allg']).forEach(b => add(i.titel, b, 'noten', wo)); });
    (x.texte || []).forEach(t => add(t.titel, 'sing', 'text', wo));
    (x.audios || []).forEach(a => add(a.titel, 'sing', 'audio', wo));
    (x.akkorde || []).forEach(a => add(a.titel, 'band', 'leadsheet', wo));
  });
  if (LIEDER_URL) {
    const sl = MT.songList ? MT.songList() || [] : [];
    sl.forEach(s => { if (isHidden('chor', s.id)) return; add(s.title, 'sing', 'noten', 'Unsere Lieder'); if (s.aufnahme) add(s.title, 'sing', 'audio', 'Unsere Lieder'); });
    const cl = window.TEXTT && window.TEXTT.chorList ? window.TEXTT.chorList() : null;
    (cl || []).forEach(t => { if (!isHidden('ctext', t.id)) add(t.titel, 'sing', 'text', 'Unsere Lieder'); });
  }
  const sc = SCL();
  const mark = (titel, k, id) => { const e = map.get(audNorm(titel) || titel); if (e) e[k] = id; };
  if (sc && liederRoom()) { await sc.load('lieder').catch(() => {}); sc.lieder().forEach(L => { const wo = 'Unsere Lieder (Lehrerverwaltung)'; if (L.melodien && L.melodien.length) add(L.titel, 'sing', 'noten', wo); if (L.text && L.text.length) add(L.titel, 'sing', 'text', wo); if (L.audio) add(L.titel, 'sing', 'audio', wo); mark(L.titel, 'schul', L.id); }); }
  if (sc && bandPwOn() && sc.bandOpen()) { await sc.load('band').catch(() => {}); const bd = sc.band(); bd.songs.forEach(r => { add(r.titel, 'band', 'spuren', 'Unsere Band-Songs'); mark(r.titel, 'schulBand', r.id); }); bd.ls.forEach(a => add(a.titel, 'band', 'leadsheet', 'Unsere Band-Songs')); }
  if (window.BAND && window.BAND.songs) { try { (await window.BAND.songs()).forEach(s => add(s.titel, s.area === 'sing' ? 'sing' : 'band', s.area === 'sing' ? 'audio' : 'spuren', s.area === 'sing' ? 'Aufnahme auf diesem Gerät' : 'Band-Song auf diesem Gerät')); } catch (e) {} }
  return [...map.values()].sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
}
function ltLibHTML() {
  const f = T.libF || '';
  return `<p class="lead" style="margin:0 0 8px">Alle Stücke auf einen Blick: In welchem Bereich gibt es Noten, Liedtext und Aufnahme? Grau heißt: fehlt noch.</p>
    <div class="row" style="gap:6px;margin:0 0 4px">${[['', 'Alle']].concat(LIB_AR.filter(a => a[0] !== 'band' || window.BAND).map(a => [a[0], a[1]])).map(([k, n]) => `<button type="button" class="btn small${f === k ? ' primary' : ' ghost'}" data-ltlibf="${k}">${n}</button>`).join('')}</div>
    <input type="search" id="ltLibQ" placeholder="🔍 Stück suchen" value="${esc(T.libQ || '')}" style="margin:6px 0 4px;font:600 16px Nunito,sans-serif;padding:10px 12px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink);width:100%">
    <div id="ltLib"><p class="meta">Lade …</p></div>`;
}
async function fillLib() {
  const box = $('#ltLib'); if (!box) return;
  const all = await libCollect(); if (!$('#ltLib')) return;
  const f = T.libF || '', q = audNorm(T.libQ || '');
  const list = all.filter(e => (!f || e.has[f]) && (!q || audNorm(e.titel).includes(q)));
  const chip = (on, label) => `<span style="display:inline-block;border-radius:999px;padding:2px 9px;margin:2px 4px 2px 0;font-size:14px;font-weight:700;${on ? 'background:#dcfce7;color:#166534' : 'background:var(--bg);color:var(--mut);opacity:.6'}">${on ? '✓ ' : ''}${label}</span>`;
  box.innerHTML = list.length ? list.map(e => `<div class="panel" style="margin:8px 0;padding:12px 14px"><b style="font-size:18px">${esc(e.titel)}</b>
      ${LIB_AR.filter(([k]) => e.has[k] && (!f || f === k)).map(([k, n, arts]) => `<div style="margin-top:6px"><small class="meta" style="font-weight:800">${n}</small><br>${arts.map(a => chip(e.has[k][a], LIB_ART[a])).join('')}</div>`).join('')}
      <div class="meta" style="margin-top:6px;font-size:13px">${esc([...e.wo].join(' · '))}</div>${e.schul ? `<div class="row" style="margin-top:6px"><button class="btn small ghost" type="button" data-ltren="${esc(e.schul)}" data-t="${esc(e.titel)}">✏️ Umbenennen</button></div>` : e.schulBand ? `<div class="row" style="margin-top:6px"><button class="btn small ghost" type="button" data-ltrenb="${esc(e.schulBand)}" data-t="${esc(e.titel)}">✏️ Umbenennen</button></div>` : ''}</div>`).join('')
    : `<p class="lead" style="margin:10px 0 0">${all.length ? 'Nichts gefunden.' : 'Noch nichts in der Bibliothek. Unter „Musik hinzufügen“ legst du Noten, Liedtexte und Aufnahmen an.'}</p>`;
  box.querySelectorAll('[data-ltren]').forEach(b => b.onclick = async () => {
    const neu = prompt('Neuer Titel – heißt er wie ein Lied mit Noten, kommt das Audio dorthin:', b.dataset.t); if (!neu || !neu.trim() || neu.trim() === b.dataset.t) return;
    b.disabled = true; b.textContent = 'Benenne um …';
    try { const r = await SCL().renameLied(b.dataset.ltren, neu, p => { if (p === 'sync') b.textContent = 'Gleiche Noten und Audio ab …'; });
      MT.toast(r && r.abgleich ? `Umbenannt in „${neu.trim()}“ – das Audio läuft jetzt mit den Noten mit.` : r && r.merged ? `Das Audio gehört jetzt zu „${neu.trim()}“.` : `Umbenannt in „${neu.trim()}“.`); }
    catch (e) { MT.toast(e.message); }
    fillLib();
  });
  box.querySelectorAll('[data-ltrenb]').forEach(b => b.onclick = async () => {
    const neu = prompt('Neuer Titel des Songs:', b.dataset.t); if (!neu || !neu.trim()) return;
    b.disabled = true; try { await SCL().renameSong(b.dataset.ltrenb, neu); MT.toast('Umbenannt.'); } catch (e) { MT.toast(e.message); } fillLib();
  });
}
// Verwaltung nur für Admin/Master; Benutzerverwaltung für jede Lehrkraft mit ihren Klassen (Martin 17.12.)
const vwOk = () => { try { return !window.KONTO || !KONTO.verwaltungOk || KONTO.verwaltungOk(); } catch (e) { return true; } };
function ltStartHTML() {
  return `<div class="areas" style="grid-template-columns:minmax(0,1fr)">
    ${window.KONTO && window.KONTO.adminHTML ? '<button type="button" style="background:#6d28d9" data-ltsec="klassen"><b>🏫 Meine Klassenverwaltung</b><span>Meine Klassen (5.–10. Klasse) und Gruppen: Mein Lehrplan, Fortschritt, Übungszeiten, Noten der Leistungsnachweise und ihre Planung</span></button>' : ''}
    <button type="button" style="background:#1f7a52" data-ltsec="add"><b>➕ Musik hinzufügen</b><span>Noten, Fotos, Liedtexte, Songs und Leadsheets – für Singen, Blasinstrument, Band oder Musik allgemein</span></button>
    <button type="button" style="background:#0f5e9c" data-ltsec="lib"><b>📚 Bibliothek</b><span>Alle Stücke auf einen Blick: wo es Noten, Liedtext und Aufnahme gibt</span></button>
    <button type="button" style="background:#b42318" data-ltsec="del"><b>🗑️ Musik löschen</b><span>Alles, was du hochgeladen hast, in einer Liste: Noten, Liedtexte, Leadsheets, Audios und Pakete</span></button>
    <button type="button" style="background:#2563c9" data-ltsec="users"><b>👥 Benutzerverwaltung</b><span>${vwOk() ? 'Zugänge für Chor, Band, Bigband und Lehrkräfte' : 'Zugänge für deine Klassen und Gruppen'}: Namen eintippen oder Liste hochladen, Benutzername und Passwort zum Ausdrucken</span></button>
    ${vwOk() ? `<button type="button" style="background:#2f3340" data-ltsec="admin"><b>⚙️ Verwaltung</b><span>Klassen &amp; Gruppen mit Klassen-Codes, Passwörter für dich und deine Schüler, weitere Lehrkräfte</span></button>` : ''}</div>
    <div class="row" style="margin-top:16px"><button class="btn small ghost" id="ltLock">🔒 Sperren</button></div>`;
}
// Auswahl „in welches Klassen-Paket?“ für Noten-Dateien (PDF/MusicXML), selbst schreiben oder KI
function packPickHTML(ar) {
  const pk = ownPacks();
  return `<div class="row" style="align-items:center"><select id="ltPickPack" style="max-width:280px">${pk.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}<option value="">+ Neues Paket …</option></select>
    <input type="text" id="ltPickName" maxlength="60" placeholder="Name, z. B. 6b ${ar === 'blas' ? 'Bläser' : ar === 'sing' ? 'Chor' : 'Musik'} – Advent" style="max-width:260px"${pk.length ? ' hidden' : ''}></div>
    <div class="row" style="margin-top:8px"><button class="btn primary" id="ltPickFile" type="button">📄 Noten-Datei wählen</button><button class="btn" id="ltPickWrite" type="button">✏️ Selbst schreiben</button><button class="btn" id="ltPickKI" type="button">✨ Mit KI</button></div>
    <p class="meta" style="margin:6px 0 0">PDF direkt aus Sibelius oder MusicXML aus jedem Notenprogramm. Danach wählst du Stimmen und Übungsart und gibst das Paket per Klassen-Code, Link, QR-Code oder Datei weiter.</p>`;
}
function chorPackHTML() {
  const cl = window.TEXTT && window.TEXTT.chorList ? window.TEXTT.chorList() : null;
  if (!LIEDER_URL || !cl || !cl.length) return '';
  const pk = ownPacks();
  return `<div class="panel" style="border-color:#1f4580"><h2>🎵 Chorlieder ohne Passwort weitergeben</h2><p class="lead" style="margin:0 0 10px">Leg die Liedtexte der Chorlieder in ein Paket. Wer dein Paket hat (Klassen-Code, Link, QR-Code), lernt sie dann im Texttrainer ohne das Chor-Passwort.</p><div class="row" style="align-items:center"><select id="ltUlPack">${pk.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}<option value="">Neues Paket „Chorlieder“</option></select><button class="btn small primary" id="ltUlAdd" type="button">Chorlieder ins Paket legen</button></div></div>`;
}
// Audio hinzufügen (Singen): Dateien wählen, die App hängt sie am gleichen Titel an die passenden Noten
const audNorm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const audFileTitle = n => String(n || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_]+/g, ' ').replace(/\b(aufnahme|audio|probe|original|final|mix|mp3)\b/gi, ' ').replace(/[\s–-]+$/, '').replace(/\s+/g, ' ').trim();
function audMatches(title) {
  const t = audNorm(title), out = []; if (t.length < 3) return out;
  const packs = LK().pakete.filter(p => !p.tmp);
  packs.forEach(p => p.stuecke.forEach(st => { if (audNorm(st.titel) === t) out.push({ p, st }); }));
  if (!out.length && t.length >= 5) packs.forEach(p => p.stuecke.forEach(st => { const n = audNorm(st.titel); if (n.length >= 5 && (n.startsWith(t) || t.startsWith(n))) out.push({ p, st }); }));
  return out;
}
async function ensureCode(p) {
  if (p.sync && p.code) { if (p.codeHash !== packHash(p)) await pushChanged(); return false; }
  const base = audNorm(p.name.replace(/meine noten/i, 'noten')).slice(0, 16) || 'paket';
  for (let i = 0; i < 4; i++) {
    const code = base + '_' + String(Math.floor(100 + Math.random() * 900));
    try { const h = packHash(p); await syncPost({ code, paket: slim(p) }); p.code = code; p.sync = true; p.codeHash = h; p.syncErr = ''; MT.save(); return true; }
    catch (e) { if (!/gibt es schon/.test(e.message)) throw e; }
  }
  throw new Error('Es konnte kein Klassen-Code angelegt werden. Bitte später noch einmal versuchen.');
}
async function attachAudio(f, p, sid, titel, onp) {
  const neu = await ensureCode(p), id = rid().replace(/[^a-z0-9]/g, '');
  await uploadAudio(p.code, id, f, onp);
  p.audios = p.audios || [];
  if (sid) p.audios.filter(a => a.sid === sid).forEach(a => syncPost({ code: p.code, audioLoeschen: a.id }).catch(() => {}));
  p.audios = p.audios.filter(a => !sid || a.sid !== sid); p.audios.push({ id, sid, titel });
  MT.save(); await pushChanged();
  return neu;
}
/* Schul-Bibliothek (schule.js): Singen-Uploads landen ohne Klassen-Code in „Unsere Lieder“ */
const SCL = () => window.SCHUL || null;
const liederRoomOn = () => !!(LIEDER_URL && SCL() && SCL().on());
const liederRoom = () => !!(liederRoomOn() && SCL().rawKey('lieder'));
const chorHas = titel => (chorTitles() || []).some(x => audNorm(x.title) === audNorm(titel));
function schulLiederHTML() {
  if (!liederRoomOn()) return '';
  if (liederRoom()) return '<div class="panel" style="border-color:#1f4580"><h2>✅ Automatisch in „Unsere Lieder“</h2><p class="lead" style="margin:0">Was du hier hochlädst – Noten schreiben, Foto-Scan, Liedtext und Audio –, erscheint ohne Klassen-Code bei allen Schülern unter „Unsere Lieder“ (mit dem Schüler-Passwort). Gleicher Titel = gleiches Lied: Eine Aufnahme „Bruder Jakob.mp3“ kommt zum Lied „Bruder Jakob“, und die Noten laufen beim Anhören mit.</p></div>';
  return '<div class="panel" style="border-color:#e9a514"><h2>🔑 Einmal das Passwort von „Unsere Lieder“ eintragen</h2><p class="lead" style="margin:0 0 6px">Dann erscheint alles, was du hier hochlädst, automatisch bei allen Schülern unter „Unsere Lieder“ – ohne Klassen-Code.</p></div>' + chorPwHTML();
}
// Noten zum Lied in die Schul-Bibliothek, wenn die Chor-Seite keine hat
async function schulNotenDazu(titel) {
  const sc = SCL(); if (!sc || chorHas(titel)) return false;
  const L = sc.lieder().find(x => sc.norm(x.titel) === sc.norm(titel)); if (L && L.melodien && L.melodien.length) return false;
  const m = audMatches(titel).find(x => x.st.melodien && x.st.melodien.length); if (!m) return false;
  await sc.setNoten(titel, m.st.melodien); return true;
}
// Einmalig: bisherige Singen-Uploads (Meine Noten, Audios bei Klassen-Codes) nach „Unsere Lieder“ übernehmen – nichts wird gelöscht
let migRun = false;
async function migrateSchul() {
  if (migRun || !liederRoom() || !unlocked() || demo()) return; migRun = true;
  const lk = LK(), sc = SCL(); lk.schulMig = Array.isArray(lk.schulMig) ? lk.schulMig : [];
  try {
    const ap = lk.pakete.find(p => p.auto === 'sing');
    if (ap && ap.stuecke.length && !lk.schulMigAuto) { await sc.syncAuto(ap); lk.schulMigAuto = 1; MT.save(); }
    await sc.load('lieder', true);
    const todo = [];
    lk.pakete.filter(p => !p.tmp && p.code && p.sync).forEach(p => (p.audios || []).forEach(a => {
      if (lk.schulMig.includes(a.id)) return;
      const st = p.stuecke.find(x => x.id === a.sid);
      if (!st || !st.bereiche.length || st.bereiche.includes('sing')) todo.push({ p, a, titel: st ? st.titel : a.titel });
    }));
    let n = 0;
    for (const { p, a, titel } of todo) {
      const L = sc.lieder().find(x => sc.norm(x.titel) === sc.norm(titel));
      if (!(L && L.audio)) {
        const r = await fetch(audUrl(p.code, a.id)); if (!r.ok) continue;
        MT.toast(`„${titel}“ wird nach „Unsere Lieder“ übernommen …`);
        await sc.addAudio(titel, await r.blob()); n++;
      }
      await schulNotenDazu(titel).catch(() => {});
      lk.schulMig.push(a.id); MT.save();
    }
    if (n) { MT.toast(n === 1 ? 'Deine bisherige Aufnahme ist jetzt in „Unsere Lieder“.' : `Deine ${n} bisherigen Aufnahmen sind jetzt in „Unsere Lieder“.`); if (MT.view() === 'lkt') renderTeacher(); }
  } catch (e) { console.warn(e); migRun = false; }
}
const AUP = {}; // wartende Dateien ohne passende Noten
function audioPanelHTML() {
  if (liederRoomOn()) {
    let a = '<div class="panel" style="border-color:#1f4580"><h2>🎧 Audio hinzufügen</h2><p class="lead" style="margin:0 0 10px">Einfach Aufnahmen wählen (MP3, M4A, WAV – oder ein Video, dann holt die App den Ton heraus; auch mehrere auf einmal). <b>Der Dateiname ist der Liedtitel</b> – „Bruder Jakob.mp3“ kommt zum Lied „Bruder Jakob“. Die Schüler hören sie unter „Unsere Lieder“ → „🎧 Aufnahme anhören“, auch langsamer.</p>';
    if (!liederRoom()) return a + '<p class="meta" style="margin:0">Bitte oben zuerst das Passwort von „Unsere Lieder“ eintragen.</p></div>';
    a += `<div class="row"><label class="btn primary" for="ltAuFile" tabindex="0" style="background:#2563c9;border-color:#1f4580">🎧 Audios wählen</label><input type="file" id="ltAuFile" accept="audio/*,video/*,.mp3,.m4a,.wav,.ogg,.mp4,.mov" multiple hidden></div><p class="lead" id="ltAuMsg" style="margin:8px 0 0" hidden></p>`;
    const res = T.auRes || [];
    if (res.length) a += '<div class="plist" style="margin-top:10px">' + res.map(r => `<div class="row" style="gap:8px;align-items:flex-start"><span>${r.ok ? '✅' : '⚠️'}</span><span><b>${esc(r.name)}</b><br><small class="meta">${esc(r.text)}</small></span></div>`).join('') + '</div>';
    return a + '</div>';
  }
  let h = '<div class="panel" style="border-color:#1f4580"><h2>🎧 Audio hinzufügen</h2><p class="lead" style="margin:0 0 10px">Einfach Aufnahmen wählen (MP3, M4A, WAV – oder ein Video, dann holt die App den Ton heraus; auch mehrere auf einmal). <b>Heißt die Datei wie ein Stück in deinen Noten</b> – z. B. „Bruder Jakob.mp3“ –, hängt die App sie automatisch dort an. Die Schüler hören sie unter „Von meiner Lehrkraft“ beim Stück, auch langsamer.</p>';
  if (!SYNC) return h + '<p class="meta" style="margin:0">Dafür braucht die App einen eigenen Webspace für Klassen-Codes (Einstellung „syncAdresse“).</p></div>';
  h += `<div class="row"><label class="btn primary" for="ltAuFile" tabindex="0" style="background:#2563c9;border-color:#1f4580">🎧 Audios wählen</label><input type="file" id="ltAuFile" accept="audio/*,video/*,.mp3,.m4a,.wav,.ogg,.mp4,.mov" multiple hidden></div><p class="lead" id="ltAuMsg" style="margin:8px 0 0" hidden></p>`;
  const res = T.auRes || [];
  if (res.length) {
    const opts = LK().pakete.filter(p => !p.tmp).map(p => p.stuecke.map(st => `<option value="${esc(p.id)}|${esc(st.id)}">${esc(st.titel)} (${esc(p.name)})</option>`).join('') + (p.auto ? '' : `<option value="${esc(p.id)}|">Nur die Aufnahme, ins Paket „${esc(p.name)}“</option>`)).join('');
    h += '<div class="plist" style="margin-top:10px">' + res.map(r => r.wait ? `<div class="cust" style="border-color:#e9a514"><div><b>${esc(r.name)}</b><div class="meta">${esc(r.text)}</div></div>${opts ? `<div class="row" style="align-items:center"><select data-auwhere="${esc(r.key)}" style="max-width:300px">${opts}</select><button class="btn small primary" type="button" data-augo="${esc(r.key)}">Hochladen</button><button class="btn small ghost" type="button" data-auskip="${esc(r.key)}">Weglassen</button></div>` : '<p class="meta" style="margin:0">Lege zuerst die Noten an (Noten schreiben, Foto-Scan oder Noten-Datei) und wähle die Aufnahme dann noch einmal.</p>'}</div>`
      : `<div class="row" style="gap:8px;align-items:flex-start"><span>${r.ok ? '✅' : '⚠️'}</span><span><b>${esc(r.name)}</b><br><small class="meta">${esc(r.text)}</small></span></div>`).join('') + '</div>';
  }
  h += '<details class="help" style="margin-top:10px"><summary>Warum steht da ein Klassen-Code?</summary><p class="meta" style="margin:6px 0 0">Audios sind zu groß für Link oder QR-Code. Darum liegt die Aufnahme auf dem Webspace der Schule. Die App deiner Schüler findet sie über den Klassen-Code des Pakets, in dem die Noten liegen. Hat das Paket noch keinen Code, legt die App selbst einen an. Den gibst du deinen Schülern einmal – danach kommen neue Aufnahmen und Noten von allein.</p></details></div>';
  return h;
}
const auSay = t => { const m = $('#ltAuMsg'); if (m) { m.hidden = !t; m.textContent = t || ''; } };
async function auDoOne(f, p, st, titel) {
  const neu = await attachAudio(f, p, st ? st.id : '', titel, pct => auSay(`„${titel}“ wird hochgeladen … ${pct} %`));
  return (st ? `hängt jetzt an den Noten „${st.titel}“` : 'ist als Aufnahme') + ` im Paket „${p.name}“ (Klassen-Code ${p.code})` + (neu ? ' – den Code hat die App gerade angelegt, gib ihn deinen Schülern.' : '.');
}
const isVideo = f => /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm|3gp)$/i.test(f.name);
async function processAudio(files) {
  T.auRes = []; const res = T.auRes;
  for (let f of files) {
    const name = f.name;
    if (isVideo(f)) { try { f = await videoToMp3(f, pct => auSay(`Ton aus „${name}“ wird herausgeholt … ${pct} %`)); } catch (err) { res.push({ name, text: err.message }); continue; } }
    const titel = audFileTitle(f.name) || 'Aufnahme';
    if (liederRoomOn()) {
      if (!liederRoom()) { res.push({ name, text: 'Bitte zuerst das Passwort von „Unsere Lieder“ eintragen.' }); continue; }
      if (f.size > 38e6) { res.push({ name, text: 'Größer als 38 MB. Bitte als MP3 speichern.' }); continue; }
      try {
        const r = await SCL().addAudio(titel, f, p => auSay(p === 'sync' ? `„${titel}“: Noten werden mit der Aufnahme abgeglichen …` : `„${titel}“ wird hochgeladen … ${p} %`));
        const nd = await schulNotenDazu(titel).catch(() => false);
        res.push({ name, ok: true, text: `liegt jetzt in „Unsere Lieder“ bei „${titel}“` + (r && r.abgleich ? ' – die Noten laufen beim Anhören mit.' : chorHas(titel) ? '.' : nd ? ', zusammen mit deinen Noten.' : ' (ohne Noten – mit gleichem Titel kannst du sie jederzeit dazulegen).') });
      } catch (err) { res.push({ name, text: err.message }); }
      continue;
    }
    if (f.size > 25e6) { res.push({ name, text: 'Größer als 25 MB. Bitte als MP3 speichern.' }); continue; }
    const m = audMatches(titel);
    if (!m.length) { const key = rid(); AUP[key] = { f, titel }; const ct = (chorTitles() || []).some(x => audNorm(x.title) === audNorm(titel));
      res.push({ name, key, wait: true, text: ct ? `„${titel}“ ist ein Lied aus „Unsere Lieder“ – dessen Aufnahme kommt über die Chor-Seite. Wenn sie zu deinen eigenen Noten gehört, hier wählen:` : `Keine Noten mit dem Titel „${titel}“ gefunden. Zu welchen Noten gehört die Aufnahme?` }); continue; }
    for (const { p, st } of m) { try { res.push({ name, ok: true, text: await auDoOne(f, p, st, st.titel) }); } catch (err) { res.push({ name, text: err.message }); } }
  }
  auSay(''); renderTeacher();
}
// Video (z. B. Bildschirmaufnahme) → MP3, alles im Browser
async function videoToMp3(file, onp) {
  if (file.size > 600e6) throw new Error('Das Video ist zu groß (über 600 MB). Bitte vorher kürzen.');
  onp && onp(0);
  const ab = await file.arrayBuffer(), c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 44100, 44100);
  let buf; try { buf = await new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); }); }
  catch (e) { throw new Error('Aus diesem Video kann der Browser keinen Ton lesen. MP4 oder MOV (z. B. Bildschirmaufnahme vom iPad) gehen meistens – hat das Video überhaupt Ton?'); }
  if (buf.duration > 20 * 60) throw new Error('Das Video ist länger als 20 Minuten. Bitte vorher kürzen.');
  await loadScript('lib/band/WasmMediaEncoder.min.js');
  const enc = await window.WasmMediaEncoder.createEncoder('audio/mpeg', 'lib/band/mp3.wasm');
  enc.configure({ sampleRate: 44100, channels: 2, bitrate: 128 });
  const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, out = [], step = 1152 * 200;
  for (let i = 0; i < L.length; i += step) {
    out.push(enc.encode([L.subarray(i, i + step), R.subarray(i, i + step)]).slice());
    onp && onp(Math.min(99, Math.round(i / L.length * 100))); await new Promise(r => setTimeout(r, 0));
  }
  out.push(enc.finalize().slice());
  return new File(out, file.name.replace(/\.[a-z0-9]+$/i, '') + '.mp3', { type: 'audio/mpeg' });
}
function bindAudioPanel() {
  const msg = $('#ltAuMsg'), say = t => { if (msg) { msg.hidden = !t; msg.textContent = t || ''; } };
  const res = () => (T.auRes = T.auRes || []);
  const doOne = async (f, p, st, titel) => {
    const neu = await attachAudio(f, p, st ? st.id : '', titel, pct => say(`„${titel}“ wird hochgeladen … ${pct} %`));
    return (st ? `hängt jetzt an den Noten „${st.titel}“` : 'ist als Aufnahme') + ` im Paket „${p.name}“ (Klassen-Code ${p.code})` + (neu ? ' – den Code hat die App gerade angelegt, gib ihn deinen Schülern.' : '.');
  };
  const af = $('#ltAuFile'); if (af) af.onchange = async e => {
    const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
    $('label[for=ltAuFile]').style.pointerEvents = 'none'; await processAudio(files);
  };
  document.querySelectorAll('[data-augo]').forEach(b => b.onclick = async () => {
    const key = b.dataset.augo, w = AUP[key], [pid, sid] = document.querySelector(`[data-auwhere="${key}"]`).value.split('|'), p = LK().pakete.find(x => x.id === pid); if (!w || !p) return;
    const st = p.stuecke.find(x => x.id === sid); b.disabled = true;
    const i = res().findIndex(r => r.key === key);
    try { res()[i] = { name: res()[i].name, ok: true, text: await auDoOne(w.f, p, st, st ? st.titel : w.titel) }; delete AUP[key]; }
    catch (err) { res()[i].text = err.message; }
    say(''); renderTeacher();
  });
  document.querySelectorAll('[data-auskip]').forEach(b => b.onclick = () => { delete AUP[b.dataset.auskip]; T.auRes = res().filter(r => r.key !== b.dataset.auskip); renderTeacher(); });
}
function videoPanelHTML() {
  const v = T.vid;
  let h = '<div class="panel" style="border-color:#0f766e;margin-top:16px"><h2>🎬 Video in Audio umwandeln</h2><p class="lead" style="margin:0 0 10px">Kein Audio, aber ein Video – z. B. eine Bildschirmaufnahme? Die App holt den Ton als MP3 heraus, alles auf diesem Gerät. Danach wählst du, wohin er soll.</p>';
  if (!v) return h + '<div class="row"><label class="btn primary" for="ltVidFile" tabindex="0" style="background:#0f766e;border-color:#0f766e">🎬 Video wählen</label><input type="file" id="ltVidFile" accept="video/*,.mp4,.mov,.m4v,.webm" hidden></div><p class="lead" id="ltVidMsg" style="margin:8px 0 0" hidden></p><p class="ferr" id="ltVidErr" hidden></p></div>';
  return h + `<p style="margin:0 0 8px">✅ Ton herausgeholt <small class="meta">${(v.file.size / 1e6).toFixed(1)} MB</small></p>
    <div class="form" style="margin:0 0 8px"><label>Titel – <span class="meta">heißt er wie ein Lied mit Noten, kommt das Audio dorthin</span> <input type="text" id="ltVidName" maxlength="60" value="${esc(audFileTitle(v.file.name))}" placeholder="z. B. Bruder Jakob"></label></div><p style="margin:0 0 8px"><b>Wohin soll das Audio?</b></p>
    <div class="row"><button class="btn primary" type="button" id="ltVidSing" style="background:#e5484d;border-color:#e5484d">🎤 Singen – zu den Noten</button>${window.BAND ? '<button class="btn primary" type="button" id="ltVidBand" style="background:#2a5aa8;border-color:#2a5aa8">🎸 Band – Spuren trennen</button>' : ''}<button class="btn" type="button" id="ltVidSave">💾 Nur als MP3 speichern</button><button class="btn ghost" type="button" id="ltVidX">Abbrechen</button></div></div>`;
}
function ltAddHTML() {
  if (!T.area) return `<p class="lead" style="margin:0 0 10px">Für welchen Bereich?</p><div class="areas" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${LT_AREAS.filter(a => (a[0] !== 'band' || window.BAND) && (a[0] !== 'klav' || window.KLAVSONGS) && (a[0] !== 'drum' || window.DRUMSONGS)).map(([k, cls, t, d]) => `<button type="button" class="${cls}" data-ltarea="${k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>` + videoPanelHTML();
  const ar = T.area, zn = ar === 'sing' ? 'Singen' : 'Blasinstrument';
  let h = '';
  if (ar === 'sing') h += schulLiederHTML();
  if (ar === 'blas' && window.BIGBAND && SCL() && SCL().on()) h += ltPanel('#2c6e9e', '🎺 Unsere Bigband-Songs', 'Je Song Noten (PDF oder Fotos, eine Datei je Stimme), eine Aufnahme und ein Leadsheet hochladen. Angemeldete Schüler der Gruppe <b>Bigband</b> sehen alles automatisch – ohne Klassen-Code. Die Akkorde erscheinen in der Stimmung ihres Instruments.', ltBtn('ltBig', '🎺 Bigband-Songs öffnen', '#2c6e9e'));
  // Klavier/Schlagzeug (Martin 9.12.): Songs für die Gruppe – sichtbar nur für angemeldete Schüler dieser Gruppe
  if (ar === 'klav' || ar === 'drum') {
    const G = ar === 'klav' ? ['#1f6f8b', '🎹 Unsere Klaviersongs', 'Klavier', 'ltKls', '🎹 Klaviersongs öffnen'] : ['#24508f', '🥁 Unsere Schlagzeug-Songs', 'Schlagzeug', 'ltDrs', '🥁 Schlagzeug-Songs öffnen'];
    return SCL() && SCL().on() ? ltPanel(G[0], G[1], `Je Song Noten (PDF oder Fotos), eine Aufnahme zum Mitspielen und auf Wunsch ein Leadsheet mit Akkorden hochladen. Angemeldete Schüler der Gruppe <b>${G[2]}</b> sehen alles automatisch – ohne Klassen-Code. Die Gruppe vergibst du in der Benutzerverwaltung.`, ltBtn(G[3], G[4], G[0]))
      : '<p class="lead">Dafür braucht die App einen Webspace (Einstellung „syncAdresse“ in einstellungen.js).</p>';
  }
  if (ar === 'sing' || ar === 'blas') {
    h += ltPanel('#0e7c86', '✏️ Noten schreiben', `Noten selbst setzen wie in einem Notensatzprogramm – mit Finger, Apple Pencil oder auf der Klaviatur. Danach stehen sie auf diesem Gerät unter „Von meiner Lehrkraft“ (${zn})${ar === 'blas' ? ' – du wählst, für welches Instrument du sie geschrieben hast' : ''}.`, ltBtn('ltWriteNew', '🎹 Noten schreiben', '#0e7c86'));
    h += ltPanel('#c2410c', '📷 Foto oder Scan', 'Handyfoto oder Scan einer Notenseite – die App erkennt Noten und Liedtext (dauert etwa 1 Minute pro Seite). Du prüfst im Notenspieler und übernimmst die Noten.', ltBtn('ltScan', '📷 Foto oder Scan erkennen', '#c2410c'));
  }
  if (ar === 'sing') h += ltPanel('#7c3aed', '📝 Liedtext für den Texttrainer', 'Noten-PDF oder MusicXML hochladen – die App holt den Liedtext für jede Stimme heraus. Die Schüler lernen ihn Zeile für Zeile auswendig (unter „Unsere Lieder“ → „Texttrainer“).', ltBtn('ltTxNew', '📝 Liedtext hinzufügen', '#7c3aed')) + audioPanelHTML() + chorPackHTML();
  if (ar === 'band') {
    h += ltPanel('#2563c9', '🎧 Audio hinzufügen', 'MP3, M4A, WAV oder ein Video wählen – die App trennt den Song auf diesem Gerät in 6 Spuren (Gesang, Schlagzeug, Bass, Gitarre, Klavier, Rest). Er kommt zu deinen Band-Songs. Mehrere Songs wählen die Schüler im Band-Bereich aus einer Liste.', '<label class="btn primary" for="ltBandAud" tabindex="0" style="background:#2563c9;border-color:#1f4580">🎧 Audio wählen und trennen</label><input type="file" id="ltBandAud" accept="audio/*,video/*,.mp3,.m4a,.wav,.aac,.aif,.aiff,.flac,.mp4,.mov" hidden>');
    h += ltPanel('#2a5aa8', '🎸 Meine Band-Songs', 'Fertig getrennte Songs anhören, umbenennen und als Song-Datei an die Schüler weitergeben.', ltBtn('ltBand', '🎸 Band-Songs öffnen', '#2a5aa8'));
    h += ltPanel('#2a5aa8', '🎼 Leadsheet mit Akkorden', 'Foto, PDF oder Text mit Akkorden – die App erkennt Text und Akkorde, die Schüler können transponieren. Leadsheets reisen in deinen Klassen-Paketen.', ltBtn('ltLsNew', '+ Leadsheet hinzufügen', '#2a5aa8'));
    h += ltPanel('#2a5aa8', '🎬 Video zum Üben (YouTube)', 'YouTube-Link einfügen – die Schüler sehen das Video in „Unsere Band-Songs“, können es langsamer oder schneller stellen und Stellen wiederholen.', ltBtn('ltVidNew', '+ YouTube-Video hinzufügen', '#2a5aa8'));
  } else h += ltPanel('#1f4580', '📦 Noten für eine Klasse oder Gruppe', `Noten in ein Klassen-Paket legen – sie erscheinen bei deinen Schülern im Bereich <b>${esc(AREA_NAME[ar])}</b> unter „Von meiner Lehrkraft“.`, packPickHTML(ar));
  if (ar !== 'band') h += ltPanel('var(--line)', '🎵 Notenspieler', 'Noten öffnen und anhören: Takt antippen und ab dort spielen, Stimmen einzeln oder zusammen, Tempo und Klang wählen, als MIDI oder MusicXML speichern.', '<button class="btn" id="ltPlayer" type="button">Notenspieler öffnen</button>');
  return h;
}
/* Musik löschen: alles in einer Liste */
const DEL_F = [['', 'Alle'], ['noten', '🎼 Noten'], ['text', '📝 Liedtexte'], ['ls', '🎸 Leadsheets'], ['audio', '🎧 Audios'], ['pk', '📦 Pakete']];
function ltDelHTML() {
  const lk = LK(), d = MT.db(), f = T.delF || '', show = k => !f || f === k;
  const row = (label, meta, btn) => `<div class="row" style="justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid var(--line);padding:6px 0"><span>${label}${meta ? `<br><small class="meta">${meta}</small>` : ''}</span>${btn}</div>`;
  const del = (attr, val, label = '🗑️ Löschen') => `<button class="btn small ghost" ${attr}="${esc(val)}" type="button">${label}</button>`;
  const sec = (title, body, empty) => `<div class="panel"><h2>${title}</h2>${body || `<p class="meta" style="margin:0">${empty}</p>`}</div>`;
  const recv = lk.erhalten.filter(x => !lk.pakete.some(p => p.id === x.id));
  let h = `<p class="lead" style="margin:0 0 8px">Löschen wirkt auf diesem Gerät. Steht etwas in einem Klassen-Paket mit Klassen-Code, bekommen deine Schüler die Änderung automatisch – bei Link, QR-Code oder Datei erst, wenn du das Paket neu teilst.</p>
    <div class="row" style="gap:6px;margin:0 0 4px">${DEL_F.map(([k, n]) => `<button type="button" class="btn small${f === k ? ' primary' : ' ghost'}" data-ltdelf="${k}">${n}</button>`).join('')}</div>`;
  if (show('noten')) {
    let b = '';
    lk.pakete.filter(p => !p.tmp).forEach(p => p.stuecke.forEach(st => { b += row(esc(st.titel), `${p.auto ? 'Meine Noten' : 'Paket „' + esc(p.name) + '“'} · ${esc(st.bereiche.map(x => AREA_NAME[x]).join(', '))} · ${st.melodien.length} ${st.melodien.length === 1 ? 'Stimme' : 'Stimmen'}`, del('data-ltdst', p.id + '|' + st.id)); }));
    recv.forEach(pk => { const by = {}; d.custom.filter(c => c.lk === pk.id && c.lkInfo).forEach(c => { (by[c.lkInfo.stueck] = by[c.lkInfo.stueck] || []).push(c); });
      Object.entries(by).forEach(([sid, cs]) => { b += row(esc(cs[0].lkInfo.titel), 'erhalten: „' + esc(pk.name) + '“ · nur auf diesem Gerät', del('data-ltmdel', pk.id + '|' + sid)); }); });
    h += sec('🎼 Noten', b, 'Noch keine Noten.');
  }
  if (show('text')) {
    let b = '';
    ownPacks().forEach(p => (p.texte || []).forEach((t, i) => { b += row(esc(t.titel), 'Liedtext · Paket „' + esc(p.name) + '“', del('data-ltulrm', p.id + '|' + i)); }));
    recv.forEach(x => (x.texte || []).forEach((t, i) => { b += row(esc(t.titel), 'Liedtext · erhalten: „' + esc(x.name) + '“', del('data-ltulrx', x.id + '|' + i)); }));
    if (LIEDER_URL) { const cl = window.TEXTT && window.TEXTT.chorList ? window.TEXTT.chorList() : null;
      b += cl ? cl.map(t => row(isHidden('ctext', t.id) ? `<s>${esc(t.titel)}</s>` : esc(t.titel), 'Unsere Chorlieder (Texttrainer) · wird ausgeblendet, nicht gelöscht', ltHideBtn('ctext', t.id))).join('')
        : '<p class="meta" style="margin:8px 0 0">Die eingebauten Chorlieder erscheinen hier, sobald du sie im Texttrainer einmal mit dem Chor-Passwort freigeschaltet hast. <a href="#" id="ltUlTx">Texttrainer öffnen</a></p>'; }
    h += sec('📝 Liedtexte', b, 'Noch keine Liedtexte.');
  }
  if (show('ls') && window.BAND) {
    let b = '';
    ownPacks().forEach(p => (p.akkorde || []).forEach(a => { b += row(esc(a.titel), 'Leadsheet · Paket „' + esc(p.name) + '“', del('data-ltdak', p.id + '|' + a.id)); }));
    recv.forEach(x => (x.akkorde || []).forEach(a => { b += row(esc(a.titel), 'Leadsheet · erhalten: „' + esc(x.name) + '“', del('data-ltdakx', x.id + '|' + a.id)); }));
    h += sec('🎸 Leadsheets', b, 'Noch keine Leadsheets.');
  }
  if (show('audio')) { let b = ''; ownPacks().forEach(p => (p.audios || []).forEach(a => { const st = p.stuecke.find(x => x.id === a.sid); b += row(esc(a.titel), '🎧 Aufnahme' + (st ? ' zu „' + esc(st.titel) + '“' : '') + ' · Paket „' + esc(p.name) + '“' + (p.code ? ' (' + esc(p.code) + ')' : ''), del('data-ltdaud', p.id + '|' + a.id)); }));
    if (b) h += sec('🎧 Aufnahmen bei den Noten', b, ''); }
  if (show('audio') && window.BAND && window.BAND.songs) h += `<div class="panel"><h2>🎧 Audios (Band-Songs und Aufnahmen)</h2><div id="ltDelAudio"><p class="meta" style="margin:0">Lade …</p></div></div>`;
  if (show('audio') && LIEDER_URL) { const ct = chorTitles();
    h += sec('🎵 Unsere Lieder – Mitsingen', ct ? ct.map(x => row(isHidden('chor', x.id) ? `<s>${esc(x.title)}</s>` : esc(x.title), (Array.isArray(x.voices) ? x.voices.length + ' Stimmen · ' : '') + 'wird ausgeblendet, nicht gelöscht', ltHideBtn('chor', x.id))).join('') : '', ct ? 'Noch keine Chorstücke.' : 'Lade Chorstücke …'); }
  const sc = SCL();
  if ((show('noten') || show('text') || show('audio')) && liederRoom()) {
    const ls = sc.lieder(), part = (L, k, label) => `<button class="btn small ghost" data-ltsl="${esc(L.id)}|${k}" type="button">🗑️ ${label}</button>`;
    h += sec('🎵 Unsere Lieder – aus der Lehrerverwaltung', ls.map(L => row(esc(L.titel), [L.melodien && L.melodien.length ? '🎼 Noten' : '', L.text && L.text.length ? '📝 Liedtext' : '', L.audio ? '🎧 Audio' + (L.audio.mb ? ' (' + L.audio.mb + ' MB)' : '') : ''].filter(Boolean).join(' · ') + ' · bei allen Schülern',
      `<span class="row" style="gap:4px">${L.melodien && L.melodien.length && show('noten') ? part(L, 'noten', 'Noten') : ''}${L.text && L.text.length && show('text') ? part(L, 'text', 'Text') : ''}${L.audio && show('audio') ? part(L, 'audio', 'Audio') : ''}</span>`)).join(''), sc.R.lieder.state === 'loading' ? 'Lade …' : 'Noch nichts hochgeladen.');
  }
  if ((show('ls') || show('audio')) && bandPwOn() && sc.bandOpen()) {
    const bd = sc.band();
    h += sec('🎸 Unsere Band-Songs', (show('audio') ? bd.songs.map(r => row('🎵 ' + esc(r.titel), 'Song mit Spuren · ' + r.mb + ' MB · bei allen Schülern', del('data-ltsb', 'song|' + r.id))).join('') : '') + (show('ls') ? bd.ls.map(a => row('🎼 ' + esc(a.titel), 'Leadsheet · bei allen Schülern', del('data-ltsb', 'ls|' + a.id))).join('') : ''), 'Noch nichts hochgeladen.');
  }
  if ((show('noten') || show('audio') || show('ls')) && window.BIGBAND && sc && sc.bigOpen && sc.bigOpen()) {
    if (sc.R.bigband.state === 'idle') sc.load('bigband').then(() => { if (T.sec === 'del') window.LK.rerender(); }).catch(() => {});
    const bb = sc.bigband().songs, bpart = (s, k, label, fid) => `<button class="btn small ghost" data-ltbig="${esc(s.id)}|${k}|${esc(fid || '')}" type="button">🗑️ ${esc(label)}</button>`;
    h += sec('🎺 Unsere Bigband-Songs', bb.map(s => row(esc(s.titel), [(s.noten || []).length ? '🎼 ' + s.noten.length + ' Stimmen' : '', s.audio ? '🎧 Aufnahme' : '', s.ls ? '🎸 Leadsheet' : ''].filter(Boolean).join(' · ') + ' · Gruppe Bigband',
      `<span class="row" style="gap:4px">${show('noten') ? (s.noten || []).map(n => bpart(s, 'noten', n.name, n.id)).join('') : ''}${s.audio && show('audio') ? bpart(s, 'audio', 'Aufnahme') : ''}${s.ls && show('ls') ? bpart(s, 'ls', 'Leadsheet') : ''}${!f ? bpart(s, '', 'Ganzer Song') : ''}</span>`)).join(''), 'Noch nichts hochgeladen.');
  }
  // Unsere Klaviersongs / Schlagzeug-Songs (gleich aufgebaut wie Bigband)
  if ((show('noten') || show('audio') || show('ls')) && sc && sc.adm) [['klavier', '🎹 Unsere Klaviersongs', 'Klavier', 'KLAVSONGS'], ['schlagzeug', '🥁 Unsere Schlagzeug-Songs', 'Schlagzeug', 'DRUMSONGS']].forEach(([room, titel, grp, glob]) => {
    if (!window[glob] || !sc.adm(room).open()) return;
    if (sc.R[room].state === 'idle') sc.load(room).then(() => { if (T.sec === 'del') window.LK.rerender(); }).catch(() => {});
    const apart = (x, k, label, fid) => `<button class="btn small ghost" data-ltadm="${room}|${esc(x.id)}|${k}|${esc(fid || '')}" type="button">🗑️ ${esc(label)}</button>`;
    h += sec(titel, sc.adm(room).songs().map(x => row(esc(x.titel), [(x.noten || []).length ? '🎼 ' + x.noten.length + ' Noten' : '', x.audio ? '🎧 Aufnahme' : '', x.ls ? '🎸 Leadsheet' : ''].filter(Boolean).join(' · ') + ' · Gruppe ' + grp,
      `<span class="row" style="gap:4px">${show('noten') ? (x.noten || []).map(n => apart(x, 'noten', n.name, n.id)).join('') : ''}${x.audio && show('audio') ? apart(x, 'audio', 'Aufnahme') : ''}${x.ls && show('ls') ? apart(x, 'ls', 'Leadsheet') : ''}${!f ? apart(x, '', 'Ganzer Song') : ''}</span>`)).join(''), 'Noch nichts hochgeladen.');
  });
  if (show('pk')) h += sec('📦 Ganze Pakete', lk.pakete.filter(p => !p.tmp).map(p => row(`<b>${esc(p.name)}</b>`, `${p.stuecke.length} ${p.stuecke.length === 1 ? 'Stück' : 'Stücke'}${p.texte && p.texte.length ? ' · ' + p.texte.length + ' Liedtext' + (p.texte.length === 1 ? '' : 'e') : ''}${p.akkorde && p.akkorde.length ? ' · ' + p.akkorde.length + ' Leadsheet' + (p.akkorde.length === 1 ? '' : 's') : ''}${p.code ? ' · Klassen-Code ' + esc(p.code) : ''}`, del('data-ltdpk', p.id, '🗑️ Paket löschen'))).join('') + recv.map(x => row(`<b>${esc(x.name)}</b>`, 'erhalten' + (x.zeit ? ' am ' + esc(x.zeit.split('-').reverse().join('.')) : '') + ' · nur auf diesem Gerät', del('data-ltdrx', x.id, '🗑️ Entfernen'))).join(''), 'Noch kein Paket.');
  return h;
}
function ltHideBtn(kind, id) { return isHidden(kind, id) ? (ausList().includes(kind + ':' + id) ? `<button class="btn small" data-ltshow="${esc(kind)}|${esc(id)}" type="button">👁️ Wieder zeigen</button>` : '<small class="meta">ausgeblendet (Paket)</small>') : `<button class="btn small ghost" data-lthide="${esc(kind)}|${esc(id)}" type="button">🗑️ Ausblenden</button>`; }
async function fillAudio() {
  const box = $('#ltDelAudio'); if (!box) return;
  let list = []; try { list = await window.BAND.songs(); } catch (e) {}
  if (!$('#ltDelAudio')) return;
  box.innerHTML = list.length ? list.map(s => `<div class="row" style="justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid var(--line);padding:6px 0"><span>${esc(s.titel)}<br><small class="meta">${s.area === 'sing' ? '🎙️ Aufnahme zum Mitsingen' : '🎸 Band-Song'} · ${s.stems.length} Spuren · ${(s.stems.reduce((a, x) => a + x.blob.size, 0) / 1e6).toFixed(1)} MB</small></span><button class="btn small ghost" data-ltdau="${esc(s.id)}" type="button">🗑️ Löschen</button></div>`).join('') + '<p class="meta" style="margin:8px 0 0">Song-Dateien, die du schon weitergegeben hast, bleiben bei den Schülern.</p>' : '<p class="meta" style="margin:0">Noch keine Audios auf diesem Gerät.</p>';
  box.querySelectorAll('[data-ltdau]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } try { await window.BAND.delSong(b.dataset.ltdau); MT.toast('Gelöscht.'); } catch (e) { MT.toast('Das hat nicht geklappt.'); } fillAudio(); });
}
/* Verwaltung */
const bandPwOn = () => !!(window.BAND && SCL() && SCL().on());
const bandNote = () => { try { return localStorage.getItem('mtBandPwNotiz') || ''; } catch (e) { return ''; } };
function bandPwHTML() {
  if (!bandPwOn()) return '';
  if (window.KONTO && window.KONTO.aktiv()) return '<div class="panel" style="border-color:#1f4580"><h2>🔑 Schüler-Zugänge</h2><p class="lead" style="margin:0 0 8px">Schüler melden sich jetzt mit eigenem Benutzernamen und Code an – die gemeinsamen Passwörter für „Unsere Lieder“ und „Unsere Band-Songs“ brauchen sie in der App nicht mehr.</p><button class="btn primary" type="button" data-ltsec="users">👥 Zur Benutzerverwaltung</button></div>';
  const n = bandNote(), open = SCL().bandOpen();
  return `<div class="panel" id="ltBandPw" style="border-color:#2a5aa8"><h2>🎸 Band-Passwort für „Unsere Band-Songs“</h2>
    <p class="lead" style="margin:0 0 8px">Schüler öffnen „Unsere Band-Songs“ (Songs mit Spuren und Leadsheets) nur mit diesem Passwort. Was du im Band-Bereich hochlädst, erscheint dort automatisch – ohne Klassen-Code.</p>
    ${open ? `${n ? `<div class="row" style="align-items:center"><b id="ltBandPwT" style="font-size:20px;letter-spacing:1px">••••••••</b><button class="btn small" id="ltBandPwShow" type="button">👁️ Zeigen</button></div>` : '<p class="meta" style="margin:0">✓ Auf diesem Gerät eingetragen.</p>'}
      <details class="help" style="margin-top:10px"><summary>Neues Band-Passwort für alle festlegen</summary><p class="meta" style="margin:6px 0">Gilt sofort. Schüler, die schon drin sind, bleiben drin. Andere Lehrkräfte tragen danach das neue Passwort hier ein.</p>
        <form class="row" id="ltBandNeuForm" style="align-items:center"><input type="text" id="ltBandNeuIn" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="z. B. Rockband" style="flex:1;min-width:160px;max-width:280px"><button class="btn primary" id="ltBandNeuGo" type="submit">Festlegen</button></form></details>`
    : `<p class="meta" style="margin:0 0 6px">Trag das Band-Passwort ein. Gibt es noch keines, legst du es damit für alle fest.</p>
      <form class="row" id="ltBandPwForm" style="align-items:center"><input type="text" id="ltBandPwIn" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Band-Passwort" style="flex:1;min-width:160px;max-width:280px"><button class="btn primary" id="ltBandPwGo" type="submit">Speichern</button></form>`}
    <p class="ferr" id="ltBandErr" hidden></p></div>`;
}
function bindBandPw() {
  const sc = SCL(), er = $('#ltBandErr'), fail = m => { if (er) { er.textContent = m; er.hidden = false; } };
  const sh = $('#ltBandPwShow'); if (sh) sh.onclick = () => { const t = $('#ltBandPwT'); if (t.dataset.on) { t.textContent = '••••••••'; delete t.dataset.on; sh.textContent = '👁️ Zeigen'; } else { t.textContent = bandNote(); t.dataset.on = 1; sh.textContent = 'Verbergen'; } };
  const f = $('#ltBandPwForm'); if (f) f.onsubmit = async e => {
    e.preventDefault(); const pw = $('#ltBandPwIn').value.trim(), b = $('#ltBandPwGo'); if (!pw) return;
    if (pw.length < 4) return fail('Bitte mindestens 4 Zeichen.');
    b.disabled = true; b.textContent = 'Prüfe …';
    try {
      let neu = false;
      try { await sc.bandUnlock(pw); } catch (x) { if (!/noch kein Passwort/.test(x.message)) throw x; await sc.bandSetPw(pw); neu = true; }
      try { localStorage.setItem('mtBandPwNotiz', pw); } catch (x) {}
      MT.toast(neu ? 'Band-Passwort festgelegt – gib es deinen Schülern.' : 'Band-Passwort eingetragen.'); renderTeacher();
    } catch (x) { fail(x.message); b.disabled = false; b.textContent = 'Speichern'; }
  };
  const nf = $('#ltBandNeuForm'); if (nf) nf.onsubmit = async e => {
    e.preventDefault(); const pw = $('#ltBandNeuIn').value.trim(), b = $('#ltBandNeuGo'); if (pw.length < 4) return fail('Bitte mindestens 4 Zeichen.');
    b.disabled = true; b.textContent = 'Speichere …';
    try { await sc.bandSetPw(pw); MT.toast('Neues Band-Passwort gilt ab sofort für alle.'); renderTeacher(); } catch (x) { fail(x.message); b.disabled = false; b.textContent = 'Festlegen'; }
  };
}
function ltAdminHTML() {
  const lk = LK(), link = location.origin + location.pathname.replace(/index\.html$/, '') + '#lehrkraft';
  return `<div class="panel" style="border-color:#1f4580"><h2>👥 Klassen &amp; Gruppen</h2>
      <p class="lead" style="margin:0 0 10px">Jede Klasse oder Gruppe bekommt ein eigenes <b>Übungspaket</b> mit eigenem <b>Klassen-Code</b> (z. B. <b>6b_blas</b>, <b>chor_sopran</b>). Die Schüler tippen den Code einmal ein – Änderungen am Paket bekommen sie danach automatisch.</p>
      <div class="row"><input type="text" id="ltNewName" maxlength="60" placeholder="Name, z. B. 6b Bläser" style="max-width:280px"><button class="btn primary" id="ltNew">+ Neue Klasse/Gruppe</button></div>
      <div class="plist" style="margin-top:10px">${ownPacks().map(p => `<div class="cust"><div><b>${esc(p.name)}</b><div class="meta">${p.code ? 'Klassen-Code <b>' + esc(p.code) + '</b> · ' : 'noch kein Klassen-Code · '}${p.stuecke.length} ${p.stuecke.length === 1 ? 'Stück' : 'Stücke'}${p.texte && p.texte.length ? ' · ' + p.texte.length + (p.texte.length === 1 ? ' Liedtext' : ' Liedtexte') : ''}${p.akkorde && p.akkorde.length ? ' · ' + p.akkorde.length + ' Leadsheet' + (p.akkorde.length === 1 ? '' : 's') : ''}${p.audios && p.audios.length ? ' · ' + p.audios.length + ' Audio' + (p.audios.length === 1 ? '' : 's') : ''}</div></div><div class="row"><button class="btn small primary" data-ltopen="${esc(p.id)}">Bearbeiten &amp; teilen</button></div></div>`).join('') || '<p class="lead" style="margin:0">Noch keine Klasse/Gruppe.</p>'}</div>
      <div class="row" style="margin-top:12px"><label class="btn small ghost" for="ltImport" tabindex="0">Paket-Datei zum Bearbeiten öffnen</label><input type="file" id="ltImport" accept=".json,application/json" hidden></div>
      <p class="meta" style="margin:8px 0 0">Pakete liegen nur auf diesem Gerät. Tipp: im Paket mit „Datei speichern“ in deinem ByCS Drive sichern.</p></div>
    ${chorPwHTML().replace('🔑 Passwort für „Unsere Lieder“', bandPwOn() ? '🔑 Schüler-Passwort für „Unsere Lieder“' : '🔑 Schüler-Passwort für „Unsere Lieder“ und Band')}
    ${bandPwHTML()}
    <div class="panel" style="border-color:#e9a514"><h2>🔐 Mein Lehrkräfte-Passwort</h2>
      <p class="lead" style="margin:0 0 8px">Gilt nur für den Lehrkräfte-Bereich auf diesem Gerät.</p>
      <div class="form"><label>Bisheriges Passwort <input type="password" id="ltPwOld" autocomplete="current-password"></label><label>Neues Passwort (mind. 6 Zeichen) <input type="password" id="ltPwNew" autocomplete="new-password"></label><label>Neues Passwort noch einmal <input type="password" id="ltPwNew2" autocomplete="new-password"></label>
      <p class="ferr" id="ltPwChgErr" hidden></p><div class="row"><button class="btn primary" id="ltPwChg" type="button">Passwort ändern</button><button class="btn small ghost" id="ltRecNew" type="button">Neuen Wiederherstellungscode erzeugen</button></div></div></div>
    <div class="panel"><h2>🧑‍🏫 Weitere Lehrkräfte</h2>
      <p class="lead" style="margin:0 0 10px">Es gibt keine Benutzerkonten und keinen Server mit Namen. Jede Lehrkraft öffnet diesen Link auf ihrem eigenen Gerät und legt dort ihr eigenes Passwort fest – du musst nichts verwalten.</p>
      <div class="row" style="align-items:center"><input type="text" readonly value="${esc(link)}" id="ltLkLink" style="flex:1;min-width:200px;max-width:360px"><button class="btn small" id="ltLkCopy" type="button">Link kopieren</button></div></div>
    <div class="panel"><h2>🧑‍🎓 Schüler</h2>
      <p class="lead" style="margin:0">Schüler brauchen kein Konto und – außer für „Unsere Lieder“ und „Unsere Band-Songs“ – kein Passwort. Ihr Profil und Fortschritt bleiben auf ihrem eigenen Gerät. Beim Gerätewechsel: <b>Erfolge → Fortschritt übertragen</b> (QR-Code oder Datei). Auf Leihgeräten wird nichts gespeichert.</p></div>
    <div class="row" style="margin-top:12px"><button class="btn small ghost" id="ltLock">🔒 Sperren</button></div>`;
}
function bindLevels() {
  const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };
  const top = () => window.scrollTo(0, 0);
  document.querySelectorAll('[data-ltsec]').forEach(b => b.onclick = () => { T.sec = b.dataset.ltsec; T.area = null; if (window.KONTO && KONTO.subClose) KONTO.subClose(); renderTeacher(); top(); });
  document.querySelectorAll('[data-ltarea]').forEach(b => b.onclick = () => { T.area = b.dataset.ltarea; T.auRes = null; renderTeacher(); top(); });
  document.querySelectorAll('[data-ltdelf]').forEach(b => b.onclick = () => { T.delF = b.dataset.ltdelf; renderTeacher(); });
  on('ltLsNew', () => { if (window.BAND) window.BAND.editLs({}); });
  on('ltVidNew', () => { if (window.BAND && window.BAND.openVideos) window.BAND.openVideos(); else MT.show('bandlk'); });
  const sel = $('#ltPickPack'); if (sel) sel.onchange = () => { $('#ltPickName').hidden = !!sel.value; };
  const pick = mode => { const lk = LK(); let p = sel.value && lk.pakete.find(x => x.id === sel.value);
    if (!p) { const name = ($('#ltPickName').value || '').trim() || 'Übungspaket ' + (lk.pakete.length + 1); p = { id: rid(), name, stuecke: [] }; lk.pakete.push(p); MT.save(); }
    T.open = p.id; T.draft = null; T.preArea = T.area;
    if (mode === 'write') { startEdit(); setTimeout(() => { const e = $('#ltEditor'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300); return; }
    if (mode === 'ki') { T.draft = { kind: 'ki', wish: '', answer: '' }; renderTeacher(); return; }
    renderTeacher(); const fi = $('#ltFile'); if (fi) fi.click(); };
  on('ltPickFile', () => pick('file')); on('ltPickWrite', async () => { try { await loadScript('noteneditor.js'); } catch (e) {} pick('write'); }); on('ltPickKI', () => pick('ki'));
  const confirm2 = (b, fn) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } fn(); renderTeacher(); MT.toast('Gelöscht.'); };
  document.querySelectorAll('[data-ltdst]').forEach(b => b.onclick = () => confirm2(b, () => { const [pid, sid] = b.dataset.ltdst.split('|'), p = LK().pakete.find(x => x.id === pid); if (!p) return;
    if (p.auto) return removeFromModules(pid, sid);
    p.stuecke = p.stuecke.filter(st => st.id !== sid); MT.save(); pushChanged(); }));
  document.querySelectorAll('[data-ltdak]').forEach(b => b.onclick = () => confirm2(b, () => { const [pid, id] = b.dataset.ltdak.split('|'); window.LK.akkorde.remove(pid, id); }));
  document.querySelectorAll('[data-ltdakx]').forEach(b => b.onclick = () => confirm2(b, () => { const [pid, id] = b.dataset.ltdakx.split('|'), x = LK().erhalten.find(y => y.id === pid); if (x && x.akkorde) { x.akkorde = x.akkorde.filter(a => a.id !== id); MT.save(); } }));
  document.querySelectorAll('[data-ltdpk]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich? (vorher als Datei sichern)'; return; }
    const lk = LK(), p = lk.pakete.find(x => x.id === b.dataset.ltdpk); if (!p) return; lk.pakete = lk.pakete.filter(x => x !== p); if (p.auto) removePackage(p.id); dropCode(p); MT.save(); renderTeacher(); MT.toast('Paket gelöscht.'); });
  document.querySelectorAll('[data-ltdrx]').forEach(b => b.onclick = () => confirm2(b, () => removePackage(b.dataset.ltdrx)));
  if ($('#ltDelAudio')) fillAudio();
  document.querySelectorAll('[data-ltadm]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } const [room, sid, k, fid] = b.dataset.ltadm.split('|'); b.disabled = true; try { await SCL().adm(room).remove(sid, k || '', fid || ''); MT.toast('Gelöscht.'); } catch (e) { MT.toast(e.message); } renderTeacher(); });
  document.querySelectorAll('[data-ltbig]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } const [sid, k, fid] = b.dataset.ltbig.split('|'); b.disabled = true; try { await SCL().bigRemove(sid, k || '', fid || ''); MT.toast('Gelöscht.'); } catch (e) { MT.toast(e.message); } renderTeacher(); });
  const sc = SCL();
  if (T.sec === 'del' && sc) { const before = JSON.stringify([sc.lieder(), sc.bandOpen() ? sc.band() : null]);
    Promise.all([liederRoom() ? sc.load('lieder') : null, sc.bandOpen() ? sc.load('band') : null]).then(() => { if (T.sec === 'del' && MT.view() === 'lkt' && JSON.stringify([sc.lieder(), sc.bandOpen() ? sc.band() : null]) !== before) renderTeacher(); }).catch(() => {}); }
  const busy = async (b, fn) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } b.disabled = true; b.textContent = 'Lösche …'; try { await fn(); MT.toast('Gelöscht.'); } catch (e) { MT.toast(e.message); } renderTeacher(); };
  document.querySelectorAll('[data-ltsl]').forEach(b => b.onclick = () => busy(b, () => { const [id, part] = b.dataset.ltsl.split('|'); return sc.removeLied(id, part); }));
  document.querySelectorAll('[data-ltsb]').forEach(b => b.onclick = () => busy(b, () => { const [k, id] = b.dataset.ltsb.split('|'); return k === 'song' ? sc.removeSong(id) : sc.removeLs(id); }));
  bindBandPw();
  migrateSchul();
  const us = $('#ltUsers'); if (us && window.KONTO) window.KONTO.bindAdmin(us, () => renderTeacher());
  document.querySelectorAll('[data-ltdaud]').forEach(b => b.onclick = () => confirm2(b, () => { const [pid, aid] = b.dataset.ltdaud.split('|'), p = LK().pakete.find(x => x.id === pid); if (!p) return;
    if (SYNC && p.sync && p.code) syncPost({ code: p.code, audioLoeschen: aid }).catch(e => console.warn(e));
    p.audios = (p.audios || []).filter(a => a.id !== aid); MT.save(); pushChanged(); }));
  const ba = $('#ltBandAud'); if (ba) ba.onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f && window.BAND && window.BAND.addAudio) window.BAND.addAudio(f); };
  bindAudioPanel();
  if ($('#ltLib')) fillLib();
  document.querySelectorAll('[data-ltlibf]').forEach(b => b.onclick = () => { T.libF = b.dataset.ltlibf; renderTeacher(); });
  const lq = $('#ltLibQ'); if (lq) lq.oninput = () => { T.libQ = lq.value; fillLib(); };
  const vf = $('#ltVidFile'); if (vf) vf.onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const m = $('#ltVidMsg'), er = $('#ltVidErr'); er.hidden = true; m.hidden = false; $('label[for=ltVidFile]').style.pointerEvents = 'none';
    try { T.vid = { file: await videoToMp3(f, p => { m.textContent = 'Ton wird herausgeholt … ' + p + ' %'; }) }; renderTeacher(); }
    catch (err) { m.hidden = true; er.textContent = err.message; er.hidden = false; $('label[for=ltVidFile]').style.pointerEvents = ''; } };
  on('ltVidX', () => { T.vid = null; renderTeacher(); });
  const vidFile = () => { const n = (($('#ltVidName') || {}).value || '').trim().replace(/[\\/:*?"<>|]+/g, '') || 'Aufnahme'; return new File([T.vid.file], n + '.mp3', { type: 'audio/mpeg' }); };
  if (T.vid) { const vn = $('#ltVidName'); if (vn) vn.oninput = () => { T.vid.name = vn.value; }; if (T.vid.name != null && vn) vn.value = T.vid.name; }
  on('ltVidSave', () => { const vf = vidFile(), a = document.createElement('a'); a.href = URL.createObjectURL(vf); a.download = vf.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); });
  on('ltVidBand', () => { const f = vidFile(); T.vid = null; if (window.BAND && window.BAND.addAudio) window.BAND.addAudio(f); });
  on('ltVidSing', async () => { const f = vidFile(); T.vid = null; T.area = 'sing'; renderTeacher(); setTimeout(() => { const l = $('label[for=ltAuFile]'); if (l) l.scrollIntoView({ block: 'center' }); }, 100); await processAudio([f]); setTimeout(() => { const l = $('label[for=ltAuFile]'); if (l) l.scrollIntoView({ block: 'center' }); }, 100); });
  bindAud(document.getElementById('v-lkt'));
  on('ltLkCopy', async () => { try { await navigator.clipboard.writeText($('#ltLkLink').value); MT.toast('Link kopiert.'); } catch (e) { $('#ltLkLink').select(); MT.toast('Link markiert – bitte kopieren.'); } });
  on('ltPwChg', async () => {
    const rec = pwRec(), er = $('#ltPwChgErr'), err = m => { er.textContent = m; er.hidden = false; }, o = $('#ltPwOld').value, n = $('#ltPwNew').value;
    if (!rec || await pwHash(o, rec.salt) !== rec.hash) return err('Das bisherige Passwort stimmt nicht.');
    if (n.length < 6) return err('Bitte mindestens 6 Zeichen.');
    if (n !== $('#ltPwNew2').value) return err('Die beiden neuen Passwörter sind nicht gleich.');
    rec.salt = rid() + rid(); rec.hash = await pwHash(n, rec.salt);
    try { localStorage.setItem(PWKEY, JSON.stringify(rec)); } catch (e) { return err('Auf diesem Gerät kann nichts gespeichert werden.'); }
    MT.toast('Neues Passwort gespeichert – dein Wiederherstellungscode gilt weiter.'); renderTeacher();
  });
  on('ltRecNew', async e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich? Der alte Code gilt dann nicht mehr'; return; }
    const rec = pwRec(); if (!rec) return; const code = newCode(); rec.rsalt = rid() + rid(); rec.rhash = await pwHash(code, rec.rsalt);
    try { localStorage.setItem(PWKEY, JSON.stringify(rec)); } catch (er) { return MT.toast('Auf diesem Gerät kann nichts gespeichert werden.'); }
    T.showCode = code; renderTeacher(); top(); });
}
function renderTeacher() {
  if (unlocked()) { if (!sessionOpen) openSession(); pushChanged(); }
  const v = $('#v-lkt'), lk = LK();
  let h = `<button class="btn small ghost back" id="lktBack">← ${!unlocked() ? (MT.P() ? 'Menü' : 'Zurück') : T.open ? 'Zurück' : T.sec === 'add' && T.area ? 'Bereich wählen' : (T.sec === 'klassen' || T.sec === 'users') && window.KONTO && KONTO.subOpen && KONTO.subOpen() ? (T.sec === 'klassen' ? 'Meine Klassen' : 'Benutzerverwaltung') : T.sec ? 'Übersicht' : (MT.P() ? 'Menü' : 'Zurück')}</button><h1>Für Lehrkräfte</h1>`;
  if (!unlocked()) {
    const rec = pwRec();
    h += `<p class="lead">In drei Schritten zum Übungspaket für deine Klasse:</p>${stepsHTML()}`;
    if (window.KONTO && window.KONTO.aktiv()) h += window.KONTO.loginHTML('🔑 Mit deinem Lehrkräfte-Zugang anmelden', 'Benutzername und Passwort (oder Code) – oder unten mit deinem Passwort auf diesem Gerät.') + (window.KONTO.regOn() ? '<details class="panel"><summary><b>🎓 Neu hier? Als Lehrkraft registrieren</b></summary>' + window.KONTO.regHTML() + '</details>' : '');
    if (!rec || T.reset) h += `<div class="panel"><h2>${T.reset ? 'Neues Passwort festlegen' : 'Dein Lehrkräfte-Passwort festlegen'}</h2><div class="form">
      <p class="lead" style="margin:0">${T.reset ? 'Der Code stimmt. Lege jetzt ein neues Passwort fest – deine Pakete bleiben erhalten.' : 'Damit niemand sonst an deine Pakete auf diesem Gerät kommt, lege einmal ein eigenes Passwort fest.'}</p>
      <label>Passwort (mind. 6 Zeichen) <input type="password" id="ltPw" autocomplete="new-password"></label><label>Noch einmal <input type="password" id="ltPw2" autocomplete="new-password"></label>
      ${T.reset ? '' : '<p class="lead" style="margin:0;font-size:14px">🔑 Danach bekommst du einen <b>Wiederherstellungscode</b>. Damit kannst du das Passwort zurücksetzen, falls du es vergisst – deine Pakete bleiben dabei erhalten.</p>'}
      <p class="ferr" id="ltPwErr" hidden></p><div class="row"><button class="btn primary" id="ltPwGo">Passwort festlegen</button>${T.reset ? '<button class="btn ghost" id="ltPwBack" type="button">Abbrechen</button>' : ''}</div></div></div>`;
    else h += `<div class="panel"><h2>Passwort eingeben</h2><div class="form"><label>Dein Lehrkräfte-Passwort <input type="password" id="ltPw" autocomplete="current-password"></label>
      <p class="ferr" id="ltPwErr" hidden></p><div class="row"><button class="btn primary" id="ltPwGo">Weiter</button></div>
      <details class="help"${T.forgot ? ' open' : ''}><summary>Passwort vergessen?</summary>
        ${rec.rhash ? `<p class="lead" style="margin:8px 0">Gib deinen <b>Wiederherstellungscode</b> ein (den du beim Festlegen notiert hast). Danach legst du ein neues Passwort fest – deine Pakete bleiben erhalten.</p>
        <div class="row"><input type="text" id="ltCode" placeholder="z. B. K7QM-2XRA-PZ4N" autocapitalize="characters" autocomplete="off" style="max-width:240px;text-transform:uppercase"><button class="btn small primary" id="ltCodeGo" type="button">Code prüfen</button></div><p class="ferr" id="ltCodeErr" hidden></p>
        <p class="lead" style="margin:12px 0 6px;font-size:14px">Code auch verloren? Dann geht nur ein Neuanfang. Gesicherte Paket-Dateien kannst du danach wieder öffnen.</p>`
        : '<p class="lead" style="margin:8px 0">Dann kannst du neu anfangen. Dabei werden alle Pakete auf diesem Gerät gelöscht. Gesicherte Paket-Dateien kannst du danach wieder öffnen.</p>'}
        <button class="btn small ghost" id="ltPwReset">Neu anfangen und Pakete löschen</button></details></div></div>`;
    v.innerHTML = h;
    $('#lktBack').onclick = () => { T.reset = false; MT.show(MT.P() ? 'home' : 'start'); };
    if (window.KONTO && window.KONTO.bindReg) window.KONTO.bindReg(v, () => setTimeout(renderTeacher, 4000));
    if (window.KONTO) window.KONTO.bindLogin(v, me => { if (me.rolle !== 'l') MT.toast('Das ist ein Schüler-Zugang – für die Lehrerverwaltung brauchst du einen Lehrkräfte-Zugang.'); renderTeacher(); });
    const err = m => { const e = $('#ltPwErr'); e.textContent = m; e.hidden = false; };
    const go = async () => {
      const pw = $('#ltPw').value;
      if (!rec || T.reset) {
        if (pw.length < 6) return err('Bitte mindestens 6 Zeichen.');
        if (pw !== $('#ltPw2').value) return err('Die beiden Passwörter sind nicht gleich.');
        const salt = rid() + rid(), nrec = { salt, hash: await pwHash(pw, salt) };
        let code = null;
        if (T.reset && rec && rec.rhash) { nrec.rsalt = rec.rsalt; nrec.rhash = rec.rhash; }
        else { code = newCode(); nrec.rsalt = rid() + rid(); nrec.rhash = await pwHash(code, nrec.rsalt); }
        try { localStorage.setItem(PWKEY, JSON.stringify(nrec)); } catch (e) { return err('Auf diesem Gerät kann nichts gespeichert werden (Leihgerät oder privates Surfen?).'); }
        const wasReset = T.reset; T.reset = false; T.forgot = false; T.showCode = code;
        openSession(); MT.toast(wasReset ? 'Neues Passwort festgelegt – deine Pakete sind noch da.' : 'Passwort festgelegt.'); renderTeacher(); return;
      }
      if (await pwHash(pw, rec.salt) !== rec.hash && (pw.trim() === pw || await pwHash(pw.trim(), rec.salt) !== rec.hash)) return err('Das Passwort stimmt nicht. Tipp: Passwort von Hand eintippen statt den Vorschlag von Safari zu nehmen. Oder unten „Passwort vergessen?“ – mit deinem Wiederherstellungscode bleiben alle Pakete erhalten.');
      if (!rec.rhash) { // ältere Einrichtung: Wiederherstellungscode jetzt einmal nachreichen
        const code = newCode(); rec.rsalt = rid() + rid(); rec.rhash = await pwHash(code, rec.rsalt);
        try { localStorage.setItem(PWKEY, JSON.stringify(rec)); T.showCode = code; } catch (e) {}
      }
      openSession(); renderTeacher();
    };
    $('#ltPwGo').onclick = go; v.querySelectorAll('input[type=password]').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') go(); });
    const back = $('#ltPwBack'); if (back) back.onclick = () => { T.reset = false; renderTeacher(); };
    const cg = $('#ltCodeGo'); if (cg) {
      const check = async () => { const c = normCode($('#ltCode').value), ce = $('#ltCodeErr');
        if (c.length < 12 || await pwHash(c, rec.rsalt) !== rec.rhash) { ce.textContent = 'Der Code stimmt nicht. Bitte genau so eingeben, wie er notiert ist.'; ce.hidden = false; return; }
        T.reset = true; T.forgot = false; renderTeacher(); };
      cg.onclick = check; $('#ltCode').onkeydown = e => { if (e.key === 'Enter') check(); };
    }
    const sum = v.querySelector('details.help summary'); if (sum) sum.parentNode.ontoggle = e => { T.forgot = e.target.open; };
    const rs = $('#ltPwReset'); if (rs) rs.onclick = () => { if (!rs.dataset.sure) { rs.dataset.sure = 1; rs.textContent = 'Wirklich? Alle Pakete auf diesem Gerät werden gelöscht'; return; }
      try { localStorage.removeItem(PWKEY); } catch (e) {} LK().pakete = []; MT.save(); T.reset = false; MT.toast('Neu angefangen – lege ein neues Passwort fest.'); renderTeacher(); };
    return;
  }
  if (T.showCode && !T.open) {
    h += `<div class="panel" style="border-color:#e9a514"><h2>🔑 Dein Wiederherstellungscode</h2>
      <p class="lead" style="margin:0 0 10px">Damit kannst du dein Passwort zurücksetzen, falls du es vergisst – deine Pakete bleiben dabei erhalten. <b>Bitte jetzt notieren, abfotografieren oder kopieren.</b> Er wird nur dieses eine Mal angezeigt.</p>
      <div style="font:800 26px/1.2 ui-monospace,Menlo,monospace;letter-spacing:2px;background:var(--bg);border:2px dashed #e9a514;border-radius:12px;padding:12px;text-align:center;user-select:all" id="ltCodeShow">${esc(T.showCode)}</div>
      <div class="row" style="margin-top:10px"><button class="btn small" id="ltCodeCopy" type="button">Code kopieren</button><button class="btn small primary" id="ltCodeOk" type="button">Ich habe ihn notiert</button></div></div>`;
  }
  if (T.sec === 'admin' && !vwOk()) T.sec = 'klassen'; // Verwaltung nur Admin/Master; Benutzerverwaltung für alle (Martin 17.12.)
  if (!T.open) {
    h = h.replace('<h1>Für Lehrkräfte</h1>', T.sec === 'add' ? (T.area ? `<p class="meta" style="margin:8px 0 -6px;font-weight:800">➕ Musik hinzufügen</p><h1>${esc((LT_AREAS.find(x => x[0] === T.area) || [, , ''])[2])}</h1>` : '<h1>➕ Musik hinzufügen</h1>') : T.sec === 'del' ? '<h1>🗑️ Musik löschen</h1>' : T.sec === 'admin' ? '<h1>⚙️ Verwaltung</h1>' : T.sec === 'lib' ? '<h1>📚 Bibliothek</h1>' : T.sec === 'klassen' ? '<h1>🏫 Meine Klassenverwaltung</h1>' : T.sec === 'users' ? '<h1>👥 Benutzerverwaltung</h1>' : '<h1>Was möchtest du tun?</h1>');
    h += T.sec === 'add' ? ltAddHTML() : T.sec === 'del' ? ltDelHTML() : T.sec === 'admin' ? ltAdminHTML() : T.sec === 'lib' ? ltLibHTML() : T.sec === 'users' || T.sec === 'klassen' ? '<div id="ltUsers">' + (window.KONTO ? window.KONTO.adminHTML(T.sec === 'klassen' ? 'klassen' : '') : '') + '</div>' : ltStartHTML();
  } else {
    const p = pack(T.open);
    if (p.tmp) h += '<h2 style="margin:10px 0 0">✏️ Noten schreiben</h2>';
    else h += `<div class="panel"><div class="form"><label>Name des Pakets <input type="text" id="ltName" maxlength="60" value="${esc(p.name)}"></label></div>
      <h2 style="margin-top:16px">Stücke</h2><div class="plist">${p.stuecke.map((st, i) => `<div class="cust"><div><b>${esc(st.titel)}</b><div class="meta">${st.melodien.length} ${st.melodien.length === 1 ? 'Melodie' : 'Melodien'} · ${esc(st.bereiche.map(b => AREA_NAME[b]).join(', '))} · ${esc(MODUL_NAME[st.modul])}</div></div>
        <div class="row">${st.melodien.map((m, j) => `<button class="btn small ghost" data-ltplay="${i}|${j}">▶ ${esc(st.melodien.length > 1 ? m.t.replace(st.titel + ' – ', '') : (m.stimme || 'Melodie'))}</button>`).join('')}</div><div class="sheet" hidden><svg role="img" aria-label="Noten"></svg></div>
        <div class="row">${st.melodien.length === 1 ? `<button class="btn small ghost" data-ltedit="${i}">✏️ Noten bearbeiten</button>` : ''}<button class="btn small ghost" data-ltrm="${i}">Entfernen</button></div></div>`).join('') || '<p class="lead" style="margin:0">Noch keine Stücke – füge unten das erste hinzu.</p>'}</div></div>`;
    if (!p.tmp && !p.auto) h += `<div class="panel" style="border-color:#7c3aed"><h2>📝 Liedtexte für den Texttrainer</h2><div class="plist">${(p.texte || []).map((t, i) => `<div class="cust"><div><b>${esc(t.titel)}</b><div class="meta">${esc(t.stimmen.map(x => x.name).join(', '))}</div></div><div class="row"><button class="btn small ghost" data-lttxed="${i}" type="button">✏️ Bearbeiten</button><button class="btn small ghost" data-lttxrm="${i}" type="button">Entfernen</button></div></div>`).join('') || '<p class="lead" style="margin:0">Noch kein Liedtext.</p>'}</div>
      <div class="row" style="margin-top:10px"><button class="btn" id="ltTxAdd" type="button">+ Liedtext hinzufügen</button></div></div>`;
    if (!p.tmp && !p.auto && window.BAND) h += `<div class="panel" style="border-color:#2a5aa8"><h2>🎸 Leadsheets für die Band</h2><div class="plist">${(p.akkorde || []).map((a, i) => `<div class="cust"><div><b>${esc(a.titel)}</b><div class="meta">Akkorde zum Transponieren</div></div><div class="row"><button class="btn small ghost" data-ltaked="${i}" type="button">✏️ Bearbeiten</button><button class="btn small ghost" data-ltakrm="${i}" type="button">Entfernen</button></div></div>`).join('') || '<p class="lead" style="margin:0">Noch kein Leadsheet.</p>'}</div>
      <div class="row" style="margin-top:10px"><button class="btn" id="ltAkAdd" type="button">+ Leadsheet hinzufügen (Foto, PDF oder Text)</button></div></div>`;
    // Stück hinzufügen
    h += `<div class="panel"><h2>Stück hinzufügen</h2>${T.draft && T.draft.kind === 'ki' ? '<p class="lead" style="margin:4px 0 0"><b>✨ Mit KI erstellen</b> – die KI schreibt die Noten, du prüfst sie.</p>' : stepsHTML(T.draft && T.draft.step !== 'write' ? 2 : 1)}`;
    if (T.draft && T.draft.kind === 'ki') {
      h += kiHTML();
    } else if (T.draft && T.draft.kind === 'edit' && T.draft.step === 'write') {
      h += `<div class="form" style="margin-top:10px"><label>Titel <input type="text" id="ltEdTitle" maxlength="60" value="${esc(T.draft.titel)}" placeholder="z. B. O wie wohl ist mir am Abend"></label></div>
        <div id="ltEditor" style="margin-top:8px"></div><details id="ltKl" style="margin-top:10px;position:sticky;bottom:0;z-index:5;background:var(--bg);padding:6px 0 8px;border-top:1px solid var(--line)" ${localStorage.getItem('mtLtKl') === '0' ? '' : 'open'}><summary style="font-weight:700;cursor:pointer">🎹 Mit der Klaviatur schreiben</summary>
          <p class="meta" style="margin:4px 0 6px">Notenwert oben wählen, dann Taste antippen – die Note wird an der Einfügemarke gesetzt.</p>
          <div class="row" style="margin:0 0 8px"><button class="btn small ghost" type="button" id="ltRest">Pause einfügen</button></div><div id="ltKeys"></div></details><p class="ferr" id="ltErr" hidden></p>
        <div class="row" style="margin-top:10px"><button class="btn primary" id="ltEdNext" type="button">Fertig – weiter zu Schritt 2</button><button class="btn ghost" id="ltCancel" type="button">Abbrechen</button></div>`;
    } else if (!T.draft) {
      h += `<div class="form" style="margin-top:10px"><div class="row"><label class="btn primary" for="ltFile" tabindex="0">📄 Noten-Datei wählen</label><button class="btn" id="ltWrite" type="button">✏️ Noten selbst schreiben</button><button class="btn" id="ltKI" type="button">✨ Mit KI erstellen</button></div><input type="file" id="ltFile" accept=".pdf,.musicxml,.xml,.mxl,application/pdf" hidden>
        <p class="lead" style="margin:0;font-size:14px">Kein passendes PDF? Mit „Noten selbst schreiben“ tippst du die Melodie mit Finger, Maus oder Apple Pencil ein – wie in einem Notenprogramm.</p>
        <details class="help"><summary>Welche Dateien gehen?</summary><ul><li><b>MusicXML</b> aus jedem Notenprogramm, z. B. <b>Dorico</b>, MuseScore oder Sibelius (Datei → Exportieren → MusicXML)</li><li>PDF, direkt aus <b>Sibelius</b> gespeichert (auch ältere Finale-PDFs)</li><li>Noch nicht: Scans, Fotos, PDFs aus Dorico oder MuseScore – dafür gibt es „Noten selbst schreiben“</li></ul></details>
        ${T.busy ? `<p class="lead"><b>${esc(T.busy)}</b></p>` : ''}<p class="ferr" id="ltErr" hidden></p></div>`;
    } else {
      const dr = T.draft, r = draftMelodies(), vs = dr.score ? dr.score.voices : [];
      h += `<div class="form">${dr.kind === 'edit' ? '<div class="row"><button class="btn small ghost" id="ltEdBack" type="button">← Noten weiter bearbeiten</button></div>' : ''}<label>Titel <input type="text" id="ltTitle" maxlength="60" value="${esc(dr.titel)}"></label>
        ${vs.length > 1 ? `<div><b>Welche Stimmen?</b><div class="row" style="margin-top:6px">${vs.map((vv, i) => `<label class="chk"><input type="checkbox" name="ltV" value="${i}"${!dr.stimmen || dr.stimmen.includes(i) ? ' checked' : ''}>${esc(vv.name)}</label>`).join('')}</div></div>` : ''}
        ${p.tmp ? `<div><b>Für welches Modul sind die Noten?</b><div class="row" style="margin-top:6px"><label class="chk"><input type="radio" name="ltZiel" value="sing"${dr.ziel === 'sing' ? ' checked' : ''}>🎤 Singen</label><label class="chk"><input type="radio" name="ltZiel" value="blas"${dr.ziel === 'blas' ? ' checked' : ''}>🎺 Blasinstrument</label></div>
          ${dr.ziel === 'blas' ? `<div style="margin-top:8px"><b>Für welches Instrument hast du sie geschrieben?</b><div class="row" style="margin-top:6px"><label class="chk"><input type="radio" name="ltInst" value=""${!dr.inst ? ' checked' : ''}>Klingend (C)</label>${Object.entries(BLAS_TR).map(([k, b]) => `<label class="chk"><input type="radio" name="ltInst" value="${k}"${dr.inst === k ? ' checked' : ''}>${esc(b[0])}</label>`).join('')}</div>
          <p class="lead" style="margin:4px 0 0;font-size:14px">Gespeichert wird klingend. Jeder Schüler bekommt die Noten automatisch in der Stimmung seines Instruments.</p></div>` : ''}</div>` : `<div><b>Wo soll geübt werden?</b><div class="row" style="margin-top:6px">${Object.entries(AREA_NAME).map(([k, n]) => `<label class="chk"><input type="checkbox" name="ltAr" value="${k}"${dr.bereiche.includes(k) ? ' checked' : ''}>${n}</label>`).join('')}</div>
          <p class="lead" style="margin:4px 0 0;font-size:14px">Bläser bekommen die Noten automatisch in der Stimmung ihres Instruments, Sänger in ihrer Stimmlage.</p></div>`}
        <div><b>Wie soll geübt werden?</b><div class="row" style="margin-top:6px">${Object.entries(MODUL_NAME).map(([k, n]) => `<label class="chk"><input type="radio" name="ltMod" value="${k}"${dr.modul === k ? ' checked' : ''}>${n}</label>`).join('')}</div></div>
        <div><b>Bitte prüfen:</b> <span class="meta">${r.melodien.length} ${r.melodien.length === 1 ? 'Melodie' : 'Melodien'}${r.hinweise.length ? ' · ' + esc(r.hinweise.join(' ')) : ''}</span>
          <div class="row" style="margin-top:6px">${r.melodien.map((m, j) => `<button class="btn small ghost" data-ltprev="${j}" type="button">▶ ${esc(r.melodien.length > 1 ? m.t.replace(r.title + ' – ', '') : 'Anhören')}</button>`).join('')}</div>
          <div class="sheet" id="ltPrevBox" hidden><svg id="ltPrev" role="img" aria-label="Noten"></svg></div></div>
        ${T.file && dr.score && !p.tmp && !p.auto && window.TEXTT ? `<div class="panel" style="border-color:#7c3aed;margin:4px 0;padding:10px 14px"><label class="chk" style="display:flex"><input type="checkbox" id="ltTxToo"${dr.txToo ? ' checked' : ''}>📝 Liedtext auch in den Texttrainer laden</label><p class="meta" style="margin:2px 0 0">Die App holt danach den Text jeder Stimme aus derselben Datei. Die Schüler lernen ihn unter „Unsere Lieder“ → „Texttrainer“ auswendig.</p></div>` : ''}
        <p class="ferr" id="ltErr" hidden></p>
        <div class="row"><button class="btn primary" id="ltAdd" type="button">${dr.replace != null ? 'Änderungen speichern' : 'Zum Paket hinzufügen'}</button><button class="btn ghost" id="ltCancel" type="button">Abbrechen</button></div></div>`;
    }
    h += '</div>';
    // Teilen
    if (p.stuecke.length || (p.texte && p.texte.length) || (p.akkorde && p.akkorde.length)) h += `<div class="panel"><h2><span style="background:#1f4580;color:#fff;border-radius:999px;padding:0 9px;margin-right:6px">3</span>Paket weitergeben</h2>
      <p class="lead" style="margin-bottom:10px">Schüler öffnen den Link, scannen den QR-Code oder tippen den Klassen-Code ein – das Paket landet in ihrer App unter „Von meiner Lehrkraft“. Schickst du später ein geändertes Paket, wird das alte ersetzt; der Fortschritt bleibt.</p>
      <div class="row"><button class="btn primary small" id="ltShare">Link teilen</button><button class="btn small" id="ltCopy">Link kopieren</button><button class="btn small" id="ltQR">QR-Code zeigen</button><button class="btn small ghost" id="ltSave">Datei speichern</button></div>
      <input type="text" id="ltLink" readonly hidden style="margin-top:10px"><div id="ltQRBox" style="margin-top:12px" hidden></div>
      <h3 style="margin:18px 0 6px">Klassen-Code</h3>
      <div id="ltKlBox">${SYNC ? syncBoxHTML(p) : `${p.code ? `<p class="lead" style="margin:0 0 8px">Code: <b style="font-size:1.4em;letter-spacing:.03em;background:#efe9fb;color:#4b2d91;border-radius:8px;padding:2px 10px">${esc(p.code)}</b></p>
        <p class="lead" style="margin:0 0 10px;font-size:15px">${p.codeHash === packHash(p) ? 'Schüler tippen den Code unter „Von meiner Lehrkraft“ ein. Groß- oder Kleinschreibung ist egal.' : '<b>Achtung:</b> Du hast das Paket seit dem Anlegen geändert. Der Code liefert noch die alte Fassung. Lege für die neue Fassung einen neuen Code an (z. B. mit „_2“ am Ende).'}</p>` : `<p class="lead" style="margin:0 0 10px;font-size:15px">Statt Link oder QR-Code kannst du einen kurzen Code ausgeben, den die Schüler unter „Von meiner Lehrkraft“ eintippen, z. B. <b>7b_blas</b>.</p>`}
        <form class="row" id="ltKlForm" style="align-items:center"><input type="text" id="ltKlCode" placeholder="z. B. 7b_blas" autocomplete="off" autocapitalize="none" spellcheck="false" style="flex:1;min-width:160px;max-width:240px"><button class="btn small" type="submit" id="ltKlGo">${p.code ? 'Neuen Code anlegen' : 'Code anlegen'}</button></form>
        <details style="margin-top:8px"><summary class="meta" style="cursor:pointer">So funktioniert der Klassen-Code</summary><p class="lead" style="font-size:14px;margin:6px 0 0">Die App legt beim kostenlosen Kurzlink-Dienst is.gd einen Kurzlink an, der auf dein Paket zeigt. Dort liegen nur die Noten, keine Namen oder Schülerdaten. Erlaubt sind Buchstaben, Zahlen und Unterstrich. Jeder Code gilt weltweit nur einmal und lässt sich später nicht ändern oder löschen. Änderst du das Paket, legst du einen neuen Code an. Sehr große Pakete passen nicht in einen Code, die gibst du als Link oder Datei weiter.</p></details>`}</div></div>`;
    if (!p.tmp) h += `<div class="row" style="margin-top:16px"><button class="btn small ghost" id="ltDelPack">Paket löschen</button></div>`;
  }
  v.innerHTML = h;
  bindTeacher();
  if (T.draft && T.draft.kind === 'edit' && T.draft.step === 'write') openEditor();
}
/* Noten selbst schreiben */
/* Noten per Instrument (Mikrofon) eingeben – Knopf im Klaviatur-Kasten, siehe klaviertrainer.js (Ende) */
function micRow(det, add) { if (!det || !window.MicNoten || det.querySelector('.mn-box')) return; const sm = det.querySelector('summary'), d = document.createElement('div'); d.className = 'mn-box'; if (sm) { sm.textContent = '🎹 Mit der Klaviatur oder 🎤 am Instrument schreiben'; sm.after(d); } else det.prepend(d); window.MicNoten.attach(d, add); }
let EDI = null;
async function openEditor() {
  const box = $('#ltEditor'); if (!box) return;
  box.innerHTML = '<p class="lead">Noten-Eingabe wird geladen …</p>';
  try { await loadScript('noteneditor.js'); } catch (e) { box.innerHTML = `<p class="ferr">${esc(e.message)}</p>`; return; }
  if (!$('#ltEditor')) return;
  const dr = T.draft;
  if (EDI) EDI.destroy();
  EDI = window.NotenEditor.open(box, { state: dr.ed, piano: true, onChange: () => saveEntwurf() });
  dr.ed = EDI.state;
  micRow($('#ltKl'), m => { if (EDI) EDI.addMidi(m); });
  // Klaviatur zum Notenschreiben (wie bei „Melodie komponieren“)
  const kl = $('#ltKl'); if (kl) kl.ontoggle = () => { try { localStorage.setItem('mtLtKl', kl.open ? '1' : '0'); } catch (e) {} };
  try { await loadScript('klavier.js'); } catch (e) { return; }
  if (!$('#ltKeys')) return;
  const bass = EDI.state && EDI.state.clef === 'bass';
  window.Klavier.create($('#ltKeys'), { from: 36, to: 91, keyW: innerWidth < 600 ? 38 : 44, height: 170, center: bass ? 50 : 67,
    onDown: (m, vel) => { window.Klavier.grand(m, vel, 0, 0.8); if (EDI) EDI.addMidi(m); } });
  window.Klavier.grandLoad();
  const r = $('#ltRest'); if (r) r.onclick = () => { if (EDI) EDI.addRest(); };
}
function saveEntwurf() { const dr = T.draft; if (!dr || dr.kind !== 'edit') return; LK().entwurf = { paket: T.open, titel: dr.titel, ed: dr.ed, replace: dr.replace, bereiche: dr.bereiche, modul: dr.modul }; MT.save(); }
function clearEntwurf() { if (LK().entwurf) { delete LK().entwurf; MT.save(); } }
/* Mit KI erstellen: Anfrage bauen → Claude/ChatGPT → Antwort einfügen → Noten-Editor zum Prüfen */
const KI_PIC = {
  wish: '<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true"><rect x="6" y="12" width="52" height="34" rx="8" fill="#fff" stroke="#1f4580" stroke-width="3"/><path d="M18 46l-4 10 12-10" fill="#fff" stroke="#1f4580" stroke-width="3" stroke-linejoin="round"/><g stroke="#1f4580" stroke-width="3" stroke-linecap="round"><line x1="16" y1="24" x2="46" y2="24"/><line x1="16" y1="33" x2="38" y2="33"/></g></svg>',
  ai: '<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true"><rect x="8" y="8" width="48" height="48" rx="12" fill="#fff" stroke="#1f4580" stroke-width="3"/><path d="M32 16l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#e9a514"/><circle cx="46" cy="46" r="3" fill="#1f4580"/></svg>',
  paste: '<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true"><rect x="12" y="10" width="40" height="46" rx="5" fill="#fff" stroke="#1f4580" stroke-width="3"/><rect x="22" y="5" width="20" height="10" rx="3" fill="#1f4580"/><g stroke="#1f4580" stroke-width="1.6"><line x1="18" y1="30" x2="46" y2="30"/><line x1="18" y1="34" x2="46" y2="34"/><line x1="18" y1="38" x2="46" y2="38"/><line x1="18" y1="42" x2="46" y2="42"/><line x1="18" y1="46" x2="46" y2="46"/></g><ellipse cx="26" cy="43" rx="3" ry="2.2" fill="#1f4580"/><line x1="29" y1="43" x2="29" y2="28" stroke="#1f4580" stroke-width="1.6"/><ellipse cx="38" cy="39" rx="3" ry="2.2" fill="#1f4580"/><line x1="41" y1="39" x2="41" y2="24" stroke="#1f4580" stroke-width="1.6"/></svg>'
};
function kiPrompt(wish) {
  return `Du hilfst einer Musiklehrkraft in Bayern. Schreibe die folgende Melodie für die Übungs-App „Mein Musiktrainer“:

${wish.trim()}

Wichtig:
- Schreibe nur EINE einstimmige Melodie in KLINGENDER Tonhöhe. Die App transponiert sie selbst für Blasinstrumente (z. B. Klarinette, Altsaxofon, Trompete) und passt sie an die Stimmlage von Sängern an.
- Einfach und gut spielbar für Schüler der 5./6. Klasse: Tonumfang möglichst zwischen c' und d'', keine Akkorde, keine Verzierungen.
- Höchstens 120 Noten. Bei bekannten Liedern die bekannte Melodie.

Antworte genau in diesem Format in EINEM Codeblock (ohne weitere Erklärungen im Codeblock):

\`\`\`
TITEL: Name des Stücks
VORZEICHEN: 0
MELODIE: 4/4 c'4 d'4 e'4 f'4 | g'2 g'2 | a'4 a'4 a'4 a'4 | g'1
\`\`\`

Regeln für MELODIE (deutsche Notennamen, wie LilyPond):
- Tonnamen: c d e f g a h. Erhöht mit -is (fis, cis, gis), erniedrigt mit -es (es, as, des) und b für das erniedrigte h.
- Oktave: c' ist das eingestrichene c (mittleres C), c'' eine Oktave höher, c (ohne Strich) eine Oktave tiefer.
- Notenwert direkt hinter den Ton, bei JEDER Note: 1 = Ganze, 2 = Halbe, 4 = Viertel, 8 = Achtel, 16 = Sechzehntel. Punktiert mit Punkt: 4. oder 8.  Triolen mit t: c'8t d'8t e'8t.
- Pausen: r4, r2, r8 usw. Haltebogen zur nächsten gleichen Note: ~ (z. B. g'2 ~ g'4).
- Taktstriche mit |. Taktart ganz am Anfang (z. B. 3/4, 6/8). Ein Auftakt ist einfach ein kürzerer erster Takt.
- Schreibe Vorzeichen der Tonart bei jeder Note aus (in F-Dur also immer b statt h).
- VORZEICHEN: Anzahl Kreuze als positive Zahl (G-Dur 1, D-Dur 2), Anzahl b als negative Zahl (F-Dur -1, B-Dur -2), C-Dur 0.`;
}
function kiParse(answer) {
  let txt = String(answer || '');
  const blocks = [...txt.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map(m => m[1]);
  if (blocks.length) txt = blocks.find(b => /MELODIE\s*:/i.test(b)) || blocks[0];
  if (/<score-partwise|<score-timewise/.test(answer)) return { xml: answer.slice(answer.indexOf('<')) };
  const get = k => { const m = txt.match(new RegExp('^\\s*\\**' + k + '\\**\\s*:\\s*(.*)$', 'im')); return m ? m[1].trim() : ''; };
  const titel = get('TITEL').replace(/[*_`]/g, '').slice(0, 60);
  const kv = parseInt(get('VORZEICHEN'), 10), k = Number.isFinite(kv) && Math.abs(kv) <= 7 ? kv : 0;
  let mel = '';
  const i = txt.search(/MELODIE\s*:/i);
  if (i >= 0) mel = txt.slice(i).replace(/^MELODIE\s*:/i, '').split(/\n\s*[A-ZÄÖÜ]{4,}\s*:/)[0];
  else mel = txt;
  mel = mel.replace(/[`*]/g, ' ').replace(/\s+/g, ' ').replace(/[,;]\s/g, ' ').replace(/\s*\|\s*\|\s*/g, ' | ').trim().replace(/\|\s*$/, '').trim();
  return { titel, k, mel };
}
function kiHTML() {
  const dr = T.draft;
  const steps = [['wish', 'Wunsch eintippen', 'z. B. Lied, Instrument, Schwierigkeit'], ['ai', 'KI fragen', 'Claude oder ChatGPT öffnet sich, Antwort kopieren'], ['paste', 'Antwort einfügen', 'Noten prüfen und weiter']];
  return `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0 6px">${steps.map(([pic, t, d], i) => `<div style="border:2px solid var(--line);border-radius:14px;padding:10px 6px;background:var(--card);display:grid;justify-items:center;text-align:center;gap:3px"><div style="position:relative">${KI_PIC[pic]}<b style="position:absolute;top:-6px;left:-8px;background:#e9a514;color:#fff;border-radius:999px;width:22px;height:22px;display:grid;place-items:center;font-size:13px">${i + 1}</b></div><b style="font-size:15px;line-height:1.2">${t}</b><span class="meta" style="font-size:12.5px;line-height:1.3">${d}</span></div>`).join('')}</div>
    <details class="help"><summary>Wie funktioniert das?</summary><p class="lead" style="margin:8px 0;font-size:14px">Die App schreibt aus deinem Wunsch eine genaue Anfrage und öffnet damit Claude oder ChatGPT in einem neuen Tab – mit deinem eigenen Zugang (die Gratisversion reicht meist). Die KI antwortet mit den Noten in einem Format, das die App versteht. Diese Antwort kopierst du und fügst sie hier ein. Danach siehst du die Noten im Editor, kannst sie anhören und korrigieren. Es wird nichts an die App oder an M.Ehrensberger geschickt. Eine Melodie reicht: Für Klarinette, Altsax usw. setzt die App sie automatisch in die richtige Stimmung, für Sänger in die passende Lage. Tipp: KI-Noten immer anhören und prüfen – sie können Fehler enthalten.</p></details>
    <div class="form" style="margin-top:8px">
      <label><span><b>1</b> Was soll die KI schreiben?</span><textarea id="kiWish" rows="3" maxlength="600" placeholder="z. B. Happy Birthday, einfache Melodie für Gesang, Altsax und Klarinette">${esc(dr.wish || '')}</textarea></label>
      <div><b>2</b> KI öffnen <span class="meta">(die Anfrage wird auch in die Zwischenablage kopiert)</span><div class="row" style="margin-top:6px"><button class="btn primary" id="kiClaude" type="button">Claude öffnen</button><button class="btn" id="kiGPT" type="button">ChatGPT öffnen</button><button class="btn ghost small" id="kiCopy" type="button">Nur Anfrage kopieren</button></div>
        <textarea id="kiPromptBox" rows="5" readonly hidden style="margin-top:8px;font-size:12px"></textarea></div>
      <label><span><b>3</b> Antwort der KI hier einfügen</span><textarea id="kiAnswer" rows="5" placeholder="TITEL: …&#10;VORZEICHEN: …&#10;MELODIE: …">${esc(dr.answer || '')}</textarea></label>
      <p class="ferr" id="ltErr" hidden></p>
      <div class="row"><button class="btn primary" id="kiTake" type="button">Noten übernehmen und prüfen</button><button class="btn ghost" id="ltCancel" type="button">Abbrechen</button></div>
    </div>`;
}
function kiBind() {
  const dr = T.draft; if (!dr || dr.kind !== 'ki') return;
  const err = m => { const e = $('#ltErr'); e.textContent = m; e.hidden = false; };
  $('#kiWish').oninput = e => { dr.wish = e.target.value; };
  $('#kiAnswer').oninput = e => { dr.answer = e.target.value; };
  const prompt = () => { const w = ($('#kiWish').value || '').trim(); if (w.length < 4) { err('Bitte zuerst eintippen, was die KI schreiben soll.'); $('#kiWish').focus(); return null; } $('#ltErr').hidden = true; return kiPrompt(w); };
  const copy = async p => { try { await navigator.clipboard.writeText(p); return true; } catch (e) { const b = $('#kiPromptBox'); b.hidden = false; b.value = p; b.select(); return false; } };
  const go = async url => { const p = prompt(); if (!p) return; const w = window.open(url + encodeURIComponent(p), '_blank', 'noopener'); const ok = await copy(p);
    MT.toast((w ? 'Die KI öffnet sich in einem neuen Tab. ' : '') + (ok ? 'Die Anfrage ist auch kopiert – falls sie nicht schon drinsteht, einfach einfügen.' : 'Bitte die markierte Anfrage kopieren und bei der KI einfügen.')); };
  $('#kiClaude').onclick = () => go('https://claude.ai/new?q=');
  $('#kiGPT').onclick = () => go('https://chatgpt.com/?q=');
  $('#kiCopy').onclick = async () => { const p = prompt(); if (!p) return; MT.toast(await copy(p) ? 'Anfrage kopiert – jetzt bei Claude, ChatGPT oder einer anderen KI einfügen.' : 'Bitte die markierte Anfrage kopieren.'); };
  $('#kiTake').onclick = async () => {
    const a = ($('#kiAnswer').value || '').trim(); if (!a) return err('Bitte die Antwort der KI einfügen.');
    const r = kiParse(a);
    try { await loadScript('noteneditor.js'); } catch (e) { return err(e.message); }
    let text = r.mel, titel = r.titel, k = r.k;
    if (r.xml) { try { const x = MT.musicXmlToText ? MT.musicXmlToText(r.xml) : null; if (!x) throw new Error('MusicXML'); text = x.text; titel = x.title; } catch (e) { return err('Die MusicXML-Antwort konnte nicht gelesen werden. Bitte die KI um das Format mit TITEL/VORZEICHEN/MELODIE bitten.'); } }
    const mel = MT.parseMel(text || '');
    if (mel.error) return err('Die Antwort passt noch nicht: ' + mel.error + ' Tipp: Die KI bitten, sich genau an das Format zu halten, oder die Stelle hier im Feld korrigieren.');
    const ed = window.NotenEditor.fromText(text, k);
    T.draft = { kind: 'edit', step: 'write', titel: titel || (dr.wish || '').slice(0, 40), ed, replace: null, bereiche: T.preArea && AREA_NAME[T.preArea] ? [T.preArea] : ['sing', 'blas', 'allg'], modul: 'noten', ki: true };
    renderTeacher(); MT.toast('Noten übernommen – bitte anhören und prüfen, dann weiter zu Schritt 2.');
  };
}
function startEdit(st, idx) {
  const lk = LK();
  if (!st && lk.entwurf && lk.entwurf.paket === T.open && lk.entwurf.ed && lk.entwurf.replace == null) {
    const e = lk.entwurf; T.draft = { kind: 'edit', step: 'write', titel: e.titel || '', ed: e.ed, replace: null, bereiche: e.bereiche || ['sing', 'blas', 'allg'], modul: e.modul || 'noten' };
    setTimeout(() => MT.toast('Dein letzter Entwurf ist wieder da.'), 200);
  } else if (st) {
    const m = st.melodien[0], ed = window.NotenEditor ? window.NotenEditor.fromText(m.s, m.k) : null;
    T.draft = { kind: 'edit', step: 'write', titel: st.titel, ed, src: m.s, srcK: m.k, replace: idx, bereiche: st.bereiche.slice(), modul: st.modul };
  } else T.draft = { kind: 'edit', step: 'write', titel: '', ed: null, replace: null, bereiche: ['sing', 'blas', 'allg'], modul: 'noten' };
  if (T.ziel) { if (!st) { T.draft.bereiche = [T.ziel]; if (T.open === TMP.id && ZIEL[T.ziel]) T.draft.ziel = T.ziel; } T.ziel = null; }
  else if (!st && T.preArea && T.draft.replace == null && T.open !== TMP.id) T.draft.bereiche = [T.preArea];
  renderTeacher();
}
function bindTeacher() {
  const on = (id, f, ev = 'onclick') => { const e = $('#' + id); if (e) e[ev] = f; };
  const lk = LK(), p = T.open && pack(T.open);
  on('lktBack', () => { if (T.open) { T.open = null; T.draft = null; T.preArea = null; renderTeacher(); } else if (T.sec === 'add' && T.area) { T.area = null; renderTeacher(); } else if ((T.sec === 'klassen' || T.sec === 'users') && window.KONTO && KONTO.subOpen && KONTO.subOpen()) { KONTO.subClose(); renderTeacher(); } else if (T.sec) { T.sec = null; T.area = null; renderTeacher(); } else MT.show(MT.P() ? 'home' : 'start'); window.scrollTo(0, 0); });
  on('ltCodeCopy', async () => { try { await navigator.clipboard.writeText(T.showCode); MT.toast('Code kopiert – z. B. in deine Notizen oder eine Mail an dich selbst einfügen.'); } catch (e) { MT.toast('Bitte den Code abschreiben oder abfotografieren.'); } });
  on('ltCodeOk', () => { T.showCode = null; renderTeacher(); });
  on('ltLock', () => { T.sec = null; T.area = null; sessionOpen = false; try { sessionStorage.removeItem('mtLehrkraftOffen'); } catch (e) {} T.open = null; MT.show(MT.P() ? 'home' : 'start'); });
  on('ltPlayer', () => { MT.show('np'); window.scrollTo(0, 0); });
  on('ltTxNew', () => { if (window.TEXTT) window.TEXTT.edit({}); window.scrollTo(0, 0); });
  on('ltTxAdd', () => { if (window.TEXTT) window.TEXTT.edit({ pid: p.id }); window.scrollTo(0, 0); });
  on('ltBand', () => MT.show('bandlk'));
  on('ltBig', () => MT.show('bigbandlk'));
  on('ltKls', () => MT.show('klavsongslk'));
  on('ltDrs', () => MT.show('drumsongslk'));
  on('ltAkAdd', () => { if (window.BAND) window.BAND.editLs({ pid: p.id }); });
  document.querySelectorAll('[data-ltaked]').forEach(b => b.onclick = () => { const a = p.akkorde[+b.dataset.ltaked]; if (a && window.BAND) window.BAND.editLs({ pid: p.id, ls: a }); });
  document.querySelectorAll('[data-ltakrm]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich entfernen?'; return; } p.akkorde.splice(+b.dataset.ltakrm, 1); MT.save(); pushChanged(); renderTeacher(); });
  document.querySelectorAll('[data-lttxed]').forEach(b => b.onclick = () => { const t = p.texte[+b.dataset.lttxed]; if (t && window.TEXTT) window.TEXTT.edit({ pid: p.id, text: t }); window.scrollTo(0, 0); });
  document.querySelectorAll('[data-lttxrm]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich entfernen?'; return; } p.texte.splice(+b.dataset.lttxrm, 1); MT.save(); renderTeacher(); });
  on('ltScan', () => { if (window.NOTENSPIELER) window.NOTENSPIELER.scanStart = true; MT.show('np'); window.scrollTo(0, 0); });
  on('ltWriteNew', async () => { try { await loadScript('noteneditor.js'); } catch (e) {} T.open = TMP.id; if (T.area === 'sing' || T.area === 'blas') T.ziel = T.area; startEdit();
    setTimeout(() => { const e = $('#ltEditor'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300); });
  bindLieder(); bindChorPw(); if (!T.open) bindLevels();
  document.querySelectorAll('[data-ltmdel]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; }
    const [pid, sid] = b.dataset.ltmdel.split('|'); removeFromModules(pid, sid || null); renderTeacher(); MT.toast('Gelöscht.'); });
  on('ltNew', () => { const name = ($('#ltNewName').value || '').trim() || 'Übungspaket ' + (lk.pakete.length + 1); const np = { id: rid(), name, stuecke: [] }; lk.pakete.push(np); MT.save(); T.open = np.id; renderTeacher(); });
  on('ltImport', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const np = validPackage(await openFileAsPackage(f)); np.stuecke.forEach(st => st.melodien.forEach(m => m.id = rid())); lk.pakete = lk.pakete.filter(x => x.id !== np.id); lk.pakete.push(Object.assign({ id: np.id, name: np.name, stuecke: np.stuecke }, np.texte.length ? { texte: np.texte } : {})); MT.save(); T.open = np.id; renderTeacher(); MT.toast('Paket geöffnet.'); }
    catch (err) { MT.toast(err.message); } }, 'onchange');
  document.querySelectorAll('[data-ltopen]').forEach(b => b.onclick = () => { T.open = b.dataset.ltopen; T.draft = null; renderTeacher(); });
  if (!p) return;
  on('ltName', e => { p.name = e.target.value.trim() || p.name; MT.save(); }, 'onchange');
  on('ltFile', async e => {
    const f = e.target.files[0]; if (!f) return;
    T.file = /\.(pdf|musicxml|xml|mxl)$/i.test(f.name) || f.type === 'application/pdf' ? f : null;
    T.busy = 'Noten werden gelesen …'; renderTeacher();
    try { const r = await recognize(f); T.draft = { score: r.score, file: r.file, titel: (r.score.title || r.file).slice(0, 60), stimmen: null, bereiche: T.preArea && AREA_NAME[T.preArea] ? [T.preArea] : ['sing', 'blas', 'allg'], modul: 'noten' }; T.busy = ''; renderTeacher(); }
    catch (err) {
      T.busy = ''; renderTeacher(); const el = $('#ltErr'); el.textContent = err.message; el.hidden = false;
      // Noten nicht lesbar (z. B. Scan)? Den Liedtext gibt es vielleicht trotzdem
      if (T.file && window.TEXTT && !p.auto && !p.tmp) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.style.marginTop = '8px'; b.textContent = '📝 Nur den Liedtext in den Texttrainer laden';
        b.onclick = () => { const f2 = T.file; T.file = null; window.TEXTT.fromFile({ pid: p.id, file: f2 }); window.scrollTo(0, 0); }; el.after(b); }
    }
  }, 'onchange');
  const readDraft = () => {
    const dr = T.draft; if (!$('#ltTitle')) return; if ($('#ltTxToo')) dr.txToo = $('#ltTxToo').checked; dr.titel = ($('#ltTitle').value || '').trim() || dr.titel;
    const vs = [...document.querySelectorAll('input[name=ltV]')]; if (vs.length) { const sel = vs.filter(x => x.checked).map(x => +x.value); dr.stimmen = sel.length === vs.length ? null : sel; }
    if ($('input[name=ltZiel]')) { const z = document.querySelector('input[name=ltZiel]:checked'); dr.ziel = z ? z.value : null; const ins = document.querySelector('input[name=ltInst]:checked'); dr.inst = dr.ziel === 'blas' && ins ? ins.value || null : null; dr.bereiche = dr.ziel ? [dr.ziel] : []; }
    else dr.bereiche = [...document.querySelectorAll('input[name=ltAr]:checked')].map(x => x.value);
    dr.modul = (document.querySelector('input[name=ltMod]:checked') || {}).value || 'noten';
  };
  document.querySelectorAll('input[name=ltV],input[name=ltZiel],input[name=ltInst]').forEach(x => x.onchange = () => { readDraft(); renderTeacher(); });
  on('ltTitle', () => { readDraft(); renderTeacher(); }, 'onchange');
  document.querySelectorAll('[data-ltprev]').forEach(b => b.onclick = () => { readDraft(); const m = draftMelodies().melodien[+b.dataset.ltprev]; preview(m.s, $('#ltPrevBox')); });
  on('ltCancel', () => { if (T.draft && T.draft.kind === 'edit') clearEntwurf(); T.draft = null; T.file = null; renderTeacher(); });
  on('ltWrite', () => startEdit());
  on('ltKI', () => { T.draft = { kind: 'ki', wish: '', answer: '' }; renderTeacher(); });
  kiBind();
  document.querySelectorAll('[data-ltedit]').forEach(b => b.onclick = async () => { try { await loadScript('noteneditor.js'); } catch (e) { return MT.toast(e.message); } startEdit(p.stuecke[+b.dataset.ltedit], +b.dataset.ltedit); });
  on('ltEdTitle', e => { T.draft.titel = e.target.value.trim(); saveEntwurf(); }, 'oninput');
  on('ltEdNext', () => {
    const dr = T.draft, err = $('#ltErr'), show = m => { err.textContent = m; err.hidden = false; };
    if (!EDI || !dr.ed) return;
    if (!dr.ed.items.some(it => !it.rest)) return show('Bitte zuerst Noten eintippen.');
    const text = EDI.text(), mel = MT.parseMel(text); if (mel.error) return show(mel.error);
    dr.text = text; dr.titel = ($('#ltEdTitle').value || '').trim() || dr.titel || 'Meine Melodie'; dr.step = 'settings';
    saveEntwurf(); renderTeacher();
  });
  on('ltEdBack', () => { readDraft(); T.draft.step = 'write'; renderTeacher(); });
  on('ltAdd', () => {
    readDraft(); const dr = T.draft, err = $('#ltErr');
    if (p.tmp && !dr.ziel) { err.textContent = 'Bitte wählen: für Singen oder für Blasinstrument.'; err.hidden = false; return; }
    if (!dr.bereiche.length) { err.textContent = 'Bitte mindestens einen Bereich ankreuzen.'; err.hidden = false; return; }
    const P = p.tmp ? autoPack(dr.ziel) : p;
    const r = draftMelodies();
    if (!r.melodien.length) { err.textContent = 'Bitte mindestens eine Stimme auswählen.'; err.hidden = false; return; }
    const bad = r.melodien.find(m => MT.parseMel(m.s).error);
    if (bad) { err.textContent = `„${bad.t}“: ${MT.parseMel(bad.s).error}`; err.hidden = false; return; }
    const neu = { id: rid(), titel: r.title.slice(0, 60), bereiche: dr.bereiche, modul: dr.modul, melodien: r.melodien.map(m => Object.assign({ t: m.t, s: m.s, stimme: m.stimme }, Number.isInteger(m.k) ? { k: m.k } : {})) };
    if (dr.replace != null && P.stuecke[dr.replace]) { neu.id = P.stuecke[dr.replace].id; P.stuecke[dr.replace] = neu; } else P.stuecke.push(neu);
    if (dr.kind === 'edit') clearEntwurf();
    if (p.tmp) T.open = P.id;
    MT.save(); syncAuto(P); const wasRep = dr.replace != null; T.draft = null;
    const txFile = dr.txToo && T.file; T.file = null;
    if (txFile && window.TEXTT) { MT.toast('Stück hinzugefügt – jetzt wird der Liedtext gelesen.'); window.TEXTT.fromFile({ pid: P.id, file: txFile }); window.scrollTo(0, 0); return; }
    renderTeacher();
    MT.toast(P.auto ? `„${neu.titel}“ steht jetzt unter „Von meiner Lehrkraft“${neu.bereiche.length === 1 ? ' (' + AREA_NAME[neu.bereiche[0]] + ')' : ''}. Zum Weitergeben unten teilen.` : wasRep ? (P.sync ? 'Änderungen gespeichert – Schüler mit Klassen-Code bekommen sie automatisch.' : 'Änderungen gespeichert. Teile das Paket neu, damit die Schüler sie bekommen.') : 'Stück hinzugefügt.');
  });
  document.querySelectorAll('[data-ltrm]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich entfernen?'; return; } p.stuecke.splice(+b.dataset.ltrm, 1); MT.save(); syncAuto(p); renderTeacher(); });
  document.querySelectorAll('[data-ltplay]').forEach(b => b.onclick = () => { const [i, j] = b.dataset.ltplay.split('|').map(Number); preview(p.stuecke[i].melodien[j].s, b.closest('.cust').querySelector('.sheet')); });
  on('ltDelPack', e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen? (vorher als Datei sichern)'; return; } lk.pakete = lk.pakete.filter(x => x.id !== p.id); if (p.auto) removePackage(p.id); dropCode(p); MT.save(); T.open = null; renderTeacher(); });
  const link = async () => { const url = await packLink(p); const inp = $('#ltLink'); inp.value = url; return url; };
  if ($('#ltKlForm')) $('#ltKlForm').onsubmit = async e => {
    e.preventDefault(); const code = normKlCode($('#ltKlCode').value), b = $('#ltKlGo');
    if (code.length < 3) return MT.toast('Der Code braucht mindestens 3 Zeichen (Buchstaben, Zahlen, Unterstrich).');
    const url = await link();
    if (!/^https:\/\//.test(url)) return MT.toast('Codes gehen nur, wenn die App über ihre Internetadresse geöffnet ist.');
    if (url.length > CODE_MAX_URL) return MT.toast('Das Paket ist zu groß für einen Code. Bitte als Link oder Datei weitergeben, oder das Paket aufteilen.');
    b.disabled = true; b.textContent = 'Lege an …';
    try { await createKlCode(code, url); p.code = code; p.codeHash = packHash(p); MT.save(); renderTeacher(); MT.toast(`Klassen-Code „${code}“ ist angelegt.`); }
    catch (err) { MT.toast(err.message); b.disabled = false; b.textContent = p.code ? 'Neuen Code anlegen' : 'Code anlegen'; }
  };
  if ($('#ltSyncForm')) $('#ltSyncForm').onsubmit = async e => {
    e.preventDefault(); const code = normKlCode($('#ltKlCode').value), b = $('#ltKlGo');
    if (code.length < 3) return MT.toast('Der Code braucht mindestens 3 Zeichen (Buchstaben, Zahlen, Unterstrich).');
    b.disabled = true; b.textContent = 'Lege an …';
    try { const h = packHash(p); await syncPost({ code, paket: slim(p) }); p.code = code; p.sync = true; p.codeHash = h; p.syncErr = ''; MT.save(); renderTeacher(); MT.toast(`Klassen-Code „${code}“ ist angelegt.`); }
    catch (err) { MT.toast(err.message); b.disabled = false; b.textContent = 'Code anlegen'; }
  };
  on('ltSyncDel', async e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; }
    try { await syncPost({ code: p.code, loeschen: true }); delete p.code; delete p.sync; delete p.codeHash; MT.save(); renderTeacher(); MT.toast('Code gelöscht.'); } catch (err) { MT.toast(err.message); } });
  on('ltShare', async () => { const url = await link(); if (!MT.canShareLinks()) return MT.toast('Teilen geht, wenn die App über ihre Internetadresse geöffnet ist.'); MT.shareLink('Übungspaket „' + p.name + '“', url, $('#ltLink')); });
  on('ltCopy', async () => { const url = await link(); try { await navigator.clipboard.writeText(url); MT.toast('Link kopiert – z. B. in mebis, ByCS Drive, Mail oder Messenger einfügen.'); } catch (e) { const i = $('#ltLink'); i.hidden = false; i.select(); MT.toast('Link markiert – bitte kopieren.'); } });
  on('ltQR', async () => {
    const box = $('#ltQRBox'); if (!box.hidden) { box.hidden = true; return; }
    const url = await link();
    try {
      await loadScript('lib/qrcode/qrcode.js');
      const qr = window.qrcode(0, 'L'); qr.addData(url, 'Byte'); qr.make();
      box.innerHTML = `<div style="background:#fff;padding:12px;border-radius:12px;display:inline-block;max-width:100%">${qr.createSvgTag({ cellSize: 6, margin: 4, scalable: true }).replace('<svg ', '<svg style="width:min(420px,80vw);height:auto;display:block" ')}</div>
        <p class="lead" style="margin:8px 0 0;font-size:14px">Mit der Handy-Kamera scannen. Tipp: am Beamer groß zeigen. ${url.length > 1500 ? 'Der Code ist sehr fein, weil das Paket groß ist – falls das Scannen nicht klappt, lieber den Link oder die Datei weitergeben.' : ''}</p>`;
      box.hidden = false;
    } catch (e) { box.innerHTML = '<p class="lead">Das Paket ist zu groß für einen QR-Code. Bitte den Link oder die Datei weitergeben (oder das Paket aufteilen).</p>'; box.hidden = false; }
  });
  on('ltSave', () => {
    const blob = new Blob([JSON.stringify(slim(p), null, 1)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = (p.name.replace(/[\\/:*?"<>|]+/g, '').trim() || 'Uebungspaket') + '.musiktrainer.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    MT.toast('Datei gespeichert – du kannst sie z. B. in ByCS Drive oder mebis hochladen.');
  });
}
function preview(src, box) {
  const mel = MT.parseMel(src); if (mel.error) return MT.toast(mel.error);
  const svg = box.querySelector('svg'); box.hidden = false;
  const ms = mel.notes.filter(n => !n.rest).map(n => n.m), avg = ms.reduce((a, x) => a + x, 0) / ms.length;
  const draw = hl => MT.drawSheet(svg, mel.notes, mel.beats, avg < 57 ? 'bass' : 'treble', { names: true, hl });
  draw(-1); MT.playNotes(mel.notes, draw, 60 / bpm());
}

/* ---------- Schüler: Melodie komponieren (Musik allgemein) ---------- */
let KO = { id: null, tempo: 90, bars: 8 }, KED = null;
const komps = () => { const d = MT.db(); if (!Array.isArray(d.komp)) d.komp = []; return d.komp; };
function kompHome() { const el = $('#homeKomp'); if (!el) return; const n = komps().length; el.textContent = n ? n + (n === 1 ? ' Melodie' : ' Melodien') : 'Noch keine Melodie'; }
async function renderKomp() {
  const v = $('#v-komp'), list = komps(), cur = KO.id && list.find(k => k.id === KO.id);
  if (KED) { KED.destroy(); KED = null; }
  v.innerHTML = `<button class="btn small ghost back" id="koBack">← Menü</button><h1>Melodie komponieren</h1>
    <p class="lead">Wähle oben einen Notenwert und tippe in die Notenzeile. Mit ▶ Anhören spielt das Klavier deine Melodie.${MT.school() ? ' <b>Leihgerät:</b> Deine Melodie wird nicht gespeichert.' : ''}</p>
    <div class="row" style="align-items:end;gap:10px"><label style="display:grid;gap:4px;font-weight:700;flex:1;min-width:180px">Titel <input type="text" id="koTitle" maxlength="60" placeholder="Meine Melodie" value="${esc(cur ? cur.t : '')}"></label>
      <label style="display:grid;gap:4px;font-weight:700">Wie viele Takte? <select id="koBars">${Array.from({ length: 16 }, (_, i) => i + 1).map(n => `<option value="${n}"${(cur && cur.ed && cur.ed.bars ? cur.ed.bars : KO.bars) === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label style="display:grid;gap:4px;font-weight:700">Tempo <select id="koTempo">${[[66, 'langsam'], [90, 'mittel'], [120, 'schnell']].map(([b, n]) => `<option value="${b}"${KO.tempo === b ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div id="koEd" style="margin-top:8px"><p class="lead">Wird geladen …</p></div>
    <details id="koKl" style="margin-top:10px;position:sticky;bottom:0;z-index:5;background:var(--bg);padding:6px 0 8px;border-top:1px solid var(--line)" ${localStorage.getItem('mtKoKl') === '0' ? '' : 'open'}><summary style="font-weight:700;cursor:pointer">🎹 Mit der Klaviatur schreiben</summary>
      <p class="lead" style="margin:6px 0">Notenwert oben wählen, dann eine Taste antippen – die Note erscheint an der Einfügemarke. Ist eine Note ausgewählt, ändert die Taste ihre Tonhöhe.</p>
      <div class="row" style="margin:0 0 8px"><button class="btn small ghost" type="button" id="koRest">Pause einfügen</button></div><div id="koKeys"></div></details>
    <div class="row" style="margin-top:8px"><button class="btn primary" id="koNew" type="button">+ Neue Melodie</button></div>
    ${list.length ? `<div class="panel"><h2>Meine Melodien</h2><div class="plist">${list.map(k => `<div class="row" style="justify-content:space-between;align-items:center;gap:8px"><span><b>${esc(k.t || 'Ohne Titel')}</b>${k.id === KO.id ? ' <small class="meta">(gerade offen)</small>' : ''}</span><span class="row"><button class="btn small" data-koopen="${esc(k.id)}">Öffnen</button><button class="btn small ghost" data-kodel="${esc(k.id)}">Löschen</button></span></div>`).join('')}</div></div>` : ''}`;
  $('#koBack').onclick = () => MT.show('home');
  $('#koTempo').onchange = e => { KO.tempo = +e.target.value; };
  $('#koBars').onchange = e => {
    const n = +e.target.value; if (!KED) return; const S = KED.state, old = S.bars; S.bars = n;
    if (!KED.fits()) { S.bars = old; e.target.value = old; return MT.toast('Deine Melodie ist schon länger. Lösche erst ein paar Noten.'); }
    KO.bars = n; KED.refresh(); const k = KO.id && komps().find(x => x.id === KO.id); if (k) { k.ed = S; MT.save(); }
  };
  $('#koTitle').oninput = e => { const k = KO.id && komps().find(x => x.id === KO.id); if (k) { k.t = e.target.value.trim(); MT.save(); } };
  $('#koNew').onclick = () => { KO.id = null; renderKomp(); setTimeout(() => { const t = $('#koTitle'); if (t) t.focus(); }, 50); };
  v.querySelectorAll('[data-koopen]').forEach(b => b.onclick = () => { KO.id = b.dataset.koopen; renderKomp(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  v.querySelectorAll('[data-kodel]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; }
    const d = MT.db(); d.komp = komps().filter(k => k.id !== b.dataset.kodel); if (KO.id === b.dataset.kodel) KO.id = null; MT.save(); kompHome(); renderKomp(); });
  try { await loadScript('noteneditor.js'); } catch (e) { $('#koEd').innerHTML = `<p class="ferr">${esc(e.message)}</p>`; return; }
  if (MT.view() !== 'komp') return;
  const state = cur ? cur.ed : { k: 0, ts: '4/4', pick: 0, clef: 'treble', items: [], bars: KO.bars };
  if (!state.bars) state.bars = 16;
  KED = window.NotenEditor.open($('#koEd'), { state, piano: true, closed: true, bpm: () => KO.tempo, onChange: S => {
    let k = KO.id && komps().find(x => x.id === KO.id);
    if (!k) { if (!S.items.length) return; k = { id: rid(), t: ($('#koTitle').value || '').trim(), ed: S }; komps().unshift(k); KO.id = k.id; kompHome(); }
    k.ed = S; k.zeit = Date.now(); MT.save();
  } });
  micRow($('#koKl'), m => { if (KED) KED.addMidi(m); });
  $('#koKl').ontoggle = () => { try { localStorage.setItem('mtKoKl', $('#koKl').open ? '1' : '0'); } catch (e) {} };
  try { await loadScript('klavier.js'); } catch (e) { return; }
  if (MT.view() !== 'komp' || !$('#koKeys')) return;
  window.Klavier.create($('#koKeys'), { from: 43, to: 91, keyW: innerWidth < 600 ? 38 : 44, height: 170, center: 67,
    onDown: (m, vel) => { window.Klavier.grand(m, vel, 0, 0.8); if (KED) KED.addMidi(m); } });
  window.Klavier.grandLoad();
  $('#koRest').onclick = () => { if (KED) KED.addRest(); };
}

/* ---------- Einbindung ---------- */
async function fromHash() {
  const m = location.hash.match(/^#paket=([A-Za-z0-9_-]+)$/);
  if (m) {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    try { const r = importPackage(await unpackCode(m[1])); setTimeout(() => MT.toast(r.isNew ? `Paket „${r.p.name}“ ist da – viel Spaß beim Üben!` : `Paket „${r.p.name}“ wurde aktualisiert.`), 400); if (MT.P()) MT.show('lk'); }
    catch (e) { setTimeout(() => MT.toast(e.message || 'Der Link ist beschädigt.'), 400); }
    return;
  }
  if (/^#lehrkraft$/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} MT.show('lkt'); }
}
window.LK = {
  rerender() { if (MT.view() === 'lkt') renderTeacher(); },
  openKlassen() { T.sec = 'klassen'; T.area = null; T.open = null; T.draft = null; MT.show('lkt'); },
  openUsers() { T.sec = 'users'; T.area = null; T.open = null; T.draft = null; MT.show('lkt'); },
  openAdmin() { T.sec = 'admin'; T.area = null; T.open = null; T.draft = null; MT.show('lkt'); setTimeout(() => { renderTeacher(); const e = $('#ltBandPw'); if (e) e.scrollIntoView({ block: 'center' }); }, 0); },
  texte: {
    // Pakete der Lehrkraft (zum Speichern eines Liedtexts)
    packs: () => LK().pakete.filter(p => !p.auto && !p.tmp).map(p => ({ id: p.id, name: p.name })),
    save(pid, t) {
      const lk = LK(); let p = pid && lk.pakete.find(x => x.id === pid && !x.auto);
      if (!p) { p = { id: rid(), name: String(t.titel || 'Liedtext').slice(0, 60), stuecke: [] }; lk.pakete.push(p); }
      p.texte = p.texte || [];
      const v = validTexte([t])[0]; if (!v) throw new Error('Der Liedtext ist leer.');
      const i = p.texte.findIndex(x => x.id === v.id); if (i >= 0) p.texte[i] = v; else p.texte.push(v);
      MT.save(); return p.id;
    },
    openPack(pid) { T.open = pid; T.draft = null; MT.show('lkt'); setTimeout(() => { if (pack(pid)) { T.open = pid; renderTeacher(); } }, 0); },
    // Liedtexte aus erhaltenen Paketen (Schüler)
    received: () => LK().erhalten.flatMap(x => (x.texte || []).map(t => ({ key: x.id + '_' + t.id, titel: t.titel, stimmen: t.stimmen, paket: x.name })))
  },
  // Leadsheets mit Akkorden (Band)
  akkorde: {
    packs: () => LK().pakete.filter(p => !p.auto && !p.tmp).map(p => ({ id: p.id, name: p.name })),
    save(pid, a) {
      const lk = LK(); let p = pid && lk.pakete.find(x => x.id === pid && !x.auto);
      if (!p) { p = lk.pakete.find(x => x.name === 'Band – Leadsheets' && !x.auto) || { id: rid(), name: 'Band – Leadsheets', stuecke: [] }; if (!lk.pakete.includes(p)) lk.pakete.push(p); }
      p.akkorde = p.akkorde || [];
      const v = validAkk([a])[0]; if (!v) throw new Error('Das Leadsheet ist leer.');
      const i = p.akkorde.findIndex(x => x.id === v.id); if (i >= 0) p.akkorde[i] = v; else p.akkorde.push(v);
      MT.save(); pushChanged(); return { pid: p.id, id: v.id, name: p.name };
    },
    remove(pid, id) { const p = LK().pakete.find(x => x.id === pid); if (!p || !p.akkorde) return; p.akkorde = p.akkorde.filter(a => a.id !== id); MT.save(); pushChanged(); },
    openPack(pid) { T.open = pid; T.draft = null; MT.show('lkt'); setTimeout(() => { if (pack(pid)) { T.open = pid; renderTeacher(); } }, 0); },
    // eigene (Lehrkraft) und erhaltene (Schüler)
    own: () => LK().pakete.filter(p => !p.auto && !p.tmp).flatMap(p => (p.akkorde || []).map(a => ({ key: 'o_' + p.id + '_' + a.id, pid: p.id, id: a.id, titel: a.titel, text: a.text, paket: p.name, own: true }))),
    received: () => LK().erhalten.flatMap(x => (x.akkorde || []).map(a => ({ key: x.id + '_' + a.id, titel: a.titel, text: a.text, paket: x.name })))
  },
  // Noten (z. B. aus dem Foto-Scan) in „Meine Noten – Singen/Blasinstrument“ übernehmen
  addToModule(score, title, ziel, orig) {
    const r = window.Notenleser.toMelodies(score, { title }), mel = r.melodien.filter(m => !MT.parseMel(m.s).error);
    if (!mel.length) throw new Error('In diesen Noten wurde keine Melodie gefunden, die sich übernehmen lässt.');
    const p = autoPack(ziel), st = { id: rid(), titel: String(r.title || title).slice(0, 60), bereiche: [ziel], modul: 'noten', melodien: mel.map(m => Object.assign({ t: m.t, s: m.s, stimme: m.stimme }, Number.isInteger(m.k) ? { k: m.k } : {})) };
    p.stuecke.push(st); MT.save(); const sy = syncAuto(p);
    // Foto/Scan (Martin 9.12.): Originalseiten mit nach „Unsere Lieder“, damit die Schüler beim Mitsingen das echte Notenblatt sehen
    const og = orig && orig.length && p.auto === 'sing' && liederRoom() && !demo() && SCL().setOrig ? Promise.resolve(sy).then(() => SCL().setOrig(st.titel, orig)) : null;
    return { paket: p.name, titel: st.titel, n: mel.length, ref: { pid: p.id, sid: st.id }, orig: og };
  },
  hidden: (kind, id) => isHidden(kind, id),
  removeFromModule(pid, sid) { removeFromModules(pid, sid); if (MT.view() === 'lk') renderStudent();
  },
  show(v) {
    if (v === 'home') { homeInfo(); kompHome(); }
    if (v === 'komp') renderKomp();
    if (v === 'lk') renderStudent();
    if (v === 'lkt') { T.draft = null; T.busy = ''; renderTeacher(); }
    const fl = $('#lkLink'); if (fl) fl.parentNode.hidden = v === 'lkt' || v === 'ttx';
  }
};
{ const fl = document.getElementById('lkLink'); if (fl) fl.addEventListener('click', e => { e.preventDefault(); MT.show('lkt'); window.scrollTo(0, 0); }); } // ohne Hash-Wechsel, sonst meldet sich die Zurück-Abfrage
window.addEventListener('hashchange', fromHash);
setTimeout(() => pullUpdates(), 1500);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { pullUpdates(); if (unlocked()) pushChanged(); } });
window.addEventListener('online', () => { pullUpdates(); if (unlocked()) pushChanged(); });
fromHash();
if (MT.songChips) MT.songChips();
if (MT.view() === 'home') { homeInfo(); kompHome(); }
})();
