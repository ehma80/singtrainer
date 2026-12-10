/* Musiktrainer – Bereich „Band“ (band.js)
   1) Band-Songs: Spuren-Player (Gesang, Schlagzeug, Bass, Rest … einzeln lauter/leiser/aus), Tempo, Schleife,
      Mitspielen/Mitsingen mit Aufnahme und Anhören. Die Lehrkraft lädt eine MP3/WAV hoch, die App trennt sie mit KI
      (../lib/band/band-worker.js) oder nimmt fertige Einzelspuren. Songs liegen nur auf dem Gerät (IndexedDB) und werden
      als Datei (.mtband) weitergegeben, z. B. über ByCS Drive oder AirDrop – kein Server.
   2) Leadsheets mit Akkorden (akkorde.js): kommen in den Übungspaketen der Lehrkraft (Link, QR, Klassen-Code). */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], esc = MT.esc;
const STEM = {
  vocals: ['Gesang', '🎤', '#e5484d'], drums: ['Schlagzeug', '🥁', '#d08a00'], bass: ['Bass', '🎸', '#2f7d4f'],
  s: ['Sopran', '🎤', '#e5484d'], ms: ['Mezzosopran', '🎤', '#d9467a'], a: ['Alt', '🎤', '#d08a00'], t: ['Tenor', '🎤', '#2f7d4f'], bar: ['Bariton', '🎤', '#0e7c86'], b: ['Bass', '🎤', '#2563c9'], solo: ['Solo', '⭐', '#2a5aa8'],
  guitar: ['Gitarre', '🎸', '#b4532a'], piano: ['Klavier / Keys', '🎹', '#2563c9'], other: ['Rest (Bläser, Streicher, Synth …)', '🎶', '#1f4580']
};
const ORDER = ['solo', 's', 'ms', 'a', 't', 'bar', 'b', 'vocals', 'drums', 'bass', 'guitar', 'piano', 'other'];
const isVoice = k => ['solo', 's', 'ms', 'a', 't', 'bar', 'b'].includes(String(k).replace(/_\d+$/, '')) || /^v\d+$/.test(k);
const stemInfo = k => STEM[k] || STEM[String(k).replace(/_\d+$/, '')] || [k, isVoice(k) ? '🎤' : '🎵', '#555'];
const rid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const fmt = s => { s = Math.max(0, s || 0); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
const safeName = s => String(s || 'Song').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'Song';

/* ---------- Speicher (IndexedDB) ---------- */
let dbp = null;
function idb() {
  if (dbp) return dbp;
  dbp = new Promise((ok, no) => { const r = indexedDB.open('mt-band' + (/\/leer\//.test(location.pathname) ? '-leer' : ''), 2); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('songs')) d.createObjectStore('songs', { keyPath: 'id' }); if (!d.objectStoreNames.contains('job')) d.createObjectStore('job', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  return dbp;
}
async function tx(mode, fn, store) { store = store || 'songs'; const d = await idb(); return new Promise((ok, no) => { const t = d.transaction(store, mode), st = t.objectStore(store); let res; Promise.resolve(fn(st)).then(v => res = v); t.oncomplete = () => ok(res); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error('Speichern abgebrochen – ist genug Speicherplatz frei?')); }); }
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const listSongs = () => tx('readonly', st => req(st.getAll())).then(a => (a || []).sort((x, y) => (y.zeit || 0) - (x.zeit || 0))).catch(() => []);
const getSong = id => tx('readonly', st => req(st.get(id)));
const putSong = s => tx('readwrite', st => req(st.put(s)));
const delSong = id => tx('readwrite', st => req(st.delete(id)));
/* Laufende Spurentrennung (Zwischenstand, damit es nach einer Unterbrechung an derselben Stelle weitergeht):
   'file' = Originaldatei, 'meta' = Titel/Abschnitt/Ueberlapp, 'p<k>' = fertige MP3-Stuecke je Spur bis Abschnitt k */
const jobGet = id => tx('readonly', st => req(st.get(id)), 'job').catch(() => null);
const jobAll = () => tx('readonly', st => req(st.getAll()), 'job').catch(() => []);
const jobPut = (...recs) => tx('readwrite', st => Promise.all(recs.map(r => req(st.put(r)))), 'job');
const jobClear = () => tx('readwrite', st => req(st.clear()), 'job').catch(() => {});
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}

/* ---------- Song-Datei (.mtband): Kennung, Länge der Beschreibung, Beschreibung (JSON), Audiodaten ---------- */
const MAGIC = 'MTBAND01';
async function packSong(s) {
  const meta = { v: 1, id: s.id, titel: s.titel, zeit: s.zeit, area: s.area || 'band', stems: s.stems.map(x => ({ k: x.k, label: x.label || '', type: x.blob.type || 'audio/mpeg', size: x.blob.size })) };
  const js = new TextEncoder().encode(JSON.stringify(meta)), head = new Uint8Array(12);
  head.set(new TextEncoder().encode(MAGIC), 0); new DataView(head.buffer).setUint32(8, js.length, true);
  return new Blob([head, js].concat(s.stems.map(x => x.blob)), { type: 'application/octet-stream' });
}
async function unpackSong(file) {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (new TextDecoder().decode(head.slice(0, 8)) !== MAGIC) throw new Error('Das ist keine Band-Song-Datei des Musiktrainers (.mtband).');
  const n = new DataView(head.buffer).getUint32(8, true); if (n > 1e6) throw new Error('Die Datei ist beschädigt.');
  const meta = JSON.parse(new TextDecoder().decode(await file.slice(12, 12 + n).arrayBuffer()));
  let o = 12 + n; const stems = [];
  (meta.stems || []).slice(0, 8).forEach(x => { const size = +x.size || 0; stems.push({ k: String(x.k).slice(0, 20), label: String(x.label || '').slice(0, 40), blob: file.slice(o, o + size, String(x.type || 'audio/mpeg')) }); o += size; });
  if (!stems.length || o > file.size + 1) throw new Error('Die Datei ist beschädigt.');
  // Blob aus der Datei in eigene Blobs kopieren (die Originaldatei kann sonst wegfallen)
  for (const x of stems) x.blob = new Blob([await x.blob.arrayBuffer()], { type: x.blob.type });
  return { id: String(meta.id || rid()).replace(/[^a-z0-9]/gi, '').slice(0, 24) || rid(), titel: String(meta.titel || 'Song').slice(0, 60), zeit: Date.now(), area: meta.area === 'sing' ? 'sing' : 'band', stems, src: 'datei' };
}
async function shareSong(s) {
  const blob = await packSong(s), name = safeName(s.titel) + '.mtband', file = new File([blob], name, { type: 'application/octet-stream' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: s.titel }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
async function importFile(f) {
  const s = await unpackSong(f), old = await getSong(s.id).catch(() => null);
  await putSong(s); MT.toast(old ? `„${s.titel}“ wurde aktualisiert.` : `„${s.titel}“ ist da – viel Spaß!`); return s;
}

/* ---------- Ansichten anlegen ---------- */
const CSS = `
.bd-row{display:grid;grid-template-columns:34px 1fr auto;gap:8px;align-items:center;padding:8px 10px;border-radius:12px;background:var(--card,#fff);border:1px solid var(--line,#ddd);margin:6px 0}
.bd-row .ic{font-size:22px;text-align:center}.bd-row b{display:block;font-size:15px}.bd-row input[type=range]{width:100%;accent-color:var(--sc)}
.bd-row .bt{display:flex;gap:4px}.bd-row .bt button{min-width:40px;padding:6px 8px;border-radius:10px;border:1px solid var(--line,#ccc);background:transparent;font-weight:800;color:inherit}
.bd-row .bt button[aria-pressed=true].m{background:#555;color:#fff}.bd-row .bt button[aria-pressed=true].s{background:#f59e0b;color:#000}
.bd-row.off{opacity:.45}
.bd-tp{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0}.bd-tp .big{width:64px;height:64px;border-radius:50%;font-size:28px;padding:0;background:#2a5aa8;color:#fff;border:0}
.bd-seek{width:100%;accent-color:#2a5aa8}.bd-time{display:flex;justify-content:space-between;font:700 14px ui-monospace,Menlo,monospace;color:var(--mut)}
.bd-chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.bd-chips button{border-radius:999px;padding:7px 12px;border:1px solid var(--line,#ccc);background:transparent;font-weight:700;color:inherit}
.bd-chips button[aria-pressed=true]{background:#2a5aa8;color:#fff;border-color:#2a5aa8}
.bd-rec{background:#e5484d!important;color:#fff!important;border-color:#e5484d!important}
.bd-bar{height:12px;border-radius:6px;background:var(--line,#ddd);overflow:hidden}.bd-bar i{display:block;height:100%;background:#2a5aa8;width:0;transition:width .3s}
.ak-view{font-size:var(--akf,18px);line-height:1.25;overflow-wrap:anywhere}.ak-line{display:flex;flex-wrap:wrap;margin:0 0 .35em}.ak-seg{display:inline-flex;flex-direction:column}
.ak-ch{color:#2a5aa8;font-weight:800;min-height:1.2em;padding-right:.35em;cursor:pointer;white-space:nowrap}.ak-none{cursor:default}.ak-tx{white-space:pre}
.ak-only .ak-tx{display:none}.ak-only .ak-ch{padding-right:1em}.ak-sec{font-weight:800;margin:.9em 0 .3em;color:var(--mut);text-transform:uppercase;font-size:.75em;letter-spacing:.06em}.ak-gap{height:.6em}
.ak-dias{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.ak-dia{width:84px;height:auto;background:var(--card,#fff);border:1px solid var(--line,#ddd);border-radius:10px;color:var(--ink,#222)}
.ak-tools{display:flex;gap:6px;flex-wrap:wrap;align-items:center;position:sticky;top:var(--hh,0px);z-index:4;background:var(--bg,#fff);padding:6px 0;border-bottom:1px solid var(--line,#ddd)}
.ak-tools .btn{padding:6px 10px}.ak-pop{position:fixed;z-index:60;left:50%;top:40%;transform:translate(-50%,-50%);background:var(--bg,#fff);border:2px solid #2a5aa8;border-radius:14px;padding:10px;box-shadow:0 10px 30px rgba(0,0,0,.3)}
.ak-pop .ak-dia{width:160px}
.vd-box{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden}.vd-box iframe,.vd-box>div{position:absolute;inset:0;width:100%;height:100%;border:0}
#bdEdTxt{width:100%;min-height:260px;font:15px/1.4 ui-monospace,Menlo,monospace}
`;
function setup() {
  if ($('#v-band')) return;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const home = $('#v-home');
  ['band', 'chords', 'bandlk'].forEach(v => { const s = document.createElement('section'); s.id = 'v-' + v; s.className = 'view'; s.hidden = true; home.parentNode.insertBefore(s, home.nextSibling); });
}

/* ================= Spuren-Player ================= */
const PL = { song: null, els: [], nodes: [], c: null, vol: {}, mute: {}, solo: null, rate: 1, loopA: null, loopB: null, syncT: 0, urls: [], take: null, takeEl: null, takeNode: null, recLat: null, mineOnly: false };
function plStopSync() { clearInterval(PL.syncT); PL.syncT = 0; }
function plTeardown(keepRec) {
  plStopSync(); if (!keepRec) recCancel();
  PL.els.forEach(e => { try { e.pause(); e.removeAttribute('src'); e.load(); } catch (er) {} });
  PL.nodes.forEach(n => { try { n.src.disconnect(); n.g.disconnect(); } catch (er) {} });
  if (PL.takeEl) { try { PL.takeEl.pause(); } catch (e) {} } if (PL.takeNode) { try { PL.takeNode.src.disconnect(); } catch (e) {} }
  PL.els = []; PL.nodes = []; PL.c = null; PL.takeEl = null; PL.takeNode = null;
}
function plBuild() {
  // Audio-Elemente (Tempo ohne Tonhöhenänderung) über Web Audio (Lautstärke je Spur, auch auf iPad)
  const c = MT.ctx(); if (PL.c === c && PL.els.length) return;
  const pos = PL.els.length ? PL.els[0].currentTime : 0;
  plTeardown(true); PL.c = c;
  PL.song.stems.forEach((x, i) => {
    const e = new Audio(); e.preload = 'auto'; e.setAttribute('playsinline', ''); e.crossOrigin = 'anonymous';
    e.src = PL.urls[i]; e.preservesPitch = true; e.mozPreservesPitch = true; e.webkitPreservesPitch = true;
    const src = c.createMediaElementSource(e), g = c.createGain(); src.connect(g); g.connect(MT.out());
    PL.els.push(e); PL.nodes.push({ src, g });
    try { e.currentTime = pos; } catch (er) {}
  });
  if (PL.take) {
    const e = new Audio(); e.setAttribute('playsinline', ''); e.src = PL.take.url; e.preservesPitch = true; e.webkitPreservesPitch = true;
    const src = c.createMediaElementSource(e), g = c.createGain(); g.gain.value = 1.4; src.connect(g); g.connect(MT.out());
    PL.takeEl = e; PL.takeNode = { src, g };
  }
  plGains(); plRate();
  PL.els[0].addEventListener('ended', () => { plPause(); plSeek(PL.loopA != null ? PL.loopA : 0); });
}
function audible(k) { return PL.solo ? PL.solo === k : !PL.mute[k]; }
function plGains() {
  PL.song && PL.song.stems.forEach((x, i) => { const n = PL.nodes[i]; const v = PL.mineOnly ? 0 : audible(x.k) ? (PL.vol[x.k] == null ? 1 : PL.vol[x.k]) : 0; if (n) n.g.gain.setTargetAtTime(v, PL.c.currentTime, 0.03); const row = $(`.bd-row[data-k="${x.k}"]`); if (row) row.classList.toggle('off', !audible(x.k)); });
}
function plRate() { PL.els.concat(PL.takeEl ? [PL.takeEl] : []).forEach(e => { e.playbackRate = PL.rate; e.defaultPlaybackRate = PL.rate; }); }
const playing = () => PL.els.length && !PL.els[0].paused;
const pos = () => PL.els.length ? PL.els[0].currentTime : 0;
const dur = () => { const d = PL.els.length ? PL.els[0].duration : 0; return isFinite(d) ? d : 0; };
function takeOffset() { return PL.take ? PL.take.start - PL.take.lat : 0; }
async function plPlay() {
  MT.wake(); plBuild();
  const t = pos();
  PL.els.forEach(e => { if (Math.abs(e.currentTime - t) > 0.02) e.currentTime = t; });
  if (PL.takeEl) { const tt = (t - takeOffset()) / 1; if (tt >= 0 && tt < (PL.takeEl.duration || 1e9)) PL.takeEl.currentTime = tt * 1; }
  try { await Promise.all(PL.els.map(e => e.play())); if (PL.takeEl && pos() >= takeOffset()) PL.takeEl.play().catch(() => {}); } catch (e) { MT.toast('Abspielen ging nicht – bitte noch einmal tippen.'); }
  plStopSync();
  PL.syncT = setInterval(plTick, 200); plUi();
}
function plPause() { plStopSync(); PL.els.forEach(e => e.pause()); if (PL.takeEl) PL.takeEl.pause(); plUi(); }
function plSeek(t) {
  t = Math.max(0, Math.min(dur() || 0, t)); PL.els.forEach(e => { try { e.currentTime = t; } catch (er) {} });
  if (PL.takeEl) { const tt = t - takeOffset(); if (tt >= 0) { try { PL.takeEl.currentTime = tt; } catch (e) {} if (playing()) PL.takeEl.play().catch(() => {}); } else PL.takeEl.pause(); }
  plUi();
}
function plTick() {
  if (!PL.els.length) return;
  const m = PL.els[0], t = m.currentTime;
  // Spuren zusammenhalten
  for (let i = 1; i < PL.els.length; i++) { const e = PL.els[i]; if (Math.abs(e.currentTime - t) > 0.07) e.currentTime = t; if (e.paused && !m.paused) e.play().catch(() => {}); }
  if (PL.takeEl && !m.paused) {
    const tt = t - takeOffset();
    if (tt >= 0 && tt < (PL.takeEl.duration || 1e9)) { if (PL.takeEl.paused) { PL.takeEl.currentTime = tt; PL.takeEl.play().catch(() => {}); } else if (Math.abs(PL.takeEl.currentTime - tt) > 0.08) PL.takeEl.currentTime = tt; }
    else if (!PL.takeEl.paused && tt >= (PL.takeEl.duration || 1e9)) PL.takeEl.pause();
  }
  if (PL.loopA != null && PL.loopB != null && t >= PL.loopB) plSeek(PL.loopA);
  if (REC.on && REC.stopAt && t >= REC.stopAt) recStop();
  plUi(true);
}
function plUi(light) {
  const s = $('#bdSeek'); if (!s) return;
  if (!s.matches(':active')) { s.max = Math.max(1, dur()); s.value = pos(); }
  $('#bdT0').textContent = fmt(pos()); $('#bdT1').textContent = fmt(dur());
  if (light) return;
  $('#bdPlay').textContent = playing() ? '❚❚' : '▶';
  $('#bdPlay').setAttribute('aria-label', playing() ? 'Pause' : 'Abspielen');
  const la = $('#bdLoopA'), lb = $('#bdLoopB');
  la.textContent = PL.loopA != null ? 'A ' + fmt(PL.loopA) : 'A setzen'; lb.textContent = PL.loopB != null ? 'B ' + fmt(PL.loopB) : 'B setzen';
  la.setAttribute('aria-pressed', PL.loopA != null); lb.setAttribute('aria-pressed', PL.loopB != null); $('#bdLoopX').hidden = PL.loopA == null && PL.loopB == null;
}

/* ---------- Aufnahme ---------- */
const REC = { on: false, stream: null, mr: null, chunks: [], start: 0, stopAt: 0 };
function recCancel() { if (REC.mr && REC.mr.state !== 'inactive') { REC.cancel = true; try { REC.mr.stop(); } catch (e) {} } recRelease(); REC.on = false; }
function recRelease() { if (REC.stream) REC.stream.getTracks().forEach(t => t.stop()); REC.stream = null; }
async function recStart() {
  if (!window.MediaRecorder || !navigator.mediaDevices) { MT.toast('Aufnehmen geht in diesem Browser leider nicht.'); return; }
  try {
    REC.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) { MT.toast('Ohne Mikrofon geht die Aufnahme nicht. Bitte das Mikrofon erlauben.'); return; }
  const types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', ''], type = types.find(t => !t || (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)));
  REC.mr = new MediaRecorder(REC.stream, type ? { mimeType: type } : undefined); REC.chunks = []; REC.cancel = false;
  REC.mr.ondataavailable = e => { if (e.data && e.data.size) REC.chunks.push(e.data); };
  REC.mr.onstop = () => {
    recRelease(); const was = REC.cancel; REC.on = false; if (was) return;
    const blob = new Blob(REC.chunks, { type: REC.mr.mimeType || 'audio/mp4' });
    if (PL.take) URL.revokeObjectURL(PL.take.url);
    const c = PL.c || MT.ctx(), lat = (PL.recLat != null ? PL.recLat : ((c.outputLatency || 0) + (c.baseLatency || 0) + 0.06));
    PL.take = { blob, url: URL.createObjectURL(blob), start: REC.start, lat, rate: PL.rate };
    if (PL.takeEl) { try { PL.takeEl.pause(); } catch (e) {} } PL.takeEl = null; PL.els.forEach(e => e.pause()); PL.c = null; // neu aufbauen mit Aufnahme
    plPause(); plSeek(REC.start); renderPlayer(); MT.toast('Aufnahme fertig – jetzt anhören!');
  };
  // Erst Aufnahme starten, dann die Band (gleicher Startpunkt)
  REC.start = PL.loopA != null && PL.loopB != null ? PL.loopA : pos();
  REC.stopAt = PL.loopA != null && PL.loopB != null ? PL.loopB : 0;
  PL.loopSave = [PL.loopA, PL.loopB]; PL.loopA = PL.loopB = null; // Schleife bei der Aufnahme nicht wiederholen
  MT.wake(); plBuild(); plSeek(REC.start); REC.mr.start(); REC.on = true; await plPlay(); renderRecUi();
}
function recStop() { if (!REC.on) return; if (PL.loopSave) { PL.loopA = PL.loopSave[0]; PL.loopB = PL.loopSave[1]; PL.loopSave = null; } try { REC.mr.stop(); } catch (e) {} plPause(); renderRecUi(); }
function renderRecUi() { const b = $('#bdRec'); if (!b) return; b.textContent = REC.on ? '⏹ Aufnahme stoppen' : '⏺ Aufnehmen'; b.classList.toggle('bd-rec', REC.on); }

/* ---------- Player-Ansicht ---------- */
async function openSong(id) {
  plTeardown(); PL.urls.forEach(u => URL.revokeObjectURL(u)); PL.urls = [];
  if (PL.take) { URL.revokeObjectURL(PL.take.url); PL.take = null; }
  const s = await getSong(id); if (!s) { MT.toast('Song nicht gefunden.'); return; }
  s.stems.sort((a, b) => (ORDER.indexOf(a.k) + 1 || 99) - (ORDER.indexOf(b.k) + 1 || 99));
  PL.song = s; PL.urls = s.stems.map(x => URL.createObjectURL(x.blob)); PL.vol = {}; PL.mute = {}; PL.solo = null; PL.rate = 1; PL.loopA = PL.loopB = null; PL.mineOnly = false;
  B.view = 'player'; renderBand();
}
function presetBtns() {
  const ks = PL.song.stems.map(x => x.k), out = [['', PL.song.area === 'sing' ? 'Alle Stimmen' : 'Alle Spuren']];
  if (PL.song.area === 'sing') { PL.song.stems.forEach(x => out.push([x.k, '🎤 Ich singe ' + (x.label || stemInfo(x.k)[0]) + ' (ohne)'])); return out; }
  if (ks.includes('vocals')) out.push(['vocals', '🎤 Ich singe (ohne Gesang)']);
  ks.filter(k => k !== 'vocals').forEach(k => out.push([k, stemInfo(k)[1] + ' Ich spiele ' + (k === 'other' ? (ks.includes('guitar') ? 'etwas anderes (ohne Rest)' : 'Keys/Gitarre (ohne Rest)') : stemInfo(k)[0])]));
  return out;
}
function renderPlayer() {
  const v = $('#v-band'), s = PL.song, cur = Object.keys(PL.mute).filter(k => PL.mute[k]);
  const preset = !PL.solo && cur.length === 1 ? cur[0] : !PL.solo && !cur.length ? '' : null;
  v.innerHTML = `<button class="btn small ghost back" id="bdBack">← Alle Songs</button>
    <h1 style="margin-bottom:4px">${esc(s.titel)}</h1><p class="lead" style="margin:0 0 6px">${s.area === 'sing' ? 'Stimmen einzeln lauter, leiser oder aus – blende deine Stimme aus und sing sie selbst.' : 'Spuren einzeln lauter, leiser oder aus.'} Tipp: Mit Kopfhörern hörst du alles am besten – und beim Aufnehmen kommt ${s.area === 'sing' ? 'der Rest' : 'die Band'} nicht mit aufs Mikrofon.</p>
    <div class="bd-chips" id="bdPre">${presetBtns().map(([k, t]) => `<button type="button" data-pre="${esc(k)}" aria-pressed="${preset === k}">${esc(t)}</button>`).join('')}</div>
    <div id="bdRows">${s.stems.map(x => { const [n0, ic, col] = stemInfo(x.k), n = x.k === 'other' && !s.stems.some(y => y.k === 'guitar') ? 'Rest (Keys, Gitarre, Bläser …)' : n0; return `<div class="bd-row${audible(x.k) ? '' : ' off'}" data-k="${esc(x.k)}" style="--sc:${col}"><span class="ic">${ic}</span><div><b>${esc(x.label || n)}</b><input type="range" min="0" max="150" value="${Math.round((PL.vol[x.k] == null ? 1 : PL.vol[x.k]) * 100)}" data-vol="${esc(x.k)}" aria-label="Lautstärke ${esc(x.label || n)}"></div><div class="bt"><button type="button" class="m" data-mute="${esc(x.k)}" aria-pressed="${!!PL.mute[x.k]}" title="Stumm">M</button><button type="button" class="s" data-solo="${esc(x.k)}" aria-pressed="${PL.solo === x.k}" title="Nur diese Spur">S</button></div></div>`; }).join('')}</div>
    <input type="range" class="bd-seek" id="bdSeek" min="0" max="1" step="0.1" value="0" aria-label="Position"><div class="bd-time"><span id="bdT0">0:00</span><span id="bdT1">0:00</span></div>
    <div class="bd-tp"><button type="button" class="btn ghost" id="bdBk" aria-label="10 Sekunden zurück">−10 s</button><button type="button" class="big" id="bdPlay">▶</button><button type="button" class="btn ghost" id="bdFw" aria-label="10 Sekunden vor">+10 s</button>
      <label style="display:flex;gap:6px;align-items:center;font-weight:700">Tempo <select id="bdRate">${[0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.1].map(r => `<option value="${r}"${r === PL.rate ? ' selected' : ''}>${Math.round(r * 100)} %</option>`).join('')}</select></label></div>
    <div class="row" style="gap:6px"><b style="align-self:center">Schleife:</b><button type="button" class="btn small ghost" id="bdLoopA">A setzen</button><button type="button" class="btn small ghost" id="bdLoopB">B setzen</button><button type="button" class="btn small ghost" id="bdLoopX" hidden>✕ Schleife aus</button></div>
    <div class="panel" style="margin-top:14px;border-color:#e5484d"><h2>🎙️ ${s.area === 'sing' ? 'Mitsingen' : 'Mitspielen'} und aufnehmen</h2>
      <p class="lead" style="margin:0 0 10px">Stell oben ein, was du selbst ${s.area === 'sing' ? 'singst (z. B. „Ich singe Alt“)' : 'spielst oder singst (z. B. „Ich singe“)'}, dann auf Aufnehmen. ${s.area === 'sing' ? 'Die anderen Stimmen starten' : 'Die Band startet'} mit – bei gesetzter Schleife genau von A bis B.</p>
      <div class="row"><button type="button" class="btn primary" id="bdRec">⏺ Aufnehmen</button></div>
      ${PL.take ? `<div style="margin-top:12px"><b>Deine Aufnahme</b> <span class="meta">ab ${fmt(PL.take.start)}${PL.take.rate !== 1 ? ' · Tempo ' + Math.round(PL.take.rate * 100) + ' %' : ''}</span>
        <div class="row" style="margin-top:6px"><button type="button" class="btn small" id="bdTakePlay">▶ ${s.area === 'sing' ? 'Mit den anderen Stimmen' : 'Mit Band'} anhören</button><button type="button" class="btn small ghost" id="bdTakeMine" aria-pressed="${PL.mineOnly}">${PL.mineOnly ? (s.area === 'sing' ? '🔊 Stimmen wieder an' : '🔊 Band wieder an') : '🎧 Nur meine Aufnahme'}</button><button type="button" class="btn small ghost" id="bdTakeSave">💾 Speichern</button><button type="button" class="btn small ghost" id="bdTakeDel">🗑️ Verwerfen</button></div>
        <details style="margin-top:8px"><summary class="meta">Aufnahme klingt zu spät oder zu früh?</summary><label class="meta" style="display:flex;gap:8px;align-items:center;margin-top:6px">Versatz <input type="range" id="bdLat" min="-200" max="500" step="10" value="${Math.round(PL.take.lat * 1000)}" style="flex:1"> <span id="bdLatV">${Math.round(PL.take.lat * 1000)} ms</span></label></details></div>` : ''}
    </div>`;
  const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };
  on('bdBack', () => { plPause(); plTeardown(); B.view = 'list'; renderBand(); });
  $('#bdBack').textContent = s.area === 'sing' ? '← Alle Aufnahmen' : '← Alle Songs';
  on('bdPlay', () => playing() ? (REC.on ? recStop() : plPause()) : plPlay());
  on('bdBk', () => plSeek(pos() - 10)); on('bdFw', () => plSeek(pos() + 10));
  on('bdLoopA', () => { PL.loopA = pos(); if (PL.loopB != null && PL.loopB <= PL.loopA) PL.loopB = null; plUi(); });
  on('bdLoopB', () => { const t = pos(); if (PL.loopA == null) PL.loopA = Math.max(0, t - 8); if (t > PL.loopA + 0.5) { PL.loopB = t; plSeek(PL.loopA); } else MT.toast('B muss nach A liegen.'); plUi(); });
  on('bdLoopX', () => { PL.loopA = PL.loopB = null; plUi(); });
  on('bdRec', () => REC.on ? recStop() : recStart());
  on('bdTakePlay', () => { plPause(); plSeek(PL.take.start); plPlay(); });
  on('bdTakeMine', () => { PL.mineOnly = !PL.mineOnly; plGains(); renderPlayer(); });
  on('bdTakeSave', () => { const ext = /mp4/.test(PL.take.blob.type) ? 'm4a' : 'webm', a = document.createElement('a'); a.href = PL.take.url; a.download = safeName(s.titel) + ' – meine Aufnahme.' + ext; document.body.appendChild(a); a.click(); a.remove(); });
  on('bdTakeDel', () => { plPause(); URL.revokeObjectURL(PL.take.url); PL.take = null; if (PL.takeEl) PL.takeEl.pause(); PL.c = null; PL.mineOnly = false; renderPlayer(); });
  const lat = $('#bdLat'); if (lat) lat.oninput = () => { PL.take.lat = PL.recLat = lat.value / 1000; $('#bdLatV').textContent = lat.value + ' ms'; };
  $('#bdSeek').oninput = e => plSeek(+e.target.value);
  $('#bdRate').onchange = e => { PL.rate = +e.target.value; plRate(); };
  $$('[data-vol]').forEach(r => r.oninput = () => { PL.vol[r.dataset.vol] = r.value / 100; plGains(); });
  $$('[data-mute]').forEach(b => b.onclick = () => { const k = b.dataset.mute; PL.mute[k] = !PL.mute[k]; PL.solo = null; plGains(); renderPlayerKeep(); });
  $$('[data-solo]').forEach(b => b.onclick = () => { const k = b.dataset.solo; PL.solo = PL.solo === k ? null : k; plGains(); renderPlayerKeep(); });
  $$('[data-pre]').forEach(b => b.onclick = () => { PL.mute = {}; PL.solo = null; if (b.dataset.pre) PL.mute[b.dataset.pre] = true; plGains(); renderPlayerKeep(); });
  plUi(); renderRecUi();
}
function renderPlayerKeep() {
  const cur = Object.keys(PL.mute).filter(k => PL.mute[k]), preset = !PL.solo && cur.length === 1 ? cur[0] : !PL.solo && !cur.length ? '' : null;
  $$('[data-pre]').forEach(b => b.setAttribute('aria-pressed', preset === b.dataset.pre));
  $$('[data-mute]').forEach(b => b.setAttribute('aria-pressed', !!PL.mute[b.dataset.mute]));
  $$('[data-solo]').forEach(b => b.setAttribute('aria-pressed', PL.solo === b.dataset.solo));
}

/* ---------- Passwort wie bei „Unsere Lieder“ (gleiches Passwort, von der Lehrkraft festgelegt) ---------- */
// Band-Bereich: eigenes Band-Passwort (Schul-Bibliothek „Unsere Band-Songs“); „Üben mit Aufnahme“ (Singen): Passwort von „Unsere Lieder“
const SCH = () => window.SCHUL || null;
const bandRoom = () => MT.area() === 'band' && SCH() && SCH().on();
const KT = () => (window.KONTO && window.KONTO.aktiv() ? window.KONTO : null);
function needPw() {
  try { if (sessionStorage.getItem('mtLehrkraftOffen') === '1') return false; } catch (e) {}
  if (KT()) return !KT().sichtbar(MT.area() === 'sing' ? 'lieder' : 'band');
  if (bandRoom()) return !SCH().bandOpen();
  const T = window.TEXTT; if (!T || !T.hasPw || !T.hasPw() || T.unlocked()) return false;
  return true;
}
function pwGate(v, title, again) {
  if (KT()) {
    v.innerHTML = `<button class="btn small ghost back" id="pgHome">← Menü</button><h1>${title}</h1><p class="lead">Nur mit Anmeldung. Deinen Benutzernamen und Code bekommst du von deiner Lehrkraft.</p>` + KT().loginHTML();
    $('#pgHome').onclick = () => MT.show(MT.area() === 'sing' ? 'lieder' : 'home');
    KT().bindLogin(v, () => { homeInfo(); again(); }); return;
  }
  v.innerHTML = `<button class="btn small ghost back" id="pgHome">← Menü</button><h1>${title}</h1>
    <div class="panel"><h2>🔒 Mit Passwort</h2><p class="lead" style="margin:0 0 10px">${bandRoom() ? 'Gib das Band-Passwort ein. Du bekommst es von deiner Lehrkraft.' : 'Hier ist dasselbe Passwort nötig wie bei „Unsere Lieder“. Du bekommst es von deiner Lehrkraft.'}</p>
      <div class="form"><label>Passwort <input type="password" id="pgPw" autocomplete="off"></label><p class="ferr" id="pgErr" hidden></p>
      <div class="row"><button class="btn primary" id="pgGo" type="button">Öffnen</button></div></div></div>`;
  $('#pgHome').onclick = () => MT.show(MT.area() === 'sing' ? 'lieder' : 'home');
  const go = async () => {
    const pw = $('#pgPw').value, b = $('#pgGo'), er = $('#pgErr'); if (!pw) return;
    b.disabled = true; b.textContent = 'Prüfe …'; er.hidden = true;
    if (bandRoom()) {
      try { await SCH().bandUnlock(pw); } catch (e) { er.textContent = e.message || 'Das hat nicht geklappt. Bitte Internet prüfen.'; er.hidden = false; b.disabled = false; b.textContent = 'Öffnen'; return; }
      MT.toast('Freigeschaltet!'); homeInfo(); return again();
    }
    let ok = false; try { ok = await window.TEXTT.checkPw(pw); } catch (e) { er.textContent = 'Das Passwort lässt sich gerade nicht prüfen. Bitte Internet prüfen.'; er.hidden = false; b.disabled = false; b.textContent = 'Öffnen'; return; }
    if (!ok) { er.textContent = 'Das Passwort stimmt nicht. Es ist dasselbe wie bei „Unsere Lieder“ – frag sonst deine Lehrkraft.'; er.hidden = false; b.disabled = false; b.textContent = 'Öffnen'; return; }
    MT.toast('Freigeschaltet!'); again();
  };
  $('#pgGo').onclick = go; $('#pgPw').onkeydown = e => { if (e.key === 'Enter') go(); };
}

/* ---------- Song-Liste (Schüler und Lehrkraft) ---------- */
const B = { view: 'list' };
async function renderBand() {
  setup(); const v = $('#v-band'), sing = MT.area() === 'sing';
  if (B.view === 'player' && PL.song) return renderPlayer();
  if (B.view === 'video' && VD.cur && !needPw()) return renderVideo(v);
  if (needPw()) return pwGate(v, sing ? '🎙️ Üben mit Aufnahme' : '🎸 Unsere Band-Songs', renderBand);
  if (!sing) return renderUnsere(v);
  const list = (await listSongs()).filter(s => (s.area || 'band') === (sing ? 'sing' : 'band'));
  v.innerHTML = `<button class="btn small ghost back" id="bdHome">${sing ? '← Unsere Lieder' : '← Menü'}</button><h1>${sing ? '🎙️ Üben mit Aufnahme' : '🎸 Band-Songs'}</h1>
    <p class="lead">${sing ? 'Aufnahmen unserer Lieder, jede Stimme einzeln: Blende deine Stimme aus, sing sie selbst und nimm dich auf.' : 'Songs von deiner Lehrkraft: jede Spur einzeln lauter, leiser oder aus – dann selbst mitspielen oder mitsingen und dich aufnehmen.'}</p>
    <div class="plist">${list.map(s => `<div class="cust"><div><b>${esc(s.titel)}</b><div class="meta">${s.stems.map(x => esc(x.label || stemInfo(x.k)[0])).join(', ')}</div></div><div class="row"><button class="btn small primary" data-bdopen="${esc(s.id)}">▶ Üben</button><button class="btn small ghost" data-bddel="${esc(s.id)}">🗑️</button></div></div>`).join('') || `<p class="lead" style="margin:0">${sing ? 'Noch keine Aufnahme' : 'Noch kein Song'} auf diesem Gerät.</p>`}</div>
    <div class="panel" style="margin-top:14px"><h2>${sing ? 'Aufnahme' : 'Song'} von der Lehrkraft öffnen</h2><p class="lead" style="margin:0 0 10px">Deine Lehrkraft schickt dir eine Datei (endet auf <b>.mtband</b>), z. B. über ByCS Drive, AirDrop oder mebis. Lade sie herunter und wähle sie hier aus.</p>
      <label class="btn primary" for="bdFile" tabindex="0">📂 Datei öffnen</label><input type="file" id="bdFile" hidden><p class="ferr" id="bdErr" hidden></p></div>`;
  $('#bdHome').onclick = () => MT.show(sing ? 'lieder' : 'home');
  $('#bdFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const s = await importFile(f); if ((s.area || 'band') !== (sing ? 'sing' : 'band')) MT.toast(s.area === 'sing' ? 'Diese Aufnahme gehört zu „Ich singe“ – sie ist trotzdem gespeichert.' : 'Dieser Song gehört zum Band-Bereich – er ist trotzdem gespeichert.'); openSong(s.id); } catch (er) { const el = $('#bdErr'); el.textContent = er.message || 'Das hat nicht geklappt.'; el.hidden = false; } };
  $$('[data-bdopen]').forEach(b => b.onclick = () => openSong(b.dataset.bdopen));
  $$('[data-bddel]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } await delSong(b.dataset.bddel); renderBand(); });
}

/* „Unsere Band-Songs“: Songs und Leadsheets aus der Schul-Bibliothek (Lehrerverwaltung) + Song-Dateien auf diesem Gerät */
async function roomSongs() {
  const sc = SCH(); if (!sc || !sc.bandOpen()) return null;
  await sc.load('band').catch(() => {});
  return sc.R.band.state === 'ok' ? sc.band().songs : null;
}
async function openRoom(rs, btn) {
  const lid = 'schul' + rs.audio;
  if (await getSong(lid).catch(() => null)) return openSong(lid);
  if (btn) { btn.disabled = true; btn.textContent = 'Lade …'; }
  try {
    const blob = await SCH().getAudio('band', rs.audio, 'application/octet-stream');
    const s = await unpackSong(new File([blob], 'song.mtband'));
    Object.assign(s, { id: lid, titel: rs.titel, room: rs.id, area: 'band', src: 'schule' });
    await putSong(s); openSong(lid);
  } catch (e) { MT.toast(e.message || 'Der Song lässt sich gerade nicht laden. Bitte Internet prüfen.'); if (btn) { btn.disabled = false; btn.textContent = '▶ Üben'; } }
}
async function renderUnsere(v) {
  v.innerHTML = '<button class="btn small ghost back" id="bdHome">← Menü</button><h1>🎸 Unsere Band-Songs</h1><p class="meta">Lade …</p>';
  $('#bdHome').onclick = () => MT.show('home');
  const rs = await roomSongs(), all = (await listSongs()).filter(s => (s.area || 'band') === 'band');
  if (MT.view() !== 'band' || B.view === 'player') return;
  // Kopien von Songs, die die Lehrkraft gelöscht oder ersetzt hat, wegräumen
  if (rs) for (const s of all.filter(s => s.room && !rs.some(r => 'schul' + r.audio === s.id))) await delSong(s.id).catch(() => {});
  const local = all.filter(s => !s.room), ls = akList();
  const songRow = (t, meta, btns) => `<div class="cust"><div><b>${esc(t)}</b><div class="meta">${meta}</div></div><div class="row">${btns}</div></div>`;
  let h = '<button class="btn small ghost back" id="bdHome">← Menü</button><h1>🎸 Unsere Band-Songs</h1><p class="lead">Songs zum Mitspielen – jede Spur einzeln lauter, leiser oder aus, dazu aufnehmen. Videos zum Üben, auch langsamer. Leadsheets mit Akkorden, in jede Tonart transponierbar.</p>';
  h += '<h2>🎵 Songs</h2><div class="plist">' + (rs || []).map(r => songRow(r.titel, (r.spuren && r.spuren.length ? r.spuren.join(', ') : 'Spuren') + ' · ' + r.mb + ' MB', `<button class="btn small primary" data-bdroom="${esc(r.id)}">▶ Üben</button>`)).join('')
    + local.map(s => songRow(s.titel, s.stems.map(x => esc(x.label || stemInfo(x.k)[0])).join(', ') + ' · auf diesem Gerät', `<button class="btn small primary" data-bdopen="${esc(s.id)}">▶ Üben</button><button class="btn small ghost" data-bddel="${esc(s.id)}">🗑️</button>`)).join('')
    + ((rs && rs.length) || local.length ? '' : `<p class="lead" style="margin:0">${rs ? 'Noch kein Song.' : SCH() && SCH().bandOpen() ? 'Die Songs lassen sich gerade nicht laden. Bitte Internet prüfen.' : 'Noch kein Song auf diesem Gerät.'}</p>`) + '</div>';
  const vids = SCH() && SCH().bandOpen() && SCH().R.band.state === 'ok' ? (SCH().band().vids || []) : [];
  if (vids.length) h += '<h2 style="margin-top:16px">🎬 Videos zum Üben</h2><div class="plist">' + vids.map(x => songRow(x.titel, 'YouTube · langsamer, schneller, Stellen wiederholen', `<button class="btn small primary" data-bdvid="${esc(x.id)}">▶ Üben</button>`)).join('') + '</div>';
  h += '<h2 style="margin-top:16px">🎼 Leadsheets</h2><div class="plist">' + (ls.map(x => songRow(x.titel, x.schul ? 'Akkorde zum Selbstspielen' : 'von deiner Lehrkraft „' + esc(x.paket) + '“', `<button class="btn small primary" data-akopen="${esc(x.key)}">Öffnen</button>`)).join('') || '<p class="lead" style="margin:0">Noch kein Leadsheet.</p>') + '</div>';
  h += `<details class="panel" style="margin-top:14px"><summary><b>Song-Datei öffnen</b></summary><p class="lead" style="margin:8px 0 10px">Hast du eine Datei bekommen, die auf <b>.mtband</b> endet? Hier auswählen.</p><label class="btn" for="bdFile" tabindex="0">📂 Datei öffnen</label><input type="file" id="bdFile" hidden><p class="ferr" id="bdErr" hidden></p></details>`;
  v.innerHTML = h;
  $('#bdHome').onclick = () => MT.show('home');
  $('#bdFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const s = await importFile(f); openSong(s.id); } catch (er) { const el = $('#bdErr'); el.textContent = er.message || 'Das hat nicht geklappt.'; el.hidden = false; } };
  $$('[data-bdroom]').forEach(b => b.onclick = () => openRoom(rs.find(r => r.id === b.dataset.bdroom), b));
  $$('[data-bdvid]').forEach(b => b.onclick = () => { VD.cur = vids.find(x => x.id === b.dataset.bdvid); if (!VD.cur) return; VD.rate = 1; B.view = 'video'; renderBand(); window.scrollTo(0, 0); });
  $$('[data-bdopen]').forEach(b => b.onclick = () => openSong(b.dataset.bdopen));
  $$('[data-bddel]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } await delSong(b.dataset.bddel); renderBand(); });
  $$('[data-akopen]').forEach(b => b.onclick = () => { AK.key = b.dataset.akopen; AK.shift = 0; AK.capo = 0; AK.flats = null; AK.de = null; MT.show('chords'); window.scrollTo(0, 0); });
}


/* ================= Videos zum Üben (YouTube eingebettet, Tempo + Schleife) =================
   Die Lehrkraft speichert nur den Link (schul_band → vids). Das Video kommt direkt von YouTube
   (youtube-nocookie.com); herunterladen oder trennen ist nach den YouTube-Regeln nicht erlaubt. */
const ytId = s => { s = String(s || '').trim(); const m = s.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live|v)\/)([\w-]{11})/) || s.match(/^([\w-]{11})$/); return m ? m[1] : ''; };
const VD = { cur: null, player: null, rate: 1, a: null, b: null, t: 0 };
let ytApi = null;
function loadYt() {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApi) return ytApi;
  ytApi = new Promise((ok, no) => {
    const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (prev) try { prev(); } catch (e) {} ok(); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { ytApi = null; no(new Error('YouTube lässt sich gerade nicht laden. Bitte Internet prüfen.')); }; document.head.appendChild(s);
  });
  return ytApi;
}
function vidStop() { clearInterval(VD.t); VD.t = 0; try { if (VD.player) VD.player.destroy(); } catch (e) {} VD.player = null; }
const vfmt = s => s == null ? '–' : fmt(s);
async function renderVideo(v) {
  const x = VD.cur; vidStop(); VD.a = VD.b = null;
  v.innerHTML = `<button class="btn small ghost back" id="vdBack">← Unsere Band-Songs</button><h1>🎬 ${esc(x.titel)}</h1>
    <div class="vd-box"><div id="vdPl"></div></div><p class="ferr" id="vdErr" hidden></p>
    <div class="panel" style="margin-top:10px"><div class="row" style="flex-wrap:wrap;gap:6px;align-items:center"><span class="meta">Tempo:</span><span id="vdRates" class="row" style="flex-wrap:wrap;gap:6px"></span></div>
      <div class="row" style="flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px"><span class="meta">Schwierige Stelle wiederholen:</span><button class="btn small" id="vdA" type="button">Anfang hier</button><button class="btn small" id="vdB" type="button">Ende hier</button><button class="btn small ghost" id="vdOff" type="button">Schleife aus</button><span class="meta" id="vdLoop"></span></div>
      <p class="meta" style="margin:8px 0 0">Video läuft über YouTube, dafür braucht es Internet. Tipp: erst langsam üben, dann Schritt für Schritt schneller.</p></div>`;
  $('#vdBack').onclick = () => { vidStop(); B.view = 'list'; renderBand(); window.scrollTo(0, 0); };
  const loopTxt = () => { const l = $('#vdLoop'); if (l) l.textContent = VD.a != null || VD.b != null ? `🔁 ${vfmt(VD.a)} bis ${vfmt(VD.b)}` : ''; };
  const rates = list => { const r = $('#vdRates'); if (!r) return; r.innerHTML = list.map(q => `<button class="btn small${q === VD.rate ? ' primary' : ''}" data-vdr="${q}" type="button">${Math.round(q * 100)} %</button>`).join('');
    r.querySelectorAll('[data-vdr]').forEach(b => b.onclick = () => { VD.rate = +b.dataset.vdr; try { VD.player.setPlaybackRate(VD.rate); } catch (e) {} r.querySelectorAll('[data-vdr]').forEach(y => y.classList.toggle('primary', +y.dataset.vdr === VD.rate)); }); };
  rates([0.5, 0.75, 1, 1.25, 1.5]);
  const now = () => { try { return VD.player.getCurrentTime(); } catch (e) { return 0; } };
  $('#vdA').onclick = () => { VD.a = now(); if (VD.b != null && VD.b <= VD.a) VD.b = null; loopTxt(); };
  $('#vdB').onclick = () => { const t = now(); if (VD.a == null) VD.a = Math.max(0, t - 5); if (t > VD.a + 0.5) VD.b = t; loopTxt(); try { VD.player.seekTo(VD.a, true); } catch (e) {} };
  $('#vdOff').onclick = () => { VD.a = VD.b = null; loopTxt(); };
  try { await loadYt(); } catch (e) { const er = $('#vdErr'); er.textContent = e.message; er.hidden = false; return; }
  if (VD.cur !== x || MT.view() !== 'band') return;
  try { MT.hush && MT.hush(); } catch (e) {}
  VD.player = new YT.Player('vdPl', { host: 'https://www.youtube-nocookie.com', videoId: x.yt, width: '100%', height: '100%',
    playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
    events: {
      onReady: () => { try { const av = (VD.player.getAvailablePlaybackRates() || []).filter(q => q >= 0.5 && q <= 1.5); if (av.length) rates(av); VD.player.setPlaybackRate(VD.rate); } catch (e) {} },
      onError: () => { const er = $('#vdErr'); if (er) { er.textContent = 'Dieses Video lässt sich hier nicht abspielen (vielleicht erlaubt der Kanal das Einbetten nicht oder es wurde entfernt).'; er.hidden = false; } }
    } });
  VD.t = setInterval(() => { if (VD.a != null && VD.b != null && now() >= VD.b) try { VD.player.seekTo(VD.a, true); } catch (e) {} }, 150);
}
window.addEventListener('mt-hush', () => { try { if (VD.player && MT.view() !== 'band') VD.player.pauseVideo(); } catch (e) {} });

/* ================= Leadsheets (Schüler) ================= */
const AK = { key: null, shift: 0, capo: 0, flats: null, de: null, inst: localStorage.getItem('mtAkInst') || 'gitarre', size: +localStorage.getItem('mtAkSize') || 19, scroll: 0, scrollT: 0 };
const akList = () => {
  const L = window.LK && window.LK.akkorde, sc = SCH();
  const room = sc && sc.bandOpen() ? sc.band().ls.map(a => ({ key: 'schul_' + a.id, id: a.id, titel: a.titel, text: a.text, paket: 'Unsere Band-Songs', schul: true })) : [];
  return room.concat(L ? L.received().concat(L.own()) : []);
};
function akStopScroll() { cancelAnimationFrame(AK.scrollT); AK.scrollT = 0; AK.scroll = 0; }
function renderChords() {
  setup(); const v = $('#v-chords'), list = akList(), A = window.AKKORDE;
  if (needPw()) return pwGate(v, '🎼 Akkorde &amp; Leadsheets', renderChords);
  const it = AK.key && list.find(x => x.key === AK.key);
  if (!it && MT.area() === 'band') { AK.key = null; akStopScroll(); return MT.show('band'); }
  if (!it) {
    akStopScroll();
    v.innerHTML = `<button class="btn small ghost back" id="akHome">← Menü</button><h1>🎼 Akkorde &amp; Leadsheets</h1>
      <p class="lead">Lieder mit Akkorden zum Selbstspielen – mit Gitarre, Ukulele, Klavier oder Keyboard. Du kannst sie in jede Tonart transponieren.</p>
      <div class="plist">${list.map(x => `<div class="cust"><div><b>${esc(x.titel)}</b><div class="meta">${x.own ? 'aus deinem Paket' : 'von deiner Lehrkraft'} „${esc(x.paket)}“</div></div><div class="row"><button class="btn small primary" data-akopen="${esc(x.key)}">Öffnen</button></div></div>`).join('') || '<p class="lead" style="margin:0">Noch keine Leadsheets. Deine Lehrkraft schickt sie dir als Übungspaket (Link, QR-Code oder Klassen-Code unter „Von meiner Lehrkraft“).</p>'}</div>
      <div class="row" style="margin-top:12px"><button class="btn ghost" id="akLk">🎓 Paket oder Klassen-Code eingeben</button></div>`;
    $('#akHome').onclick = () => MT.show('home'); $('#akLk').onclick = () => MT.show('lk');
    $$('[data-akopen]').forEach(b => b.onclick = () => { AK.key = b.dataset.akopen; AK.shift = 0; AK.capo = 0; AK.flats = null; AK.de = null; renderChords(); });
    return;
  }
  if (AK.de == null) AK.de = A.guessDe(it.text);
  const k = A.keyOf(it.text, AK.de), sh = AK.shift - AK.capo;
  const keyName = k ? A.noteName(k.pc + AK.shift, AK.flats == null ? null : AK.flats, AK.de) + (k.minor ? '-Moll' : '-Dur') : '';
  const opt = { de: AK.de, shift: sh, flats: AK.flats };
  const used = A.usedNames(it.text, opt);
  v.innerHTML = `<button class="btn small ghost back" id="akBack">${MT.area() === 'band' ? '← Unsere Band-Songs' : '← Alle Leadsheets'}</button><h1 style="margin-bottom:2px">${esc(it.titel)}</h1>
    <p class="meta" style="margin:0 0 6px">${k ? 'Tonart: <b>' + esc(keyName.replace(/^([A-H])♭/, '$1♭')) + '</b>' : ''}${AK.capo ? ' · Capo im ' + AK.capo + '. Bund (Griffe unten passen dazu)' : ''}</p>
    <div class="ak-tools"><button class="btn small" id="akDn" aria-label="Halbton tiefer">−½</button><b style="min-width:58px;text-align:center">${AK.shift > 0 ? '+' : ''}${AK.shift}</b><button class="btn small" id="akUp" aria-label="Halbton höher">+½</button>
      <button class="btn small ghost" id="akAcc">${AK.flats === true ? '♭' : AK.flats === false ? '♯' : '♯/♭ auto'}</button><button class="btn small ghost" id="akDe">${AK.de ? 'H (deutsch)' : 'B (englisch)'}</button>
      <label class="meta" style="display:flex;gap:4px;align-items:center">Capo <select id="akCapo">${[0, 1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}"${n === AK.capo ? ' selected' : ''}>${n || 'aus'}</option>`).join('')}</select></label>
      <select id="akInst" aria-label="Griffbilder">${[['gitarre', '🎸 Gitarre'], ['ukulele', 'Ukulele'], ['klavier', '🎹 Klavier'], ['aus', 'keine Griffe']].map(([a, b]) => `<option value="${a}"${AK.inst === a ? ' selected' : ''}>${b}</option>`).join('')}</select>
      <button class="btn small ghost" id="akSm" aria-label="Schrift kleiner">A−</button><button class="btn small ghost" id="akLg" aria-label="Schrift größer">A+</button>
      <button class="btn small ghost" id="akScroll">${AK.scroll ? '⏸ Scrollen' : '⏬ Scrollen'}</button>${AK.scroll ? `<select id="akSpeed">${[1, 2, 3, 4, 5].map(n => `<option value="${n}"${n === AK.scroll ? ' selected' : ''}>Tempo ${n}</option>`).join('')}</select>` : ''}</div>
    ${AK.inst !== 'aus' ? `<div class="ak-dias">${[...used].map(([n, c]) => A.diagramSVG(AK.inst, n, c)).join('')}</div>` : ''}
    <div class="ak-view" id="akView" style="--akf:${AK.size}px">${A.render(it.text, opt)}</div>`;
  const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };
  on('akBack', () => { AK.key = null; akStopScroll(); if (MT.area() === 'band') MT.show('band'); else renderChords(); });
  on('akDn', () => { AK.shift = AK.shift - 1 <= -12 ? 0 : AK.shift - 1; renderChords(); });
  on('akUp', () => { AK.shift = AK.shift + 1 >= 12 ? 0 : AK.shift + 1; renderChords(); });
  on('akAcc', () => { AK.flats = AK.flats == null ? false : AK.flats === false ? true : null; renderChords(); });
  on('akDe', () => { AK.de = !AK.de; renderChords(); });
  on('akSm', () => { AK.size = Math.max(13, AK.size - 2); localStorage.setItem('mtAkSize', AK.size); $('#akView').style.setProperty('--akf', AK.size + 'px'); });
  on('akLg', () => { AK.size = Math.min(40, AK.size + 2); localStorage.setItem('mtAkSize', AK.size); $('#akView').style.setProperty('--akf', AK.size + 'px'); });
  on('akScroll', () => { if (AK.scroll) akStopScroll(); else { AK.scroll = 2; akScrollRun(); } renderChords(); });
  const sp = $('#akSpeed'); if (sp) sp.onchange = () => { AK.scroll = +sp.value; };
  $('#akCapo').onchange = e => { AK.capo = +e.target.value; renderChords(); };
  $('#akInst').onchange = e => { AK.inst = e.target.value; localStorage.setItem('mtAkInst', AK.inst); renderChords(); };
  $('#akView').onclick = e => { const b = e.target.closest('.ak-ch[data-ch]'); if (!b || AK.inst === 'aus') return; const c = used.get(b.dataset.ch); if (!c) return; akPop(A.diagramSVG(AK.inst, b.dataset.ch, c)); };
}
function akScrollRun() {
  let last = performance.now(), acc = 0;
  const step = t => { if (!AK.scroll || MT.view() !== 'chords') return akStopScroll(); acc += (t - last) * AK.scroll * 0.012; last = t; if (acc >= 1) { window.scrollBy(0, Math.floor(acc)); acc -= Math.floor(acc); } AK.scrollT = requestAnimationFrame(step); };
  AK.scrollT = requestAnimationFrame(step);
}
function akPop(svg) { let p = $('#akPop'); if (p) p.remove(); p = document.createElement('div'); p.id = 'akPop'; p.className = 'ak-pop'; p.innerHTML = svg + '<div style="text-align:center;margin-top:6px"><button class="btn small" type="button">Schließen</button></div>'; document.body.appendChild(p); p.onclick = () => p.remove(); }

/* ================= Lehrkraft: Songs trennen, Leadsheets ================= */
const LT = { busy: null, worker: null, ed: null, up: '' };
// Song für alle Schüler in „Unsere Band-Songs“ stellen (verschlüsselt auf den Webspace)
async function toRoom(s, quiet) {
  const sc = SCH(); if (!sc || !sc.on() || !sc.bandOpen() || (s.area || 'band') !== 'band') return false;
  LT.up = `„${s.titel}“ wird für die Schüler hochgeladen …`; const el = $('#btlUp'); if (el) { el.hidden = false; el.textContent = LT.up; }
  try {
    await sc.addSong(s.titel, await packSong(s), s.stems.map(x => x.label || stemInfo(x.k)[0]), p => { LT.up = `„${s.titel}“ wird für die Schüler hochgeladen … ${p} %`; const e = $('#btlUp'); if (e) e.textContent = LT.up; });
    s.schulUp = Date.now(); await putSong(s); LT.up = '';
    MT.toast(`„${s.titel}“ ist jetzt in „Unsere Band-Songs“.`); if (MT.view() === 'bandlk') renderTeacher(); return true;
  } catch (e) { LT.up = ''; if (!quiet) MT.toast(e.message); else { const er = $('#btlErr'); if (er) { er.textContent = 'Hochladen für die Schüler: ' + e.message; er.hidden = false; } } if (MT.view() === 'bandlk') renderTeacher(); return false; }
}
function teacherOk() { return sessionStorage.getItem('mtLehrkraftOffen') === '1'; }
async function renderTeacher() {
  setup(); const v = $('#v-bandlk');
  if (!teacherOk()) { v.innerHTML = '<p class="lead">Bitte zuerst den Lehrkräfte-Bereich öffnen.</p><button class="btn" id="btlBack">← Zurück</button>'; $('#btlBack').onclick = () => MT.show('lkt'); return; }
  if (LT.ed) return renderLsEditor();
  const list = await listSongs(), L = window.LK && window.LK.akkorde, ls = L ? L.own() : [], sc = SCH(), room = sc && sc.on() && sc.bandOpen();
  if (room) await sc.load('band').catch(() => {});
  const rd = room && sc.R.band.state === 'ok' ? sc.band() : null;
  const roomInfo = !sc || !sc.on() ? '' : !room ? `<div class="panel" style="border-color:#e9a514"><h2>🔑 Unsere Band-Songs</h2><p class="lead" style="margin:0 0 10px">Damit deine Songs und Leadsheets automatisch bei allen Schülern in „Unsere Band-Songs“ erscheinen, leg in der Verwaltung das Band-Passwort fest (oder trag das bestehende ein).</p><button class="btn primary" id="btlPwGo" type="button">⚙️ Zur Verwaltung</button></div>`
    : `<div class="panel" style="border-color:#0e9f6e"><h2>✅ Unsere Band-Songs</h2><p class="lead" style="margin:0">Neue Songs und Leadsheets erscheinen automatisch bei allen Schülern (mit dem Band-Passwort).${rd ? ` Gerade dort: <b>${rd.songs.length}</b> ${rd.songs.length === 1 ? 'Song' : 'Songs'}, <b>${rd.ls.length}</b> ${rd.ls.length === 1 ? 'Leadsheet' : 'Leadsheets'}.` : ''}</p>
      ${rd && (rd.songs.length || rd.ls.length) ? '<div class="plist" style="margin-top:8px">' + rd.songs.map(r => `<div class="cust"><div><b>🎵 ${esc(r.titel)}</b><div class="meta">${r.mb} MB</div></div><div class="row"><button class="btn small ghost" data-btlrdel="${esc(r.id)}">🗑️ Entfernen</button></div></div>`).join('') + rd.ls.map(a => `<div class="cust"><div><b>🎼 ${esc(a.titel)}</b></div><div class="row"><button class="btn small ghost" data-btlrls="${esc(a.id)}">✏️ Bearbeiten</button><button class="btn small ghost" data-btlrlsdel="${esc(a.id)}">🗑️ Entfernen</button></div></div>`).join('') + '</div>' : ''}
      <p class="lead" id="btlUp" style="margin:8px 0 0"${LT.up ? '' : ' hidden'}>${esc(LT.up)}</p></div>`;
  v.innerHTML = `<button class="btn small ghost back" id="btlBack">← Lehrkräfte-Bereich</button><h1>🎸 Band-Songs &amp; Leadsheets</h1>${roomInfo}
    <div class="panel" style="border-color:#2a5aa8"><h2>1. Song in Spuren trennen</h2>
      <p class="lead" style="margin:0 0 10px">MP3, M4A oder WAV wählen – die KI trennt den Song auf diesem Gerät in <b>6 Spuren: Gesang, Schlagzeug, Bass, Gitarre, Klavier und Rest</b> (Bläser, Streicher …). Nichts wird hochgeladen. Beim ersten Mal lädt die App das KI-Modell (ca. 150 MB, danach gespeichert).</p>
      ${LT.busy ? `<div class="panel" style="margin:0 0 10px;padding:12px"><b id="btlPh">${esc(LT.busy.phase)}</b><div class="bd-bar" style="margin:8px 0"><i id="btlBar" style="width:${LT.busy.pct || 0}%"></i></div><span class="meta" id="btlEta">${esc(LT.busy.eta || '')}</span>
        <p class="meta" style="margin:6px 0 0">Ein 4-Minuten-Song dauert je nach Gerät etwa 5 bis 15 Minuten. Der Bildschirm bleibt dabei von selbst an, am schnellsten geht es mit der App im Vordergrund. Wird sie doch unterbrochen (anderes Programm, Gerät gesperrt, App geschlossen), macht sie beim nächsten Öffnen von „Band-Songs &amp; Leadsheets“ an derselben Stelle weiter.</p><button class="btn small ghost" id="btlCancel" type="button" style="margin-top:6px">Abbrechen</button></div>` :
      `<div class="row"><label class="btn primary" for="btlFile" tabindex="0" style="background:#2a5aa8;border-color:#2a5aa8">🎵 Song wählen und trennen</label><label class="btn" for="btlStems" tabindex="0">Ich habe schon Einzelspuren</label></div>
      <input type="file" id="btlFile" accept="audio/*,.mp3,.m4a,.wav,.aac,.aif,.aiff,.flac" hidden><input type="file" id="btlStems" accept="audio/*" multiple hidden>`}
      <p class="ferr" id="btlErr" hidden></p>
      <details class="help" style="margin-top:8px"><summary>Urheberrecht – was darf ich?</summary><p class="meta">Für den eigenen Unterricht dürfen kurze Werke (Musik bis etwa 5 Minuten) nur der eigenen Klasse zugänglich gemacht werden (§ 60a UrhG) – also z. B. im ByCS-Drive-Ordner der Klasse, nicht öffentlich. Unproblematisch sind eigene Aufnahmen, Playbacks mit Schullizenz und freie Musik. Keine Rechtsberatung.</p></details>
    </div>
    <div class="panel"><h2>2. Songs weitergeben</h2>
      <div class="plist">${list.map(s => `<div class="cust"><div><b>${esc(s.titel)}</b><div class="meta">${s.area === 'sing' ? '🎙️ Ich singe · ' : '🎸 Band · '}${s.stems.map(x => esc(x.label || stemInfo(x.k)[0])).join(', ')} · ${(s.stems.reduce((a, x) => a + x.blob.size, 0) / 1e6).toFixed(1)} MB</div></div>
        <div class="row">${room && (s.area || 'band') === 'band' && !s.room ? (s.schulUp ? '<span class="meta">✓ bei den Schülern</span>' : `<button class="btn small primary" data-btlroom="${esc(s.id)}">🎸 Für Schüler bereitstellen</button>`) : ''}<button class="btn small ${room ? 'ghost' : 'primary'}" data-btlshare="${esc(s.id)}">📤 Datei teilen</button><button class="btn small ghost" data-btlplay="${esc(s.id)}">▶ Anhören</button><button class="btn small ghost" data-btlren="${esc(s.id)}">✏️ Name</button><button class="btn small ghost" data-btldel="${esc(s.id)}">🗑️</button></div></div>`).join('') || '<p class="lead" style="margin:0">Noch kein Song.</p>'}</div>
      <p class="lead" style="margin:10px 0 0;font-size:15px">„Datei teilen“ speichert den Song als <b>.mtband</b>-Datei – leg sie z. B. in den ByCS-Drive-Ordner deiner Klasse oder schick sie per AirDrop. Die Schüler öffnen sie im Bereich <b>Band → Band-Songs → Song-Datei öffnen</b>. (Für Link, QR-Code oder Klassen-Code sind Audiodateien zu groß.)</p>
      <div class="row" style="margin-top:8px"><label class="btn small ghost" for="btlImp" tabindex="0">📂 Song-Datei öffnen</label><input type="file" id="btlImp" hidden></div>
    </div>
    <div class="panel" style="border-color:#2a5aa8"><h2>3. Leadsheets mit Akkorden</h2>
      <p class="lead" style="margin:0 0 10px">Foto, Scan, PDF oder Text mit Akkorden hochladen – die App erkennt Text und Akkorde. Du prüfst kurz, die Schüler können danach transponieren. Leadsheets reisen in deinen Übungspaketen (Link, QR-Code, Klassen-Code).</p>
      <div class="plist">${ls.map(a => `<div class="cust"><div><b>${esc(a.titel)}</b><div class="meta">Paket „${esc(a.paket)}“</div></div><div class="row"><button class="btn small ghost" data-btlls="${esc(a.key)}">✏️ Bearbeiten</button><button class="btn small ghost" data-btlpk="${esc(a.pid)}">📤 Paket teilen</button></div></div>`).join('') || ''}</div>
      <div class="row" style="margin-top:8px"><button class="btn primary" id="btlLsNew" type="button" style="background:#2a5aa8;border-color:#2a5aa8">+ Leadsheet hinzufügen</button></div></div>
    <div class="panel" style="border-color:#2a5aa8" id="btlVidP"><h2>4. 🎬 Videos zum Üben</h2>
      <p class="lead" style="margin:0 0 10px">YouTube-Link einfügen – die Schüler sehen das Video in „Unsere Band-Songs“ und können es langsamer oder schneller stellen und Stellen wiederholen. Das Video bleibt bei YouTube (nur der Link wird gespeichert, kein Herunterladen).</p>
      ${!room ? '<p class="meta" style="margin:0">Dafür bitte zuerst oben das Band-Passwort in der Verwaltung festlegen.</p>' : `<div class="plist">${(rd && rd.vids || []).map(x => `<div class="cust"><div><b>🎬 ${esc(x.titel)}</b><div class="meta">youtu.be/${esc(x.yt)}</div></div><div class="row"><button class="btn small ghost" data-btlvdel="${esc(x.id)}">🗑️ Entfernen</button></div></div>`).join('')}</div>
      <div class="form" style="margin-top:8px"><label>YouTube-Link <input id="btlVidUrl" type="url" inputmode="url" placeholder="https://www.youtube.com/watch?v=…" autocomplete="off"></label><label>Titel <input id="btlVidT" type="text" maxlength="60" placeholder="z. B. Seven Nation Army – Original"></label>
        <p class="ferr" id="btlVidErr" hidden></p><div class="row"><button class="btn primary" id="btlVidAdd" type="button" style="background:#2a5aa8;border-color:#2a5aa8">+ Video hinzufügen</button></div></div>`}</div>`;
  const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };
  on('btlBack', () => MT.show('lkt'));
  on('btlCancel', () => { if (LT.worker) LT.worker.terminate(); LT.worker = null; LT.busy = null; wakeOff(); jobClear(); renderTeacher(); });
  on('btlLsNew', () => editLs({}));
  on('btlVidAdd', async () => {
    const u = $('#btlVidUrl').value, id = ytId(u), t = ($('#btlVidT').value || '').trim(), e = $('#btlVidErr'), b = $('#btlVidAdd');
    if (!id) { e.textContent = 'Das sieht nicht nach einem YouTube-Link aus. Bitte den Link aus der Adresszeile oder über „Teilen“ kopieren.'; e.hidden = false; return; }
    if (!t) { e.textContent = 'Bitte noch einen Titel eingeben.'; e.hidden = false; $('#btlVidT').focus(); return; }
    b.disabled = true; b.textContent = 'Speichere …';
    try { await sc.saveVid({ titel: t, yt: id }); MT.toast(`„${t}“ ist jetzt in „Unsere Band-Songs“.`); renderTeacher(); }
    catch (er) { e.textContent = er.message || 'Speichern hat nicht geklappt. Bitte Internet prüfen.'; e.hidden = false; b.disabled = false; b.textContent = '+ Video hinzufügen'; }
  });
  if (LT.vidFocus) { LT.vidFocus = false; const pn = $('#btlVidP'); if (pn) setTimeout(() => { pn.scrollIntoView({ behavior: 'smooth', block: 'start' }); const i = $('#btlVidUrl'); if (i) i.focus({ preventScroll: true }); }, 60); }
  $$('[data-btlvdel]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich entfernen?'; return; } b.disabled = true; try { await sc.removeVid(b.dataset.btlvdel); MT.toast('Entfernt.'); } catch (e) { MT.toast(e.message); } renderTeacher(); });
  const err = m => { const e = $('#btlErr'); if (e) { e.textContent = m; e.hidden = false; } };
  const f1 = $('#btlFile'); if (f1) f1.onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) separateFile(f).catch(er => { LT.busy = null; wakeOff(); renderTeacher().then(() => err(er.message || String(er))); }); };
  const f3 = $('#btlVoices'); if (f3) f3.onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; try { await fromVoices(fs); } catch (er) { err(er.message || String(er)); } };
  const f2 = $('#btlStems'); if (f2) f2.onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; try { await fromStems(fs); } catch (er) { err(er.message || String(er)); } };
  $('#btlImp').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { await importFile(f); renderTeacher(); } catch (er) { err(er.message); } };
  $$('[data-btlshare]').forEach(b => b.onclick = async () => { const s = await getSong(b.dataset.btlshare); if (s) shareSong(s).catch(er => err(er.message)); });
  $$('[data-btlplay]').forEach(b => b.onclick = () => { MT.show('band'); openSong(b.dataset.btlplay); });
  $$('[data-btlren]').forEach(b => b.onclick = async () => { const s = await getSong(b.dataset.btlren); const n = s && prompt('Name des Songs', s.titel); if (n && n.trim()) { s.titel = n.trim().slice(0, 60); await putSong(s); renderTeacher(); } });
  $$('[data-btldel]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } await delSong(b.dataset.btldel); renderTeacher(); });
  on('btlPwGo', () => { if (window.LK && window.LK.openAdmin) window.LK.openAdmin(); else MT.show('lkt'); });
  $$('[data-btlroom]').forEach(b => b.onclick = async () => { b.disabled = true; const s = await getSong(b.dataset.btlroom); if (s) await toRoom(s); });
  $$('[data-btlrdel]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich entfernen?'; return; } b.disabled = true; try { await sc.removeSong(b.dataset.btlrdel); MT.toast('Entfernt.'); } catch (e) { MT.toast(e.message); } renderTeacher(); });
  $$('[data-btlrlsdel]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich entfernen?'; return; } b.disabled = true; try { await sc.removeLs(b.dataset.btlrlsdel); MT.toast('Entfernt.'); } catch (e) { MT.toast(e.message); } renderTeacher(); });
  $$('[data-btlrls]').forEach(b => b.onclick = () => { const a = rd && rd.ls.find(x => x.id === b.dataset.btlrls); if (a) editLs({ pid: '__schul', ls: { id: a.id, titel: a.titel, text: a.text } }); });
  $$('[data-btlls]').forEach(b => b.onclick = () => { const a = ls.find(x => x.key === b.dataset.btlls); if (a) editLs({ pid: a.pid, ls: { id: a.id, titel: a.titel, text: a.text } }); });
  $$('[data-btlpk]').forEach(b => b.onclick = () => window.LK.akkorde.openPack(b.dataset.btlpk));
  if (!LT.busy && !LT.resumed) { LT.resumed = true; resumeJob(err); }
}
/* Bildschirm bleibt an, solange das Modell laedt oder die Spuren getrennt werden (Screen Wake Lock; aeltere Geraete: ohne) */
let wakeLock = null, wakeWant = false;
async function wakeOn() { wakeWant = true; try { if (navigator.wakeLock && !wakeLock && !document.hidden) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); if (!wakeWant) wakeOff(); } } catch (e) { wakeLock = null; } }
function wakeOff() { wakeWant = false; try { if (wakeLock) wakeLock.release(); } catch (e) {} wakeLock = null; }
// Beim Wegwechseln gibt das System die Sperre frei - beim Zurueckkommen wieder holen
document.addEventListener('visibilitychange', () => { if (!document.hidden && wakeWant && LT.busy) wakeOn(); });
function guessStem(name) {
  const n = name.toLowerCase();
  if (/voc|gesang|vox|sing|stimme|lead/.test(n)) return 'vocals';
  if (/drum|schlag|perc|beat/.test(n)) return 'drums';
  if (/bass/.test(n)) return 'bass';
  if (/guit|gitar|gtr/.test(n)) return 'guitar';
  if (/piano|klavier|key|synth|orgel|organ/.test(n)) return 'piano';
  return 'other';
}
async function fromStems(files) {
  if (files.length < 2) throw new Error('Bitte mindestens zwei Spuren gleichzeitig auswählen (z. B. Gesang und Playback).');
  const used = {}, stems = files.slice(0, 8).map(f => { let k = guessStem(f.name); if (used[k]) k = k + '_' + (used[k] + 1); used[k.split('_')[0]] = (used[k.split('_')[0]] || 0) + 1;
    return { k, label: f.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 40), blob: new Blob([f], { type: f.type || 'audio/mpeg' }) }; });
  const titel = (prompt('Name des Songs', 'Neuer Song') || 'Neuer Song').trim().slice(0, 60);
  const song = { id: rid(), titel, zeit: Date.now(), stems, src: 'lehrkraft' }; await putSong(song); await renderTeacher(); toRoom(song, true);
}
function guessVoice(name) {
  const n = name.toLowerCase().replace(/\.[a-z0-9]+$/, '');
  if (/mezzo/.test(n)) return 'ms';
  if (/sopran|soprano|(^|[^a-z])s ?[12]?($|[^a-z])/.test(n)) return 's';
  if (/alt|alto|(^|[^a-z])a ?[12]?($|[^a-z])/.test(n)) return 'a';
  if (/tenor|(^|[^a-z])t ?[12]?($|[^a-z])/.test(n)) return 't';
  if (/bariton/.test(n)) return 'bar';
  if (/bass|(^|[^a-z])b ?[12]?($|[^a-z])/.test(n)) return 'b';
  if (/solo|lead|melodie/.test(n)) return 'solo';
  return null;
}
async function fromVoices(files) {
  if (files.length < 2) throw new Error('Bitte mindestens zwei Stimmen gleichzeitig auswählen (z. B. Sopran und Alt).');
  const cnt = {};
  const stems = files.slice(0, 8).map((f, i) => {
    const base = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim(), g = guessVoice(f.name);
    let k = g || 'v' + (i + 1); cnt[k] = (cnt[k] || 0) + 1; if (cnt[k] > 1) k = k + '_' + cnt[k];
    const label = g ? STEM[g][0] + (/[12]/.test(base) && /(^|\D)([12])(\D|$)/.test(base) ? ' ' + base.match(/(^|\D)([12])(\D|$)/)[2] : (cnt[g] > 1 ? ' ' + cnt[g] : '')) : base.slice(0, 40);
    return { k, label, blob: new Blob([f], { type: f.type || 'audio/mpeg' }) };
  });
  const titel = (prompt('Name des Stücks', 'Neues Stück') || 'Neues Stück').trim().slice(0, 60);
  await putSong({ id: rid(), titel, zeit: Date.now(), area: 'sing', stems, src: 'lehrkraft' }); MT.toast(`„${titel}“ mit ${stems.length} Stimmen gespeichert – jetzt teilen.`); renderTeacher();
}
async function decodeFile(f) {
  const ab = await f.arrayBuffer(), c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 44100, 44100);
  const buf = await new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); });
  if (buf.duration > 9 * 60) throw new Error('Der Song ist länger als 9 Minuten – bitte kürzen.');
  const L = new Float32Array(buf.getChannelData(0)), R = new Float32Array(buf.numberOfChannels > 1 ? buf.getChannelData(1) : buf.getChannelData(0));
  return { ch: [L, R], secs: buf.duration };
}
/* MP3 (MPEG Layer III) Rahmen für Rahmen durchgehen: beim Fortsetzen wird die bisherige Datei auf vollständige Rahmen gekürzt,
   der neue Kodierer setzt genau dort an; Info-Rahmen mitten in der Datei fallen weg */
function mp3Clean(u, maxAudio) {
  const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160], SR = [44100, 48000, 32000];
  const hdr = j => {
    if (j + 4 > u.length || u[j] !== 0xFF || (u[j + 1] & 0xE0) !== 0xE0) return 0;
    const ver = (u[j + 1] >> 3) & 3, lay = (u[j + 1] >> 1) & 3, bi = u[j + 2] >> 4, si = (u[j + 2] >> 2) & 3, pad = (u[j + 2] >> 1) & 1;
    if (ver === 1 || lay !== 1 || bi === 0 || bi === 15 || si === 3) return 0;
    const v1 = ver === 3, sr = SR[si] / (v1 ? 1 : ver === 2 ? 2 : 4), br = (v1 ? BR1 : BR2)[bi] * 1000;
    return Math.floor((v1 ? 144 : 72) * br / sr) + pad;
  };
  const isInfo = j => { const v1 = ((u[j + 1] >> 3) & 3) === 3, mono = (u[j + 3] >> 6) === 3, o = j + 4 + (v1 ? (mono ? 17 : 32) : (mono ? 9 : 17)); const t = String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3]); return t === 'Info' || t === 'Xing'; };
  const keep = []; let i = 0, audio = 0, first = true;
  if (u[0] === 0x49 && u[1] === 0x44 && u[2] === 0x33) { const n = 10 + ((u[6] & 127) << 21 | (u[7] & 127) << 14 | (u[8] & 127) << 7 | (u[9] & 127)); keep.push([0, n]); i = n; }
  while (i < u.length && audio < maxAudio) {
    const len = hdr(i);
    if (!len || (i + len < u.length && !hdr(i + len))) { i++; continue; } // kein gültiger Rahmen: weitersuchen
    if (i + len > u.length) break; // angefangener Rahmen am Ende
    if (isInfo(i)) { if (first) keep.push([i, i + len]); }
    else { keep.push([i, i + len]); audio++; }
    first = false; i += len;
  }
  const out = new Uint8Array(keep.reduce((a, r) => a + r[1] - r[0], 0)); let o = 0;
  keep.forEach(r => { out.set(u.subarray(r[0], r[1]), o); o += r[1] - r[0]; });
  return { u: out, audio };
}
const blobsU8 = async bs => { const a = await Promise.all(bs.map(b => b.arrayBuffer())), u = new Uint8Array(a.reduce((x, y) => x + y.byteLength, 0)); let o = 0; a.forEach(b => { u.set(new Uint8Array(b), o); o += b.byteLength; }); return u; };
const SRC = ['drums', 'bass', 'other', 'vocals', 'guitar', 'piano'];
function separateFile(f, resume) {
  return new Promise(async (resolve, reject) => {
    const meta = resume ? resume.meta : null;
    const titel = meta ? meta.titel : f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim().slice(0, 60) || 'Neuer Song';
    const pct0 = meta && meta.total ? Math.round(meta.k / meta.total * 100) : 0;
    LT.busy = { phase: meta ? `„${titel}“ wird an derselben Stelle fortgesetzt (${pct0} %) …` : 'Song wird gelesen …', pct: pct0 }; await renderTeacher(); wakeOn();
    let d; try { d = await decodeFile(f); } catch (e) { return reject(e.message ? e : new Error('Diese Audiodatei kann der Browser nicht lesen. Bitte MP3 oder WAV nehmen.')); }
    // Datei für ein mögliches Fortsetzen merken (klappt das Speichern nicht, läuft die Trennung trotzdem)
    if (!meta) { await jobClear(); try { await jobPut({ id: 'file', blob: new Blob([f], { type: f.type || 'audio/mpeg' }) }, { id: 'meta', titel, k: 0, total: 0, zeit: Date.now() }); } catch (e) {} }
    const w = LT.worker || new Worker('../lib/band/band-worker.js', { type: 'module' }); LT.worker = w;
    const t0 = Date.now(); let tSplit = 0, kSplit = 0, ckq = Promise.resolve();
    w.onmessage = async e => {
      const m = e.data;
      if (m.type === 'progress') {
        if (m.phase === 'load') { LT.busy.phase = (meta ? 'Weiter an derselben Stelle – ' : '') + 'KI-Modell wird geladen … ' + m.pct + ' %'; LT.busy.pct = m.pct; LT.busy.eta = ''; }
        else { if (!tSplit) { tSplit = Date.now(); kSplit = m.pct; } LT.busy.phase = 'Spuren werden getrennt … ' + m.pct + ' %'; LT.busy.pct = m.pct; const el = (Date.now() - tSplit) / 1000, dp = m.pct - kSplit; LT.busy.eta = dp > 3 ? 'noch etwa ' + Math.max(1, Math.round(el / dp * (100 - m.pct) / 60)) + ' Min.' + (m.backend === 'webgpu' ? ' (Grafikchip)' : '') : ''; }
        const ph = $('#btlPh'), bar = $('#btlBar'), eta = $('#btlEta'); if (ph) ph.textContent = LT.busy.phase; if (bar) bar.style.width = LT.busy.pct + '%'; if (eta) eta.textContent = LT.busy.eta;
      } else if (m.type === 'ckpt') {
        // Zwischenstand nach jedem fertigen Abschnitt sichern (der Reihe nach)
        ckq = ckq.then(() => jobPut({ id: 'p' + String(m.k).padStart(4, '0'), k: m.k, parts: m.pieces.map(u => new Blob([u], { type: 'audio/mpeg' })) }, { id: 'meta', titel, k: m.k, total: m.total, tail: m.tail, wsum: m.wsum, hist: m.hist, zeit: Date.now() })).catch(() => {});
      } else if (m.type === 'done') {
        await ckq;
        const prev = (await jobAll()).filter(r => r.parts).sort((a, b) => a.k - b.k);
        const stems = await Promise.all(Object.entries(m.stems).map(async ([k, u]) => { const i = SRC.indexOf(k), parts = prev.map(r => r.parts[i]).filter(Boolean).concat([new Blob([u])]);
          // Nach einem Fortsetzen: Nahtstelle aufräumen (zweiten Info-Rahmen entfernen)
          let blob = new Blob(parts, { type: 'audio/mpeg' }); if (meta) try { blob = new Blob([mp3Clean(await blobsU8(parts), Infinity).u], { type: 'audio/mpeg' }); } catch (er) {}
          return { k, label: '', blob }; }));
        const song = { id: rid(), titel, zeit: Date.now(), stems, src: 'lehrkraft' };
        try { await putSong(song); } catch (er) { LT.busy = null; wakeOff(); return reject(er); }
        await jobClear();
        LT.busy = null; wakeOff(); MT.toast(`Fertig in ${Math.round((Date.now() - t0) / 60000) || 1} Min.: „${titel}“ hat jetzt ${stems.length} Spuren.`); await renderTeacher(); toRoom(song, true); resolve();
      } else if (m.type === 'error') { LT.worker = null; try { w.terminate(); } catch (er) {} jobClear(); reject(new Error('Die Trennung hat nicht geklappt: ' + m.msg)); }
    };
    w.onerror = ev => { LT.worker = null; reject(new Error('Die KI konnte nicht starten' + (ev && ev.message ? ': ' + ev.message : '.') + ' Vielleicht ist zu wenig Speicher frei – andere Apps schließen und noch einmal versuchen.')); };
    const res = meta && meta.k > 0 && meta.tail ? { k: meta.k, tail: meta.tail, wsum: meta.wsum, hist: meta.hist, P: resume.P } : null;
    w.postMessage({ type: 'run', id: 1, ch: d.ch, kbps: 128, resume: res }, d.ch.map(a => a.buffer));
  });
}
/* Unterbrochene Trennung (Seite neu geladen, App beendet …) an derselben Stelle fortsetzen */
async function resumeJob(err) {
  if (LT.busy) return false;
  const file = await jobGet('file'), meta = await jobGet('meta');
  if (!file || !meta || !file.blob) { if (file || meta) await jobClear(); return false; }
  // Bisherige MP3-Stücke je Spur auf gleich viele vollständige Rahmen kürzen; dort setzt der neue Kodierer an
  let P = null;
  if (meta.k > 0 && meta.hist) try {
    const prev = (await jobAll()).filter(r => r.parts).sort((a, b) => a.k - b.k);
    const us = await Promise.all(SRC.map((x, i) => blobsU8(prev.map(r => r.parts[i]).filter(Boolean))));
    const F = Math.min(...us.map(u => mp3Clean(u, Infinity).audio));
    if (F > 2) {
      const parts = us.map(u => new Blob([mp3Clean(u, F).u], { type: 'audio/mpeg' }));
      P = F * 1152; // gleiche Stelle im Original: der neue Kodierer schiebt nur seinen kurzen Vorlauf (1105 Samples ≈ 25 ms Stille) ein, danach passt alles wieder genau
      await tx('readwrite', st => { st.clear(); return Promise.all([file, meta, { id: 'p0000', k: 0, parts }].map(r => req(st.put(r)))); }, 'job');
    }
  } catch (e) { P = null; }
  separateFile(file.blob, { meta, P }).catch(er => { jobClear(); LT.busy = null; wakeOff(); renderTeacher().then(() => err && err(er.message || String(er))); });
  return true;
}

/* ---------- Leadsheet-Editor (Lehrkraft) ---------- */
function editLs(o) {
  LT.ed = { pid: o.pid || (SCH() && SCH().on() && SCH().bandOpen() ? '__schul' : ''), id: o.ls ? o.ls.id : rid(), titel: o.ls ? o.ls.titel : '', text: o.ls ? o.ls.text : '', busy: '', back: MT.view() === 'lkt' ? 'lkt' : 'bandlk', shift: 0 };
  if (MT.view() !== 'bandlk') MT.show('bandlk'); else renderTeacher();
  window.scrollTo(0, 0);
}
function renderLsEditor() {
  const v = $('#v-bandlk'), E = LT.ed, A = window.AKKORDE, L = window.LK.akkorde, packs = L.packs();
  v.innerHTML = `<button class="btn small ghost back" id="leBack">← Zurück</button><h1>🎼 Leadsheet</h1>
    <div class="panel"><div class="row"><label class="btn primary" for="leFile" tabindex="0" style="background:#2a5aa8;border-color:#2a5aa8">📷 Fotos, Bildschirmfotos oder PDF wählen</label><input type="file" id="leFile" accept="image/*,.pdf,application/pdf,.txt,.cho,.chopro" multiple hidden></div>
      ${E.busy ? `<p class="lead"><b>${esc(E.busy)}</b></p>` : ''}<p class="meta" style="margin:6px 0 0">Mehrere Bilder auf einmal wählen geht auch, z. B. Bildschirmfotos einer Akkord-App: Sie werden der Reihe nach zusammengesetzt, doppelte Stellen nur einmal übernommen. Oder Text mit Akkorden unten einfügen: z. B. bei Ultimate Guitar den Song öffnen, Text mit Akkorden markieren, kopieren und hier einfügen – die Akkorde über dem Text werden automatisch übernommen. (Einen Link kann die App nicht selbst öffnen.)</p><p class="ferr" id="leErr" hidden></p></div>
    <div class="form"><label>Titel <input type="text" id="leTitle" maxlength="60" value="${esc(E.titel)}" placeholder="z. B. Imagine"></label>
      <label>Wohin? <select id="lePack">${SCH() && SCH().on() && SCH().bandOpen() ? `<option value="__schul"${E.pid === '__schul' ? ' selected' : ''}>🎸 Unsere Band-Songs – alle Schüler, ohne Klassen-Code</option>` : ''}${packs.map(p => `<option value="${esc(p.id)}"${p.id === E.pid ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}<option value=""${!E.pid ? ' selected' : ''}>${packs.some(p => p.name === 'Band – Leadsheets') ? 'Band – Leadsheets' : '+ Neues Paket „Band – Leadsheets“'}</option></select></label>
      <label>Text mit Akkorden <span class="meta">– Akkorde stehen in eckigen Klammern vor der Silbe, z. B. <code>[Am]Hallo [G]Welt</code>. Abschnitte als eigene Zeile, z. B. <code>[Refrain]</code>.</span>
        <textarea id="bdEdTxt" spellcheck="false" placeholder="[Strophe 1]&#10;[C]Hier steht der [G]Text mit [Am]Akkorden">${esc(E.text)}</textarea></label>
      <div class="row"><button class="btn small ghost" id="leConv" type="button">Akkorde über dem Text umwandeln</button></div>
      <h2 style="margin:12px 0 4px">Vorschau</h2><p class="meta" style="margin:0 0 6px">Tippe zum Prüfen auf Transponieren – stimmen die Akkorde, ist alles richtig erkannt.</p>
      <div class="ak-tools"><button class="btn small" id="leDn">−½</button><b id="leSh" style="min-width:40px;text-align:center">${E.shift}</b><button class="btn small" id="leUp">+½</button></div>
      <div class="ak-view" id="lePrev" style="--akf:17px"></div>
      <p class="ferr" id="leErr2" hidden></p>
      <div class="row" style="margin-top:12px"><button class="btn primary" id="leSave" type="button">Speichern</button><button class="btn ghost" id="leCancel" type="button">Abbrechen</button></div></div>`;
  const prev = () => { const t = $('#bdEdTxt').value; $('#lePrev').innerHTML = t.trim() ? A.render(t, { de: A.guessDe(t), shift: E.shift }) : '<p class="meta">Noch kein Text.</p>'; };
  prev();
  $('#bdEdTxt').oninput = () => { E.text = $('#bdEdTxt').value; prev(); };
  // Eingefügt von einer Liederseite (Akkorde über dem Text): gleich ins Klammer-Format umwandeln
  $('#bdEdTxt').onpaste = () => setTimeout(() => { const ta = $('#bdEdTxt'), v = ta.value, c = A.fromPlain(v); if (c && c !== v.trim() && /\[[^\]]+\]/.test(c)) { ta.value = E.text = c; prev(); MT.toast('Akkorde über dem Text wurden übernommen – bitte kurz prüfen.'); } }, 0);
  $('#leTitle').oninput = e => { E.titel = e.target.value; };
  $('#lePack').onchange = e => { E.pid = e.target.value; };
  $('#leDn').onclick = () => { E.shift--; $('#leSh').textContent = E.shift; prev(); };
  $('#leUp').onclick = () => { E.shift++; $('#leSh').textContent = E.shift; prev(); };
  $('#leConv').onclick = () => { const t = A.fromPlain($('#bdEdTxt').value); $('#bdEdTxt').value = E.text = t; prev(); };
  const back = () => { const b = E.back, pid = E.pid; LT.ed = null; if (b === 'lkt' && pid && pid !== '__schul') window.LK.akkorde.openPack(pid); else renderTeacher(); };
  $('#leBack').onclick = back; $('#leCancel').onclick = back;
  $('#leFile').onchange = async e => {
    const fs = [...e.target.files].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de', { numeric: true })), f = fs[0]; e.target.value = ''; if (!f) return;
    E.busy = 'Text und Akkorde werden erkannt …'; renderLsEditor();
    try {
      const r = await (fs.length > 1 && A.recognizeMany ? A.recognizeMany(fs, p => { E.busy = 'Text und Akkorde werden erkannt … ' + p + ' %'; }) : A.recognize(f, p => { const b = $('#v-bandlk b'); E.busy = 'Text und Akkorde werden erkannt … ' + p + ' %'; }));
      E.text = r.text; if (!E.titel) E.titel = r.titel; E.busy = '';
      renderLsEditor();
      if (!r.akkorde) { const el = $('#leErr'); el.textContent = 'Es wurden keine Akkorde gefunden. Prüfe den Text und setze sie in eckige Klammern, z. B. [Am].'; el.hidden = false; }
      else MT.toast(r.akkorde + ' Akkorde erkannt – bitte kurz prüfen.');
    } catch (er) { E.busy = ''; renderLsEditor(); const el = $('#leErr'); el.textContent = er.message || 'Das hat nicht geklappt.'; el.hidden = false; }
  };
  $('#leSave').onclick = () => {
    const t = $('#bdEdTxt').value.trim(), ti = $('#leTitle').value.trim();
    const er = $('#leErr2'); if (!t) { er.textContent = 'Bitte zuerst Text mit Akkorden einfügen.'; er.hidden = false; return; }
    if (!A.parse(t, A.guessDe(t)).some(l => l.type === 'line' && l.parts.some(p => p.c && p.c.root != null))) { er.textContent = 'Im Text sind keine Akkorde in eckigen Klammern, z. B. [Am].'; er.hidden = false; return; }
    if (E.pid === '__schul') { const b = $('#leSave'); b.disabled = true; b.textContent = 'Speichere …';
      SCH().saveLs({ id: E.id, titel: ti || 'Leadsheet', text: t }).then(() => { MT.toast('Gespeichert – die Schüler sehen das Leadsheet jetzt in „Unsere Band-Songs“.'); back(); })
        .catch(x => { er.textContent = x.message; er.hidden = false; b.disabled = false; b.textContent = 'Speichern'; }); return; }
    try { const r = L.save(E.pid, { id: E.id, titel: ti || 'Leadsheet', text: t }); E.pid = r.pid; MT.toast(`Gespeichert im Paket „${r.name}“. Teilen kannst du es dort.`); back(); }
    catch (x) { er.textContent = x.message; er.hidden = false; }
  };
}

/* ---------- Einbindung ---------- */
window.BAND = {
  show(v) {
    if (v !== 'band' && (PL.els.length || REC.on)) { plPause(); recCancel(); }
    if (v !== 'band') { vidStop(); if (B.view === 'video') B.view = 'list'; }
    if (v !== 'chords') akStopScroll();
    if (v === 'band') renderBand();
    if (v === 'chords') renderChords();
    if (v === 'bandlk') renderTeacher();
    if (v === 'home') homeInfo();
  },
  editLs,
  // Lehrerverwaltung → Musik hinzufügen → Band: direkt zu „Videos zum Üben“
  openVideos() { if (!teacherOk()) return; LT.ed = null; LT.vidFocus = true; if (MT.view() === 'bandlk') renderTeacher(); else MT.show('bandlk'); },
  addAudio(f) { if (!teacherOk()) return; LT.ed = null; MT.show('bandlk'); separateFile(f).catch(er => { LT.busy = null; wakeOff(); renderTeacher().then(() => { const e = $('#btlErr'); if (e) { e.textContent = er.message || String(er); e.hidden = false; } }); }); },
  songs: listSongs,
  delSong: id => delSong(id).then(() => homeInfo())
};
async function homeInfo() {
  const a = $('#homeBandN'), b = $('#homeAkN');
  if (needPw()) { [a, b, $('#homeSingRecN')].forEach(e => { if (e) e.textContent = KT() ? '🔑 Mit Anmeldung' : '🔒 Mit Passwort'; }); return; }
  if (a) { const rs = bandRoom() ? await roomSongs() : null, n = (rs ? rs.length : 0) + (await listSongs()).filter(s => (s.area || 'band') === 'band' && !s.room).length, nl = akList().length;
    a.textContent = [n ? n + (n === 1 ? ' Song' : ' Songs') : '', nl ? nl + ' Leadsheet' + (nl === 1 ? '' : 's') : ''].filter(Boolean).join(' · ') || 'Noch kein Song'; }
  const c = $('#homeSingRecN'); if (c) { const n = (await listSongs()).filter(s => s.area === 'sing').length; c.textContent = n ? n + (n === 1 ? ' Aufnahme' : ' Aufnahmen') : 'Noch keine Aufnahme'; }
  if (b) { const n = akList().length; b.textContent = n ? n + ' Leadsheet' + (n === 1 ? '' : 's') : 'Noch kein Leadsheet'; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (REC.on) recStop(); plPause(); PL.c = null; } });
// Ansicht gewechselt / anderes Abspielen gestartet: Band sofort anhalten (Ausgang wird dabei neu aufgebaut)
window.addEventListener('mt-hush', () => { if (REC.on) recStop(); if (playing()) plPause(); PL.c = null; });
setup();
if (MT.view && MT.view() === 'home') homeInfo();
})();

/* ===================================================================================
   Unsere Bigband-Songs (Bläser) – steht hier mit in band.js, weil das Nachbau-Paket
   höchstens 100 Dateien haben darf (GitHub-Upload im Browser).
   =================================================================================== */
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
const MT = window.MT, esc = MT.esc;
/* Dieselben Ansichten auch für „Unsere Klaviersongs“ und „Unsere Schlagzeug-Songs“ (Martin 9.12.): je Gruppe ein Raum,
   sichtbar nur für angemeldete Schüler dieser Gruppe. inst: Stimmen und Leadsheet passend zum Bläser-Instrument. */
const SONG_MODS = [
  { room: 'bigband', v: 'bigband', glob: 'BIGBAND', ico: '🎺', name: 'Unsere Bigband-Songs', grp: 'Bigband', zone: 'Blasinstrument', col: '#2c6e9e', home: '#homeBigN', inst: true, ph: 'In the Mood', was: 'eurer Bigband' },
  { room: 'klavier', v: 'klavsongs', glob: 'KLAVSONGS', ico: '🎹', name: 'Unsere Klaviersongs', grp: 'Klavier', zone: 'Klavier', col: '#1f6f8b', home: '#homeKlsN', inst: false, ph: 'River Flows in You', was: 'eurer Klavierklasse' },
  { room: 'schlagzeug', v: 'drumsongs', glob: 'DRUMSONGS', ico: '🥁', name: 'Unsere Schlagzeug-Songs', grp: 'Schlagzeug', zone: 'Schlagzeug', col: '#24508f', home: '#homeDrsN', inst: false, ph: 'We Will Rock You', was: 'eurer Schlagzeugklasse' }
];
const SCH = () => window.SCHUL || null, KT = () => (window.KONTO && window.KONTO.aktiv() ? window.KONTO : null);
const teacherOk = () => { try { return sessionStorage.getItem('mtLehrkraftOffen') === '1'; } catch (e) { return false; } };
const fmt = s => { s = Math.max(0, s || 0); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');

/* ---------- Instrumente ---------- */
// trans: so viele Halbtöne höher als klingend wird notiert (wie im übrigen Bläser-Bereich)
const INSTS = { trp: ['Trompete', 'in B', 2], kla: ['Klarinette', 'in B', 2], thr: ['Tenorhorn', 'in B', 2], sax: ['Altsaxophon', 'in Es', 9], flt: ['Querflöte', 'in C', 0] };
const myInst0 = () => { const P = MT.P && MT.P(); return P && INSTS[P.inst] ? P.inst : null; };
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
.bb-part.mine{border-color:#2c6e9e;box-shadow:0 0 0 3px color-mix(in srgb,#2c6e9e 20%,transparent)}
.bb-pages img{display:block;width:100%;max-width:1000px;margin:0 auto 10px;background:#fff;border-radius:6px;box-shadow:0 1px 6px rgba(0,0,0,.15)}
.bb-player{display:grid;gap:8px}.bb-player audio{width:100%}.bb-up{display:grid;gap:6px;margin:8px 0}.bb-up input[type=text]{width:100%}
`;
function songMod(C) {
const OWN = () => [document.getElementById('v-' + C.v), document.getElementById('v-' + C.v + 'lk')].filter(Boolean);
const $ = s => { for (const r of OWN()) { const e = r.querySelector(s); if (e) return e; } return document.querySelector(s); };
const $$ = s => OWN().flatMap(r => [...r.querySelectorAll(s)]);
const A = () => SCH().adm(C.room), D = () => ({ songs: A().songs() }), VW = () => document.getElementById('v-' + C.v), VL = () => document.getElementById('v-' + C.v + 'lk');
const myInst = () => C.inst ? myInst0() : null, ALLE = C.name.replace('Unsere ', 'Alle ');
function setup() {
  if (VW()) return;
  if (!document.getElementById('bbCss')) { const st = document.createElement('style'); st.id = 'bbCss'; st.textContent = CSS; document.head.appendChild(st); }
  const home = document.getElementById('v-home');
  [C.v, C.v + 'lk'].forEach(v => { const s = document.createElement('section'); s.id = 'v-' + v; s.className = 'view'; s.hidden = true; home.parentNode.insertBefore(s, home.nextSibling); });
}

/* ---------- Abspielen ---------- */
const PL = { url: '', song: null, rate: 1, a: null, b: null, urls: [] };
function audioEl() { return $('#bbAudio'); }
function stopAll() { const a = audioEl(); if (a && !a.paused) a.pause(); }
function freeUrls() { PL.urls.forEach(u => URL.revokeObjectURL(u)); PL.urls = []; }
const objUrl = blob => { const u = URL.createObjectURL(blob); PL.urls.push(u); return u; };

/* ---------- Schüler: Liste und Song ---------- */
const S = { song: null, part: null, lsShift: null, pages: null, busy: '' };
function allowed() { const K = KT(); if (teacherOk()) return true; return !!(K && K.sichtbar(C.room)); }
async function render() {
  setup(); const v = VW(), sc = SCH();
  const head = (back, t) => `<button class="btn small ghost back" id="bbBack">${back}</button><h1>${t}</h1>`;
  if (!allowed()) {
    const K = KT();
    v.innerHTML = head('← Menü', C.ico + ' ' + C.name) + (K ? '<p class="lead">Nur mit Anmeldung. Deinen Zugang bekommst du von deiner Lehrkraft – sie schaltet dafür die Gruppe <b>' + C.grp + '</b> frei.</p>' + K.loginHTML()
      : '<p class="lead">„' + C.name + '“ gibt es nur mit persönlicher Anmeldung. Deine Lehrkraft richtet die Zugänge ein.</p>');
    $('#bbBack').onclick = () => MT.show('home');
    if (K) K.bindLogin(v, () => { homeInfo(); render(); });
    return;
  }
  if (!sc || !sc.on()) { v.innerHTML = head('← Menü', C.ico + ' ' + C.name) + '<p class="lead">Dafür braucht die App einen Webspace (Einstellung „syncAdresse“).</p>'; $('#bbBack').onclick = () => MT.show('home'); return; }
  if (!A().open() && window.KONTO && window.KONTO.adminKey && window.KONTO.adminKey()) await A().ensure().catch(() => {});
  if (!A().open()) {
    v.innerHTML = head('← Menü', C.ico + ' ' + C.name) + `<div class="panel"><p class="lead" style="margin:0">${teacherOk() ? 'Bitte mit deinem <b>Lehrkräfte-Zugang</b> anmelden (Lehrerverwaltung → Verwaltung → Benutzerverwaltung).' : 'Dein Zugang hat noch keinen Schlüssel für „' + C.name + '“. Bitte deine Lehrkraft, bei deinem Zugang unter <b>✏️ Klassen &amp; Gruppen</b> einmal „' + C.grp + '“ zu speichern. Dann ab- und wieder anmelden.'}</p></div>`;
    $('#bbBack').onclick = () => MT.show('home'); return;
  }
  if (!S.song) v.innerHTML = head('← Menü', C.ico + ' ' + C.name) + '<p class="meta">Lade …</p>', $('#bbBack').onclick = () => MT.show('home');
  await sc.load(C.room).catch(() => {});
  if (MT.view() !== C.v) return;
  const d = D(), songs = d.songs.slice().sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
  const song = S.song && songs.find(x => x.id === S.song);
  if (S.song && !song) S.song = null;
  if (!song) return renderList(v, songs, sc.R[C.room].state);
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
  v.innerHTML = `<button class="btn small ghost back" id="bbBack">← Menü</button><h1>${C.ico} ${C.name}</h1>
    <p class="lead">Die Stücke ${C.was}: Noten${C.inst ? ' für deine Stimme' : ''}, die Aufnahme zum Mitspielen (auch langsamer) und das Leadsheet mit Akkorden${inst ? ' – automatisch für <b>' + esc(INSTS[inst][0] + ' ' + INSTS[inst][1]) + '</b>' : ''}.</p>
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
  const opts = [[0, 'Klingend (C) – Klavier, Gitarre, Querflöte']].concat(C.inst ? [[2, 'B-Instrumente – Trompete, Klarinette, Tenorhorn'], [9, 'Es-Instrumente – Altsaxophon']] : []);
  const sel = opts.some(o => o[0] === sh) ? sh : 'x';
  return `<div class="panel"><h2>🎸 Leadsheet</h2>
    <div class="ak-tools"><select id="bbLsInst" aria-label="Stimmung">${opts.map(([n, t]) => `<option value="${n}"${sel === n ? ' selected' : ''}>${esc(t)}</option>`).join('')}${sel === 'x' ? '<option value="x" selected>eigene Tonart</option>' : ''}</select>
      <button class="btn small" id="bbLsDn" aria-label="Halbton tiefer">−½</button><button class="btn small" id="bbLsUp" aria-label="Halbton höher">+½</button>${k ? `<span class="meta">Tonart: <b>${esc(keyName)}</b></span>` : ''}</div>
    <p class="meta" style="margin:4px 0 8px">${!C.inst ? 'Mit −½ und +½ verschiebst du die Akkorde in eine andere Tonart.' : myInst() ? 'Die Akkorde stehen automatisch in der Stimmung deines Instruments – so, wie du sie greifst. „Klingend“ zeigt sie wie fürs Klavier.' : 'Wähle die Stimmung deines Instruments.'}</p>
    <div class="ak-view" style="--akf:18px">${A.render(s.ls, { de, shift: sh })}</div></div>`;
}
function renderSong(v, s) {
  const inst = myInst(), noten = (s.noten || []).slice();
  const mine = inst ? noten.filter(n => partInst(n.name) === inst) : [];
  const rest = noten.filter(n => !mine.includes(n));
  const partRow = (n, isMine) => `<div class="bb-part${isMine ? ' mine' : ''}"><div><b>${isMine ? '⭐ ' : ''}${esc(n.name || 'Noten')}</b>${isMine ? '<div class="meta">Deine Stimme</div>' : ''}</div><button class="btn small${isMine ? ' primary' : ''}" data-bbpart="${esc(n.id)}" type="button">${S.part === n.id ? 'Schließen' : 'Ansehen'}</button></div>${S.part === n.id ? `<div class="bb-pages" id="bbPages">${S.busy ? `<p class="meta">${esc(S.busy)}</p>` : (S.pages || []).map((u, i) => `<img src="${u}" alt="Seite ${i + 1}">`).join('')}</div>` : ''}`;
  let h = `<button class="btn small ghost back" id="bbBack">← ${ALLE}</button><h1>${esc(s.titel)}</h1>`;
  if (s.audio) h += `<div class="panel bb-player"><h2 style="margin:0">🎧 Aufnahme</h2><audio id="bbAudio" controls preload="none"></audio>
    <div class="row" style="align-items:center;gap:8px"><label class="meta" style="display:flex;gap:6px;align-items:center">Tempo <select id="bbRate">${[50, 60, 70, 75, 80, 85, 90, 100].map(n => `<option value="${n / 100}"${Math.abs(PL.rate - n / 100) < 0.001 ? ' selected' : ''}>${n} %</option>`).join('')}</select></label>
      <button class="btn small ghost" id="bbA" type="button">${PL.a != null ? 'A ' + fmt(PL.a) : 'A setzen'}</button><button class="btn small ghost" id="bbB" type="button">${PL.b != null ? 'B ' + fmt(PL.b) : 'B setzen'}</button>${PL.a != null ? '<button class="btn small ghost" id="bbAB" type="button">✕ Wiederholen aus</button>' : ''}</div>
    <p class="meta" style="margin:0">Langsamer üben: Tempo wählen – die Tonhöhe bleibt gleich. Mit A und B wiederholst du eine schwierige Stelle.</p><p class="meta" id="bbAudMsg" style="margin:0" hidden></p></div>`;
  if (noten.length) h += `<div class="panel"><h2>🎼 Noten</h2>${C.inst && !inst && MT.area() === 'blas' ? '<p class="meta" style="margin:0 0 8px">Tipp: Wähle unter „Instrument wechseln“ dein Instrument – dann steht deine Stimme oben.</p>' : ''}${mine.map(n => partRow(n, true)).join('')}${rest.length && mine.length ? '<p class="meta" style="margin:6px 0">Alle anderen Stimmen:</p>' : ''}${rest.map(n => partRow(n, false)).join('')}
    <p class="meta" style="margin:6px 0 0">${C.inst ? 'Die Noten sind schon für jedes Instrument geschrieben (Trompete, Klarinette und Tenorhorn in B, Altsaxophon in Es). ' : ''}Mit zwei Fingern kannst du vergrößern.</p></div>`;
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
    try { const blob = await SCH().getAudio(C.room, s.audio.id, s.audio.typ); if (PL.url) URL.revokeObjectURL(PL.url); PL.url = URL.createObjectURL(blob); PL.song = s.audio.id; a.src = PL.url; msg(''); return true; }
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
  renderSong(VW(), s);
  const b = audioEl(); if (!b) return;
  if (s.audio && PL.url && PL.song === s.audio.id) { b.addEventListener('loadedmetadata', () => { b.currentTime = t; if (playing) b.play().catch(() => {}); }, { once: true }); }
}
async function openPart(s, id) {
  if (S.part === id) { S.part = null; S.pages = null; freeUrls(); return renderSong(VW(), s); }
  const n = (s.noten || []).find(x => x.id === id); if (!n) return;
  S.part = id; S.pages = null; freeUrls(); S.busy = 'Noten werden geladen …'; renderKeep(s);
  try {
    const blob = await SCH().getAudio(C.room, n.id, n.typ);
    if (/pdf/.test(n.typ) || /\.pdf$/i.test(n.name)) {
      S.busy = 'Seiten werden vorbereitet …'; renderKeep(s);
      S.pages = await pdfPages(blob);
    } else S.pages = [objUrl(blob)];
    S.busy = '';
  } catch (e) { S.busy = e.message || 'Die Noten lassen sich gerade nicht öffnen.'; }
  if (S.part === id && MT.view() === C.v) { renderKeep(s); const el = $('#bbPages'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
}
let MU = null;
async function pdfPages(blob) {
  if (!MU) MU = await import(new URL('../lib/mupdf/mupdf.js', location.href).href);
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
  setup(); const v = VL(), sc = SCH(), K = window.KONTO;
  const top = '<button class="btn small ghost back" id="bltBack">← Lehrkräfte-Bereich</button><h1>' + C.ico + ' ' + C.name + '</h1>';
  const back = () => { stopAll(); MT.show('lkt'); };
  if (!teacherOk()) { v.innerHTML = top + '<p class="lead">Bitte zuerst den Lehrkräfte-Bereich öffnen.</p>'; $('#bltBack').onclick = back; return; }
  if (!sc || !sc.on()) { v.innerHTML = top + '<p class="lead">Dafür braucht die App einen Webspace (Einstellung „syncAdresse“ in einstellungen.js).</p>'; $('#bltBack').onclick = back; return; }
  const demo = K && K.demo && K.demo();
  if (!demo && !(K && K.adminKey && K.adminKey())) {
    v.innerHTML = top + `<div class="panel" style="border-color:#e9a514"><p class="lead" style="margin:0 0 10px">„${C.name}“ sehen nur angemeldete Schüler der Gruppe <b>${C.grp}</b>. Deshalb geht das Hochladen nur mit deinem <b>Lehrkräfte-Zugang</b>.${K && K.aktiv() ? '' : ' Falls es noch keine Zugänge gibt: Verwaltung → Benutzerverwaltung → Einrichten.'}</p></div>` + (K && K.aktiv() ? K.loginHTML('🔑 Als Lehrkraft anmelden', 'Mit deinem Lehrkräfte-Zugang.') : '<button class="btn primary" id="bltAdm" type="button">⚙️ Zur Benutzerverwaltung</button>');
    $('#bltBack').onclick = back;
    if (K && K.aktiv()) K.bindLogin(v, () => renderTeacher());
    const ad = $('#bltAdm'); if (ad) ad.onclick = () => { if (window.LK && window.LK.openUsers) window.LK.openUsers(); else MT.show('lkt'); };
    return;
  }
  if (!demo) { try { await A().ensure(); } catch (e) { v.innerHTML = top + `<p class="ferr">${esc(e.message)}</p>`; $('#bltBack').onclick = back; return; } }
  await sc.load(C.room, true).catch(() => {});
  if (MT.view() !== C.v + 'lk') return;
  if (T.ls) return renderLsEditor(v);
  const d = D(), songs = d.songs.slice().sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
  let h = top + `<p class="lead">Lade je Song die Noten (PDF oder Fotos, eine Datei je Stimme), eine Aufnahme und ein Leadsheet hoch. Angemeldete Schüler der Gruppe <b>${C.grp}</b> sehen alles automatisch im Bereich <b>${C.zone} → ${C.name}</b> – ohne Klassen-Code. Die Gruppe vergibst du in der Benutzerverwaltung (auch nachträglich mit „✏️ Klassen &amp; Gruppen“).</p>`;
  h += `<div class="panel" style="border-color:${C.col}"><h2>➕ Neuer Song</h2><form class="row" id="bltNew" style="align-items:center"><input type="text" id="bltNewT" maxlength="60" placeholder="Titel, z. B. ${C.ph}" style="flex:1;min-width:200px;max-width:340px"><button class="btn primary" type="submit" style="background:${C.col};border-color:${C.col}">Anlegen</button></form>
    <p class="meta" style="margin:6px 0 0">Oder gleich Dateien wählen – der Titel kommt dann aus dem Dateinamen:</p><div class="row" style="margin-top:6px"><label class="btn small" for="bltQuick" tabindex="0">📂 Noten, Audio oder Leadsheet wählen</label><input type="file" id="bltQuick" multiple accept=".pdf,application/pdf,image/*,audio/*,.mp3,.m4a,.wav,.aac" hidden></div></div>`;
  if (T.busy) h += `<div class="panel"><b id="bltBusy">${esc(T.busy)}</b></div>`;
  if (T.err) h += `<p class="ferr">${esc(T.err)}</p>`;
  h += songs.map(s => songPanel(s)).join('') || '<p class="lead">Noch kein Song.</p>';
  h += '<details class="help" style="margin-top:8px"><summary>Urheberrecht – was darf ich?</summary><p class="meta">Gekaufte Noten und Aufnahmen dürfen für den eigenen Unterricht nur der eigenen Gruppe zugänglich gemacht werden (§ 60a UrhG, Noten nur in engen Grenzen). Hier sehen sie nur angemeldete Schüler der Gruppe ' + C.grp + '. Unproblematisch sind eigene Arrangements, eigene Aufnahmen und freie Noten. Keine Rechtsberatung.</p></details>';
  v.innerHTML = h;
  bindTeacher(v, songs);
}
function songPanel(s) {
  const open = T.open === s.id, noten = s.noten || [];
  const f = T.files && T.files.sid === s.id ? T.files : null;
  return `<div class="panel" style="border-color:${open ? C.col : 'var(--line)'}"><div class="row" style="justify-content:space-between;align-items:center"><div><b style="font-size:18px">${C.ico} ${esc(s.titel)}</b><div class="bb-chips">${chipsOf(s).map(c => `<span class="bb-chip">${esc(c)}</span>`).join('') || '<span class="meta">noch leer</span>'}</div></div><button class="btn small${open ? '' : ' primary'}" data-bltopen="${esc(s.id)}" type="button">${open ? 'Zuklappen' : 'Bearbeiten'}</button></div>
  ${!open ? '' : `
    <h3 style="margin:14px 0 6px">🎼 Noten (eine Datei je Stimme)</h3>
    ${noten.map(n => `<div class="bb-part"><span>${esc(n.name)} <small class="meta">${n.mb} MB${C.inst && partInst(n.name) ? ' · ' + esc(INSTS[partInst(n.name)][0]) : ''}</small></span><button class="btn small ghost" data-bltdeln="${esc(s.id)}|${esc(n.id)}" type="button">🗑️ Löschen</button></div>`).join('') || '<p class="meta" style="margin:0 0 6px">Noch keine Noten.</p>'}
    ${f ? `<div class="bb-up"><p class="meta" style="margin:0">${C.inst ? 'Name der Stimme prüfen – heißt sie wie das Instrument (z. B. „Trompete 1“, „Altsax 2“, „Klarinette“), sehen die Schüler sie als „Deine Stimme“.' : 'Name prüfen – so sehen ihn die Schüler (z. B. „Klavier“, „Rechte Hand“, „Schlagzeug“).'}</p>${f.list.map((x, i) => `<label class="row" style="align-items:center;gap:6px"><span class="meta" style="min-width:0;flex:1 1 120px;overflow:hidden;text-overflow:ellipsis">${esc(x.file.name)}</span><input type="text" data-bltfn="${i}" maxlength="60" value="${esc(x.name)}" style="flex:2 1 180px"></label>`).join('')}<div class="row"><button class="btn primary" id="bltFUp" type="button" style="background:${C.col};border-color:${C.col}">⬆️ Hochladen</button><button class="btn ghost" id="bltFX" type="button">Abbrechen</button></div></div>`
      : `<div class="row"><label class="btn small" for="bltN_${esc(s.id)}" tabindex="0">+ Noten hinzufügen (PDF oder Foto)</label><input type="file" id="bltN_${esc(s.id)}" data-bltnoten="${esc(s.id)}" multiple accept=".pdf,application/pdf,image/*" hidden></div>`}
    <h3 style="margin:14px 0 6px">🎧 Aufnahme</h3>
    ${s.audio ? `<div class="bb-part"><span>${esc(s.audio.name || 'Aufnahme')} <small class="meta">${s.audio.mb} MB</small></span><button class="btn small ghost" data-bltdela="${esc(s.id)}" type="button">🗑️ Löschen</button></div>` : ''}
    <div class="row"><label class="btn small" for="bltA_${esc(s.id)}" tabindex="0">${s.audio ? '🔁 Andere Aufnahme hochladen' : '+ Aufnahme hinzufügen (MP3, M4A, WAV)'}</label><input type="file" id="bltA_${esc(s.id)}" data-bltaudio="${esc(s.id)}" accept="audio/*,.mp3,.m4a,.wav,.aac" hidden></div>
    <h3 style="margin:14px 0 6px">🎸 Leadsheet mit Akkorden</h3>
    ${s.ls ? `<div class="bb-part"><span>Leadsheet <small class="meta">${s.ls.split('\n').length} Zeilen</small></span><div class="row"><button class="btn small ghost" data-bltls="${esc(s.id)}" type="button">✏️ Bearbeiten</button><button class="btn small ghost" data-bltdell="${esc(s.id)}" type="button">🗑️ Löschen</button></div></div>` : `<div class="row"><button class="btn small" data-bltls="${esc(s.id)}" type="button">+ Leadsheet hinzufügen</button></div>`}
    ${C.inst ? '<p class="meta" style="margin:6px 0 0">Die Schüler sehen die Akkorde automatisch in der Stimmung ihres Instruments (B, Es oder C).</p>' : ''}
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
    run('Lege an …', async () => { await A().setLs(t, ''); const s = D().songs.find(x => norm(x.titel) === norm(t)); if (s) T.open = s.id; }); };
  $('#bltQuick').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; quickAdd(fs); };
  $$('[data-bltopen]').forEach(b => b.onclick = () => { T.open = T.open === b.dataset.bltopen ? null : b.dataset.bltopen; T.files = null; rr(); });
  $$('[data-bltnoten]').forEach(inp => inp.onchange = e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; const s = songs.find(x => x.id === inp.dataset.bltnoten); if (!s) return;
    T.files = { sid: s.id, list: fs.map(f => ({ file: f, name: partName(f, s.titel) })) }; rr(); });
  $$('[data-bltfn]').forEach(inp => inp.oninput = () => { if (T.files) T.files.list[+inp.dataset.bltfn].name = inp.value; });
  const fx = $('#bltFX'); if (fx) fx.onclick = () => { T.files = null; rr(); };
  const fu = $('#bltFUp'); if (fu) fu.onclick = () => { const F = T.files, s = songs.find(x => x.id === F.sid); if (!s) return; T.files = null;
    run('Lade Noten hoch …', async () => { for (let i = 0; i < F.list.length; i++) { const x = F.list[i]; await A().addFile(s.titel, x.file, 'noten', (x.name || '').trim() || fileTitle(x.file.name), p => say(`Lade Noten hoch … ${i + 1} von ${F.list.length} · ${p} %`)); } MT.toast('Noten sind jetzt bei den Schülern.'); }); };
  $$('[data-bltaudio]').forEach(inp => inp.onchange = e => { const f = e.target.files[0]; e.target.value = ''; const s = songs.find(x => x.id === inp.dataset.bltaudio); if (!f || !s) return;
    run('Lade Aufnahme hoch …', async () => { await A().addFile(s.titel, f, 'audio', f.name, p => say(`Lade Aufnahme hoch … ${p} %`)); MT.toast('Die Aufnahme ist jetzt bei den Schülern.'); }); });
  $$('[data-bltdeln]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } const [sid, fid] = b.dataset.bltdeln.split('|'); run('Lösche …', () => A().remove(sid, 'noten', fid)); });
  $$('[data-bltdela]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } run('Lösche …', () => A().remove(b.dataset.bltdela, 'audio')); });
  $$('[data-bltdell]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } run('Lösche …', () => A().remove(b.dataset.bltdell, 'ls')); });
  $$('[data-bltdel]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Ganzen Song wirklich löschen?'; return; } T.open = null; run('Lösche …', () => A().remove(b.dataset.bltdel)); });
  $$('[data-bltren]').forEach(b => b.onclick = () => { const s = songs.find(x => x.id === b.dataset.bltren); if (!s) return; const row = b.parentNode;
    row.innerHTML = `<form class="row" style="align-items:center;gap:6px" id="bltRenF"><input type="text" id="bltRenT" maxlength="60" value="${esc(s.titel)}" style="min-width:200px"><button class="btn small primary" type="submit">Speichern</button><button class="btn small ghost" type="button" id="bltRenX">Abbrechen</button></form>`;
    $('#bltRenX').onclick = rr; $('#bltRenF').onsubmit = e => { e.preventDefault(); const t = $('#bltRenT').value.trim(); if (!t) return; run('Speichere …', () => A().rename(s.id, t)); }; });
  $$('[data-bltls]').forEach(b => b.onclick = () => { const s = songs.find(x => x.id === b.dataset.bltls); if (!s) return; T.ls = { sid: s.id, titel: s.titel, text: s.ls || '', busy: '', shift: 0 }; rr(); window.scrollTo(0, 0); });
  $$('[data-bltpre]').forEach(b => b.onclick = () => { S.song = b.dataset.bltpre; S.part = null; S.pages = null; S.lsShift = null; MT.show(C.v); });
}
// Mehrere Dateien auf einmal: Titel aus dem Dateinamen (gleicher Anfang = gleicher Song), Art aus dem Dateityp
async function quickAdd(fs) {
  const sc = SCH(), songs = D().songs;
  const titleOf = f => { const n = fileTitle(f.name); const s = songs.find(x => norm(n).startsWith(norm(x.titel))); return s ? s.titel : n.split(/\s+[-–]\s+/)[0].trim() || n; };
  T.err = ''; T.busy = 'Lade hoch …'; renderTeacher();
  try {
    for (let i = 0; i < fs.length; i++) {
      const f = fs[i], titel = titleOf(f), isAud = /^audio\//.test(f.type) || /\.(mp3|m4a|wav|aac)$/i.test(f.name);
      const onp = p => { T.busy = `Lade hoch … ${i + 1} von ${fs.length} · ${p} %`; const b = $('#bltBusy'); if (b) b.textContent = T.busy; };
      await A().addFile(titel, f, isAud ? 'audio' : 'noten', isAud ? f.name : partName(f, titel), onp);
      const s = D().songs.find(x => norm(x.titel) === norm(titel)); if (s) T.open = s.id;
    }
    MT.toast(fs.length === 1 ? 'Hochgeladen – die Schüler sehen es jetzt.' : fs.length + ' Dateien hochgeladen.');
  } catch (e) { T.err = e.message || String(e); }
  T.busy = ''; renderTeacher();
}
function renderLsEditor(v) {
  const E = T.ls, A = window.AKKORDE;
  v.innerHTML = `<button class="btn small ghost back" id="bleBack">← Zurück</button><h1>🎸 Leadsheet: ${esc(E.titel)}</h1>
    <div class="panel"><div class="row"><label class="btn primary" for="bleFile" tabindex="0" style="background:${C.col};border-color:${C.col}">📷 Foto, Bildschirmfotos oder PDF wählen</label><input type="file" id="bleFile" accept="image/*,.pdf,application/pdf,.txt,.cho,.chopro" multiple hidden></div>
      ${E.busy ? `<p class="lead"><b id="bleBusy">${esc(E.busy)}</b></p>` : ''}<p class="meta" style="margin:6px 0 0">Die App erkennt Text und Akkorde. Oder Text mit Akkorden unten einfügen (z. B. von einer Akkord-Seite kopiert) – Akkorde über dem Text werden automatisch übernommen. Schreib die Akkorde <b>klingend</b> (wie fürs Klavier); die App rechnet sie für jedes Instrument um.</p><p class="ferr" id="bleErr" hidden></p></div>
    <div class="form"><label>Text mit Akkorden <span class="meta">– Akkorde in eckigen Klammern vor der Silbe, z. B. <code>[Am]Hallo [G]Welt</code>. Nur Akkorde (ohne Text) geht auch: <code>[C] [Am] [F] [G]</code>.</span>
      <textarea id="bleTxt" spellcheck="false" style="min-height:220px" placeholder="[A-Teil]&#10;[C6] [Am7] [Dm7] [G7]">${esc(E.text)}</textarea></label>
      <div class="row"><button class="btn small ghost" id="bleConv" type="button">Akkorde über dem Text umwandeln</button></div>
      <h2 style="margin:12px 0 4px">Vorschau</h2>
      <div class="ak-tools"><select id="bleInst">${[[0, 'Klingend (C)']].concat(C.inst ? [[2, 'Trompete / Klarinette / Tenorhorn (B)'], [9, 'Altsaxophon (Es)']] : []).map(([n, t]) => `<option value="${n}"${E.shift === n ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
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
    try { await A().setLs(E.titel, t); MT.toast('Gespeichert – die Schüler sehen das Leadsheet jetzt.'); back(); }
    catch (x) { er.textContent = x.message; er.hidden = false; b.disabled = false; b.textContent = 'Speichern'; }
  };
}

/* ---------- Startseite ---------- */
async function homeInfo() {
  const el = $(C.home); if (!el) return;
  const sc = SCH();
  if (!allowed()) { el.textContent = '🔑 Mit Anmeldung'; return; }
  if (!sc || !A().open()) { el.textContent = 'Noch kein Song'; return; }
  await sc.load(C.room).catch(() => {});
  const n = D().songs.length; el.textContent = n ? n + (n === 1 ? ' Song' : ' Songs') : 'Noch kein Song';
}

window[C.glob] = {
  show(v) {
    if (v !== C.v) { stopAll(); }
    if (v === C.v) render();
    if (v === C.v + 'lk') renderTeacher();
    if (v === 'home') homeInfo();
  },
  songs: () => (SCH() && A().open() ? D().songs : []),
  partInst
};
window.addEventListener('mt-hush', () => stopAll());
document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll(); });
setup();
if (MT.view && MT.view() === 'home') homeInfo();
}
SONG_MODS.forEach(songMod);
})();
