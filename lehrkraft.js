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
function slim(p) { return { v: 1, id: p.id, name: p.name, zeit: new Date().toISOString().slice(0, 10), stuecke: p.stuecke.map(st => ({ id: st.id, titel: st.titel, bereiche: st.bereiche, modul: st.modul, melodien: st.melodien.map(m => ({ t: m.t, s: m.s, stimme: m.stimme })) })) }; }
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
        .map(m => ({ t: String(m.t || st.titel || 'Melodie').slice(0, 60), s: m.s, stimme: String(m.stimme || '').slice(0, 40) }))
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
      throw new Error('In dieser PDF wurden keine Noten erkannt. Im Moment gehen nur PDFs, die direkt aus Sibelius oder Finale gespeichert wurden – keine Scans, Fotos oder PDFs aus MuseScore. Tipp: Im Notenprogramm als MusicXML exportieren und diese Datei nehmen.');
  } else if (/\.(musicxml|xml|mxl)$/.test(name)) {
    const xml = name.endsWith('.mxl') ? await MT.unzipMxl(await file.arrayBuffer()) : await file.text();
    score = N.readMusicXML(xml);
    if (!score.voices.length) throw new Error('In dieser MusicXML-Datei wurden keine Noten gefunden.');
  } else throw new Error('Bitte eine PDF- oder MusicXML-Datei wählen.');
  return { score, file: file.name.replace(/\.[^.]+$/, '') };
}
function draftMelodies() {
  const dr = T.draft, N = window.Notenleser;
  const r = N.toMelodies(dr.score, { title: dr.titel || dr.score.title || dr.file, stimmen: dr.stimmen });
  return r;
}
function renderTeacher() {
  const v = $('#v-lkt'), lk = LK();
  let h = `<button class="btn small ghost back" id="lktBack">← ${T.open ? 'Alle Pakete' : (MT.P() ? 'Menü' : 'Zurück')}</button><h1>Für Lehrkräfte</h1>`;
  if (!T.open) {
    h += `<p class="lead">Stelle Übungspakete für deine Klasse zusammen: Noten-PDF (aus Sibelius oder Finale) oder MusicXML (aus jedem Notenprogramm) einlesen, festlegen, wo und wie geübt wird – und das Paket als Link, QR-Code oder Datei weitergeben, z. B. über ByCS Drive oder mebis. Alles bleibt auf deinem Gerät, es gibt keine Anmeldung.</p>
      <div class="panel"><h2>Meine Übungspakete</h2><div class="plist">${lk.pakete.map(p => `<div class="cust"><div><b>${esc(p.name)}</b><div class="meta">${p.stuecke.length} ${p.stuecke.length === 1 ? 'Stück' : 'Stücke'}</div></div><div class="row"><button class="btn small primary" data-ltopen="${esc(p.id)}">Bearbeiten &amp; teilen</button></div></div>`).join('') || '<p class="lead" style="margin:0">Noch kein Paket.</p>'}</div>
        <div class="row" style="margin-top:12px"><input type="text" id="ltNewName" maxlength="60" placeholder="z. B. 6b Bläser – Weihnachten" style="max-width:260px"><button class="btn" id="ltNew">+ Neues Paket</button></div>
        <div class="row" style="margin-top:8px"><label class="btn small ghost" for="ltImport" tabindex="0">Paket-Datei zum Bearbeiten öffnen</label><input type="file" id="ltImport" accept=".json,application/json" hidden></div>
        <p class="lead" style="margin:8px 0 0;font-size:14px">Die Pakete sind nur auf diesem Gerät gespeichert. Sichere sie mit „Datei speichern“, z. B. in deinem ByCS Drive – dann kannst du sie auch auf einem anderen Gerät weiter bearbeiten.</p></div>`;
  } else {
    const p = pack(T.open);
    h += `<div class="panel"><div class="form"><label>Name des Pakets <input type="text" id="ltName" maxlength="60" value="${esc(p.name)}"></label></div>
      <h2 style="margin-top:16px">Stücke</h2><div class="plist">${p.stuecke.map((st, i) => `<div class="cust"><div><b>${esc(st.titel)}</b><div class="meta">${st.melodien.length} ${st.melodien.length === 1 ? 'Melodie' : 'Melodien'} · ${esc(st.bereiche.map(b => AREA_NAME[b]).join(', '))} · ${esc(MODUL_NAME[st.modul])}</div></div>
        <div class="row">${st.melodien.map((m, j) => `<button class="btn small ghost" data-ltplay="${i}|${j}">▶ ${esc(st.melodien.length > 1 ? m.t.replace(st.titel + ' – ', '') : (m.stimme || 'Melodie'))}</button>`).join('')}</div><div class="sheet" hidden><svg role="img" aria-label="Noten"></svg></div>
        <div class="row"><button class="btn small ghost" data-ltrm="${i}">Entfernen</button></div></div>`).join('') || '<p class="lead" style="margin:0">Noch keine Stücke – füge unten das erste hinzu.</p>'}</div></div>`;
    // Stück hinzufügen
    h += `<div class="panel"><h2>Stück hinzufügen</h2>`;
    if (!T.draft) {
      h += `<div class="form"><label>Noten-Datei <input type="file" id="ltFile" accept=".pdf,.musicxml,.xml,.mxl,application/pdf"></label>
        <p class="lead" style="margin:-6px 0 0;font-size:14px">PDFs, die direkt aus <b>Sibelius oder Finale</b> gespeichert wurden, oder <b>MusicXML</b> (z. B. aus MuseScore: Datei → Exportieren → MusicXML). Scans und Fotos gehen nicht. Beim ersten Mal lädt die App einmalig den Notenleser (ca. 4 MB).</p>
        ${T.busy ? `<p class="lead"><b>${esc(T.busy)}</b></p>` : ''}<p class="ferr" id="ltErr" hidden></p></div>`;
    } else {
      const dr = T.draft, r = draftMelodies(), vs = dr.score.voices;
      h += `<div class="form"><label>Titel <input type="text" id="ltTitle" maxlength="60" value="${esc(dr.titel)}"></label>
        ${vs.length > 1 ? `<div><b>Welche Stimmen?</b><div class="row" style="margin-top:6px">${vs.map((vv, i) => `<label class="chk"><input type="checkbox" name="ltV" value="${i}"${!dr.stimmen || dr.stimmen.includes(i) ? ' checked' : ''}>${esc(vv.name)}</label>`).join('')}</div></div>` : ''}
        <div><b>Wo soll geübt werden?</b><div class="row" style="margin-top:6px">${Object.entries(AREA_NAME).map(([k, n]) => `<label class="chk"><input type="checkbox" name="ltAr" value="${k}"${dr.bereiche.includes(k) ? ' checked' : ''}>${n}</label>`).join('')}</div>
          <p class="lead" style="margin:4px 0 0;font-size:14px">Bläser bekommen die Noten automatisch in der Stimmung ihres Instruments, Sänger in ihrer Stimmlage.</p></div>
        <div><b>Wie soll geübt werden?</b><div class="row" style="margin-top:6px">${Object.entries(MODUL_NAME).map(([k, n]) => `<label class="chk"><input type="radio" name="ltMod" value="${k}"${dr.modul === k ? ' checked' : ''}>${n}</label>`).join('')}</div></div>
        <div><b>Bitte prüfen:</b> <span class="meta">${r.melodien.length} ${r.melodien.length === 1 ? 'Melodie' : 'Melodien'}${r.hinweise.length ? ' · ' + esc(r.hinweise.join(' ')) : ''}</span>
          <div class="row" style="margin-top:6px">${r.melodien.map((m, j) => `<button class="btn small ghost" data-ltprev="${j}" type="button">▶ ${esc(r.melodien.length > 1 ? m.t.replace(r.title + ' – ', '') : 'Anhören')}</button>`).join('')}</div>
          <div class="sheet" id="ltPrevBox" hidden><svg id="ltPrev" role="img" aria-label="Noten"></svg></div></div>
        <p class="ferr" id="ltErr" hidden></p>
        <div class="row"><button class="btn primary" id="ltAdd" type="button">Zum Paket hinzufügen</button><button class="btn ghost" id="ltCancel" type="button">Abbrechen</button></div></div>`;
    }
    h += '</div>';
    // Teilen
    if (p.stuecke.length) h += `<div class="panel"><h2>Paket weitergeben</h2>
      <p class="lead" style="margin-bottom:10px">Schüler öffnen den Link oder scannen den QR-Code – das Paket landet in ihrer App unter „Von meiner Lehrkraft“. Schickst du später ein geändertes Paket, wird das alte ersetzt; der Fortschritt bleibt.</p>
      <div class="row"><button class="btn primary small" id="ltShare">Link teilen</button><button class="btn small" id="ltCopy">Link kopieren</button><button class="btn small" id="ltQR">QR-Code zeigen</button><button class="btn small ghost" id="ltSave">Datei speichern</button></div>
      <input type="text" id="ltLink" readonly hidden style="margin-top:10px"><div id="ltQRBox" style="margin-top:12px" hidden></div></div>`;
    h += `<div class="row" style="margin-top:16px"><button class="btn small ghost" id="ltDelPack">Paket löschen</button></div>`;
  }
  v.innerHTML = h;
  bindTeacher();
}
function bindTeacher() {
  const on = (id, f, ev = 'onclick') => { const e = $('#' + id); if (e) e[ev] = f; };
  const lk = LK(), p = T.open && pack(T.open);
  on('lktBack', () => { if (T.open) { T.open = null; T.draft = null; renderTeacher(); } else MT.show(MT.P() ? 'home' : 'start'); });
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
    const dr = T.draft; dr.titel = ($('#ltTitle').value || '').trim() || dr.titel;
    const vs = [...document.querySelectorAll('input[name=ltV]')]; if (vs.length) { const sel = vs.filter(x => x.checked).map(x => +x.value); dr.stimmen = sel.length === vs.length ? null : sel; }
    dr.bereiche = [...document.querySelectorAll('input[name=ltAr]:checked')].map(x => x.value);
    dr.modul = (document.querySelector('input[name=ltMod]:checked') || {}).value || 'noten';
  };
  document.querySelectorAll('input[name=ltV]').forEach(x => x.onchange = () => { readDraft(); renderTeacher(); });
  on('ltTitle', () => { readDraft(); renderTeacher(); }, 'onchange');
  document.querySelectorAll('[data-ltprev]').forEach(b => b.onclick = () => { readDraft(); const m = draftMelodies().melodien[+b.dataset.ltprev]; preview(m.s, $('#ltPrevBox')); });
  on('ltCancel', () => { T.draft = null; renderTeacher(); });
  on('ltAdd', () => {
    readDraft(); const dr = T.draft, err = $('#ltErr');
    if (!dr.bereiche.length) { err.textContent = 'Bitte mindestens einen Bereich ankreuzen.'; err.hidden = false; return; }
    const r = draftMelodies();
    if (!r.melodien.length) { err.textContent = 'Bitte mindestens eine Stimme auswählen.'; err.hidden = false; return; }
    const bad = r.melodien.find(m => MT.parseMel(m.s).error);
    if (bad) { err.textContent = `„${bad.t}“: ${MT.parseMel(bad.s).error}`; err.hidden = false; return; }
    p.stuecke.push({ id: rid(), titel: r.title.slice(0, 60), bereiche: dr.bereiche, modul: dr.modul, melodien: r.melodien.map(m => ({ t: m.t, s: m.s, stimme: m.stimme })) });
    MT.save(); T.draft = null; renderTeacher(); MT.toast('Stück hinzugefügt.');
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
    if (v === 'home') homeInfo();
    if (v === 'lk') renderStudent();
    if (v === 'lkt') { T.draft = null; T.busy = ''; renderTeacher(); }
  }
};
window.addEventListener('hashchange', fromHash);
fromHash();
if (MT.view() === 'home') homeInfo();
})();
