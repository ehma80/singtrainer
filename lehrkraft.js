/* Musiktrainer: „Für Lehrkräfte“ (Übungspakete erstellen) und „Von meiner Lehrkraft“ (Pakete üben)
   Alles läuft auf dem Gerät: Die Lehrkraft liest eine Noten-PDF (Sibelius/Finale) oder MusicXML ein, die App macht daraus
   Übungsmelodien. Das Paket teilt die Lehrkraft selbst – als Link, QR-Code oder Datei (z. B. über ByCS Drive oder mebis).
   Es gibt keinen Server, keine Anmeldung und es werden keine Daten übertragen. */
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
function slim(p) { return { v: 1, id: p.id, name: p.name, zeit: new Date().toISOString().slice(0, 10), stuecke: p.stuecke.map(st => ({ id: st.id, titel: st.titel, bereiche: st.bereiche, modul: st.modul, melodien: st.melodien.map(m => Object.assign({ t: m.t, s: m.s, stimme: m.stimme }, Number.isInteger(m.k) ? { k: m.k } : {})) })) }; }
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
function validPackage(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.stuecke)) throw new Error('Das ist kein Übungspaket des Musiktrainers.');
  return {
    id: String(p.id || rid()).replace(/[^a-z0-9]/gi, '').slice(0, 20) || rid(), name: String(p.name || 'Übungspaket').slice(0, 60), zeit: String(p.zeit || '').slice(0, 10),
    stuecke: p.stuecke.slice(0, 60).map(st => ({
      id: String(st.id || rid()).replace(/[^a-z0-9]/gi, '').slice(0, 20) || rid(), titel: String(st.titel || 'Stück').slice(0, 60),
      bereiche: (Array.isArray(st.bereiche) ? st.bereiche : []).filter(b => AREA_NAME[b]), modul: MODUL_NAME[st.modul] ? st.modul : 'noten',
      melodien: (Array.isArray(st.melodien) ? st.melodien : []).slice(0, 40).filter(m => m && typeof m.s === 'string' && m.s.length < 9000 && !MT.parseMel(m.s).error)
        .map(m => Object.assign({ t: String(m.t || st.titel || 'Melodie').slice(0, 60), s: m.s, stimme: String(m.stimme || '').slice(0, 40) }, Number.isInteger(m.k) && Math.abs(m.k) <= 7 ? { k: m.k } : {}))
    })).filter(st => st.melodien.length)
  };
}

/* ---------- Schüler: Paket übernehmen ---------- */
function importPackage(raw) {
  const p = validPackage(raw), d = MT.db(), lk = LK();
  if (!p.stuecke.length) throw new Error('In diesem Paket sind keine Melodien.');
  const keep = [];
  p.stuecke.forEach(st => st.melodien.forEach((m, i) => keep.push({ id: 'lk_' + p.id + '_' + st.id + '_' + i, t: m.t, s: m.s, lk: p.id,
    lkInfo: { paket: p.name, titel: st.titel, stimme: m.stimme, bereiche: st.bereiche, modul: st.modul, stueck: st.id } })));
  const ids = new Set(keep.map(x => x.id));
  const isNew = !lk.erhalten.some(x => x.id === p.id);
  d.custom = d.custom.filter(c => c.lk !== p.id || ids.has(c.id));
  keep.forEach(x => { const i = d.custom.findIndex(c => c.id === x.id); if (i >= 0) d.custom[i] = x; else d.custom.push(x); });
  lk.erhalten = lk.erhalten.filter(x => x.id !== p.id); lk.erhalten.push({ id: p.id, name: p.name, zeit: p.zeit, geladen: Date.now() });
  MT.save();
  return { p, isNew };
}
function removePackage(id) { const d = MT.db(), lk = LK(); lk.erhalten = lk.erhalten.filter(x => x.id !== id); d.custom = d.custom.filter(c => c.lk !== id); MT.save(); }
const myItems = () => { const ar = MT.area(); return MT.db().custom.filter(c => c.lk && c.lkInfo && (!c.lkInfo.bereiche.length || c.lkInfo.bereiche.includes(ar))); };
function homeInfo() {
  const el = $('#homeK'); if (!el) return;
  const n = new Set(myItems().map(c => c.lk + c.lkInfo.stueck)).size;
  el.textContent = !LK().erhalten.length ? 'Noch kein Paket' : n ? n + (n === 1 ? ' Stück' : ' Stücke') : 'Nichts für diesen Bereich';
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
  let h = (MT.P() ? '<button class="btn small ghost back" id="lkBack">← Menü</button>' : '') + `<h1>Von meiner Lehrkraft</h1>
    <p class="lead">Hier übst du die Stücke aus den Übungspaketen deiner Lehrkraft – im Bereich <b>${esc(AREA_NAME[ar] || ar)}</b>${ar === 'blas' ? ', automatisch in der Stimmung deines Instruments' : ''}. Ein Paket bekommst du als Link, QR-Code oder Datei.</p>`;
  h += lk.erhalten.map(pk => {
    const P = byPack[pk.id]; if (!P) return '';
    return `<h2 style="margin:18px 0 8px">${esc(pk.name)}</h2><div class="plist">` + Object.values(P).map(list => {
      const info = list[0].lkInfo;
      return `<div class="cust"><div><b>${esc(info.titel)}</b><div class="meta">${esc(MODUL_NAME[info.modul] || '')}</div></div><div class="plist">` + list.map(c => {
        const d = MT.done(c.id), mel = MT.parseMel(c.s), n = mel.error ? 0 : mel.notes.filter(x => !x.rest && !x.tied).length;
        const label = list.length > 1 ? c.t.replace(info.titel + ' – ', '') : (info.stimme || 'Melodie');
        return `<div class="row" style="justify-content:space-between;align-items:center;gap:8px"><span>${esc(label)} <small class="meta">${n} Töne</small>${d ? ` <span style="color:var(--ok);font-weight:800">✓ ${d}×</span>` : ''}</span><button class="btn small primary" data-lkplay="${esc(c.id)}">Üben</button></div>`;
      }).join('') + '</div></div>';
    }).join('') + '</div>';
  }).join('');
  if (lk.erhalten.length && !items.length) h += '<p class="lead" style="margin-top:12px">In deinen Paketen ist nichts für diesen Bereich. Wechsle im Menü den Bereich oder frag deine Lehrkraft.</p>';
  h += `<div class="panel"><h2>${lk.erhalten.length ? 'Pakete' : 'Paket öffnen'}</h2>
    <p class="lead" style="margin-bottom:10px">Tippe auf den Link deiner Lehrkraft oder scanne den QR-Code mit der Kamera. Hast du eine Paket-Datei (z. B. aus ByCS Drive oder mebis), öffne sie hier.</p>
    ${lk.erhalten.length ? '<div class="plist" style="margin-bottom:10px">' + lk.erhalten.map(pk => `<div class="row" style="justify-content:space-between;align-items:center"><span><b>${esc(pk.name)}</b> <small class="meta">${pk.zeit ? 'vom ' + esc(pk.zeit.split('-').reverse().join('.')) : ''}</small></span><button class="btn small ghost" data-lkdel="${esc(pk.id)}">Entfernen</button></div>`).join('') + '</div>' : ''}
    <label class="btn" for="lkFile" tabindex="0">Paket-Datei öffnen</label><input type="file" id="lkFile" accept=".json,application/json" hidden></div>`;
  v.innerHTML = h;
  if ($('#lkBack')) $('#lkBack').onclick = () => MT.show('home');
  $('#lkFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const r = importPackage(await openFileAsPackage(f)); MT.toast(r.isNew ? `Paket „${r.p.name}“ ist da – viel Spaß beim Üben!` : `Paket „${r.p.name}“ wurde aktualisiert.`); renderStudent(); } catch (err) { MT.toast(err.message); } };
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
const unlocked = () => sessionOpen && !!pwRec();
async function pwHash(pw, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' }, base, 256));
  return [...bits].map(b => b.toString(16).padStart(2, '0')).join('');
}
function openSession() { sessionOpen = true; try { sessionStorage.setItem('mtLehrkraftOffen', '1'); } catch (e) {} }
/* kleine Bilder für die Anleitung */
const PIC = {
  pdf: '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect x="12" y="6" width="36" height="48" rx="4" fill="#fff" stroke="#6d4bb8" stroke-width="3"/><g stroke="#6d4bb8" stroke-width="1.6"><line x1="18" y1="18" x2="42" y2="18"/><line x1="18" y1="22" x2="42" y2="22"/><line x1="18" y1="26" x2="42" y2="26"/><line x1="18" y1="30" x2="42" y2="30"/><line x1="18" y1="34" x2="42" y2="34"/></g><ellipse cx="26" cy="31" rx="3.2" ry="2.4" fill="#6d4bb8"/><line x1="29" y1="31" x2="29" y2="16" stroke="#6d4bb8" stroke-width="1.6"/><ellipse cx="36" cy="27" rx="3.2" ry="2.4" fill="#6d4bb8"/><line x1="39" y1="27" x2="39" y2="13" stroke="#6d4bb8" stroke-width="1.6"/><rect x="30" y="40" width="26" height="16" rx="4" fill="#e5484d"/><text x="43" y="52" font-size="10" font-weight="800" fill="#fff" text-anchor="middle" font-family="system-ui,sans-serif">PDF</text></svg>',
  pick: '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect x="6" y="8" width="52" height="48" rx="8" fill="#fff" stroke="#6d4bb8" stroke-width="3"/><rect x="14" y="17" width="10" height="10" rx="2.5" fill="#1f7a52"/><path d="M16.5 22l2.3 2.3 4-4.6" stroke="#fff" stroke-width="2" fill="none"/><line x1="29" y1="22" x2="50" y2="22" stroke="#6d4bb8" stroke-width="3" stroke-linecap="round"/><rect x="14" y="31" width="10" height="10" rx="2.5" fill="#1f7a52"/><path d="M16.5 36l2.3 2.3 4-4.6" stroke="#fff" stroke-width="2" fill="none"/><line x1="29" y1="36" x2="46" y2="36" stroke="#6d4bb8" stroke-width="3" stroke-linecap="round"/><rect x="14" y="45" width="10" height="10" rx="2.5" fill="none" stroke="#6d4bb8" stroke-width="2"/><line x1="29" y1="50" x2="42" y2="50" stroke="#6d4bb8" stroke-width="3" stroke-linecap="round"/></svg>',
  share: '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect x="4" y="10" width="26" height="26" rx="3" fill="#fff" stroke="#6d4bb8" stroke-width="3"/><g fill="#6d4bb8"><rect x="9" y="15" width="6" height="6"/><rect x="19" y="15" width="6" height="6"/><rect x="9" y="25" width="6" height="6"/><rect x="18" y="24" width="3" height="3"/><rect x="22" y="28" width="3" height="3"/></g><rect x="38" y="6" width="22" height="40" rx="5" fill="#fff" stroke="#6d4bb8" stroke-width="3"/><circle cx="49" cy="40" r="2" fill="#6d4bb8"/><path d="M44 18l4 4 7-8" stroke="#1f7a52" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M14 46c4 8 14 10 22 4" stroke="#e5484d" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M33 46l4 3.5-4.5 2.5" stroke="#e5484d" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'
};
const STEPS = [['pdf', 'Noten wählen', 'PDF, MusicXML oder selbst schreiben'], ['pick', 'Einstellen', 'Stimmen, Bereich, Übungsart'], ['share', 'Weitergeben', 'Link, QR-Code oder Datei']];
const stepsHTML = (cur = 0) => `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:6px 0 4px">${STEPS.map(([pic, t, d], i) => `<div style="border:2px solid ${cur === i + 1 ? '#6d4bb8' : 'var(--line)'};${cur && cur !== i + 1 ? 'opacity:.55;' : ''}border-radius:14px;padding:10px 6px;background:var(--card);display:grid;justify-items:center;align-content:start;text-align:center;gap:3px"><div style="position:relative;width:52px;height:52px">${PIC[pic].replace(/width="64" height="64"/, 'width="52" height="52"')}<b style="position:absolute;top:-6px;left:-8px;background:#6d4bb8;color:#fff;border-radius:999px;width:22px;height:22px;display:grid;place-items:center;font-size:13px">${i + 1}</b></div><b style="font-size:15px;line-height:1.2">${t}</b><span class="meta" style="font-size:12.5px;line-height:1.3">${d}</span></div>`).join('')}</div>`;

/* ---------- Lehrkraft: Pakete erstellen ---------- */
let T = { open: null, draft: null, busy: '', qr: null };
const pack = id => LK().pakete.find(p => p.id === id);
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
  if (dr.kind === 'edit') return { title: dr.titel, melodien: [{ t: dr.titel, s: dr.text, stimme: '', k: dr.ed.k }], hinweise: [] };
  const r = N.toMelodies(dr.score, { title: dr.titel || dr.score.title || dr.file, stimmen: dr.stimmen });
  return r;
}
function renderTeacher() {
  const v = $('#v-lkt'), lk = LK();
  let h = `<button class="btn small ghost back" id="lktBack">← ${T.open ? 'Alle Pakete' : (MT.P() ? 'Menü' : 'Zurück')}</button><h1>Für Lehrkräfte</h1>`;
  if (!unlocked()) {
    const rec = pwRec();
    h += `<p class="lead">In drei Schritten zum Übungspaket für deine Klasse:</p>${stepsHTML()}`;
    if (!rec) h += `<div class="panel"><h2>Dein Lehrkräfte-Passwort festlegen</h2><div class="form">
      <p class="lead" style="margin:0">Damit niemand sonst an deine Pakete auf diesem Gerät kommt, lege einmal ein eigenes Passwort fest.</p>
      <label>Passwort (mind. 6 Zeichen) <input type="password" id="ltPw" autocomplete="new-password"></label><label>Noch einmal <input type="password" id="ltPw2" autocomplete="new-password"></label>
      <p class="lead" style="margin:0;font-size:14px">⚠️ Das Passwort gilt nur auf diesem Gerät und lässt sich nicht wiederherstellen. Vergisst du es, sind die Pakete auf diesem Gerät weg – außer du hast sie mit „Datei speichern“ gesichert (z. B. in ByCS Drive).</p>
      <p class="ferr" id="ltPwErr" hidden></p><div class="row"><button class="btn primary" id="ltPwGo">Passwort festlegen</button></div></div></div>`;
    else h += `<div class="panel"><h2>Passwort eingeben</h2><div class="form"><label>Dein Lehrkräfte-Passwort <input type="password" id="ltPw" autocomplete="current-password"></label>
      <p class="ferr" id="ltPwErr" hidden></p><div class="row"><button class="btn primary" id="ltPwGo">Weiter</button></div>
      <details class="help"><summary>Passwort vergessen?</summary><p class="lead" style="margin:8px 0">Dann kannst du neu anfangen. Dabei werden alle Pakete auf diesem Gerät gelöscht. Gesicherte Paket-Dateien kannst du danach wieder öffnen.</p><button class="btn small ghost" id="ltPwReset">Neu anfangen und Pakete löschen</button></details></div></div>`;
    v.innerHTML = h;
    $('#lktBack').onclick = () => MT.show(MT.P() ? 'home' : 'start');
    const err = m => { const e = $('#ltPwErr'); e.textContent = m; e.hidden = false; };
    const go = async () => {
      const pw = $('#ltPw').value;
      if (!rec) {
        if (pw.length < 6) return err('Bitte mindestens 6 Zeichen.');
        if (pw !== $('#ltPw2').value) return err('Die beiden Passwörter sind nicht gleich.');
        const salt = rid() + rid();
        try { localStorage.setItem(PWKEY, JSON.stringify({ salt, hash: await pwHash(pw, salt) })); } catch (e) { return err('Auf diesem Gerät kann nichts gespeichert werden (Leihgerät oder privates Surfen?).'); }
        openSession(); MT.toast('Passwort festgelegt.'); renderTeacher(); return;
      }
      if (await pwHash(pw, rec.salt) !== rec.hash) return err('Das Passwort stimmt nicht.');
      openSession(); renderTeacher();
    };
    $('#ltPwGo').onclick = go; v.querySelectorAll('input[type=password]').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') go(); });
    const rs = $('#ltPwReset'); if (rs) rs.onclick = () => { if (!rs.dataset.sure) { rs.dataset.sure = 1; rs.textContent = 'Wirklich? Alle Pakete auf diesem Gerät werden gelöscht'; return; }
      try { localStorage.removeItem(PWKEY); } catch (e) {} LK().pakete = []; MT.save(); MT.toast('Neu angefangen – lege ein neues Passwort fest.'); renderTeacher(); };
    return;
  }
  if (!T.open) {
    h += `${stepsHTML()}
      <div class="row" style="margin-top:14px"><input type="text" id="ltNewName" maxlength="60" placeholder="Name, z. B. 6b Bläser – Advent" style="max-width:280px"><button class="btn primary" id="ltNew">+ Neues Paket</button></div>
      <div class="panel"><h2>Meine Übungspakete</h2><div class="plist">${lk.pakete.map(p => `<div class="cust"><div><b>${esc(p.name)}</b><div class="meta">${p.stuecke.length} ${p.stuecke.length === 1 ? 'Stück' : 'Stücke'}</div></div><div class="row"><button class="btn small primary" data-ltopen="${esc(p.id)}">Bearbeiten &amp; teilen</button></div></div>`).join('') || '<p class="lead" style="margin:0">Noch kein Paket.</p>'}</div>
        <div class="row" style="margin-top:12px"><label class="btn small ghost" for="ltImport" tabindex="0">Paket-Datei zum Bearbeiten öffnen</label><input type="file" id="ltImport" accept=".json,application/json" hidden></div>
        <p class="lead" style="margin:8px 0 0;font-size:14px">Pakete bleiben nur auf diesem Gerät. Tipp: mit „Datei speichern“ in deinem ByCS Drive sichern.</p></div>
      <div class="row" style="margin-top:12px"><button class="btn small ghost" id="ltLock">🔒 Sperren</button></div>`;
  } else {
    const p = pack(T.open);
    h += `<div class="panel"><div class="form"><label>Name des Pakets <input type="text" id="ltName" maxlength="60" value="${esc(p.name)}"></label></div>
      <h2 style="margin-top:16px">Stücke</h2><div class="plist">${p.stuecke.map((st, i) => `<div class="cust"><div><b>${esc(st.titel)}</b><div class="meta">${st.melodien.length} ${st.melodien.length === 1 ? 'Melodie' : 'Melodien'} · ${esc(st.bereiche.map(b => AREA_NAME[b]).join(', '))} · ${esc(MODUL_NAME[st.modul])}</div></div>
        <div class="row">${st.melodien.map((m, j) => `<button class="btn small ghost" data-ltplay="${i}|${j}">▶ ${esc(st.melodien.length > 1 ? m.t.replace(st.titel + ' – ', '') : (m.stimme || 'Melodie'))}</button>`).join('')}</div><div class="sheet" hidden><svg role="img" aria-label="Noten"></svg></div>
        <div class="row">${st.melodien.length === 1 ? `<button class="btn small ghost" data-ltedit="${i}">✏️ Noten bearbeiten</button>` : ''}<button class="btn small ghost" data-ltrm="${i}">Entfernen</button></div></div>`).join('') || '<p class="lead" style="margin:0">Noch keine Stücke – füge unten das erste hinzu.</p>'}</div></div>`;
    // Stück hinzufügen
    h += `<div class="panel"><h2>Stück hinzufügen</h2>${stepsHTML(T.draft && T.draft.step !== 'write' ? 2 : 1)}`;
    if (T.draft && T.draft.kind === 'edit' && T.draft.step === 'write') {
      h += `<div class="form" style="margin-top:10px"><label>Titel <input type="text" id="ltEdTitle" maxlength="60" value="${esc(T.draft.titel)}" placeholder="z. B. O wie wohl ist mir am Abend"></label></div>
        <div id="ltEditor" style="margin-top:8px"></div><p class="ferr" id="ltErr" hidden></p>
        <div class="row" style="margin-top:10px"><button class="btn primary" id="ltEdNext" type="button">Fertig – weiter zu Schritt 2</button><button class="btn ghost" id="ltCancel" type="button">Abbrechen</button></div>`;
    } else if (!T.draft) {
      h += `<div class="form" style="margin-top:10px"><div class="row"><label class="btn primary" for="ltFile" tabindex="0">📄 Noten-Datei wählen</label><button class="btn" id="ltWrite" type="button">✏️ Noten selbst schreiben</button></div><input type="file" id="ltFile" accept=".pdf,.musicxml,.xml,.mxl,application/pdf" hidden>
        <p class="lead" style="margin:0;font-size:14px">Kein passendes PDF? Mit „Noten selbst schreiben“ tippst du die Melodie mit Finger, Maus oder Apple Pencil ein – wie in einem Notenprogramm.</p>
        <details class="help"><summary>Welche Dateien gehen?</summary><ul><li><b>MusicXML</b> aus jedem Notenprogramm, z. B. <b>Dorico</b>, MuseScore oder Sibelius (Datei → Exportieren → MusicXML)</li><li>PDF, direkt aus <b>Sibelius</b> gespeichert (auch ältere Finale-PDFs)</li><li>Noch nicht: Scans, Fotos, PDFs aus Dorico oder MuseScore – dafür gibt es „Noten selbst schreiben“</li></ul></details>
        ${T.busy ? `<p class="lead"><b>${esc(T.busy)}</b></p>` : ''}<p class="ferr" id="ltErr" hidden></p></div>`;
    } else {
      const dr = T.draft, r = draftMelodies(), vs = dr.score ? dr.score.voices : [];
      h += `<div class="form">${dr.kind === 'edit' ? '<div class="row"><button class="btn small ghost" id="ltEdBack" type="button">← Noten weiter bearbeiten</button></div>' : ''}<label>Titel <input type="text" id="ltTitle" maxlength="60" value="${esc(dr.titel)}"></label>
        ${vs.length > 1 ? `<div><b>Welche Stimmen?</b><div class="row" style="margin-top:6px">${vs.map((vv, i) => `<label class="chk"><input type="checkbox" name="ltV" value="${i}"${!dr.stimmen || dr.stimmen.includes(i) ? ' checked' : ''}>${esc(vv.name)}</label>`).join('')}</div></div>` : ''}
        <div><b>Wo soll geübt werden?</b><div class="row" style="margin-top:6px">${Object.entries(AREA_NAME).map(([k, n]) => `<label class="chk"><input type="checkbox" name="ltAr" value="${k}"${dr.bereiche.includes(k) ? ' checked' : ''}>${n}</label>`).join('')}</div>
          <p class="lead" style="margin:4px 0 0;font-size:14px">Bläser bekommen die Noten automatisch in der Stimmung ihres Instruments, Sänger in ihrer Stimmlage.</p></div>
        <div><b>Wie soll geübt werden?</b><div class="row" style="margin-top:6px">${Object.entries(MODUL_NAME).map(([k, n]) => `<label class="chk"><input type="radio" name="ltMod" value="${k}"${dr.modul === k ? ' checked' : ''}>${n}</label>`).join('')}</div></div>
        <div><b>Bitte prüfen:</b> <span class="meta">${r.melodien.length} ${r.melodien.length === 1 ? 'Melodie' : 'Melodien'}${r.hinweise.length ? ' · ' + esc(r.hinweise.join(' ')) : ''}</span>
          <div class="row" style="margin-top:6px">${r.melodien.map((m, j) => `<button class="btn small ghost" data-ltprev="${j}" type="button">▶ ${esc(r.melodien.length > 1 ? m.t.replace(r.title + ' – ', '') : 'Anhören')}</button>`).join('')}</div>
          <div class="sheet" id="ltPrevBox" hidden><svg id="ltPrev" role="img" aria-label="Noten"></svg></div></div>
        <p class="ferr" id="ltErr" hidden></p>
        <div class="row"><button class="btn primary" id="ltAdd" type="button">${dr.replace != null ? 'Änderungen speichern' : 'Zum Paket hinzufügen'}</button><button class="btn ghost" id="ltCancel" type="button">Abbrechen</button></div></div>`;
    }
    h += '</div>';
    // Teilen
    if (p.stuecke.length) h += `<div class="panel"><h2><span style="background:#6d4bb8;color:#fff;border-radius:999px;padding:0 9px;margin-right:6px">3</span>Paket weitergeben</h2>
      <p class="lead" style="margin-bottom:10px">Schüler öffnen den Link oder scannen den QR-Code – das Paket landet in ihrer App unter „Von meiner Lehrkraft“. Schickst du später ein geändertes Paket, wird das alte ersetzt; der Fortschritt bleibt.</p>
      <div class="row"><button class="btn primary small" id="ltShare">Link teilen</button><button class="btn small" id="ltCopy">Link kopieren</button><button class="btn small" id="ltQR">QR-Code zeigen</button><button class="btn small ghost" id="ltSave">Datei speichern</button></div>
      <input type="text" id="ltLink" readonly hidden style="margin-top:10px"><div id="ltQRBox" style="margin-top:12px" hidden></div></div>`;
    h += `<div class="row" style="margin-top:16px"><button class="btn small ghost" id="ltDelPack">Paket löschen</button></div>`;
  }
  v.innerHTML = h;
  bindTeacher();
  if (T.draft && T.draft.kind === 'edit' && T.draft.step === 'write') openEditor();
}
/* Noten selbst schreiben */
let EDI = null;
async function openEditor() {
  const box = $('#ltEditor'); if (!box) return;
  box.innerHTML = '<p class="lead">Noten-Eingabe wird geladen …</p>';
  try { await loadScript('noteneditor.js'); } catch (e) { box.innerHTML = `<p class="ferr">${esc(e.message)}</p>`; return; }
  if (!$('#ltEditor')) return;
  const dr = T.draft;
  if (EDI) EDI.destroy();
  EDI = window.NotenEditor.open(box, { state: dr.ed, onChange: () => saveEntwurf() });
  dr.ed = EDI.state;
}
function saveEntwurf() { const dr = T.draft; if (!dr || dr.kind !== 'edit') return; LK().entwurf = { paket: T.open, titel: dr.titel, ed: dr.ed, replace: dr.replace, bereiche: dr.bereiche, modul: dr.modul }; MT.save(); }
function clearEntwurf() { if (LK().entwurf) { delete LK().entwurf; MT.save(); } }
function startEdit(st, idx) {
  const lk = LK();
  if (!st && lk.entwurf && lk.entwurf.paket === T.open && lk.entwurf.ed && lk.entwurf.replace == null) {
    const e = lk.entwurf; T.draft = { kind: 'edit', step: 'write', titel: e.titel || '', ed: e.ed, replace: null, bereiche: e.bereiche || ['sing', 'blas', 'allg'], modul: e.modul || 'noten' };
    setTimeout(() => MT.toast('Dein letzter Entwurf ist wieder da.'), 200);
  } else if (st) {
    const m = st.melodien[0], ed = window.NotenEditor ? window.NotenEditor.fromText(m.s, m.k) : null;
    T.draft = { kind: 'edit', step: 'write', titel: st.titel, ed, src: m.s, srcK: m.k, replace: idx, bereiche: st.bereiche.slice(), modul: st.modul };
  } else T.draft = { kind: 'edit', step: 'write', titel: '', ed: null, replace: null, bereiche: ['sing', 'blas', 'allg'], modul: 'noten' };
  renderTeacher();
}
function bindTeacher() {
  const on = (id, f, ev = 'onclick') => { const e = $('#' + id); if (e) e[ev] = f; };
  const lk = LK(), p = T.open && pack(T.open);
  on('lktBack', () => { if (T.open) { T.open = null; T.draft = null; renderTeacher(); } else MT.show(MT.P() ? 'home' : 'start'); });
  on('ltLock', () => { sessionOpen = false; try { sessionStorage.removeItem('mtLehrkraftOffen'); } catch (e) {} T.open = null; MT.show(MT.P() ? 'home' : 'start'); });
  on('ltNew', () => { const name = ($('#ltNewName').value || '').trim() || 'Übungspaket ' + (lk.pakete.length + 1); const np = { id: rid(), name, stuecke: [] }; lk.pakete.push(np); MT.save(); T.open = np.id; renderTeacher(); });
  on('ltImport', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const np = validPackage(await openFileAsPackage(f)); np.stuecke.forEach(st => st.melodien.forEach(m => m.id = rid())); lk.pakete = lk.pakete.filter(x => x.id !== np.id); lk.pakete.push({ id: np.id, name: np.name, stuecke: np.stuecke }); MT.save(); T.open = np.id; renderTeacher(); MT.toast('Paket geöffnet.'); }
    catch (err) { MT.toast(err.message); } }, 'onchange');
  document.querySelectorAll('[data-ltopen]').forEach(b => b.onclick = () => { T.open = b.dataset.ltopen; T.draft = null; renderTeacher(); });
  if (!p) return;
  on('ltName', e => { p.name = e.target.value.trim() || p.name; MT.save(); }, 'onchange');
  on('ltFile', async e => {
    const f = e.target.files[0]; if (!f) return;
    T.busy = 'Noten werden gelesen …'; renderTeacher();
    try { const r = await recognize(f); T.draft = { score: r.score, file: r.file, titel: (r.score.title || r.file).slice(0, 60), stimmen: null, bereiche: ['sing', 'blas', 'allg'], modul: 'noten' }; T.busy = ''; renderTeacher(); }
    catch (err) { T.busy = ''; renderTeacher(); const el = $('#ltErr'); el.textContent = err.message; el.hidden = false; }
  }, 'onchange');
  const readDraft = () => {
    const dr = T.draft; if (!$('#ltTitle')) return; dr.titel = ($('#ltTitle').value || '').trim() || dr.titel;
    const vs = [...document.querySelectorAll('input[name=ltV]')]; if (vs.length) { const sel = vs.filter(x => x.checked).map(x => +x.value); dr.stimmen = sel.length === vs.length ? null : sel; }
    dr.bereiche = [...document.querySelectorAll('input[name=ltAr]:checked')].map(x => x.value);
    dr.modul = (document.querySelector('input[name=ltMod]:checked') || {}).value || 'noten';
  };
  document.querySelectorAll('input[name=ltV]').forEach(x => x.onchange = () => { readDraft(); renderTeacher(); });
  on('ltTitle', () => { readDraft(); renderTeacher(); }, 'onchange');
  document.querySelectorAll('[data-ltprev]').forEach(b => b.onclick = () => { readDraft(); const m = draftMelodies().melodien[+b.dataset.ltprev]; preview(m.s, $('#ltPrevBox')); });
  on('ltCancel', () => { if (T.draft && T.draft.kind === 'edit') clearEntwurf(); T.draft = null; renderTeacher(); });
  on('ltWrite', () => startEdit());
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
    if (!dr.bereiche.length) { err.textContent = 'Bitte mindestens einen Bereich ankreuzen.'; err.hidden = false; return; }
    const r = draftMelodies();
    if (!r.melodien.length) { err.textContent = 'Bitte mindestens eine Stimme auswählen.'; err.hidden = false; return; }
    const bad = r.melodien.find(m => MT.parseMel(m.s).error);
    if (bad) { err.textContent = `„${bad.t}“: ${MT.parseMel(bad.s).error}`; err.hidden = false; return; }
    const neu = { id: rid(), titel: r.title.slice(0, 60), bereiche: dr.bereiche, modul: dr.modul, melodien: r.melodien.map(m => Object.assign({ t: m.t, s: m.s, stimme: m.stimme }, Number.isInteger(m.k) ? { k: m.k } : {})) };
    if (dr.replace != null && p.stuecke[dr.replace]) { neu.id = p.stuecke[dr.replace].id; p.stuecke[dr.replace] = neu; } else p.stuecke.push(neu);
    if (dr.kind === 'edit') clearEntwurf();
    MT.save(); const wasRep = dr.replace != null; T.draft = null; renderTeacher(); MT.toast(wasRep ? 'Änderungen gespeichert. Teile das Paket neu, damit die Schüler sie bekommen.' : 'Stück hinzugefügt.');
  });
  document.querySelectorAll('[data-ltrm]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich entfernen?'; return; } p.stuecke.splice(+b.dataset.ltrm, 1); MT.save(); renderTeacher(); });
  document.querySelectorAll('[data-ltplay]').forEach(b => b.onclick = () => { const [i, j] = b.dataset.ltplay.split('|').map(Number); preview(p.stuecke[i].melodien[j].s, b.closest('.cust').querySelector('.sheet')); });
  on('ltDelPack', e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen? (vorher als Datei sichern)'; return; } lk.pakete = lk.pakete.filter(x => x.id !== p.id); MT.save(); T.open = null; renderTeacher(); });
  const link = async () => { const url = await packLink(p); const inp = $('#ltLink'); inp.value = url; return url; };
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
  show(v) {
    if (v === 'home') { homeInfo(); kompHome(); }
    if (v === 'komp') renderKomp();
    if (v === 'lk') renderStudent();
    if (v === 'lkt') { T.draft = null; T.busy = ''; renderTeacher(); }
  }
};
window.addEventListener('hashchange', fromHash);
fromHash();
if (MT.view() === 'home') { homeInfo(); kompHome(); }
})();
