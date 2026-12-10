/* Musiktrainer: Noten-Eingabe für Lehrkräfte (wie ein kleines Notensatzprogramm)
   Erst Tonart, Taktart und Auftakt wählen, dann Notenwert im Menü antippen und mit Finger, Maus oder Apple Pencil
   in die Notenzeile tippen. Gedrückt halten und nach oben/unten ziehen verschiebt die Tonhöhe.
   Ergebnis ist der Melodie-Text der App (z. B. "3/4 d'2 e'4 | fis'2 d'4"), Triolen als "8t". */
(function () {
'use strict';
const MT = window.MT, esc = MT.esc;
const LET = 'cdefgah', STEP = [0, 2, 4, 5, 7, 9, 11], EPS = 1e-6;
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6], FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];
const KS_POS = { treble: { s: [38, 35, 39, 36, 33, 37, 34], f: [34, 37, 33, 36, 32, 35, 31] }, bass: { s: [24, 21, 25, 22, 19, 23, 20], f: [20, 23, 19, 22, 18, 21, 17] } };
const KEYS = [[0, 'C-Dur / a-Moll'], [1, 'G-Dur / e-Moll (1♯)'], [2, 'D-Dur / h-Moll (2♯)'], [3, 'A-Dur / fis-Moll (3♯)'], [4, 'E-Dur / cis-Moll (4♯)'], [5, 'H-Dur / gis-Moll (5♯)'],
  [-1, 'F-Dur / d-Moll (1♭)'], [-2, 'B-Dur / g-Moll (2♭)'], [-3, 'Es-Dur / c-Moll (3♭)'], [-4, 'As-Dur / f-Moll (4♭)'], [-5, 'Des-Dur / b-Moll (5♭)']];
const METERS = ['4/4', '3/4', '2/4', '2/2', '6/8', '3/8', '9/8', '12/8', '5/4'];
const PICKS = [[0, 'kein Auftakt'], [0.5, '1 Achtel'], [1, '1 Viertel'], [1.5, '3 Achtel'], [2, '2 Viertel'], [3, '3 Viertel']];
const CODE = { 4: '1', 3: '2.', 2: '2', 1.5: '4.', 1: '4', 0.75: '8.', 0.5: '8', 0.25: '16' };
const SPLIT = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.25];
const VALUES = [[4, 'Ganze'], [2, 'Halbe'], [1, 'Viertel'], [0.5, 'Achtel'], [0.25, 'Sechzehntel']];

function spell(l, acc, oct) {
  const b = LET[l]; let n = b;
  if (acc > 0) n = b + 'is'.repeat(acc);
  else if (acc < 0) { if (l === 6 && acc === -1) n = 'b'; else if (l === 2 || l === 5) n = b + 's' + 'es'.repeat(-acc - 1); else n = b + 'es'.repeat(-acc); }
  if (oct >= 4) return n + "'".repeat(oct - 3); if (oct === 3) return n;
  const N = n[0].toUpperCase() + n.slice(1); return oct === 2 ? N : N + ','.repeat(2 - oct);
}
const keyAlt = (k, l) => k > 0 && SHARP_ORDER.slice(0, k).includes(l) ? 1 : k < 0 && FLAT_ORDER.slice(0, -k).includes(l) ? -1 : 0;
const midiOf = (dn, acc) => 12 * (Math.floor(dn / 7) + 1) + STEP[((dn % 7) + 7) % 7] + acc;
const beatsOf = ts => { const [a, b] = ts.split('/').map(Number); return a * 4 / b; };
const durOf = it => it.base * (it.dot ? 1.5 : 1) * (it.trip ? 2 / 3 : 1);
const vdOf = it => it.base * (it.dot ? 1.5 : 1);
function splitDur(d) { const out = []; let g = 0; while (d > 0.01 && g++ < 40) { const v = SPLIT.find(x => x <= d + EPS); if (!v) break; out.push(v); d -= v; } return out; }
const ico = {
  note(v) { // kleines Notenbild für das Menü
    const open = v >= 2, stem = v < 4, flags = v <= 0.25 ? 2 : v <= 0.5 ? 1 : 0;
    let g = `<ellipse cx="11" cy="23" rx="5.6" ry="4" transform="rotate(-20 11 23)" ${open ? 'fill="none" stroke="currentColor" stroke-width="1.8"' : 'fill="currentColor"'}/>`;
    if (stem) g += '<line x1="16" y1="22" x2="16" y2="4" stroke="currentColor" stroke-width="1.6"/>';
    for (let f = 0; f < flags; f++) g += `<path d="M16,${4 + f * 6} C18,${10 + f * 6} 24,${11 + f * 6} 22,${18 + f * 6}" fill="none" stroke="currentColor" stroke-width="2"/>`;
    return `<svg viewBox="0 0 28 30" width="26" height="28" aria-hidden="true">${g}</svg>`;
  },
  rest: '<svg viewBox="0 0 28 30" width="26" height="28" aria-hidden="true"><path d="M11,3 L17,10 L12,16 L18,23 C13,20 10,24 14,28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  tie: '<svg viewBox="0 0 34 30" width="30" height="28" aria-hidden="true"><ellipse cx="7" cy="20" rx="4.6" ry="3.4" fill="currentColor"/><ellipse cx="27" cy="20" rx="4.6" ry="3.4" fill="currentColor"/><path d="M7,14 Q17,6 27,14" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
};
let cssDone = false;
function css() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement('style');
  st.textContent = `.ne-pal{position:sticky;top:var(--hh,0px);z-index:5;background:var(--bg);padding:8px 0 6px;display:grid;gap:6px;border-bottom:2px solid var(--line)}
.ne-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ne-b{min-width:46px;height:46px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink);font:800 20px/1 Nunito,system-ui,sans-serif;display:inline-grid;place-items:center;padding:0 8px;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.ne-b small{font-size:12px;font-weight:700}
.ne-b.on{border-color:#1f4580;background:#1f4580;color:#fff}
.ne-b:disabled{opacity:.35}
.ne-sep{width:2px;height:34px;background:var(--line);margin:0 2px}
.ne-sheet{background:var(--card);border:2px solid var(--line);border-radius:18px;padding:6px 0;margin-top:8px}
.ne-sheet svg{display:block;width:100%;height:auto;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;cursor:crosshair}
.ne-sheet .gh{opacity:.38}.ne-sheet .n.sel{color:#1f4580}.ne-cur{stroke:#1f4580;stroke-width:3;stroke-linecap:round}
.ne-lab{font:800 22px Nunito,system-ui,sans-serif;fill:#1f4580}
.ne-status{font-size:14px;color:var(--mut);min-height:42px;margin:6px 2px 0}
.ne-setup{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.ne-setup label{display:grid;gap:4px;font-weight:700}
@media (max-width:560px){.ne-pal{gap:4px;padding:6px 0 4px}.ne-row{gap:4px}.ne-b{min-width:39px;height:40px;font-size:17px;padding:0 4px;border-radius:10px}.ne-b svg{width:22px;height:24px}.ne-b small{display:none}.ne-sep{display:none}}`;
  document.head.appendChild(st);
}

/* Melodie-Text → Editor-Zustand (zum Weiterbearbeiten) */
function fromText(src, k) {
  const mel = MT.parseMel(src); if (mel.error) return null;
  const items = [];
  mel.notes.forEach((n, i) => {
    const trip = !!n.vd, vd = n.vd || n.d;
    const parts = CODE[vd] ? [vd] : splitDur(vd);
    parts.forEach((v, j) => {
      const dot = v === 3 || v === 1.5 || v === 0.75;
      items.push({ rest: !!n.rest, dn: n.rest ? 0 : n.dn, acc: n.rest ? 0 : n.acc, base: dot ? v / 1.5 : v, dot, trip, tie: !n.rest && (j < parts.length - 1 || !!(mel.notes[i + 1] && mel.notes[i + 1].tied)) });
    });
  });
  let pick = 0; const first = mel.notes.filter(n => n.bar === 0).reduce((a, n) => a + n.d, 0);
  if (mel.notes.some(n => n.bar > 0) && first < mel.beats - 0.01) pick = Math.round(first * 4) / 4;
  const ms = mel.notes.filter(n => !n.rest).map(n => n.m), avg = ms.reduce((a, x) => a + x, 0) / ms.length;
  return { k: k || 0, ts: mel.ts || (mel.beats === 4 ? '4/4' : mel.beats + '/4'), pick, clef: avg < 57 ? 'bass' : 'treble', items };
}

/* Editor-Zustand → Abschnitte (Noten über Taktstriche werden mit Haltebogen geteilt) */
function layoutSegs(S) {
  const B = beatsOf(S.ts), pick = S.pick > 0 && S.pick < B ? S.pick : 0;
  const barOf = t => pick ? (t < pick - 0.001 ? 0 : 1 + Math.floor((t - pick + 0.001) / B)) : Math.floor((t + 0.001) / B);
  const barEnd = t => { const b = barOf(t); return pick ? pick + b * B : (b + 1) * B; };
  const segs = []; let t = 0;
  S.items.forEach((it, i) => {
    const d = durOf(it);
    if (it.trip || d <= barEnd(t) - t + 0.001) { segs.push({ i, t, d, vd: vdOf(it), trip: it.trip, bar: barOf(t), first: true, last: true }); t += d; return; }
    let rem = d, cur = t; const mine = [];
    while (rem > 0.01) { const chunk = Math.min(rem, barEnd(cur) - cur); splitDur(chunk).forEach(v => { mine.push({ i, t: cur, d: v, vd: v, trip: false, bar: barOf(cur) }); cur += v; }); rem -= chunk; if (chunk < 0.01) break; }
    mine.forEach((s, j) => { s.first = j === 0; s.last = j === mine.length - 1; segs.push(s); });
    t += d;
  });
  // Triolen-Gruppen (wie in der App: Gruppe endet, wenn die Summe wieder „gerade“ ist)
  let cnt = 0, sum = 0, bar = -1;
  segs.forEach(s => { if (!s.trip || s.bar !== bar) { cnt = 0; sum = 0; } bar = s.bar; if (!s.trip) return; cnt++; sum += s.d; if (Math.abs(sum * 4 - Math.round(sum * 4)) < 0.01) { s.tg = cnt; cnt = 0; sum = 0; } });
  return { segs, end: t, barOf, barEnd };
}
const capOf = S => { if (!S.bars) return Infinity; const B = beatsOf(S.ts), pick = S.pick > 0 && S.pick < B ? S.pick : 0; return pick + S.bars * B; };
function toText(S) {
  const { segs } = layoutSegs(S), toks = [];
  if (S.ts !== '4/4') toks.push(S.ts);
  segs.forEach((s, j) => {
    const it = S.items[s.i], prev = segs[j - 1];
    if (prev && s.bar !== prev.bar) toks.push('|');
    const code = CODE[s.vd] + (s.trip ? 't' : '');
    if (it.rest) { toks.push('r' + code); return; }
    toks.push(spell(((it.dn % 7) + 7) % 7, it.acc, Math.floor(it.dn / 7)) + code);
    const nxIt = S.items[s.i + 1];
    if (!s.last || (it.tie && nxIt && !nxIt.rest && midiOf(nxIt.dn, nxIt.acc) === midiOf(it.dn, it.acc))) toks.push('~');
  });
  while (toks.length && toks[toks.length - 1] === '~') toks.pop();
  return toks.join(' ');
}

/* ---------- Editor ---------- */
function open(box, opt) {
  css();
  const S = opt.state || { k: 0, ts: '4/4', pick: 0, clef: 'treble', items: [] };
  const tool = { base: 1, dot: false, trip: false, rest: false, acc: null, tie: false };
  let cur = S.items.length, sel = -1, undo = [], drag = null, ghost = null, lastPen = 0, playing = false, geo = null;
  const changed = () => { if (opt.onChange) opt.onChange(S); };
  const snap = () => { undo.push(JSON.stringify(S)); if (undo.length > 60) undo.shift(); };
  const bottom = () => S.clef === 'bass' ? 18 : 30;

  box.innerHTML = `<div class="ne">
    <details class="help" ${S.items.length || opt.closed ? '' : 'open'} id="neSet"><summary><b id="neSetSum"></b></summary>
      <div class="ne-setup" style="margin:10px 0">
        <label>Tonart <select id="neKey">${KEYS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
        <label>Taktart <select id="neTs">${METERS.map(m => `<option>${m}</option>`).join('')}</select></label>
        <label>Auftakt <select id="nePick"></select></label>
        <label>Schlüssel <select id="neClef"><option value="treble">Violinschlüssel</option><option value="bass">Bassschlüssel</option></select></label>
      </div></details>
    <div class="ne-pal" id="nePal">
      <div class="ne-row">${VALUES.map(([v, n]) => `<button type="button" class="ne-b" data-v="${v}" title="${n}" aria-label="${n}">${ico.note(v)}</button>`).join('')}
        <span class="ne-sep"></span><button type="button" class="ne-b" id="neDot" title="Punktiert" aria-label="Punktiert">●<small>&nbsp;Punkt</small></button>
        <button type="button" class="ne-b" id="neTrip" title="Triole" aria-label="Triole"><i style="font-style:italic">3</i><small>&nbsp;Triole</small></button>
        <button type="button" class="ne-b" id="neRest" title="Pause" aria-label="Pause">${ico.rest}<small>Pause</small></button></div>
      <div class="ne-row"><button type="button" class="ne-b" data-acc="1" title="Kreuz" aria-label="Kreuz">♯</button><button type="button" class="ne-b" data-acc="-1" title="b" aria-label="b">♭</button><button type="button" class="ne-b" data-acc="0" title="Auflösungszeichen" aria-label="Auflösungszeichen">♮</button>
        <button type="button" class="ne-b" id="neTie" title="Haltebogen zur nächsten Note" aria-label="Haltebogen">${ico.tie}</button>
        <button type="button" class="ne-b" id="neUp" title="Einen Ton höher" aria-label="Höher">▲</button><button type="button" class="ne-b" id="neDown" title="Einen Ton tiefer" aria-label="Tiefer">▼</button>
        <span class="ne-sep"></span><button type="button" class="ne-b" id="neLeft" aria-label="Zurück">◀</button><button type="button" class="ne-b" id="neRight" aria-label="Weiter">▶</button>
        <button type="button" class="ne-b" id="neUndo" title="Rückgängig" aria-label="Rückgängig">↶</button><button type="button" class="ne-b" id="neDel" title="Löschen" aria-label="Löschen">⌫</button>
        <button type="button" class="ne-b" id="nePlay" title="Anhören" aria-label="Anhören">▶<small>&nbsp;Anhören</small></button></div>
    </div>
    <div class="ne-sheet"><svg id="neSvg" role="application" aria-label="Notenzeile zum Eintippen"></svg></div>
    <p class="ne-status" id="neStatus"></p>
  </div>`;
  const q = s => box.querySelector(s), svg = q('#neSvg');
  q('#neKey').value = S.k; q('#neTs').value = S.ts; q('#neClef').value = S.clef;
  const fillPick = () => { const B = beatsOf(S.ts), list = PICKS.filter(([v]) => v < B); if (S.pick > 0 && S.pick < B && !list.some(([v]) => v === S.pick)) list.push([S.pick, 'Auftakt (' + String(S.pick).replace('.', ',') + ' Schläge)']); q('#nePick').innerHTML = list.map(([v, n]) => `<option value="${v}">${n}</option>`).join(''); if (S.pick >= B) S.pick = 0; q('#nePick').value = S.pick; };
  fillPick();
  const setSum = () => { q('#neSetSum').textContent = `${KEYS.find(x => x[0] === S.k)[1].replace(/ \/.*?(\(|$)/, ' $1').trim()} · ${S.ts}${S.pick ? ' · Auftakt' : ''} · ${S.clef === 'bass' ? 'Bassschlüssel' : 'Violinschlüssel'} ✎`; };
  q('#neKey').onchange = e => { snap(); S.k = +e.target.value; S.items.forEach(it => { if (!it.rest && it.auto) it.acc = keyAlt(S.k, ((it.dn % 7) + 7) % 7); }); setSum(); render(); changed(); };
  q('#neTs').onchange = e => { snap(); S.ts = e.target.value; fillPick(); setSum(); render(); changed(); };
  q('#nePick').onchange = e => { snap(); S.pick = +e.target.value; setSum(); render(); changed(); };
  q('#neClef').onchange = e => { snap(); S.clef = e.target.value; setSum(); render(); changed(); };
  setSum();

  /* Menü */
  box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
    const v = +b.dataset.v;
    if (sel >= 0) { snap(); const it = S.items[sel]; it.base = v; if (v >= 4 || v <= 0.25) it.dot = false; if (layoutSegs(S).end > capOf(S) + 0.01) { Object.assign(S, JSON.parse(undo.pop())); sel = -1; MT.toast('Das passt nicht mehr in deine Takte.'); render(); return; } changed(); }
    tool.base = v; if (v >= 4 || v <= 0.25) tool.dot = false; render();
  });
  q('#neDot').onclick = () => { if (sel >= 0) { snap(); const it = S.items[sel]; it.dot = !it.dot && it.base < 4 && it.base > 0.25; if (it.dot) it.trip = false; changed(); render(); return; } tool.dot = !tool.dot && tool.base < 4 && tool.base > 0.25; if (tool.dot) tool.trip = false; render(); };
  q('#neTrip').onclick = () => { if (sel >= 0) { snap(); const it = S.items[sel]; it.trip = !it.trip; if (it.trip) it.dot = false; changed(); render(); return; } tool.trip = !tool.trip; if (tool.trip) tool.dot = false; render(); };
  q('#neRest').onclick = () => { if (sel >= 0) { snap(); const it = S.items[sel]; it.rest = !it.rest; if (!it.rest && !it.dn) { it.dn = bottom() + 4; it.acc = keyAlt(S.k, (it.dn % 7)); it.auto = true; } changed(); render(); return; } tool.rest = !tool.rest; render(); };
  box.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => {
    const a = +b.dataset.acc;
    if (sel >= 0) { const it = S.items[sel]; if (it.rest) return; snap(); it.acc = a; it.auto = false; changed(); MT.playTone(midiOf(it.dn, it.acc), 0, opt.piano); render(); return; }
    tool.acc = tool.acc === a ? null : a; render();
  });
  q('#neTie').onclick = () => {
    const i = sel >= 0 ? sel : cur - 1, it = S.items[i];
    if (!it || it.rest) return MT.toast('Tippe zuerst die Note an, von der der Bogen ausgehen soll.');
    snap(); it.tie = !it.tie; changed(); render();
    if (it.tie && sel < 0) MT.toast('Haltebogen: Die nächste Note auf derselben Höhe wird angebunden.');
  };
  q('#neLeft').onclick = () => { sel = -1; cur = Math.max(0, cur - 1); render(); };
  q('#neRight').onclick = () => { sel = -1; cur = Math.min(S.items.length, cur + 1); render(); };
  q('#neUndo').onclick = () => { const u = undo.pop(); if (!u) return; Object.assign(S, JSON.parse(u)); sel = -1; cur = Math.min(cur, S.items.length); q('#neKey').value = S.k; q('#neTs').value = S.ts; q('#neClef').value = S.clef; fillPick(); setSum(); render(); changed(); };
  q('#neDel').onclick = () => {
    const i = sel >= 0 ? sel : cur - 1; if (i < 0 || !S.items[i]) return;
    snap(); S.items.splice(i, 1); cur = i; sel = -1; changed(); render();
  };
  q('#nePlay').onclick = () => {
    if (!S.items.some(it => !it.rest)) return MT.toast('Noch keine Noten.');
    const mel = MT.parseMel(toText(S)); if (mel.error) return MT.toast(mel.error);
    const { segs } = layoutSegs(S); playing = true; sel = -1;
    const bpm = (MT.P() && MT.P().bpm) || 90;
    MT.playNotes(mel.notes, i => { playing = i >= 0; geo && render(mel.notes.length === segs.length ? i : -1); }, 60 / (opt.bpm ? opt.bpm() : bpm), opt.piano ? MT.piano : undefined);
  };

  /* Zeichnen */
  function render(hl = -1) {
    const bot = bottom(), { segs, end, barOf } = layoutSegs(S), B = beatsOf(S.ts);
    const pw = svg.parentNode.clientWidth || 600, z = matchMedia('(pointer:coarse)').matches ? (pw < 560 ? 1.12 : 1.5) : 1.2;
    const cw = Math.max(300, svg.parentNode.clientWidth || 600), W = Math.round(cw / z);
    const ks = Math.abs(S.k), kp = KS_POS[S.clef][S.k > 0 ? 's' : 'f'];
    const head = y => 46 + ks * 10 + (y === 0 ? 26 : 6);
    const SH = 138, Y0 = 92;
    // Positionen
    const adv = s => 22 + 24 * Math.sqrt(s.vd);
    let sys = 0, x = head(0) + 8, lastBar = segs.length ? segs[0].bar : 0;
    const pos = [], barX = [];
    // Vorzeichen-Anzeige pro Takt
    let seen = {}, seenBar = -1;
    const info = segs.map(s => {
      const it = S.items[s.i]; let show = null;
      if (!it.rest && s.first) {
        if (s.bar !== seenBar) { seen = {}; seenBar = s.bar; }
        const l = ((it.dn % 7) + 7) % 7, was = seen[it.dn] !== undefined ? seen[it.dn] : keyAlt(S.k, l);
        if (was !== it.acc) show = it.acc; seen[it.dn] = it.acc;
      }
      return { show, w: adv(s) + (show !== null ? 12 : 0) };
    });
    const barW = {}; segs.forEach((s, j) => { barW[s.bar] = (barW[s.bar] || 0) + info[j].w; });
    segs.forEach((s, j) => {
      const newBar = !j || s.bar !== lastBar;
      if (j && newBar) { barX.push({ sys, x: x - 4 }); x += 12; lastBar = s.bar; }
      const { show, w } = info[j];
      // ganze Takte umbrechen; nur wenn ein Takt allein zu breit ist, innerhalb umbrechen
      if (newBar && x + barW[s.bar] > W - 10 && x > head(sys) + 40) { sys++; x = head(sys) + 8; }
      else if (!newBar && x + w > W - 10 && x > head(sys) + 40 && !s.trip) { sys++; x = head(sys) + 8; }
      x += show !== null ? 12 : 0;
      pos.push({ sys, x: x + 8, show }); x += adv(s);
    });
    // Platz für die nächste Note
    let endSys = sys, endX = x + 14;
    if (endX > W - 30) { endSys = sys + 1; endX = head(endSys) + 16; }
    // leere Takte bis zur gewählten Taktzahl vorzeichnen
    const cap = capOf(S), emptyBars = [];
    if (cap < Infinity && end < cap - 0.01) {
      const L = layoutSegs(S); let t = end, ex = segs.length ? x : head(0) + 8, es = sys;
      const perLine = W >= 520 ? 4 : 2, fullW = Math.max(B * 22 + 18, (W - head(0) - 24) / perLine - 12);
      while (t < cap - 0.01) {
        const be = Math.min(L.barEnd(t), cap), w = Math.max(30, (be - t) / B * fullW);
        if (ex + w > W - 10 && ex > head(es) + 40) { es++; ex = head(es) + 8; }
        ex += w; emptyBars.push({ sys: es, x: ex, last: be >= cap - 0.01 }); ex += 12; t = be;
      }
    }
    const nSys = Math.max(endSys, ...emptyBars.map(b => b.sys)) + 1, H = nSys * SH + 20;
    const yB = sy => Y0 + sy * SH, yOf = (sy, dn) => yB(sy) - (dn - bot) * 6;
    let s = '';
    for (let y = 0; y < nSys; y++) {
      const b = yB(y);
      const ends = emptyBars.filter(e => e.sys === y).map(e => e.x), x2 = cap < Infinity && ends.length && !(y === endSys && sel < 0 && endX > Math.max(...ends)) ? Math.max(...ends) : W - 6;
      for (let i = 0; i < 5; i++) s += `<line class="sl" x1="6" x2="${x2}" y1="${b - i * 12}" y2="${b - i * 12}"/>`;
      s += MT.clefSVG(S.clef, b);
      kp.slice(0, ks).forEach((dn, i) => { s += `<text class="accd" x="${58 + i * 10}" y="${b - (dn - bot) * 6 + (S.k > 0 ? 7 : 5)}" text-anchor="middle" style="fill:var(--ink)">${S.k > 0 ? '♯' : '♭'}</text>`; });
      if (y === 0) { const [a, c] = S.ts.split('/'), tx = 50 + ks * 10 + 16; s += `<text class="ts" x="${tx}" y="${b - 29}" text-anchor="middle" style="font-size:20px">${a}</text><text class="ts" x="${tx}" y="${b - 5}" text-anchor="middle" style="font-size:20px">${c}</text>`; }
    }
    emptyBars.forEach(b => { s += `<line class="sl" x1="${b.x}" x2="${b.x}" y1="${yB(b.sys) - 48}" y2="${yB(b.sys)}" style="stroke-width:${b.last ? 3.4 : 1.4}"/>`; });
    barX.forEach(b => { s += `<line class="sl" x1="${b.x}" x2="${b.x}" y1="${yB(b.sys) - 48}" y2="${yB(b.sys)}" style="stroke-width:1.4"/>`; });
    // Schlussstrich, wenn der letzte Takt voll ist
    if (segs.length) { const last = segs[segs.length - 1], p = pos[pos.length - 1], full = Math.abs(layoutSegs(S).barEnd(last.t) - end) < 0.01;
      if (full && !emptyBars.length) s += `<line class="sl" style="stroke-width:${Math.abs(end - cap) < 0.01 ? 3.4 : 1.4}" x1="${p.x + 18}" x2="${p.x + 18}" y1="${yB(p.sys) - 48}" y2="${yB(p.sys)}" style="stroke-width:1.4"/>`; }
    const xs = [];
    segs.forEach((sg, j) => {
      const it = S.items[sg.i], p = pos[j], b = yB(p.sys), isSel = sg.i === sel, cls = (isSel ? 'sel' : '') + (hl === j ? ' cur' : '');
      xs[j] = p.x;
      if (sg.tg && pos[j - sg.tg + 1].sys === p.sys) s += MT.tripMark(xs, j, { tg: sg.tg }, b);
      if (it.rest) { s += MT.restSVG(p.x, b, sg.vd, cls); return; }
      const acc = p.show === 1 || p.show === -1 || p.show === 2 || p.show === -2 ? Math.sign(p.show) : 0;
      s += MT.noteSVG(p.x, it.dn, bot, b, sg.vd, cls, 0, acc);
      if (p.show === 0) s += `<text class="accd" x="${p.x - 19}" y="${yOf(p.sys, it.dn) + 6}" text-anchor="middle" style="fill:${isSel ? '#1f4580' : 'var(--ink)'}">♮</text>`;
      const nx = segs[j + 1], nIt = nx && S.items[nx.i];
      const tied = nx && !nIt.rest && (!sg.last || (it.tie && midiOf(nIt.dn, nIt.acc) === midiOf(it.dn, it.acc)));
      if (tied || (sg.last && it.tie && !nx)) {
        const up = it.dn < bot + 4, yy = yOf(p.sys, it.dn) + (up ? 9 : -9), x2 = nx && pos[j + 1].sys === p.sys ? pos[j + 1].x - 6 : p.x + 26;
        s += `<path class="tie" d="M${p.x + 6},${yy} Q${(p.x + x2) / 2},${yy + (up ? 9 : -9)} ${x2},${yy}" style="fill:none;stroke:var(--ink);stroke-width:1.8;${tied ? '' : 'stroke-dasharray:3 3'}"/>`;
      }
    });
    // Einfügemarke
    let cx, cs;
    if (sel < 0) {
      const j = segs.findIndex(sg => sg.i === cur);
      if (j < 0) { cx = endX - 6; cs = endSys; } else { cx = pos[j].x - (pos[j].show !== null ? 30 : 18); cs = pos[j].sys; }
      s += `<line class="ne-cur" x1="${cx}" x2="${cx}" y1="${yB(cs) - 62}" y2="${yB(cs) + 14}"/>`;
    }
    if (ghost && !drag) {
      const b = yB(ghost.sys);
      s += tool.rest ? MT.restSVG(ghost.x, b, vdOf(tool), 'gh') : MT.noteSVG(ghost.x, ghost.dn, bot, b, vdOf(tool), 'gh', 0, 0);
    }
    if (drag && drag.label) s += `<text class="ne-lab" x="${Math.min(Math.max(drag.x, 30), W - 30)}" y="${yB(drag.sys) - 82}" text-anchor="middle">${esc(drag.label)}</text>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = s;
    geo = { W, SH, Y0, nSys, segs, pos, endSys, endX, bot, yB };
    // Menü-Zustand
    const it = sel >= 0 ? S.items[sel] : null, base = it ? it.base : tool.base;
    box.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', +b.dataset.v === base));
    q('#neDot').classList.toggle('on', it ? it.dot : tool.dot); q('#neDot').disabled = base >= 4 || base <= 0.25;
    q('#neTrip').classList.toggle('on', it ? it.trip : tool.trip);
    q('#neRest').classList.toggle('on', it ? it.rest : tool.rest);
    box.querySelectorAll('[data-acc]').forEach(b => b.classList.toggle('on', it ? (!it.rest && !it.auto && it.acc === +b.dataset.acc) : tool.acc === +b.dataset.acc));
    q('#neTie').classList.toggle('on', !!(it ? it.tie : (S.items[cur - 1] && S.items[cur - 1].tie)));
    q('#neUndo').disabled = !undo.length;
    const st = q('#neStatus');
    if (it) st.innerHTML = `<b>${it.rest ? 'Pause' : esc(spell(((it.dn % 7) + 7) % 7, it.acc, Math.floor(it.dn / 7)))}</b> ausgewählt – mit den Knöpfen ändern, nach oben/unten ziehen oder ⌫ zum Löschen. Tipp daneben, um weiterzuschreiben.`;
    else if (!S.items.length) st.textContent = 'Notenwert oben wählen, dann in die Notenzeile tippen. Tonhöhe korrigieren: Note nach oben/unten ziehen oder ▲▼.';
    else { const bars = segs.length ? segs[segs.length - 1].bar + 1 : 0; st.textContent = `${S.items.filter(x => !x.rest).length} Noten · ${S.bars ? (Math.abs(end - cap) < 0.01 ? 'alle ' + S.bars + ' Takte voll – fertig! Mit ▶ anhören' : 'Takt ' + bars + ' von ' + S.bars) : bars + (bars === 1 ? ' Takt' : ' Takte')}. Eine Note antippen, um sie zu ändern.`; }
    void B; void barOf;
  }

  /* Tippen, Ziehen, Stift */
  const pt = e => { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * geo.W, y: (e.clientY - r.top) / r.height * (geo.nSys * geo.SH + 20) }; };
  const sysAt = y => Math.max(0, Math.min(geo.nSys - 1, Math.floor((y - geo.Y0 + 24 + geo.SH / 2) / geo.SH)));
  const dnAt = (sy, y) => Math.max(geo.bot - 8, Math.min(geo.bot + 16, geo.bot + Math.round((geo.yB(sy) - y) / 6)));
  function accFor(dn, at) { // Vorzeichen: Menü > früher im selben Takt > Tonart
    if (tool.acc !== null) return { acc: tool.acc, auto: false };
    const { segs } = layoutSegs(S), before = segs.filter(sg => sg.i < at), bar = before.length ? before[before.length - 1].bar : 0;
    let tEnd = 0; before.forEach(sg => { tEnd = sg.t + sg.d; });
    const L = layoutSegs(S), myBar = L.barOf(tEnd);
    for (let j = before.length - 1; j >= 0; j--) { const sg = before[j]; if (sg.bar !== myBar) break; const it = S.items[sg.i]; if (!it.rest && it.dn === dn) return { acc: it.acc, auto: false }; }
    void bar;
    return { acc: keyAlt(S.k, ((dn % 7) + 7) % 7), auto: true };
  }
  const nameOf = it => it.rest ? 'Pause' : spell(((it.dn % 7) + 7) % 7, it.acc, Math.floor(it.dn / 7));
  function hitAt(p, sy) {
    let hit = -1, best = 16;
    geo.segs.forEach((sg, j) => { const ps = geo.pos[j]; if (ps.sys !== sy) return; const d = Math.abs(ps.x - p.x); const it = S.items[sg.i];
      const dy = it.rest ? 0 : Math.abs(geo.yB(sy) - (it.dn - geo.bot) * 6 - p.y); if (d < best && dy < 40) { best = d; hit = sg.i; } });
    return hit;
  }
  function insertAt(p, sy, dn, pid, withDrag, CY) {
    let at = S.items.length;
    const j = geo.segs.findIndex((sg, k) => { const ps = geo.pos[k]; return ps.sys > sy || (ps.sys === sy && ps.x > p.x); });
    if (j >= 0) { const sg = geo.segs[j]; at = sg.first ? sg.i : sg.i + 1; }
    snap();
    const a = accFor(dn, at), it = { rest: tool.rest, dn: tool.rest ? 0 : dn, acc: tool.rest ? 0 : a.acc, auto: a.auto, base: tool.base, dot: tool.dot, trip: tool.trip, tie: false };
    S.items.splice(at, 0, it);
    if (layoutSegs(S).end > capOf(S) + 0.01) { S.items.splice(at, 1); undo.pop(); MT.toast(`Das passt nicht mehr – deine Melodie hat ${S.bars} Takte. Nimm einen kürzeren Notenwert oder ändere die Taktzahl.`); return; }
    cur = at + 1; tool.acc = null; last = at;
    if (!it.rest) MT.playTone(midiOf(it.dn, it.acc), 0, opt.piano);
    drag = withDrag ? { id: pid, i: at, sys: sy, x: p.x, y0: p.y, cy0: CY, dn0: it.dn, moved: false, snapped: true, label: it.rest ? '' : nameOf(it), fresh: true } : null;
    ghost = null; render(); changed(); if (!withDrag) keepVisible();
  }
  let pending = null, last = -1;
  // Finger: Wischen scrollt die Seite, Tippen setzt eine Note. Stift und Finger auf einer Note: kein Scrollen (ziehen = Tonhöhe).
  svg.addEventListener('touchstart', e => {
    if (!geo || !e.touches.length) return;
    const t = e.touches[0], r = svg.getBoundingClientRect(), p = { x: (t.clientX - r.left) / r.width * geo.W, y: (t.clientY - r.top) / r.height * (geo.nSys * geo.SH + 20) };
    if (t.touchType === 'stylus' || hitAt(p, sysAt(p.y)) >= 0) e.preventDefault();
  }, { passive: false });
  svg.addEventListener('pointerdown', e => {
    if (!geo) return;
    if (e.pointerType === 'pen') lastPen = Date.now(); else if (e.pointerType === 'touch' && Date.now() - lastPen < 1500) return; // Handballen ignorieren
    const p = pt(e), sy = sysAt(p.y), dn = dnAt(sy, p.y), hit = hitAt(p, sy);
    const CY = e.clientY;
    if (hit >= 0) {
      e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (er) {}
      sel = hit; cur = hit + 1; last = hit; const it = S.items[hit];
      if (!it.rest) MT.playTone(midiOf(it.dn, it.acc), 0, opt.piano);
      drag = { id: e.pointerId, i: hit, sys: sy, x: p.x, y0: p.y, cy0: CY, dn0: it.dn, moved: false, snapped: false, label: '' };
      render(); return;
    }
    if (e.pointerType === 'touch') { pending = { id: e.pointerId, p, sy, dn, cx: e.clientX, cy: e.clientY }; return; } // erst beim Loslassen
    e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (er) {}
    if (sel >= 0) { sel = -1; render(); return; } // erst Auswahl aufheben
    insertAt(p, sy, dn, e.pointerId, true, e.clientY);
  });
  svg.addEventListener('pointermove', e => {
    if (!geo) return;
    const p = pt(e);
    if (drag && e.pointerId === drag.id) {
      const it = S.items[drag.i]; if (!it || it.rest) return;
      const r = svg.getBoundingClientRect(), u = r.height / (geo.nSys * geo.SH + 20), dy = (drag.cy0 - e.clientY) / u;
      const ndn = Math.max(geo.bot - 8, Math.min(geo.bot + 16, drag.dn0 + Math.round(dy / 6)));
      if (!drag.moved && Math.abs(dy) < 5) return;
      drag.moved = true;
      if (ndn !== it.dn) {
        if (!drag.snapped) { snap(); drag.snapped = true; }
        it.dn = ndn; const a = accFor(ndn, drag.i); if (it.auto !== false || drag.fresh) { it.acc = a.acc; it.auto = a.auto; } else it.acc = keyAlt(S.k, ((ndn % 7) + 7) % 7);
        drag.label = nameOf(it); MT.playTone(midiOf(it.dn, it.acc), 0.25, opt.piano); render(); changed();
      }
      return;
    }
    if (e.pointerType === 'touch' || playing) return;
    const sy = sysAt(p.y); let gx = p.x;
    ghost = { sys: sy, x: gx, dn: dnAt(sy, p.y) };
    if (sel < 0) render();
  });
  const up = e => {
    if (pending && e.pointerId === pending.id) {
      const pd = pending; pending = null;
      if (e.type === 'pointerup' && Math.hypot(e.clientX - pd.cx, e.clientY - pd.cy) < 12) { if (sel >= 0) { sel = -1; render(); } else insertAt(pd.p, pd.sy, pd.dn, e.pointerId, false, pd.cy); }
      return;
    }
    if (drag && e.pointerId === drag.id) { const fresh = drag.fresh; drag = null; render(); if (fresh) keepVisible(); }
  };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  function keepVisible() { // Einfügemarke im Blick behalten
    const c = svg.querySelector('.ne-cur'); if (!c || !c.getBoundingClientRect) return;
    const r = c.getBoundingClientRect(), pal = q('#nePal').getBoundingClientRect();
    if (r.bottom > innerHeight - 10) scrollBy({ top: r.bottom - innerHeight + 40, behavior: 'smooth' });
    else if (r.top < pal.bottom + 4) scrollBy({ top: r.top - pal.bottom - 20, behavior: 'smooth' });
  }
  function shift(step) { // ▲▼: Tonhöhe der gewählten (oder zuletzt gesetzten) Note
    const i = sel >= 0 ? sel : (last >= 0 && last < S.items.length ? last : cur - 1), it = S.items[i];
    if (!it || it.rest) return;
    snap(); it.dn = Math.max(bottom() - 8, Math.min(bottom() + 16, it.dn + step)); it.acc = keyAlt(S.k, ((it.dn % 7) + 7) % 7); it.auto = true;
    MT.playTone(midiOf(it.dn, it.acc), 0.3, opt.piano); render(); changed();
  }
  q('#neUp').onclick = () => shift(1); q('#neDown').onclick = () => shift(-1);
  svg.addEventListener('pointerleave', () => { if (!drag && ghost) { ghost = null; render(); } });
  svg.addEventListener('contextmenu', e => e.preventDefault());
  const onKey = e => { // Tastatur (z. B. iPad mit Tastatur)
    if (!box.isConnected) return document.removeEventListener('keydown', onKey);
    if (/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); q('#neDel').click(); }
    else if (e.key === 'ArrowLeft') q('#neLeft').click(); else if (e.key === 'ArrowRight') q('#neRight').click();
    else if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); q('#neUndo').click(); }
    else if (sel >= 0 && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); const it = S.items[sel]; if (it.rest) return; snap(); it.dn += e.key === 'ArrowUp' ? 1 : -1; it.acc = keyAlt(S.k, ((it.dn % 7) + 7) % 7); it.auto = true; MT.playTone(midiOf(it.dn, it.acc), 0.25, opt.piano); render(); changed(); }
  };
  document.addEventListener('keydown', onKey);
  let rw = 0; const ro = window.ResizeObserver ? new ResizeObserver(() => { const w = svg.parentNode.clientWidth; if (w && w !== rw) { rw = w; render(); } }) : null;
  if (ro) ro.observe(svg.parentNode);
  render();
  /* Klaviatur: Taste antippen setzt eine Note mit dem gewählten Notenwert an der Einfügemarke */
  function addMidi(m) {
    const pc = ((m % 12) + 12) % 12, oct = Math.floor(m / 12) - 1, cand = [];
    for (let l = 0; l < 7; l++) for (const a of [-1, 0, 1]) { const x = STEP[l] + a, o2 = oct + (x < 0 ? 1 : x > 11 ? -1 : 0); if (((x % 12) + 12) % 12 === pc) cand.push({ l, a, dn: o2 * 7 + l }); }
    const pick = cand.find(c => c.a === keyAlt(S.k, c.l)) || cand.find(c => c.a === 0) || cand.find(c => c.a === (S.k < 0 ? -1 : 1)) || cand[0];
    if (pick.dn < bottom() - 8 || pick.dn > bottom() + 16) { MT.toast('Dieser Ton passt nicht in die Notenzeile – nimm einen höheren oder tieferen.'); return; }
    if (sel >= 0) { // gewählte Note ändern
      const it = S.items[sel]; snap(); it.rest = false; it.dn = pick.dn; it.acc = pick.a; it.auto = pick.a === keyAlt(S.k, pick.l); render(); changed(); return;
    }
    const at = Math.min(cur, S.items.length); snap();
    const it = { rest: false, dn: pick.dn, acc: pick.a, auto: pick.a === keyAlt(S.k, pick.l), base: tool.base, dot: tool.dot, trip: tool.trip, tie: false };
    S.items.splice(at, 0, it);
    if (layoutSegs(S).end > capOf(S) + 0.01) { S.items.splice(at, 1); undo.pop(); MT.toast(`Das passt nicht mehr – deine Melodie hat ${S.bars} Takte. Nimm einen kürzeren Notenwert oder ändere die Taktzahl.`); return; }
    cur = at + 1; last = at; tool.acc = null; render(); changed();
  }
  function addRest() { const sv = tool.rest; tool.rest = true; const at = Math.min(cur, S.items.length); snap();
    S.items.splice(at, 0, { rest: true, dn: 0, acc: 0, auto: true, base: tool.base, dot: tool.dot, trip: tool.trip, tie: false });
    if (layoutSegs(S).end > capOf(S) + 0.01) { S.items.splice(at, 1); undo.pop(); MT.toast('Das passt nicht mehr in deine Taktzahl.'); } else { cur = at + 1; last = at; }
    tool.rest = sv; render(); changed(); }
  return { addMidi, addRest, state: S, text: () => toText(S), refresh: () => render(), fits: () => layoutSegs(S).end <= capOf(S) + 0.01, destroy() { if (ro) ro.disconnect(); document.removeEventListener('keydown', onKey); } };
}

// Um Halbtöne verschieben (für Bläserstimmen → klingend): semis 2/9/14 abwärts = Ganzton/Sexte/None tiefer
function transpose(st, semis) {
  const steps = { 0: 0, 2: 1, 9: 5, 14: 8 }[Math.abs(semis)], dir = semis < 0 ? -1 : 1;
  if (steps == null) return st;
  const S = JSON.parse(JSON.stringify(st)), dk = ({ 0: 0, 2: 2, 9: 3, 14: 2 }[Math.abs(semis)]) * dir;
  S.k = Math.max(-7, Math.min(7, (S.k || 0) + dk));
  S.items.forEach(it => { if (it.rest) return; const m = midiOf(it.dn, it.acc) + semis; it.dn += steps * dir; it.acc = m - midiOf(it.dn, 0); it.auto = it.acc === keyAlt(S.k, ((it.dn % 7) + 7) % 7); });
  const ms = S.items.filter(i => !i.rest).map(i => midiOf(i.dn, i.acc)); if (ms.length) S.clef = ms.reduce((a, x) => a + x, 0) / ms.length < 57 ? 'bass' : 'treble';
  return S;
}
window.NotenEditor = { open, toText, fromText, transpose };
})();
