/* Musiktrainer: Klaviatur (Mein Klavier + Eingabe in „Melodie komponieren“) */
(() => {
const $ = s => document.querySelector(s);
const NAMES = ['c', 'cis', 'd', 'dis', 'e', 'f', 'fis', 'g', 'gis', 'a', 'ais', 'h'];
const BLACK = [1, 3, 6, 8, 10];
const isBlack = m => BLACK.includes(((m % 12) + 12) % 12);
function noteName(m) {
  const n = NAMES[((m % 12) + 12) % 12], o = Math.floor(m / 12) - 1;
  if (o >= 4) return n + "'".repeat(o - 3);
  if (o === 3) return n;
  return n[0].toUpperCase() + n.slice(1) + ','.repeat(Math.max(0, 2 - o));
}
/* Flügelklang: Salamander Grand Piano (Alexander Holm, CC BY 3.0), Aufnahmen alle kleinen Terzen, wird erst bei Bedarf geladen */
const SAMP = (() => { const a = [33]; for (let o = 2; o <= 6; o++) [0, 3, 6, 9].forEach(x => a.push(12 * (o + 1) + x)); a.push(96); return a; })();
const SNAME = m => ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'][m % 12] + (Math.floor(m / 12) - 1);
const GR = { buf: {}, state: 'idle', wait: null };
function grandLoad() {
  if (GR.state !== 'idle') return GR.wait;
  GR.state = 'loading';
  GR.wait = Promise.all(SAMP.map(m => fetch('lib/fluegel/' + SNAME(m) + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(ab => new Promise((ok, no) => { const c = MT.ctx(); const p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); })).then(b => { GR.buf[m] = b; })))
    .then(() => { GR.state = 'ready'; }, () => { GR.state = 'idle'; });
  return GR.wait;
}
/* Ton spielen: vel 0..1 = Anschlag (leise/dunkel … laut/hell). Gibt eine Stimme zurück; stop() = Taste loslassen (Dämpfer) */
function grand(m, vel, when, dur) {
  const c = MT.ctx(), t = Math.max(c.currentTime, when || 0);
  if (GR.state !== 'ready') { MT.piano(m, t, dur || 1.2); return { stop() {} }; }
  let s = SAMP[0]; SAMP.forEach(x => { if (Math.abs(x - m) < Math.abs(s - m)) s = x; });
  const v = Math.max(0.05, Math.min(1, vel == null ? 0.7 : vel));
  const src = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain();
  src.buffer = GR.buf[s]; src.playbackRate.value = Math.pow(2, (m - s) / 12);
  lp.type = 'lowpass'; lp.frequency.value = 900 + 15000 * v * v; lp.Q.value = 0.3;
  const peak = 0.12 + 0.95 * Math.pow(v, 1.6);
  g.gain.setValueAtTime(peak, t);
  src.connect(lp); lp.connect(g); g.connect(MT.out());
  src.start(t);
  const stop = at => { const e = Math.max(c.currentTime, at || c.currentTime); try { g.gain.cancelScheduledValues(e); g.gain.setValueAtTime(g.gain.value || peak, e); g.gain.setTargetAtTime(0, e, 0.09); src.stop(e + 0.8); } catch (er) {} };
  if (dur) stop(t + dur);
  return { stop: () => stop() };
}
let cssDone = false;
function css() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement('style');
  st.textContent = `.kl-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:14px;background:#1d1f27;padding:8px 8px 10px;touch-action:pan-x}
.kl{position:relative;height:var(--klh,200px);user-select:none;-webkit-user-select:none;touch-action:none;margin:0 auto}
.kl-w,.kl-b{position:absolute;top:0;border-radius:0 0 8px 8px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.kl-w{background:linear-gradient(#fff,#f3f1ea);border:1px solid #c9c5b8;height:100%;box-sizing:border-box;display:flex;align-items:flex-end;justify-content:center;padding-bottom:8px;font:600 13px system-ui;color:#8a8577}
.kl-w.c{color:#d64545;font-weight:800}
.kl-b{background:linear-gradient(#3a3d48,#15161b);height:62%;z-index:2;border:1px solid #000}
.kl-w.on{background:linear-gradient(#ffe2a8,#ffcf70)}.kl-b.on{background:linear-gradient(#a06a10,#6b4508)}
.kl-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}
.kl-oct{display:flex;align-items:center;gap:6px;font-weight:700}`;
  document.head.appendChild(st);
}
/* Klaviatur zeichnen: from/to = MIDI, onDown(m) beim Antippen (mehrere Finger gleichzeitig, Wischen spielt weiter) */
function create(el, opt) {
  css();
  const o = Object.assign({ from: 48, to: 84, keyW: 46, height: 200, labels: true }, opt || {});
  const whites = []; for (let m = o.from; m <= o.to; m++) if (!isBlack(m)) whites.push(m);
  const W = whites.length * o.keyW;
  let h = `<div class="kl-wrap"><div class="kl" style="width:${W}px;--klh:${o.height}px">`;
  whites.forEach((m, i) => { h += `<div class="kl-w${m % 12 === 0 ? ' c' : ''}" data-m="${m}" style="left:${i * o.keyW}px;width:${o.keyW}px">${o.labels ? noteName(m) : ''}</div>`; });
  for (let m = o.from; m <= o.to; m++) if (isBlack(m)) { const i = whites.indexOf(m - 1); if (i >= 0) h += `<div class="kl-b" data-m="${m}" style="left:${(i + 1) * o.keyW - o.keyW * 0.32}px;width:${o.keyW * 0.64}px"></div>`; }
  h += '</div></div>';
  el.innerHTML = h;
  const kb = el.querySelector('.kl'), held = new Map();
  kb.addEventListener('touchend', () => { if (window.MT && MT.wake) MT.wake(); }, { passive: true }); // iOS: Ton freischalten
  const keyAt = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest && e.closest('[data-m]') && kb.contains(e) ? e.closest('[data-m]') : null; };
  const velOf = (e, k) => { if (e.pointerType === 'pen' && e.pressure > 0) return Math.min(1, 0.15 + e.pressure * 1.1);
    const r = k.getBoundingClientRect(); return Math.max(0.15, Math.min(1, 0.2 + 0.85 * (e.clientY - r.top) / r.height)); };
  const press = (id, k, e) => { const prev = held.get(id); if (prev === k) return; if (prev) release(id); if (!k) return; held.set(id, k); k.classList.add('on'); o.onDown && o.onDown(+k.dataset.m, e ? velOf(e, k) : 0.7); };
  function release(id) { const k = held.get(id); if (!k) return; held.delete(id); if (![...held.values()].includes(k)) k.classList.remove('on'); o.onUp && o.onUp(+k.dataset.m); }
  kb.addEventListener('pointerdown', e => { e.preventDefault(); try { kb.releasePointerCapture(e.pointerId); } catch (er) {} press(e.pointerId, keyAt(e.clientX, e.clientY), e); });
  kb.addEventListener('pointermove', e => { if (held.has(e.pointerId)) press(e.pointerId, keyAt(e.clientX, e.clientY), e); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => kb.addEventListener(t, e => release(e.pointerId)));
  kb.addEventListener('contextmenu', e => e.preventDefault());
  const center = m => { const k = kb.querySelector(`[data-m="${m}"]`), w = el.querySelector('.kl-wrap'); if (k && w) w.scrollLeft = k.offsetLeft - w.clientWidth / 2 + o.keyW / 2; };
  requestAnimationFrame(() => center(o.center || 60));
  // Von außen spielen (MIDI-Keyboard): Taste leuchtet, onDown/onUp wie beim Antippen
  const extKey = m => kb.querySelector(`[data-m="${m}"]`);
  const down = (m, vel) => { const k = extKey(m), id = 'midi' + m; if (k) { release(id); held.set(id, k); k.classList.add('on'); } o.onDown && o.onDown(m, vel == null ? 0.7 : vel); };
  const up = m => { const id = 'midi' + m; if (held.has(id)) release(id); else o.onUp && o.onUp(m); };
  return { center, el, down, up };
}

/* ---------- Mein Klavier ---------- */
const REC = { on: false, t0: 0, ev: [], open: new Map() }, VOX = new Map();
let playT = [], playing = false;
const store = () => { try { return JSON.parse(localStorage.getItem('mtKlavier') || 'null'); } catch (e) { return null; } };
function keep(ev) { if (window.MT && MT.school && MT.school()) return; try { localStorage.setItem('mtKlavier', JSON.stringify(ev)); } catch (e) {} }
function renderKlav() {
  const v = $('#v-klav'); if (!v) return;
  if (MT.wake) MT.wake();
  if (!REC.ev.length) { const s = store(); if (Array.isArray(s)) REC.ev = s; }
  v.innerHTML = `<button class="btn small ghost back" id="klBack">← Menü</button><h1>Mein Klavier</h1>
    <p class="lead">Spiel mit den Fingern auf der Klaviatur – auch mit mehreren Fingern gleichzeitig. Wischen über die Tasten spielt weiter. Zum Verschieben der Klaviatur unten am Rand wischen oder die Pfeile nutzen.</p>
    <div class="kl-bar"><button class="btn primary" id="klRec" type="button">● Aufnehmen</button><button class="btn" id="klPlay" type="button">▶ Anhören</button><button class="btn ghost" id="klClear" type="button">Löschen</button>
      <span class="kl-oct"><button class="btn small ghost" id="klL" type="button" aria-label="tiefer">◀</button><span>Lage</span><button class="btn small ghost" id="klR" type="button" aria-label="höher">▶</button></span></div>
    <p id="klMsg" class="msg" aria-live="polite" style="margin:0 0 8px"></p>
    <div id="klKeys"></div><div id="klMidi"></div>
    <p style="font-size:14px;color:var(--mut);margin:10px 0 0;line-height:1.45">Der Ton klingt, solange du die Taste hältst. <b>Lauter oder leiser:</b> Tippst du weiter unten auf die Taste, klingt sie lauter und heller, weiter oben leiser und weicher. Mit dem <b>Apple Pencil</b>: je fester, desto lauter.<br><span id="klGr"></span><br><small>Flügelklang: Salamander Grand Piano von Alexander Holm, Lizenz CC BY 3.0.</small></p>`;
  $('#klBack').onclick = () => { stopAll(); MT.show('home'); };
  const kb = create($('#klKeys'), { from: 36, to: 96, keyW: innerWidth < 600 ? 40 : 48, height: innerWidth < 600 ? 190 : 230, center: 66,
    onDown: (m, vel) => { const old = VOX.get(m); if (old) old.stop(); VOX.set(m, grand(m, vel)); if (REC.on) { const t = performance.now() - REC.t0; REC.ev.push({ m, t, d: 0.4, v: vel }); REC.open.set(m, REC.ev.length - 1); } },
    onUp: m => { const vx = VOX.get(m); if (vx) { vx.stop(); VOX.delete(m); } if (REC.on && REC.open.has(m)) { const e = REC.ev[REC.open.get(m)]; e.d = Math.max(0.12, (performance.now() - REC.t0 - e.t) / 1000); REC.open.delete(m); } } });
  if (window.MIDI) { MIDI.use(v, { down: kb.down, up: kb.up }); MIDI.hint($('#klMidi')); }
  const gr = $('#klGr'); if (GR.state !== 'ready') { gr.textContent = 'Flügelklang wird geladen …'; grandLoad().then(() => { if (gr.isConnected) gr.textContent = GR.state === 'ready' ? 'Flügelklang ist bereit.' : 'Flügelklang konnte nicht geladen werden – es klingt das einfache Klavier.'; }); }
  let mid = 66; $('#klL').onclick = () => { mid = Math.max(42, mid - 12); kb.center(mid); }; $('#klR').onclick = () => { mid = Math.min(90, mid + 12); kb.center(mid); };
  const msg = t => { $('#klMsg').textContent = t; };
  const upd = () => { $('#klRec').textContent = REC.on ? '■ Aufnahme stoppen' : '● Aufnehmen'; $('#klPlay').disabled = !REC.ev.length || REC.on; $('#klPlay').textContent = playing ? '■ Stopp' : '▶ Anhören'; $('#klClear').disabled = !REC.ev.length || REC.on; };
  $('#klRec').onclick = () => {
    stopPlay();
    if (!REC.on) { REC.on = true; REC.ev = []; REC.open.clear(); REC.t0 = performance.now(); msg('Aufnahme läuft – spiel los!'); }
    else { REC.on = false; REC.open.clear(); keep(REC.ev); msg(REC.ev.length ? `${REC.ev.length} ${REC.ev.length === 1 ? 'Ton' : 'Töne'} aufgenommen. Mit ▶ Anhören abspielen.` : 'Nichts aufgenommen.'); }
    upd();
  };
  $('#klPlay').onclick = () => { if (playing) { stopPlay(); upd(); return; } play(upd); };
  $('#klClear').onclick = () => { REC.ev = []; keep([]); msg('Aufnahme gelöscht.'); upd(); };
  if (REC.ev.length) msg(`Deine letzte Aufnahme: ${REC.ev.length} ${REC.ev.length === 1 ? 'Ton' : 'Töne'}.`);
  upd();
}
function play(upd) {
  if (!REC.ev.length) return; playing = true; upd();
  const t0 = MT.now() + 0.1, first = REC.ev[0].t;
  REC.ev.forEach(e => { grand(e.m, e.v, t0 + (e.t - first) / 1000, e.d); const k = () => document.querySelector(`#klKeys [data-m="${e.m}"]`);
    playT.push(setTimeout(() => { const x = k(); if (x) x.classList.add('on'); }, 100 + e.t - first));
    playT.push(setTimeout(() => { const x = k(); if (x) x.classList.remove('on'); }, 100 + e.t - first + e.d * 1000)); });
  const end = Math.max(...REC.ev.map(e => e.t - first + e.d * 1000)) + 300;
  playT.push(setTimeout(() => { playing = false; upd(); }, end));
}
function stopPlay() { playT.forEach(clearTimeout); playT = []; if (playing) { playing = false; MT.hush && MT.hush(); } document.querySelectorAll('#klKeys .on').forEach(x => x.classList.remove('on')); }
function stopAll() { stopPlay(); if (REC.on) { REC.on = false; keep(REC.ev); } }

window.Klavier = { create, noteName, grand, grandLoad };
window.KLAV = { show(v) { if (v === 'klav') renderKlav(); else stopAll(); } };
})();
