/* MIDI-Keyboard (USB) für alle Module mit Noteneingabe.
   Nutzt Web MIDI im Browser: geht in Chrome, Edge, Opera und Firefox (Windows, Mac, Android, Chromebook).
   Safari (Mac, iPad, iPhone) kann kein Web MIDI – dort zeigt die App nur einen kurzen Hinweis, sonst ändert sich nichts.
   Einbinden: MIDI.use(element, { down(m, vel), up(m) }) – Töne kommen nur an, solange element sichtbar ist.
              MIDI.hint(element) – kurzer Hinweis mit Knopf „Verbinden“ bzw. Name des Keyboards. */
(function () {
'use strict';
const OK = typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function' && window.isSecureContext !== false;
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let access = null, asking = null, failed = '';
const users = [], hints = new Set();

const visible = el => el && el.isConnected && el.offsetParent !== null;
function target() { for (let i = users.length - 1; i >= 0; i--) { if (!users[i].el.isConnected) { users.splice(i, 1); continue; } if (visible(users[i].el)) return users[i]; } return null; }
function onMsg(e) {
  const d = e.data; if (!d || d.length < 2) return;
  const cmd = d[0] & 0xf0, m = d[1], v = d.length > 2 ? d[2] : 0;
  if (cmd !== 0x90 && cmd !== 0x80) return;
  const u = target(); if (!u) return;
  if (cmd === 0x90 && v > 0) { if (window.MT && MT.wake) try { MT.wake(); } catch (er) {} try { u.fn.down && u.fn.down(m, Math.max(0.15, Math.min(1, v / 127))); } catch (er) { console.warn(er); } }
  else { try { u.fn.up && u.fn.up(m); } catch (er) { console.warn(er); } }
}
function inputs() { const a = []; if (access) access.inputs.forEach(i => { if (i.state !== 'disconnected') a.push(i); }); return a; }
function wire() { inputs().forEach(i => { i.onmidimessage = onMsg; }); refresh(); }
function connect() {
  if (!OK) return Promise.resolve(null);
  if (access) return Promise.resolve(access);
  if (asking) return asking;
  asking = navigator.requestMIDIAccess({ sysex: false }).then(a => { access = a; failed = ''; a.onstatechange = wire; wire(); return a; },
    e => { failed = e && e.name === 'SecurityError' || e && e.name === 'NotAllowedError' ? 'blocked' : 'error'; refresh(); return null; })
    .finally(() => { asking = null; });
  return asking;
}
// Schon einmal erlaubt? Dann ohne Nachfrage verbinden (Chrome/Edge merken sich die Erlaubnis).
function auto() {
  if (!OK || access || !navigator.permissions || !navigator.permissions.query) return;
  navigator.permissions.query({ name: 'midi', sysex: false }).then(p => { if (p.state === 'granted') connect(); }, () => {});
}

function text() {
  if (!OK) return IOS
    ? '🎹 Mit MIDI-Keyboard (USB) eingeben geht in Chrome oder Edge am Computer oder Android-Tablet – auf iPad und iPhone leider nicht.'
    : '🎹 Mit MIDI-Keyboard (USB) eingeben geht in Chrome oder Edge – dieser Browser kann leider kein MIDI.';
  if (failed === 'blocked') return '🎹 MIDI-Keyboard: Der Browser hat den Zugriff nicht erlaubt. Über das Schloss-Symbol neben der Adresse lässt er sich erlauben.';
  if (!access) return '🎹 Du kannst auch ein MIDI-Keyboard (USB) anschließen und darauf spielen.';
  const n = inputs();
  return n.length ? '🎹 MIDI-Keyboard verbunden: ' + n.map(i => i.name || 'Keyboard').join(', ') + ' – einfach spielen.'
    : '🎹 Kein MIDI-Keyboard gefunden – bitte per USB anschließen (ggf. einschalten).';
}
function paint(p) {
  p.textContent = text();
  if (OK && !access && failed !== 'blocked') {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small ghost'; b.textContent = 'Verbinden'; b.style.marginLeft = '8px';
    b.onclick = () => { b.disabled = true; b.textContent = '…'; connect().then(() => refresh()); };
    p.appendChild(b);
  }
}
function refresh() { hints.forEach(p => { if (!p.isConnected) hints.delete(p); else paint(p); }); }
function hint(el) {
  if (!el) return null;
  const p = document.createElement('p'); p.className = 'midi-hint';
  p.style.cssText = 'font-size:14px;color:var(--mut,#666);margin:8px 0;line-height:1.45;display:flex;flex-wrap:wrap;align-items:center;gap:4px';
  el.appendChild(p); hints.add(p); paint(p); auto();
  return p;
}
function use(el, fn) {
  if (!el || !fn) return;
  for (let i = users.length - 1; i >= 0; i--) if (users[i].el === el || !users[i].el.isConnected) users.splice(i, 1);
  users.push({ el, fn }); auto();
}

window.MIDI = { supported: OK, use, hint, connect, text };
})();
