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
  const press = (id, k) => { const prev = held.get(id); if (prev === k) return; if (prev) release(id); if (!k) return; held.set(id, k); k.classList.add('on'); o.onDown && o.onDown(+k.dataset.m); };
  function release(id) { const k = held.get(id); if (!k) return; held.delete(id); if (![...held.values()].includes(k)) k.classList.remove('on'); o.onUp && o.onUp(+k.dataset.m); }
  kb.addEventListener('pointerdown', e => { e.preventDefault(); try { kb.releasePointerCapture(e.pointerId); } catch (er) {} press(e.pointerId, keyAt(e.clientX, e.clientY)); });
  kb.addEventListener('pointermove', e => { if (held.has(e.pointerId)) press(e.pointerId, keyAt(e.clientX, e.clientY)); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => kb.addEventListener(t, e => release(e.pointerId)));
  kb.addEventListener('contextmenu', e => e.preventDefault());
  const center = m => { const k = kb.querySelector(`[data-m="${m}"]`), w = el.querySelector('.kl-wrap'); if (k && w) w.scrollLeft = k.offsetLeft - w.clientWidth / 2 + o.keyW / 2; };
  requestAnimationFrame(() => center(o.center || 60));
  return { center, el };
}

/* ---------- Mein Klavier ---------- */
const REC = { on: false, t0: 0, ev: [], open: new Map() };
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
    <div id="klKeys"></div>`;
  $('#klBack').onclick = () => { stopAll(); MT.show('home'); };
  const kb = create($('#klKeys'), { from: 36, to: 96, keyW: innerWidth < 600 ? 40 : 48, height: innerWidth < 600 ? 190 : 230, center: 66,
    onDown: m => { MT.piano(m, MT.now() + 0.01, 1.4); if (REC.on) { const t = performance.now() - REC.t0; REC.ev.push({ m, t, d: 0.4 }); REC.open.set(m, REC.ev.length - 1); } },
    onUp: m => { if (REC.on && REC.open.has(m)) { const e = REC.ev[REC.open.get(m)]; e.d = Math.max(0.12, (performance.now() - REC.t0 - e.t) / 1000); REC.open.delete(m); } } });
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
  REC.ev.forEach(e => { MT.piano(e.m, t0 + (e.t - first) / 1000, e.d); const k = () => document.querySelector(`#klKeys [data-m="${e.m}"]`);
    playT.push(setTimeout(() => { const x = k(); if (x) x.classList.add('on'); }, 100 + e.t - first));
    playT.push(setTimeout(() => { const x = k(); if (x) x.classList.remove('on'); }, 100 + e.t - first + e.d * 1000)); });
  const end = Math.max(...REC.ev.map(e => e.t - first + e.d * 1000)) + 300;
  playT.push(setTimeout(() => { playing = false; upd(); }, end));
}
function stopPlay() { playT.forEach(clearTimeout); playT = []; if (playing) { playing = false; MT.hush && MT.hush(); } document.querySelectorAll('#klKeys .on').forEach(x => x.classList.remove('on')); }
function stopAll() { stopPlay(); if (REC.on) { REC.on = false; keep(REC.ev); } }

window.Klavier = { create, noteName };
window.KLAV = { show(v) { if (v === 'klav') renderKlav(); else stopAll(); } };
})();
