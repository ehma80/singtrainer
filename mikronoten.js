/* Musiktrainer: Noten per Instrument eingeben (Mikrofon, ohne MIDI und ohne Zusatz-App).
   Man spielt Ton für Ton auf einem echten Klavier/Keyboard (oder Instrument, oder singt) – jeder erkannte Ton
   wird mit dem gewählten Notenwert an der Einfügemarke eingetragen. Genutzt in „Melodie komponieren“ und beim Noten-Schreiben.
   Einbinden: MicNoten.attach(element, m => editor.addMidi(m)) – fügt Knopf + Anzeige in element ein. */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT;
const NAMES = ['c', 'cis', 'd', 'dis', 'e', 'f', 'fis', 'g', 'gis', 'a', 'b', 'h'];
const nm = m => { const n = NAMES[((m % 12) + 12) % 12], o = Math.floor(m / 12) - 1; if (o >= 4) return n + "'".repeat(o - 3); if (o === 3) return n; return n[0].toUpperCase() + n.slice(1) + ','.repeat(Math.max(0, 2 - o)); };
let active = null; // { btn, info, add, ... }

function stop() {
  if (!active) return; const a = active; active = null;
  try { MT.mic.stop(); } catch (e) {}
  if (a.btn.isConnected) { a.btn.textContent = '🎤 Per Instrument eingeben'; a.btn.classList.remove('primary'); a.info.textContent = a.idle; a.lv.style.width = '0'; }
}
function frame(now) {
  const a = active; if (!a) return;
  if (!a.btn.isConnected) { stop(); return; }
  if (now - a.tick < 25) return; a.tick = now;
  const m = MT.mic.pitch(), lvl = MT.mic.level(), gate = MT.mic.gate();
  a.lv.style.width = Math.min(100, Math.sqrt(lvl) * 320) + '%';
  if (lvl < a.min) a.min = lvl;
  if (lvl > Math.max(a.min * 2.2, gate * 1.5) && lvl - a.min > 0.003) { a.armed = true; a.min = lvl; } // neuer Anschlag
  if (m == null) { if (!a.silent) a.silent = now; if (now - a.silent > 160) { a.fired = null; a.cand = null; } return; }
  a.silent = 0; const r = Math.round(m);
  if (Math.abs(m - r) > 0.42) return;
  if (r !== a.cand) { a.cand = r; a.since = now; return; }
  if (now - a.since >= 80 && (a.armed || r !== a.fired) && now > a.quiet) {
    a.fired = r; a.armed = false; a.min = lvl;
    try { a.add(r); } catch (e) { console.warn(e); }
    a.n++; a.info.innerHTML = `✓ <b>${nm(r)}</b> eingetragen (${a.n}). Nächsten Ton spielen …`;
  }
}
function start(a) {
  if (active) stop();
  MT.hush && MT.hush();
  MT.mic.ready(ok => {
    if (!ok) { a.info.textContent = 'Ohne Mikrofon geht das leider nicht.'; return; }
    MT.mic.start().then(ok2 => {
      if (!ok2) { a.info.textContent = 'Kein Zugriff aufs Mikrofon – bitte erlauben.'; return; }
      Object.assign(a, { cand: null, since: 0, fired: null, armed: true, min: 1, silent: 0, tick: 0, n: 0, quiet: performance.now() + 300 });
      active = a; a.btn.textContent = '■ Zuhören beenden'; a.btn.classList.add('primary');
      a.info.textContent = 'Ich höre zu – spiel den ersten Ton. Zwischen zwei Tönen kurz absetzen.';
      MT.mic.loop(frame);
    });
  }, MT.area && MT.area() === 'klav' ? 'klav' : undefined);
}
function attach(el, add) {
  if (!el || !MT.mic) return null;
  const row = document.createElement('div');
  row.className = 'mn-row';
  row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:8px 0';
  const idle = 'Spiel Ton für Ton auf deinem Klavier, Keyboard oder Instrument (oder sing) – das Mikrofon trägt jeden Ton mit dem gewählten Notenwert ein.';
  row.innerHTML = `<button type="button" class="btn">🎤 Per Instrument eingeben</button><span style="display:inline-block;width:70px;height:8px;border-radius:8px;background:var(--line);overflow:hidden"><i style="display:block;height:100%;width:0;background:#3a9d63"></i></span><span style="font-size:14px;color:var(--mut);flex:1;min-width:200px;line-height:1.4"></span>`;
  el.appendChild(row);
  const a = { btn: row.querySelector('button'), lv: row.querySelector('i'), info: row.querySelector('span:last-child'), add, idle };
  a.info.textContent = idle;
  a.btn.onclick = () => { if (active === a) stop(); else start(a); };
  return { stop };
}
window.addEventListener('mt-hush', () => { if (active) stop(); }); // Abspielen oder Ansicht wechseln: Zuhören beenden (sonst würde die eigene Wiedergabe eingetragen)
window.MicNoten = { attach, stop };
})();
