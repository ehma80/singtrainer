/* Musiktrainer: Gehörbildung („Musik allgemein“) – Intervalle erkennen, Dur oder Moll, Rhythmus-Diktat.
   Je Runde 10 Aufgaben; ab 8 richtigen gibt es 1 Punkt für die Flammen. */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), esc = MT.esc;
const RUN = 10, NEED = 8;
const IVN = ['Prime', 'kleine Sekunde', 'große Sekunde', 'kleine Terz', 'große Terz', 'Quarte', 'Tritonus', 'Quinte', 'kleine Sexte', 'große Sexte', 'kleine Septime', 'große Septime', 'Oktave'];
const IVL = { 1: [0, 4, 7, 12], 2: [0, 2, 3, 4, 5, 7, 9, 12], 3: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
/* Merk-Lieder (Anfang des Lieds) */
const IVSONG = { 1: { up: 'Der weiße Hai' }, 2: { up: 'Alle meine Entchen' }, 3: { down: 'Kuckuck, Kuckuck, ruft’s aus dem Wald' }, 4: { up: 'Oh, when the saints' }, 5: { up: 'O Tannenbaum' },
  6: { up: 'Maria (West Side Story)' }, 7: { up: 'Morgen kommt der Weihnachtsmann' }, 9: { up: 'My Bonnie is over the ocean' }, 10: { up: 'Star Trek (Titelmusik)' }, 12: { up: 'Somewhere over the Rainbow' } };
const CHORD = { dur: [0, 4, 7], moll: [0, 3, 7], verm: [0, 3, 6], uber: [0, 4, 8] };
const CHN = { dur: 'Dur', moll: 'Moll', verm: 'vermindert', uber: 'übermäßig' };
const CHD = { dur: 'klingt hell, fröhlich', moll: 'klingt dunkel, traurig', verm: 'klingt gespannt, unruhig', uber: 'klingt schwebend, seltsam' };
const CHL = { 1: ['dur', 'moll'], 2: ['dur', 'moll'], 3: ['dur', 'moll', 'verm', 'uber'] };
/* Rhythmus-Bausteine (Schläge, 1 = Viertel) */
const TOK = { q: 1, ee: 1, h: 2, r: 1, hr: 2, w: 4, dqe: 2, ssss: 1, ess: 1, sse: 1, tri: 1 };
const TOKN = { q: 'Viertel', ee: 'zwei Achtel', h: 'Halbe', r: 'Viertelpause', hr: 'Halbe Pause', w: 'Ganze', dqe: 'punktierte Viertel + Achtel', ssss: 'vier Sechzehntel', ess: 'Achtel + zwei Sechzehntel', sse: 'zwei Sechzehntel + Achtel', tri: 'Triole' };
const RDL = { 1: ['q', 'ee', 'h', 'r'], 2: ['q', 'ee', 'h', 'r', 'hr', 'w', 'dqe'], 3: ['q', 'ee', 'r', 'h', 'dqe', 'ssss', 'ess', 'sse', 'tri'] };
/* Tonleitern und Kadenzen (Schlüsse) */
const SCALE = { dur: [0, 2, 4, 5, 7, 9, 11, 12], moll: [0, 2, 3, 5, 7, 8, 10, 12], harm: [0, 2, 3, 5, 7, 8, 11, 12], mel: [0, 2, 3, 5, 7, 9, 11, 12] };
const SCN = { dur: 'Dur', moll: 'natürliches Moll', harm: 'harmonisches Moll', mel: 'melodisches Moll' };
const SCD = { dur: 'hell, wie „Alle meine Entchen“', moll: 'dunkel, traurig', harm: 'Moll mit großem Schritt kurz vor oben – klingt orientalisch', mel: 'beginnt wie Moll, endet oben wie Dur' };
const SCL = { 1: ['dur', 'moll'], 2: ['dur', 'moll', 'harm'], 3: ['dur', 'moll', 'harm', 'mel'] };
const FUN = { I: [-12, 0, 4, 7], IV: [-7, 0, 5, 9], V: [-5, -1, 2, 7], vi: [-15, 0, 4, 9] };
const CAD = { ganz: ['I', 'IV', 'V', 'I'], halb: ['I', 'IV', 'I', 'V'], plag: ['I', 'V', 'IV', 'I'], trug: ['I', 'IV', 'V', 'vi'] };
const CAN = { ganz: 'Ganzschluss', halb: 'Halbschluss', plag: 'Plagalschluss', trug: 'Trugschluss' };
const CAD_D = { ganz: 'endet fest – wie ein Punkt (V → I)', halb: 'bleibt offen – wie ein Fragezeichen (endet auf V)', plag: 'endet weich – wie ein „Amen“ (IV → I)', trug: 'will enden, biegt aber überraschend ab (V → vi)' };
const CAL = { 1: ['ganz', 'halb'], 2: ['ganz', 'halb', 'plag'], 3: ['ganz', 'halb', 'plag', 'trug'] };
/* Auswahl-Aufgaben: Namen, Erklärungen und Stufen je Modus */
const OPT = { dm: { n: CHN, d: CHD, l: CHL }, sc: { n: SCN, d: SCD, l: SCL }, kd: { n: CAN, d: CAD_D, l: CAL } };
const MODES = [['iv', 'Intervalle'], ['dm', 'Akkorde'], ['sc', 'Tonleitern'], ['kd', 'Kadenzen'], ['rd', 'Rhythmus-Diktat']];
const LVLN = { iv: { 1: 'Stufe 1: Prime, Terz, Quinte, Oktave', 2: 'Stufe 2: dazu Sekunde, kleine Terz, Quarte, Sexte', 3: 'Stufe 3: alle Intervalle, auf- und abwärts' },
  dm: { 1: 'Stufe 1: Dur- und Molldreiklang, erst gebrochen', 2: 'Stufe 2: nur zusammen und in Umkehrungen', 3: 'Stufe 3: dazu vermindert und übermäßig' },
  sc: { 1: 'Stufe 1: Dur oder natürliches Moll', 2: 'Stufe 2: dazu harmonisches Moll', 3: 'Stufe 3: dazu melodisches Moll' },
  kd: { 1: 'Stufe 1: Ganzschluss oder Halbschluss', 2: 'Stufe 2: dazu Plagalschluss', 3: 'Stufe 3: dazu Trugschluss' },
  rd: { 1: 'Stufe 1: Viertel, Achtel, Halbe, Viertelpause', 2: 'Stufe 2: dazu Ganze, Halbe Pause, punktierte Viertel', 3: 'Stufe 3: Sechzehntel und Triolen' } };

const G = { mode: 'iv', q: null, n: 0, right: 0, wrong: [], answered: false, built: [] };
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
const MK = ['iv', 'dm', 'sc', 'kd', 'rd'];
function data() { const P = MT.P(); if (!P) return { iv: {}, dm: {}, sc: {}, kd: {}, rd: {} }; P.gh = P.gh || {}; MK.forEach(k => { P.gh[k] = P.gh[k] || { lvl: 1 }; }); return P.gh; }
const lvl = () => data()[G.mode].lvl || 1;

/* ---------- Klang: Flügel, sonst einfaches Klavier ---------- */
function note(m, t, d) { const K = window.Klavier; if (K && K.grand) K.grand(m, 0.6, t, d); else MT.piano(m, t, d); }
const now = () => MT.now() + 0.08;
let busyT = 0;
function playQ() {
  const q = G.q; if (!q) return; MT.wake(); const t = now(); clearTimeout(busyT);
  if (G.mode === 'iv') {
    if (q.harm) { note(q.a, t, 1.6); note(q.b, t, 1.6); }
    else { note(q.a, t, 0.9); note(q.b, t + 0.85, 1.2); }
  } else if (G.mode === 'dm') {
    const ms = q.ms; let x = t;
    if (q.broken) { ms.forEach((m, i) => note(m, t + i * 0.45, 0.6)); x = t + ms.length * 0.45 + 0.2; }
    ms.forEach(m => note(m, x, 1.7));
  } else if (G.mode === 'sc') { q.ms.forEach((m, i) => note(m, t + i * 0.36, i === q.ms.length - 1 ? 1.2 : 0.42)); }
  else if (G.mode === 'kd') { q.ch.forEach((c, i) => c.forEach(m => note(m, t + i * 1.0, 0.95))); }
  else playRhythm(q.tok, t);
}
function playRhythm(toks, t0) {
  const beat = 60 / 80, D = MT.parseRhy(toks.join(' ')), start = t0 + 4 * beat;
  for (let i = 0; i < 4; i++) MT.click(t0 + i * beat, i === 0, 0.8);
  for (let k = 0; k < 4; k++) MT.click(start + k * beat, k === 0, 0.25);
  D.events.forEach(e => { if (!/r$/.test(e.t)) note(79, start + e.abs * beat, Math.max(0.12, e.d * beat * 0.92)); });
  const b = $('#ghPlay'); if (b) { b.disabled = true; busyT = setTimeout(() => { if (b.isConnected) b.disabled = false; }, (8 * beat + 0.4) * 1000); }
}

/* ---------- Aufgaben ---------- */
function makeQ() {
  const L = lvl();
  if (G.mode === 'iv') {
    const s = pick(IVL[L]), down = L === 3 && s > 0 && Math.random() < 0.4, harm = $('#ghHarm') && $('#ghHarm').checked;
    const a = 55 + rnd(11) + (down ? 12 : 0); return { s, a, b: down ? a - s : a + s, down: down && !harm, harm };
  }
  if (G.mode === 'dm') {
    const k = pick(CHL[L]), root = 53 + rnd(10); let ms = CHORD[k].map(x => root + x);
    if (L >= 2) { const inv = rnd(3); for (let i = 0; i < inv; i++) ms = ms.slice(1).concat(ms[0] + 12); }
    return { k, ms, broken: L !== 2 };
  }
  if (G.mode === 'sc') { const k = pick(SCL[L]), root = 55 + rnd(8); return { k, ms: SCALE[k].map(x => root + x) }; }
  if (G.mode === 'kd') { const k = pick(CAL[L]), t = 60 + rnd(6) - 2; return { k, ch: CAD[k].map(f => FUN[f].map(x => t + x)) }; }
  // Rhythmus: einen 4/4-Takt füllen; Halbe nur auf 1 oder 3, Ganze nur allein
  const set = RDL[L];
  for (let tries = 0; tries < 200; tries++) {
    const tok = []; let p = 0;
    while (p < 4) { const ok = set.filter(t => TOK[t] <= 4 - p && (TOK[t] < 2 || p % 2 === 0) && (TOK[t] < 4 || p === 0)); const t = pick(ok); tok.push(t); p += TOK[t]; }
    const notes = tok.filter(t => t !== 'r' && t !== 'hr').length;
    if (notes >= 2 || (tok.length === 1 && tok[0] === 'w' && Math.random() < 0.15)) {
      if (G.q && G.q.tok && G.q.tok.join() === tok.join()) continue;
      if (L === 3 && !tok.some(t => /s|tri/.test(t))) continue;
      return { tok };
    }
  }
  return { tok: ['q', 'q', 'h'] };
}

/* ---------- Anzeige ---------- */
function render() {
  const v = $('#v-gehoer'); if (!v) return;
  const L = lvl();
  v.innerHTML = `<button class="btn small ghost back" id="ghBack">← Menü</button>
  <h1>Gehörbildung</h1>
  <p class="lead">Hören, erkennen, aufschreiben. Je Runde ${RUN} Aufgaben – ab ${NEED} richtigen gibt es 1 Punkt für die Flammen.</p>
  <div class="mtabs ghtabs" role="tablist">${MODES.map(([k, n]) => `<button type="button" role="tab" data-ghm="${k}" aria-selected="${G.mode === k}">${n}</button>`).join('')}</div>
  <div class="panel">
    <div class="seg" id="ghLvl" role="group" aria-label="Stufe">${[1, 2, 3].map(n => `<button type="button" data-l="${n}" aria-pressed="${L === n}">Stufe ${n}</button>`).join('')}</div>
    <p class="lead" style="margin:8px 0 0;font-size:15px" id="ghLvlT">${esc(LVLN[G.mode][L])}</p>
    ${G.mode === 'iv' ? `<label class="chk" style="margin-top:8px"><input type="checkbox" id="ghHarm"${data().iv.harm ? ' checked' : ''}> Beide Töne gleichzeitig spielen (schwerer)</label>` : ''}
  </div>
  <div class="panel" id="ghBox"></div>`;
  $('#ghBack').onclick = () => { stop(); MT.show('home'); };
  v.querySelectorAll('[data-ghm]').forEach(b => b.onclick = () => { G.mode = b.dataset.ghm; newRound(); render(); });
  v.querySelectorAll('#ghLvl button').forEach(b => b.onclick = () => { data()[G.mode].lvl = +b.dataset.l; MT.save(); newRound(); render(); });
  if ($('#ghHarm')) $('#ghHarm').onchange = e => { data().iv.harm = e.target.checked; MT.save(); newRound(); renderQ(); };
  renderQ();
}
function newRound() { G.n = 0; G.right = 0; G.wrong = []; G.q = null; G.answered = false; G.built = []; }
function nextQ() { G.q = makeQ(); G.answered = false; G.built = []; G.n++; renderQ(); setTimeout(playQ, 250); }

function tokSVG(tok, h = 46) {
  const D = MT.parseRhy(tok), Y = 32; let s = '', w = 0; const X = e => 12 + D.events.indexOf(e) * (e.d < 0.4 || D.events.some(x => x.d < 0.4) ? 18 : 26);
  D.events.forEach(e => { const x = X(e); w = Math.max(w, x + 18);
    if (e.t === 'r') s += `<path d="M${x - 3},${Y - 20} L${x + 5},${Y - 10} L${x - 2},${Y - 1} L${x + 6},${Y + 9} C${x - 1},${Y + 5} ${x - 5},${Y + 11} ${x + 1},${Y + 17}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    else if (e.t === 'hr') s += `<line x1="${x - 11}" x2="${x + 11}" y1="${Y}" y2="${Y}" stroke="currentColor" stroke-width="1.4"/><rect x="${x - 8}" y="${Y - 7}" width="16" height="7" fill="currentColor"/>`;
    else { s += `<ellipse cx="${x}" cy="${Y}" rx="7.8" ry="5.6" transform="rotate(-20 ${x} ${Y})" ${e.t === 'h' || e.t === 'w' ? 'fill="none" stroke="currentColor" stroke-width="2.2"' : 'fill="currentColor"'}/>`;
      if (e.t !== 'w') s += `<line x1="${x + 7}" x2="${x + 7}" y1="${Y}" y2="${Y - 30}" stroke="currentColor" stroke-width="1.8"/>`;
      if (e.t === 'dq') s += `<circle cx="${x + 15}" cy="${Y - 2}" r="2.6" fill="currentColor"/>`;
      if (e.flag) s += `<path d="M${x + 7},${Y - 30} C${x + 10},${Y - 22} ${x + 20},${Y - 20} ${x + 16},${Y - 8}" fill="none" stroke="currentColor" stroke-width="2.4"/>`; } });
  D.groups.forEach(gp => { const xs = gp.ids.map(i => X(D.events[i]) + 7), a = xs[0], z = xs[xs.length - 1];
    s += `<rect x="${a - 1}" y="${Y - 31}" width="${z - a + 2}" height="5" fill="currentColor"/>`;
    gp.sec.forEach(([i, j]) => { const p1 = X(D.events[i]) + 7, p2 = X(D.events[j]) + 7; s += `<rect x="${p1 - 1}" y="${Y - 23}" width="${p2 - p1 + 2}" height="4" fill="currentColor"/>`; });
    if (gp.tri) s += `<text x="${(a + z) / 2}" y="${Y - 35}" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">3</text>`; });
  return `<svg viewBox="0 0 ${w} 52" style="height:${h}px;width:auto;display:block" aria-hidden="true">${s}</svg>`;
}

function renderQ() {
  const box = $('#ghBox'); if (!box) return;
  if (!G.q) {
    box.innerHTML = `<h2 style="margin-top:0">${MODES.find(m => m[0] === G.mode)[1]}</h2>
      <p class="lead">${G.mode === 'iv' ? 'Du hörst zwei Töne nacheinander. Welcher Abstand (Intervall) ist das?' : G.mode === 'dm' ? 'Du hörst einen Dreiklang. Was für ein Akkord ist das?' : G.mode === 'sc' ? 'Du hörst eine Tonleiter von unten nach oben. Welche ist es?' : G.mode === 'kd' ? 'Du hörst vier Akkorde hintereinander. Wie endet die Folge?' : 'Nach dem Einzählen „1 2 3 4“ hörst du einen Takt Rhythmus. Setze ihn aus den Bausteinen zusammen.'}</p>
      <button class="btn primary" type="button" id="ghStart">Runde starten</button>`;
    $('#ghStart').onclick = () => { MT.wake(); nextQ(); };
    return;
  }
  const L = lvl(), q = G.q;
  let ans = '';
  if (G.mode === 'iv') ans = `<div class="ghans">${IVL[L].map(s => `<button type="button" class="btn ghost" data-a="${s}">${IVN[s]}</button>`).join('')}</div>`;
  else if (OPT[G.mode]) ans = `<div class="ghans">${OPT[G.mode].l[L].map(k => `<button type="button" class="btn ghost" data-a="${k}"><b>${OPT[G.mode].n[k]}</b><small style="display:block;font-weight:600;font-size:13px;color:var(--mut)">${OPT[G.mode].d[k]}</small></button>`).join('')}</div>`;
  else ans = `<div class="sheet"><svg id="ghStaff" role="img" aria-label="Dein Rhythmus"></svg></div>
    <p class="lead" style="margin:6px 0;font-size:15px" id="ghLeft"></p>
    <div class="ghtok">${RDL[L].map(t => `<button type="button" class="btn ghost" data-t="${t}" title="${TOKN[t]}" aria-label="${TOKN[t]}">${tokSVG(t)}</button>`).join('')}</div>
    <div class="row" style="margin-top:8px"><button type="button" class="btn small ghost" id="ghUndo">↶ Zurück</button><button type="button" class="btn small ghost" id="ghClear">Alles löschen</button><button type="button" class="btn primary" id="ghCheck" disabled>Prüfen</button></div>`;
  box.innerHTML = `<div class="row" style="justify-content:space-between"><b>Aufgabe ${G.n} von ${RUN}</b><span class="lead" style="margin:0">${G.right} richtig</span></div>
    <div class="row" style="margin:10px 0"><button type="button" class="btn primary" id="ghPlay">▶ Nochmal anhören</button></div>
    ${ans}<p class="msg" id="ghFb" aria-live="polite" style="margin:10px 0 0"></p>
    <div class="row" style="margin-top:8px"><button type="button" class="btn primary" id="ghNext" hidden>${G.n >= RUN ? 'Ergebnis ansehen' : 'Weiter ▶'}</button></div>`;
  $('#ghPlay').onclick = playQ;
  $('#ghNext').onclick = () => { if (G.n >= RUN) summary(); else nextQ(); };
  box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => answer(b.dataset.a, b));
  if (G.mode === 'rd') {
    box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (G.answered) return; const t = b.dataset.t; if (TOK[t] > left()) return MT.toast('Das passt nicht mehr in den Takt.'); G.built.push(t); drawBuilt(); });
    $('#ghUndo').onclick = () => { if (G.answered) return; G.built.pop(); drawBuilt(); };
    $('#ghClear').onclick = () => { if (G.answered) return; G.built = []; drawBuilt(); };
    $('#ghCheck').onclick = () => answer(null);
    drawBuilt();
  }
}
const left = () => 4 - G.built.reduce((a, t) => a + TOK[t], 0);
function drawBuilt(sol) {
  const svg = $('#ghStaff'); if (!svg) return;
  const D = MT.parseRhy(G.built.join(' ')); D.bars = 1;
  if (sol) { const on = onsets(sol); D.events.forEach(e => { if (!/r$/.test(e.t)) e.res = { s: on.includes(Math.round(e.abs * 12)) ? 'hit' : 'miss' }; }); }
  MT.drawRhy(svg, D, -1);
  const l = left(); $('#ghLeft').textContent = G.answered ? '' : l > 0 ? `Noch ${l === 1 ? '1 Schlag' : fmt(l) + ' Schläge'} frei.` : 'Der Takt ist voll – jetzt prüfen.';
  $('#ghCheck').disabled = l > 0 || G.answered;
  document.querySelectorAll('#ghBox [data-t]').forEach(b => { b.disabled = G.answered || TOK[b.dataset.t] > l; });
}
const fmt = x => String(x).replace('.', ',');
const onsets = toks => MT.parseRhy(toks.join(' ')).events.filter(e => !/r$/.test(e.t)).map(e => Math.round(e.abs * 12));

function answer(a, btn) {
  if (G.answered) return; G.answered = true; const q = G.q; let ok, txt;
  if (G.mode === 'iv') {
    ok = +a === q.s; const nm = IVN[q.s], song = IVSONG[q.s] && (q.down ? IVSONG[q.s].down : IVSONG[q.s].up);
    txt = (ok ? '🎉 Richtig! ' : `🙈 Knapp daneben – das war eine ${nm}. `) + (q.harm ? '' : (q.s ? (q.down ? 'abwärts. ' : 'aufwärts. ') : '')) + (song ? `🎵 Merk-Lied: „${song}“.` : '');
    if (!ok) G.wrong.push(nm);
  } else if (OPT[G.mode]) {
    const O = OPT[G.mode];
    ok = a === q.k; txt = ok ? `🎉 Richtig, ${O.n[q.k]}! ${q.k === 'dur' ? '☀️' : q.k === 'moll' ? '🌧️' : ''}` : `🙈 Knapp daneben – das war ${O.n[q.k]} (${O.d[q.k]}).`;
    if (!ok) G.wrong.push(O.n[q.k]);
  } else {
    const same = onsets(G.built).join() === onsets(q.tok).join();
    ok = same; txt = ok ? (G.built.join() === q.tok.join() ? '🎉 Richtig – genau so!' : '🎉 Richtig! Die Töne kommen genau an diesen Stellen.') : '🙈 Nicht ganz. Grün = richtig, rot = da kam kein Ton. So hätte es ausgesehen:';
    drawBuilt(q.tok);
    if (!ok) { G.wrong.push('Takt ' + G.n); const sv = document.createElement('div'); sv.className = 'sheet'; sv.innerHTML = '<svg id="ghSol" role="img" aria-label="Richtige Lösung"></svg>'; $('#ghFb').after(sv); MT.drawRhy($('#ghSol'), MT.parseRhy(q.tok.join(' ')), -1); }
  }
  if (ok) G.right++;
  try { if (MT.fortLog) MT.fortLog('gehoer', ({ iv: 'Intervalle', dm: 'Dur/Moll', sc: 'Tonleitern', kd: 'Kadenzen', rd: 'Rhythmus-Diktat' })[G.mode] || 'Gehörbildung', ok); } catch (e) {}
  document.querySelectorAll('#ghBox [data-a]').forEach(b => { b.disabled = true; const good = G.mode === 'iv' ? +b.dataset.a === q.s : b.dataset.a === q.k; if (good) b.classList.add('ghok'); else if (b === btn) b.classList.add('ghbad'); });
  const fb = $('#ghFb'); fb.textContent = txt; fb.className = 'msg ' + (ok ? 'ok' : 'bad');
  $('#ghNext').hidden = false; $('#ghNext').focus({ preventScroll: true });
}

function summary() {
  const D = data()[G.mode], L = lvl(), passed = G.right >= NEED;
  D.rounds = (D.rounds || 0) + 1; D.best = D.best || {}; D.best[L] = Math.max(D.best[L] || 0, G.right); MT.save();
  const box = $('#ghBox');
  box.innerHTML = `<h2 style="margin-top:0">${G.right >= 9 ? '🌟' : passed ? '🎉' : G.right >= 5 ? '💪' : '🌱'} ${G.right} von ${RUN} richtig${passed ? ' – super!' : ''}</h2>
    <p class="lead">${passed ? (L < 3 ? `Das sitzt! Probier als Nächstes Stufe ${L + 1} 🚀` : 'Stark – du hast die höchste Stufe geschafft! 🏆') : `Ab ${NEED} richtigen gibt es einen Punkt. Probier es gleich nochmal – mit jeder Runde hörst du besser! 👂`}</p>
    ${G.wrong.length ? `<p class="lead" style="font-size:15px">📝 Noch üben: ${esc([...new Set(G.wrong)].join(', '))}</p>` : ''}
    <div class="row"><button class="btn primary" type="button" id="ghAgain">Neue Runde</button>${passed && L < 3 ? `<button class="btn ghost" type="button" id="ghUp">Weiter mit Stufe ${L + 1}</button>` : ''}</div>`;
  $('#ghAgain').onclick = () => { newRound(); nextQ(); };
  if ($('#ghUp')) $('#ghUp').onclick = () => { D.lvl = L + 1; MT.save(); newRound(); render(); };
  if (passed) { MT.gain(1, `${G.right} von ${RUN} – +1 Punkt!`); }
  if (MT.daily) MT.daily('gh');
}
function stop() { clearTimeout(busyT); }
function homeText() { const el = $('#homeGh'); if (!el || !MT.P()) return; const d = data(), n = MK.reduce((a, k) => a + (d[k].rounds || 0), 0); el.textContent = n ? n + (n === 1 ? ' Runde geübt' : ' Runden geübt') : 'Neu – jetzt ausprobieren'; }

function score() { const d = data(); let sum = 0, cnt = 0; MK.forEach(k => { const b = d[k].best || {}; let v = 0; [1, 2, 3].forEach(L => { if (b[L] != null) v = Math.max(v, (L - 1) * 10 + b[L]); }); if (d[k].rounds) { sum += v / 30 * 100; cnt++; } });
  let top = 0; MK.forEach(k => Object.values(d[k].best || {}).forEach(v => { top = Math.max(top, v); }));
  return { val: cnt ? Math.round(sum / MK.length) : 0, rounds: MK.reduce((a, k) => a + (d[k].rounds || 0), 0), top }; }
window.GEHOER = { score, show(v) { if (v === 'gehoer') { newRound(); render(); if (window.Klavier && window.Klavier.grandLoad) window.Klavier.grandLoad(); } else stop(); if (v === 'home') homeText(); } };
})();
