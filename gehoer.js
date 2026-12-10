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

/* ======================================================================================================
   Musiktrainer: THEORIE – „Musik verstehen“ (Martin 8.12.2026)
   40 Lektionen in 8 Blöcken, nach je 5 Lektionen eine Wiederholung. Startet ohne Vorkenntnisse,
   angelehnt an den LehrplanPLUS Musik der bayerischen Realschule (Lernbereich „Musik und ihre Grundlagen“).
   Der gemeinsame Kern ist für alle Bereiche gleich, die Beispiele (Bilder, Hörbeispiele, Fragen) passen
   sich dem Bereich an: Schlagzeug, Klavier, Singen, Bläser, Band, Musik allgemein.
   - Kurze Texte mit Grafiken und kleinen Animationen (SVG/CSS), Hörbeispiele (Web Audio, hier berechnet),
     Vorlesefunktion (Sprachausgabe des Geräts, Deutsch – nichts geht ins Internet).
   - Nach jeder Lektion 5–10 Verständnisfragen, ab 70 % geschafft (+1 Punkt beim ersten Mal),
     Wiederholung: 10 gemischte Fragen, ab 70 % geschafft (+2 Punkte beim ersten Mal).
   - Steht in gehoer.js, weil das Nachbau-Paket höchstens 100 Dateien haben darf.
   Profil: P.th = { d: { l1: {s: beste %, n: Versuche}, … }, last: 'l3' }   fortLog-Schlüssel 'theo'.
   ====================================================================================================== */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), esc = MT.esc;
const AREAS = ['sing', 'blas', 'allg', 'band', 'klav', 'drum'];
const AR = () => { const a = MT.area && MT.area(); return AREAS.includes(a) ? a : 'allg'; };
/* Variante je Bereich: V({drum:…, klav:…, def:…}) */
const V = o => { const a = AR(); return o[a] != null ? o[a] : o.def; };
const PASS = 0.8, EX_MIN = 2, QN = 5; /* Martin 9.12.: 4 von 5 Fragen + mindestens 2 Übungen */
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ================= Klänge (alles hier berechnet, keine Aufnahmen) ================= */
const mf = m => 440 * 2 ** ((m - 69) / 12);
const ctx = () => MT.ctx(), out = () => MT.out();
let NOISE = null;
function noiseBuf() { const c = ctx(); if (NOISE && NOISE.sampleRate === c.sampleRate) return NOISE; NOISE = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return NOISE; }
function adsr(g, t, d, peak, a, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, d)); g.gain.linearRampToValueAtTime(0.0001, t + Math.max(a, d) + rel); }
function oscs(list, t, end) { list.forEach(o => { o.start(t); o.stop(end + 0.05); }); }
function vib(c, target, f, t, depth, rate, delay) { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = rate || 5.5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0, t + (delay || 0.25)); g.gain.linearRampToValueAtTime(f * (depth || 0.006), t + (delay || 0.25) + 0.3); l.connect(g); g.connect(target); return l; }
/* Gezupfte Saite (Karplus-Strong): Gitarre, Bass, Cembalo, Harfe */
const KS = {};
function ksBuf(f, len, damp, bright) {
  const c = ctx(), sr = c.sampleRate, key = [Math.round(f * 10), len, damp, bright, sr].join('|'); if (KS[key]) return KS[key];
  const n = Math.max(2, Math.round(sr / f)), L = Math.round(sr * len), b = c.createBuffer(1, L, sr), d = b.getChannelData(0), r = new Float32Array(n);
  for (let i = 0; i < n; i++) r[i] = Math.random() * 2 - 1;
  for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) r[i] = r[i] * bright + r[i - 1] * (1 - bright);
  let p = 0; for (let i = 0; i < L; i++) { const a = r[p], nx = (p + 1) % n; d[i] = a; r[p] = damp * 0.5 * (a + r[nx]); p = nx; }
  return (KS[key] = b);
}
function pluck(f, t, d, v, damp, bright, lp) { const c = ctx(), s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter(); s.buffer = ksBuf(f, Math.min(4, d + 1.2), damp, bright);
  fl.type = 'lowpass'; fl.frequency.value = lp || 6000; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.25); s.connect(fl); fl.connect(g); g.connect(out()); s.start(t); s.stop(t + d + 0.3); }
const VOW = { a: [[800, 1], [1150, 0.5], [2900, 0.1]], e: [[400, 1], [2000, 0.35], [2600, 0.1]], i: [[290, 1], [2300, 0.3], [3000, 0.12]], o: [[450, 1], [800, 0.5], [2830, 0.05]], u: [[325, 1], [700, 0.35], [2530, 0.04]], m: [[260, 1], [1000, 0.08], [2500, 0.02]] };
function vox(f, t, d, v, vw) { const c = ctx(), s = c.createOscillator(), amp = c.createGain(), o = c.createGain(), end = t + d + 0.15; s.type = 'sawtooth'; s.frequency.setValueAtTime(f * 0.97, t); s.frequency.exponentialRampToValueAtTime(f, t + 0.07);
  (VOW[vw] || VOW.a).forEach(([fr, gg]) => { const bp = c.createBiquadFilter(), x = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = Math.max(fr, f * 1.02); bp.Q.value = Math.max(3, fr / 80); x.gain.value = gg; s.connect(bp); bp.connect(x); x.connect(amp); });
  const l = vib(c, s.frequency, f, t, 0.008, 5.2, 0.3); o.gain.value = v * 2.2; adsr(amp, t, d, 1, 0.06, 0.15); amp.connect(o); o.connect(out()); oscs([s, l], t, end); }
function brass(f, t, d, v, br) { const c = ctx(), s = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), end = t + d + 0.12; s.type = 'sawtooth'; s.frequency.value = f;
  lp.type = 'lowpass'; lp.Q.value = 1.5; lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(Math.min(9000, f * (2 + 7 * br)), t + 0.06); lp.frequency.linearRampToValueAtTime(Math.min(7000, f * (1.6 + 4.5 * br)), t + 0.3);
  const l = vib(c, s.frequency, f, t, 0.004, 5, 0.35); adsr(g, t, d, v * 0.16, 0.04, 0.1); s.connect(lp); lp.connect(g); g.connect(out()); oscs([s, l], t, end); }
function reed(f, t, d, v, type) { const c = ctx(), s = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), end = t + d + 0.1; s.type = type; s.frequency.value = f;
  lp.type = 'lowpass'; lp.frequency.value = Math.min(8000, f * (type === 'square' ? 5 : 7)); lp.Q.value = 2; const l = vib(c, s.frequency, f, t, 0.004, 5.2, 0.35);
  adsr(g, t, d, v * (type === 'square' ? 0.12 : 0.14), 0.04, 0.08); s.connect(lp); lp.connect(g); g.connect(out()); oscs([s, l], t, end); }
function flute(f, t, d, v) { const c = ctx(), s = c.createOscillator(), s2 = c.createOscillator(), g2 = c.createGain(), g = c.createGain(), end = t + d + 0.12; s.frequency.value = f; s2.frequency.value = f * 2; g2.gain.value = 0.12;
  const n = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain(); n.buffer = noiseBuf(); n.loop = true; bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3; ng.gain.value = 0.12; n.connect(bp); bp.connect(ng); ng.connect(g);
  const l = vib(c, s.frequency, f, t, 0.006, 5, 0.3); adsr(g, t, d, v * 0.28, 0.07, 0.12); s.connect(g); s2.connect(g2); g2.connect(g); g.connect(out()); oscs([s, s2, l, n], t, end); }
function bow(f, t, d, v, low) { const c = ctx(), s = c.createOscillator(), lp = c.createBiquadFilter(), pk = c.createBiquadFilter(), g = c.createGain(), end = t + d + 0.2; s.type = 'sawtooth'; s.frequency.value = f;
  lp.type = 'lowpass'; lp.frequency.value = low ? 2200 : 4200; pk.type = 'peaking'; pk.frequency.value = low ? 600 : 1200; pk.gain.value = 6; const l = vib(c, s.frequency, f, t, 0.007, 5.8, 0.2);
  adsr(g, t, d, v * 0.12, 0.12, 0.2); s.connect(lp); lp.connect(pk); pk.connect(g); g.connect(out()); oscs([s, l], t, end); }
function bars(f, t, v, parts, dec) { const c = ctx(); parts.forEach(([r, a, dd], i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * r; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * a, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dec * (dd || 1)); o.connect(g); g.connect(out()); o.start(t); o.stop(t + dec * (dd || 1) + 0.05); }); }
function organ(f, t, d, v) { const c = ctx(), g = c.createGain(), end = t + d + 0.1; const os = [1, 2, 3, 4].map((r, i) => { const o = c.createOscillator(), x = c.createGain(); o.frequency.value = f * r; x.gain.value = [1, 0.5, 0.3, 0.2][i]; o.connect(x); x.connect(g); return o; }); adsr(g, t, d, v * 0.07, 0.03, 0.08); g.connect(out()); oscs(os, t, end); }
function epiano(f, t, d, v) { const c = ctx(), o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(), end = t + d + 0.6; o.frequency.value = f; m.frequency.value = f; mg.gain.setValueAtTime(f * 1.6, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.6); m.connect(mg); mg.connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.3, t + 0.005); g.gain.exponentialRampToValueAtTime(v * 0.1, t + 0.8); g.gain.setValueAtTime(v * 0.1, t + d); g.gain.exponentialRampToValueAtTime(0.0001, end); o.connect(g); g.connect(out()); oscs([o, m], t, end); }
function sine(f, t, d, v) { const c = ctx(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; adsr(g, t, d, v * 0.3, 0.02, 0.08); o.connect(g); g.connect(out()); oscs([o], t, t + d + 0.1); }
function noiseHit(t, d, v, type, fr, q) { const c = ctx(), n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = noiseBuf(); f.type = type || 'highpass'; f.frequency.value = fr || 1000; f.Q.value = q || 0.7;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); n.connect(f); f.connect(g); g.connect(out()); n.start(t, Math.random()); n.stop(t + d + 0.02); }
function thud(f0, f1, t, d, v) { const c = ctx(), o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.6); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(out()); o.start(t); o.stop(t + d + 0.02); }
/* Männerchor im Kirchenhall (für den Gregorianischen Choral): 5 leicht verstimmte Stimmen, gemeinsamer Vokal-Filter, Nachhall */
let REV = null;
function reverb() {
  const c = ctx();
  if (!REV || REV.c !== c) { const sr = c.sampleRate, len = Math.round(sr * 3.4), b = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8) * (i < sr * 0.03 ? i / (sr * 0.03) : 1); }
    const cv = c.createConvolver(), g = c.createGain(); cv.buffer = b; g.gain.value = 0.55; cv.connect(g); REV = { c, cv, g }; }
  try { REV.g.disconnect(); } catch (e) {} REV.g.connect(out()); return REV.cv;
}
function choir(f, t, d, v, vw) {
  const c = ctx(), bus = c.createGain(), amp = c.createGain(), dry = c.createGain(), wet = c.createGain(), end = t + d + 0.4, list = [];
  (VOW[vw] || VOW.a).forEach(([fr, gg]) => { const bp = c.createBiquadFilter(), x = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = Math.max(fr * 0.9, f * 1.02); bp.Q.value = Math.max(3, fr / 90); x.gain.value = gg; bus.connect(bp); bp.connect(x); x.connect(amp); });
  [-11, -5, 0, 4, 9].forEach((ct, i) => { const o = c.createOscillator(), g = c.createGain(), ff = f * 2 ** (ct / 1200), on = t + Math.random() * 0.05; o.type = 'sawtooth'; o.frequency.setValueAtTime(ff * 0.985, on); o.frequency.linearRampToValueAtTime(ff, on + 0.12);
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 4.4 + Math.random() * 1.2; lg.gain.value = ff * 0.0035; l.connect(lg); lg.connect(o.frequency);
    g.gain.value = 0.2; o.connect(g); g.connect(bus); o.start(on); o.stop(end); l.start(on); l.stop(end); list.push(o); });
  amp.gain.setValueAtTime(0.0001, t); amp.gain.linearRampToValueAtTime(v * 1.5, t + 0.16); amp.gain.setValueAtTime(v * 1.5, t + d); amp.gain.linearRampToValueAtTime(0.0001, t + d + 0.3);
  dry.gain.value = 0.6; wet.gain.value = 0.7; amp.connect(dry); dry.connect(out()); amp.connect(wet); wet.connect(reverb());
}
/* Gesang mit Silben: notes = [[midi, Schläge, Vokal], …] */
const chant = (l, notes, bpm) => ({ l, f: t => { const b = 60 / (bpm || 72); let x = 0; notes.forEach(([m, len, vw]) => { if (m != null) choir(mf(m), t + x * b, len * b * 1.02, 0.9, vw); x += len; }); return x * b + 2.2; } });
/* „Benedicamus Domino – Deo gratias“ im Stil des Gregorianischen Chorals (dorisch, frei nachgebaut) */
const BENEDICAMUS = [[50, 1, 'e'], [52, 1, 'e'], [53, 1, 'e'], [52, 0.5, 'e'], [50, 1.5, 'e'], [53, 1, 'i'], [55, 1, 'a'], [57, 2, 'a'], [55, 1, 'u'], [57, 0.5, 'o'], [55, 0.5, 'o'], [53, 1, 'i'], [52, 1, 'i'], [50, 2.5, 'o'], [null, 1],
  [50, 1, 'e'], [53, 1, 'o'], [55, 1, 'a'], [53, 0.5, 'a'], [52, 0.5, 'a'], [50, 1, 'i'], [48, 1, 'a'], [50, 3, 'a']];
const KYRIE = [[50, 1, 'i'], [53, 1, 'i'], [55, 1.5, 'e'], [53, 0.5, 'e'], [55, 1, 'e'], [57, 1, 'e'], [55, 1, 'i'], [53, 1, 'o'], [52, 0.5, 'o'], [50, 2.5, 'o']];
/* Ein Ton auf einem Instrument (m = MIDI-Nummer, d = Dauer in Sekunden) */
function I(n, m, t, d, v) {
  v = v == null ? 1 : v; const f = mf(m);
  switch (n) {
    case 'piano': return MT.piano(m, t, d, 0.32 * v);
    case 'sine': return sine(f, t, d, v);
    case 'voice': case 'a': return vox(f, t, d, v, 'a');
    case 'voice_e': return vox(f, t, d, v, 'e'); case 'voice_i': return vox(f, t, d, v, 'i'); case 'voice_o': return vox(f, t, d, v, 'o'); case 'voice_u': return vox(f, t, d, v, 'u'); case 'hum': return vox(f, t, d, v, 'm');
    case 'trumpet': return brass(f, t, d, v, 1); case 'horn': return brass(f, t, d, v * 1.1, 0.45); case 'trombone': return brass(f, t, d, v, 0.7); case 'tuba': return brass(f, t, d, v * 1.3, 0.3);
    case 'clarinet': return reed(f, t, d, v, 'square'); case 'sax': return reed(f, t, d, v, 'sawtooth'); case 'flute': return flute(f, t, d, v); case 'recorder': return flute(f, t, d, v * 0.8);
    case 'violin': return bow(f, t, d, v); case 'cello': return bow(f, t, d, v * 1.3, true);
    case 'guitar': return pluck(f, t, d, v * 0.5, 0.996, 0.75, 5000); case 'egit': return pluck(f, t, d, v * 0.45, 0.998, 0.9, 3500); case 'bass': return pluck(f, t, d, v * 0.9, 0.995, 0.35, 900); case 'cembalo': return pluck(f, t, d, v * 0.45, 0.994, 1, 9000); case 'harp': return pluck(f, t, d, v * 0.5, 0.997, 0.5, 4000);
    case 'organ': return organ(f, t, d, v); case 'epiano': case 'keys': return epiano(f, t, d, v);
    case 'xylo': return bars(f, t, v * 0.35, [[1, 1], [3.93, 0.25, 0.5]], 0.45); case 'glock': return bars(f, t, v * 0.22, [[1, 1], [2.76, 0.35, 0.6], [5.4, 0.15, 0.3]], 1.6);
    case 'metallo': return bars(f, t, v * 0.28, [[1, 1], [2.76, 0.2, 0.5]], 2.6); case 'marimba': return bars(f, t, v * 0.4, [[1, 1], [4, 0.1, 0.3]], 0.9);
    case 'choir': return choir(f, t, d, v, 'a');
    case 'pauke': thud(f * 1.06, f, t, 1.4, v * 0.7); return noiseHit(t, 0.08, v * 0.15, 'lowpass', 600);
  }
  return MT.piano(m, t, d, 0.32 * v);
}
/* Schlagzeug und Orff-Schlagwerk ohne Tonhöhe */
function P(k, t, v) {
  v = v == null ? 1 : v;
  if (window.DRUM && window.DRUM.hit && /^(bd|sn|hh|ho|t1|t2|ft|cr|ri)$/.test(k)) return window.DRUM.hit(k, t, v);
  switch (k) {
    case 'bd': return thud(120, 45, t, 0.35, v * 0.9); case 'sn': thud(220, 160, t, 0.12, v * 0.3); return noiseHit(t, 0.18, v * 0.4, 'highpass', 1500);
    case 'hh': return noiseHit(t, 0.05, v * 0.25, 'highpass', 7000); case 'ho': return noiseHit(t, 0.35, v * 0.2, 'highpass', 6000);
    case 'cr': case 'ri': return noiseHit(t, 1.2, v * 0.18, 'highpass', 5000); case 't1': case 't2': case 'ft': return thud(k === 'ft' ? 110 : 180, k === 'ft' ? 80 : 130, t, 0.3, v * 0.6);
    case 'noise': return noiseHit(t, 0.6, v * 0.35, 'highpass', 300);
    case 'triangel': return bars(1250, t, v * 0.12, [[1, 1], [2.72, 0.6], [5.1, 0.4], [7.9, 0.2]], 2.2);
    case 'holzblock': thud(900, 820, t, 0.06, v * 0.6); return noiseHit(t, 0.03, v * 0.2, 'bandpass', 1200, 3);
    case 'claves': return bars(2400, t, v * 0.3, [[1, 1]], 0.12);
    case 'handtrommel': thud(190, 140, t, 0.25, v * 0.7); return noiseHit(t, 0.06, v * 0.2, 'bandpass', 800, 1);
    case 'schellen': for (let i = 0; i < 4; i++) noiseHit(t + i * 0.012, 0.12, v * 0.15, 'highpass', 6500); return;
    case 'becken': return noiseHit(t, 1.8, v * 0.2, 'highpass', 4000);
    case 'klatschen': for (let i = 0; i < 3; i++) noiseHit(t + i * 0.008, 0.06, v * 0.35, 'bandpass', 1300, 1.2); return;
    case 'stampfen': return thud(90, 50, t, 0.2, v * 0.9);
    case 'click': return MT.click ? MT.click(t, false, v) : noiseHit(t, 0.02, 0.3, 'bandpass', 1800, 2);
    case 'clickA': return MT.click ? MT.click(t, true, v) : noiseHit(t, 0.02, 0.4, 'bandpass', 2200, 2);
  }
}
const isPerc = k => typeof k === 'string';
/* Hörbeispiel-Bausteine: { l: Beschriftung, f(t0, at) → Dauer in s }   at(sek, fn) = Bild zur richtigen Zeit ändern */
const S = {
  one: (l, inst, m, d, v) => ({ l, f: t => { I(inst, m, t, d || 1.2, v); return (d || 1.2) + 0.3; } }),
  hit: (l, k, n, gap, v) => ({ l, f: t => { n = n || 1; for (let i = 0; i < n; i++) P(k, t + i * (gap || 0.5), v); return n * (gap || 0.5) + 0.8; } }),
  /* Folge: notes = [[midi|'perc'|null, Schläge, Lautstärke?], …] */
  seq: (l, inst, notes, bpm, hl) => ({ l, f: (t, at) => { const b = 60 / (bpm || 100); let x = 0; notes.forEach((n, i) => { const [m, len, v] = n; if (m != null) { if (isPerc(m)) P(m, t + x * b, v); else if (Array.isArray(m)) m.forEach(mm => I(inst, mm, t + x * b, len * b * 0.92, v)); else I(inst, m, t + x * b, len * b * 0.92, v); } if (hl) at(x * b, () => hl(i, n)); x += len; }); if (hl) at(x * b + 0.2, () => hl(-1)); return x * b + 0.6; } }),
  /* Schlagzeug-Raster (16 Schritte je Takt): {hh:'x.x.x.x.x.x.x.x.', sn:'....x.......x...', bd:'x.......x.......'} */
  grid: (l, g, bpm, reps, hl) => ({ l, f: (t, at) => { const st = 60 / (bpm || 90) / 4, len = Math.max(...Object.values(g).map(s => s.length)); reps = reps || 2;
    for (let r = 0; r < reps; r++) for (let i = 0; i < len; i++) { Object.keys(g).forEach(k => { const ch = g[k][i]; if (ch && ch !== '.') P(k, t + (r * len + i) * st, ch === 'X' ? 1.3 : ch === 'g' ? 0.35 : 1); }); if (hl) at((r * len + i) * st, () => hl(i)); }
    if (hl) at(reps * len * st + 0.1, () => hl(-1)); return reps * len * st + 0.8; } }),
  silence: (l, sec) => ({ l, f: () => sec })
};
/* Instrument je Bereich für Melodie-Beispiele */
const MEL = () => V({ drum: 'xylo', klav: 'piano', sing: 'voice', blas: 'trumpet', band: 'egit', allg: 'piano', def: 'piano' });
const MELN = () => V({ drum: 'Xylophon', klav: 'Klavier', sing: 'Stimme', blas: 'Trompete', band: 'E-Gitarre', allg: 'Klavier', def: 'Klavier' });

/* ================= Vorlesen (Sprachausgabe des Geräts, Deutsch) ================= */
const SP = { on: false, btn: null };
const VKEY = 'mtThVoice';
function deVoices() { try { return speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang)); } catch (e) { return []; } }
/* Möglichst natürliche Stimme: „Premium“/„Erweitert“ (iPad/iPhone: kostenlos ladbar), sonst Standard-Stimmen; Spaß-Stimmen nie.
   Stimmen, die über das Internet sprechen (z. B. „Online“), bekommen keinen Vorzug – Vorlesen soll auf dem Gerät bleiben. */
function vScore(v) { const n = v.name || ''; let s = 0;
  if (/Premium/i.test(n)) s += 50; if (/Enhanced|Erweitert|Verbessert|Optimiert/i.test(n)) s += 40; if (v.localService) s += 10;
  if (/Anna|Helena|Petra|Markus|Yannick|Martin|Katja|Conrad|Hedda|Stefan/i.test(n)) s += 5; if (/de-DE/i.test(v.lang)) s += 3;
  if (/Grandma|Grandpa|Oma|Opa|Eddy|Flo|Reed|Rocko|Sandy|Shelley|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|News|Jester|Organ|Superstar|Trinoids|Whisper|Zarvox|Albert|Fred|Junior|Ralph|Kathy/i.test(n)) s -= 80;
  return s; }
/* Auswahl-Liste: echte Gerätestimmen (doppelte zusammengefasst, Variante dazugeschrieben) + für die beste Stimme
   zwei Spielarten „etwas tiefer“ und „langsamer“, damit es immer mindestens eine zweite Wahl gibt (Martin 9.12.). */
const vVariant = v => { const t = (v.name || '') + ' ' + (v.voiceURI || ''); return /premium/i.test(t) ? 'Premium' : /enhanced|erweitert|verbessert|optimiert/i.test(t) ? 'Erweitert' : /eloquence/i.test(t) ? '' : /compact|kompakt/i.test(t) ? 'Kompakt' : ''; };
const vRegion = v => ({ 'de-at': 'Österreich', 'de-ch': 'Schweiz', 'de-li': 'Liechtenstein', 'de-lu': 'Luxemburg', 'de-be': 'Belgien' })[(v.lang || '').toLowerCase().replace('_', '-')] || '';
const vName = v => (v.name || 'Stimme').replace(/\s*\(.*$/, '').replace(/^Microsoft\s+|\s+Online.*$|\s*-\s*German.*$/ig, '').trim();
function voiceOpts() {
  const vs = deVoices().slice().sort((a, b) => vScore(b) - vScore(a)), seen = {}, out = [];
  const cnt = {}; vs.forEach(v => { cnt[vName(v)] = (cnt[vName(v)] || 0) + 1; });
  vs.forEach(v => { const lab = [vName(v), vVariant(v) || (cnt[vName(v)] > 1 ? 'Standard' : ''), vRegion(v)].filter(Boolean).join(' · '); if (seen[lab]) return; seen[lab] = 1;
    out.push({ id: v.voiceURI, v, pitch: 1, rate: /Premium|Erweitert/.test(vVariant(v)) ? 1 : 0.96, label: lab + (vVariant(v) === 'Premium' || vVariant(v) === 'Erweitert' ? ' ★' : ''), more: vScore(v) <= -50 }); });
  const best = out.find(o => !o.more) || out[0];
  if (best) { const n = best.label.replace(' ★', ''); out.splice(out.indexOf(best) + 1, 0, { id: best.id + '|tief', v: best.v, pitch: 0.78, rate: best.rate * 0.97, label: n + ' · etwas tiefer' }, { id: best.id + '|langsam', v: best.v, pitch: 1, rate: best.rate * 0.82, label: n + ' · langsamer' }); }
  return out;
}
function deVoice() { const os = voiceOpts(); let id = ''; try { id = localStorage.getItem(VKEY) || ''; } catch (e) {} return os.find(o => o.id === id) || os.find(o => !o.more) || os[0] || null; }
function speakStop() { SP.on = false; try { speechSynthesis.cancel(); } catch (e) {} document.querySelectorAll('.th-say').forEach(e => e.classList.remove('th-say')); if (SP.btn) { SP.btn.innerHTML = SP.html; SP.btn.classList.remove('pbstop'); } SP.btn = null; }
function speak(parts, btn) {
  if (!('speechSynthesis' in window)) { MT.toast('Dieses Gerät kann leider nicht vorlesen.'); return; }
  if (SP.on) { const same = SP.btn === btn; speakStop(); if (same) return; }
  try { MT.hush(); } catch (e) {}
  SP.on = true; SP.btn = btn; if (btn) { SP.html = btn.innerHTML; btn.innerHTML = '■ Stopp'; btn.classList.add('pbstop'); }
  let i = 0; const v = deVoice();
  const next = () => { if (!SP.on) return; document.querySelectorAll('.th-say').forEach(e => e.classList.remove('th-say')); if (i >= parts.length) { speakStop(); return; }
    const p = parts[i++]; if (p.el) { p.el.classList.add('th-say'); } const u = new SpeechSynthesisUtterance(p.t); u.lang = 'de-DE'; if (v) { u.voice = v.v; u.rate = v.rate; u.pitch = v.pitch; } else { u.rate = 0.96; u.pitch = 1; } u.onend = next; u.onerror = next; speechSynthesis.speak(u); };
  try { speechSynthesis.cancel(); } catch (e) {} setTimeout(next, 60);
}
const sayText = el => (el.dataset.say || el.textContent || '').replace(/\s+/g, ' ').trim();
function partsOf(box) { return Array.from(box.querySelectorAll('[data-read]')).map(el => ({ el, t: sayText(el) })).filter(p => p.t); }
window.addEventListener('mt-hush', () => { if (SP.on) speakStop(); });
try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; } catch (e) {}

/* ================= Grafiken ================= */
const TREBLE = 'M2,2 C8,2 9,-8 2,-9 C-6,-10 -10,-1 -7,6 C-4,13 10,13 12,4 C14,-6 6,-13 -1,-19 C-9,-26 -7,-47 1,-52 C7,-55 9,-45 4,-38 C-1,-31 -2,-20 0,-6 L4,22 C5,29 -3,31 -5,26';
const NN = ['c', 'd', 'e', 'f', 'g', 'a', 'h'], SEMI = [0, 2, 4, 5, 7, 9, 11];
/* Notenname 'c4' (c' = c4) ↔ Stufe im System. Violinschlüssel: unterste Linie e' (e4) = 0; Bassschlüssel: g (g2) = 0 */
const dia = n => { const m = /^([cdefgah])(\d)$/.exec(n); return +m[2] * 7 + NN.indexOf(m[1]); };
const midiOf = n => { const m = /^([cdefgah])(\d)$/.exec(n); return 12 * (+m[2] + 1) + SEMI[NN.indexOf(m[1])]; };
const stepOf = (n, clef) => dia(n) - (clef === 'f' ? dia('g2') : dia('e4'));
const DE = n => { const m = /^([cdefgah])(\d)$/.exec(n), o = +m[2]; return o <= 2 ? m[1].toUpperCase() + (o === 1 ? ',' : '') : m[1] + (o > 3 ? "'".repeat(o - 3) : ''); };
/* Notensystem: o = { w, clef:'g'|'f'|'perc'|'', notes:[{s|n, d:'w'|'h'|'q'|'e'|'s', lab, cls, x, x9:Kreuz für Schlagzeug}], lines:5, hl:Linien/Räume hervorheben } */
function staff(o) {
  const LS = 10, y0 = o.top || 30, W = o.w || 320, H = o.h || (y0 + 4 * LS + 40), y = s => y0 + 4 * LS - s * LS / 2, x0 = o.clef ? 50 : 14;
  let g = `<svg class="th-svg${o.cls ? ' ' + o.cls : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'Notensystem')}">`;
  if (o.hlLines) o.hlLines.forEach(([s, c]) => { g += s % 2 === 0 ? `<line x1="${x0 - 8}" x2="${W - 6}" y1="${y(s)}" y2="${y(s)}" stroke="${c}" stroke-width="5" opacity=".55" stroke-linecap="round"/>` : `<rect x="${x0 - 8}" y="${y(s + 1)}" width="${W - x0 + 2}" height="${LS}" fill="${c}" opacity=".3" rx="3"/>`; });
  for (let i = 0; i < (o.lines || 5); i++) g += `<line class="th-l" x1="6" x2="${W - 6}" y1="${y0 + i * LS}" y2="${y0 + i * LS}"/>`;
  if (o.clef === 'g') g += `<g class="${o.clefCls || ''}" transform="translate(26,${y(2)}) scale(.84)"><path class="th-clef" pathLength="100" d="${TREBLE}"/><circle class="th-f" cx="-4" cy="25" r="3"/></g>`;
  if (o.clef === 'f') g += `<g class="${o.clefCls || ''}" transform="translate(20,${y(6)})"><circle class="th-f" cx="0" cy="0" r="4"/><path class="th-clef" pathLength="100" d="M-3,1 C-6,-9 10,-12 14,-3 C18,8 6,20 -6,26" stroke-width="3.2"/><circle class="th-f" cx="21" cy="-5" r="2.4"/><circle class="th-f" cx="21" cy="5" r="2.4"/></g>`;
  if (o.clef === 'perc') g += `<rect class="th-f" x="20" y="${y0 + LS}" width="5" height="${2 * LS}"/><rect class="th-f" x="30" y="${y0 + LS}" width="5" height="${2 * LS}"/>`;
  if (o.ks) o.ks.forEach(([ks, a], i) => { g += `<text class="th-accd" x="${(o.clef ? 46 : 12) + i * 9}" y="${y(ks) + 6}">${a === 'b' ? '♭' : '♯'}</text>`; });
  if (o.time) g += `<text class="th-time" x="${x0 + 4}" y="${y0 + LS * 1.85}">${o.time[0]}</text><text class="th-time" x="${x0 + 4}" y="${y0 + LS * 3.85}">${o.time[1]}</text>`;
  const ns = o.notes || [], span = W - x0 - 20 - (o.time ? 26 : 0), dx = ns.length ? span / ns.length : 0;
  ns.forEach((n, i) => {
    const s = n.s != null ? n.s : stepOf(n.n, o.clef === 'f' ? 'f' : 'g'), x = n.x != null ? n.x : x0 + (o.time ? 26 : 0) + dx * (i + 0.5) + 6, yy = y(s), d = n.d || 'q';
    g += `<g class="th-n${n.cls ? ' ' + n.cls : ''}" data-i="${i}">`;
    for (let k = -2; k >= s; k -= 2) g += `<line class="th-l" x1="${x - 11}" x2="${x + 11}" y1="${y(k)}" y2="${y(k)}"/>`;
    for (let k = 10; k <= s; k += 2) g += `<line class="th-l" x1="${x - 11}" x2="${x + 11}" y1="${y(k)}" y2="${y(k)}"/>`;
    if (n.acc) g += `<text class="th-accd" x="${x - 19}" y="${yy + 6}">${{ '#': '♯', b: '♭', n: '♮' }[n.acc]}</text>`;
    if (d === 'r4') g += restPath(x, y0, 'q'); else if (d === 'r2') g += `<rect class="th-f" x="${x - 7}" y="${y(4) - 5}" width="14" height="5"/>`; else if (d === 'r1') g += `<rect class="th-f" x="${x - 7}" y="${y(6)}" width="14" height="5"/>`; else if (d === 'r8') g += restPath(x, y0, 'e'); else if (d === 'r16') g += restPath(x, y0, 's');
    else {
      if (n.x9) g += `<path class="th-st" d="M${x - 5} ${yy - 5}l10 10M${x - 5} ${yy + 5}l10 -10"/>`;
      else g += `<ellipse class="${d === 'w' || d === 'h' ? 'th-ho' : 'th-hf'}" cx="${x}" cy="${yy}" rx="${d === 'w' ? 7.5 : 6.4}" ry="${d === 'w' ? 5 : 4.6}" transform="rotate(${d === 'w' ? -10 : -22} ${x} ${yy})"/>`;
      const up = n.up != null ? n.up : s < 4;
      if (d !== 'w') { const sx = up ? x + 5.6 : x - 5.6, ey = up ? yy - 33 : yy + 33; g += `<line class="th-st" x1="${sx}" x2="${sx}" y1="${yy + (up ? -1 : 1)}" y2="${ey}"/>`;
        if (d === 'e' || d === 's') g += `<path class="th-st" d="M${sx} ${ey} q9 ${up ? 8 : -8} 8 ${up ? 20 : -20}"/>`;
        if (d === 's') g += `<path class="th-st" d="M${sx} ${ey + (up ? 8 : -8)} q9 ${up ? 8 : -8} 8 ${up ? 20 : -20}"/>`; }
      if (n.dot) g += `<circle class="th-f" cx="${x + 12}" cy="${s % 2 === 0 ? yy - 4 : yy}" r="2.2"/>`;
    }
    if (n.lab) g += `<text class="th-lab" x="${x}" y="${H - 6}">${n.lab}</text>`;
    g += '</g>';
  });
  if (o.bar) o.bar.forEach(bx => { g += `<line class="th-l" x1="${bx}" x2="${bx}" y1="${y0}" y2="${y0 + 4 * LS}"/>`; });
  if (o.end) g += `<line class="th-l" x1="${W - 12}" x2="${W - 12}" y1="${y0}" y2="${y0 + 4 * LS}"/><rect class="th-f" x="${W - 9}" y="${y0}" width="4" height="${4 * LS}"/>`;
  return g + (o.extra || '') + '</svg>';
}
function restPath(x, y0, d) { if (d === 's') return `<circle class="th-f" cx="${x - 1}" cy="${y0 + 14}" r="3"/><circle class="th-f" cx="${x - 4}" cy="${y0 + 24}" r="3"/><path class="th-st" d="M${x - 1} ${y0 + 15} q5 2 8 -3 l-9 30 M${x - 4} ${y0 + 25} q5 2 7.5 -3"/>`; if (d === 'q') return `<path class="th-st" d="M${x - 3} ${y0 + 6} l7 8 -6 7 7 8 c-6-3-10 1-6 7" fill="none" stroke-linejoin="round"/>`; return `<circle class="th-f" cx="${x - 3}" cy="${y0 + 16}" r="3"/><path class="th-st" d="M${x - 3} ${y0 + 17} q5 2 8 -3 l-6 20"/>`; }
/* Klaviatur: von, bis (MIDI), mark = {midi: Farbe}, labels = true/'c' */
function keyboard(o) {
  const from = o.from || 60, to = o.to || 72, isB = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12), ww = o.ww || 30, wh = o.wh || 110;
  const whites = []; for (let m = from; m <= to; m++) if (!isB(m)) whites.push(m);
  const W = whites.length * ww + 2; let g = `<svg class="th-svg th-kb" viewBox="0 0 ${W} ${wh + 4}" role="img" aria-label="Klaviatur">`, xs = {};
  whites.forEach((m, i) => { xs[m] = i * ww + 1; const c = o.mark && o.mark[m]; g += `<rect class="th-wk" data-m="${m}" x="${i * ww + 1}" y="1" width="${ww}" height="${wh}" rx="4"${c ? ` style="fill:${c}"` : ''}/>`;
    if (o.labels && (o.labels === true || (o.labels === 'c' && m % 12 === 0))) g += `<text class="th-kl" x="${i * ww + 1 + ww / 2}" y="${wh - 10}">${NN[SEMI.indexOf(m % 12)]}${o.oct ? (Math.floor(m / 12) - 1 > 3 ? "'".repeat(Math.floor(m / 12) - 4) : '') : ''}</text>`; });
  for (let m = from; m <= to; m++) if (isB(m)) { const x = xs[m - 1] + ww - ww * 0.3, c = o.mark && o.mark[m]; g += `<rect class="th-bk" data-m="${m}" x="${x}" y="1" width="${ww * 0.6}" height="${wh * 0.62}" rx="3"${c ? ` style="fill:${c}"` : ''}/>`; }
  return g + '</svg>';
}
/* Welle (animiert): kind = sine | complex | noise | flat; speed = Tonhöhe */
function wave(kind, o = {}) {
  const W = 300, H = o.h || 90, mid = H / 2, amp = (o.amp || 0.8) * (H / 2 - 6), per = o.per || 50; let d = '';
  const rnd = (i => () => (i = (i * 9301 + 49297) % 233280) / 233280)(7);
  for (let x = 0; x <= W * 2; x += 2) { let v = 0; const p = 2 * Math.PI * x / per;
    if (kind === 'sine') v = Math.sin(p); else if (kind === 'complex') v = (Math.sin(p) + 0.5 * Math.sin(2 * p + 0.6) + 0.3 * Math.sin(3 * p + 1.2) + 0.15 * Math.sin(5 * p)) / 1.5; else if (kind === 'noise') v = rnd() * 2 - 1; d += (x ? 'L' : 'M') + x + ',' + (mid - v * amp).toFixed(1); }
  return `<svg class="th-svg th-wave" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'Schwingung')}"><line class="th-axis" x1="0" x2="${W}" y1="${mid}" y2="${mid}"/><g class="th-wv${o.still ? '' : ' th-run'}" style="--dur:${o.dur || 2}s;--per:${kind === 'noise' ? W : per * Math.ceil(W / per)}px"><path d="${d}" stroke="${o.col || 'var(--th-c)'}" stroke-width="3" fill="none" stroke-linejoin="round"/></g></svg>`;
}
/* kleine Instrument-Bilder (vereinfacht, selbst gezeichnet) */
const ICON = {
  drum: '<ellipse cx="32" cy="22" rx="22" ry="8" fill="#ff8a5c"/><path d="M10 22v20c0 4.4 9.8 8 22 8s22-3.6 22-8V22c0 4.4-9.8 8-22 8s-22-3.6-22-8z" fill="#24508f"/><path d="M8 4l16 14M56 4L40 18" stroke="#a87a1c" stroke-width="3" stroke-linecap="round"/>',
  piano: '<rect x="4" y="16" width="56" height="34" rx="3" fill="#2a2d36"/><rect x="8" y="30" width="48" height="16" fill="#fff"/><g fill="#2a2d36"><rect x="13" y="30" width="3" height="9"/><rect x="19" y="30" width="3" height="9"/><rect x="29" y="30" width="3" height="9"/><rect x="35" y="30" width="3" height="9"/><rect x="41" y="30" width="3" height="9"/></g><path d="M8 30v16M14.5 46v-7M20.5 46v-7M26 30v16M30.5 46v-7M36.5 46v-7M42.5 46v-7M48 30v16" stroke="#999"/>',
  voice: '<path d="M22 54c0-6-6-9-6-19 0-12 9-21 20-21 9 0 14 6 14 13l4 8-4 2v6c0 3-2 5-5 5h-4v6z" fill="#e0457b"/><path d="M56 18c3 3 4 6 4 10s-1 7-4 10M52 22c2 2 2 4 2 6s0 4-2 6" stroke="#e0457b" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  trumpet: '<path d="M4 30h34l14-10v24L38 34H4z" fill="#e2b444"/><rect x="18" y="20" width="4" height="10" fill="#a87a1c"/><rect x="24" y="20" width="4" height="10" fill="#a87a1c"/><rect x="30" y="20" width="4" height="10" fill="#a87a1c"/><rect x="2" y="29" width="6" height="6" rx="2" fill="#a87a1c"/>',
  horn: '<circle cx="28" cy="34" r="16" fill="none" stroke="#e2b444" stroke-width="6"/><path d="M40 22l14-14 6 6-14 14z" fill="#e2b444"/><rect x="24" y="12" width="8" height="10" fill="#a87a1c"/>',
  flute: '<rect x="4" y="28" width="56" height="7" rx="3.5" fill="#c7cfdb"/><g fill="#5a6475"><circle cx="16" cy="31.5" r="1.8"/><circle cx="26" cy="31.5" r="1.8"/><circle cx="32" cy="31.5" r="1.8"/><circle cx="38" cy="31.5" r="1.8"/><circle cx="46" cy="31.5" r="1.8"/><circle cx="52" cy="31.5" r="1.8"/></g><ellipse cx="9" cy="31.5" rx="2.5" ry="1.6" fill="#2a2d36"/>',
  clarinet: '<path d="M30 4h4v44l6 10H24l6-10z" fill="#2a2d36"/><g fill="#c7cfdb"><circle cx="32" cy="16" r="1.6"/><circle cx="32" cy="24" r="1.6"/><circle cx="32" cy="32" r="1.6"/><circle cx="32" cy="40" r="1.6"/></g>',
  sax: '<path d="M26 4h6v34c0 8 4 12 10 12s8-6 8-10v-6h8v6c0 10-7 18-16 18s-16-6-16-16z" fill="#e2b444"/><path d="M22 4h12" stroke="#2a2d36" stroke-width="3"/>',
  guitar: '<circle cx="24" cy="44" r="14" fill="#c97a3a"/><circle cx="32" cy="32" r="10" fill="#c97a3a"/><circle cx="25" cy="42" r="4" fill="#3b2412"/><path d="M30 38L54 8" stroke="#3b2412" stroke-width="4" stroke-linecap="round"/><rect x="52" y="3" width="7" height="9" rx="2" transform="rotate(40 55 7)" fill="#3b2412"/>',
  bass: '<path d="M14 54c-6-4-6-14 2-18l6-4c4-3 10-2 12 2 3 5 1 10-4 13l-6 4c-4 3-6 5-10 3z" fill="#2f6fb5"/><path d="M26 38L58 4" stroke="#3b2412" stroke-width="4" stroke-linecap="round"/>',
  keys: '<rect x="2" y="22" width="60" height="22" rx="3" fill="#2a2d36"/><rect x="5" y="32" width="54" height="10" fill="#fff"/><g fill="#2a2d36"><rect x="9" y="32" width="2.5" height="6"/><rect x="14" y="32" width="2.5" height="6"/><rect x="22" y="32" width="2.5" height="6"/><rect x="27" y="32" width="2.5" height="6"/><rect x="32" y="32" width="2.5" height="6"/><rect x="40" y="32" width="2.5" height="6"/><rect x="45" y="32" width="2.5" height="6"/><rect x="53" y="32" width="2.5" height="6"/></g><circle cx="10" cy="27" r="2" fill="#4fd1b5"/><circle cx="16" cy="27" r="2" fill="#f2b632"/>',
  violin: '<path d="M32 10c-6 0-9 5-8 10 1 3-3 4-3 9 0 4 3 6 2 9-2 5 3 14 9 14s11-9 9-14c-1-3 2-5 2-9 0-5-4-6-3-9 1-5-2-10-8-10z" fill="#b4532a"/><path d="M32 2v40" stroke="#2a2d36" stroke-width="2.5"/><path d="M27 32h10" stroke="#2a2d36" stroke-width="2"/>',
  xylo: '<g fill="#c97a3a"><rect x="4" y="18" width="8" height="34" rx="2"/><rect x="14" y="20" width="8" height="30" rx="2"/><rect x="24" y="22" width="8" height="26" rx="2"/><rect x="34" y="24" width="8" height="22" rx="2"/><rect x="44" y="26" width="8" height="18" rx="2"/><rect x="54" y="28" width="7" height="14" rx="2"/></g><path d="M20 8l14 14" stroke="#2a2d36" stroke-width="2.5"/><circle cx="35" cy="23" r="3.5" fill="#e0457b"/>',
  triangel: '<path d="M32 10L54 50H10z" fill="none" stroke="#9aa3b2" stroke-width="4" stroke-linejoin="round"/><path d="M32 4v6" stroke="#5a6475" stroke-width="2"/>',
  pauke: '<ellipse cx="32" cy="22" rx="26" ry="8" fill="#f0e6d0"/><path d="M6 22c0 18 10 30 26 30s26-12 26-30c0 4.4-11.6 8-26 8S6 26.4 6 22z" fill="#c97a3a"/>'
};
const icon = (k, lab, s) => `<figure class="th-ic"><svg viewBox="0 0 64 60" width="${s || 64}" height="${(s || 64) * 0.94}" aria-hidden="true">${ICON[k] || ''}</svg>${lab ? `<figcaption>${lab}</figcaption>` : ''}</figure>`;
const row = (...x) => `<div class="th-row">${x.join('')}</div>`;

/* ================= Inhalt =================
   Jede Lektion: () => ({ t: Titel, pages: [{ h, x: Text-HTML (Absätze werden vorgelesen), fig, snd: [Hörbeispiele] }], quiz: [Fragen] })
   Frage: { q, o: [Antworten], a: Index der richtigen, w: Erklärung, fig?, snd? }  (o darf HTML/SVG sein) */
const p = (...a) => a.map(s => `<p data-read>${s}</p>`).join('');
const pS = (say, html) => `<p data-read data-say="${esc(say)}">${html}</p>`;
const box = (h) => `<div class="th-box" data-read>${h}</div>`;

const LESSONS = {};
/* Reihenfolge nach LehrplanPLUS Musik Realschule Bayern, 5.–7. Klasse (Martin 9.12.). g = Jahrgangsstufe, 0 = Extra zum eigenen Instrument.
   Die IDs bleiben gleich, damit gespeicherter Fortschritt (P.th.d[id]) erhalten bleibt. */
const TH_BLOCKS = [
  { g: 5, n: 'Klang und Töne', ids: ['l1', 'l2', 'l3', 'l4', 'l5', 'w1'] },
  { g: 5, n: 'Noten lesen', ids: ['l6', 'l7', 'l8', 'l8b', 'l8c', 'l9', 'l10', 'w2'] },
  { g: 5, n: 'Notenwerte und Pausen', ids: ['l11', 'l12', 'l13', 'l14', 'l15', 'w3'] },
  { g: 5, n: 'Takt und Dynamik', ids: ['l16', 'l17', 'l31', 'w4'] },
  { g: 5, n: 'Instrumente kennenlernen', ids: ['l45', 'l46', 'l47', 'l48', 'l49', 'w10'] },
  { g: 6, n: 'Vorzeichen und Tonleitern', ids: ['l21', 'l22', 'l23', 'l24', 'l32', 'w5'] },
  { g: 6, n: 'Stimme, Intervalle und Akkorde', ids: ['l42', 'l26', 'l27', 'w6'] },
  { g: 6, n: 'Das Sinfonieorchester', ids: ['l41', 'l44', 'l50', 'l51', 'l52', 'l53', 'w11'] },
  { g: 7, n: 'Akkorde, Takt und Rhythmus', ids: ['l28', 'l29', 'l25', 'l18', 'l19', 'l20', 'w7'] },
  { g: 7, n: 'Form und Gestaltung', ids: ['l35', 'l34', 'l33', 'l30', 'w9'] },
  { g: 7, n: 'Bandinstrumente', ids: ['l43', 'l54', 'l55', 'l56', 'l57', 'l58', 'w12'] },
  { g: 0, n: () => V({ sing: 'Meine Stimme', drum: 'Rund ums Schlagzeug', klav: 'Rund ums Klavier', blas: 'Rund ums Blasinstrument', band: 'Die Band', allg: 'Instrumente und Orchester', def: 'Mein Instrument' }), ids: ['l36', 'l37', 'l38', 'l39', 'l40', 'w8'] }
];
/* Musikgeschichte (Martin 9.12.) nutzt denselben Ablauf: MODE 'theo' | 'mg' tauscht nur die Blöcke, den Speicher und die Ansicht */
let MODE = 'theo', BLOCKS = TH_BLOCKS;
function setMode(m) { m = m === 'mg' ? 'mg' : 'theo'; MODE = m; BLOCKS = m === 'mg' ? MG_BLOCKS : TH_BLOCKS; }
const bName = b => typeof b.n === 'function' ? b.n() : b.n;
const gName = g => g ? g + '. Klasse' : 'Extra: ' + V({ sing: 'für Sängerinnen und Sänger', drum: 'fürs Schlagzeug', klav: 'fürs Klavier', blas: 'für Bläser', band: 'für die Band', allg: 'Instrumente', def: 'mein Instrument' });
const blockOf = id => BLOCKS.find(b => b.ids.includes(id));
/* Titel aller Lektionen (der Plan) – noch nicht gebaute Lektionen erscheinen als „kommt bald“ */
const TITLES = () => ({
  ...MG_T,
  l1: 'Ton, Klang, Geräusch – und Stille', l2: 'Hoch und tief', l3: 'Laut und leise', l4: 'Lang und kurz, Puls und Tempo',
  l5: V({ drum: 'Das Schlagzeug', klav: 'Die Geschichte des Klaviers', sing: 'Wie die Stimme funktioniert', blas: 'Blasinstrumente: Holz und Blech', band: 'Die Band und ihre Instrumente', allg: 'Die Instrumentenfamilien', def: 'Mein Instrument' }),
  l6: 'Die Geschichte der Notenschrift', l7: 'Fünf Linien: das Notensystem', l8: 'Der Violinschlüssel', l8b: 'Der Bassschlüssel', l8c: 'Der Schlagzeugschlüssel', l9: 'Die Notennamen',
  l10: V({ drum: 'Die Schlagzeugnotation', klav: 'Klaviernoten für zwei Hände', sing: 'Chornoten und Stimmlagen', blas: 'Noten für mein Blasinstrument', band: 'Akkorde und Tabulatur', allg: 'Oktaven und Hilfslinien', def: 'Noten für mein Instrument' }),
  l11: 'Ganze, Halbe und Viertel', l12: 'Achtel und Sechzehntel', l13: 'Die Pausen', l14: 'Punktierte Noten und Haltebogen',
  l15: V({ drum: 'Rhythmus am Schlagzeug: zählen und spielen', klav: 'Rhythmus mit beiden Händen', sing: 'Rhythmus mit Sprache und Bodypercussion', blas: 'Rhythmus mit der Zunge', band: 'Der Groove', allg: 'Rhythmus mit Orff-Instrumenten', def: 'Rhythmus auf meinem Instrument' }),
  l16: 'Takt und Taktstrich', l17: 'Der 4/4- und der 3/4-Takt', l18: 'Der 2/4- und der 6/8-Takt', l19: 'Der Auftakt', l20: 'Synkopen und Triolen',
  l21: 'Ganztöne und Halbtöne', l22: 'Die Vorzeichen: ♯, ♭ und ♮', l23: 'Die Dur-Tonleiter', l24: 'Die Moll-Tonleiter', l25: 'Tonarten und Quintenzirkel',
  l26: 'Intervalle: Abstände zwischen Tönen', l27: 'Dur- und Molldreiklang', l28: 'Akkordsymbole lesen', l29: 'Hauptstufen und Kadenz',
  l30: V({ drum: 'Schlagzeug und Harmonie: Song-Teile hören', klav: 'Begleiten mit Akkorden', sing: 'Mehrstimmig singen', blas: 'Harmonie im Bläsersatz', band: 'Akkordfolgen in Songs', allg: 'Melodie und Begleitung', def: 'Melodie und Begleitung' }),
  l31: 'Dynamik genauer: mp, sf und plötzliche Wechsel', l32: 'Tempobezeichnungen', l33: 'Artikulation: staccato, legato, Akzent', l34: 'Wiederholungszeichen und Wegweiser', l35: 'Formen: Strophe, Refrain, A-B-A und Rondo',
  l36: V({ sing: 'Atmung: Zwerchfell und Stütze', drum: 'Die Geschichte des Schlagzeugs', klav: 'Wie ein Klavier funktioniert', blas: 'Wie der Ton entsteht', band: 'Die Gitarre', allg: 'Die Streichinstrumente', def: '' }),
  l37: V({ sing: 'Atemübungen', drum: 'Stockhaltung und Sticking', klav: 'Sitzhaltung und Fingersatz', blas: 'Atmung und Stütze', band: 'Der E-Bass', allg: 'Holz- und Blechbläser', def: '' }),
  l38: V({ sing: 'Körperhaltung beim Singen', drum: 'Grundbeats: Rock und Pop', klav: 'Die Pedale', blas: 'Der Ansatz', band: 'Keyboard und Synthesizer', allg: 'Schlagwerk und Orff-Instrumente', def: '' }),
  l39: V({ sing: 'Einsingen: warum und wie', drum: 'Fills und Becken', klav: 'Berühmte Klaviermusik', blas: 'Transponierende Instrumente', band: 'Das Schlagzeug in der Band', allg: 'Die menschliche Stimme', def: '' }),
  l41: 'Das Sinfonieorchester und das Konzert', l42: 'Stimmlagen und Stimmwechsel', l43: 'Instrumente der Popmusik', l44: 'Streich- und Zupfinstrumente',
  l45: 'Wie Instrumente klingen', l46: 'Saiteninstrumente: zupfen, streichen, schlagen', l47: 'Blasinstrumente: Holz und Blech', l48: 'Schlaginstrumente und Orff-Instrumente', l49: 'Tasteninstrumente: Klavier, Orgel, Keyboard',
  l50: 'Die Holzbläser im Orchester', l51: 'Die Blechbläser im Orchester', l52: 'Pauken und Schlagwerk', l53: 'Dirigent, Partitur und Sitzordnung',
  l54: 'Das Schlagzeug in der Band', l55: 'Der E-Bass', l56: 'Gitarre und E-Gitarre', l57: 'Keyboard und Synthesizer', l58: 'Gesang, Mikrofon und Bühnentechnik',
  l40: V({ sing: 'Stimmpflege und Stimmbruch', drum: 'Schlagzeug in vielen Stilen', klav: 'Vom Klavier zum Keyboard', blas: 'Blasorchester und Bigband', band: 'Songform und Zusammenspiel', allg: 'Das Orchester und die Partitur', def: '' }),
  ...Object.fromEntries(BLOCKS.map(b => [b.ids[b.ids.length - 1], 'Wiederholung: ' + bName(b)]))
});

/* ---------- Lektion 1: Ton, Klang, Geräusch, Stille ---------- */
LESSONS.l1 = () => {
  const k = V({ drum: ['piano', 60, 'Klavier'], klav: ['piano', 60, 'Klavier'], sing: ['voice', 57, 'Stimme'], blas: ['trumpet', 60, 'Trompete'], band: ['egit', 52, 'E-Gitarre'], allg: ['violin', 67, 'Geige'], def: ['piano', 60, 'Klavier'] });
  const ger = V({ drum: ['sn', 'Snare-Trommel'], klav: ['noise', 'Rauschen'], sing: ['noise', 'Rauschen'], blas: ['noise', 'Rauschen'], band: ['hh', 'Hi-Hat'], allg: ['schellen', 'Schellenkranz'], def: ['noise', 'Rauschen'] });
  return {
    t: TITLES().l1,
    pages: [
      { h: 'Was hörst du?', x: p('Musik besteht aus Schall. Schall entsteht, wenn etwas schwingt: eine Saite, eine Trommel, die Luft in einer Flöte oder deine Stimmlippen im Hals.',
        'Die Schwingung schubst die Luft an. Die Luft trägt die Schwingung bis zu deinem Ohr – und du hörst etwas.') + box('Merke: Ohne Schwingung kein Schall – und ohne Schall keine Musik.'),
        fig: `<div class="th-wavebox">${wave('sine', { aria: 'Schwingung' })}</div><p class="th-cap">So kann man eine Schwingung aufzeichnen. Die Linie bewegt sich wie eine Welle.</p>`, snd: [S.one('Schwingung anhören', 'sine', 69, 1.5)] },
      { h: 'Der Ton', x: p('Ein <b>Ton</b> ist eine ganz gleichmäßige Schwingung. Er klingt rein und ein bisschen „langweilig“ – wie ein Piepton.',
        'Reine Töne kommen in der Natur fast nie vor. Man kann sie aber mit einer Stimmgabel oder einem Computer erzeugen.'),
        fig: wave('sine', { aria: 'gleichmäßige Welle' }), snd: [S.one('Reiner Ton', 'sine', 69, 1.5)] },
      { h: 'Der Klang', x: p('Fast alle Instrumente erzeugen <b>Klänge</b>. Ein Klang besteht aus einem Grundton und vielen leisen Obertönen, die mitschwingen.',
        'Die Obertöne geben jedem Instrument seine Klangfarbe. Darum klingt ein Ton auf dem Klavier anders als derselbe Ton auf der Trompete.'),
        fig: wave('complex', { aria: 'zusammengesetzte Welle' }), snd: [S.one('Klang: ' + k[2], k[0], k[1], 1.6), S.one('Zum Vergleich: reiner Ton', 'sine', k[1], 1.4)] },
      { h: 'Das Geräusch', x: p('Bei einem <b>Geräusch</b> schwingt alles durcheinander. Man kann keinen bestimmten Ton heraushören – zum Beispiel beim Rascheln, Rauschen oder Klatschen.',
        V({ drum: 'Viele Schlaginstrumente erzeugen Geräusche: Snare, Becken und Hi-Hat haben keinen genauen Ton. Trotzdem sind sie für die Musik sehr wichtig – sie machen den Rhythmus!', band: 'In der Band erzeugen das Schlagzeug und besonders die Becken viele Geräusche. Sie geben dem Song den Rhythmus.', allg: 'Viele Orff-Instrumente wie Schellenkranz, Rassel oder Holzblock erzeugen Geräusche. Sie sind toll für Rhythmus.', def: 'Auch Geräusche können Musik sein: Klatschen, Stampfen oder Schnipsen sind Bodypercussion.' })),
        fig: wave('noise', { aria: 'unregelmäßige Linie', dur: 0.6 }), snd: [S.hit('Geräusch: ' + ger[1], ger[0], 3, 0.45), S.hit('Klatschen', 'klatschen', 4, 0.5)] },
      { h: 'Die Stille', x: p('Auch <b>Stille</b> gehört zur Musik. Ohne Pausen wäre Musik wie ein Satz ohne Punkt und Komma.',
        'Probier es aus: Tippe auf „Stille anhören“ und sei drei Sekunden lang ganz leise. Was hörst du trotzdem?') + box('Merke: Ton (gleichmäßig) – Klang (Grundton mit Obertönen) – Geräusch (unregelmäßig) – Stille (Pause).'),
        fig: wave('flat', { aria: 'gerade Linie', still: true }), snd: [S.silence('Stille anhören (3 Sekunden)', 3)] }
    ],
    quiz: [
      { q: 'Wodurch entsteht Schall?', o: ['Durch Schwingungen', 'Durch Licht', 'Durch Wärme'], a: 0, w: 'Schall entsteht immer, wenn etwas schwingt.' },
      { q: 'Wie heißt eine ganz gleichmäßige Schwingung?', o: ['Ton', 'Geräusch', 'Takt'], a: 0, w: 'Ein Ton ist eine gleichmäßige Schwingung.' },
      { q: 'Was gibt einem Instrument seine Klangfarbe?', o: ['Die Obertöne', 'Die Farbe des Instruments', 'Die Lautstärke'], a: 0, w: 'Die leisen Obertöne machen den Unterschied zwischen Klavier, Trompete und Stimme.' },
      { q: 'Hör genau hin: Ist das ein Ton, ein Klang oder ein Geräusch?', snd: S.hit('Anhören', ger[0], 3, 0.45), o: ['Geräusch', 'Ton', 'Klang'], a: 0, w: 'Man kann keinen bestimmten Ton heraushören – also ein Geräusch.' },
      { q: 'Hör genau hin: Ist das ein reiner Ton oder ein Klang?', snd: S.one('Anhören', k[0], k[1], 1.5), o: ['Klang', 'Reiner Ton'], a: 0, w: 'Das war ' + (k[2] === 'Stimme' ? 'eine Stimme' : 'ein Instrument (' + k[2] + ')') + ' – mit vielen Obertönen, also ein Klang.' },
      { q: 'Welche Linie zeigt ein Geräusch?', o: [wave('noise', { still: true, h: 50 }), wave('sine', { still: true, h: 50 }), wave('complex', { still: true, h: 50 })], a: 0, w: 'Beim Geräusch schwingt alles unregelmäßig durcheinander.' },
      { q: 'Gehört Stille zur Musik?', o: ['Ja, Pausen sind wichtig', 'Nein, Musik ist nie still'], a: 0, w: 'Pausen gliedern die Musik wie Punkt und Komma einen Satz.' },
      { q: V({ drum: 'Welches Schlagzeug-Instrument erzeugt eher ein Geräusch als einen Ton?', def: 'Was erzeugt eher ein Geräusch als einen Ton?' }), o: V({ drum: ['Das Becken', 'Ein Klavier', 'Eine Flöte'], def: ['Ein Schellenkranz', 'Eine Flöte', 'Eine Stimmgabel'] }), a: 0, w: 'Becken und Schellen schwingen unregelmäßig – man hört keinen genauen Ton.' }
    ]
  };
};

/* ---------- Lektion 2: Hoch und tief ---------- */
LESSONS.l2 = () => {
  const pair = V({
    drum: { hi: ['Tom 1 (klein)', 't1'], lo: ['Stand-Tom (groß)', 'ft'], txt: 'Am Schlagzeug klingt die kleine Tom höher als die große Stand-Tom. Die Bass Drum ist die tiefste Trommel. Kleine Trommeln schwingen schneller, große langsamer.', ic: ['drum', 'drum'] },
    klav: { hi: ['rechts auf der Klaviatur', 84], lo: ['links auf der Klaviatur', 36], txt: 'Auf dem Klavier ist es ganz einfach: Rechts liegen die hohen Töne, links die tiefen. Die tiefen Saiten im Klavier sind lang und dick, die hohen kurz und dünn.', ic: ['piano', 'piano'] },
    sing: { hi: ['Sopran (hohe Stimme)', 76], lo: ['Bass (tiefe Stimme)', 45], txt: 'Bei Stimmen gibt es hohe und tiefe: Sopran ist die höchste Frauen- und Kinderstimme, Bass die tiefste Männerstimme. Kurze, dünne Stimmlippen klingen höher, lange, dicke tiefer.', ic: ['voice', 'voice'] },
    blas: { hi: ['Querflöte (hoch)', 84], lo: ['Tenorhorn (tief)', 46], txt: 'Bei Blasinstrumenten gilt: Je länger das Rohr, desto tiefer der Ton. Die kleine Querflöte klingt hoch, das große Tenorhorn tief – und die riesige Tuba noch tiefer.', ic: ['flute', 'horn'] },
    band: { hi: ['E-Gitarre (hoch)', 76], lo: ['E-Bass (tief)', 33], txt: 'In der Band spielt der E-Bass die tiefen Töne, die Gitarre spielt höher. Die Saiten des Basses sind länger und dicker – darum klingen sie tiefer.', ic: ['guitar', 'bass'] },
    allg: { hi: ['Glockenspiel (hoch)', 88], lo: ['Pauke (tief)', 41], txt: 'Kleine Instrumente klingen meist hoch, große tief: Das Glockenspiel hat kurze Plättchen und klingt hoch, die große Pauke klingt tief. Bei der Geige und dem Kontrabass ist es genauso.', ic: ['xylo', 'pauke'] },
    def: {}
  });
  const hiS = AR() === 'drum' ? S.hit(pair.hi[0], pair.hi[1], 3, 0.4) : S.one(pair.hi[0], AR() === 'allg' ? 'glock' : AR() === 'blas' ? 'flute' : AR() === 'band' ? 'egit' : MEL(), pair.hi[1], 1.3);
  const loS = AR() === 'drum' ? S.hit(pair.lo[0], pair.lo[1], 3, 0.4) : S.one(pair.lo[0], AR() === 'allg' ? 'pauke' : AR() === 'blas' ? 'horn' : AR() === 'band' ? 'bass' : MEL(), pair.lo[1], 1.3);
  const upNotes = [60, 62, 64, 65, 67, 69, 71, 72], ladder = staffLadder();
  const qa = Math.random() < 0.5, m1 = 60 + Math.floor(Math.random() * 8), m2 = qa ? m1 + 5 + Math.floor(Math.random() * 4) : m1 - 5 - Math.floor(Math.random() * 4);
  return {
    t: TITLES().l2,
    pages: [
      { h: 'Hohe und tiefe Töne', x: p('Töne können <b>hoch</b> oder <b>tief</b> sein. Das nennt man die <b>Tonhöhe</b>.',
        'Ein hoher Ton schwingt schnell, ein tiefer Ton schwingt langsam. Schau dir die beiden Wellen an: Oben schwingt es schnell (hoch), unten langsam (tief).'),
        fig: `<p class="th-cap">hoch – schnelle Schwingung</p>${wave('sine', { per: 18, dur: 0.8, aria: 'schnelle Welle', col: '#e0457b' })}<p class="th-cap">tief – langsame Schwingung</p>${wave('sine', { per: 90, dur: 3, aria: 'langsame Welle', col: '#2f6fb5' })}`,
        snd: [S.one('Hoher Ton', 'sine', 84, 1.2), S.one('Tiefer Ton', 'sine', 45, 1.2)] },
      { h: 'Wie schnell schwingt es?', x: p('Wie oft etwas in einer Sekunde schwingt, misst man in <b>Hertz</b> (Hz).',
        'Der Ton a’, nach dem sich ein Orchester stimmt, schwingt 440-mal in jeder Sekunde: 440 Hertz. Das a eine Oktave tiefer schwingt nur halb so schnell: 220 Hertz.',
        'Unsere Ohren hören ungefähr von 20 Hertz (sehr tief, man spürt es fast nur noch im Bauch) bis 20.000 Hertz (ein ganz hohes Pfeifen).') + box('Merke: schnelle Schwingung = hoher Ton, langsame Schwingung = tiefer Ton.'),
        fig: `<div class="th-hz"><div><b>440 Hz</b><span>a’ – Stimmton</span></div><div><b>220 Hz</b><span>a – eine Oktave tiefer</span></div><div><b>110 Hz</b><span>A – noch eine Oktave tiefer</span></div></div>`,
        snd: [S.seq('440 – 220 – 110 Hertz', 'sine', [[69, 1.5], [57, 1.5], [45, 1.5]], 80)] },
      { h: V({ drum: 'Hoch und tief am Schlagzeug', klav: 'Hoch und tief am Klavier', sing: 'Hohe und tiefe Stimmen', blas: 'Hoch und tief bei Blasinstrumenten', band: 'Hoch und tief in der Band', allg: 'Hoch und tief bei Instrumenten', def: 'Hoch und tief' }), x: p(pair.txt),
        fig: AR() === 'klav' ? keyboard({ from: 36, to: 84, ww: 9, wh: 60 }) + '<div class="th-lr"><span>← tief</span><span>hoch →</span></div>' : AR() === 'drum' ? '<div class="th-kitbox" id="thKit"></div>' : row(icon(pair.ic[0], pair.hi[0]), icon(pair.ic[1], pair.lo[0], 84)),
        snd: [hiS, loS], kit: AR() === 'drum' },
      { h: 'Melodien gehen auf und ab', x: p('In einer Melodie steigen die Töne nach oben oder fallen nach unten. Wenn Töne aufwärts gehen, klingt es oft spannend oder fröhlich. Abwärts klingt es oft ruhiger.',
        'In den Noten sieht man das sofort: Hohe Töne stehen weiter oben, tiefe weiter unten. Hör zu und schau, wie der Punkt mitwandert.'),
        fig: ladder.svg, snd: [S.seq('Aufwärts (' + MELN() + ')', MEL(), upNotes.map(m => [m, 1]), 110, ladder.hl), S.seq('Abwärts (' + MELN() + ')', MEL(), upNotes.slice().reverse().map(m => [m, 1]), 110, i => ladder.hl(i < 0 ? -1 : 7 - i))] }
    ],
    quiz: [
      { q: 'Ein hoher Ton schwingt …', o: ['schnell', 'langsam', 'gar nicht'], a: 0, w: 'Hohe Töne schwingen schnell, tiefe langsam.' },
      { q: 'In welcher Einheit misst man, wie schnell etwas schwingt?', o: ['Hertz', 'Meter', 'Kilogramm'], a: 0, w: 'Hertz (Hz) = Schwingungen pro Sekunde.' },
      { q: 'Wie viele Hertz hat der Stimmton a’?', o: ['440 Hz', '44 Hz', '4400 Hz'], a: 0, w: 'Das a’ schwingt 440-mal pro Sekunde.' },
      { q: 'Hör zu: Ist der zweite Ton höher oder tiefer als der erste?', snd: S.seq('Anhören', MEL(), [[m1, 1], [m2, 1.5]], 70), o: ['höher', 'tiefer'], a: qa ? 0 : 1, w: qa ? 'Der zweite Ton war höher.' : 'Der zweite Ton war tiefer.' },
      { q: 'Hör zu: Geht die Melodie nach oben oder nach unten?', snd: S.seq('Anhören', MEL(), [[67, 1], [65, 1], [64, 1], [62, 1], [60, 2]], 110), o: ['nach unten', 'nach oben'], a: 0, w: 'Die Töne wurden immer tiefer – die Melodie ging abwärts.' },
      { q: V({ drum: 'Welche Trommel klingt am tiefsten?', klav: 'Wo liegen auf dem Klavier die tiefen Töne?', sing: 'Welche Stimme ist die tiefste?', blas: 'Welches Instrument klingt tiefer?', band: 'Welches Instrument spielt in der Band die tiefsten Töne?', allg: 'Welches Instrument klingt tiefer?' }),
        o: V({ drum: ['Bass Drum', 'Snare', 'Tom 1'], klav: ['links', 'rechts', 'in der Mitte'], sing: ['Bass', 'Sopran', 'Alt'], blas: ['Tenorhorn', 'Querflöte', 'Trompete'], band: ['E-Bass', 'E-Gitarre', 'Gesang'], allg: ['Pauke', 'Glockenspiel', 'Triangel'] }), a: 0,
        w: V({ drum: 'Die Bass Drum ist die größte Trommel – sie klingt am tiefsten.', klav: 'Links tief, rechts hoch.', sing: 'Der Bass ist die tiefste Männerstimme.', blas: 'Das Tenorhorn hat das längere Rohr – es klingt tiefer.', band: 'Der E-Bass spielt die tiefen Töne.', allg: 'Die große Pauke klingt tief.' }) },
      { q: 'Welcher Ton steht in den Noten höher?', fig: staff({ w: 200, clef: 'g', notes: [{ n: 'e4', lab: 'A' }, { n: 'd5', lab: 'B' }] }), o: ['Ton B', 'Ton A'], a: 0, w: 'Ton B steht weiter oben im Notensystem – also klingt er höher.' },
      { q: 'Je länger eine Saite oder ein Rohr, desto …', o: ['tiefer der Ton', 'höher der Ton', 'lauter der Ton'], a: 0, w: 'Lange Saiten und Rohre schwingen langsamer – der Ton wird tiefer.' }
    ]
  };
};
function staffLadder() {
  const ns = ['c4', 'd4', 'e4', 'f4', 'g4', 'a4', 'h4', 'c5'];
  const svg = staff({ w: 340, clef: 'g', notes: ns.map(n => ({ n, lab: DE(n) })), cls: 'th-ladder' });
  return { svg, hl: i => { document.querySelectorAll('.th-ladder .th-n').forEach((g, j) => g.classList.toggle('th-on', j === i)); } };
}

/* ---------- Lektion 3: Laut und leise ---------- */
LESSONS.l3 = () => {
  const inst = MEL(), m = AR() === 'band' ? 57 : AR() === 'sing' ? 62 : 67, dr = AR() === 'drum';
  const lv = [0.15, 0.4, 0.7, 1.1], ln = ['pianissimo (pp)', 'piano (p)', 'mezzoforte (mf)', 'forte (f)'];
  const qa = Math.random() < 0.5;
  const tone = (v, l) => dr ? S.hit(l, 'sn', 4, 0.35, v) : S.one(l, inst, m, 1.2, v);
  const cresc = dr ? { l: 'Crescendo (Trommelwirbel)', f: (t, at) => { for (let i = 0; i < 32; i++) P('sn', t + i * 0.09, 0.08 + i * 0.035); at(0, () => hairpin(true)); return 3.5; } }
    : { l: 'Crescendo (immer lauter)', f: (t, at) => { for (let i = 0; i < 8; i++) I(inst, [60, 62, 64, 65, 67, 69, 71, 72][i] + (AR() === 'band' ? -12 : 0), t + i * 0.4, 0.36, 0.12 + i * 0.13); at(0, () => hairpin(true)); return 3.6; } };
  const decresc = dr ? { l: 'Decrescendo', f: (t, at) => { for (let i = 0; i < 32; i++) P('sn', t + i * 0.09, 1.2 - i * 0.035); at(0, () => hairpin(false)); return 3.5; } }
    : { l: 'Decrescendo (immer leiser)', f: (t, at) => { for (let i = 0; i < 8; i++) I(inst, [72, 71, 69, 67, 65, 64, 62, 60][i] + (AR() === 'band' ? -12 : 0), t + i * 0.4, 0.36, 1.05 - i * 0.13); at(0, () => hairpin(false)); return 3.6; } };
  return {
    t: TITLES().l3,
    pages: [
      { h: 'Lautstärke', x: p('Musik kann <b>laut</b> oder <b>leise</b> sein. Bei einer lauten Schwingung schwingt etwas weit hin und her, bei einer leisen nur ein kleines bisschen.',
        'Die Tonhöhe bleibt dabei gleich! Ein Ton kann hoch und leise oder tief und laut sein.'),
        fig: `<p class="th-cap">leise – kleine Schwingung</p>${wave('sine', { amp: 0.25, per: 40, aria: 'kleine Welle' })}<p class="th-cap">laut – große Schwingung</p>${wave('sine', { amp: 0.95, per: 40, aria: 'große Welle' })}`,
        snd: [tone(0.2, 'Leise'), tone(1.1, 'Laut')] },
      { h: 'Die Zeichen für die Lautstärke', x: p('Musiker schreiben die Lautstärke mit italienischen Wörtern in die Noten. Das nennt man <b>Dynamik</b>.') +
        pS('p heißt piano, also leise. f heißt forte, also laut. m f heißt mezzoforte, also mittellaut. p p heißt pianissimo, sehr leise. f f heißt fortissimo, sehr laut.', '<b>p</b> = piano (leise), <b>f</b> = forte (laut), <b>mf</b> = mezzoforte (mittellaut), <b>pp</b> = pianissimo (sehr leise), <b>ff</b> = fortissimo (sehr laut).') +
        (AR() === 'klav' ? p('Das Klavier hat seinen Namen von diesen Wörtern: Es hieß früher „Pianoforte“, weil man darauf leise und laut spielen kann.') : ''),
        fig: `<div class="th-dyn">${['pp', 'p', 'mf', 'f', 'ff'].map((d, i) => `<span style="font-size:${18 + i * 7}px">${d}</span>`).join('')}</div>`,
        snd: lv.map((v, i) => tone(v, ln[i])) },
      { h: 'Immer lauter, immer leiser', x: p('Die Lautstärke kann sich auch langsam verändern.') + pS('Crescendo heißt: immer lauter werden. Decrescendo heißt: immer leiser werden. In den Noten sieht das aus wie eine Gabel, die sich öffnet oder schließt.', '<b>crescendo</b> (cresc.) = immer lauter werden. <b>decrescendo</b> (decresc.) = immer leiser werden. In den Noten sieht das aus wie eine Gabel: &lt; (lauter) und &gt; (leiser).') + box('Merke: p = leise, f = laut, &lt; crescendo = lauter werden, &gt; decrescendo = leiser werden.'),
        fig: `<svg class="th-svg" viewBox="0 0 300 70" role="img" aria-label="Gabel für crescendo"><g id="thHair"><path class="th-st" d="M20 35 L280 15 M20 35 L280 55" style="stroke-width:3"/></g><text class="th-dynt" x="6" y="64">p</text><text class="th-dynt" x="276" y="64">f</text></svg>`,
        snd: [cresc, decresc] }
    ],
    quiz: [
      { q: 'Was bedeutet „forte“ (f)?', o: ['laut', 'leise', 'schnell'], a: 0, w: 'forte = laut.' },
      { q: 'Was bedeutet „piano“ (p)?', o: ['leise', 'laut', 'langsam'], a: 0, w: 'piano = leise.' },
      { q: 'Welches Zeichen ist am leisesten?', o: ['pp', 'mf', 'ff'], a: 0, w: 'pp = pianissimo = sehr leise.' },
      { q: 'Was bedeutet crescendo?', o: ['immer lauter werden', 'immer leiser werden', 'immer schneller werden'], a: 0, w: 'crescendo = lauter werden.' },
      { q: 'Hör zu: Wird es lauter oder leiser?', snd: qa ? cresc : decresc, o: ['lauter', 'leiser'], a: qa ? 0 : 1, w: qa ? 'Es wurde immer lauter – crescendo.' : 'Es wurde immer leiser – decrescendo.' },
      { q: 'Wenn ein Ton lauter wird, wird er dann auch höher?', o: ['Nein, nur die Schwingung wird größer', 'Ja, immer'], a: 0, w: 'Lautstärke und Tonhöhe sind zwei verschiedene Dinge.' },
      { q: 'Welches Zeichen bedeutet „leiser werden“?', o: ['&gt; (Gabel schließt sich)', '&lt; (Gabel öffnet sich)', 'ff'], a: 0, w: 'Die Gabel, die sich schließt, heißt decrescendo.' },
      { q: 'Aus welcher Sprache kommen die Lautstärke-Zeichen?', o: ['Italienisch', 'Englisch', 'Französisch'], a: 0, w: 'Viele Musik-Wörter sind italienisch.' }
    ]
  };
};
function hairpin(open) { const h = $('#thHair path'); if (h) h.setAttribute('d', open ? 'M20 35 L280 15 M20 35 L280 55' : 'M20 15 L280 35 M20 55 L280 35'); const g = $('#thHair'); if (g) { g.classList.remove('th-grow'); void g.getBoundingClientRect(); g.classList.add('th-grow'); } }

/* ---------- Lektion 4: Lang und kurz, Puls und Tempo ---------- */
LESSONS.l4 = () => {
  const dr = AR() === 'drum', inst = MEL(), m = AR() === 'band' ? 55 : 67;
  const beat = (l, bpm, n, k) => ({ l, f: (t, at) => { const b = 60 / bpm; for (let i = 0; i < n; i++) { P(k || (dr ? 'bd' : AR() === 'allg' ? 'handtrommel' : 'click'), t + i * b, i % 4 === 0 ? 1.2 : 0.9); at(i * b, () => pulse()); } return n * b + 0.4; } });
  const qa = Math.random() < 0.5;
  return {
    t: TITLES().l4,
    pages: [
      { h: 'Lang und kurz', x: p('Töne können <b>lang</b> oder <b>kurz</b> sein. Das nennt man die <b>Tondauer</b>.',
        'Aus langen und kurzen Tönen entsteht der Rhythmus. Später lernst du, wie man die Dauer mit verschiedenen Noten aufschreibt.'),
        fig: `<div class="th-bars"><span style="width:90%">lang</span><span style="width:45%">mittel</span><span style="width:20%">kurz</span><span style="width:20%">kurz</span></div>`,
        snd: dr ? [S.hit('Kurz: Snare', 'sn', 4, 0.3), S.hit('Lang: Becken', 'cr', 1, 2.5)] : [S.seq('Lang – kurz – kurz – lang', inst, [[m, 2], [m, 0.5], [m, 0.5], [m, 2]], 90)] },
      { h: 'Der Puls', x: p('Musik hat fast immer einen gleichmäßigen Schlag, wie dein Herz: den <b>Puls</b> (man sagt auch Grundschlag oder Beat).',
        'Wenn du zur Musik mitklatschst oder mit dem Fuß wippst, folgst du dem Puls. Klatsch einfach mit!'),
        fig: `<div class="th-heart" id="thHeart"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#e0457b" d="M12 21s-7.5-4.6-10-9.2C.3 8.4 2.2 4 6.2 4c2.4 0 3.8 1.4 5.8 3.5C14 5.4 15.4 4 17.8 4c4 0 5.9 4.4 4.2 7.8C19.5 16.4 12 21 12 21z"/></svg></div>`,
        snd: [beat('Puls zum Mitklatschen', 90, 12)] },
      { h: 'Das Tempo', x: p('Das <b>Tempo</b> sagt, wie schnell der Puls ist. Man misst es in Schlägen pro Minute, englisch „beats per minute“ (BPM).',
        '60 BPM ist genau ein Schlag pro Sekunde – ruhig wie der Sekundenzeiger einer Uhr. 120 BPM ist doppelt so schnell, wie beim Marschieren.',
        'Ein <b>Metronom</b> hilft beim Üben: Es tickt gleichmäßig im eingestellten Tempo.'),
        fig: `<div class="th-metro"><svg viewBox="0 0 100 120" aria-hidden="true"><path d="M30 110 L50 10 L70 110z" fill="#c97a3a"/><g class="th-pend"><line x1="50" y1="100" x2="50" y2="22" stroke="#2a2d36" stroke-width="3"/><rect x="44" y="42" width="12" height="10" fill="#2a2d36"/></g></svg></div>`,
        snd: [beat('Langsam: 60 BPM', 60, 6), beat('Mittel: 90 BPM', 90, 8), beat('Schnell: 140 BPM', 140, 12)] },
      { h: 'Puls und Rhythmus', x: p('Der Puls bleibt immer gleich. Der <b>Rhythmus</b> spielt darüber lange und kurze Töne. Hör dir an, wie beides zusammenklingt.') + box('Merke: Tondauer = lang oder kurz. Puls = gleichmäßiger Grundschlag. Tempo = wie schnell der Puls ist (BPM).'),
        fig: `<div class="th-bars"><span style="width:100%" class="th-pulsebar">Puls: ● ● ● ● ● ● ● ●</span><span style="width:100%">Rhythmus: ▬▬ ● ● ▬▬ ● ● ● ● ▬▬</span></div>`,
        snd: [dr ? S.grid('Puls (Bass Drum) + Rhythmus (Snare)', { bd: 'x...x...x...x...', sn: 'x.......x.x.x...' }, 90, 2) : { l: 'Puls + Rhythmus', f: t => { const b = 60 / 96; for (let i = 0; i < 8; i++) P('click', t + i * b, 0.7); [[0, 2], [2, 1], [3, 1], [4, 2], [6, 0.5], [6.5, 0.5], [7, 1]].forEach(([x, l]) => I(inst, m, t + x * b, l * b * 0.9)); return 8 * b + 0.5; } }] }
    ],
    quiz: [
      { q: 'Wie nennt man den gleichmäßigen Grundschlag der Musik?', o: ['Puls', 'Melodie', 'Klangfarbe'], a: 0, w: 'Der Puls (Beat) ist der gleichmäßige Schlag.' },
      { q: 'Was sagt das Tempo?', o: ['Wie schnell die Musik ist', 'Wie laut die Musik ist', 'Wie hoch die Musik ist'], a: 0, w: 'Tempo = Geschwindigkeit.' },
      { q: 'Was bedeutet 60 BPM?', o: ['60 Schläge pro Minute', '60 Töne pro Sekunde', '60 Minuten lang'], a: 0, w: 'BPM = beats per minute. 60 BPM = ein Schlag pro Sekunde.' },
      { q: 'Hör zu: Welches Tempo ist schneller?', snd: { l: 'Anhören', f: t => { const a = qa ? 70 : 130, b = qa ? 130 : 70; for (let i = 0; i < 4; i++) P('click', t + i * 60 / a, 0.9); const t2 = t + 4 * 60 / a + 0.8; for (let i = 0; i < 4; i++) P('clickA', t2 + i * 60 / b, 0.9); return (t2 - t) + 4 * 60 / b + 0.3; } }, o: ['das zweite', 'das erste'], a: qa ? 0 : 1, w: qa ? 'Das zweite war schneller.' : 'Das erste war schneller.' },
      { q: 'Welches Gerät tickt gleichmäßig im eingestellten Tempo?', o: ['Metronom', 'Mikrofon', 'Verstärker'], a: 0, w: 'Das Metronom gibt den Puls vor.' },
      { q: 'Was ist der Unterschied zwischen Puls und Rhythmus?', o: ['Der Puls bleibt gleich, der Rhythmus hat lange und kurze Töne', 'Es gibt keinen Unterschied', 'Der Rhythmus ist immer schneller als der Puls'], a: 0, w: 'Puls = gleichmäßig, Rhythmus = Muster aus langen und kurzen Tönen.' },
      { q: 'Wie heißt die Länge eines Tons?', o: ['Tondauer', 'Tonhöhe', 'Tonstärke'], a: 0, w: 'Tondauer = wie lang ein Ton klingt.' }
    ]
  };
};
function pulse() { const h = $('#thHeart'); if (h) { h.classList.remove('th-beat'); void h.offsetWidth; h.classList.add('th-beat'); } }

/* ---------- Lektion 5: Mein Instrument (je Bereich) ---------- */
LESSONS.l5 = () => ({ drum: l5drum, klav: l5klav, sing: l5sing, blas: l5blas, band: l5band, allg: l5allg }[AR()] || l5allg)();
function l5drum() {
  const parts = [['bd', 'Bass Drum', 'Die große Trommel am Boden. Du spielst sie mit dem rechten Fuß über eine Fußmaschine. Sie klingt tief: „Bumm“.'],
    ['sn', 'Snare', 'Die kleine Trommel zwischen deinen Knien. Unten liegen Metallspiralen (Schnarrteppich) – darum klingt sie hell und knackig: „Tschak“.'],
    ['hh', 'Hi-Hat', 'Zwei Becken übereinander. Mit dem linken Fuß öffnest und schließt du sie. Geschlossen klingt sie kurz „tz“, offen lang „tsss“.'],
    ['t1', 'Toms', 'Trommeln in verschiedenen Größen: kleine Toms klingen höher, die große Stand-Tom tief. Man braucht sie oft für Fills (kleine Überleitungen).'],
    ['cr', 'Becken', 'Crash-Becken für laute Akzente, Ride-Becken für gleichmäßige Schläge.']];
  return { t: TITLES().l5,
    pages: [
      { h: 'Das Schlagzeug', x: p('Das <b>Schlagzeug</b> (englisch Drumset) besteht aus mehreren Trommeln und Becken. Eine Person spielt alles gleichzeitig – mit zwei Händen und zwei Füßen!',
        'Tippe die Teile unten an und hör, wie sie klingen.'), fig: '<div class="th-kitbox" id="thKit"></div>', kit: true, snd: [] },
      ...parts.map(([k, n, x]) => ({ h: n, x: p(x), fig: '<div class="th-kitbox" id="thKit"></div>', kit: k, snd: [S.hit(n + ' anhören', k, k === 'cr' ? 1 : 4, k === 'cr' ? 2 : 0.35)] })),
      { h: 'Alle zusammen: ein Beat', x: p('Wenn Bass Drum, Snare und Hi-Hat zusammen spielen, entsteht ein <b>Beat</b>. Die Bass Drum spielt meist auf 1 und 3, die Snare auf 2 und 4, die Hi-Hat gleichmäßig dazwischen.') +
        box('Merke: Bass Drum = Fuß, tief. Snare = hell und knackig. Hi-Hat = zwei Becken mit Fußpedal. Toms = für Fills. Becken = Akzente.'),
        fig: '<div class="th-kitbox" id="thKit"></div>', kit: true, snd: [S.grid('Rock-Beat anhören', { hh: 'x.x.x.x.x.x.x.x.', sn: '....x.......x...', bd: 'x.......x.......' }, 92, 4, null)] }
    ],
    quiz: [
      { q: 'Womit spielt man die Bass Drum?', o: ['Mit dem Fuß', 'Mit der linken Hand', 'Mit einem Bogen'], a: 0, w: 'Die Bass Drum spielt man mit dem Fuß über eine Fußmaschine.' },
      { q: 'Warum klingt die Snare so knackig?', o: ['Wegen der Metallspiralen unten', 'Weil sie aus Holz ist', 'Weil sie so groß ist'], a: 0, w: 'Der Schnarrteppich (Metallspiralen) macht den typischen Klang.' },
      { q: 'Was ist die Hi-Hat?', o: ['Zwei Becken übereinander mit Fußpedal', 'Die größte Trommel', 'Ein Hut für Schlagzeuger'], a: 0, w: 'Die Hi-Hat besteht aus zwei Becken, die man mit dem Fuß öffnet und schließt.' },
      { q: 'Hör zu: Welches Instrument ist das?', snd: S.hit('Anhören', 'bd', 4, 0.5), o: ['Bass Drum', 'Hi-Hat', 'Crash-Becken'], a: 0, w: 'Tief und dumpf – die Bass Drum.' },
      { q: 'Hör zu: Welches Instrument ist das?', snd: S.hit('Anhören', 'hh', 8, 0.25), o: ['Hi-Hat', 'Bass Drum', 'Stand-Tom'], a: 0, w: 'Kurz und hell – die geschlossene Hi-Hat.' },
      { q: 'Welche Tom klingt am tiefsten?', o: ['Die Stand-Tom', 'Die kleinste Tom', 'Alle gleich'], a: 0, w: 'Die große Stand-Tom klingt am tiefsten.' },
      { q: 'Wofür braucht man die Toms oft?', o: ['Für Fills (Überleitungen)', 'Zum Stimmen', 'Für die Melodie'], a: 0, w: 'Fills auf den Toms führen zum nächsten Teil des Songs.' },
      { q: 'Wo spielt die Snare in einem einfachen Rock-Beat?', o: ['Auf 2 und 4', 'Auf 1 und 3', 'Auf jedem Achtel'], a: 0, w: 'Die Snare spielt auf 2 und 4, die Bass Drum auf 1 und 3.' }
    ] };
}
function l5klav() {
  return { t: TITLES().l5,
    pages: [
      { h: 'Vor dem Klavier: Saiteninstrumente mit Tasten', x: p('Das Klavier ist eigentlich ein <b>Saiteninstrument</b>: Drinnen sind über 200 Saiten gespannt. Die Tasten bewegen nur kleine Hämmerchen.',
        'Schon im Mittelalter gab es Instrumente mit Tasten, zum Beispiel die Orgel. Sie hat keine Saiten, sondern Pfeifen, durch die Luft strömt.'), fig: row(icon('piano', 'Tasteninstrument', 90)), snd: [S.seq('Orgel', 'organ', [[60, 1], [64, 1], [67, 1], [72, 2]], 90)] },
      { h: 'Clavichord und Cembalo', x: p('Um 1400 erfand man das <b>Clavichord</b>: Ein kleines Metallplättchen drückt gegen die Saite. Es klingt sehr leise.',
        'Das <b>Cembalo</b> (ab etwa 1500) zupft die Saiten mit kleinen Federkielen an – wie eine Gitarre mit Tasten. Es klingt hell und klar, aber man kann nicht leise und laut spielen.'),
        fig: '<div class="th-anim th-pluck"><svg viewBox="0 0 300 120" role="img" aria-label="Cembalo zupft die Saite"><line x1="10" y1="60" x2="290" y2="60" class="th-string"/><g class="th-jack"><rect x="140" y="64" width="12" height="50" fill="#c97a3a"/><path d="M146 64 l10 -10" stroke="#2a2d36" stroke-width="3"/></g></svg></div>',
        snd: [S.seq('Cembalo', 'cembalo', [[60, 0.5], [64, 0.5], [67, 0.5], [72, 0.5], [67, 0.5], [64, 0.5], [60, 1]], 100)] },
      { h: 'Die Erfindung des Klaviers', x: p('Um <b>1700</b> baute der Italiener <b>Bartolomeo Cristofori</b> in Florenz ein neues Instrument: Kleine <b>Hämmerchen</b> schlagen gegen die Saiten und springen sofort zurück.',
        'Jetzt konnte man leise (piano) und laut (forte) spielen – je nachdem, wie fest man die Taste drückt. Darum hieß das Instrument „Pianoforte“. Heute sagen wir kurz Piano oder Klavier.'),
        fig: '<div class="th-anim"><svg viewBox="0 0 300 130" role="img" aria-label="Hammer schlägt gegen die Saite"><line x1="10" y1="30" x2="290" y2="30" class="th-string th-vib"/><g class="th-hammer"><rect x="146" y="38" width="8" height="70" fill="#c97a3a"/><rect x="134" y="34" width="32" height="16" rx="7" fill="#f0e6d0" stroke="#2a2d36"/></g><rect x="60" y="108" width="180" height="14" rx="3" fill="#fff" stroke="#2a2d36"/></svg></div>',
        snd: [{ l: 'Piano und forte', f: t => { [60, 64, 67].forEach((m, i) => I('piano', m, t + i * 0.5, 0.5, 0.25)); [60, 64, 67].forEach((m, i) => I('piano', m, t + 1.8 + i * 0.5, 0.5, 1.2)); return 3.6; } }] },
      { h: 'Mozart, Beethoven und das Hammerklavier', x: p('Komponisten wie <b>Wolfgang Amadeus Mozart</b> (1756–1791) und <b>Ludwig van Beethoven</b> (1770–1827) spielten auf dem Hammerklavier und schrieben viele Stücke dafür.',
        'Im 19. Jahrhundert wurde das Klavier größer und lauter: Es bekam einen Rahmen aus Eisen und 88 Tasten. Es gibt zwei Formen: den liegenden <b>Flügel</b> und das aufrechte <b>Klavier</b> (Pianino) für zu Hause.'),
        fig: keyboard({ from: 60, to: 76, labels: true }), snd: [S.seq('Für Elise (Beethoven, Anfang)', 'piano', [[76, 0.5], [75, 0.5], [76, 0.5], [75, 0.5], [76, 0.5], [71, 0.5], [74, 0.5], [72, 0.5], [69, 1.5]], 110)] },
      { h: 'Heute: Digitalpiano und Keyboard', x: p('Seit etwa 50 Jahren gibt es elektronische Instrumente: Das <b>E-Piano</b>, das <b>Digitalpiano</b> und das <b>Keyboard</b>. Sie haben keine Saiten, sondern spielen aufgenommene oder berechnete Klänge ab.',
        'Ein Klavier hat 88 Tasten: 52 weiße und 36 schwarze. Keyboards haben oft weniger, zum Beispiel 61.') + box('Merke: Orgel → Clavichord → Cembalo (zupft) → um 1700 Pianoforte von Cristofori (Hämmerchen, leise und laut) → Flügel und Klavier → Digitalpiano und Keyboard.'),
        fig: row(icon('piano', 'Flügel / Klavier'), icon('keys', 'Keyboard')), snd: [S.seq('E-Piano', 'epiano', [[60, 1], [64, 1], [67, 1], [[60, 64, 67, 71], 2]], 90)] }
    ],
    quiz: [
      { q: 'Wer erfand um 1700 das Klavier mit Hämmerchen?', o: ['Bartolomeo Cristofori', 'Ludwig van Beethoven', 'Johann Sebastian Bach'], a: 0, w: 'Cristofori baute in Florenz das erste Pianoforte.' },
      { q: 'Warum hieß das Klavier „Pianoforte“?', o: ['Man kann leise und laut spielen', 'Es kommt aus der Stadt Forte', 'Es hat zwei Pedale'], a: 0, w: 'piano = leise, forte = laut.' },
      { q: 'Wie erzeugt das Cembalo den Ton?', o: ['Es zupft die Saiten', 'Es schlägt mit Hämmerchen', 'Es bläst Luft durch Pfeifen'], a: 0, w: 'Das Cembalo zupft die Saiten mit Federkielen.' },
      { q: 'Hör zu: Cembalo oder Klavier?', snd: S.seq('Anhören', 'cembalo', [[60, 0.5], [64, 0.5], [67, 0.5], [72, 1]], 100), o: ['Cembalo', 'Klavier'], a: 0, w: 'Hell und gezupft – ein Cembalo.' },
      { q: 'Wie viele Tasten hat ein Klavier?', o: ['88', '61', '100'], a: 0, w: '88 Tasten: 52 weiße und 36 schwarze.' },
      { q: 'Wie heißt das große, liegende Klavier?', o: ['Flügel', 'Cembalo', 'Orgel'], a: 0, w: 'Der Flügel ist das große Konzertinstrument.' },
      { q: 'Zu welcher Instrumentenfamilie gehört das Klavier eigentlich?', o: ['Saiteninstrumente (mit Tasten)', 'Blasinstrumente', 'Schlaginstrumente ohne Saiten'], a: 0, w: 'Im Klavier schwingen Saiten – es ist ein Tasteninstrument mit Saiten.' },
      { q: 'Welcher Komponist schrieb „Für Elise“?', o: ['Ludwig van Beethoven', 'Wolfgang Amadeus Mozart', 'Bartolomeo Cristofori'], a: 0, w: 'Beethoven schrieb „Für Elise“.' }
    ] };
}
function l5sing() {
  return { t: TITLES().l5,
    pages: [
      { h: 'Dein Instrument im Körper', x: p('Deine Stimme ist ein Instrument, das du immer dabeihast. Drei Teile arbeiten zusammen:',
        '1. Die <b>Lunge</b> liefert die Luft – wie der Blasebalg einer Orgel.', '2. Im <b>Kehlkopf</b> sitzen die <b>Stimmlippen</b>. Sie schwingen und erzeugen den Ton.', '3. <b>Rachen, Mund und Nase</b> sind der Klangraum. Hier wird der Ton laut und bekommt seine Farbe.'),
        fig: voiceFig(), snd: [S.one('Gesungener Ton', 'voice', 60, 1.8)] },
      { h: 'Die Stimmlippen', x: p('Die Stimmlippen sind zwei kleine Muskelbänder im Kehlkopf, ungefähr so lang wie dein Daumennagel. Beim Atmen sind sie offen.',
        'Beim Singen schließen sie sich, und die Luft aus der Lunge bringt sie zum Schwingen – bei einem mittleren Ton etwa 200- bis 400-mal pro Sekunde!',
        'Spannst du sie stärker, wird der Ton höher. Sind sie lockerer, wird er tiefer.'),
        fig: '<div class="th-anim"><svg viewBox="0 0 200 140" role="img" aria-label="Stimmlippen schwingen"><ellipse cx="100" cy="70" rx="60" ry="55" fill="#f6c9c9"/><path class="th-vf th-vf-l" d="M100 22 Q70 70 100 118" stroke="#c0392b" stroke-width="10" fill="none" stroke-linecap="round"/><path class="th-vf th-vf-r" d="M100 22 Q130 70 100 118" stroke="#c0392b" stroke-width="10" fill="none" stroke-linecap="round"/></svg><p class="th-cap">Stimmlippen von oben gesehen: Sie öffnen und schließen sich ganz schnell.</p></div>',
        snd: [S.seq('Tief – mittel – hoch', 'voice', [[48, 1.5], [60, 1.5], [72, 1.5]], 80)] },
      { h: 'Der Klangraum: Vokale', x: p('Mit Zunge, Lippen und Kiefer veränderst du den Raum im Mund. So entstehen die verschiedenen Vokale: a, e, i, o, u. Der Ton aus dem Kehlkopf bleibt gleich – nur die Klangfarbe ändert sich.',
        'Probier es: Sing einen Ton und wechsle langsam von „a“ zu „i“ zu „u“. Spürst du, wie sich dein Mund bewegt?'),
        fig: '<div class="th-vow">' + ['a', 'e', 'i', 'o', 'u'].map(v => `<span>${v}</span>`).join('') + '</div>',
        snd: [S.one('a', 'voice', 57, 1.2), S.one('e', 'voice_e', 57, 1.2), S.one('i', 'voice_i', 57, 1.2), S.one('o', 'voice_o', 57, 1.2), S.one('u', 'voice_u', 57, 1.2)] },
      { h: 'Jede Stimme ist anders', x: p('Kinder haben kurze Stimmlippen und singen hoch. In der Pubertät wachsen Kehlkopf und Stimmlippen – vor allem bei Jungen wird die Stimme dann tiefer (Stimmbruch).',
        'Erwachsene Männerstimmen klingen etwa eine Oktave tiefer als Frauen- und Kinderstimmen.') + box('Merke: Lunge (Luft) → Kehlkopf mit Stimmlippen (Ton) → Rachen, Mund, Nase (Klangraum, Vokale).'),
        fig: row(icon('voice', 'Kinder/Frauen: höher'), icon('voice', 'Männer: tiefer', 80)), snd: [S.seq('Kinderstimme', 'voice', [[67, 1], [69, 1], [71, 1], [72, 2]], 100), S.seq('Männerstimme', 'voice', [[43, 1], [45, 1], [47, 1], [48, 2]], 100)] }
    ],
    quiz: [
      { q: 'Wo entsteht der Ton deiner Stimme?', o: ['An den Stimmlippen im Kehlkopf', 'In der Lunge', 'In der Nase'], a: 0, w: 'Die Stimmlippen im Kehlkopf schwingen und erzeugen den Ton.' },
      { q: 'Was liefert die Luft zum Singen?', o: ['Die Lunge', 'Der Magen', 'Die Zunge'], a: 0, w: 'Die Lunge ist der „Blasebalg“ deiner Stimme.' },
      { q: 'Was passiert, wenn die Stimmlippen stärker gespannt werden?', o: ['Der Ton wird höher', 'Der Ton wird tiefer', 'Der Ton wird leiser'], a: 0, w: 'Mehr Spannung = schnellere Schwingung = höherer Ton.' },
      { q: 'Wo entstehen die Vokale a, e, i, o, u?', o: ['Im Mund- und Rachenraum', 'In der Lunge', 'In den Ohren'], a: 0, w: 'Zunge, Lippen und Kiefer formen den Klangraum.' },
      { q: 'Hör zu: Welcher Vokal wird gesungen?', snd: S.one('Anhören', 'voice_i', 60, 1.4), o: ['i', 'a', 'o'], a: 0, w: 'Das war ein „i“ – hell und schmal.' },
      { q: 'Was ist der Stimmbruch?', o: ['Die Stimme wird in der Pubertät tiefer', 'Die Stimme ist kaputt', 'Man darf nie wieder singen'], a: 0, w: 'Kehlkopf und Stimmlippen wachsen – die Stimme wird tiefer.' },
      { q: 'Wie oft schwingen die Stimmlippen bei einem mittleren Ton ungefähr?', o: ['200- bis 400-mal pro Sekunde', '2-mal pro Sekunde', 'einmal pro Minute'], a: 0, w: 'Sie schwingen sehr schnell – hunderte Male pro Sekunde.' }
    ] };
}
function churchFig() {
  return `<div class="th-anim"><svg viewBox="0 0 300 170" role="img" aria-label="Mönche singen in einer Kirche"><path d="M60 165V70 Q150 -10 240 70V165z" fill="#3b4a6b"/><path d="M110 165V90 Q150 40 190 90V165z" fill="#f2d98c" opacity=".9"/><path d="M150 52v108M118 100h64M118 130h64" stroke="#3b4a6b" stroke-width="3"/>
    ${[78, 222].map(x => `<g><circle cx="${x}" cy="118" r="11" fill="#c9a27e"/><path d="M${x - 16} 165 q0 -32 16 -36 q16 4 16 36z" fill="#5b3a29"/></g>`).join('')}
    <g class="th-notes"><text x="70" y="96">♪</text><text x="212" y="92">♫</text><text x="142" y="34">♪</text></g></svg></div>`;
}
function stoneFig() {
  return `<div class="th-anim"><svg viewBox="0 0 300 170" role="img" aria-label="Steinzeit-Musik: Hände, Trommelstock und Knochenflöte"><rect x="0" y="0" width="300" height="170" rx="16" fill="#5b4636"/><path d="M0 120 Q80 100 150 118 T300 112 V170 H0z" fill="#3e2f24"/>
    <g fill="#c0392b" opacity=".85"><path d="M40 30c0-6 4-6 4 0v14c0-8 4-8 4 0v-2c0-6 4-6 4 0v6c0-5 4-5 4 0v14c0 10-6 16-12 16s-10-6-10-14l-4-10c-2-4 2-6 4-2l2 4z"/><path d="M245 24c0-6 4-6 4 0v14c0-8 4-8 4 0v-2c0-6 4-6 4 0v6c0-5 4-5 4 0v14c0 10-6 16-12 16s-10-6-10-14l-4-10c-2-4 2-6 4-2l2 4z" transform="rotate(12 250 50)"/></g>
    <g class="th-bone"><rect x="92" y="62" width="120" height="14" rx="7" fill="#efe3c8"/><circle cx="92" cy="64" r="7" fill="#efe3c8"/><circle cx="92" cy="74" r="7" fill="#efe3c8"/><circle cx="212" cy="64" r="7" fill="#efe3c8"/><circle cx="212" cy="74" r="7" fill="#efe3c8"/><g fill="#5b4636"><circle cx="125" cy="69" r="3"/><circle cx="145" cy="69" r="3"/><circle cx="165" cy="69" r="3"/><circle cx="185" cy="69" r="3"/></g></g>
    <g class="th-notes"><text x="222" y="58">♪</text><text x="236" y="44">♫</text></g><text class="th-lab2" x="150" y="100" text-anchor="middle" fill="#efe3c8" style="fill:#efe3c8">Knochenflöte, ca. 40.000 Jahre alt</text>
    <g class="th-stick"><line x1="60" y1="150" x2="110" y2="128" stroke="#c97a3a" stroke-width="6" stroke-linecap="round"/></g><ellipse cx="120" cy="140" rx="26" ry="9" fill="#7f8c8d"/></svg></div>`;
}
function voiceFig() {
  return `<div class="th-anim"><svg viewBox="0 0 290 220" role="img" aria-label="Lunge, Kehlkopf und Mund"><path d="M130 10c-30 0-50 22-50 50 0 18 8 30 20 38v20h60V98c12-8 20-20 20-38 0-28-20-50-50-50z" fill="#f6dccb"/>
    <path d="M150 58 q16 6 20 18" stroke="#c0392b" stroke-width="4" fill="none"/><text class="th-lab2" x="190" y="60">Mund, Nase</text>
    <rect x="122" y="112" width="16" height="30" rx="5" fill="#e0457b"/><text class="th-lab2" x="190" y="130">Kehlkopf</text><line x1="140" y1="127" x2="186" y2="127" stroke="currentColor" stroke-width="1"/>
    <g class="th-lung"><path d="M120 145c-30 0-50 22-50 50 0 14 10 20 22 20 18 0 28-10 28-28z" fill="#f2a2a2"/><path d="M140 145c30 0 50 22 50 50 0 14-10 20-22 20-18 0-28-10-28-28z" fill="#f2a2a2"/></g><text class="th-lab2" x="200" y="200">Lunge</text>
    <g class="th-air"><circle cx="130" cy="150" r="3" fill="#2f6fb5"/><circle cx="130" cy="150" r="3" fill="#2f6fb5" style="animation-delay:.5s"/><circle cx="130" cy="150" r="3" fill="#2f6fb5" style="animation-delay:1s"/></g></svg></div>`;
}
function l5blas() {
  const fams = [['flute', 'Querflöte', 'flute', 79, 'Holz (Anblaskante)'], ['clarinet', 'Klarinette', 'clarinet', 62, 'Holz (einfaches Rohrblatt)'], ['sax', 'Altsaxophon', 'sax', 61, 'Holz (Rohrblatt, obwohl aus Metall!)'], ['trumpet', 'Trompete', 'trumpet', 67, 'Blech (Lippen)'], ['horn', 'Tenorhorn', 'horn', 55, 'Blech (Lippen)']];
  return { t: TITLES().l5,
    pages: [
      { h: 'Was ist ein Blasinstrument?', x: p('Bei einem <b>Blasinstrument</b> bringst du mit deinem Atem eine Luftsäule im Rohr zum Schwingen. Je länger das Rohr, desto tiefer der Ton.',
        'Man teilt Blasinstrumente in zwei Familien: <b>Holzblasinstrumente</b> und <b>Blechblasinstrumente</b>. Entscheidend ist aber nicht das Material, sondern <b>wie der Ton entsteht</b>!'),
        fig: row(...fams.map(f => icon(f[0], f[1], 54))), snd: fams.map(f => S.seq(f[1], f[2], [[f[3], 1], [f[3] + 4, 1], [f[3] + 7, 1.5]], 100)) },
      { h: 'Blechblasinstrumente', x: p('Bei <b>Trompete, Tenorhorn, Posaune, Horn und Tuba</b> summst du mit den Lippen in ein Mundstück – die Lippen schwingen wie ein „Brrr“.',
        'Mit den <b>Ventilen</b> machst du das Rohr länger oder kürzer. Bei der Posaune geht das mit dem <b>Zug</b>.'),
        fig: '<div class="th-anim"><svg viewBox="0 0 300 100" role="img" aria-label="Lippen schwingen im Mundstück"><path d="M20 50h180l60-30v60l-60-30" fill="none" stroke="#e2b444" stroke-width="10" stroke-linejoin="round"/><g class="th-lips"><rect x="2" y="40" width="16" height="8" rx="4" fill="#e0457b"/><rect x="2" y="52" width="16" height="8" rx="4" fill="#e0457b"/></g><g class="th-flow"><circle cx="30" cy="50" r="3"/><circle cx="30" cy="50" r="3" style="animation-delay:.4s"/><circle cx="30" cy="50" r="3" style="animation-delay:.8s"/></g></svg></div>',
        snd: [S.seq('Trompete', 'trumpet', [[60, 1], [64, 1], [67, 1], [72, 2]], 100), S.seq('Tenorhorn', 'horn', [[46, 1], [50, 1], [53, 1], [58, 2]], 100), S.seq('Tuba', 'tuba', [[34, 1], [38, 1], [41, 2]], 90)] },
      { h: 'Holzblasinstrumente', x: p('Bei der <b>Klarinette</b> und beim <b>Saxophon</b> schwingt ein dünnes <b>Rohrblatt</b> aus Schilfrohr am Mundstück. Das Saxophon ist aus Metall – trotzdem gehört es zu den Holzbläsern!',
        'Bei der <b>Querflöte</b> bläst du über eine Kante – wie wenn du über eine Flasche bläst. Mit Klappen und Löchern wird das Rohr kürzer oder länger.'),
        fig: row(icon('clarinet', 'Klarinette'), icon('sax', 'Saxophon'), icon('flute', 'Querflöte')),
        snd: [S.seq('Klarinette', 'clarinet', [[58, 1], [62, 1], [65, 1], [70, 2]], 100), S.seq('Altsaxophon', 'sax', [[61, 1], [65, 1], [68, 1], [73, 2]], 100), S.seq('Querflöte', 'flute', [[72, 1], [76, 1], [79, 1], [84, 2]], 100)] },
      { h: 'Die Bläserklasse', x: p('In vielen Bläserklassen spielen Trompete, Klarinette, Tenorhorn, Querflöte und Altsaxophon zusammen. Hohe Instrumente spielen oft die Melodie, tiefe die Begleitung.') + box('Merke: Blech = Lippen schwingen im Mundstück. Holz = Rohrblatt schwingt oder Luft strömt über eine Kante. Längeres Rohr = tieferer Ton.'),
        fig: row(...fams.map(f => icon(f[0], f[1], 54))), snd: [{ l: 'Alle zusammen', f: t => { const b = 0.55; [[70, 74, 77, 82], [70, 74, 77, 82], [72, 75, 79, 84], [70, 74, 77, 82]].forEach((ch, i) => { I('flute', ch[3], t + i * b * 2, b * 1.9); I('trumpet', ch[2] - 12, t + i * b * 2, b * 1.9, 0.7); I('clarinet', ch[1] - 12, t + i * b * 2, b * 1.9); I('sax', ch[0] - 12, t + i * b * 2, b * 1.9, 0.7); I('horn', ch[0] - 24, t + i * b * 2, b * 1.9); }); return 8 * b + 0.5; } }] }
    ],
    quiz: [
      { q: 'Wie entsteht der Ton bei der Trompete?', o: ['Die Lippen schwingen im Mundstück', 'Ein Rohrblatt schwingt', 'Man bläst über eine Kante'], a: 0, w: 'Bei Blechbläsern schwingen die Lippen.' },
      { q: 'Zu welcher Familie gehört das Saxophon?', o: ['Holzblasinstrumente', 'Blechblasinstrumente', 'Schlaginstrumente'], a: 0, w: 'Es hat ein Rohrblatt – darum gehört es zu den Holzbläsern, obwohl es aus Metall ist.' },
      { q: 'Wie entsteht der Ton bei der Querflöte?', o: ['Luft strömt über eine Kante', 'Die Lippen summen', 'Ein Rohrblatt schwingt'], a: 0, w: 'Wie beim Blasen über eine Flasche.' },
      { q: 'Was machen die Ventile der Trompete?', o: ['Sie machen das Rohr länger oder kürzer', 'Sie machen den Ton lauter', 'Sie halten das Mundstück fest'], a: 0, w: 'Längeres Rohr = tieferer Ton.' },
      { q: 'Hör zu: Welches Instrument ist das?', snd: S.seq('Anhören', 'flute', [[72, 1], [76, 1], [79, 2]], 90), o: ['Querflöte', 'Tenorhorn', 'Trompete'], a: 0, w: 'Hoch, weich und mit etwas Luft im Klang – die Querflöte.' },
      { q: 'Je länger das Rohr, desto …', o: ['tiefer der Ton', 'höher der Ton', 'leiser der Ton'], a: 0, w: 'Lange Luftsäulen schwingen langsamer.' },
      { q: 'Woraus ist das Rohrblatt der Klarinette?', o: ['Aus Schilfrohr', 'Aus Messing', 'Aus Glas'], a: 0, w: 'Rohrblätter werden meist aus Schilfrohr gemacht.' }
    ] };
}
function l5band() {
  const g = { hh: 'x.x.x.x.x.x.x.x.', sn: '....x.......x...', bd: 'x.....x.x.......' };
  const bassL = t => { const b = 60 / 96 / 2; [40, 40, 40, 40, 45, 45, 43, 43].forEach((m, i) => I('bass', m, t + i * b * 2, b * 1.8)); };
  const gitL = t => { const b = 60 / 96; [[52, 56, 59, 64], [52, 56, 59, 64], [57, 61, 64, 69], [55, 59, 62, 67]].forEach((ch, i) => ch.forEach((m, j) => I('egit', m, t + i * b * 2 + j * 0.02, b * 1.8, 0.8))); };
  const keyL = t => { const b = 60 / 96; [[64, 68, 71], [64, 68, 71], [64, 69, 73], [62, 67, 71]].forEach((ch, i) => ch.forEach(m => I('epiano', m, t + i * b * 2, b * 1.8, 0.6))); };
  const drumL = t => { const st = 60 / 96 / 4; for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) Object.keys(g).forEach(k => { if (g[k][i] === 'x') P(k, t + (r * 16 + i) * st); }); };
  return { t: TITLES().l5,
    pages: [
      { h: 'Die Band', x: p('Eine typische Band hat vier Bausteine: <b>Schlagzeug</b>, <b>E-Bass</b>, <b>Gitarre</b> und <b>Keyboard</b> – dazu oft <b>Gesang</b>.',
        'Jedes Instrument hat eine eigene Aufgabe. Erst zusammen klingt es wie ein Song. Hör dir die Instrumente einzeln an – und dann alle zusammen.'),
        fig: row(icon('drum', 'Schlagzeug'), icon('bass', 'E-Bass'), icon('guitar', 'Gitarre'), icon('keys', 'Keyboard'), icon('voice', 'Gesang')),
        snd: [{ l: 'Alle zusammen', f: t => { drumL(t); bassL(t); gitL(t); keyL(t); return 5.6; } }] },
      { h: 'Schlagzeug: der Motor', x: p('Das <b>Schlagzeug</b> gibt den Rhythmus und das Tempo vor. Alle anderen orientieren sich daran. Bass Drum, Snare und Hi-Hat bilden zusammen den Beat.'), fig: row(icon('drum', 'Schlagzeug', 96)), snd: [{ l: 'Nur Schlagzeug', f: t => { drumL(t); return 5.6; } }] },
      { h: 'E-Bass: das Fundament', x: p('Der <b>E-Bass</b> spielt die tiefsten Töne. Er verbindet den Rhythmus des Schlagzeugs mit den Akkorden. Ohne Bass klingt eine Band „dünn“.', 'Ein E-Bass hat meistens vier dicke Saiten: E, A, D, G.'), fig: row(icon('bass', 'E-Bass', 96)), snd: [{ l: 'Nur Bass', f: t => { bassL(t); return 5.6; } }] },
      { h: 'Gitarre und Keyboard: die Harmonie', x: p('<b>Gitarre</b> und <b>Keyboard</b> spielen die <b>Akkorde</b> – mehrere Töne gleichzeitig. Sie geben dem Song seine Stimmung. Manchmal spielen sie auch Melodien oder Solos.', 'Eine Gitarre hat sechs Saiten: E, A, D, G, H, E.'),
        fig: row(icon('guitar', 'Gitarre', 80), icon('keys', 'Keyboard', 80)), snd: [{ l: 'Nur Gitarre', f: t => { gitL(t); return 5.6; } }, { l: 'Nur Keyboard', f: t => { keyL(t); return 5.6; } }] },
      { h: 'Gesang: die Melodie', x: p('Der <b>Gesang</b> bringt die Melodie und den Text. Oft gibt es auch Background-Gesang (Chor im Hintergrund).') + box('Merke: Schlagzeug = Rhythmus. Bass = Fundament (tiefe Töne). Gitarre und Keyboard = Akkorde (Harmonie). Gesang = Melodie und Text.'),
        fig: row(icon('voice', 'Gesang', 96)), snd: [S.seq('Melodie', 'voice', [[64, 1], [66, 1], [68, 2], [69, 1], [68, 1], [66, 2]], 96)] }
    ],
    quiz: [
      { q: 'Welches Instrument ist der „Motor“ der Band?', o: ['Schlagzeug', 'Keyboard', 'Gesang'], a: 0, w: 'Das Schlagzeug gibt Rhythmus und Tempo vor.' },
      { q: 'Was spielt der E-Bass?', o: ['Die tiefsten Töne, das Fundament', 'Nur Solos', 'Den Text'], a: 0, w: 'Der Bass ist das Fundament.' },
      { q: 'Was sind Akkorde?', o: ['Mehrere Töne gleichzeitig', 'Ganz schnelle Töne', 'Pausen'], a: 0, w: 'Ein Akkord besteht aus mindestens drei Tönen, die zusammen klingen.' },
      { q: 'Wie viele Saiten hat eine normale Gitarre?', o: ['6', '4', '12'], a: 0, w: 'Sechs Saiten: E, A, D, G, H, E.' },
      { q: 'Wie viele Saiten hat ein normaler E-Bass?', o: ['4', '6', '3'], a: 0, w: 'Vier Saiten: E, A, D, G.' },
      { q: 'Hör zu: Welches Instrument ist das?', snd: { l: 'Anhören', f: t => { bassL(t); return 5.6; } }, o: ['E-Bass', 'Keyboard', 'Hi-Hat'], a: 0, w: 'Tiefe gezupfte Töne – der E-Bass.' },
      { q: 'Wer spielt in einer Band normalerweise die Akkorde?', o: ['Gitarre und Keyboard', 'Schlagzeug', 'Nur der Bass'], a: 0, w: 'Gitarre und Keyboard sorgen für die Harmonie.' }
    ] };
}
function l5allg() {
  const F = [['Saiten&shy;instrumente', 'violin', 'Geige, Bratsche, Cello, Kontrabass (gestrichen), Gitarre und Harfe (gezupft)', S.seq('Geige', 'violin', [[67, 1], [71, 1], [74, 2]], 90)],
    ['Holzblas&shy;instrumente', 'flute', 'Blockflöte, Querflöte, Klarinette, Oboe, Fagott, Saxophon', S.seq('Querflöte', 'flute', [[72, 1], [76, 1], [79, 2]], 90)],
    ['Blechblas&shy;instrumente', 'trumpet', 'Trompete, Horn, Posaune, Tuba', S.seq('Trompete', 'trumpet', [[60, 1], [64, 1], [67, 2]], 90)],
    ['Schlag&shy;instrumente', 'xylo', 'Pauke, Trommel, Becken, Triangel, Xylophon, Glockenspiel – und das Orff-Instrumentarium', S.seq('Xylophon', 'xylo', [[72, 0.5], [76, 0.5], [79, 0.5], [84, 1]], 100)],
    ['Tasten&shy;instrumente', 'piano', 'Klavier, Flügel, Orgel, Cembalo, Keyboard', S.seq('Klavier', 'piano', [[60, 1], [64, 1], [[60, 64, 67], 2]], 90)],
    ['Die Stimme', 'voice', 'Sopran, Alt, Tenor, Bass – unser ältestes Instrument', S.seq('Stimme', 'voice', [[60, 1], [64, 1], [67, 2]], 90)]];
  return { t: TITLES().l5,
    pages: [
      { h: 'Instrumente ordnen', x: p('Es gibt sehr viele Instrumente. Damit man den Überblick behält, ordnet man sie in <b>Familien</b>. Entscheidend ist, <b>wie der Ton entsteht</b>.',
        'Tippe auf die Hörbeispiele und vergleiche die Familien.'), fig: row(...F.map(f => icon(f[1], f[0], 54))), snd: F.map(f => f[3]) },
      { h: 'Saiten und Tasten', x: p('Bei <b>Saiteninstrumenten</b> schwingt eine gespannte Saite. Man streicht sie mit einem Bogen (Geige, Cello) oder zupft sie (Gitarre, Harfe).',
        'Bei <b>Tasteninstrumenten</b> drückst du eine Taste. Beim Klavier schlägt dann ein Hämmerchen auf eine Saite, bei der Orgel strömt Luft in eine Pfeife.'),
        fig: row(icon('violin', 'Geige'), icon('guitar', 'Gitarre'), icon('piano', 'Klavier')), snd: [F[0][3], S.seq('Gitarre', 'guitar', [[55, 0.5], [59, 0.5], [62, 0.5], [67, 1.5]], 100), F[4][3], S.seq('Orgel', 'organ', [[60, 1], [64, 1], [67, 2]], 90)] },
      { h: 'Blasinstrumente', x: p('Bei <b>Blechbläsern</b> schwingen die Lippen im Mundstück (Trompete, Horn, Posaune, Tuba).',
        'Bei <b>Holzbläsern</b> schwingt ein Rohrblatt (Klarinette, Oboe, Saxophon) oder die Luft strömt über eine Kante (Flöten).'),
        fig: row(icon('trumpet', 'Trompete'), icon('horn', 'Horn'), icon('clarinet', 'Klarinette'), icon('flute', 'Flöte')), snd: [F[2][3], S.seq('Klarinette', 'clarinet', [[58, 1], [62, 1], [65, 2]], 90), F[1][3], S.seq('Blockflöte', 'recorder', [[72, 1], [74, 1], [76, 2]], 90)] },
      { h: 'Schlaginstrumente und Orff', x: p('<b>Schlaginstrumente</b> werden geschlagen, geschüttelt oder geschabt. Manche haben eine Tonhöhe (Xylophon, Glockenspiel, Pauke), andere nicht (Trommel, Triangel, Holzblock).',
        'Der Komponist <b>Carl Orff</b> (1895–1982) aus München entwickelte mit dem Instrumentenbauer Klaus Becker-Ehmck einfache Instrumente für Kinder: das <b>Orff-Instrumentarium</b>. Damit kann jeder sofort mitspielen.'),
        fig: row(icon('xylo', 'Xylophon'), icon('triangel', 'Triangel'), icon('pauke', 'Pauke'), icon('drum', 'Handtrommel')),
        snd: [F[3][3], S.seq('Glockenspiel', 'glock', [[84, 0.5], [88, 0.5], [91, 1]], 100), S.hit('Triangel', 'triangel', 2, 1.2), S.hit('Holzblock', 'holzblock', 4, 0.4), S.hit('Handtrommel', 'handtrommel', 4, 0.5), S.seq('Pauke', 'pauke', [[41, 1], [36, 1], [41, 2]], 80)] },
      { h: 'Die Stimme', x: p('Unser ältestes Instrument ist die <b>Stimme</b>. Im Kehlkopf schwingen die Stimmlippen. Man unterscheidet hohe Stimmen (Sopran, Alt) und tiefe (Tenor, Bass).') + box('Merke: Saiten (gestrichen, gezupft) – Holzbläser (Rohrblatt, Kante) – Blechbläser (Lippen) – Schlaginstrumente (mit und ohne Tonhöhe, Orff) – Tasten – Stimme.'),
        fig: row(icon('voice', 'Stimme', 90)), snd: [F[5][3]] }
    ],
    quiz: [
      { q: 'Wonach ordnet man Instrumente in Familien?', o: ['Danach, wie der Ton entsteht', 'Nach ihrer Farbe', 'Nach ihrem Preis'], a: 0, w: 'Entscheidend ist die Art der Tonerzeugung.' },
      { q: 'Zu welcher Familie gehört die Geige?', o: ['Saiteninstrumente', 'Blasinstrumente', 'Tasteninstrumente'], a: 0, w: 'Bei der Geige schwingt eine gestrichene Saite.' },
      { q: 'Wie entsteht der Ton bei Blechbläsern?', o: ['Die Lippen schwingen', 'Ein Hammer schlägt', 'Ein Bogen streicht'], a: 0, w: 'Die Lippen summen im Mundstück.' },
      { q: 'Wer entwickelte Instrumente für Kinder, mit denen jeder sofort mitspielen kann?', o: ['Carl Orff', 'Ludwig van Beethoven', 'Bartolomeo Cristofori'], a: 0, w: 'Das Orff-Instrumentarium ist nach Carl Orff benannt.' },
      { q: 'Welches Schlaginstrument hat eine Tonhöhe?', o: ['Xylophon', 'Triangel', 'Holzblock'], a: 0, w: 'Das Xylophon hat Holzstäbe mit verschiedenen Tönen.' },
      { q: 'Hör zu: Welches Instrument ist das?', snd: S.hit('Anhören', 'triangel', 2, 1.2), o: ['Triangel', 'Trompete', 'Geige'], a: 0, w: 'Hell, metallisch, lang klingend – die Triangel.' },
      { q: 'Hör zu: Welche Familie?', snd: S.seq('Anhören', 'trumpet', [[60, 1], [64, 1], [67, 2]], 90), o: ['Blechblasinstrument', 'Saiteninstrument', 'Schlaginstrument'], a: 0, w: 'Das war eine Trompete – ein Blechblasinstrument.' },
      { q: 'Zu welcher Familie gehört das Saxophon?', o: ['Holzblasinstrumente', 'Blechblasinstrumente'], a: 0, w: 'Es hat ein Rohrblatt.' }
    ] };
}

/* ---------- Lektion 6: Geschichte der Notenschrift ---------- */
LESSONS.l6 = () => {
  const inst = AR() === 'sing' || AR() === 'allg' ? 'voice' : MEL();
  const ut = [[60, 1], [62, 1], [64, 1], [65, 1], [67, 1], [69, 1.5]];
  return { t: TITLES().l6,
    pages: [
      { h: 'Musik gibt es, seit es Menschen gibt', x: p('Musik ist so alt wie die Menschheit. Schon die ersten Menschen machten mit <b>Geräuschen und Lauten</b> eine Art von Musik: Sie klatschten, stampften, riefen und sangen und schlugen mit Stöcken auf Holz, Steine oder Knochen.',
        'Musik gehörte zu Festen, zur Jagd, zu Ritualen und zum gemeinsamen Arbeiten. Die ältesten Instrumente, die man gefunden hat, sind <b>Flöten aus Vogelknochen und Mammut-Elfenbein</b>. Sie sind etwa 40.000 Jahre alt und stammen aus Höhlen auf der Schwäbischen Alb in Süddeutschland.'),
        fig: stoneFig(), snd: [{ l: 'Steinzeit-Musik: klatschen, stampfen, rufen', f: t => { const b = 0.42; [0, 2, 4, 6, 8, 10, 12, 14].forEach(i => P('stampfen', t + i * b)); [1, 3, 5, 7, 9, 11, 13, 15].forEach(i => P('klatschen', t + i * b)); [2, 3.5, 6, 10, 11.5, 14].forEach(i => P('holzblock', t + i * b, 0.8)); I('voice', 57, t + 4 * b, 0.8, 0.8); I('voice', 64, t + 5 * b, 1.2, 0.8); I('voice', 57, t + 12 * b, 0.8, 0.8); I('voice', 60, t + 13 * b, 1.2, 0.8); return 16 * b + 0.6; } },
          S.seq('So könnte eine Knochenflöte klingen', 'recorder', [[72, 1], [74, 0.5], [76, 1.5], [74, 1], [72, 0.5], [69, 1], [72, 2]], 84)] },
      { h: 'Mündlich überliefert', x: p('Weil es lange keine Notenschrift gab, wurden Lieder und Musikstücke <b>mündlich überliefert</b>: Jemand hat <b>vorgesungen</b>, die anderen haben <b>nachgesungen</b>. So wurde Musik von Generation zu Generation weitergegeben.',
        'Das Problem: Wer ein Lied nicht gehört hatte, konnte es nicht lernen. Und Lieder veränderten sich mit der Zeit, weil sich jeder etwas anders erinnerte.',
        V({ drum: 'Auch Trommelrhythmen wurden in vielen Kulturen – zum Beispiel in Afrika – nur mündlich weitergegeben, oft mit Silben wie „dum“ und „tak“.', band: 'Auch heute lernen viele Bands Songs nach Gehör – ganz ohne Noten!', def: '' })),
        fig: '<div class="th-time-l"><span>seit es Menschen gibt bis ca. 800</span><b>vorsingen und nachsingen</b></div>', snd: [S.seq('Vorsingen anhören', inst, ut, 90)], echo: { s: S.seq('Vorsingen', inst, ut, 90) } },
      { h: 'Der Gregorianische Choral', x: p('Im Mittelalter sangen die <b>Mönche</b> in den Klöstern jeden Tag viele Gesänge im Gottesdienst. Diese Gesänge nennt man den <b>Gregorianischen Choral</b>. Der Name kommt von <b>Papst Gregor dem Großen</b> (um 600) – man erzählte sich, er habe die Gesänge gesammelt und geordnet.',
        'So erkennst du den Gregorianischen Choral:') +
        `<ul class="th-ul" data-read><li><b>einstimmig</b>: Alle singen dieselbe Melodie, es gibt keine zweite Stimme</li><li><b>ohne Instrumente</b>: nur Stimmen, meist Männerstimmen, oft mit viel Hall in einer großen Kirche</li><li><b>auf Latein</b>, der Sprache der Kirche</li><li><b>freier Rhythmus</b>: kein Takt, die Melodie folgt der Sprache und dem Atem</li><li><b>ruhige Melodie</b>: meist kleine Schritte, oft mehrere Töne auf einer Silbe</li></ul>` +
        p('Bis heute singen Mönche so – und viele spätere Musik ist aus diesen Gesängen entstanden.'),
        fig: churchFig(), snd: [chant('Gregorianischer Choral: „Benedicamus Domino“ (im Stil nachgebaut)', BENEDICAMUS, 66)] },
      { h: 'Die Neumen (ab etwa 800)', x: p('Die Mönche mussten sich Hunderte Melodien merken. Darum schrieben sie ab etwa 800 kleine Zeichen über den Text: die <b>Neumen</b>.',
        'Die Neumen zeigten nur ungefähr, ob die Melodie nach oben oder unten geht – wie Handbewegungen auf Papier. Wie hoch genau und wie lang ein Ton war, stand nicht da.'),
        fig: `<svg class="th-svg" viewBox="0 0 320 110" role="img" aria-label="Neumen über dem Text"><g class="th-draw" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"><path d="M30 60 l10 -20"/><path d="M80 40 q8 -12 16 0"/><path d="M140 30 l8 20 l8 -14"/><path d="M200 50 l14 -20 l10 24"/><path d="M262 40 l12 18"/></g><text class="th-latin" x="20" y="100">Ky - ri - e  e - lei - son</text></svg>`,
        snd: [chant('„Kyrie eleison“ mit Neumen (im Stil nachgebaut)', KYRIE, 66)] },
      { h: 'Guido von Arezzo (um 1000)', x: p('Der italienische Mönch <b>Guido von Arezzo</b> hatte eine geniale Idee: Er zog <b>Linien</b> und setzte die Zeichen darauf oder dazwischen. Jetzt sah man genau, wie hoch ein Ton ist.',
        'Er gab den Tönen auch Namen nach einem Lied: <b>ut – re – mi – fa – sol – la</b>. Daraus wurde später das „do re mi“, das man heute noch zum Singen benutzt.'),
        fig: staff({ w: 320, lines: 4, notes: [{ s: 0, d: 'q', lab: 'ut' }, { s: 1, lab: 're' }, { s: 2, lab: 'mi' }, { s: 3, lab: 'fa' }, { s: 4, lab: 'sol' }, { s: 5, lab: 'la' }].map(n => ({ ...n, d: 'q', up: true })), cls: 'th-square', aria: 'vier Linien mit Noten' }),
        snd: [S.seq('ut – re – mi – fa – sol – la', inst, ut, 80)], echo: { s: S.seq('ut – re – mi – fa – sol – la', AR() === 'sing' || AR() === 'allg' ? 'voice' : inst, ut, 80), t: 'Sing die Silben ut – re – mi – fa – sol – la nach!' } },
      { h: 'Notenwerte und fünf Linien (ab etwa 1250)', x: p('Später erfand man Zeichen für die <b>Tondauer</b>: Jetzt konnte man auch sehen, ob ein Ton lang oder kurz ist (Mensuralnotation).',
        'Um 1600 sah die Notenschrift schon fast so aus wie heute: <b>fünf Linien</b>, runde Notenköpfe, Taktstriche und Notenschlüssel.',
        V({ klav: 'Für Tasteninstrumente gab es eine Zeit lang eigene Schriften: die Orgeltabulaturen mit Buchstaben und Zahlen.', band: 'Für Laute und Gitarre gab es schon im 16. Jahrhundert Tabulaturen – Linien für die Saiten, Zahlen für die Bünde. Gitarristen benutzen sie heute noch!', drum: 'Für das Schlagzeug gibt es eigene Noten erst seit etwa 100 Jahren – seit es das Drumset gibt.', blas: 'Trompeter lernten ihre Signale lange Zeit auswendig. Erst später spielten Bläser nach Noten im Orchester.', def: '' })),
        fig: staff({ w: 320, clef: 'g', notes: [{ n: 'c4', d: 'h' }, { n: 'e4', d: 'q' }, { n: 'g4', d: 'q' }, { n: 'c5', d: 'w' }] }), snd: [S.seq('Anhören', MEL(), [[60, 2], [64, 1], [67, 1], [72, 4]], 100)] },
      { h: 'Notenschrift heute', x: p('Heute ist die Notenschrift fast überall auf der Welt gleich. Eine Musikerin in Japan kann dieselben Noten lesen wie du.') +
        box('Merke: Musik gibt es, seit es Menschen gibt, lange nur mündlich überliefert (vorsingen und nachsingen) → Neumen (ab ca. 800, Mönche) → Linien und ut-re-mi von Guido von Arezzo (um 1000) → Notenwerte (ab ca. 1250) → fünf Linien wie heute (ab ca. 1600).'),
        fig: `<div class="th-tl">${[['800', 'Neumen'], ['1000', 'Guido: Linien'], ['1250', 'Notenwerte'], ['1600', '5 Linien'], ['heute', 'Computer']].map(([a, b], i) => `<div style="animation-delay:${i * 0.4}s"><b>${a}</b><span>${b}</span></div>`).join('')}</div>`, snd: [] }
    ],
    quiz: [
      { q: 'Seit wann gibt es Musik?', o: ['Seit es Menschen gibt', 'Seit etwa 1600', 'Seit es Klaviere gibt'], a: 0, w: 'Schon die ersten Menschen machten mit Geräuschen und Lauten eine Art von Musik.' },
      { q: 'Woraus waren die ältesten gefundenen Instrumente?', o: ['Aus Vogelknochen und Mammut-Elfenbein', 'Aus Plastik', 'Aus Messing'], a: 0, w: 'Flöten aus Knochen und Elfenbein, etwa 40.000 Jahre alt.' },
      { q: 'Wie wurde Musik weitergegeben, bevor es Noten gab?', o: ['Durch Vorsingen und Nachsingen', 'Mit Schallplatten', 'Mit dem Handy'], a: 0, w: 'Lieder wurden mündlich weitergegeben.' },
      { q: 'Wie heißen die ersten Notenzeichen der Mönche?', o: ['Neumen', 'Noten', 'Tabulaturen'], a: 0, w: 'Neumen – kleine Zeichen über dem Text.' },
      { q: 'Was zeigten die Neumen NICHT genau?', o: ['Wie hoch und wie lang ein Ton ist', 'Dass die Melodie auf- oder abwärts geht', 'Den Text'], a: 0, w: 'Sie zeigten nur die ungefähre Richtung der Melodie.' },
      { q: 'Wer erfand um das Jahr 1000 die Notenlinien?', o: ['Guido von Arezzo', 'Carl Orff', 'Ludwig van Beethoven'], a: 0, w: 'Guido von Arezzo, ein italienischer Mönch.' },
      { q: 'Wie hießen die Tonsilben von Guido von Arezzo?', o: ['ut – re – mi – fa – sol – la', 'a – b – c – d – e – f', 'eins – zwei – drei – vier'], a: 0, w: 'Daraus wurde später „do re mi“.' },
      { q: 'Wie viele Notenlinien benutzen wir heute?', o: ['5', '4', '6'], a: 0, w: 'Seit etwa 1600: fünf Linien.' },
      { q: 'Was konnte man durch die Mensuralnotation (ab ca. 1250) zusätzlich sehen?', o: ['Wie lang ein Ton ist', 'Wie laut ein Ton ist', 'Welches Instrument spielt'], a: 0, w: 'Jetzt gab es Zeichen für die Tondauer.' },
      { q: 'Wie klingt der Gregorianische Choral?', o: ['Einstimmig, ohne Instrumente, auf Latein', 'Mehrstimmig mit Orgel und Schlagzeug', 'Auf Englisch mit Gitarre'], a: 0, w: 'Einstimmig, ohne Instrumente, auf Latein und mit freiem Rhythmus.' },
      { q: 'Nach wem ist der Gregorianische Choral benannt?', o: ['Nach Papst Gregor dem Großen', 'Nach Guido von Arezzo', 'Nach Carl Orff'], a: 0, w: 'Papst Gregor der Große lebte um 600.' },
      { q: 'Hör zu: Was ist das?', snd: chant('Anhören', KYRIE, 66), o: ['Gregorianischer Choral', 'Rock-Song', 'Klavierstück'], a: 0, w: 'Einstimmige Männerstimmen im Kirchenhall, ohne Instrumente – Gregorianischer Choral.' },
      { q: 'Wo sangen die Mönche den Gregorianischen Choral?', o: ['In Klöstern und Kirchen', 'In Konzerthallen', 'Im Radio'], a: 0, w: 'Gregorianischer Choral wurde in Klöstern gesungen.' }
    ] };
};

/* ---------- Lektion 7: Das Notensystem ---------- */
LESSONS.l7 = () => {
  const climb = []; for (let s = -2; s <= 10; s++) climb.push(s);
  const midis = { '-2': 60, '-1': 62, 0: 64, 1: 65, 2: 67, 3: 69, 4: 71, 5: 72, 6: 74, 7: 76, 8: 77, 9: 79, 10: 81 };
  const svgId = 'thClimb';
  const climbSvg = staff({ w: 340, notes: climb.map(s => ({ s, d: 'w' })), cls: svgId });
  const hl = i => document.querySelectorAll('.' + svgId + ' .th-n').forEach((g, j) => g.classList.toggle('th-on', j === i));
  const lq = 1 + Math.floor(Math.random() * 5), sq = 1 + Math.floor(Math.random() * 4);
  return { t: TITLES().l7,
    pages: [
      { h: 'Fünf Linien', x: p('Noten stehen auf einem <b>Notensystem</b> (man sagt auch Notenzeile). Es hat <b>fünf Linien</b> und dazwischen <b>vier Zwischenräume</b>.',
        'Gezählt wird immer <b>von unten nach oben</b>: Die unterste Linie ist die 1. Linie, die oberste die 5. Linie.'),
        fig: staff({ w: 320, h: 80, extra: [1, 2, 3, 4, 5].map(i => `<text class="th-num" x="300" y="${30 + 40 - (i - 1) * 10 + 4}">${i}</text>`).join(''), hlLines: [[0, '#e0457b']] }) + '<p class="th-cap">Die 1. Linie ist rot markiert – sie ist ganz unten.</p>', snd: [] },
      { h: 'Auf der Linie oder dazwischen', x: p('Eine Note kann <b>auf einer Linie</b> sitzen – dann geht die Linie mitten durch den Notenkopf. Oder sie liegt <b>in einem Zwischenraum</b> zwischen zwei Linien.',
        'Die Zwischenräume zählt man auch von unten: 1. Zwischenraum, 2. Zwischenraum und so weiter.'),
        fig: staff({ w: 320, notes: [{ s: 2, d: 'w', lab: 'auf der 2. Linie' }, { s: 5, d: 'w', lab: 'im 3. Zwischenraum' }], hlLines: [[2, '#2f6fb5'], [5, '#178a4a']] }), snd: [] },
      { h: 'Höher im System = höher im Klang', x: p('Je weiter oben eine Note steht, desto höher klingt sie. Jeder Schritt von einer Linie zum nächsten Zwischenraum ist ein Tonschritt.',
        'Hör zu und schau, wie die Note Schritt für Schritt nach oben klettert.'), fig: climbSvg,
        snd: [S.seq('Aufwärts klettern', MEL(), climb.map(s => [midis[s] + (AR() === 'band' ? -12 : 0), 0.7]), 120, hl)] },
      { h: 'Hilfslinien', x: p('Was ist, wenn ein Ton zu hoch oder zu tief für die fünf Linien ist? Dann zeichnet man kleine, kurze Linien dazu: die <b>Hilfslinien</b>.',
        'Hilfslinien gelten nur für die eine Note. Man zählt sie vom System weg nach außen.') + box('Merke: 5 Linien, 4 Zwischenräume, gezählt von unten. Oben = hoch, unten = tief. Hilfslinien für sehr hohe und sehr tiefe Töne.'),
        fig: staff({ w: 320, notes: [{ s: -2, d: 'w', lab: '1 Hilfslinie unten' }, { s: -4, d: 'w', lab: '2 unten' }, { s: 12, d: 'w', lab: '2 oben' }] }), snd: [] }
    ],
    quiz: [
      { q: 'Wie viele Linien hat ein Notensystem?', o: ['5', '4', '6'], a: 0, w: 'Fünf Linien.' },
      { q: 'Wie viele Zwischenräume hat ein Notensystem?', o: ['4', '5', '3'], a: 0, w: 'Zwischen fünf Linien liegen vier Zwischenräume.' },
      { q: 'Von wo zählt man die Linien?', o: ['Von unten nach oben', 'Von oben nach unten', 'Von links nach rechts'], a: 0, w: 'Immer von unten.' },
      { q: `Auf welcher Linie sitzt diese Note?`, fig: staff({ w: 200, notes: [{ s: (lq - 1) * 2, d: 'w' }] }), o: [1, 2, 3, 4, 5].map(x => x + '. Linie'), a: -1, ok: lq + '. Linie', w: 'Von unten gezählt: ' + lq + '. Linie.' },
      { q: `In welchem Zwischenraum liegt diese Note?`, fig: staff({ w: 200, notes: [{ s: (sq - 1) * 2 + 1, d: 'w' }] }), o: [1, 2, 3, 4].map(x => x + '. Zwischenraum'), a: -1, ok: sq + '. Zwischenraum', w: 'Von unten gezählt: ' + sq + '. Zwischenraum.' },
      { q: 'Welche Note klingt höher?', fig: staff({ w: 200, notes: [{ s: 1, d: 'w', lab: 'A' }, { s: 7, d: 'w', lab: 'B' }] }), o: ['B', 'A'], a: 0, w: 'B steht weiter oben.' },
      { q: 'Wofür braucht man Hilfslinien?', o: ['Für Töne, die zu hoch oder zu tief für die 5 Linien sind', 'Damit die Noten schöner aussehen', 'Für Pausen'], a: 0, w: 'Hilfslinien verlängern das System für eine Note.' }
    ] };
};

/* ---------- Lektion 8: Der Violinschlüssel (Martin 9.12.: eigene Lektion, „Taufpate der Noten“, aussieht wie eine aufgestellte Violine) ---------- */
function clefBig(k, cls) { /* großer Schlüssel allein (für Bilder) */
  return staff({ w: 120, h: 110, clef: k, clefCls: cls || '', aria: k === 'g' ? 'Violinschlüssel' : k === 'f' ? 'Bassschlüssel' : 'Schlagzeugschlüssel' });
}
function violinFig() {
  const vio = `<figure class="th-ic"><svg viewBox="0 0 80 170" width="74" height="157" role="img" aria-label="aufgestellte Violine"><circle cx="40" cy="10" r="6" fill="#7a3a18"/><circle cx="40" cy="10" r="2.5" fill="#c97a3a"/><rect x="36" y="14" width="8" height="52" rx="3" fill="#2a2d36"/>
    <path d="M40 60c-14 0-22 6-21 17 1 7 6 9 6 14s-9 8-9 23c0 22 12 34 24 34s24-12 24-34c0-15-9-18-9-23s5-7 6-14c1-11-7-17-21-17z" fill="#b4532a"/><path d="M28 98c3 4 3 12 0 16M52 98c-3 4-3 12 0 16" stroke="#3b1d0c" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <rect x="33" y="122" width="14" height="4" rx="1" fill="#e9c58a"/><path d="M37.5 14V140M40 14V140M42.5 14V140" stroke="#f2e6cf" stroke-width=".7"/><path d="M36 140h8l-1 14h-6z" fill="#2a2d36"/></svg><figcaption>Violine (Geige)</figcaption></figure>`;
  return `<div class="th-vio">${vio}<span class="th-vioeq">≈</span><figure class="th-ic">${staff({ w: 110, h: 110, clef: 'g', aria: 'Violinschlüssel' })}<figcaption>Violinschlüssel</figcaption></figure></div>`;
}
LESSONS.l8 = () => {
  const who = V({ drum: 'Als Schlagzeuger brauchst du den Violinschlüssel nur selten – zum Beispiel für Xylophon, Glockenspiel oder wenn du mit der Band die Melodie mitlesen willst. Dein eigener Schlüssel kommt in der nächsten Lektion.',
    klav: 'Am Klavier liest die rechte Hand meistens im Violinschlüssel. Für die linke Hand lernst du in der nächsten Lektion den Bassschlüssel.',
    sing: 'Sopran und Alt singen im Violinschlüssel. Auch der Tenor liest ihn – mit einer kleinen 8 darunter, denn er singt eine Oktave tiefer.',
    blas: 'Trompete, Klarinette, Querflöte, Saxophon und in der Bläserklasse auch das Tenorhorn lesen den Violinschlüssel.',
    band: 'Gesang, Gitarre und die rechte Hand am Keyboard lesen den Violinschlüssel. Die Gitarre klingt dabei eine Oktave tiefer, als sie notiert ist.',
    allg: 'Geige, Querflöte, Trompete, Klarinette, Blockflöte, Glockenspiel und die rechte Hand am Klavier lesen den Violinschlüssel.', def: '' });
  return { t: TITLES().l8,
    pages: [
      { h: 'Der Taufpate der Noten', x: p('Fünf Linien allein sagen noch nicht, welcher Ton wo steht. Dafür gibt es den <b>Notenschlüssel</b> ganz am Anfang jeder Zeile.',
        'Der Schlüssel „schließt“ das Notensystem auf: Er legt fest, welcher Ton auf einer bestimmten Linie liegt. Von dort aus kann man alle anderen Töne abzählen.',
        'Darum ist der Notenschlüssel so etwas wie der <b>Taufpate der Noten</b>: Erst er gibt ihnen ihre Namen. Ohne Notenschlüssel kann man keine Note genau benennen.'),
        fig: `<p class="th-cap">ohne Schlüssel: Welcher Ton ist das?</p>${staff({ w: 320, notes: [{ s: 2, d: 'w', lab: '?', x: 200 }] })}<p class="th-cap">mit Violinschlüssel: Das ist ein g’!</p>${staff({ w: 320, clef: 'g', clefCls: 'th-drawclef', notes: [{ n: 'g4', d: 'w', lab: "g'", x: 200 }] })}`,
        snd: [S.one("Der Ton g'", MEL() === 'egit' ? 'guitar' : MEL(), AR() === 'band' ? 55 : 67, 1.5)] },
      { h: 'Warum „Violinschlüssel“?', x: p('Man nennt ihn <b>Violinschlüssel</b>, weil er ein bisschen aussieht wie eine <b>aufgestellte Violine</b>: oben der schlanke Hals, unten der runde Bauch.',
        'Außerdem lesen die Violinen (Geigen) ihre Noten in genau diesem Schlüssel. Er ist der bekannteste Notenschlüssel überhaupt.'),
        fig: violinFig(), snd: [S.seq('Violine', 'violin', [[67, 1], [71, 1], [74, 1], [79, 2]], 90)] },
      { h: 'Warum „G-Schlüssel“?', x: p('Der Violinschlüssel heißt auch <b>G-Schlüssel</b>. Er ist aus einem verschnörkelten Buchstaben G entstanden – und er legt die Lage des Tones <b>g’</b> (eingestrichenes g, man schreibt auch g¹) im Notensystem fest.',
        'Seine Schnecke kringelt sich um die <b>2. Linie</b>. Genau dort liegt das g’. Von dort zählst du ab: eine Stufe höher liegt a’, eine Stufe tiefer f’.'),
        fig: staff({ w: 320, clef: 'g', hlLines: [[2, '#e0457b']], notes: [{ n: 'f4', d: 'w', lab: "f'", x: 130 }, { n: 'g4', d: 'w', lab: "g'", x: 200 }, { n: 'a4', d: 'w', lab: "a'", x: 270 }] }),
        snd: [S.seq("f’ – g’ – a’", MEL() === 'egit' ? 'guitar' : MEL(), AR() === 'band' ? [[53, 1], [55, 1.5], [57, 1]] : [[65, 1], [67, 1.5], [69, 1]], 80)] },
      { h: 'So zeichnest du den Violinschlüssel', x: p('1. Setz den Stift auf die <b>2. Linie</b> (dort liegt das g’) und kringle dich wie eine Schnecke nach außen.',
        '2. Zieh den Bogen nach oben, über die 5. Linie hinaus, und mach oben eine kleine Schlaufe.',
        '3. Zieh die Linie gerade nach unten, bis unter das System, und mach unten einen kleinen Haken mit einem Punkt.'),
        fig: staff({ w: 200, h: 120, clef: 'g', clefCls: 'th-drawclef', hlLines: [[2, '#e0457b']], aria: 'Violinschlüssel wird gezeichnet' }), snd: [] },
      { h: 'Wer liest den Violinschlüssel?', x: p('Den Violinschlüssel benutzt man für <b>hohe Töne</b>.', who) + box('Merke: Violinschlüssel = G-Schlüssel. Er sieht aus wie eine aufgestellte Violine und kringelt sich um die 2. Linie – dort liegt g’. Der Notenschlüssel ist der Taufpate der Noten: Ohne ihn hat keine Note einen Namen.'),
        fig: row(icon('violin', 'Geige'), icon('flute', 'Querflöte'), icon('trumpet', 'Trompete'), icon('voice', 'hohe Stimmen')), snd: [] }
    ],
    quiz: [
      { q: 'Warum heißt der Violinschlüssel so?', o: ['Er sieht aus wie eine aufgestellte Violine', 'Er wurde von einem Geigenbauer erfunden', 'Er klingt wie eine Violine'], a: 0, w: 'Oben schlanker Hals, unten runder Bauch – und Geigen lesen ihn.' },
      { q: 'Wie heißt der Violinschlüssel noch?', o: ['G-Schlüssel', 'F-Schlüssel', 'C-Schlüssel'], a: 0, w: 'Er ist aus dem Buchstaben G entstanden.' },
      { q: 'Welchen Ton legt der Violinschlüssel fest?', o: ['g’ (eingestrichenes g)', 'c’', 'f'], a: 0, w: 'Er legt die Lage des g’ fest.' },
      { q: 'Um welche Linie kringelt sich der Violinschlüssel?', o: ['2. Linie', '1. Linie', '4. Linie'], a: 0, w: 'Um die 2. Linie – dort liegt g’.' },
      { q: 'Warum nennt man den Notenschlüssel „Taufpate der Noten“?', o: ['Ohne ihn kann man keine Note genau benennen', 'Er wird bei Taufen gespielt', 'Er steht ganz am Ende'], a: 0, w: 'Erst der Schlüssel gibt den Noten ihre Namen.' },
      { q: 'Welcher Schlüssel ist das?', fig: staff({ w: 160, clef: 'g' }), o: ['Violinschlüssel', 'Bassschlüssel', 'Schlagzeugschlüssel'], a: 0, w: 'Das ist der Violinschlüssel.' },
      { q: 'Wie heißt diese Note?', fig: staff({ w: 200, clef: 'g', notes: [{ n: 'g4', d: 'w', x: 130 }] }), o: ['g’', 'e’', 'h’'], a: 0, w: 'Auf der 2. Linie liegt im Violinschlüssel das g’.' },
      { q: 'Wo fängst du an, wenn du einen Violinschlüssel zeichnest?', o: ['Auf der 2. Linie', 'Ganz oben über dem System', 'Auf der 5. Linie'], a: 0, w: 'Du startest beim g’ auf der 2. Linie und kringelst dich nach außen.' },
      { q: 'Für welche Töne benutzt man den Violinschlüssel?', o: ['Für hohe Töne', 'Für sehr tiefe Töne', 'Für Schlagzeug'], a: 0, w: 'Für tiefe Töne gibt es den Bassschlüssel.' }
    ] };
};

/* ---------- Lektion 9: Der Bassschlüssel (F-Schlüssel) – eigene Lektion (Martin 9.12.) ---------- */
LESSONS.l8b = () => {
  const lowI = AR() === 'band' ? 'bass' : AR() === 'blas' ? 'tuba' : AR() === 'sing' ? 'voice' : AR() === 'allg' ? 'cello' : 'piano';
  const who = V({ drum: 'Als Schlagzeuger liest du den Bassschlüssel vor allem, wenn du mit dem Bassisten zusammen den Groove planst – oder bei Pauken im Orchester.',
    klav: 'Am Klavier liest die <b>linke Hand</b> meistens im Bassschlüssel. Die beiden Systeme für rechts und links werden mit einer geschweiften Klammer verbunden – sie heißt <b>Akkolade</b>.',
    sing: 'Im Chor liest der <b>Bass</b> den Bassschlüssel – manchmal auch der Tenor.',
    blas: 'Posaune, Bariton, Euphonium und Tuba lesen oft den Bassschlüssel. Das Tenorhorn der Bläserklasse liest dagegen den Violinschlüssel.',
    band: 'Der <b>E-Bass</b> liest den Bassschlüssel, am Keyboard die linke Hand.',
    allg: 'Cello, Kontrabass, Fagott, Posaune, Tuba, Pauke und die linke Hand am Klavier lesen den Bassschlüssel.', def: '' });
  return { t: TITLES().l8b,
    pages: [
      { h: 'Ein Schlüssel für tiefe Töne', x: p('Viele Instrumente und Stimmen klingen so tief, dass ihre Noten im Violinschlüssel weit unter dem System stehen würden – mit vielen Hilfslinien. Das kann niemand gut lesen.',
        'Darum gibt es für tiefe Töne einen eigenen Schlüssel: den <b>Bassschlüssel</b>. Schau dir an, wie derselbe tiefe Ton in beiden Schlüsseln aussieht.'),
        fig: `<p class="th-cap">Violinschlüssel: viele Hilfslinien</p>${staff({ w: 300, h: 110, clef: 'g', notes: [{ n: 'c3', d: 'w', x: 200 }] })}<p class="th-cap">Bassschlüssel: ganz einfach</p>${staff({ w: 300, clef: 'f', notes: [{ n: 'c3', d: 'w', x: 200, lab: 'c' }] })}`,
        snd: [S.one('Der tiefe Ton c', lowI, 48, 1.6)] },
      { h: 'Warum „F-Schlüssel“?', x: p('Der Bassschlüssel heißt auch <b>F-Schlüssel</b>. Er ist aus dem Buchstaben F entstanden – und er legt die Lage des Tones <b>f</b> (kleines f) fest.',
        'Seine <b>zwei Punkte</b> umrahmen die <b>4. Linie</b>. Genau dort liegt das f. Von dort zählst du ab: eine Stufe höher g, eine Stufe tiefer e.'),
        fig: staff({ w: 320, clef: 'f', hlLines: [[6, '#2f6fb5']], notes: [{ n: 'e3', d: 'w', lab: 'e', x: 130 }, { n: 'f3', d: 'w', lab: 'f', x: 200 }, { n: 'g3', d: 'w', lab: 'g', x: 270 }] }),
        snd: [S.seq('e – f – g', lowI, [[52, 1], [53, 1.5], [55, 1]], 80)] },
      { h: 'So zeichnest du den Bassschlüssel', x: p('1. Setz einen dicken <b>Punkt auf die 4. Linie</b> (dort liegt das f).',
        '2. Zieh von dort einen Bogen nach oben und rechts herum – wie ein umgedrehtes C – und lass ihn nach unten bis etwa zur 2. Linie auslaufen.',
        '3. Setz rechts daneben <b>zwei Punkte</b>: einen über und einen unter der 4. Linie.'),
        fig: staff({ w: 200, h: 100, clef: 'f', clefCls: 'th-drawclef', hlLines: [[6, '#2f6fb5']], aria: 'Bassschlüssel wird gezeichnet' }), snd: [] },
      { h: 'Die Noten im Bassschlüssel', x: p('Im Bassschlüssel liegen die Töne anders als im Violinschlüssel. Auf den Linien von unten: <b>G – H – D – F – A</b>. Merksatz: „<b>G</b>rüne <b>H</b>unde <b>D</b>ürfen <b>F</b>ast <b>A</b>lles“.',
        'In den Zwischenräumen von unten: <b>A – C – E – G</b>. Merksatz: „<b>A</b>lle <b>C</b>owboys <b>E</b>ssen <b>G</b>urken“.'),
        fig: staff({ w: 340, clef: 'f', notes: [{ n: 'g2', d: 'w', lab: 'G' }, { n: 'h2', d: 'w', lab: 'H' }, { n: 'd3', d: 'w', lab: 'd' }, { n: 'f3', d: 'w', lab: 'f' }, { n: 'a3', d: 'w', lab: 'a' }] }) + staff({ w: 340, clef: 'f', notes: [{ n: 'a2', d: 'w', lab: 'A' }, { n: 'c3', d: 'w', lab: 'c' }, { n: 'e3', d: 'w', lab: 'e' }, { n: 'g3', d: 'w', lab: 'g' }] }),
        snd: [S.seq('Linien: G – H – d – f – a', lowI, [[43, 1], [47, 1], [50, 1], [53, 1], [57, 1.5]], 90), S.seq('Zwischenräume: A – c – e – g', lowI, [[45, 1], [48, 1], [52, 1], [55, 1.5]], 90)] },
      { h: 'Wer liest den Bassschlüssel?', x: p(who, 'Es gibt noch mehr Schlüssel: Der <b>C-Schlüssel</b> zeigt, wo das c’ liegt – ihn liest zum Beispiel die Bratsche. Und der <b>Schlagzeugschlüssel</b> (zwei dicke Striche) steht vor Noten für Schlaginstrumente.') +
        box('Merke: Bassschlüssel = F-Schlüssel, für tiefe Töne. Seine zwei Punkte umrahmen die 4. Linie – dort liegt f. Linien: G – H – D – F – A, Zwischenräume: A – C – E – G.'),
        fig: AR() === 'klav' ? `<div class="th-akk">${staff({ w: 320, clef: 'g', notes: [{ n: 'e4' }, { n: 'g4' }, { n: 'c5', d: 'h' }] })}${staff({ w: 320, clef: 'f', notes: [{ n: 'c3', d: 'h' }, { n: 'g2', d: 'h' }] })}</div>` : row(icon('violin', 'Cello', 80), icon('bass', 'E-Bass'), icon('horn', 'Tuba'), icon('voice', 'Bass', 70)), snd: [] }
    ],
    quiz: [
      { q: 'Wie heißt der Bassschlüssel noch?', o: ['F-Schlüssel', 'G-Schlüssel', 'Neutraler Schlüssel'], a: 0, w: 'Er ist aus dem Buchstaben F entstanden.' },
      { q: 'Welche Linie umrahmen die Punkte des Bassschlüssels?', o: ['4. Linie', '2. Linie', '3. Linie'], a: 0, w: 'Die 4. Linie – dort liegt f.' },
      { q: 'Welchen Ton legt der Bassschlüssel fest?', o: ['f (kleines f)', 'g’', 'c’'], a: 0, w: 'Die Punkte zeigen auf das f.' },
      { q: 'Wozu braucht man den Bassschlüssel?', o: ['Für tiefe Töne, damit man nicht so viele Hilfslinien braucht', 'Für besonders laute Töne', 'Nur für das Schlagzeug'], a: 0, w: 'Tiefe Töne lassen sich im Bassschlüssel viel besser lesen.' },
      { q: 'Welcher Schlüssel ist das?', fig: staff({ w: 160, clef: 'f' }), o: ['Bassschlüssel', 'Violinschlüssel', 'Schlagzeugschlüssel'], a: 0, w: 'Bogen mit zwei Punkten = Bassschlüssel.' },
      { q: 'Wie heißen die Töne auf den Linien im Bassschlüssel (von unten)?', o: ['G – H – D – F – A', 'E – G – H – D – F', 'A – C – E – G'], a: 0, w: '„Grüne Hunde dürfen fast alles“.' },
      { q: 'Wie heißt diese Note im Bassschlüssel?', fig: staff({ w: 200, clef: 'f', notes: [{ n: 'f3', d: 'w', x: 130 }] }), o: ['f', 'g', 'd'], a: 0, w: 'Auf der 4. Linie zwischen den Punkten liegt f.' },
      { q: V({ klav: 'Welche Hand liest am Klavier meistens den Bassschlüssel?', sing: 'Welche Stimme liest im Chor den Bassschlüssel?', band: 'Welches Band-Instrument liest den Bassschlüssel?', blas: 'Welches Blasinstrument liest oft den Bassschlüssel?', def: 'Welches Instrument liest den Bassschlüssel?' }),
        o: V({ klav: ['die linke Hand', 'die rechte Hand'], sing: ['der Bass', 'der Sopran'], band: ['der E-Bass', 'die Hi-Hat'], blas: ['die Tuba', 'die Querflöte'], def: ['das Cello', 'die Querflöte'] }), a: 0, w: 'Genau – tiefe Instrumente und Stimmen lesen den Bassschlüssel.' }
    ] };
};

/* ---------- Nur Schlagzeug: Der Schlagzeugschlüssel – eigene Lektion (Martin 9.12.) ---------- */
LESSONS.l8c = () => {
  if (AR() !== 'drum') return null;
  return { t: TITLES().l8c,
    pages: [
      { h: 'Ein Schlüssel ohne Töne', x: p('Trommeln und Becken haben keinen genauen Ton wie ein Klavier. Darum braucht das Schlagzeug einen eigenen Schlüssel: den <b>Schlagzeugschlüssel</b>. Man nennt ihn auch <b>neutralen Schlüssel</b>.',
        'Er besteht aus <b>zwei dicken, senkrechten Strichen</b> in der Mitte des Systems. Er legt keinen Ton fest – er sagt nur: Hier kommen Noten für Schlaginstrumente.'),
        fig: row(clefBig('perc'), clefBig('g')) + '<p class="th-cap">links: Schlagzeugschlüssel · rechts: Violinschlüssel</p>', snd: [S.hit('Snare', 'sn', 4, 0.4)] },
      { h: 'Jedes Instrument hat seinen Platz', x: p('Beim Schlagzeugschlüssel bedeutet jede Linie und jeder Zwischenraum ein <b>Instrument</b>. Die Regel ist leicht: <b>unten</b> die tiefen Trommeln, die man mit dem Fuß spielt, <b>in der Mitte</b> Snare und Toms, <b>oben</b> die Becken.'),
        fig: staff({ w: 340, clef: 'perc', h: 110, notes: [{ s: 1, lab: 'Bass', up: false }, { s: 3, lab: 'Stand-Tom', up: false }, { s: 5, lab: 'Snare' }, { s: 7, lab: 'Tom 1' }, { s: 9, x9: true, lab: 'Hi-Hat' }, { s: 11, x9: true, lab: 'Crash' }].map(n => ({ ...n, d: 'q' })) }),
        snd: [S.hit('Bass Drum', 'bd', 2, 0.5), S.hit('Stand-Tom', 'ft', 2, 0.5), S.hit('Snare', 'sn', 2, 0.5), S.hit('Tom 1', 't1', 2, 0.5), S.hit('Hi-Hat', 'hh', 4, 0.3), S.hit('Crash', 'cr', 1, 1.5)] },
      { h: 'Köpfe und Kreuze', x: p('<b>Trommeln</b> (Bass Drum, Snare, Toms) bekommen einen <b>runden Notenkopf</b>.', '<b>Becken</b> und <b>Hi-Hat</b> bekommen ein <b>Kreuz (x)</b>. So siehst du sofort, ob du auf eine Trommel oder ein Becken schlägst.'),
        fig: staff({ w: 320, clef: 'perc', notes: [{ s: 5, d: 'q', lab: 'Trommel', x: 130 }, { s: 9, d: 'q', x9: true, lab: 'Becken', x: 230 }] }), snd: [S.hit('Trommel (Snare)', 'sn', 2, 0.5), S.hit('Becken (Hi-Hat)', 'hh', 4, 0.3)] },
      { h: 'So zeichnest du den Schlagzeugschlüssel', x: p('Zeichne <b>zwei dicke, senkrechte Striche</b> nebeneinander. Sie reichen von der <b>2. bis zur 4. Linie</b> – genau in die Mitte des Systems.') +
        box('Merke: Schlagzeugschlüssel = neutraler Schlüssel = zwei dicke Striche. Er legt keinen Ton fest. Jede Linie ist ein Instrument: unten Bass Drum, Mitte Snare, oben Becken. Trommeln = runder Kopf, Becken = Kreuz.'),
        fig: staff({ w: 200, h: 100, clef: 'perc', hlLines: [[2, '#e0457b'], [6, '#e0457b']] }), snd: [] }
    ],
    quiz: [
      { q: 'Wie sieht der Schlagzeugschlüssel aus?', o: ['Zwei dicke, senkrechte Striche', 'Wie eine aufgestellte Violine', 'Ein Bogen mit zwei Punkten'], a: 0, w: 'Zwei dicke Striche in der Mitte des Systems.' },
      { q: 'Wie heißt der Schlagzeugschlüssel noch?', o: ['Neutraler Schlüssel', 'G-Schlüssel', 'F-Schlüssel'], a: 0, w: 'Er ist „neutral“, weil er keinen Ton festlegt.' },
      { q: 'Was bedeutet beim Schlagzeugschlüssel eine Linie?', o: ['Ein Instrument', 'Einen Ton', 'Eine Lautstärke'], a: 0, w: 'Jede Linie und jeder Zwischenraum ist ein Instrument.' },
      { q: 'Welches Instrument steht ganz unten?', o: ['Bass Drum', 'Crash-Becken', 'Hi-Hat'], a: 0, w: 'Unten die tiefen Trommeln – ganz unten die Bass Drum.' },
      { q: 'Welchen Notenkopf bekommen Becken?', o: ['Ein Kreuz (x)', 'Einen runden Kopf', 'Gar keinen'], a: 0, w: 'Becken und Hi-Hat bekommen ein Kreuz.' },
      { q: 'Welcher Schlüssel ist das?', fig: staff({ w: 160, clef: 'perc' }), o: ['Schlagzeugschlüssel', 'Violinschlüssel', 'Bassschlüssel'], a: 0, w: 'Zwei dicke Striche = Schlagzeugschlüssel.' },
      { q: 'Warum legt der Schlagzeugschlüssel keinen Ton fest?', o: ['Weil Trommeln und Becken keinen genauen Ton haben', 'Weil Schlagzeuger keine Noten lesen', 'Weil er zu klein ist'], a: 0, w: 'Schlaginstrumente ohne genaue Tonhöhe brauchen keinen Ton-Schlüssel.' }
    ] };
};

/* ---------- Lektion 9: Die Notennamen ---------- */
LESSONS.l9 = () => {
  const ns = ['c4', 'd4', 'e4', 'f4', 'g4', 'a4', 'h4', 'c5'], ms = ns.map(midiOf), sid = 'thNames';
  const hl = i => { document.querySelectorAll('.' + sid + ' .th-n').forEach((g, j) => g.classList.toggle('th-on', j === i)); document.querySelectorAll('.th-kbsync [data-m]').forEach(k => k.classList.toggle('th-on', +k.dataset.m === ms[i])); };
  const qn = pick(['c4', 'd4', 'e4', 'f4', 'g4', 'a4', 'h4', 'c5', 'd5']), wrong = shuffle(NN.filter(x => x !== qn[0])).slice(0, 3);
  const qk = pick([60, 62, 64, 65, 67, 69, 71]), qkn = NN[SEMI.indexOf(qk % 12)];
  const ex = V({ band: { h: 'Notennamen an der Gitarre', x: 'Die sechs Saiten der Gitarre heißen von tief nach hoch: E – A – D – G – H – E. Merksatz: „Eine Alte Dame Geht Heute Einkaufen“. Der E-Bass hat die vier tiefsten davon: E – A – D – G.', snd: [S.seq('Leere Gitarrensaiten', 'guitar', [[40, 1], [45, 1], [50, 1], [55, 1], [59, 1], [64, 2]], 80)] },
    sing: { h: 'Notennamen und Solmisation', x: 'Beim Singen benutzt man oft zusätzlich die Silben von Guido von Arezzo: do – re – mi – fa – so – la – ti – do. Sie passen zu c – d – e – f – g – a – h – c.', snd: [S.seq('do re mi fa so la ti do', 'voice', ms.map(m => [m, 1]), 100, hl)] },
    drum: { h: 'Und am Schlagzeug?', x: 'Trommeln haben keinen genauen Ton – aber Notennamen brauchst du trotzdem: In der Band sagt man zum Beispiel „Der Song ist in G-Dur“. Und Toms kann man auf verschiedene Töne stimmen.', snd: [S.hit('Tom 1 (höher)', 't1', 2, 0.4), S.hit('Stand-Tom (tiefer)', 'ft', 2, 0.4)] },
    allg: { h: 'Notennamen auf dem Glockenspiel', x: 'Auf Orff-Instrumenten wie Glockenspiel und Xylophon stehen die Notennamen oft direkt auf den Plättchen. So kannst du Melodien aus Noten sofort nachspielen.', snd: [S.seq('Glockenspiel: c bis c', 'glock', ms.map(m => [m + 12, 0.8]), 110, hl)] },
    blas: { h: 'Notennamen auf deinem Instrument', x: 'Für jeden Notennamen gibt es auf deinem Blasinstrument einen Griff. Auf der Trompete spielst du zum Beispiel das notierte c’ ohne Ventile, das d’ mit dem 1. und 3. Ventil.', snd: [S.seq('Trompete: c d e f g', 'trumpet', ms.slice(0, 5).map(m => [m, 1]), 100, hl)] },
    klav: { h: 'Die Tasten finden', x: 'Auf dem Klavier wiederholen sich die Tasten immer wieder. Du findest jedes c links neben den zwei schwarzen Tasten. Das c in der Mitte der Klaviatur heißt eingestrichenes c (c’).', snd: [S.seq('Alle c auf dem Klavier', 'piano', [36, 48, 60, 72, 84].map(m => [m, 1]), 90)] }, def: null });
  return { t: TITLES().l9,
    pages: [
      { h: 'Sieben Stammtöne', x: p('Es gibt sieben <b>Stammtöne</b>. Bei uns heißen sie: <b>c – d – e – f – g – a – h</b>. Danach beginnt es wieder von vorn mit c, nur höher.',
        'Im Englischen heißt das h übrigens „B“. Darum steht auf manchen Keyboards und in Songbüchern B statt H.'),
        fig: `<div class="th-abc">${['c', 'd', 'e', 'f', 'g', 'a', 'h', 'c'].map((n, i) => `<span style="animation-delay:${i * 0.15}s">${n}</span>`).join('')}</div>`, snd: [S.seq('c d e f g a h c', MEL(), ms.map(m => [m + (AR() === 'band' ? -12 : 0), 1]), 100)] },
      { h: 'Die Klaviatur als Landkarte', x: p('Auf der Klaviatur kann man die Töne gut sehen. Die schwarzen Tasten sind in Zweier- und Dreiergruppen angeordnet.',
        'Das <b>c</b> liegt immer direkt <b>links neben den zwei schwarzen Tasten</b>. Von dort zählst du weiter: d, e, f, g, a, h.'),
        fig: keyboard({ from: 48, to: 72, labels: true, ww: 26 }), snd: [S.seq('Von c bis c', 'piano', ms.map(m => [m, 0.8]), 110)] },
      { h: 'Die Notennamen im Violinschlüssel', x: p('Im Violinschlüssel liegt das <b>c’</b> auf der ersten Hilfslinie unter dem System. Von dort geht es Schritt für Schritt aufwärts: d’ unter der 1. Linie, e’ auf der 1. Linie, f’ im 1. Zwischenraum, g’ auf der 2. Linie …',
        'Hör zu und schau mit: Note und Taste leuchten gleichzeitig.'),
        fig: staff({ w: 340, clef: 'g', notes: ns.map(n => ({ n, d: 'q', lab: DE(n) })), cls: sid }) + `<div class="th-kbsync">${keyboard({ from: 60, to: 72, labels: true, ww: 26, wh: 80 })}</div>`, snd: [S.seq('Mitlesen', AR() === 'drum' ? 'xylo' : MEL() === 'egit' ? 'piano' : MEL(), ms.map(m => [m, 1]), 90, hl)] },
      { h: 'Merkhilfen', x: p('Die Töne auf den Linien im Violinschlüssel von unten: <b>e – g – h – d – f</b>. Merksatz: „<b>E</b>s <b>G</b>eht <b>H</b>ans <b>D</b>urch <b>F</b>elder“.',
        'Die Töne in den Zwischenräumen von unten ergeben ein Wort: <b>f – a – c – e</b>.') ,
        fig: staff({ w: 340, clef: 'g', notes: [{ n: 'e4', d: 'w', lab: 'e' }, { n: 'g4', d: 'w', lab: 'g' }, { n: 'h4', d: 'w', lab: 'h' }, { n: 'd5', d: 'w', lab: 'd' }, { n: 'f5', d: 'w', lab: 'f' }] }) + staff({ w: 340, clef: 'g', notes: [{ n: 'f4', d: 'w', lab: 'f' }, { n: 'a4', d: 'w', lab: 'a' }, { n: 'c5', d: 'w', lab: 'c' }, { n: 'e5', d: 'w', lab: 'e' }] }), snd: [] },
      ...(ex ? [{ h: ex.h, x: p(ex.x) + box('Merke: c – d – e – f – g – a – h – c. Das c liegt links neben den zwei schwarzen Tasten. Linien im Violinschlüssel: e – g – h – d – f, Zwischenräume: f – a – c – e.'), fig: AR() === 'band' ? row(icon('guitar', 'E A D G H E', 80), icon('bass', 'E A D G', 80)) : AR() === 'drum' ? '<div class="th-kitbox" id="thKit"></div>' : AR() === 'klav' ? keyboard({ from: 36, to: 84, ww: 10, wh: 60, mark: { 36: '#f2b632', 48: '#f2b632', 60: '#e0457b', 72: '#f2b632', 84: '#f2b632' } }) : staff({ w: 340, clef: 'g', notes: ns.map(n => ({ n, d: 'q', lab: DE(n) })), cls: sid }), snd: ex.snd, kit: AR() === 'drum' ? 't1' : false }] : [])
    ],
    quiz: [
      { q: 'Wie viele Stammtöne gibt es?', o: ['7', '8', '12'], a: 0, w: 'c, d, e, f, g, a, h – sieben Stammtöne.' },
      { q: 'Welcher Ton kommt nach a?', o: ['h', 'b', 'c'], a: 0, w: '… g – a – h – c.' },
      { q: 'Wie heißt das h im Englischen?', o: ['B', 'H', 'C'], a: 0, w: 'Im Englischen heißt das h „B“.' },
      { q: 'Wo liegt auf der Klaviatur das c?', o: ['Links neben den zwei schwarzen Tasten', 'Links neben den drei schwarzen Tasten', 'Ganz rechts'], a: 0, w: 'Das c liegt immer links neben der Zweiergruppe.' },
      { q: 'Wie heißt diese Note?', fig: staff({ w: 180, clef: 'g', notes: [{ n: qn, d: 'w', x: 120 }] }), o: shuffle([qn[0], ...wrong]), a: -1, ok: qn[0], w: 'Das ist ein ' + qn[0] + '.' },
      { q: 'Wie heißt die markierte Taste?', fig: keyboard({ from: 60, to: 71, mark: { [qk]: '#e0457b' } }), o: shuffle([qkn, ...shuffle(NN.filter(x => x !== qkn)).slice(0, 2)]), a: -1, ok: qkn, w: 'Das ist ein ' + qkn + '.' },
      { q: 'Wo liegt im Violinschlüssel das c’?', o: ['Auf der ersten Hilfslinie unten', 'Auf der 1. Linie', 'Im 3. Zwischenraum'], a: 0, w: 'Das c’ braucht eine Hilfslinie unter dem System.' },
      { q: 'Welche Töne liegen in den Zwischenräumen (von unten)?', o: ['f – a – c – e', 'e – g – h – d', 'c – d – e – f'], a: 0, w: 'Die Zwischenräume ergeben das Wort FACE.' }
    ] };
};

/* ---------- Lektion 10: Noten für mein Instrument (je Bereich) ---------- */
LESSONS.l10 = () => ({ drum: l10drum, klav: l10klav, sing: l10sing, blas: l10blas, band: l10band, allg: l10allg }[AR()] || l10allg)();
function drumNotes(g, bars) { try { if (window.DRUM && window.DRUM.notation) { window.DRUM.css(); return `<div class="th-dn">${window.DRUM.notation(g, bars || 1, { id: 'thDnHl' })}</div>`; } } catch (e) {} return ''; }
function l10drum() {
  const map = [['Hi-Hat', 'x über der 5. Linie', 'hh'], ['Crash', 'x über der Hilfslinie', 'cr'], ['Tom 1', '4. Zwischenraum', 't1'], ['Snare', '3. Zwischenraum', 'sn'], ['Stand-Tom', '2. Zwischenraum', 'ft'], ['Bass Drum', 'unterster Zwischenraum', 'bd']];
  const beat = { hh: 'x.x.x.x.x.x.x.x.', sn: '....x.......x...', bd: 'x.......x.......' };
  return { t: TITLES().l10,
    pages: [
      { h: 'Jede Linie ein Instrument', x: p('Schlagzeugnoten stehen im <b>neutralen Schlüssel</b>. Hier bedeutet die Höhe keinen Ton, sondern ein <b>Instrument</b>: Unten stehen die tiefen Trommeln, oben die Becken.',
        'Trommeln bekommen einen runden Notenkopf, Becken und Hi-Hat ein <b>Kreuz (x)</b>.'),
        fig: staff({ w: 340, clef: 'perc', h: 110, notes: [{ s: 1, lab: 'Bass', up: false }, { s: 3, lab: 'Stand-Tom', up: false }, { s: 5, lab: 'Snare' }, { s: 7, lab: 'Tom 1' }, { s: 9, x9: true, lab: 'Hi-Hat' }, { s: 11, x9: true, lab: 'Crash' }].map(n => ({ ...n, d: 'q' })) }),
        snd: map.slice().reverse().map(m => S.hit(m[0], m[2], m[2] === 'cr' ? 1 : 2, m[2] === 'cr' ? 1.5 : 0.4)) },
      { h: 'Die wichtigsten drei', x: p('Für die meisten Beats brauchst du nur drei Instrumente:', '<b>Bass Drum</b>: im untersten Zwischenraum, Hals nach unten (Fuß).', '<b>Snare</b>: im 3. Zwischenraum, Hals nach oben.', '<b>Hi-Hat</b>: Kreuz über dem System, Hals nach oben.'),
        fig: '<div class="th-kitbox" id="thKit"></div>', kit: 'sn', snd: [S.hit('Bass Drum', 'bd', 2, 0.5), S.hit('Snare', 'sn', 2, 0.5), S.hit('Hi-Hat', 'hh', 4, 0.3)] },
      { h: 'Ein Beat in Noten', x: p('So sieht ein einfacher Rock-Beat aus: Die Hi-Hat spielt durchgehend Achtel, die Snare auf 2 und 4, die Bass Drum auf 1 und 3. Hör zu und lies mit.'),
        fig: drumNotes(beat, 1), snd: [S.grid('Beat anhören', beat, 84, 4, i => dnHl(i))] },
      { h: 'Hände und Füße', x: p('Hälse nach <b>oben</b> = meistens Hände (Snare, Hi-Hat, Toms, Becken). Hälse nach <b>unten</b> = Füße (Bass Drum, manchmal Hi-Hat mit dem Fuß).',
        'Manchmal steht über den Noten, mit welcher Hand du spielst: <b>R</b> = rechts, <b>L</b> = links.') + box('Merke: Neutraler Schlüssel. Unten Bass Drum, Mitte Snare (3. Zwischenraum), oben Hi-Hat und Becken mit Kreuz. Hals oben = Hände, Hals unten = Füße.'),
        fig: drumNotes({ hh: 'x.x.x.x.x.x.x.x.', sn: '....x.......x...', bd: 'x.....x.x.......' }, 1), snd: [S.grid('Variante anhören', { hh: 'x.x.x.x.x.x.x.x.', sn: '....x.......x...', bd: 'x.....x.x.......' }, 84, 4, i => dnHl(i))] }
    ],
    quiz: [
      { q: 'Was bedeutet die Höhe einer Note in Schlagzeugnoten?', o: ['Welches Instrument gespielt wird', 'Wie hoch der Ton klingt', 'Wie laut gespielt wird'], a: 0, w: 'Jede Linie und jeder Zwischenraum steht für ein Instrument.' },
      { q: 'Wo steht die Bass Drum?', o: ['Im untersten Zwischenraum', 'Über dem System', 'Auf der 5. Linie'], a: 0, w: 'Ganz unten – sie ist die tiefste Trommel.' },
      { q: 'Wo steht die Snare?', o: ['Im 3. Zwischenraum', 'Im 1. Zwischenraum', 'Über dem System'], a: 0, w: 'Die Snare steht im 3. Zwischenraum.' },
      { q: 'Welchen Notenkopf bekommen Hi-Hat und Becken?', o: ['Ein Kreuz (x)', 'Einen runden Kopf', 'Ein Dreieck'], a: 0, w: 'Becken und Hi-Hat werden mit x notiert.' },
      { q: 'Was bedeutet ein Notenhals nach unten meistens?', o: ['Fuß', 'Linke Hand', 'Pause'], a: 0, w: 'Hals nach unten = Fuß (z. B. Bass Drum).' },
      { q: 'Welches Instrument ist hier markiert?', fig: staff({ w: 200, clef: 'perc', notes: [{ s: 5, d: 'q', x: 120, cls: 'th-red' }] }), o: ['Snare', 'Bass Drum', 'Hi-Hat'], a: 0, w: '3. Zwischenraum = Snare.' },
      { q: 'Welches Instrument ist hier markiert?', fig: staff({ w: 200, clef: 'perc', notes: [{ s: 9, d: 'q', x: 120, x9: true, cls: 'th-red' }] }), o: ['Hi-Hat', 'Snare', 'Stand-Tom'], a: 0, w: 'Kreuz über dem System = Hi-Hat.' },
      { q: 'Was bedeutet „R“ über einer Note?', o: ['Rechte Hand', 'Ride-Becken', 'Ruhig spielen'], a: 0, w: 'R = rechts, L = links.' }
    ] };
}
function dnHl(i) { const r = $('#thDnHl'); if (!r) return; if (i < 0) { r.setAttribute('x', -40); return; } const LS = 19, x = 36 + 16 + i * LS; r.setAttribute('x', x); }
function l10klav() {
  return { t: TITLES().l10,
    pages: [
      { h: 'Zwei Systeme für zwei Hände', x: p('Klaviernoten haben meistens <b>zwei Notensysteme</b> übereinander, die mit einer geschweiften Klammer verbunden sind – der <b>Akkolade</b>.',
        'Oben steht der <b>Violinschlüssel</b> für die rechte Hand, unten der <b>Bassschlüssel</b> für die linke Hand. Beide Systeme liest du gleichzeitig.'),
        fig: `<div class="th-akk">${staff({ w: 320, clef: 'g', notes: [{ n: 'c5' }, { n: 'h4' }, { n: 'a4' }, { n: 'g4', d: 'h' }] })}${staff({ w: 320, clef: 'f', notes: [{ n: 'c3', d: 'h' }, { n: 'g2', d: 'h' }] })}</div>`,
        snd: [{ l: 'Beide Hände', f: t => { const b = 0.55; [72, 71, 69].forEach((m, i) => I('piano', m, t + i * b, b)); I('piano', 67, t + 3 * b, b * 2); I('piano', 48, t, b * 2); I('piano', 43, t + 2 * b, b * 2); return 6 * b + 0.6; } }] },
      { h: 'Das mittlere c', x: p('Das <b>c’</b> (eingestrichenes c) liegt genau in der Mitte – zwischen den beiden Systemen. Im Violinschlüssel steht es auf der ersten Hilfslinie <b>unten</b>, im Bassschlüssel auf der ersten Hilfslinie <b>oben</b>. Es ist dieselbe Taste!'),
        fig: row(staff({ w: 150, clef: 'g', notes: [{ n: 'c4', d: 'w', x: 100, cls: 'th-red' }] }), staff({ w: 150, clef: 'f', notes: [{ s: 10, d: 'w', x: 100, cls: 'th-red' }] })) + keyboard({ from: 48, to: 72, ww: 20, wh: 70, mark: { 60: '#e0457b' } }), snd: [S.one("Das c'", 'piano', 60, 1.5)] },
      { h: 'Fingersatz', x: p('Über oder unter den Noten stehen oft kleine Zahlen: der <b>Fingersatz</b>. Er sagt dir, mit welchem Finger du spielst.',
        'Bei beiden Händen gilt: <b>1 = Daumen</b>, 2 = Zeigefinger, 3 = Mittelfinger, 4 = Ringfinger, 5 = kleiner Finger.') + box('Merke: Akkolade = zwei Systeme. Oben Violinschlüssel (rechte Hand), unten Bassschlüssel (linke Hand). c’ liegt in der Mitte. Fingersatz: 1 = Daumen bis 5 = kleiner Finger.'),
        fig: handFig(), snd: [S.seq('Rechte Hand 1–2–3–4–5', 'piano', [60, 62, 64, 65, 67].map(m => [m, 1]), 100)] }
    ],
    quiz: [
      { q: 'Wie heißt die Klammer, die zwei Notensysteme verbindet?', o: ['Akkolade', 'Haltebogen', 'Taktstrich'], a: 0, w: 'Die Akkolade verbindet die Systeme für beide Hände.' },
      { q: 'Welchen Schlüssel liest die rechte Hand meistens?', o: ['Violinschlüssel', 'Bassschlüssel'], a: 0, w: 'Rechte Hand oben, Violinschlüssel.' },
      { q: 'Welcher Finger hat die Nummer 1?', o: ['Der Daumen', 'Der kleine Finger', 'Der Zeigefinger'], a: 0, w: '1 = Daumen.' },
      { q: 'Welcher Finger hat die Nummer 5?', o: ['Der kleine Finger', 'Der Daumen', 'Der Mittelfinger'], a: 0, w: '5 = kleiner Finger.' },
      { q: 'Wo steht das c’ im Bassschlüssel?', o: ['Auf der ersten Hilfslinie oben', 'Auf der 1. Linie', 'Im untersten Zwischenraum'], a: 0, w: 'Im Bassschlüssel liegt das c’ eine Hilfslinie über dem System.' },
      { q: 'Liest man die beiden Systeme nacheinander oder gleichzeitig?', o: ['Gleichzeitig', 'Erst oben, dann unten'], a: 0, w: 'Was übereinander steht, klingt gleichzeitig.' }
    ] };
}
function handFig() { return `<svg class="th-svg" viewBox="0 0 220 150" role="img" aria-label="Hand mit Fingernummern"><g fill="#f6dccb" stroke="currentColor" stroke-width="1.5"><rect x="50" y="70" width="110" height="70" rx="30"/><rect x="58" y="22" width="20" height="60" rx="10"/><rect x="82" y="10" width="20" height="70" rx="10"/><rect x="106" y="16" width="20" height="64" rx="10"/><rect x="130" y="30" width="18" height="52" rx="9"/><rect x="20" y="78" width="46" height="20" rx="10" transform="rotate(-30 40 88)"/></g><g class="th-fnum"><text x="30" y="72">1</text><text x="68" y="18">2</text><text x="92" y="6">3</text><text x="116" y="12">4</text><text x="139" y="26">5</text></g><text class="th-lab2" x="70" y="148">rechte Hand</text></svg>`; }
function l10sing() {
  const voices = [['Sopran', 72, 'hohe Frauen- und Kinderstimme', 'g'], ['Alt', 64, 'tiefe Frauen- und Kinderstimme', 'g'], ['Tenor', 57, 'hohe Männerstimme', 'g8'], ['Bass', 48, 'tiefe Männerstimme', 'f']];
  return { t: TITLES().l10,
    pages: [
      { h: 'Die vier Stimmlagen', x: p('Im Chor gibt es vier Hauptstimmen, von hoch nach tief: <b>Sopran</b>, <b>Alt</b>, <b>Tenor</b> und <b>Bass</b>. Man kürzt das mit <b>SATB</b> ab.',
        'Kinder singen meist Sopran oder Alt – egal ob Mädchen oder Junge.'), fig: `<div class="th-satb">${voices.map(v => `<div><b>${v[0]}</b><span>${v[2]}</span></div>`).join('')}</div>`,
        snd: voices.map(v => S.seq(v[0], 'voice', [[v[1], 1], [v[1] + 2, 1], [v[1] + 4, 2]], 90)) },
      { h: 'Chornoten lesen', x: p('In Chornoten hat oft jede Stimme ein eigenes System. Sopran und Alt lesen den Violinschlüssel. Der Tenor liest einen Violinschlüssel mit einer kleinen 8 darunter: Er singt alles eine Oktave tiefer. Der Bass liest den Bassschlüssel.',
        'Manchmal stehen auch zwei Stimmen in einem System: Hälse nach oben = obere Stimme (z. B. Sopran), Hälse nach unten = untere Stimme (z. B. Alt).'),
        fig: staff({ w: 320, clef: 'g', notes: [{ n: 'e5', up: true, x: 106 }, { n: 'c5', up: false, x: 106 }, { n: 'd5', up: true, x: 170 }, { n: 'h4', up: false, x: 170 }, { n: 'c5', up: true, d: 'h', x: 240 }, { n: 'g4', up: false, d: 'h', x: 240 }] }),
        snd: [{ l: 'Sopran und Alt zusammen', f: t => { const b = 0.6; [[76, 72], [74, 71], [72, 67]].forEach(([s, a], i) => { I('voice', s, t + i * b, (i === 2 ? 2 : 1) * b); I('voice_o', a, t + i * b, (i === 2 ? 2 : 1) * b, 0.8); }); return 4 * b + 0.5; } }] },
      { h: 'Text unter den Noten', x: p('Unter Chornoten steht der Liedtext. Jede Silbe gehört zu einer Note. Wörter werden mit Bindestrichen in Silben getrennt: „Mu - sik“.',
        'Singt man eine Silbe auf mehreren Tönen, zeigt ein Bogen oder ein langer Strich das an.') + box('Merke: Sopran, Alt (Violinschlüssel), Tenor (Violinschlüssel mit 8, eine Oktave tiefer), Bass (Bassschlüssel). Jede Silbe gehört zu einer Note.'),
        fig: staff({ w: 320, h: 100, clef: 'g', notes: [{ n: 'g4', lab: 'Sin' }, { n: 'a4', lab: '- gen' }, { n: 'h4', lab: 'macht' }, { n: 'c5', d: 'h', lab: 'Spaß' }] }), snd: [S.seq('Anhören', 'voice', [[67, 1], [69, 1], [71, 1], [72, 2]], 90)] }
    ],
    quiz: [
      { q: 'Welche Stimme ist die höchste?', o: ['Sopran', 'Alt', 'Tenor'], a: 0, w: 'Sopran ist die höchste Stimme.' },
      { q: 'Was bedeutet SATB?', o: ['Sopran, Alt, Tenor, Bass', 'Singen, Atmen, Tanzen, Bewegen', 'Sehr Allegro, Tempo Besser'], a: 0, w: 'Die vier Chorstimmen.' },
      { q: 'Welchen Schlüssel liest der Bass?', o: ['Bassschlüssel', 'Violinschlüssel'], a: 0, w: 'Der Bass liest den Bassschlüssel.' },
      { q: 'Was bedeutet die kleine 8 unter dem Violinschlüssel beim Tenor?', o: ['Eine Oktave tiefer singen', 'Acht Takte Pause', 'Achtel singen'], a: 0, w: 'Der Tenor klingt eine Oktave tiefer als notiert.' },
      { q: 'Hör zu: Welche Stimmlage ist das?', snd: S.seq('Anhören', 'voice', [[45, 1], [47, 1], [48, 2]], 90), o: ['Bass', 'Sopran'], a: 0, w: 'Tief – eine Bassstimme.' },
      { q: 'Wozu gehört jede Silbe des Liedtextes?', o: ['Zu einer Note', 'Zu einem Takt', 'Zu einer Pause'], a: 0, w: 'Silbe und Note gehören zusammen.' }
    ] };
}
function l10blas() {
  return { t: TITLES().l10,
    pages: [
      { h: 'Griffe und Noten', x: p('Für jede Note gibt es auf deinem Instrument einen <b>Griff</b>: welche Ventile oder Klappen du drückst. Bei Blechbläsern verändert zusätzlich die <b>Lippenspannung</b> den Ton – mit demselben Griff kannst du mehrere Töne spielen (Naturtöne).',
        'In vielen Schulen gibt es Grifftabellen. Darin siehst du zu jeder Note den passenden Griff.'),
        fig: `<div class="th-valves">${[['c’', '0'], ['d’', '1+3'], ['e’', '1+2'], ['f’', '1'], ['g’', '0']].map(([n, g]) => `<div><b>${n}</b><span>${g === '0' ? 'ohne Ventil' : g}</span><i>${[1, 2, 3].map(v => `<em class="${g.split('+').includes(String(v)) ? 'on' : ''}"></em>`).join('')}</i></div>`).join('')}</div><p class="th-cap">Trompete und Tenorhorn: Ventile für c’ d’ e’ f’ g’</p>`,
        snd: [S.seq('Naturtöne ohne Ventil', 'trumpet', [[48, 1], [55, 1], [60, 1], [64, 1], [67, 2]], 90)] },
      { h: 'Der Tonumfang', x: p('Jedes Instrument hat einen <b>Tonumfang</b>: den tiefsten und den höchsten Ton, den man darauf spielen kann. Die Querflöte spielt sehr hoch, das Tenorhorn tief.',
        'In der Bläserklasse lesen fast alle den Violinschlüssel – auch das Tenorhorn.'), fig: row(icon('flute', 'hoch'), icon('trumpet', 'mittel'), icon('horn', 'tief')),
        snd: [S.seq('Querflöte', 'flute', [[72, 1], [79, 1], [84, 1.5]], 90), S.seq('Tenorhorn', 'horn', [[46, 1], [53, 1], [58, 1.5]], 90)] },
      { h: 'Notiert und klingend', x: p('Ein Geheimnis vieler Blasinstrumente: Sie klingen anders, als sie notiert sind. Spielt die Trompete (in B) ein notiertes c’, klingt in Wirklichkeit ein b – einen Ganzton tiefer.',
        'Das hat praktische Gründe: So können Bläser von einem Instrument zum anderen wechseln und dieselben Griffe behalten. Mehr dazu lernst du später in der Lektion „Transponierende Instrumente“.') + box('Merke: Griff = welche Ventile/Klappen. Tonumfang = tiefster bis höchster Ton. Trompete, Klarinette, Tenorhorn (B) und Altsaxophon (Es) klingen anders als notiert.'),
        fig: row(staff({ w: 150, clef: 'g', notes: [{ n: 'c4', d: 'w', x: 100, lab: 'notiert' }] }), staff({ w: 150, clef: 'g', notes: [{ s: -3, d: 'w', x: 100, lab: 'klingt: b' }] })), snd: [S.one('Klavier: c’', 'piano', 60, 1.2), S.one('Trompete „c’“ klingt b', 'trumpet', 58, 1.2)] }
    ],
    quiz: [
      { q: 'Was zeigt eine Grifftabelle?', o: ['Welchen Griff man für jede Note braucht', 'Wie laut man spielt', 'Wie man das Instrument putzt'], a: 0, w: 'Grifftabelle = Note + Griff.' },
      { q: 'Wie spielt man auf der Trompete das notierte g’?', o: ['Ohne Ventil', 'Mit allen drei Ventilen', 'Mit dem 2. Ventil'], a: 0, w: 'g’ (wie c’) spielt man ohne Ventile – nur mit den Lippen.' },
      { q: 'Was verändert bei Blechbläsern zusätzlich den Ton?', o: ['Die Lippenspannung', 'Die Farbe des Instruments', 'Die Länge der Haare'], a: 0, w: 'Mit der Lippenspannung wählst du die Naturtöne.' },
      { q: 'Was ist der Tonumfang?', o: ['Vom tiefsten bis zum höchsten spielbaren Ton', 'Wie laut ein Instrument ist', 'Wie groß das Instrument ist'], a: 0, w: 'Tonumfang = alle spielbaren Töne.' },
      { q: 'Welchen Schlüssel lesen in der Bläserklasse fast alle?', o: ['Violinschlüssel', 'Bassschlüssel', 'Neutraler Schlüssel'], a: 0, w: 'Auch das Tenorhorn liest in der Bläserklasse meist den Violinschlüssel.' },
      { q: 'Was klingt, wenn die Trompete in B ein notiertes c’ spielt?', o: ['Ein b (einen Ganzton tiefer)', 'Genau ein c’', 'Ein g'], a: 0, w: 'Trompete in B: notiertes c klingt als b.' }
    ] };
}
function l10band() {
  const tabSvg = `<svg class="th-svg" viewBox="0 0 320 120" role="img" aria-label="Tabulatur"><text class="th-tab" x="6" y="22">e</text><text class="th-tab" x="6" y="38">H</text><text class="th-tab" x="6" y="54">G</text><text class="th-tab" x="6" y="70">D</text><text class="th-tab" x="6" y="86">A</text><text class="th-tab" x="6" y="102">E</text>${[0, 1, 2, 3, 4, 5].map(i => `<line class="th-l" x1="22" x2="312" y1="${18 + i * 16}" y2="${18 + i * 16}"/>`).join('')}${[[86, 3, 3], [70, 2, 2], [70, 3, 0], [54, 4, 0], [38, 5, 1], [22, 6, 0]].map(([y, i, f], j) => `<g class="th-n" data-i="${j}"><rect x="${40 + j * 44 - 8}" y="${y - 9}" width="16" height="16" fill="var(--card)"/><text class="th-tabn" x="${40 + j * 44}" y="${y + 4}">${f}</text></g>`).join('')}</svg>`;
  return { t: TITLES().l10,
    pages: [
      { h: 'Akkordsymbole', x: p('In der Band liest man oft keine einzelnen Noten, sondern <b>Akkordsymbole</b> über dem Liedtext oder über den Takten. Das nennt man ein <b>Leadsheet</b>.',
        'Ein großer Buchstabe allein bedeutet <b>Dur</b> (C = C-Dur), ein kleines „m“ dahinter bedeutet <b>Moll</b> (Am = a-Moll).'),
        fig: `<div class="th-lead"><div><b>C</b><b style="left:46%">Am</b></div><span>Heute ist ein schöner Tag</span><div><b>F</b><b style="left:46%">G</b></div><span>und wir spielen in der Band</span></div>`,
        snd: [{ l: 'C – Am – F – G (Gitarre)', f: t => { const ch = [[48, 52, 55, 60, 64], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 47, 50, 55, 59]]; ch.forEach((c, i) => { for (let r = 0; r < 2; r++) c.forEach((m, j) => I('guitar', m, t + i * 1.6 + r * 0.8 + j * 0.025, 0.75)); }); return 7; } }] },
      { h: 'Die Tabulatur', x: p('Gitarre und Bass benutzen oft die <b>Tabulatur</b> (kurz: Tab). Die Linien sind die <b>Saiten</b> – oben die dünnste (hohe e-Saite), unten die dickste (tiefe E-Saite).',
        'Die <b>Zahlen</b> sagen, in welchem <b>Bund</b> du greifst. 0 heißt: leere Saite, nichts greifen.') , fig: `<div class="th-tabbox">${tabSvg}</div>`,
        snd: [S.seq('Tab anhören', 'guitar', [[48, 1], [52, 1], [50, 1], [55, 1], [60, 1], [64, 2]], 100, i => document.querySelectorAll('.th-tabbox .th-n').forEach((g, j) => g.classList.toggle('th-on', j === i)))] },
      { h: 'Noten, Tabs und Akkorde', x: p('Jede Schreibweise hat Vorteile: <b>Noten</b> zeigen genau den Rhythmus. <b>Tabs</b> zeigen genau, wo man greift. <b>Akkordsymbole</b> sind kurz und passen für alle Harmonie-Instrumente.',
        'Der <b>Bass</b> liest Bassschlüssel oder Bass-Tabs mit vier Linien (G D A E). Das <b>Schlagzeug</b> hat eigene Noten im neutralen Schlüssel.') + box('Merke: C = C-Dur, Am = a-Moll. Tabulatur: Linien = Saiten (oben dünn, unten dick), Zahlen = Bünde, 0 = leere Saite.'),
        fig: row(icon('guitar', 'Tabs + Akkorde', 70), icon('bass', 'Bass-Tabs', 70), icon('keys', 'Akkorde + Noten', 70), icon('drum', 'Schlagzeugnoten', 70)), snd: [] }
    ],
    quiz: [
      { q: 'Was bedeutet das Akkordsymbol „Am“?', o: ['a-Moll', 'A-Dur', 'Am Anfang'], a: 0, w: 'Kleines m = Moll.' },
      { q: 'Was bedeutet das Akkordsymbol „G“?', o: ['G-Dur', 'g-Moll', 'Gitarre'], a: 0, w: 'Ein großer Buchstabe allein = Dur.' },
      { q: 'Was zeigen die Linien einer Gitarren-Tabulatur?', o: ['Die Saiten', 'Die Töne c bis h', 'Die Takte'], a: 0, w: 'Jede Linie ist eine Saite.' },
      { q: 'Was bedeutet die Zahl 0 in einer Tabulatur?', o: ['Leere Saite, nichts greifen', 'Pause', 'Nicht spielen'], a: 0, w: '0 = leere Saite.' },
      { q: 'Welche Saite ist in der Gitarren-Tab ganz oben?', o: ['Die dünnste (hohe e-Saite)', 'Die dickste (tiefe E-Saite)'], a: 0, w: 'Oben die hohe e-Saite – wie die Saite, die beim Spielen unten liegt.' },
      { q: 'Wie nennt man ein Blatt mit Melodie, Text und Akkordsymbolen?', o: ['Leadsheet', 'Partitur', 'Grifftabelle'], a: 0, w: 'Leadsheets sind in Bands sehr beliebt.' }
    ] };
}
function l10allg() {
  const oct = [['Große Oktave', 'C', 36], ['Kleine Oktave', 'c', 48], ['Eingestrichene Oktave', "c'", 60], ['Zweigestrichene Oktave', "c''", 72]];
  return { t: TITLES().l10,
    pages: [
      { h: 'Gleiche Namen, verschiedene Höhen', x: p('Nach dem h beginnt die Reihe wieder mit c – nur höher. Den Abstand von einem c zum nächsten c nennt man <b>Oktave</b> (acht Töne).',
        'Damit man weiß, welches c gemeint ist, haben die Oktaven Namen.'), fig: keyboard({ from: 36, to: 84, ww: 10, wh: 60, mark: { 36: '#2f6fb5', 48: '#178a4a', 60: '#e0457b', 72: '#f2b632', 84: '#9b59b6' } }),
        snd: [S.seq('Alle c von tief nach hoch', 'piano', [36, 48, 60, 72, 84].map(m => [m, 1]), 80)] },
      { h: 'Die Namen der Oktaven', x: p('<b>Große Oktave</b>: Großbuchstaben C, D, E … (tief).', '<b>Kleine Oktave</b>: Kleinbuchstaben c, d, e …', '<b>Eingestrichene Oktave</b>: c’, d’, e’ … (mit einem Strich, in der Mitte des Klaviers).', '<b>Zweigestrichene Oktave</b>: c’’, d’’ … (hoch).'),
        fig: `<div class="th-satb">${oct.map(o => `<div><b>${o[1]}</b><span>${o[0]}</span></div>`).join('')}</div>`, snd: oct.map(o => S.one(o[0] + ': ' + o[1], 'piano', o[2], 1.2)) },
      { h: 'Instrumente in ihren Oktaven', x: p('Jedes Instrument spielt in seinem Bereich: Die Pauke und der Kontrabass in der großen Oktave, Cello und Männerstimmen in der kleinen, Geige, Flöte und Kinderstimmen in der eingestrichenen und zweigestrichenen Oktave. Das Glockenspiel klingt noch höher.') +
        box('Merke: Oktave = Abstand von c bis zum nächsten c. Große Oktave (C), kleine Oktave (c), eingestrichene (c’), zweigestrichene (c’’).'),
        fig: row(icon('pauke', 'groß'), icon('violin', 'klein bis hoch'), icon('flute', 'hoch'), icon('xylo', 'sehr hoch')), snd: [S.one('Pauke (große Oktave)', 'pauke', 41, 1.5), S.one('Cello (kleine Oktave)', 'cello', 50, 1.5), S.one('Geige (eingestrichen)', 'violin', 67, 1.5), S.one('Glockenspiel (sehr hoch)', 'glock', 88, 1.5)] }
    ],
    quiz: [
      { q: 'Was ist eine Oktave?', o: ['Der Abstand von einem c zum nächsten c', 'Eine Pause', 'Ein Instrument'], a: 0, w: 'Oktave = acht Töne, z. B. von c bis c.' },
      { q: 'Wie schreibt man das c der eingestrichenen Oktave?', o: ["c'", 'C', 'c'], a: 0, w: 'Eingestrichen = ein Strich: c’.' },
      { q: 'Wie heißt die Oktave mit den Großbuchstaben?', o: ['Große Oktave', 'Kleine Oktave', 'Zweigestrichene Oktave'], a: 0, w: 'Große Oktave: C, D, E …' },
      { q: 'Hör zu: Hoch oder tief?', snd: S.one('Anhören', 'pauke', 41, 1.5), o: ['Tief (große Oktave)', 'Hoch (zweigestrichene Oktave)'], a: 0, w: 'Das war eine Pauke – tief.' },
      { q: 'Welches c liegt in der Mitte des Klaviers?', o: ["c' (eingestrichen)", 'C (groß)', "c'' (zweigestrichen)"], a: 0, w: 'Das c’ ist das mittlere c.' },
      { q: 'Welches Instrument klingt am höchsten?', o: ['Glockenspiel', 'Kontrabass', 'Pauke'], a: 0, w: 'Das Glockenspiel klingt sehr hoch.' }
    ] };
}

/* ---------- Wiederholungen ---------- */
const REVIEW = {
  w1: { ids: ['l1', 'l2', 'l3', 'l4', 'l5'], sum: () => [['Klang', 'Schall entsteht durch Schwingung. Ton = gleichmäßig, Klang = mit Obertönen, Geräusch = unregelmäßig, Stille gehört dazu.'], ['Hoch und tief', 'Schnelle Schwingung = hoch, langsame = tief. Gemessen in Hertz, a’ = 440 Hz.'], ['Laut und leise', 'p = leise, f = laut, crescendo = lauter, decrescendo = leiser.'], ['Puls und Tempo', 'Der Puls ist der gleichmäßige Grundschlag, das Tempo misst man in BPM.'], [TITLES().l5, V({ drum: 'Bass Drum, Snare, Hi-Hat, Toms und Becken.', klav: 'Cembalo zupft, Cristofori erfand um 1700 das Pianoforte mit Hämmerchen.', sing: 'Lunge → Stimmlippen im Kehlkopf → Mund und Nase.', blas: 'Blech: Lippen schwingen. Holz: Rohrblatt oder Kante.', band: 'Schlagzeug = Rhythmus, Bass = Fundament, Gitarre/Keyboard = Akkorde, Gesang = Melodie.', allg: 'Saiten, Holz, Blech, Schlagwerk (Orff), Tasten, Stimme.', def: '' })]] },
  w2: { ids: ['l6', 'l7', 'l8', 'l8b', 'l8c', 'l9', 'l10'], sum: () => [['Notenschrift', 'Musik gibt es, seit es Menschen gibt – lange nur mündlich überliefert. Dann Neumen (ab 800) → Guido von Arezzo: Linien und ut-re-mi (um 1000) → Notenwerte → 5 Linien (ab 1600).'], ['Notensystem', '5 Linien, 4 Zwischenräume, gezählt von unten. Hilfslinien für sehr hohe und tiefe Töne.'], ['Schlüssel', 'Violinschlüssel = G-Schlüssel (2. Linie), Bassschlüssel = F-Schlüssel (4. Linie), neutraler Schlüssel für Schlagzeug.'], ['Notennamen', 'c d e f g a h c. Das c liegt links neben den zwei schwarzen Tasten.'], [TITLES().l10, V({ drum: 'Bass Drum unten, Snare im 3. Zwischenraum, Hi-Hat mit x oben.', klav: 'Akkolade: oben Violinschlüssel (rechts), unten Bassschlüssel (links). Fingersatz 1–5.', sing: 'Sopran, Alt, Tenor, Bass – SATB.', blas: 'Griffe, Tonumfang, notiert und klingend.', band: 'C = Dur, Am = Moll. Tab: Linien = Saiten, Zahlen = Bünde.', allg: 'Große, kleine, eingestrichene, zweigestrichene Oktave.', def: '' })]] },
  w3: { sum: () => [['Notenwerte', 'Ganze (4 Schläge) – Halbe (2) – Viertel (1) – Achtel (½, eine Fahne) – Sechzehntel (¼, zwei Fahnen). Mehrere Achtel bekommen oft einen Balken.'], ['Pausen', 'Ganze Pause hängt unter der 4. Linie, halbe Pause sitzt auf der 3. Linie, Viertelpause wie ein Blitz, Achtelpause wie eine 7. Bei Pausen weiterzählen!'], ['Punkt und Bogen', 'Der Punkt verlängert um die Hälfte: punktierte Halbe = 3, punktierte Viertel = 1½ Schläge. Haltebogen = gleiche Töne zusammenzählen, Bindebogen = verschiedene Töne weich verbinden.'], [TITLES().l15, V({ drum: 'Zählen „1 und 2 und“, Sticking R L R L, Beat = Hi-Hat + Snare + Bass Drum.', klav: 'Erst klatschen, dann auf einem Ton, dann mit Melodie. Jede Hand erst allein, Metronom.', sing: 'ta, ti-ti, ta-a, ti-ri-ti-ri. Wörter haben Rhythmus. Bodypercussion.', blas: 'Jeder Ton beginnt mit der Zunge („tu“), lange Töne halten, in Pausen atmen.', band: 'Groove = alle im Puls, Bass + Bass Drum zusammen, Offbeat auf „und“.', allg: 'Orff-Instrumente, Ostinato = wiederholtes Muster, Pauken und Schlagwerk im Orchester.', def: '' })]] },
  w4: { sum: () => [['Takt', 'Metrum = schwere und leichte Schläge. Der 1. Schlag im Takt ist betont. Taktstrich trennt die Takte, Schlussstrich am Ende. Taktangabe: oben Anzahl der Schläge, unten der Notenwert.'], ['4/4 und 3/4', '4/4 (auch „C“) z. B. Marsch und Pop, 3/4 z. B. Walzer. Dirigieren: Die 1 geht nach unten.'], ['Dynamik', 'pp – p – mp – mf – f – ff. cresc. lauter, dim./decresc. leiser. sf = plötzlich betont, fp = laut, dann sofort leise.'], ['Orchester', 'Streicher (vorne), Holzbläser, Blechbläser, Schlagwerk. Dirigent mit Taktstock und Partitur, Konzertmeister = 1. Geige, Solist. Parkett, Rang, Loge.']] }
};
function buildReview(id) {
  const R = REVIEW[id]; if (!R) return null; let qs = [];
  const ls = (R.ids || blockOf(id).ids.filter(x => x[0] === 'l')).filter(inArea), per = Math.max(2, Math.ceil(10 / ls.length));
  ls.forEach(l => { const L = LESSONS[l] && LESSONS[l](); if (L) qs = qs.concat(shuffle(L.quiz).slice(0, per)); });
  return { t: TITLES()[id], review: true, pages: [{ h: 'Das hast du gelernt', x: R.sum().map(([h, t]) => `<div class="th-sum" data-read><b>${h}</b><span>${t}</span></div>`).join('') + p('Jetzt kommen 10 gemischte Fragen aus diesem Block. Ab 7 richtigen hast du die Wiederholung geschafft.'), fig: '', snd: [] }], quiz: shuffle(qs).slice(0, 10) };
}

/* ================= Ablauf und Anzeige ================= */
const ST = { exOk: new Set(), id: null, L: null, page: 0, mode: 'list', qi: 0, qs: [], right: 0, ans: false, kit: null };
function data() { const P = MT.P(), k = MODE === 'mg' ? 'mg' : 'th'; if (!P) return (ST['mem' + k] = ST['mem' + k] || { d: {} }); P[k] = P[k] || { d: {} }; P[k].d = P[k].d || {}; return P[k]; }
/* Lektionen nur für einzelne Bereiche (Martin 9.12.: Schlagzeugschlüssel als eigenes Kapitel) */
const AREA_ONLY = { l8c: ['drum'] };
const inArea = id => !AREA_ONLY[id] || AREA_ONLY[id].includes(AR());
const built = id => inArea(id) && !!(LESSONS[id] || REVIEW[id]);
const bIds = b => b.ids.filter(inArea);
const allIds = () => BLOCKS.flatMap(bIds);
const lessonNo = id => { if (id[0] !== 'l') return null; const i = allIds().filter(x => x[0] === 'l').indexOf(id); return i < 0 ? null : i + 1; };
const TOT = () => allIds().filter(x => x[0] === 'l').length;
const isDone = id => { const r = data().d[id]; return !!(r && (r.ok || (r.ok == null && r.s >= 70))); };
/* Auswahl im Inhaltsverzeichnis (Martin 9.12.): alle der Reihe nach oder nur eine Jahrgangsstufe ('all' | '5' | '6' | '7' | 'x' = Extra) */
const GF = () => data().gf || ST.gf || 'all';
const gfOk = (b, gf) => gf === 'all' || String(b.g || 'x') === gf;
const gfIds = () => BLOCKS.filter(b => gfOk(b, GF())).flatMap(bIds);
/* Sperre (Martin 9.12.): Das nächste Thema geht erst auf, wenn das vorige geschafft ist. Je Jahrgangsstufe ist das erste Thema offen.
   Keine Sperre auf Leihgeräten (alles frei) und für Lehrkräfte. */
const locking = () => { try { if (MT.school && MT.school()) return false; const me = window.KONTO && KONTO.me && KONTO.me(); if (me && me.rolle === 'l') return false; return !!MT.P(); } catch (e) { return false; } };
function locked(id) { if (!locking()) return false; const b = blockOf(id); if (!b) return false; const seq = BLOCKS.filter(x => x.g === b.g).flatMap(bIds).filter(built), i = seq.indexOf(id); return i > 0 && !isDone(seq[i - 1]); }
function nextId() { const ids = gfIds().filter(built); return ids.find(id => !isDone(id)) || ids[0] || allIds().filter(built)[0]; }
function homeText() { const cur = MODE; try { ['theo', 'mg'].forEach(m => { setMode(m); homeText1(m === 'mg' ? '#homeMg' : '#homeTh'); }); } finally { setMode(cur); } }
function homeText1(sel) { const el = $(sel); if (!el) return; const n = allIds().filter(id => id[0] === 'l' && isDone(id) && built(id)).length; el.textContent = n ? `${n} von ${TOT()} Lektionen geschafft` : 'Neu – ' + TOT() + ' Lektionen'; }

/* ================= Mitmachen: auf jeder Seite 1–3 kleine praktische Übungen (Martin 9.12.) =================
   Arten: do (selbst ausprobieren, Haken setzen, evtl. Stoppuhr/Hörbeispiel), drill (kleine Hör-/Lese-Runden mit sofortiger Rückmeldung),
   tap (im Takt tippen, wird ausgewertet), key (Tasten auf der Klaviatur finden), kit (Schlagzeug antippen), echo (vorspielen → nachsingen mit Aufnahme). */
const rnd = n => Math.floor(Math.random() * n);
const X = {
  do: (t, o) => Object.assign({ k: 'do', t }, o || {}),
  pick: (q, o, a, w, more) => ({ k: 'drill', t: q, n: 1, gen: () => Object.assign({ o, a, w, mix: true }, more || {}) }),
  drill: (t, gen, n) => ({ k: 'drill', t, gen, n: n || 5 }),
  tap: (t, bpm, pat, o) => Object.assign({ k: 'tap', t, bpm, pat, snd: 'klatschen' }, o || {}),
  key: (t, steps, from, to, o) => Object.assign({ k: 'key', t, steps, from, to }, o || {}),
  kit: (t, seq) => ({ k: 'kit', t, seq }),
  echo: (s, t, h) => ({ k: 'echo', s, t, h }),
  draw: (t, snd, text) => ({ k: 'draw', t, snd, text }),
  clef: (t, clef, n) => ({ k: 'clef', t, clef, n })
};
const DRN = { bd: 'Bass Drum', sn: 'Snare', hh: 'Hi-Hat', t1: 'Tom 1', t2: 'Tom 2', ft: 'Stand-Tom', cr: 'Crash-Becken', ri: 'Ride-Becken' };
const kname = m => NN[SEMI.indexOf(((m % 12) + 12) % 12)] || '';
/* Bausteine für Runden */
const G = {
  hilo: (inst, base, span) => () => { const up = Math.random() < 0.5, m1 = base + rnd(span || 7), m2 = up ? m1 + 3 + rnd(6) : m1 - 3 - rnd(6);
    return { q: 'Ist der zweite Ton höher oder tiefer?', snd: S.seq('Anhören', inst, [[m1, 1], [m2, 1.5]], 72), o: ['höher', 'tiefer'], a: up ? 0 : 1, w: up ? 'Der zweite Ton war höher.' : 'Der zweite Ton war tiefer.' }; },
  drumHilo: () => () => { const ks = ['t1', 't2', 'ft', 'bd'], i = rnd(4); let j = rnd(4); while (j === i) j = rnd(4); const up = j < i;
    return { q: 'Klingt die zweite Trommel höher oder tiefer?', snd: { l: 'Anhören', f: t => { P(ks[i], t); P(ks[i], t + 0.35); P(ks[j], t + 1); P(ks[j], t + 1.35); return 2; } }, o: ['höher', 'tiefer'], a: up ? 0 : 1, w: `Erst ${DRN[ks[i]]}, dann ${DRN[ks[j]]} – ${up ? 'höher' : 'tiefer'}.` }; },
  kind: (k, ger) => () => { const i = rnd(3), s = [S.one('Anhören', 'sine', 64 + rnd(8), 1.4), S.one('Anhören', k[0], k[1], 1.5), S.hit('Anhören', ger[0], 3, 0.4)][i];
    return { q: 'Ton, Klang oder Geräusch?', snd: s, o: ['Ton', 'Klang', 'Geräusch'], a: i, w: ['Ganz gleichmäßig wie ein Piepton – ein reiner Ton.', 'Mit Obertönen – ein Klang (' + k[2] + ').', 'Kein bestimmter Ton – ein Geräusch.'][i] }; },
  tonKlang: k => () => { const i = rnd(2); return { q: 'Reiner Ton oder Klang?', snd: i ? S.one('Anhören', k[0], k[1], 1.5) : S.one('Anhören', 'sine', k[1], 1.4), o: ['reiner Ton', 'Klang'], a: i, w: i ? 'Das war ' + k[2] + ' – ein Klang mit Obertönen.' : 'Ganz glatt und gleichmäßig – ein reiner Ton.' }; },
  updown: inst => () => { const i = rnd(3), b = 60 + rnd(5), ns = i === 0 ? [0, 2, 4, 5, 7] : i === 1 ? [7, 5, 4, 2, 0] : [0, 0, 0, 0, 0];
    return { q: 'Geht die Melodie nach oben, nach unten oder bleibt sie gleich?', snd: S.seq('Anhören', inst, ns.map(x => [b + x, 1]), 120), o: ['nach oben', 'nach unten', 'bleibt gleich'], a: i, w: ['Die Töne stiegen – aufwärts.', 'Die Töne fielen – abwärts.', 'Immer derselbe Ton.'][i] }; },
  loud: (inst, m, dr) => () => { const up = Math.random() < 0.5, v1 = up ? 0.25 : 1.1, v2 = up ? 1.1 : 0.25;
    return { q: 'Ist der zweite Ton lauter oder leiser?', snd: { l: 'Anhören', f: t => { if (dr) { P('sn', t, v1); P('sn', t + 0.3, v1); P('sn', t + 1.1, v2); P('sn', t + 1.4, v2); } else { I(inst, m, t, 0.8, v1); I(inst, m, t + 1.1, 0.8, v2); } return 2.2; } }, o: ['lauter', 'leiser'], a: up ? 0 : 1, w: up ? 'Der zweite war lauter (forte).' : 'Der zweite war leiser (piano).' }; },
  cresc: (inst, dr) => () => { const up = Math.random() < 0.5;
    return { q: 'Crescendo oder Decrescendo?', snd: { l: 'Anhören', f: t => { for (let i = 0; i < 8; i++) { const v = up ? 0.12 + i * 0.13 : 1.05 - i * 0.13; if (dr) P('sn', t + i * 0.3, v); else I(inst, [60, 62, 64, 65, 67, 65, 64, 62][i], t + i * 0.3, 0.27, v); } return 2.8; } }, o: ['crescendo (lauter werden)', 'decrescendo (leiser werden)'], a: up ? 0 : 1, w: up ? 'Es wurde immer lauter.' : 'Es wurde immer leiser.' }; },
  longer: (inst, m, dr) => () => { const first = Math.random() < 0.5, d1 = first ? 1.6 : 0.35, d2 = first ? 0.35 : 1.6;
    return { q: 'Welcher Ton ist länger?', snd: { l: 'Anhören', f: t => { if (dr) { P(first ? 'cr' : 'hh', t); P(first ? 'hh' : 'cr', t + 2); return 3.6; } I(inst, m, t, d1); I(inst, m, t + d1 + 0.5, d2); return d1 + d2 + 0.9; } }, o: ['der erste', 'der zweite'], a: first ? 0 : 1, w: first ? 'Der erste klang länger.' : 'Der zweite klang länger.' }; },
  tempo: () => () => { const fast = Math.random() < 0.5, a = fast ? 70 : 130, b = fast ? 130 : 70;
    return { q: 'Ist das zweite Tempo schneller oder langsamer?', snd: { l: 'Anhören', f: t => { for (let i = 0; i < 4; i++) P('click', t + i * 60 / a, 0.9); const t2 = t + 4 * 60 / a + 0.8; for (let i = 0; i < 4; i++) P('clickA', t2 + i * 60 / b, 0.9); return (t2 - t) + 4 * 60 / b + 0.3; } }, o: ['schneller', 'langsamer'], a: fast ? 0 : 1, w: fast ? 'Das zweite war schneller.' : 'Das zweite war langsamer.' }; },
  /* Hören: Welches Instrument? list = [[Name, Klang-Objekt], …] */
  which: (q, list) => () => { const i = rnd(list.length); return { q, snd: list[i][1], o: list.map(x => x[0]), a: i, w: 'Das war: ' + list[i][0] + '.' }; },
  /* Noten lesen */
  name: (pool, clef) => () => { const n = pick(pool), c = n[0], wr = shuffle(NN.filter(x => x !== c)).slice(0, 3);
    return { q: 'Wie heißt diese Note?', fig: staff({ w: 200, clef: clef || 'g', notes: [{ n, d: 'w', x: 130 }] }), o: [c, ...wr], a: 0, mix: true, w: 'Das ist ein ' + c + '.', after: S.one('', 'piano', midiOf(n), 1) }; },
  line: () => () => { const s = rnd(9), on = s % 2 === 0;
    return { q: 'Sitzt die Note auf einer Linie oder in einem Zwischenraum?', fig: staff({ w: 200, notes: [{ s, d: 'w', x: 110 }] }), o: ['auf einer Linie', 'in einem Zwischenraum'], a: on ? 0 : 1, w: on ? 'Die Linie geht mitten durch den Notenkopf.' : 'Die Note liegt zwischen zwei Linien.' }; },
  lineNo: () => () => { const k = rnd(5);
    return { q: 'Auf welcher Linie sitzt die Note? (von unten gezählt)', fig: staff({ w: 200, notes: [{ s: k * 2, d: 'w', x: 110 }] }), o: [1, 2, 3, 4, 5].map(x => x + '. Linie'), a: k, w: 'Sie sitzt auf der ' + (k + 1) + '. Linie.' }; },
  higher: inst => () => { const a = rnd(9), b0 = rnd(9), b = b0 === a ? (a + 3) % 9 : b0, ms = [64, 65, 67, 69, 71, 72, 74, 76, 77];
    return { q: 'Welche Note klingt höher?', fig: staff({ w: 220, notes: [{ s: a, d: 'w', lab: 'A', x: 80 }, { s: b, d: 'w', lab: 'B', x: 160 }] }), o: ['A', 'B'], a: a > b ? 0 : 1, w: 'Die höhere Note steht weiter oben.', after: S.seq('', inst, [[ms[a], 1], [ms[b], 1]], 90) }; },
  ledger: () => () => { const up = Math.random() < 0.5, s = up ? 12 : -2;
    return { q: 'Wo steht diese Note?', fig: staff({ w: 200, notes: [{ s, d: 'w', x: 110 }] }), o: ['über dem System (Hilfslinie)', 'unter dem System (Hilfslinie)', 'mitten im System'], a: up ? 0 : 1, w: up ? 'Die Note steht über den fünf Linien – auf einer Hilfslinie.' : 'Die Note steht unter den fünf Linien – auf einer Hilfslinie.' }; },
  clef: () => () => { const i = rnd(3);
    return { q: 'Welcher Notenschlüssel ist das?', fig: staff({ w: 160, clef: ['g', 'f', 'perc'][i] }), o: ['Violinschlüssel', 'Bassschlüssel', 'Schlagzeugschlüssel (neutral)'], a: i, w: ['Der Kringel um die 2. Linie – Violinschlüssel (G).', 'Zwei Punkte um die 4. Linie – Bassschlüssel (F).', 'Zwei dicke Striche – neutraler Schlüssel fürs Schlagzeug.'][i] }; },
  drumPos: () => () => { const L = [['Bass Drum', 1, 'bd'], ['Stand-Tom', 3, 'ft'], ['Snare', 5, 'sn'], ['Tom 1', 7, 't1'], ['Hi-Hat', 9, 'hh', 1]], i = rnd(L.length), x = L[i];
    return { q: 'Welches Instrument ist hier notiert?', fig: staff({ w: 200, clef: 'perc', notes: [{ s: x[1], d: 'q', x9: !!x[3], x: 120, up: x[1] > 2 }] }), o: L.map(y => y[0]), a: i, w: 'Das ist die ' + x[0] + '.', after: S.hit('', x[2], 2, 0.35) }; }
};

/* Übungen je Lektion und Seite (Reihenfolge = Seiten). Bereichs-Lektionen 5 und 10 je Bereich. */
const EXF = {
  l1: L => { const k = V({ drum: ['piano', 60, 'Klavier'], klav: ['piano', 60, 'Klavier'], sing: ['voice', 57, 'Stimme'], blas: ['trumpet', 60, 'Trompete'], band: ['egit', 52, 'E-Gitarre'], allg: ['violin', 67, 'Geige'], def: ['piano', 60, 'Klavier'] });
    const ger = V({ drum: ['sn', 'Snare'], band: ['hh', 'Hi-Hat'], allg: ['schellen', 'Schellenkranz'], def: ['noise', 'Rauschen'] });
    return [
      [X.do('Leg zwei Finger vorne an deinen Hals und summe ein „mmm“. Spürst du das Kribbeln? Das ist die Schwingung deiner Stimmlippen!'), X.do('Leg ein Lineal so auf den Tisch, dass ein Stück übersteht. Halte es fest und zupf das freie Ende: Du siehst und hörst die Schwingung.')],
      [X.do('Summ 5 Sekunden lang einen ganz gleichmäßigen Ton auf „uuu“ – so ruhig wie ein Piepton.', { timer: true }), X.pick('Wie klingt ein reiner Ton?', ['ganz gleichmäßig, wie ein Piepton', 'rauschend wie Wind', 'knackig wie eine Trommel'], 0, 'Ein reiner Ton ist eine ganz gleichmäßige Schwingung.')],
      [X.drill('Hör genau hin: reiner Ton oder Klang?', G.tonKlang(k)), X.do('Sing einen Ton erst auf „u“, dann auf „a“. Die Tonhöhe bleibt gleich – nur die Klangfarbe ändert sich.')],
      [X.drill('Ton, Klang oder Geräusch?', G.kind(k, ger)), X.do('Mach drei verschiedene Geräusche: reiben, klopfen, schnipsen. Kannst du dabei einen bestimmten Ton heraushören?')],
      [X.do('Schließ die Augen und sei 10 Sekunden lang ganz still. Wie viele Geräusche hörst du trotzdem?', { timer: true }), X.tap('Klatsch mit – aber in den Pausen bist du ganz still! (klatsch – klatsch – klatsch – Pause)', 90, [0, 1, 2, 4, 5, 6])]
    ]; },
  l2: L => { const inst = MEL(), ar = AR(), s3 = L.pages[2].snd;
    const p3 = ar === 'drum' ? [X.kit('Tippe die Trommeln von tief nach hoch an.', ['bd', 'ft', 't1']), X.drill('Hör zu: höher oder tiefer?', G.drumHilo())]
      : ar === 'klav' ? [X.key('Finde auf der Klaviatur:', [{ lab: 'den tiefsten Ton (ganz links)', ms: [48] }, { lab: 'den höchsten Ton (ganz rechts)', ms: [72] }, { lab: 'einen Ton genau in der Mitte (das c’)', ms: [60] }], 48, 72), X.drill('Hör zu: höher oder tiefer?', G.hilo('piano', 55, 10))]
      : [X.drill('Hoch oder tief? Welches Instrument spielt?', G.which('Welches Instrument spielt?', s3.map(x => [x.l, x]))), ar === 'sing' ? X.do('Sag „Hallo“ einmal mit ganz hoher und einmal mit ganz tiefer Stimme. Wo im Körper spürst du die tiefe Stimme?') : ar === 'blas' ? X.do('Blas über eine leere Flasche. Füll etwas Wasser ein und blas noch mal: Die Luftsäule wird kürzer – wird der Ton höher oder tiefer?') : X.do('Such zu Hause zwei Gegenstände: einen großen und einen kleinen (z. B. Topf und Tasse). Klopf vorsichtig darauf: Welcher klingt tiefer?')];
    return [
      [X.drill('Hör zu: Ist der zweite Ton höher oder tiefer?', G.hilo(ar === 'drum' ? 'xylo' : inst, ar === 'band' ? 52 : 60)), X.do('Sing einen tiefen Ton und rutsch langsam ganz nach oben – wie eine Sirene. Und wieder hinunter!')],
      [X.pick('Ein Ton schwingt 880-mal pro Sekunde. Wie klingt er im Vergleich zum a’ mit 440 Hertz?', ['höher', 'tiefer', 'gleich hoch'], 0, 'Doppelt so schnell = eine Oktave höher.'), X.pick('Welchen Ton können unsere Ohren NICHT hören?', ['5 Hertz', '440 Hertz', '5000 Hertz'], 0, 'Unter etwa 20 Hertz hören wir nichts mehr.')],
      p3,
      [X.drill('Hör zu: Wohin geht die Melodie?', G.updown(ar === 'drum' ? 'xylo' : inst)), X.echo(S.seq('Aufwärts', ar === 'drum' ? 'xylo' : inst, [[60, 1], [62, 1], [64, 1], [65, 1], [67, 2]], 90), ar === 'sing' ? 'Sing die fünf Töne aufwärts nach!' : 'Sing die fünf Töne aufwärts nach – oder spiel sie auf deinem Instrument.')]
    ]; },
  l3: () => { const inst = MEL(), m = AR() === 'band' ? 57 : AR() === 'sing' ? 62 : 67, dr = AR() === 'drum';
    return [
      [X.drill('Hör zu: lauter oder leiser?', G.loud(inst, m, dr)), X.do('Klatsch erst ganz leise wie Regentropfen – dann laut wie Donner.')],
      [X.pick('Was ist lauter?', ['mf (mezzoforte)', 'p (piano)'], 0, 'mf = mittellaut, p = leise.'), X.pick('Was ist am lautesten?', ['ff', 'f', 'mf'], 0, 'ff = fortissimo = sehr laut.'), X.do('Sag deinen Namen dreimal: in pp, in mf und in ff.')],
      [X.drill('Hör zu: crescendo oder decrescendo?', G.cresc(inst, dr)), X.do('Klatsch 8-mal und werde dabei immer lauter (crescendo). Dann klatsch 8-mal und werde immer leiser (decrescendo).')]
    ]; },
  l4: () => { const dr = AR() === 'drum', inst = MEL(), m = AR() === 'band' ? 55 : 67, k = dr ? 'bd' : AR() === 'allg' ? 'handtrommel' : 'klatschen';
    const song = { f: (t, b) => { [[72, 1], [71, 0.5], [69, 0.5], [67, 1], [64, 1], [65, 1], [67, 1], [69, 2]].reduce((x, [mm, l]) => { I(inst === 'egit' ? 'guitar' : inst, mm - (AR() === 'band' ? 12 : 0), t + x * b, l * b * 0.9, 0.8); return x + l; }, 0); } };
    return [
      [X.drill('Hör zu: Welcher Ton ist länger?', G.longer(inst, m, dr)), X.do('Sing ein langes „Laaaaa“ und dann vier kurze „la la la la“.')],
      [X.tap('Tippe zur Melodie den Puls mit – 8 gleichmäßige Schläge.', 90, [0, 1, 2, 3, 4, 5, 6, 7], { snd: k, bg: song, noClick: true }), X.do('Leg die Hand an deinen Hals oder auf dein Herz und fühl deinen eigenen Puls. Ist er eher langsam oder schnell?')],
      [X.drill('Hör zu: schneller oder langsamer?', G.tempo()), X.tap('Halte das Tempo! Nach dem Einzählen tippst du allein weiter – 8 Schläge bei 120 BPM.', 120, [0, 1, 2, 3, 4, 5, 6, 7], { snd: k, noClick: true })],
      [X.tap('Tippe den Rhythmus: lang – lang – kurz kurz – lang („ta – ta – ti-ti – ta“). Der Klick spielt den Puls.', 80, [0, 1, 2, 2.5, 3, 4, 5, 6, 6.5, 7], { snd: k }), X.do('Dein Fuß tippt den Puls, deine Hände klatschen „lang – kurz kurz – lang“. Schaffst du beides gleichzeitig?')]
    ]; },
  l5: L => (V({ drum: EX5drum, klav: EX5klav, sing: EX5sing, blas: EX5blas, band: EX5band, allg: EX5allg, def: EX5allg }))(L),
  l6: L => { const inst = AR() === 'sing' || AR() === 'allg' ? 'voice' : MEL(), pg = L.pages;
    const neume = d => `<svg class="th-svg" viewBox="0 0 120 70" style="max-width:120px"><path d="${d}" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
    return [
      [X.tap('Mach mit wie in der Steinzeit: stampf – klatsch – stampf – klatsch … Tippe den Rhythmus.', 84, [0, 1, 2, 3, 4, 5, 6, 6.5, 7], { snd: 'stampfen' }), X.do('Find drei Dinge in deiner Nähe, mit denen man Musik machen kann – zum Beispiel Stifte, einen Becher oder eine Dose. Spiel damit einen kleinen Rhythmus.')],
      [X.echo(pg[1].echo.s, 'Erst hörst du die Melodie, dann singst du sie nach – so wie früher, ganz ohne Noten.'), X.do('Stille Post mit Musik: Sing jemandem eine kurze Melodie vor. Diese Person singt sie der nächsten vor … Klingt sie am Ende noch gleich?')],
      [X.do('Hör dir den Choral an und mach dabei die Augen zu. Zähl mit: Hörst du Instrumente? Hörst du eine zweite Stimme?'), X.pick('Welche Sprache singen die Mönche im Gregorianischen Choral?', ['Latein', 'Deutsch', 'Englisch'], 0, 'Latein war die Sprache der Kirche.')],
      [X.echo(chant('Kyrie eleison', KYRIE, 66), 'Lies die Neumen oben mit und sing die Zeile „Ky – ri – e e – lei – son“ nach. Die Neumen zeigen dir, wann die Melodie nach oben oder unten geht.', '🎤 Neumen-Zeile nachsingen'),
       X.draw('Zeichne selbst Neumen! Hör dir das „Kyrie“ an und zeichne mit dem Finger über jede Silbe, ob die Melodie nach oben oder unten geht.', chant('Kyrie anhören', KYRIE, 66), 'Ky – ri – e   e – lei – son'),
       X.pick('Diese Neume zeigt schräg nach oben. Was macht die Melodie?', ['Sie geht nach oben', 'Sie geht nach unten', 'Sie bleibt gleich'], 0, 'Neumen zeigen die Richtung der Melodie.', { fig: neume('M20 60 L100 12'), mix: false })],
      [X.echo(pg[4].echo.s, pg[4].echo.t), X.pick('Welche Silbe kommt nach „mi“?', ['fa', 're', 'sol'], 0, 'ut – re – mi – fa – sol – la.')],
      [X.drill('Hör zu: Welcher Ton ist länger?', G.longer(MEL(), 67, false), 3), X.pick('Was konnte man ab etwa 1250 aufschreiben, was vorher fehlte?', ['Wie lang ein Ton ist', 'Wie laut gesungen wird', 'Wer singen darf'], 0, 'Die Mensuralnotation zeigte die Tondauer.')],
      [X.pick('Was kam zuerst?', ['Vorsingen und Nachsingen', 'Neumen', 'Guidos Notenlinien', 'Fünf Linien wie heute'], 0, 'Ganz am Anfang wurde Musik nur mündlich weitergegeben.'), X.do('Schau dir ein Liederbuch oder ein Notenblatt an: Findest du die fünf Linien, einen Notenschlüssel und runde Notenköpfe?')]
    ]; },
  l7: () => [
    [X.do('Die Notenhand: Halte deine linke Hand quer vor dich, die Finger zeigen nach rechts. Deine fünf Finger sind die fünf Linien – der kleine Finger unten ist die 1. Linie. Zeig auf die 3. Linie!'), X.drill('Auf welcher Linie sitzt die Note?', G.lineNo())],
    [X.drill('Linie oder Zwischenraum?', G.line()), X.do('Auf deiner Notenhand sind die Lücken zwischen den Fingern die Zwischenräume. Zeig auf den 2. Zwischenraum!')],
    [X.drill('Welche Note klingt höher?', G.higher(MEL())), X.echo(S.seq('Aufwärts im System', MEL() === 'egit' ? 'guitar' : MEL(), [[64, 1], [65, 1], [67, 1], [69, 1], [71, 2]], 90), 'Hör zu, wie die Töne Schritt für Schritt steigen – und sing sie nach.')],
    [X.drill('Wo steht die Note?', G.ledger(), 4), X.pick('Wofür braucht man Hilfslinien?', ['Für Töne, die zu hoch oder zu tief für die fünf Linien sind', 'Für besonders laute Töne', 'Damit die Noten schöner aussehen'], 0, 'Hilfslinien verlängern das System nach oben oder unten.')]
  ],
  l8: () => [
    [X.pick('Warum nennt man den Notenschlüssel den „Taufpaten der Noten“?', ['Erst er gibt den Noten ihre Namen', 'Er steht bei jeder Taufe in der Kirche', 'Er ist der älteste Notenschlüssel'], 0, 'Ohne Schlüssel kann man keine Note genau benennen.'), X.drill('Welcher Schlüssel ist das?', G.clef(), 3)],
    [X.do('Stell dich hin wie eine aufgestellte Violine: Arme über dem Kopf zusammen (der Hals), Beine leicht gebeugt (der Bauch). Und jetzt mal mit dem Finger einen Violinschlüssel in die Luft!'), X.pick('Woran erinnert die Form des Violinschlüssels?', ['an eine aufgestellte Violine', 'an eine Trompete', 'an eine Trommel'], 0, 'Oben schlanker Hals, unten runder Bauch.')],
    [X.drill('Wie heißt die Note im Violinschlüssel?', G.name(['g4', 'g4', 'a4', 'f4']), 4), X.do('Auf deiner Notenhand (linke Hand quer, kleiner Finger = 1. Linie): Zeig auf die 2. Linie – den Ringfinger. Dort liegt das g’. Sing es: „g’“!')],
    [X.clef('Zeichne zehn Violinschlüssel in die Notenzeile – in jedes Feld einen. Starte immer auf der 2. Linie! Danach tippst du auf „Auswerten“ und die App zeigt dir deinen besten.', 'g', 10)],
    [X.pick('Welchen Schlüssel brauchst du meistens?', V({ drum: ['meistens den Schlagzeugschlüssel, für Xylophon den Violinschlüssel', 'nur den Bassschlüssel'], klav: ['rechts den Violinschlüssel, links den Bassschlüssel', 'nur den Schlagzeugschlüssel'], blas: ['den Violinschlüssel (Tenorhorn auch)', 'nur den Schlagzeugschlüssel'], band: ['Gesang und Gitarre: Violinschlüssel, Bass: Bassschlüssel', 'alle nur den Schlagzeugschlüssel'], sing: ['Violinschlüssel (tiefe Männerstimmen: Bassschlüssel)', 'nur den Schlagzeugschlüssel'], def: ['den Violinschlüssel, für tiefe Instrumente den Bassschlüssel', 'nur den Schlagzeugschlüssel'] }), 0, 'Genau – so steht es in deinen Noten.'), X.do('Schau in deine Noten oder ein Liederbuch: Steht am Anfang jeder Zeile ein Violinschlüssel? Zähl, wie viele du auf einer Seite findest.')]
  ],
  l8b: () => [
    [X.do('Sing einen ganz tiefen Ton – so tief wie ein Bär – und dann einen ganz hohen wie eine Maus. Die tiefen Töne schreibt man im Bassschlüssel.'), X.pick('Warum gibt es den Bassschlüssel?', ['Damit tiefe Töne ohne viele Hilfslinien lesbar sind', 'Damit die Noten lauter klingen', 'Weil er schöner aussieht'], 0, 'Tiefe Töne passen im Bassschlüssel genau ins System.')],
    [X.drill('Wie heißt die Note im Bassschlüssel?', G.name(['f3', 'f3', 'e3', 'g3'], 'f'), 4), X.do('Auf deiner Notenhand: Die 4. Linie ist dein Zeigefinger. Dort liegt im Bassschlüssel das f. Tipp zweimal auf den Zeigefinger – das sind die zwei Punkte!')],
    [X.clef('Zeichne fünf Bassschlüssel in die Notenzeile: Punkt auf die 4. Linie, Bogen nach rechts herum, dann die zwei Punkte. Danach tippst du auf „Auswerten“.', 'f', 5)],
    [X.drill('Wie heißt die Note im Bassschlüssel?', G.name(['g2', 'h2', 'd3', 'f3', 'a3', 'a2', 'c3', 'e3', 'g3'], 'f')), X.do('Sag die Merksätze dreimal laut: „Grüne Hunde dürfen fast alles“ (Linien) und „Alle Cowboys essen Gurken“ (Zwischenräume). Klatsch bei jedem Wort einmal!')],
    [X.drill('Welcher Schlüssel ist das?', G.clef(), 3), X.pick(V({ klav: 'Welche Hand liest meistens den Bassschlüssel?', sing: 'Welche Chorstimme liest den Bassschlüssel?', band: 'Wer liest in der Band den Bassschlüssel?', blas: 'Welches Blasinstrument liest oft den Bassschlüssel?', def: 'Welches Instrument liest den Bassschlüssel?' }), V({ klav: ['die linke Hand', 'die rechte Hand'], sing: ['der Bass', 'der Sopran'], band: ['der E-Bass', 'der Gesang'], blas: ['die Tuba', 'die Querflöte'], def: ['das Cello', 'die Querflöte'] }), 0, 'Tiefe Instrumente und Stimmen lesen den Bassschlüssel.')]
  ],
  l8c: () => [
    [X.drill('Welcher Schlüssel ist das?', G.clef(), 3), X.do('Trommle mit beiden Händen auf deine Oberschenkel (patschen): Hörst du einen genauen Ton? Nein – darum braucht das Schlagzeug einen Schlüssel ohne Töne.')],
    [X.drill('Welches Instrument ist hier notiert?', G.drumPos()), X.kit('Von unten nach oben im System: Bass Drum, Stand-Tom, Snare, Tom 1, Hi-Hat.', ['bd', 'ft', 'sn', 't1', 'hh'])],
    [X.drill('Trommel oder Becken?', () => { const cy = Math.random() < 0.5, s = cy ? 9 : [1, 5, 7][rnd(3)]; return { q: 'Trommel oder Becken?', fig: staff({ w: 200, clef: 'perc', notes: [{ s, d: 'q', x9: cy, x: 120, up: s > 2 }] }), o: ['Trommel (runder Kopf)', 'Becken (Kreuz)'], a: cy ? 1 : 0, w: cy ? 'Ein Kreuz bedeutet Becken oder Hi-Hat.' : 'Ein runder Kopf bedeutet Trommel.', after: S.hit('', cy ? 'hh' : ['bd', 'sn', 't1'][[1, 5, 7].indexOf(s)], 2, 0.35) }; }, 4), X.do('Patsch-Spiel: Runder Kopf = auf die Oberschenkel patschen, Kreuz = in die Hände klatschen. Lies: Kopf – Kopf – Kreuz – Kopf.')],
    [X.clef('Zeichne fünf Schlagzeugschlüssel: zwei dicke Striche von der 2. bis zur 4. Linie. Danach tippst du auf „Auswerten“.', 'perc', 5)]
  ],
  l9: L => { const ar = AR();
    const last = ar === 'klav' ? [X.key('Finde jedes d – es liegt genau zwischen den zwei schwarzen Tasten:', [{ lab: 'alle d', ms: [50, 62] }], 48, 72), X.key('Und jetzt jedes h – rechts neben den drei schwarzen Tasten:', [{ lab: 'alle h', ms: [59, 71] }], 48, 72)]
      : ar === 'band' ? [X.pick('Wie heißt die dickste Saite der Gitarre?', ['E', 'A', 'G'], 0, 'E – A – D – G – H – E.'), X.drill('Hör zu: Welche leere Saite?', G.which('Welche leere Saite klingt?', [['E (dick)', S.one('', 'guitar', 40, 1.6)], ['A', S.one('', 'guitar', 45, 1.6)], ['G', S.one('', 'guitar', 55, 1.6)], ['e (dünn)', S.one('', 'guitar', 64, 1.6)]]), 4)]
      : ar === 'sing' ? [X.echo(S.seq('do – re – mi – fa – sol', 'voice', [[60, 1], [62, 1], [64, 1], [65, 1], [67, 2]], 90), 'Sing nach: do – re – mi – fa – sol. Zeig bei jedem Ton mit der Hand nach oben.'), X.pick('Welcher Notenname gehört zu „sol“, wenn do = c ist?', ['g', 'f', 'a'], 0, 'do = c, re = d, mi = e, fa = f, sol = g.')]
      : ar === 'drum' ? [X.pick('Die Band sagt: „Wir spielen den Song in G.“ Was ist G?', ['ein Notenname (der Grundton)', 'ein Schlagzeug-Becken', 'die Geschwindigkeit'], 0, 'Auch als Schlagzeuger hörst du Notennamen.'), X.do('Tippe auf einem Xylophon oder Klavier die Töne c – d – e – f – g – a – h – c. Sag die Namen laut mit.')]
      : ar === 'blas' ? [X.do('Nimm deine Grifftabelle: Such die Griffe für c, d und e und spiel sie langsam nacheinander.'), X.pick('Wie heißen die sieben Stammtöne?', ['c d e f g a h', 'a b c d e f g', 'do re mi fa sol la si'], 0, 'Bei uns: c – d – e – f – g – a – h.')]
      : [X.key('Auf dem Glockenspiel liegen die Töne wie die weißen Tasten. Spiel: c – e – g – c', [{ lab: 'c', ms: [60] }, { lab: 'e', ms: [64] }, { lab: 'g', ms: [67] }, { lab: 'c’’ (das hohe c)', ms: [72] }], 60, 72, { inst: 'glock', labels: true }), X.pick('Wie viele Stammtöne gibt es?', ['7', '8', '12'], 0, 'c – d – e – f – g – a – h.')];
    return [
      [X.key('Tippe die sieben Stammtöne der Reihe nach:', [60, 62, 64, 65, 67, 69, 71].map(m => ({ lab: kname(m), ms: [m] })), 60, 72), X.pick('Welcher Ton kommt nach dem g?', ['a', 'h', 'f'], 0, 'c – d – e – f – g – a – h.'), X.pick('Welcher Ton kommt nach dem a?', ['h', 'b', 'c'], 0, 'Bei uns heißt er h (im Englischen b).')],
      [X.key('Finde jedes c – es liegt links neben den zwei schwarzen Tasten:', [{ lab: 'alle c', ms: [48, 60, 72] }], 48, 72), X.key('Finde jedes f – links neben den drei schwarzen Tasten:', [{ lab: 'alle f', ms: [53, 65] }], 48, 72)],
      [X.drill('Wie heißt die Note?', G.name(['c4', 'd4', 'e4', 'f4', 'g4', 'a4', 'h4', 'c5'])), X.do('Sing die Tonleiter c – d – e – f – g – a – h – c und sag dabei die Namen.')],
      [X.do('Sag den Merksatz dreimal laut: „Es Geht Hans Durch Felder“ – e, g, h, d, f. Und das Wort in den Zwischenräumen: F-A-C-E.'), X.drill('Wie heißt die Note?', G.name(['e4', 'g4', 'h4', 'd5', 'f5', 'f4', 'a4', 'c5', 'e5']))],
      last
    ]; },
  l10: L => (V({ drum: EX10drum, klav: EX10klav, sing: EX10sing, blas: EX10blas, band: EX10band, allg: EX10allg, def: EX10allg }))(L)
};
function EX5drum() { return [
  [X.kit('Tippe der Reihe nach:', ['bd', 'sn', 'hh']), X.do('Setz dich gerade hin. Rechter Fuß = Bass Drum, linker Fuß = Hi-Hat. Tippe abwechselnd mit beiden Füßen auf den Boden: rechts – links – rechts – links.')],
  [X.tap('Spiel die Bass Drum auf 1 und 3.', 90, [0, 2, 4, 6], { snd: 'bd' }), X.do('Stampf mit dem rechten Fuß auf 1 und 3 und zähl laut: „Eins – zwei – drei – vier“.')],
  [X.tap('Spiel die Snare auf 2 und 4.', 90, [1, 3, 5, 7], { snd: 'sn' }), X.drill('Hör zu: Welches Instrument?', G.which('Welches Instrument spielt?', [['Snare', S.hit('', 'sn', 3, 0.35)], ['Bass Drum', S.hit('', 'bd', 3, 0.4)], ['Hi-Hat', S.hit('', 'hh', 4, 0.25)]]), 4)],
  [X.tap('Hi-Hat in Achteln: „1 und 2 und 3 und 4 und“.', 80, [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], { snd: 'hh' }), X.do('Tippe mit dem linken Fuß auf und zu: Fuß unten = Hi-Hat geschlossen, Fuß hoch = offen.')],
  [X.kit('Spiel ein Fill von hoch nach tief:', ['t1', 't2', 'ft']), X.drill('Hör zu: höher oder tiefer?', G.drumHilo(), 4)],
  [X.drill('Hör zu: Welches Instrument?', G.which('Welches Instrument spielt?', [['Crash-Becken', S.hit('', 'cr', 1, 1.5)], ['Hi-Hat', S.hit('', 'hh', 4, 0.25)], ['Snare', S.hit('', 'sn', 3, 0.35)]]), 4), X.kit('Akzent! Erst Bass Drum und dann das Crash-Becken:', ['bd', 'cr'])],
  [X.tap('Der Beat läuft – du spielst die Snare auf 2 und 4 dazu.', 92, [1, 3, 5, 7], { snd: 'sn', bg: { f: (t, b) => { for (let i = 0; i < 16; i++) P('hh', t + i * b / 2, 0.6); [0, 2, 4, 6].forEach(x => P('bd', t + x * b)); } }, noClick: true }),
   X.do('Beat mit dem Körper: Fuß stampft auf 1 und 3, Hand klatscht auf 2 und 4, die andere Hand tippt gleichmäßig aufs Knie.')]
]; }
function EX5klav(L) { const s = L.pages; return [
  [X.pick('Was steckt im Klavier?', ['über 200 Saiten', 'viele Pfeifen', 'ein Lautsprecher'], 0, 'Das Klavier ist eigentlich ein Saiteninstrument.'), X.do('Wenn du an einem echten Klavier bist: Öffne vorsichtig den Deckel und schau zu, wie die Hämmerchen beim Spielen auf die Saiten schlagen.')],
  [X.drill('Hör zu: Cembalo oder Klavier?', G.which('Cembalo oder Klavier?', [['Cembalo', S.seq('', 'cembalo', [[60, 0.5], [64, 0.5], [67, 0.5], [72, 1]], 100)], ['Klavier', S.seq('', 'piano', [[60, 0.5], [64, 0.5], [67, 0.5], [72, 1]], 100)]]), 4), X.do('Spann ein Gummiband und zupf es: So ähnlich zupft das Cembalo seine Saiten.')],
  [X.drill('Hör zu: lauter oder leiser?', G.loud('piano', 64), 4), X.do('Am echten Klavier: Spiel denselben Ton ganz sanft (piano) und dann kräftig (forte). Das konnte das Cembalo nicht!')],
  [X.key('Spiel den Anfang von „Für Elise“:', [76, 75, 76, 75, 76, 71, 74, 72, 69].map(m => ({ lab: m === 75 ? 'dis (schwarze Taste)' : kname(m), ms: [m] })), 64, 77, { labels: true })],
  [X.pick('Wie viele Tasten hat ein Klavier?', ['88', '52', '61'], 0, '52 weiße und 36 schwarze.'), X.key('Finde alle c auf dieser Klaviatur:', [{ lab: 'alle c', ms: [48, 60, 72] }], 48, 72)]
]; }
function EX5sing() { return [
  [X.do('Leg die Hände seitlich an deine unteren Rippen. Atme durch die Nase ein: Spürst du, wie Bauch und Flanken weit werden?'), X.do('Atme aus auf ein langes „sssss“ wie eine Schlange. Wie viele Sekunden schaffst du?', { timer: true })],
  [X.do('Leg zwei Finger an den Kehlkopf und schluck. Spürst du, wie er sich bewegt? Jetzt summ einen tiefen und einen hohen Ton.'), X.echo(S.seq('tief – mittel – hoch', 'voice', [[57, 1.5], [62, 1.5], [67, 2]], 80), 'Sing nach: tief – mittel – hoch.')],
  [X.drill('Hör zu: Welcher Vokal?', () => { const i = rnd(5), v = ['voice', 'voice_e', 'voice_i', 'voice_o', 'voice_u'][i]; return { q: 'Welcher Vokal wird gesungen?', snd: S.one('Anhören', v, 57 + rnd(5), 1.4), o: ['a', 'e', 'i', 'o', 'u'], a: i, w: 'Das war ein „' + 'aeiou'[i] + '“.' }; }), X.do('Sing einen Ton und wechsle langsam: a – e – i – o – u. Schau dabei in einen Spiegel: Was machen Mund und Lippen?')],
  [X.drill('Hör zu: Kinderstimme oder Männerstimme?', G.which('Wer singt?', [['Kinderstimme', S.seq('', 'voice', [[67, 1], [69, 1], [71, 1.5]], 100)], ['Männerstimme', S.seq('', 'voice', [[43, 1], [45, 1], [47, 1.5]], 100)]]), 4), X.do('Sag „Hallo“ so hoch wie eine Maus und so tief wie ein Bär.')]
]; }
function EX5blas() { const fam = [['Querflöte', S.seq('', 'flute', [[72, 1], [76, 1], [79, 1.5]], 100)], ['Klarinette', S.seq('', 'clarinet', [[58, 1], [62, 1], [65, 1.5]], 100)], ['Altsaxophon', S.seq('', 'sax', [[61, 1], [65, 1], [68, 1.5]], 100)], ['Trompete', S.seq('', 'trumpet', [[60, 1], [64, 1], [67, 1.5]], 100)], ['Tenorhorn', S.seq('', 'horn', [[46, 1], [50, 1], [53, 1.5]], 100)]];
  return [
  [X.do('Blas über den Rand einer leeren Flasche, bis ein Ton entsteht. So funktioniert die Querflöte!'), X.drill('Hör zu: Welches Instrument?', G.which('Welches Instrument spielt?', fam))],
  [X.do('Lippen-Brummen: Leg die Lippen locker aufeinander und blas, bis sie „brrr“ machen. Genau so schwingen die Lippen im Mundstück.'), X.drill('Hör zu: Welches Blechblasinstrument?', G.which('Welches Instrument spielt?', [fam[3], fam[4], ['Tuba', S.seq('', 'tuba', [[34, 1], [38, 1], [41, 1.5]], 90)]]), 4)],
  [X.drill('Hör zu: Welches Holzblasinstrument?', G.which('Welches Instrument spielt?', fam.slice(0, 3)), 4), X.pick('Warum gehört das Saxophon zu den Holzbläsern?', ['Wegen des Rohrblatts', 'Weil es aus Holz ist', 'Weil es leise ist'], 0, 'Entscheidend ist, wie der Ton entsteht.')],
  [X.pick('Wer spielt in der Bläserklasse oft die Melodie?', ['die hohen Instrumente', 'die tiefen Instrumente'], 0, 'Tiefe Instrumente spielen oft die Begleitung.', { mix: false }), X.do('Frag in deiner Bläserklasse nach: Wer spielt im nächsten Stück die Melodie, wer die Begleitung?')]
]; }
function EX5band(L) { const s = L.pages, inst = [['Schlagzeug', s[1].snd[0]], ['E-Bass', s[2].snd[0]], ['Gitarre', s[3].snd[0]], ['Keyboard', s[3].snd[1]]];
  return [
  [X.drill('Hör zu: Welches Instrument spielt allein?', G.which('Welches Band-Instrument spielt?', inst), 4), X.do('Denk an deinen Lieblingssong: Welche Instrumente hörst du darin?')],
  [X.tap('Spiel die Snare auf 2 und 4 zum Beat.', 96, [1, 3, 5, 7], { snd: 'sn', bg: { f: (t, b) => { for (let i = 0; i < 16; i++) P('hh', t + i * b / 2, 0.6); [0, 2, 4, 6].forEach(x => P('bd', t + x * b)); } }, noClick: true }), X.do('Air-Drums: Spiel den Beat in der Luft – rechter Fuß Bass Drum, rechte Hand Hi-Hat, linke Hand Snare.')],
  [X.tap('Tippe jeden Schlag mit, auf dem der Bass spielt.', 96, [0, 1, 2, 3, 4, 5, 6, 7], { snd: 'click', bg: { f: (t, b) => { [40, 40, 40, 40, 45, 45, 43, 43].forEach((m, i) => I('bass', m, t + i * b, b * 0.9)); } }, noClick: true }), X.pick('Welche Saiten hat ein E-Bass?', ['E – A – D – G', 'C – D – E – F', 'E – A – D – G – H – E'], 0, 'Die vier tiefsten Saiten der Gitarre.')],
  [X.key('Spiel einen Akkord: Drück c, e und g zusammen (nacheinander antippen).', [{ lab: 'c, e und g (C-Dur)', ms: [60, 64, 67] }], 60, 72, { inst: 'epiano' }), X.drill('Hör zu: Gitarre oder Keyboard?', G.which('Welches Instrument spielt die Akkorde?', inst.slice(2)), 4)],
  [X.echo(s[4].snd[0], 'Sing die Melodie nach – wie der Leadsänger einer Band.'), X.do('Sing den Refrain deines Lieblingssongs und klatsch dazu auf 2 und 4.')]
]; }
function EX5allg(L) { const F = [['Saiteninstrument', S.seq('', 'violin', [[67, 1], [71, 1], [74, 2]], 90)], ['Holzblasinstrument', S.seq('', 'flute', [[72, 1], [76, 1], [79, 2]], 90)], ['Blechblasinstrument', S.seq('', 'trumpet', [[60, 1], [64, 1], [67, 2]], 90)], ['Schlaginstrument', S.seq('', 'xylo', [[72, 0.5], [76, 0.5], [79, 0.5], [84, 1]], 100)], ['Tasteninstrument', S.seq('', 'piano', [[60, 1], [64, 1], [[60, 64, 67], 2]], 90)]];
  return [
  [X.drill('Hör zu: Welche Familie?', G.which('Zu welcher Familie gehört das Instrument?', F)), X.do('Zähl auf: Welche Instrumente kennst du aus jeder Familie? Schaffst du drei pro Familie?')],
  [X.drill('Hör zu: gestrichen oder gezupft?', G.which('Wird die Saite gestrichen oder gezupft?', [['gestrichen (Geige)', S.seq('', 'violin', [[67, 1], [71, 1], [74, 2]], 90)], ['gezupft (Gitarre)', S.seq('', 'guitar', [[55, 0.5], [59, 0.5], [62, 0.5], [67, 1.5]], 100)]]), 4), X.do('Spann ein Gummiband über eine offene Schachtel und zupf es. Schon hast du ein Saiteninstrument gebaut!')],
  [X.drill('Hör zu: Holz oder Blech?', G.which('Holz- oder Blechblasinstrument?', [['Holz (Klarinette)', S.seq('', 'clarinet', [[58, 1], [62, 1], [65, 2]], 90)], ['Blech (Trompete)', F[2][1]], ['Holz (Querflöte)', F[1][1]], ['Blech (Horn)', S.seq('', 'horn', [[53, 1], [57, 1], [60, 2]], 90)]]), 4), X.do('Lippen-Brummen wie ein Blechbläser: Lippen locker, blasen, bis es „brrr“ macht.')],
  [X.tap('Spiel auf dem Holzblock: ta – ta – ti-ti – ta.', 90, [0, 1, 2, 2.5, 3, 4, 5, 6, 6.5, 7], { snd: 'holzblock' }), X.do('Bodypercussion wie mit Orff-Instrumenten: stampfen = Pauke, klatschen = Trommel, schnipsen = Triangel. Spiel: stampf – klatsch – schnipp – klatsch.')],
  [X.echo(S.seq('Melodie', 'voice', [[60, 1], [64, 1], [67, 2]], 90), 'Sing nach – deine Stimme ist auch ein Instrument!'), X.drill('Hör zu: hohe oder tiefe Stimme?', G.which('Hohe oder tiefe Stimme?', [['hoch (Sopran)', S.seq('', 'voice', [[72, 1], [76, 1.5]], 90)], ['tief (Bass)', S.seq('', 'voice', [[43, 1], [47, 1.5]], 90)]]), 4)]
]; }
function EX10drum() { return [
  [X.drill('Welches Instrument ist notiert?', G.drumPos()), X.kit('Von unten nach oben im System: Bass Drum, Stand-Tom, Snare, Tom 1, Hi-Hat.', ['bd', 'ft', 'sn', 't1', 'hh'])],
  [X.kit('Tippe die wichtigsten drei an:', ['bd', 'sn', 'hh']), X.pick('Wo steht die Snare?', ['im 3. Zwischenraum', 'auf der 1. Linie', 'über dem System'], 0, 'Die Snare steht im 3. Zwischenraum.')],
  [X.tap('Lies den Beat und spiel die Bass Drum (1 und 3) zur Hi-Hat.', 90, [0, 2, 4, 6], { snd: 'bd', bg: { f: (t, b) => { for (let i = 0; i < 16; i++) P('hh', t + i * b / 2, 0.6); } }, noClick: true }), X.do('Sprich den Beat: „Bum – tschak – bum bum – tschak“. Bum = Bass Drum, tschak = Snare.')],
  [X.pick('Hälse nach unten bedeuten meist …', ['Füße (Bass Drum, Hi-Hat-Pedal)', 'Hände', 'sehr laut'], 0, 'Hände oben, Füße unten.', { mix: false }), X.do('Spiel abwechselnd R – L – R – L mit den Händen auf deinen Oberschenkeln. Dann doppelt: R R L L.')]
]; }
function EX10klav() { return [
  [X.pick('Welche Hand spielt meistens das obere System?', ['die rechte Hand', 'die linke Hand'], 0, 'Oben Violinschlüssel = rechte Hand, unten Bassschlüssel = linke Hand.', { mix: false }), X.key('Rechte Hand: Tippe c – d – e – f – g ab dem mittleren c.', [60, 62, 64, 65, 67].map(m => ({ lab: kname(m), ms: [m] })), 48, 72)],
  [X.key('Finde das mittlere c (c’):', [{ lab: 'c’', ms: [60] }], 48, 72), X.drill('Wie heißt die Note?', G.name(['c4', 'd4', 'e4', 'f4', 'g4']), 3)],
  [X.do('Leg die rechte Hand auf c – d – e – f – g: Daumen (1) auf dem c, kleiner Finger (5) auf dem g. Spiel 1 – 2 – 3 – 4 – 5 und zurück.'), X.key('Spiel mit Fingersatz: 1 – 2 – 3 – 4 – 5 – 4 – 3 – 2 – 1', [60, 62, 64, 65, 67, 65, 64, 62, 60].map((m, i) => ({ lab: 'Finger ' + [1, 2, 3, 4, 5, 4, 3, 2, 1][i] + ' (' + kname(m) + ')', ms: [m] })), 60, 72)]
]; }
function EX10sing() { return [
  [X.drill('Hör zu: Welche Stimmlage?', G.which('Welche Stimme singt?', [['Sopran', S.seq('', 'voice', [[72, 1], [74, 1], [76, 1.5]], 90)], ['Alt', S.seq('', 'voice', [[62, 1], [64, 1], [65, 1.5]], 90)], ['Tenor', S.seq('', 'voice', [[55, 1], [57, 1], [59, 1.5]], 90)], ['Bass', S.seq('', 'voice', [[43, 1], [45, 1], [47, 1.5]], 90)]]), 4), X.do('Welche Stimmlage singst du im Chor? Sing deinen tiefsten und deinen höchsten bequemen Ton.')],
  [X.pick('Welchen Schlüssel liest der Tenor meistens?', ['Violinschlüssel mit kleiner 8 unten', 'neutralen Schlüssel', 'gar keinen'], 0, 'Er klingt eine Oktave tiefer als notiert.'), X.do('Nimm Chornoten aus deinem Chor: Find deine eigene Stimme und fahr sie mit dem Finger entlang.')],
  [X.echo(S.seq('Hal-lo, wie geht’s?', 'voice', [[67, 1], [64, 1], [65, 0.5], [67, 0.5], [60, 2]], 90), 'Sing nach und sprich dabei die Silben: „Hal – lo, wie – geht’s?“'), X.do('Klatsch die Silben deines Namens: Ma-xi-mi-li-an hat 5 Silben. Wie viele hat deiner?')]
]; }
function EX10blas() { return [
  [X.pick('Was zeigt eine Grifftabelle?', ['Welche Ventile oder Klappen du für einen Ton drückst', 'Wie laut du spielst', 'Wie schnell das Stück ist'], 0, 'Für jede Note gibt es einen Griff.'), X.do('Such in deiner Grifftabelle den Griff für das notierte c und spiel ihn – oder zeig ihn ohne Blasen.')],
  [X.drill('Hör zu: höher oder tiefer?', G.hilo(V({ blas: 'trumpet', def: 'trumpet' }), 58, 10), 4), X.do('Spiel deinen tiefsten und deinen höchsten sicheren Ton. Das ist im Moment dein Tonumfang!')],
  [X.pick('Die Trompete (in B) spielt ein notiertes c’. Was klingt?', ['ein b (einen Ganzton tiefer)', 'ein c’', 'ein d’'], 0, 'B-Instrumente klingen einen Ganzton tiefer als notiert.'), X.drill('Hör zu: Klavier c’ und Trompete „c’“ – gleich oder verschieden?', () => ({ q: 'Klingen die beiden Töne gleich hoch?', snd: { l: 'Anhören', f: t => { I('piano', 60, t, 1); I('trumpet', 58, t + 1.3, 1); return 2.6; } }, o: ['nein, die Trompete klingt tiefer', 'ja, genau gleich'], a: 0, w: 'Die B-Trompete klingt einen Ganzton tiefer.' }), 1)]
]; }
function EX10band() { return [
  [X.key('Spiel den Akkord C (c – e – g):', [{ lab: 'c, e, g', ms: [60, 64, 67] }], 57, 72, { inst: 'epiano' }), X.key('Und jetzt Am (a – c – e):', [{ lab: 'a, c, e', ms: [57, 60, 64] }], 57, 72, { inst: 'epiano' }), X.pick('Was bedeutet das Akkordsymbol „Am“?', ['a-Moll', 'A-Dur', 'a mit Metronom'], 0, 'Das kleine m steht für Moll.')],
  [X.pick('Eine 3 auf der untersten Tab-Linie bedeutet …', ['tiefe E-Saite, 3. Bund', '3-mal spielen', 'die 3. Saite'], 0, 'Linie = Saite, Zahl = Bund.'), X.do('Wenn du eine Gitarre hast: Spiel die leeren Saiten von tief nach hoch und sag die Namen: E – A – D – G – H – E.')],
  [X.pick('Was zeigt eine Tabulatur NICHT genau?', ['den Rhythmus', 'die Saite', 'den Bund'], 0, 'Den Rhythmus zeigen Noten genauer.'), X.do('Such im Internet nach den Akkorden deines Lieblingssongs. Welche Akkorde kommen vor?')]
]; }
function EX10allg() { return [
  [X.key('Finde alle c – jedes ist eine Oktave höher:', [{ lab: 'alle c', ms: [36, 48, 60, 72, 84] }], 36, 84, { ww: 14 }), X.echo(S.seq('c – c’ (Oktave)', 'piano', [[48, 1.5], [60, 1.5], [48, 1], [60, 2]], 80), 'Hör den Oktavsprung und sing ihn nach – tief und hoch.')],
  [X.pick('Wie schreibt man das c der eingestrichenen Oktave?', ['c’', 'C', 'c'], 0, 'Eingestrichen = mit einem Strich.'), X.pick('Wie schreibt man die Große Oktave?', ['mit Großbuchstaben: C, D, E …', 'mit Strichen: c’, d’', 'mit Zahlen'], 0, 'Große Oktave = Großbuchstaben.')],
  [X.drill('Hör zu: tiefe oder hohe Oktave?', G.which('In welchem Bereich spielt das Instrument?', [['tief (Pauke)', S.seq('', 'pauke', [[41, 1], [36, 1.5]], 80)], ['tief (Cello)', S.seq('', 'cello', [[36, 1], [43, 1.5]], 80)], ['hoch (Querflöte)', S.seq('', 'flute', [[79, 1], [84, 1.5]], 80)], ['hoch (Glockenspiel)', S.seq('', 'glock', [[84, 1], [91, 1.5]], 80)]]), 4), X.do('Such dir drei Instrumente aus und sortiere sie von tief nach hoch.')]
]; }
/* ================= 5. Klasse, Teil 2 (Martin 9.12.: Reihenfolge nach LehrplanPLUS Realschule 5–7) =================
   Rhythmus-Schreibweise: 'q q e e h' · 'q.' punktiert · 'rq' Pause · '|' Taktstrich · w h q e s = Ganze … Sechzehntel */
const RV = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25, t: 1 / 3 }, RREST = { w: 'r1', h: 'r2', q: 'r4', e: 'r8', s: 'r16', t: 'r8' };
function rparse(str) { return str.trim().split(/\s+/).map(t => { if (t === '|') return { bar: true }; const rest = t[0] === 'r', k = rest ? t[1] : t[0], dot = /\.$/.test(t); return { k, rest, dot, len: RV[k] * (dot ? 1.5 : 1) }; }); }
function rOn(str) { let x = 0; const on = []; rparse(str).forEach(n => { if (n.bar) return; if (!n.rest) on.push(x); x += n.len; }); return on; }
function rLen(str) { return rparse(str).reduce((a, n) => a + (n.len || 0), 0); }
function rStaff(str, o = {}) {
  const ns = rparse(str), x0 = (o.clef ? 50 : 14) + (o.time ? 30 : 0) + 16, step = o.step || 34;
  let x = x0; const notes = [], bars = [];
  ns.forEach(n => { if (n.bar) { bars.push(x - step / 2 + 4); x += 6; return; } notes.push({ s: o.s != null ? o.s : 3, d: n.rest ? RREST[n.k] : n.k === 't' ? 'e' : n.k, dot: n.dot, x, up: true, lab: o.labs ? o.labs[notes.length] : undefined }); x += step * (o.prop ? Math.max(0.7, Math.sqrt(n.len)) : 1); });
  return staff({ w: o.w || Math.max(180, x + 10), clef: o.clef, time: o.time, notes, bar: bars, end: o.end, h: o.h || (o.labs ? 110 : 90), aria: o.aria || 'Rhythmus in Noten' });
}
/* Rhythmus anhören: leiser Puls-Klick + Rhythmus (Holzblock oder Instrument) */
const rSnd = (l, str, bpm, k, o = {}) => ({ l, f: (t, at) => { const b = 60 / (bpm || 80), tot = rLen(str); let x = 0;
  if (!o.noClick) for (let i = 0; i < Math.ceil(tot); i++) P(i % (o.beats || 4) ? 'click' : 'clickA', t + i * b, 0.35);
  rparse(str).forEach(n => { if (n.bar) return; if (!n.rest) { if (o.inst) I(o.inst, o.m || 67, t + x * b, n.len * b * 0.9, 0.9); else P(k || 'holzblock', t + x * b, 1); } x += n.len; }); return tot * b + 0.5; } });
const rTap = (t, str, bpm, o = {}) => X.tap(t, bpm, rOn(str), Object.assign({ snd: 'holzblock', fig: rStaff(str, { time: o.time }) }, o));
/* Hören: Welchen Rhythmus hörst du? (Antworten sind Noten) */
const rHear = (list, bpm) => () => { const i = rnd(list.length); return { q: 'Welchen Rhythmus hörst du?', snd: rSnd('Anhören', list[i], bpm || 80), o: list.map(s => rStaff(s, { w: 230 })), a: i, w: 'Hör noch einmal hin und tippe mit.' }; };
const noteFig = (d, dot) => `<div class="th-mini">${staff({ w: 110, notes: [{ s: 3, d, dot, x: 60, up: true }] })}</div>`;
const restFig = d => `<div class="th-mini">${staff({ w: 110, notes: [{ s: 3, d, x: 60 }] })}</div>`;
const beatsOf = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };

/* ---------- Ganze, Halbe und Viertel ---------- */
LESSONS.l11 = () => ({ t: TITLES().l11,
  pages: [
    { h: 'Noten zeigen, wie lang ein Ton ist', x: p('Eine Note zeigt zweierlei: <b>wie hoch</b> ein Ton ist (wo sie im System steht) und <b>wie lang</b> er klingt (wie sie aussieht).',
      'Eine Note besteht aus dem <b>Notenkopf</b>, manchmal einem <b>Notenhals</b> und manchmal einer <b>Fahne</b>. An diesen Teilen erkennst du die Dauer. Gezählt wird in <b>Schlägen</b> – das ist der Puls, den du schon kennst.'),
      fig: staff({ w: 320, h: 110, notes: [{ s: 3, d: 'w', x: 70, lab: 'Kopf' }, { s: 3, d: 'h', x: 160, up: true, lab: 'Kopf + Hals' }, { s: 3, d: 'e', x: 250, up: true, lab: '+ Fahne' }] }),
      snd: [S.seq('Lang – mittel – kurz', MEL() === 'egit' ? 'guitar' : MEL(), [[67, 4], [67, 2], [67, 0.5]], 90)] },
    { h: 'Die Viertelnote', x: p('Die <b>Viertelnote</b> hat einen <b>schwarzen Kopf</b> und einen Hals. Sie dauert <b>einen Schlag</b>.',
      'Beim Klatschen sprichst du dazu „<b>ta</b>“. Vier Viertel hintereinander klingen wie gleichmäßige Schritte: ta – ta – ta – ta.'),
      fig: rStaff('q q q q', { time: [4, 4], labs: ['ta', 'ta', 'ta', 'ta'], w: 320 }), snd: [rSnd('Vier Viertel', 'q q q q', 80)] },
    { h: 'Die halbe Note', x: p('Die <b>halbe Note</b> hat einen <b>weißen (hohlen) Kopf</b> und einen Hals. Sie dauert <b>zwei Schläge</b> – so lang wie zwei Viertel.',
      'Beim Klatschen klatschst du einmal und zählst den zweiten Schlag still mit: „<b>ta – a</b>“.'),
      fig: rStaff('h h q q h', { time: [4, 4], labs: ['ta-a', 'ta-a', 'ta', 'ta', 'ta-a'], w: 340, prop: true }), snd: [rSnd('Halbe und Viertel', 'h h q q h', 80)] },
    { h: 'Die ganze Note und der Notenbaum', x: p('Die <b>ganze Note</b> hat einen weißen Kopf <b>ohne Hals</b>. Sie dauert <b>vier Schläge</b>: „ta – a – a – a“.') + box('Merke: 1 ganze Note = 2 halbe Noten = 4 Viertelnoten. Viertel = schwarz mit Hals (1 Schlag), Halbe = weiß mit Hals (2 Schläge), Ganze = weiß ohne Hals (4 Schläge).'),
      fig: `<div class="th-tree">${staff({ w: 300, h: 60, top: 10, lines: 0, notes: [{ s: 3, d: 'w', x: 150 }] })}${staff({ w: 300, h: 60, top: 10, lines: 0, notes: [{ s: 3, d: 'h', x: 90, up: true }, { s: 3, d: 'h', x: 210, up: true }] })}${staff({ w: 300, h: 60, top: 10, lines: 0, notes: [60, 120, 180, 240].map(x => ({ s: 3, d: 'q', x, up: true })) })}</div>`,
      snd: [rSnd('Ganze – zwei Halbe – vier Viertel', 'w h h q q q q', 80)] }
  ],
  quiz: [
    { q: 'Wie viele Schläge dauert eine Viertelnote?', o: ['1', '2', '4'], a: 0, w: 'Eine Viertel = ein Schlag.' },
    { q: 'Wie viele Schläge dauert eine halbe Note?', o: ['2', '1', '3'], a: 0, w: 'Eine Halbe = zwei Schläge.' },
    { q: 'Wie viele Schläge dauert eine ganze Note?', o: ['4', '2', '8'], a: 0, w: 'Eine Ganze = vier Schläge.' },
    { q: 'Welche Note ist das?', fig: noteFig('h'), o: ['halbe Note', 'Viertelnote', 'ganze Note'], a: 0, w: 'Weißer Kopf mit Hals = halbe Note.' },
    { q: 'Welche Note ist das?', fig: noteFig('w'), o: ['ganze Note', 'halbe Note', 'Viertelnote'], a: 0, w: 'Weißer Kopf ohne Hals = ganze Note.' },
    { q: 'Wie viele Viertelnoten passen in eine ganze Note?', o: ['4', '2', '8'], a: 0, w: '1 Ganze = 4 Viertel.' },
    { q: 'Wie viele halbe Noten passen in eine ganze Note?', o: ['2', '4', '3'], a: 0, w: '1 Ganze = 2 Halbe.' },
    { q: 'Hör zu: Welcher Rhythmus ist das?', snd: rSnd('Anhören', 'h q q', 80), o: [rStaff('h q q', { w: 200 }), rStaff('q q h', { w: 200 }), rStaff('q q q q', { w: 200 })], a: 0, w: 'Erst lang (Halbe), dann zwei kurze (Viertel).' }
  ] });

/* ---------- Achtel und Sechzehntel ---------- */
LESSONS.l12 = () => ({ t: TITLES().l12,
  pages: [
    { h: 'Die Achtelnote', x: p('Die <b>Achtelnote</b> hat einen schwarzen Kopf, einen Hals und <b>eine Fahne</b>. Sie dauert nur einen <b>halben Schlag</b>.',
      'Zwei Achtel sind so lang wie eine Viertel. Beim Klatschen sprichst du „<b>ti – ti</b>“.'),
      fig: rStaff('q q e e q', { time: [4, 4], labs: ['ta', 'ta', 'ti', 'ti', 'ta'], w: 320 }), snd: [rSnd('ta – ta – ti-ti – ta', 'q q e e q', 80)] },
    { h: 'Achtel mit Balken', x: p('Stehen mehrere Achtel nebeneinander, verbindet man ihre Hälse oft mit einem <b>Balken</b> statt mit Fahnen. So kann man sie leichter lesen.',
      'Ein Balken = Achtel. Zwei Balken = Sechzehntel. Die Dauer bleibt genau gleich!'),
      fig: beamFig(), snd: [rSnd('ti-ti ti-ti ti-ti ti-ti', 'e e e e e e e e', 80)] },
    { h: 'Die Sechzehntelnote', x: p('Die <b>Sechzehntelnote</b> hat <b>zwei Fahnen</b> (oder zwei Balken). Sie dauert nur einen <b>viertel Schlag</b>.',
      'Vier Sechzehntel sind so lang wie eine Viertel. Beim Klatschen sprichst du „<b>ti-ri-ti-ri</b>“.'),
      fig: rStaff('s s s s q q q', { time: [4, 4], labs: ['ti', 'ri', 'ti', 'ri', 'ta', 'ta', 'ta'], w: 340, step: 30 }), snd: [rSnd('ti-ri-ti-ri ta ta ta', 's s s s q q q', 70)] },
    { h: 'Der ganze Notenbaum', x: p('Jetzt kennst du alle Notenwerte von der ganzen Note bis zur Sechzehntel. Jede Stufe im Notenbaum ist <b>halb so lang</b> wie die Stufe darüber.') + box('Merke: 1 Ganze = 2 Halbe = 4 Viertel = 8 Achtel = 16 Sechzehntel. Achtel = 1 Fahne (½ Schlag, „ti“), Sechzehntel = 2 Fahnen (¼ Schlag, „ti-ri“).'),
      fig: `<div class="th-vals">${[['w', 'Ganze', '4'], ['h', 'Halbe', '2'], ['q', 'Viertel', '1'], ['e', 'Achtel', '½'], ['s', 'Sechzehntel', '¼']].map(([d, n, b]) => `<div>${noteFig(d)}<b>${n}</b><span>${b} Schlag${b === '1' || b === '½' || b === '¼' ? '' : 'e'}</span></div>`).join('')}</div>`,
      snd: [rSnd('Alle Werte nacheinander', 'w h h q q q q e e e e e e e e', 80)] }
  ],
  quiz: [
    { q: 'Wie lange dauert eine Achtelnote?', o: ['einen halben Schlag', 'einen Schlag', 'zwei Schläge'], a: 0, w: 'Zwei Achtel = eine Viertel.' },
    { q: 'Woran erkennst du eine Sechzehntelnote?', o: ['an zwei Fahnen oder Balken', 'an einem weißen Kopf', 'an einem Punkt'], a: 0, w: 'Zwei Fahnen = Sechzehntel.' },
    { q: 'Welche Note ist das?', fig: noteFig('e'), o: ['Achtelnote', 'Viertelnote', 'Sechzehntelnote'], a: 0, w: 'Eine Fahne = Achtel.' },
    { q: 'Wie viele Achtel passen in eine halbe Note?', o: ['4', '2', '8'], a: 0, w: 'Halbe = 2 Viertel = 4 Achtel.' },
    { q: 'Wie viele Sechzehntel passen in eine Viertel?', o: ['4', '2', '16'], a: 0, w: '„ti-ri-ti-ri“ = 4 Sechzehntel.' },
    { q: 'Was macht ein Balken zwischen zwei Achteln?', o: ['Er verbindet sie – die Dauer bleibt gleich', 'Er macht sie doppelt so lang', 'Er bedeutet Pause'], a: 0, w: 'Balken machen das Lesen leichter.' },
    { q: 'Welche Silben sprichst du für zwei Achtel?', o: ['ti – ti', 'ta – a', 'ti-ri-ti-ri'], a: 0, w: 'ta = Viertel, ti-ti = zwei Achtel.' },
    { q: 'Hör zu: Welcher Rhythmus ist das?', snd: rSnd('Anhören', 'e e e e q q', 80), o: [rStaff('e e e e q q', { w: 220 }), rStaff('q q e e e e', { w: 220 }), rStaff('h q q', { w: 220 })], a: 0, w: 'Erst vier schnelle Achtel, dann zwei Viertel.' }
  ] });
function beamFig() {
  const st = staff({ w: 320, notes: [{ s: 3, d: 'e', x: 70, up: true }, { s: 3, d: 'e', x: 100, up: true }] }), y0 = 30, yy = y0 + 40 - 15, ey = yy - 33;
  return `<div class="th-pair">${staff({ w: 150, notes: [{ s: 3, d: 'e', x: 50, up: true }, { s: 3, d: 'e', x: 95, up: true }] })}<span class="th-vioeq">=</span><svg class="th-svg" viewBox="0 0 150 90" role="img" aria-label="Zwei Achtel mit Balken">${[0, 1, 2, 3, 4].map(i => `<line class="th-l" x1="6" x2="144" y1="${30 + i * 10}" y2="${30 + i * 10}"/>`).join('')}${[50, 95].map(x => `<ellipse class="th-hf" cx="${x}" cy="${yy}" rx="6.4" ry="4.6" transform="rotate(-22 ${x} ${yy})"/><line class="th-st" x1="${x + 5.6}" x2="${x + 5.6}" y1="${yy - 1}" y2="${ey}"/>`).join('')}<rect class="th-f" x="55.6" y="${ey}" width="45" height="5"/></svg></div>`;
}

/* ---------- Die Pausen ---------- */
LESSONS.l13 = () => ({ t: TITLES().l13,
  pages: [
    { h: 'Pausen haben auch eine Länge', x: p('In der Musik gibt es nicht nur Töne, sondern auch <b>Pausen</b>: Dann ist es still. Auch die Stille hat eine genaue Länge.',
      'Zu jedem Notenwert gibt es die passende Pause: ganze Pause, halbe Pause, Viertelpause, Achtelpause und Sechzehntelpause.'),
      fig: `<div class="th-vals">${[['r1', 'ganze Pause', '4 Schläge'], ['r2', 'halbe Pause', '2 Schläge'], ['r4', 'Viertelpause', '1 Schlag'], ['r8', 'Achtelpause', '½ Schlag'], ['r16', 'Sechzehntelpause', '¼ Schlag']].map(([d, n, b]) => `<div>${restFig(d)}<b>${n}</b><span>${b}</span></div>`).join('')}</div>`, snd: [] },
    { h: 'Ganze und halbe Pause', x: p('Die beiden sehen fast gleich aus – kleine schwarze Balken. Der Unterschied:',
      'Die <b>ganze Pause hängt</b> unter der 4. Linie wie ein schwerer Hut am Haken. Die <b>halbe Pause sitzt</b> auf der 3. Linie wie ein Hut auf dem Kopf.',
      'Merksatz: „Die Ganze ist schwer – sie hängt nach unten. Die Halbe ist leicht – sie sitzt oben drauf.“'),
      fig: row(`<figure class="th-ic">${restFig('r1')}<figcaption>ganze Pause: hängt</figcaption></figure>`, `<figure class="th-ic">${restFig('r2')}<figcaption>halbe Pause: sitzt</figcaption></figure>`), snd: [] },
    { h: 'Viertel- und Achtelpause', x: p('Die <b>Viertelpause</b> sieht aus wie ein kleiner Blitz oder ein schräges „Z“ mit Haken. Sie dauert einen Schlag.',
      'Die <b>Achtelpause</b> sieht aus wie eine kleine 7 mit einem Punkt. Sie dauert einen halben Schlag. Die <b>Sechzehntelpause</b> hat zwei Punkte.'),
      fig: rStaff('q rq q rq', { time: [4, 4], labs: ['ta', '(still)', 'ta', '(still)'], w: 320 }), snd: [rSnd('ta – Pause – ta – Pause', 'q rq q rq', 80)] },
    { h: 'Pausen mitzählen', x: p('Bei einer Pause hörst du nicht auf zu zählen! Der Puls läuft weiter – du bist nur still. Viele Musiker machen bei einer Pause eine kleine Bewegung, zum Beispiel die Hände öffnen.') + box('Merke: Ganze Pause hängt unter der 4. Linie (4 Schläge). Halbe Pause sitzt auf der 3. Linie (2 Schläge). Viertelpause wie ein Blitz (1 Schlag). Achtelpause wie eine 7 (½ Schlag). Bei Pausen weiterzählen!'),
      fig: rStaff('q q rq q | h rh', { time: [4, 4], w: 340 }), snd: [rSnd('Anhören', 'q q rq q h rh', 80)] }
  ],
  quiz: [
    { q: 'Welche Pause hängt unter der 4. Linie?', o: ['die ganze Pause', 'die halbe Pause', 'die Viertelpause'], a: 0, w: 'Die Ganze ist schwer und hängt.' },
    { q: 'Welche Pause sitzt auf der 3. Linie?', o: ['die halbe Pause', 'die ganze Pause', 'die Achtelpause'], a: 0, w: 'Die Halbe ist leicht und sitzt.' },
    { q: 'Wie lange dauert eine Viertelpause?', o: ['einen Schlag', 'zwei Schläge', 'einen halben Schlag'], a: 0, w: 'So lang wie eine Viertelnote.' },
    { q: 'Welche Pause ist das?', fig: restFig('r4'), o: ['Viertelpause', 'Achtelpause', 'halbe Pause'], a: 0, w: 'Wie ein kleiner Blitz = Viertelpause.' },
    { q: 'Welche Pause ist das?', fig: restFig('r8'), o: ['Achtelpause', 'Viertelpause', 'ganze Pause'], a: 0, w: 'Wie eine 7 mit Punkt = Achtelpause.' },
    { q: 'Was machst du bei einer Pause mit dem Zählen?', o: ['Weiterzählen – nur still sein', 'Aufhören zu zählen', 'Schneller zählen'], a: 0, w: 'Der Puls läuft weiter.' },
    { q: 'Wie viele Viertelpausen dauern so lang wie eine ganze Pause?', o: ['4', '2', '1'], a: 0, w: 'Ganze = 4 Schläge.' }
  ] });

/* ---------- Punktierte Noten und Haltebogen ---------- */
function tieFig() {
  return staff({ w: 320, time: [4, 4], notes: [{ s: 3, d: 'h', x: 110, up: true }, { s: 3, d: 'q', x: 160, up: true }, { s: 3, d: 'q', x: 230, up: true }, { s: 3, d: 'q', x: 280, up: true }], bar: [205],
    extra: '<path d="M112 62 Q136 78 158 62" stroke="#e0457b" stroke-width="2.6" fill="none"/>' });
}
LESSONS.l14 = () => ({ t: TITLES().l14,
  pages: [
    { h: 'Der Punkt verlängert die Note', x: p('Steht rechts neben einer Note ein <b>Punkt</b>, wird sie <b>um die Hälfte länger</b>.',
      'Eine halbe Note dauert 2 Schläge. Mit Punkt kommt die Hälfte (1 Schlag) dazu: Die <b>punktierte Halbe</b> dauert <b>3 Schläge</b>.'),
      fig: rStaff('h. q | h. q', { time: [4, 4], labs: ['ta-a-a', 'ta', 'ta-a-a', 'ta'], w: 330, prop: true }), snd: [rSnd('Punktierte Halbe + Viertel', 'h. q h. q', 80)] },
    { h: 'Die punktierte Viertel', x: p('Auch die Viertel kann einen Punkt haben: 1 Schlag + ½ Schlag = <b>1½ Schläge</b>. Danach folgt meistens eine Achtel, damit es wieder aufgeht.',
      'Das klingt wie „<b>taaa – ti</b>“, ein bisschen hüpfend – wie bei vielen Liedern und Märschen.'),
      fig: rStaff('q. e q q | q. e h', { time: [4, 4], w: 340, prop: true }), snd: [rSnd('taaa-ti ta ta | taaa-ti ta-a', 'q. e q q q. e h', 80)] },
    { h: 'Der Haltebogen', x: p('Ein <b>Haltebogen</b> verbindet zwei Noten mit <b>gleicher Tonhöhe</b>. Die zweite Note wird nicht neu angeschlagen – ihre Dauer wird einfach dazugezählt.',
      'So kann ein Ton auch über einen Taktstrich hinweg klingen. Hier: Halbe + Viertel = 3 Schläge.'),
      fig: tieFig(), snd: [rSnd('Mit Haltebogen', 'h. q q', 80, null, { inst: MEL() === 'egit' ? 'guitar' : MEL(), m: AR() === 'band' ? 57 : 67 })] },
    { h: 'Haltebogen oder Bindebogen?', x: p('Achtung, Verwechslungsgefahr! Ein Bogen zwischen <b>gleichen</b> Tönen ist ein <b>Haltebogen</b> (Dauer zusammenzählen).',
      'Ein Bogen über <b>verschiedenen</b> Tönen ist ein <b>Bindebogen</b>: Die Töne werden ganz weich verbunden gespielt oder gesungen (legato).') + box('Merke: Punkt = die Note wird um die Hälfte länger (punktierte Halbe = 3, punktierte Viertel = 1½ Schläge). Haltebogen = gleiche Töne, Dauer zusammenzählen. Bindebogen = verschiedene Töne, weich verbinden.'),
      fig: row(`<figure class="th-ic">${staff({ w: 150, notes: [{ n: 'g4', d: 'q', x: 55 }, { n: 'g4', d: 'q', x: 100 }], extra: '<path d="M57 70 Q78 84 98 70" stroke="#e0457b" stroke-width="2.4" fill="none"/>' })}<figcaption>Haltebogen</figcaption></figure>`, `<figure class="th-ic">${staff({ w: 150, notes: [{ n: 'e4', d: 'q', x: 55 }, { n: 'g4', d: 'q', x: 100 }], extra: '<path d="M57 80 Q78 92 98 72" stroke="#2f6fb5" stroke-width="2.4" fill="none"/>' })}<figcaption>Bindebogen</figcaption></figure>`),
      snd: [S.seq('Bindebogen: weich verbunden', MEL() === 'egit' ? 'guitar' : MEL(), [[64, 1], [67, 1]], 80)] }
  ],
  quiz: [
    { q: 'Was macht ein Punkt hinter einer Note?', o: ['Er verlängert sie um die Hälfte', 'Er macht sie kürzer', 'Er bedeutet Pause'], a: 0, w: 'Die Hälfte des Werts kommt dazu.' },
    { q: 'Wie viele Schläge dauert eine punktierte halbe Note?', o: ['3', '2', '4'], a: 0, w: '2 + 1 = 3 Schläge.' },
    { q: 'Wie viele Schläge dauert eine punktierte Viertel?', o: ['1½', '2', '1'], a: 0, w: '1 + ½ = 1½ Schläge.' },
    { q: 'Was verbindet ein Haltebogen?', o: ['zwei Noten mit gleicher Tonhöhe', 'zwei verschiedene Töne', 'zwei Takte mit Pausen'], a: 0, w: 'Gleiche Töne – die Dauer wird zusammengezählt.' },
    { q: 'Halbe Note + Viertelnote mit Haltebogen: Wie lange klingt der Ton?', o: ['3 Schläge', '2 Schläge', '1 Schlag'], a: 0, w: '2 + 1 = 3.' },
    { q: 'Ein Bogen über verschiedenen Tönen heißt …', o: ['Bindebogen', 'Haltebogen', 'Taktstrich'], a: 0, w: 'Bindebogen = legato verbinden.' },
    { q: 'Hör zu: Welcher Rhythmus ist das?', snd: rSnd('Anhören', 'q. e h', 80), o: [rStaff('q. e h', { w: 200 }), rStaff('q q h', { w: 200 }), rStaff('h. q', { w: 200 })], a: 0, w: 'Lang-kurz hüpfend (punktierte Viertel + Achtel), dann eine Halbe.' }
  ] });

/* ---------- Rhythmus je Bereich ---------- */
LESSONS.l15 = () => ({ drum: l15drum, klav: l15klav, sing: l15sing, blas: l15blas, band: l15band, allg: l15allg }[AR()] || l15allg)();
const r15q = extra => [
  { q: 'Wie viele Achtel hat ein 4/4-Takt?', o: ['8', '4', '16'], a: 0, w: '4 Viertel = 8 Achtel.' },
  { q: 'Wie zählt man Achtel?', o: ['1 und 2 und 3 und 4 und', '1 2 3 4 5 6 7 8', 'ta ta ta ta'], a: 0, w: 'Die Achtel zwischen den Zahlen heißen „und“.' },
  { q: 'Hör zu: Welcher Rhythmus ist das?', snd: rSnd('Anhören', 'q e e q q', 80), o: [rStaff('q e e q q', { w: 220 }), rStaff('q q e e q', { w: 220 }), rStaff('e e q q q', { w: 220 })], a: 0, w: 'ta – ti-ti – ta – ta.' },
  { q: 'Wie viele Sechzehntel passen in eine Viertel?', o: ['4', '2', '8'], a: 0, w: '„ti-ri-ti-ri“ = 4 Sechzehntel.' },
  { q: 'Was ist beim Rhythmus-Üben am wichtigsten?', o: ['ein gleichmäßiger Puls', 'möglichst schnell spielen', 'möglichst laut spielen'], a: 0, w: 'Erst gleichmäßig, dann schneller.' },
  { q: 'Wie zählt man Sechzehntel?', o: ['1 e und e 2 e und e', '1 und 2 und', '1 2 3 4'], a: 0, w: '„1 e und e“ – vier Teile pro Schlag.' },
  ...extra];
function l15drum() { return { t: TITLES().l15, pages: [
  { h: 'Zählen wie ein Schlagzeuger', x: p('Schlagzeuger zählen immer laut oder im Kopf mit. Viertel zählst du „<b>1 – 2 – 3 – 4</b>“. Achtel dazwischen heißen „<b>und</b>“: „1 und 2 und 3 und 4 und“.', 'Sechzehntel zählst du „<b>1 e und e 2 e und e …</b>“.'),
    fig: rStaff('e e e e e e e e', { time: [4, 4], labs: ['1', '+', '2', '+', '3', '+', '4', '+'], w: 340, step: 32 }), snd: [S.grid('Hi-Hat in Achteln', { hh: 'x.x.x.x.x.x.x.x.' }, 80, 2)] },
  { h: 'Rechts, links: das Sticking', x: p('Über den Noten steht oft, mit welcher Hand du spielst: <b>R</b> = rechts, <b>L</b> = links. Das nennt man <b>Sticking</b>.', 'Am einfachsten ist der Wechselschlag: <b>R L R L</b>. Beim „Doppelschlag“ spielst du <b>R R L L</b>.'),
    fig: rStaff('e e e e e e e e', { time: [4, 4], labs: ['R', 'L', 'R', 'L', 'R', 'R', 'L', 'L'], w: 340, step: 32, s: 5 }), snd: [S.grid('Snare: R L R L', { sn: 'x.x.x.x.x.x.x.x.' }, 80, 2)] },
  { h: 'Vom Notenbild zum Beat', x: p('Ein Beat besteht aus mehreren Rhythmen gleichzeitig: Hi-Hat in Achteln, Snare auf 2 und 4, Bass Drum auf 1 und 3. Lies Stimme für Stimme – dann alles zusammen.') + box('Merke: Viertel „1 2 3 4“, Achtel „1 und 2 und“, Sechzehntel „1 e und e“. R = rechts, L = links.'),
    fig: DRUM && DRUM.notation ? '<div class="th-anim">' + (() => { try { return DRUM.notation({ hh: 'x.x.x.x.x.x.x.x.', sn: '....x.......x...', bd: 'x.......x.......' }, 1, {}); } catch (e) { return ''; } })() + '</div>' : '', snd: [S.grid('Rock-Beat', { hh: 'x.x.x.x.x.x.x.x.', sn: '....x.......x...', bd: 'x.......x.......' }, 84, 2)] }
], quiz: r15q([{ q: 'Was bedeutet „R L R L“?', o: ['rechts, links, rechts, links', 'Rock, Latin, Rock, Latin', 'laut, leise'], a: 0, w: 'Das ist das Sticking.' }]) }; }
function l15klav() { return { t: TITLES().l15, pages: [
  { h: 'Erst klatschen, dann spielen', x: p('Ein neuer Rhythmus ist am Klavier leichter, wenn du ihn zuerst <b>klatschst</b> und dazu zählst. Dann spielst du ihn auf <b>einem</b> Ton – erst danach mit der richtigen Melodie.'),
    fig: rStaff('q q e e q', { time: [4, 4], labs: ['1', '2', '3', '+', '4'], w: 320 }), snd: [rSnd('Klatschen', 'q q e e q', 80), rSnd('Auf einem Ton', 'q q e e q', 80, null, { inst: 'piano', m: 60 })] },
  { h: 'Zwei Hände, zwei Rhythmen', x: p('Am Klavier spielen beide Hände oft verschiedene Rhythmen: Die linke Hand spielt zum Beispiel ruhige Halbe, die rechte Hand Viertel und Achtel. Übe jede Hand erst allein.'),
    fig: `<div class="th-akk">${rStaff('q q e e q', { clef: 'g', w: 320 })}${rStaff('h h', { clef: 'f', w: 320, prop: true })}</div>`, snd: [{ l: 'Beide Hände', f: t => { const b = 0.75; [[0, 1], [1, 1], [2, 0.5], [2.5, 0.5], [3, 1]].forEach(([x, l], i) => I('piano', [64, 65, 67, 65, 64][i], t + x * b, l * b)); I('piano', 48, t, 2 * b); I('piano', 43, t + 2 * b, 2 * b); return 4 * b + 0.6; } }] },
  { h: 'Gleichmäßig bleiben', x: p('Das Wichtigste ist ein gleichmäßiger Puls. Ein <b>Metronom</b> hilft dir dabei. Fang langsam an und werde erst schneller, wenn alles sicher klappt.') + box('Merke: Rhythmus erst klatschen, dann auf einem Ton, dann mit Melodie. Jede Hand erst allein. Metronom: langsam anfangen.'),
    fig: '', snd: [{ l: 'Metronom 70 BPM', f: t => { for (let i = 0; i < 8; i++) P(i % 4 ? 'click' : 'clickA', t + i * 60 / 70); return 8 * 60 / 70 + 0.3; } }] }
], quiz: r15q([{ q: 'Wie übst du einen neuen Rhythmus am Klavier am besten?', o: ['Erst klatschen, dann auf einem Ton, dann mit Melodie', 'Sofort schnell mit beiden Händen', 'Nur anhören'], a: 0, w: 'Schritt für Schritt.' }]) }; }
function l15sing() { return { t: TITLES().l15, pages: [
  { h: 'Rhythmus-Sprache', x: p('Mit Silben kann man Rhythmen sprechen, bevor man sie singt: <b>ta</b> = Viertel, <b>ti-ti</b> = zwei Achtel, <b>ta-a</b> = Halbe, <b>ti-ri-ti-ri</b> = vier Sechzehntel.'),
    fig: rStaff('q e e h', { time: [4, 4], labs: ['ta', 'ti', 'ti', 'ta-a'], w: 300 }), snd: [rSnd('ta – ti-ti – ta-a', 'q e e h', 80)] },
  { h: 'Rhythmus mit Wörtern', x: p('Auch Wörter haben einen Rhythmus: „<b>Ap</b>-fel“ = zwei Achtel, „<b>Saft</b>“ = eine Viertel, „Ba-<b>na</b>-ne“ = drei Silben. Sprich: „Apfel – Apfel – Saft“.'),
    fig: rStaff('e e e e q rq', { time: [4, 4], labs: ['Ap', 'fel', 'Ap', 'fel', 'Saft', ''], w: 320 }), snd: [rSnd('Ap-fel Ap-fel Saft', 'e e e e q rq', 80)] },
  { h: 'Bodypercussion', x: p('Mit dem Körper kann man Rhythmen spielen: <b>stampfen</b> (tief), <b>patschen</b> auf die Oberschenkel, <b>klatschen</b> und <b>schnipsen</b> (hoch). So spürst du den Rhythmus im ganzen Körper – eine tolle Vorbereitung fürs Singen!') + box('Merke: ta = Viertel, ti-ti = Achtel, ta-a = Halbe, ti-ri-ti-ri = Sechzehntel. Wörter haben Rhythmus. Bodypercussion: stampfen – patschen – klatschen – schnipsen.'),
    fig: '', snd: [{ l: 'stampf – patsch – klatsch – klatsch', f: t => { const b = 0.6; for (let r = 0; r < 2; r++) { P('stampfen', t + r * 4 * b); P('handtrommel', t + (r * 4 + 1) * b); P('klatschen', t + (r * 4 + 2) * b); P('klatschen', t + (r * 4 + 3) * b); } return 8 * b + 0.4; } }] }
], quiz: r15q([{ q: 'Welche Silben passen zu zwei Achteln?', o: ['ti-ti', 'ta-a', 'ta'], a: 0, w: 'ti-ti = zwei Achtel.' }]) }; }
function l15blas() { return { t: TITLES().l15, pages: [
  { h: 'Rhythmus mit der Zunge', x: p('Bläser beginnen jeden Ton mit der <b>Zunge</b>, wie bei der Silbe „<b>tu</b>“ oder „<b>da</b>“. Das nennt man <b>Anstoßen</b>. So hört man genau, wo ein neuer Ton anfängt.'),
    fig: rStaff('q q e e q', { time: [4, 4], labs: ['tu', 'tu', 'tu', 'tu', 'tu'], w: 320 }), snd: [rSnd('tu tu tu-tu tu', 'q q e e q', 80, null, { inst: V({ blas: 'trumpet', def: 'trumpet' }), m: 67 })] },
  { h: 'Lange Töne halten', x: p('Bei halben und ganzen Noten musst du den Ton mit gleichmäßigem Atem <b>halten</b>, bis der nächste Schlag kommt. Zähl im Kopf mit: „1 – 2 – 3 – 4“.'),
    fig: rStaff('w | h h', { time: [4, 4], w: 260, prop: true }), snd: [rSnd('Lange Töne', 'w h h', 70, null, { inst: 'horn', m: 58 })] },
  { h: 'Atmen in den Pausen', x: p('Pausen sind für Bläser wichtig: Hier atmest du ein! Plane beim Üben, wo du Luft holst – am besten in einer Pause oder nach einer langen Note.') + box('Merke: Jeder Ton beginnt mit der Zunge („tu“). Lange Töne gleichmäßig halten und mitzählen. In Pausen atmen.'),
    fig: rStaff('q q q rq | h rh', { time: [4, 4], w: 320, labs: ['tu', 'tu', 'tu', 'atmen', 'tuu', 'atmen'] }), snd: [rSnd('Mit Pausen zum Atmen', 'q q q rq h rh', 80, null, { inst: 'clarinet', m: 62 })] }
], quiz: r15q([{ q: 'Womit beginnen Bläser einen Ton?', o: ['mit der Zunge („tu“)', 'mit dem Fuß', 'mit den Fingern'], a: 0, w: 'Das nennt man Anstoßen.' }]) }; }
function l15band() { return { t: TITLES().l15, pages: [
  { h: 'Der Groove', x: p('Wenn eine Band so zusammenspielt, dass man sich bewegen möchte, sagt man: Es <b>groovt</b>. Der Groove entsteht, wenn alle ganz genau im Puls bleiben und ihre Rhythmen zusammenpassen.'),
    fig: '', snd: [{ l: 'Groove: Schlagzeug + Bass', f: t => { const st = 60 / 92 / 4; for (let i = 0; i < 32; i++) { if (i % 2 === 0) P('hh', t + i * st, 0.6); if (i % 8 === 4) P('sn', t + i * st); if (i % 16 === 0 || i % 16 === 10) P('bd', t + i * st); } [[0, 40], [10, 40], [16, 45], [26, 43]].forEach(([i, m]) => I('bass', m, t + i * st, st * 5)); return 32 * st + 0.6; } }] },
  { h: 'Bass und Bass Drum', x: p('Ein Geheimnis guter Bands: Der <b>E-Bass</b> spielt oft genau dann, wenn die <b>Bass Drum</b> spielt. Dann klingt das Fundament wie aus einem Guss.'),
    fig: rStaff('q. e h', { time: [4, 4], w: 260, labs: ['Bass + BD', 'Bass + BD', ''] }), snd: [{ l: 'Bass + Bass Drum zusammen', f: t => { const b = 0.65; [[0, 1.5], [1.5, 2.5]].forEach(([x, l], i) => { P('bd', t + x * b); I('bass', [40, 45][i], t + x * b, l * b * 0.9); }); return 4 * b + 0.5; } }] },
  { h: 'Offbeat', x: p('Die Schläge 1, 2, 3, 4 heißen <b>Beat</b>. Die „und“ dazwischen heißen <b>Offbeat</b>. Im Reggae und Ska spielt die Gitarre genau auf dem Offbeat – das klingt sofort typisch.') + box('Merke: Groove = alle genau im Puls. Bass und Bass Drum spielen oft zusammen. Offbeat = auf den „und“-Zählzeiten.'),
    fig: rStaff('re e re e re e re e', { time: [4, 4], labs: ['1', '+', '2', '+', '3', '+', '4', '+'], w: 340, step: 32 }), snd: [{ l: 'Gitarre auf dem Offbeat', f: t => { const b = 0.6; for (let i = 0; i < 8; i++) { P('bd', t + i * b, 0.7); [55, 59, 62].forEach(m => I('egit', m, t + i * b + b / 2, b * 0.3, 0.7)); } return 8 * b + 0.5; } }] }
], quiz: r15q([{ q: 'Was ist der Offbeat?', o: ['die „und“-Zählzeiten zwischen den Schlägen', 'der lauteste Schlag', 'das Ende des Songs'], a: 0, w: 'Beat = 1 2 3 4, Offbeat = und.' }]) }; }
function l15allg() { return { t: TITLES().l15, pages: [
  { h: 'Orff-Instrumente für Rhythmus', x: p('Mit <b>Handtrommel</b>, <b>Holzblock</b>, <b>Klanghölzern</b>, <b>Schellenkranz</b> und <b>Triangel</b> kann jede und jeder sofort Rhythmen spielen. Lange Töne klingen gut auf Triangel und Becken, kurze auf Holzblock und Klanghölzern.'),
    fig: row(icon('drum', 'Handtrommel'), icon('triangel', 'Triangel'), icon('xylo', 'Xylophon')), snd: [S.hit('Klanghölzer', 'claves', 4, 0.4), S.hit('Schellenkranz', 'schellen', 4, 0.4), S.hit('Triangel', 'triangel', 2, 1.2)] },
  { h: 'Das Ostinato', x: p('Ein <b>Ostinato</b> ist ein kurzer Rhythmus, der immer wieder wiederholt wird – wie ein Muster auf einer Tapete. Eine Gruppe spielt das Ostinato, eine andere spielt oder singt darüber.'),
    fig: rStaff('q e e q rq', { time: [4, 4], w: 300 }), snd: [{ l: 'Ostinato (Handtrommel) + Melodie', f: t => { const b = 0.6; for (let r = 0; r < 2; r++) [[0], [1], [1.5], [2]].forEach(([x]) => P('handtrommel', t + (r * 4 + x) * b)); [[72, 1], [74, 1], [76, 2], [74, 1], [72, 1], [71, 2]].reduce((x, [m, l]) => { I('glock', m, t + x * b, l * b); return x + l; }, 0); return 8 * b + 0.6; } }] },
  { h: 'Rhythmus im Orchester', x: p('Im Orchester sorgen die <b>Pauken</b> und das <b>Schlagwerk</b> für Rhythmus und Spannung. Aber auch Streicher und Bläser spielen Rhythmen – alle richten sich nach dem Dirigenten.') + box('Merke: Orff-Instrumente: Handtrommel, Holzblock, Klanghölzer, Schellenkranz, Triangel. Ostinato = immer wiederholtes Muster. Im Orchester: Pauken und Schlagwerk.'),
    fig: row(icon('pauke', 'Pauke'), icon('violin', 'Streicher'), icon('trumpet', 'Bläser')), snd: [S.seq('Pauke', 'pauke', [[41, 1], [36, 1], [41, 0.5], [41, 0.5], [36, 1]], 90)] }
], quiz: r15q([{ q: 'Was ist ein Ostinato?', o: ['ein immer wiederholter kurzer Rhythmus', 'ein sehr langer Ton', 'ein Blasinstrument'], a: 0, w: 'Wie ein Muster, das sich wiederholt.' }]) }; }

/* ---------- Takt und Taktstrich ---------- */
const accSnd = (l, n, per, bpm) => ({ l, f: (t, at) => { const b = 60 / bpm; for (let i = 0; i < n; i++) { P(i % per ? 'holzblock' : 'handtrommel', t + i * b, i % per ? 0.55 : 1.3); } return n * b + 0.4; } });
LESSONS.l16 = () => ({ t: TITLES().l16,
  pages: [
    { h: 'Schwer und leicht', x: p('Hör genau hin: Nicht alle Schläge im Puls klingen gleich. Manche sind <b>betont</b> (schwer), andere <b>unbetont</b> (leicht). Diese Ordnung aus schweren und leichten Schlägen heißt <b>Metrum</b>.',
      'Beim Marschieren ist es so: <b>LINKS</b> – rechts – <b>LINKS</b> – rechts.'),
      fig: '<div class="th-acc"><b>1</b><span>2</span><b>1</b><span>2</span><b>1</b><span>2</span></div>', snd: [accSnd('schwer – leicht', 8, 2, 100)] },
    { h: 'Der Takt', x: p('Ein <b>Takt</b> ist eine Gruppe von Schlägen. Der <b>erste Schlag</b> jedes Taktes ist betont. In der Musik zählt man die Schläge in jedem Takt neu: 1 – 2 – 3 – 4 | 1 – 2 – 3 – 4.'),
      fig: '<div class="th-acc"><b>1</b><span>2</span><span>3</span><span>4</span><i>|</i><b>1</b><span>2</span><span>3</span><span>4</span></div>', snd: [accSnd('Zwei Takte zu vier Schlägen', 8, 4, 100)] },
    { h: 'Taktstrich und Schlussstrich', x: p('In den Noten trennt ein senkrechter Strich die Takte: der <b>Taktstrich</b>. Am Ende eines Stücks steht der <b>Schlussstrich</b> – ein dünner und ein dicker Strich.'),
      fig: rStaff('q q q q | h h | w', { time: [4, 4], w: 340, end: true }), snd: [rSnd('Drei Takte', 'q q q q h h w', 90)] },
    { h: 'Die Taktangabe', x: p('Am Anfang des Stücks steht die <b>Taktangabe</b>, zum Beispiel 4/4. Die <b>obere Zahl</b> sagt, <b>wie viele</b> Schläge ein Takt hat. Die <b>untere Zahl</b> sagt, <b>welcher Notenwert</b> einen Schlag bekommt (4 = Viertel).') + box('Merke: Metrum = Ordnung aus schweren und leichten Schlägen. Takt = Gruppe von Schlägen, der 1. ist betont. Taktstrich trennt die Takte, Schlussstrich beendet das Stück. Taktangabe: oben Anzahl, unten Notenwert.'),
      fig: staff({ w: 240, clef: 'g', time: [3, 4], extra: '<text class="th-lab2" x="122" y="44">← wie viele Schläge</text><text class="th-lab2" x="122" y="66">← welcher Notenwert</text>' }), snd: [] }
  ],
  quiz: [
    { q: 'Welcher Schlag in einem Takt ist betont?', o: ['der erste', 'der letzte', 'keiner'], a: 0, w: 'Die 1 ist schwer.' },
    { q: 'Wie heißt die Ordnung aus schweren und leichten Schlägen?', o: ['Metrum', 'Melodie', 'Klangfarbe'], a: 0, w: 'Metrum.' },
    { q: 'Was trennt in den Noten die Takte?', o: ['der Taktstrich', 'der Notenschlüssel', 'die Pause'], a: 0, w: 'Ein senkrechter Strich.' },
    { q: 'Wie sieht der Schlussstrich aus?', o: ['ein dünner und ein dicker Strich', 'ein Kreis', 'eine Wellenlinie'], a: 0, w: 'Er steht am Ende des Stücks.' },
    { q: 'Was sagt die obere Zahl der Taktangabe?', o: ['wie viele Schläge ein Takt hat', 'wie schnell man spielt', 'wie laut man spielt'], a: 0, w: 'Oben = Anzahl der Schläge.' },
    { q: 'Was bedeutet die 4 unten in der Taktangabe?', o: ['Ein Schlag ist eine Viertel', 'Es gibt 4 Takte', 'Das Stück dauert 4 Minuten'], a: 0, w: 'Unten = Notenwert eines Schlags.' },
    { q: 'Hör zu: Wie viele Schläge hat ein Takt?', snd: accSnd('Anhören', 9, 3, 110), o: ['3', '4', '2'], a: 0, w: 'Betont – leicht – leicht: Dreier.' }
  ] });

/* ---------- Der 4/4- und der 3/4-Takt ---------- */
LESSONS.l17 = () => { const inst = MEL() === 'egit' ? 'guitar' : MEL(), lo = AR() === 'band' ? -12 : 0;
  const waltz = { l: 'Walzer im 3/4-Takt', f: t => { const b = 0.45; for (let i = 0; i < 12; i++) { if (i % 3 === 0) I('piano', [48, 43, 48, 43][i / 3], t + i * b, b * 0.9, 1); else [[64, 67], [62, 65]][Math.floor(i / 3) % 2].forEach(m => I('piano', m, t + i * b, b * 0.6, 0.45)); }
    [[76, 3], [79, 3], [77, 3], [74, 3]].reduce((x, [m, l]) => { I(inst, m + lo, t + x * b, l * b * 0.95, 0.7); return x + l; }, 0); return 12 * b + 0.6; } };
  const march = { l: 'Marsch im 4/4-Takt', f: t => { const b = 0.5; for (let i = 0; i < 16; i++) { P(i % 4 === 0 ? 'bd' : i % 2 ? 'sn' : 'bd', t + i * b, i % 4 === 0 ? 1.1 : 0.6); } [[72, 1], [72, 0.5], [74, 0.5], [76, 2], [74, 1], [72, 1], [71, 2], [67, 4], [72, 4]].reduce((x, [m, l]) => { I(V({ blas: 'trumpet', def: inst }), m + lo, t + x * b, l * b * 0.9, 0.8); return x + l; }, 0); return 16 * b + 0.6; } };
  return { t: TITLES().l17,
  pages: [
    { h: 'Der 4/4-Takt', x: p('Der <b>4/4-Takt</b> ist der häufigste Takt: vier Viertel pro Takt. Die <b>1</b> ist am stärksten betont, die <b>3</b> etwas weniger. Statt 4/4 schreibt man manchmal ein großes <b>C</b>.',
      'Fast alle Popsongs, viele Märsche und Kinderlieder stehen im 4/4-Takt.'),
      fig: rStaff('q q q q | h q q | w', { time: [4, 4], w: 340, end: true }), snd: [march, accSnd('Zählen: 1 2 3 4', 8, 4, 100)] },
    { h: 'Der 3/4-Takt', x: p('Im <b>3/4-Takt</b> hat jeder Takt drei Viertel: <b>1</b> – 2 – 3 | <b>1</b> – 2 – 3. Das klingt schwingend und drehend.',
      'Der bekannteste Tanz im 3/4-Takt ist der <b>Walzer</b>. Auch das Menuett und der bayerische Dreher stehen im 3/4-Takt.'),
      fig: rStaff('q q q | h q | h.', { time: [3, 4], w: 320, end: true, prop: true }), snd: [waltz, accSnd('Zählen: 1 2 3', 9, 3, 100)] },
    { h: 'Dreier oder Vierer?', x: p('So findest du den Takt beim Hören: Such die <b>betonten Schläge</b> und zähl, wie viele Schläge bis zur nächsten Betonung kommen. Bei „1 2 3 | 1 2 3“ ist es ein Dreier, bei „1 2 3 4 | 1 2 3 4“ ein Vierer.'),
      fig: '<div class="th-acc"><b>1</b><span>2</span><span>3</span><i>|</i><b>1</b><span>2</span><span>3</span></div><div class="th-acc"><b>1</b><span>2</span><span>3</span><span>4</span><i>|</i><b>1</b><span>2</span><span>3</span><span>4</span></div>', snd: [waltz, march] },
    { h: 'Dirigieren', x: p('Dirigenten zeigen den Takt mit der Hand – mit <b>Schlagfiguren</b>. Die 1 geht immer <b>nach unten</b>.', '4/4: unten – links – rechts – oben. 3/4: unten – rechts – oben.') + box('Merke: 4/4-Takt = 4 Viertel (auch „C“), z. B. Marsch und Pop. 3/4-Takt = 3 Viertel, z. B. Walzer. Die 1 ist betont – beim Dirigieren geht sie nach unten.'),
      fig: conductFig(), snd: [accSnd('Mitdirigieren 4/4', 8, 4, 80), accSnd('Mitdirigieren 3/4', 9, 3, 80)] }
  ],
  quiz: [
    { q: 'Wie viele Viertel hat ein 3/4-Takt?', o: ['3', '4', '2'], a: 0, w: 'Drei Viertel.' },
    { q: 'Welcher Tanz steht im 3/4-Takt?', o: ['Walzer', 'Marsch', 'Rock'], a: 0, w: 'Der Walzer – auch Menuett und Dreher.' },
    { q: 'Was bedeutet ein großes „C“ als Taktangabe?', o: ['4/4-Takt', '3/4-Takt', 'C-Dur'], a: 0, w: 'C steht für den 4/4-Takt.' },
    { q: 'Hör zu: Dreier oder Vierer?', snd: waltz, o: ['Dreier (3/4)', 'Vierer (4/4)'], a: 0, w: 'Bumm – tschak – tschak: ein Walzer im 3/4-Takt.' },
    { q: 'Hör zu: Dreier oder Vierer?', snd: march, o: ['Vierer (4/4)', 'Dreier (3/4)'], a: 0, w: 'Ein Marsch im 4/4-Takt.' },
    { q: 'Wohin geht beim Dirigieren immer die 1?', o: ['nach unten', 'nach oben', 'nach rechts'], a: 0, w: 'Die 1 ist der „Schwerpunkt“ – nach unten.' },
    { q: 'Wie viele halbe Noten passen in einen 4/4-Takt?', o: ['2', '4', '3'], a: 0, w: '2 × 2 Schläge = 4.' },
    { q: 'Wie lang muss die letzte Note sein, damit ein 3/4-Takt voll ist?', fig: rStaff('q q', { time: [3, 4], w: 200 }), o: ['eine Viertel', 'eine Halbe', 'eine Ganze'], a: 0, w: '1 + 1 + 1 = 3 Schläge.' }
  ] }; };
function conductFig() {
  const a = (pts, col, cls) => `<path class="${cls}" d="M${pts.map(p => p.join(' ')).join(' L')}" stroke="${col}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="100"/>`;
  return `<div class="th-row"><figure class="th-ic"><svg viewBox="0 0 140 130" width="140" role="img" aria-label="Schlagfigur 4/4">${a([[70, 15], [70, 110], [25, 75], [115, 75], [70, 15]], '#6a3fa0', 'th-cond')}<g class="th-lab2"><text x="76" y="118">1</text><text x="10" y="70">2</text><text x="118" y="70">3</text><text x="76" y="14">4</text></g></svg><figcaption>4/4</figcaption></figure>
    <figure class="th-ic"><svg viewBox="0 0 140 130" width="140" role="img" aria-label="Schlagfigur 3/4">${a([[70, 15], [70, 110], [115, 70], [70, 15]], '#e0457b', 'th-cond')}<g class="th-lab2"><text x="76" y="118">1</text><text x="118" y="66">2</text><text x="76" y="14">3</text></g></svg><figcaption>3/4</figcaption></figure></div>`;
}

/* ---------- Dynamik genauer ---------- */
LESSONS.l31 = () => { const inst = MEL() === 'egit' ? 'guitar' : MEL(), m = AR() === 'band' ? 57 : AR() === 'sing' ? 62 : 67, dr = AR() === 'drum';
  const tone = (v, l) => dr ? S.hit(l, 'sn', 3, 0.35, v) : S.one(l, inst, m, 1, v);
  const sudden = { l: 'Plötzlich laut: sforzato', f: t => { for (let i = 0; i < 8; i++) { const v = i === 4 ? 1.4 : 0.25; if (dr) P('sn', t + i * 0.35, v); else I(inst, m + [0, 2, 4, 5, 7, 5, 4, 2][i], t + i * 0.35, 0.3, v); } return 3.2; } };
  const subito = { l: 'Plötzlich leise: subito piano', f: t => { for (let i = 0; i < 8; i++) { const v = i < 4 ? 1.1 : 0.2; if (dr) P('sn', t + i * 0.35, v); else I(inst, m + [0, 2, 4, 5, 7, 5, 4, 2][i], t + i * 0.35, 0.3, v); } return 3.2; } };
  const grad = { l: 'Allmählich lauter: crescendo', f: t => { for (let i = 0; i < 8; i++) { const v = 0.15 + i * 0.13; if (dr) P('sn', t + i * 0.35, v); else I(inst, m + [0, 2, 4, 5, 7, 5, 4, 2][i], t + i * 0.35, 0.3, v); } return 3.2; } };
  return { t: TITLES().l31,
  pages: [
    { h: 'Sechs Stufen der Lautstärke', x: p('Du kennst schon piano (p) und forte (f). Dazwischen und darüber gibt es weitere Stufen. Von ganz leise bis ganz laut:') +
      pS('pianissimo, piano, mezzopiano, mezzoforte, forte, fortissimo', '<b>pp</b> pianissimo – <b>p</b> piano – <b>mp</b> mezzopiano – <b>mf</b> mezzoforte – <b>f</b> forte – <b>ff</b> fortissimo') + p('„mezzo“ heißt „halb“ oder „mittel“: mp ist mittelleise, mf mittellaut.'),
      fig: `<div class="th-dyn">${['pp', 'p', 'mp', 'mf', 'f', 'ff'].map((d, i) => `<span style="font-size:${16 + i * 6}px">${d}</span>`).join('')}</div>`, snd: [0.12, 0.25, 0.4, 0.6, 0.85, 1.2].map((v, i) => tone(v, ['pp', 'p', 'mp', 'mf', 'f', 'ff'][i])) },
    { h: 'Allmählich lauter oder leiser', x: p('Wenn sich die Lautstärke langsam verändert, schreibt man <b>crescendo</b> (cresc., lauter werden) oder <b>decrescendo</b> (decresc.) bzw. <b>diminuendo</b> (dim., leiser werden). Oft stehen dafür die Gabeln &lt; und &gt;.'),
      fig: `<svg class="th-svg" viewBox="0 0 300 70" role="img" aria-label="Gabeln"><path class="th-st" d="M20 35 L130 15 M20 35 L130 55" style="stroke-width:3"/><path class="th-st" d="M170 15 L280 35 M170 55 L280 35" style="stroke-width:3"/><text class="th-dynt" x="40" y="68">cresc.</text><text class="th-dynt" x="190" y="68">dim.</text></svg>`, snd: [grad] },
    { h: 'Plötzlich anders', x: p('Manchmal ändert sich die Lautstärke <b>plötzlich</b>:', '<b>sf</b> oder <b>sfz</b> (sforzato) = ein einzelner Ton wird plötzlich stark betont.', '<b>fp</b> (fortepiano) = laut anfangen und sofort leise werden.', '<b>subito p</b> = plötzlich leise.'),
      fig: `<div class="th-dyn"><span>sf</span><span>sfz</span><span>fp</span><span>subito p</span></div>`, snd: [sudden, subito] },
    { h: 'Dynamik macht Musik lebendig', x: p('Ohne Dynamik klingt Musik langweilig – wie ein Vortrag ohne Betonung. Komponisten schreiben die Zeichen in die Noten, damit die Musik spannend wird: leise Stellen zum Zuhören, laute für Höhepunkte.') + box('Merke: pp – p – mp – mf – f – ff. Allmählich: cresc. (&lt;) lauter, decresc./dim. (&gt;) leiser. Plötzlich: sf/sfz = starker Akzent, fp = laut, dann sofort leise, subito p = plötzlich leise.'),
      fig: '', snd: [{ l: 'Mit Dynamik', f: t => { const b = 0.4; [[60, .2], [62, .3], [64, .45], [65, .6], [67, .8], [69, 1], [71, 1.2], [72, 1.4], [67, 0.2], [64, 0.2], [60, 0.2]].forEach(([mm, v], i) => dr ? P('sn', t + i * b, v) : I(inst, mm - (AR() === 'band' ? 12 : 0), t + i * b, b * 0.9, v)); return 11 * b + 0.5; } }, { l: 'Ohne Dynamik', f: t => { const b = 0.4; [60, 62, 64, 65, 67, 69, 71, 72, 67, 64, 60].forEach((mm, i) => dr ? P('sn', t + i * b, 0.6) : I(inst, mm - (AR() === 'band' ? 12 : 0), t + i * b, b * 0.9, 0.6)); return 11 * b + 0.5; } }] }
  ],
  quiz: [
    { q: 'Was bedeutet „mp“?', o: ['mezzopiano – mittelleise', 'mezzoforte – mittellaut', 'sehr leise'], a: 0, w: 'mezzo = mittel, piano = leise.' },
    { q: 'Was ist lauter: mf oder mp?', o: ['mf', 'mp'], a: 0, w: 'mf = mittellaut, mp = mittelleise.' },
    { q: 'Was bedeutet „sf“ (sforzato)?', o: ['ein Ton wird plötzlich stark betont', 'allmählich leiser werden', 'sehr schnell spielen'], a: 0, w: 'Ein plötzlicher Akzent.' },
    { q: 'Was bedeutet „dim.“ (diminuendo)?', o: ['leiser werden', 'lauter werden', 'langsamer werden'], a: 0, w: 'Wie decrescendo.' },
    { q: 'Was bedeutet „fp“?', o: ['laut anfangen, sofort leise', 'leise anfangen, dann laut', 'immer sehr laut'], a: 0, w: 'forte – piano.' },
    { q: 'Ordne von leise nach laut: Was kommt nach mp?', o: ['mf', 'p', 'pp'], a: 0, w: 'pp – p – mp – mf – f – ff.' }
  ].concat([{ q: 'Hör zu: Wird es allmählich oder plötzlich lauter?', snd: grad, o: ['allmählich (crescendo)', 'plötzlich (sforzato)'], a: 0, w: 'Es wurde Schritt für Schritt lauter.' }, { q: 'Hör zu: Wird es allmählich oder plötzlich anders?', snd: sudden, o: ['plötzlich (sforzato)', 'allmählich (crescendo)'], a: 0, w: 'Ein einzelner Ton war plötzlich laut.' }]) }; };

/* ---------- Das Sinfonieorchester und das Konzert ---------- */
function orchFig() {
  const cx = 160, cy = 182, ring = (r1, r2, col, lab) => `<path d="M${cx - r2} ${cy} A${r2} ${r2} 0 0 1 ${cx + r2} ${cy} L${cx + r1} ${cy} A${r1} ${r1} 0 0 0 ${cx - r1} ${cy}z" fill="${col}" stroke="#fff" stroke-width="2"/><text class="th-lab2" x="${cx}" y="${cy - (r1 + r2) / 2 + 5}" text-anchor="middle" style="fill:#fff;font-weight:800">${lab}</text>`;
  return `<div class="th-anim"><svg viewBox="0 0 320 196" role="img" aria-label="Sitzplan des Sinfonieorchesters: vorne Streicher, dann Holzbläser, Blechbläser, hinten Schlagwerk">${ring(146, 172, '#b4532a', 'Schlagwerk')}${ring(116, 146, '#c98a00', 'Blechbläser')}${ring(84, 116, '#178a4a', 'Holzbläser')}${ring(30, 84, '#2f6fb5', 'Streicher')}<circle cx="${cx}" cy="${cy - 6}" r="9" fill="#e0457b"/><text class="th-lab2" x="${cx}" y="${cy - 20}" text-anchor="middle" style="font-size:11px">Dirigent</text><text class="th-lab2" x="${cx}" y="${cy + 12}" text-anchor="middle" style="font-size:11px">Publikum ↓</text></svg></div>`;
}
function hallFig() {
  return `<div class="th-anim"><svg viewBox="0 0 320 170" role="img" aria-label="Konzertsaal mit Bühne, Parkett, Rang und Loge"><rect x="70" y="8" width="180" height="34" rx="6" fill="#b4532a"/><text class="th-lab2" x="160" y="30" text-anchor="middle" style="fill:#fff;font-weight:800">Bühne</text>
    <rect x="80" y="54" width="160" height="62" rx="6" fill="#2f6fb5" opacity=".8"/><text class="th-lab2" x="160" y="90" text-anchor="middle" style="fill:#fff;font-weight:800">Parkett</text>
    <path d="M30 130 Q160 175 290 130 L290 150 Q160 195 30 150z" fill="#6a3fa0" opacity=".8"/><text class="th-lab2" x="160" y="158" text-anchor="middle" style="fill:#fff;font-weight:800">Rang</text>
    <rect x="18" y="56" width="44" height="40" rx="6" fill="#c98a00"/><rect x="258" y="56" width="44" height="40" rx="6" fill="#c98a00"/><text class="th-lab2" x="40" y="80" text-anchor="middle" style="fill:#fff;font-weight:800">Loge</text><text class="th-lab2" x="280" y="80" text-anchor="middle" style="fill:#fff;font-weight:800">Loge</text></svg></div>`;
}
LESSONS.l41 = () => ({ t: TITLES().l41,
  pages: [
    { h: 'Das Sinfonieorchester', x: p('Ein <b>Sinfonieorchester</b> ist ein großes Orchester mit 60 bis über 100 Musikerinnen und Musikern. Es gibt vier Instrumentengruppen: <b>Streicher</b>, <b>Holzbläser</b>, <b>Blechbläser</b> und <b>Schlagwerk</b>.',
      'Die Streicher sitzen vorne, weil sie die meisten sind und leiser klingen. Die lauten Blechbläser und das Schlagwerk sitzen hinten.'),
      fig: orchFig(), snd: [{ l: 'Ganzes Orchester', f: t => { const b = 0.5; [[48, 55, 64, 72], [53, 57, 65, 72], [55, 59, 67, 74], [48, 55, 64, 72]].forEach((ch, i) => { I('cello', ch[0], t + i * b * 2, b * 1.9, 0.8); I('violin', ch[3], t + i * b * 2, b * 1.9, 0.6); I('violin', ch[2], t + i * b * 2, b * 1.9, 0.5); I('flute', ch[3] + 12, t + i * b * 2, b * 1.9, 0.4); I('clarinet', ch[2], t + i * b * 2, b * 1.9, 0.4); I('horn', ch[1], t + i * b * 2, b * 1.9, 0.5); I('trumpet', ch[2], t + i * b * 2, b * 1.9, 0.35); I('pauke', [36, 41, 43, 36][i], t + i * b * 2, 1); }); return 8 * b + 1; } }] },
    { h: 'Die vier Gruppen', x: p('<b>Streicher</b>: Violine (Geige), Viola (Bratsche), Violoncello (Cello), Kontrabass.', '<b>Holzbläser</b>: Querflöte, Oboe, Klarinette, Fagott.', '<b>Blechbläser</b>: Trompete, Horn, Posaune, Tuba.', '<b>Schlagwerk</b>: Pauken, große und kleine Trommel, Becken, Triangel, Xylophon, Glockenspiel … Manchmal kommen Harfe und Klavier dazu.'),
      fig: row(icon('violin', 'Streicher'), icon('flute', 'Holz'), icon('trumpet', 'Blech'), icon('pauke', 'Schlagwerk')),
      snd: [S.seq('Streicher', 'violin', [[67, 1], [71, 1], [74, 2]], 90), S.seq('Holzbläser', 'clarinet', [[62, 1], [65, 1], [69, 2]], 90), S.seq('Blechbläser', 'trumpet', [[60, 1], [64, 1], [67, 2]], 90), S.seq('Pauke', 'pauke', [[41, 1], [36, 1], [41, 2]], 90)] },
    { h: 'Dirigent, Konzertmeister, Solist', x: p('Der <b>Dirigent</b> (oder die Dirigentin) leitet das Orchester mit dem <b>Taktstock</b>. Er liest die <b>Partitur</b>: Darin stehen die Noten aller Instrumente untereinander. Jede Musikerin hat nur ihre <b>Einzelstimme</b>.',
      'Der <b>Konzertmeister</b> ist die erste Geigerin oder der erste Geiger. Vor dem Konzert gibt er das Zeichen zum <b>Stimmen</b>: Die Oboe spielt das a’, alle stimmen danach.',
      'Ein <b>Solist</b> spielt allein vor dem Orchester, zum Beispiel in einem Klavier- oder Violinkonzert.'),
      fig: row(icon('voice', 'Dirigent'), icon('violin', 'Konzertmeister'), icon('piano', 'Solist')), snd: [S.one('Stimmton a’ (Oboe)', 'clarinet', 69, 2.5)] },
    { h: 'Im Konzertsaal', x: p('Im Konzertsaal sitzt das Publikum im <b>Parkett</b> (unten vor der Bühne), auf dem <b>Rang</b> (oben) oder in einer <b>Loge</b> (kleine Abteile an der Seite).',
      'Gute Regeln: pünktlich kommen, Handy aus, während der Musik leise sein und nicht essen. <b>Applaus</b> gibt es am Ende eines ganzen Werks – nicht zwischen den einzelnen Sätzen. Im Programmheft steht, was gespielt wird.') + box('Merke: Sinfonieorchester = Streicher (vorne), Holzbläser, Blechbläser, Schlagwerk (hinten). Dirigent mit Taktstock und Partitur, Musiker mit Einzelstimme. Konzertmeister = 1. Geige, leitet das Stimmen. Solist spielt allein. Saal: Parkett, Rang, Loge.'),
      fig: hallFig(), snd: [{ l: 'Applaus am Ende', f: t => { for (let i = 0; i < 60; i++) P('klatschen', t + Math.random() * 3, 0.3 + Math.random() * 0.4); return 3.4; } }] }
  ],
  quiz: [
    { q: 'Welche vier Gruppen hat ein Sinfonieorchester?', o: ['Streicher, Holzbläser, Blechbläser, Schlagwerk', 'Gitarre, Bass, Schlagzeug, Gesang', 'Sopran, Alt, Tenor, Bass'], a: 0, w: 'Die vier Instrumentengruppen.' },
    { q: 'Wer sitzt im Orchester ganz vorne?', o: ['die Streicher', 'die Blechbläser', 'das Schlagwerk'], a: 0, w: 'Sie sind die meisten und klingen leiser.' },
    { q: 'Was liest der Dirigent?', o: ['die Partitur mit allen Stimmen', 'nur die Geigenstimme', 'gar keine Noten'], a: 0, w: 'In der Partitur stehen alle Instrumente untereinander.' },
    { q: 'Wer ist der Konzertmeister?', o: ['die erste Geige', 'der Dirigent', 'der Hausmeister des Konzertsaals'], a: 0, w: 'Er leitet auch das Stimmen.' },
    { q: 'Welches Instrument gibt den Stimmton a’ an?', o: ['die Oboe', 'die Tuba', 'die Pauke'], a: 0, w: 'Die Oboe spielt das a’.' },
    { q: 'Zu welcher Gruppe gehört das Fagott?', o: ['Holzbläser', 'Blechbläser', 'Streicher'], a: 0, w: 'Fagott = Holzblasinstrument mit Doppelrohrblatt.' },
    { q: 'Wann klatscht man im klassischen Konzert?', o: ['am Ende eines ganzen Werks', 'nach jedem Ton', 'zwischen den Sätzen'], a: 0, w: 'Erst wenn das ganze Werk zu Ende ist.' },
    { q: 'Wie heißen die Plätze unten vor der Bühne?', o: ['Parkett', 'Rang', 'Loge'], a: 0, w: 'Parkett = unten, Rang = oben, Loge = Abteil an der Seite.' },
    { q: 'Hör zu: Welche Gruppe spielt?', snd: S.seq('Anhören', 'violin', [[67, 1], [71, 1], [74, 2]], 90), o: ['Streicher', 'Blechbläser', 'Schlagwerk'], a: 0, w: 'Das war eine Geige – Streicher.' }
  ] });

/* ---------- Übungen für die neuen Lektionen ---------- */
Object.assign(EXF, {
  l11: () => [
    [X.do('Sing einen Ton und halte ihn verschieden lang: ganz lang, mittel, ganz kurz. So unterschiedlich können Noten sein!'), X.pick('Woran erkennst du die Dauer einer Note?', ['an Kopf, Hals und Fahne', 'an der Farbe des Papiers', 'an der Linie, auf der sie steht'], 0, 'Die Linie zeigt die Tonhöhe, das Aussehen die Dauer.')],
    [rTap('Klatsch vier Viertel: ta – ta – ta – ta.', 'q q q q q q q q', 80), X.do('Geh im Raum herum: Jeder Schritt ist eine Viertel. Sprich dazu „ta – ta – ta – ta“.')],
    [rTap('Klatsch und zähl mit: Bei der Halben klatschst du einmal und zählst „2“ still.', 'h h q q h', 80), X.drill('Hör zu: Welcher Rhythmus?', rHear(['h q q', 'q q h', 'q h q']), 4)],
    [X.drill('Wie viele Schläge dauert diese Note?', () => { const d = pick(['w', 'h', 'q']); return { q: 'Wie viele Schläge?', fig: noteFig(d), o: ['1', '2', '4'], a: { q: 0, h: 1, w: 2 }[d], w: { q: 'Viertel = 1 Schlag.', h: 'Halbe = 2 Schläge.', w: 'Ganze = 4 Schläge.' }[d] }; }), X.pick('Wie viele Viertel passen in zwei halbe Noten?', ['4', '2', '8'], 0, '2 Halbe = 1 Ganze = 4 Viertel.')]
  ],
  l12: () => [
    [rTap('Klatsch: ta – ta – ti-ti – ta.', 'q q e e q | q q e e q', 80), X.do('Sprich Wörter im Rhythmus: „Hund“ = ta, „Kat-ze“ = ti-ti. Sprich: Hund – Hund – Kat-ze – Hund.')],
    [X.pick('Zwei Achtel mit Balken dauern …', ['so lang wie eine Viertel', 'so lang wie eine Halbe', 'doppelt so lang wie mit Fahnen'], 0, 'Der Balken ändert die Dauer nicht.'), rTap('Klatsch gleichmäßige Achtel: ti-ti ti-ti ti-ti ti-ti.', 'e e e e e e e e', 76)],
    [rTap('Klatsch langsam: ti-ri-ti-ri – ta – ta – ta.', 's s s s q q q', 60), X.do('Patsch die Sechzehntel abwechselnd mit rechts und links auf die Oberschenkel: R L R L – ganz gleichmäßig.')],
    [X.drill('Welche Note ist länger?', () => { const vs = ['w', 'h', 'q', 'e', 's'], i = rnd(5); let j = rnd(5); while (j === i) j = rnd(5); return { q: 'Welche Note ist länger?', o: [noteFig(vs[i]), noteFig(vs[j])], a: i < j ? 0 : 1, w: 'Im Notenbaum: Ganze > Halbe > Viertel > Achtel > Sechzehntel.' }; }), X.pick('Wie viele Achtel passen in eine ganze Note?', ['8', '4', '16'], 0, '1 Ganze = 8 Achtel.')]
  ],
  l13: () => [
    [X.drill('Welche Pause ist das?', () => { const L = [['r1', 'ganze Pause'], ['r2', 'halbe Pause'], ['r4', 'Viertelpause'], ['r8', 'Achtelpause']], i = rnd(4); return { q: 'Welche Pause ist das?', fig: restFig(L[i][0]), o: L.map(x => x[1]), a: i, w: 'Das ist die ' + L[i][1] + '.' }; }), X.do('Sei 4 Schläge lang ganz still und zähl im Kopf mit – so lang dauert eine ganze Pause.', { timer: true })],
    [X.pick('Welche Pause hängt?', ['die ganze Pause', 'die halbe Pause'], 0, 'Die Ganze ist schwer – sie hängt.', { mix: false }), X.do('Zeig mit der Hand: Faust nach unten hängen lassen = ganze Pause, Faust oben auf den Kopf legen = halbe Pause.')],
    [rTap('Klatsch und sei in den Pausen still: ta – (Pause) – ta – (Pause).', 'q rq q rq | q rq q rq', 80), X.do('Bei jeder Pause öffnest du die Hände weit, statt zu klatschen. So spürst du die Stille.')],
    [rTap('Klatsch den Rhythmus mit Pausen.', 'q q rq q | h rh', 80), X.drill('Hör zu: Welcher Rhythmus?', rHear(['q rq q q', 'q q rq q', 'q q q rq']), 4)]
  ],
  l14: () => [
    [rTap('Klatsch: punktierte Halbe (ta-a-a) und eine Viertel (ta).', 'h. q | h. q', 80), X.pick('Wie viele Schläge dauert eine punktierte Halbe?', ['3', '2', '4'], 0, '2 + 1 = 3.')],
    [rTap('Klatsch hüpfend: taaa-ti – ta – ta.', 'q. e q q | q. e h', 80), X.do('Geh hüpfend durch den Raum: lang – kurz – lang – kurz. So fühlt sich eine punktierte Viertel mit Achtel an.')],
    [X.pick('Halbe + Halbe mit Haltebogen: Wie lange klingt der Ton?', ['4 Schläge', '2 Schläge', '1 Schlag'], 0, '2 + 2 = 4.'), X.do('Sing einen Ton und halte ihn über den Taktstrich: Zähl „1 2 3 4 | 1 2“ und sing erst bei der 3 im zweiten Takt neu.')],
    [X.drill('Haltebogen oder Bindebogen?', () => { const tie = Math.random() < 0.5, n2 = tie ? 'g4' : pick(['e4', 'h4', 'c5']); return { q: 'Haltebogen oder Bindebogen?', fig: staff({ w: 160, notes: [{ n: 'g4', d: 'q', x: 55 }, { n: n2, d: 'q', x: 105 }], extra: '<path d="M57 78 Q80 92 103 78" stroke="#e0457b" stroke-width="2.4" fill="none"/>' }), o: ['Haltebogen (gleiche Töne)', 'Bindebogen (verschiedene Töne)'], a: tie ? 0 : 1, w: tie ? 'Gleiche Töne – Haltebogen.' : 'Verschiedene Töne – Bindebogen.' }; }, 4)]
  ],
  l15: () => (A => A[AR()] || A.allg)({
    drum: [[rTap('Spiel Achtel auf der Hi-Hat und zähl „1 und 2 und …“.', 'e e e e e e e e', 80, { snd: 'hh' }), X.do('Zähl laut „1 und 2 und 3 und 4 und“ und patsch bei jeder Zahl mit rechts, bei jedem „und“ mit links.')],
      [rTap('Wechselschlag auf der Snare: R L R L …', 'e e e e e e e e', 76, { snd: 'sn' }), X.do('Doppelschlag auf den Oberschenkeln: R R L L – erst langsam, dann schneller.')],
      [X.kit('Spiel den Beat Schritt für Schritt: Bass Drum, Hi-Hat, Snare, Hi-Hat.', ['bd', 'hh', 'sn', 'hh']), X.tap('Der Beat läuft – spiel die Bass Drum auf 1 und 3.', 84, [0, 2, 4, 6], { snd: 'bd', bg: { f: (t, b) => { for (let i = 0; i < 16; i++) P('hh', t + i * b / 2, 0.6); [1, 3, 5, 7].forEach(x => P('sn', t + x * b)); } }, noClick: true })]],
    klav: [[rTap('Erst klatschen: ta – ta – ti-ti – ta.', 'q q e e q', 80), X.key('Jetzt auf einem Ton: Tippe das c fünfmal im Rhythmus ta – ta – ti-ti – ta.', [1, 2, 3, 4, 5].map(i => ({ lab: 'c (' + i + '. Ton)', ms: [60] })), 55, 67)],
      [X.do('Linke Hand patscht Halbe auf den linken Oberschenkel, rechte Hand patscht Viertel auf den rechten. Klappt das gleichzeitig?'), rTap('Rechte Hand allein: ta – ta – ti-ti – ta.', 'q q e e q', 80, { snd: 'click' })],
      [X.tap('Spiel 8 gleichmäßige Viertel zum Metronom.', 70, [0, 1, 2, 3, 4, 5, 6, 7], { snd: 'holzblock' }), X.do('Stell ein Metronom auf 60 und spiel eine Tonleiter in Vierteln. Dann 70, dann 80.')]],
    sing: [[rTap('Sprich und klatsch: ta – ti-ti – ta-a.', 'q e e h', 80), X.echo(rSnd('ta ti-ti ta-a', 'q e e h', 80, null, { inst: 'voice', m: 62, noClick: true }), 'Sing den Rhythmus auf einem Ton nach – mit „la“.')],
      [rTap('Sprich und klatsch: Ap-fel Ap-fel Saft.', 'e e e e q rq', 80), X.do('Erfinde selbst: Welche Wörter passen zu ti-ti (zwei Silben) und zu ta (eine Silbe)? Zum Beispiel Ba-nane, Brot, Tee …')],
      [X.do('Bodypercussion-Muster: stampf – patsch – klatsch – klatsch. Viermal hintereinander, ohne anzuhalten!'), X.tap('Klatsch auf 3 und 4 zum Muster (stampfen und patschen spielt die App).', 90, [2, 3, 6, 7], { snd: 'klatschen', bg: { f: (t, b) => { [0, 4].forEach(x => { P('stampfen', t + x * b); P('handtrommel', t + (x + 1) * b); }); } }, noClick: true })]],
    blas: [[rTap('Tippe den Rhythmus und sprich dazu „tu“.', 'q q e e q', 80), X.do('Sprich ohne Instrument: „tu tu tu-tu tu“. Die Zunge tippt hinter die oberen Zähne. Dann mit Instrument auf einem Ton.')],
      [X.do('Spiel einen langen Ton (ganze Note) und zähl im Kopf bis 4. Bleibt der Ton gleichmäßig laut?', { timer: true }), rTap('Tippe ganze und halbe Noten.', 'w | h h', 70)],
      [X.pick('Wann atmest du am besten?', ['in einer Pause oder nach einer langen Note', 'mitten in einer schnellen Stelle', 'nie'], 0, 'Plane deine Atemstellen.'), rTap('Tippe – und atme in den Pausen hörbar ein.', 'q q q rq | h rh', 80)]],
    band: [[X.tap('Tippe den Puls zum Groove – genau auf jeden Schlag.', 92, [0, 1, 2, 3, 4, 5, 6, 7], { snd: 'click', bg: { f: (t, b) => { const st = b / 4; for (let i = 0; i < 32; i++) { if (i % 2 === 0) P('hh', t + i * st, 0.6); if (i % 8 === 4) P('sn', t + i * st); if (i % 16 === 0 || i % 16 === 10) P('bd', t + i * st); } } }, noClick: true }), X.do('Wipp mit dem Kopf zur Musik deines Lieblingssongs. Wippst du auf jeden Schlag oder auf 2 und 4?')],
      [rTap('Tippe den Bass-Rhythmus: taaa-ti ta-a.', 'q. e h | q. e h', 80, { snd: 'bd' }), X.do('Ein Bandmitglied stampft die Bass Drum, ein anderes summt dazu den Bass genau gleichzeitig.')],
      [X.tap('Tippe nur auf den Offbeat – die „und“-Zählzeiten!', 84, [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5], { snd: 'holzblock', bg: { f: (t, b) => { for (let i = 0; i < 8; i++) P('bd', t + i * b, 0.8); } }, noClick: true }), X.pick('Wie heißen die Zählzeiten zwischen den Schlägen?', ['Offbeat („und“)', 'Downbeat', 'Fill'], 0, 'Offbeat = auf „und“.')]],
    allg: [[X.drill('Hör zu: Welches Instrument?', G.which('Welches Orff-Instrument?', [['Klanghölzer', S.hit('', 'claves', 3, 0.4)], ['Triangel', S.hit('', 'triangel', 1, 1.2)], ['Handtrommel', S.hit('', 'handtrommel', 3, 0.4)], ['Schellenkranz', S.hit('', 'schellen', 3, 0.4)]]), 4), X.do('Such zu Hause ein „Orff-Instrument“: zwei Kochlöffel als Klanghölzer, ein Topf als Trommel, ein Schlüsselbund als Schellen.')],
      [rTap('Spiel das Ostinato zweimal auf der Handtrommel.', 'q e e q rq | q e e q rq', 80, { snd: 'handtrommel' }), X.do('Eine Gruppe patscht das Ostinato immer weiter, die andere singt ein Lied darüber.')],
      [X.drill('Hör zu: Welche Gruppe?', G.which('Welche Gruppe spielt?', [['Pauke', S.seq('', 'pauke', [[41, 1], [36, 1]], 90)], ['Streicher', S.seq('', 'violin', [[67, 1], [71, 1]], 90)], ['Blechbläser', S.seq('', 'trumpet', [[60, 1], [64, 1]], 90)]]), 3), X.do('Dirigier ein Lied, das du kennst: Zeig mit der Hand den Puls. Die 1 geht immer nach unten.')]]
  }),
  l16: () => [
    [X.tap('Tippe im Marschtempo – die betonten Schläge kräftig, die leichten sanft.', 100, [0, 1, 2, 3, 4, 5, 6, 7], { snd: 'handtrommel' }), X.do('Marschier auf der Stelle: LINKS – rechts – LINKS – rechts. Bei LINKS stampfst du stärker.')],
    [X.drill('Hör zu: Wie viele Schläge hat ein Takt?', () => { const per = pick([2, 3, 4]); return { q: 'Wie viele Schläge pro Takt?', snd: accSnd('Anhören', per * 3, per, 110), o: ['2', '3', '4'], a: per - 2, w: 'Zähl von einer Betonung bis zur nächsten: ' + per + '.' }; }, 4), X.do('Patsch auf die 1, klatsch auf 2, 3 und 4: patsch – klatsch – klatsch – klatsch.')],
    [X.drill('Wie viele Takte siehst du?', () => { const n = 2 + rnd(3), all = ['q q q q', 'h h', 'w', 'h q q', 'q q h']; const str = Array.from({ length: n }, () => pick(all)).join(' | '); return { q: 'Wie viele Takte?', fig: rStaff(str, { time: [4, 4], end: true, step: 26 }), o: ['2', '3', '4'], a: n - 2, w: 'Zähl die Taktstriche + 1 (der Schlussstrich beendet den letzten Takt).' }; }, 3), X.pick('Wie sieht der Schlussstrich aus?', ['dünner und dicker Strich', 'zwei dünne Striche', 'ein Kreuz'], 0, 'Ein dünner und ein dicker Strich.')],
    [X.drill('Was sagt die Taktangabe?', () => { const n = pick([2, 3, 4]); return { q: 'Wie viele Viertel hat ein Takt?', fig: staff({ w: 150, clef: 'g', time: [n, 4] }), o: ['2', '3', '4'], a: n - 2, w: 'Die obere Zahl: ' + n + ' Schläge.' }; }, 3), X.pick('Was bedeutet die untere Zahl 4?', ['Ein Schlag ist eine Viertel', 'Vier Takte', 'Vier Minuten'], 0, 'Unten = Notenwert.')]
  ],
  l17: L => { const s = L.pages; return [
    [rTap('Tippe den 4/4-Takt und betone die 1.', 'q q q q | q q q q', 100, { snd: 'handtrommel' }), X.do('Zähl laut „EINS zwei drei vier“ und patsch nur auf EINS. Dann klatsch auf alle vier.')],
    [X.tap('Tippe den Walzer: nur auf die 1 jedes Taktes.', 133, [0, 3, 6, 9], { snd: 'bd', bg: { f: (t, b) => { for (let i = 0; i < 12; i++) if (i % 3) P('hh', t + i * b, 0.6); } }, noClick: true }), X.do('Walzerschritt: Dreh dich langsam und mach bei jeder 1 einen größeren Schritt: EINS – zwei – drei.')],
    [X.drill('Hör zu: Dreier oder Vierer?', G.which('Welcher Takt?', [['3/4-Takt (Walzer)', s[1].snd[0]], ['4/4-Takt (Marsch)', s[0].snd[0]]]), 3), X.drill('Wie viele Schläge pro Takt?', () => { const per = pick([3, 4]); return { q: 'Dreier oder Vierer?', snd: accSnd('Anhören', per * 3, per, 110), o: ['Dreier (3/4)', 'Vierer (4/4)'], a: per === 3 ? 0 : 1, w: 'Zähl von Betonung zu Betonung.' }; }, 3)],
    [X.do('Dirigier mit: Spiel „Mitdirigieren 4/4“ ab und zeig mit der Hand: unten – links – rechts – oben.'), X.do('Jetzt im 3/4-Takt: unten – rechts – oben. Dirigier einen Walzer!')]
  ]; },
  l31: L => [
    [X.drill('Ordne: Was ist lauter?', () => { const D = ['pp', 'p', 'mp', 'mf', 'f', 'ff'], i = rnd(6); let j = rnd(6); while (j === i) j = rnd(6); return { q: 'Was ist lauter?', o: [D[i], D[j]], a: i > j ? 0 : 1, w: 'pp – p – mp – mf – f – ff.' }; }, 5), X.do('Sprich deinen Namen in allen sechs Stufen: pp – p – mp – mf – f – ff.')],
    [X.drill('Hör zu: lauter oder leiser werden?', G.cresc(MEL() === 'egit' ? 'guitar' : MEL(), AR() === 'drum'), 4), X.do('Klatsch 8-mal: Fang ganz leise an und werde lauter (crescendo). Dann umgekehrt (diminuendo).')],
    [X.drill('Hör zu: allmählich oder plötzlich?', G.which('Allmählich oder plötzlich?', [['plötzlich (sf)', L.pages[2].snd[0]], ['plötzlich leise (subito p)', L.pages[2].snd[1]], ['allmählich (cresc.)', L.pages[1].snd[0]]]), 4), X.do('Klatsch leise im Puls – bei jeder 5. Klatsche einmal ganz kräftig: das ist ein sforzato!')],
    [X.pick('Was macht Dynamik in der Musik?', ['Sie macht Musik lebendig und spannend', 'Sie macht die Musik schneller', 'Sie ändert die Tonart'], 0, 'Leise und laut gestalten die Musik.'), X.do('Sing ein Lied, das du kennst, einmal ganz gleich laut und einmal mit Dynamik (leise anfangen, Refrain laut). Welche Fassung gefällt dir besser?')]
  ],
  l41: L => [
    [X.pick('Warum sitzen die Streicher vorne?', ['Sie sind die meisten und klingen leiser', 'Sie kommen immer zu spät', 'Sie sind am größten'], 0, 'Die lauten Blechbläser sitzen hinten.'), X.do('Stellt in der Klasse ein Orchester auf: Wer ist Streicher, Holz, Blech, Schlagwerk? Setzt euch wie im Sitzplan.')],
    [X.drill('Hör zu: Welche Gruppe spielt?', G.which('Welche Gruppe spielt?', [['Streicher', L.pages[1].snd[0]], ['Holzbläser', L.pages[1].snd[1]], ['Blechbläser', L.pages[1].snd[2]], ['Schlagwerk', L.pages[1].snd[3]]])), X.drill('Zu welcher Gruppe gehört …?', () => { const L2 = [['Bratsche', 0], ['Kontrabass', 0], ['Oboe', 1], ['Fagott', 1], ['Posaune', 2], ['Horn', 2], ['Pauke', 3], ['Triangel', 3]], i = rnd(L2.length), GR = ['Streicher', 'Holzbläser', 'Blechbläser', 'Schlagwerk']; return { q: 'Zu welcher Gruppe gehört: ' + L2[i][0] + '?', o: GR, a: L2[i][1], w: L2[i][0] + ' gehört zu: ' + GR[L2[i][1]] + '.' }; }, 4)],
    [X.do('Sei Dirigent: Nimm einen Bleistift als Taktstock und dirigier „Ganzes Orchester“ im 4/4-Takt.'), X.pick('Was hat jede Musikerin im Orchester vor sich liegen?', ['ihre Einzelstimme', 'die ganze Partitur', 'gar nichts'], 0, 'Nur der Dirigent hat die Partitur.')],
    [X.pick('Wo sitzt du, wenn du oben im Konzertsaal sitzt?', ['im Rang', 'im Parkett', 'auf der Bühne'], 0, 'Rang = oben.'), X.do('Spielt „Konzert“: Eine Gruppe spielt oder singt ein kurzes Stück, die anderen sind Publikum – Applaus erst ganz am Ende!')]
  ]
});

/* ================= 6. Klasse (LehrplanPLUS Realschule Musik 6) ================= */
const CH = ['c', 'cis', 'd', 'dis', 'e', 'f', 'fis', 'g', 'gis', 'a', 'b', 'h'], CHB = ['c', 'des', 'd', 'es', 'e', 'f', 'ges', 'g', 'as', 'a', 'b', 'h'];
const cn = m => CH[((m % 12) + 12) % 12], cnb = m => CHB[((m % 12) + 12) % 12];
const ins = () => { const m = MEL(); return m === 'egit' ? 'guitar' : m === 'xylo' ? 'piano' : m; };
const oct = () => (AR() === 'band' || AR() === 'sing') ? 0 : 0;
/* Tonleiter als Notenbild: ns = [['c4'], ['f4','#'] …], half = Indizes der Halbton-Schritte (zwischen i und i+1) */
function scaleFig(ns, half, o = {}) {
  const W = o.w || 360, x0 = 70, dx = (W - x0 - 14) / ns.length, notes = ns.map(([n, acc], i) => ({ n, acc, d: 'w', x: x0 + dx * i, lab: o.labs ? o.labs[i] : String(i + 1) }));
  let ex = ''; (half || []).forEach(i => { const xa = x0 + dx * i, xb = x0 + dx * (i + 1), ya = 30 + 40 - stepOf(ns[i][0], o.clef || 'g') * 5 - 12, yb = 30 + 40 - stepOf(ns[i + 1][0], o.clef || 'g') * 5 - 12;
    ex += `<path d="M${xa} ${ya} L${(xa + xb) / 2} ${Math.min(ya, yb) - 8} L${xb} ${yb}" stroke="#e0457b" stroke-width="2.4" fill="none"/>`; });
  return staff({ w: W, h: 110, clef: o.clef || 'g', notes, extra: ex, aria: o.aria || 'Tonleiter' });
}
const scaleSnd = (l, ms, inst, bpm) => S.seq(l, inst || 'piano', ms.map(m => [m, 1]).concat([[ms[ms.length - 1], 1.5]]).slice(0, ms.length), bpm || 110);
const MAJ = [0, 2, 4, 5, 7, 9, 11, 12], MIN = [0, 2, 3, 5, 7, 8, 10, 12];
const SCALES = {
  C: { r: 60, ns: [['c4'], ['d4'], ['e4'], ['f4'], ['g4'], ['a4'], ['h4'], ['c5']] },
  G: { r: 67, ns: [['g4'], ['a4'], ['h4'], ['c5'], ['d5'], ['e5'], ['f5', '#'], ['g5']], ks: [[8, '#']] },
  F: { r: 65, ns: [['f4'], ['g4'], ['a4'], ['h4', 'b'], ['c5'], ['d5'], ['e5'], ['f5']], ks: [[4, 'b']] },
  D: { r: 62, ns: [['d4'], ['e4'], ['f4', '#'], ['g4'], ['a4'], ['h4'], ['c5', '#'], ['d5']], ks: [[8, '#'], [5, '#']] },
  B: { r: 58, ns: [['h3', 'b'], ['c4'], ['d4'], ['e4', 'b'], ['f4'], ['g4'], ['a4'], ['h4', 'b']], ks: [[4, 'b'], [7, 'b']] },
  a: { r: 57, ns: [['a3'], ['h3'], ['c4'], ['d4'], ['e4'], ['f4'], ['g4'], ['a4']] },
  e: { r: 64, ns: [['e4'], ['f4', '#'], ['g4'], ['a4'], ['h4'], ['c5'], ['d5'], ['e5']] },
  d: { r: 62, ns: [['d4'], ['e4'], ['f4'], ['g4'], ['a4'], ['h4', 'b'], ['c5'], ['d5']] }
};
const majSnd = (l, r, inst) => S.seq(l, inst || 'piano', MAJ.map((x, i) => [r + x, i === 7 ? 1.5 : 1]), 120);
const minSnd = (l, r, inst) => S.seq(l, inst || 'piano', MIN.map((x, i) => [r + x, i === 7 ? 1.5 : 1]), 120);
const triad = (l, r, minor, inst) => ({ l, f: t => { const ms = [r, r + (minor ? 3 : 4), r + 7]; ms.forEach((m, i) => I(inst || 'piano', m, t + i * 0.45, 0.5)); ms.forEach(m => I(inst || 'piano', m, t + 1.5, 1.6, 0.8)); return 3.4; } });
const ivSnd = (l, a, b, inst) => ({ l, f: t => { I(inst || 'piano', a, t, 0.8); I(inst || 'piano', b, t + 0.9, 0.8); I(inst || 'piano', a, t + 2, 1.4, 0.7); I(inst || 'piano', b, t + 2, 1.4, 0.7); return 3.8; } });
const IVN = ['Prime', 'Sekunde', 'Terz', 'Quarte', 'Quinte', 'Sexte', 'Septime', 'Oktave'], IVS = [0, 2, 4, 5, 7, 9, 11, 12];
const GG = {
  ganzHalb: inst => () => { const half = Math.random() < 0.5, a = 60 + rnd(8); return { q: 'Ganzton oder Halbton?', snd: ivSnd('Anhören', a, a + (half ? 1 : 2), inst), o: ['Halbton', 'Ganzton'], a: half ? 0 : 1, w: half ? 'Ganz eng beieinander – ein Halbton.' : 'Etwas weiter – ein Ganzton (2 Halbtöne).' }; },
  durMoll: inst => () => { const mi = Math.random() < 0.5, r = 55 + rnd(8); return { q: 'Dur oder Moll?', snd: triad('Anhören', r, mi, inst), o: ['Dur (hell, fröhlich)', 'Moll (dunkel, traurig)'], a: mi ? 1 : 0, w: mi ? 'Das klang eher dunkel – Moll.' : 'Das klang hell – Dur.' }; },
  scaleDM: inst => () => { const mi = Math.random() < 0.5, r = 57 + rnd(6); return { q: 'Dur-Tonleiter oder Moll-Tonleiter?', snd: (mi ? minSnd : majSnd)('Anhören', r, inst), o: ['Dur', 'Moll'], a: mi ? 1 : 0, w: mi ? 'Die kleine Terz (Stufe 3) klingt dunkel – Moll.' : 'Hell und strahlend – Dur.' }; },
  ivHear: (list, inst) => () => { const i = rnd(list.length), k = list[i], a = 57 + rnd(7); return { q: 'Welches Intervall hörst du?', snd: ivSnd('Anhören', a, a + IVS[k], inst), o: list.map(x => IVN[x]), a: i, w: 'Das war eine ' + IVN[k] + '.' }; },
  ivRead: () => () => { const k = rnd(8), b = rnd(4), n1 = NN[b] + '4', st = b + k, n2 = NN[st % 7] + (4 + Math.floor(st / 7)); return { q: 'Welches Intervall ist das? (Zähl Linien und Zwischenräume)', fig: staff({ w: 200, clef: 'g', notes: [{ n: n1, d: 'w', x: 100 }, { n: n2, d: 'w', x: 150 }] }), o: IVN, a: k, w: 'Von ' + n1[0] + ' bis ' + n2[0] + ' sind es ' + (k + 1) + ' Stufen: ' + IVN[k] + '.', after: S.seq('', 'piano', [[midiOf(n1), 1], [midiOf(n2), 1]], 90) }; },
  accName: () => () => { const L = [['f4', '#', 'fis'], ['c5', '#', 'cis'], ['g4', '#', 'gis'], ['d4', '#', 'dis'], ['h4', 'b', 'b'], ['e4', 'b', 'es'], ['a4', 'b', 'as'], ['d5', 'b', 'des']], i = rnd(L.length), [n, a, nm] = L[i];
    const wr = shuffle(L.filter(x => x[2] !== nm).map(x => x[2])).slice(0, 3); return { q: 'Wie heißt dieser Ton?', fig: staff({ w: 190, clef: 'g', notes: [{ n, acc: a, d: 'w', x: 120 }] }), o: [nm, ...wr], a: 0, mix: true, w: a === '#' ? 'Kreuz = + „is“: ' + nm + '.' : 'Be = + „es“ (Ausnahmen: b, es, as): ' + nm + '.' }; },
  tempo: () => () => { const L = [['Largo (sehr langsam)', 50], ['Andante (gehend)', 80], ['Allegro (schnell)', 132], ['Presto (sehr schnell)', 180]], i = rnd(4);
    return { q: 'Welches Tempo hörst du?', snd: S.seq('Anhören', 'piano', [[60, 1], [64, 1], [67, 1], [72, 1], [67, 1], [64, 1], [60, 2]], L[i][1]), o: L.map(x => x[0]), a: i, w: 'Das war ' + L[i][0] + ' – etwa ' + L[i][1] + ' Schläge pro Minute.' }; }
};

/* ---------- Ganztöne und Halbtöne ---------- */
LESSONS.l21 = () => ({ t: TITLES().l21,
  pages: [
    { h: 'Der Halbton', x: p('Auf der Klaviatur liegen weiße und schwarze Tasten. Der Abstand von einer Taste zur <b>allernächsten</b> – egal ob weiß oder schwarz – heißt <b>Halbton</b>. Das ist der kleinste Schritt in unserer Musik.',
      'Von c zur schwarzen Taste rechts daneben ist ein Halbton. Von dieser schwarzen Taste zum d ist wieder ein Halbton.'),
      fig: keyboard({ from: 60, to: 67, mark: { 60: '#6a3fa0', 61: '#e0457b' }, labels: true }), snd: [ivSnd('Halbton c – cis', 60, 61, ins())] },
    { h: 'Der Ganzton', x: p('Zwei Halbtöne zusammen ergeben einen <b>Ganzton</b>. Von c nach d ist ein Ganzton – dazwischen liegt eine schwarze Taste.',
      'Merk dir: Liegt zwischen zwei weißen Tasten eine schwarze, ist es ein Ganzton.'),
      fig: keyboard({ from: 60, to: 67, mark: { 60: '#6a3fa0', 62: '#e0457b' }, labels: true }), snd: [ivSnd('Ganzton c – d', 60, 62, ins()), ivSnd('Zum Vergleich: Halbton c – cis', 60, 61, ins())] },
    { h: 'Halbtöne zwischen weißen Tasten', x: p('Schau genau hin: Zwischen <b>e und f</b> und zwischen <b>h und c</b> gibt es keine schwarze Taste. Dort liegen zwei weiße Tasten direkt nebeneinander – das sind <b>natürliche Halbtöne</b>.') + box('Merke: Halbton = nächste Taste. Ganzton = zwei Halbtöne. Zwischen e–f und h–c liegen Halbtöne, alle anderen weißen Nachbarn sind Ganztöne.'),
      fig: keyboard({ from: 60, to: 72, mark: { 64: '#e0457b', 65: '#e0457b', 71: '#e0457b', 72: '#e0457b' }, labels: true }), snd: [ivSnd('Halbton e – f', 64, 65, ins()), ivSnd('Halbton h – c', 71, 72, ins())] }
  ],
  quiz: [
    { q: 'Was ist ein Halbton?', o: ['der Abstand zur allernächsten Taste', 'ein halb so lauter Ton', 'eine halbe Note'], a: 0, w: 'Der kleinste Schritt auf der Klaviatur.' },
    { q: 'Wie viele Halbtöne hat ein Ganzton?', o: ['2', '1', '4'], a: 0, w: 'Ganzton = 2 Halbtöne.' },
    { q: 'Zwischen welchen weißen Tasten liegt ein Halbton?', o: ['e–f und h–c', 'c–d und f–g', 'g–a und a–h'], a: 0, w: 'Dort fehlt die schwarze Taste.' },
    { q: 'Ist c – d ein Ganzton oder ein Halbton?', o: ['Ganzton', 'Halbton'], a: 0, w: 'Dazwischen liegt eine schwarze Taste.' },
    { q: 'Ist h – c ein Ganzton oder ein Halbton?', o: ['Halbton', 'Ganzton'], a: 0, w: 'Keine schwarze Taste dazwischen.' },
    { q: 'Welche Tasten sind markiert – Ganz- oder Halbton?', fig: keyboard({ from: 60, to: 67, mark: { 65: '#e0457b', 67: '#e0457b' } }), o: ['Ganzton (f – g)', 'Halbton (f – g)'], a: 0, w: 'Zwischen f und g liegt eine schwarze Taste.' },
    { q: 'Hör zu: Ganzton oder Halbton?', snd: ivSnd('Anhören', 64, 65), o: ['Halbton', 'Ganzton'], a: 0, w: 'e – f ist ein Halbton.' }
  ] });

/* ---------- Die Vorzeichen ---------- */
LESSONS.l22 = () => ({ t: TITLES().l22,
  pages: [
    { h: 'Das Kreuz ♯', x: p('Das <b>Kreuz ♯</b> vor einer Note <b>erhöht</b> den Ton um einen Halbton. An den Namen hängt man die Silbe <b>„-is“</b>: aus c wird <b>cis</b>, aus f wird <b>fis</b>, aus g wird <b>gis</b>.',
      'Auf der Klaviatur ist das meistens die schwarze Taste rechts daneben.'),
      fig: staff({ w: 300, clef: 'g', notes: [{ n: 'f4', d: 'w', x: 110, lab: 'f' }, { n: 'f4', acc: '#', d: 'w', x: 180, lab: 'fis' }, { n: 'c5', acc: '#', d: 'w', x: 250, lab: 'cis' }], h: 110 }) + keyboard({ from: 60, to: 74, mark: { 66: '#e0457b', 73: '#e0457b' }, labels: true }),
      snd: [S.seq('f – fis', 'piano', [[65, 1], [66, 1.5]], 80), S.seq('c – cis', 'piano', [[72, 1], [73, 1.5]], 80)] },
    { h: 'Das Be ♭', x: p('Das <b>Be ♭</b> <b>erniedrigt</b> den Ton um einen Halbton. An den Namen hängt man <b>„-es“</b>: aus d wird <b>des</b>, aus g wird <b>ges</b>.',
      'Drei Ausnahmen: aus e wird <b>es</b>, aus a wird <b>as</b> – und aus h wird einfach <b>b</b>.'),
      fig: staff({ w: 300, clef: 'g', notes: [{ n: 'h4', acc: 'b', d: 'w', x: 110, lab: 'b' }, { n: 'e4', acc: 'b', d: 'w', x: 180, lab: 'es' }, { n: 'a4', acc: 'b', d: 'w', x: 250, lab: 'as' }], h: 110 }),
      snd: [S.seq('h – b', 'piano', [[71, 1], [70, 1.5]], 80), S.seq('e – es', 'piano', [[64, 1], [63, 1.5]], 80)] },
    { h: 'Das Auflösungszeichen ♮', x: p('Ein Vorzeichen vor einer Note gilt <b>bis zum Ende des Taktes</b>. Mit dem <b>Auflösungszeichen ♮</b> hebt man es vorher auf – dann gilt wieder der normale Ton.',
      'Stehen die Vorzeichen gleich am Anfang hinter dem Notenschlüssel, gelten sie für das <b>ganze Stück</b>. Man nennt das die <b>Tonart-Vorzeichnung</b>.') + box('Merke: ♯ erhöht um einen Halbton (+is). ♭ erniedrigt um einen Halbton (+es; Ausnahmen es, as, b). ♮ löst auf. Vorzeichen in der Note gelten bis zum Taktende, am Anfang für das ganze Stück.'),
      fig: staff({ w: 320, clef: 'g', notes: [{ n: 'f4', acc: '#', d: 'q', x: 100, lab: 'fis' }, { n: 'f4', d: 'q', x: 150, lab: 'fis' }, { n: 'f4', acc: 'n', d: 'q', x: 210, lab: 'f' }, { n: 'g4', d: 'q', x: 260, lab: 'g' }], bar: [295], h: 110 }),
      snd: [S.seq('fis – fis – f – g', 'piano', [[66, 1], [66, 1], [65, 1], [67, 1.5]], 90)] }
  ],
  quiz: [
    { q: 'Was macht ein Kreuz ♯?', o: ['Es erhöht den Ton um einen Halbton', 'Es erniedrigt den Ton', 'Es macht den Ton lauter'], a: 0, w: 'Kreuz = höher.' },
    { q: 'Was macht ein Be ♭?', o: ['Es erniedrigt den Ton um einen Halbton', 'Es erhöht den Ton', 'Es verlängert den Ton'], a: 0, w: 'Be = tiefer.' },
    { q: 'Wie heißt f mit Kreuz?', o: ['fis', 'fes', 'f-Kreuz'], a: 0, w: 'Kreuz = + is.' },
    { q: 'Wie heißt h mit Be?', o: ['b', 'hes', 'his'], a: 0, w: 'Die große Ausnahme: h mit Be heißt b.' },
    { q: 'Wie heißt e mit Be?', o: ['es', 'ees', 'eis'], a: 0, w: 'Ausnahme: es.' },
    { q: 'Wie lange gilt ein Vorzeichen vor einer Note?', o: ['bis zum Ende des Taktes', 'nur für diese eine Note', 'für immer'], a: 0, w: 'Bis zum nächsten Taktstrich.' },
    { q: 'Was bedeutet ♮?', o: ['Auflösungszeichen – wieder der normale Ton', 'doppelt erhöhen', 'Pause'], a: 0, w: 'Es hebt das Vorzeichen auf.' },
    { q: 'Wie heißt dieser Ton?', fig: staff({ w: 190, clef: 'g', notes: [{ n: 'c5', acc: '#', d: 'w', x: 120 }] }), o: ['cis', 'ces', 'c'], a: 0, w: 'c mit Kreuz = cis.' }
  ] });

/* ---------- Die Dur-Tonleiter ---------- */
function stairFig(steps, half) {
  const W = 330, H = 150, sx = 36; let g = `<svg class="th-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Treppe der Tonleiter">`, y = H - 18;
  for (let i = 0; i < 8; i++) { const x = 12 + i * sx; g += `<rect x="${x}" y="${y}" width="${sx - 3}" height="${H - 18 - y + 12}" rx="4" fill="${half.includes(i - 1) || half.includes(i) ? '#e0457b' : '#6a3fa0'}" opacity="${half.includes(i - 1) ? 1 : 0.75}"/><text class="th-lab2" x="${x + sx / 2 - 2}" y="${y + 16}" text-anchor="middle" style="fill:#fff">${i + 1}</text>`;
    if (i < 7) { const h = half.includes(i); g += `<text class="th-lab" x="${x + sx}" y="${y - 6}" style="font-size:10px">${h ? '½' : '1'}</text>`; y -= h ? 7 : 14; } }
  return g + '</svg>';
}
LESSONS.l23 = () => { const inst = ins();
  return { t: TITLES().l23,
  pages: [
    { h: 'Eine Treppe aus acht Tönen', x: p('Eine <b>Tonleiter</b> ist eine Reihe von Tönen, die Stufe für Stufe nach oben geht – wie eine Treppe. Die <b>Dur-Tonleiter</b> hat acht Stufen. Der letzte Ton hat denselben Namen wie der erste, nur eine Oktave höher.',
      'Sing mal „do – re – mi – fa – so – la – ti – do“. Das ist eine Dur-Tonleiter!'),
      fig: stairFig(MAJ, [2, 6]), snd: [majSnd('C-Dur-Tonleiter', 60, inst), S.seq('do re mi fa so la ti do', 'voice', MAJ.map((x, i) => [60 + x, i === 7 ? 1.5 : 1]), 110)] },
    { h: 'Der Bauplan von Dur', x: p('Die Stufen sind nicht alle gleich groß. Zwischen der <b>3. und 4.</b> und zwischen der <b>7. und 8.</b> Stufe liegt ein <b>Halbton</b>. Alle anderen Schritte sind <b>Ganztöne</b>.',
      'Bauplan: Ganz – Ganz – <b>Halb</b> – Ganz – Ganz – Ganz – <b>Halb</b>. Bei <b>C-Dur</b> passt das genau auf die weißen Tasten von c bis c.'),
      fig: scaleFig(SCALES.C.ns, [2, 6]), snd: [majSnd('C-Dur', 60, 'piano')] },
    { h: 'G-Dur und F-Dur', x: p('Fängt man auf einem anderen Ton an, braucht man Vorzeichen, damit der Bauplan wieder stimmt.',
      '<b>G-Dur</b> braucht ein <b>fis</b> (1 Kreuz). <b>F-Dur</b> braucht ein <b>b</b> (1 Be).'),
      fig: scaleFig(SCALES.G.ns, [2, 6], { w: 340 }) + scaleFig(SCALES.F.ns, [2, 6], { w: 340 }), snd: [majSnd('G-Dur', 67, inst === 'voice' ? 'piano' : inst), majSnd('F-Dur', 65, 'piano')] },
    { h: 'D-Dur und B-Dur', x: p('<b>D-Dur</b> hat zwei Kreuze: <b>fis</b> und <b>cis</b>. <b>B-Dur</b> hat zwei Be: <b>b</b> und <b>es</b>.',
      V({ blas: 'B-Dur kennst du aus der Bläserklasse: Viele Stücke klingen in B-Dur, weil es für Trompete, Klarinette und Tenorhorn gut liegt.', def: 'B-Dur hört man oft bei Blasorchestern, D-Dur bei Streichern und Gitarren.' })) + box('Merke: Dur = Ganz – Ganz – Halb – Ganz – Ganz – Ganz – Halb (Halbtöne zwischen 3–4 und 7–8). C-Dur: keine Vorzeichen. G-Dur: fis. F-Dur: b. D-Dur: fis, cis. B-Dur: b, es.'),
      fig: scaleFig(SCALES.D.ns, [2, 6], { w: 340 }) + scaleFig(SCALES.B.ns, [2, 6], { w: 340 }), snd: [majSnd('D-Dur', 62, 'piano'), majSnd('B-Dur', 58, V({ blas: 'trumpet', def: 'piano' }))] }
  ],
  quiz: [
    { q: 'Wie viele Töne hat eine Dur-Tonleiter (mit dem Schlusston)?', o: ['8', '5', '12'], a: 0, w: 'Acht Stufen – der achte heißt wie der erste.' },
    { q: 'Wo liegen bei Dur die Halbtöne?', o: ['zwischen 3–4 und 7–8', 'zwischen 1–2 und 5–6', 'zwischen 2–3 und 5–6'], a: 0, w: 'Ganz – Ganz – Halb – Ganz – Ganz – Ganz – Halb.' },
    { q: 'Welche Dur-Tonleiter hat keine Vorzeichen?', o: ['C-Dur', 'G-Dur', 'F-Dur'], a: 0, w: 'C-Dur = nur weiße Tasten.' },
    { q: 'Welches Vorzeichen hat G-Dur?', o: ['fis', 'b', 'cis und fis'], a: 0, w: 'G-Dur: ein Kreuz (fis).' },
    { q: 'Welches Vorzeichen hat F-Dur?', o: ['b', 'fis', 'es'], a: 0, w: 'F-Dur: ein Be (b).' },
    { q: 'Welche Vorzeichen hat D-Dur?', o: ['fis und cis', 'b und es', 'keine'], a: 0, w: 'Zwei Kreuze.' },
    { q: 'Welche Vorzeichen hat B-Dur?', o: ['b und es', 'fis und cis', 'nur b'], a: 0, w: 'Zwei Be.' },
    { q: 'Hör zu: Dur oder Moll?', snd: majSnd('Anhören', 62), o: ['Dur', 'Moll'], a: 0, w: 'Hell – eine Dur-Tonleiter.' }
  ] }; };

/* ---------- Die Moll-Tonleiter ---------- */
LESSONS.l24 = () => { const inst = ins();
  return { t: TITLES().l24,
  pages: [
    { h: 'Dur klingt hell, Moll klingt dunkel', x: p('Es gibt noch eine zweite wichtige Tonleiter: <b>Moll</b>. Viele Menschen finden, dass Moll <b>dunkler, ernster oder trauriger</b> klingt als Dur. Das liegt vor allem an der <b>3. Stufe</b>: Sie ist in Moll einen Halbton tiefer.'),
      fig: '', snd: [majSnd('C-Dur', 60, inst), minSnd('c-Moll', 60, inst), triad('C-Dur-Dreiklang', 60, false), triad('c-Moll-Dreiklang', 60, true)] },
    { h: 'Der Bauplan von Moll', x: p('Die <b>natürliche Moll-Tonleiter</b> hat ihre Halbtöne zwischen der <b>2. und 3.</b> und zwischen der <b>5. und 6.</b> Stufe.',
      'Am einfachsten ist <b>a-Moll</b>: Es hat keine Vorzeichen und läuft auf den weißen Tasten von a bis a.'),
      fig: scaleFig(SCALES.a.ns, [1, 4]), snd: [minSnd('a-Moll', 57, 'piano')] },
    { h: 'Paralleltonarten', x: p('a-Moll und C-Dur haben <b>dieselben Töne</b> – sie fangen nur woanders an. Man nennt sie <b>Paralleltonarten</b>. Die Moll-Parallele beginnt immer <b>drei Halbtöne tiefer</b> (auf der 6. Stufe von Dur).',
      'C-Dur ↔ a-Moll · G-Dur ↔ e-Moll · F-Dur ↔ d-Moll · D-Dur ↔ h-Moll · B-Dur ↔ g-Moll.') + box('Merke: Moll klingt dunkler (3. Stufe tiefer). Natürliches Moll: Halbtöne zwischen 2–3 und 5–6. a-Moll hat keine Vorzeichen. Paralleltonarten haben dieselben Vorzeichen: C/a, G/e, F/d, D/h, B/g.'),
      fig: scaleFig(SCALES.e.ns, [1, 4], { w: 340 }) + scaleFig(SCALES.d.ns, [1, 4], { w: 340 }), snd: [minSnd('e-Moll (wie G-Dur: fis)', 64, 'piano'), minSnd('d-Moll (wie F-Dur: b)', 62, 'piano')] }
  ],
  quiz: [
    { q: 'Wie klingt Moll meistens im Vergleich zu Dur?', o: ['dunkler, ernster', 'heller, fröhlicher', 'genau gleich'], a: 0, w: 'Die tiefere 3. Stufe macht den Unterschied.' },
    { q: 'Wo liegen bei natürlichem Moll die Halbtöne?', o: ['zwischen 2–3 und 5–6', 'zwischen 3–4 und 7–8', 'gar keine'], a: 0, w: 'Bauplan von Moll.' },
    { q: 'Welche Moll-Tonleiter hat keine Vorzeichen?', o: ['a-Moll', 'c-Moll', 'e-Moll'], a: 0, w: 'a-Moll = weiße Tasten von a bis a.' },
    { q: 'Was ist die Paralleltonart von C-Dur?', o: ['a-Moll', 'c-Moll', 'g-Moll'], a: 0, w: 'Gleiche Töne, anderer Anfang.' },
    { q: 'Was ist die Paralleltonart von G-Dur?', o: ['e-Moll', 'g-Moll', 'd-Moll'], a: 0, w: 'Beide haben ein fis.' },
    { q: 'Was ist die Paralleltonart von F-Dur?', o: ['d-Moll', 'f-Moll', 'a-Moll'], a: 0, w: 'Beide haben ein b.' },
    { q: 'Hör zu: Dur oder Moll?', snd: minSnd('Anhören', 57), o: ['Moll', 'Dur'], a: 0, w: 'Das war a-Moll.' }
  ] }; };

/* ---------- Tempobezeichnungen ---------- */
LESSONS.l32 = () => { const inst = ins(), mel = bpm => S.seq('', inst, [[67, 1], [64, 1], [65, 1], [67, 1], [69, 1], [67, 1], [64, 2]], bpm);
  const nm = (l, bpm) => Object.assign(mel(bpm), { l });
  return { t: TITLES().l32,
  pages: [
    { h: 'Wie schnell soll es sein?', x: p('Am Anfang eines Stücks steht oft ein <b>italienisches Wort</b>, das das <b>Tempo</b> angibt. Italienisch ist die Sprache der Musik, weil viele Zeichen in Italien erfunden wurden.') +
      pS('Largo, Adagio, Andante, Moderato, Allegro, Presto', '<b>Largo</b> – sehr langsam, breit · <b>Adagio</b> – langsam · <b>Andante</b> – gehend · <b>Moderato</b> – mäßig · <b>Allegro</b> – schnell, fröhlich · <b>Presto</b> – sehr schnell'),
      fig: `<div class="th-tempo">${[['Largo', 50], ['Adagio', 66], ['Andante', 84], ['Moderato', 104], ['Allegro', 132], ['Presto', 176]].map(([n, b], i) => `<div style="--w:${20 + i * 14}%"><b>${n}</b><i></i><span><span class="th-q">♩</span> ≈ ${b}</span></div>`).join('')}</div>`,
      snd: [nm('Largo', 50), nm('Andante', 84), nm('Allegro', 132), nm('Presto', 176)] },
    { h: 'Die Metronomangabe', x: p('Ganz genau ist die <b>Metronomangabe</b>: „<span class="th-q">♩</span> = 80“ heißt 80 Viertel pro Minute (<b>BPM</b> = beats per minute). Ein <b>Metronom</b> klickt genau in diesem Tempo.'),
      fig: '<div class="th-dyn"><span><span class="th-q">♩</span> = 60</span><span><span class="th-q">♩</span> = 120</span></div>', snd: [{ l: 'Metronom: 60 Schläge pro Minute', f: t => { for (let i = 0; i < 6; i++) P(i % 4 ? 'click' : 'clickA', t + i); return 6.3; } }, { l: 'Metronom: 120 Schläge pro Minute', f: t => { for (let i = 0; i < 12; i++) P(i % 4 ? 'click' : 'clickA', t + i * 0.5); return 6.3; } }] },
    { h: 'Schneller und langsamer werden', x: p('Auch das Tempo kann sich ändern: <b>accelerando</b> (accel.) = allmählich schneller, <b>ritardando</b> (rit.) = allmählich langsamer. Danach heißt <b>a tempo</b>: zurück zum alten Tempo.') + box('Merke: Largo – Adagio – Andante – Moderato – Allegro – Presto (von langsam nach schnell). Viertel = 80 heißt 80 Schläge pro Minute. accel. = schneller werden, rit. = langsamer werden, a tempo = altes Tempo.'),
      fig: '', snd: [{ l: 'accelerando', f: t => { let x = 0; for (let i = 0; i < 12; i++) { P('holzblock', t + x); x += 0.7 - i * 0.045; } return x + 0.4; } }, { l: 'ritardando', f: t => { let x = 0; for (let i = 0; i < 10; i++) { P('holzblock', t + x); x += 0.3 + i * 0.06; } return x + 0.4; } }] }
  ],
  quiz: [
    { q: 'Was bedeutet „Allegro“?', o: ['schnell, fröhlich', 'sehr langsam', 'leise'], a: 0, w: 'Allegro = schnell.' },
    { q: 'Was bedeutet „Andante“?', o: ['gehend, ruhig', 'sehr schnell', 'laut'], a: 0, w: 'Wie ruhiges Gehen.' },
    { q: 'Welches Tempo ist am langsamsten?', o: ['Largo', 'Moderato', 'Presto'], a: 0, w: 'Largo = sehr langsam.' },
    { q: 'Welches Tempo ist am schnellsten?', o: ['Presto', 'Allegro', 'Adagio'], a: 0, w: 'Presto = sehr schnell.' },
    { q: 'Was bedeutet die Metronomangabe „Viertel = 120“?', o: ['120 Viertel pro Minute', '120 Takte im Stück', '120 Sekunden lang'], a: 0, w: 'Metronomangabe in BPM.' },
    { q: 'Was bedeutet „ritardando“?', o: ['allmählich langsamer werden', 'allmählich schneller werden', 'plötzlich leise'], a: 0, w: 'rit. = langsamer.' },
    { q: 'Was bedeutet „a tempo“?', o: ['zurück zum alten Tempo', 'so schnell wie möglich', 'Pause'], a: 0, w: 'Wieder im Anfangstempo.' }
  ] }; };

/* ---------- Stimmlagen und Stimmwechsel ---------- */
function throatFig() {
  return `<div class="th-anim"><svg viewBox="0 0 360 175" role="img" aria-label="Kehlkopf mit Stimmlippen"><path d="M40 10 C20 60 20 120 50 165 L110 165 C100 120 100 70 110 10z" fill="#f3c7a6"/><rect x="52" y="70" width="44" height="40" rx="10" fill="#e0a37a"/><text class="th-lab2" x="104" y="86">← Kehlkopf</text><text class="th-lab2" x="118" y="103" style="font-size:11px">(„Adamsapfel“)</text>
    <g transform="translate(245,22)"><ellipse cx="40" cy="45" rx="38" ry="42" fill="#f6dccb" stroke="#e0a37a" stroke-width="3"/><path class="th-vf" d="M40 8 Q26 45 40 82" stroke="#e0457b" stroke-width="6" fill="none" stroke-linecap="round"/><path class="th-vf th-vf2" d="M40 8 Q54 45 40 82" stroke="#e0457b" stroke-width="6" fill="none" stroke-linecap="round"/></g><text class="th-lab2" x="285" y="128" text-anchor="middle" style="font-size:12px">Stimmlippen</text><text class="th-lab2" x="285" y="144" text-anchor="middle" style="font-size:11px">(von oben)</text></svg></div>`;
}
LESSONS.l42 = () => ({ t: TITLES().l42,
  pages: [
    { h: 'Wie die Stimme klingt', x: p('Im <b>Kehlkopf</b> sitzen zwei kleine Muskelbänder: die <b>Stimmlippen</b>. Wenn Luft aus der Lunge kommt, schwingen sie ganz schnell – so entsteht der Ton. Mund, Rachen und Nase machen ihn lauter und geben ihm die Klangfarbe.',
      'Spannst du die Stimmlippen stärker, schwingen sie schneller – der Ton wird höher.'),
      fig: throatFig(), snd: [S.seq('Tief – hoch – tief', 'voice', [[55, 1], [62, 1], [67, 1.5], [60, 2]], 80)] },
    { h: 'Sopran, Alt, Tenor, Bass', x: p('Jeder Mensch hat eine eigene Stimmlage. Im Chor gibt es vier Hauptstimmen:',
      '<b>Sopran</b> – hohe Frauen- und Kinderstimme · <b>Alt</b> – tiefe Frauenstimme · <b>Tenor</b> – hohe Männerstimme · <b>Bass</b> – tiefe Männerstimme. Kinder singen meistens Sopran oder Alt.'),
      fig: `<div class="th-vr">${[['Sopran', 72, 30, '#e0457b'], ['Alt', 60, 30, '#c98a00'], ['Tenor', 50, 30, '#2f6fb5'], ['Bass', 38, 30, '#178a4a']].map(([n, lo, w, c]) => `<div><b>${n}</b><i style="margin-left:${(lo - 36) * 1.4}%;width:${w * 1.4}%;background:${c}"></i></div>`).join('')}<small>tief ← → hoch</small></div>`,
      snd: [S.seq('Sopran', 'voice', [[72, 1], [76, 1], [79, 1.5]], 90), S.seq('Alt', 'voice', [[60, 1], [64, 1], [67, 1.5]], 90), S.seq('Tenor', 'voice', [[52, 1], [55, 1], [59, 1.5]], 90), S.seq('Bass', 'voice', [[40, 1], [43, 1], [47, 1.5]], 90)] },
    { h: 'Der Stimmwechsel', x: p('In der Pubertät (etwa mit 11 bis 15 Jahren) wächst der Kehlkopf. Die Stimmlippen werden länger und dicker. Das nennt man <b>Stimmwechsel</b> oder <b>Mutation</b> – bei Jungen sagt man oft <b>Stimmbruch</b>.',
      'Bei Jungen sinkt die Stimme dabei um etwa <b>eine Oktave</b>, bei Mädchen nur um wenige Töne. In dieser Zeit kann die Stimme kippen oder heiser klingen – das ist ganz normal!',
      'Tipps: weitersingen, aber nicht schreien und nicht zu hoch oder zu laut singen. Viel trinken und die Stimme nicht überanstrengen.') + box('Merke: Ton entsteht an den Stimmlippen im Kehlkopf. Sopran, Alt (Frauen/Kinder), Tenor, Bass (Männer). Stimmwechsel (Mutation): Kehlkopf wächst, Jungenstimme sinkt um etwa eine Oktave. Stimme schonen, aber weitersingen.'),
      fig: '', snd: [S.seq('Kinderstimme', 'voice', [[67, 1], [72, 1.5]], 90), S.seq('nach dem Stimmwechsel (eine Oktave tiefer)', 'voice', [[55, 1], [60, 1.5]], 90)] }
  ],
  quiz: [
    { q: 'Wo entsteht der Ton beim Singen?', o: ['an den Stimmlippen im Kehlkopf', 'in der Lunge', 'in den Ohren'], a: 0, w: 'Die Stimmlippen schwingen.' },
    { q: 'Welche Stimme ist die höchste?', o: ['Sopran', 'Alt', 'Bass'], a: 0, w: 'Sopran = hohe Frauen- und Kinderstimme.' },
    { q: 'Welche Stimme ist die tiefste?', o: ['Bass', 'Tenor', 'Alt'], a: 0, w: 'Bass = tiefe Männerstimme.' },
    { q: 'Was ist der Tenor?', o: ['die hohe Männerstimme', 'die tiefe Frauenstimme', 'ein Instrument'], a: 0, w: 'Tenor = hohe Männerstimme.' },
    { q: 'Was passiert beim Stimmwechsel?', o: ['Der Kehlkopf wächst, die Stimme wird tiefer', 'Die Stimme wird höher', 'Man verliert die Stimme für immer'], a: 0, w: 'Mutation in der Pubertät.' },
    { q: 'Um wie viel sinkt die Stimme bei Jungen ungefähr?', o: ['um etwa eine Oktave', 'um einen Halbton', 'gar nicht'], a: 0, w: 'Etwa eine Oktave.' },
    { q: 'Was ist im Stimmwechsel gut für die Stimme?', o: ['weitersingen, aber nicht schreien', 'ganz hoch und laut singen', 'nie mehr singen'], a: 0, w: 'Schonen, aber weitersingen.' }
  ] });

/* ---------- Intervalle ---------- */
LESSONS.l26 = () => { const inst = ins();
  return { t: TITLES().l26,
  pages: [
    { h: 'Abstände zählen', x: p('Ein <b>Intervall</b> ist der Abstand zwischen zwei Tönen. Die Namen kommen aus dem Lateinischen und sagen, <b>wie viele Stufen</b> man zählt – der erste Ton zählt mit!',
      'Von c nach e: c (1) – d (2) – e (3) = eine <b>Terz</b>.'),
      fig: staff({ w: 300, clef: 'g', notes: [{ n: 'c4', d: 'w', x: 110, lab: '1' }, { n: 'd4', d: 'w', x: 170, lab: '2' }, { n: 'e4', d: 'w', x: 230, lab: '3' }], h: 110 }), snd: [ivSnd('c – e: Terz', 60, 64, inst)] },
    { h: 'Von der Prime bis zur Oktave', x: p('<b>Prime</b> (1, gleicher Ton) · <b>Sekunde</b> (2) · <b>Terz</b> (3) · <b>Quarte</b> (4) · <b>Quinte</b> (5) · <b>Sexte</b> (6) · <b>Septime</b> (7) · <b>Oktave</b> (8, gleicher Name, höher).'),
      fig: staff({ w: 360, clef: 'g', h: 110, notes: IVN.map((n, i) => ({ n: NN[i % 7] + (4 + Math.floor(i / 7)), d: 'w', x: 72 + i * 37, lab: n.slice(0, 3) + '.' })).concat([{ n: 'c4', d: 'w', x: 72 }]) }),
      snd: IVS.map((x, i) => ivSnd(IVN[i], 60, 60 + x, 'piano')).filter((_, i) => [0, 2, 4, 7].includes(i)) },
    { h: 'Intervalle in Liedern', x: p('Viele bekannte Lieder beginnen mit einem typischen Intervall. Das hilft beim Erkennen:',
      '<b>Sekunde</b>: „Alle meine Entchen“ · <b>Terz</b> (abwärts): „Kuckuck, Kuckuck“ · <b>Quarte</b>: „O Tannenbaum“ · <b>Quinte</b>: „Morgen kommt der Weihnachtsmann“ · <b>Oktave</b>: gleicher Ton, viel höher.') + box('Merke: Intervall = Abstand zweier Töne, der erste Ton zählt mit. Prime 1, Sekunde 2, Terz 3, Quarte 4, Quinte 5, Sexte 6, Septime 7, Oktave 8.'),
      fig: '', snd: [S.seq('Sekunde: Alle meine Entchen', inst, [[60, 1], [62, 1], [64, 1], [65, 1], [67, 2]], 120), S.seq('Terz: Kuckuck', inst, [[67, 1], [64, 2]], 100), S.seq('Quarte: O Tannenbaum', inst, [[62, 1], [67, 1.5], [67, 0.5], [67, 2]], 100), S.seq('Quinte: Morgen kommt …', inst, [[60, 1], [60, 1], [67, 1], [67, 1]], 110)] }
  ],
  quiz: [
    { q: 'Was ist ein Intervall?', o: ['der Abstand zwischen zwei Tönen', 'eine Pause', 'ein Taktstrich'], a: 0, w: 'Intervall = Abstand.' },
    { q: 'Wie heißt das Intervall von c nach g?', o: ['Quinte', 'Quarte', 'Sexte'], a: 0, w: 'c d e f g = 5 Stufen.' },
    { q: 'Wie heißt das Intervall von c nach e?', o: ['Terz', 'Sekunde', 'Quarte'], a: 0, w: 'c d e = 3 Stufen.' },
    { q: 'Wie heißt das Intervall zwischen zwei gleichen Tönen?', o: ['Prime', 'Oktave', 'Sekunde'], a: 0, w: 'Prime = gleicher Ton.' },
    { q: 'Wie viele Stufen hat eine Oktave?', o: ['8', '7', '12'], a: 0, w: 'Okto = acht.' },
    { q: 'Wie heißt das Intervall von d nach g?', o: ['Quarte', 'Terz', 'Quinte'], a: 0, w: 'd e f g = 4.' },
    { q: 'Hör zu: Welches Intervall?', snd: ivSnd('Anhören', 60, 72), o: ['Oktave', 'Terz', 'Prime'], a: 0, w: 'Gleicher Name, viel höher.' },
    { q: 'Hör zu: Welches Intervall?', snd: ivSnd('Anhören', 60, 67), o: ['Quinte', 'Sekunde', 'Prime'], a: 0, w: 'Weit und hohl – eine Quinte.' }
  ] }; };

/* ---------- Dur- und Molldreiklang ---------- */
LESSONS.l27 = () => { const inst = AR() === 'band' ? 'epiano' : AR() === 'blas' ? 'piano' : 'piano';
  const chordFig = (ns, lab) => `<figure class="th-ic">${staff({ w: 120, clef: 'g', notes: ns.map(n => ({ n, d: 'w', x: 85 })) })}<figcaption>${lab}</figcaption></figure>`;
  return { t: TITLES().l27,
  pages: [
    { h: 'Drei Töne übereinander', x: p('Ein <b>Dreiklang</b> besteht aus drei Tönen, die im Abstand von <b>Terzen</b> übereinander liegen – wie ein Schneemann aus drei Kugeln. Im Notenbild sitzen sie alle auf Linien oder alle in Zwischenräumen.',
      'Die Töne heißen <b>Grundton</b> (unten), <b>Terz</b> (Mitte) und <b>Quinte</b> (oben). Der Grundton gibt dem Dreiklang den Namen.'),
      fig: row(chordFig(['c4', 'e4', 'g4'], 'C-Dur: c – e – g'), chordFig(['a4', 'c5', 'e5'], 'a-Moll: a – c – e')), snd: [triad('C-Dur-Dreiklang', 60, false, inst)] },
    { h: 'Dur oder Moll?', x: p('Der Unterschied liegt in der <b>unteren Terz</b>:',
      '<b>Durdreiklang</b>: unten eine <b>große Terz</b> (4 Halbtöne), oben eine kleine Terz. Er klingt hell. Beispiel c – e – g.',
      '<b>Molldreiklang</b>: unten eine <b>kleine Terz</b> (3 Halbtöne), oben eine große Terz. Er klingt dunkler. Beispiel a – c – e.'),
      fig: keyboard({ from: 57, to: 72, mark: { 60: '#6a3fa0', 64: '#6a3fa0', 67: '#6a3fa0' }, labels: true }) + keyboard({ from: 57, to: 72, mark: { 57: '#e0457b', 60: '#e0457b', 64: '#e0457b' }, labels: true }),
      snd: [triad('C-Dur', 60, false, inst), triad('c-Moll', 60, true, inst), triad('a-Moll', 57, true, inst)] },
    { h: 'Dreiklänge auf den Tonleiterstufen', x: p('Auf jeder Stufe der Tonleiter kann man einen Dreiklang bauen. In C-Dur sind die Dreiklänge auf der 1., 4. und 5. Stufe <b>Dur</b> (C, F, G), auf der 2., 3. und 6. Stufe <b>Moll</b> (d, e, a).',
      V({ band: 'Genau mit diesen Akkorden spielt die Band viele Songs: C, F, G und Am.', klav: 'Mit diesen Dreiklängen kannst du am Klavier schon viele Lieder begleiten.', def: 'Mit diesen Dreiklängen kann man viele Lieder begleiten.' })) + box('Merke: Dreiklang = Grundton + Terz + Quinte (Terzen übereinander). Dur: große Terz unten (hell). Moll: kleine Terz unten (dunkel). In C-Dur: C, F, G = Dur; d, e, a = Moll.'),
      fig: staff({ w: 360, clef: 'g', h: 110, notes: [['c4', 'C'], ['d4', 'd'], ['e4', 'e'], ['f4', 'F'], ['g4', 'G'], ['a4', 'a']].flatMap(([r, lab], i) => { const k = NN.indexOf(r[0]); return [0, 2, 4].map(j => ({ n: NN[(k + j) % 7] + (4 + Math.floor((k + j) / 7)), d: 'w', x: 80 + i * 48, lab: j ? undefined : lab })); }) }),
      snd: [{ l: 'C – F – G – C', f: t => { [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67, 72]].forEach((ch, i) => ch.forEach(m => I(inst, m, t + i * 0.9, 0.85))); return 4.2; } }, { l: 'C – a – F – G', f: t => { [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]].forEach((ch, i) => ch.forEach(m => I(inst, m, t + i * 0.9, 0.85))); return 4.2; } }] }
  ],
  quiz: [
    { q: 'Aus welchen Tönen besteht ein Dreiklang?', o: ['Grundton, Terz, Quinte', 'Grundton, Sekunde, Quarte', 'drei gleichen Tönen'], a: 0, w: 'Terzen übereinander.' },
    { q: 'Welche Töne hat der C-Dur-Dreiklang?', o: ['c – e – g', 'c – d – e', 'c – f – a'], a: 0, w: 'Grundton c, Terz e, Quinte g.' },
    { q: 'Welche Töne hat der a-Moll-Dreiklang?', o: ['a – c – e', 'a – cis – e', 'a – h – c'], a: 0, w: 'Kleine Terz a–c unten.' },
    { q: 'Woran erkennt man einen Durdreiklang?', o: ['unten eine große Terz', 'unten eine kleine Terz', 'er hat vier Töne'], a: 0, w: 'Große Terz = 4 Halbtöne.' },
    { q: 'Wie klingt ein Molldreiklang meistens?', o: ['dunkler', 'heller', 'ganz ohne Klang'], a: 0, w: 'Moll = dunkler.' },
    { q: 'Welche Dreiklänge in C-Dur sind Dur?', o: ['C, F und G', 'd, e und a', 'nur C'], a: 0, w: '1., 4. und 5. Stufe.' },
    { q: 'Hör zu: Dur oder Moll?', snd: triad('Anhören', 57, true), o: ['Moll', 'Dur'], a: 0, w: 'Das war a-Moll.' },
    { q: 'Hör zu: Dur oder Moll?', snd: triad('Anhören', 65, false), o: ['Dur', 'Moll'], a: 0, w: 'Das war F-Dur.' }
  ] }; };

/* ---------- Instrumente der Popmusik ---------- */
LESSONS.l43 = () => ({ t: TITLES().l43,
  pages: [
    { h: 'Die Band', x: p('In der Popmusik spielen meistens <b>Schlagzeug</b>, <b>E-Bass</b>, <b>E-Gitarre</b> und <b>Keyboard</b> zusammen – dazu kommt der <b>Gesang</b>. Schlagzeug und Bass bilden das Fundament, man nennt sie die <b>Rhythmusgruppe</b>.'),
      fig: row(icon('drum', 'Schlagzeug'), icon('bass', 'E-Bass'), icon('guitar', 'E-Gitarre'), icon('keys', 'Keyboard')),
      snd: [{ l: 'Die ganze Band', f: t => { const st = 60 / 100 / 4; for (let i = 0; i < 32; i++) { if (i % 2 === 0) P('hh', t + i * st, 0.6); if (i % 8 === 4) P('sn', t + i * st); if (i % 8 === 0) P('bd', t + i * st); } [[48, 0], [53, 16]].forEach(([m, i]) => { I('bass', m - 12, t + i * st, st * 7); I('bass', m - 12, t + (i + 8) * st, st * 7); [0, 4, 7].forEach(x => I('egit', m + 12 + x, t + i * st, st * 14, 0.6)); }); return 32 * st + 0.6; } }] },
    { h: 'Akustisch und elektrisch', x: p('Eine <b>akustische Gitarre</b> hat einen hohlen Körper, der den Klang lauter macht. Eine <b>E-Gitarre</b> hat einen festen Körper und <b>Tonabnehmer</b>: Sie wandeln die Schwingung der Saiten in Strom um. Erst ein <b>Verstärker</b> mit Lautsprecher macht den Ton hörbar.',
      'Die <b>E-Gitarre</b> hat 6 Saiten, der <b>E-Bass</b> meist 4 dickere Saiten – er klingt eine Oktave tiefer.'),
      fig: row(icon('guitar', 'Gitarre (6 Saiten)'), icon('bass', 'E-Bass (4 Saiten)')), snd: [S.seq('Akustikgitarre', 'guitar', [[[52, 59, 64, 68, 71, 76], 2]], 60), S.seq('E-Gitarre', 'egit', [[[52, 59, 64], 2]], 60), S.seq('E-Bass', 'bass', [[28, 1], [33, 1], [35, 1], [40, 1]], 100)] },
    { h: 'Keyboard und Synthesizer', x: p('Ein <b>Keyboard</b> hat Tasten wie ein Klavier, erzeugt die Klänge aber elektronisch. Es kann wie Klavier, Orgel oder Streicher klingen.',
      'Ein <b>Synthesizer</b> erzeugt Klänge mit Elektronik oder am Computer ganz neu – auch Klänge, die es sonst gar nicht gibt.') + box('Merke: Popband = Schlagzeug, E-Bass, E-Gitarre, Keyboard, Gesang. Rhythmusgruppe = Schlagzeug + Bass. Elektrische Instrumente brauchen Tonabnehmer und Verstärker. E-Bass: 4 Saiten, E-Gitarre: 6. Synthesizer erzeugt Klänge elektronisch.'),
      fig: row(icon('keys', 'Keyboard'), icon('piano', 'Klavier')), snd: [S.seq('E-Piano', 'epiano', [[[60, 64, 67], 1], [[57, 60, 64], 1], [[53, 57, 60], 2]], 80), S.seq('Orgel', 'organ', [[[60, 64, 67], 2]], 60), { l: 'Synthesizer', f: t => { const c = ctx(); [0, 0.25, 0.5, 0.75, 1, 1.25].forEach((x, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = mf([48, 55, 60, 63, 67, 72][i]); g.gain.setValueAtTime(0.0001, t + x); g.gain.exponentialRampToValueAtTime(0.06, t + x + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + x + 0.24); o.connect(g); g.connect(out()); o.start(t + x); o.stop(t + x + 0.3); }); return 1.8; } }] }
  ],
  quiz: [
    { q: 'Welche Instrumente bilden die Rhythmusgruppe?', o: ['Schlagzeug und Bass', 'Gitarre und Gesang', 'Keyboard und Trompete'], a: 0, w: 'Sie sind das Fundament.' },
    { q: 'Wie viele Saiten hat ein E-Bass meistens?', o: ['4', '6', '12'], a: 0, w: 'Vier dicke Saiten.' },
    { q: 'Wie viele Saiten hat eine E-Gitarre?', o: ['6', '4', '3'], a: 0, w: 'Sechs Saiten.' },
    { q: 'Was macht ein Tonabnehmer?', o: ['Er wandelt die Saitenschwingung in Strom um', 'Er stimmt die Gitarre', 'Er nimmt Songs auf'], a: 0, w: 'Dann braucht man einen Verstärker.' },
    { q: 'Was braucht eine E-Gitarre, damit man sie laut hört?', o: ['einen Verstärker', 'einen hohlen Körper', 'einen Bogen'], a: 0, w: 'Verstärker mit Lautsprecher.' },
    { q: 'Was kann ein Synthesizer?', o: ['Klänge elektronisch erzeugen', 'nur Klavier spielen', 'Noten drucken'], a: 0, w: 'Auch ganz neue Klänge.' },
    { q: 'Hör zu: Welches Instrument?', snd: S.seq('Anhören', 'bass', [[28, 1], [33, 1], [35, 1], [40, 1]], 100), o: ['E-Bass', 'Keyboard', 'Schlagzeug'], a: 0, w: 'Tief und gezupft – der E-Bass.' }
  ] });

/* ---------- Übungen 6. Klasse ---------- */
const kstep = (from, list) => list.map(m => ({ lab: cn(m), ms: [m] }));
Object.assign(EXF, {
  l21: () => [
    [X.key('Tippe einen Halbton: erst c, dann die Taste direkt rechts daneben (cis).', [{ lab: 'c', ms: [60] }, { lab: 'cis (schwarz)', ms: [61] }], 60, 67), X.drill('Hör zu: Ganzton oder Halbton?', GG.ganzHalb(ins()), 4)],
    [X.key('Geh in Ganztönen von c nach oben: c – d – e – fis.', kstep(60, [60, 62, 64, 66]), 60, 72), X.do('Sing einen Ton und dann einen Ganzton höher – wie „Al-le“ bei „Alle meine Entchen“.')],
    [X.key('Finde die beiden natürlichen Halbtöne: e – f und h – c.', [{ lab: 'e und f', ms: [64, 65] }, { lab: 'h und c', ms: [71, 72] }], 60, 72), X.pick('Ist e – f ein Ganzton oder ein Halbton?', ['Halbton', 'Ganzton'], 0, 'Keine schwarze Taste dazwischen.', { mix: false })]
  ],
  l22: () => [
    [X.key('Finde fis, cis und gis.', [{ lab: 'fis', ms: [66] }, { lab: 'cis', ms: [61, 73] }, { lab: 'gis', ms: [68] }], 60, 74), X.drill('Wie heißt der Ton?', GG.accName(), 4)],
    [X.key('Finde b, es und as.', [{ lab: 'b', ms: [70] }, { lab: 'es', ms: [63] }, { lab: 'as', ms: [68] }], 60, 72), X.pick('Wie heißt h mit Be?', ['b', 'hes', 'his'], 0, 'Die Ausnahme: b.')],
    [X.pick('Takt: fis – f – f. Wie heißt der zweite Ton (ohne eigenes Vorzeichen)?', ['fis – das Kreuz gilt bis zum Taktende', 'f'], 0, 'Erst ♮ oder der nächste Taktstrich hebt es auf.', { mix: false }), X.do('Sing c – cis – d – dis – e: lauter Halbtöne! Ganz langsam und vorsichtig.')]
  ],
  l23: () => [
    [X.echo(S.seq('do re mi fa so la ti do', 'voice', MAJ.map((x, i) => [60 + x, i === 7 ? 1.5 : 1]), 100), 'Sing die Dur-Tonleiter nach: do – re – mi – fa – so – la – ti – do.'), X.do('Steig bei jedem Ton eine Stufe höher – auf einer Treppe oder mit der Hand in der Luft.')],
    [X.key('Spiel die C-Dur-Tonleiter.', kstep(60, MAJ.map(x => 60 + x)), 60, 72), X.pick('Zwischen welchen Stufen liegen bei Dur die Halbtöne?', ['3–4 und 7–8', '1–2 und 4–5', '2–3 und 6–7'], 0, 'Ganz – Ganz – Halb – Ganz – Ganz – Ganz – Halb.')],
    [X.key('Spiel die G-Dur-Tonleiter (mit fis!).', kstep(67, MAJ.map(x => 55 + x)), 55, 67), X.key('Spiel die F-Dur-Tonleiter (mit b!).', MAJ.map(x => ({ lab: cnb(65 + x), ms: [65 + x] })), 65, 77)],
    [X.drill('Welche Vorzeichen hat die Tonart?', () => { const L = [['C-Dur', 'keine'], ['G-Dur', 'fis'], ['F-Dur', 'b'], ['D-Dur', 'fis, cis'], ['B-Dur', 'b, es']], i = rnd(5); return { q: 'Welche Vorzeichen hat ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][0] + ': ' + L[i][1] + '.' }; }, 5), X.do(V({ blas: 'Spiel auf deinem Instrument die B-Dur-Tonleiter, so weit du kannst. Langsam und gleichmäßig!', def: 'Sing die Tonleiter einmal mit „la“ in deinem eigenen Tempo – auf und ab.' }))]
  ],
  l24: () => [
    [X.drill('Hör zu: Dur oder Moll?', GG.durMoll(), 5), X.do('Sing „do – re – mi“ (Dur) und dann „la – ti – do“ (Moll). Hörst du den Unterschied?')],
    [X.key('Spiel die a-Moll-Tonleiter (nur weiße Tasten).', kstep(57, MIN.map(x => 57 + x)), 57, 69), X.drill('Hör zu: Dur- oder Moll-Tonleiter?', GG.scaleDM(), 4)],
    [X.drill('Finde die Paralleltonart.', () => { const L = [['C-Dur', 'a-Moll'], ['G-Dur', 'e-Moll'], ['F-Dur', 'd-Moll'], ['D-Dur', 'h-Moll'], ['B-Dur', 'g-Moll']], i = rnd(5); return { q: 'Paralleltonart von ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][0] + ' ↔ ' + L[i][1] + '.' }; }, 4), X.echo(minSnd('a-Moll', 57, 'voice'), 'Sing die a-Moll-Tonleiter nach – auf „la“.')]
  ],
  l32: () => [
    [X.drill('Hör zu: Welches Tempo?', GG.tempo(), 4), X.do('Geh durch den Raum: erst Largo (ganz langsam), dann Andante (gehend), dann Allegro (schnell)!')],
    [X.tap('Tippe im Tempo 60 (Viertel = 60) – ein Schlag pro Sekunde.', 60, [0, 1, 2, 3, 4, 5, 6, 7], { snd: 'holzblock' }), X.tap('Und jetzt doppelt so schnell: Tempo 120.', 120, [0, 1, 2, 3, 4, 5, 6, 7], { snd: 'holzblock' })],
    [X.do('Klatsch 12-mal und werde dabei schneller (accelerando) – dann wieder langsamer (ritardando).'), X.pick('Was steht in den Noten, wenn es langsamer werden soll?', ['rit.', 'accel.', 'a tempo'], 0, 'rit. = ritardando.')]
  ],
  l42: () => [
    [X.do('Leg die Finger vorne an deinen Hals und summe tief und hoch. Spürst du das Kribbeln? Das sind die Stimmlippen!'), X.echo(S.seq('Sirene', 'voice', [[57, 1], [64, 1], [69, 1], [64, 1], [57, 1.5]], 90), 'Sing die Sirene nach: von tief nach hoch und zurück.')],
    [X.drill('Hör zu: Welche Stimmlage?', G.which('Welche Stimme singt?', [['Sopran', S.seq('', 'voice', [[72, 1], [76, 1.5]], 90)], ['Alt', S.seq('', 'voice', [[60, 1], [64, 1.5]], 90)], ['Tenor', S.seq('', 'voice', [[52, 1], [55, 1.5]], 90)], ['Bass', S.seq('', 'voice', [[40, 1], [43, 1.5]], 90)]]), 4), X.do('Such deinen tiefsten und deinen höchsten bequemen Ton. Ist deine Stimme eher hoch (Sopran) oder eher tief (Alt)?')],
    [X.pick('Was hilft der Stimme im Stimmwechsel?', ['weitersingen, nicht schreien, viel trinken', 'möglichst laut und hoch singen', 'gar nicht mehr sprechen'], 0, 'Schonen, aber weitersingen.'), X.do('Frag ältere Geschwister oder Eltern: Wie war das bei ihnen mit dem Stimmwechsel?')]
  ],
  l26: () => [
    [X.drill('Welches Intervall ist das?', GG.ivRead(), 4), X.do('Zähl mit den Fingern: von c bis g – c (1), d (2), e (3), f (4), g (5) = Quinte.')],
    [X.drill('Hör zu: Welches Intervall?', GG.ivHear([0, 2, 4, 7]), 5), X.key('Spiel eine Quinte von c aus.', [{ lab: 'c und g', ms: [60, 67] }], 60, 72)],
    [X.echo(S.seq('Quinte: Morgen kommt …', 'voice', [[60, 1], [60, 1], [67, 1], [67, 1]], 100), 'Sing die Quinte nach – wie in „Morgen kommt der Weihnachtsmann“.'), X.do('Sing den Anfang von „Alle meine Entchen“ (Sekunden) und von „Kuckuck, Kuckuck“ (Terz abwärts).')]
  ],
  l27: () => [
    [X.key('Spiel den C-Dur-Dreiklang: c – e – g.', [{ lab: 'c, e, g', ms: [60, 64, 67] }], 57, 72), X.echo(S.seq('do – mi – so – mi – do', 'voice', [[60, 1], [64, 1], [67, 1], [64, 1], [60, 1.5]], 90), 'Sing den Dreiklang nach: do – mi – so – mi – do.')],
    [X.drill('Hör zu: Dur oder Moll?', GG.durMoll(AR() === 'band' ? 'epiano' : 'piano'), 5), X.key('Spiel den a-Moll-Dreiklang: a – c – e.', [{ lab: 'a, c, e', ms: [57, 60, 64] }], 57, 72)],
    [X.key('Spiel nacheinander C – F – G.', [{ lab: 'C (c, e, g)', ms: [60, 64, 67] }, { lab: 'F (f, a, c)', ms: [65, 69, 72] }, { lab: 'G (g, h, d)', ms: [67, 71, 74] }], 60, 76), X.pick('Ist der Dreiklang auf der 6. Stufe von C-Dur (a – c – e) Dur oder Moll?', ['Moll', 'Dur'], 0, 'a-Moll.', { mix: false })]
  ],
  l43: () => [
    [X.drill('Hör zu: Welches Instrument?', G.which('Welches Band-Instrument?', [['E-Gitarre', S.seq('', 'egit', [[[52, 59, 64], 1], [[57, 64, 69], 1]], 90)], ['E-Bass', S.seq('', 'bass', [[28, 1], [33, 1]], 90)], ['Keyboard', S.seq('', 'epiano', [[[60, 64, 67], 1], [[57, 60, 64], 1]], 90)], ['Schlagzeug', S.grid('', { hh: 'x.x.x.x.', sn: '....x...', bd: 'x.......' }, 100, 1)]]), 4), X.do('Luftband! Jede Person spielt pantomimisch ein Instrument: Schlagzeug, Bass, Gitarre, Keyboard, Gesang.')],
    [X.pick('Warum braucht eine E-Gitarre einen Verstärker?', ['Ihr fester Körper verstärkt den Klang kaum', 'Sonst verstimmt sie sich', 'Damit sie leiser wird'], 0, 'Tonabnehmer + Verstärker.'), X.pick('Wie viele Saiten hat ein E-Bass meistens?', ['4', '6', '7'], 0, 'Vier.')],
    [X.do('Probiere in der App „Mein Klavier“ oder an einem Keyboard verschiedene Klänge aus. Welcher gefällt dir am besten?'), X.pick('Ein Synthesizer …', ['erzeugt Klänge elektronisch', 'hat immer 88 Saiten', 'braucht Strom nur zum Licht'], 0, 'Er kann ganz neue Klänge erzeugen.')]
  ]
});
Object.assign(REVIEW, {
  w5: { sum: () => [['Ganz- und Halbton', 'Halbton = nächste Taste, Ganzton = 2 Halbtöne. e–f und h–c sind Halbtöne.'], ['Vorzeichen', '♯ erhöht (+is), ♭ erniedrigt (+es; es, as, b). ♮ löst auf. Gilt bis zum Taktende.'], ['Dur', 'Ganz – Ganz – Halb – Ganz – Ganz – Ganz – Halb. C: keine, G: fis, F: b, D: fis cis, B: b es.'], ['Moll', 'Halbtöne 2–3 und 5–6, klingt dunkler. Parallelen: C/a, G/e, F/d, D/h, B/g.'], ['Tempo', 'Largo – Adagio – Andante – Moderato – Allegro – Presto. Viertel = 80 heißt 80 BPM. accel. schneller, rit. langsamer.']] },
  w6: { sum: () => [['Stimme', 'Stimmlippen im Kehlkopf. Sopran, Alt, Tenor, Bass. Stimmwechsel: Kehlkopf wächst, Jungen etwa eine Oktave tiefer.'], ['Intervalle', 'Prime, Sekunde, Terz, Quarte, Quinte, Sexte, Septime, Oktave – erster Ton zählt mit.'], ['Dreiklang', 'Grundton + Terz + Quinte. Dur: große Terz unten (hell), Moll: kleine Terz unten (dunkel).'], ['Popinstrumente', 'Schlagzeug, E-Bass (4 Saiten), E-Gitarre (6), Keyboard, Synthesizer. Tonabnehmer + Verstärker.']] }
});

/* ================= 7. Klasse (LehrplanPLUS Realschule Musik 7) ================= */
const chord = (inst, ms, t, d, v) => ms.forEach(m => I(inst, m, t, d, v));
const CHM = { C: [48, 60, 64, 67], F: [53, 60, 65, 69], G: [55, 59, 62, 67], Am: [57, 60, 64, 69], Dm: [50, 62, 65, 69], Em: [52, 59, 64, 67], G7: [55, 59, 62, 65], D: [50, 62, 66, 69], A: [57, 61, 64, 69], E: [52, 59, 64, 68] };
const cinst = () => AR() === 'band' ? 'guitar' : AR() === 'klav' ? 'piano' : AR() === 'sing' ? 'piano' : 'piano';
const prog = (l, names, inst, sec) => ({ l, f: t => { const d = sec || 1; names.forEach((n, i) => { if (inst === 'guitar') CHM[n].forEach((m, k) => I('guitar', m, t + i * d + k * 0.03, d * 0.95, 0.8)); else chord(inst || 'piano', CHM[n], t + i * d, d * 0.95, 0.8); }); return names.length * d + 0.8; } });
const leadLine = (chs, txt) => `<div class="th-lead"><div>${chs.map(([c, x]) => `<b style="left:${x}%">${c}</b>`).join('')}</div><span>${txt}</span></div>`;

/* ---------- Akkordsymbole lesen ---------- */
LESSONS.l28 = () => { const inst = cinst();
  return { t: TITLES().l28,
  pages: [
    { h: 'Buchstaben über dem Text', x: p('In Liederbüchern, Songbooks und Leadsheets stehen über dem Text oft Buchstaben wie <b>C</b>, <b>Am</b> oder <b>G7</b>. Das sind <b>Akkordsymbole</b>. Sie sagen, welcher Akkord zur Begleitung gespielt wird – auf Gitarre, Klavier, Keyboard oder Ukulele.',
      'Der Akkord wechselt genau an der Stelle, über der das Symbol steht.'),
      fig: leadLine([['C', 0], ['Am', 50]], 'Heute ist ein schöner Tag,') + leadLine([['F', 0], ['G', 50]], 'komm, wir singen miteinander.'), snd: [prog('C – Am – F – G', ['C', 'Am', 'F', 'G'], inst, 1.2)] },
    { h: 'Dur, Moll und Sept', x: p('Ein <b>großer Buchstabe allein</b> bedeutet einen <b>Durakkord</b>: C = C-Dur (c – e – g).',
      'Ein <b>kleines m</b> dahinter bedeutet <b>Moll</b>: Am = a-Moll (a – c – e), Dm = d-Moll.',
      'Eine <b>7</b> bedeutet: Zum Dreiklang kommt noch ein vierter Ton dazu, die <b>Septime</b>. G7 = g – h – d – f. Der Septakkord klingt spannend und will weiter.') + box('Merke: C = C-Dur, Am = a-Moll (m = Moll), G7 = G-Dur mit Septime. Achtung: Im Englischen heißt h „B“ – in Songbooks steht für h-Moll oft „Bm“, für unser b steht „Bb“.'),
      fig: row(...['C', 'Am', 'G7'].map(c => `<figure class="th-ic">${keyboard({ from: 55, to: 72, ww: 14, wh: 60, mark: Object.fromEntries(CHM[c].slice(1).concat(c === 'G7' ? [65] : []).map(m => [m < 55 ? m + 12 : m, '#e0457b'])) })}<figcaption>${c}</figcaption></figure>`)),
      snd: [prog('C', ['C'], inst, 1.4), prog('Am', ['Am'], inst, 1.4), prog('G7', ['G7'], inst, 1.4)] },
    { h: 'Akkorde wechseln im Takt', x: p('Meistens hält ein Akkord einen ganzen oder einen halben Takt lang. Beim Begleiten zählst du mit und wechselst, sobald ein neues Symbol kommt. Am Anfang hilft es, nur auf die <b>1</b> jedes Taktes einmal anzuschlagen.') ,
      fig: `<div class="th-chart">${['C', 'C', 'F', 'G', 'C', 'Am', 'Dm', 'G7'].map(c => `<span>${c}</span>`).join('')}</div>`, snd: [prog('C | C | F | G | C | Am | Dm | G7', ['C', 'C', 'F', 'G', 'C', 'Am', 'Dm', 'G7'], inst, 0.9)] }
  ],
  quiz: [
    { q: 'Was bedeutet das Akkordsymbol „C“?', o: ['C-Dur', 'c-Moll', 'der Ton c allein'], a: 0, w: 'Großer Buchstabe allein = Dur.' },
    { q: 'Was bedeutet „Am“?', o: ['a-Moll', 'A-Dur', 'a mit Metronom'], a: 0, w: 'm = Moll.' },
    { q: 'Welche Töne hat der Akkord „Am“?', o: ['a – c – e', 'a – cis – e', 'a – h – c'], a: 0, w: 'a-Moll-Dreiklang.' },
    { q: 'Was bedeutet die 7 in „G7“?', o: ['Es kommt die Septime dazu', '7-mal spielen', 'im 7. Bund'], a: 0, w: 'Vierklang mit Septime.' },
    { q: 'Wo wechselt man den Akkord?', o: ['dort, wo das neue Symbol über dem Text steht', 'am Ende des Liedes', 'nach jedem Wort'], a: 0, w: 'Genau an der Stelle des Symbols.' },
    { q: 'Wie heißt unser h in englischen Songbooks?', o: ['B', 'H', 'Bb'], a: 0, w: 'B = h, Bb = b.' },
    { q: 'Hör zu: Dur- oder Mollakkord?', snd: prog('Anhören', ['Am'], 'piano', 1.5), o: ['Moll (z. B. Am)', 'Dur (z. B. C)'], a: 0, w: 'Das war Am.' }
  ] }; };

/* ---------- Hauptstufen und Kadenz ---------- */
LESSONS.l29 = () => { const inst = cinst();
  return { t: TITLES().l29,
  pages: [
    { h: 'Die drei Hauptstufen', x: p('Die wichtigsten Akkorde einer Tonart stehen auf der <b>1., 4. und 5. Stufe</b>. Man schreibt sie mit römischen Zahlen: <b>I – IV – V</b>.',
      'In C-Dur sind das <b>C</b> (I), <b>F</b> (IV) und <b>G</b> (V). Mit diesen drei Akkorden kann man sehr viele Lieder begleiten!'),
      fig: staff({ w: 300, clef: 'g', h: 110, notes: [['c4', 'I (C)'], ['f4', 'IV (F)'], ['g4', 'V (G)']].flatMap(([r, lab], i) => { const k = NN.indexOf(r[0]); return [0, 2, 4].map(j => ({ n: NN[(k + j) % 7] + (4 + Math.floor((k + j) / 7)), d: 'w', x: 100 + i * 70, lab: j ? undefined : lab })); }) }), snd: [prog('C – F – G', ['C', 'F', 'G'], inst, 1.2)] },
    { h: 'Tonika, Subdominante, Dominante', x: p('Die drei Hauptstufen haben eigene Namen und eine eigene Wirkung:',
      '<b>Tonika (T)</b> – I. Stufe: Hier ist die Musik „zu Hause“, sie klingt ruhig und fertig.',
      '<b>Subdominante (S)</b> – IV. Stufe: Sie führt weg von zu Hause.',
      '<b>Dominante (D)</b> – V. Stufe: Sie baut Spannung auf und will unbedingt zurück zur Tonika. Mit Septime (G7) noch stärker.'),
      fig: `<div class="th-chart th-tsd"><span>T<small>C</small></span><span>S<small>F</small></span><span>D<small>G7</small></span><span>T<small>C</small></span></div>`, snd: [prog('Mit Schluss: C – F – G7 – C', ['C', 'F', 'G7', 'C'], inst, 1.1), prog('Ohne Schluss: C – F – C – G7', ['C', 'F', 'C', 'G7'], inst, 1.1)] },
    { h: 'Die Kadenz', x: p('Die Akkordfolge <b>T – S – D – T</b> (in C-Dur: C – F – G – C) heißt <b>Kadenz</b>. Sie ist wie ein musikalischer Satz mit Punkt am Ende. Viele Lieder enden genau so.',
      V({ band: 'In der Band spielt man oft auch I – V – vi – IV (C – G – Am – F) – das ist die berühmteste Pop-Akkordfolge.', klav: 'Am Klavier kannst du die Kadenz mit der linken Hand im Bass spielen: c – f – g – c.', def: 'Hör genau hin: Nach der Dominante wartet dein Ohr auf die Tonika.' })) + box('Merke: Hauptstufen I – IV – V. Tonika (I) = zu Hause, Subdominante (IV) = weg, Dominante (V) = Spannung, will zurück. Kadenz = T – S – D – T, in C-Dur C – F – G – C.'),
      fig: '', snd: [prog('Kadenz in C-Dur', ['C', 'F', 'G', 'C'], inst, 1.1), { l: 'Kadenz in G-Dur', f: t => { [[55, 59, 62, 67], [48, 60, 64, 67], [50, 62, 66, 69], [55, 59, 62, 67]].forEach((c, i) => chord('piano', c, t + i * 1.1, 1.05, 0.8)); return 5.2; } }] }
  ],
  quiz: [
    { q: 'Welche Stufen sind die Hauptstufen?', o: ['I, IV und V', 'I, II und III', 'II, V und VI'], a: 0, w: 'Erste, vierte und fünfte Stufe.' },
    { q: 'Welche Akkorde sind in C-Dur die Hauptstufen?', o: ['C, F, G', 'C, D, E', 'Am, Dm, Em'], a: 0, w: 'I = C, IV = F, V = G.' },
    { q: 'Wie heißt die I. Stufe?', o: ['Tonika', 'Dominante', 'Subdominante'], a: 0, w: 'Tonika = zu Hause.' },
    { q: 'Wie heißt die V. Stufe?', o: ['Dominante', 'Tonika', 'Subdominante'], a: 0, w: 'Dominante = Spannung.' },
    { q: 'Welche Stufe will zurück zur Tonika?', o: ['die Dominante', 'die Tonika', 'keine'], a: 0, w: 'Sie baut Spannung auf.' },
    { q: 'Was ist eine Kadenz?', o: ['die Akkordfolge T – S – D – T', 'ein schneller Tanz', 'eine Pause am Ende'], a: 0, w: 'Wie ein Satz mit Punkt.' },
    { q: 'Wie heißt die Dominante in G-Dur?', o: ['D', 'C', 'A'], a: 0, w: 'g a h c d: 5. Stufe = D.' },
    { q: 'Hör zu: Klingt das fertig oder offen?', snd: prog('Anhören', ['C', 'F', 'C', 'G7'], 'piano', 1), o: ['offen – es endet auf der Dominante', 'fertig – es endet auf der Tonika'], a: 0, w: 'Endet auf G7 – das Ohr wartet auf C.' }
  ] }; };

/* ---------- Tonarten und Quintenzirkel ---------- */
function circleFig() {
  const D = ['C', 'G', 'D', 'A', 'E', 'H', 'Fis/Ges', 'Des', 'As', 'Es', 'B', 'F'], M = ['a', 'e', 'h', 'fis', 'cis', 'gis', 'dis/es', 'b', 'f', 'c', 'g', 'd'], A = ['', '1♯', '2♯', '3♯', '4♯', '5♯', '6♯/6♭', '5♭', '4♭', '3♭', '2♭', '1♭'];
  const pt = (r, i) => { const a = (i / 12) * 2 * Math.PI - Math.PI / 2; return [160 + r * Math.cos(a), 160 + r * Math.sin(a)]; };
  let g = `<div class="th-anim"><svg viewBox="0 0 320 320" role="img" aria-label="Quintenzirkel"><circle cx="160" cy="160" r="150" fill="#f1ecf8"/><circle cx="160" cy="160" r="88" fill="#fff"/><circle cx="160" cy="160" r="52" fill="#f1ecf8"/>`;
  D.forEach((d, i) => { const [x, y] = pt(122, i), [x2, y2] = pt(70, i), [x3, y3] = pt(140, i), hot = i < 3 || i > 10;
    g += `<text x="${x}" y="${y + 6}" text-anchor="middle" style="font:800 ${d.length > 3 ? 12 : 17}px Nunito,sans-serif;fill:${hot ? '#6a3fa0' : '#333'}">${d}</text><text x="${x2}" y="${y2 + 5}" text-anchor="middle" style="font:700 ${M[i].length > 3 ? 10 : 13}px Nunito,sans-serif;fill:#e0457b">${M[i]}</text><text x="${pt(102, i)[0]}" y="${pt(102, i)[1] + 4}" text-anchor="middle" style="font:600 9px Nunito,sans-serif;fill:#888">${A[i]}</text>`; });
  return g + `<text x="160" y="157" text-anchor="middle" style="font:700 10px Nunito,sans-serif;fill:#6a3fa0">Dur außen</text><text x="160" y="171" text-anchor="middle" style="font:700 10px Nunito,sans-serif;fill:#e0457b">Moll innen</text></svg></div>`;
}
LESSONS.l25 = () => ({ t: TITLES().l25,
  pages: [
    { h: 'Tonart und Vorzeichen', x: p('Die <b>Tonart</b> sagt, auf welchem Ton ein Stück „zu Hause“ ist und ob es Dur oder Moll ist. Du erkennst sie an den <b>Vorzeichen am Anfang</b> jeder Notenzeile und meistens auch am <b>letzten Ton</b>.',
      'Ein Kreuz am Anfang: G-Dur oder e-Moll. Ein Be am Anfang: F-Dur oder d-Moll.'),
      fig: row(`<figure class="th-ic">${staff({ w: 120, clef: 'g', ks: [[8, '#']] })}<figcaption>G-Dur / e-Moll</figcaption></figure>`, `<figure class="th-ic">${staff({ w: 120, clef: 'g', ks: [[4, 'b']] })}<figcaption>F-Dur / d-Moll</figcaption></figure>`), snd: [majSnd('G-Dur', 67), majSnd('F-Dur', 65)] },
    { h: 'Der Quintenzirkel', x: p('Im <b>Quintenzirkel</b> sind alle Tonarten im Kreis angeordnet – wie auf einer Uhr. Oben steht <b>C-Dur</b> (keine Vorzeichen).',
      '<b>Im Uhrzeigersinn</b> geht es immer eine <b>Quinte höher</b> und es kommt ein <b>Kreuz</b> dazu: C – G – D – A – E …',
      '<b>Gegen den Uhrzeigersinn</b> geht es eine Quinte tiefer und es kommt ein <b>Be</b> dazu: C – F – B – Es – As …'),
      fig: circleFig(), snd: [{ l: 'C – G – D – A (Quinten aufwärts)', f: t => { [60, 67, 74, 81].forEach((m, i) => I('piano', m - (i > 1 ? 12 : 0), t + i * 0.7, 0.65)); return 3.3; } }] },
    { h: 'Merksprüche', x: p('Die Reihenfolge der Kreuze: <b>f – c – g – d – a – e – h</b>. Merkspruch: „<b>F</b>rische <b>C</b>roissants <b>g</b>ibt <b>d</b>er <b>A</b>rme <b>e</b>rst <b>h</b>eute.“',
      'Die Reihenfolge der Be: <b>b – es – as – des – ges – ces</b>. Merkspruch: „<b>B</b>eim <b>Es</b>sen <b>As</b> <b>Des</b>sen <b>Ges</b>ellen …“',
      'Innen im Kreis stehen die <b>Moll-Paralleltonarten</b> mit denselben Vorzeichen.') + box('Merke: Tonart erkennt man an den Vorzeichen am Anfang und am Schlusston. Quintenzirkel: im Uhrzeigersinn je ein ♯ mehr (C, G, D, A, E, H), gegen den Uhrzeigersinn je ein ♭ mehr (F, B, Es, As, Des). Innen die Moll-Parallelen.'),
      fig: '', snd: [] }
  ],
  quiz: [
    { q: 'Wo stehen im Quintenzirkel die Kreuz-Tonarten?', o: ['im Uhrzeigersinn rechts von C', 'gegen den Uhrzeigersinn', 'in der Mitte'], a: 0, w: 'C – G – D – A …' },
    { q: 'Welche Tonart folgt im Quintenzirkel nach G-Dur (im Uhrzeigersinn)?', o: ['D-Dur', 'A-Dur', 'F-Dur'], a: 0, w: 'Immer eine Quinte höher: g → d.' },
    { q: 'Wie viele Kreuze hat D-Dur?', o: ['2', '1', '3'], a: 0, w: 'fis und cis.' },
    { q: 'Wie viele Be hat Es-Dur?', o: ['3', '2', '1'], a: 0, w: 'b, es, as.' },
    { q: 'Was ist das erste Kreuz, das vorgezeichnet wird?', o: ['fis', 'cis', 'gis'], a: 0, w: 'Frische Croissants …' },
    { q: 'Was ist das erste Be, das vorgezeichnet wird?', o: ['b', 'es', 'as'], a: 0, w: 'b – es – as – des …' },
    { q: 'Welche Moll-Tonart hat dieselben Vorzeichen wie D-Dur?', o: ['h-Moll', 'd-Moll', 'a-Moll'], a: 0, w: 'Innen im Kreis.' }
  ] });

/* ---------- 2/4- und 6/8-Takt ---------- */
LESSONS.l18 = () => { const inst = ins();
  const polka = { l: 'Polka im 2/4-Takt', f: t => { const b = 0.36; for (let i = 0; i < 16; i++) { if (i % 2 === 0) I('bass', i % 4 ? 43 : 36, t + i * b, b * 0.8); else chord('piano', [64, 67, 72], t + i * b, b * 0.5, 0.5); } [[72, 1], [76, 1], [79, 2], [77, 1], [74, 1], [71, 2], [72, 1], [74, 1], [76, 2], [72, 4]].reduce((x, [m, l]) => { I(inst, m, t + x * b, l * b * 0.9, 0.7); return x + l; }, 0); return 16 * b + 0.6; } };
  const six = { l: 'Lied im 6/8-Takt', f: t => { const e = 0.22; for (let i = 0; i < 24; i++) { if (i % 3 === 0) P(i % 6 ? 'holzblock' : 'handtrommel', t + i * e, i % 6 ? 0.6 : 1); } [[67, 2], [69, 1], [67, 2], [65, 1], [64, 3], [60, 3], [62, 2], [64, 1], [65, 2], [62, 1], [60, 6]].reduce((x, [m, l]) => { I(inst, m, t + x * e, l * e * 0.95, 0.75); return x + l; }, 0); return 24 * e + 0.6; } };
  return { t: TITLES().l18,
  pages: [
    { h: 'Der 2/4-Takt', x: p('Der <b>2/4-Takt</b> hat zwei Viertel pro Takt: <b>1</b> – 2 | <b>1</b> – 2. Er klingt wie Gehen oder Marschieren: links – rechts.',
      'Viele Polkas, Märsche und Kinderlieder stehen im 2/4-Takt.'),
      fig: rStaff('q q | e e q | h', { time: [2, 4], w: 300, end: true }), snd: [polka, accSnd('Zählen: 1 2', 8, 2, 100)] },
    { h: 'Der 6/8-Takt', x: p('Im <b>6/8-Takt</b> hat jeder Takt <b>sechs Achtel</b>. Man zählt „<b>1</b> 2 3 <b>4</b> 5 6“. Betont sind die 1 und (etwas schwächer) die 4.',
      'Gefühlt hat der 6/8-Takt also <b>zwei große Schläge</b>, die jeweils in drei Teile geteilt sind. Das klingt schaukelnd – wie ein Boot auf Wellen oder ein Pferd im Galopp.'),
      fig: rStaff('e e e e e e | q. q.', { time: [6, 8], w: 330, labs: ['1', '2', '3', '4', '5', '6', '1', '4'], step: 30 }), snd: [six, { l: 'Zählen: 1 2 3 4 5 6', f: t => { for (let i = 0; i < 12; i++) P(i % 3 ? 'click' : 'clickA', t + i * 0.25, i % 6 ? 0.6 : 1); return 3.3; } }] },
    { h: 'Zweier oder Dreier?', x: p('2/4 und 6/8 haben beide zwei Hauptschläge. Der Unterschied: Im 2/4-Takt wird jeder Schlag in <b>zwei</b> Teile geteilt (1 und 2 und), im 6/8-Takt in <b>drei</b> (1 2 3 4 5 6).') + box('Merke: 2/4 = zwei Viertel (1 – 2), z. B. Polka und Marsch. 6/8 = sechs Achtel (1 2 3 4 5 6), betont 1 und 4, klingt schaukelnd. Unten steht der Notenwert: 4 = Viertel, 8 = Achtel.'),
      fig: '', snd: [polka, six] }
  ],
  quiz: [
    { q: 'Wie viele Viertel hat ein 2/4-Takt?', o: ['2', '4', '3'], a: 0, w: 'Zwei Viertel.' },
    { q: 'Wie viele Achtel hat ein 6/8-Takt?', o: ['6', '8', '3'], a: 0, w: 'Sechs Achtel.' },
    { q: 'Welche Zählzeiten sind im 6/8-Takt betont?', o: ['1 und 4', '1 und 3', 'alle gleich'], a: 0, w: '1 2 3 4 5 6.' },
    { q: 'Was bedeutet die 8 unten in 6/8?', o: ['Ein Schlag ist eine Achtel', 'Es gibt 8 Takte', '8 Schläge pro Takt'], a: 0, w: 'Unten = Notenwert.' },
    { q: 'Wie klingt ein 6/8-Takt oft?', o: ['schaukelnd, wiegend', 'wie ein Marsch', 'ganz ohne Rhythmus'], a: 0, w: 'Zwei Schläge, je dreigeteilt.' },
    { q: 'Welcher Tanz steht oft im 2/4-Takt?', o: ['Polka', 'Walzer', 'Menuett'], a: 0, w: 'Polka – schnell und hüpfend.' },
    { q: 'Hör zu: 2/4 oder 6/8?', snd: six, o: ['6/8 (schaukelnd)', '2/4 (marschierend)'], a: 0, w: 'Jeder Schlag dreigeteilt – 6/8.' }
  ] }; };

/* ---------- Der Auftakt ---------- */
LESSONS.l19 = () => { const inst = ins();
  return { t: TITLES().l19,
  pages: [
    { h: 'Ein Lied fängt vor der 1 an', x: p('Viele Lieder beginnen nicht auf der betonten 1, sondern schon <b>vorher</b> – mit einem oder mehreren Tönen. Diesen unvollständigen ersten Takt nennt man <b>Auftakt</b>.',
      'Sprich mal: „Der <b>Mond</b> ist auf-ge-<b>gan</b>-gen.“ Das „Der“ kommt vor der Betonung – es ist ein Auftakt.'),
      fig: rStaff('q | q q q q | h h', { time: [4, 4], w: 330, labs: ['Der', 'Mond', 'ist', 'auf', 'ge', 'gan', 'gen'] }), snd: [S.seq('Der Mond ist aufgegangen', inst, [[60, 1], [60, 1], [62, 1], [60, 1], [65, 1], [64, 2], [null, 2]], 90)] },
    { h: 'Der Schlusstakt ergänzt den Auftakt', x: p('Beim Auftakt fehlen im ersten Takt Schläge. Dafür ist der <b>letzte Takt</b> meistens genau um diese Schläge <b>kürzer</b>. Auftakt + Schlusstakt ergeben zusammen einen vollen Takt.',
      'Beim Zählen sagst du vor dem Auftakt leise die fehlenden Zahlen: „(1 2 3) <b>4</b> | <b>1</b> 2 3 4“.') + box('Merke: Auftakt = unvollständiger Takt am Anfang, das Lied beginnt vor der 1. Der Schlusstakt ist entsprechend kürzer. Beim Einzählen die fehlenden Schläge mitdenken.'),
      fig: rStaff('q | h h | h. ||', { time: [4, 4], w: 300, labs: ['4', '1', '3', '1'] }).replace('||', ''), snd: [{ l: 'Einzählen mit Auftakt', f: t => { const b = 0.6; ['clickA', 'click', 'click'].forEach((k, i) => P(k, t + i * b)); I(inst, 67, t + 3 * b, b * 0.9); I(inst, 72, t + 4 * b, b * 1.9); I(inst, 71, t + 6 * b, b * 1.9); I(inst, 72, t + 8 * b, b * 2.8); return 11.5 * b; } }] }
  ],
  quiz: [
    { q: 'Was ist ein Auftakt?', o: ['ein unvollständiger Takt am Anfang', 'der lauteste Takt', 'das Ende des Liedes'], a: 0, w: 'Das Lied beginnt vor der 1.' },
    { q: 'Auf welcher Zählzeit beginnt ein Lied mit einem Viertel-Auftakt im 4/4-Takt?', o: ['auf der 4', 'auf der 1', 'auf der 2'], a: 0, w: 'Die 4 kommt direkt vor der 1.' },
    { q: 'Was passiert mit dem letzten Takt?', o: ['Er ist um die Auftakt-Schläge kürzer', 'Er ist doppelt so lang', 'Er fällt weg'], a: 0, w: 'Auftakt + Schlusstakt = ein voller Takt.' },
    { q: 'Wo liegt bei „Der Mond ist aufgegangen“ der Auftakt?', o: ['auf „Der“', 'auf „Mond“', 'auf „gangen“'], a: 0, w: 'Die Betonung liegt auf „Mond“.' },
    { q: 'Wie zählt man einen Viertel-Auftakt im 4/4-Takt ein?', o: ['(1 2 3) 4 | 1', '1 2 3 4 | 1', '4 3 2 1'], a: 0, w: 'Die fehlenden Schläge denkt man mit.' }
  ] }; };

/* ---------- Synkopen und Triolen ---------- */
LESSONS.l20 = () => ({ t: TITLES().l20,
  pages: [
    { h: 'Die Synkope', x: p('Normalerweise sind die Zählzeiten 1, 2, 3, 4 betont. Bei einer <b>Synkope</b> wird ein Ton <b>zwischen</b> den Zählzeiten betont – auf dem „und“ – und klingt in die nächste Zählzeit hinein.',
      'Das klingt „verschoben“ und spannend. In Pop, Jazz, Latin und Rock gibt es ganz viele Synkopen.'),
      fig: rStaff('e q e q q', { time: [4, 4], w: 300, labs: ['1', '+ (2)', '+', '3', '4'] }), snd: [rSnd('Synkope: ti – ta – ti', 'e q e q q', 80), rSnd('Zum Vergleich ohne Synkope', 'e e q q q', 80)] },
    { h: 'Die Triole', x: p('Eine <b>Triole</b> teilt einen Schlag in <b>drei</b> gleiche Teile statt in zwei. Über den drei Noten steht eine kleine <b>3</b>.',
      'Achteltriolen sprichst du „<b>tri-o-le</b>“ oder „<b>Ana-nas</b>“. Drei Triolen-Achtel sind genau so lang wie eine Viertel.') + box('Merke: Synkope = Betonung zwischen den Zählzeiten (auf „und“), klingt verschoben. Triole = drei Noten in der Zeit von zwei, mit einer 3 darüber („tri-o-le“).'),
      fig: rStaff('q t t t q t t t', { time: [4, 4], w: 330, labs: ['ta', 'tri', 'o', 'le', 'ta', 'tri', 'o', 'le'], step: 30 }).replace('</svg>', '<text class="th-lab2" x="132" y="18" text-anchor="middle">3</text><text class="th-lab2" x="282" y="18" text-anchor="middle">3</text></svg>'),
      snd: [rSnd('ta – tri-o-le – ta – tri-o-le', 'q t t t q t t t', 70), rSnd('Zum Vergleich: ti-ti', 'q e e q e e', 70)] }
  ],
  quiz: [
    { q: 'Was ist eine Synkope?', o: ['eine Betonung zwischen den Zählzeiten', 'eine sehr lange Pause', 'ein Taktwechsel'], a: 0, w: 'Auf dem „und“ betont.' },
    { q: 'Wie klingt eine Synkope?', o: ['verschoben, spannend', 'ganz gleichmäßig', 'ganz leise'], a: 0, w: 'Typisch für Pop und Jazz.' },
    { q: 'Was ist eine Triole?', o: ['drei Noten in der Zeit von zwei', 'drei Takte', 'ein Instrument'], a: 0, w: 'Mit einer 3 darüber.' },
    { q: 'Wie viele Triolen-Achtel passen in eine Viertel?', o: ['3', '2', '4'], a: 0, w: 'tri-o-le = 1 Schlag.' },
    { q: 'Was steht über einer Triole?', o: ['eine kleine 3', 'ein Punkt', 'ein Bogen mit 2'], a: 0, w: 'Die 3 zeigt die Dreiteilung.' },
    { q: 'Hör zu: Triole oder zwei Achtel?', snd: rSnd('Anhören', 't t t t t t t t t t t t', 70), o: ['Triolen (dreigeteilt)', 'Achtel (zweigeteilt)'], a: 0, w: 'tri-o-le, tri-o-le …' }
  ] });

/* ---------- Formen ---------- */
const formFig = (parts, cols) => `<div class="th-form">${parts.map(p => `<span style="background:${(cols || {})[p[0]] || ({ A: '#6a3fa0', B: '#e0457b', C: '#178a4a', D: '#c98a00' })[p[0]] || '#2f6fb5'}">${p}</span>`).join('')}</div>`;
LESSONS.l35 = () => { const inst = ins(), A = [[67, 1], [64, 1], [65, 1], [67, 1], [69, 2], [67, 2]], B = [[72, 1], [71, 1], [69, 1], [67, 1], [65, 2], [64, 2]], C = [[60, 0.5], [62, 0.5], [64, 0.5], [65, 0.5], [67, 1], [60, 1], [62, 2], [60, 2]];
  const form = (l, seq) => S.seq(l, inst, seq.flat(), 140);
  return { t: TITLES().l35,
  pages: [
    { h: 'Wiederholung und Kontrast', x: p('Musikstücke sind gebaut wie Häuser: aus Teilen, die sich <b>wiederholen</b> oder sich <b>abwechseln</b>. Gleiche Teile bekommen den gleichen Buchstaben, neue Teile einen neuen.',
      'Die <b>dreiteilige Liedform A – B – A</b>: ein Teil, ein anderer Teil, dann wieder der erste. So sind viele Volkslieder und kurze Stücke gebaut.'),
      fig: formFig(['A', 'B', 'A']), snd: [form('A – B – A', [A, B, A])] },
    { h: 'Das Rondo', x: p('Beim <b>Rondo</b> kehrt ein Teil immer wieder zurück, dazwischen kommen neue Teile: <b>A – B – A – C – A</b>. Der Teil A heißt <b>Refrain</b> (oder Ritornell), die anderen Teile heißen <b>Couplets</b>.'),
      fig: formFig(['A', 'B', 'A', 'C', 'A']), snd: [form('A – B – A – C – A', [A, B, A, C, A])] },
    { h: 'Strophe und Refrain', x: p('Lieder und Popsongs bestehen oft aus <b>Strophen</b> (gleiche Melodie, neuer Text) und dem <b>Refrain</b> (gleiche Melodie, gleicher Text).',
      'Im Pop gibt es noch mehr Teile: <b>Intro</b> (Einleitung), <b>Strophe</b> (engl. Verse), <b>Pre-Chorus</b> (Überleitung), <b>Refrain</b> (engl. Chorus), <b>Bridge</b> (neuer Teil zur Abwechslung) und <b>Outro</b> (Schluss).') + box('Merke: Gleiche Teile = gleicher Buchstabe. Liedform A – B – A. Rondo A – B – A – C – A. Popsong: Intro – Strophe – Refrain – Strophe – Refrain – Bridge – Refrain – Outro.'),
      fig: formFig(['Intro', 'Strophe', 'Refrain', 'Strophe', 'Refrain', 'Bridge', 'Refrain', 'Outro'], { I: '#888', S: '#2f6fb5', R: '#e0457b', B: '#c98a00', O: '#888' }), snd: [] }
  ],
  quiz: [
    { q: 'Was bedeutet A – B – A?', o: ['Teil A, ein anderer Teil B, dann wieder A', 'drei gleiche Teile', 'drei verschiedene Teile'], a: 0, w: 'Dreiteilige Liedform.' },
    { q: 'Wie ist ein Rondo gebaut?', o: ['A – B – A – C – A', 'A – A – A', 'A – B – C – D'], a: 0, w: 'A kehrt immer wieder.' },
    { q: 'Was ist beim Refrain gleich?', o: ['Melodie und Text', 'nur die Melodie', 'gar nichts'], a: 0, w: 'Strophe: neuer Text, Refrain: gleicher Text.' },
    { q: 'Was ist eine Bridge im Popsong?', o: ['ein neuer Teil zur Abwechslung', 'der Anfang', 'eine Pause'], a: 0, w: 'Meist vor dem letzten Refrain.' },
    { q: 'Wie heißt die Einleitung eines Songs?', o: ['Intro', 'Outro', 'Bridge'], a: 0, w: 'Intro = Einleitung, Outro = Schluss.' },
    { q: 'Hör zu: Welche Form?', snd: form('Anhören', [A, B, A]), o: ['A – B – A', 'A – A – B', 'A – B – C'], a: 0, w: 'Der Anfang kam am Ende wieder.' }
  ] }; };

/* ---------- Wiederholungszeichen und Wegweiser ---------- */
function repFig(kind) {
  const W = 340, y0 = 30, L = (x, w) => `<line class="th-l" x1="${x}" x2="${x}" y1="${y0}" y2="${y0 + 40}" ${w ? `style="stroke-width:${w}"` : ''}/>`, dots = x => `<circle class="th-f" cx="${x}" cy="${y0 + 15}" r="2.6"/><circle class="th-f" cx="${x}" cy="${y0 + 25}" r="2.6"/>`;
  let ex = '';
  if (kind === 'rep') ex = L(64, 4) + L(70) + dots(77) + dots(W - 30) + L(W - 22) + L(W - 16, 4);
  if (kind === 'volta') ex = L(64, 4) + L(70) + dots(77) + `<path class="th-st" d="M150 22 V12 H245 V22"/><text class="th-lab2" x="155" y="24">1.</text>` + dots(237) + L(244) + L(250, 4) + `<path class="th-st" d="M252 22 V12 H330"/><text class="th-lab2" x="258" y="24">2.</text>`;
  return staff({ w: W, h: 96, clef: 'g', notes: kind === 'volta' ? [{ n: 'e4', x: 100 }, { n: 'g4', x: 130 }, { n: 'a4', x: 175 }, { n: 'g4', x: 210 }, { n: 'f4', x: 280 }, { n: 'c4', d: 'h', x: 310 }] : [{ n: 'c4', x: 100 }, { n: 'e4', x: 150 }, { n: 'g4', x: 200 }, { n: 'e4', x: 250 }, { n: 'c4', d: 'h', x: 295 }], extra: ex, aria: kind === 'volta' ? 'Wiederholung mit 1. und 2. Klammer' : 'Wiederholungszeichen' });
}
LESSONS.l34 = () => { const inst = ins();
  return { t: TITLES().l34,
  pages: [
    { h: 'Das Wiederholungszeichen', x: p('Damit man nicht alles zweimal aufschreiben muss, gibt es <b>Wiederholungszeichen</b>: ein Doppelstrich mit <b>zwei Punkten</b>. Alles zwischen ‖: und :‖ wird <b>zweimal</b> gespielt.',
      'Fehlt das Anfangszeichen, wiederholt man von ganz vorne.'),
      fig: repFig('rep'), snd: [S.seq('Zweimal gespielt', inst, [[60, 1], [64, 1], [67, 1], [64, 1], [60, 2], [60, 1], [64, 1], [67, 1], [64, 1], [60, 2]], 120)] },
    { h: 'Erste und zweite Klammer', x: p('Manchmal ist nur das <b>Ende</b> bei der Wiederholung anders. Dann gibt es <b>Klammern</b> (Volten): Beim ersten Mal spielst du die <b>1. Klammer</b> und wiederholst. Beim zweiten Mal springst du über die 1. Klammer und spielst gleich die <b>2. Klammer</b>.'),
      fig: repFig('volta'), snd: [S.seq('1. Klammer, dann 2. Klammer', inst, [[64, 1], [67, 1], [69, 1], [67, 2], [64, 1], [67, 1], [65, 1], [60, 2]], 120)] },
    { h: 'D.C., D.S., Fine und Coda', x: p('Für größere Sprünge gibt es italienische Wegweiser:',
      '<b>D.C. al Fine</b> (Da Capo) = „vom Kopf“: zurück zum Anfang und bis <b>Fine</b> (Ende) spielen.',
      '<b>D.S. al Fine</b> (Dal Segno) = zurück zum Zeichen <b>𝄋</b> (Segno) und bis Fine.',
      '<b>Coda</b> 𝄌 = Schlussteil: Beim Zeichen „to Coda“ springst du zum Coda-Zeichen.') + box('Merke: ‖: :‖ = Wiederholung. 1./2. Klammer = beim 2. Mal die 1. Klammer überspringen. D.C. = von vorne, D.S. = vom Zeichen 𝄋, Fine = Ende, Coda 𝄌 = Schlussteil.'),
      fig: `<div class="th-dyn"><span>D.C.</span><span>D.S.</span><span>Fine</span><span>𝄋</span><span>𝄌</span></div>`, snd: [] }
  ],
  quiz: [
    { q: 'Was bedeuten die Zeichen ‖: und :‖?', o: ['Alles dazwischen zweimal spielen', 'Pause machen', 'leiser werden'], a: 0, w: 'Wiederholungszeichen.' },
    { q: 'Was machst du beim 2. Durchgang mit der 1. Klammer?', o: ['überspringen und die 2. Klammer spielen', 'nochmal spielen', 'ganz aufhören'], a: 0, w: '1. Klammer nur beim ersten Mal.' },
    { q: 'Was bedeutet „D.C. al Fine“?', o: ['von vorne bis Fine', 'vom Zeichen bis zum Schluss', 'ganz leise'], a: 0, w: 'Da Capo = vom Kopf.' },
    { q: 'Was bedeutet „Fine“?', o: ['Ende', 'fein spielen', 'schneller'], a: 0, w: 'Fine = Ende.' },
    { q: 'Was bedeutet „D.S.“?', o: ['zurück zum Zeichen 𝄋', 'zurück zum Anfang', 'doppelt so schnell'], a: 0, w: 'Dal Segno = vom Zeichen.' },
    { q: 'Was ist die Coda?', o: ['ein Schlussteil', 'ein Notenschlüssel', 'ein Instrument'], a: 0, w: 'Coda = Schwanz, Schlussteil.' }
  ] }; };

/* ---------- Artikulation ---------- */
LESSONS.l33 = () => { const inst = AR() === 'drum' ? 'xylo' : ins(), m = AR() === 'band' ? 57 : 67;
  const art = (l, kind) => ({ l, f: t => { const ns = [0, 2, 4, 5, 7, 5, 4, 2], b = 0.36; ns.forEach((x, i) => { const d = kind === 'stacc' ? b * 0.25 : kind === 'leg' ? b * 1.05 : kind === 'ten' ? b * 0.98 : b * 0.7, v = kind === 'acc' ? (i % 4 === 0 ? 1.4 : 0.45) : 0.8; I(inst, m + x - (AR() === 'band' ? 0 : 0), t + i * b, d, v); }); if (kind === 'ferm') I(inst, m, t + 8 * b, 2.2, 0.8); return 8 * b + (kind === 'ferm' ? 2.6 : 0.6); } });
  const sym = (s, lab) => `<figure class="th-ic">${staff({ w: 110, notes: [{ s: 3, d: 'q', x: 55, up: false }], extra: s })}<figcaption>${lab}</figcaption></figure>`;
  return { t: TITLES().l33,
  pages: [
    { h: 'Wie wird ein Ton gespielt?', x: p('<b>Artikulation</b> heißt: <b>wie</b> ein Ton gespielt oder gesungen wird – kurz oder lang, getrennt oder gebunden, betont oder nicht. Dafür gibt es kleine Zeichen über oder unter den Noten.'),
      fig: row(sym('<circle class="th-f" cx="49" cy="38" r="2.6"/>', 'staccato'), sym('<path d="M44 26 Q70 14 96 26" stroke="currentColor" stroke-width="2" fill="none"/>', 'legato'), sym('<path class="th-st" d="M42 22 L58 27 L42 32"/>', 'Akzent'), sym('<line class="th-st" x1="42" x2="58" y1="28" y2="28"/>', 'tenuto')),
      snd: [art('ohne Zeichen', 'norm')] },
    { h: 'Staccato und legato', x: p('<b>Staccato</b> (Punkt über oder unter der Note) = <b>kurz und getrennt</b>, wie hüpfende Bälle.',
      '<b>Legato</b> (Bogen über mehreren Noten) = <b>gebunden</b>, die Töne gehen ohne Lücke ineinander über – wie eine Wellenbewegung.'),
      fig: '', snd: [art('staccato', 'stacc'), art('legato', 'leg')] },
    { h: 'Akzent, Tenuto und Fermate', x: p('<b>Akzent</b> &gt; = diesen Ton <b>betonen</b> (lauter anspielen).', '<b>Tenuto</b> – (ein kleiner Strich) = den Ton <b>voll aushalten</b>, etwas breiter.',
      '<b>Fermate</b> 𝄐 = hier den Ton <b>länger aushalten</b>, als er eigentlich dauert – oft am Ende. Der Dirigent zeigt, wann es weitergeht.') + box('Merke: staccato (Punkt) = kurz, legato (Bogen) = gebunden, Akzent (&gt;) = betont, tenuto (–) = voll aushalten, Fermate (𝄐) = länger halten.'),
      fig: '<div class="th-dyn"><span>&gt;</span><span>–</span><span>𝄐</span></div>', snd: [art('Akzente', 'acc'), art('Mit Fermate am Schluss', 'ferm')] }
  ],
  quiz: [
    { q: 'Was bedeutet ein Punkt über oder unter einer Note?', o: ['staccato – kurz', 'länger halten', 'lauter'], a: 0, w: 'Staccato = kurz und getrennt.' },
    { q: 'Was bedeutet legato?', o: ['gebunden, ohne Lücke', 'kurz und getrennt', 'sehr laut'], a: 0, w: 'Legato = gebunden.' },
    { q: 'Was bedeutet das Zeichen &gt; über einer Note?', o: ['Akzent – betonen', 'leiser werden', 'Pause'], a: 0, w: 'Akzent.' },
    { q: 'Was macht man bei einer Fermate?', o: ['den Ton länger aushalten', 'schneller spielen', 'aufhören zu spielen'], a: 0, w: 'Fermate = länger halten.' },
    { q: 'Was bedeutet tenuto?', o: ['den Ton voll aushalten', 'ganz kurz', 'ganz leise'], a: 0, w: 'Ein kleiner Strich.' },
    { q: 'Hör zu: staccato oder legato?', snd: art('Anhören', 'stacc'), o: ['staccato', 'legato'], a: 0, w: 'Kurz und getrennt.' },
    { q: 'Hör zu: staccato oder legato?', snd: art('Anhören', 'leg'), o: ['legato', 'staccato'], a: 0, w: 'Gebunden.' }
  ] }; };

/* ---------- Streich- und Zupfinstrumente ---------- */
LESSONS.l44 = () => ({ t: TITLES().l44,
  pages: [
    { h: 'Die Streichinstrumente', x: p('Zur Familie der Streicher gehören (von hoch nach tief) <b>Violine</b> (Geige), <b>Viola</b> (Bratsche), <b>Violoncello</b> (Cello) und <b>Kontrabass</b>. Geige und Bratsche hält man unter dem Kinn, Cello und Kontrabass stehen auf dem Boden.',
      'Die Saiten werden mit einem <b>Bogen</b> aus Pferdehaar gestrichen. Der hohle Holzkörper verstärkt den Klang.'),
      fig: row(icon('violin', 'Violine', 48), icon('violin', 'Viola', 56), icon('violin', 'Cello', 70), icon('violin', 'Kontrabass', 84)),
      snd: [S.seq('Violine', 'violin', [[76, 1], [79, 1], [84, 2]], 90), S.seq('Viola', 'violin', [[64, 1], [67, 1], [72, 2]], 90), S.seq('Cello', 'cello', [[48, 1], [52, 1], [55, 2]], 90), S.seq('Kontrabass', 'cello', [[33, 1], [36, 1], [40, 2]], 90)] },
    { h: 'Arco, pizzicato, vibrato', x: p('<b>Arco</b> = mit dem Bogen streichen (lange, singende Töne).', '<b>Pizzicato</b> (pizz.) = die Saiten mit dem Finger <b>zupfen</b> (kurze, tupfende Töne).', '<b>Vibrato</b> = die Finger der linken Hand bewegen sich leicht hin und her. Der Ton wird lebendiger und „schwingt“.'),
      fig: '', snd: [S.seq('arco (gestrichen)', 'violin', [[67, 1], [71, 1], [74, 2]], 80), S.seq('pizzicato (gezupft)', 'harp', [[67, 1], [71, 1], [74, 2]], 80), { l: 'mit Vibrato', f: t => { const c = ctx(), o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = mf(74); lfo.frequency.value = 5.5; lg.gain.value = 6; lfo.connect(lg); lg.connect(o.frequency); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2500; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.08, t + 0.15); g.gain.setValueAtTime(0.08, t + 1.8); g.gain.linearRampToValueAtTime(0.0001, t + 2.2); o.connect(f); f.connect(g); g.connect(out()); o.start(t); lfo.start(t); o.stop(t + 2.3); lfo.stop(t + 2.3); return 2.6; } }] },
    { h: 'Die Zupfinstrumente', x: p('Bei <b>Zupfinstrumenten</b> werden die Saiten mit den Fingern oder einem Plektrum gezupft: <b>Gitarre</b>, <b>Harfe</b>, <b>Zither</b> (typisch für Bayern und die Alpen), <b>Mandoline</b>, <b>Ukulele</b> und die <b>Saz</b> (Langhalslaute aus der Türkei).',
      'Die Harfe hat die meisten Saiten – eine Konzertharfe etwa 47!') + box('Merke: Streicher (hoch → tief): Violine, Viola, Violoncello, Kontrabass. arco = gestrichen, pizzicato = gezupft, vibrato = Ton schwingt. Zupfinstrumente: Gitarre, Harfe, Zither, Mandoline, Ukulele, Saz.'),
      fig: row(icon('guitar', 'Gitarre'), icon('guitar', 'Ukulele', 44)), snd: [S.seq('Gitarre', 'guitar', [[52, 0.5], [59, 0.5], [64, 0.5], [67, 0.5], [71, 2]], 100), S.seq('Harfe', 'harp', [[60, 0.25], [64, 0.25], [67, 0.25], [72, 0.25], [76, 0.25], [79, 0.25], [84, 2]], 100), S.seq('Mandoline (Tremolo)', 'harp', Array.from({ length: 12 }, () => [76, 0.25]), 100)] }
  ],
  quiz: [
    { q: 'Welches ist das tiefste Streichinstrument?', o: ['Kontrabass', 'Violine', 'Viola'], a: 0, w: 'Von hoch nach tief: Violine, Viola, Cello, Kontrabass.' },
    { q: 'Wie heißt die Bratsche noch?', o: ['Viola', 'Violoncello', 'Violine'], a: 0, w: 'Viola = Bratsche.' },
    { q: 'Was bedeutet pizzicato?', o: ['Saiten mit dem Finger zupfen', 'mit dem Bogen streichen', 'sehr schnell spielen'], a: 0, w: 'pizz. = gezupft.' },
    { q: 'Was bedeutet arco?', o: ['mit dem Bogen streichen', 'zupfen', 'klopfen'], a: 0, w: 'arco = Bogen.' },
    { q: 'Was ist Vibrato?', o: ['der Ton schwingt durch Fingerbewegung', 'ganz leise spielen', 'eine Pause'], a: 0, w: 'Macht den Ton lebendig.' },
    { q: 'Welches Instrument ist ein Zupfinstrument?', o: ['Harfe', 'Cello', 'Trompete'], a: 0, w: 'Die Harfe wird gezupft.' },
    { q: 'Welches Zupfinstrument ist typisch für Bayern?', o: ['Zither', 'Saz', 'Ukulele'], a: 0, w: 'Die Zither.' },
    { q: 'Hör zu: gestrichen oder gezupft?', snd: S.seq('Anhören', 'harp', [[67, 1], [71, 1], [74, 2]], 80), o: ['gezupft (pizzicato)', 'gestrichen (arco)'], a: 0, w: 'Kurze, tupfende Töne.' }
  ] });

/* ---------- Lektion 30 je Bereich ---------- */
LESSONS.l30 = () => ({ drum: l30drum, klav: l30klav, sing: l30sing, blas: l30blas, band: l30band, allg: l30allg }[AR()] || l30allg)();
const songParts = [['Intro', 'x.x.x.x.x.x.x.x.', '................', 'x.......x.......'], ['Strophe', 'x.x.x.x.x.x.x.x.', '....x.......x...', 'x.......x.x.....'], ['Refrain', 'x.x.x.x.x.x.x.x.', '....x.......x...', 'x...x...x...x...']];
function l30drum() { return { t: TITLES().l30, pages: [
  { h: 'Der Song hat Teile – das Schlagzeug zeigt sie', x: p('Ein Schlagzeuger muss wissen, wo im Song er gerade ist. Oft spielt er in der <b>Strophe</b> zurückhaltend (z. B. Hi-Hat geschlossen) und im <b>Refrain</b> kräftiger (Ride- oder Crash-Becken, mehr Bass Drum).',
    'Vor einem neuen Teil kommt oft ein <b>Fill</b> – ein kurzes Zwischenspiel auf Snare und Toms.'),
    fig: formFig(['Intro', 'Strophe', 'Refrain', 'Strophe', 'Refrain'], { I: '#888', S: '#2f6fb5', R: '#e0457b' }), snd: songParts.map(([n, hh, sn, bd]) => S.grid(n, { hh, sn, bd }, 96, 2)) },
  { h: 'Akkordwechsel hören', x: p('Auch die Harmonie hilft beim Zählen: Akkorde wechseln meist am <b>Taktanfang</b>, oft alle 4 oder 8 Takte beginnt ein neuer Teil. Wer die Akkordwechsel hört, verliert sich nicht.') + box('Merke: Strophe ruhiger, Refrain kräftiger. Fill = Übergang zum neuen Teil. Akkorde wechseln meist am Taktanfang, neue Teile oft nach 4 oder 8 Takten.'),
    fig: '', snd: [{ l: 'Beat + Akkorde: C – G – Am – F', f: t => { const st = 60 / 96 / 4; for (let i = 0; i < 64; i++) { if (i % 2 === 0) P('hh', t + i * st, 0.5); if (i % 8 === 4) P('sn', t + i * st); if (i % 8 === 0) P('bd', t + i * st); } ['C', 'G', 'Am', 'F'].forEach((c, k) => chord('epiano', CHM[c].slice(1), t + k * 16 * st, 16 * st * 0.95, 0.5)); return 64 * st + 0.6; } }] }
], quiz: [{ q: 'Wie spielt der Schlagzeuger oft im Refrain?', o: ['kräftiger, mit Becken', 'gar nicht', 'nur mit Besen'], a: 0, w: 'Der Refrain ist der Höhepunkt.' }, { q: 'Was ist ein Fill?', o: ['ein kurzes Zwischenspiel vor einem neuen Teil', 'ein Becken', 'ein langsamer Teil'], a: 0, w: 'Übergang auf Snare und Toms.' }, { q: 'Wann wechseln Akkorde meistens?', o: ['am Taktanfang', 'mitten im Schlag', 'nie'], a: 0, w: 'Auf der 1.' }, { q: 'Nach wie vielen Takten beginnt oft ein neuer Teil?', o: ['nach 4 oder 8 Takten', 'nach 3 Takten', 'nach 1 Takt'], a: 0, w: 'Viele Songs sind in 4er- oder 8er-Gruppen gebaut.' }, { q: 'Wie spielt man oft in der Strophe?', o: ['zurückhaltend', 'so laut wie möglich', 'nur Becken'], a: 0, w: 'Damit der Refrain wirken kann.' }] }; }
function l30klav() { return { t: TITLES().l30, pages: [
  { h: 'Begleiten mit Akkorden', x: p('Mit den drei Hauptstufen kannst du viele Lieder begleiten. Die <b>linke Hand</b> spielt den <b>Grundton</b> im Bass, die <b>rechte Hand</b> den Akkord.',
    'Damit die rechte Hand nicht springen muss, nimmt man <b>nahe Lagen</b>: C (c – e – g), F (c – f – a), G (h – d – g). So bleibt die Hand fast an einer Stelle.'),
    fig: row(...[['C', [60, 64, 67]], ['F', [60, 65, 69]], ['G', [59, 62, 67]]].map(([c, ms]) => `<figure class="th-ic">${keyboard({ from: 57, to: 72, ww: 14, wh: 60, mark: Object.fromEntries(ms.map(m => [m, '#e0457b'])) })}<figcaption>${c}</figcaption></figure>`)),
    snd: [{ l: 'C – F – G – C in naher Lage', f: t => { [[48, [60, 64, 67]], [53, [60, 65, 69]], [43, [59, 62, 67]], [48, [60, 64, 67]]].forEach(([b, ms], i) => { I('piano', b, t + i * 1.1, 1.05); chord('piano', ms, t + i * 1.1, 1.05, 0.7); }); return 5; } }] },
  { h: 'Begleitmuster', x: p('Statt den Akkord nur lang zu halten, kannst du ihn <b>rhythmisch</b> spielen: Bass auf der 1, Akkord auf 2, 3 und 4 (wie ein Marsch) – oder Bass auf 1, Akkord auf 2 und 3 im 3/4-Takt (wie ein Walzer). Oder du spielst die Töne nacheinander: <b>Arpeggio</b>.') + box('Merke: Links Grundton, rechts Akkord. Nahe Lagen: C = c e g, F = c f a, G = h d g. Begleitmuster: Bass – Akkord – Akkord, oder Arpeggio (Töne nacheinander).'),
    fig: '', snd: [{ l: 'Marsch: Bass – Akkord', f: t => { const b = 0.42; [[48, [60, 64, 67]], [53, [60, 65, 69]], [43, [59, 62, 67]], [48, [60, 64, 67]]].forEach(([bs, ms], k) => { I('piano', bs, t + k * 4 * b, b); [1, 2, 3].forEach(j => chord('piano', ms, t + (k * 4 + j) * b, b * 0.6, 0.5)); }); return 16 * b + 0.5; } }, { l: 'Arpeggio', f: t => { const b = 0.2; [[48, 55, 60, 64, 67, 64, 60, 55], [53, 60, 65, 69, 72, 69, 65, 60]].forEach((ar, k) => ar.forEach((m, j) => I('piano', m, t + (k * 8 + j) * b, b * 2, 0.6))); return 16 * b + 0.8; } }] }
], quiz: [{ q: 'Was spielt die linke Hand beim Begleiten meistens?', o: ['den Grundton im Bass', 'die Melodie', 'gar nichts'], a: 0, w: 'Bass = Grundton.' }, { q: 'Was ist eine „nahe Lage“?', o: ['Akkorde so greifen, dass die Hand kaum springt', 'ganz tiefe Töne', 'nur schwarze Tasten'], a: 0, w: 'F als c – f – a.' }, { q: 'Was ist ein Arpeggio?', o: ['Akkordtöne nacheinander', 'alle Töne gleichzeitig', 'eine Pause'], a: 0, w: 'Gebrochener Akkord.' }, { q: 'Welche Töne hat F in naher Lage zu C?', o: ['c – f – a', 'f – a – c', 'f – g – a'], a: 0, w: 'Der Daumen bleibt auf c.' }, { q: 'Wie begleitet man einen Walzer?', o: ['Bass auf 1, Akkord auf 2 und 3', 'Akkord nur auf 4', 'gar nicht'], a: 0, w: 'Bumm – tschak – tschak.' }] }; }
function l30sing() { return { t: TITLES().l30, pages: [
  { h: 'Mehrstimmig singen', x: p('Wenn mehrere Stimmen <b>gleichzeitig verschiedene Töne</b> singen, entsteht <b>Harmonie</b>. Am leichtesten ist der <b>Kanon</b>: Alle singen dieselbe Melodie, aber nacheinander versetzt.',
    'Schwieriger, aber schön: Zwei Stimmen singen im Abstand einer <b>Terz</b> – das klingt besonders warm.'),
    fig: '', snd: [{ l: 'Kanon (2 Stimmen)', f: t => { const mel = [[60, 1], [62, 1], [64, 1], [60, 1], [60, 1], [62, 1], [64, 1], [60, 1], [64, 1], [65, 1], [67, 2], [64, 1], [65, 1], [67, 2]], b = 0.42; let x = 0; mel.forEach(([m, l]) => { I('voice', m, t + x * b, l * b * 0.95, 0.7); x += l; }); x = 0; mel.slice(0, 8).forEach(([m, l]) => { I('voice_o', m, t + (8 + x) * b, l * b * 0.95, 0.55); x += l; }); return 16 * b + 0.6; } }, { l: 'In Terzen', f: t => { [[64, 60], [65, 62], [67, 64], [65, 62], [64, 60]].forEach(([a, c], i) => { I('voice', a, t + i * 0.5, 0.48, 0.65); I('voice_o', c, t + i * 0.5, 0.48, 0.55); }); return 3; } }] },
  { h: 'Die eigene Stimme halten', x: p('Beim mehrstimmigen Singen ist das Schwierigste, bei der eigenen Stimme zu bleiben. Tipps: Hör auf deine <b>Nachbarn aus der gleichen Stimme</b>, nicht auf die anderen. Halte dir ein Ohr leicht zu, um dich selbst besser zu hören. Und: Lerne deine Stimme zuerst allein sicher.') + box('Merke: Harmonie = verschiedene Töne gleichzeitig. Kanon = gleiche Melodie versetzt. Terzen klingen warm. Eigene Stimme: erst allein lernen, auf die eigene Stimmgruppe hören.'),
    fig: '', snd: [S.seq('Oberstimme allein', 'voice', [[64, 1], [65, 1], [67, 1], [65, 1], [64, 2]], 100), S.seq('Unterstimme allein', 'voice_o', [[60, 1], [62, 1], [64, 1], [62, 1], [60, 2]], 100)] }
], quiz: [{ q: 'Was ist ein Kanon?', o: ['dieselbe Melodie, versetzt gesungen', 'ein sehr lautes Lied', 'ein Solo'], a: 0, w: 'Alle singen dasselbe, aber nacheinander.' }, { q: 'Welcher Abstand klingt beim zweistimmigen Singen besonders warm?', o: ['die Terz', 'die Sekunde', 'die Septime'], a: 0, w: 'Terzen klingen warm.' }, { q: 'Was hilft, bei der eigenen Stimme zu bleiben?', o: ['auf die eigene Stimmgruppe hören', 'besonders laut singen', 'die anderen nachmachen'], a: 0, w: 'Und die Stimme erst allein lernen.' }, { q: 'Was entsteht, wenn verschiedene Töne gleichzeitig klingen?', o: ['Harmonie', 'Rhythmus', 'Tempo'], a: 0, w: 'Zusammenklang.' }, { q: 'Wie lernt man eine neue Chorstimme am besten?', o: ['erst allein, dann mit den anderen', 'gleich mit allen zusammen', 'nur zuhören'], a: 0, w: 'Erst sicher, dann zusammen.' }] }; }
function l30blas() { return { t: TITLES().l30, pages: [
  { h: 'Harmonie im Bläsersatz', x: p('Im Blasorchester und in der Bläserklasse spielen nicht alle die Melodie. Die Stimmen sind verteilt: <b>Melodie</b> (oft Trompete, Klarinette, Flöte), <b>Begleitung</b> mit Akkordtönen (Tenorhorn, Altsaxophon, Horn) und <b>Bass</b> (Tuba, Posaune, Bariton).',
    'Zusammen ergeben die Töne einen Akkord – jedes Instrument spielt einen Teil davon.'),
    fig: '', snd: [{ l: 'Bläsersatz', f: t => { const b = 0.5; [[70, 65, 62, 46], [72, 65, 63, 51], [70, 65, 62, 53], [70, 65, 62, 46]].forEach(([s, a, t2, bs], i) => { I('trumpet', s, t + i * 2 * b, 2 * b * 0.95, 0.7); I('sax', a, t + i * 2 * b, 2 * b * 0.95, 0.5); I('horn', t2, t + i * 2 * b, 2 * b * 0.95, 0.5); I('tuba', bs - 12, t + i * 2 * b, 2 * b * 0.95, 0.8); }); return 8 * b + 0.6; } }, S.seq('nur Melodie', 'trumpet', [[70, 2], [72, 2], [70, 2], [70, 2]], 120)] },
  { h: 'Aufeinander hören', x: p('Damit ein Akkord schön klingt, müssen alle <b>sauber intonieren</b> (genau die richtige Tonhöhe treffen) und <b>gleich laut</b> sein. Die Melodie darf etwas herausklingen, die Begleitung bleibt etwas zurück. Lange Akkorde zum Einspielen („Choräle“) trainieren genau das.') + box('Merke: Bläsersatz = Melodie, Begleitung (Akkordtöne) und Bass. Jeder spielt einen Teil des Akkords. Sauber intonieren, Lautstärke abstimmen, aufeinander hören.'),
    fig: '', snd: [{ l: 'Sauber gestimmt', f: t => { [58, 62, 65].forEach(m => I('horn', m, t, 2, 0.6)); return 2.4; } }, { l: 'Verstimmt (ein Ton zu hoch)', f: t => { [58, 62].forEach(m => I('horn', m, t, 2, 0.6)); I('horn', 65.4, t, 2, 0.6); return 2.4; } }] }
], quiz: [{ q: 'Welche Instrumente spielen im Bläsersatz oft den Bass?', o: ['Tuba und Posaune', 'Querflöte und Klarinette', 'Trompete'], a: 0, w: 'Die tiefen Blechbläser.' }, { q: 'Was bedeutet „sauber intonieren“?', o: ['genau die richtige Tonhöhe treffen', 'sehr laut spielen', 'schnell spielen'], a: 0, w: 'Sonst schwebt der Akkord.' }, { q: 'Was spielt die Begleitung im Bläsersatz?', o: ['Akkordtöne', 'nur Pausen', 'immer die Melodie'], a: 0, w: 'Zusammen ein Akkord.' }, { q: 'Wozu spielt man Choräle zum Einspielen?', o: ['um sauberes Zusammenspiel zu üben', 'um schneller zu werden', 'als Pause'], a: 0, w: 'Lange Akkorde, aufeinander hören.' }, { q: 'Hör zu: sauber oder verstimmt?', snd: { l: 'Anhören', f: t => { [58, 62].forEach(m => I('horn', m, t, 2, 0.6)); I('horn', 65.4, t, 2, 0.6); return 2.4; } }, o: ['verstimmt', 'sauber'], a: 0, w: 'Ein Ton war zu hoch – es „schwebt“.' }] }; }
function l30band() { return { t: TITLES().l30, pages: [
  { h: 'Akkordfolgen in Songs', x: p('Viele Popsongs benutzen nur <b>vier Akkorde</b>, die sich immer wiederholen. Die berühmteste Folge ist <b>I – V – vi – IV</b>, in C-Dur: <b>C – G – Am – F</b>. Hunderte bekannte Songs klingen danach!',
    'Eine andere beliebte Folge: <b>vi – IV – I – V</b> (Am – F – C – G).'),
    fig: `<div class="th-chart">${['C', 'G', 'Am', 'F'].map(c => `<span>${c}</span>`).join('')}</div>`, snd: [prog('C – G – Am – F', ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F'], 'guitar', 0.9), prog('Am – F – C – G', ['Am', 'F', 'C', 'G'], 'guitar', 0.9)] },
  { h: 'Transponieren mit Stufen', x: p('Wenn man Akkorde als <b>Stufen</b> denkt (I, IV, V, vi), kann man einen Song ganz leicht in eine andere Tonart <b>transponieren</b> – zum Beispiel, wenn er für den Sänger zu hoch ist. In G-Dur heißt I – V – vi – IV: <b>G – D – Em – C</b>.') + box('Merke: I – V – vi – IV (C – G – Am – F) ist die bekannteste Pop-Akkordfolge. Mit Stufen kann man transponieren: In G-Dur G – D – Em – C. Kleine römische Zahl = Mollakkord.'),
    fig: `<div class="th-chart">${['G', 'D', 'Em', 'C'].map(c => `<span>${c}</span>`).join('')}</div>`, snd: [prog('G – D – Em – C', ['C', 'G', 'Am', 'F'].map(c => c), 'guitar', 0.9)] }
], quiz: [{ q: 'Wie heißt die bekannteste Pop-Akkordfolge in C-Dur?', o: ['C – G – Am – F', 'C – D – E – F', 'Am – Bm – Cm – Dm'], a: 0, w: 'I – V – vi – IV.' }, { q: 'Was bedeutet „vi“ (klein geschrieben)?', o: ['Mollakkord auf der 6. Stufe', 'Durakkord auf der 6. Stufe', '6-mal spielen'], a: 0, w: 'In C-Dur: Am.' }, { q: 'Was heißt transponieren?', o: ['in eine andere Tonart versetzen', 'schneller spielen', 'die Form ändern'], a: 0, w: 'Gleiche Stufen, andere Akkorde.' }, { q: 'Wie heißt I – V – vi – IV in G-Dur?', o: ['G – D – Em – C', 'G – C – D – Em', 'C – G – Am – F'], a: 0, w: 'g a h c d e: I = G, V = D, vi = Em, IV = C.' }, { q: 'Warum transponiert man einen Song?', o: ['z. B. damit er für den Sänger passt', 'damit er kürzer wird', 'damit er Moll wird'], a: 0, w: 'Höher oder tiefer.' }] }; }
function l30allg() { return { t: TITLES().l30, pages: [
  { h: 'Melodie und Begleitung', x: p('In den meisten Musikstücken gibt es eine <b>Melodie</b> (die man mitsingen kann) und eine <b>Begleitung</b>, die sie trägt: Akkorde, Bass und Rhythmus. Die Melodie steht im Vordergrund, die Begleitung im Hintergrund – wie Hauptperson und Kulisse im Theater.'),
    fig: '', snd: [S.seq('nur Melodie', 'flute', [[72, 1], [74, 1], [76, 2], [74, 1], [72, 1], [71, 2], [72, 4]], 110), { l: 'Melodie mit Begleitung', f: t => { const b = 60 / 110; [[72, 1], [74, 1], [76, 2], [74, 1], [72, 1], [71, 2], [72, 4]].reduce((x, [m, l]) => { I('flute', m, t + x * b, l * b * 0.95, 0.8); return x + l; }, 0); [['C', 0], ['G', 4], ['C', 8]].forEach(([c, x]) => { I('cello', CHM[c][0] - 12, t + x * b, 4 * b * 0.95, 0.6); chord('piano', CHM[c].slice(1), t + x * b, 4 * b * 0.95, 0.45); }); return 12 * b + 0.6; } }] },
  { h: 'Wer spielt was?', x: p('Im Orchester spielen oft die Violinen oder die Flöte die Melodie, Celli und Kontrabässe den Bass, die anderen Akkorde. Mit Orff-Instrumenten: Glockenspiel = Melodie, Xylophon = Akkordtöne (Bordun), Pauke oder Bassstäbe = Bass.') + box('Merke: Melodie = Vordergrund, zum Mitsingen. Begleitung = Hintergrund: Akkorde, Bass, Rhythmus. Bordun = liegende Quinte (z. B. c – g) als einfache Begleitung.'),
    fig: '', snd: [{ l: 'Orff: Glockenspiel + Bordun', f: t => { const b = 0.45; for (let i = 0; i < 4; i++) { I('xylo', 48, t + i * 2 * b, b); I('xylo', 55, t + i * 2 * b, b); I('xylo', 48, t + (i * 2 + 1) * b, b); I('xylo', 55, t + (i * 2 + 1) * b, b); } [[72, 1], [74, 1], [76, 2], [79, 2], [76, 2]].reduce((x, [m, l]) => { I('glock', m, t + x * b, l * b); return x + l; }, 0); return 8 * b + 1; } }] }
], quiz: [{ q: 'Was steht meistens im Vordergrund?', o: ['die Melodie', 'der Bass', 'das Schlagzeug'], a: 0, w: 'Die Melodie kann man mitsingen.' }, { q: 'Was gehört zur Begleitung?', o: ['Akkorde, Bass und Rhythmus', 'nur die Melodie', 'der Text'], a: 0, w: 'Sie trägt die Melodie.' }, { q: 'Was ist ein Bordun?', o: ['eine liegende Quinte als Begleitung', 'ein Blasinstrument', 'eine Pause'], a: 0, w: 'Zum Beispiel c – g.' }, { q: 'Wer spielt im Orchester oft den Bass?', o: ['Celli und Kontrabässe', 'Flöten', 'Violinen'], a: 0, w: 'Die tiefen Streicher.' }, { q: 'Welches Orff-Instrument spielt oft die Melodie?', o: ['Glockenspiel', 'Pauke', 'Bassstäbe'], a: 0, w: 'Hell und klar.' }] }; }

/* ---------- Übungen 7. Klasse ---------- */
Object.assign(EXF, {
  l28: () => [
    [X.drill('Hör zu: Dur oder Moll?', GG.durMoll(cinst() === 'guitar' ? 'guitar' : 'piano'), 4), X.do('Sing „Heute ist ein schöner Tag“ auf eine erfundene Melodie und klatsch bei jedem Akkordsymbol einmal.')],
    [X.key('Spiel die Akkorde C, Am und G7.', [{ lab: 'C (c, e, g)', ms: [60, 64, 67] }, { lab: 'Am (a, c, e)', ms: [57, 60, 64] }, { lab: 'G7 (g, h, d, f)', ms: [55, 59, 62, 65] }], 55, 72, { inst: AR() === 'band' ? 'epiano' : 'piano' }), X.drill('Was bedeutet das Symbol?', () => { const L = [['C', 'C-Dur'], ['Am', 'a-Moll'], ['G7', 'G-Dur mit Septime'], ['Dm', 'd-Moll'], ['F', 'F-Dur']], i = rnd(5), o = shuffle(L.map(x => x[1])); return { q: 'Was bedeutet „' + L[i][0] + '“?', o, a: o.indexOf(L[i][1]), w: L[i][0] + ' = ' + L[i][1] + '.' }; }, 4)],
    [X.tap('Schlag auf jeder 1 einen Akkord an (die App spielt die Akkorde mit).', 90, [0, 4, 8, 12], { snd: 'handtrommel', bg: { f: (t, b) => ['C', 'C', 'F', 'G'].forEach((c, k) => chord('piano', CHM[c], t + k * 4 * b, 4 * b * 0.9, 0.4)) } }), X.do('Such im Liederbuch oder Songbook ein Lied mit Akkordsymbolen. Welche Akkorde kommen vor?')]
  ],
  l29: () => [
    [X.key('Spiel die Hauptstufen in C-Dur: C – F – G.', [{ lab: 'C', ms: [60, 64, 67] }, { lab: 'F', ms: [65, 69, 72] }, { lab: 'G', ms: [67, 71, 74] }], 60, 76), X.drill('Welcher Akkord ist die IV. Stufe?', () => { const L = [['C-Dur', 'F'], ['G-Dur', 'C'], ['F-Dur', 'B'], ['D-Dur', 'G']], i = rnd(4); return { q: 'IV. Stufe in ' + L[i][0] + '?', o: ['F', 'C', 'B', 'G'], a: ['F', 'C', 'B', 'G'].indexOf(L[i][1]), w: 'Vier Töne aufwärts zählen: ' + L[i][1] + '.' }; }, 3)],
    [X.drill('Hör zu: fertig oder offen?', () => { const end = Math.random() < 0.5; return { q: 'Endet die Akkordfolge fertig (Tonika) oder offen (Dominante)?', snd: prog('Anhören', end ? ['C', 'F', 'G7', 'C'] : ['C', 'F', 'C', 'G7'], 'piano', 1), o: ['fertig (Tonika)', 'offen (Dominante)'], a: end ? 0 : 1, w: end ? 'Endet auf C – zu Hause.' : 'Endet auf G7 – das Ohr wartet.' }; }, 4), X.do('Stell dich bei der Tonika hin, geh bei der Subdominante einen Schritt weg, stell dich bei der Dominante auf die Zehenspitzen – und spring bei der Tonika zurück!')],
    [X.echo(S.seq('Bass der Kadenz: c – f – g – c', 'voice', [[48, 1], [53, 1], [55, 1], [48, 2]], 80), 'Sing die Basstöne der Kadenz nach: c – f – g – c (tief, auf „bum“).'), X.pick('Wie heißt die Kadenz in Funktionen?', ['T – S – D – T', 'D – T – S – D', 'S – S – T – D'], 0, 'Tonika – Subdominante – Dominante – Tonika.')]
  ],
  l25: () => [
    [X.drill('Welche Tonart ist vorgezeichnet?', () => { const L = [[[], 'C-Dur / a-Moll'], [[[8, '#']], 'G-Dur / e-Moll'], [[[4, 'b']], 'F-Dur / d-Moll'], [[[8, '#'], [5, '#']], 'D-Dur / h-Moll'], [[[4, 'b'], [7, 'b']], 'B-Dur / g-Moll']], i = rnd(5); return { q: 'Welche Tonart?', fig: staff({ w: 150, clef: 'g', ks: L[i][0] }), o: L.map(x => x[1]), a: i, w: L[i][1] + '.' }; }, 4), X.do('Nimm ein Notenblatt aus deinem Unterricht: Wie viele Vorzeichen stehen am Anfang? Welche Tonart ist es?')],
    [X.drill('Welche Tonart kommt im Quintenzirkel als nächste?', () => { const R = ['C', 'G', 'D', 'A', 'E', 'H'], i = rnd(5); return { q: 'Im Uhrzeigersinn nach ' + R[i] + '-Dur?', o: R.map(x => x + '-Dur'), a: i + 1, w: 'Eine Quinte höher: ' + R[i + 1] + '-Dur.' }; }, 4), X.do('Zeichne den Quintenzirkel als Uhr auf ein Blatt: C oben, dann im Uhrzeigersinn G, D, A, E, H …')],
    [X.drill('Wie viele Vorzeichen?', () => { const L = [['G-Dur', '1 ♯'], ['D-Dur', '2 ♯'], ['A-Dur', '3 ♯'], ['F-Dur', '1 ♭'], ['B-Dur', '2 ♭'], ['Es-Dur', '3 ♭']], i = rnd(6); return { q: 'Vorzeichen von ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][0] + ': ' + L[i][1] + '.' }; }, 4), X.do('Erfinde deinen eigenen Merkspruch für f – c – g – d – a – e – h!')]
  ],
  l18: () => [
    [rTap('Tippe im 2/4-Takt und betone die 1.', 'q q | q q | e e q | h', 100, { snd: 'handtrommel', time: [2, 4] }), X.do('Marschier auf der Stelle und zähl laut „EINS zwei, EINS zwei“.')],
    [X.tap('Tippe im 6/8-Takt auf 1 und 4 (die App spielt die Achtel).', 80, [0, 1.5, 3, 4.5], { snd: 'handtrommel', bg: { f: (t, b) => { for (let i = 0; i < 12; i++) P('click', t + i * b / 2, 0.4); } }, noClick: true }), X.do('Schaukel im 6/8-Takt hin und her: bei 1 nach links, bei 4 nach rechts. Zähl dazu „1 2 3 4 5 6“.')],
    [X.drill('Hör zu: 2/4 oder 6/8?', () => { const six = Math.random() < 0.5; return { q: 'Zweigeteilt (2/4) oder dreigeteilt (6/8)?', snd: { l: 'Anhören', f: t => { if (six) { for (let i = 0; i < 12; i++) P(i % 3 ? 'holzblock' : 'handtrommel', t + i * 0.22, i % 3 ? 0.6 : 1); } else { for (let i = 0; i < 8; i++) P(i % 2 ? 'holzblock' : 'handtrommel', t + i * 0.33, i % 2 ? 0.6 : 1); } return 3; } }, o: ['2/4', '6/8'], a: six ? 1 : 0, w: six ? 'Je drei Schläge – 6/8.' : 'Je zwei Schläge – 2/4.' }; }, 4), X.pick('Wie viele Hauptschläge hat ein 6/8-Takt?', ['2', '6', '3'], 0, 'Zwei große Schläge, je dreigeteilt.')]
  ],
  l19: () => [
    [X.tap('Zähl ein und tippe ab dem Auftakt: (1 2 3) 4 | 1 – 3 –', 90, [3, 4, 6, 8, 10], { snd: 'holzblock' }), X.do('Sprich laut mit Betonung: „Der MOND ist AUF-ge-GAN-gen.“ Klatsch nur auf die betonten Silben.')],
    [X.pick('Ein Lied beginnt mit einem Viertel-Auftakt im 3/4-Takt. Wie lang ist der Schlusstakt?', ['2 Viertel', '3 Viertel', '1 Viertel'], 0, 'Auftakt 1 + Schlusstakt 2 = 3.'), X.do('Finde ein Lied mit Auftakt (z. B. „Kommt ein Vogel geflogen“) und sing es. Auf welcher Silbe liegt die erste Betonung?')]
  ],
  l20: () => [
    [rTap('Tippe die Synkope: ti – ta – ti – ta – ta.', 'e q e q q | e q e q q', 76), X.do('Klatsch auf 1 2 3 4 und sag dazu „BUM ba DA ba“. Jetzt klatsch nur auf die „und“ – das ist der Offbeat!')],
    [rTap('Tippe: ta – tri-o-le – ta – tri-o-le.', 'q t t t q t t t', 66), X.drill('Hör zu: Triole oder Achtel?', () => { const tr = Math.random() < 0.5; return { q: 'Triolen oder Achtel?', snd: rSnd('Anhören', tr ? 't t t t t t t t t t t t' : 'e e e e e e e e', 70), o: ['Triolen', 'Achtel'], a: tr ? 0 : 1, w: tr ? 'Dreigeteilt: tri-o-le.' : 'Zweigeteilt: ti-ti.' }; }, 4)]
  ],
  l35: L => [
    [X.drill('Hör zu: Welche Form?', G.which('Welche Form?', [['A – B – A', L.pages[0].snd[0]], ['A – B – A – C – A', L.pages[1].snd[0]]]), 3), X.do('Baut mit Bewegungen eine A-B-A-Form: A = klatschen, B = stampfen, A = klatschen.')],
    [X.do('Rondo in der Klasse: Alle klatschen gemeinsam den Teil A. Dazwischen erfindet je eine Person ein kurzes Solo (B, C, D …).'), X.pick('Wie heißt der immer wiederkehrende Teil im Rondo?', ['Refrain (Ritornell)', 'Couplet', 'Coda'], 0, 'Die anderen Teile heißen Couplets.')],
    [X.drill('Welcher Song-Teil?', () => { const L = [['Intro', 'die Einleitung am Anfang'], ['Strophe', 'neuer Text, gleiche Melodie'], ['Refrain', 'gleicher Text und gleiche Melodie'], ['Bridge', 'ein neuer Teil zur Abwechslung'], ['Outro', 'der Schluss']], i = rnd(5); return { q: 'Was ist „' + L[i][1] + '“?', o: L.map(x => x[0]), a: i, w: L[i][0] + '.' }; }, 4), X.do('Hör deinen Lieblingssong und schreib die Teile auf: Intro – Strophe – Refrain …')]
  ],
  l34: () => [
    [X.pick('Wie oft spielst du den Teil zwischen ‖: und :‖?', ['zweimal', 'einmal', 'dreimal'], 0, 'Wiederholungszeichen = zweimal.'), X.do('Klatsch einen Rhythmus, dann rufe „Wiederholung!“ und klatsch ihn noch einmal genau gleich.')],
    [X.pick('Erster Durchgang: Welche Klammer spielst du?', ['die 1. Klammer', 'die 2. Klammer', 'beide'], 0, 'Beim zweiten Mal die 2. Klammer.', { mix: false }), X.do('Sing ein Lied mit zwei Strophen und unterschiedlichem Schluss – zeig mit 1 oder 2 Fingern, welche Klammer gerade dran ist.')],
    [X.drill('Was bedeutet das Zeichen?', () => { const L = [['D.C. al Fine', 'von vorne bis Fine'], ['D.S. al Fine', 'vom Zeichen bis Fine'], ['Fine', 'Ende'], ['Coda', 'Schlussteil']], i = rnd(4); return { q: 'Was bedeutet „' + L[i][0] + '“?', o: L.map(x => x[1]), a: i, w: L[i][0] + ' = ' + L[i][1] + '.' }; }, 4), X.do('Such in deinen Noten Wiederholungszeichen, Klammern oder D.C. und fahr den Weg mit dem Finger nach.')]
  ],
  l33: L => [
    [X.pick('Was bedeutet Artikulation?', ['wie ein Ton gespielt wird', 'wie hoch ein Ton ist', 'wie schnell ein Stück ist'], 0, 'Kurz, lang, gebunden, betont …'), X.do('Sprich „la la la la“ einmal ganz kurz (staccato) und einmal ganz gebunden (legato).')],
    [X.drill('Hör zu: staccato oder legato?', G.which('Staccato oder legato?', [['staccato', L.pages[1].snd[0]], ['legato', L.pages[1].snd[1]]]), 4), X.echo(S.seq('staccato', 'voice', [[67, 0.25], [null, 0.75], [64, 0.25], [null, 0.75], [60, 0.25], [null, 0.75]], 90), 'Sing kurz und getrennt nach – staccato!')],
    [X.tap('Tippe acht Schläge und betone jeden ersten von vier (Akzent).', 100, [0, 1, 2, 3, 4, 5, 6, 7], { snd: 'handtrommel' }), X.do('Fermate-Spiel: Alle singen einen Ton. Die Dirigentin hält die Hand oben – erst wenn sie die Faust schließt, hören alle auf.')]
  ],
  l44: L => [
    [X.drill('Hör zu: Welches Streichinstrument?', G.which('Hoch oder tief?', [['Violine (hoch)', L.pages[0].snd[0]], ['Cello (tief)', L.pages[0].snd[2]], ['Kontrabass (sehr tief)', L.pages[0].snd[3]]]), 4), X.do('Stell dir vor, du hältst eine Geige unter dem Kinn – und dann ein Cello zwischen den Knien. Spiel pantomimisch mit dem Bogen.')],
    [X.drill('Hör zu: arco oder pizzicato?', G.which('Gestrichen oder gezupft?', [['arco (gestrichen)', L.pages[1].snd[0]], ['pizzicato (gezupft)', L.pages[1].snd[1]]]), 4), X.do('Spann ein Gummiband zwischen zwei Fingern und zupf es: pizzicato! Je straffer, desto höher.')],
    [X.drill('Welches Instrument wird gezupft?', () => { const L = [['Harfe', 'Violine'], ['Zither', 'Cello'], ['Ukulele', 'Kontrabass (arco)'], ['Saz', 'Viola']], i = rnd(4), o = shuffle(L[i]); return { q: 'Welches ist ein Zupfinstrument?', o, a: o.indexOf(L[i][0]), w: L[i][0] + ' wird gezupft.' }; }, 3), X.do('Frag zu Hause oder in der Klasse: Wer spielt ein Streich- oder Zupfinstrument? Lass es dir zeigen!')]
  ],
  l30: L => (A => A[AR()] || A.allg)({
    drum: [[X.tap('Spiel den Strophen-Beat: Bass Drum auf 1 und 3, Snare kommt von der App.', 96, [0, 2, 4, 6], { snd: 'bd', bg: { f: (t, b) => { [1, 3, 5, 7].forEach(x => P('sn', t + x * b)); for (let i = 0; i < 16; i++) P('hh', t + i * b / 2, 0.5); } }, noClick: true }), X.do('Hör einen Song und heb die Hand, sobald der Refrain beginnt. Was macht das Schlagzeug anders?')],
      [X.tap('Zähl 4 Takte mit: Tippe nur auf jede 1 – die Akkorde helfen dir.', 96, [0, 4, 8, 12], { snd: 'cr', bg: { f: (t, b) => ['C', 'G', 'Am', 'F'].forEach((c, k) => chord('epiano', CHM[c].slice(1), t + k * 4 * b, 4 * b * 0.95, 0.4)) } }), X.kit('Spiel ein kurzes Fill: Snare, Tom 1, Tom 2, Stand-Tom, Crash.', ['sn', 't1', 't2', 'ft', 'cr'])]],
    klav: [[X.key('Spiel C, F und G in naher Lage.', [{ lab: 'C (c, e, g)', ms: [60, 64, 67] }, { lab: 'F (c, f, a)', ms: [60, 65, 69] }, { lab: 'G (h, d, g)', ms: [59, 62, 67] }], 55, 72), X.do('Linke Hand: Spiel die Grundtöne c – f – g – c im Bass, während du die Akkorde mit rechts greifst.')],
      [X.do('Spiel das Marsch-Begleitmuster: links Bass auf 1, rechts Akkord auf 2, 3, 4. Erst mit C, dann F, G, C.'), X.key('Spiel ein Arpeggio: c – e – g – c (nacheinander).', [60, 64, 67, 72].map(m => ({ lab: cn(m), ms: [m] })), 55, 76)]],
    sing: [[X.echo(S.seq('Unterstimme in Terzen', 'voice', [[60, 1], [62, 1], [64, 1], [62, 1], [60, 2]], 100), 'Sing die Unterstimme nach – später singt jemand die Oberstimme dazu.'), X.do('Singt in der Klasse einen Kanon (z. B. „Bruder Jakob“) in zwei Gruppen.')],
      [X.do('Halt dir ein Ohr leicht zu und sing deine Stimme, während die anderen ihre singen. Hörst du dich besser?'), X.pick('Wie lernt man eine neue Chorstimme?', ['erst allein sicher, dann zusammen', 'gleich mit allen', 'nur zuhören'], 0, 'Schritt für Schritt.')]],
    blas: [[X.drill('Hör zu: nur Melodie oder ganzer Satz?', G.which('Was hörst du?', [['ganzer Bläsersatz', L.pages[0].snd[0]], ['nur Melodie', L.pages[0].snd[1]]]), 3), X.do('Spielt in der Bläserklasse einen langen B-Dur-Akkord: Jede Gruppe spielt einen anderen Ton (b, d oder f). Hört aufeinander!')],
      [X.drill('Hör zu: sauber oder verstimmt?', G.which('Sauber oder verstimmt?', [['sauber', L.pages[1].snd[0]], ['verstimmt', L.pages[1].snd[1]]]), 4), X.do('Spiel einen langen Ton zusammen mit einem Partner. Hört ihr ein „Schweben“? Dann ist einer zu hoch oder zu tief.')]],
    band: [[X.key('Spiel C – G – Am – F auf dem Keyboard.', ['C', 'G', 'Am', 'F'].map(c => ({ lab: c, ms: CHM[c].slice(1) })), 55, 72, { inst: 'epiano' }), X.do('Wenn du eine Gitarre hast: Übe den Wechsel C – G – Am – F, erst ganz langsam, je vier Schläge pro Akkord.')],
      [X.drill('Transponiere I – V – vi – IV.', () => { const L = [['C-Dur', 'C – G – Am – F'], ['G-Dur', 'G – D – Em – C'], ['D-Dur', 'D – A – Hm – G'], ['F-Dur', 'F – C – Dm – B']], i = rnd(4); return { q: 'I – V – vi – IV in ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][0] + ': ' + L[i][1] + '.' }; }, 3), X.do('Such einen Song mit den Akkorden C, G, Am, F und spielt ihn gemeinsam.')]],
    allg: [[X.drill('Hör zu: nur Melodie oder mit Begleitung?', G.which('Was hörst du?', [['nur Melodie', L.pages[0].snd[0]], ['Melodie mit Begleitung', L.pages[0].snd[1]]]), 3), X.do('Eine Gruppe summt eine Melodie, die andere patscht dazu einen gleichmäßigen Rhythmus als Begleitung.')],
      [X.key('Spiel einen Bordun: c und g gleichzeitig.', [{ lab: 'c und g', ms: [48, 55] }], 48, 60), X.do('Begleitet ein Lied mit einem Bordun auf Xylophon oder Klavier: c und g immer wieder auf der 1.')]]
  })
});
Object.assign(REVIEW, {
  w7: { sum: () => [['Akkordsymbole', 'C = Dur, Am = Moll, G7 = mit Septime. Wechsel an der Stelle des Symbols.'], ['Kadenz', 'Hauptstufen I – IV – V: Tonika (zu Hause), Subdominante, Dominante (Spannung). T – S – D – T = C – F – G – C.'], ['Quintenzirkel', 'Im Uhrzeigersinn je ein ♯ mehr (G, D, A …), gegen den Uhrzeigersinn je ein ♭ (F, B, Es …). Innen Moll.'], ['2/4 und 6/8', '2/4: 1 – 2 (Polka, Marsch). 6/8: 1 2 3 4 5 6, betont 1 und 4, schaukelnd.'], ['Auftakt', 'Unvollständiger Anfangstakt, der Schlusstakt ergänzt ihn.'], ['Synkope und Triole', 'Synkope = Betonung auf „und“. Triole = drei Noten in der Zeit von zwei, mit 3 darüber.']] },
  w9: { sum: () => [['Formen', 'A – B – A, Rondo A – B – A – C – A, Strophe und Refrain, Intro, Bridge, Outro.'], ['Wegweiser', '‖: :‖ zweimal, 1./2. Klammer, D.C. = von vorne, D.S. = vom Zeichen, Fine = Ende, Coda = Schlussteil.'], ['Artikulation', 'staccato kurz, legato gebunden, Akzent betont, tenuto ausgehalten, Fermate länger.'], ['Streich und Zupf', 'Violine, Viola, Cello, Kontrabass; arco, pizzicato, vibrato. Gitarre, Harfe, Zither, Mandoline, Ukulele, Saz.'], [TITLES().l30, V({ drum: 'Strophe ruhiger, Refrain kräftiger, Fill als Übergang.', klav: 'Links Grundton, rechts Akkord in naher Lage, Begleitmuster und Arpeggio.', sing: 'Kanon, Terzen, eigene Stimme halten.', blas: 'Melodie, Begleitung, Bass; sauber intonieren.', band: 'I – V – vi – IV, transponieren mit Stufen.', allg: 'Melodie im Vordergrund, Begleitung im Hintergrund, Bordun.', def: '' })]] }
});

/* ================= Ausbau 9.12. (Martin): je Lektion 15–25 Sätze, Bilder auf jeder Seite =================
   ADD[id oder id:bereich] = [[Seite, 'Zusätzlicher Absatz'], …] – wird vor dem Merke-Kasten eingefügt. ADDFIG = Bilder für Seiten ohne Bild. */
const ADD = {
  l1: [[1, 'Ein Piepton aus dem Handy oder vom Wecker ist fast ein reiner Ton.'], [2, 'Sogar zwei Geigen klingen nicht genau gleich, weil jede ihre eigenen Obertöne hat.'], [4, 'Komponisten schreiben Stille ganz bewusst in ihre Musik.']],
  l2: [[0, 'Denk an eine Maus und einen Bären: Die Maus piepst hoch, der Bär brummt tief. Auch bei Menschen gibt es hohe und tiefe Stimmen.'], [2, 'Der Grund: Kurze Saiten, kleine Plättchen und kurze Rohre schwingen schneller. Lange Saiten und große Instrumente schwingen langsamer. Darum hat ein Kontrabass viel längere Saiten als eine Geige.'], [3, 'Manche Melodien bleiben auch auf einem Ton stehen. Achte beim Hören darauf, ob die Melodie springt oder in kleinen Schritten geht.']],
  l3: [[0, 'Wie laut etwas ist, misst man in Dezibel (dB). Flüstern hat etwa 30 Dezibel, ein Rockkonzert über 100 Dezibel. Sehr laute Musik kann deinen Ohren schaden. Deshalb tragen Schlagzeuger und Musiker in Bands oft einen Gehörschutz.'], [1, 'Die Wörter kommen aus dem Italienischen, weil viele Musikzeichen in Italien erfunden wurden. Die Zeichen stehen kursiv unter den Noten. Sie gelten so lange, bis ein neues Zeichen kommt.'], [2, 'Ein crescendo macht Musik spannend, ein decrescendo macht sie ruhiger. Viele Lieder werden zum Refrain hin lauter.']],
  l4: [[0, 'Lange Töne klingen ruhig, kurze Töne klingen lebendig. Eine Melodie aus nur gleich langen Tönen wäre ziemlich langweilig.'], [1, 'Der Puls ist meistens ganz gleichmäßig, wie das Ticken einer Uhr. Auch beim Gehen, Laufen oder Rudern spürst du einen Puls.'], [2, 'Ein Schlaflied hat ein langsames Tempo, ein Tanzlied ein schnelles. Dein Herz schlägt in Ruhe etwa 70- bis 90-mal pro Minute.'], [3, 'Profis üben oft mit Metronom, damit sie das Tempo nicht verlieren.']],
  'l5:allg': [[0, 'Diese Ordnung hilft auch im Orchester: Die Familien sitzen jeweils zusammen.'], [2, 'Obwohl das Saxophon aus Metall ist, gehört es zu den Holzbläsern, weil sein Ton an einem Rohrblatt entsteht. Auch die Querflöte ist heute meistens aus Metall.'], [4, 'Jeder Mensch hat eine eigene Klangfarbe der Stimme. Darum erkennst du Freunde schon am Telefon.']],
  'l5:klav': [[2, 'Darum heißt das Klavier eigentlich „Pianoforte“: leise und laut.'], [4, 'Ein Digitalpiano braucht kein Stimmen und man kann es mit Kopfhörern leise spielen.'], [3, 'Beethoven war später fast taub und komponierte trotzdem weiter.']],
  'l5:sing': [[1, 'Je schneller die Stimmlippen schwingen, desto höher ist der Ton.'], [2, 'Die Konsonanten wie t, k, s und m formst du mit Zunge, Zähnen und Lippen.']],
  'l5:blas': [[0, 'Auf jedem Blasinstrument kann man durch Lippenspannung und Griffe viele verschiedene Töne spielen.'], [1, 'Mit den Ventilen machst du das Rohr länger, dann klingt der Ton tiefer. Die Posaune hat statt Ventilen einen Zug.'], [3, 'Wichtig in der Bläserklasse: gut aufeinander hören und gemeinsam atmen.']],
  'l10:allg': [[0, 'Auf dem Klavier gibt es über sieben Oktaven. Ein c und das nächste c klingen sehr ähnlich, darum haben sie denselben Namen. Wenn Männer und Kinder dasselbe Lied singen, singen sie oft im Oktavabstand.'], [1, 'Unter der großen Oktave gibt es noch die Kontra-Oktave mit sehr tiefen Tönen. Über der zweigestrichenen Oktave kommen die dreigestrichene und die viergestrichene.'], [2, 'Für Töne über oder unter dem Notensystem braucht man kurze Hilfslinien. Jede Hilfslinie zählt wie eine weitere Linie des Systems. Zu viele Hilfslinien sind schwer zu lesen.']],
  'l10:drum': [[0, 'Diese Ordnung haben sich Schlagzeuger auf der ganzen Welt ausgemacht, damit alle dieselben Noten lesen können.'], [1, 'Mit diesen drei Instrumenten kannst du schon die meisten Pop- und Rockbeats spielen.'], [2, 'Lies einen Beat immer zuerst Stimme für Stimme. Dann setzt du alles langsam zusammen.'], [3, 'Manchmal stehen Hände und Füße auch in zwei getrennten Stimmen. Über den Noten steht dann oft ein Sticking wie R oder L.']],
  'l10:klav': [[0, 'Beide Systeme liest du gleichzeitig, deshalb ist es am Anfang gut, jede Hand erst allein zu üben. Die Taktstriche gehen durch beide Systeme, damit du siehst, was gleichzeitig klingt.'], [1, 'Vom c’ aus kannst du dich nach oben und unten zu allen anderen Noten durchzählen.'], [2, 'Ein guter Fingersatz macht schwere Stellen leichter. Spiel ihn von Anfang an richtig, dann musst du später nicht umlernen. Bei Tonleitern setzt der Daumen unter, damit du weiterkommst.']],
  'l10:sing': [[0, 'Welche Stimme du singst, hängt von deinem Stimmumfang und deiner Klangfarbe ab. Die Chorleitung hört sich deine Stimme an und hilft dir bei der Wahl.'], [1, 'Bei vier Systemen fasst eine Klammer alle zusammen, damit man sieht, was gleichzeitig klingt. Manchmal stehen Sopran und Alt auch zusammen in einem System: Die Hälse nach oben gehören zum Sopran, nach unten zum Alt.'], [2, 'Steht unter mehreren Noten nur eine Silbe, wird sie über alle Noten gesungen. Ein Strich nach der Silbe zeigt das an. Lies den Text erst laut im Rhythmus, bevor du singst.']],
  'l10:blas': [[0, 'Die Grifftabelle bekommst du meistens mit deiner Schule für das Instrument. Präge dir die Griffe nach und nach ein.'], [1, 'Am Anfang ist dein Tonumfang noch klein. Mit Übung kommen jedes Jahr ein paar Töne dazu.'], [2, 'Darum klingt es falsch, wenn eine Trompete und ein Klavier dieselben Noten spielen. Dirigenten haben eine Partitur, in der die Stimmen in der Instrument-Stimmung stehen. Die Querflöte ist dagegen ein C-Instrument: Sie klingt so, wie sie notiert ist.']],
  'l10:band': [[0, 'Akkordsymbole sind kurz und schnell zu lesen. Darum nutzen Bands sie sehr oft.'], [1, 'Beim Bass hat die Tabulatur nur vier Linien, weil der Bass vier Saiten hat. Eine 0 bedeutet: leere Saite, also ohne zu greifen.'], [2, 'Viele Musiker können alle drei Schreibweisen lesen. In einem Leadsheet stehen Melodie, Text und Akkorde zusammen.']],
  'l8c:drum': [[0, 'Weil es keine Tonhöhen gibt, ist die Lage der Noten wie eine Landkarte für dein Drumset.'], [2, 'So erkennst du schon von weitem, ob du auf eine Trommel oder ein Becken schlagen musst.'], [3, 'Hinter dem Schlüssel stehen beim Schlagzeug keine Vorzeichen.']],
  l11: [[0, 'Damit alle Musiker gleich lang spielen, braucht man eine genaue Schreibweise. Das Notenbild ist wie ein Bauplan für den Rhythmus.'], [1, 'Die meisten Lieder bestehen zu einem großen Teil aus Viertelnoten. Der Hals zeigt bei hohen Noten nach unten und bei tiefen nach oben.'], [2, 'Halbe Noten klingen ruhig und getragen. Am Ende von Liedern stehen oft lange Noten.'], [3, 'Die ganze Note füllt im 4/4-Takt einen ganzen Takt. Darum heißt sie „ganze“ Note. Halbe und Viertel heißen so, weil sie die Hälfte und ein Viertel davon sind.']],
  l12: [[0, 'Achtel bringen Bewegung in die Musik. Viele Melodien laufen in Achteln.'], [2, 'Sechzehntel sind sehr schnell. Schlagzeuger spielen sie oft auf der Hi-Hat.'], [3, 'Du kannst dir den Notenbaum wie eine Pizza vorstellen: Eine ganze Pizza, zwei Hälften, vier Viertel, acht Achtel und sechzehn ganz kleine Stücke.']],
  l14: [[0, 'Der Punkt steht immer rechts neben dem Notenkopf, nie darüber.'], [1, 'Viele Märsche und Volkslieder benutzen diesen hüpfenden Rhythmus.'], [2, 'Ein Haltebogen geht immer von Notenkopf zu Notenkopf. Er verbindet nur Töne derselben Tonhöhe.'], [3, 'Achte beim Lesen genau darauf, ob die Töne gleich oder verschieden sind. Dann weißt du sofort, welcher Bogen gemeint ist.']],
  'l15:allg': [[0, 'Die Instrumente sind nach Carl Orff benannt, der sie für den Musikunterricht bekannt gemacht hat. Mit Holzschlägeln klingen sie weich, mit harten Schlägeln heller. Man kann sie auch mit Fingern oder Händen spielen.'], [1, 'Ostinati gibt es in sehr vielen Musikstilen: im Rock als Gitarren-Riff, im Hip-Hop als Beat und in der Klassik als Bassfigur. Ein Ostinato sollte kurz und leicht zu merken sein.'], [2, 'Die Pauken kann man stimmen, sie haben also eine Tonhöhe. Ein Paukist hat oft vier Pauken in verschiedenen Größen. Große und kleine Trommel, Becken und Triangel spielt meistens eine eigene Gruppe von Schlagwerkern.']],
  'l15:drum': [[0, 'Mit dem Zählen behältst du auch bei schnellen Rhythmen den Überblick. Am Anfang sprichst du laut, später zählst du im Kopf.'], [1, 'Mit dem Wechselschlag kannst du sehr schnelle Noten spielen. Viele Übungen für Schlagzeuger, die Rudiments, bestehen aus solchen Stickings. Übe sie zuerst langsam und gleichmäßig.'], [2, 'Übe den Beat zuerst nur mit den Händen und dann mit dem Fuß dazu. Wenn es klappt, wirst du langsam schneller.']],
  'l15:klav': [[0, 'Zähl beim Klatschen laut mit, dann merkst du sofort, wo die Achtel kommen. Lange Töne hältst du beim Klavier, indem du die Taste gedrückt lässt.'], [1, 'Wenn beide Hände klappen, spiel zuerst ganz langsam zusammen. Achte darauf, dass Töne, die gleichzeitig stehen, auch genau gleichzeitig klingen.'], [2, 'Stell das Metronom so langsam ein, dass du ohne Fehler spielen kannst. Erst wenn es dreimal hintereinander klappt, stellst du es etwas schneller. So übst du richtig und nicht falsch.']],
  'l15:sing': [[0, 'Diese Silben benutzen Musiker auf der ganzen Welt in ähnlicher Form. Man nennt das Rhythmussprache.'], [1, 'Die betonte Silbe eines Wortes steht in Liedern meistens auf einem betonten Schlag. Darum passen Text und Musik gut zusammen. Probier es mit deinem Namen aus: Welche Silbe ist betont?'], [2, 'Bodypercussion kannst du überall machen, du brauchst kein Instrument. In vielen Chören gehört sie zum Einsingen dazu. Sie trainiert den Rhythmus und weckt den ganzen Körper auf.']],
  'l15:blas': [[0, 'Sprich die Rhythmen zuerst auf „tu“, dann spiel sie auf einem Ton. Die Zunge tippt dabei leicht hinter die oberen Schneidezähne.'], [1, 'Gleichmäßige lange Töne sind eine der wichtigsten Übungen für Bläser. Man nennt sie auch „lange Töne“ oder Haltetöne.'], [2, 'Profis zeichnen Atemzeichen in die Noten, oft ein kleines Komma. Wer zu spät atmet, hat am Ende einer Phrase keine Luft mehr.']],
  'l15:band': [[0, 'Groove ist schwer zu erklären, aber leicht zu spüren. Wenn alle mitwippen, stimmt der Groove.'], [1, 'Der Bassist schaut darum oft auf den Fuß des Schlagzeugers. Gemeinsam bilden sie die Rhythmusgruppe der Band.'], [2, 'Im Rock und Pop betont die Snare die Zählzeiten 2 und 4, das nennt man Backbeat. Probier aus, auf 2 und 4 zu klatschen – so klatscht das Publikum bei Popkonzerten.']],
  l16: [[0, 'Auch Wörter haben schwere und leichte Silben: „MU-sik“, „TA-fel“.'], [1, 'Der Takt hilft allen Musikern, gemeinsam an derselben Stelle zu sein.'], [2, 'Der Schlussstrich zeigt dir: Hier ist das Stück zu Ende.']],
  l17: [[0, 'Der Vierer klingt gleichmäßig und geht gut zum Gehen und Marschieren.'], [1, 'Den Walzer tanzt man paarweise im Kreis. Der Wiener Walzer ist besonders schnell.'], [2, 'Klatsch zur Musik auf die schweren Schläge – so findest du die Taktart leichter.'], [3, 'Die Bewegungen heißen Schlagfiguren und sind auf der ganzen Welt ähnlich.']],
  l31: [[0, 'Komponisten schreiben die Zeichen unter die Noten. Sie gelten so lange, bis ein neues Zeichen kommt.'], [1, 'Eine Gabel kann über ein paar Noten oder über viele Takte gehen.'], [2, 'Solche plötzlichen Wechsel überraschen den Zuhörer und machen Musik spannend.'], [3, 'Auch in der Popmusik gibt es Dynamik: Die Strophe ist oft leiser, der Refrain lauter.']],
  l21: [[0, 'In unserer Musik ist eine Oktave in zwölf gleich große Halbtöne geteilt. Du kannst sie auf der Klaviatur abzählen: sieben weiße und fünf schwarze Tasten.'], [1, 'Ein Ganzton klingt wie der Anfang von „Alle meine Entchen“: c – d.'], [2, 'Halbtöne klingen eng und spannend, Ganztöne offener. Diese beiden Schritte bilden später den Bauplan jeder Tonleiter. Auf der Gitarre ist ein Halbton genau ein Bund.']],
  l22: [[0, 'Der Ton fis liegt auf der schwarzen Taste zwischen f und g. Ein Kreuz kann aber auch auf einer weißen Taste landen: e mit Kreuz heißt eis und klingt wie f.'], [1, 'Die schwarze Taste zwischen c und d heißt also cis oder des – es ist derselbe Ton mit zwei Namen.'], [2, 'In einem neuen Takt gilt wieder der normale Ton, auch ohne Auflösungszeichen. Manchmal schreibt man trotzdem ein ♮ zur Erinnerung. Die Vorzeichen am Anfang wiederholt man in jeder neuen Zeile.']],
  l23: [],
  l24: [[0, 'Ob Musik fröhlich oder traurig wirkt, hängt aber nicht nur von Dur und Moll ab. Auch Tempo, Rhythmus und Instrumente spielen eine große Rolle.']],
  l32: [[0, 'Diese Wörter stehen fett über dem ersten Takt. Sie sagen auch etwas über den Charakter: Allegro heißt eigentlich „fröhlich“, Andante „gehend“. Manchmal kommt noch ein Zusatz dazu, zum Beispiel „Allegro moderato“ (mäßig schnell).'], [1, 'Das Metronom wurde vor etwa 200 Jahren erfunden. Beethoven gehörte zu den ersten Komponisten, die Metronomzahlen in ihre Noten schrieben. Heute gibt es Metronome als App auf dem Handy oder Tablet.'], [2, 'Ein ritardando kommt oft am Ende eines Stücks vor. Der Dirigent zeigt mit der Hand, wie langsam es werden soll. Bei Bands zählt meistens der Schlagzeuger das Tempo ein.']],
  l42: [[1, 'Die Bereiche überschneiden sich: Ein hoher Alt kann auch Töne des Soprans singen.'], [2, 'Nach dem Stimmwechsel ist die Stimme oft erst einmal unsicher. Mit Geduld und Übung wird sie wieder stabil.']],
  l26: [[0, 'Intervalle sind wie Treppenstufen zwischen zwei Tönen. Man kann sie nacheinander (melodisch) oder gleichzeitig (harmonisch) spielen.', 'Zum Zählen nimmst du die Notennamen: Jede Linie und jeder Zwischenraum ist eine Stufe. Auch die Klaviatur hilft – zähl die weißen Tasten.'], [1, 'Prime heißt „die Erste“, Sekunde „die Zweite“ – bis zur Oktave, „der Achten“. Eine Prime ist also gar kein Sprung: Der Ton bleibt gleich.', 'Kleine Intervalle wie Sekunden klingen eng, Quinten und Oktaven klingen offen und hohl. Terzen und Sexten klingen besonders weich und schön.'], [2, 'Mit diesen Lied-Anfängen kannst du dir die Intervalle gut merken. Sing sie dir vor, wenn du ein Intervall erkennen sollst.']],
  l43: [[0, 'Dazu kommen manchmal Bläser, Streicher oder ein Computer mit Klängen.'], [1, 'Mit Effektgeräten kann man den Klang der E-Gitarre stark verändern, zum Beispiel verzerrt oder mit Hall. Der E-Bass spielt die tiefsten Töne und verbindet Rhythmus und Harmonie.'], [2, 'Viele Popsongs werden heute fast ganz am Computer produziert. Das Keyboard ist dabei oft das wichtigste Werkzeug.']],
  l28: [[0, 'So kann man ein Lied begleiten, ohne alle Noten aufzuschreiben. Eine Seite mit Melodie, Text und Akkorden heißt Leadsheet.'], [1, 'Für die Gitarre gibt es zu jedem Akkord ein Griffbild. Es zeigt, auf welchen Saiten und Bünden die Finger liegen.'], [2, 'In Akkordtabellen steht oft ein Strich pro Schlag. Wiederholungszeichen sparen auch hier Platz.']],
  l29: [[0, 'Viele Volkslieder und Kinderlieder kommen mit diesen drei Akkorden aus.'], [1, 'Man kann die Wirkung gut hören: Endet ein Lied auf der Dominante, klingt es nicht fertig.']],
  l25: [[0, 'Die Tonart sagt auch, welche Töne in einem Stück am häufigsten vorkommen. Beim Musizieren ist es wichtig, die Vorzeichen vor dem Spielen anzuschauen. Sonst spielt man leicht einen falschen Ton.'], [1, 'Unten im Kreis treffen sich Kreuz- und Be-Tonarten: Fis-Dur und Ges-Dur klingen gleich. Musiker benutzen den Quintenzirkel, um schnell die Vorzeichen einer Tonart zu finden.'], [2, 'Bei Kreuz-Tonarten liegt der Grundton einen Halbton über dem letzten Kreuz. Bei Be-Tonarten ist das vorletzte Be der Name der Tonart. Hast du nur ein Be, ist es F-Dur.']],
  l18: [[0, 'Ein Takt im 2/4 ist kurz, darum stehen in einem Stück oft viele Takte. Der Dirigent schlägt im 2/4-Takt nur „unten – oben“.'], [1, 'Schnelle 6/8-Takte dirigiert man in zwei Schlägen, langsame in sechs. Viele Seemannslieder, Wiegenlieder und Tarantellas stehen im 6/8-Takt.'], [2, 'Es gibt auch den 3/8- und den 12/8-Takt. Der 12/8-Takt klingt wie ein langsamer 4/4-Takt mit Triolen, zum Beispiel im Blues.']],
  l19: [[0, 'Auftakte gibt es in sehr vielen Liedern, zum Beispiel bei „Alle Vögel sind schon da“ oder „Kommt ein Vogel geflogen“. Der Auftakt passt meistens zu einem unbetonten Wort wie „der“, „ein“ oder „und“. Darum liegt die Betonung des Satzes auf der 1 des ersten vollen Taktes.', 'Beim Zählen der Takte zählt der Auftakt nicht mit. Takt 1 ist immer der erste volle Takt.'], [1, 'Wer ein Lied mit Auftakt begleitet, setzt beim Auftakt meistens noch nicht ein. Die Begleitung beginnt erst auf der 1. Der Dirigent gibt beim Auftakt einen kleinen Schlag nach oben.']],
  l20: [[0, 'Bei einer Synkope fehlt oft der Schlag auf der Zählzeit selbst. Dein Körper erwartet ihn und ist überrascht – genau das macht den Reiz aus. Übe Synkopen, indem du laut „1 und 2 und“ zählst und auf das „und“ klatschst.', 'Viele Popsongs haben eine Synkope gleich im Refrain. Auch in Latin-Musik wie Salsa oder Samba gibt es fast überall Synkopen.'], [1, 'Triolen gibt es auch mit Vierteln: Dann teilen sich drei Viertel die Zeit von zwei Vierteln. Im Swing und im Blues spielt man Achtel oft wie Triolen, das klingt dann „swingend“.', 'Probier aus, abwechselnd zwei Achtel und eine Triole zu klatschen. Zähl dazu „1 und 2 tri-o-le“.']],
  l35: [[0, 'Wiederholung gibt dem Hörer Sicherheit, Kontrast sorgt für Abwechslung. Gute Musik braucht beides. Die Buchstaben helfen, den Bauplan eines Stücks aufzuschreiben.'], [1, 'Das Rondo war in der Zeit von Mozart sehr beliebt, oft als letzter Satz einer Sonate. Rondo kommt vom französischen Wort „rond“, das heißt „rund“. Der Refrain kommt wie bei einem Kreis immer wieder zurück.'], [2, 'Wer die Teile eines Songs kennt, kann ihn leichter lernen und mit der Band proben. Der Refrain ist meistens der Teil, den man am besten mitsingen kann.']],
  l34: [[0, 'Wiederholungszeichen sparen Platz und Papier.'], [1, 'Klammern gibt es oft bei Liedern mit mehreren Strophen.'], [2, 'Musiker schauen sich vor dem Spielen den Weg durch das Stück genau an. So verirren sie sich nicht in den Noten.']],
  l33: [[0, 'Artikulation ist wie die Aussprache beim Sprechen. Man kann denselben Satz deutlich, gehaucht oder mit Nachdruck sagen. Genauso kann man denselben Ton ganz unterschiedlich spielen.', 'Wenn kein Zeichen steht, spielt man die Töne normal, nicht besonders kurz und nicht besonders gebunden.'], [1, 'Bläser spielen legato, indem sie nur den ersten Ton anstoßen. Sänger singen legato, indem sie die Töne ohne Pause verbinden. Staccato klingt fröhlich und leicht, legato ruhig und fließend.'], [2, 'Bei einem Akzent spielt man den Ton deutlich lauter als die Töne daneben. Die Fermate steht oft auf dem letzten Ton eines Liedes. In Chorliedern steht sie manchmal auch am Ende jeder Zeile.']],
  l44: [[0, 'Je größer das Instrument, desto länger die Saiten und desto tiefer der Klang. Die Violine hat vier Saiten: g, d’, a’ und e’’. Der Bogen wird vorher mit Kolophonium eingerieben, damit die Haare an der Saite haften.'], [1, 'Im Orchester wechseln Streicher oft zwischen arco und pizzicato. In den Noten steht dann „pizz.“ oder „arco“. Mit Vibrato klingen vor allem langsame Melodien besonders warm.'], [2, 'Gitarre und Ukulele kennst du sicher aus der Popmusik. Bei der Harfe greift man mit den Pedalen auch Halbtöne. Die Mandoline spielt man oft mit schnellem Tremolo, dabei wird ein Ton sehr schnell wiederholt.']],
  'l30:allg': [[0, 'Ohne Melodie fehlt der Musik das Wichtigste, ohne Begleitung klingt sie leer.', 'Die Begleitung gibt der Melodie Halt: Der Bass zeigt den Grundton, die Akkorde die Harmonie und der Rhythmus das Tempo. Im Popsong begleiten Gitarre, Keyboard, Bass und Schlagzeug den Gesang.'], [1, 'Auch Bässe und Begleiter dürfen manchmal die Melodie spielen. Dann wechseln die Rollen, und die Musik wird abwechslungsreicher.', 'Der Bordun ist eine der ältesten Begleitungen. Man hört ihn zum Beispiel beim Dudelsack. Weil er nur aus zwei Tönen besteht, kann ihn jede und jeder schnell lernen.']],
  'l30:drum': [[0, 'Das Schlagzeug ist wie ein Wegweiser für die ganze Band. Mit einem Fill sagt der Schlagzeuger: Achtung, gleich kommt etwas Neues! Am Ende eines Songs spielt er oft einen großen Schlussschlag mit Crash-Becken.', 'Viele Songs haben vor dem letzten Refrain einen Break: Alle hören kurz auf zu spielen.'], [1, 'Auch das Tempo darf sich in einem Song nicht verändern. Der Schlagzeuger hält es für alle stabil.', 'Höre beim Üben immer auf den Bass und die Akkorde. Wer den Song gut kennt, spielt sicherer.']],
  'l30:klav': [[0, 'Auf diese Weise können auch Anfänger schnell ein Lied begleiten. Übe die Wechsel zwischen C, F und G, bis sie ohne Pause klappen. Achte darauf, dass alle drei Töne gleich laut klingen.'], [1, 'Welches Muster passt, hängt von der Taktart und vom Lied ab. Ruhige Lieder klingen schön mit Arpeggio, fröhliche mit Marsch-Begleitung.', 'Spiel die Begleitung etwas leiser als die Melodie. Dann kann der Gesang gut darüber klingen.']],
  'l30:sing': [[0, 'Mehrstimmigkeit ist das Besondere am Chorsingen. Schon zwei Stimmen klingen viel voller als eine.'], [1, 'Bei Chorproben lernt man die Stimmen oft getrennt in Gruppen. Danach setzt man alles zusammen.', 'Wer seine Stimme sicher kann, darf sich trauen, laut und deutlich zu singen. Dann helfen auch die anderen aus der Stimmgruppe mit.']],
  'l30:blas': [[0, 'Im Bläsersatz ist jede Stimme wichtig, auch wenn sie keine Melodie hat. Die Stimmen heißen oft 1., 2. und 3. Stimme. Die erste spielt am höchsten, die dritte am tiefsten.'], [1, 'Vor jeder Probe stimmt das Orchester nach einem gemeinsamen Ton. In der Bläserklasse ist das oft ein b.', 'Wenn zwei Töne leicht verstimmt sind, hört man ein Schweben oder Wabern. Dann muss einer die Tonhöhe ein wenig anpassen.']],
  'l30:band': [[0, 'Weil so viele Songs dieselben Akkorde haben, kann man mit vier Akkorden sehr viele Lieder spielen. Über dieser Akkordfolge kann jeder Song trotzdem eine eigene Melodie haben.', 'Probiere die Akkordfolge auf Gitarre, Ukulele oder Keyboard aus.'], [1, 'Mit einem Kapodaster kann die Gitarre ganz leicht transponieren. Er wird quer über die Saiten geklemmt und macht alle Töne höher.', 'Im Leadsheet stehen die Akkorde oft auch als römische Zahlen. Dann passt das Blatt für jede Tonart.']]
};
const ADDFIG = {
  l24: { 0: () => row(`<figure class="th-ic">${keyboard({ from: 60, to: 72, ww: 18, wh: 70, mark: { 60: '#6a3fa0', 64: '#6a3fa0', 67: '#6a3fa0' } })}<figcaption>C-Dur: c – e – g</figcaption></figure>`, `<figure class="th-ic">${keyboard({ from: 60, to: 72, ww: 18, wh: 70, mark: { 60: '#e0457b', 63: '#e0457b', 67: '#e0457b' } })}<figcaption>c-Moll: c – es – g</figcaption></figure>`) },
  l32: { 2: () => `<div class="th-tempo"><div style="--w:30%"><b>accel.</b><i style="background:linear-gradient(90deg,#c9b3ea,#6a3fa0)"></i><span>schneller</span></div><div style="--w:30%"><b>rit.</b><i style="background:linear-gradient(90deg,#6a3fa0,#c9b3ea)"></i><span>langsamer</span></div></div>` },
  l42: { 2: () => row(`<figure class="th-ic">${staff({ w: 120, clef: 'g', notes: [{ n: 'g4', d: 'w', x: 80 }] })}<figcaption>vorher</figcaption></figure>`, `<span class="th-vioeq">→</span>`, `<figure class="th-ic">${staff({ w: 120, clef: 'f', notes: [{ n: 'g3', d: 'w', x: 80 }] })}<figcaption>nachher: eine Oktave tiefer</figcaption></figure>`) },
  l26: { 2: () => staff({ w: 340, clef: 'g', h: 110, notes: [['c4', 'd4', 'Sek.'], ['g4', 'e4', 'Terz'], ['d4', 'g4', 'Quarte'], ['c4', 'g4', 'Quinte']].flatMap(([a, b, l], i) => [{ n: a, d: 'q', x: 80 + i * 66 }, { n: b, d: 'q', x: 104 + i * 66, lab: l }]) }) },
  l29: { 2: () => `<div class="th-chart th-tsd"><span>T<small>I</small></span><span>S<small>IV</small></span><span>D<small>V</small></span><span>T<small>I</small></span></div>` },
  l25: { 2: () => row(`<figure class="th-ic">${staff({ w: 150, clef: 'g', ks: [[8, '#'], [5, '#'], [9, '#']] })}<figcaption>fis, cis, gis = A-Dur</figcaption></figure>`, `<figure class="th-ic">${staff({ w: 150, clef: 'g', ks: [[4, 'b'], [7, 'b'], [3, 'b']] })}<figcaption>b, es, as = Es-Dur</figcaption></figure>`) },
  l18: { 2: () => '<div class="th-acc"><b>1</b><span>+</span><b>2</b><span>+</span></div><div class="th-acc"><b>1</b><span>2</span><span>3</span><b>4</b><span>5</span><span>6</span></div>' },
  l33: { 1: () => staff({ w: 320, h: 100, notes: [60, 100, 140].map(x => ({ s: 3, d: 'q', x, up: false })).concat([200, 240, 280].map(x => ({ s: 3, d: 'q', x, up: false }))), extra: [60, 100, 140].map(x => `<circle class="th-f" cx="${x - 6}" cy="40" r="2.4"/>`).join('') + '<path d="M196 26 Q240 12 284 26" stroke="currentColor" stroke-width="2" fill="none"/><text class="th-lab2" x="70" y="96">staccato</text><text class="th-lab2" x="215" y="96">legato</text>' }) },
  l44: { 1: () => row(icon('violin', 'arco'), icon('guitar', 'pizzicato')) },
  l30: { 0: () => formFig(['Melodie', 'Begleitung'], { M: '#e0457b', B: '#2f6fb5' }), 1: () => row(icon('flute', 'Melodie'), icon('piano', 'Akkorde'), icon('violin', 'Bass')) },
  l35: {}, l19: {}, l20: {}
};
function addText(id, L) {
  if (!L || !L.pages) return L; const key = id + ':' + AR(), add = ADD[key] || ADD[id] || [], figs = ADDFIG[key] || ADDFIG[id] || {};
  add.forEach(([i, ...txt]) => { const pg = L.pages[i]; if (!pg) return; const h = p(...txt), j = pg.x.indexOf('<div class="th-box"'); pg.x = j < 0 ? pg.x + h : pg.x.slice(0, j) + h + pg.x.slice(j); });
  Object.keys(figs).forEach(i => { const pg = L.pages[+i]; if (pg && !pg.fig) { try { pg.fig = figs[i](); } catch (e) {} } });
  const qm = QM[key] || QM[id]; if (qm && L.quiz && !L.quiz.some(q => q.m)) L.quiz.push({ q: 'Ordne richtig zu:', m: qm });
  return L;
}
/* Ausbau Teil 2: weitere Sätze, damit jede Lektion 15–25 Sätze hat */
const ADD2 = {
  l24: [[1, 'Viele Kinderlieder stehen in Dur.'], [2, 'Höre genau auf die Terz, denn sie entscheidet über Dur oder Moll.']],
  l1: [[0, 'Ohne Luft gibt es keinen Schall, darum ist es im Weltall ganz still.'], [3, 'Auch Geräusche können Musik sein, zum Beispiel ein Regenmacher oder eine Rassel.'], [4, 'Eine Pause in der Musik ist also keine Lücke, sondern ein Teil des Stücks.']],
  l2: [[1, 'Menschen hören ungefähr von 20 bis 20 000 Hertz.'], [1, 'Hunde und Fledermäuse hören sogar noch viel höhere Töne.'], [3, 'Wenn du eine Melodie singst, kannst du die Bewegung mit der Hand nachzeigen.']],
  l3: [[0, 'Wenn du kräftiger blasen, streichen oder schlagen musst, wird der Ton lauter.'], [1, 'Das Zeichen steht immer unter den Noten.'], [2, 'Ein crescendo macht Musik spannend, ein decrescendo lässt sie zur Ruhe kommen.'], [2, 'Am Ende vieler Lieder wird die Musik leiser und hört dann ganz auf.']],
  l4: [[0, 'Ein langer Ton kann so lang sein wie ein ganzer Atemzug.'], [1, 'Dein Herz schlägt in Ruhe etwa 70-mal in der Minute.'], [2, 'Ein Marsch hat ungefähr 120 BPM, das passt gut zum Gehen.'], [2, 'Ein Metronom zeigt dir das Tempo mit einem Klick an.'], [3, 'Klatsche den Puls und sprich dabei den Rhythmus, so spürst du beide gleichzeitig.']],
  l11: [[0, 'Je mehr eine Note „ausgefüllt“ ist, desto kürzer ist sie meistens.'], [1, 'Der Hals einer Note ist ungefähr so lang wie drei Zwischenräume.'], [2, 'Bei langen Noten musst du gut weiterzählen.'], [3, 'Eine ganze Note kannst du in zwei Halbe oder in vier Viertel teilen.']],
  l14: [[0, 'Der Punkt steht immer rechts neben dem Notenkopf.'], [0, 'Eine punktierte halbe Note passt genau in einen 3/4-Takt.'], [1, 'Viele bekannte Lieder beginnen mit einer punktierten Viertel.'], [2, 'Ein Haltebogen ist eine kleine Brücke zwischen zwei Noten.'], [3, 'Beim Singen bedeutet der Bindebogen oft: mehrere Töne auf eine Silbe.']],
  l17: [[0, 'Im 4/4-Takt kannst du gut marschieren oder tanzen.'], [1, 'Den 3/4-Takt kannst du schunkeln: Auf der 1 neigst du dich zur Seite.'], [2, 'Klatsche auf die 1 und patsche auf die anderen Schläge, dann hörst du den Takt deutlich.'], [3, 'Wer dirigiert, gibt mit einem Auftakt das Zeichen zum gemeinsamen Beginn.']],
  l31: [[0, 'Jede Stufe ist ein bisschen lauter als die vorige.'], [1, 'Ein crescendo dauert oft mehrere Takte.'], [2, 'Plötzliche Wechsel überraschen den Zuhörer.'], [3, 'Wie laut forte genau ist, hängt vom Raum und vom Stück ab.']],
  l21: [[0, 'Auf der Gitarre ist ein Halbton genau ein Bund.'], [1, 'Ein Ganzton auf der Gitarre sind zwei Bünde.'], [2, 'In der C-Dur-Tonleiter gibt es nur diese zwei Halbtonschritte.'], [2, 'Alle anderen Schritte zwischen weißen Tasten sind Ganztöne.']],
  l22: [[0, 'Das Kreuz sieht aus wie ein kleiner Gartenzaun.'], [1, 'Das Be sieht aus wie ein kleines b.'], [2, 'Das Auflösungszeichen sieht aus wie ein schiefes Viereck mit zwei Strichen.'], [2, 'Im nächsten Takt gilt das Vorzeichen nicht mehr, außer es steht wieder davor.']],
  l26: [[0, 'Du zählst immer vom unteren zum oberen Ton.'], [0, 'Dabei zählst du die Linien und Zwischenräume im Notensystem.'], [1, 'Die Prime ist eigentlich gar kein Abstand, denn beide Töne sind gleich.'], [1, 'Bei der Oktave klingen beide Töne fast wie einer.'], [2, 'Mit diesen Liedanfängen kannst du Intervalle leichter singen und hören.']],
  l43: [[0, 'Gitarre und Keyboard spielen die Akkorde, der Gesang bringt die Melodie.'], [1, 'Ohne Verstärker hört man eine E-Gitarre kaum.'], [1, 'Der E-Bass funktioniert genauso wie die E-Gitarre, hat aber meist vier dicke Saiten.'], [2, 'Viele moderne Songs werden heute fast nur am Computer gemacht.']],
  l28: [[0, 'Mit Akkordsymbolen brauchst du für die Begleitung keine ganzen Noten.'], [1, 'Eine kleine 7 beim Durakkord macht den Klang spannender.'], [2, 'Steht kein neues Symbol über dem Takt, spielst du den alten Akkord weiter.'], [2, 'Übe die Wechsel zuerst langsam ohne Gesang.'], [2, 'Später kannst du dazu singen.']],
  l29: [[0, 'Mit diesen drei Akkorden kannst du sehr viele Lieder begleiten.'], [1, 'Die Dominante will zur Tonika zurück.'], [2, 'Probiere es aus: Höre die Kadenz und stoppe vor dem letzten Akkord.'], [2, 'Du spürst dann, dass etwas fehlt.']],
  l25: [[0, 'Ein Lied in G-Dur hat ein fis als Vorzeichen.'], [1, 'Gegen den Uhrzeigersinn geht es eine Quinte tiefer.'], [1, 'Dort kommt jedes Mal ein Be dazu.'], [2, 'Die Reihenfolge der Be ist genau umgekehrt wie die der Kreuze.']],
  l18: [[0, 'Du kannst im 2/4-Takt gut auf der Stelle gehen.'], [1, 'Der 6/8-Takt klingt schaukelnd, wie ein Boot auf Wellen.'], [1, 'Viele Wiegenlieder und Seemannslieder stehen im 6/8-Takt.'], [2, 'Auch der 3/8-Takt hat drei Achtel pro Takt.'], [2, 'Beim Hören hilft es, auf die Bewegung zu achten.'], [2, 'Gehen passt zum 2/4-Takt, Schaukeln zum 6/8-Takt.']],
  l19: [[0, 'Der Auftakt klingt wie ein kleiner Anlauf.'], [0, 'Oft ist der Auftakt nur eine einzige Note.'], [1, 'So passt das Lied am Ende genau auf.'], [1, 'Wenn du ein Lied mit Auftakt wiederholst, geht es ohne Lücke weiter.']],
  l20: [[0, 'Synkopen klingen frech und schwungvoll.'], [0, 'Im Jazz, Pop und Rock gibt es sehr viele Synkopen.'], [0, 'Halte beim Klatschen den Puls mit dem Fuß, dann spürst du die Synkope besser.'], [1, 'Triolen klingen rund und rollend.'], [1, 'Eine Triole dauert genauso lang wie zwei normale Noten.'], [1, 'Auch Viertel können eine Triole bilden.']],
  l35: [[0, 'So erkennst du die Form eines Stücks.'], [1, 'Das Rondo kommt aus Frankreich und war ein Rundtanz.'], [2, 'Der Refrain ist meistens der Teil, den man sich am besten merkt.'], [2, 'Oft ist die Bridge ganz anders als der Rest des Songs.']],
  l34: [[0, 'Das spart Platz und Papier.'], [1, 'Die Klammern stehen über den Takten.'], [2, 'Lies vor dem Spielen den Weg einmal mit dem Finger durch.']],
  l33: [[0, 'So kann dieselbe Melodie ganz verschieden klingen.'], [0, 'Die Zeichen stehen beim Notenkopf, nicht am Hals.'], [1, 'Beim Singen klingt legato weich und fließend.'], [1, 'Staccato klingt beim Klavier wie kleine Tupfer.'], [2, 'Ein Akzent fällt sofort auf, weil er lauter ist als die Töne daneben.'], [2, 'Die Fermate steht oft am Ende eines Stücks.'], [2, 'Wie lange man sie hält, zeigt der Dirigent.']],
  l44: [[0, 'Das Cello hält man zwischen den Knien.'], [0, 'Den Kontrabass spielt man im Stehen oder auf einem hohen Hocker.'], [1, 'Mit Vibrato klingt der Ton warm und lebendig.'], [2, 'Die Harfe hat bis zu 47 Saiten.'], [2, 'Auf der Gitarre kann man Melodien und Akkorde spielen.'], [2, 'Die Ukulele ist eine kleine Gitarre mit vier Saiten aus Hawaii.']],
    'l5:sing': [[0, 'Wie bei jedem Instrument musst du auch deine Stimme pflegen und üben.'], [3, 'Diese Zeit nennt man Stimmbruch oder Stimmwechsel.'], [3, 'Trink viel Wasser und schrei nicht, dann bleibt deine Stimme gesund.']],
  'l5:blas': [[0, 'Je kürzer das Rohr, desto höher der Ton.'], [2, 'Bei der Querflöte bläst du über ein Loch, wie über eine Flasche.'], [3, 'Tiefe Instrumente wie das Tenorhorn spielen oft die Begleitung.']],
  'l8c:drum': [[1, 'Die Becken stehen über dem System oder auf der obersten Linie.'], [2, 'Eine offene Hi-Hat bekommt oft ein kleines o über der Note.'], [3, 'Übe den Schlüssel ein paar Mal, dann geht es ganz leicht.']],
  'l10:allg': [[0, 'Der Name c bleibt gleich, aber die Höhe ändert sich.'], [1, 'Danach kommt die zweigestrichene Oktave mit zwei Strichen: c’’.'], [1, 'Das eingestrichene c liegt in der Mitte der Klaviatur.'], [2, 'Hilfslinien sind kurze Linien über oder unter dem Notensystem.'], [2, 'Mit ihnen kann man auch sehr hohe und sehr tiefe Töne aufschreiben.']],
  'l10:drum': [[1, 'Die Hi-Hat steht über der obersten Linie und hat ein Kreuz.'], [2, 'Zähle beim Lesen laut mit: „1 und 2 und 3 und 4 und“.'], [3, 'Wenn die Bass Drum mit der Hi-Hat zusammen kommt, triffst du beide gleichzeitig.']],
  'l10:klav': [[0, 'Oben steht der Violinschlüssel für die rechte Hand.'], [0, 'Unten steht der Bassschlüssel für die linke Hand.'], [1, 'Im Bassschlüssel steht das c’ auf der ersten Hilfslinie über dem System.'], [2, 'Der Daumen ist immer der Finger 1, der kleine Finger der Finger 5.'], [2, 'Ein guter Fingersatz macht schwierige Stellen viel leichter.']],
  'l10:sing': [[0, 'Männer singen meistens Tenor oder Bass.'], [1, 'Unter dem Tenor-Violinschlüssel steht eine kleine 8.'], [1, 'Sie bedeutet: eine Oktave tiefer singen.'], [2, 'Ein langer Strich nach einer Silbe zeigt, dass du sie über mehrere Noten hältst.']],
  'l10:blas': [[0, 'Zwischen Griff und Ton gibt es eine feste Ordnung.'], [1, 'Hohe Töne brauchen mehr Lippenspannung und schnelle Luft.'], [2, 'Darum gibt es in der Bläserklasse für jedes Instrument eigene Noten.'], [2, 'Dann klingen am Ende alle Instrumente zusammen richtig.']],
  'l10:band': [[0, 'Über dem Akkordsymbol steht manchmal noch der Rhythmus.'], [1, 'Die Zahl auf der Linie sagt dir, in welchem Bund du greifst.'], [1, 'Den Rhythmus zeigt die Tabulatur oft nicht.'], [2, 'Darum hörst du dir den Song am besten vorher an.'], [2, 'Dann weißt du, wie die Stelle klingen soll.']],
  'l15:allg': [[0, 'Kurze Töne klingen gut auf Holzblock und Klanghölzern.'], [1, 'Das Wort Ostinato kommt aus dem Italienischen und heißt „hartnäckig“.'], [1, 'Ein Ostinato gibt der Gruppe Halt.'], [2, 'Die Pauke kann sogar verschiedene Töne spielen.']],
  'l15:drum': [[0, 'Sechzehntel zählst du „1 e und e“.'], [0, 'Zähle am Anfang immer laut mit.'], [1, 'Beim Wechselschlag spielst du immer abwechselnd rechts und links.'], [1, 'Das schreibt man R L R L.'], [1, 'Übe das Sticking langsam und gleichmäßig.'], [2, 'Übe erst Hi-Hat und Bass Drum zusammen.'], [2, 'Dann nimmst du die Snare dazu.'], [2, 'So wird der Beat Schritt für Schritt fertig.']],
  'l15:klav': [[0, 'Sprich den Rhythmus dabei laut mit.'], [1, 'Übe jede Hand zuerst allein.'], [2, 'Werde erst schneller, wenn es langsam ganz sicher klappt.']],
  'l15:sing': [[0, 'So kannst du jeden Rhythmus zuerst sprechen.'], [1, 'Sprich den Rhythmus deines Namens und klatsche dazu.'], [1, 'Du kannst auch Wörter aneinanderhängen und so einen Rhythmus bauen.'], [2, 'Tiefe Klänge stehen unten, hohe Klänge oben.'], [2, 'Schon ein Klassenchor kann so einen ganzen Rhythmus-Song machen.']],
  'l15:blas': [[0, 'Ohne Zunge klingen die Töne verschwommen.'], [1, 'Ein langer Ton muss bis zum Ende gleich laut bleiben.'], [2, 'Atme ruhig durch die Nase oder den Mund ein.']],
  'l15:band': [[0, 'Zum Groove gehört, dass alle das gleiche Tempo fühlen.'], [0, 'Niemand darf zu schnell oder zu langsam werden.'], [1, 'Hör beim Spielen immer auf die Bass Drum.'], [1, 'So spielen Bass und Schlagzeug wie ein Team.'], [2, 'Klatsche zuerst nur auf den Offbeat.'], [2, 'Das ist am Anfang schwer, macht aber viel Spaß.']],
  'l30:allg': [[0, 'Die Begleitung steht meistens im Hintergrund.'], [0, 'Sie ist leiser als die Melodie.'], [0, 'Ohne Begleitung klingt eine Melodie oft leer.'], [0, 'Ohne Melodie fehlt aber das Wichtigste.'], [1, 'Bei einer Band singt die Sängerin oder der Sänger die Melodie.'], [1, 'Gitarre, Keyboard und Bass spielen die Begleitung.'], [1, 'Das Schlagzeug gibt den Rhythmus.'], [1, 'Höre bei einem Lied genau hin, wer gerade die Melodie spielt.']],
  'l30:drum': [[0, 'Im Refrain spielt er oft lauter und kräftiger.'], [0, 'Vor einem neuen Teil spielt er oft ein Fill.'], [1, 'Zähle die Takte mit, dann weißt du, wann der Wechsel kommt.'], [1, 'Höre auch auf den Bass, er zeigt die Akkordwechsel deutlich.'], [1, 'So bleibst du immer im Song.'], [1, 'Gute Schlagzeuger hören also nicht nur auf den Rhythmus.']],
  'l30:klav': [[0, 'So hast du schon eine volle Begleitung.'], [0, 'Am Anfang reichen dafür ganz einfache Griffe.'], [1, 'Im 3/4-Takt spielst du Bass auf 1, Akkord auf 2 und 3.'], [1, 'Bei ruhigen Liedern kannst du die Akkordtöne nacheinander spielen.'], [1, 'Das nennt man ein gebrochenes Muster.'], [1, 'Wähle ein Muster, das zum Lied passt.']],
  'l30:sing': [[0, 'Auch das Lied mit einer zweiten Stimme ist mehrstimmig.'], [1, 'Es hilft auch, die eigene Stimme vorher gut zu üben.'], [1, 'Im Chor singen viele Menschen eine Stimme gemeinsam.']],
  'l30:blas': [[0, 'Jede Stimme ist für den Klang wichtig.'], [0, 'Die tiefen Instrumente spielen den Bass.'], [1, 'Hört einander zu, während ihr spielt.'], [1, 'Spielt leiser, wenn eure Stimme nur begleitet.'], [1, 'Wer die Melodie hat, darf etwas lauter spielen.']],
  'l30:band': [[0, 'Weitere häufige Folgen sind I – IV – V oder vi – IV – I – V.'], [0, 'Die Folge wiederholt sich meistens alle vier Takte.'], [0, 'Darum kann man viele Songs schnell lernen.'], [1, 'Die Stufen bleiben gleich, nur die Akkorde ändern sich.'], [1, 'In G-Dur heißt I – V – vi – IV also G – D – Em – C.'], [1, 'So kann die Band den Song an die Stimme der Sängerin oder des Sängers anpassen.'], [1, 'Spiele die Folge erst langsam und zähle mit.']]
};
Object.keys(ADD2).forEach(k => { ADD[k] = (ADD[k] || []).concat(ADD2[k]); });
ADDFIG.l31 = { 3: () => `<svg class="th-svg" viewBox="0 0 320 90" role="img" aria-label="Lautstärke-Kurve von pp bis ff und zurück"><path class="th-draw" d="M10 70 C60 70 80 20 140 18 S220 60 250 30 S300 60 310 70" stroke="#6a3fa0" stroke-width="4" fill="none" stroke-linecap="round"/>${[['pp',10],['mf',90],['ff',140],['p',205],['sf',250],['pp',300]].map(([t,x]) => `<text class="th-lab2" x="${x}" y="88" font-style="italic" font-weight="700">${t}</text>`).join('')}</svg>` };
/* Zuordnen-Aufgaben für Lektionen mit wenigen Fragen */
const QM = {
  l19: [['Auftakt', 'unvollständiger erster Takt'], ['Schlusstakt', 'ergänzt den Auftakt'], ['betonte Zählzeit', 'die 1']],
  l20: [['Synkope', 'Betonung auf dem „und“'], ['Triole', 'drei Noten auf zwei'], ['kleine 3 über den Noten', 'Zeichen für die Triole']],
  l35: [['A – B – A', 'dreiteilige Liedform'], ['A – B – A – C – A', 'Rondo'], ['Refrain', 'gleiche Melodie, gleicher Text']],
  l34: [['‖: :‖', 'Wiederholung'], ['D.C.', 'zurück zum Anfang'], ['Fine', 'Ende']],
  'l10:allg': [['C', 'große Oktave'], ['c', 'kleine Oktave'], ['c’', 'eingestrichene Oktave']],
  'l10:drum': [['unterster Zwischenraum', 'Bass Drum'], ['3. Zwischenraum', 'Snare'], ['Kreuz über dem System', 'Hi-Hat']],
  'l10:klav': [['Violinschlüssel', 'rechte Hand'], ['Bassschlüssel', 'linke Hand'], ['Finger 1', 'Daumen']],
  'l10:sing': [['Sopran', 'hohe Frauen- und Kinderstimme'], ['Alt', 'tiefe Frauenstimme'], ['Bass', 'tiefe Männerstimme']],
  'l10:blas': [['Griff', 'welche Ventile oder Klappen'], ['Tonumfang', 'tiefster bis höchster Ton'], ['notiert c, klingt b', 'Trompete in B']],
  'l10:band': [['Am', 'a-Moll-Akkord'], ['Tabulatur', 'Linien = Saiten'], ['0 auf der Linie', 'leere Saite']],
  'l30:allg': [['Melodie', 'kann man mitsingen'], ['Bass', 'tiefste Stimme'], ['Akkorde', 'mehrere Töne gleichzeitig']],
  'l30:drum': [['Strophe', 'eher zurückhaltend'], ['Refrain', 'kräftiger und lauter'], ['Fill', 'Überleitung zum nächsten Teil']],
  'l30:klav': [['linke Hand', 'Grundton im Bass'], ['rechte Hand', 'Akkord'], ['gebrochenes Muster', 'Akkordtöne nacheinander']],
  'l30:sing': [['Kanon', 'alle singen dieselbe Melodie versetzt'], ['mehrstimmig', 'verschiedene Töne gleichzeitig'], ['eigene Stimme halten', 'nicht zur Nachbarstimme rutschen']],
  'l30:blas': [['Melodie', 'darf etwas lauter sein'], ['Begleitung', 'leiser spielen'], ['intonieren', 'genau die richtige Tonhöhe treffen']],
  'l30:band': [['I', 'Tonika'], ['V', 'Dominante'], ['IV', 'Subdominante']]
};
ADDFIG['l15:klav'] = { 2: () => `<div class="th-acc"><b>1</b><span>2</span><b>3</b><span>4</span></div>` };
ADDFIG['l15:sing'] = { 2: () => row(icon('voice', 'Stimme'), icon('drum', 'Körper als Trommel')) };
ADDFIG['l15:band'] = { 0: () => `<div class="th-acc"><b>1</b><span>und</span><b>2</b><span>und</span><b>3</b><span>und</span><b>4</b><span>und</span></div>` };

Object.keys(LESSONS).forEach(id => { const f = LESSONS[id]; LESSONS[id] = () => addText(id, f()); });

/* ================= INSTRUMENTENKUNDE (Martin 9.12.2026) =================
   5. Klasse: Instrumente kennenlernen (l45–l49) · 6. Klasse: Das Sinfonieorchester (l41, l44, l50–l53) · 7. Klasse: Bandinstrumente (l43, l54–l58)
   Echte Fotos aus fotos.js (FOTO.tag, erst bei Bedarf geladen), Hörbeispiele selbst berechnet, 3–4 Übungen je Seite. */
const IK_IDS = new Set(['l41', 'l43', 'l44', 'l45', 'l46', 'l47', 'l48', 'l49', 'l50', 'l51', 'l52', 'l53', 'l54', 'l55', 'l56', 'l57', 'l58']);
const FT = (k, cls) => window.FOTO ? FOTO.tag('th-' + k, cls || '') : '';
const fotos = (...ks) => `<div class="th-fotos">${ks.map(k => FT(k, 'klein')).join('')}</div>`;
/* Klang je Instrument: [Name, Synth-Klang, Grundton] */
const INS = {
  geige: ['Violine (Geige)', 'violin', 67], bratsche: ['Viola (Bratsche)', 'violin', 60], cello: ['Violoncello (Cello)', 'cello', 48], kontrabass: ['Kontrabass', 'cello', 36],
  harfe: ['Harfe', 'guitar', 60], gitarre: ['Gitarre', 'guitar', 52], hackbrett: ['Hackbrett', 'cembalo', 67], zither: ['Zither', 'guitar', 64],
  querfl: ['Querflöte', 'flute', 72], piccolo: ['Piccoloflöte', 'flute', 84], blockfl: ['Blockflöte', 'recorder', 72], oboe: ['Oboe', 'sax', 69], klarinette: ['Klarinette', 'clarinet', 58], fagott: ['Fagott', 'sax', 43], sax: ['Saxophon', 'sax', 61],
  trompete: ['Trompete', 'trumpet', 65], horn: ['Horn', 'horn', 53], posaune: ['Posaune', 'trombone', 48], tuba: ['Tuba', 'tuba', 34],
  pauke: ['Pauke', 'pauke', 43], xylophon: ['Xylophon', 'xylo', 72], glockenspiel: ['Glockenspiel', 'glock', 79], metallophon: ['Metallophon', 'metallo', 67],
  klavier: ['Klavier', 'piano', 60], orgel: ['Orgel', 'organ', 60], cembalo: ['Cembalo', 'cembalo', 60], keyboard: ['Keyboard', 'epiano', 60],
  stimme: ['Stimme', 'voice', 64], egit: ['E-Gitarre', 'egit', 52], ebass: ['E-Bass', 'bass', 33]
};
const TUNE = [[0, 1], [2, 1], [4, 1], [5, 1], [7, 2], [7, 2], [9, 1], [9, 1], [9, 1], [9, 1], [7, 3]];
const demo = (k, l) => { const [n, inst, b] = INS[k]; return k === 'pauke' ? { l: l || n + ' anhören', f: t => { [43, 43, 38, 43].forEach((m, i) => I('pauke', m, t + i * 0.55, 1)); return 3.4; } } : S.seq(l || n + ' anhören', inst, TUNE.map(([d, x]) => [b + d, x]), 116); };
const PERC = { trommel: ['Trommel', 'handtrommel'], triangel: ['Triangel', 'triangel'], holzblock: ['Holzblock', 'holzblock'], schellen: ['Schellenkranz', 'schellen'], becken: ['Becken', 'becken'], claves: ['Klanghölzer', 'claves'] };
const hit = k => ({ l: PERC[k][0] + ' anhören', f: t => { [0, 0.4, 0.8, 1.0, 1.2].forEach((x, i) => P(PERC[k][1], t + x, i === 0 ? 1 : 0.7)); return 2.4; } });
/* Übungs-Bausteine */
const IKX = {
  /* Hören: Welches Instrument? */
  hoer: (t, ks, n) => X.drill(t, () => { const k = pick(ks); return { q: 'Welches Instrument hörst du?', snd: demo(k, 'Anhören'), o: ks.map(x => INS[x][0]), a: ks.indexOf(k), w: 'Das war: ' + INS[k][0] + '.' }; }, n || 5),
  /* Foto: Welches Instrument ist das? */
  foto: (t, ks, n) => X.drill(t, () => { const k = pick(ks), wr = shuffle(ks.filter(x => x !== k)).slice(0, 3); return { q: 'Wie heißt dieses Instrument?', fig: FT(k, 'quiz'), o: [k, ...wr].map(x => INS[x] ? INS[x][0] : x), a: 0, mix: true, w: 'Das ist: ' + (INS[k] ? INS[k][0] : k) + '.', after: INS[k] ? demo(k, '') : null }; }, n || 4),
  /* Zuordnen zu einer Gruppe: list = [[Instrument-Schlüssel oder Name, Gruppe], …] */
  grp: (t, groups, list, n) => X.drill(t, () => { const [k, g] = pick(list), nm = INS[k] ? INS[k][0] : k; return { q: 'Wohin gehört: ' + nm + '?', snd: INS[k] ? demo(k, nm + ' anhören') : null, o: groups, a: groups.indexOf(g), w: nm + ' → ' + g + '.' }; }, n || 5),
  /* Wissensfragen als Runden: qs = [[Frage, [Antworten], richtigerIndex, Erklärung], …] */
  quiz: (t, qs, n) => X.drill(t, () => { const [q, o, a, w] = pick(qs); return { q, o, a, w, mix: true }; }, n || Math.min(4, qs.length)),
  hilo: (t, a, b) => X.drill(t, () => { const sw = Math.random() < 0.5, x = sw ? b : a, y = sw ? a : b, hi = INS[x][2] > INS[y][2];
    return { q: 'Klingt das zweite Instrument höher oder tiefer?', snd: { l: 'Anhören', f: tt => { const [, i1, m1] = INS[x], [, i2, m2] = INS[y]; I(i1, m1, tt, 0.9); I(i1, m1 + 4, tt + 0.6, 0.9); I(i2, m2, tt + 1.6, 0.9); I(i2, m2 + 4, tt + 2.2, 0.9); return 3.6; } }, o: ['höher', 'tiefer'], a: hi ? 1 : 0, w: `Erst ${INS[x][0]}, dann ${INS[y][0]}.` }; }, 4)
};
/* Lektion aus Daten bauen: pages = [{ h, x: [Absätze], box, fig, snd, ex }] */
const IKL = {}, IKQ = {};
function ikDef(id, def) {
  IKL[id] = def;
  LESSONS[id] = () => { const d = IKL[id](); return { t: TITLES()[id], pages: d.pages.map(pg => ({ h: pg.h, x: p(...pg.x) + (pg.box ? box(pg.box) : ''), fig: pg.fig || '', snd: pg.snd || [] })), quiz: d.quiz.concat(d.qm ? [{ q: 'Ordne richtig zu:', m: d.qm }] : []) }; };
  EXF[id] = () => IKL[id]().pages.map(pg => pg.ex || []);
}
const instNames = ks => ks.map(k => INS[k][0]);

/* ---------- 5. Klasse: Instrumente kennenlernen ---------- */
ikDef('l45', () => ({
  pages: [
    { h: 'Ohne Schwingung kein Ton', x: ['Jedes Instrument braucht etwas, das schwingt. Das nennt man den <b>Klangerzeuger</b>. Bei der Gitarre ist es die Saite, bei der Trommel das Fell, bei der Flöte die Luft im Rohr und beim Xylophon die Holzplatte.', 'Eine Stimmgabel zeigt das besonders gut: Schlägt man sie an, schwingen ihre Zinken so schnell hin und her, dass man es nicht mehr sieht. Hält man sie ins Wasser, spritzt es!'],
      fig: row(FT('stimmgabel'), FT('trommel')), snd: [S.one('Stimmgabel: ein reiner Ton', 'sine', 69, 2.2), hit('trommel')],
      ex: [X.do('Leg die Hand vorne an deinen Hals und summe ein „mmm“. Spürst du die Schwingung deiner Stimmlippen?'), X.do('Spanne ein Gummiband über eine offene Dose oder Schachtel und zupfe es. Was schwingt hier, was wird lauter?'), IKX.quiz('Was schwingt hier?', [['Was schwingt bei der Gitarre?', ['die Saite', 'das Holz allein', 'die Luft im Mund'], 0, 'Die Saite schwingt, der Holzkörper verstärkt.'], ['Was schwingt bei der Trommel?', ['das Fell', 'der Stock', 'der Boden'], 0, 'Das gespannte Fell schwingt.'], ['Was schwingt bei der Flöte?', ['die Luft im Rohr', 'das Rohr aus Holz', 'die Finger'], 0, 'Die Luftsäule im Rohr schwingt.'], ['Was schwingt beim Xylophon?', ['die Holzplatte', 'der Schlägel', 'der Tisch'], 0, 'Die Holzplatte (der Klangstab) schwingt.']], 4)] },
    { h: 'Der Resonanzkörper macht laut', x: ['Eine Saite allein klingt sehr leise. Darum haben viele Instrumente einen <b>Resonanzkörper</b>: einen hohlen Körper aus Holz, der mitschwingt und den Klang verstärkt.', 'Bei der Gitarre und der Geige ist das der Holzkasten mit dem Schallloch. Beim Xylophon hängen manchmal Röhren unter den Platten, die den Ton verlängern.', 'Elektrische Instrumente wie die E-Gitarre brauchen keinen hohlen Körper. Bei ihnen übernimmt ein <b>Verstärker</b> mit Lautsprecher diese Aufgabe.'],
      fig: row(FT('gitarre'), FT('egit')), snd: [demo('gitarre'), demo('egit')],
      ex: [X.do('Halte eine schwingende Stimmgabel (oder ein summendes Handy) in die Luft und dann auf eine Tischplatte. Wann ist es lauter? Der Tisch wird zum Resonanzkörper!'), IKX.quiz('Resonanzkörper', [['Wozu dient der Resonanzkörper?', ['Er verstärkt den Klang', 'Er macht den Ton höher', 'Er stimmt das Instrument'], 0, 'Er schwingt mit und macht den Klang lauter.'], ['Was hat die E-Gitarre statt eines hohlen Körpers?', ['einen Verstärker', 'ein Fell', 'eine Pfeife'], 0, 'Tonabnehmer und Verstärker machen sie laut.'], ['Woraus ist der Resonanzkörper einer Geige?', ['aus Holz', 'aus Plastik', 'aus Metall'], 0, 'Geigen werden aus Fichte und Ahorn gebaut.']], 3), X.do('Klopfe mit dem Fingerknöchel auf verschiedene Dinge im Raum: Tisch, Schrank, Fensterbank. Welcher „Resonanzkörper“ klingt am vollsten?')] },
    { h: 'Fünf Wege zum Klang', x: ['Man kann Instrumente danach ordnen, wie der Ton entsteht. So kommt man zu fünf großen Gruppen:', '<b>Saiteninstrumente</b> (gestrichen, gezupft oder geschlagen) – <b>Blasinstrumente</b> (Holz und Blech) – <b>Schlaginstrumente</b> – <b>Tasteninstrumente</b> – <b>elektronische Instrumente</b>.', 'Manche Instrumente passen in zwei Gruppen. Das Klavier hat Tasten, aber drinnen schlagen Hämmer auf Saiten. Darum zählt man es auch zu den Saiteninstrumenten.'],
      fig: fotos('geige', 'trompete', 'xylophon', 'klavier'), snd: [demo('geige'), demo('trompete'), demo('xylophon'), demo('klavier')],
      ex: [IKX.grp('Ordne die Instrumente den Gruppen zu', ['Saiten', 'Blasen', 'Schlagen', 'Tasten'], [['geige', 'Saiten'], ['harfe', 'Saiten'], ['trompete', 'Blasen'], ['querfl', 'Blasen'], ['xylophon', 'Schlagen'], ['pauke', 'Schlagen'], ['orgel', 'Tasten'], ['klavier', 'Tasten']], 6), IKX.hoer('Hör genau: Welches Instrument spielt?', ['geige', 'trompete', 'xylophon', 'klavier']), X.do('Spiel „Instrumente raten“ pantomimisch: Mach ohne Ton vor, wie man ein Instrument spielt (zupfen, streichen, blasen, schlagen, Tasten drücken). Die anderen raten.')] },
    { h: 'Musik aus der Küche', x: ['Instrumente kann man auch selbst bauen. Gläser mit verschieden viel Wasser klingen unterschiedlich hoch. Je mehr Wasser im Glas ist, desto tiefer klingt es beim Anschlagen.', 'Aus einer Dose mit Reis wird eine Rassel, aus Gummibändern über einer Schachtel eine kleine Gitarre. Ein Kamm mit Papier wird zu einem summenden Blasinstrument.'],
      box: 'Merke: Jedes Instrument hat einen Klangerzeuger, der schwingt (Saite, Luft, Fell, Platte). Ein Resonanzkörper oder ein Verstärker macht den Klang lauter. Fünf Gruppen: Saiten, Blasen, Schlagen, Tasten, Elektronik.',
      fig: `<div class="th-glas">${[90, 70, 50, 30].map((h, i) => `<span style="--h:${h}%"><i></i><b>${['c', 'e', 'g', 'c’'][i]}</b></span>`).join('')}</div>`, snd: [S.seq('Gläser-Melodie', 'glock', [[72, 1], [76, 1], [79, 1], [84, 2]], 100)],
      ex: [X.do('Fülle 4 Gläser verschieden hoch mit Wasser und schlage sie vorsichtig mit einem Löffel an. Sortiere sie von tief nach hoch.'), X.do('Bastle eine Rassel aus einer Dose oder Flasche mit Reis, Linsen oder Nudeln. Wie klingt sie mit wenig, wie mit viel Füllung?'), X.tap('Spiel mit deinem Küchen-Instrument (oder klatsche) diesen Rhythmus.', 90, [0, 1, 2, 2.5, 3]), IKX.quiz('Gläser-Experiment', [['Welches Glas klingt am tiefsten?', ['das mit dem meisten Wasser', 'das leere Glas', 'alle gleich'], 0, 'Mehr Wasser = langsamere Schwingung = tiefer.'], ['Was ist bei einer Rassel der Klangerzeuger?', ['die Körner, die anstoßen', 'die Luft', 'eine Saite'], 0, 'Die Körner schlagen gegen die Wand.']], 2)] }
  ],
  quiz: [
    { q: 'Was braucht jedes Instrument, damit ein Ton entsteht?', o: ['Etwas, das schwingt', 'Strom', 'Tasten'], a: 0, w: 'Ohne Schwingung kein Ton.' },
    { q: 'Wie heißt der hohle Körper, der den Klang verstärkt?', o: ['Resonanzkörper', 'Schalltrichter', 'Notenständer'], a: 0, w: 'Er schwingt mit und macht den Klang lauter.' },
    { q: 'Was schwingt bei der Trommel?', o: ['das Fell', 'die Luft im Mund', 'eine Saite'], a: 0, w: 'Das gespannte Fell schwingt.' },
    { q: 'Was braucht eine E-Gitarre, um laut zu klingen?', o: ['einen Verstärker', 'einen großen Holzkasten', 'ein Mundstück'], a: 0, w: 'Tonabnehmer und Verstärker mit Lautsprecher.' },
    { q: 'Warum zählt das Klavier auch zu den Saiteninstrumenten?', o: ['Drinnen schlagen Hämmer auf Saiten', 'Es hat Saiten außen', 'Man zupft es'], a: 0, w: 'Die Tasten bewegen Hämmer, die auf Saiten schlagen.' },
    { q: 'Ein Glas mit viel Wasser klingt …', o: ['tiefer', 'höher', 'genauso'], a: 0, w: 'Mehr Wasser schwingt langsamer – der Ton ist tiefer.' },
    { q: 'Was zeigt eine Stimmgabel im Wasser?', o: ['Sie schwingt – das Wasser spritzt', 'Sie wird nass und klingt lauter', 'Nichts'], a: 0, w: 'Die schnellen Schwingungen bringen das Wasser zum Spritzen.' }
  ],
  qm: [['Gitarre', 'Saite'], ['Trommel', 'Fell'], ['Flöte', 'Luft im Rohr']]
}));

ikDef('l46', () => ({
  pages: [
    { h: 'Zupfen: Gitarre, Harfe, Zither', x: ['Bei <b>Zupfinstrumenten</b> wird die Saite mit dem Finger oder einem kleinen Plättchen (Plektrum) angezupft. Der Ton klingt danach langsam aus.', 'Die <b>Gitarre</b> hat sechs Saiten. Mit der linken Hand drückt man die Saiten auf die Bünde, dadurch wird die schwingende Saite kürzer und der Ton höher.', 'Die <b>Harfe</b> hat sehr viele Saiten, eine große Konzertharfe etwa 47. Die <b>Zither</b> liegt auf dem Tisch und ist in Bayern und Österreich zu Hause.'],
      fig: fotos('gitarre', 'harfe', 'zither'), snd: [demo('gitarre'), demo('harfe'), demo('zither')],
      ex: [IKX.foto('Wie heißt das Zupfinstrument?', ['gitarre', 'harfe', 'zither', 'geige']), X.do('Spanne ein Gummiband zwischen Daumen und Zeigefinger und zupfe es. Zieh die Finger auseinander: Wird der Ton höher oder tiefer?'), IKX.quiz('Zupfen', [['Wie viele Saiten hat eine Gitarre?', ['6', '4', '12'], 0, 'Die normale Gitarre hat sechs Saiten.'], ['Womit zupft man oft eine E-Gitarre?', ['mit einem Plektrum', 'mit einem Bogen', 'mit einem Schlägel'], 0, 'Das Plektrum ist ein kleines Plättchen.'], ['Wo ist die Zither besonders beliebt?', ['in Bayern und Österreich', 'in Japan', 'in Brasilien'], 0, 'Sie gehört zur alpenländischen Volksmusik.']], 3)] },
    { h: 'Streichen: die Geigenfamilie', x: ['Bei <b>Streichinstrumenten</b> streicht man mit einem <b>Bogen</b> über die Saiten. Der Bogen ist mit Pferdehaar bespannt, das mit Kolophonium (Harz) eingerieben wird, damit es die Saite mitnimmt.', 'So kann ein Ton lange klingen und sogar lauter werden. Zur Familie gehören <b>Violine</b> (Geige), <b>Viola</b> (Bratsche), <b>Violoncello</b> (Cello) und <b>Kontrabass</b>.'],
      fig: row(FT('geige'), FT('cello')), snd: [demo('geige'), demo('cello')],
      ex: [IKX.hoer('Geige oder Cello?', ['geige', 'cello'], 4), IKX.hilo('Hoch oder tief?', 'geige', 'cello'), X.do('Streiche mit einem Finger langsam und mit etwas Druck über den Rand eines Glases (vorher Finger anfeuchten). Es fängt an zu singen – genau so „streicht“ der Bogen die Saite.')] },
    { h: 'Schlagen: Hackbrett und Klavier', x: ['Man kann Saiten auch <b>anschlagen</b>. Beim <b>Hackbrett</b> schlägt man mit zwei kleinen Holzhämmerchen auf die Saiten. Es klingt hell und glitzernd und ist in der bayerischen Volksmusik beliebt.', 'Auch im <b>Klavier</b> schlagen kleine Hämmer, die mit Filz bezogen sind, auf die Saiten. Darum gehört es eigentlich zu den Saiteninstrumenten.'],
      fig: row(FT('hackbrett'), FT('klavier')), snd: [demo('hackbrett'), demo('klavier')],
      ex: [IKX.grp('Gezupft, gestrichen oder geschlagen?', ['gezupft', 'gestrichen', 'geschlagen'], [['gitarre', 'gezupft'], ['harfe', 'gezupft'], ['zither', 'gezupft'], ['geige', 'gestrichen'], ['cello', 'gestrichen'], ['kontrabass', 'gestrichen'], ['hackbrett', 'geschlagen'], ['klavier', 'geschlagen']], 6), IKX.hoer('Welches Saiteninstrument hörst du?', ['gitarre', 'geige', 'hackbrett', 'harfe']), X.do('Tippe mit zwei Bleistiften abwechselnd schnell auf den Tisch, wie ein Hackbrett-Spieler. Schaffst du einen gleichmäßigen „Wirbel“?', { timer: true })] },
    { h: 'Lang, kurz, dick, dünn', x: ['Bei allen Saiten gilt dieselbe Regel: <b>Kurze, dünne und straff gespannte</b> Saiten klingen hoch. <b>Lange, dicke und locker gespannte</b> Saiten klingen tief.', 'Darum ist der Kontrabass so groß und die Geige so klein. Beim Stimmen dreht man an den Wirbeln und macht die Saite straffer oder lockerer.'],
      box: 'Merke: Saiteninstrumente werden gezupft (Gitarre, Harfe, Zither), gestrichen (Geige, Bratsche, Cello, Kontrabass) oder geschlagen (Hackbrett, Klavier). Kurz, dünn, straff = hoch. Lang, dick, locker = tief.',
      fig: `<svg class="th-svg" viewBox="0 0 320 110" role="img" aria-label="kurze und lange Saite"><g stroke-linecap="round"><path class="th-vib" d="M20 30 L140 30" stroke="#6a3fa0" stroke-width="2"/><path class="th-vib th-slow" d="M20 80 L300 80" stroke="#2f6fb5" stroke-width="5"/></g><text class="th-lab2" x="150" y="34">kurz, dünn = hoch</text><text class="th-lab2" x="20" y="104">lang, dick = tief</text></svg>`, snd: [S.seq('kurz und lang', 'guitar', [[76, 1], [40, 2]], 70)],
      ex: [IKX.quiz('Hoch oder tief?', [['Eine kurze Saite klingt …', ['höher', 'tiefer'], 0, 'Kürzer = schneller = höher.'], ['Eine dicke Saite klingt …', ['tiefer', 'höher'], 0, 'Dicker = langsamer = tiefer.'], ['Eine straff gespannte Saite klingt …', ['höher', 'tiefer'], 0, 'Straffer = schneller = höher.'], ['Warum ist der Kontrabass so groß?', ['Lange Saiten klingen tief', 'Damit er lauter ist', 'Damit man ihn tragen kann'], 0, 'Seine langen, dicken Saiten klingen sehr tief.']], 4), X.do('Zupfe ein Gummiband und spanne es dabei mal locker, mal fest. Sing den Ton jeweils nach.'), IKX.hilo('Höher oder tiefer?', 'geige', 'kontrabass')] }
  ],
  quiz: [
    { q: 'Womit streicht man die Geige?', o: ['mit einem Bogen', 'mit einem Plektrum', 'mit Hämmerchen'], a: 0, w: 'Der Bogen ist mit Pferdehaar bespannt.' },
    { q: 'Wie wird das Hackbrett gespielt?', o: ['mit kleinen Hämmerchen geschlagen', 'gestrichen', 'geblasen'], a: 0, w: 'Man schlägt mit zwei Holzhämmerchen auf die Saiten.' },
    { q: 'Welche Saite klingt am tiefsten?', o: ['lang und dick', 'kurz und dünn', 'kurz und straff'], a: 0, w: 'Lang, dick, locker = tief.' },
    { q: 'Welches Instrument gehört zur Geigenfamilie?', o: ['Violoncello', 'Harfe', 'Zither'], a: 0, w: 'Violine, Viola, Violoncello und Kontrabass.' },
    { q: 'Wie viele Saiten hat eine große Konzertharfe ungefähr?', o: ['47', '6', '12'], a: 0, w: 'Etwa 47 Saiten.' },
    { q: 'Was macht Kolophonium?', o: ['Das Bogenhaar nimmt die Saite besser mit', 'Es macht die Saite lauter', 'Es stimmt die Geige'], a: 0, w: 'Das Harz macht das Pferdehaar griffig.' },
    { q: 'Was passiert, wenn man an der Gitarre eine Saite auf einen Bund drückt?', o: ['Die Saite wird kürzer, der Ton höher', 'Der Ton wird leiser', 'Der Ton wird tiefer'], a: 0, w: 'Die schwingende Saite wird kürzer.' }
  ],
  qm: [['Gitarre', 'gezupft'], ['Geige', 'gestrichen'], ['Hackbrett', 'geschlagen']]
}));

ikDef('l47', () => ({
  pages: [
    { h: 'Luft bringt den Ton', x: ['Bei <b>Blasinstrumenten</b> schwingt die Luft in einem Rohr. Je länger das Rohr ist, desto tiefer klingt das Instrument.', 'Mit Grifflöchern, Klappen oder Ventilen verändert man die Länge der Luftsäule und spielt so verschiedene Töne. Wichtig ist eine gute Atmung: Bläser atmen tief in den Bauch ein.'],
      fig: row(FT('blockfl'), FT('alphorn')), snd: [demo('blockfl'), S.seq('Alphorn (nachgebaut)', 'horn', [[48, 2], [55, 2], [60, 2], [64, 3], [60, 3]], 70)],
      ex: [X.do('Blase über den Rand einer leeren Flasche, bis ein Ton entsteht. Fülle etwas Wasser ein und probiere es wieder: Was passiert mit dem Ton?'), X.do('Atemübung: 4 Zählzeiten durch die Nase in den Bauch einatmen, dann auf „sss“ so lange wie möglich ausatmen. Miss die Zeit!', { timer: true }), IKX.quiz('Luft und Rohr', [['Ein langes Rohr klingt …', ['tief', 'hoch'], 0, 'Lange Luftsäule = tiefer Ton.'], ['Wofür hat die Blockflöte Löcher?', ['um verschiedene Töne zu spielen', 'damit sie leichter ist', 'zum Reinigen'], 0, 'Mit den Löchern verändert man die Länge der Luftsäule.'], ['Wie atmen Bläser ein?', ['tief in den Bauch', 'nur flach in die Brust', 'gar nicht'], 0, 'Die Bauchatmung gibt viel Luft und Kontrolle.']], 3)] },
    { h: 'Holzblasinstrumente', x: ['Bei den <b>Holzbläsern</b> entsteht der Ton auf zwei Arten. Bei <b>Flöten</b> strömt die Luft gegen eine scharfe Kante, so wie wenn du über eine Flasche bläst (Blockflöte, Querflöte).', 'Bei <b>Rohrblattinstrumenten</b> schwingt ein dünnes Blättchen aus Schilfrohr: bei der <b>Klarinette</b> und dem <b>Saxophon</b> ein einfaches Blatt, bei der Oboe und dem Fagott ein doppeltes.', 'Die Querflöte und das Saxophon sind aus Metall. Trotzdem gehören sie zu den Holzbläsern, weil der Ton wie bei Holzbläsern entsteht.'],
      fig: fotos('querfl', 'klarinette', 'oboe'), snd: [demo('querfl'), demo('klarinette'), demo('sax')],
      ex: [IKX.foto('Welches Holzblasinstrument ist das?', ['querfl', 'klarinette', 'oboe', 'blockfl']), IKX.hoer('Flöte, Klarinette oder Saxophon?', ['querfl', 'klarinette', 'sax']), X.do('Lege einen Grashalm zwischen deine Daumen, spanne ihn und blase kräftig dagegen. Er schnarrt wie ein Rohrblatt!')] },
    { h: 'Blechblasinstrumente', x: ['Bei den <b>Blechbläsern</b> summen deine Lippen in ein Mundstück. Die Lippen schwingen wie ein Rohrblatt und bringen die Luft im Rohr zum Klingen.', 'Mit fester gespannten Lippen spielt man höhere Töne. Mit <b>Ventilen</b> (Trompete, Tuba, Horn) oder dem <b>Zug</b> der Posaune verlängert man das Rohr für weitere Töne.', 'Am Ende öffnet sich das Rohr zum <b>Schalltrichter</b>, der den Klang laut nach außen trägt.'],
      fig: fotos('trompete', 'posaune', 'tuba'), snd: [demo('trompete'), demo('posaune'), demo('tuba')],
      ex: [X.do('Summe mit lockeren Lippen ein „brrr“ wie ein Pferd. Spanne die Lippen dann fester. Hörst du, wie der Ton höher wird?'), IKX.hilo('Trompete oder Tuba – welche ist höher?', 'trompete', 'tuba'), IKX.foto('Welches Blechblasinstrument ist das?', ['trompete', 'posaune', 'tuba', 'horn'])] },
    { h: 'Holz oder Blech?', x: ['Wichtig ist nicht das Material, sondern wie der Ton entsteht. Kante oder Rohrblatt bedeutet Holzbläser, summende Lippen bedeuten Blechbläser.', 'In der Bläserklasse spielen oft Querflöte, Klarinette, Altsaxophon, Trompete und Tenorhorn zusammen. Im Blasorchester und in der Blaskapelle sind beide Familien vereint.'],
      box: 'Merke: Holzbläser: Luft an einer Kante (Flöten) oder Rohrblatt (Klarinette, Saxophon, Oboe, Fagott). Blechbläser: Lippen summen ins Mundstück (Trompete, Horn, Posaune, Tuba). Langes Rohr = tiefer Ton.',
      fig: `<div class="th-cmp"><div><b>Holz</b><span>Kante oder Rohrblatt</span></div><div><b>Blech</b><span>Lippen im Mundstück</span></div></div>`, snd: [demo('klarinette'), demo('horn')],
      ex: [IKX.grp('Holz oder Blech?', ['Holzbläser', 'Blechbläser'], [['querfl', 'Holzbläser'], ['klarinette', 'Holzbläser'], ['sax', 'Holzbläser'], ['oboe', 'Holzbläser'], ['blockfl', 'Holzbläser'], ['trompete', 'Blechbläser'], ['posaune', 'Blechbläser'], ['tuba', 'Blechbläser'], ['horn', 'Blechbläser']], 6), IKX.hoer('Welcher Bläser spielt?', ['querfl', 'klarinette', 'trompete', 'tuba']), X.do('Spielt „Bläserklasse“: Jeder wählt ein Blasinstrument und spielt es pantomimisch zur Musik. Achtet auf die richtige Haltung!')] }
  ],
  quiz: [
    { q: 'Warum gehört das Saxophon zu den Holzbläsern?', o: ['Der Ton entsteht an einem Rohrblatt', 'Es ist aus Holz', 'Es hat Ventile'], a: 0, w: 'Entscheidend ist, wie der Ton entsteht.' },
    { q: 'Was schwingt bei der Trompete?', o: ['die Lippen im Mundstück', 'ein Rohrblatt', 'eine Saite'], a: 0, w: 'Die Lippen summen ins Mundstück.' },
    { q: 'Wie verlängert die Posaune ihr Rohr?', o: ['mit dem Zug', 'mit Ventilen', 'mit Löchern'], a: 0, w: 'Der Zug wird hinaus- und hineingeschoben.' },
    { q: 'Was passiert bei einem längeren Rohr?', o: ['Der Ton wird tiefer', 'Der Ton wird höher', 'Der Ton wird leiser'], a: 0, w: 'Längere Luftsäule = tiefer.' },
    { q: 'Wie entsteht der Ton bei der Querflöte?', o: ['Luft strömt gegen eine Kante', 'Ein Rohrblatt schwingt', 'Die Lippen summen'], a: 0, w: 'Wie beim Blasen über eine Flasche.' },
    { q: 'Wie heißt das Ende eines Blechblasinstruments?', o: ['Schalltrichter', 'Mundstück', 'Wirbel'], a: 0, w: 'Der Schalltrichter trägt den Klang nach außen.' },
    { q: 'Welches Instrument hat ein doppeltes Rohrblatt?', o: ['Oboe', 'Klarinette', 'Trompete'], a: 0, w: 'Oboe und Fagott haben ein Doppelrohrblatt.' }
  ],
  qm: [['Querflöte', 'Kante'], ['Klarinette', 'Rohrblatt'], ['Trompete', 'Lippen']]
}));

ikDef('l48', () => ({
  pages: [
    { h: 'Schlagen, schütteln, schaben', x: ['<b>Schlaginstrumente</b> sind die ältesten Instrumente der Welt. Man kann sie schlagen (Trommel), schütteln (Rassel, Schellenkranz) oder schaben (Guiro).', 'Manche schwingen mit einem <b>Fell</b> (Trommeln), andere sind ganz aus <b>Holz</b> (Holzblock, Klanghölzer) oder <b>Metall</b> (Triangel, Becken). Jedes Material hat seine eigene Klangfarbe.'],
      fig: fotos('trommel', 'triangel', 'cajon'), snd: [hit('trommel'), hit('holzblock'), hit('triangel'), hit('schellen')],
      ex: [X.drill('Fell, Holz oder Metall?', () => { const l = [['trommel', 'Fell'], ['holzblock', 'Holz'], ['claves', 'Holz'], ['triangel', 'Metall'], ['becken', 'Metall'], ['schellen', 'Metall']], [k, g] = pick(l); return { q: 'Aus welchem Material schwingt es?', snd: hit(k), o: ['Fell', 'Holz', 'Metall'], a: ['Fell', 'Holz', 'Metall'].indexOf(g), w: PERC[k][0] + ' → ' + g + '.' }; }, 5), X.do('Suche im Klassenzimmer drei „Instrumente“ zum Schlagen, Schütteln und Schaben (z. B. Mäppchen, Schlüsselbund, Lineal am Heft).'), X.tap('Spiel den Rhythmus auf deinem Tisch: „Schlag – Schlag – schüt-tel-schüt-tel – Schlag“.', 90, [0, 1, 2, 2.5, 3])] },
    { h: 'Mit und ohne Tonhöhe', x: ['Viele Schlaginstrumente haben <b>keine bestimmte Tonhöhe</b>: Trommel, Triangel, Becken oder Holzblock. Mit ihnen spielt man Rhythmen.', 'Andere haben eine <b>Tonhöhe</b> und können Melodien spielen: Xylophon, Glockenspiel, Metallophon und die Pauke. Man nennt sie <b>Stabspiele</b>, wenn sie Klangplatten haben.'],
      fig: row(FT('xylophon'), FT('glockenspiel')), snd: [demo('xylophon'), demo('glockenspiel'), demo('metallophon')],
      ex: [X.drill('Mit oder ohne Tonhöhe?', () => { const l = [['Xylophon', 1, demo('xylophon', 'Anhören')], ['Glockenspiel', 1, demo('glockenspiel', 'Anhören')], ['Pauke', 1, demo('pauke', 'Anhören')], ['Trommel', 0, hit('trommel')], ['Triangel', 0, hit('triangel')], ['Holzblock', 0, hit('holzblock')]], [n, t, s] = pick(l); return { q: 'Hat dieses Instrument eine bestimmte Tonhöhe?', snd: s, o: ['mit Tonhöhe', 'ohne Tonhöhe'], a: t ? 0 : 1, w: n + (t ? ' kann Melodien spielen.' : ' spielt Rhythmen ohne bestimmten Ton.') }; }, 5), IKX.hoer('Xylophon, Glockenspiel oder Metallophon?', ['xylophon', 'glockenspiel', 'metallophon']), X.key('Spiel auf den „Klangplatten“ die Tonleiter c – d – e – f – g nach oben.', [60, 62, 64, 65, 67], 60, 72)] },
    { h: 'Das Orff-Instrumentarium', x: ['Der Münchner Komponist <b>Carl Orff</b> (1895–1982) wollte, dass alle Kinder sofort Musik machen können. Mit Instrumentenbauern entwickelte er das <b>Orff-Instrumentarium</b>.', 'Dazu gehören Stabspiele (Xylophone, Metallophone, Glockenspiele) in verschiedenen Größen und kleines Schlagwerk wie Handtrommel, Klanghölzer, Schellenkranz und Triangel.', 'Bei den Stabspielen kann man einzelne Klangstäbe herausnehmen. So bleiben nur die Töne übrig, die zum Lied passen, und man kann nichts falsch spielen.'],
      fig: FT('xylophon'), snd: [S.seq('Bordun auf dem Xylophon', 'xylo', [[[48, 55], 2], [[48, 55], 2], [[48, 55], 2], [[48, 55], 2]], 90)],
      ex: [X.do('Wenn ihr Orff-Instrumente habt: Nehmt beim Xylophon f und h heraus. Jetzt klingt jede Tonfolge „richtig“ (Pentatonik). Improvisiert eine Melodie!'), X.tap('Spiele ein Ostinato auf der Handtrommel (oder patsche): immer wieder „lang – lang – kurz-kurz – lang“.', 84, [0, 1, 2, 2.5, 3, 4, 5, 6, 6.5, 7]), IKX.quiz('Carl Orff', [['Woher kam Carl Orff?', ['aus München', 'aus Wien', 'aus Berlin'], 0, 'Carl Orff war ein Münchner Komponist.'], ['Warum kann man Klangstäbe herausnehmen?', ['damit nur passende Töne übrig bleiben', 'zum Reinigen', 'damit es leichter wird'], 0, 'So kann man nichts falsch spielen.'], ['Was gehört zum kleinen Schlagwerk?', ['Klanghölzer', 'Harfe', 'Fagott'], 0, 'Handtrommel, Klanghölzer, Schellenkranz, Triangel …']], 3)] },
    { h: 'Trommeln aus aller Welt', x: ['Trommeln gibt es überall auf der Welt. Die <b>Cajón</b> kommt aus Peru: Man sitzt auf der Holzkiste und schlägt auf die Vorderseite. Die <b>Djembe</b> aus Westafrika spielt man mit den bloßen Händen.', 'Spielt man in der Mitte des Fells, klingt es tief („Bass“). Am Rand klingt es hell und knallig.'],
      box: 'Merke: Schlaginstrumente schwingen mit Fell, Holz oder Metall. Ohne Tonhöhe: Trommel, Triangel, Becken, Holzblock. Mit Tonhöhe: Xylophon, Glockenspiel, Metallophon, Pauke. Carl Orff entwickelte das Orff-Instrumentarium für Kinder.',
      fig: FT('cajon'), snd: [{ l: 'Cajón-Rhythmus (nachgebaut)', f: t => { const b = 0.3; [0, 3, 6, 8, 11, 14].forEach(i => P('bd', t + i * b)); [2, 4, 10, 12].forEach(i => P('sn', t + i * b, 0.8)); return 16 * b + 0.5; } }],
      ex: [X.tap('Spiel auf dem Tisch wie auf einer Cajón: Mitte (tief) auf 1 und 3, Rand (hell) auf 2 und 4.', 90, [0, 1, 2, 3, 4, 5, 6, 7]), X.do('Probiere am Tisch oder auf den Oberschenkeln: Wie klingt es mit der flachen Hand, mit den Fingerspitzen, mit der Faust?'), IKX.quiz('Trommeln', [['Woher kommt die Cajón?', ['aus Peru', 'aus Bayern', 'aus China'], 0, 'Die Cajón stammt aus Peru.'], ['Wo klingt ein Trommelfell am tiefsten?', ['in der Mitte', 'am Rand', 'überall gleich'], 0, 'In der Mitte schwingt das Fell am weitesten.'], ['Womit spielt man die Djembe?', ['mit den Händen', 'mit einem Bogen', 'mit dem Fuß'], 0, 'Die Djembe aus Westafrika spielt man mit den bloßen Händen.']], 3)] }
  ],
  quiz: [
    { q: 'Welches Instrument hat eine bestimmte Tonhöhe?', o: ['Xylophon', 'Triangel', 'Holzblock'], a: 0, w: 'Stabspiele können Melodien spielen.' },
    { q: 'Wer entwickelte Instrumente für Kinder in der Schule?', o: ['Carl Orff', 'Mozart', 'Bach'], a: 0, w: 'Das Orff-Instrumentarium.' },
    { q: 'Was macht man mit einem Schellenkranz?', o: ['schütteln oder schlagen', 'streichen', 'blasen'], a: 0, w: 'Die kleinen Schellen klirren beim Schütteln.' },
    { q: 'Wie heißen Instrumente mit Klangplatten wie das Xylophon?', o: ['Stabspiele', 'Zupfinstrumente', 'Tasteninstrumente'], a: 0, w: 'Xylophon, Metallophon, Glockenspiel.' },
    { q: 'Woraus ist die Triangel?', o: ['aus Metall', 'aus Holz', 'aus Fell'], a: 0, w: 'Ein gebogener Metallstab.' },
    { q: 'Was ist eine Cajón?', o: ['eine Holzkiste zum Trommeln', 'eine Flöte', 'eine Gitarre'], a: 0, w: 'Man sitzt darauf und schlägt auf die Vorderseite.' },
    { q: 'Was schwingt bei einer Trommel?', o: ['das Fell', 'eine Saite', 'die Luft im Rohr'], a: 0, w: 'Das gespannte Fell.' }
  ],
  qm: [['Trommel', 'Fell'], ['Klanghölzer', 'Holz'], ['Triangel', 'Metall']]
}));

ikDef('l49', () => ({
  pages: [
    { h: 'Klavier und Flügel', x: ['Das <b>Klavier</b> hat 88 Tasten, 52 weiße und 36 schwarze. Drückt man eine Taste, schlägt ein Hammer mit Filz auf eine Saite. Beim Loslassen dämpft ein Filzklotz die Saite wieder ab.', 'Beim <b>Flügel</b> liegen die Saiten waagrecht in einem großen Gehäuse, beim Klavier stehen sie senkrecht. Der Flügel klingt voller und wird in Konzerten gespielt.', 'Mit den Pedalen kann man die Töne nachklingen lassen oder leiser machen.'],
      fig: row(FT('klavier'), FT('fluegel')), snd: [demo('klavier'), S.seq('Pedal: Töne klingen weiter', 'piano', [[[48, 60, 64, 67], 4]], 60)],
      ex: [X.key('Finde auf der Klaviatur alle c-Tasten: links neben den zwei schwarzen Tasten.', [48, 60, 72], 48, 84), IKX.quiz('Klavier', [['Wie viele Tasten hat ein Klavier?', ['88', '52', '100'], 0, '52 weiße und 36 schwarze Tasten.'], ['Was schlägt im Klavier auf die Saite?', ['ein Hammer mit Filz', 'ein Plektrum', 'ein Bogen'], 0, 'Die Hammermechanik.'], ['Wie liegen die Saiten im Flügel?', ['waagrecht', 'senkrecht', 'gar nicht'], 0, 'Waagrecht in einem großen Gehäuse.']], 3), X.do('Lege deine Hände locker auf den Tisch, als ob du Klavier spielst. Tippe jeden Finger einzeln: Daumen (1) bis kleiner Finger (5).')] },
    { h: 'Die Orgel', x: ['Die <b>Orgel</b> ist das größte Instrument der Welt. Sie hat Hunderte oder sogar Tausende <b>Pfeifen</b>, durch die Luft strömt. Für jeden Ton und jede Klangfarbe gibt es eigene Pfeifen.', 'Gespielt wird mit den Händen auf mehreren Tastenreihen (Manualen) und mit den Füßen auf dem <b>Pedal</b>. Mit den Registern wählt der Organist die Klangfarben aus.', 'Die Orgel steht meistens in der Kirche und wird auch „Königin der Instrumente“ genannt.'],
      fig: FT('orgel'), snd: [demo('orgel'), S.seq('Orgel mit tiefem Pedalton', 'organ', [[[36, 60, 64, 67], 3], [[41, 60, 65, 69], 3], [[43, 59, 62, 67], 3], [[36, 60, 64, 67], 4]], 72)],
      ex: [IKX.hoer('Orgel oder Klavier?', ['orgel', 'klavier'], 4), X.do('Spiele mit den Füßen auf dem Boden ein „Pedal“: links – rechts – links – rechts, während deine Hände auf dem Tisch eine Melodie tippen.'), IKX.quiz('Orgel', [['Wodurch klingt die Orgel?', ['Luft strömt durch Pfeifen', 'Hämmer schlagen auf Saiten', 'Strom'], 0, 'Jede Pfeife hat einen eigenen Ton.'], ['Wie heißen die Tastenreihen der Orgel?', ['Manuale', 'Register', 'Bünde'], 0, 'Manual kommt von „manus“ = Hand.'], ['Wie nennt man die Orgel auch?', ['Königin der Instrumente', 'König der Trommeln', 'kleine Flöte'], 0, 'Wegen ihrer Größe und Pracht.']], 3)] },
    { h: 'Cembalo: das Klavier der Barockzeit', x: ['Vor dem Klavier spielte man das <b>Cembalo</b>. Beim Drücken einer Taste zupft ein kleiner Kiel die Saite an. Darum klingt es hell und etwas „klimpernd“.', 'Auf dem Cembalo kann man nicht laut und leise spielen. Erst das Klavier konnte beides, darum hieß es zuerst „Pianoforte“ (leise–laut).'],
      fig: FT('cembalo'), snd: [demo('cembalo'), demo('klavier')],
      ex: [IKX.hoer('Cembalo oder Klavier?', ['cembalo', 'klavier'], 4), X.drill('Laut und leise?', () => { const pf = Math.random() < 0.5; return { q: 'Welches Instrument kann laut UND leise spielen?', o: ['Klavier (Pianoforte)', 'Cembalo'], a: 0, w: 'Erst das Pianoforte konnte die Lautstärke über den Anschlag ändern.', mix: pf }; }, 1), X.do('Sprich „Pianoforte“ einmal ganz leise (piano) und einmal laut (forte). So hat das Klavier seinen Namen bekommen.')] },
    { h: 'Keyboard und Synthesizer', x: ['Ein <b>Keyboard</b> hat Tasten, erzeugt die Klänge aber elektronisch. Es kann wie Klavier, Orgel, Streicher oder Schlagzeug klingen und hat oft eingebaute Rhythmen.', 'Ein <b>Synthesizer</b> baut Klänge aus elektrischen Schwingungen ganz neu zusammen. So entstehen auch Klänge, die es in der Natur gar nicht gibt.', 'Ein <b>Digitalpiano</b> klingt wie ein Klavier, muss aber nie gestimmt werden und man kann mit Kopfhörern leise üben.'],
      box: 'Merke: Klavier und Flügel: Hammer schlägt auf Saite (88 Tasten). Orgel: Luft in Pfeifen, Manuale und Pedal. Cembalo: Saite wird angezupft, kein laut und leise. Keyboard und Synthesizer: elektronische Klänge.',
      fig: row(FT('synth'), FT('klavier')), snd: [demo('keyboard'), S.seq('Synthesizer-Klang', 'sine', [[60, 0.5], [67, 0.5], [72, 0.5], [76, 0.5], [79, 1], [76, 1]], 120)],
      ex: [IKX.grp('Wie entsteht der Ton?', ['Hammer auf Saite', 'Luft in Pfeifen', 'Saite gezupft', 'elektronisch'], [['klavier', 'Hammer auf Saite'], ['orgel', 'Luft in Pfeifen'], ['cembalo', 'Saite gezupft'], ['keyboard', 'elektronisch']], 4), IKX.hoer('Welches Tasteninstrument spielt?', ['klavier', 'orgel', 'cembalo', 'keyboard']), X.key('Spiel auf dem Keyboard „Alle meine Entchen“: c – d – e – f – g – g.', [60, 62, 64, 65, 67, 67], 60, 72)] }
  ],
  quiz: [
    { q: 'Wie entsteht der Ton beim Klavier?', o: ['Ein Hammer schlägt auf eine Saite', 'Luft strömt durch Pfeifen', 'Eine Saite wird gezupft'], a: 0, w: 'Hammermechanik mit Filz.' },
    { q: 'Was hat die Orgel?', o: ['Pfeifen', 'Hämmer', 'Fell'], a: 0, w: 'Hunderte bis Tausende Pfeifen.' },
    { q: 'Was kann das Cembalo nicht?', o: ['laut und leise spielen', 'Akkorde spielen', 'hohe Töne spielen'], a: 0, w: 'Erst das Pianoforte konnte das.' },
    { q: 'Wofür steht „Pianoforte“?', o: ['leise – laut', 'schnell – langsam', 'hoch – tief'], a: 0, w: 'piano = leise, forte = laut.' },
    { q: 'Womit spielt man das Orgelpedal?', o: ['mit den Füßen', 'mit dem Bogen', 'mit dem Mund'], a: 0, w: 'Die Füße spielen die tiefen Töne.' },
    { q: 'Was macht ein Synthesizer?', o: ['Er erzeugt Klänge elektronisch', 'Er stimmt Instrumente', 'Er verstärkt Gitarren'], a: 0, w: 'Er baut Klänge aus elektrischen Schwingungen.' },
    { q: 'Wie viele Tasten hat ein Klavier?', o: ['88', '61', '120'], a: 0, w: '52 weiße und 36 schwarze.' }
  ],
  qm: [['Klavier', 'Hammer auf Saite'], ['Orgel', 'Luft in Pfeifen'], ['Cembalo', 'Saite gezupft']]
}));

/* ---------- 6. Klasse: Das Sinfonieorchester ---------- */
ikDef('l50', () => ({
  pages: [
    { h: 'Die Holzbläser im Orchester', x: ['Im Sinfonieorchester sitzen die <b>Holzbläser</b> in der Mitte, direkt hinter den Streichern. Meist sind es je zwei <b>Querflöten, Oboen, Klarinetten</b> und <b>Fagotte</b>.', 'Jedes Instrument hat seine eigene Klangfarbe. Komponisten geben ihnen gern kleine Soli, damit man sie gut heraushört.'],
      fig: fotos('querfl', 'oboe', 'klarinette', 'fagott'), snd: [demo('querfl'), demo('oboe'), demo('klarinette'), demo('fagott')],
      ex: [IKX.foto('Welcher Holzbläser ist das?', ['querfl', 'oboe', 'klarinette', 'fagott']), IKX.hoer('Welcher Holzbläser spielt?', ['querfl', 'oboe', 'klarinette', 'fagott']), X.do('Ordne die vier Holzbläser von hoch nach tief und zeige es mit der Hand: Querflöte oben, Fagott unten.')] },
    { h: 'Querflöte und Piccolo', x: ['Die <b>Querflöte</b> hält man seitlich und bläst über ein Loch im Kopfstück. Sie klingt hell, weich und kann sehr schnell spielen.', 'Die kleine Schwester ist die <b>Piccoloflöte</b>. Sie ist nur halb so lang und klingt eine Oktave höher. Sie ist das höchste Instrument im Orchester und kommt sogar durch das ganze Orchester hindurch.'],
      fig: row(FT('querfl'), FT('piccolo')), snd: [demo('querfl'), demo('piccolo')],
      ex: [IKX.hilo('Querflöte oder Piccolo – welche ist höher?', 'querfl', 'piccolo'), X.do('Blase über eine leere Flasche wie über das Mundloch einer Querflöte. Probiere eine kleine und eine große Flasche: Welche klingt höher?'), IKX.quiz('Flöten', [['Wie hält man die Querflöte?', ['seitlich', 'nach unten wie eine Blockflöte', 'auf dem Knie'], 0, 'Daher der Name „Quer“-Flöte.'], ['Welches ist das höchste Instrument im Orchester?', ['Piccoloflöte', 'Trompete', 'Violine'], 0, 'Sie klingt eine Oktave über der Querflöte.'], ['Woraus ist die Querflöte heute meistens?', ['aus Metall', 'aus Holz', 'aus Glas'], 0, 'Trotzdem ein Holzblasinstrument.']], 3)] },
    { h: 'Oboe und Fagott: das Doppelrohrblatt', x: ['<b>Oboe</b> und <b>Fagott</b> haben ein <b>Doppelrohrblatt</b>: zwei schmale Schilfblättchen, die gegeneinander schwingen. Die Oboe klingt näselnd und ausdrucksvoll.', 'Weil ihr Ton so stabil ist, gibt die Oboe vor dem Konzert den <b>Stimmton a’</b> an, nach dem sich alle richten.', 'Das <b>Fagott</b> ist der Bass der Holzbläser. Sein Rohr ist über zweieinhalb Meter lang, aber zusammengeknickt. Es kann lustig, aber auch dunkel und traurig klingen.'],
      fig: row(FT('oboe'), FT('fagott')), snd: [S.one('Die Oboe gibt das a’ an', 'sax', 69, 3), demo('fagott')],
      ex: [X.do('Drücke die Lippen leicht aufeinander und lass Luft durchpressen, bis es schnarrt – ungefähr so schwingt ein Doppelrohrblatt.'), IKX.hoer('Oboe oder Fagott?', ['oboe', 'fagott'], 4), IKX.quiz('Doppelrohrblatt', [['Welches Instrument gibt den Stimmton a’ an?', ['die Oboe', 'die Trompete', 'die Pauke'], 0, 'Ihr Ton ist besonders stabil.'], ['Wie lang ist das Rohr des Fagotts?', ['über 2,5 Meter', '30 Zentimeter', '10 Meter'], 0, 'Es ist zusammengeknickt.'], ['Was haben Oboe und Fagott?', ['ein Doppelrohrblatt', 'ein einfaches Rohrblatt', 'ein Mundstück aus Metall'], 0, 'Zwei Blättchen schwingen gegeneinander.']], 3)] },
    { h: 'Die Klarinette', x: ['Die <b>Klarinette</b> hat ein einfaches Rohrblatt, das an einem Schnabel befestigt ist. Sie kann sehr leise und sehr laut spielen und hat einen großen Tonumfang.', 'In der Tiefe klingt sie dunkel und warm, in der Höhe hell und strahlend. Mozart liebte die Klarinette und schrieb ein berühmtes Klarinettenkonzert.'],
      box: 'Merke: Holzbläser im Orchester: Querflöte (Kante, hell), Piccolo (am höchsten), Oboe (Doppelrohrblatt, gibt das a’ an), Klarinette (einfaches Rohrblatt), Fagott (Doppelrohrblatt, Bass der Holzbläser).',
      fig: FT('klarinette'), snd: [S.seq('Klarinette tief und hoch', 'clarinet', [[50, 1], [53, 1], [57, 2], [74, 1], [77, 1], [81, 2]], 90)],
      ex: [IKX.grp('Kante, einfaches oder doppeltes Rohrblatt?', ['Kante', 'einfaches Rohrblatt', 'Doppelrohrblatt'], [['querfl', 'Kante'], ['piccolo', 'Kante'], ['klarinette', 'einfaches Rohrblatt'], ['sax', 'einfaches Rohrblatt'], ['oboe', 'Doppelrohrblatt'], ['fagott', 'Doppelrohrblatt']], 6), IKX.hoer('Erkennst du alle Holzbläser?', ['querfl', 'piccolo', 'oboe', 'klarinette', 'fagott'], 6), X.do('Höre ein Orchesterstück (z. B. „Peter und der Wolf“ von Prokofjew). Dort ist der Vogel die Querflöte, die Ente die Oboe, die Katze die Klarinette und der Großvater das Fagott. Erkennst du sie?')] }
  ],
  quiz: [
    { q: 'Welches Instrument ist der Bass der Holzbläser?', o: ['Fagott', 'Oboe', 'Piccolo'], a: 0, w: 'Das Fagott spielt die tiefen Töne.' },
    { q: 'Welches Instrument gibt den Stimmton an?', o: ['Oboe', 'Klarinette', 'Querflöte'], a: 0, w: 'Die Oboe spielt das a’.' },
    { q: 'Welches Instrument hat ein einfaches Rohrblatt?', o: ['Klarinette', 'Oboe', 'Querflöte'], a: 0, w: 'Klarinette und Saxophon.' },
    { q: 'Wo sitzen die Holzbläser im Orchester?', o: ['in der Mitte hinter den Streichern', 'ganz vorne', 'neben dem Dirigenten'], a: 0, w: 'Hinter den Streichern, vor den Blechbläsern.' },
    { q: 'Welches Instrument ist eine Oktave höher als die Querflöte?', o: ['Piccoloflöte', 'Oboe', 'Klarinette'], a: 0, w: 'Die Piccolo ist halb so lang.' },
    { q: 'Wie viele von jedem Holzbläser spielen meist im Orchester?', o: ['zwei', 'zehn', 'einer'], a: 0, w: 'Meist je zwei.' },
    { q: 'In „Peter und der Wolf“ ist die Ente …', o: ['die Oboe', 'die Tuba', 'die Pauke'], a: 0, w: 'Vogel = Querflöte, Ente = Oboe, Katze = Klarinette, Großvater = Fagott.' }
  ],
  qm: [['Querflöte', 'Kante'], ['Klarinette', 'einfaches Rohrblatt'], ['Oboe', 'Doppelrohrblatt']]
}));

ikDef('l51', () => ({
  pages: [
    { h: 'Die Blechbläser', x: ['Die <b>Blechbläser</b> sitzen im Orchester weit hinten, denn sie sind sehr laut. Zur Gruppe gehören <b>Trompeten, Hörner, Posaunen</b> und die <b>Tuba</b>.', 'Bei allen summen die Lippen in ein Mundstück aus Metall. Je fester die Lippen gespannt sind, desto höher wird der Ton.', 'Blechbläser können strahlend und feierlich klingen, aber auch weich und gedämpft.'],
      fig: fotos('trompete', 'horn', 'posaune', 'tuba'), snd: [demo('trompete'), demo('horn'), demo('posaune'), demo('tuba')],
      ex: [IKX.foto('Welcher Blechbläser ist das?', ['trompete', 'horn', 'posaune', 'tuba']), IKX.hoer('Welcher Blechbläser spielt?', ['trompete', 'horn', 'posaune', 'tuba']), X.do('Summe auf den Lippen: erst locker und tief, dann immer fester und höher. So üben Blechbläser ihren „Ansatz“.')] },
    { h: 'Trompete und Horn', x: ['Die <b>Trompete</b> ist der höchste Blechbläser. Sie hat drei <b>Ventile</b>, die das Rohr verlängern. Sie klingt strahlend und war früher das Instrument der Könige und Herolde.', 'Das <b>Horn</b> hat ein langes, kreisrund gewickeltes Rohr. Der Hornist steckt seine rechte Hand in den Schalltrichter, um den Klang zu formen. Es klingt weich und warm und kommt vom Jagdhorn.'],
      fig: row(FT('trompete'), FT('horn')), snd: [S.seq('Trompeten-Fanfare', 'trumpet', [[67, 0.5], [67, 0.5], [72, 1], [67, 0.5], [72, 0.5], [76, 2]], 110), S.seq('Hornruf', 'horn', [[53, 1], [58, 1], [62, 1], [65, 2], [62, 1], [58, 2]], 80)],
      ex: [IKX.hoer('Trompete oder Horn?', ['trompete', 'horn'], 4), X.echo(S.seq('Fanfare', 'trumpet', [[67, 1], [72, 1], [76, 2]], 90), 'Sing die Fanfare nach: „ta – ta – taaa“.'), IKX.quiz('Trompete und Horn', [['Wie viele Ventile hat die Trompete?', ['drei', 'eins', 'sieben'], 0, 'Drei Ventile verlängern das Rohr.'], ['Wo steckt der Hornist seine Hand hinein?', ['in den Schalltrichter', 'in das Mundstück', 'in die Tasche'], 0, 'So formt er den Klang.'], ['Woher kommt das Horn?', ['vom Jagdhorn', 'von der Flöte', 'von der Trommel'], 0, 'Früher blies man es bei der Jagd.']], 3)] },
    { h: 'Posaune und Tuba', x: ['Die <b>Posaune</b> hat keine Ventile, sondern einen <b>Zug</b>: ein U-förmiges Rohr, das man hinaus- und hineinschiebt. So kann sie sogar von einem Ton zum nächsten gleiten (Glissando).', 'Die <b>Tuba</b> ist das größte und tiefste Blechblasinstrument. Ihr Rohr ist bis zu sechs Meter lang. Sie bildet das Fundament der Blechbläser.'],
      fig: row(FT('posaune'), FT('tuba')), snd: [{ l: 'Posaunen-Glissando', f: t => { const c = ctx(), o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(mf(46), t); o.frequency.exponentialRampToValueAtTime(mf(58), t + 1.6); lp.type = 'lowpass'; lp.frequency.value = 1400; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18, t + 0.1); g.gain.setValueAtTime(0.18, t + 1.6); g.gain.linearRampToValueAtTime(0.0001, t + 1.9); o.connect(lp); lp.connect(g); g.connect(out()); o.start(t); o.stop(t + 2); return 2.2; } }, demo('tuba')],
      ex: [X.do('Mach mit dem Arm einen Posaunenzug: Arm ausstrecken = tiefer Ton, Arm heranziehen = hoher Ton. Sing dazu ein „uuuh“, das hoch und runter gleitet.'), IKX.hilo('Posaune oder Tuba – welche ist tiefer?', 'posaune', 'tuba'), IKX.quiz('Posaune und Tuba', [['Wie verändert die Posaune die Rohrlänge?', ['mit dem Zug', 'mit drei Ventilen', 'mit Klappen'], 0, 'Der Zug wird geschoben.'], ['Welches Blechblasinstrument ist am tiefsten?', ['Tuba', 'Horn', 'Trompete'], 0, 'Die Tuba ist das Fundament.'], ['Wie heißt das Gleiten von Ton zu Ton?', ['Glissando', 'Staccato', 'Crescendo'], 0, 'Glissando = gleiten.']], 3)] },
    { h: 'Dämpfer und Ventile', x: ['Mit einem <b>Dämpfer</b>, der in den Schalltrichter gesteckt wird, klingen Trompete und Posaune leiser und ganz anders: gedämpft, quäkend oder wie aus der Ferne.', 'Die drei <b>Ventile</b> der Trompete kann man einzeln oder zusammen drücken. So entstehen mit nur drei Ventilen alle Töne der Tonleiter.'],
      box: 'Merke: Blechbläser: Lippen summen ins Mundstück. Trompete (hoch, 3 Ventile), Horn (rund, Hand im Trichter), Posaune (Zug, Glissando), Tuba (am tiefsten). Sie sitzen im Orchester hinten, weil sie laut sind.',
      fig: `<div class="th-valves">${[1, 2, 3].map(n => `<span><i></i><b>${n}</b></span>`).join('')}</div>`, snd: [{ l: 'offen und mit Dämpfer', f: t => { I('trumpet', 67, t, 1, 1); I('trumpet', 67, t + 1.3, 1, 0.35); return 2.6; } }],
      ex: [IKX.grp('Ventile oder Zug?', ['Ventile', 'Zug'], [['trompete', 'Ventile'], ['tuba', 'Ventile'], ['horn', 'Ventile'], ['posaune', 'Zug']], 4), IKX.hoer('Erkennst du alle Blechbläser?', ['trompete', 'horn', 'posaune', 'tuba'], 6), X.do('Halte beim Singen die Hand vor den Mund wie einen Dämpfer. Wie verändert sich der Klang?')] }
  ],
  quiz: [
    { q: 'Welches ist der höchste Blechbläser?', o: ['Trompete', 'Tuba', 'Posaune'], a: 0, w: 'Die Trompete klingt am höchsten.' },
    { q: 'Was hat die Posaune statt Ventilen?', o: ['einen Zug', 'Klappen', 'ein Rohrblatt'], a: 0, w: 'Der Zug wird geschoben.' },
    { q: 'Welches Instrument hat ein rund gewickeltes Rohr?', o: ['Horn', 'Posaune', 'Trompete'], a: 0, w: 'Das Horn stammt vom Jagdhorn.' },
    { q: 'Wozu dient ein Dämpfer?', o: ['Er macht den Klang leiser und anders', 'Er stimmt das Instrument', 'Er macht es höher'], a: 0, w: 'Er wird in den Schalltrichter gesteckt.' },
    { q: 'Warum sitzen die Blechbläser hinten?', o: ['Weil sie sehr laut sind', 'Weil sie die meisten sind', 'Weil sie am wichtigsten sind'], a: 0, w: 'So übertönen sie die anderen nicht.' },
    { q: 'Wie lang kann das Rohr einer Tuba sein?', o: ['bis zu 6 Meter', '50 Zentimeter', '1 Meter'], a: 0, w: 'Es ist vielfach gewickelt.' },
    { q: 'Was schwingt bei allen Blechbläsern?', o: ['die Lippen', 'ein Rohrblatt', 'eine Saite'], a: 0, w: 'Die Lippen summen ins Mundstück.' }
  ],
  qm: [['Trompete', 'drei Ventile'], ['Posaune', 'Zug'], ['Horn', 'Hand im Schalltrichter']]
}));

ikDef('l52', () => ({
  pages: [
    { h: 'Die Pauken', x: ['Die <b>Pauken</b> stehen ganz hinten im Orchester. Es sind große Kessel aus Kupfer, über die ein Fell gespannt ist. Anders als die meisten Trommeln haben Pauken eine <b>bestimmte Tonhöhe</b>.', 'Mit einem Pedal spannt der Pauker das Fell fester oder lockerer und stimmt so die Pauke um. Meist spielt er zwei bis vier Pauken in verschiedenen Größen.', 'Ein <b>Paukenwirbel</b> (ganz schnelle Schläge) klingt wie ein grollender Donner.'],
      fig: FT('pauken'), snd: [demo('pauke', 'Pauken: zwei Töne'), { l: 'Paukenwirbel', f: t => { for (let i = 0; i < 28; i++) I('pauke', 43, t + i * 0.06, 0.3, 0.15 + i * 0.025); return 3; } }],
      ex: [X.do('Mach einen „Paukenwirbel“ auf dem Tisch: abwechselnd rechts und links, ganz schnell und leise anfangen, dann lauter werden.', { timer: true }), IKX.quiz('Pauken', [['Was haben Pauken anders als normale Trommeln?', ['eine bestimmte Tonhöhe', 'kein Fell', 'Saiten'], 0, 'Man kann sie stimmen.'], ['Woraus ist der Kessel der Pauke?', ['aus Kupfer', 'aus Holz', 'aus Plastik'], 0, 'Ein großer Kupferkessel.'], ['Wie stimmt der Pauker um?', ['mit einem Pedal', 'mit dem Bogen', 'gar nicht'], 0, 'Das Pedal spannt das Fell.']], 3), X.tap('Spiel den Paukenrhythmus auf den Oberschenkeln: lang – lang – kurz-kurz-lang.', 80, [0, 1, 2, 2.5, 3])] },
    { h: 'Das Schlagwerk', x: ['Zum <b>Schlagwerk</b> gehören viele weitere Instrumente: <b>große Trommel</b>, <b>kleine Trommel</b>, <b>Becken</b>, <b>Triangel</b>, <b>Tamburin</b> und viele mehr.', 'Die Schlagwerker wechseln während eines Stücks oft zwischen mehreren Instrumenten. Ein einziger Beckenschlag an der richtigen Stelle kann der Höhepunkt eines ganzen Stücks sein.'],
      fig: fotos('grtrommel', 'snare', 'becken'), snd: [{ l: 'große Trommel', f: t => { P('bd', t); P('bd', t + 0.8); return 1.6; } }, { l: 'kleine Trommel: Wirbel', f: t => { for (let i = 0; i < 20; i++) P('sn', t + i * 0.06, 0.2 + i * 0.03); return 1.8; } }, hit('becken')],
      ex: [X.drill('Welches Schlaginstrument hörst du?', () => { const l = [['große Trommel', { l: 'Anhören', f: t => { P('bd', t); P('bd', t + 0.8); return 1.6; } }], ['kleine Trommel', { l: 'Anhören', f: t => { [0, 0.25, 0.5, 1].forEach(x => P('sn', t + x)); return 1.6; } }], ['Becken', hit('becken')], ['Triangel', hit('triangel')]], i = rnd(l.length); return { q: 'Welches Instrument?', snd: l[i][1], o: l.map(x => x[0]), a: i, w: 'Das war: ' + l[i][0] + '.' }; }, 5), X.do('Spielt „Orchester-Schlagwerk“: Einer zählt bis 8, auf der 8 macht ein anderer einen lauten „Beckenschlag“ (klatschen). Wer verpasst den Einsatz?'), IKX.foto('Wie heißt das Instrument?', ['pauken', 'grtrommel', 'snare', 'becken'].filter(Boolean).map(k => k), 4)] },
    { h: 'Stabspiele und Röhrenglocken', x: ['Auch im Orchester gibt es <b>Stabspiele</b>: Xylophon, Glockenspiel, Marimba und Vibraphon. Sie spielen Melodien und bringen Glanz in den Orchesterklang.', 'Die <b>Röhrenglocken</b> sind lange Metallrohre, die wie Kirchenglocken klingen. Man schlägt sie mit einem Hammer an.'],
      fig: row(FT('roehrengl'), FT('xylophon')), snd: [S.seq('Röhrenglocken (nachgebaut)', 'metallo', [[67, 2], [64, 2], [65, 2], [60, 3]], 70), demo('xylophon'), demo('glockenspiel')],
      ex: [IKX.hoer('Welches Stabspiel spielt?', ['xylophon', 'glockenspiel', 'metallophon']), X.key('Spiel wie auf Röhrenglocken das Glockenmotiv g – e – f – c nach.', [67, 64, 65, 60], 60, 72), IKX.quiz('Stabspiele', [['Wie klingen Röhrenglocken?', ['wie Kirchenglocken', 'wie eine Trommel', 'wie eine Flöte'], 0, 'Lange Metallrohre.'], ['Welches Stabspiel hat Holzplatten?', ['Xylophon', 'Glockenspiel', 'Röhrenglocken'], 0, 'Xylon = Holz.'], ['Können Stabspiele Melodien spielen?', ['ja', 'nein'], 0, 'Sie haben eine bestimmte Tonhöhe.']], 3)] },
    { h: 'Klangeffekte im Orchester', x: ['Schlagwerker sorgen auch für besondere Effekte: Die <b>Windmaschine</b> klingt wie Sturm, ein <b>Donnerblech</b> wie ein Gewitter. Mit Ratschen, Peitschen und sogar Sirenen haben Komponisten experimentiert.', 'Haydn erschreckte sein Publikum in der „Sinfonie mit dem Paukenschlag“ mit einem plötzlichen lauten Schlag mitten in einem leisen Teil.'],
      box: 'Merke: Pauken haben eine Tonhöhe und werden mit einem Pedal gestimmt. Schlagwerk: große und kleine Trommel, Becken, Triangel, Tamburin, Stabspiele, Röhrenglocken, Effektinstrumente.',
      fig: `<div class="th-pp"><span>p p p p p</span><b>ff!</b></div>`, snd: [{ l: 'Haydn-Überraschung (nachgebaut)', f: t => { const b = 0.45; [[60, 1], [60, 1], [64, 1], [64, 1], [67, 1], [67, 1], [64, 2]].reduce((x, [m, l]) => { I('violin', m, t + x * b, l * b, 0.35); return x + l; }, 0); I('pauke', 43, t + 8 * b, 1.4, 1.6); [[48, 55, 64]].forEach(c => c.forEach(m => I('trumpet', m, t + 8 * b, 1, 1))); return 10 * b + 1; } }],
      ex: [X.do('Erzeugt in der Klasse ein Gewitter: Fingerspitzen tippen (Regen), patschen (Platzregen), stampfen (Donner) – und dann wieder leiser bis zur Stille.'), X.drill('Wann kommt die Überraschung?', () => ({ q: 'Hör genau: Wird es plötzlich laut?', snd: { l: 'Anhören', f: t => { const b = 0.45; [60, 60, 64, 64, 67, 67].forEach((m, i) => I('violin', m, t + i * b, b, 0.35)); I('pauke', 43, t + 6 * b, 1.2, 1.5); return 6 * b + 1.5; } }, o: ['ja, am Ende', 'nein, es bleibt leise'], a: 0, w: 'Ein plötzlicher Paukenschlag – wie bei Haydn.' }), 1), IKX.quiz('Effekte', [['Was erzeugt eine Windmaschine?', ['Sturmgeräusche', 'Musik für Tänze', 'den Stimmton'], 0, 'Sie klingt wie Wind und Sturm.'], ['Welcher Komponist schrieb die „Sinfonie mit dem Paukenschlag“?', ['Joseph Haydn', 'Carl Orff', 'Johann Strauß'], 0, 'Joseph Haydn, 1791.']], 2)] }
  ],
  quiz: [
    { q: 'Was unterscheidet die Pauke von der großen Trommel?', o: ['Die Pauke hat eine bestimmte Tonhöhe', 'Die Pauke hat kein Fell', 'Die Pauke ist aus Holz'], a: 0, w: 'Pauken werden gestimmt.' },
    { q: 'Wie stimmt der Pauker die Pauke?', o: ['mit einem Pedal', 'mit Wasser', 'mit dem Bogen'], a: 0, w: 'Das Pedal spannt das Fell.' },
    { q: 'Welches Instrument klingt wie eine Kirchenglocke?', o: ['Röhrenglocken', 'Triangel', 'Xylophon'], a: 0, w: 'Lange Metallrohre.' },
    { q: 'Wo sitzen die Pauken im Orchester?', o: ['ganz hinten', 'ganz vorne', 'in der Mitte'], a: 0, w: 'Hinten bei Blech und Schlagwerk.' },
    { q: 'Was ist ein Paukenwirbel?', o: ['ganz schnelle Schläge', 'ein einzelner Schlag', 'ein Tanz'], a: 0, w: 'Er klingt wie Donnergrollen.' },
    { q: 'Was gehört NICHT zum Schlagwerk?', o: ['Oboe', 'Becken', 'Triangel'], a: 0, w: 'Die Oboe ist ein Holzbläser.' },
    { q: 'Wer schrieb die „Sinfonie mit dem Paukenschlag“?', o: ['Joseph Haydn', 'Mozart', 'Orff'], a: 0, w: 'Joseph Haydn.' }
  ],
  qm: [['Pauke', 'Kupferkessel mit Fell'], ['Röhrenglocken', 'Metallrohre'], ['Becken', 'Metallscheiben']]
}));

ikDef('l53', () => ({
  pages: [
    { h: 'Die Sitzordnung', x: ['Ein Sinfonieorchester sitzt im Halbkreis um den Dirigenten. Vorne sitzen die <b>Streicher</b>, weil sie die meisten sind und leiser klingen.', 'Dahinter folgen die <b>Holzbläser</b>, dann die <b>Blechbläser</b>. Ganz hinten stehen <b>Pauken</b> und <b>Schlagwerk</b>. Die Harfe sitzt meist links bei den Streichern.', 'So hört man im Saal alle Gruppen gut, und die lauten Instrumente übertönen die leisen nicht.'],
      fig: `<svg class="th-svg" viewBox="0 0 320 180" role="img" aria-label="Sitzordnung des Orchesters"><g fill="none" stroke-width="22">${[['#e0457b', 60, 'Streicher'], ['#2f9e6e', 95, 'Holzbläser'], ['#d4a017', 125, 'Blechbläser'], ['#2f6fb5', 152, 'Schlagwerk']].map(([c, r]) => `<path d="M${160 - r} 170 A${r} ${r} 0 0 1 ${160 + r} 170" stroke="${c}" opacity="0.8"/>`).join('')}</g><circle cx="160" cy="170" r="9" fill="#333"/><g class="th-lab2" text-anchor="middle"><text x="160" y="116">Streicher</text><text x="160" y="80">Holzbläser</text><text x="160" y="50">Blechbläser</text><text x="160" y="23">Pauken, Schlagwerk</text></g></svg>`, snd: [S.seq('Streicher', 'violin', [[67, 1], [72, 1], [76, 2]], 90), S.seq('Holzbläser', 'flute', [[67, 1], [72, 1], [76, 2]], 90), S.seq('Blechbläser', 'trumpet', [[67, 1], [72, 1], [76, 2]], 90)],
      ex: [IKX.quiz('Wer sitzt wo?', [['Wer sitzt ganz vorne?', ['die Streicher', 'die Blechbläser', 'die Pauken'], 0, 'Sie sind die meisten und am leisesten.'], ['Wer sitzt ganz hinten?', ['Pauken und Schlagwerk', 'die Geigen', 'die Flöten'], 0, 'Sie sind am lautesten.'], ['Wer sitzt direkt hinter den Streichern?', ['die Holzbläser', 'die Tuba', 'das Publikum'], 0, 'Dann folgen die Blechbläser.'], ['Wo sitzt meist die Harfe?', ['links bei den Streichern', 'neben der Tuba', 'im Publikum'], 0, 'Links vorne.']], 4), X.do('Baut mit euren Stühlen im Klassenzimmer ein Orchester auf: Jeder bekommt ein Instrument und setzt sich in die richtige Reihe.'), X.drill('Welche Gruppe spielt?', () => { const g = [['Streicher', 'violin'], ['Holzbläser', 'flute'], ['Blechbläser', 'trumpet']], i = rnd(3); return { q: 'Welche Instrumentengruppe hörst du?', snd: S.seq('Anhören', g[i][1], [[60, 1], [64, 1], [67, 1], [72, 2]], 100), o: [...g.map(x => x[0]), 'Schlagwerk'], a: i, w: 'Das waren die ' + g[i][0] + '.' }; }, 4)] },
    { h: 'Der Dirigent', x: ['Der <b>Dirigent</b> oder die <b>Dirigentin</b> steht vorne auf einem kleinen Podest. Mit dem <b>Taktstock</b> in der rechten Hand zeigt er den Takt und das Tempo.', 'Mit der linken Hand zeigt er die Lautstärke, den Ausdruck und gibt den Musikern Einsätze. In den Proben erklärt er, wie das Stück klingen soll.', 'Ein Orchester mit 80 Menschen kann nur zusammen spielen, wenn alle auf den Dirigenten achten.'],
      fig: FT('dirigent'), snd: [{ l: 'Einzählen: 3/4-Takt', f: t => { for (let i = 0; i < 6; i++) P(i % 3 ? 'click' : 'clickA', t + i * 0.6); return 4; } }],
      ex: [X.do('Dirigiere einen 4/4-Takt: unten – links – rechts – oben. Zähle laut „1 – 2 – 3 – 4“ dazu.'), X.do('Ein Kind dirigiert, die anderen klatschen: Hand hoch = laut, Hand tief = leise, Faust = Stopp!'), X.tap('Klatsche im Takt, den der Dirigent zeigt (4/4).', 80, [0, 1, 2, 3, 4, 5, 6, 7])] },
    { h: 'Partitur und Stimmen', x: ['Der Dirigent liest die <b>Partitur</b>: Darin stehen die Noten aller Instrumente untereinander. Oben die Holzbläser, dann Blech, Schlagwerk und ganz unten die Streicher.', 'Jede Musikerin und jeder Musiker hat nur die eigene <b>Stimme</b> auf dem Notenpult. In langen Pausen zählen sie leise die Takte mit.'],
      fig: FT('partitur'), snd: [S.seq('Alle zusammen', 'piano', [[[48, 60, 64, 67], 2], [[53, 60, 65, 69], 2], [[55, 59, 62, 67], 2], [[48, 60, 64, 72], 3]], 80)],
      ex: [IKX.quiz('Partitur', [['Was steht in der Partitur?', ['die Noten aller Instrumente', 'nur die Melodie', 'der Text'], 0, 'Alle Stimmen untereinander.'], ['Was hat jede Musikerin auf dem Pult?', ['ihre eigene Stimme', 'die ganze Partitur', 'nichts'], 0, 'Nur die eigenen Noten.'], ['Welche Gruppe steht in der Partitur ganz unten?', ['die Streicher', 'die Flöten', 'die Pauken'], 0, 'Oben Holz, dann Blech, Schlagwerk, unten Streicher.']], 3), X.do('Zählt in einer „Pause“ gemeinsam 8 Takte leise mit (32 Schläge). Wer setzt genau auf Takt 9 mit einem Klatscher ein?'), X.do('Zeichne auf ein Blatt eine kleine „Partitur“: drei Notensysteme untereinander für Flöte, Trompete und Geige, mit dem Namen vorne und einem langen Taktstrich durch alle.')] },
    { h: 'Das Konzert', x: ['Vor dem Konzert betritt der <b>Konzertmeister</b> (die erste Geige) die Bühne. Die Oboe spielt das a’, alle stimmen ihre Instrumente. Dann kommt der Dirigent, und das Publikum klatscht.', 'Ein Sinfonieorchester spielt zum Beispiel Sinfonien, Solokonzerte und Ouvertüren. Bei einem Solokonzert steht eine Solistin vorne, und das Orchester begleitet.'],
      box: 'Merke: Sitzordnung: vorne Streicher, dann Holzbläser, Blechbläser, hinten Pauken und Schlagwerk. Der Dirigent leitet mit Taktstock und liest die Partitur. Konzertmeister = erste Geige. Die Oboe gibt das a’ zum Stimmen.',
      fig: FT('orchester'), snd: [S.one('Die Oboe gibt das a’', 'sax', 69, 2.5), { l: 'Das Orchester stimmt', f: t => { [['violin', 69], ['cello', 57], ['flute', 81], ['clarinet', 69], ['trumpet', 69], ['horn', 57]].forEach(([i, m], k) => I(i, m, t + 0.6 + k * 0.25, 2.4, 0.5)); return 3.6; } }],
      ex: [X.drill('Reihenfolge im Konzert', () => ({ q: 'Was passiert zuerst?', o: ['Die Oboe gibt das a’, alle stimmen', 'Der Dirigent verbeugt sich am Ende', 'Das Publikum geht nach Hause'], a: 0, w: 'Erst stimmen, dann kommt der Dirigent.', mix: true }), 1), X.echo(S.one('a’', 'sax', 69, 2), 'Sing das a’ der Oboe nach, so lange und gleichmäßig wie möglich.'), X.do('Spielt ein kleines Konzert in der Klasse: Ein Konzertmeister steht auf, alle „stimmen“ (summen das a’), dann kommt der Dirigent – Applaus!')] }
  ],
  quiz: [
    { q: 'Wer sitzt im Orchester ganz vorne?', o: ['die Streicher', 'die Blechbläser', 'das Schlagwerk'], a: 0, w: 'Die Streicher sind die meisten.' },
    { q: 'Was hält der Dirigent in der Hand?', o: ['einen Taktstock', 'einen Bogen', 'ein Mikrofon'], a: 0, w: 'Damit zeigt er Takt und Tempo.' },
    { q: 'Wie heißen die Noten aller Instrumente untereinander?', o: ['Partitur', 'Stimme', 'Tabulatur'], a: 0, w: 'Die Partitur liest der Dirigent.' },
    { q: 'Wer ist der Konzertmeister?', o: ['die erste Geige', 'der Dirigent', 'der Pauker'], a: 0, w: 'Er führt die Streicher an.' },
    { q: 'Welches Instrument gibt das a’ zum Stimmen?', o: ['die Oboe', 'die Pauke', 'die Harfe'], a: 0, w: 'Ihr Ton ist sehr stabil.' },
    { q: 'Was zeigt der Dirigent mit der linken Hand?', o: ['Lautstärke, Ausdruck und Einsätze', 'nur das Tempo', 'gar nichts'], a: 0, w: 'Rechts Takt, links Ausdruck.' },
    { q: 'Was ist ein Solokonzert?', o: ['Eine Solistin spielt, das Orchester begleitet', 'Alle spielen dasselbe', 'Nur Schlagzeug'], a: 0, w: 'Die Solistin steht vorne.' }
  ],
  qm: [['Dirigent', 'Taktstock'], ['Konzertmeister', 'erste Geige'], ['Oboe', 'Stimmton a’']]
}));

/* ---------- 7. Klasse: Bandinstrumente ---------- */
ikDef('l54', () => ({
  pages: [
    { h: 'Das Drumset', x: ['Das <b>Schlagzeug</b> (englisch Drumset) ist der Motor der Band. Eine Person spielt mehrere Trommeln und Becken gleichzeitig, mit beiden Händen und beiden Füßen.', 'Zum Grundset gehören <b>Bass Drum</b>, <b>Snare</b>, <b>Hi-Hat</b>, zwei bis drei <b>Toms</b>, ein <b>Crash-</b> und ein <b>Ride-Becken</b>.', 'Der Schlagzeuger gibt das Tempo vor. Alle anderen in der Band richten sich nach ihm.'],
      fig: FT('drumset'), snd: [{ l: 'Rock-Beat', f: t => { const b = 0.27; for (let i = 0; i < 16; i++) { P('hh', t + i * b, 0.6); if (i % 8 === 0 || i % 8 === 5) P('bd', t + i * b); if (i % 8 === 4) P('sn', t + i * b); } P('cr', t + 16 * b); P('bd', t + 16 * b); return 17 * b + 1.2; } }],
      ex: [X.kit('Spiele auf dem Schlagzeug: Bass Drum – Snare – Bass Drum – Snare.', ['bd', 'sn', 'bd', 'sn']), X.drill('Welches Teil hörst du?', () => { const ks = ['bd', 'sn', 'hh', 'cr'], i = rnd(4); return { q: 'Welches Teil des Drumsets?', snd: { l: 'Anhören', f: t => { P(ks[i], t); P(ks[i], t + 0.5); return 1.6; } }, o: ks.map(k => DRN[k]), a: i, w: 'Das war: ' + DRN[ks[i]] + '.' }; }, 5), X.do('Spiel ein Luftschlagzeug: rechter Fuß = Bass Drum (stampfen), linke Hand = Snare (patschen), rechte Hand = Hi-Hat (Achtel tippen).')] },
    { h: 'Füße und Hände', x: ['Mit dem rechten Fuß tritt man die <b>Bass Drum</b> über eine Fußmaschine. Mit dem linken Fuß öffnet und schließt man die <b>Hi-Hat</b>.', 'Die rechte Hand spielt meist die Hi-Hat oder das Ride-Becken, die linke die Snare. Das Spielen mit allen vier Gliedmaßen nennt man <b>Koordination</b>, und man übt es ein Leben lang.'],
      fig: row(FT('hihat'), FT('snare')), snd: [{ l: 'Hi-Hat zu und offen', f: t => { [0, 0.3, 0.6].forEach(x => P('hh', t + x)); P('ho', t + 0.9); P('hh', t + 1.5); return 2.2; } }, { l: 'Snare', f: t => { [0, 0.5, 1].forEach(x => P('sn', t + x)); return 1.6; } }],
      ex: [X.tap('Tippe die Hi-Hat in Achteln mit, während der Beat läuft.', 90, [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]), X.do('Koordination: Stampfe mit dem rechten Fuß auf 1 und 3 und patsche mit der linken Hand auf 2 und 4. Wenn es klappt, tippe mit rechts dazu Achtel.'), IKX.quiz('Hände und Füße', [['Womit spielt man die Bass Drum?', ['mit dem rechten Fuß', 'mit der linken Hand', 'mit beiden Händen'], 0, 'Über eine Fußmaschine.'], ['Was macht der linke Fuß?', ['öffnet und schließt die Hi-Hat', 'spielt die Snare', 'nichts'], 0, 'Er bedient die Hi-Hat-Maschine.'], ['Wie heißt das Zusammenspiel aller Gliedmaßen?', ['Koordination', 'Kadenz', 'Kontrapunkt'], 0, 'Koordination.']], 3)] },
    { h: 'Der Groove', x: ['Ein Beat besteht meist aus drei Schichten: Die <b>Hi-Hat</b> spielt durchgehend Achtel, die <b>Snare</b> betont die 2 und 4 (Backbeat), die <b>Bass Drum</b> spielt auf 1 und 3.', 'Wenn alles zusammenpasst und man sich bewegen möchte, sagt man: Es groovt. Vor einem neuen Songteil spielt der Schlagzeuger oft ein <b>Fill</b> über die Toms.'],
      fig: `<div class="th-grid4">${['Hi-Hat', 'Snare', 'Bass Drum'].map((n, r) => `<div><b>${n}</b>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<i class="${(r === 0) || (r === 1 && (i === 2 || i === 6)) || (r === 2 && (i === 0 || i === 4)) ? 'on' : ''}"></i>`).join('')}</div>`).join('')}</div>`, snd: [{ l: 'Beat mit Fill', f: t => { const b = 0.25; for (let i = 0; i < 24; i++) { if (i < 16) { P('hh', t + i * b, 0.6); if (i % 8 === 0 || i % 8 === 5) P('bd', t + i * b); if (i % 8 === 4) P('sn', t + i * b); } else P(['t1', 't1', 't2', 't2', 'ft', 'ft', 'ft', 'ft'][i - 16], t + i * b); } P('cr', t + 24 * b); P('bd', t + 24 * b); return 25 * b + 1.2; } }],
      ex: [X.kit('Spiele den Grundbeat: Hi-Hat + Bass Drum, Hi-Hat, Hi-Hat + Snare, Hi-Hat.', ['bd', 'hh', 'sn', 'hh']), X.tap('Klatsche den Backbeat: nur auf 2 und 4.', 96, [1, 3, 5, 7]), IKX.quiz('Groove', [['Worauf spielt die Snare im Rockbeat?', ['auf 2 und 4', 'auf 1 und 3', 'auf jedem Schlag'], 0, 'Das nennt man Backbeat.'], ['Was ist ein Fill?', ['ein Übergang, oft über die Toms', 'ein Becken', 'eine Pause'], 0, 'Er leitet einen neuen Teil ein.'], ['Was spielt die Hi-Hat oft?', ['durchgehend Achtel', 'nur auf der 1', 'gar nichts'], 0, 'Sie hält den Puls.']], 3)] },
    { h: 'Elektronisches Schlagzeug', x: ['Ein <b>E-Drum</b> hat Gummi- oder Gewebeflächen (Pads) statt echter Felle. Die Schläge werden in Klänge aus dem Computer umgewandelt.', 'Man kann damit mit Kopfhörern leise üben und viele verschiedene Drumsets ausprobieren. In der Popmusik werden Beats oft auch am Computer programmiert, mit einem <b>Drumcomputer</b>.'],
      box: 'Merke: Drumset = Bass Drum (rechter Fuß), Snare, Hi-Hat (linker Fuß öffnet/schließt), Toms, Crash und Ride. Rockbeat: Hi-Hat Achtel, Snare auf 2 und 4, Bass Drum auf 1 und 3. Fill = Übergang.',
      fig: FT('drumset'), snd: [{ l: 'Drumcomputer-Beat', f: t => { const b = 0.24; for (let i = 0; i < 16; i++) { P('hh', t + i * b, 0.4); if (i % 4 === 0) P('bd', t + i * b); if (i % 8 === 4) { P('klatschen', t + i * b); } } return 16 * b + 0.6; } }],
      ex: [X.do('Baue im Beat-Generator der App (oder auf Papier mit 8 Kästchen pro Reihe) deinen eigenen Beat und spiele ihn vor.'), X.drill('Echtes Schlagzeug oder Drumcomputer?', () => { const e = Math.random() < 0.5; return { q: 'Klingt der Beat gleichmäßig wie ein Computer mit Klatsch-Sound?', snd: e ? { l: 'Anhören', f: t => { for (let i = 0; i < 8; i++) { P('hh', t + i * 0.24, 0.4); if (i % 4 === 0) P('bd', t + i * 0.24); if (i % 4 === 2) P('klatschen', t + i * 0.24); } return 2.4; } } : { l: 'Anhören', f: t => { for (let i = 0; i < 8; i++) { P('hh', t + i * 0.25 + Math.random() * 0.015, 0.4 + Math.random() * 0.3); if (i % 4 === 0) P('bd', t + i * 0.25); if (i % 4 === 2) P('sn', t + i * 0.25); } return 2.4; } }, o: ['Drumcomputer', 'Schlagzeug'], a: e ? 0 : 1, w: e ? 'Der Klatsch-Sound kommt oft aus dem Drumcomputer.' : 'Das war eher ein Schlagzeug mit Snare.' }; }, 4), IKX.quiz('E-Drums', [['Was hat ein E-Drum statt Fellen?', ['Pads', 'Saiten', 'Pfeifen'], 0, 'Gummi- oder Gewebeflächen.'], ['Was ist ein Vorteil von E-Drums?', ['Üben mit Kopfhörern', 'Sie sind lauter', 'Sie brauchen keinen Strom'], 0, 'Leise üben und viele Klänge.']], 2)] }
  ],
  quiz: [
    { q: 'Womit spielt man die Bass Drum?', o: ['mit dem rechten Fuß', 'mit der linken Hand', 'mit dem Bogen'], a: 0, w: 'Über die Fußmaschine.' },
    { q: 'Worauf spielt die Snare im typischen Rockbeat?', o: ['auf 2 und 4', 'auf 1 und 3', 'nie'], a: 0, w: 'Backbeat.' },
    { q: 'Was ist ein Fill?', o: ['ein Übergang vor einem neuen Teil', 'ein Becken', 'eine Fußmaschine'], a: 0, w: 'Oft über die Toms.' },
    { q: 'Welche Becken gehören zum Drumset?', o: ['Hi-Hat, Crash, Ride', 'Pauke und Triangel', 'Glockenspiel'], a: 0, w: 'Hi-Hat, Crash- und Ride-Becken.' },
    { q: 'Was hat ein E-Drum statt echter Felle?', o: ['Pads', 'Saiten', 'Tasten'], a: 0, w: 'Die Schläge werden in Klänge umgewandelt.' },
    { q: 'Wer gibt in der Band meist das Tempo vor?', o: ['das Schlagzeug', 'die Sängerin', 'das Publikum'], a: 0, w: 'Das Schlagzeug ist der Motor.' },
    { q: 'Was macht der linke Fuß am Drumset?', o: ['Er öffnet und schließt die Hi-Hat', 'Er spielt die Snare', 'Er stimmt die Toms'], a: 0, w: 'Hi-Hat-Maschine.' }
  ],
  qm: [['Bass Drum', 'rechter Fuß'], ['Snare', '2 und 4'], ['Hi-Hat', 'Achtel']]
}));

ikDef('l55', () => ({
  pages: [
    { h: 'Der E-Bass', x: ['Der <b>E-Bass</b> sieht aus wie eine E-Gitarre, hat aber meist nur <b>vier dicke Saiten</b>: E – A – D – G. Er klingt eine Oktave tiefer als die vier tiefsten Gitarrensaiten.', 'Seine Saiten sind länger und dicker, darum ist auch der Hals länger. Wie die E-Gitarre braucht der E-Bass Tonabnehmer und einen Verstärker.'],
      fig: FT('ebass'), snd: [demo('ebass'), S.seq('Die leeren Saiten: E – A – D – G', 'bass', [[28, 1], [33, 1], [38, 1], [43, 2]], 80)],
      ex: [IKX.quiz('E-Bass', [['Wie viele Saiten hat ein E-Bass meistens?', ['4', '6', '12'], 0, 'E – A – D – G.'], ['Wie heißen die Saiten?', ['E – A – D – G', 'C – D – E – F', 'G – D – A – E'], 0, 'Von tief nach hoch.'], ['Wie klingt der E-Bass im Vergleich zur Gitarre?', ['eine Oktave tiefer', 'höher', 'gleich'], 0, 'Eine Oktave tiefer.']], 3), IKX.hilo('E-Bass oder E-Gitarre – was ist tiefer?', 'egit', 'ebass'), X.echo(S.seq('Basslinie', 'bass', [[40, 1], [40, 1], [43, 1], [45, 1]], 90), 'Sing die Basslinie ganz tief nach: „dum – dum – dum – dum“.')] },
    { h: 'Das Fundament der Band', x: ['Der Bass verbindet den <b>Rhythmus</b> des Schlagzeugs mit den <b>Akkorden</b> von Gitarre und Keyboard. Er spielt meist den <b>Grundton</b> des Akkords.', 'Wenn der Bass fehlt, klingt eine Band dünn und leer. Bassisten und Schlagzeuger nennt man zusammen die <b>Rhythmusgruppe</b>.', 'Ein Profi-Trick: Der Bass spielt oft genau dann, wenn die Bass Drum spielt.'],
      fig: `<div class="th-cmp"><div><b>Schlagzeug</b><span>Rhythmus</span></div><div><b>E-Bass</b><span>Verbindung: Grundton im Rhythmus</span></div><div><b>Gitarre + Keyboard</b><span>Akkorde</span></div></div>`, snd: [{ l: 'Bass und Bass Drum zusammen', f: t => { const b = 0.3; [[0, 36], [3, 36], [5, 36], [8, 41], [11, 41], [13, 43]].forEach(([i, m]) => { P('bd', t + i * b); I('bass', m, t + i * b, b * 1.6); }); [2, 6, 10, 14].forEach(i => P('sn', t + i * b, 0.7)); return 16 * b + 0.5; } }],
      ex: [X.tap('Spiele (patsche) die Basslinie genau mit der Bass Drum: 1 – 2+ – 3.', 90, [0, 1.5, 2]), X.drill('Mit oder ohne Bass?', () => { const w = Math.random() < 0.5; return { q: 'Spielt der Bass mit?', snd: { l: 'Anhören', f: t => { const b = 0.35; [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55]].forEach((c, i) => { c.forEach(m => I('epiano', m, t + i * 4 * b, 4 * b, 0.6)); if (w) I('bass', c[0] - 12, t + i * 4 * b, 3 * b); }); return 16 * b + 0.6; } }, o: ['mit Bass', 'ohne Bass'], a: w ? 0 : 1, w: w ? 'Mit Bass klingt es voll.' : 'Ohne Bass klingt es dünner.' }; }, 4), IKX.quiz('Rhythmusgruppe', [['Welchen Ton spielt der Bass meistens?', ['den Grundton des Akkords', 'die Melodie', 'den höchsten Ton'], 0, 'Den Grundton.'], ['Wer bildet zusammen die Rhythmusgruppe?', ['Bass und Schlagzeug', 'Gesang und Gitarre', 'Keyboard und Gesang'], 0, 'Das Fundament der Band.']], 2)] },
    { h: 'Spieltechniken', x: ['Den E-Bass kann man auf verschiedene Arten spielen. Beim <b>Fingerstyle</b> zupft man abwechselnd mit Zeige- und Mittelfinger. Mit einem <b>Plektrum</b> klingt es härter, das ist im Rock beliebt.', 'Beim <b>Slapping</b> schlägt man mit dem Daumen auf die Saite und reißt sie mit den Fingern an. Das klingt knallig und ist typisch für Funk.'],
      fig: FT('ebass'), snd: [S.seq('Fingerstyle', 'bass', [[33, 1], [33, 0.5], [40, 0.5], [45, 1], [43, 1]], 100), { l: 'Slap-Klang (nachgebaut)', f: t => { [0, 0.5, 0.75, 1.25].forEach((x, i) => { I('bass', i % 2 ? 45 : 33, t + x, 0.2, 1.2); P('claves', t + x, 0.25); }); return 2; } }],
      ex: [X.do('Zupfe auf dem Tisch abwechselnd mit Zeige- und Mittelfinger wie ein Bassist: „Zei-ge, Mit-tel“ – gleichmäßig 16-mal.'), IKX.quiz('Spieltechniken', [['Was ist Slapping?', ['mit dem Daumen auf die Saite schlagen', 'mit dem Bogen streichen', 'leise summen'], 0, 'Typisch für Funk.'], ['Womit zupft man beim Fingerstyle?', ['Zeige- und Mittelfinger', 'nur dem Daumen', 'dem Fuß'], 0, 'Abwechselnd.'], ['Wie klingt der Bass mit Plektrum?', ['härter', 'weicher', 'gar nicht'], 0, 'Beliebt im Rock.']], 3), X.tap('Tippe einen Funk-Rhythmus: 1 – 1+ – 2+ – 3.', 92, [0, 0.5, 1.5, 2])] },
    { h: 'Bassisten berühmter Bands', x: ['Viele berühmte Bands haben Bassisten, die auch singen oder Songs schreiben. Paul McCartney spielte bei den Beatles einen geigenförmigen Bass.', 'Es gibt auch den <b>Kontrabass</b> aus dem Orchester, der im Jazz oft gezupft wird. Er ist der Urgroßvater des E-Basses.'],
      box: 'Merke: E-Bass: meist 4 Saiten (E – A – D – G), eine Oktave tiefer als die Gitarre. Er spielt den Grundton und verbindet Rhythmus und Harmonie. Bass + Schlagzeug = Rhythmusgruppe. Techniken: Fingerstyle, Plektrum, Slapping.',
      fig: row(FT('ebass'), FT('kontrabass')), snd: [S.seq('Walking Bass (Jazz)', 'bass', [[36, 1], [40, 1], [43, 1], [45, 1], [46, 1], [45, 1], [43, 1], [40, 1]], 120)],
      ex: [IKX.foto('E-Bass oder Kontrabass?', ['ebass', 'kontrabass'], 3), X.echo(S.seq('Walking Bass', 'bass', [[48, 1], [52, 1], [55, 1], [57, 1]], 90), 'Sing den „Walking Bass“ nach: Schritt für Schritt nach oben.'), X.do('Höre einen Song deiner Wahl und versuche nur auf den Bass zu achten. Summe die Basslinie mit.')] }
  ],
  quiz: [
    { q: 'Wie viele Saiten hat ein E-Bass meistens?', o: ['4', '6', '8'], a: 0, w: 'E – A – D – G.' },
    { q: 'Welchen Ton spielt der Bass meistens?', o: ['den Grundton', 'die Melodie', 'den Rhythmus allein'], a: 0, w: 'Den Grundton des Akkords.' },
    { q: 'Was ist die Rhythmusgruppe?', o: ['Bass und Schlagzeug', 'Gesang und Chor', 'Keyboard und Gitarre'], a: 0, w: 'Das Fundament der Band.' },
    { q: 'Was ist Slapping?', o: ['eine Spieltechnik mit dem Daumen', 'ein Effektgerät', 'ein Tanz'], a: 0, w: 'Knallig, typisch für Funk.' },
    { q: 'Wie klingt der E-Bass im Vergleich zur Gitarre?', o: ['eine Oktave tiefer', 'eine Oktave höher', 'gleich hoch'], a: 0, w: 'Eine Oktave tiefer.' },
    { q: 'Was braucht ein E-Bass, um laut zu klingen?', o: ['einen Verstärker', 'einen Bogen', 'einen Resonanzkasten'], a: 0, w: 'Tonabnehmer + Verstärker.' },
    { q: 'Welches Orchesterinstrument ist der Vorfahre des E-Basses?', o: ['der Kontrabass', 'die Tuba', 'das Cello'], a: 0, w: 'Im Jazz wird er gezupft.' }
  ],
  qm: [['E-Bass', 'Grundton'], ['Slapping', 'Funk'], ['Rhythmusgruppe', 'Bass und Schlagzeug']]
}));

ikDef('l56', () => ({
  pages: [
    { h: 'Akustische Gitarre', x: ['Die <b>Konzertgitarre</b> hat Nylonsaiten und klingt weich. Die <b>Westerngitarre</b> hat Stahlsaiten und klingt heller und lauter, sie ist in Pop und Folk sehr beliebt.', 'Beide haben einen hohlen Holzkörper mit Schallloch als Resonanzkörper. Die sechs Saiten heißen von tief nach hoch: <b>E – A – D – G – H – E</b>.'],
      fig: row(FT('gitarre'), FT('akgit')), snd: [demo('gitarre'), S.seq('Die leeren Saiten', 'guitar', [[40, 1], [45, 1], [50, 1], [55, 1], [59, 1], [64, 2]], 90)],
      ex: [IKX.quiz('Gitarre', [['Wie heißen die Gitarrensaiten?', ['E – A – D – G – H – E', 'C – D – E – F – G – A', 'G – D – A – E'], 0, 'Merkspruch: „Eine Alte Dame Geht Heute Einkaufen“.'], ['Welche Saiten hat die Konzertgitarre?', ['Nylonsaiten', 'Stahlsaiten', 'Darmsaiten aus Metall'], 0, 'Sie klingt weich.'], ['Welche Gitarre hat Stahlsaiten?', ['Westerngitarre', 'Konzertgitarre', 'Hackbrett'], 0, 'Sie klingt hell und laut.']], 3), X.do('Lerne den Merkspruch für die Saiten auswendig: „Eine Alte Dame Geht Heute Einkaufen“ (E – A – D – G – H – E).'), IKX.hoer('Konzertgitarre oder E-Gitarre?', ['gitarre', 'egit'], 4)] },
    { h: 'Die E-Gitarre', x: ['Die <b>E-Gitarre</b> hat einen festen Körper ohne Schallloch. Unter den Saiten sitzen <b>Tonabnehmer</b>: Magnete mit Draht, die die Schwingung in elektrischen Strom verwandeln.', 'Ein Kabel bringt das Signal zum <b>Verstärker</b>, der den Ton über einen Lautsprecher hörbar macht. Ohne Verstärker hört man eine E-Gitarre kaum.', 'Mit den Reglern an der Gitarre stellt man Lautstärke und Klangfarbe ein.'],
      fig: row(FT('egit'), FT('verstaerker')), snd: [demo('egit'), S.seq('Power-Akkorde', 'egit', [[[40, 47, 52], 1], [[40, 47, 52], 1], [[43, 50, 55], 1], [[45, 52, 57], 2]], 100)],
      ex: [IKX.quiz('E-Gitarre', [['Was machen die Tonabnehmer?', ['Sie wandeln die Schwingung in Strom', 'Sie stimmen die Saiten', 'Sie dämpfen den Ton'], 0, 'Magnete mit Draht.'], ['Was macht den Ton der E-Gitarre hörbar?', ['der Verstärker mit Lautsprecher', 'der hohle Körper', 'das Plektrum'], 0, 'Kabel → Verstärker → Lautsprecher.'], ['Hat die E-Gitarre ein Schallloch?', ['nein', 'ja'], 0, 'Sie hat einen festen Körper.']], 3), IKX.foto('Welches Gerät ist das?', ['egit', 'verstaerker', 'akgit'], 3), X.do('Zeichne den Weg des Tons: Saite → Tonabnehmer → Kabel → Verstärker → Lautsprecher → Ohr.')].filter(Boolean) },
    { h: 'Akkorde und Tabs', x: ['Gitarristen spielen oft <b>Akkorde</b>: mehrere Saiten gleichzeitig. Wo die Finger liegen, zeigt ein <b>Griffbild</b> (Akkorddiagramm).', 'Für Melodien gibt es die <b>Tabulatur</b> (Tab): Sechs Linien sind die Saiten, Zahlen zeigen den Bund. Viele Gitarristen lernen Songs auch nach Gehör.'],
      fig: `<svg class="th-svg" viewBox="0 0 150 160" role="img" aria-label="Griffbild E-Moll"><text class="th-lab2" x="45" y="14">E-Moll (Em)</text><g stroke="currentColor">${[0, 1, 2, 3, 4, 5].map(i => `<line x1="${25 + i * 20}" y1="25" x2="${25 + i * 20}" y2="145"/>`).join('')}${[0, 1, 2, 3, 4].map(i => `<line x1="25" y1="${25 + i * 30}" x2="125" y2="${25 + i * 30}" stroke-width="${i ? 1 : 4}"/>`).join('')}</g><circle cx="45" cy="70" r="8" fill="#6a3fa0"/><circle cx="65" cy="70" r="8" fill="#6a3fa0"/></svg>`, snd: [S.seq('E-Moll-Akkord', 'guitar', [[[40, 47, 52, 55, 59, 64], 3]], 60), S.seq('Akkordfolge Em – C – G – D', 'guitar', [[[40, 47, 52, 55, 59, 64], 2], [[48, 52, 55, 60, 64], 2], [[43, 47, 50, 55, 59, 67], 2], [[50, 57, 62, 66], 2]], 80)],
      ex: [X.do('Wenn du eine Gitarre hast: Greife E-Moll (Mittel- und Ringfinger im 2. Bund auf A- und D-Saite) und schlage alle Saiten an.'), X.tap('Schlagmuster: ab – ab – auf – auf – ab – auf (klatsche oder streiche über die Hose).', 84, [0, 1, 1.5, 2.5, 3, 3.5]), X.drill('Dur oder Moll?', () => { const d = Math.random() < 0.5; return { q: 'Klingt der Gitarrenakkord hell (Dur) oder dunkel (Moll)?', snd: S.seq('Anhören', 'guitar', [[d ? [40, 47, 52, 56, 59, 64] : [40, 47, 52, 55, 59, 64], 3]], 60), o: ['Dur', 'Moll'], a: d ? 0 : 1, w: d ? 'E-Dur, hell.' : 'E-Moll, dunkel.' }; }, 4)] },
    { h: 'Effekte', x: ['Mit <b>Effektgeräten</b> (Pedalen) verändert man den Klang der E-Gitarre. <b>Verzerrung</b> (Distortion) macht den Klang rau und kräftig, typisch für Rock.', '<b>Hall</b> klingt wie in einer großen Halle, <b>Delay</b> wiederholt den Ton wie ein Echo. Viele berühmte Gitarren-Sounds entstehen erst durch Effekte.'],
      box: 'Merke: Konzertgitarre (Nylon), Westerngitarre (Stahl), E-Gitarre (Tonabnehmer + Verstärker). Saiten: E – A – D – G – H – E. Akkorde mit Griffbildern, Melodien mit Tabs. Effekte: Verzerrung, Hall, Delay.',
      fig: FT('verstaerker'), snd: [{ l: 'sauber und verzerrt', f: t => { I('egit', 52, t, 1); const c = ctx(), o = c.createOscillator(), ws = c.createWaveShaper(), g = c.createGain(), cur = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cur[i] = Math.tanh(x * 8); } ws.curve = cur; o.type = 'sawtooth'; o.frequency.value = mf(40); g.gain.setValueAtTime(0.0001, t + 1.3); g.gain.linearRampToValueAtTime(0.08, t + 1.32); g.gain.setValueAtTime(0.08, t + 2.4); g.gain.linearRampToValueAtTime(0.0001, t + 2.7); o.connect(ws); ws.connect(g); g.connect(out()); o.start(t + 1.3); o.stop(t + 2.8); return 3; } }, { l: 'mit Echo (Delay)', f: t => { [0, 0.35, 0.7, 1.05].forEach((x, i) => I('egit', 64, t + x, 0.3, 1 - i * 0.25)); return 2; } }],
      ex: [X.drill('Sauber oder verzerrt?', () => { const v = Math.random() < 0.5; return { q: 'Klingt die Gitarre sauber oder verzerrt?', snd: v ? { l: 'Anhören', f: t => { const c = ctx(), o = c.createOscillator(), ws = c.createWaveShaper(), g = c.createGain(), cur = new Float32Array(256); for (let i = 0; i < 256; i++) cur[i] = Math.tanh((i / 128 - 1) * 8); ws.curve = cur; o.type = 'sawtooth'; o.frequency.value = mf(40); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.08, t + 0.02); g.gain.setValueAtTime(0.08, t + 1); g.gain.linearRampToValueAtTime(0.0001, t + 1.3); o.connect(ws); ws.connect(g); g.connect(out()); o.start(t); o.stop(t + 1.4); return 1.6; } } : S.seq('Anhören', 'egit', [[[40, 47, 52], 2]], 80), o: ['sauber', 'verzerrt'], a: v ? 1 : 0, w: v ? 'Rau und kräftig – verzerrt.' : 'Klar – sauberer Klang.' }; }, 4), X.echo(S.seq('Echo', 'egit', [[64, 1], [67, 1], [69, 2]], 90), 'Sing die Melodie nach – und dann selbst noch zweimal leiser wie ein Echo.'), IKX.quiz('Effekte', [['Was macht Delay?', ['Es wiederholt den Ton wie ein Echo', 'Es macht den Ton tiefer', 'Es stimmt die Gitarre'], 0, 'Delay = Verzögerung.'], ['Wofür ist Verzerrung typisch?', ['Rockmusik', 'Wiegenlieder', 'Orgelmusik'], 0, 'Rau und kräftig.']], 2)] }
  ],
  quiz: [
    { q: 'Wie heißen die Gitarrensaiten von tief nach hoch?', o: ['E – A – D – G – H – E', 'C – E – G – C – E – G', 'G – D – A – E'], a: 0, w: '„Eine Alte Dame Geht Heute Einkaufen“.' },
    { q: 'Welche Gitarre hat Nylonsaiten?', o: ['Konzertgitarre', 'Westerngitarre', 'E-Gitarre'], a: 0, w: 'Sie klingt weich.' },
    { q: 'Was macht ein Tonabnehmer?', o: ['Er wandelt die Schwingung in Strom', 'Er macht den Ton leiser', 'Er hält das Plektrum'], a: 0, w: 'Magnete mit Draht.' },
    { q: 'Was zeigt eine Tabulatur?', o: ['Saiten und Bünde', 'nur Akkordnamen', 'den Liedtext'], a: 0, w: 'Linien = Saiten, Zahlen = Bund.' },
    { q: 'Was macht Verzerrung?', o: ['Der Klang wird rau und kräftig', 'Der Klang wird leiser', 'Der Klang wird höher'], a: 0, w: 'Typisch für Rock.' },
    { q: 'Was braucht eine E-Gitarre, um hörbar zu sein?', o: ['einen Verstärker', 'einen Bogen', 'ein Schallloch'], a: 0, w: 'Kabel und Verstärker.' },
    { q: 'Was zeigt ein Griffbild?', o: ['wo die Finger für einen Akkord liegen', 'die Lautstärke', 'das Tempo'], a: 0, w: 'Auch Akkorddiagramm genannt.' }
  ],
  qm: [['Konzertgitarre', 'Nylonsaiten'], ['Westerngitarre', 'Stahlsaiten'], ['E-Gitarre', 'Tonabnehmer']]
}));

ikDef('l57', () => ({
  pages: [
    { h: 'Das Keyboard in der Band', x: ['In der Band spielt das <b>Keyboard</b> oft die Akkorde und füllt den Klang. Es kann ganz verschieden klingen: wie ein Klavier, eine Orgel, Streicher oder Bläser.', 'Viele Keyboards haben eine <b>Begleitautomatik</b>: Man drückt mit links einen Akkord, und das Keyboard spielt Bass und Schlagzeug dazu. In der Band schaltet man sie aber aus.'],
      fig: FT('synth'), snd: [S.seq('Klavier-Klang', 'piano', [[[48, 64, 67, 72], 2], [[53, 65, 69, 72], 2]], 80), S.seq('Orgel-Klang', 'organ', [[[48, 64, 67, 72], 2], [[53, 65, 69, 72], 2]], 80), S.seq('E-Piano-Klang', 'epiano', [[[48, 64, 67, 72], 2], [[53, 65, 69, 72], 2]], 80)],
      ex: [IKX.hoer('Welchen Klang hat das Keyboard gewählt?', ['klavier', 'orgel', 'keyboard'], 5), X.key('Spiele den C-Dur-Akkord: c – e – g gleichzeitig (nacheinander antippen).', [60, 64, 67], 60, 72), X.do('Stelle (wenn du ein Keyboard hast) fünf verschiedene Klänge ein und spiele jeweils „Alle meine Entchen“. Welcher passt am besten?')] },
    { h: 'Der Synthesizer', x: ['Ein <b>Synthesizer</b> erzeugt Klänge aus elektrischen Schwingungen. Man kann mit Reglern bestimmen, wie hell, wie lang und wie laut ein Klang ist.', 'In den 1960er-Jahren baute Robert Moog die ersten bekannten Synthesizer. Heute gibt es Synthesizer auch als Programm auf dem Computer oder Tablet.', 'In Pop, Elektro und Filmmusik sind Synthesizer-Klänge überall zu hören.'],
      fig: FT('moog'), snd: [{ l: 'Filter auf und zu', f: t => { const c = ctx(), o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = mf(45); f.type = 'lowpass'; f.Q.value = 8; f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(4000, t + 1.5); f.frequency.exponentialRampToValueAtTime(200, t + 3); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.05); g.gain.setValueAtTime(0.12, t + 3); g.gain.linearRampToValueAtTime(0.0001, t + 3.2); o.connect(f); f.connect(g); g.connect(out()); o.start(t); o.stop(t + 3.3); return 3.4; } }, S.seq('Synth-Melodie', 'sine', [[72, 0.5], [74, 0.5], [76, 0.5], [79, 1.5], [76, 1]], 120)],
      ex: [X.do('Singe ein langes „uuu“ und öffne den Mund langsam zu „aaa“ und wieder zu „uuu“. Genau so klingt ein Filter, der auf- und zugeht!'), IKX.quiz('Synthesizer', [['Wer baute die ersten bekannten Synthesizer?', ['Robert Moog', 'Carl Orff', 'Ludwig van Beethoven'], 0, 'In den 1960er-Jahren.'], ['Woraus erzeugt ein Synthesizer Klänge?', ['aus elektrischen Schwingungen', 'aus Saiten', 'aus Luft in Pfeifen'], 0, 'Er „synthetisiert“ = baut zusammen.'], ['Wo gibt es Synthesizer heute auch?', ['als App auf Computer und Tablet', 'nur im Museum', 'nur in Kirchen'], 0, 'Software-Synthesizer.']], 3), X.drill('Natürlich oder Synthesizer?', () => { const s = Math.random() < 0.5; return { q: 'Klingt das wie ein echtes Instrument oder wie ein Synthesizer?', snd: s ? { l: 'Anhören', f: t => { const c = ctx(), o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'square'; o.frequency.value = mf(57); f.type = 'lowpass'; f.Q.value = 10; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3000, t + 1); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.08, t + 0.03); g.gain.setValueAtTime(0.08, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + 1.4); o.connect(f); f.connect(g); g.connect(out()); o.start(t); o.stop(t + 1.5); return 1.7; } } : demo(pick(['geige', 'querfl', 'gitarre']), 'Anhören'), o: ['echtes Instrument', 'Synthesizer'], a: s ? 1 : 0, w: s ? 'Ein Synthesizer-Klang mit Filter.' : 'Ein (nachgebautes) echtes Instrument.' }; }, 4)] },
    { h: 'Samples und Computer', x: ['Ein <b>Sampler</b> spielt kurze Aufnahmen (Samples) von echten Klängen ab, zum Beispiel einen Klavierton oder ein Klatschen. Drückt man eine Taste, erklingt die Aufnahme in der passenden Tonhöhe.', 'Heute entstehen viele Songs am Computer mit einer <b>DAW</b> (Musikprogramm). Darin kann man Spuren aufnehmen, schneiden und mischen.'],
      fig: `<div class="th-daw">${['Schlagzeug', 'Bass', 'Keyboard', 'Gesang'].map((n, i) => `<div><b>${n}</b><i style="--x:${i * 8}%;--w:${60 - i * 6}%"></i></div>`).join('')}</div>`, snd: [{ l: 'Ein Klatsch-Sample, verschieden hoch', f: t => { [0, 0.3, 0.6, 0.9].forEach(x => P('klatschen', t + x)); return 1.5; } }],
      ex: [X.do('Nimm mit dem Tablet oder Handy einen eigenen Klang auf (z. B. Schlüssel, Klatschen, ein Wort). Das ist dein erstes Sample!'), X.do('Baue in „Mein Klavier“ oder im Beat-Generator der App eine kleine Spur und spiele sie zweimal hintereinander ab.'), IKX.quiz('Sampler und DAW', [['Was ist ein Sample?', ['eine kurze Aufnahme eines Klangs', 'eine Gitarrensaite', 'ein Notenschlüssel'], 0, 'Zum Beispiel ein Klatschen.'], ['Was ist eine DAW?', ['ein Musikprogramm am Computer', 'ein Effektpedal', 'ein Mikrofon'], 0, 'Digital Audio Workstation.']], 2)] },
    { h: 'Keyboard-Rollen im Song', x: ['Das Keyboard kann im Song verschiedene Aufgaben haben: <b>Flächen</b> (lange, weiche Akkorde), <b>Riffs</b> (kurze, wiederholte Melodien) oder ein <b>Solo</b>.', 'Oft spielt es zusammen mit der Gitarre die Akkorde. Damit sich die beiden nicht stören, spielt das Keyboard dann höher oder tiefer.'],
      box: 'Merke: Keyboard = viele elektronische Klänge, oft Akkorde in der Band. Synthesizer = Klänge aus elektrischen Schwingungen (Robert Moog). Sampler = spielt Aufnahmen ab. DAW = Musikprogramm. Rollen: Fläche, Riff, Solo.',
      fig: row(FT('synth'), FT('moog')), snd: [S.seq('Fläche', 'organ', [[[60, 64, 67], 4], [[57, 60, 64], 4]], 80), S.seq('Riff', 'epiano', [[72, 0.5], [72, 0.5], [79, 0.5], [77, 0.5], [72, 1], [72, 0.5], [70, 0.5], [72, 1]], 110)],
      ex: [X.drill('Fläche oder Riff?', () => { const f = Math.random() < 0.5; return { q: 'Was spielt das Keyboard?', snd: f ? S.seq('Anhören', 'organ', [[[60, 64, 67], 3], [[57, 60, 64], 3]], 80) : S.seq('Anhören', 'epiano', [[72, 0.5], [72, 0.5], [79, 0.5], [77, 0.5], [72, 1]], 110), o: ['Fläche', 'Riff'], a: f ? 0 : 1, w: f ? 'Lange, weiche Akkorde = Fläche.' : 'Kurze, wiederholte Melodie = Riff.' }; }, 4), X.echo(S.seq('Riff', 'epiano', [[72, 0.5], [72, 0.5], [79, 0.5], [77, 0.5], [72, 1]], 100), 'Sing das Keyboard-Riff nach.'), X.key('Spiele das Riff nach: c’’ – c’’ – g’’ – f’’ – c’’.', [72, 72, 79, 77, 72], 72, 84)] }
  ],
  quiz: [
    { q: 'Was macht eine Begleitautomatik?', o: ['Sie spielt Bass und Schlagzeug zum Akkord', 'Sie stimmt das Keyboard', 'Sie nimmt Gesang auf'], a: 0, w: 'In der Band schaltet man sie aus.' },
    { q: 'Wie erzeugt ein Synthesizer Klänge?', o: ['aus elektrischen Schwingungen', 'mit Hämmern auf Saiten', 'mit Pfeifen'], a: 0, w: 'Er baut Klänge zusammen.' },
    { q: 'Was ist ein Sample?', o: ['eine kurze Klang-Aufnahme', 'ein Akkord', 'ein Kabel'], a: 0, w: 'Ein Sampler spielt sie ab.' },
    { q: 'Wer baute die ersten bekannten Synthesizer?', o: ['Robert Moog', 'Carl Orff', 'Paul McCartney'], a: 0, w: '1960er-Jahre.' },
    { q: 'Was ist eine „Fläche“ beim Keyboard?', o: ['lange, weiche Akkorde', 'ein schnelles Solo', 'ein Schlagzeug-Rhythmus'], a: 0, w: 'Sie füllt den Klang.' },
    { q: 'Was ist ein Riff?', o: ['eine kurze, wiederholte Melodie', 'ein langer Akkord', 'eine Pause'], a: 0, w: 'Riffs bleiben im Ohr.' },
    { q: 'Was ist eine DAW?', o: ['ein Musikprogramm', 'ein Instrument aus Holz', 'eine Band'], a: 0, w: 'Digital Audio Workstation.' }
  ],
  qm: [['Synthesizer', 'elektrische Schwingungen'], ['Sampler', 'Aufnahmen'], ['DAW', 'Musikprogramm']]
}));

ikDef('l58', () => ({
  pages: [
    { h: 'Gesang in der Band', x: ['Der <b>Gesang</b> bringt die Melodie und den Text. Die Leadsängerin oder der Leadsänger steht meist vorne in der Mitte.', 'Dazu kommen oft <b>Backing Vocals</b>: Andere Bandmitglieder singen im Refrain mit oder singen eine zweite Stimme. So klingt der Refrain voller.'],
      fig: FT('band'), snd: [S.seq('Melodie allein', 'voice', [[64, 1], [67, 1], [69, 1], [67, 2]], 100), { l: 'mit Backing Vocals', f: t => { const b = 0.6; [[64, 60], [67, 64], [69, 65], [67, 64]].forEach(([a, c], i) => { I('voice', a, t + i * b, (i === 3 ? 2 : 1) * b); I('voice_o', c, t + i * b, (i === 3 ? 2 : 1) * b, 0.6); }); return 4 * b + 1.2; } }],
      ex: [X.echo(S.seq('Refrain', 'voice', [[64, 1], [67, 1], [69, 1], [67, 2]], 100), 'Sing die Refrain-Melodie nach.'), X.drill('Allein oder mit Backing Vocals?', () => { const b = Math.random() < 0.5; return { q: 'Singt eine zweite Stimme mit?', snd: { l: 'Anhören', f: t => { const d = 0.55; [[64, 60], [67, 64], [69, 65], [67, 64]].forEach(([a, c], i) => { I('voice', a, t + i * d, d); if (b) I('voice_o', c, t + i * d, d, 0.6); }); return 4 * d + 1; } }, o: ['mit Backing Vocals', 'allein'], a: b ? 0 : 1, w: b ? 'Eine zweite Stimme sang darunter.' : 'Nur eine Stimme.' }; }, 4), X.do('Singt einen bekannten Refrain in der Klasse: Eine Gruppe singt die Melodie, die andere singt „uuh“ als Backing Vocals.')] },
    { h: 'Das Mikrofon', x: ['Das <b>Mikrofon</b> wandelt den Schall der Stimme in elektrischen Strom um. Auf der Bühne nimmt man meist robuste <b>dynamische Mikrofone</b>.', 'Wichtig: Das Mikrofon nah vor den Mund halten und nicht in Richtung der Lautsprecher drehen. Sonst entsteht ein lautes Pfeifen, die <b>Rückkopplung</b>.', 'Im Studio verwendet man oft empfindliche Kondensatormikrofone, die jede Feinheit aufnehmen.'],
      fig: FT('mikrofon'), snd: [{ l: 'Rückkopplung (Vorsicht, leise gemacht!)', f: t => { const c = ctx(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 2800; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + 1.5); o.connect(g); g.connect(out()); o.start(t); o.stop(t + 1.6); return 1.8; } }],
      ex: [IKX.quiz('Mikrofon', [['Was macht ein Mikrofon?', ['Es wandelt Schall in Strom', 'Es macht die Stimme höher', 'Es speichert Lieder'], 0, 'Wie ein Tonabnehmer für die Stimme.'], ['Was ist eine Rückkopplung?', ['ein lautes Pfeifen', 'ein Echo-Effekt', 'eine Gitarrensaite'], 0, 'Mikrofon nimmt den eigenen Lautsprecher auf.'], ['Welche Mikrofone nimmt man auf der Bühne?', ['dynamische Mikrofone', 'Kondensatormikrofone im Studio', 'gar keine'], 0, 'Sie sind robust.']], 3), X.do('Probiere mit dem Mikrofon deines Tablets: Sprich einmal nah und einmal weit weg. Was ändert sich bei der Aufnahme?'), X.do('Übe die richtige Mikrofonhaltung mit einer Haarbürste: eine Faust breit vor dem Mund, leicht schräg von unten.')] },
    { h: 'Verstärker und Mischpult', x: ['Alle Instrumente und Mikrofone einer Band laufen über Kabel zum <b>Mischpult</b>. Dort stellt man für jeden Kanal die Lautstärke und den Klang ein.', 'Die Person am Mischpult heißt <b>Tontechniker</b>. Über die <b>PA</b> (große Lautsprecher) hört das Publikum den Gesamtklang. Damit die Band sich selbst hört, gibt es <b>Monitore</b>: Lautsprecher, die zu den Musikern zeigen.'],
      fig: row(FT('mischpult'), FT('pa')), snd: [{ l: 'Mischen: erst Bass, dann alle', f: t => { const b = 0.3; for (let i = 0; i < 16; i++) { if (i % 4 === 0) I('bass', 36, t + i * b, b * 3); if (i >= 8) { P('hh', t + i * b, 0.5); if (i % 4 === 2) P('sn', t + i * b, 0.7); } } I('voice', 67, t + 8 * b, 1.6); I('voice', 64, t + 12 * b, 1.2); return 16 * b + 0.8; } }],
      ex: [IKX.quiz('Technik', [['Wo werden alle Instrumente zusammen eingestellt?', ['am Mischpult', 'am Verstärker der Gitarre', 'am Notenständer'], 0, 'Jeder Kanal hat eigene Regler.'], ['Was ist die PA?', ['die großen Lautsprecher fürs Publikum', 'ein Instrument', 'die Sängerin'], 0, 'Public Address.'], ['Wozu dienen Monitore?', ['Damit die Band sich selbst hört', 'zum Notenlesen', 'als Licht'], 0, 'Sie zeigen zu den Musikern.']], 3), X.drill('Was ist zu laut?', () => { const k = rnd(2); return { q: 'Welches Instrument ist hier viel zu laut gemischt?', snd: { l: 'Anhören', f: t => { const b = 0.3; for (let i = 0; i < 8; i++) { P('hh', t + i * b, k === 1 ? 1.2 : 0.3); if (i % 4 === 0) I('bass', 36, t + i * b, b * 3, k === 0 ? 1.6 : 0.4); } I('voice', 67, t, 2, 0.5); return 8 * b + 0.6; } }, o: ['der Bass', 'die Hi-Hat'], a: k, w: k ? 'Die Hi-Hat zischt viel zu laut.' : 'Der Bass dröhnt viel zu laut.' }; }, 4), X.do('Seid ein „menschliches Mischpult“: Ein Tontechniker zeigt mit der Hand nach oben oder unten, und die Gruppen (Summen, Klatschen, Stampfen) werden lauter oder leiser.')] },
    { h: 'Die Band auf der Bühne', x: ['Auf der Bühne steht das Schlagzeug meist hinten in der Mitte, Bass und Gitarre links und rechts davon, das Keyboard seitlich und der Gesang vorne.', 'Vor dem Auftritt macht die Band einen <b>Soundcheck</b>: Jedes Instrument wird einzeln eingestellt, dann alle zusammen.'],
      box: 'Merke: Gesang = Melodie und Text, Backing Vocals = zweite Stimmen. Mikrofon wandelt Schall in Strom, Rückkopplung = Pfeifen. Mischpult stellt alle Kanäle ein, PA für das Publikum, Monitore für die Band. Soundcheck vor dem Auftritt.',
      fig: FT('band'), snd: [{ l: 'Die ganze Band', f: t => { const b = 0.27; const ch = [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]]; for (let i = 0; i < 32; i++) { P('hh', t + i * b, 0.5); if (i % 8 === 0 || i % 8 === 5) P('bd', t + i * b); if (i % 8 === 4) P('sn', t + i * b, 0.8); if (i % 8 === 0) { const c = ch[i / 8]; I('bass', c[0] - 12, t + i * b, 6 * b); c.forEach(m => I('epiano', m + 12, t + i * b, 7 * b, 0.4)); } } [[67, 0], [69, 4], [67, 8], [64, 12], [65, 16], [64, 20], [62, 24], [60, 28]].forEach(([m, i]) => I('voice', m, t + i * b, 3.5 * b, 0.8)); return 32 * b + 1; } }],
      ex: [X.drill('Wer steht wo?', () => { const l = [['hinten in der Mitte', 'Schlagzeug'], ['vorne in der Mitte', 'Gesang'], ['links und rechts vom Schlagzeug', 'Bass und Gitarre']], [w, n] = pick(l); return { q: 'Wo steht meistens: ' + n + '?', o: l.map(x => x[0]), a: l.findIndex(x => x[1] === n), w: n + ': ' + w + '.' }; }, 3), X.do('Plant einen Soundcheck in der Klasse: Jede Gruppe spielt einzeln 4 Takte, dann alle zusammen. Wer sagt, ob es ausgewogen klingt?'), IKX.hoer('Welches Bandinstrument hörst du?', ['egit', 'ebass', 'keyboard', 'stimme'], 5)] }
  ],
  quiz: [
    { q: 'Was sind Backing Vocals?', o: ['zusätzliche Stimmen im Hintergrund', 'ein Mikrofon', 'ein Verstärker'], a: 0, w: 'Sie machen den Refrain voller.' },
    { q: 'Was macht ein Mikrofon?', o: ['Es wandelt Schall in Strom', 'Es spielt Musik ab', 'Es macht den Ton tiefer'], a: 0, w: 'Danach geht das Signal zum Mischpult.' },
    { q: 'Wie heißt das laute Pfeifen zwischen Mikrofon und Lautsprecher?', o: ['Rückkopplung', 'Verzerrung', 'Glissando'], a: 0, w: 'Mikrofon nicht zum Lautsprecher drehen!' },
    { q: 'Wo werden alle Kanäle eingestellt?', o: ['am Mischpult', 'an der Hi-Hat', 'am Notenpult'], a: 0, w: 'Vom Tontechniker.' },
    { q: 'Wozu dienen Monitore auf der Bühne?', o: ['Damit die Musiker sich selbst hören', 'Damit das Publikum Bilder sieht', 'zum Stimmen'], a: 0, w: 'Lautsprecher zu den Musikern.' },
    { q: 'Was ist ein Soundcheck?', o: ['Klang einstellen vor dem Auftritt', 'ein Song', 'das Ende des Konzerts'], a: 0, w: 'Erst einzeln, dann alle zusammen.' },
    { q: 'Wo steht das Schlagzeug meist auf der Bühne?', o: ['hinten in der Mitte', 'ganz vorne', 'hinter dem Publikum'], a: 0, w: 'Alle können es sehen und hören.' }
  ],
  qm: [['Mikrofon', 'Schall in Strom'], ['Mischpult', 'alle Kanäle einstellen'], ['Monitor', 'Lautsprecher für die Band']]
}));

/* Vorhandene Lektionen der Instrumenten-Blöcke: Fotos und weitere Übungen je Seite */
(() => {
  const more = {
    l41: [[IKX.grp('Zu welcher Gruppe gehört es?', ['Streicher', 'Holzbläser', 'Blechbläser', 'Schlagwerk'], [['geige', 'Streicher'], ['cello', 'Streicher'], ['kontrabass', 'Streicher'], ['querfl', 'Holzbläser'], ['oboe', 'Holzbläser'], ['fagott', 'Holzbläser'], ['trompete', 'Blechbläser'], ['horn', 'Blechbläser'], ['tuba', 'Blechbläser'], ['pauke', 'Schlagwerk'], ['xylophon', 'Schlagwerk']], 6), X.do('Zählt gemeinsam auf: Wie viele Orchesterinstrumente kennt ihr? Schreibt sie in vier Spalten an die Tafel.')],
      [IKX.hoer('Welches Orchesterinstrument spielt?', ['geige', 'querfl', 'trompete', 'pauke']), IKX.foto('Wie heißt das Orchesterinstrument?', ['geige', 'cello', 'oboe', 'horn', 'tuba', 'pauken'])],
      [X.do('Spielt Dirigent: Einer gibt mit der Hand Einsätze, die „Gruppen“ (Streicher summen, Bläser „tuten“, Schlagwerk klatscht) setzen ein und hören auf.'), X.echo(S.one('a’', 'sax', 69, 2), 'Stimme dich wie das Orchester: Sing das a’ der Oboe nach.')],
      [IKX.quiz('Konzertregeln', [['Wann klatscht man im Konzert?', ['am Ende des ganzen Werks', 'nach jedem Ton', 'gar nicht'], 0, 'Nicht zwischen den Sätzen.'], ['Was macht man mit dem Handy?', ['ausschalten', 'Musik mitfilmen', 'laut telefonieren'], 0, 'Handy aus!'], ['Wo sitzt man im Parkett?', ['unten vor der Bühne', 'oben', 'auf der Bühne'], 0, 'Rang ist oben.']], 3), X.do('Plant einen Konzertbesuch: Welches Orchester spielt in eurer Nähe? Sucht ein Programm heraus.')]],
    l43: [[IKX.hoer('Welches Bandinstrument hörst du?', ['egit', 'ebass', 'keyboard', 'stimme']), X.do('Spielt eine „Luftband“: Schlagzeug, Bass, Gitarre, Keyboard und Gesang – jeder spielt pantomimisch zu einem Song.')],
      [IKX.foto('Wie heißt das Instrument?', ['egit', 'akgit', 'ebass', 'verstaerker']), IKX.hilo('E-Gitarre oder E-Bass – was ist tiefer?', 'egit', 'ebass')],
      [IKX.hoer('Klavier, Orgel oder Keyboard?', ['klavier', 'orgel', 'keyboard']), X.do('Höre einen aktuellen Popsong und zähle alle Instrumente, die du erkennst.')]],
    l44: [[IKX.foto('Welches Streichinstrument ist das?', ['geige', 'cello', 'kontrabass'], 3), IKX.hilo('Hoch oder tief?', 'geige', 'kontrabass'), X.do('Halte einen Stift wie einen Geigenbogen: Daumen gebogen, Finger locker darüber. Streiche damit langsam durch die Luft.')],
      [IKX.hoer('Geige, Cello oder Kontrabass?', ['geige', 'cello', 'kontrabass']), X.do('Zupfe (pizzicato) und „streiche“ (arco) abwechselnd ein Gummiband. Wie unterscheiden sich die Klänge?')],
      [IKX.foto('Welches Zupfinstrument ist das?', ['gitarre', 'harfe', 'zither']), IKX.hoer('Gitarre, Harfe oder Zither?', ['gitarre', 'harfe', 'zither'])]]
  };
  const figs = { l41: ['orchester', null, 'dirigent', null], l43: ['band', 'egit', 'synth'], l44: [null, null, null] };
  const fotoAdd = { l44: [fotos('geige', 'cello', 'kontrabass'), null, fotos('gitarre', 'harfe', 'zither')] };
  Object.keys(more).forEach(id => {
    const fE = EXF[id]; EXF[id] = L => { const base = fE ? fE(L) || [] : []; return L.pages.map((pg, i) => (base[i] || []).concat(more[id][i] || [])); };
    const fL = LESSONS[id]; LESSONS[id] = () => { const L = fL(); L.pages.forEach((pg, i) => { const k = (figs[id] || [])[i], fa = (fotoAdd[id] || [])[i]; if (fa) pg.x += fa; else if (k) pg.x += row(FT(k)); }); return L; };
  });
})();
/* Wiederholungen der neuen Blöcke */
REVIEW.w10 = { sum: () => [['Klang entsteht', 'Klangerzeuger schwingt (Saite, Luft, Fell, Platte), Resonanzkörper oder Verstärker macht laut.'], ['Saiten', 'gezupft (Gitarre, Harfe, Zither), gestrichen (Geige, Bratsche, Cello, Kontrabass), geschlagen (Hackbrett, Klavier). Kurz/dünn/straff = hoch.'], ['Blasinstrumente', 'Holz: Kante (Flöten) oder Rohrblatt (Klarinette, Saxophon, Oboe, Fagott). Blech: Lippen im Mundstück (Trompete, Horn, Posaune, Tuba).'], ['Schlag- und Tasteninstrumente', 'mit Tonhöhe (Stabspiele, Pauke), ohne (Trommel, Triangel). Orff-Instrumentarium. Klavier (Hammer), Orgel (Pfeifen), Cembalo (gezupft), Keyboard und Synthesizer.']] };
REVIEW.w11 = { sum: () => [['Orchester', 'Streicher vorne, Holzbläser, Blechbläser, hinten Pauken und Schlagwerk. Dirigent mit Taktstock und Partitur, Konzertmeister = 1. Geige.'], ['Streicher', 'Violine, Viola, Cello, Kontrabass; arco, pizzicato, vibrato.'], ['Holz und Blech', 'Querflöte, Piccolo, Oboe (gibt das a’), Klarinette, Fagott. Trompete, Horn, Posaune (Zug), Tuba.'], ['Schlagwerk', 'Pauken (stimmbar), große und kleine Trommel, Becken, Triangel, Stabspiele, Röhrenglocken, Effekte.']] };
REVIEW.w12 = { sum: () => [['Band', 'Schlagzeug, E-Bass, Gitarre, Keyboard, Gesang. Bass + Schlagzeug = Rhythmusgruppe.'], ['Drumset und Bass', 'Bass Drum (Fuß), Snare (2 und 4), Hi-Hat (Achtel), Toms, Becken, Fill. E-Bass 4 Saiten E – A – D – G, spielt den Grundton.'], ['Gitarre und Keyboard', 'Saiten E – A – D – G – H – E, Tonabnehmer + Verstärker, Akkorde, Tabs, Effekte. Keyboard, Synthesizer (Moog), Sampler, DAW.'], ['Gesang und Technik', 'Backing Vocals, Mikrofon, Rückkopplung, Mischpult, PA, Monitore, Soundcheck.']] };
/* alte Zusammenfassungen ohne die verschobenen Themen */
[['w4', 'Orchester'], ['w6', 'Popinstrumente'], ['w9', 'Streich und Zupf']].forEach(([w, h]) => { const f = REVIEW[w] && REVIEW[w].sum; if (f) REVIEW[w].sum = () => f().filter(x => x[0] !== h); });

/* Höchstzahl Übungen: null = Standard (3–4 je Lektion), sonst Zahl je Seite */
function exCap(id, L) {
  if (typeof IK_IDS !== 'undefined' && IK_IDS.has(id)) return 4; /* Instrumentenkunde (Martin 9.12.): 3–4 je Seite */
  return null;
}
function attachEx(id, L) {
  if (!EXF[id] || L.review) return;
  const cap = exCap(id, L); if (cap) { let ex = []; try { ex = EXF[id](L) || []; } catch (e) { console.error(e); } L.pages.forEach((pg, i) => { pg.ex = (ex[i] || []).filter(Boolean).slice(0, cap); }); return; }
  let ex = []; try { ex = EXF[id](L) || []; } catch (e) { console.error(e); }
  /* Martin 9.12.: 3–4 Übungen je Lektion – erst je Seite die erste, dann weitere bis 4 */
  const pages = L.pages.map((pg, i) => (ex[i] || []).filter(Boolean)), keep = pages.map(a => a.slice(0, 1)); let tot = keep.reduce((a, k) => a + k.length, 0);
  /* Musikgeschichte (Martin 9.12. abends: mehr Übungen): je Seite die erste, dann weitere bis Seitenzahl + 2 */
  const MAX = MODE === 'mg' ? Math.max(4, L.pages.length + 2) : 4;
  for (let r = 1; tot < MAX && r < 3; r++) pages.forEach((a, i) => { if (tot < MAX && a[r]) { keep[i].push(a[r]); tot++; } });
  L.pages.forEach((pg, i) => { pg.ex = keep[i]; });
}

/* ----- Darstellung ----- */
const EXS = { taps: null, card: null };
function exHTML(pg) {
  if (!pg.ex || !pg.ex.length) return '';
  return `<div class="th-ex"><b class="th-exh">✋ Jetzt bist du dran!</b><p class="th-exsub">Probier es selbst aus – du kannst dabei immer auch patschen, klatschen, singen oder dich bewegen.</p>${pg.ex.map((e, i) => `<div class="th-exc${ST.exOk.has(ST.page + '-' + i) ? ' ok' : ''}" data-ex="${i}" data-k="${ST.page}-${i}"><span class="th-exn">${i + 1}</span><div class="th-exb">${e.k === 'echo' ? echoHTML(e) : ''}</div></div>`).join('')}</div>`;
}
function exBind(v, pg) {
  if (!pg.ex) return;
  v.querySelectorAll('.th-exc').forEach(card => { const e = pg.ex[+card.dataset.ex], b = card.querySelector('.th-exb');
    if (e.k === 'do') exDo(b, e); else if (e.k === 'drill') exDrill(b, e); else if (e.k === 'tap') exTap(b, e); else if (e.k === 'key') exKey(b, e); else if (e.k === 'kit') exKit(b, e); else if (e.k === 'echo') echoBind(e); else if (e.k === 'draw') exDraw(b, e); else if (e.k === 'clef') exClef(b, e); });
}
const exDone = (b, ok) => { const c = b.closest('.th-exc'); if (c && ok) { c.classList.add('ok'); if (c.dataset.k) { ST.exOk.add(c.dataset.k); exCount(); } } };
function exCount() { const el = $('#thExCnt'); if (el) el.innerHTML = exCntHTML(); }
const exCntHTML = () => { const n = ST.exOk.size; return n >= EX_MIN ? `✓ ${n} Übung${n > 1 ? 'en' : ''} gemacht` : `✋ Übungen gemacht: ${n} von mindestens ${EX_MIN}`; };
function exDo(b, e) {
  b.innerHTML = `<p data-read>${e.t}</p><div class="row">${e.timer ? '<button type="button" class="btn small ghost" data-tm>⏱ Stoppuhr</button><b class="th-tm" hidden>0,0 s</b>' : ''}<button type="button" class="btn small ghost" data-ok>✓ Geschafft</button></div>`;
  const ok = b.querySelector('[data-ok]'); ok.onclick = () => { const on = !b.closest('.th-exc').classList.contains('ok'); b.closest('.th-exc').classList.toggle('ok', on); if (on) exDone(b, true); ok.textContent = on ? '✓ Super!' : '✓ Geschafft'; };
  const tm = b.querySelector('[data-tm]'); if (tm) { const out = b.querySelector('.th-tm'); let t0 = 0, iv = 0;
    tm.onclick = () => { if (iv) { clearInterval(iv); iv = 0; tm.textContent = '⏱ Nochmal'; exDone(b, true); return; } t0 = performance.now(); out.hidden = false; tm.textContent = '■ Stopp';
      iv = setInterval(() => { if (!document.body.contains(out)) { clearInterval(iv); return; } out.textContent = ((performance.now() - t0) / 1000).toFixed(1).replace('.', ',') + ' s'; }, 100); }; }
}
function exDrill(b, e) {
  let r = 0, right = 0, cur = null;
  const next = auto => {
    cur = e.gen(); let opts = cur.o.map((t, i) => ({ t, ok: i === cur.a })); if (cur.mix) opts = shuffle(opts); cur.opts = opts;
    b.innerHTML = `<p data-read><b>${e.t}</b>${e.n > 1 ? ` <small class="th-exr">Runde ${r + 1} von ${e.n}</small>` : ''}</p>${cur.q && e.n > 1 && cur.q !== e.t ? `<p class="th-exq">${cur.q}</p>` : ''}${cur.fig ? `<div class="th-exfig">${cur.fig}</div>` : ''}
      ${cur.snd ? '<button type="button" class="btn small primary" data-s>▶ Anhören</button>' : ''}<div class="th-exo">${opts.map((o, i) => `<button type="button" class="th-opt" data-o="${i}">${o.t}</button>`).join('')}</div><p class="th-exm" aria-live="polite"></p>`;
    if (window.FOTO) FOTO.fill(b);
    const sb = b.querySelector('[data-s]'); if (sb) sb.onclick = () => play(cur.snd);
    b.querySelectorAll('[data-o]').forEach(btn => btn.onclick = () => {
      if (b.dataset.ans) return; b.dataset.ans = '1'; const o = opts[+btn.dataset.o]; if (o.ok) right++; r++;
      btn.classList.add(o.ok ? 'th-right' : 'th-wrong'); if (!o.ok) b.querySelectorAll('[data-o]').forEach((x, i) => { if (opts[i].ok) x.classList.add('th-right'); });
      if (cur.after) play(cur.after);
      const m = b.querySelector('.th-exm'), fin = r >= e.n;
      m.innerHTML = `${o.ok ? '✓ Richtig!' : '✗ Nicht ganz.'} ${cur.w ? esc(cur.w.replace(/<[^>]+>/g, '')) : ''} ${fin ? (e.n > 1 ? `<b>${right} von ${e.n} richtig${right === e.n ? ' 🎉' : ''}</b>` : '') : ''}
        <button type="button" class="btn small ghost" data-n>${fin ? '↻ Nochmal' : 'Nächste ▶'}</button>`;
      if (fin && right >= Math.ceil(e.n * 0.6)) exDone(b, true);
      m.querySelector('[data-n]').onclick = () => { if (fin) { r = 0; right = 0; } delete b.dataset.ans; next(true); };
    });
    if (auto && cur.snd && !cur.noAuto) play(cur.snd);
  };
  next(false);
}
/* Im Takt tippen: Einzählen (4 Klicks), dann tippen. Auswertung über die Audio-Uhr, ±0,15 s gilt als getroffen. */
function exTap(b, e) {
  const beat = 60 / e.bpm, total = Math.ceil(Math.max(...e.pat) + 1);
  b.innerHTML = `<p data-read>${e.t}</p>${e.fig ? `<div class="th-exfig">${e.fig}</div>` : ''}<div class="row"><button type="button" class="btn small ghost" data-demo>▶ Vormachen</button><button type="button" class="btn small primary" data-go>Los: einzählen und mitmachen</button></div>
    <button type="button" class="th-pad" data-pad disabled>Hier tippen</button><small class="th-exsub">Tipp: Klatsch oder patsch dabei mit – oder stampf mit dem Fuß.</small><p class="th-exm" aria-live="polite"></p>`;
  const pad = b.querySelector('[data-pad]'), msg = b.querySelector('.th-exm');
  const flash = () => { pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); };
  b.querySelector('[data-demo]').onclick = () => play({ l: '', f: (t, at) => { for (let i = 0; i < total; i++) if (!e.noClick) P(i % 4 ? 'click' : 'clickA', t + i * beat, 0.5); if (e.bg) e.bg.f(t, beat); e.pat.forEach(x => { P(e.snd, t + x * beat); at(x * beat, flash); }); return total * beat + 0.5; } });
  b.querySelector('[data-go]').onclick = () => {
    const taps = [], lat = (() => { try { const c = MT.ctx(); return (c.outputLatency || c.baseLatency || 0); } catch (er) { return 0; } })();
    let t0 = 0; msg.textContent = 'Eins – zwei – drei – vier …';
    play({ l: '', f: (t, at) => { t0 = t + 4 * beat; for (let i = 0; i < 4; i++) { P(i ? 'click' : 'clickA', t + i * beat, 1); at(i * beat, () => { msg.textContent = ['Eins', 'zwei', 'drei', 'vier – los!'][i]; }); }
      for (let i = 0; i < total; i++) if (!e.noClick) P(i % 4 ? 'click' : 'clickA', t0 + i * beat, 0.45); if (e.bg) e.bg.f(t0, beat);
      at(4 * beat - 0.2, () => { pad.disabled = false; pad.focus(); }); at(4 * beat + total * beat + 0.3, done); return 4 * beat + total * beat + 0.5; } });
    const perf0 = performance.now(), ac0 = MT.now();
    pad.onpointerdown = ev => { ev.preventDefault(); const tt = ac0 + (ev.timeStamp - perf0) / 1000 - lat; taps.push(tt); P(e.snd, MT.now() + 0.005); flash(); };
    function done() {
      pad.disabled = true; pad.onpointerdown = null; const used = new Set(); let hit = 0, off = 0;
      e.pat.forEach(x => { const want = t0 + x * beat; let bi = -1, bd = 1; taps.forEach((tp, i) => { const d = Math.abs(tp - want); if (!used.has(i) && d < bd) { bd = d; bi = i; } }); if (bi >= 0 && bd <= 0.15) { used.add(bi); hit++; off += taps[bi] - want; } });
      const extra = taps.length - used.size, n = e.pat.length, avg = hit ? off / hit : 0;
      msg.innerHTML = !taps.length ? 'Du hast nicht getippt. Versuch es noch mal!' : `<b>${hit} von ${n} Schlägen getroffen${hit === n && extra < 2 ? ' 🎉' : ''}</b>${extra > 1 ? ` · ${extra} Schläge zu viel` : ''}${hit && Math.abs(avg) > 0.05 ? ` · Du warst etwas zu ${avg < 0 ? 'früh' : 'spät'}.` : hit ? ' · Schön genau!' : ''}`;
      if (hit >= Math.ceil(n * 0.75) && extra <= 2) exDone(b, true);
    }
  };
}
/* Tasten finden: steps = [{lab, ms:[…]}] – erst wenn alle Töne eines Schritts getippt sind, kommt der nächste */
function exKey(b, e) {
  let si = 0, got = new Set();
  b.innerHTML = `<p data-read>${e.t}</p><p class="th-exq" data-p></p><div class="th-exkb">${keyboard({ from: e.from, to: e.to, labels: e.labels ? true : false, ww: e.ww || 30, wh: 100 })}</div><p class="th-exm" aria-live="polite"></p>`;
  const pr = b.querySelector('[data-p]'), msg = b.querySelector('.th-exm');
  const show = () => { pr.innerHTML = si < e.steps.length ? `Tippe: <b>${esc(e.steps[si].lab)}</b>${e.steps.length > 1 ? ` <small>(${si + 1} von ${e.steps.length})</small>` : ''}` : '<b>Alles gefunden! 🎉</b> <button type="button" class="btn small ghost" data-r>↻ Nochmal</button>';
    const r = pr.querySelector('[data-r]'); if (r) r.onclick = () => { si = 0; got = new Set(); b.querySelectorAll('[data-m]').forEach(k => k.classList.remove('th-on', 'th-bad')); msg.textContent = ''; show(); }; };
  b.querySelectorAll('[data-m]').forEach(k => k.addEventListener('pointerdown', ev => { ev.preventDefault(); const m = +k.dataset.m; try { MT.wake && MT.wake(); } catch (er) {}
    I(e.inst || 'piano', m, MT.now() + 0.02, 0.6, 0.9); if (si >= e.steps.length) return; const st = e.steps[si];
    if (st.ms.includes(m)) { k.classList.add('th-on'); got.add(m); msg.textContent = '✓ ' + kname(m); if (st.ms.every(x => got.has(x))) { si++; got = new Set(); if (si < e.steps.length) setTimeout(() => b.querySelectorAll('[data-m]').forEach(x => x.classList.remove('th-on')), 450); else exDone(b, true); show(); } }
    else { k.classList.add('th-bad'); setTimeout(() => k.classList.remove('th-bad'), 400); msg.textContent = '✗ Das war ' + (kname(m) || 'eine schwarze Taste') + '. Versuch es noch mal.'; } }));
  show();
}
/* Selbst zeichnen (Neumen): Finger/Stift auf einer Fläche mit Text darunter */
function exDraw(b, e) {
  b.innerHTML = `<p data-read>${e.t}</p><div class="row"><button type="button" class="btn small primary" data-s>▶ ${esc(e.snd.l)}</button><button type="button" class="btn small ghost" data-clr>🧽 Löschen</button><button type="button" class="btn small ghost" data-ok>✓ Fertig</button></div>
    <div class="th-drawbox"><canvas width="640" height="220" aria-label="Zeichenfläche"></canvas><div class="th-drawtxt">${esc(e.text || '')}</div></div>`;
  const cv = b.querySelector('canvas'), g = cv.getContext('2d'); let on = false;
  const col = () => getComputedStyle(b).color || '#222';
  const pos = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = ev => { ev.preventDefault(); on = true; try { cv.setPointerCapture(ev.pointerId); } catch (er) {} const [x, y] = pos(ev); g.strokeStyle = col(); g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.1, y); g.stroke(); };
  cv.onpointermove = ev => { if (!on) return; ev.preventDefault(); const [x, y] = pos(ev); g.lineTo(x, y); g.stroke(); };
  cv.onpointerup = cv.onpointercancel = () => { on = false; };
  b.querySelector('[data-s]').onclick = () => play(e.snd);
  b.querySelector('[data-clr]').onclick = () => g.clearRect(0, 0, cv.width, cv.height);
  b.querySelector('[data-ok]').onclick = () => exDone(b, true);
}
/* Notenschlüssel selbst zeichnen (Martin 9.12.): n Felder in einer Notenzeile, danach bewertet die App jede Zeichnung
   (Abstand zur Vorlage in beide Richtungen, waagrecht verschiebbar) und zeigt den besten Schlüssel. */
const CLEFT = {
  g: { o: 2, sc: 0.84, path: TREBLE, dots: [[-4, 25, 3]] },
  f: { o: 6, sc: 1, path: 'M-3,1 C-6,-9 10,-12 14,-3 C18,8 6,20 -6,26', dots: [[0, 0, 4], [21, -5, 2.4], [21, 5, 2.4]], dx: -6 },
  perc: { o: 4, sc: 1, path: 'M-5,-10 L-5,10 M5,-10 L5,10', dots: [] }
};
const CLEFN = { g: 'Violinschlüssel', f: 'Bassschlüssel', perc: 'Schlagzeugschlüssel' };
let CLEFSVG = null;
function clefPts(k) { /* Vorlage als Punktwolke in Schlüssel-Koordinaten (Einheit: Linienabstand 10) */
  const T = CLEFT[k]; if (T.pts) return T.pts;
  if (!CLEFSVG) { CLEFSVG = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); CLEFSVG.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden'); document.body.appendChild(CLEFSVG); }
  const pts = [];
  T.path.split(/(?=M)/).forEach(seg => { const pe = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pe.setAttribute('d', seg); CLEFSVG.appendChild(pe);
    const L = pe.getTotalLength(), n = Math.max(8, Math.round(L / 1.5)); for (let i = 0; i <= n; i++) { const q = pe.getPointAtLength(L * i / n); pts.push([q.x * T.sc + (T.dx || 0), q.y * T.sc]); } pe.remove(); });
  T.dots.forEach(([x, y, r]) => { for (let a = 0; a < 6.28; a += 0.9) pts.push([(x + Math.cos(a) * r * 0.6) * T.sc + (T.dx || 0), (y + Math.sin(a) * r * 0.6) * T.sc]); });
  return (T.pts = pts);
}
function exClef(b, e) {
  const n = e.n || 10, W = 100 * n, H = 210, LS = 16, top = 62, lineY = i => top + (4 - i) * LS, k = LS / 10;   /* i = 0 … 4 = 1. … 5. Linie */
  const T = CLEFT[e.clef], oy = lineY(0) - T.o * LS / 2;
  b.innerHTML = `<p data-read>${e.t}</p><div class="row"><button type="button" class="btn small ghost" data-help>👁 Vorlage einblenden</button><button type="button" class="btn small ghost" data-clr>🧽 Alles löschen</button><button type="button" class="btn small primary" data-ev>⭐ Auswerten</button></div>
    <div class="th-drawbox th-clefbox"><canvas width="${W}" height="${H}" aria-label="Notenzeile zum Zeichnen"></canvas></div><p class="th-exm" aria-live="polite"></p>`;
  const cv = b.querySelector('canvas'), g = cv.getContext('2d'), msg = b.querySelector('.th-exm');
  let strokes = [], cur = null, help = false, res = null;
  const ink = () => getComputedStyle(b).color || '#222';
  const slotOf = st => { let sx = 0; st.forEach(p => sx += p[0]); return Math.max(0, Math.min(n - 1, Math.floor(sx / st.length / 100))); };
  const tplAt = (slot, shift) => clefPts(e.clef).map(([x, y]) => [slot * 100 + 50 + shift + x * k, oy + y * k]);
  function draw() {
    g.clearRect(0, 0, W, H); const c = ink();
    g.strokeStyle = c; g.globalAlpha = 0.55; g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, lineY(i)); g.lineTo(W, lineY(i)); g.stroke(); }
    g.globalAlpha = 0.25; g.setLineDash([4, 6]); for (let s = 1; s < n; s++) { g.beginPath(); g.moveTo(s * 100, 18); g.lineTo(s * 100, H - 8); g.stroke(); } g.setLineDash([]);
    g.globalAlpha = 0.5; g.fillStyle = c; g.font = '700 15px Nunito,sans-serif'; g.textAlign = 'center'; for (let s = 0; s < n; s++) g.fillText(String(s + 1), s * 100 + 50, 18);
    if (help) { g.globalAlpha = 0.22; g.fillStyle = '#6a3fa0'; for (let s = 0; s < n; s++) tplAt(s, 0).forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }); }
    g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 4.5; g.lineCap = g.lineJoin = 'round';
    strokes.forEach(st => { g.beginPath(); st.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (st.length === 1) g.lineTo(st[0][0] + 0.1, st[0][1]); g.stroke(); });
    if (res) { res.forEach((r, s) => { if (r == null) return; const best = s === res.best; g.fillStyle = best ? '#c98a00' : '#178a4a'; g.font = '800 17px Nunito,sans-serif'; g.fillText(r + ' P.', s * 100 + 50, H - 8);
      if (best) { g.strokeStyle = '#e2b444'; g.lineWidth = 4; g.strokeRect(s * 100 + 4, 24, 92, H - 48); } }); }
  }
  const pos = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * H / r.height]; };
  cv.onpointerdown = ev => { ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (er) {} cur = [pos(ev)]; strokes.push(cur); res = null; draw(); };
  cv.onpointermove = ev => { if (!cur) return; ev.preventDefault(); const pt = pos(ev), l = cur[cur.length - 1]; if (Math.hypot(pt[0] - l[0], pt[1] - l[1]) > 1.5) { cur.push(pt); draw(); } };
  cv.onpointerup = cv.onpointercancel = () => { cur = null; };
  b.querySelector('[data-help]').onclick = ev => { help = !help; ev.currentTarget.textContent = help ? '👁 Vorlage ausblenden' : '👁 Vorlage einblenden'; draw(); };
  b.querySelector('[data-clr]').onclick = () => { strokes = []; res = null; msg.textContent = ''; draw(); };
  b.querySelector('[data-ev]').onclick = () => {
    const per = Array.from({ length: n }, () => []);
    strokes.forEach(st => { const s = slotOf(st); for (let i = 0; i < st.length; i++) { per[s].push(st[i]); if (i) { const [x0, y0] = st[i - 1], [x1, y1] = st[i], d = Math.hypot(x1 - x0, y1 - y0); for (let t = 3; t < d; t += 3) per[s].push([x0 + (x1 - x0) * t / d, y0 + (y1 - y0) * t / d]); } } });
    res = per.map((D, s) => { if (D.length < 4) return null; let best = 0;
      for (let sh = -30; sh <= 30; sh += 5) { const Tp = tplAt(s, sh), near = (A, B) => A.reduce((sum, [x, y]) => { let m = 1e9; for (const [u, v] of B) { const d = (x - u) * (x - u) + (y - v) * (y - v); if (d < m) m = d; } return sum + Math.sqrt(m); }, 0) / A.length;
        const e2 = (near(Tp, D) + near(D, Tp)) / 2 / LS, sc = Math.round(100 * Math.exp(-2.5 * e2)); if (sc > best) best = sc; }
      return best; });
    const done = res.map((r, i) => [r, i]).filter(x => x[0] != null);
    if (!done.length) { res = null; msg.textContent = 'Zeichne zuerst einen ' + CLEFN[e.clef] + ' in eines der Felder.'; draw(); return; }
    done.sort((a, b2) => b2[0] - a[0]); res.best = done[0][1];
    const top3 = done[0][0];
    msg.innerHTML = `<b>🏆 Dein bester ${CLEFN[e.clef]}: Nr. ${done[0][1] + 1} mit ${top3} Punkten.</b> ${done.length < n ? `Du hast ${done.length} von ${n} gezeichnet. ` : ''}${top3 >= 70 ? 'Super – fast wie gedruckt!' : top3 >= 45 ? 'Schon gut! Achte darauf, ' + (e.clef === 'g' ? 'dass sich die Schnecke um die 2. Linie kringelt.' : e.clef === 'f' ? 'dass der Punkt und die zwei Punkte die 4. Linie umrahmen.' : 'dass die Striche von der 2. bis zur 4. Linie reichen.') : 'Blende die Vorlage ein und fahr sie ein paarmal nach.'}`;
    if (top3 >= 45) exDone(b, true); draw();
  };
  draw();
}
/* Schlagzeug antippen in vorgegebener Reihenfolge */
function exKit(b, e) {
  b.innerHTML = `<p data-read>${e.t}</p><p class="th-exq" data-p></p><div class="th-kitbox th-exkit"></div><p class="th-exm" aria-live="polite"></p>`;
  const box = b.querySelector('.th-exkit'), pr = b.querySelector('[data-p]'), msg = b.querySelector('.th-exm'); let si = 0, kit = null;
  const show = () => { pr.innerHTML = si < e.seq.length ? `Tippe: <b>${DRN[e.seq[si]]}</b> <small>(${si + 1} von ${e.seq.length})</small>` : '<b>Super! 🎉</b> <button type="button" class="btn small ghost" data-r>↻ Nochmal</button>'; if (kit && si < e.seq.length) try { kit.target([e.seq[si]]); } catch (er) {} const r = pr.querySelector('[data-r]'); if (r) r.onclick = () => { si = 0; msg.textContent = ''; show(); }; };
  if (!(window.DRUM && window.DRUM.kit)) { b.innerHTML = `<p data-read>${e.t}</p><p>Spiel die Reihenfolge am echten Schlagzeug: ${e.seq.map(k => DRN[k]).join(' – ')}.</p>`; return; }
  try { kit = window.DRUM.kit(box, 'thExKit' + Math.random().toString(36).slice(2, 7), k => { window.DRUM.hit(k, 0, 1); kit && kit.flash(k); if (si >= e.seq.length) return;
    if (k === e.seq[si]) { si++; msg.textContent = '✓ ' + DRN[k]; if (si >= e.seq.length) { exDone(b, true); try { kit.target([]); } catch (er) {} } show(); } else msg.textContent = '✗ Das war ' + (DRN[k] || 'ein anderes Teil') + '.'; }); } catch (er) { box.remove(); }
  show();
}

/* Musik-Symbole, die nicht jede Schrift hat (Segno, Coda, Fermate), als kleine Bilder */
const SYMS = { '𝄋': '<svg class="th-sym" viewBox="0 0 30 30" aria-label="Segno"><text x="15" y="25" text-anchor="middle" style="font:italic 700 27px Georgia,serif;fill:currentColor">S</text><path d="M6 27 L24 3" stroke="currentColor" stroke-width="2.2"/><circle cx="7" cy="12" r="2.4" fill="currentColor"/><circle cx="23" cy="18" r="2.4" fill="currentColor"/></svg>',
  '𝄌': '<svg class="th-sym" viewBox="0 0 30 30" aria-label="Coda"><ellipse cx="15" cy="15" rx="7" ry="9" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M15 1V29M2 15H28" stroke="currentColor" stroke-width="2"/></svg>',
  '𝄐': '<svg class="th-sym" viewBox="0 0 30 22" aria-label="Fermate"><path d="M3 19 A12 12 0 0 1 27 19" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="15" cy="16" r="2.6" fill="currentColor"/></svg>' };
const symFix = h => typeof h === 'string' ? h.replace(/𝄋|𝄌|𝄐/gu, m => SYMS[m]) : h;
function fixSym(L) { (L.pages || []).forEach(pg => { pg.x = symFix(pg.x); pg.fig = symFix(pg.fig); }); (L.quiz || []).forEach(q => { q.q = symFix(q.q); if (q.o) q.o = q.o.map(symFix); }); }
function open(id) {
  speakStop(); try { MT.hush(); } catch (e) {}
  const L = id[0] === 'w' ? buildReview(id) : LESSONS[id] && LESSONS[id]();
  if (!L) { MT.toast('Diese Lektion kommt bald.'); return; }
  attachEx(id, L); fixSym(L);
  if (ST.id !== id) ST.exOk = new Set(); ST.id = id; ST.L = L; ST.page = 0; ST.mode = 'page'; data().last = id; MT.save(); render();
}
function startQuiz() {
  speakStop(); try { MT.hush(); } catch (e) {}
  const L = ST.L; ST.qs = (L.review ? L.quiz : pick5(L.quiz)).map(q => prepQ(q)); ST.qi = 0; ST.right = 0; ST.ans = false; ST.mode = 'quiz'; render();
}
/* 5 Verständnisfragen: eine Zuordnen-Aufgabe (falls vorhanden) + 4 Auswahlfragen */
const qAns = q => q.ok != null ? q.ok : q.o[q.a];
/* Zuordnen-Aufgabe aus drei kurzen Textfragen der Lektion bauen (wenn die Lektion keine eigene hat) */
function autoMatch(all) { const c = shuffle(all.filter(q => !q.m && !q.fig && !q.snd && q.o && typeof qAns(q) === 'string' && qAns(q).length <= 42 && !/[<]/.test(qAns(q) + q.q))), use = [], seen = new Set();
  c.forEach(q => { const a = qAns(q); if (use.length < 3 && !seen.has(a)) { seen.add(a); use.push(q); } });
  return use.length < 3 ? null : { q: 'Ordne richtig zu: Welche Antwort passt zu welcher Frage?', m: use.map(q => [q.q, qAns(q)]), from: use }; }
function pick5(all) { let m = shuffle(all.filter(q => q.m)), c = shuffle(all.filter(q => !q.m)); if (!m.length && all.length >= 7) { const am = autoMatch(all); if (am) { m = [am]; c = c.filter(q => !am.from.includes(q)); } } return shuffle(m.slice(0, 1).concat(c.slice(0, QN - Math.min(1, m.length)))).slice(0, QN); }
function prepQ(q) { if (q.m) return { ...q, rights: shuffle(q.m.map(x => x[1])) }; const o = q.o.map((t, i) => ({ t, ok: q.ok != null ? t === q.ok : i === q.a })); return { ...q, opts: shuffle(o) }; }
function finishQuiz() {
  const n = ST.qs.length, s = Math.round(ST.right / n * 100), D = data(), r = D.d[ST.id] || { s: 0, n: 0 }, first = !isDone(ST.id), exN = ST.exOk.size, exOk = ST.L.review || exN >= EX_MIN, ok = s >= PASS * 100 && exOk;
  r.n = (r.n || 0) + 1; r.s = Math.max(r.s || 0, s); r.t = Date.now(); r.ex = Math.max(r.ex || 0, exN); r.ok = !!(r.ok || ok); D.d[ST.id] = r; MT.save();
  const no = lessonNo(ST.id), title = (no ? 'Lektion ' + no + ': ' : '') + ST.L.t;
  try { if (MT.fortLog) MT.fortLog(MODE, title, ok); } catch (e) {}
  if (ok && first) { try { MT.gain(ST.L.review ? 2 : 1, ST.L.review ? 'Wiederholung geschafft – +2 Punkte!' : 'Lektion geschafft – +1 Punkt!'); } catch (e) {} }
  ST.mode = 'result'; ST.res = { s, ok, n, qOk: s >= PASS * 100, exOk, exN }; render();
}

function render() {
  const v = $('#v-' + MODE); if (!v) return; css(); echoClear(); const ov = $('#v-' + (MODE === 'mg' ? 'theo' : 'mg')); if (ov) ov.innerHTML = '';
  if (ST.mode === 'list' || !ST.L) return renderList(v);
  if (ST.mode === 'page') return renderPage(v);
  if (ST.mode === 'quiz') return renderQuiz(v);
  if (ST.mode === 'result') return renderResult(v);
}
function areaLine() { return V({ drum: 'mit Beispielen vom Schlagzeug', klav: 'mit Beispielen vom Klavier', sing: 'mit Beispielen zur Stimme – dazu Atmung, Haltung und Einsingen', blas: 'mit Beispielen von Blasinstrumenten', band: 'mit Beispielen aus der Band: Keyboard, Gitarre, Schlagzeug, Bass', allg: 'mit Klavier, Stimme, Orchesterinstrumenten und Orff-Instrumenten', def: '' }); }
function renderList(v) {
  const T = TITLES(), nx = nextId(), D = data(), gf = GF(), show = b => gfOk(b, gf), fl = gfIds().filter(id => id[0] === 'l'), tot = fl.length, done = fl.filter(isDone).length, cont = D.last && !isDone(D.last) && built(D.last) && gfIds().includes(D.last), gfL = gf === 'all' ? '' : ' (' + (gf === 'x' ? 'Extra' : gf + '. Klasse') + ')';
  v.innerHTML = `<button class="btn small ghost back" id="thBack">← Menü</button>
  ${MODE === 'mg' ? `<h1>Musikgeschichte – Musik, Mensch, Zeit</h1>
  <p class="lead">Eine Zeitreise in ${TOT()} Lektionen: vom Mittelalter über Renaissance, Barock, Klassik und Romantik bis ins 20. Jahrhundert. Mit Lebensgeschichten der Komponisten, ihren berühmtesten Werken, Bildern, Hörbeispielen und Vorlesen 🔊. Sortiert wie im Lehrplan für die 5. bis 9. Klasse. Wer mindestens 2 Übungen macht und 4 von 5 Fragen richtig hat, schaltet das nächste Thema frei.</p>` : `<h1>Theorie – Musik verstehen</h1>
  <p class="lead">${TOT()} kurze Lektionen ${esc(areaLine())}. Sortiert wie im Lehrplan für die 5., 6. und 7. Klasse. Mit Bildern, Hörbeispielen und Vorlesen 🔊. Jede Lektion hat Übungen und 5 Fragen: Wer mindestens 2 Übungen macht und 4 von 5 Fragen richtig hat, schaltet das nächste Thema frei. Am Ende jedes Blocks gibt es eine Wiederholung.</p>`}
  <h2 class="th-tocH" id="thToc">Inhaltsverzeichnis</h2>
  <div class="th-gf" role="group" aria-label="Welche Lektionen anzeigen?"><span>Anzeigen:</span>${(MODE === 'mg' ? [['all', 'Alle der Reihe nach'], ['5', '5. Klasse'], ['6', '6. Klasse'], ['7', '7. Klasse'], ['8', '8. Klasse'], ['9', '9. Klasse']] : [['all', 'Alle der Reihe nach'], ['5', '5. Klasse'], ['6', '6. Klasse'], ['7', '7. Klasse'], ['x', 'Extra']]).map(([k, l]) => `<button type="button" data-gf="${k}" aria-pressed="${gf === k}">${l}</button>`).join('')}</div>
  <div class="panel th-start"><div><b>${done ? `${done} von ${tot} Lektionen geschafft${gfL}` : gf === 'all' ? 'Los geht’s – ganz ohne Vorkenntnisse!' : 'Los geht’s mit der Auswahl' + gfL + '!'}</b><div class="th-prog"><i style="width:${tot ? done / tot * 100 : 0}%"></i></div></div>
    <button class="btn primary" id="thGo">${cont ? 'Weiterlernen: ' : done ? 'Weiter mit: ' : 'Starten: '}${esc(T[cont ? D.last : nx])}</button></div>
  <div class="th-jump">${BLOCKS.map((b, bi) => { if (!show(b)) return ''; const ls = bIds(b).filter(id => id[0] === 'l'), dn = ls.filter(isDone).length; return `${!bi || BLOCKS[bi - 1].g !== b.g ? `<h3 class="th-grade">${esc(gName(b.g))}</h3>` : ''}<button type="button" data-jump="${bi}"><b>${bi + 1}</b><span>${esc(bName(b))}</span><small>${b.ids.some(built) ? dn + ' von ' + ls.length : 'kommt bald'}</small></button>`; }).join('')}</div>
  ${BLOCKS.map((b, bi) => !show(b) ? '' : `${!bi || BLOCKS[bi - 1].g !== b.g ? `<h2 class="th-gradeH">${esc(gName(b.g))}</h2>` : ''}<div class="panel th-block" id="thBlk${bi}"><h2>Block ${bi + 1}: ${esc(bName(b))}</h2><div class="th-list">${bIds(b).map(id => {
    const r = D.d[id], ok = isDone(id), bl = built(id), no = lessonNo(id);
    const lk = bl && locked(id);
    return `<button type="button" class="th-item${id[0] === 'w' ? ' th-w' : ''}${ok ? ' th-ok' : ''}${bl ? '' : ' th-soon'}${lk ? ' th-lock' : ''}" data-id="${id}"${bl && !lk ? '' : ' aria-disabled="true"'}><span class="th-no">${ok ? '✓' : lk ? '🔒' : no || '↻'}</span><span class="th-t">${esc(T[id])}</span><small>${!bl ? 'kommt bald' : lk ? 'erst das Thema davor schaffen' : r ? `beste Runde ${r.s} %` : id[0] === 'w' ? '10 Fragen' : ''}</small></button>`; }).join('')}</div></div>`).join('')}
  <div class="panel th-voice"><h2>🔊 Vorlesestimme</h2><div class="row"><select id="thVoice" aria-label="Vorlesestimme"></select><button type="button" class="btn small ghost" id="thVTest">▶ Probehören</button></div>
    <p class="lead" style="font-size:14px;margin:8px 0 0">Die App nimmt automatisch die schönste deutsche Stimme deines Geräts. <b>Tipp fürs iPad/iPhone:</b> Viel natürlichere Stimmen gibt es kostenlos unter <i>Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch</i>. Lade dort z. B. „Anna“ in der Variante <b>Premium</b> oder <b>Erweitert</b> – oder als Männerstimme „Markus“, „Yannick“ oder „Martin“ und öffne danach die App neu. Die Siri-Stimmen geben Apple-Geräte leider nicht für Webseiten frei.</p></div>
  <p class="lead" style="font-size:14px;margin-top:14px">${MODE === 'mg' ? 'Die Inhalte orientieren sich am LehrplanPLUS Musik der bayerischen Realschule (Lernbereich „Musik – Mensch – Zeit“). Die Hörbeispiele in der App sind selbst erzeugt und zeigen die Themen vereinfacht. Die YouTube-Knöpfe öffnen eine Suche nach Aufnahmen bekannter Orchester und Ensembles in einem neuen Fenster.' : 'Die Inhalte orientieren sich am LehrplanPLUS Musik der bayerischen Realschule (Lernbereich „Musik und ihre Grundlagen“). Alle Klänge werden in der App erzeugt, das Vorlesen übernimmt dein Gerät.'}</p>`;
  $('#thBack').onclick = () => MT.show('home');
  $('#thGo').onclick = () => open(cont ? D.last : nx);
  v.querySelectorAll('[data-gf]').forEach(b => b.onclick = () => { ST.gf = b.dataset.gf; const DD = data(); DD.gf = b.dataset.gf; try { MT.save(); } catch (e) {} renderList(v); const t = $('#thToc'); if (t) t.scrollIntoView({ block: 'start' }); });
  v.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => { const el = $('#thBlk' + b.dataset.jump); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  voiceUI();
  v.querySelectorAll('.th-item').forEach(b => b.onclick = () => { if (!built(b.dataset.id)) { MT.toast('Diese Lektion kommt bald – sie ist schon geplant.'); return; } if (locked(b.dataset.id)) { MT.toast('🔒 Schaff erst das Thema davor: mindestens 2 Übungen und 4 von 5 Fragen richtig.'); return; } open(b.dataset.id); });
}
function head(v, sub) {
  const no = lessonNo(ST.id), L = ST.L;
  return `<div class="row" style="justify-content:space-between"><button class="btn small ghost back" id="thList">← Inhaltsverzeichnis</button><span class="th-crumb">${no ? 'Lektion ' + no : 'Wiederholung'}${sub ? ' · ' + sub : ''}</span></div><h1 class="th-h1">${esc(L.t)}</h1>
  <details class="th-toc"><summary>☰ Inhalt dieser Lektion</summary><ol>${L.pages.map((pp, i) => `<li><button type="button" data-toc="${i}"${ST.mode === 'page' && ST.page === i ? ' aria-current="true"' : ''}>${pp.h}</button></li>`).join('')}<li><button type="button" data-toc="-1"${ST.mode !== 'page' ? ' aria-current="true"' : ''}>${L.review ? '10 Fragen' : 'Fragen zur Lektion'}</button></li></ol></details>`;
}
function tocBind(v) { v.querySelectorAll('[data-toc]').forEach(b => b.onclick = () => { speakStop(); const i = +b.dataset.toc; if (i < 0) startQuiz(); else { ST.mode = 'page'; ST.page = i; render(); } }); }
/* YouTube (Martin 9.12.: Zwei-Klick-Lösung). yt = [[Beschriftung, Suchbegriff, VideoID?], …]
   Mit VideoID: erst nach Tippen auf „Video laden“ wird youtube-nocookie.com eingebettet; vorher geht nichts an YouTube. Ohne ID: Suchlink. */
function ytHTML(list) {
  const vid = list.filter(y => y[2]), lnk = list.filter(y => !y[2]);
  return `<div class="th-snd th-yt"><b>📺 Video${list.length > 1 ? 's' : ''} auf YouTube</b>${vid.map(([l, , id]) => `<div class="th-ytv" data-yt="${esc(id)}"><button type="button" class="btn small ghost">▶ Video laden: ${esc(l)}</button></div>`).join('')}
    ${lnk.length ? `<div class="row">${lnk.map(([l, q]) => `<a class="btn small ghost" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}">🔎 ${esc(l)}</a>`).join('')}</div>` : ''}
    <small class="th-ytn">${vid.length ? 'Erst wenn du auf „Video laden“ tippst, verbindet sich die App mit YouTube (erweiterter Datenschutzmodus); dabei erhält YouTube z. B. deine IP-Adresse. ' : ''}${lnk.length ? 'Die Such-Knöpfe öffnen YouTube in einem neuen Fenster.' : ''}</small></div>`;
}
function ytBind(v) {
  v.querySelectorAll('.th-ytv[data-yt]').forEach(box => { const b = box.querySelector('button'); if (b) b.onclick = () => { try { MT.hush(); } catch (e) {} speakStop();
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(box.dataset.yt)}?rel=0&autoplay=1" title="YouTube-Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe>`; }; });
}
function renderPage(v) {
  const L = ST.L, pg = L.pages[ST.page], last = ST.page === L.pages.length - 1;
  v.innerHTML = head(v, `Seite ${ST.page + 1} von ${L.pages.length}`) + `
  <div class="th-dots">${L.pages.map((pp, i) => `<button type="button" data-pg="${i}" class="${i === ST.page ? 'on' : i < ST.page ? 'done' : ''}" aria-label="Seite ${i + 1}: ${esc(pp.h.replace(/<[^>]+>/g, ''))}"></button>`).join('')}<button type="button" data-pg="-1" class="q" aria-label="Zu den Fragen">?</button></div>
  <div class="panel th-page"><div class="row" style="justify-content:space-between;align-items:flex-start"><h2 data-read>${pg.h}</h2><button type="button" class="btn small ghost th-read" id="thRead">🔊 Vorlesen</button></div>
    <div class="th-body"><div class="th-txt">${pg.x}</div>${pg.fig ? `<div class="th-fig">${pg.fig}</div>` : ''}</div>
    ${pg.snd && pg.snd.length ? `<div class="th-snd"><b>🎧 Hörbeispiele</b><div class="row">${pg.snd.map((s, i) => `<button type="button" class="btn small ghost" data-snd="${i}">▶ ${esc(s.l)}</button>`).join('')}</div></div>` : ''}
    ${pg.yt && pg.yt.length ? ytHTML(pg.yt) : ''}
    ${exHTML(pg)}
  </div>${L.review ? '' : `<p class="th-excnt" id="thExCnt">${exCntHTML()}</p>`}
  <div class="row th-nav"><button class="btn ghost" id="thPrev"${ST.page ? '' : ' disabled'}>← Zurück</button><button class="btn primary" id="thNext">${last ? (L.review ? 'Zu den 10 Fragen ▶' : 'Zu den Fragen ▶') : 'Weiter ▶'}</button></div>`;
  $('#thList').onclick = () => { speakStop(); ST.mode = 'list'; render(); };
  $('#thRead').onclick = e => speak(partsOf(v.querySelector('.th-page')), e.currentTarget);
  $('#thPrev').onclick = () => { speakStop(); ST.page--; render(); };
  $('#thNext').onclick = () => { speakStop(); if (last) startQuiz(); else { ST.page++; render(); } };
  v.querySelectorAll('[data-snd]').forEach(b => b.onclick = () => play(pg.snd[+b.dataset.snd]));
  exBind(v, pg);
  v.querySelectorAll('.th-dots [data-pg]').forEach(d => d.onclick = () => { speakStop(); const i = +d.dataset.pg; if (i < 0) startQuiz(); else { ST.page = i; render(); } });
  tocBind(v);
  if (pg.kit) { const k = $('#thKit'); if (k && window.DRUM && window.DRUM.kit) { try { ST.kit = window.DRUM.kit(k, 'thKitSvg', key => { window.DRUM.hit(key, 0, 1); ST.kit && ST.kit.flash(key); }); if (typeof pg.kit === 'string') ST.kit.target([pg.kit]); } catch (e) { k.textContent = ''; } } else if (k) k.remove(); }
  if (window.FOTO) FOTO.fill(v);
  ytBind(v);
  window.scrollTo(0, 0);
}
function voiceUI() {
  const sel = $('#thVoice'); if (!sel) return; const vs = deVoices();
  if (!vs.length) { sel.innerHTML = '<option>Standard-Stimme des Geräts</option>'; sel.disabled = true; setTimeout(() => { if (deVoices().length && $('#thVoice')) voiceUI(); }, 700); }
  else { const cur = deVoice(), os = voiceOpts(), opt = o => `<option value="${esc(o.id)}"${cur && o.id === cur.id ? ' selected' : ''}>${esc(o.label)}</option>`, more = os.filter(o => o.more);
    sel.disabled = false; sel.innerHTML = os.filter(o => !o.more).map(opt).join('') + (more.length ? `<optgroup label="Weitere Gerätestimmen (klingen künstlicher)">${more.map(opt).join('')}</optgroup>` : ''); }
  sel.onchange = () => { try { localStorage.setItem(VKEY, sel.value); } catch (e) {} };
  $('#thVTest').onclick = e => speak([{ t: 'Hallo! So klinge ich, wenn ich dir die Lektionen vorlese.' }], e.currentTarget);
}
/* ---------- Nachsingen mit Aufnahme (Martin 9.12.): vorspielen → Schüler singt nach → eigene Aufnahme anhören.
   Die Aufnahme bleibt nur im Arbeitsspeicher und verschwindet beim Verlassen der Seite. */
const EC = { url: '', mr: null, st: null, t: 0, raf: 0, run: 0 };
function echoHTML(e) {
  return `<div class="th-echo" id="thEcho"><b>${esc(e.h || '🎤 Jetzt du: nachsingen!')}</b><p>${esc(e.t || 'Erst hörst du die Melodie, dann singst du sie nach. Danach kannst du dich mit dem Original vergleichen.')}</p>
    <div class="row"><button type="button" class="btn primary" id="thEchoGo">▶ Anhören, dann 🎤 nachsingen</button><button type="button" class="btn small ghost" id="thEchoStop" hidden>■ Fertig</button>
    <button type="button" class="btn small ghost" id="thEchoMine" hidden>▶ Meine Aufnahme</button><button type="button" class="btn small ghost" id="thEchoBoth" hidden>▶ Original, dann ich</button></div>
    <div class="th-meter" id="thEchoMeter" hidden><i></i></div><p class="th-echoMsg" id="thEchoMsg" aria-live="polite"></p><small class="th-echoNote">Die Aufnahme bleibt nur auf diesem Gerät und wird nicht gespeichert.</small></div>`;
}
const echoMsg = (h, rec) => { const m = $('#thEchoMsg'); if (m) { m.innerHTML = h; m.classList.toggle('rec', !!rec); } };
function echoStop(keep) { EC.run++; clearTimeout(EC.t); cancelAnimationFrame(EC.raf); try { if (EC.mr && EC.mr.state !== 'inactive') { EC.keep = !!keep; EC.mr.stop(); } } catch (e) {} if (EC.st) { EC.st.getTracks().forEach(t => t.stop()); EC.st = null; } const s = $('#thEchoStop'), m = $('#thEchoMeter'); if (s) s.hidden = true; if (m) m.hidden = true; }
function echoClear() { echoStop(false); if (EC.url) { try { URL.revokeObjectURL(EC.url); } catch (e) {} EC.url = ''; } if (EC.au) { try { EC.au.pause(); } catch (e) {} EC.au = null; } }
function echoBind(e) {
  const go = $('#thEchoGo'); if (!go) return;
  if (EC.url) { $('#thEchoMine').hidden = $('#thEchoBoth').hidden = false; }
  go.onclick = async () => {
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)) { echoMsg('Aufnehmen geht in diesem Browser leider nicht. Sing trotzdem laut nach!'); play(e.s); return; }
    echoClear(); const run = EC.run;
    echoMsg('Mikrofon wird vorbereitet …');
    try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach(t => t.stop()); } catch (err) { echoMsg('Ohne Erlaubnis für das Mikrofon geht das Nachsingen nicht. Du kannst sie in den Einstellungen deines Geräts geben.'); return; }
    if (run !== EC.run) return;
    echoMsg('👂 Hör gut zu …'); const dur = play(e.s) || 3, run2 = EC.run;
    EC.t = setTimeout(() => { if (run2 === EC.run) echoRec(dur); }, dur * 1000 - 300);
  };
  $('#thEchoStop').onclick = () => echoStop(true);
  $('#thEchoMine').onclick = () => echoPlay();
  $('#thEchoBoth').onclick = () => { const d = play(e.s) || 3; EC.t = setTimeout(() => echoPlay(), d * 1000 + 200); };
}
async function echoRec(dur) {
  const run = EC.run; let st;
  try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true } }); } catch (e) { echoMsg('Das Mikrofon ließ sich nicht öffnen.'); return; }
  if (run !== EC.run) { st.getTracks().forEach(t => t.stop()); return; }
  EC.st = st; const types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', ''], type = types.find(t => !t || (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)));
  const mr = new MediaRecorder(st, type ? { mimeType: type } : undefined), ch = []; EC.mr = mr; EC.keep = true;
  mr.ondataavailable = ev => { if (ev.data && ev.data.size) ch.push(ev.data); };
  mr.onstop = () => { if (!EC.keep || !ch.length) return; EC.url = URL.createObjectURL(new Blob(ch, { type: mr.mimeType || type || 'audio/mp4' }));
    const a = $('#thEchoMine'), b = $('#thEchoBoth'); if (a) { a.hidden = false; exDone(a, true); } if (b) b.hidden = false; echoMsg('✓ Aufgenommen! Hör dich an und vergleiche mit dem Original.'); };
  mr.start(); echoMsg('🔴 Jetzt du! Sing nach …', true); $('#thEchoStop').hidden = false;
  try { const c = MT.ctx(), src = c.createMediaStreamSource(st), an = c.createAnalyser(); an.fftSize = 512; src.connect(an); const buf = new Uint8Array(an.fftSize), bar = $('#thEchoMeter i'); $('#thEchoMeter').hidden = false;
    const tick = () => { an.getByteTimeDomainData(buf); let m = 0; for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128)); if (bar) bar.style.width = Math.min(100, m / 90 * 100) + '%'; EC.raf = requestAnimationFrame(tick); }; tick(); } catch (e) {}
  EC.t = setTimeout(() => { if (run === EC.run) echoStop(true); }, (dur + 1.5) * 1000);
}
function echoPlay() { if (!EC.url) return; try { MT.hush(); } catch (e) {} if (EC.au) { try { EC.au.pause(); } catch (e) {} } const a = new Audio(EC.url); EC.au = a; a.play().catch(() => MT.toast('Abspielen hat nicht geklappt.')); }
window.addEventListener('mt-hush', () => { if (EC.mr && EC.mr.state === 'recording') echoStop(true); });
function play(s) {
  if (!s) return; speakStop(); try { MT.wake && MT.wake(); } catch (e) {}
  MT.pbStart(() => { try { s.end && s.end(); } catch (e) {} });
  const t0 = MT.now() + 0.12, at = (sec, fn) => MT.pbTimer(() => { try { fn(); } catch (e) {} }, Math.max(0, (t0 - MT.now() + sec) * 1000));
  let dur = 1; try { dur = s.f(t0, at) || 1; } catch (e) { console.error(e); }
  MT.pbTimer(() => MT.pbDone(), dur * 1000 + 250);
  return dur;
}
function renderQuiz(v) {
  const q = ST.qs[ST.qi], n = ST.qs.length;
  v.innerHTML = head(v, `Frage ${ST.qi + 1} von ${n}`) + `
  <div class="th-qbar"><i style="width:${ST.qi / n * 100}%"></i></div>
  <div class="panel th-q"><div class="row" style="justify-content:space-between;align-items:flex-start"><h2 data-read>${q.q}</h2><button type="button" class="btn small ghost" id="thRead">🔊</button></div>
    ${q.fig ? `<div class="th-fig">${q.fig}</div>` : ''}${q.snd ? `<div class="row" style="margin:6px 0 10px"><button type="button" class="btn primary" id="thQs">▶ ${esc(q.snd.l || 'Anhören')}</button></div>` : ''}
    ${q.m ? `<p class="th-exsub">Ordne zu: Wähle zu jedem Begriff links das Passende aus.</p><div class="th-match">${q.m.map((x, i) => `<label><span data-read>${x[0]}</span><select data-mi="${i}"><option value="">– wählen –</option>${q.rights.map(r => `<option>${esc(r)}</option>`).join('')}</select></label>`).join('')}</div><div class="row"><button type="button" class="btn primary" id="thMok">Prüfen</button></div>` :
    `<div class="th-opts${q.opts.some(o => /<svg/.test(o.t)) ? ' th-optsvg' : ''}">${q.opts.map((o, i) => `<button type="button" class="th-opt" data-o="${i}" data-read>${o.t}</button>`).join('')}</div>`}
    <p class="msg th-fb" id="thFb" aria-live="polite"></p>
    <div class="row"><button class="btn primary" id="thQn" hidden>${ST.qi + 1 >= n ? 'Ergebnis ansehen' : 'Nächste Frage ▶'}</button></div></div>
  <p class="lead" style="font-size:14px">${ST.right} richtig</p>`;
  $('#thList').onclick = () => { speakStop(); ST.mode = 'list'; render(); };
  tocBind(v);
  $('#thRead').onclick = e => speak(partsOf(v.querySelector('.th-q')).filter(x => !/<svg/.test(x.el.innerHTML)), e.currentTarget);
  if (q.snd) $('#thQs').onclick = () => play(q.snd);
  if (q.m) { const sels = [...v.querySelectorAll('[data-mi]')]; $('#thMok').onclick = () => { if (ST.ans) return; if (sels.some(x => !x.value)) { $('#thFb').textContent = 'Wähle bitte überall etwas aus.'; return; }
    ST.ans = true; let all = true; sels.forEach(x => { const ok = x.value === q.m[+x.dataset.mi][1]; all = all && ok; x.disabled = true; x.classList.add(ok ? 'th-right' : 'th-wrong'); if (!ok) x.insertAdjacentHTML('afterend', `<small class="th-mfix">→ ${esc(q.m[+x.dataset.mi][1])}</small>`); });
    const fb = $('#thFb'); if (all) { ST.right++; fb.innerHTML = '✓ Alles richtig zugeordnet! ' + (q.w || ''); fb.className = 'msg th-fb ok'; } else { fb.innerHTML = '✗ Nicht ganz – die richtigen Antworten stehen jetzt daneben. ' + (q.w || ''); fb.className = 'msg th-fb bad'; }
    $('#thMok').hidden = true; $('#thQn').hidden = false; $('#thQn').focus(); }; }
  v.querySelectorAll('.th-opt').forEach(b => b.onclick = () => {
    if (ST.ans) return; ST.ans = true; speakStop(); const o = q.opts[+b.dataset.o], fb = $('#thFb');
    v.querySelectorAll('.th-opt').forEach((x, i) => { x.disabled = true; if (q.opts[i].ok) x.classList.add('th-right'); });
    if (o.ok) { ST.right++; fb.innerHTML = '✓ Richtig! ' + (q.w || ''); fb.className = 'msg th-fb ok'; } else { b.classList.add('th-wrong'); fb.innerHTML = '✗ Nicht ganz. ' + (q.w || ''); fb.className = 'msg th-fb bad'; }
    $('#thQn').hidden = false; $('#thQn').focus();
  });
  $('#thQn').onclick = () => { ST.ans = false; if (ST.qi + 1 >= n) finishQuiz(); else { ST.qi++; renderQuiz(v); } };
  if (window.FOTO) FOTO.fill(v);
  window.scrollTo(0, 0);
}
function renderResult(v) {
  const R = ST.res, ids = allIds(), i = ids.indexOf(ST.id), nx = ids.slice(i + 1).find(built);
  v.innerHTML = head(v, 'Ergebnis') + `<div class="panel th-res ${R.ok ? 'ok' : ''}"><div class="th-big">${R.ok ? '🎉' : '💪'}</div>
    <h2>${ST.right} von ${R.n} richtig (${R.s} %)</h2><p>${R.ok ? (ST.L.review ? 'Super, Wiederholung geschafft!' : 'Super, Lektion geschafft!') : (R.qOk && !R.exOk ? `Die Fragen hast du geschafft! Mach jetzt noch ${EX_MIN - R.exN === 1 ? 'eine Übung' : (EX_MIN - R.exN) + ' Übungen'} („✋ Jetzt bist du dran!“) auf den Seiten – dann geht es zum nächsten Thema.` : ST.L.review ? 'Fast! Ab 8 von 10 richtigen ist die Wiederholung geschafft. Probier es nochmal.' : `Fast! Du brauchst 4 von 5 richtigen Antworten${R.exOk ? '' : ` und mindestens ${EX_MIN} Übungen`}. Schau dir die Seiten noch einmal an und probier es nochmal.`)}</p>
    <div class="row" style="justify-content:center">${R.ok && nx ? `<button class="btn primary" id="thNx">Weiter: ${esc(TITLES()[nx])} ▶</button>` : ''}<button class="btn ${R.ok ? 'ghost' : 'primary'}" id="thAgain">Fragen nochmal</button><button class="btn ghost" id="thPages">Seiten ansehen</button><button class="btn ghost" id="thOv">Zum Inhaltsverzeichnis</button></div></div>`;
  $('#thList').onclick = $('#thOv').onclick = () => { ST.mode = 'list'; render(); }; tocBind(v);
  if ($('#thNx')) $('#thNx').onclick = () => open(nx);
  $('#thAgain').onclick = () => startQuiz();
  $('#thPages').onclick = () => { ST.mode = 'page'; ST.page = 0; render(); };
  homeText(); window.scrollTo(0, 0);
}

let CSS = false;
function css() {
  if (CSS) return; CSS = true; const s = document.createElement('style'); s.textContent = `
#v-theo{--th-c:#6a3fa0}
#v-theo .th-start{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}
#v-theo .th-start>div{flex:1 1 240px}
#v-theo .th-prog,#v-theo .th-qbar{height:10px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:8px}#v-theo .th-prog i,#v-theo .th-qbar i{display:block;height:100%;background:var(--th-c);border-radius:99px;transition:width .4s}
#v-theo .th-block h2{margin:0 0 10px;font-size:19px}
#v-theo .th-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
#v-theo .th-item{display:grid;grid-template-columns:38px 1fr;grid-template-rows:auto auto;column-gap:10px;text-align:left;border:2px solid var(--line);background:var(--card);color:var(--ink);border-radius:14px;padding:10px 12px;font:inherit;cursor:pointer;min-height:58px;align-items:center}
#v-theo .th-item .th-no{grid-row:1/3;width:34px;height:34px;border-radius:50%;background:var(--th-c);color:#fff;display:grid;place-items:center;font-weight:800}
#v-theo .th-item .th-t{font-weight:800;line-height:1.2}#v-theo .th-item small{color:var(--mut);font-size:13px}
#v-theo .th-item.th-w{border-style:dashed}#v-theo .th-item.th-w .th-no{background:#c77406}
#v-theo .th-item.th-ok .th-no{background:var(--ok)}
#v-theo .th-item.th-soon{opacity:.5;cursor:default}#v-theo .th-item.th-soon .th-no{background:var(--mut)}
#v-theo .th-crumb{color:var(--mut);font-weight:800}
#v-theo .th-h1{margin:8px 0 4px;font-size:26px}
#v-theo .th-dots{display:flex;gap:6px;align-items:center;margin:6px 0}#v-theo .th-dots i{width:12px;height:12px;border-radius:50%;background:var(--line)}#v-theo .th-dots i.on{background:var(--th-c);transform:scale(1.25)}#v-theo .th-dots i.done{background:color-mix(in srgb,var(--th-c) 45%,var(--line))}#v-theo .th-dots i.q{width:auto;height:auto;background:none;font-style:normal;font-weight:800;color:var(--mut)}
#v-theo .th-page h2,#v-theo .th-q h2{margin:0 0 8px;font-size:22px;line-height:1.25}
#v-theo .th-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:start}
@media(max-width:760px){#v-theo .th-body{grid-template-columns:minmax(0,1fr)}}
#v-theo .th-txt p{font-size:18px;line-height:1.55;margin:0 0 12px;border-radius:8px;transition:background .2s}
#v-theo .th-say{background:color-mix(in srgb,#f2b632 35%,transparent);box-shadow:0 0 0 4px color-mix(in srgb,#f2b632 35%,transparent)}
#v-theo .th-box{border-left:5px solid var(--th-c);background:color-mix(in srgb,var(--th-c) 9%,var(--card));padding:10px 14px;border-radius:10px;font-weight:700;line-height:1.45;margin:6px 0}
#v-theo .th-fig{display:grid;gap:8px;justify-items:center;min-width:0}
#v-theo .th-svg{width:100%;max-width:420px;height:auto;display:block;color:var(--ink)}
#v-theo .th-l{stroke:currentColor;stroke-width:1.3}#v-theo .th-st{stroke:currentColor;stroke-width:1.8;fill:none}#v-theo .th-f,#v-theo .th-hf{fill:currentColor}#v-theo .th-ho{fill:none;stroke:currentColor;stroke-width:2.2}
#v-theo .th-clef{fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round}
#v-theo .th-drawclef .th-clef{stroke-dasharray:100;animation:thDraw 2.4s ease-in-out infinite alternate}
#v-theo .th-time{font:800 22px Nunito,sans-serif;fill:currentColor}
#v-theo .th-lab{font:700 11px Nunito,sans-serif;fill:var(--mut);text-anchor:middle}#v-theo .th-lab2{font:700 13px Nunito,sans-serif;fill:currentColor}#v-theo .th-num{font:800 12px Nunito,sans-serif;fill:var(--mut)}
#v-theo .th-n{transition:color .1s}#v-theo .th-n.th-on,#v-theo .th-red{color:#e0457b}#v-theo .th-n.th-on{filter:drop-shadow(0 0 4px #e0457b)}
#v-theo .th-n.th-on .th-tabn{fill:#e0457b}
#v-theo .th-kb .th-wk{fill:#fff;stroke:#2a2d36;stroke-width:1.2}#v-theo .th-kb .th-bk{fill:#2a2d36}#v-theo .th-kb .th-kl{font:700 11px Nunito,sans-serif;fill:#555;text-anchor:middle}
#v-theo .th-kb .th-on{fill:#e0457b!important}
#v-theo .th-lr{display:flex;justify-content:space-between;width:100%;max-width:420px;font-weight:800;color:var(--mut)}
#v-theo .th-cap{margin:0;color:var(--mut);font-size:14px;text-align:center}
#v-theo .th-axis{stroke:var(--line);stroke-width:1.5}
#v-theo .th-run{animation:thWave var(--dur) linear infinite}
@keyframes thWave{to{transform:translateX(calc(var(--per) * -1))}}
#v-theo .th-row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:flex-end}
#v-theo .th-ic{margin:0;display:grid;justify-items:center;gap:4px;animation:thPop .5s backwards}#v-theo .th-ic{width:100px}#v-theo .th-ic figcaption{font-size:13px;font-weight:700;color:var(--mut);text-align:center;max-width:100px;hyphens:auto;-webkit-hyphens:auto;overflow-wrap:anywhere;line-height:1.2}
#v-theo .th-row .th-ic:nth-child(2){animation-delay:.15s}#v-theo .th-row .th-ic:nth-child(3){animation-delay:.3s}#v-theo .th-row .th-ic:nth-child(4){animation-delay:.45s}#v-theo .th-row .th-ic:nth-child(5){animation-delay:.6s}#v-theo .th-row .th-ic:nth-child(6){animation-delay:.75s}
@keyframes thPop{from{opacity:0;transform:scale(.6)}}
#v-theo .th-snd{margin-top:14px;border-top:2px dashed var(--line);padding-top:12px}#v-theo .th-snd>b{display:block;margin-bottom:8px}
#v-theo .th-nav{justify-content:space-between;margin-top:14px}
#v-theo .th-opts{display:grid;gap:8px;margin-top:6px}#v-theo .th-optsvg{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
#v-theo .th-opt{border:2px solid var(--line);background:var(--card);color:var(--ink);border-radius:14px;padding:12px 14px;font:700 17px Nunito,sans-serif;text-align:left;cursor:pointer;min-height:52px}
#v-theo .th-opt:not(:disabled):hover{border-color:var(--th-c)}#v-theo .th-opt.th-right{border-color:var(--ok);background:var(--oks)}#v-theo .th-opt.th-wrong{border-color:var(--acc);background:var(--soft)}
#v-theo .th-opt .th-svg{max-width:220px}
#v-theo .th-fb.ok{color:var(--ok);font-weight:700}#v-theo .th-fb.bad{color:var(--acc);font-weight:700}
#v-theo .th-res{text-align:center}#v-theo .th-big{font-size:54px}
#v-theo .th-hz{display:grid;gap:8px;width:100%}#v-theo .th-hz div{display:flex;justify-content:space-between;border:2px solid var(--line);border-radius:12px;padding:8px 12px}#v-theo .th-hz span{color:var(--mut)}
#v-theo .th-dyn{display:flex;gap:16px;align-items:baseline;font:italic 800 20px Georgia,serif}#v-theo .th-dynt{font:italic 800 20px Georgia,serif;fill:currentColor}
#v-theo .th-grow{animation:thGrow 3.2s linear}@keyframes thGrow{from{transform:scaleX(.05)}to{transform:scaleX(1)}}#v-theo #thHair{transform-origin:20px 35px}
#v-theo .th-bars{display:grid;gap:8px;width:100%}#v-theo .th-bars span{display:block;background:color-mix(in srgb,var(--th-c) 20%,var(--card));border:2px solid var(--th-c);border-radius:10px;padding:6px 10px;font-weight:800;white-space:nowrap;overflow:hidden}
#v-theo .th-heart svg{width:110px;height:110px}#v-theo .th-heart.th-beat svg{animation:thBeat .25s ease-out}@keyframes thBeat{40%{transform:scale(1.25)}}
#v-theo .th-metro svg{width:110px}#v-theo .th-pend{transform-origin:50px 100px;animation:thPend 1s ease-in-out infinite alternate}@keyframes thPend{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}
#v-theo .th-anim{width:100%;max-width:420px}#v-theo .th-anim svg{width:100%;height:auto;display:block;color:var(--ink)}
#v-theo .th-kitbox{width:100%;max-width:460px}#v-theo .th-kitbox svg{width:100%;height:auto}
#v-theo .th-string{stroke:#9aa3b2;stroke-width:3}#v-theo .th-vib{animation:thVib .12s linear infinite}@keyframes thVib{50%{transform:translateY(1.5px)}}
#v-theo .th-hammer{animation:thHam 1.6s ease-in infinite;transform-origin:150px 110px}@keyframes thHam{0%,60%{transform:rotate(0)}75%{transform:translateY(-8px)}80%,100%{transform:translateY(0)}}
#v-theo .th-jack{animation:thJack 1.6s ease-in-out infinite}@keyframes thJack{0%,50%{transform:translateY(10px)}70%{transform:translateY(-6px)}100%{transform:translateY(10px)}}
#v-theo .th-vf-l{animation:thVfl .18s ease-in-out infinite alternate}#v-theo .th-vf-r{animation:thVfr .18s ease-in-out infinite alternate}@keyframes thVfl{to{transform:translateX(-10px)}}@keyframes thVfr{to{transform:translateX(10px)}}
#v-theo .th-vf-l,#v-theo .th-vf-r{transform-box:fill-box}
#v-theo .th-lung{transform-origin:130px 200px;animation:thLung 3s ease-in-out infinite}@keyframes thLung{50%{transform:scale(1.07)}}
#v-theo .th-air circle,#v-theo .th-flow circle{animation:thAir 1.5s linear infinite;opacity:0}@keyframes thAir{0%{opacity:0;transform:translateY(0)}20%{opacity:1}100%{opacity:0;transform:translateY(-90px)}}
#v-theo .th-flow circle{fill:#2f6fb5;animation-name:thFlow}@keyframes thFlow{0%{opacity:0;transform:translateX(0)}20%{opacity:1}100%{opacity:0;transform:translateX(220px)}}
#v-theo .th-lips rect:first-child{animation:thLipA .1s linear infinite alternate}@keyframes thLipA{to{transform:translateY(2px)}}
#v-theo .th-vow{display:flex;gap:10px}#v-theo .th-vow span{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font:800 26px Nunito,sans-serif;background:color-mix(in srgb,var(--th-c) 18%,var(--card));animation:thPop .5s backwards}
#v-theo .th-time-l{border:2px solid var(--line);border-radius:14px;padding:12px 16px;display:grid;gap:4px;text-align:center}#v-theo .th-time-l span{color:var(--mut);font-weight:800}
#v-theo .th-draw path{stroke-dasharray:60;animation:thDraw 3s ease-in-out infinite alternate}@keyframes thDraw{from{stroke-dashoffset:60}to{stroke-dashoffset:0}}
#v-theo .th-drawclef .th-clef{animation-name:thDrawC}@keyframes thDrawC{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}
#v-theo .th-latin{font:italic 700 16px Georgia,serif;fill:currentColor}
#v-theo .th-square .th-hf{rx:5.5;ry:5.5}
#v-theo .th-tl{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;width:100%}#v-theo .th-tl div{border-top:6px solid var(--th-c);padding-top:6px;display:grid;text-align:center;animation:thPop .5s backwards}#v-theo .th-tl span{font-size:12px;color:var(--mut);font-weight:700}
#v-theo .th-abc{display:flex;gap:6px;flex-wrap:wrap}#v-theo .th-abc span{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font:800 24px Nunito,sans-serif;background:var(--th-c);color:#fff;animation:thPop .4s backwards}
#v-theo .th-kbsync{width:100%;max-width:420px}
#v-theo .th-akk{display:grid;gap:0;border-left:6px solid var(--ink);border-radius:8px 0 0 8px;padding-left:4px;width:100%;max-width:420px}
#v-theo .th-satb{display:grid;gap:8px;width:100%}#v-theo .th-satb div{display:flex;gap:10px;justify-content:space-between;border:2px solid var(--line);border-radius:12px;padding:8px 12px}#v-theo .th-satb span{color:var(--mut);text-align:right}
#v-theo .th-fnum text{font:800 14px Nunito,sans-serif;fill:#e0457b;text-anchor:middle}
#v-theo .th-valves{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;width:100%}#v-theo .th-valves div{border:2px solid var(--line);border-radius:12px;padding:6px;display:grid;justify-items:center;gap:2px}#v-theo .th-valves span{font-size:11px;color:var(--mut);font-weight:700}#v-theo .th-valves i{display:flex;gap:3px}#v-theo .th-valves em{width:12px;height:12px;border-radius:50%;border:2px solid var(--ink)}#v-theo .th-valves em.on{background:#e2b444}
#v-theo .th-lead{font:600 17px Nunito,sans-serif;width:100%;max-width:420px}#v-theo .th-lead div{position:relative;height:22px}#v-theo .th-lead div b{position:absolute;left:0;color:var(--th-c)}#v-theo .th-lead span{display:block;margin-bottom:8px}
#v-theo .th-tab{font:800 12px Nunito,sans-serif;fill:var(--mut)}#v-theo .th-tabn{font:800 14px Nunito,sans-serif;fill:currentColor;text-anchor:middle}#v-theo .th-tabbox{width:100%;max-width:420px}
#v-theo .th-dn{width:100%;overflow-x:auto}#v-theo .th-dn svg{max-width:100%;height:auto}
#v-theo .th-dots button{width:14px;height:14px;border-radius:50%;background:var(--line);border:0;padding:0;cursor:pointer}#v-theo .th-dots button.on{background:var(--th-c);transform:scale(1.25)}#v-theo .th-dots button.done{background:color-mix(in srgb,var(--th-c) 45%,var(--line))}#v-theo .th-dots button.q{width:auto;height:auto;background:none;font:800 16px Nunito,sans-serif;color:var(--mut)}
#v-theo .th-toc{margin:4px 0 6px}#v-theo .th-toc summary{cursor:pointer;font-weight:800;color:var(--th-c);padding:6px 0}#v-theo .th-toc ol{margin:4px 0 8px;padding-left:24px;display:grid;gap:2px}#v-theo .th-toc li button{background:none;border:0;padding:6px 4px;font:700 16px Nunito,sans-serif;color:var(--ink);cursor:pointer;text-align:left}#v-theo .th-toc li button[aria-current]{color:var(--th-c);text-decoration:underline}
#v-theo .th-tocH{margin:22px 0 8px}#v-theo .th-jump{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}#v-theo .th-jump button{display:grid;grid-template-columns:30px 1fr;column-gap:8px;text-align:left;border:2px solid var(--line);background:var(--card);color:var(--ink);border-radius:12px;padding:8px 10px;font:inherit;cursor:pointer}#v-theo .th-jump b{grid-row:1/3;width:28px;height:28px;border-radius:50%;background:var(--th-c);color:#fff;display:grid;place-items:center}#v-theo .th-jump span{font-weight:800;font-size:14px;line-height:1.2}#v-theo .th-jump small{color:var(--mut);font-size:12px}
#v-theo .th-voice h2{margin:0 0 8px;font-size:19px}#v-theo .th-voice select{font:700 16px Nunito,sans-serif;padding:10px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink);max-width:100%;min-height:44px}
#v-theo .th-ex{margin-top:16px;border-top:2px dashed var(--line);padding-top:12px}
#v-theo .th-exsub{display:block;margin:0 0 10px;font-size:14px;color:var(--mut,#666)}
#v-theo .th-exh{display:block;font-size:18px;color:#178a4a;margin-bottom:8px}
#v-theo .th-exc{display:flex;gap:10px;align-items:flex-start;border:2px solid color-mix(in srgb,#178a4a 35%,var(--line));background:color-mix(in srgb,#178a4a 5%,var(--card));border-radius:16px;padding:12px;margin-bottom:10px}
#v-theo .th-exc.ok{border-color:#178a4a}
#v-theo .th-exn{flex:0 0 30px;height:30px;border-radius:50%;background:#178a4a;color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center}
#v-theo .th-exc.ok .th-exn{font-size:0}#v-theo .th-exc.ok .th-exn::after{content:'✓';font-size:17px}
#v-theo .th-exb{flex:1;min-width:0}#v-theo .th-exb>p{margin:2px 0 8px}
#v-theo .th-exb .th-echo{margin-top:0;border:0;background:none;padding:0}
#v-theo .th-exr{color:var(--mut,#777);font-weight:600}
#v-theo .th-exq{margin:0 0 8px}
#v-theo .th-pair{display:flex;align-items:center;justify-content:center;gap:8px}#v-theo .th-pair>svg{width:150px;height:auto}#v-theo .th-accd{font:700 20px 'Noto Music','Segoe UI Symbol',serif;fill:currentColor}#v-theo .th-gf{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}#v-theo .th-gf span{font-weight:700;margin-right:4px}#v-theo .th-gf button{border:2px solid var(--th-c);background:var(--card);color:var(--th-c);border-radius:999px;padding:6px 12px;font:inherit;font-weight:800;cursor:pointer}#v-theo .th-gf button[aria-pressed="true"]{background:var(--th-c);color:#fff}#v-theo .th-tempo{display:grid;gap:5px;width:100%;max-width:380px}#v-theo .th-tempo div{display:grid;grid-template-columns:86px 1fr 62px;gap:6px;align-items:center;font-size:13px}#v-theo .th-tempo i{display:block;height:12px;width:var(--w);border-radius:6px;background:var(--th-c)}#v-theo .th-tempo span{color:var(--mut)}
#v-theo .th-vr{display:grid;gap:6px;width:100%;max-width:380px}#v-theo .th-vr div{display:grid;grid-template-columns:60px 1fr;align-items:center;font-size:14px}#v-theo .th-vr i{display:block;height:16px;border-radius:8px}#v-theo .th-vr small{text-align:center;color:var(--mut)}
#v-theo .th-vf{animation:thVf .12s ease-in-out infinite alternate;transform-origin:40px 45px}#v-theo .th-vf2{animation-direction:alternate-reverse}@keyframes thVf{from{transform:scaleX(1)}to{transform:scaleX(.6)}}
#v-theo span.th-q{font-family:'Noto Music','Segoe UI Symbol','Apple Symbols',serif;font-size:1.25em;line-height:1}#v-theo .th-chart{display:flex;flex-wrap:wrap;gap:6px;max-width:400px}#v-theo .th-chart span{display:grid;place-items:center;min-width:52px;height:46px;border:2px solid var(--th-c);border-radius:10px;font:800 18px Nunito,sans-serif;color:var(--th-c)}#v-theo .th-tsd span{height:58px;font-size:22px}#v-theo .th-tsd small{display:block;font-size:12px;color:var(--mut)}
#v-theo .th-form{display:flex;flex-wrap:wrap;gap:5px;max-width:420px}#v-theo .th-form span{color:#fff;font-weight:800;border-radius:8px;padding:10px 12px;min-width:38px;text-align:center}
#v-theo .th-sym{display:inline-block;width:1.3em;height:1.3em;vertical-align:-0.3em}#v-theo .th-dyn .th-sym{width:30px;height:30px}#v-theo .th-fotos{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:10px;margin:10px 0}#v-theo figure.foto.klein{margin:0}#v-theo figure.foto.klein img{max-height:170px;width:100%;object-fit:contain;background:#fff}#v-theo figure.foto.quiz{margin:4px auto}#v-theo figure.foto.quiz img{max-height:200px}#v-theo figure.foto.quiz figcaption span{display:none}#v-theo .th-row figure.foto{flex:1 1 200px;min-width:0}#v-theo .foto-ph{min-height:120px;border-radius:10px;background:linear-gradient(90deg,#eee,#f6f6f6,#eee);background-size:200% 100%;animation:thph 1.2s linear infinite}@keyframes thph{to{background-position:-200% 0}}#v-theo .th-glas{display:flex;gap:14px;justify-content:center;align-items:flex-end;height:120px}#v-theo .th-glas span{position:relative;width:46px;height:100px;border:3px solid #9bb;border-top:0;border-radius:0 0 10px 10px}#v-theo .th-glas i{position:absolute;left:0;right:0;bottom:0;height:var(--h);background:linear-gradient(#8fd3ff,#3b8fd6);border-radius:0 0 7px 7px;animation:thwave 2s ease-in-out infinite alternate}#v-theo .th-glas b{position:absolute;bottom:-24px;left:0;right:0;text-align:center}@keyframes thwave{to{transform:scaleY(.94)}}#v-theo .th-cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:10px}#v-theo .th-cmp div{border:2px solid var(--line);border-radius:14px;padding:12px;text-align:center;background:var(--card)}#v-theo .th-cmp b{display:block;font-size:18px;color:var(--th-c)}#v-theo .th-cmp span{font-size:14px}#v-theo .th-valves{display:flex;gap:18px;justify-content:center;padding:10px}#v-theo .th-valves span{display:flex;flex-direction:column;align-items:center;gap:4px}#v-theo .th-valves i{width:30px;height:60px;border-radius:8px;background:linear-gradient(#e8c25a,#b8892a);animation:thpush 1.8s ease-in-out infinite}#v-theo .th-valves span:nth-child(2) i{animation-delay:.6s}#v-theo .th-valves span:nth-child(3) i{animation-delay:1.2s}@keyframes thpush{0%,70%,100%{transform:none}35%{transform:translateY(14px)}}#v-theo .th-pp{display:flex;gap:18px;justify-content:center;align-items:baseline;font:italic 700 22px Georgia,serif}#v-theo .th-pp b{font-size:44px;color:#c0392b;animation:thpop 2.4s ease-in-out infinite}@keyframes thpop{0%,80%{transform:scale(.6);opacity:.3}90%{transform:scale(1.25);opacity:1}100%{transform:scale(1)}}#v-theo .th-grid4{display:grid;gap:6px;width:100%;min-width:260px;max-width:440px;margin:0 auto}#v-theo .th-grid4 div{display:grid;grid-template-columns:90px repeat(8,1fr);gap:4px;align-items:center}#v-theo .th-grid4 b{font-size:13px}#v-theo .th-grid4 i{display:block;height:26px;border-radius:6px;background:var(--line)}#v-theo .th-grid4 i.on{background:var(--th-c)}#v-theo .th-daw{display:grid;gap:6px;width:100%;min-width:260px}#v-theo .th-daw div{display:grid;grid-template-columns:100px 1fr;gap:8px;align-items:center}#v-theo .th-daw i{display:block;height:24px;margin-left:var(--x);width:var(--w);border-radius:6px;background:linear-gradient(90deg,#6a3fa0,#2f6fb5)}#v-theo .th-match{display:grid;gap:8px;margin:6px 0 12px}#v-theo .th-match label{display:grid;grid-template-columns:minmax(120px,1fr) minmax(150px,1.2fr);gap:8px;align-items:center;font-weight:700}#v-theo .th-match select{font:inherit;padding:8px;border:2px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink)}#v-theo .th-match select.th-right{border-color:var(--ok);background:var(--oks)}#v-theo .th-match select.th-wrong{border-color:var(--acc)}#v-theo .th-mfix{grid-column:2;color:var(--ok);font-weight:700}
#v-theo .th-lock{opacity:.6}#v-theo .th-excnt{text-align:center;font-weight:700;color:var(--th-c);margin:8px 0 0}
#v-theo .th-mini{width:120px;max-width:100%;margin:0 auto}#v-theo .th-mini svg{width:100%;height:auto;display:block}#v-theo .th-exfig{max-width:240px;margin:4px 0 8px}
#v-theo .th-exo{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:8px;margin-top:8px}
#v-theo button,#v-theo .th-opt,#v-theo .th-match span,#v-theo .th-match select{min-width:0;max-width:100%;overflow-wrap:anywhere;-webkit-hyphens:auto;hyphens:auto}
#v-theo .th-exo .th-opt{min-height:44px;padding:8px 12px;font-size:16px}
#v-theo .th-exm{margin:8px 0 0;min-height:1em}
#v-theo .th-tm{font-size:18px;min-width:70px}
#v-theo .th-pad{display:block;width:100%;max-width:360px;height:110px;margin:10px 0 0;border-radius:18px;border:3px solid #178a4a;background:color-mix(in srgb,#178a4a 12%,var(--card));color:var(--ink);font:800 20px Nunito,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none;cursor:pointer}
#v-theo .th-pad:disabled{opacity:.45;cursor:default}
#v-theo .th-pad.hit{animation:thPad .18s}
@keyframes thPad{0%{transform:scale(.96);background:#178a4a;color:#fff}100%{transform:scale(1)}}
#v-theo .th-exkb{max-width:520px;touch-action:manipulation}#v-theo .th-exkb svg{width:100%;height:auto}
#v-theo .th-exkb [data-m]{cursor:pointer}
#v-theo .th-exkb .th-on{fill:#178a4a!important}#v-theo .th-exkb .th-bad{fill:#e0457b!important}
#v-theo .th-drawbox{position:relative;max-width:560px;margin-top:8px;border:2px dashed color-mix(in srgb,#178a4a 50%,var(--line));border-radius:14px;background:var(--card)}
#v-theo .th-drawbox canvas{display:block;width:100%;height:auto;touch-action:none;cursor:crosshair}
#v-theo .th-drawtxt{position:absolute;left:0;right:0;bottom:10px;text-align:center;font:italic 700 22px Georgia,serif;letter-spacing:2px;pointer-events:none;white-space:pre}
#v-theo .th-clefbox{max-width:none;overflow-x:auto}#v-theo .th-clefbox canvas{min-width:640px}
#v-theo .th-tree{display:grid;gap:2px;width:100%;max-width:340px}#v-theo .th-tree svg{width:100%;height:auto;display:block}
#v-theo .th-vals{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}#v-theo .th-vals>div{display:grid;justify-items:center;text-align:center;width:96px}#v-theo .th-vals svg{width:90px;height:auto}#v-theo .th-vals b{font-size:13px}#v-theo .th-vals span{font-size:12px;color:var(--mut)}
#v-theo .th-acc{display:flex;gap:8px;align-items:center;justify-content:center;font:800 22px Nunito,sans-serif;margin:6px 0}#v-theo .th-acc b,#v-theo .th-acc span{display:grid;place-items:center;border-radius:50%;background:var(--th-c);color:#fff}#v-theo .th-acc b{width:46px;height:46px}#v-theo .th-acc span{width:30px;height:30px;font-size:15px;opacity:.55}#v-theo .th-acc i{font-style:normal;font-size:34px;opacity:.5}
#v-theo .th-cond{stroke-dasharray:100;stroke-dashoffset:100;animation:thCond 3s ease-in-out infinite}@keyframes thCond{0%{stroke-dashoffset:100}70%,100%{stroke-dashoffset:0}}
#v-theo .th-grade{grid-column:1/-1;margin:8px 0 0;font-size:15px;color:var(--th-c)}#v-theo .th-gradeH{margin:26px 0 6px;color:var(--th-c);font-size:22px;border-bottom:3px solid var(--th-c);padding-bottom:4px}
#v-theo .th-exfig{margin:6px 0;max-width:360px}#v-theo .th-exfig svg{width:100%;height:auto;display:block}
@media (prefers-reduced-motion:reduce){#v-theo .th-cond{animation:none;stroke-dashoffset:0}}
#v-theo .th-vio{display:flex;align-items:center;justify-content:center;gap:14px}#v-theo .th-vio .th-ic svg{width:110px;height:auto}#v-theo .th-vioeq{font-size:34px;font-weight:800;opacity:.6}
#v-theo .th-exkit{max-width:420px}
#v-theo .th-ul{margin:4px 0 10px;padding-left:22px}#v-theo .th-ul li{margin:3px 0}
#v-theo .th-echo{margin-top:14px;border:2px solid #e0457b;background:color-mix(in srgb,#e0457b 7%,var(--card));border-radius:14px;padding:12px 14px}#v-theo .th-echo>b{font-size:18px}#v-theo .th-echo p{margin:6px 0 10px}#v-theo .th-echoMsg{font-weight:800;min-height:1.3em}#v-theo .th-echoMsg.rec{color:#e0457b;animation:thBlink 1s infinite}@keyframes thBlink{50%{opacity:.5}}#v-theo .th-echoNote{color:var(--mut)}
#v-theo .th-meter{height:10px;border-radius:99px;background:var(--line);overflow:hidden;margin:8px 0 0}#v-theo .th-meter i{display:block;height:100%;width:0;background:#e0457b;transition:width .06s}
#v-theo .th-notes text{fill:#f2b632;font-size:20px;animation:thFloat 2.4s ease-in-out infinite}#v-theo .th-notes text:nth-child(2){animation-delay:1.2s}@keyframes thFloat{0%{opacity:0;transform:translateY(8px)}40%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
#v-theo .th-stick{transform-origin:60px 150px;animation:thStick .84s ease-in-out infinite}@keyframes thStick{50%{transform:rotate(-14deg)}}
#v-theo .th-sum{display:grid;gap:2px;border:2px solid var(--line);border-radius:12px;padding:8px 12px;margin-bottom:8px}#v-theo .th-sum span{color:var(--ink)}
@media (prefers-reduced-motion:reduce){#v-theo *{animation:none!important}}
`; s.textContent += s.textContent.replace(/#v-theo/g, '#v-mg') + MG_CSS + MG_CSS_ADD; document.head.appendChild(s);
}

/* ================= MUSIKGESCHICHTE – „Musik, Mensch, Zeit“ (Martin 9.12.2026) =================
   Gleicher Aufbau wie die Theorie: Lektionen je Jahrgangsstufe nach LehrplanPLUS Musik Realschule Bayern, Lernbereich 2 „Musik – Mensch – Zeit“
   (5.: Mittelalter, Renaissance, Überlieferung · 6.: Barock · 7.: Wiener Klassik · 8.: Romantik · 9.: 20. Jahrhundert).
   IDs lg… / wg… (Fortschritt in P.mg.d). Hörbeispiele: selbst erzeugte, gemeinfreie Themen (vereinfacht) + YouTube-Suche (nur Link, nichts eingebettet). */
const MG_BLOCKS = [
  { g: 5, n: 'Zeitreise und Mittelalter', ids: ['lg1', 'lg2', 'lg3', 'lg4', 'wg1'] },
  { g: 5, n: 'Die Renaissance', ids: ['lg5', 'lg6', 'lg7', 'wg2'] },
  { g: 5, n: 'Wolfgang Amadeus Mozart – ein Leben für die Musik', ids: ['lg35', 'lg36', 'lg37', 'lg38', 'lg39', 'wg10'] },
  { g: 6, n: 'Barock: Zeit, Merkmale, Gattungen', ids: ['lg8', 'lg9', 'lg10', 'lg11', 'wg3'] },
  { g: 6, n: 'Barock: die Komponisten', ids: ['lg12', 'lg13', 'lg14', 'lg15', 'wg4'] },
  { g: 7, n: 'Wiener Klassik: Zeit und Gattungen', ids: ['lg16', 'lg17', 'lg18', 'lg19', 'wg5'] },
  { g: 7, n: 'Wiener Klassik: die Komponisten', ids: ['lg20', 'lg21', 'lg22', 'wg6'] },
  { g: 7, n: 'Ludwig van Beethoven – Rebell und Titan', ids: ['lg40', 'lg41', 'lg42', 'lg43', 'wg11'] },
  { g: 8, n: 'Romantik: Zeit und Gattungen', ids: ['lg23', 'lg24', 'lg25', 'lg26', 'wg7'] },
  { g: 8, n: 'Romantik: die Komponisten', ids: ['lg27', 'lg28', 'lg29', 'wg8'] },
  { g: 9, n: 'Das 20. Jahrhundert', ids: ['lg31', 'lg32', 'lg33', 'lg34', 'wg9'] },
  { g: 9, n: 'Die Oper: Figaro und Carmen', ids: ['lg44', 'lg45', 'lg46', 'lg47', 'lg48', 'wg12'] }
];
const MG_T = {
  lg1: 'Musikgeschichte: eine Zeitreise', lg2: 'Wie Musik überliefert wird', lg3: 'Mittelalter: Musik im Kloster', lg4: 'Mittelalter: Ritter, Minnesänger und Spielleute',
  lg5: 'Die Renaissance: Musik wird neu geboren', lg6: 'Josquin, Palestrina und Orlando di Lasso', lg7: 'Tanzen wie vor 500 Jahren',
  lg8: 'Das Zeitalter des Barock', lg9: 'So klingt Barockmusik', lg10: 'Concerto grosso, Solokonzert und Suite', lg11: 'Oper, Oratorium, Kantate und Fuge',
  lg12: 'Johann Sebastian Bach', lg13: 'Georg Friedrich Händel', lg14: 'Antonio Vivaldi', lg15: 'Georg Philipp Telemann',
  lg16: 'Die Wiener Klassik', lg17: 'Die Sinfonie', lg18: 'Streichquartett, Solokonzert und Sonate', lg19: 'Oper und Singspiel in der Klassik',
  lg20: 'Joseph Haydn', lg21: 'Wolfgang Amadeus Mozart', lg22: 'Ludwig van Beethoven',
  lg23: 'Die Romantik', lg24: 'Das Kunstlied und der Liederzyklus', lg25: 'Programmmusik und Sinfonische Dichtung', lg26: 'Die Oper in der Romantik',
  lg27: 'Franz Schubert', lg28: 'Robert und Clara Schumann', lg29: 'Richard Wagner',
  lg31: 'Impressionismus: Musik wie gemalt', lg32: 'Expressionismus und Zwölftonmusik', lg33: 'Klang-Experimente: Cage, Elektronik, Minimal Music', lg34: 'Die Oper durch die Jahrhunderte'
};
/* ----- Klang-Bausteine: '64:1 r:.5 60+64+67:2' = MIDI:Schläge(:Lautstärke) ----- */
const mel = str => str.trim().split(/\s+/).map(t => { const [m, l, v] = t.split(':'); return [m === 'r' ? null : m.includes('+') ? m.split('+').map(Number) : +m, +l, v ? +v : undefined]; });
const trp = (str, n) => str.trim().split(/\s+/).map(t => { const [m, ...r] = t.split(':'); return [m === 'r' ? 'r' : m.split('+').map(x => +x + n).join('+'), ...r].join(':'); }).join(' ');
const SQ = (l, inst, str, bpm) => S.seq(l, inst, mel(str), bpm);
/* mehrere Stimmen gleichzeitig: parts = [[inst, str, Lautstärke?, Versatz in Schlägen?], …] */
const ENS = (l, parts, bpm, extra) => ({ l, f: (t, at) => { let d = 0; const b = 60 / (bpm || 100); parts.forEach(([inst, str, v, off]) => { const s = S.seq('', inst, mel(str).map(n => [n[0], n[1], n[2] != null ? n[2] : v]), bpm); d = Math.max(d, s.f(t + (off || 0) * b, at) + (off || 0) * b); }); if (extra) d = Math.max(d, extra(t, b) || 0); return d; } });
const MGM = {
  ode: '64:1 64:1 65:1 67:1 67:1 65:1 64:1 62:1 60:1 60:1 62:1 64:1 64:1.5 62:.5 62:2', odeB: '48:4 43:4 48:4 43:4',
  elise: '76:.5 75:.5 76:.5 75:.5 76:.5 71:.5 74:.5 72:.5 69:1.5 60:.5 64:.5 69:.5 71:1.5 64:.5 68:.5 71:.5 72:1.5 64:.5 76:.5 75:.5 76:.5 75:.5 76:.5 71:.5 74:.5 72:.5 69:2',
  nacht: '67:1.5 62:.5 67:1.5 62:.5 67:.5 62:.5 67:.5 71:.5 74:2 72:1.5 69:.5 72:1.5 69:.5 72:.5 69:.5 66:.5 69:.5 62:2', nachtB: '43:1.5 r:.5 43:1.5 r:.5 43:2 r:2 38:1.5 r:.5 38:1.5 r:.5 38:2 r:2',
  sym40: '75:.5 74:.5 74:1 75:.5 74:.5 74:1 75:.5 74:.5 74:1 82:2 82:.5 81:.5 79:1 79:.5 77:.5 75:1 75:.5 74:.5 72:1 72:2',
  turca: '71:.25 69:.25 68:.25 69:.25 72:1 74:.25 72:.25 71:.25 72:.25 76:1 77:.25 76:.25 75:.25 76:.25 83:.25 81:.25 80:.25 81:.25 83:.25 81:.25 80:.25 81:.25 84:2',
  fifth: 'r:.5 67:.5 67:.5 67:.5 63:3 r:1.5 65:.5 65:.5 65:.5 62:4',
  kaiser: '67:1.5 69:.5 71:1 69:1 72:1 71:1 69:.5 66:.5 67:2', kaiserB: '43:1.5 38:.5 43:1 38:1 36:1 43:1 38:1 43:2',
  tocc: '81:.15 79:.15 81:2.2 r:.5 79:.25 77:.25 76:.25 74:.25 73:1.2 74:2.5',
  menu: '74:1 67:.5 69:.5 71:.5 72:.5 74:1 67:1 67:1 76:1 72:.5 74:.5 76:.5 78:.5 79:1 67:1 67:1', menuB: '55:2 57:1 59:3 60:3 59:3',
  spring: '64:1 68:.5 68:.5 68:.5 66:.25 64:.25 71:1.5 r:.5 71:.25 69:.25 68:.5 68:.5 68:.5 66:.25 64:.25 71:2', springB: '52:2 52:2 52:2 52:2',
  halle: '74:1 69:.75 71:.25 69:1 r:1 74:1 69:.75 71:.25 69:1 r:1 74:1 76:.75 78:.25 76:1 74:2', halleB: '50+57+62:3 r:1 50+57+62:3 r:1 50+57+62:2 45+52+57:1 50+57+62:2',
  braut: '60:1 65:1.5 65:.5 65:2 60:1 67:1.5 64:.5 65:2', brautB: '41+48+53:4 36+43+52:2 41+48+53:2',
  moldau: '64:.5 66:.5 67:.5 69:.5 71:1 71:1 72:1 72:.5 71:1.5 69:1 69:.5 67:1.5 66:1 66:.5 64:1.5',
  grieg: '79:.5 76:.5 74:.5 72:.5 74:.5 76:.5 79:.5 76:.5 74:.5 72:.5 74:.25 76:.25 74:.5 76:.5 79:.5 76:.5 79:.5 81:.5 76:.5 81:.5 79:.5 76:.5 74:.5 72:2',
  traeum: '60:1 65:3 64:.5 65:.5 69:.5 72:.5 77:3', traeumB: '41+53:4 41+57:4',
  badin: '83:.5 86:.25 83:.25 78:.5 83:.25 78:.25 74:.5 78:.25 74:.25 71:1',
  papa: '67:.25 69:.25 71:.25 72:.25 74:1.5',
  kunst: '62:2 69:2 65:2 62:2 61:2 62:1 64:1 65:2.5 67:.5 65:.5 64:.5 62:2'
};
const MGS = {
  ode: (l, inst) => ENS(l || 'Beethoven: „Ode an die Freude“', [[inst || 'violin', MGM.ode], ['cello', MGM.odeB, 0.7]], 112),
  elise: l => SQ(l || 'Beethoven: „Für Elise“ (Anfang)', 'piano', MGM.elise, 112),
  nacht: l => ENS(l || 'Mozart: „Eine kleine Nachtmusik“', [['violin', MGM.nacht], ['cello', MGM.nachtB, 0.8]], 132),
  sym40: l => ENS(l || 'Mozart: Sinfonie Nr. 40 (Anfang)', [['violin', MGM.sym40], ['violin', trp(MGM.sym40, -12), 0.5]], 200),
  turca: l => SQ(l || 'Mozart: „Rondo alla turca“', 'piano', MGM.turca, 116),
  fifth: l => ENS(l || 'Beethoven: 5. Sinfonie (Anfang)', [['violin', MGM.fifth], ['cello', trp(MGM.fifth, -12)], ['clarinet', MGM.fifth, 0.6]], 160),
  kaiser: l => ENS(l || 'Haydn: „Kaiserquartett“ (Thema)', [['violin', MGM.kaiser], ['cello', MGM.kaiserB, 0.8]], 76),
  tocc: l => ENS(l || 'Bach: Toccata d-Moll (Anfang)', [['organ', MGM.tocc], ['organ', trp(MGM.tocc, -12)]], 62),
  menu: l => ENS(l || 'Menuett G-Dur aus dem Notenbüchlein für Anna Magdalena Bach', [['cembalo', MGM.menu], ['cembalo', MGM.menuB, 0.8]], 140),
  spring: l => ENS(l || 'Vivaldi: „Der Frühling“ (Anfang)', [['violin', MGM.spring], ['violin', trp(MGM.spring, -4), 0.6], ['cello', MGM.springB, 0.7], ['cembalo', '64+68+71:2 64+68+71:2 64+68+71:2 64+68+71:2', 0.5]], 100),
  halle: l => ENS(l || 'Händel: „Halleluja“ aus dem „Messias“', [['choir', MGM.halle], ['organ', MGM.halleB, 0.7], ['trumpet', MGM.halle, 0.4]], 92, (t, b) => { [0, 4, 8, 12].forEach(x => I('pauke', 38, t + x * b, 0.6, 0.6)); return 0; }),
  braut: l => ENS(l || 'Wagner: Brautchor aus „Lohengrin“', [['trumpet', MGM.braut], ['organ', MGM.brautB, 0.7]], 76),
  moldau: l => ENS(l || 'Smetana: „Die Moldau“ (Hauptthema)', [['violin', MGM.moldau], ['flute', MGM.moldau, 0.5]], 84, (t, b) => { for (let i = 0; i < 48; i++) I('harp', [52, 55, 59, 64][i % 4], t + i * b / 4, 0.4, 0.35); return 0; }),
  grieg: l => SQ(l || 'Grieg: „Morgenstimmung“', 'flute', MGM.grieg, 96),
  traeum: l => ENS(l || 'Schumann: „Träumerei“ (Anfang)', [['piano', MGM.traeum], ['piano', MGM.traeumB, 0.6]], 56),
  badin: l => SQ(l || 'Bach: „Badinerie“ (Anfang)', 'flute', MGM.badin, 112),
  papa: l => SQ(l || 'Papagenos Flöte (Zauberflöte)', 'recorder', MGM.papa + ' r:1 ' + MGM.papa, 100),
  mond: l => ({ l: l || 'Beethoven: „Mondscheinsonate“ (Anfang)', f: t => { const b = 60 / 54 / 3; for (let i = 0; i < 24; i++) MT.piano([56, 61, 64][i % 3], t + i * b, b * 1.6, 0.18); MT.piano(37, t, 24 * b, 0.3); MT.piano(49, t, 24 * b, 0.25); return 24 * b + 1.2; } }),
  pauke: l => ({ l: l || 'Haydn: „Paukenschlag“ – Sinfonie Nr. 94', f: t => { const s = mel('60:1 60:1 64:1 64:1 67:1 67:1 64:2 65:1 65:1 62:1 62:1 59:1 59:1 55:2'), b = 60 / 120; let x = 0;
    [0.55, 0.12].forEach(v => s.forEach(([m, len], i) => { if (!(v < 0.2 && i === s.length - 1)) I('violin', m, t + x * b, len * b * 0.6, v); x += len; }));
    x -= 2; [43, 55, 59, 62, 67].forEach(m => I(m < 50 ? 'cello' : 'violin', m, t + x * b, 1.2, 1.4)); I('pauke', 43, t + x * b, 1, 1.6); I('trumpet', 67, t + x * b, 0.8, 1); return x * b + 2; } }),
  kunst: l => SQ(l || 'Thema der „Kunst der Fuge“ (Bach)', 'organ', MGM.kunst, 96),
  fuge: l => ENS(l || 'Fuge: drei Stimmen setzen nacheinander ein', [['organ', MGM.kunst, 0.8], ['organ', trp(MGM.kunst, 7), 0.6, 8], ['organ', trp(MGM.kunst, -12), 0.7, 16]], 108),
  chantB: l => chant(l || 'Gregorianischer Choral (im Stil nachgebaut)', BENEDICAMUS, 66),
  kyrie: l => chant(l || '„Kyrie eleison“ (im Stil nachgebaut)', KYRIE, 66),
  hilde: l => chant(l || 'Im Stil Hildegards von Bingen: weite Sprünge, hohe Töne', [[62, 1, 'o'], [69, 1, 'a'], [74, 1.5, 'a'], [72, .5, 'a'], [74, 1, 'e'], [76, 1, 'e'], [74, 1, 'i'], [72, .5, 'o'], [69, .5, 'o'], [67, 1, 'a'], [69, 2.5, 'a'], [null, .5], [74, 1, 'u'], [77, 1.5, 'a'], [76, .5, 'a'], [74, 1, 'e'], [72, 1, 'e'], [69, 1, 'i'], [67, .5, 'o'], [65, .5, 'o'], [64, 1, 'o'], [62, 3, 'o']], 70),
  organum: l => ({ l: l || 'Organum: zur Melodie singt eine zweite Stimme', f: t => { const b = 60 / 66; let x = 0; BENEDICAMUS.forEach(([m, len, vw]) => { if (m != null) { choir(mf(m), t + x * b, len * b, 0.8, vw); choir(mf(m - 5), t + x * b, len * b, 0.6, vw); } x += len; }); return x * b + 2.2; } }),
  minne: l => ENS(l || 'Minnelied (im Stil nachgebaut)', [['voice', '62:1 65:1 67:1 69:2 67:1 65:.5 64:.5 62:2 r:1 69:1 72:1 69:1 67:2 65:1 64:1 62:3'], ['harp', '50+57:4 50+57:4 50+57:4 50+57:4 50+57:2', 0.6]], 88),
  estampie: l => ENS(l || 'Estampie: Tanz der Spielleute (im Stil)', [['flute', '74:.5 72:.5 74:.5 76:1 74:.5 72:.5 69:.5 72:.5 74:1.5 74:.5 76:.5 77:.5 76:.5 74:.5 72:.5 74:1.5 r:.5 69:.5 72:.5 74:.5 72:.5 69:.5 67:.5 69:1.5'], ['cello', '50+57:3 50+57:3 50+57:3 50+57:3 50+57:3 50+57:1.5']], 132, (t, b) => { for (let i = 0; i < 12; i++) { P('handtrommel', t + i * 1.5 * b, 1); P('schellen', t + (i * 1.5 + 1) * b, 0.6); } return 0; }),
  imit: l => ENS(l || 'Nachahmung (Imitation): vier Stimmen nacheinander', [['choir', '62:2 65:1 67:1 69:2 67:1 65:1 64:1 62:3', 0.7], ['choir', '69:2 72:1 74:1 76:2 74:1 72:1 71:1 69:3', 0.6, 4], ['choir', '50:2 53:1 55:1 57:2 55:1 53:1 52:1 50:3', 0.8, 8], ['choir', '57:2 60:1 62:1 64:2 62:1 60:1 59:1 57:3', 0.6, 12]], 84),
  homo: l => ENS(l || 'Alle Stimmen gemeinsam (Akkorde)', [['choir', '69:2 69:2 72:2 69:2 67:2 69:4', 0.7], ['choir', '65:2 64:2 65:2 65:2 64:2 64:4', 0.6], ['choir', '62:2 60:2 60:2 62:2 60:2 61:4', 0.6], ['choir', '50:2 48:2 53:2 50:2 48:2 45:4', 0.8]], 72),
  echo: l => ({ l: l || 'Echo-Lied (im Stil von Orlando di Lasso)', f: t => { const ph = mel('67:.5 67:.5 69:.5 71:.5 72:1 71:.5 69:.5 67:1'), b = 60 / 120; let x = 0; [1, 0.18, 1, 0.18].forEach((v, k) => { const tr = k > 1 ? 2 : 0; ph.forEach(([m, len]) => { I('choir', m + tr, t + x * b, len * b, v); I('choir', m + tr - 12, t + x * b, len * b, v * 0.8); x += len; }); x += 0.5; }); return x * b + 1; } }),
  pavane: l => ENS(l || 'Pavane: ein langsamer Schreittanz (im Stil)', [['recorder', '69:2 69:1 72:1 71:2 69:2 67:2 69:1 71:1 69:4 72:2 72:1 74:1 72:2 71:2 69:2 68:1 66:1 69:4'], ['cello', '45:4 43:4 41:4 45:4 45:4 44:4 40:4 45:4', 0.7]], 96, (t, b) => { for (let i = 0; i < 16; i++) { P('handtrommel', t + i * 2 * b, 1); P('handtrommel', t + (i * 2 + 1) * b, 0.6); P('handtrommel', t + (i * 2 + 1.5) * b, 0.6); } return 0; }),
  galliarde: l => ENS(l || 'Galliarde: ein schneller Springtanz (im Stil)', [['recorder', '72:1 74:.5 76:1.5 74:1 72:.5 71:1.5 72:1 74:.5 76:1 77:.5 79:3 77:1 76:.5 74:1.5 72:1 71:.5 72:3'], ['cello', '48:3 43:3 48:3 48:3 41:3 43:3 48:3']], 168, (t, b) => { for (let i = 0; i < 7; i++) { P('handtrommel', t + i * 3 * b, 1); P('schellen', t + (i * 3 + 2) * b, 0.7); } return 0; }),
  terr: l => ({ l: l || 'Terrassendynamik: laut – leise – laut', f: t => { const ph = mel('72:.5 74:.5 76:.5 77:.5 79:1 79:1'), b = 60 / 110; let x = 0; [[1, 1], [0, 0.22], [1, 1], [0, 0.22]].forEach(([tutti, v]) => { ph.forEach(([m, len]) => { I('violin', m, t + x * b, len * b, v); if (tutti) { I('violin', m - 12, t + x * b, len * b, 0.7); I('cello', m - 24, t + x * b, len * b, 0.8); I('cembalo', m - 12, t + x * b, len * b, 0.8); } x += len; }); }); return x * b + 0.8; } }),
  soloTutti: l => ({ l: l || 'Tutti (alle) und Solo (eine Geige)', f: t => { const b = 60 / 112; [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]].forEach((ch, i) => ch.forEach(m => { I('violin', m + 12, t + i * b, b * 0.9, 0.7); I('cello', m - 12, t + i * b, b * 0.9, 0.7); I('cembalo', m, t + i * b, b * 0.9, 0.6); }));
    mel('72:.25 74:.25 76:.25 77:.25 79:.25 77:.25 76:.25 74:.25 76:.25 77:.25 79:.25 81:.25 83:.25 81:.25 79:.25 77:.25 79:1').reduce((x, [m, len]) => { I('violin', m, t + (5 + x) * b, len * b, 1); return x + len; }, 0); return 10 * b + 1; } }),
  gb: l => ENS(l || 'Generalbass: Bass und Akkorde begleiten', [['cello', '48:1 47:1 45:1 43:1 41:1 43:1 48:2'], ['cembalo', '60+64+67:1 62+67:1 60+64:1 59+62:1 60+65:1 59+62:1 60+64+67:2', 0.8], ['violin', '76:1 74:1 72:1 71:1 69:1 71:1 72:2']], 80),
  recit: l => ({ l: l || 'Rezitativ: fast wie gesprochen', f: t => { const b = 60 / 140; mel('67:.5 67:.5 67:.5 67:.5 69:1 67:.5 67:.5 r:.5 64:.5 64:.5 64:.5 65:.5 67:1 60:1.5').reduce((x, [m, len]) => { if (m != null) I('voice', m, t + x * b, len * b * 0.9, 0.9); return x + len; }, 0); I('cembalo', 48, t, 1, 0.9); I('cembalo', 55, t, 1, 0.7); I('cembalo', 64, t, 1, 0.7); I('cembalo', 43, t + 5 * b, 1, 0.9); I('cembalo', 59, t + 5 * b, 1, 0.7); I('cembalo', 48, t + 9 * b, 1.4, 0.9); I('cembalo', 64, t + 9 * b, 1.4, 0.7); return 11 * b + 1; } }),
  arie: l => ENS(l || 'Arie: eine schöne, ausgezierte Melodie', [['voice', '72:1.5 71:.5 69:1 67:1 69:.5 71:.5 72:.5 74:.5 72:2 74:1 76:.5 74:.5 72:1 71:1 72:3'], ['violin', '64:2 65:2 64:2 64:2 65:2 67:2 64:2', 0.5], ['cello', '48:2 41:2 48:2 48:2 41:2 43:2 48:2', 0.7]], 72),
  fanfare: l => ENS(l || 'Festliche Barock-Trompeten (im Stil)', [['trumpet', '62:.5 66:.5 69:.5 74:1.5 74:.5 76:.5 74:.5 73:.5 74:2'], ['trumpet', '62:.5 62:.5 66:.5 69:1.5 69:.5 69:.5 66:.5 64:.5 66:2', 0.6]], 112, (t, b) => { I('pauke', 38, t, 1, 1); I('pauke', 33, t + 2 * b, 1, 1); I('pauke', 38, t + 4 * b, 1, 1.2); I('pauke', 38, t + 6 * b, 1.4, 1.2); return 0; }),
  allemande: l => ENS(l || 'Allemande: ruhig im 4/4-Takt', [['cembalo', 'r:.25 72:.25 76:.5 74:.5 72:.5 71:.5 72:.5 74:.5 76:.5 77:.5 76:.5 74:.5 72:1.5'], ['cembalo', '48:2 43:2 45:2 41:2 48:1', 0.7]], 84),
  courante: l => ENS(l || 'Courante: schnell und fließend', [['cembalo', '76:.5 74:.5 72:.5 74:.5 76:.5 77:.5 79:1 76:.5 72:.5 74:1 71:.5 72:1.5'], ['cembalo', '48:1.5 43:1.5 48:1.5 43:1.5 48:1.5', 0.7]], 150),
  sarabande: l => ENS(l || 'Sarabande: langsam, Betonung auf der 2', [['cembalo', '69:1 72:2 71:1 69:1.5 68:.5 69:1 74:2 72:1 71:2'], ['cembalo', '45:1 45+57:2 44:1 45+52:2 41:1 41+57:2 40:1 40+56:2', 0.8]], 66),
  gigue: l => ENS(l || 'Gigue: ein lustiger, springender Kehraus', [['cembalo', '67:.5 72:.5 74:.5 76:1 74:.5 72:.5 74:.5 76:.5 77:1 76:.5 74:.5 72:.5 71:.5 72:1.5'], ['cembalo', '48:1.5 48:1.5 43:1.5 43:1.5 48:1.5', 0.7]], 168),
  alberti: l => ENS(l || 'Klare Melodie mit „Alberti-Bass“', [['piano', '72:1 76:1 79:1.5 77:.5 76:1 74:1 72:2 74:1 77:1 76:1 74:.5 72:.5 71:2', 0.9], ['piano', '48:.5 55:.5 52:.5 55:.5 48:.5 55:.5 52:.5 55:.5 48:.5 53:.5 57:.5 53:.5 48:.5 55:.5 52:.5 55:.5 47:.5 55:.5 50:.5 55:.5 48:.5 55:.5 52:.5 55:.5 43:.5 55:.5 50:.5 55:.5 43:.5 53:.5 50:.5 53:.5', 0.5]], 120),
  frage: l => ENS(l || 'Frage und Antwort (Periode)', [['piano', '67:1 72:1 71:1 69:1 67:1 65:1 64:1 62:1 r:1 67:1 72:1 71:1 69:1 67:1 74:1 72:2'], ['piano', '48:2 41:2 43:2 43:2 r:1 48:2 41:2 43:2 48:2', 0.6]], 112),
  themen: l => ({ l: l || 'Zwei Themen: kräftig – und gesanglich', f: t => { const b = 60 / 126; ENS('', [['violin', '72:1 72:.5 76:.5 79:1 79:1 76:.5 79:.5 84:2'], ['cello', '48:1 48:1 48:1 48:1 48:2'], ['trumpet', '72:1 r:1 79:1 r:1 72:2', 0.5]], 126).f(t); ENS('', [['flute', '79:2 77:1 76:1 74:1.5 76:.5 74:2 72:3'], ['violin', '67:4 65:4 64:4', 0.4]], 84).f(t + 9 * b); return 9 * b + 13 * 60 / 84 + 0.6; } }),
  abschied: l => ({ l: l || 'Abschiedssinfonie: einer nach dem anderen hört auf', f: t => { const b = 60 / 100, ph = mel('72:1 71:1 69:1 71:1 72:2 r:2'), parts = [['cello', -24], ['horn', -12], ['violin', -5], ['violin', 0]]; for (let r = 0; r < 4; r++) parts.forEach(([inst, tr], k) => { if (k < r) return; ph.forEach(([m, len], j) => { if (m == null) return; const x = r * 8 + ph.slice(0, j).reduce((a, n) => a + n[1], 0); I(inst, m + tr, t + x * b, len * b * 0.9, 0.7); }); }); return 32 * b + 0.6; } }),
  leit: l => ({ l: l || 'Leitmotive: jede Figur hat ihre Melodie', f: t => { const b = 60 / 96; SQ('', 'horn', '55:1 60:1 64:1.5 67:.5 72:3', 96).f(t); SQ('', 'flute', '84:.5 83:.5 81:.5 79:.5 81:2', 96).f(t + 8 * b); SQ('', 'tuba', '43:1.5 42:.5 41:1.5 40:.5 39:3', 96).f(t + 13 * b); return 21 * b; } }),
  virtuos: l => ({ l: l || 'Virtuos: rasend schnell auf dem Klavier', f: t => { const b = 0.055; let k = 0; for (let o = 0; o < 3; o++) [48, 52, 55, 60, 64, 67, 72, 76, 79, 84].forEach((m, i) => { MT.piano(m + o * 0, t + k * b, 0.3, 0.2); k++; }); [84, 79, 76, 72, 67, 64, 60, 55, 52, 48].forEach(m => { MT.piano(m, t + k * b, 0.3, 0.2); k++; }); [36, 48, 60, 64, 67, 72].forEach(m => MT.piano(m, t + k * b + 0.1, 2, 0.35)); return k * b + 2.4; } }),
  gross: l => ({ l: l || 'Riesiges Orchester: vom leisen Anfang zum gewaltigen Höhepunkt', f: t => { const ch = [48, 55, 60, 64, 67, 72], b = 0.5; for (let i = 0; i < 10; i++) { const v = 0.1 + i * 0.1; ch.forEach((m, j) => I(j < 2 ? 'cello' : 'violin', m, t + i * b, b, v)); if (i > 3) I('horn', 60, t + i * b, b, v); if (i > 6) { I('trumpet', 72, t + i * b, b, v); I('trombone', 48, t + i * b, b, v); } P('noise', t + i * b, 0.02); I('pauke', 36, t + i * b, 0.4, v); } ch.concat([36, 79]).forEach(m => I(m < 50 ? 'tuba' : 'trumpet', m, t + 5, 2, 1.1)); I('pauke', 36, t + 5, 1.5, 1.6); P('becken', t + 5, 1.2); return 7.5; } }),
  erl: l => ({ l: l || 'Schubert: „Erlkönig“ – das galoppierende Pferd', f: t => { const b = 60 / 150 / 3; for (let i = 0; i < 48; i++) { MT.piano(67, t + i * b, b, 0.22); MT.piano(79, t + i * b, b, 0.16); } [43, 45, 46, 48, 50, 51, 50, 46, 43].forEach((m, i) => MT.piano(m, t + 24 * b + i * b, b * 1.2, 0.4)); [43, 45, 46, 48, 50, 51, 50, 46, 43].forEach((m, i) => MT.piano(m, t + 36 * b + i * b, b * 1.2, 0.4)); return 48 * b + 0.8; } }),
  ganzton: l => ({ l: l || 'Ganztonleiter: schwebend und verschwommen', f: t => { const s = [60, 62, 64, 66, 68, 70, 72], b = 0.28; s.concat(s.slice().reverse()).forEach((m, i) => { I('harp', m, t + i * b, 1.6, 0.6); }); [60, 64, 68, 72].forEach(m => I('piano', m, t + 14 * b + 0.2, 3, 0.6)); [62, 66, 70, 74].forEach(m => I('piano', m, t + 14 * b + 2.2, 3, 0.5)); return 14 * b + 5.4; } }),
  reihe: l => SQ(l || 'Eine Zwölftonreihe: alle 12 Töne, keiner doppelt', 'piano', '64:1 65:1 69:1 63:1 66:1 72:1 71:1 60:1 70:1 62:1 61:1 67:2', 80),
  minimal: l => ({ l: l || 'Minimal Music: Muster wiederholen und verschieben', f: t => { const pat = [64, 66, 71, 73, 74, 66, 64, 73, 71, 66, 74, 73], b1 = 0.16, b2 = 0.153; for (let i = 0; i < 60; i++) { I('marimba', pat[i % 12], t + i * b1, 0.2, 0.7); I('marimba', pat[i % 12], t + 1.6 + i * b2, 0.2, 0.55); } return 1.6 + 60 * b2 + 0.6; } }),
  elektro: l => ({ l: l || 'Elektronische Klänge aus dem Synthesizer', f: t => { const c = ctx(); [[110, 880, 0], [880, 220, 1.6], [220, 440, 3]].forEach(([a, z, d]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(a, t + d); o.frequency.exponentialRampToValueAtTime(z, t + d + 1.4); g.gain.setValueAtTime(0.0001, t + d); g.gain.linearRampToValueAtTime(0.08, t + d + 0.1); g.gain.linearRampToValueAtTime(0.0001, t + d + 1.5); o.connect(g); g.connect(out()); o.start(t + d); o.stop(t + d + 1.6); }); for (let i = 0; i < 8; i++) sine(mf(76 + (i % 4) * 3), t + 4.8 + i * 0.15, 0.12, 0.6); return 6.4; } }),
  cluster: l => ({ l: l || 'Ein schriller Cluster: viele Töne nebeneinander', f: t => { for (let m = 60; m <= 71; m++) MT.piano(m, t, 2.4, 0.18); [61, 66, 70].forEach((m, i) => I('violin', m + 12, t + 2.6 + i * 0.25, 1.2, 0.6)); return 4.4; } }),
  stille: l => S.silence(l || 'Hör der Stille 15 Sekunden lang zu', 15),
  song: l => ENS(l || 'Song im Stil der 1920er (Kurt Weill)', [['sax', '69:1 69:.5 72:.5 71:1 69:1 68:1.5 69:.5 71:2 72:1 71:.5 69:.5 68:1 64:1 69:4'], ['piano', '45+57+60+64:1 r:1 45+57+60+64:1 r:1 40+56+59+62:1 r:1 40+56+59+62:1 r:1 45+57+60+64:1 r:1 40+56+59+62:1 r:1 45+57+60+64:2', 0.6], ['tuba', '33:2 40:2 28:2 40:2 33:2 28:2 33:2', 0.7]], 112)
};
/* ----- Bilder und Animationen ----- */
const EPO = [['Mittelalter', '500–1400', '#7a5c3a'], ['Renaissance', '1400–1600', '#3f7d5a'], ['Barock', '1600–1750', '#b8862b'], ['Klassik', '1750–1820', '#2f6fb5'], ['Romantik', '1820–1900', '#a03a5c'], ['20. Jh.', 'ab 1900', '#555b66']];
function tl(act) {
  const w = 56; return `<svg class="th-svg mg-tl" viewBox="0 0 340 94" role="img" aria-label="Zeitstrahl der Epochen${act >= 0 ? ': ' + EPO[act][0] : ''}">` + EPO.map(([n, y, c], i) => `<g class="mg-ep" style="animation-delay:${i * 0.15}s"><rect x="${4 + i * w}" y="30" width="${w - 4}" height="26" rx="6" fill="${c}" opacity="${act < 0 || i === act ? 1 : 0.35}"/><text x="${4 + i * w + (w - 4) / 2}" y="46.5" text-anchor="middle" class="mg-tlt">${n}</text><text x="${4 + i * w + (w - 4) / 2}" y="${i % 2 ? 80 : 69}" text-anchor="middle" class="mg-tly">${y}</text></g>`).join('') +
    (act >= 0 ? `<path class="mg-pin" d="M${4 + act * w + (w - 4) / 2} 26 l-7 -12 h14z" fill="#e0457b"/>` : '') + '<path d="M2 88 H334" class="th-axis"/><path d="M330 84 l6 4 -6 4" fill="none" stroke="var(--line)" stroke-width="1.5"/></svg>';
}
/* Porträt im Stil der Zeit (gezeichnet, keine echten Bilder): o = { h: Frisur, hc: Haarfarbe, c: Kleidung, g: Brille, b: Bart, hat } */
function bust(name, years, o = {}) {
  const hc = o.hc || '#5a3a22', c = o.c || '#2f3b52', sk = '#f2d0b5';
  const hair = {
    wig: `<path d="M18 40c-6 10-4 26 2 34h10c-4-8-4-18-2-26M62 40c6 10 4 26-2 34H50c4-8 4-18 2-26" fill="${hc}"/><path d="M22 34c0-14 8-22 18-22s18 8 18 22c-4-6-10-9-18-9s-14 3-18 9z" fill="${hc}"/><circle cx="20" cy="60" r="6" fill="${hc}"/><circle cx="60" cy="60" r="6" fill="${hc}"/><circle cx="21" cy="70" r="5" fill="${hc}"/><circle cx="59" cy="70" r="5" fill="${hc}"/>`,
    rolls: `<path d="M24 34c0-13 7-20 16-20s16 7 16 20c-4-5-9-7-16-7s-12 2-16 7z" fill="${hc}"/><ellipse cx="23" cy="40" rx="4" ry="3" fill="${hc}"/><ellipse cx="23" cy="46" rx="4" ry="3" fill="${hc}"/><ellipse cx="57" cy="40" rx="4" ry="3" fill="${hc}"/><ellipse cx="57" cy="46" rx="4" ry="3" fill="${hc}"/><path d="M40 52c0 6 0 10 2 14" stroke="${hc}" stroke-width="4"/><path d="M38 60l4 2 4-2-4 4z" fill="#1d1d1d"/>`,
    wild: `<path d="M22 38c-4-6-2-12 2-14-2-6 4-12 10-10 3-5 11-5 14 0 6-2 12 4 10 10 4 2 6 8 2 14-2-8-8-12-20-12s-16 4-18 12z" fill="${hc}"/><path d="M22 38l-4 6 6-2M58 38l4 6-6-2" fill="${hc}"/>`,
    side: `<path d="M24 36c0-14 7-22 16-22s16 8 16 22c-2-6-6-10-12-11-6 4-14 5-20 11z" fill="${hc}"/><path d="M24 36c-2 6-2 12 0 16M56 36c2 6 2 12 0 16" stroke="${hc}" stroke-width="4"/>`,
    bun: `<circle cx="40" cy="14" r="7" fill="${hc}"/><path d="M24 38c0-14 7-21 16-21s16 7 16 21c-3-5-6-9-16-9s-13 4-16 9z" fill="${hc}"/><path d="M40 18v10" stroke="#fff" stroke-width=".8" opacity=".5"/>`,
    short: `<path d="M25 34c0-12 7-18 15-18s15 6 15 18c-3-4-8-6-15-6s-12 2-15 6z" fill="${hc}"/>`,
    bald: `<path d="M24 40c0-4 1-7 2-9M56 40c0-4-1-7-2-9" stroke="${hc}" stroke-width="4"/>`,
    hood: `<path d="M16 76c0-30 8-60 24-62s24 32 24 62z" fill="${hc}"/>`,
    veil: `<path d="M18 78c0-34 8-62 22-64s22 30 22 64z" fill="#1f1f24"/><path d="M27 30c2-8 7-11 13-11s11 3 13 11v14c-4 6-22 6-26 0z" fill="#fff"/>`
  }[o.h || 'short'] || '';
  const hat = { cap: `<path d="M22 26c4-10 32-10 36 0z" fill="#b8323b"/><path d="M50 20c8-10 16-8 18-2-6-2-12 0-16 6z" fill="#e8c34a"/>`, beret: `<ellipse cx="40" cy="20" rx="20" ry="6" fill="#1f1f24"/><circle cx="40" cy="15" r="2" fill="#1f1f24"/>`, crown: '' }[o.hat] || '';
  return `<figure class="th-ic mg-bust"><svg viewBox="0 0 80 92" width="96" height="110" role="img" aria-label="${esc(name)} (gezeichnet)"><path d="M10 92c2-16 14-24 30-24s28 8 30 24z" fill="${c}"/>${o.h === 'hood' ? '' : `<path d="M34 68l6 8 6-8" fill="#fff"/>`}${o.h === 'hood' || o.h === 'veil' ? hair : ''}
    <g class="mg-head"><ellipse cx="40" cy="42" rx="15" ry="17" fill="${sk}"/>${o.h !== 'hood' && o.h !== 'veil' ? hair : ''}<circle cx="34" cy="42" r="1.6" fill="#2a2d36"/><circle cx="46" cy="42" r="1.6" fill="#2a2d36"/><path d="M35 51q5 4 10 0" stroke="#a0524a" stroke-width="1.6" fill="none"/>${o.g ? '<circle cx="34" cy="42" r="4.5" fill="none" stroke="#2a2d36" stroke-width="1.2"/><circle cx="46" cy="42" r="4.5" fill="none" stroke="#2a2d36" stroke-width="1.2"/><path d="M38.5 42h3" stroke="#2a2d36" stroke-width="1.2"/>' : ''}${o.b ? `<path d="M26 46c2 14 8 18 14 18s12-4 14-18c-3 6-8 8-14 8s-11-2-14-8z" fill="${o.b}"/>` : ''}${hat}</g></svg><figcaption><b>${name}</b>${years ? '<br>' + years : ''}</figcaption></figure>`;
}
const life = st => `<ol class="mg-life">${st.map(([y, t], i) => `<li style="animation-delay:${i * 0.3}s"><b>${y}</b><span>${t}</span></li>`).join('')}</ol>`;
const works = list => `<div class="mg-works">${list.map(([t, y, g], i) => `<div style="animation-delay:${i * 0.12}s"><b>${t}</b><span>${y || ''}</span>${g ? `<i>${g}</i>` : ''}</div>`).join('')}</div>`;
const tiles = list => `<div class="mg-tiles">${list.map(([e, t], i) => `<div style="animation-delay:${i * 0.15}s"><span>${e}</span><b>${t}</b></div>`).join('')}</div>`;
const parts = (list, cols) => `<div class="mg-parts">${list.map(([t, s], i) => `<div style="background:${(cols || ['#2f6fb5', '#178a4a', '#c77406', '#a03a5c', '#6a3fa0'])[i % 5]};animation-delay:${i * 0.25}s"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</div>`).join('')}</div>`;
const terrFig = () => `<svg class="th-svg" viewBox="0 0 320 120" role="img" aria-label="Terrassendynamik: Stufen von laut und leise">${[['f', 1], ['p', 0], ['f', 1], ['p', 0], ['ff', 1.3]].map(([d, h], i) => `<g class="mg-step" style="animation-delay:${i * 0.3}s"><rect x="${10 + i * 62}" y="${100 - (20 + h * 50)}" width="56" height="${20 + h * 50}" rx="4" fill="${h ? '#b8862b' : '#e9d3a6'}"/><text x="${38 + i * 62}" y="${92}" text-anchor="middle" class="th-dynt">${d}</text></g>`).join('')}<path d="M6 104h308" class="th-axis"/></svg>`;
const soloTutti = () => row(`<figure class="th-ic">${'<svg viewBox="0 0 64 60" width="64" height="60" aria-hidden="true">' + ICON.violin + '</svg>'}<figcaption>Solo: einer</figcaption></figure>`, `<figure class="th-ic" style="width:auto"><div class="mg-many">${Array(6).fill('<svg viewBox="0 0 64 60" width="34" height="32" aria-hidden="true">' + ICON.violin + '</svg>').join('')}</div><figcaption>Tutti: alle</figcaption></figure>`);
const fugueFig = n => `<svg class="th-svg" viewBox="0 0 320 ${30 + (n || 3) * 28}" role="img" aria-label="Fuge: Stimmen setzen nacheinander mit dem Thema ein">${['Sopran', 'Alt', 'Bass', 'Tenor'].slice(0, n || 3).map((v, i) => `<text x="4" y="${34 + i * 28}" class="th-lab2">${v}</text><rect class="mg-grow" style="animation-delay:${i * 1.2}s" x="${60 + i * 70}" y="${20 + i * 28}" width="${260 - i * 70}" height="18" rx="6" fill="${['#b8862b', '#2f6fb5', '#a03a5c', '#178a4a'][i]}"/><rect class="mg-grow" style="animation-delay:${i * 1.2}s" x="${60 + i * 70}" y="${20 + i * 28}" width="64" height="18" rx="6" fill="#000" opacity=".25"/><text x="${66 + i * 70}" y="${33 + i * 28}" class="mg-tlt" text-anchor="start">Thema</text>`).join('')}</svg>`;
const stageFig = (who) => `<svg class="th-svg mg-stage" viewBox="0 0 320 170" role="img" aria-label="Opernbühne mit Vorhang"><rect x="10" y="10" width="300" height="150" rx="6" fill="#2a1d24"/><rect x="24" y="24" width="272" height="112" fill="#3c4f7a"/><circle cx="250" cy="52" r="14" fill="#f7e9a8"/><path d="M24 136h272v14H24z" fill="#6b4a2b"/><g class="mg-singer"><circle cx="160" cy="82" r="10" fill="#f2d0b5"/><path d="M146 136c0-30 6-42 14-42s14 12 14 42z" fill="${who || '#e0457b'}"/><path d="M174 104l16-12" stroke="#f2d0b5" stroke-width="4" stroke-linecap="round"/></g><g class="th-notes"><text x="196" y="80">♪</text><text x="210" y="66">♫</text></g><path class="mg-curL" d="M24 24h140v112c-30-10-60-4-140 0z" fill="#a3213a"/><path class="mg-curR" d="M296 24H156v112c30-10 60-4 140 0z" fill="#a3213a"/><path d="M10 10h300v16H10z" fill="#7d1a2d"/></svg>`;
const riverFig = () => `<svg class="th-svg" viewBox="0 0 320 120" role="img" aria-label="Zwei Quellen werden zu einem großen Fluss"><path d="M0 100 Q60 80 120 92 T220 80 T320 70" fill="none" stroke="#9bc4ea" stroke-width="22" stroke-linecap="round"/><path class="mg-flow" d="M0 100 Q60 80 120 92 T220 80 T320 70" fill="none" stroke="#2f6fb5" stroke-width="4" stroke-dasharray="14 18"/><path class="mg-flow" d="M20 20 Q40 50 70 60 T120 92" fill="none" stroke="#2f6fb5" stroke-width="3" stroke-dasharray="8 10"/><path class="mg-flow" d="M10 60 Q40 70 60 80 T120 92" fill="none" stroke="#2f6fb5" stroke-width="3" stroke-dasharray="8 10"/><path d="M240 60l10-20 10 20zM262 60l8-14 8 14z" fill="#7a5c3a"/><rect x="250" y="40" width="4" height="20" fill="#7a5c3a"/></svg>`;
const sunFig = () => `<svg class="th-svg" viewBox="0 0 320 130" role="img" aria-label="Sonnenaufgang"><rect width="320" height="130" fill="#fbe7c6"/><circle class="mg-sun" cx="160" cy="130" r="34" fill="#f2b632"/><path d="M0 100 Q80 70 160 96 T320 90 V130 H0z" fill="#3f7d5a"/><path d="M0 116 Q100 96 200 114 T320 110 V130 H0z" fill="#2f5e44"/></svg>`;
const nightFig = () => `<svg class="th-svg" viewBox="0 0 320 130" role="img" aria-label="Mondnacht im Wald"><rect width="320" height="130" fill="#1f2a48"/><circle cx="250" cy="34" r="16" fill="#f7e9a8"/><circle cx="257" cy="30" r="14" fill="#1f2a48"/>${[[40, 20], [90, 40], [140, 16], [190, 30], [300, 60], [60, 60]].map(([x, y], i) => `<circle class="mg-star" style="animation-delay:${i * 0.4}s" cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join('')}<path d="M0 130V96l14-30 14 30 10-40 14 40 12-28 12 28 16-46 16 46V130z M200 130V100l12-26 12 26 12-36 14 36 12-24 14 24 12-34 12 34 20-10V130z" fill="#0e1528"/></svg>`;
const castleFig = () => `<svg class="th-svg" viewBox="0 0 320 140" role="img" aria-label="Burg mit wehender Fahne"><rect width="320" height="140" fill="#dfeaf5"/><path d="M60 140V60h20v-12h10v12h20v-12h10v12h20v80zM180 140V70h16v-10h10v10h16v-10h10v10h16v70z" fill="#9aa3b2"/><rect x="100" y="30" width="40" height="110" fill="#7e8796"/><path d="M100 30h8v-8h8v8h8v-8h8v8h8" stroke="#7e8796" stroke-width="0" fill="#7e8796"/><rect x="112" y="100" width="16" height="40" rx="8" fill="#4a3424"/><path d="M120 30V6" stroke="#4a3424" stroke-width="2"/><path class="mg-flag" d="M121 6h22l-6 6 6 6h-22z" fill="#b8323b"/></svg>`;
const pressFig = () => `<svg class="th-svg" viewBox="0 0 320 140" role="img" aria-label="Druckerpresse druckt Notenblätter"><rect x="70" y="20" width="12" height="110" fill="#6b4a2b"/><rect x="238" y="20" width="12" height="110" fill="#6b4a2b"/><rect x="70" y="16" width="180" height="14" fill="#7d5733"/><path d="M160 30v30" stroke="#444" stroke-width="6"/><rect class="mg-press" x="120" y="56" width="80" height="14" fill="#555"/><rect x="100" y="96" width="120" height="10" fill="#7d5733"/><g class="mg-sheet"><rect x="122" y="80" width="76" height="16" fill="#fff" stroke="#bbb"/>${[84, 88, 92].map(y => `<path d="M126 ${y}h68" stroke="#999" stroke-width=".7"/>`).join('')}</g><path d="M40 130h240" class="th-axis"/></svg>`;
const vinylFig = () => `<svg class="th-svg" viewBox="0 0 320 130" role="img" aria-label="Schallplatte dreht sich"><g class="mg-spin" style="transform-origin:90px 65px"><circle cx="90" cy="65" r="56" fill="#1d1d1d"/>${[48, 40, 32].map(r => `<circle cx="90" cy="65" r="${r}" fill="none" stroke="#3a3a3a"/>`).join('')}<circle cx="90" cy="65" r="16" fill="#e0457b"/><circle cx="90" cy="65" r="2.5" fill="#fff"/><path d="M90 20a45 45 0 0 1 30 12" stroke="#666" stroke-width="2" fill="none"/></g><path d="M170 30l40 30" stroke="#9aa3b2" stroke-width="4"/><g class="th-notes"><text x="200" y="40">♪</text><text x="230" y="60">♫</text></g><rect x="240" y="40" width="60" height="60" rx="10" fill="#2f6fb5"/><path d="M262 58v24l18-12z" fill="#fff"/></svg>`;
const quartet = () => row(icon('violin', '1. Violine'), icon('violin', '2. Violine'), icon('violin', 'Bratsche'), `<figure class="th-ic"><svg viewBox="0 0 64 60" width="70" height="72" aria-hidden="true">${ICON.violin}</svg><figcaption>Violoncello</figcaption></figure>`);
const kbMark = (ms, col) => keyboard({ from: 60, to: 74, ww: 20, wh: 80, mark: Object.fromEntries(ms.map(m => [m, col || '#8a5a2b'])) });
const clockRow = () => `<svg class="th-svg" viewBox="0 0 200 200" role="img" aria-label="Zwölftonreihe als Kreis"><circle cx="100" cy="100" r="80" fill="none" stroke="var(--line)" stroke-width="2"/>${['e', 'f', 'a', 'dis', 'fis', 'c', 'h', 'c', 'b', 'd', 'cis', 'g'].map((n, i) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2, x = 100 + Math.cos(a) * 80, y = 100 + Math.sin(a) * 80; return `<g class="mg-step" style="animation-delay:${i * 0.2}s"><circle cx="${x}" cy="${y}" r="13" fill="#8a5a2b"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="mg-tlt">${i + 1}</text></g>`; }).join('')}<text x="100" y="106" text-anchor="middle" class="th-lab2">12 Töne</text></svg>`;
const phaseFig = () => `<svg class="th-svg" viewBox="0 0 320 120" role="img" aria-label="Zwei gleiche Muster laufen auseinander"><circle cx="100" cy="60" r="40" fill="none" stroke="var(--line)" stroke-width="2"/><circle cx="220" cy="60" r="40" fill="none" stroke="var(--line)" stroke-width="2"/><g class="mg-rot1" style="transform-origin:100px 60px"><circle cx="100" cy="20" r="9" fill="#2f6fb5"/></g><g class="mg-rot2" style="transform-origin:220px 60px"><circle cx="220" cy="20" r="9" fill="#e0457b"/></g><text x="100" y="116" text-anchor="middle" class="th-lab">Spieler 1</text><text x="220" y="116" text-anchor="middle" class="th-lab">Spieler 2 (etwas schneller)</text></svg>`;
const stopFig = () => `<svg class="th-svg" viewBox="0 0 320 130" role="img" aria-label="Flügel mit geschlossenem Deckel und Stoppuhr"><path d="M30 90h150c30 0 50-10 50-30s-30-30-60-30H30z" fill="#2a2d36"/><rect x="40" y="90" width="6" height="30" fill="#2a2d36"/><rect x="200" y="74" width="6" height="46" fill="#2a2d36"/><circle cx="270" cy="70" r="30" fill="#fff" stroke="#2a2d36" stroke-width="3"/><path class="mg-hand" d="M270 70V46" stroke="#e0457b" stroke-width="3" stroke-linecap="round" style="transform-origin:270px 70px"/><text x="270" y="118" text-anchor="middle" class="th-lab2">4′33″</text></svg>`;
const paintFig = () => `<svg class="th-svg" viewBox="0 0 320 130" role="img" aria-label="Verschwommenes Bild wie im Impressionismus"><defs><filter id="mgBlur"><feGaussianBlur stdDeviation="3"/></filter></defs><rect width="320" height="130" fill="#cfe3f2"/><g filter="url(#mgBlur)">${[[60, 40, '#f2b632'], [120, 70, '#7fb3d9'], [200, 50, '#e8a0b4'], [260, 80, '#9bc48a'], [90, 95, '#5d8fc4'], [170, 100, '#f7d27a']].map(([x, y, c], i) => `<circle class="mg-dab" style="animation-delay:${i * 0.4}s" cx="${x}" cy="${y}" r="26" fill="${c}"/>`).join('')}</g><path d="M0 104 Q80 92 160 104 T320 100" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/></svg>`;
const screamFig = () => `<svg class="th-svg" viewBox="0 0 320 130" role="img" aria-label="Expressionismus: verzerrte Linien und starke Farben"><rect width="320" height="130" fill="#f08a24"/><path class="mg-wave" d="M0 30 Q40 10 80 34 T160 30 T240 36 T320 26" stroke="#b8323b" stroke-width="10" fill="none"/><path class="mg-wave" d="M0 60 Q40 40 80 64 T160 58 T240 66 T320 54" stroke="#2f3b8a" stroke-width="10" fill="none" style="animation-delay:.3s"/><ellipse cx="160" cy="96" rx="16" ry="22" fill="#e9d6a8"/><ellipse cx="160" cy="102" rx="5" ry="8" fill="#2a1d24"/><circle cx="154" cy="90" r="2.5" fill="#2a1d24"/><circle cx="166" cy="90" r="2.5" fill="#2a1d24"/></svg>`;
const MG_ICON = {
  lute: '<ellipse cx="26" cy="40" rx="16" ry="14" fill="#c97a3a"/><circle cx="26" cy="40" r="4" fill="#3b2412"/><path d="M36 30L56 8l4 4-20 22" fill="#8a5225"/><path d="M54 10l6-6" stroke="#3b2412" stroke-width="3"/>',
  harp: '<path d="M14 54L16 8c14 0 30 14 34 30l4 16z" fill="none" stroke="#b8862b" stroke-width="5" stroke-linejoin="round"/><g stroke="#9aa3b2" stroke-width="1"><path d="M20 14v38M26 16v36M32 20v32M38 26v26M44 34v18"/></g>',
  organ: '<rect x="6" y="40" width="52" height="16" rx="2" fill="#7d5733"/><g fill="#c7cfdb">' + [8, 16, 24, 32, 40, 48].map((x, i) => `<rect x="${x}" y="${30 - [8, 14, 20, 20, 14, 8][i]}" width="6" height="${12 + [8, 14, 20, 20, 14, 8][i]}" rx="3"/>`).join('') + '</g>',
  cembalo: '<path d="M4 24h40c10 0 16 6 16 14v8H4z" fill="#b4532a"/><rect x="4" y="42" width="40" height="8" fill="#fff" stroke="#2a2d36"/><g fill="#2a2d36"><rect x="9" y="42" width="2" height="5"/><rect x="15" y="42" width="2" height="5"/><rect x="24" y="42" width="2" height="5"/><rect x="30" y="42" width="2" height="5"/><rect x="36" y="42" width="2" height="5"/></g><path d="M8 50v8M52 50v8" stroke="#2a2d36" stroke-width="2"/>',
  recorder: '<rect x="29" y="4" width="7" height="52" rx="3" fill="#c97a3a"/><g fill="#3b2412"><circle cx="32.5" cy="20" r="1.6"/><circle cx="32.5" cy="27" r="1.6"/><circle cx="32.5" cy="34" r="1.6"/><circle cx="32.5" cy="41" r="1.6"/></g>',
  book: '<path d="M6 12h22c3 0 4 2 4 4v38c0-2-1-4-4-4H6zM58 12H36c-3 0-4 2-4 4v38c0-2 1-4 4-4h22z" fill="#fff" stroke="#7a5c3a" stroke-width="2"/><g stroke="#7a5c3a" stroke-width="1"><path d="M10 22h16M10 28h16M10 34h16M38 22h16M38 28h16M38 34h16"/></g>',
  synth: '<rect x="4" y="22" width="56" height="26" rx="3" fill="#2a2d36"/><g fill="#e2b444"><circle cx="12" cy="30" r="3"/><circle cx="22" cy="30" r="3"/><circle cx="32" cy="30" r="3"/></g><rect x="6" y="38" width="52" height="8" fill="#fff"/><path d="M40 30q4-6 8 0t8 0" stroke="#7fd1ff" stroke-width="2" fill="none"/>'
};
Object.assign(ICON, MG_ICON);
const ytx = (...a) => a; /* [Beschriftung, Suchbegriff] */
const MG_CSS = `
#v-mg{--th-c:#8a5a2b}
#v-mg .mg-tlt{font:800 8px Nunito,sans-serif;fill:#fff}#v-mg .mg-tly{font:700 9px Nunito,sans-serif;fill:var(--mut)}
#v-mg .mg-ep{animation:thPop .5s backwards}#v-mg .mg-pin{animation:mgBob 1.2s ease-in-out infinite}@keyframes mgBob{50%{transform:translateY(-4px)}}
#v-mg .mg-bust{width:120px}#v-mg .mg-bust figcaption{max-width:120px;color:var(--ink)}#v-mg .mg-bust figcaption b{font-size:14px}
#v-mg .mg-head{animation:mgNod 4s ease-in-out infinite;transform-origin:40px 60px}@keyframes mgNod{0%,100%{transform:rotate(0)}30%{transform:rotate(-4deg)}60%{transform:rotate(3deg)}}
#v-mg .mg-life{list-style:none;margin:0;padding:0 0 0 18px;border-left:4px solid var(--th-c);display:grid;gap:8px;width:100%;max-width:420px}
#v-mg .mg-life li{position:relative;display:grid;grid-template-columns:62px 1fr;gap:8px;animation:mgSlide .5s backwards}#v-mg .mg-life li::before{content:'';position:absolute;left:-27px;top:4px;width:14px;height:14px;border-radius:50%;background:var(--card);border:4px solid var(--th-c)}
#v-mg .mg-life b{color:var(--th-c)}@keyframes mgSlide{from{opacity:0;transform:translateX(-12px)}}
#v-mg .mg-works{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px;width:100%}
#v-mg .mg-works div{border:2px solid var(--line);border-top:6px solid var(--th-c);border-radius:12px;padding:8px 10px;display:grid;gap:2px;animation:thPop .45s backwards;background:var(--card)}
#v-mg .mg-works b{overflow-wrap:anywhere;-webkit-hyphens:auto;hyphens:auto}#v-mg .mg-works span{color:var(--mut);font-size:13px}#v-mg .mg-works i{font-style:normal;font-size:12px;font-weight:800;color:var(--th-c)}
#v-mg .mg-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,96px),1fr));gap:8px;width:100%}#v-mg .mg-tiles div{border:2px solid var(--line);border-radius:12px;padding:8px;display:grid;justify-items:center;gap:4px;text-align:center;animation:thPop .45s backwards}#v-mg .mg-tiles span{font-size:30px;line-height:1}#v-mg .mg-tiles b{font-size:13px;line-height:1.2;overflow-wrap:anywhere;hyphens:auto}
#v-mg .mg-parts{display:flex;flex-wrap:wrap;gap:6px;width:100%}#v-mg .mg-parts div{flex:1 1 110px;color:#fff;border-radius:10px;padding:10px;display:grid;gap:2px;animation:thPop .5s backwards}#v-mg .mg-parts span{font-size:13px;opacity:.95}
#v-mg .mg-step{animation:thPop .5s backwards;transform-box:fill-box;transform-origin:bottom}
#v-mg .mg-many{display:grid;grid-template-columns:repeat(3,34px);gap:2px}
#v-mg .mg-grow{transform-box:fill-box;transform-origin:left;animation:mgGrow 1.4s ease-out backwards}@keyframes mgGrow{from{transform:scaleX(0)}}
#v-mg .mg-curL{animation:mgCurL 3s ease-in-out infinite alternate}#v-mg .mg-curR{animation:mgCurR 3s ease-in-out infinite alternate}@keyframes mgCurL{0%,15%{transform:translateX(0)}85%,100%{transform:translateX(-118px)}}@keyframes mgCurR{0%,15%{transform:translateX(0)}85%,100%{transform:translateX(118px)}}
#v-mg .mg-singer{animation:mgNod 2.5s ease-in-out infinite;transform-origin:160px 136px}
#v-mg .mg-flow{animation:mgFlow 1.6s linear infinite}@keyframes mgFlow{to{stroke-dashoffset:-32}}
#v-mg .mg-sun{animation:mgSun 5s ease-out infinite}@keyframes mgSun{from{transform:translateY(30px)}to{transform:translateY(-70px)}}
#v-mg .mg-star{animation:mgTw 1.6s ease-in-out infinite alternate}@keyframes mgTw{to{opacity:.2}}
#v-mg .mg-flag{animation:mgFlag .8s ease-in-out infinite alternate;transform-origin:121px 12px}@keyframes mgFlag{to{transform:skewY(6deg) scaleX(.9)}}
#v-mg .mg-press{animation:mgPress 2s ease-in-out infinite}@keyframes mgPress{50%{transform:translateY(22px)}}#v-mg .mg-sheet{animation:mgSheet 4s linear infinite}@keyframes mgSheet{0%,40%{transform:translateX(0)}100%{transform:translateX(130px);opacity:0}}
#v-mg .mg-spin{animation:mgSpin 2.4s linear infinite}@keyframes mgSpin{to{transform:rotate(360deg)}}
#v-mg .mg-rot1{animation:mgSpin 3s linear infinite}#v-mg .mg-rot2{animation:mgSpin 2.8s linear infinite}#v-mg .mg-hand{animation:mgSpin 8s linear infinite}
#v-mg .mg-dab{animation:mgDab 3s ease-in-out infinite alternate}@keyframes mgDab{to{transform:translate(6px,-4px) scale(1.08)}}
#v-mg .mg-wave{animation:mgWave 2s ease-in-out infinite alternate}@keyframes mgWave{to{transform:translateY(8px)}}
#v-mg .th-ytn{display:block;color:var(--mut);font-size:13px;margin-top:6px}#v-mg .th-yt a{text-decoration:none}
@media (prefers-reduced-motion:reduce){#v-mg *{animation:none!important}}
`;
/* Lektion bauen: pages() = [{ h, x, fig, snd, yt }], quiz = [[Frage, [richtig, falsch, …], Erklärung?], …], m = Zuordnen-Paare */
const ML = (id, pages, quiz, m) => { LESSONS[id] = () => ({ t: MG_T[id], pages: pages().map(pg => Object.assign({ snd: [], fig: '' }, pg)), quiz: quiz.map(q => Array.isArray(q) ? { q: q[0], o: q[1], a: 0, w: q[2] || '' } : q).concat(m ? [{ q: 'Ordne richtig zu:', m }] : []) }); };
const EPS = () => [['Mittelalter', MGS.chantB('Anhören')], ['Barock', MGS.tocc('Anhören')], ['Klassik', MGS.nacht('Anhören')], ['Romantik', MGS.moldau('Anhören')]];

/* ---------- 5. Klasse: Zeitreise, Überlieferung, Mittelalter, Renaissance ---------- */
ML('lg1', () => [
  { h: 'Was ist Musikgeschichte?', x: p('Musik gibt es, seit es Menschen gibt. Doch sie hat nicht immer gleich geklungen.', 'Musik vor 800 Jahren klingt ganz anders als Musik von heute. Die Menschen hatten andere Instrumente, andere Feste und einen anderen Alltag.', 'In der <b>Musikgeschichte</b> schauen wir uns an, wie sich Musik über die Jahrhunderte verändert hat. Wir lernen die wichtigsten Komponistinnen und Komponisten und ihre berühmtesten Werke kennen.'), fig: tl(-1), snd: [MGS.chantB('Musik vor 1000 Jahren'), MGS.ode('Musik vor 200 Jahren')] },
  { h: 'Die Epochen', x: p('Damit man sich besser zurechtfindet, teilt man die Musikgeschichte in <b>Epochen</b> ein. Eine Epoche ist ein Zeitabschnitt, in dem Musik ähnliche Merkmale hat.', 'Die wichtigsten Epochen heißen <b>Mittelalter, Renaissance, Barock, Klassik und Romantik</b>. Danach folgt die Musik des 20. Jahrhunderts bis heute.', 'Die Grenzen sind nicht ganz scharf, denn Musik ändert sich langsam. Die Jahreszahlen sind deshalb nur ungefähre Wegweiser.') + box('Merke: Mittelalter → Renaissance → Barock → Klassik → Romantik → 20. Jahrhundert'), fig: tl(2) },
  { h: 'Musik und Bilder', x: p('Jede Epoche hat ihre eigene Kleidung, ihre eigenen Häuser und ihre eigene Kunst. Darum kann man Musik oft gut zu Bildern ihrer Zeit zuordnen.', 'Im Mittelalter waren Klöster, Kirchen und Burgen wichtig. Im Barock bauten Könige prachtvolle Schlösser mit Gold und Spiegeln.', 'In der Romantik malten Künstler gern Wälder, Berge und den Mond. Auch die Musik dieser Zeit erzählt oft von der Natur.'), fig: row(`<figure class="th-ic" style="width:150px">${churchFig()}<figcaption>Kirche im Mittelalter</figcaption></figure>`, `<figure class="th-ic" style="width:150px">${nightFig()}<figcaption>Mondnacht in der Romantik</figcaption></figure>`), snd: [MGS.chantB('Klingt wie eine Kirche'), MGS.moldau('Klingt wie ein Fluss in der Natur')] },
  { h: 'Wie Komponisten lebten', x: p('Ein <b>Komponist</b> erfindet Musik und schreibt sie auf. Früher arbeiteten Komponisten oft für die Kirche oder für einen Fürsten.', 'Später verdienten sie ihr Geld mit Konzerten, mit Unterricht oder mit dem Verkauf ihrer Noten. Wer die Lebensgeschichte eines Komponisten kennt, versteht seine Musik besser.', 'In den nächsten Lektionen reisen wir Schritt für Schritt durch die Zeit. Steig ein in die Zeitmaschine!'), fig: row(bust('Mönch', 'Mittelalter', { h: 'hood', hc: '#6b4a2b', c: '#6b4a2b' }), bust('Hofkomponist', 'Barock', { h: 'wig', hc: '#e8e2d5', c: '#5a2d6e' }), bust('Freier Künstler', 'Romantik', { h: 'wild', hc: '#3b2a20', c: '#24324f' })) }
], [
  ['Was ist eine Epoche?', ['ein Zeitabschnitt mit ähnlicher Musik', 'ein Musikinstrument', 'ein schneller Tanz'], 'Eine Epoche ist ein Zeitabschnitt, in dem Musik ähnliche Merkmale hat.'],
  ['Welche Epoche kommt zuerst?', ['Mittelalter', 'Barock', 'Romantik']],
  ['Welche Epoche kommt nach dem Barock?', ['Klassik', 'Renaissance', 'Mittelalter']],
  ['Welche Reihenfolge stimmt?', ['Renaissance – Barock – Klassik', 'Klassik – Barock – Renaissance', 'Barock – Renaissance – Romantik']],
  ['Für wen arbeiteten Komponisten früher oft?', ['für die Kirche oder einen Fürsten', 'für das Fernsehen', 'für eine Plattenfirma']],
  ['Was macht ein Komponist?', ['Er erfindet Musik und schreibt sie auf.', 'Er baut Instrumente.', 'Er verkauft Konzertkarten.']],
  ['Welche Bilder malte man gern in der Romantik?', ['Wälder, Berge und den Mond', 'Autos und Flugzeuge', 'nur Könige']]
], [['Mittelalter', 'ab etwa 500'], ['Barock', '1600–1750'], ['Romantik', '1820–1900']]);
EXF.lg1 = () => [
  [X.drill('Hör zu: alt oder neu? Aus welcher Epoche klingt das?', G.which('Aus welcher Epoche klingt das?', EPS().filter((x, i) => i === 0 || i === 2)), 3)],
  [X.pick('Was kommt nach der Renaissance?', ['Barock', 'Mittelalter', 'Romantik'], 0, 'Die Reihenfolge: Mittelalter, Renaissance, Barock, Klassik, Romantik.')],
  [X.drill('Welches Bild passt zur Musik?', () => { const i = rnd(2); return { q: 'Welches Bild passt zur Musik?', snd: i ? MGS.moldau('Anhören') : MGS.chantB('Anhören'), o: ['Kirche mit Mönchen', 'Fluss in der Natur'], a: i, w: i ? 'Ein fließendes Orchester – wie ein Fluss in der Romantik.' : 'Einstimmiger Gesang mit Hall – wie im Kloster.' }; }, 3)],
  [X.do('Frag deine Eltern oder Großeltern: Welche Musik haben sie gehört, als sie so alt waren wie du? Auch das ist schon Musikgeschichte!')]
];

ML('lg2', () => [
  { h: 'Vorsingen und nachsingen', x: p('Lange Zeit gab es keine Notenschrift. Lieder wurden <b>mündlich überliefert</b>: Einer sang vor, die anderen sangen nach.', 'So lernten Kinder die Lieder ihrer Eltern und Großeltern. Viele Volkslieder sind auf diese Weise Hunderte Jahre alt geworden.', 'Dabei veränderten sich die Lieder oft ein wenig, weil sich jeder etwas anders erinnerte. Auch heute lernen viele Menschen Lieder nur nach Gehör.'), fig: row(icon('voice', 'vorsingen'), icon('voice', 'nachsingen')), snd: [SQ('Vorsingen', 'voice', '67:1 64:1 67:1 64:1 65:1 67:1 69:2', 96)] },
  { h: 'Die Notenschrift entsteht', x: p('Mönche im Mittelalter schrieben ab etwa 800 kleine Zeichen über den Text: die <b>Neumen</b>. Sie zeigten nur ungefähr, wohin die Melodie geht.', 'Um 1000 zog <b>Guido von Arezzo</b> Linien, damit man die genaue Tonhöhe sieht. Erst mit vier, später mit fünf Linien entstand nach und nach die Notenzeile, wie wir sie kennen.', 'An der Schrift kann man darum erkennen, wie alt ein Notenblatt ungefähr ist. Mehr dazu findest du in der Theorie-Lektion „Die Geschichte der Notenschrift“.'), fig: staff({ w: 320, lines: 4, notes: [{ s: 0 }, { s: 2 }, { s: 3 }, { s: 4 }, { s: 3 }, { s: 2 }].map(n => ({ ...n, d: 'q', up: true })), cls: 'th-square', aria: 'alte Notenschrift mit vier Linien' }), snd: [MGS.kyrie()] },
  { h: 'Der Notendruck', x: p('Früher musste jedes Notenblatt mit der Hand abgeschrieben werden. Das dauerte Wochen und war sehr teuer.', 'Um 1450 erfand <b>Johannes Gutenberg</b> den Buchdruck mit beweglichen Buchstaben. Ab etwa 1500 konnte man auch Noten drucken.', 'Jetzt verbreitete sich Musik viel schneller in ganz Europa. Auch Bürger konnten nun Noten kaufen und zu Hause musizieren.'), fig: pressFig() },
  { h: 'Von der Schallplatte bis zur Cloud', x: p('1877 erfand Thomas Edison den <b>Phonographen</b>. Zum ersten Mal konnte man Musik aufnehmen und wieder abspielen.', 'Danach kamen Schallplatte, Kassette und CD. Heute hören die meisten Menschen Musik über <b>Streaming</b> aus dem Internet oder speichern sie in einer <b>Cloud</b>.', 'Seit es Tonträger gibt, können wir sogar hören, wie berühmte Musiker vor 100 Jahren gespielt haben. Musik ist heute fast überall und jederzeit verfügbar.') + box('Überlieferung: mündlich → Notenschrift → Notendruck → Tonträger → Streaming und Cloud'), fig: vinylFig() + tiles([['📜', 'Noten&shy;handschrift'], ['💿', 'Schallplatte und CD'], ['📼', 'Kassette'], ['☁️', 'Cloud und Streaming']]) }
], [
  ['Was bedeutet „mündlich überliefert“?', ['vorsingen und nachsingen, ohne Noten', 'aus dem Internet laden', 'von einer CD abspielen']],
  ['Wer zog um 1000 Linien für die Tonhöhe?', ['Guido von Arezzo', 'Thomas Edison', 'Johannes Gutenberg']],
  ['Wer erfand um 1450 den Buchdruck?', ['Johannes Gutenberg', 'Guido von Arezzo', 'Ludwig van Beethoven']],
  ['Was erfand Thomas Edison 1877?', ['den Phonographen zum Aufnehmen', 'die Notenschrift', 'die Orgel']],
  ['Welche Reihenfolge stimmt?', ['Schallplatte – Kassette – CD – Streaming', 'Streaming – CD – Schallplatte – Kassette', 'CD – Schallplatte – Streaming – Kassette']],
  ['Warum veränderten sich Lieder bei der mündlichen Überlieferung?', ['Jeder erinnerte sich etwas anders.', 'Die Noten waren falsch gedruckt.', 'Die CDs waren kaputt.']],
  ['Was waren die Neumen?', ['kleine Zeichen über dem Text', 'eine Art Trommel', 'die ersten Schallplatten']]
], [['Neumen', 'ab etwa 800'], ['Notendruck', 'ab etwa 1500'], ['Phonograph', '1877']]);
EXF.lg2 = () => [
  [X.echo(SQ('Vorsingen', 'voice', '67:1 64:1 67:1 64:1 65:1 67:1 69:2', 96), 'Hör gut zu und sing nach – genau wie früher, ganz ohne Noten.')],
  [X.do('Spielt „Stille Post“ mit einer kurzen Melodie: Einer summt sie dem Nächsten ins Ohr. Klingt sie am Ende noch gleich? So veränderten sich Lieder früher.')],
  [X.pick('Was wurde durch den Notendruck einfacher?', ['Musik verbreitete sich schneller und billiger', 'Man konnte Musik aufnehmen', 'Man brauchte keine Instrumente mehr'], 0)],
  [X.drill('Bring in die richtige Reihenfolge: Was kam zuerst?', () => { const L = [['Neumen', 'Schallplatte'], ['Notendruck', 'CD'], ['Schallplatte', 'Streaming'], ['Notenhandschrift', 'Notendruck'], ['Kassette', 'Cloud']], x = pick(L); return { q: 'Was kam zuerst?', o: [x[0], x[1]], a: 0, mix: true, w: x[0] + ' war früher.' }; }, 4)]
];

ML('lg3', () => [
  { h: 'Das Mittelalter', x: p('Das <b>Mittelalter</b> dauerte ungefähr von 500 bis 1400, also fast tausend Jahre. Die meisten Menschen waren Bauern und konnten weder lesen noch schreiben.', 'Die Kirche war sehr mächtig und bestimmte das Leben der Menschen. Bildung gab es vor allem in den <b>Klöstern</b>.', 'Dort lebten Mönche und Nonnen, die beteten, arbeiteten und sehr viel sangen.'), fig: tl(0) + `<div class="th-fig" style="max-width:220px">${churchFig()}</div>` },
  { h: 'Der Gregorianische Choral', x: p('Im Gottesdienst sangen die Mönche den <b>Gregorianischen Choral</b>. Er ist nach Papst Gregor dem Großen benannt.', 'Der Choral ist <b>einstimmig</b>: Alle singen dieselbe Melodie, ohne Instrumente. Der Text ist lateinisch, und der Rhythmus folgt der Sprache, nicht einem Takt.', 'In den hohen Steinkirchen klang der Gesang mit viel Hall sehr feierlich.') + box('Gregorianik: einstimmig – ohne Instrumente – Latein – freier Rhythmus'), fig: row(bust('Mönch', 'singt den Choral', { h: 'hood', hc: '#3b2a20', c: '#3b2a20' }), icon('book', 'Chorbuch')), snd: [MGS.chantB(), MGS.kyrie()], yt: [ytx('Gregorianischer Choral', 'Gregorian chant Benedictine monks Kyrie')] },
  { h: 'Hildegard von Bingen', x: p('<b>Hildegard von Bingen</b> lebte von 1098 bis 1179. Schon als Kind kam sie ins Kloster, später wurde sie Äbtissin und gründete eigene Klöster am Rhein.', 'Sie war eine der klügsten Frauen ihrer Zeit: Sie schrieb Bücher über Heilkräuter, Medizin und den Glauben und beriet sogar Kaiser und Päpste.', 'Sie komponierte rund 70 Gesänge für ihre Nonnen. Ihre Melodien springen weit nach oben und klingen sehr ausdrucksvoll.'), fig: row(bust('Hildegard von Bingen', '1098–1179', { h: 'veil', c: '#1f1f24' })) + life([['1098', 'geboren in Bermersheim'], ['1112', 'Eintritt ins Kloster'], ['1150', 'gründet das Kloster Rupertsberg bei Bingen'], ['1179', 'gestorben']]), snd: [MGS.hilde()], yt: [ytx('Hildegard: O virtus Sapientiae', 'Hildegard von Bingen O virtus Sapientiae'), ytx('Hildegard: Ordo virtutum', 'Hildegard von Bingen Ordo Virtutum')] },
  { h: 'Mehrstimmigkeit beginnt', x: p('Um 900 begannen Sänger, zur Choralmelodie eine <b>zweite Stimme</b> zu singen. Diese frühe Mehrstimmigkeit heißt <b>Organum</b>.', 'Später, um 1200, schrieben Musiker an der Kathedrale Notre-Dame in Paris schon Stücke für drei und vier Stimmen. Der berühmteste von ihnen hieß <b>Perotin</b>.', 'Aus dieser Idee entwickelte sich die mehrstimmige Musik, die wir heute kennen.'), fig: fugueFig(2), snd: [MGS.chantB('einstimmig'), MGS.organum('zweistimmig (Organum)')], yt: [ytx('Perotin: Viderunt omnes', 'Perotin Viderunt omnes Hilliard Ensemble')] }
], [
  ['Wann war ungefähr das Mittelalter?', ['von 500 bis 1400', 'von 1600 bis 1750', 'von 1820 bis 1900']],
  ['Wie klingt der Gregorianische Choral?', ['einstimmig und ohne Instrumente', 'mit Schlagzeug und Gitarre', 'vierstimmig mit Orchester']],
  ['In welcher Sprache wurde der Choral gesungen?', ['Latein', 'Englisch', 'Italienisch']],
  ['Wer war Hildegard von Bingen?', ['eine Äbtissin, Ärztin und Komponistin', 'eine Königin von Frankreich', 'eine Opernsängerin']],
  ['Was ist ein Organum?', ['eine frühe Form der Mehrstimmigkeit', 'eine kleine Orgel', 'ein Tanz der Ritter']],
  ['Wo gab es im Mittelalter vor allem Bildung?', ['in den Klöstern', 'in den Schulen jedes Dorfes', 'im Theater']],
  ['Wofür ist Perotin bekannt?', ['frühe vierstimmige Musik in Notre-Dame', 'die erste Oper', 'die Erfindung des Klaviers']]
], [['Gregorianik', 'einstimmiger Gesang der Mönche'], ['Hildegard von Bingen', 'Äbtissin und Komponistin'], ['Organum', 'zweite Stimme zur Melodie']]);
EXF.lg3 = () => [
  [X.do('Stell dich gerade hin, atme ruhig und summe einen langen, tiefen Ton auf „mmm“ – so ruhig wie ein Mönch. Schaffst du 10 Sekunden?', { timer: true })],
  [X.echo(chant('Choral-Ausschnitt', [[50, 1, 'e'], [52, 1, 'e'], [53, 1, 'e'], [52, .5, 'e'], [50, 1.5, 'e']], 66), 'Sing den kurzen Choral-Ausschnitt ruhig nach – ohne Takt, wie ein Gebet.')],
  [X.pick('Was gehört NICHT zur Gregorianik?', ['ein Schlagzeug', 'einstimmiger Gesang', 'lateinischer Text'], 0, 'Gregorianik wird ohne Instrumente gesungen.')],
  [X.drill('Einstimmig oder mehrstimmig?', () => { const i = rnd(2); return { q: 'Einstimmig oder mehrstimmig?', snd: i ? MGS.organum('Anhören') : MGS.chantB('Anhören'), o: ['einstimmig', 'mehrstimmig'], a: i, w: i ? 'Zwei Stimmen gleichzeitig – ein Organum.' : 'Alle singen dieselbe Melodie.' }; }, 3)]
];

ML('lg4', () => [
  { h: 'Ritter und Burgen', x: p('Im Mittelalter regierten Könige, Fürsten und <b>Ritter</b>. Sie lebten auf Burgen und feierten große Feste mit Musik.', 'An den Höfen sang man nicht auf Latein, sondern in der Sprache des Volkes. Diese Musik war <b>weltlich</b>, also nicht für die Kirche bestimmt.', 'Es gab Lieder über die Liebe, über Abenteuer, über Kreuzzüge und über den Frühling.'), fig: castleFig() },
  { h: 'Die Minnesänger', x: p('„Minne“ ist ein altes Wort für Liebe. Die <b>Minnesänger</b> waren Dichter und Sänger, die an den Höfen von der Liebe zu einer edlen Dame sangen.', 'Der berühmteste deutsche Minnesänger war <b>Walther von der Vogelweide</b> (um 1170 bis um 1230). Sein Lied „Under der linden“ kennen viele noch heute.', 'Die Minnesänger begleiteten sich oft selbst auf einer <b>Harfe</b>, einer <b>Laute</b> oder einer Fidel. In Frankreich hießen sie Troubadours.'), fig: row(bust('Walther von der Vogelweide', 'um 1170–1230', { h: 'side', hc: '#7a4a22', c: '#2f6b4a', b: '#7a4a22', hat: 'cap' }), icon('harp', 'Harfe'), icon('lute', 'Laute')), snd: [MGS.minne()], yt: [ytx('Walther: Palästinalied', 'Walther von der Vogelweide Palästinalied'), ytx('Walther: Under der linden', 'Walther von der Vogelweide Under der linden')] },
  { h: 'Spielleute auf dem Markt', x: p('Neben den adligen Minnesängern zogen <b>Spielleute</b> von Ort zu Ort. Sie spielten auf Märkten, Jahrmärkten und Hochzeiten.', 'Spielleute waren Musiker, Gaukler und Geschichtenerzähler zugleich. Sie hatten wenig Geld und keine Rechte, aber das Volk liebte sie.', 'Typische Instrumente waren Dudelsack, Drehleier, Schalmei, Flöte und Trommel. Ein beliebter Tanz war die <b>Estampie</b>.'), fig: tiles([['🎶', 'Dudelsack'], ['🪈', 'Flöte und Schalmei'], ['🥁', 'Trommel'], ['🎻', 'Fidel und Drehleier']]), snd: [MGS.estampie()], yt: [ytx('Estampie (Mittelalter)', 'medieval estampie instrumental early music ensemble')] },
  { h: 'Guillaume de Machaut', x: p('In Frankreich lebte <b>Guillaume de Machaut</b> (um 1300 bis 1377). Er war Dichter, Priester und Komponist zugleich.', 'Er schrieb weltliche Liebeslieder und die erste <b>Messe</b>, die ein einzelner Komponist vollständig vertont hat: die „Messe de Nostre Dame“.', 'Mit ihm geht das Mittelalter zu Ende. Bald beginnt eine neue Zeit, die Renaissance.') + box('Weltlich = für Feste und Alltag · Geistlich = für Kirche und Gottesdienst'), fig: row(bust('Guillaume de Machaut', 'um 1300–1377', { h: 'hood', hc: '#2a2d36', c: '#2a2d36' })) + works([['Messe de Nostre Dame', 'um 1360', 'Messe'], ['Liebeslieder (Balladen)', '', 'weltlich']]), yt: [ytx('Machaut: Messe de Nostre Dame', 'Machaut Messe de Nostre Dame Kyrie')] }
], [
  ['Wovon sangen die Minnesänger?', ['von der Liebe zu einer edlen Dame', 'von Computern', 'nur von Gott']],
  ['Wer war ein berühmter deutscher Minnesänger?', ['Walther von der Vogelweide', 'Johann Sebastian Bach', 'Guido von Arezzo']],
  ['Was bedeutet „weltliche Musik“?', ['Musik für Feste und Alltag, nicht für die Kirche', 'Musik aus der ganzen Welt', 'Musik nur für Mönche']],
  ['Wo spielten die Spielleute?', ['auf Märkten, Jahrmärkten und Hochzeiten', 'nur in Kirchen', 'im Fernsehen']],
  ['Welches Instrument spielten Spielleute oft?', ['Dudelsack', 'Klavier', 'E-Gitarre']],
  ['Was schrieb Guillaume de Machaut?', ['die erste vollständige Messe eines Komponisten', 'die erste Oper', 'die erste Sinfonie']],
  ['Wie hießen die Minnesänger in Frankreich?', ['Troubadours', 'Mönche', 'Spielmänner']]
], [['Minnesänger', 'singt am Hof von der Liebe'], ['Spielleute', 'ziehen über Märkte'], ['Estampie', 'Tanz im Mittelalter']]);
EXF.lg4 = () => [
  [X.do('Stell dir vor, du bist Minnesänger: Denk dir zwei Zeilen über den Frühling aus und sprich sie feierlich vor – wie auf einer Burg!')],
  [X.pick('Welches Instrument passt zu einem Minnesänger?', ['Harfe', 'Schlagzeug', 'Saxophon'], 0)],
  [X.tap('Tanz mit den Spielleuten: Klatsch auf jeden Schlag mit (1 – 2 – 3 – 4)!', 120, [0, 1, 2, 3, 4, 5, 6, 7], { snd: 'handtrommel' }), X.do('Stampf zur Estampie im Takt und klatsch auf die „und“-Zählzeit.')],
  [X.drill('Geistlich oder weltlich?', () => { const L = [['Gregorianischer Choral', 0], ['Minnelied', 1], ['Messe', 0], ['Tanz auf dem Markt', 1], ['Lied über den Frühling', 1], ['Gebet im Kloster', 0]], x = pick(L); return { q: '„' + x[0] + '“ – geistlich oder weltlich?', o: ['geistlich', 'weltlich'], a: x[1], w: x[1] ? 'Weltlich: für Feste und Alltag.' : 'Geistlich: für Kirche und Gottesdienst.' }; }, 4)]
];
REVIEW.wg1 = { sum: () => [['Epochen', 'Mittelalter (500–1400) → Renaissance → Barock → Klassik → Romantik → 20. Jahrhundert.'], ['Überlieferung', 'mündlich → Neumen und Notenlinien → Notendruck (ab 1500) → Phonograph 1877 → Schallplatte, CD → Streaming und Cloud.'], ['Mittelalter: Kloster', 'Gregorianischer Choral: einstimmig, ohne Instrumente, Latein. Hildegard von Bingen. Organum = erste Mehrstimmigkeit.'], ['Mittelalter: Burg und Markt', 'Minnesänger (Walther von der Vogelweide), Spielleute, Estampie. Machaut schrieb die erste vollständige Messe.']] };

ML('lg5', () => [
  { h: 'Eine neue Zeit', x: p('Um 1400 begann in Italien eine neue Epoche: die <b>Renaissance</b>. Das Wort ist französisch und heißt „Wiedergeburt“.', 'Die Menschen entdeckten die Kunst der alten Griechen und Römer neu. Der Mensch selbst rückte nun mehr in den Mittelpunkt.', 'In dieser Zeit lebten große Erfinder und Künstler wie Leonardo da Vinci. Kolumbus segelte nach Amerika, und der Buchdruck veränderte die Welt.'), fig: tl(1) },
  { h: 'Viele Stimmen gleichberechtigt', x: p('In der Renaissance wurde die <b>Vokalpolyphonie</b> wichtig: Mehrere Stimmen singen gleichzeitig, und jede ist eine eigene, schöne Melodie.', 'Oft beginnt eine Stimme, und die anderen <b>ahmen sie nacheinander nach</b>. Das nennt man <b>Imitation</b>.', 'Die Musik klingt dadurch voll, ruhig und ausgewogen. Meistens singen vier Stimmen: Sopran, Alt, Tenor und Bass.') + box('Renaissance: mehrstimmig – Imitation – ausgewogen – oft a cappella'), fig: fugueFig(4), snd: [MGS.imit(), MGS.homo()] },
  { h: 'Musik für Kirche und Haus', x: p('In der Kirche sang man <b>Messen</b> und <b>Motetten</b>. Viele Stücke wurden <b>a cappella</b> gesungen, also nur mit Stimmen.', 'Zu Hause sangen gebildete Bürger <b>Madrigale</b> und Lieder über Liebe und Natur. Durch den Notendruck konnten sie diese Noten jetzt kaufen.', 'Beliebte Instrumente waren Laute, Blockflöte, Gambe, Zink und Posaune.'), fig: row(icon('lute', 'Laute'), icon('recorder', 'Blockflöte'), icon('book', 'gedruckte Noten')), yt: [ytx('Madrigal der Renaissance', 'Renaissance madrigal VOCES8'), ytx('Renaissance-Musik mit Instrumenten', 'Renaissance consort recorder viol music')] },
  { h: 'Josquin des Prez', x: p('Einer der berühmtesten Komponisten der frühen Renaissance war <b>Josquin des Prez</b> (um 1450 bis 1521). Er stammte aus Nordfrankreich und arbeitete in Mailand, Rom und am französischen Königshof.', 'Schon zu seinen Lebzeiten nannte man ihn den „Fürsten der Musik“. Seine Werke gehörten zu den ersten, die gedruckt wurden.', 'Er schrieb viele Messen, Motetten und weltliche Lieder.'), fig: row(bust('Josquin des Prez', 'um 1450–1521', { h: 'short', hc: '#4a3424', c: '#3a2a55', hat: 'beret' })) + works([['Ave Maria … Virgo serena', 'um 1485', 'Motette'], ['Missa Pange lingua', 'um 1515', 'Messe'], ['Mille regretz', '', 'Chanson'], ['El Grillo („Die Grille“)', '', 'Lied']]), yt: [ytx('Josquin: Ave Maria', 'Josquin Ave Maria Virgo serena Tallis Scholars'), ytx('Josquin: El Grillo', 'Josquin El Grillo King\'s Singers')] }
], [
  ['Was bedeutet „Renaissance“?', ['Wiedergeburt', 'Barock', 'Ritterzeit']],
  ['Wann begann ungefähr die Renaissance?', ['um 1400', 'um 1750', 'um 1900']],
  ['Was ist Imitation in der Musik?', ['Stimmen ahmen eine Melodie nacheinander nach', 'alle singen laut durcheinander', 'man spielt ohne Noten']],
  ['Was bedeutet „a cappella“?', ['nur mit Stimmen, ohne Instrumente', 'mit großem Orchester', 'auf dem Klavier']],
  ['Wer wurde „Fürst der Musik“ genannt?', ['Josquin des Prez', 'Walther von der Vogelweide', 'Guido von Arezzo']],
  ['Welches Instrument war in der Renaissance beliebt?', ['Laute', 'E-Bass', 'Saxophon']],
  ['Was sangen Bürger zu Hause gern?', ['Madrigale', 'Opern', 'Rap']]
], [['Motette', 'geistliches Chorstück'], ['Madrigal', 'weltliches Lied für mehrere Stimmen'], ['a cappella', 'nur mit Stimmen']]);
EXF.lg5 = () => [
  [X.pick('Was entdeckten die Menschen der Renaissance neu?', ['die Kunst der alten Griechen und Römer', 'das Telefon', 'die Elektrizität'], 0)],
  [X.drill('Imitation oder alle gemeinsam?', () => { const i = rnd(2); return { q: 'Setzen die Stimmen nacheinander ein oder singen alle gleichzeitig?', snd: i ? MGS.homo('Anhören') : MGS.imit('Anhören'), o: ['nacheinander (Imitation)', 'alle gleichzeitig (Akkorde)'], a: i }; }, 3)],
  [X.do('Singt in der Klasse einen Kanon, zum Beispiel „Bruder Jakob“: Jede Gruppe setzt später ein und singt dieselbe Melodie. Genau das ist Imitation!')],
  [X.echo(SQ('Motiv', 'voice', '62:2 65:1 67:1 69:2 67:1 65:1 64:1 62:3', 84), 'Sing das Motiv der Renaissance nach – ruhig und gebunden.')]
];

ML('lg6', () => [
  { h: 'Giovanni Pierluigi da Palestrina', x: p('<b>Palestrina</b> (um 1525 bis 1594) ist nach seinem Geburtsort bei Rom benannt. Er arbeitete sein Leben lang als Kapellmeister an großen Kirchen in Rom, auch am Petersdom.', 'Damals wollte die Kirche, dass man den Text in der mehrstimmigen Musik gut versteht. Palestrina schrieb so klar und schön, dass seine Musik als Vorbild galt.', 'Bis heute lernen Musikstudenten die Regeln der Mehrstimmigkeit an seinem Stil.'), fig: row(bust('Palestrina', 'um 1525–1594', { h: 'bald', hc: '#3b2a20', c: '#1f1f24', b: '#3b2a20' })) + life([['um 1525', 'geboren in Palestrina bei Rom'], ['1551', 'Kapellmeister am Petersdom'], ['1567', 'Missa Papae Marcelli gedruckt'], ['1594', 'gestorben in Rom']]), snd: [MGS.homo('Klarer, ruhiger Chorsatz (im Stil)')] },
  { h: 'Palestrinas Werke', x: p('Palestrina schrieb über 100 Messen und Hunderte Motetten. Seine berühmteste Messe ist die <b>Missa Papae Marcelli</b>.', 'Seine Musik fließt ruhig, ohne große Sprünge, und klingt wie aus einem Guss. Fast alle seine Werke sind für Chor a cappella.', 'Man sagt, er habe mit dieser Musik gezeigt, dass Mehrstimmigkeit und gut verständlicher Text zusammenpassen.'), fig: works([['Missa Papae Marcelli', '1567', 'Messe'], ['Sicut cervus', '1584', 'Motette'], ['Stabat mater', 'um 1590', 'Motette'], ['Hohelied-Motetten', '1584', 'Motetten']]), yt: [ytx('Palestrina: Missa Papae Marcelli', 'Palestrina Missa Papae Marcelli Tallis Scholars'), ytx('Palestrina: Sicut cervus', 'Palestrina Sicut cervus choir')] },
  { h: 'Orlando di Lasso – ein Star in München', x: p('<b>Orlando di Lasso</b> (um 1532 bis 1594) kam aus Mons im heutigen Belgien. Schon als Junge sang er so schön, dass man ihn angeblich dreimal entführen wollte!', 'Ab 1556 lebte er fast 40 Jahre in <b>München</b> am Hof des bayerischen Herzogs. Dort leitete er die Hofkapelle, eine der besten in ganz Europa.', 'Er war einer der berühmtesten Musiker seiner Zeit und reiste durch viele Länder.'), fig: row(bust('Orlando di Lasso', 'um 1532–1594', { h: 'short', hc: '#2a2d36', c: '#1f1f24', b: '#2a2d36' })) + life([['um 1532', 'geboren in Mons (Belgien)'], ['1556', 'Sänger am Münchner Hof'], ['1563', 'Hofkapellmeister in München'], ['1594', 'gestorben in München']]) },
  { h: 'Lassos Werke', x: p('Lasso schrieb über 2000 Werke in vielen Sprachen: lateinisch, italienisch, französisch und deutsch. Er komponierte ernste Kirchenmusik, aber auch lustige Lieder.', 'In seinem Lied „O là, o che bon eccho“ antwortet ein zweiter Chor leise wie ein <b>Echo</b>. Dieser Wechsel von laut und leise macht großen Spaß.', 'Seine „Bußpsalmen“ ließ der Herzog in prachtvoll bemalten Büchern aufschreiben. Sie liegen heute in der Bayerischen Staatsbibliothek in München.'), fig: works([['Bußpsalmen', '1584', 'Psalmen'], ['O là, o che bon eccho', '1581', 'Echo-Lied'], ['Matona mia cara', '1581', 'Lied'], ['Prophetiae Sibyllarum', 'um 1550', 'Motetten']]), snd: [MGS.echo()], yt: [ytx('Lasso: O là, o che bon eccho', 'Lassus O la o che bon eccho'), ytx('Lasso: Matona mia cara', 'Lassus Matona mia cara King\'s Singers')] }
], [
  ['Wo arbeitete Palestrina?', ['in Rom, unter anderem am Petersdom', 'in München', 'in Wien']],
  ['Wie heißt Palestrinas berühmteste Messe?', ['Missa Papae Marcelli', 'Messias', 'Zauberflöte']],
  ['In welcher Stadt lebte Orlando di Lasso fast 40 Jahre?', ['München', 'Paris', 'London']],
  ['Was passiert in Lassos Lied „O là, o che bon eccho“?', ['Ein zweiter Chor antwortet leise wie ein Echo.', 'Alle singen immer lauter.', 'Es wird nur getrommelt.']],
  ['Für wen schrieb Palestrina vor allem?', ['für Chor a cappella', 'für Rockband', 'für Klavier allein']],
  ['Wie viele Werke schrieb Lasso ungefähr?', ['über 2000', 'etwa 20', 'genau 5']],
  ['Was wollte die Kirche damals von mehrstimmiger Musik?', ['dass man den Text gut versteht', 'dass sie möglichst laut ist', 'dass sie ohne Text ist']]
], [['Palestrina', 'Rom, Missa Papae Marcelli'], ['Orlando di Lasso', 'Hofkapellmeister in München'], ['Josquin des Prez', '„Fürst der Musik“']]);
EXF.lg6 = () => [
  [X.pick('Warum galt Palestrinas Musik als Vorbild?', ['weil sie klar war und man den Text gut verstand', 'weil sie besonders laut war', 'weil sie nur für Trommeln war'], 0)],
  [X.do('Lest einen Satz gemeinsam ganz deutlich im Chor vor – so, dass jedes Wort zu verstehen ist. Genau das war Palestrina wichtig.')],
  [X.do('Echo-Spiel: Eine Gruppe singt oder ruft laut „Hallo, wie geht’s?“, die zweite antwortet ganz leise wie ein Echo. Tauscht dann die Rollen.')],
  [X.drill('Laut oder leise (Echo)?', () => { const up = Math.random() < 0.5; return { q: 'Ist der zweite Teil lauter oder leiser?', snd: { l: 'Anhören', f: t => { [1, 0.18].forEach((v, k) => mel('67:.5 69:.5 71:.5 72:1').reduce((x, [m, len]) => { I('choir', m, t + (k * 3 + x) * 0.5, len * 0.5, up ? (k ? 1 : 0.18) : v); return x + len; }, 0)); return 3.6; } }, o: ['lauter', 'leiser (Echo)'], a: up ? 0 : 1 }; }, 3)]
];

ML('lg7', () => [
  { h: 'Tanzen in der Renaissance', x: p('Tanzen war in der Renaissance sehr beliebt, am Hof genauso wie im Dorf. Es gab feste Schritte, die jeder lernen musste.', 'Meist tanzte man in <b>Paaren</b> oder in <b>Reihen</b>. Man fasste sich an den Händen und bewegte sich gemeinsam durch den Saal.', 'Die Musik spielten Gruppen aus Flöten, Schalmeien, Lauten, Gamben und Trommeln.'), fig: tiles([['💃', 'Paartanz'], ['🕺', 'Reihentanz'], ['🥁', 'Trommel gibt den Schritt'], ['🪈', 'Flöte spielt die Melodie']]) },
  { h: 'Pavane und Galliarde', x: p('Die <b>Pavane</b> ist ein langsamer, würdevoller Schreittanz im geraden Takt. Die Paare schritten feierlich wie Pfauen durch den Saal.', 'Danach folgte oft die <b>Galliarde</b>, ein schneller Springtanz im Dreiertakt. Hier zeigten die Tänzer kühne Sprünge.', 'Dieses Paar aus langsam und schnell ist ein Vorbild für die spätere Suite im Barock.') + box('Pavane = langsam, gerader Takt, schreiten · Galliarde = schnell, Dreiertakt, springen'), fig: parts([['Pavane', 'langsam · schreiten'], ['Galliarde', 'schnell · springen']], ['#3f7d5a', '#c77406']), snd: [MGS.pavane(), MGS.galliarde()] },
  { h: 'Schiarazula Marazula und Andro', x: p('Ein bekannter Tanz aus Italien heißt <b>Schiarazula Marazula</b>. Der Komponist Giorgio Mainerio veröffentlichte ihn 1578.', 'Der <b>Andro</b> ist ein Kreistanz aus der Bretagne in Frankreich. Die Tänzer haken sich mit den kleinen Fingern ein und tanzen im Kreis.', 'Viele dieser Tänze tanzt man bis heute, zum Beispiel auf Mittelaltermärkten oder in der Schule.'), fig: `<svg class="th-svg" viewBox="0 0 220 140" role="img" aria-label="Kreistanz"><g class="mg-spin" style="transform-origin:110px 70px;animation-duration:9s">${Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2, x = 110 + Math.cos(a) * 50, y = 70 + Math.sin(a) * 50; return `<circle cx="${x}" cy="${y}" r="9" fill="${i % 2 ? '#3f7d5a' : '#c77406'}"/>`; }).join('')}<circle cx="110" cy="70" r="50" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="4 4"/></g></svg>`, yt: [ytx('Mainerio: Schiarazula Marazula', 'Mainerio Schiarazula Marazula'), ytx('Andro – Kreistanz', 'Andro dance Bretagne traditional')] },
  { h: 'Michael Praetorius: Terpsichore', x: p('Der deutsche Komponist <b>Michael Praetorius</b> (1571 bis 1621) sammelte über 300 Tänze. Er veröffentlichte sie 1612 in einem Buch namens <b>„Terpsichore“</b>.', 'Terpsichore ist in der griechischen Sage die Göttin des Tanzes. Praetorius beschrieb außerdem sehr genau die Instrumente seiner Zeit.', 'Mit ihm stehen wir schon an der Schwelle zum Barock.'), fig: row(bust('Michael Praetorius', '1571–1621', { h: 'short', hc: '#5a3a22', c: '#1f1f24', b: '#5a3a22' })) + works([['Terpsichore (über 300 Tänze)', '1612', 'Tanzsammlung'], ['Es ist ein Ros entsprungen (Satz)', '1609', 'Chorsatz'], ['Syntagma musicum', '1619', 'Buch über Instrumente']]), yt: [ytx('Praetorius: Terpsichore', 'Praetorius Terpsichore dances')] }
], [
  ['Wie tanzt man die Pavane?', ['langsam und schreitend', 'schnell mit Sprüngen', 'allein im Kreis drehend']],
  ['Welcher Tanz ist schnell und springend?', ['Galliarde', 'Pavane', 'Choral']],
  ['In welchem Takt steht die Galliarde?', ['im Dreiertakt', 'im Vierertakt', 'ohne Takt']],
  ['Was ist der Andro?', ['ein Kreistanz aus der Bretagne', 'eine Messe', 'ein Instrument']],
  ['Wer gab die Tanzsammlung „Terpsichore“ heraus?', ['Michael Praetorius', 'Palestrina', 'Josquin des Prez']],
  ['Wer ist Terpsichore?', ['die griechische Göttin des Tanzes', 'eine Königin', 'eine Sängerin aus Rom']],
  ['Wer veröffentlichte „Schiarazula Marazula“?', ['Giorgio Mainerio', 'Orlando di Lasso', 'Hildegard von Bingen']]
], [['Pavane', 'langsamer Schreittanz'], ['Galliarde', 'schneller Springtanz'], ['Andro', 'Kreistanz']]);
EXF.lg7 = () => [
  [X.do('Schreite wie bei einer Pavane: Schritt rechts – ran, Schritt links – ran, dann zwei Schritte vor. Ganz langsam und würdevoll!')],
  [X.drill('Pavane oder Galliarde?', () => { const i = rnd(2); return { q: 'Pavane oder Galliarde?', snd: i ? MGS.galliarde('Anhören') : MGS.pavane('Anhören'), o: ['Pavane (langsam)', 'Galliarde (schnell)'], a: i }; }, 3)],
  [X.tap('Klatsch den Pavane-Rhythmus: lang – kurz – kurz (ta – ti ti).', 96, [0, 1, 1.5, 2, 3, 3.5, 4, 5, 5.5], { snd: 'handtrommel' })],
  [X.do('Bildet einen Kreis, hakt euch mit den kleinen Fingern ein und geht im Takt der Musik seitwärts – wie beim Andro.')]
];
REVIEW.wg2 = { sum: () => [['Renaissance', '„Wiedergeburt“, ab etwa 1400. Mehrstimmigkeit mit Imitation, oft a cappella. Messe, Motette, Madrigal.'], ['Komponisten', 'Josquin des Prez („Fürst der Musik“), Palestrina (Rom, Missa Papae Marcelli), Orlando di Lasso (Hofkapellmeister in München, Echo-Lied).'], ['Tänze', 'Pavane (langsam, schreiten) und Galliarde (schnell, springen), Schiarazula Marazula, Andro. Praetorius: „Terpsichore“.']] };

/* ---------- 6. Klasse: Barock ---------- */
ML('lg8', () => [
  { h: 'Das Zeitalter des Barock', x: p('Der <b>Barock</b> dauerte ungefähr von <b>1600 bis 1750</b>. Das Wort kommt vermutlich aus dem Portugiesischen und bedeutet „unregelmäßige Perle“.', 'Es war die Zeit der mächtigen Könige und Fürsten. Man nennt diese Herrschaftsform <b>Absolutismus</b>: Der König allein bestimmte alles.', 'Das berühmteste Beispiel ist König Ludwig XIV. von Frankreich, der „Sonnenkönig“.'), fig: tl(2) },
  { h: 'Prunk und Pracht', x: p('Die Fürsten wollten ihre Macht zeigen. Sie bauten riesige Schlösser mit Gold, Spiegeln, Deckengemälden und prächtigen Gärten.', 'Das Schloss von Versailles bei Paris war das Vorbild für ganz Europa. In Bayern erinnern zum Beispiel Schloss Nymphenburg und Schloss Schleißheim an diese Zeit.', 'Zu jedem Hof gehörte eine eigene <b>Hofkapelle</b> mit Musikern. Sie spielten zum Essen, zum Tanz, zu Festen und im Gottesdienst.'), fig: castleFig(), snd: [MGS.fanfare()] },
  { h: 'Geistliche und weltliche Musik', x: p('Im Barock gab es zwei große Bereiche: <b>geistliche Musik</b> für die Kirche und <b>weltliche Musik</b> für den Hof, das Theater und das Haus.', 'Zur geistlichen Musik gehören Kantaten, Passionen, Oratorien und Orgelwerke. Zur weltlichen Musik gehören Opern, Konzerte, Suiten und Tänze.', 'Viele Komponisten schrieben beides, zum Beispiel Bach und Händel.') + box('geistlich: Kantate, Passion, Oratorium, Orgelmusik · weltlich: Oper, Konzert, Suite, Tanz'), fig: parts([['geistlich', 'Kirche, Gottesdienst'], ['weltlich', 'Hof, Theater, Haus']], ['#7a5c3a', '#b8862b']), snd: [MGS.tocc('geistlich: Orgel in der Kirche'), MGS.menu('weltlich: Tanz am Hof')] },
  { h: 'Die Oper wird geboren', x: p('Um 1600 erfanden Musiker in Florenz eine neue Kunstform: die <b>Oper</b>. Hier wird eine Geschichte auf der Bühne gesungen und gespielt.', 'Eine der ersten großen Opern war „L’Orfeo“ von <b>Claudio Monteverdi</b> aus dem Jahr 1607. Bald gab es in vielen Städten Opernhäuser.', 'Die Oper war so beliebt, dass Fürsten und Städte viel Geld für prächtige Aufführungen ausgaben.'), fig: stageFig(), snd: [MGS.arie()], yt: [ytx('Monteverdi: L’Orfeo (Toccata)', 'Monteverdi L\'Orfeo Toccata')] }
], [
  ['Wann war ungefähr der Barock?', ['von 1600 bis 1750', 'von 1400 bis 1600', 'von 1820 bis 1900']],
  ['Was bedeutet Absolutismus?', ['Der König allein bestimmt alles.', 'Das Volk wählt die Regierung.', 'Die Kirche verbietet Musik.']],
  ['Wer war der „Sonnenkönig“?', ['Ludwig XIV. von Frankreich', 'Johann Sebastian Bach', 'Karl der Große']],
  ['Was gehört zur geistlichen Musik?', ['Kantate und Passion', 'Oper und Tanz', 'Suite und Menuett']],
  ['Wo wurde um 1600 die Oper erfunden?', ['in Florenz', 'in London', 'in Hamburg']],
  ['Wer schrieb 1607 „L’Orfeo“?', ['Claudio Monteverdi', 'Antonio Vivaldi', 'Georg Friedrich Händel']],
  ['Was ist eine Hofkapelle?', ['die Musiker eines Fürstenhofs', 'eine kleine Kirche', 'ein Musikinstrument']]
], [['Absolutismus', 'Herrschaft eines Königs'], ['Versailles', 'Schloss des Sonnenkönigs'], ['Oper', 'gesungenes Theater']]);
EXF.lg8 = () => [
  [X.do('Schreite wie ein König durch das Zimmer: aufrecht, langsam und mit erhobenem Kopf. So bewegte man sich am Hof des Sonnenkönigs.')],
  [X.drill('Geistlich oder weltlich?', () => { const L = [['Kantate', 0], ['Oper', 1], ['Passion', 0], ['Tanz-Suite', 1], ['Orgelwerk im Gottesdienst', 0], ['Konzert beim Fürstenfest', 1]], x = pick(L); return { q: '„' + x[0] + '“ – geistlich oder weltlich?', o: ['geistlich', 'weltlich'], a: x[1] }; }, 4)],
  [X.pick('Warum hatten Fürsten eine eigene Hofkapelle?', ['um mit Musik ihre Macht und Pracht zu zeigen', 'weil es kein Radio gab und sie Nachrichten hören wollten', 'weil Musik verboten war'], 0)],
  [X.do('Erfinde mit einem Partner eine Mini-Oper: Einer singt eine Frage („Wo ist mein Pausenbrot?“), der andere singt die Antwort.')]
];

ML('lg9', () => [
  { h: 'Der Generalbass', x: p('Das wichtigste Merkmal der Barockmusik ist der <b>Generalbass</b>. Ein tiefes Instrument, zum Beispiel Cello oder Fagott, spielt die Basslinie.', 'Darüber spielt ein Cembalo oder eine Orgel passende Akkorde. Diese Akkorde waren oft nicht ausgeschrieben, sondern nur mit Zahlen angedeutet.', 'Der Generalbass ist das Fundament, auf dem die Melodie steht. Darum nennt man den Barock auch das „Generalbass-Zeitalter“.'), fig: row(icon('cembalo', 'Cembalo'), icon('violin', 'Cello (Bass)'), icon('organ', 'Orgel')), snd: [MGS.gb()] },
  { h: 'Terrassendynamik', x: p('Im Barock wechselt die Lautstärke meistens nicht langsam, sondern <b>stufenweise</b>. Ein Teil ist laut, der nächste plötzlich leise.', 'Das sieht aus wie die Stufen einer Terrasse, darum heißt es <b>Terrassendynamik</b>. Oft wird eine Stelle laut gespielt und dann leise wiederholt, wie ein Echo.', 'Auf dem Cembalo und der Orgel konnte man die Lautstärke ohnehin nur so verändern.'), fig: terrFig(), snd: [MGS.terr()] },
  { h: 'Solo und Tutti', x: p('Barockmusik liebt den <b>Gegensatz</b>. Besonders beliebt war der Wechsel von <b>Solo</b> (einer oder wenige) und <b>Tutti</b> (alle).', 'Das ganze Orchester spielt kräftig, dann zeigt ein Solist sein Können mit schnellen Läufen. Danach antwortet wieder das Tutti.', 'Aus diesem Wechselspiel entstand die Gattung <b>Konzert</b>.') + box('Barock: Generalbass – Terrassendynamik – Solo-Tutti – gleichmäßiger Rhythmus – Verzierungen'), fig: soloTutti(), snd: [MGS.soloTutti()] },
  { h: 'Rhythmus, Verzierungen, Instrumente', x: p('Barockmusik hat oft einen <b>gleichmäßigen, durchlaufenden Rhythmus</b>, fast wie ein Motor. Man nennt das auch Motorik.', 'Die Melodien sind reich <b>verziert</b> mit Trillern und kleinen Schnörkeln, ganz wie die Bauten dieser Zeit.', 'Typische Instrumente sind Cembalo, Orgel, Violine, Blockflöte, Oboe, Naturtrompete und Pauken. Das Klavier gab es noch nicht.'), fig: row(icon('cembalo', 'Cembalo'), icon('trumpet', 'Naturtrompete'), icon('recorder', 'Blockflöte'), icon('pauke', 'Pauken')), snd: [MGS.badin(), MGS.fanfare()] }
], [
  ['Was ist der Generalbass?', ['eine Basslinie mit Akkorden als Fundament', 'ein besonders tiefer Sänger', 'ein großes Blasinstrument']],
  ['Was bedeutet Terrassendynamik?', ['stufenweiser Wechsel von laut und leise', 'langsames Lauterwerden', 'immer gleich laut']],
  ['Was bedeutet Tutti?', ['alle spielen', 'einer spielt allein', 'alle machen Pause']],
  ['Welches Instrument spielte im Barock oft die Akkorde?', ['Cembalo', 'E-Gitarre', 'Saxophon']],
  ['Welches Instrument gab es im Barock noch nicht?', ['das Klavier', 'die Orgel', 'die Violine']],
  ['Wie ist der Rhythmus im Barock oft?', ['gleichmäßig und durchlaufend', 'ganz ohne Takt', 'immer sehr langsam']],
  ['Was sind Verzierungen?', ['Triller und kleine Schnörkel in der Melodie', 'bunte Noten', 'Pausen']]
], [['Generalbass', 'Fundament aus Bass und Akkorden'], ['Terrassendynamik', 'laut und leise in Stufen'], ['Solo – Tutti', 'einer gegen alle']]);
EXF.lg9 = () => [
  [X.do('Patsche einen gleichmäßigen Grundschlag auf die Oberschenkel – das ist dein Generalbass. Ein Partner klatscht dazu einen freien Rhythmus.')],
  [X.drill('Laut oder leise?', () => { const f = Math.random() < 0.5; return { q: 'Ist diese Stelle forte (laut) oder piano (leise)?', snd: SQ('Anhören', 'violin', '72:.5 74:.5 76:.5 77:.5 79:1', 110), o: ['forte', 'piano'], a: f ? 0 : 1 }; }, 1), X.do('Terrassen-Klatschen: 4 Schläge laut, 4 Schläge leise, 4 laut, 4 leise – ohne langsames Lauter- oder Leiserwerden!')],
  [X.drill('Solo oder Tutti?', () => { const i = rnd(2); return { q: 'Spielt einer (Solo) oder alle (Tutti)?', snd: i ? SQ('Anhören', 'violin', '72:.25 74:.25 76:.25 77:.25 79:.25 77:.25 76:.25 74:.25 72:1', 112) : { l: 'Anhören', f: t => { [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]].forEach((ch, k) => ch.forEach(m => { I('violin', m + 12, t + k * 0.5, 0.45, 0.7); I('cello', m - 12, t + k * 0.5, 0.45, 0.7); I('cembalo', m, t + k * 0.5, 0.45, 0.6); })); return 2.6; } }, o: ['Tutti (alle)', 'Solo (einer)'], a: i }; }, 4)],
  [X.pick('Welches Instrument ist typisch für den Barock?', ['Cembalo', 'Synthesizer', 'E-Bass'], 0)]
];

ML('lg10', () => [
  { h: 'Das Concerto grosso', x: p('Im <b>Concerto grosso</b> („großes Konzert“) spielen zwei Gruppen gegeneinander. Eine kleine Gruppe von Solisten heißt <b>Concertino</b>.', 'Das ganze Orchester heißt <b>Tutti</b> oder Ripieno. Die beiden Gruppen wechseln sich ab und antworten sich wie in einem Gespräch.', 'Berühmte Concerti grossi schrieben Arcangelo Corelli, Georg Friedrich Händel und Johann Sebastian Bach, zum Beispiel die <b>Brandenburgischen Konzerte</b>.'), fig: row(`<figure class="th-ic" style="width:auto"><div class="mg-many" style="grid-template-columns:repeat(3,34px)">${Array(3).fill('<svg viewBox="0 0 64 60" width="34" height="32" aria-hidden="true">' + ICON.violin + '</svg>').join('')}</div><figcaption>Concertino</figcaption></figure>`, `<figure class="th-ic" style="width:auto"><div class="mg-many" style="grid-template-columns:repeat(5,30px)">${Array(10).fill('<svg viewBox="0 0 64 60" width="30" height="28" aria-hidden="true">' + ICON.violin + '</svg>').join('')}</div><figcaption>Tutti</figcaption></figure>`), snd: [MGS.soloTutti('Concertino und Tutti im Wechsel')], yt: [ytx('Bach: Brandenburgisches Konzert Nr. 3', 'Bach Brandenburg Concerto 3 Netherlands Bach Society'), ytx('Händel: Concerto grosso op. 6', 'Handel Concerto grosso op 6 no 4')] },
  { h: 'Das Solokonzert', x: p('Beim <b>Solokonzert</b> spielt ein einzelner Solist mit dem Orchester. Der Solist zeigt, wie virtuos er spielen kann.', 'Ein Solokonzert hat meistens <b>drei Sätze</b>: schnell – langsam – schnell. Ein Satz ist ein in sich geschlossener Teil eines Werks.', 'Der Meister des Solokonzerts war <b>Antonio Vivaldi</b>. Er schrieb über 500 Konzerte, vor allem für die Violine.'), fig: parts([['1. Satz', 'schnell'], ['2. Satz', 'langsam'], ['3. Satz', 'schnell']], ['#b8862b', '#2f6fb5', '#b8862b']), snd: [MGS.spring('Vivaldi: Violinkonzert „Der Frühling“')] },
  { h: 'Die Suite', x: p('Eine <b>Suite</b> („Folge“) ist eine Reihe von Tänzen in derselben Tonart. Die Tänze wurden aber nicht mehr getanzt, sondern zum Zuhören gespielt.', 'Die vier wichtigsten Tänze sind <b>Allemande, Courante, Sarabande und Gigue</b>. Oft gibt es noch Menuett, Gavotte oder Bourrée dazu.', 'Bach schrieb Suiten für Cembalo, für Cello und für Orchester, Händel die berühmte „Wassermusik“.'), fig: parts([['Allemande', 'ruhig, 4/4'], ['Courante', 'schnell, fließend'], ['Sarabande', 'langsam, 3/4'], ['Gigue', 'schnell, springend']], ['#2f6fb5', '#178a4a', '#a03a5c', '#c77406']), snd: [MGS.allemande(), MGS.courante(), MGS.sarabande(), MGS.gigue()] },
  { h: 'Die Tänze der Suite', x: p('Die <b>Allemande</b> kommt aus Deutschland und ist ein ruhiger Tanz im geraden Takt. Die <b>Courante</b> aus Frankreich ist schnell und läuft dahin.', 'Die <b>Sarabande</b> stammt ursprünglich aus Spanien und Lateinamerika. Sie ist langsam und feierlich, mit einer Betonung auf der zweiten Zählzeit.', 'Die <b>Gigue</b> kommt aus England und Irland. Sie ist schnell und lustig und beschließt die Suite.') + box('Suite = Folge von Tänzen: Allemande – Courante – Sarabande – Gigue'), fig: works([['Orchestersuite Nr. 3 („Air“)', 'Bach', 'Suite'], ['Cellosuite Nr. 1', 'Bach', 'Suite'], ['Wassermusik', 'Händel, 1717', 'Suite'], ['Feuerwerksmusik', 'Händel, 1749', 'Suite']]), yt: [ytx('Bach: Cellosuite Nr. 1', 'Bach Cello Suite 1 Prelude'), ytx('Bach: Air aus der Orchestersuite Nr. 3', 'Bach Air Orchestral Suite 3 Netherlands Bach Society')] }
], [
  ['Was ist das Concertino?', ['die kleine Gruppe von Solisten', 'das ganze Orchester', 'ein langsamer Tanz']],
  ['Wie viele Sätze hat ein barockes Solokonzert meistens?', ['drei', 'einen', 'zehn']],
  ['Welche Reihenfolge hat ein Solokonzert?', ['schnell – langsam – schnell', 'langsam – langsam – schnell', 'schnell – schnell – schnell']],
  ['Was ist eine Suite?', ['eine Folge von Tänzen', 'eine Oper', 'ein Lied für Kinder']],
  ['Welcher Tanz ist langsam mit Betonung auf der 2?', ['Sarabande', 'Gigue', 'Courante']],
  ['Welcher Tanz beschließt meistens die Suite?', ['Gigue', 'Allemande', 'Pavane']],
  ['Wer schrieb die „Brandenburgischen Konzerte“?', ['Johann Sebastian Bach', 'Antonio Vivaldi', 'Claudio Monteverdi']]
], [['Concerto grosso', 'Concertino gegen Tutti'], ['Solokonzert', 'ein Solist und Orchester'], ['Suite', 'Folge von Tänzen']]);
EXF.lg10 = () => [
  [X.do('Concerto-grosso-Spiel: Drei Kinder (Concertino) klatschen einen Rhythmus vor, die ganze Klasse (Tutti) antwortet laut. Wechselt euch ab!')],
  [X.pick('Welcher Satz eines Solokonzerts ist meistens langsam?', ['der 2. Satz', 'der 1. Satz', 'der 3. Satz'], 0)],
  [X.drill('Welcher Tanz ist das?', G.which('Welcher Tanz ist das?', [['Sarabande', MGS.sarabande('Anhören')], ['Gigue', MGS.gigue('Anhören')], ['Allemande', MGS.allemande('Anhören')]]), 3)],
  [X.tap('Sarabande: Klatsch leise auf 1 und kräftig auf 2 (1 – ZWEI – 3)!', 66, [0, 1, 3, 4, 6, 7], { snd: 'klatschen' })]
];

ML('lg11', () => [
  { h: 'Rezitativ und Arie', x: p('In der Barockoper wechseln sich zwei Arten von Gesang ab. Im <b>Rezitativ</b> wird die Handlung erzählt, fast wie gesprochen und nur vom Cembalo begleitet.', 'In der <b>Arie</b> hält die Handlung an. Eine Figur singt eine schöne, oft verzierte Melodie über ihre Gefühle: Freude, Wut, Trauer oder Liebe.', 'Viele Arien haben die Form A – B – A: Am Ende wird der erste Teil wiederholt und vom Sänger kunstvoll verziert.') + box('Rezitativ = erzählt die Handlung · Arie = zeigt Gefühle mit schöner Melodie'), fig: stageFig('#b8862b'), snd: [MGS.recit(), MGS.arie()], yt: [ytx('Händel: Lascia ch’io pianga', 'Handel Lascia ch\'io pianga Rinaldo')] },
  { h: 'Oratorium und Passion', x: p('Ein <b>Oratorium</b> ist wie eine Oper, aber ohne Bühne, Kostüme und Schauspiel. Es erzählt meist eine Geschichte aus der Bibel.', 'Es gibt Rezitative, Arien und große Chöre. Das berühmteste Oratorium ist der <b>„Messias“</b> von Händel mit dem „Halleluja“.', 'Eine <b>Passion</b> erzählt die Leidensgeschichte von Jesus. Bach schrieb die Matthäus-Passion und die Johannes-Passion.'), fig: works([['Messias', 'Händel, 1742', 'Oratorium'], ['Weihnachtsoratorium', 'Bach, 1734', 'Oratorium'], ['Matthäus-Passion', 'Bach, 1727', 'Passion'], ['Johannes-Passion', 'Bach, 1724', 'Passion']]), snd: [MGS.halle()] },
  { h: 'Die Kantate', x: p('Eine <b>Kantate</b> ist ein Gesangsstück aus mehreren Teilen: Chören, Arien und Rezitativen, begleitet von einem kleinen Orchester.', 'In Leipzig musste Bach fast jeden Sonntag eine neue Kantate für den Gottesdienst liefern. Über 200 seiner Kirchenkantaten sind erhalten.', 'Es gibt auch weltliche Kantaten, zum Beispiel Bachs lustige „Kaffeekantate“ über ein Mädchen, das zu viel Kaffee trinkt.'), fig: row(icon('voice', 'Chor'), icon('violin', 'Orchester'), icon('organ', 'Orgel')), yt: [ytx('Bach: Kaffeekantate', 'Bach Coffee Cantata BWV 211 Netherlands Bach Society'), ytx('Bach: Kantate „Wachet auf“', 'Bach Wachet auf BWV 140 Netherlands Bach Society')] },
  { h: 'Die Fuge', x: p('Die <b>Fuge</b> ist die Königsdisziplin der Barockmusik. Eine Stimme stellt ein kurzes <b>Thema</b> vor.', 'Dann setzt die nächste Stimme mit demselben Thema ein, während die erste weiterspielt. So kommen nach und nach drei oder vier Stimmen dazu.', 'Das klingt wie ein kunstvoller Kanon. Johann Sebastian Bach war der größte Meister der Fuge, zum Beispiel in der „Kunst der Fuge“ oder im „Wohltemperierten Klavier“.'), fig: fugueFig(3), snd: [MGS.kunst(), MGS.fuge()], yt: [ytx('Bach: Kunst der Fuge (Contrapunctus 1)', 'Bach Art of Fugue Contrapunctus 1 Netherlands Bach Society')] }
], [
  ['Was passiert im Rezitativ?', ['Die Handlung wird fast wie gesprochen erzählt.', 'Alle tanzen.', 'Das Orchester spielt allein.']],
  ['Was zeigt eine Arie?', ['die Gefühle einer Figur', 'nur die Uhrzeit', 'den Bühnenumbau']],
  ['Was fehlt beim Oratorium im Vergleich zur Oper?', ['Bühne, Kostüme und Schauspiel', 'der Chor', 'die Arien']],
  ['Was erzählt eine Passion?', ['die Leidensgeschichte von Jesus', 'ein Märchen', 'eine Liebesgeschichte am Hof']],
  ['Wie viele Kirchenkantaten von Bach sind erhalten?', ['über 200', 'genau 3', 'etwa 20']],
  ['Wie beginnt eine Fuge?', ['Eine Stimme stellt allein das Thema vor.', 'Alle Stimmen beginnen gleichzeitig.', 'Mit einem Trommelwirbel.']],
  ['Welches Werk stammt von Händel?', ['Messias', 'Matthäus-Passion', 'Kaffeekantate']]
], [['Oratorium', 'Oper ohne Bühne'], ['Kantate', 'Chöre, Arien und Rezitative'], ['Fuge', 'Thema wandert durch die Stimmen']]);
EXF.lg11 = () => [
  [X.drill('Rezitativ oder Arie?', () => { const i = rnd(2); return { q: 'Rezitativ oder Arie?', snd: i ? MGS.arie('Anhören') : MGS.recit('Anhören'), o: ['Rezitativ (wie gesprochen)', 'Arie (schöne Melodie)'], a: i }; }, 3)],
  [X.do('Sing einen Satz wie ein Rezitativ, fast auf einem Ton: „Ich gehe jetzt nach Hause und mache meine Hausaufgaben.“ Dann sing „Ich bin so froh!“ wie eine Arie mit großer Melodie.')],
  [X.do('Steht auf, wenn ihr das „Halleluja“ hört! Seit den ersten Aufführungen in London stehen viele Zuhörer bei diesem Chor auf.')],
  [X.echo(SQ('Fugenthema', 'voice', MGM.kunst, 96), 'Sing das Fugenthema aus Bachs „Kunst der Fuge“ nach.')]
];
REVIEW.wg3 = { sum: () => [['Barock', '1600–1750. Absolutismus, Ludwig XIV., Schlösser und Hofkapellen. Geistliche und weltliche Musik. Um 1600 Erfindung der Oper (Monteverdi).'], ['Merkmale', 'Generalbass, Terrassendynamik, Solo–Tutti, gleichmäßiger Rhythmus, Verzierungen. Cembalo, Orgel, Violine, Naturtrompete.'], ['Gattungen', 'Concerto grosso (Concertino–Tutti), Solokonzert (schnell–langsam–schnell), Suite (Allemande, Courante, Sarabande, Gigue).'], ['Vokalmusik und Fuge', 'Oper (Rezitativ und Arie), Oratorium, Passion, Kantate. Fuge: Thema wandert durch die Stimmen.']] };

ML('lg12', () => [
  { h: 'Bachs Kindheit', x: p('<b>Johann Sebastian Bach</b> wurde <b>1685 in Eisenach</b> in Thüringen geboren. Seine Familie war eine echte Musikerfamilie: Viele Bachs waren Organisten, Stadtpfeifer und Kantoren.', 'Mit neun Jahren verlor er seine Mutter, mit zehn auch seinen Vater. Er zog zu seinem älteren Bruder nach Ohrdruf, der ihm das Orgel- und Cembalospiel beibrachte.', 'Man erzählt, dass er heimlich nachts bei Mondlicht die Noten seines Bruders abschrieb, um zu üben.'), fig: row(bust('Johann Sebastian Bach', '1685–1750', { h: 'wig', hc: '#e8e2d5', c: '#2a2d36' })) + tl(2) },
  { h: 'Organist, Kapellmeister, Kantor', x: p('Als junger Mann wurde Bach Organist in Arnstadt. Einmal wanderte er über 400 Kilometer zu Fuß nach Lübeck, um den berühmten Organisten Buxtehude zu hören.', 'Später arbeitete er in Weimar und als Kapellmeister am Hof in Köthen. Ab <b>1723</b> war er <b>Thomaskantor in Leipzig</b>: Er leitete den Thomanerchor und schrieb Musik für die Kirchen der Stadt.', 'Bach hatte zwanzig Kinder, von denen einige selbst berühmte Komponisten wurden.'), fig: life([['1685', 'geboren in Eisenach'], ['1703', 'Organist in Arnstadt'], ['1708', 'Hoforganist in Weimar'], ['1717', 'Hofkapellmeister in Köthen'], ['1723', 'Thomaskantor in Leipzig'], ['1750', 'gestorben in Leipzig']]) },
  { h: 'Bachs Werke', x: p('Bach schrieb über 1000 Werke für Orgel, Cembalo, Chor und Orchester. Fast alle Gattungen seiner Zeit kommen darin vor, nur Opern schrieb er nicht.', 'Seine Musik ist sehr kunstvoll gebaut und gleichzeitig voller Gefühl. Viele Musiker halten ihn für den größten Komponisten aller Zeiten.') + box('Bach: Meister der Fuge und der Kirchenmusik – Thomaskantor in Leipzig'), fig: works([['Toccata und Fuge d-Moll', 'um 1705', 'Orgel'], ['Brandenburgische Konzerte', '1721', 'Concerto grosso'], ['Matthäus-Passion', '1727', 'Passion'], ['Weihnachtsoratorium', '1734', 'Oratorium'], ['Das Wohltemperierte Klavier', '1722/1742', 'Präludien und Fugen']]), snd: [MGS.tocc(), MGS.badin(), MGS.menu('Menuett G-Dur (aus dem Notenbüchlein für Anna Magdalena)')], yt: [ytx('Toccata und Fuge d-Moll', 'Bach Toccata and Fugue in D minor BWV 565 Netherlands Bach Society'), ytx('Weihnachtsoratorium: Jauchzet, frohlocket', 'Bach Weihnachtsoratorium Jauchzet frohlocket'), ytx('Brandenburgisches Konzert Nr. 5', 'Bach Brandenburg Concerto 5 Netherlands Bach Society')] },
  { h: 'Vergessen und wiederentdeckt', x: p('Bach starb <b>1750 in Leipzig</b>. Mit seinem Tod endet die Barockzeit. Schon zu Lebzeiten galt sein Stil vielen als altmodisch, und bald war er fast vergessen.', '1829, fast 80 Jahre später, führte der junge <b>Felix Mendelssohn Bartholdy</b> die Matthäus-Passion in Berlin wieder auf. Das Publikum war begeistert.', 'Seitdem wird Bachs Musik auf der ganzen Welt gespielt. Sie fliegt sogar mit der Raumsonde Voyager durchs Weltall.'), fig: row(icon('organ', 'Orgel'), icon('book', 'Noten'), `<figure class="th-ic"><svg viewBox="0 0 64 60" width="64" height="60" aria-hidden="true"><circle cx="32" cy="30" r="12" fill="#e2b444"/><path d="M8 30h12M44 30h12M32 6v12M32 42v12" stroke="#9aa3b2" stroke-width="3"/></svg><figcaption>Voyager im All</figcaption></figure>`) }
], [
  ['Wo wurde Bach geboren?', ['in Eisenach', 'in Halle', 'in Venedig']],
  ['In welchem Jahr wurde Bach geboren?', ['1685', '1756', '1797']],
  ['Was war Bach ab 1723 in Leipzig?', ['Thomaskantor', 'König', 'Opernsänger']],
  ['Welche Gattung schrieb Bach NICHT?', ['Oper', 'Passion', 'Kantate']],
  ['Wer entdeckte 1829 die Matthäus-Passion wieder?', ['Felix Mendelssohn Bartholdy', 'Wolfgang Amadeus Mozart', 'Antonio Vivaldi']],
  ['Wie viele Kinder hatte Bach?', ['zwanzig', 'eines', 'keines']],
  ['Welches Werk ist von Bach?', ['Toccata und Fuge d-Moll', 'Die vier Jahreszeiten', 'Wassermusik']]
], [['Toccata und Fuge d-Moll', 'Orgelwerk'], ['Matthäus-Passion', 'Leidensgeschichte'], ['Brandenburgische Konzerte', 'Concerti grossi']]);
EXF.lg12 = () => [
  [X.pick('Warum schrieb der junge Bach nachts Noten ab?', ['um heimlich zu üben', 'um sie zu verkaufen', 'weil er Hausaufgaben hatte'], 0)],
  [X.do('Bach wanderte über 400 km zu Fuß nach Lübeck. Rechne aus: Wie viele Tage braucht man, wenn man 30 km am Tag geht?')],
  [X.echo(SQ('Menuett', 'piano', '74:1 67:.5 69:.5 71:.5 72:.5 74:1 67:1 67:1', 120), 'Sing die erste Zeile des Menuetts G-Dur auf „la“ nach.'), X.drill('Welches Bach-Werk hörst du?', G.which('Welches Werk ist das?', [['Toccata (Orgel)', MGS.tocc('Anhören')], ['Badinerie (Flöte)', MGS.badin('Anhören')], ['Menuett (Cembalo)', MGS.menu('Anhören')]]), 3)],
  [X.do('Such Bach im Internet oder im Musikbuch: Wie sah er auf dem berühmten Bild von Haußmann aus? Was hält er in der Hand?')]
];

ML('lg13', () => [
  { h: 'Händels Jugend', x: p('<b>Georg Friedrich Händel</b> wurde <b>1685 in Halle</b> an der Saale geboren, im selben Jahr wie Bach. Sein Vater wollte, dass er Jurist wird, und verbot ihm die Musik.', 'Doch der junge Händel übte heimlich auf einem kleinen Spinett auf dem Dachboden. Ein Herzog hörte ihn Orgel spielen und überredete den Vater, ihm Unterricht zu geben.', 'Mit 18 Jahren ging Händel nach Hamburg und spielte dort im Opernorchester Geige und Cembalo.'), fig: row(bust('Georg Friedrich Händel', '1685–1759', { h: 'wig', hc: '#f0ece2', c: '#5a2d6e' })) },
  { h: 'Von Italien nach London', x: p('Händel reiste nach Italien und lernte dort die italienische Oper kennen. Mit seinen eigenen Opern wurde er schnell berühmt.', 'Ab 1712 lebte er in <b>London</b>, wo er für den englischen König arbeitete. Er wurde sogar Engländer und nannte sich George Frideric Handel.', 'Händel war ein Geschäftsmann: Er gründete eigene Opernhäuser, verlor dabei aber auch viel Geld.'), fig: life([['1685', 'geboren in Halle'], ['1703', 'Opernorchester in Hamburg'], ['1706', 'Reise nach Italien'], ['1712', 'Umzug nach London'], ['1742', 'Uraufführung des „Messias“ in Dublin'], ['1759', 'gestorben in London']]) },
  { h: 'Wassermusik und Feuerwerksmusik', x: p('Im Jahr 1717 fuhr König Georg I. mit einem Boot auf der Themse. Auf einem zweiten Boot spielten 50 Musiker Händels <b>Wassermusik</b>.', 'Dem König gefiel sie so gut, dass sie dreimal hintereinander gespielt werden musste. 1749 schrieb Händel die <b>Feuerwerksmusik</b> für ein großes Fest in London.', 'Bei der Probe kamen angeblich 12 000 Menschen, und es gab einen riesigen Stau auf der London Bridge.'), fig: riverFig(), snd: [MGS.fanfare('Festliche Trompeten und Pauken (im Stil)')], yt: [ytx('Händel: Wassermusik (Alla Hornpipe)', 'Handel Water Music Alla Hornpipe'), ytx('Händel: Feuerwerksmusik', 'Handel Music for the Royal Fireworks')] },
  { h: 'Der Messias', x: p('Händels berühmtestes Werk ist das Oratorium <b>„Messias“</b>. Er komponierte es 1741 in nur etwa 24 Tagen.', 'Am bekanntesten ist der Chor <b>„Halleluja“</b>. Bei Aufführungen steht das Publikum traditionell auf, wenn er erklingt.', 'Im Alter wurde Händel blind. Als er 1759 starb, kamen 3000 Menschen zu seinem Begräbnis in der Westminster Abbey.') + box('Händel: Opern und Oratorien – „Messias“ mit dem „Halleluja“'), fig: works([['Messias („Halleluja“)', '1742', 'Oratorium'], ['Wassermusik', '1717', 'Suite'], ['Feuerwerksmusik', '1749', 'Suite'], ['Rinaldo („Lascia ch’io pianga“)', '1711', 'Oper'], ['Judas Maccabaeus („Tochter Zion“)', '1747', 'Oratorium']]), snd: [MGS.halle()], yt: [ytx('Händel: Halleluja', 'Handel Messiah Hallelujah chorus'), ytx('Händel: Lascia ch’io pianga', 'Handel Lascia ch\'io pianga Rinaldo')] }
], [
  ['Wo wurde Händel geboren?', ['in Halle', 'in Eisenach', 'in London']],
  ['Was wollte Händels Vater?', ['dass er Jurist wird', 'dass er Sänger wird', 'dass er König wird']],
  ['In welcher Stadt lebte Händel ab 1712?', ['London', 'Wien', 'Rom']],
  ['Wo wurde die Wassermusik gespielt?', ['auf einem Boot auf der Themse', 'in einer Kirche', 'in einem Schwimmbad']],
  ['Welches Werk enthält das „Halleluja“?', ['der Messias', 'die Wassermusik', 'die Matthäus-Passion']],
  ['Was macht das Publikum traditionell beim „Halleluja“?', ['Es steht auf.', 'Es pfeift.', 'Es verlässt den Saal.']],
  ['Was geschah mit Händel im Alter?', ['Er wurde blind.', 'Er wurde taub.', 'Er wurde König.']]
], [['Wassermusik', 'Boot auf der Themse'], ['Feuerwerksmusik', 'Fest in London 1749'], ['Messias', 'Oratorium mit „Halleluja“']]);
EXF.lg13 = () => [
  [X.pick('Wie übte der junge Händel trotz Verbot?', ['heimlich auf dem Dachboden', 'in der Schule', 'gar nicht'], 0)],
  [X.do('Stell dir vor, du bist der König auf der Themse: Welche Musik würdest du dir für eine Bootsfahrt wünschen? Erzähl es deinem Nachbarn.')],
  [X.do('Wiegt euch im Takt der Wassermusik hin und her, als ob ihr auf einem Boot sitzt.')],
  [X.echo(SQ('Halleluja', 'voice', '74:1 69:.75 71:.25 69:1', 92), 'Sing „Hal-le-lu-ja“ nach – kräftig wie ein Chor!'), X.tap('Klatsch den Halleluja-Rhythmus mit: Hal – le-lu – ja!', 92, [0, 1, 1.75, 2, 4, 5, 5.75, 6])]
];

ML('lg14', () => [
  { h: 'Der rote Priester aus Venedig', x: p('<b>Antonio Vivaldi</b> wurde <b>1678 in Venedig</b> geboren. Sein Vater war Geiger im Markusdom und brachte ihm das Geigenspiel bei.', 'Vivaldi wurde Priester. Wegen seiner roten Haare nannte man ihn „il prete rosso“, den roten Priester.', 'Weil er Asthma hatte, durfte er bald keine Messen mehr lesen. So konnte er sich ganz der Musik widmen.'), fig: row(bust('Antonio Vivaldi', '1678–1741', { h: 'wig', hc: '#b5502a', c: '#1f1f24' })) + tl(2) },
  { h: 'Das Mädchenorchester', x: p('Vivaldi unterrichtete fast 40 Jahre lang am <b>Ospedale della Pietà</b>, einem Waisenhaus für Mädchen in Venedig. Er brachte ihnen Geige und Komponieren bei.', 'Die Mädchen spielten so gut, dass Reisende aus ganz Europa kamen, um ihre Konzerte zu hören. Für sie schrieb Vivaldi viele seiner Konzerte.', 'Die Musikerinnen spielten hinter einem Gitter, damit man sie nicht sehen konnte.'), fig: life([['1678', 'geboren in Venedig'], ['1703', 'Priester und Geigenlehrer am Ospedale della Pietà'], ['1725', '„Die vier Jahreszeiten“ gedruckt'], ['1740', 'Reise nach Wien'], ['1741', 'gestorben in Wien']]) },
  { h: 'Die vier Jahreszeiten', x: p('Vivaldis berühmtestes Werk sind <b>„Die vier Jahreszeiten“</b>: vier Violinkonzerte über Frühling, Sommer, Herbst und Winter.', 'Zu jedem Konzert schrieb er ein Gedicht. Die Musik malt, was im Gedicht steht: Vogelgezwitscher, ein Gewitter, einen bellenden Hund oder klappernde Zähne vor Kälte.', 'Musik, die so etwas beschreibt, nennt man <b>Programmmusik</b>.'), fig: tiles([['🌸', 'Frühling: Vögel'], ['☀️', 'Sommer: Gewitter'], ['🍂', 'Herbst: Jagd'], ['❄️', 'Winter: Zittern']]), snd: [MGS.spring(), SQ('Vogelgezwitscher (im Stil)', 'violin', '88:.25 91:.25 88:.25 91:.25 93:.5 91:.25 88:.25 86:1 88:.25 91:.25 93:.25 91:.25 88:1', 120)], yt: [ytx('Vivaldi: Frühling', 'Vivaldi Four Seasons Spring 1st movement'), ytx('Vivaldi: Sommer (Gewitter)', 'Vivaldi Four Seasons Summer Presto'), ytx('Vivaldi: Winter', 'Vivaldi Four Seasons Winter Allegro non molto')] },
  { h: 'Vivaldis Werke', x: p('Vivaldi schrieb über 500 Konzerte, dazu etwa 50 Opern und viel Kirchenmusik. Er war einer der schnellsten Komponisten seiner Zeit.', 'Am Ende seines Lebens war er aus der Mode gekommen. Er starb 1741 arm in Wien.', 'Erst im 20. Jahrhundert wurde seine Musik wiederentdeckt. Heute gehören „Die vier Jahreszeiten“ zu den meistgespielten Werken der Welt.') + box('Vivaldi: Meister des Solokonzerts – „Die vier Jahreszeiten“'), fig: works([['Die vier Jahreszeiten', '1725', 'Violinkonzerte'], ['Gloria in D-Dur', 'um 1715', 'Kirchenmusik'], ['L’estro armonico', '1711', 'Konzerte'], ['Konzert für zwei Trompeten', '', 'Konzert'], ['Juditha triumphans', '1716', 'Oratorium']]), yt: [ytx('Vivaldi: Gloria', 'Vivaldi Gloria RV 589'), ytx('Vivaldi: Konzert für 2 Trompeten', 'Vivaldi Concerto for two trumpets RV 537')] }
], [
  ['Wo wurde Vivaldi geboren?', ['in Venedig', 'in Rom', 'in Wien']],
  ['Warum hieß Vivaldi „der rote Priester“?', ['wegen seiner roten Haare', 'wegen seines roten Autos', 'weil er immer rot wurde']],
  ['Wen unterrichtete Vivaldi im Ospedale della Pietà?', ['Waisenmädchen', 'Prinzen', 'Mönche']],
  ['Was sind „Die vier Jahreszeiten“?', ['vier Violinkonzerte', 'vier Opern', 'vier Lieder']],
  ['Was nennt man Programmmusik?', ['Musik, die etwas beschreibt oder erzählt', 'Musik aus dem Computer', 'Musik nur für Kinder']],
  ['Wie viele Konzerte schrieb Vivaldi ungefähr?', ['über 500', 'etwa 10', 'genau 4']],
  ['Wo starb Vivaldi?', ['in Wien', 'in Venedig', 'in London']]
], [['Frühling', 'Vogelgezwitscher'], ['Sommer', 'Gewitter'], ['Winter', 'Zähneklappern']]);
EXF.lg14 = () => [
  [X.pick('Welche Haarfarbe hatte Vivaldi?', ['rot', 'blond', 'schwarz'], 0)],
  [X.do('Stell dir vor, du spielst im Mädchenorchester: Spiel mit einer „Luftgeige“ zum Frühling mit – Bogen hin und her!')],
  [X.do('Mal ein Bild zu einer Jahreszeit und überlege: Welche Geräusche würdest du mit Musik nachmachen?'), X.drill('Was malt die Musik?', () => { const i = rnd(2); return { q: 'Was malt die Musik?', snd: i ? { l: 'Anhören', f: t => { for (let k = 0; k < 24; k++) I('violin', 52 + (k % 2) * 7, t + k * 0.09, 0.08, 0.9); I('pauke', 40, t + 0.5, 1, 1.4); I('pauke', 40, t + 1.6, 1, 1.4); return 3; } } : SQ('Anhören', 'violin', '88:.25 91:.25 88:.25 91:.25 93:.5 91:.25 88:.25 86:1', 120), o: ['Vogelgezwitscher', 'Gewitter'], a: i }; }, 3)],
  [X.tap('Klatsch die ersten Töne des Frühlings: ta – ti ti ti – ti ti – taa', 100, [0, 1, 1.5, 2, 2.5, 2.75, 3])]
];

ML('lg15', () => [
  { h: 'Der berühmteste Komponist seiner Zeit', x: p('<b>Georg Philipp Telemann</b> wurde <b>1681 in Magdeburg</b> geboren. Zu seinen Lebzeiten war er viel berühmter als Bach.', 'Als Kind brachte er sich das Spielen auf vielen Instrumenten selbst bei: Flöte, Geige, Zither und Cembalo. Seine Mutter wollte das nicht und versteckte sogar seine Instrumente.', 'Er studierte in Leipzig Jura, gründete dort aber schnell ein Studentenorchester, das „Collegium musicum“.'), fig: row(bust('Georg Philipp Telemann', '1681–1767', { h: 'wig', hc: '#d9d1c2', c: '#2f4f6e' })) },
  { h: 'Musikdirektor in Hamburg', x: p('Ab <b>1721</b> war Telemann <b>Musikdirektor in Hamburg</b>. Er war für die Musik in den fünf Hauptkirchen zuständig und leitete zeitweise auch die Oper.', 'Er organisierte öffentliche Konzerte, für die jeder Bürger eine Eintrittskarte kaufen konnte. Das war damals etwas ganz Neues.', 'Telemann war ein guter Freund von Bach und Taufpate von dessen Sohn Carl Philipp Emanuel.'), fig: life([['1681', 'geboren in Magdeburg'], ['1701', 'Studium in Leipzig, Collegium musicum'], ['1712', 'Musikdirektor in Frankfurt am Main'], ['1721', 'Musikdirektor in Hamburg'], ['1767', 'gestorben in Hamburg']]) },
  { h: 'Über 3000 Werke', x: p('Telemann gilt als einer der fleißigsten Komponisten der Musikgeschichte. Er schrieb über 3000 Werke, darunter Opern, Kantaten, Konzerte und Suiten.', 'Seine Musik ist leicht, fröhlich und gut zu spielen. Er schrieb viel für Liebhaber, die zu Hause musizierten, und gab dafür sogar eine eigene Musikzeitschrift heraus.', 'Besonders gern schrieb er für die Blockflöte und für ungewöhnliche Instrumente wie die Bratsche.'), fig: works([['Tafelmusik', '1733', 'Suiten und Konzerte'], ['Hamburger Ebb’ und Fluth (Wassermusik)', '1723', 'Suite'], ['Bratschenkonzert G-Dur', '', 'Solokonzert'], ['Trompetenkonzert D-Dur', '', 'Solokonzert'], ['Pariser Quartette', '1738', 'Kammermusik']]), snd: [SQ('Fröhliche Blockflöte (im Stil Telemanns)', 'recorder', '72:.5 76:.5 79:.5 76:.5 77:.5 74:.5 76:1 74:.5 72:.5 71:.5 74:.5 72:2', 120)], yt: [ytx('Telemann: Bratschenkonzert G-Dur', 'Telemann Viola Concerto G major'), ytx('Telemann: Tafelmusik', 'Telemann Tafelmusik')] },
  { h: 'Barock im Überblick', x: p('Bach, Händel, Vivaldi und Telemann sind die großen Komponisten des Barock. Alle vier kannten die Musik der anderen, und Telemann und Bach waren sogar befreundet.', 'Mit Bachs Tod im Jahr 1750 endet die Barockzeit. Die jungen Komponisten wollten nun einfachere, natürlichere Musik schreiben.', 'Bald begann eine neue Epoche: die Klassik.') + box('Bach (Eisenach, Leipzig) · Händel (Halle, London) · Vivaldi (Venedig) · Telemann (Magdeburg, Hamburg)'), fig: row(bust('Bach', '', { h: 'wig', hc: '#e8e2d5', c: '#2a2d36' }), bust('Händel', '', { h: 'wig', hc: '#f0ece2', c: '#5a2d6e' }), bust('Vivaldi', '', { h: 'wig', hc: '#b5502a', c: '#1f1f24' }), bust('Telemann', '', { h: 'wig', hc: '#d9d1c2', c: '#2f4f6e' })) }
], [
  ['Wo wurde Telemann geboren?', ['in Magdeburg', 'in Hamburg', 'in Venedig']],
  ['Wer war zu Lebzeiten berühmter als Bach?', ['Telemann', 'Monteverdi', 'Palestrina']],
  ['In welcher Stadt war Telemann ab 1721 Musikdirektor?', ['Hamburg', 'Leipzig', 'Rom']],
  ['Wie viele Werke schrieb Telemann ungefähr?', ['über 3000', 'etwa 30', 'genau 300']],
  ['Was organisierte Telemann in Hamburg?', ['öffentliche Konzerte mit Eintrittskarten', 'Fußballspiele', 'Schulen für Mönche']],
  ['Wessen Taufpate war Telemann?', ['eines Sohnes von Bach', 'von Mozart', 'von Händel']],
  ['Mit wessen Tod endet die Barockzeit?', ['mit Bachs Tod 1750', 'mit Mozarts Tod 1791', 'mit Händels Geburt 1685']]
], [['Bach', 'Leipzig'], ['Händel', 'London'], ['Telemann', 'Hamburg']]);
EXF.lg15 = () => [
  [X.pick('Was tat Telemanns Mutter, weil sie nicht wollte, dass er Musiker wird?', ['Sie versteckte seine Instrumente.', 'Sie kaufte ihm eine Orgel.', 'Sie schickte ihn nach London.'], 0)],
  [X.do('Plane ein Konzert wie Telemann: Wie würdest du Werbung machen, damit viele Leute kommen? Entwirf ein kleines Plakat.')],
  [X.echo(SQ('Telemann-Melodie', 'recorder', '72:.5 76:.5 79:.5 76:.5 77:.5 74:.5 76:1', 120), 'Sing oder pfeif die fröhliche Melodie nach.')],
  [X.drill('Wer war wo?', () => { const L = [['Bach', 'Leipzig'], ['Händel', 'London'], ['Vivaldi', 'Venedig'], ['Telemann', 'Hamburg']], i = rnd(4); return { q: 'Wo wirkte ' + L[i][0] + '?', o: L.map(x => x[1]), a: i }; }, 4)]
];
REVIEW.wg4 = { sum: () => [['Bach', '1685 Eisenach – 1750 Leipzig. Thomaskantor, 20 Kinder, Meister der Fuge. Toccata und Fuge d-Moll, Brandenburgische Konzerte, Matthäus-Passion, Weihnachtsoratorium.'], ['Händel', '1685 Halle – 1759 London. Opern und Oratorien. Wassermusik, Feuerwerksmusik, Messias mit „Halleluja“.'], ['Vivaldi', '1678 Venedig – 1741 Wien. „Roter Priester“, Mädchenorchester, über 500 Konzerte. Die vier Jahreszeiten.'], ['Telemann', '1681 Magdeburg – 1767 Hamburg. Über 3000 Werke, öffentliche Konzerte. Tafelmusik, Bratschenkonzert.']] };

/* ---------- 7. Klasse: Wiener Klassik ---------- */
ML('lg16', () => [
  { h: 'Eine neue Zeit: die Aufklärung', x: p('Nach dem Barock begann um <b>1750</b> die Epoche der <b>Klassik</b>. Sie dauerte bis etwa 1820.', 'Es war die Zeit der <b>Aufklärung</b>: Die Menschen sollten selbst denken und ihren Verstand gebrauchen. 1789 brach die Französische Revolution aus, und die Bürger forderten Freiheit und Gleichheit.', 'Die Bürger wurden auch in der Musik wichtiger: Sie besuchten öffentliche Konzerte, kauften Noten und spielten selbst Klavier.'), fig: tl(3) },
  { h: 'Musikstadt Wien', x: p('Das Zentrum der Musik war damals <b>Wien</b>, die Hauptstadt der Habsburger. Dort lebten und arbeiteten die drei großen Komponisten <b>Haydn, Mozart und Beethoven</b>.', 'Darum spricht man von der <b>Wiener Klassik</b>. Die drei kannten sich: Haydn war mit Mozart befreundet und gab dem jungen Beethoven Unterricht.', 'Das Wort „klassisch“ bedeutet hier so viel wie vorbildlich und ausgewogen.'), fig: row(bust('Joseph Haydn', '1732–1809', { h: 'rolls', hc: '#ece7dc', c: '#3a4f7a' }), bust('W. A. Mozart', '1756–1791', { h: 'rolls', hc: '#f3efe6', c: '#a03a5c' }), bust('L. v. Beethoven', '1770–1827', { h: 'wild', hc: '#4a4a4a', c: '#24324f' })) },
  { h: 'So klingt die Klassik', x: p('Die Musik der Klassik soll <b>natürlich, klar und verständlich</b> sein. Die Melodien sind sanglich und leicht zu merken.', 'Oft bestehen sie aus zwei gleich langen Teilen, die wie <b>Frage und Antwort</b> zusammenpassen. Das nennt man eine <b>Periode</b>.', 'Die Begleitung ist einfach, zum Beispiel mit dem „Alberti-Bass“, bei dem die Töne eines Akkords nacheinander gespielt werden.') + box('Klassik: klare, sangliche Melodien – Frage und Antwort – einfache Begleitung – Kontraste'), fig: parts([['Frage', '4 Takte, offen'], ['Antwort', '4 Takte, geschlossen']], ['#2f6fb5', '#178a4a']), snd: [MGS.frage(), MGS.alberti()] },
  { h: 'Neue Klänge, neue Instrumente', x: p('Statt des Cembalos spielte man nun das <b>Hammerklavier</b>. Auf ihm konnte man leise und laut spielen, darum hieß es auch „Pianoforte“.', 'Die Lautstärke ändert sich jetzt auch allmählich: Das <b>Crescendo</b> wurde in Mannheim berühmt. Die Musiker spielten so lebendig, dass manche Zuhörer vor Aufregung aufsprangen.', 'Der Generalbass verschwand, und die <b>Klarinette</b> kam neu ins Orchester.'), fig: row(icon('piano', 'Hammerklavier'), icon('clarinet', 'Klarinette'), icon('horn', 'Horn'), icon('violin', 'Streicher')), snd: [MGS.nacht(), { l: 'Mannheimer Crescendo', f: t => { for (let i = 0; i < 12; i++) [60, 64, 67, 72].forEach(m => I('violin', m + (i > 7 ? 2 : 0), t + i * 0.25, 0.22, 0.1 + i * 0.08)); return 3.4; } }] }
], [
  ['Wann begann ungefähr die Klassik?', ['um 1750', 'um 1600', 'um 1900']],
  ['Welche Stadt war das Zentrum der Klassik?', ['Wien', 'Venedig', 'Leipzig']],
  ['Wer gehört zur Wiener Klassik?', ['Haydn, Mozart und Beethoven', 'Bach, Händel und Vivaldi', 'Schubert, Wagner und Liszt']],
  ['Was ist eine Periode in der Musik?', ['zwei Teile wie Frage und Antwort', 'ein sehr langes Stück', 'eine Pause']],
  ['Welches Instrument ersetzte das Cembalo?', ['das Hammerklavier', 'die Orgel', 'die Gitarre']],
  ['Was bedeutet Aufklärung?', ['Menschen sollen selbst denken', 'Musik darf nur in der Kirche erklingen', 'Kerzen werden durch Lampen ersetzt']],
  ['Welches Instrument kam neu ins Orchester?', ['die Klarinette', 'die Blockflöte', 'die Laute']]
], [['Periode', 'Frage und Antwort'], ['Alberti-Bass', 'Akkordtöne nacheinander'], ['Pianoforte', 'leise und laut spielbar']]);
EXF.lg16 = () => [
  [X.pick('Was forderten die Bürger in der Französischen Revolution?', ['Freiheit und Gleichheit', 'mehr Kirchenmusik', 'einen neuen König'], 0)],
  [X.drill('Barock oder Klassik?', () => { const i = rnd(2); return { q: 'Barock oder Klassik?', snd: i ? MGS.nacht('Anhören') : MGS.tocc('Anhören'), o: ['Barock', 'Klassik'], a: i, w: i ? 'Klare Melodie, leichte Begleitung: Klassik (Mozart).' : 'Orgel und Verzierungen: Barock (Bach).' }; }, 3)],
  [X.do('Frage und Antwort: Sing eine kurze Melodie, die „offen“ endet (wie eine Frage). Dein Partner singt eine Antwort, die „fertig“ klingt.')],
  [X.do('Crescendo-Spiel: Fangt ganz leise an zu klatschen und werdet langsam immer lauter – wie die Mannheimer Musiker.')]
];

ML('lg17', () => [
  { h: 'Was ist eine Sinfonie?', x: p('Die <b>Sinfonie</b> ist das wichtigste Werk für Orchester. Das Wort kommt aus dem Griechischen und bedeutet „Zusammenklang“.', 'Eine klassische Sinfonie hat meistens <b>vier Sätze</b>, die sich im Tempo und im Charakter unterscheiden. Zwischen den Sätzen gibt es kurze Pausen, in denen man nicht klatscht.', 'Joseph Haydn schrieb 104 Sinfonien. Man nennt ihn darum den „Vater der Sinfonie“.'), fig: parts([['1. Satz', 'schnell, kraftvoll'], ['2. Satz', 'langsam, gesanglich'], ['3. Satz', 'Menuett, Tanz'], ['4. Satz', 'schnell, fröhlich']]) },
  { h: 'Das klassische Orchester', x: p('Das Orchester der Klassik ist größer als im Barock, mit etwa 30 bis 40 Musikern. Die Streicher bilden die Grundlage.', 'Die Holzbläser spielen meistens paarweise: zwei Flöten, zwei Oboen, zwei Klarinetten und zwei Fagotte. Dazu kommen Hörner, Trompeten und Pauken.', 'Einen Dirigenten mit Taktstock gab es noch kaum. Meist leitete der erste Geiger oder der Komponist am Klavier.'), fig: orchFig(), snd: [MGS.nacht('Streicher: Mozart, „Eine kleine Nachtmusik“'), MGS.fifth()] },
  { h: 'Der erste Satz: zwei Themen', x: p('Der erste Satz einer Sinfonie hat oft eine besondere Form, die <b>Sonatenhauptsatzform</b>. Darin gibt es zwei unterschiedliche Themen.', 'Das erste Thema ist meist kräftig, das zweite eher gesanglich. In der <b>Exposition</b> werden sie vorgestellt, in der <b>Durchführung</b> verarbeitet und in der <b>Reprise</b> wiederholt.', 'So entsteht eine spannende Geschichte zwischen zwei Gegensätzen.') + box('Sonatenhauptsatzform: Exposition – Durchführung – Reprise'), fig: parts([['Exposition', 'Thema 1 und 2'], ['Durchführung', 'Themen verarbeitet'], ['Reprise', 'Themen kehren zurück']], ['#2f6fb5', '#c77406', '#2f6fb5']), snd: [MGS.themen()] },
  { h: 'Berühmte Sinfonien', x: p('Haydns Sinfonie Nr. 94 heißt „mit dem Paukenschlag“: Im langsamen Satz wird das Publikum plötzlich mit einem lauten Schlag geweckt.', 'Mozarts Sinfonie Nr. 40 in g-Moll beginnt unruhig und drängend. Beethovens 5. Sinfonie startet mit vier Tönen, die fast jeder kennt: ta-ta-ta-taaa.', 'Beethoven machte die Sinfonie immer größer. In seiner 9. Sinfonie singen am Ende sogar ein Chor und Solisten die „Ode an die Freude“.'), fig: works([['Sinfonie Nr. 94 „Paukenschlag“', 'Haydn, 1791', 'Sinfonie'], ['Sinfonie Nr. 40 g-Moll', 'Mozart, 1788', 'Sinfonie'], ['5. Sinfonie c-Moll', 'Beethoven, 1808', 'Sinfonie'], ['9. Sinfonie mit Chor', 'Beethoven, 1824', 'Sinfonie']]), snd: [MGS.pauke(), MGS.sym40(), MGS.ode()], yt: [ytx('Haydn: Paukenschlag-Sinfonie', 'Haydn Symphony 94 Surprise Andante'), ytx('Beethoven: 5. Sinfonie', 'Beethoven Symphony 5 1st movement'), ytx('Mozart: Sinfonie Nr. 40', 'Mozart Symphony 40 Molto allegro')] }
], [
  ['Was bedeutet „Sinfonie“?', ['Zusammenklang', 'Einzelgesang', 'Tanz']],
  ['Wie viele Sätze hat eine klassische Sinfonie meistens?', ['vier', 'zwei', 'zwölf']],
  ['Welcher Satz ist oft ein Menuett?', ['der 3. Satz', 'der 1. Satz', 'der 2. Satz']],
  ['Wer gilt als „Vater der Sinfonie“?', ['Joseph Haydn', 'Johann Sebastian Bach', 'Richard Wagner']],
  ['Wie heißen die Teile der Sonatenhauptsatzform?', ['Exposition, Durchführung, Reprise', 'Strophe, Refrain, Bridge', 'Allemande, Courante, Gigue']],
  ['Was passiert in Haydns „Paukenschlag-Sinfonie“?', ['Ein plötzlicher lauter Schlag weckt das Publikum.', 'Die Musiker gehen nach Hause.', 'Ein Chor singt.']],
  ['In welcher Sinfonie singt am Ende ein Chor?', ['Beethovens 9. Sinfonie', 'Mozarts 40. Sinfonie', 'Haydns 94. Sinfonie']]
], [['1. Satz', 'schnell, zwei Themen'], ['2. Satz', 'langsam'], ['3. Satz', 'Menuett']]);
EXF.lg17 = () => [
  [X.pick('Wann klatscht man in einem Sinfoniekonzert?', ['erst nach dem letzten Satz', 'nach jedem Satz', 'mitten im Satz'], 0)],
  [X.do('Paukenschlag-Spiel: Alle summen ganz leise eine Melodie. Plötzlich gibt einer das Zeichen – und alle klatschen einmal laut. Wer erschrickt?')],
  [X.drill('Kräftiges oder gesangliches Thema?', () => { const i = rnd(2); return { q: 'Thema 1 (kräftig) oder Thema 2 (gesanglich)?', snd: i ? SQ('Anhören', 'flute', '79:2 77:1 76:1 74:1.5 76:.5 74:2 72:3', 84) : ENS('Anhören', [['violin', '72:1 72:.5 76:.5 79:1 79:1 76:.5 79:.5 84:2'], ['trumpet', '72:1 r:1 79:1 r:1 72:2', 0.5]], 126), o: ['kräftig', 'gesanglich'], a: i }; }, 3)],
  [X.tap('Klatsch Beethovens Schicksalsmotiv: (Pause) ta-ta-ta TAAA!', 160, [0.5, 1, 1.5, 2])]
];

ML('lg18', () => [
  { h: 'Das Streichquartett', x: p('Ein <b>Streichquartett</b> besteht aus vier Streichern: zwei Violinen, einer Bratsche und einem Violoncello. Alle vier sind gleich wichtig.', 'Der Dichter Goethe verglich das Quartett mit einem Gespräch unter vier klugen Menschen, die sich unterhalten.', 'Joseph Haydn machte das Streichquartett berühmt und schrieb fast 70 davon. Man nennt ihn deshalb auch den „Vater des Streichquartetts“.'), fig: quartet(), snd: [MGS.kaiser()], yt: [ytx('Haydn: Kaiserquartett (2. Satz)', 'Haydn Emperor Quartet op 76 no 3 Poco adagio')] },
  { h: 'Das Kaiserquartett', x: p('Haydns Streichquartett op. 76 Nr. 3 heißt <b>„Kaiserquartett“</b>. Im zweiten Satz erklingt eine Melodie, die Haydn 1797 für den Kaiser von Österreich geschrieben hat: „Gott erhalte Franz den Kaiser“.', 'Diese Melodie wird heute noch gesungen: Sie ist die Melodie der <b>deutschen Nationalhymne</b>.', 'Im Quartett wandert die Melodie nacheinander durch alle vier Instrumente, während die anderen begleiten.'), fig: staff({ w: 340, clef: 'g', notes: ['g4', 'a4', 'h4', 'a4', 'c5', 'h4', 'a4', 'g4'].map(n => ({ n, d: 'q' })) }), snd: [MGS.kaiser()] },
  { h: 'Solokonzert und Kadenz', x: p('Auch in der Klassik gibt es das <b>Solokonzert</b> mit drei Sätzen: schnell – langsam – schnell. Mozart schrieb über 20 Klavierkonzerte und spielte den Solopart oft selbst.', 'Kurz vor dem Ende des ersten Satzes hört das Orchester auf, und der Solist spielt allein die <b>Kadenz</b>. Hier zeigt er, was er kann, früher oft frei erfunden.', 'Berühmt sind auch Mozarts Hornkonzerte und sein Klarinettenkonzert.'), fig: soloTutti(), snd: [MGS.virtuos('Kadenz: Der Solist spielt allein (im Stil)')], yt: [ytx('Mozart: Klarinettenkonzert (Adagio)', 'Mozart Clarinet Concerto Adagio'), ytx('Mozart: Hornkonzert Nr. 4 (Rondo)', 'Mozart Horn Concerto 4 Rondo')] },
  { h: 'Die Sonate', x: p('Eine <b>Sonate</b> ist ein Werk für ein Instrument allein, meistens Klavier, oder für ein Instrument mit Klavierbegleitung. Sie hat drei oder vier Sätze.', 'Mit dem neuen Hammerklavier spielten nun auch viele Bürger zu Hause Sonaten.', 'Mozarts Klaviersonate in A-Dur endet mit dem berühmten <b>„Rondo alla turca“</b>, das wie eine türkische Militärkapelle klingt. Beethoven schrieb 32 Klaviersonaten, zum Beispiel die „Mondscheinsonate“.') + box('Streichquartett: 2 Violinen, Bratsche, Cello · Sonate: für Klavier (oder ein Instrument + Klavier)'), fig: row(icon('piano', 'Hammerklavier')) + works([['Klaviersonate A-Dur KV 331 („Alla turca“)', 'Mozart, 1783', 'Sonate'], ['Mondscheinsonate', 'Beethoven, 1801', 'Sonate'], ['Kaiserquartett op. 76 Nr. 3', 'Haydn, 1797', 'Streichquartett']]), snd: [MGS.turca(), MGS.mond()], yt: [ytx('Mozart: Rondo alla turca', 'Mozart Rondo alla turca piano'), ytx('Beethoven: Mondscheinsonate', 'Beethoven Moonlight Sonata 1st movement')] }
], [
  ['Welche Instrumente spielen im Streichquartett?', ['zwei Violinen, Bratsche, Cello', 'vier Gitarren', 'Klavier, Flöte, Trompete, Pauke']],
  ['Wer gilt als „Vater des Streichquartetts“?', ['Joseph Haydn', 'Ludwig van Beethoven', 'Antonio Vivaldi']],
  ['Welche Melodie steckt im „Kaiserquartett“?', ['die Melodie der deutschen Nationalhymne', 'die Ode an die Freude', 'das Halleluja']],
  ['Was ist eine Kadenz im Solokonzert?', ['Der Solist spielt allein und zeigt sein Können.', 'Das Orchester stimmt die Instrumente.', 'Alle machen eine lange Pause.']],
  ['Für welches Instrument sind die meisten Sonaten?', ['Klavier', 'Pauke', 'Orgel']],
  ['Wie heißt der letzte Satz von Mozarts A-Dur-Sonate?', ['Rondo alla turca', 'Halleluja', 'Air']],
  ['Wie viele Klaviersonaten schrieb Beethoven?', ['32', '4', '104']]
], [['Streichquartett', 'vier Streicher'], ['Kadenz', 'Solist allein'], ['Sonate', 'Werk für Klavier']]);
EXF.lg18 = () => [
  [X.do('Führt ein „Quartett-Gespräch“: Vier Kinder unterhalten sich nur mit Klatschen. Einer beginnt, die anderen antworten nacheinander.')],
  [X.echo(SQ('Kaiserhymne', 'voice', MGM.kaiser, 76), 'Sing die Melodie des Kaiserquartetts nach. Erkennst du sie?')],
  [X.pick('Wann spielt der Solist die Kadenz?', ['kurz vor dem Ende des ersten Satzes', 'ganz am Anfang', 'in der Pause'], 0)],
  [X.drill('Welches Werk ist das?', G.which('Welches Werk ist das?', [['Rondo alla turca', MGS.turca('Anhören')], ['Mondscheinsonate', MGS.mond('Anhören')], ['Kaiserquartett', MGS.kaiser('Anhören')]]), 3)]
];

ML('lg19', () => [
  { h: 'Opera seria und Opera buffa', x: p('In der Klassik gab es zwei Arten der italienischen Oper. Die <b>Opera seria</b> ist ernst und handelt von Göttern, Helden und Königen.', 'Die <b>Opera buffa</b> ist lustig: Hier treten Diener, Bauern und Bürger auf, und es gibt viele Verwechslungen und Streiche.', 'Mozarts „Die Hochzeit des Figaro“ ist eine berühmte Opera buffa. Ein schlauer Diener legt darin seinen Herrn, einen Grafen, herein.'), fig: stageFig('#2f6fb5'), yt: [ytx('Mozart: Figaro (Ouvertüre)', 'Mozart Le nozze di Figaro Overture')] },
  { h: 'Das Singspiel', x: p('Das <b>Singspiel</b> ist eine deutsche Form der Oper. Statt der Rezitative wird hier <b>gesprochen</b>, und dazwischen gibt es Lieder, Arien und Chöre.', 'So konnte jeder die Handlung gut verstehen. Das Singspiel war beim Wiener Publikum sehr beliebt.', 'Mozarts bekannteste Singspiele sind „Die Entführung aus dem Serail“ und „Die Zauberflöte“.') + box('Singspiel = deutsche Oper mit gesprochenen Dialogen statt Rezitativen'), fig: parts([['gesprochen', 'Dialog'], ['gesungen', 'Lied oder Arie'], ['gesprochen', 'Dialog'], ['gesungen', 'Chor']], ['#555b66', '#a03a5c', '#555b66', '#a03a5c']) },
  { h: 'Die Zauberflöte', x: p('<b>„Die Zauberflöte“</b> (1791) ist Mozarts berühmteste Oper. Der Prinz Tamino soll die Prinzessin Pamina retten und bekommt dafür eine Zauberflöte.', 'Begleitet wird er vom lustigen Vogelfänger <b>Papageno</b>, der mit seiner Panflöte und seinen Glöckchen auftritt. Papageno sucht eine Frau und findet schließlich Papagena.', 'Die geheimnisvolle <b>Königin der Nacht</b> singt eine der schwierigsten Arien überhaupt, mit sehr hohen, schnellen Tönen.'), fig: row(bust('Papageno', 'Vogelfänger', { h: 'wild', hc: '#3f7d5a', c: '#7fb069' }), bust('Königin der Nacht', 'Sopran', { h: 'bun', hc: '#1f1f24', c: '#1f2a48' })), snd: [MGS.papa(), SQ('Koloratur wie bei der Königin der Nacht (im Stil)', 'voice', '77:.25 81:.25 84:.25 89:.5 84:.25 81:.25 77:.25 81:.25 84:.25 89:.5 88:.25 86:.25 84:1', 120)], yt: [ytx('Zauberflöte: Der Vogelfänger bin ich ja', 'Mozart Zauberflöte Der Vogelfänger bin ich ja'), ytx('Zauberflöte: Arie der Königin der Nacht', 'Mozart Queen of the Night aria Der Hölle Rache')] },
  { h: 'Arien, Duette, Ensembles', x: p('In der klassischen Oper singen nicht nur Einzelne. Im <b>Duett</b> singen zwei Personen gemeinsam, zum Beispiel Papageno und Papagena mit ihrem lustigen „Pa-pa-pa“.', 'Im <b>Ensemble</b> singen mehrere Figuren gleichzeitig, jede mit eigenen Gedanken. Das konnte Mozart besonders gut.', 'Vor der Oper spielt das Orchester eine <b>Ouvertüre</b>, die auf die Handlung einstimmt.'), fig: works([['Die Zauberflöte', '1791', 'Singspiel'], ['Die Entführung aus dem Serail', '1782', 'Singspiel'], ['Die Hochzeit des Figaro', '1786', 'Opera buffa'], ['Don Giovanni', '1787', 'Oper'], ['Fidelio (Beethoven)', '1805/1814', 'Oper']]), snd: [ENS('Duett: zwei Stimmen gemeinsam (im Stil)', [['voice', '67:.5 67:.5 69:.5 71:.5 72:1 71:1 69:2'], ['voice', '64:.5 64:.5 65:.5 67:.5 69:1 67:1 65:2', 0.7]], 112)], yt: [ytx('Zauberflöte: Pa-pa-pa-Duett', 'Mozart Zauberflöte Papageno Papagena Duett')] }
], [
  ['Was ist eine Opera buffa?', ['eine lustige Oper', 'eine Oper ohne Musik', 'eine Oper über Götter']],
  ['Was ist beim Singspiel anders als bei der italienischen Oper?', ['Es wird gesprochen statt Rezitative zu singen.', 'Es gibt kein Orchester.', 'Es wird nur getanzt.']],
  ['Wer ist Papageno?', ['ein lustiger Vogelfänger', 'ein König', 'ein Dirigent']],
  ['Wann wurde „Die Zauberflöte“ uraufgeführt?', ['1791', '1607', '1876']],
  ['Was ist eine Ouvertüre?', ['das Orchestervorspiel vor der Oper', 'das letzte Lied', 'eine Pause']],
  ['Was ist ein Duett?', ['zwei singen gemeinsam', 'einer singt allein', 'das Orchester spielt allein']],
  ['Wer singt in der Zauberflöte sehr hohe, schnelle Töne?', ['die Königin der Nacht', 'Papageno', 'Tamino']]
], [['Opera seria', 'ernst, Helden und Götter'], ['Opera buffa', 'lustig, Diener und Bürger'], ['Singspiel', 'deutsch, mit Sprechtext']]);
EXF.lg19 = () => [
  [X.drill('Ernst oder lustig?', () => { const L = [['Ein Held kämpft gegen einen Gott.', 0], ['Ein Diener versteckt sich im Schrank.', 1], ['Eine Königin trauert um ihren Sohn.', 0], ['Zwei Freunde verkleiden sich und verwirren alle.', 1]], x = pick(L); return { q: '„' + x[0] + '“ – eher Opera seria oder Opera buffa?', o: ['Opera seria (ernst)', 'Opera buffa (lustig)'], a: x[1] }; }, 3)],
  [X.do('Spielt eine Mini-Szene als Singspiel: Sprecht einen kurzen Dialog und singt dann gemeinsam einen Satz, z. B. „Wir haben es geschafft!“')],
  [X.echo(MGS.papa('Papagenos Flöte'), 'Sing Papagenos fünf Töne nach – erst langsam, dann schneller.')],
  [X.do('Singt mit einem Partner das „Pa-pa-pa“-Duett: Einer singt „Pa“, der andere antwortet „pa“, immer schneller.')]
];
REVIEW.wg5 = { sum: () => [['Klassik', 'ca. 1750–1820, Aufklärung, Wien. Haydn, Mozart, Beethoven. Klare Melodien, Periode (Frage–Antwort), Alberti-Bass, Hammerklavier, Crescendo.'], ['Sinfonie', '4 Sätze: schnell – langsam – Menuett – schnell. 1. Satz: Sonatenhauptsatzform (Exposition, Durchführung, Reprise). Orchester mit 30–40 Musikern.'], ['Kammermusik und Konzert', 'Streichquartett (2 Violinen, Bratsche, Cello), Solokonzert mit Kadenz, Sonate für Klavier.'], ['Oper', 'Opera seria (ernst), Opera buffa (lustig), Singspiel (deutsch, gesprochen). Zauberflöte: Papageno, Königin der Nacht.']] };

ML('lg20', () => [
  { h: 'Vom Chorknaben zum Kapellmeister', x: p('<b>Joseph Haydn</b> wurde <b>1732 in Rohrau</b> in Niederösterreich geboren. Sein Vater war Wagenbauer und spielte gern Harfe.', 'Mit acht Jahren wurde Joseph Chorknabe am Stephansdom in Wien. Als er in den Stimmbruch kam, wurde er entlassen und stand plötzlich ohne Geld auf der Straße.', 'Er schlug sich mit Musikunterricht und Gelegenheitsjobs durch und brachte sich das Komponieren größtenteils selbst bei.'), fig: row(bust('Joseph Haydn', '1732–1809', { h: 'rolls', hc: '#ece7dc', c: '#3a4f7a' })) + tl(3) },
  { h: 'Fast 30 Jahre bei den Esterházys', x: p('1761 wurde Haydn Kapellmeister bei der reichen Fürstenfamilie <b>Esterházy</b> in Ungarn. Dort leitete er fast 30 Jahre lang das Orchester.', 'Er musste jeden Tag neue Musik liefern: Sinfonien, Opern und Kammermusik. Seine Musiker liebten ihn und nannten ihn „Papa Haydn“.', 'Weil er weit weg von den großen Städten lebte, sagte er: „Ich war von der Welt abgesondert, so musste ich original werden.“'), fig: life([['1732', 'geboren in Rohrau'], ['1740', 'Chorknabe am Stephansdom in Wien'], ['1761', 'Kapellmeister bei Fürst Esterházy'], ['1791', 'erste Reise nach London'], ['1797', 'Kaiserhymne'], ['1809', 'gestorben in Wien']]) },
  { h: 'Die Abschiedssinfonie', x: p('Einmal blieb der Fürst mit dem Orchester viel länger im Sommerschloss als geplant. Die Musiker sehnten sich nach ihren Familien.', 'Da schrieb Haydn die <b>„Abschiedssinfonie“</b>. Im letzten Satz hört ein Musiker nach dem anderen auf, bläst seine Kerze aus und geht.', 'Am Ende spielen nur noch zwei Geigen. Der Fürst verstand die Botschaft, und am nächsten Tag durften alle nach Hause fahren.'), fig: `<svg class="th-svg" viewBox="0 0 320 110" role="img" aria-label="Kerzen gehen nacheinander aus">${[0, 1, 2, 3, 4, 5].map(i => `<g><rect x="${24 + i * 48}" y="50" width="16" height="44" rx="3" fill="#f3efe6" stroke="#c9b48a"/><path class="mg-step" style="animation:mgOut 6s ${i * 0.8}s infinite" d="M${32 + i * 48} 48c-6-8 0-16 0-22 0 6 6 14 0 22z" fill="#f2b632"/></g>`).join('')}<style>@keyframes mgOut{0%,40%{opacity:1}50%,100%{opacity:0}}</style></svg>`, snd: [MGS.abschied()], yt: [ytx('Haydn: Abschiedssinfonie (Finale)', 'Haydn Farewell Symphony 45 finale musicians leave')] },
  { h: 'Haydns Werke', x: p('Auf seinen Reisen nach <b>London</b> wurde Haydn gefeiert wie ein Star. Dort entstand auch die Sinfonie „mit dem Paukenschlag“.', 'Im Alter schrieb er das große Oratorium <b>„Die Schöpfung“</b> über die Erschaffung der Welt. Haydn starb 1809 in Wien.', 'Er hinterließ 104 Sinfonien und fast 70 Streichquartette.') + box('Haydn: „Vater der Sinfonie und des Streichquartetts“ – „Papa Haydn“'), fig: works([['Sinfonie Nr. 94 „Paukenschlag“', '1791', 'Sinfonie'], ['Sinfonie Nr. 45 „Abschied“', '1772', 'Sinfonie'], ['Kaiserquartett op. 76 Nr. 3', '1797', 'Streichquartett'], ['Die Schöpfung', '1798', 'Oratorium'], ['Trompetenkonzert Es-Dur', '1796', 'Solokonzert']]), snd: [MGS.pauke(), MGS.kaiser()], yt: [ytx('Haydn: Trompetenkonzert (3. Satz)', 'Haydn Trumpet Concerto 3rd movement'), ytx('Haydn: Die Schöpfung', 'Haydn Die Schöpfung Die Himmel erzählen')] }
], [
  ['Wo wurde Haydn geboren?', ['in Rohrau in Niederösterreich', 'in Salzburg', 'in Bonn']],
  ['Warum musste Haydn den Knabenchor verlassen?', ['wegen des Stimmbruchs', 'weil er zu laut war', 'weil er nach London zog']],
  ['Für welche Fürstenfamilie arbeitete Haydn fast 30 Jahre?', ['Esterházy', 'Medici', 'Habsburg']],
  ['Was passiert am Ende der Abschiedssinfonie?', ['Die Musiker hören nacheinander auf und gehen.', 'Alle spielen immer lauter.', 'Ein Chor singt.']],
  ['Wie nannten ihn seine Musiker?', ['„Papa Haydn“', '„Wunderkind“', '„roter Priester“']],
  ['Welches Oratorium schrieb Haydn?', ['Die Schöpfung', 'Der Messias', 'Die Zauberflöte']],
  ['Wie viele Sinfonien schrieb Haydn?', ['104', '9', '41']]
], [['Abschiedssinfonie', 'Musiker gehen nacheinander'], ['Paukenschlag', 'Überraschung im langsamen Satz'], ['Die Schöpfung', 'Oratorium']]);
EXF.lg20 = () => [
  [X.pick('Wovon lebte Haydn nach dem Knabenchor?', ['von Musikunterricht und Gelegenheitsjobs', 'von seinem Erbe', 'als König'], 0)],
  [X.do('Spielt die Abschiedssinfonie nach: Alle summen eine Melodie. Nach und nach hört einer auf, steht leise auf und setzt sich woanders hin – bis nur noch zwei summen.')],
  [X.drill('Wie viele Instrumente spielen noch?', () => { const n = 1 + rnd(4), parts2 = [['violin', 0], ['violin', -5], ['horn', -12], ['cello', -24]].slice(0, n); return { q: 'Wie viele Instrumente spielen?', snd: { l: 'Anhören', f: t => { parts2.forEach(([inst, tr]) => mel('72:1 71:1 69:1 71:1 72:2').reduce((x, [m, len]) => { I(inst, m + tr, t + x * 0.6, len * 0.55, 0.7); return x + len; }, 0)); return 4.4; } }, o: ['1', '2', '3', '4'], a: n - 1 }; }, 3)],
  [X.echo(SQ('Paukenschlag-Melodie', 'voice', '60:1 60:1 64:1 64:1 67:1 67:1 64:2', 120), 'Sing die Melodie leise nach – und dann klatsch einmal kräftig!')]
];

ML('lg21', () => [
  { h: 'Das Wunderkind aus Salzburg', x: p('<b>Wolfgang Amadeus Mozart</b> wurde am 27. Januar <b>1756 in Salzburg</b> geboren. Sein Vater Leopold war Geiger und ein strenger, aber guter Lehrer.', 'Schon mit drei Jahren suchte Wolfgang am Klavier nach schönen Klängen, mit fünf komponierte er erste kleine Stücke. Seine Schwester „Nannerl“ war ebenfalls eine hervorragende Pianistin.', 'Mozart konnte Musik nach einmaligem Hören aufschreiben und spielte sogar mit verdecktem Klavier.'), fig: row(bust('Wolfgang Amadeus Mozart', '1756–1791', { h: 'rolls', hc: '#f3efe6', c: '#a03a5c' })) + tl(3) },
  { h: 'Reisen durch Europa', x: p('Ab seinem sechsten Lebensjahr reiste der Vater mit den Kindern durch Europa: nach München, Wien, Paris, London und Italien. Sie spielten vor Königen und Kaiserinnen.', 'Die Reisen in Kutschen waren anstrengend, und die Kinder wurden oft krank. Doch Mozart lernte überall neue Musik kennen.', 'In Rom hörte er mit 14 Jahren ein geheimes Chorstück, das „Miserere“, und schrieb es danach aus dem Gedächtnis vollständig auf.'), fig: life([['1756', 'geboren in Salzburg'], ['1762', 'erste Konzertreise, nach München und Wien'], ['1763–66', 'große Reise: Paris, London'], ['1770', 'Italien: Miserere aus dem Gedächtnis'], ['1781', 'Umzug nach Wien als freier Künstler'], ['1791', 'Zauberflöte, Requiem; gestorben in Wien']]) },
  { h: 'Frei in Wien', x: p('Zurück in Salzburg musste Mozart für den strengen Erzbischof arbeiten. 1781 kam es zum Streit, und Mozart zog nach <b>Wien</b>.', 'Dort lebte er als einer der ersten <b>freien Künstler</b>: Er gab Konzerte, unterrichtete und verkaufte Noten. 1782 heiratete er Constanze Weber.', 'Er verdiente oft gut, gab aber auch viel aus und hatte darum häufig Schulden.'), fig: row(bust('Constanze Mozart', '1762–1842', { h: 'bun', hc: '#3b2a20', c: '#6a3fa0' }), bust('Mozart', 'in Wien', { h: 'rolls', hc: '#f3efe6', c: '#a03a5c' })), snd: [MGS.turca()] },
  { h: 'Mozarts Werke', x: p('Mozart schrieb in nur 35 Lebensjahren über 600 Werke in allen Gattungen. Sie sind im <b>Köchelverzeichnis</b> geordnet und tragen darum Nummern wie „KV 525“.', 'Sein letztes Werk, das <b>Requiem</b>, konnte er nicht mehr vollenden. Er starb am 5. Dezember 1791 in Wien.', 'Viele halten ihn für das größte musikalische Genie, das je gelebt hat.') + box('Mozart: Wunderkind, freier Künstler in Wien, über 600 Werke (Köchelverzeichnis)'), fig: works([['Eine kleine Nachtmusik KV 525', '1787', 'Serenade'], ['Die Zauberflöte', '1791', 'Singspiel'], ['Sinfonie Nr. 40 g-Moll', '1788', 'Sinfonie'], ['Rondo alla turca (Sonate KV 331)', '1783', 'Klaviersonate'], ['Requiem', '1791', 'Totenmesse']]), snd: [MGS.nacht(), MGS.sym40()], yt: [ytx('Mozart: Eine kleine Nachtmusik', 'Mozart Eine kleine Nachtmusik 1st movement'), ytx('Mozart: Requiem (Lacrimosa)', 'Mozart Requiem Lacrimosa')] }
], [
  ['Wo wurde Mozart geboren?', ['in Salzburg', 'in Wien', 'in Bonn']],
  ['Wie hieß Mozarts Schwester?', ['Nannerl', 'Constanze', 'Clara']],
  ['Was schrieb Mozart in Rom aus dem Gedächtnis auf?', ['das „Miserere“', 'die Zauberflöte', 'die Kaiserhymne']],
  ['Warum zog Mozart 1781 nach Wien?', ['nach einem Streit mit dem Erzbischof', 'weil er König werden wollte', 'weil Salzburg abbrannte']],
  ['Wie heißt das Verzeichnis von Mozarts Werken?', ['Köchelverzeichnis', 'Bach-Werke-Verzeichnis', 'Notenbüchlein']],
  ['Welches Werk konnte Mozart nicht mehr vollenden?', ['das Requiem', 'die Zauberflöte', 'Eine kleine Nachtmusik']],
  ['Wie alt wurde Mozart?', ['35 Jahre', '80 Jahre', '17 Jahre']]
], [['Eine kleine Nachtmusik', 'Serenade für Streicher'], ['Die Zauberflöte', 'Singspiel'], ['Requiem', 'unvollendete Totenmesse']]);
EXF.lg21 = () => [
  [X.do('Mozart spielte mit verdecktem Klavier. Probier es aus: Spiel auf dem Tisch eine Melodie mit geschlossenen Augen, und dein Partner errät das Lied.')],
  [X.pick('Mit wie vielen Jahren ging Mozart auf seine erste Konzertreise?', ['mit sechs', 'mit sechzehn', 'mit dreißig'], 0)],
  [X.echo(SQ('Kleine Nachtmusik', 'voice', '67:1.5 62:.5 67:1.5 62:.5 67:.5 62:.5 67:.5 71:.5 74:2', 132), 'Sing den Anfang der „Kleinen Nachtmusik“ nach.')],
  [X.drill('Welches Mozart-Werk ist das?', G.which('Welches Werk ist das?', [['Eine kleine Nachtmusik', MGS.nacht('Anhören')], ['Sinfonie Nr. 40', MGS.sym40('Anhören')], ['Rondo alla turca', MGS.turca('Anhören')]]), 3)]
];

ML('lg22', () => [
  { h: 'Eine schwere Kindheit in Bonn', x: p('<b>Ludwig van Beethoven</b> wurde im Dezember <b>1770 in Bonn</b> geboren. Sein Vater war Sänger am Hof und trank viel.', 'Er wollte aus Ludwig ein zweites Wunderkind wie Mozart machen und zwang ihn oft nachts zum Üben. Trotzdem wurde Ludwig ein großartiger Pianist und Organist.', '1792 zog er nach <b>Wien</b>, um bei Joseph Haydn Unterricht zu nehmen.'), fig: row(bust('Ludwig van Beethoven', '1770–1827', { h: 'wild', hc: '#4a4a4a', c: '#24324f' })) + tl(3) },
  { h: 'Der taube Komponist', x: p('In Wien wurde Beethoven schnell als Pianist berühmt. Doch schon mit Ende 20 bemerkte er, dass er immer schlechter hörte.', 'Für einen Musiker war das eine Katastrophe. 1802 schrieb er in einem verzweifelten Brief, dem „Heiligenstädter Testament“, dass nur die Musik ihn am Leben halte.', 'Später war er fast völlig <b>taub</b>. Trotzdem komponierte er weiter, denn er hörte die Musik in seinem Kopf.'), fig: life([['1770', 'geboren in Bonn'], ['1792', 'Umzug nach Wien, Unterricht bei Haydn'], ['1802', 'Heiligenstädter Testament'], ['1808', '5. Sinfonie'], ['1824', '9. Sinfonie mit „Ode an die Freude“'], ['1827', 'gestorben in Wien']]), snd: [MGS.mond()] },
  { h: 'Die 9. Sinfonie', x: p('Bei der Uraufführung seiner <b>9. Sinfonie</b> 1824 stand der taube Beethoven mit auf der Bühne. Am Ende hörte er den riesigen Applaus nicht.', 'Eine Sängerin drehte ihn sanft zum Publikum um, damit er die jubelnden Menschen sehen konnte.', 'Im letzten Satz singen Chor und Solisten die <b>„Ode an die Freude“</b> nach einem Gedicht von Friedrich Schiller. Diese Melodie ist heute die <b>Hymne der Europäischen Union</b>.'), fig: row(icon('voice', 'Chor'), icon('violin', 'Orchester'), `<figure class="th-ic"><svg viewBox="0 0 64 60" width="64" height="60" aria-hidden="true"><rect x="4" y="10" width="56" height="40" rx="4" fill="#1f4fa0"/>${Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return `<circle cx="${32 + Math.cos(a) * 13}" cy="${30 + Math.sin(a) * 13}" r="2.2" fill="#f2d33a"/>`; }).join('')}</svg><figcaption>Europahymne</figcaption></figure>`), snd: [MGS.ode()], yt: [ytx('Beethoven: 9. Sinfonie, Ode an die Freude', 'Beethoven Symphony 9 Ode to Joy choir finale')] },
  { h: 'Beethovens Werke', x: p('Beethoven schrieb <b>neun Sinfonien</b>, 32 Klaviersonaten, eine Oper („Fidelio“) und viel Kammermusik. Er war einer der ersten, die nur von ihrer Musik lebten, ohne fest für einen Fürsten zu arbeiten.', 'Seine Musik ist voller Kraft, Kämpfe und starker Gefühle. Damit öffnete er die Tür zur nächsten Epoche, der Romantik.', 'Als er 1827 starb, folgten rund 20 000 Menschen seinem Sarg.') + box('Beethoven: Bonn → Wien, ertaubt, 9 Sinfonien – Brücke zur Romantik'), fig: works([['5. Sinfonie („Schicksal“)', '1808', 'Sinfonie'], ['9. Sinfonie („Ode an die Freude“)', '1824', 'Sinfonie'], ['Für Elise', 'um 1810', 'Klavierstück'], ['Mondscheinsonate', '1801', 'Klaviersonate'], ['Fidelio', '1805/1814', 'Oper']]), snd: [MGS.fifth(), MGS.elise()], yt: [ytx('Beethoven: Für Elise', 'Beethoven Für Elise piano'), ytx('Beethoven: 5. Sinfonie', 'Beethoven Symphony 5 1st movement')] }
], [
  ['Wo wurde Beethoven geboren?', ['in Bonn', 'in Wien', 'in Salzburg']],
  ['Bei wem nahm Beethoven in Wien Unterricht?', ['bei Joseph Haydn', 'bei Johann Sebastian Bach', 'bei Antonio Vivaldi']],
  ['Welche Krankheit hatte Beethoven?', ['Er wurde taub.', 'Er wurde blind.', 'Er konnte nicht mehr laufen.']],
  ['Was ist die „Ode an die Freude“ heute?', ['die Hymne der Europäischen Union', 'die Nationalhymne Österreichs', 'ein Kinderlied']],
  ['Wie viele Sinfonien schrieb Beethoven?', ['neun', '104', '41']],
  ['Wie heißt Beethovens einzige Oper?', ['Fidelio', 'Die Zauberflöte', 'Messias']],
  ['Was ist das „Heiligenstädter Testament“?', ['ein verzweifelter Brief Beethovens', 'eine Sinfonie', 'ein Tanz']]
], [['5. Sinfonie', 'ta-ta-ta-taaa'], ['9. Sinfonie', 'Ode an die Freude'], ['Für Elise', 'Klavierstück']]);
EXF.lg22 = () => [
  [X.pick('Wie konnte der taube Beethoven komponieren?', ['Er hörte die Musik in seinem Kopf.', 'Er ließ andere komponieren.', 'Er komponierte nicht mehr.'], 0)],
  [X.do('Leg die Hand auf einen Tisch, während jemand darauf klopft oder Musik dagegen hält. Du spürst die Schwingungen! Auch Beethoven versuchte, Musik zu fühlen.')],
  [X.echo(SQ('Ode an die Freude', 'voice', MGM.ode, 112), 'Sing die „Ode an die Freude“ nach.'), X.tap('Klatsch das Schicksalsmotiv: (Pause) ta-ta-ta TAAA!', 160, [0.5, 1, 1.5, 2])],
  [X.drill('Welches Beethoven-Werk ist das?', G.which('Welches Werk ist das?', [['5. Sinfonie', MGS.fifth('Anhören')], ['Für Elise', MGS.elise('Anhören')], ['Ode an die Freude', MGS.ode('Anhören')]]), 3)]
];
REVIEW.wg6 = { sum: () => [['Haydn', '1732 Rohrau – 1809 Wien. Chorknabe, 30 Jahre bei Esterházy, „Papa Haydn“, Vater der Sinfonie und des Streichquartetts. Paukenschlag, Abschiedssinfonie, Kaiserquartett, Schöpfung.'], ['Mozart', '1756 Salzburg – 1791 Wien. Wunderkind, Reisen durch Europa, freier Künstler in Wien, über 600 Werke (KV). Kleine Nachtmusik, Zauberflöte, Sinfonie Nr. 40, Requiem.'], ['Beethoven', '1770 Bonn – 1827 Wien. Schüler Haydns, ertaubt. 9 Sinfonien (5.: Schicksal, 9.: Ode an die Freude = Europahymne), Für Elise, Mondscheinsonate, Fidelio.']] };

/* ---------- 8. Klasse: Romantik ---------- */
ML('lg23', () => [
  { h: 'Die Epoche der Gefühle', x: p('Die <b>Romantik</b> dauerte ungefähr von <b>1820 bis 1900</b>. Nach der klaren Klassik wollten die Künstler nun vor allem <b>Gefühle</b> ausdrücken.', 'Liebe, Sehnsucht, Trauer, Angst und Glück standen im Mittelpunkt. Die Romantiker liebten die Natur, den Wald, die Nacht, den Mond und alte Sagen und Märchen.', 'Viele träumten sich weg aus der lauten, neuen Welt der Fabriken und Eisenbahnen.'), fig: tl(4) + nightFig() },
  { h: 'Musik für das Bürgertum', x: p('Im 19. Jahrhundert wurden die Städte größer, und das <b>Bürgertum</b> gewann an Einfluss. In vielen Wohnzimmern stand nun ein Klavier.', 'Man traf sich zur <b>Hausmusik</b> und sang Lieder. Überall entstanden große Konzertsäle, Musikvereine und Musikschulen.', 'Komponisten arbeiteten jetzt meist frei und verdienten ihr Geld mit Konzerten, Unterricht und dem Verkauf ihrer Werke.'), fig: row(icon('piano', 'Klavier im Wohnzimmer'), icon('voice', 'Lieder singen'), icon('book', 'Noten kaufen')) },
  { h: 'Virtuosen: die Stars der Romantik', x: p('Die Romantik war die Zeit der <b>Virtuosen</b>. Das sind Musiker, die ihr Instrument unglaublich schnell und brillant beherrschen.', 'Der Geiger <b>Niccolò Paganini</b> spielte so teuflisch gut, dass manche glaubten, er habe einen Pakt mit dem Teufel geschlossen. Der Pianist <b>Franz Liszt</b> wurde wie ein Popstar gefeiert, und das Publikum fiel bei seinen Konzerten in Ohnmacht.', 'Auch <b>Frédéric Chopin</b> schrieb wunderbare Klaviermusik, zum Beispiel Walzer und Nocturnes.'), fig: row(bust('Franz Liszt', '1811–1886', { h: 'side', hc: '#7a5c3a', c: '#1f1f24' }), bust('Frédéric Chopin', '1810–1849', { h: 'side', hc: '#8a5a2b', c: '#24324f' }), bust('Niccolò Paganini', '1782–1840', { h: 'wild', hc: '#1f1f24', c: '#1f1f24' })), snd: [MGS.virtuos()], yt: [ytx('Chopin: Nocturne Es-Dur op. 9 Nr. 2', 'Chopin Nocturne op 9 no 2'), ytx('Liszt: La Campanella', 'Liszt La Campanella piano')] },
  { h: 'Das große Orchester', x: p('Das Orchester der Romantik wurde riesig: Oft spielten 80 bis 100 Musiker. Neue Instrumente kamen hinzu, zum Beispiel <b>Tuba</b>, <b>Harfe</b>, mehr Hörner und Posaunen und viel Schlagwerk.', 'Damit konnten die Komponisten ganz leise, geheimnisvolle Klänge und gewaltige Höhepunkte schaffen.', 'Viele Komponisten wollten außerdem die Musik ihres eigenen Landes zeigen, mit Volksliedern und Tänzen ihrer Heimat.') + box('Romantik: Gefühle – Natur und Nacht – Virtuosen – großes Orchester – Volkslieder und Heimat'), fig: row(icon('tuba' in ICON ? 'tuba' : 'horn', 'Tuba und Hörner'), icon('harp', 'Harfe'), icon('pauke', 'Pauken')), snd: [MGS.gross()] }
], [
  ['Wann war ungefähr die Romantik?', ['von 1820 bis 1900', 'von 1600 bis 1750', 'von 1400 bis 1600']],
  ['Was wollten die Romantiker vor allem ausdrücken?', ['Gefühle', 'nur Zahlen', 'Werbung']],
  ['Was liebten die Romantiker besonders?', ['Natur, Nacht und Märchen', 'Fabriken und Maschinen', 'nur die Kirche']],
  ['Was ist ein Virtuose?', ['ein Musiker, der sein Instrument brillant beherrscht', 'ein Instrumentenbauer', 'ein Notenverkäufer']],
  ['Wer wurde als Pianist wie ein Popstar gefeiert?', ['Franz Liszt', 'Joseph Haydn', 'Hildegard von Bingen']],
  ['Welches Instrument kam in der Romantik neu ins Orchester?', ['die Tuba', 'die Blockflöte', 'das Cembalo']],
  ['Wie groß war ein romantisches Orchester oft?', ['80 bis 100 Musiker', '4 Musiker', '10 Musiker']]
], [['Paganini', 'Teufelsgeiger'], ['Liszt', 'Klavierstar'], ['Chopin', 'Nocturnes und Walzer']]);
EXF.lg23 = () => [
  [X.do('Schließ die Augen und stell dir einen Wald bei Nacht vor. Welche Geräusche hörst du? Mach sie mit Stimme oder Händen leise nach.')],
  [X.drill('Klassik oder Romantik?', () => { const i = rnd(2); return { q: 'Klassik oder Romantik?', snd: i ? MGS.gross('Anhören') : MGS.nacht('Anhören'), o: ['Klassik', 'Romantik'], a: i, w: i ? 'Riesiges Orchester und starke Gefühle: Romantik.' : 'Klar und leicht: Klassik (Mozart).' }; }, 3)],
  [X.pick('Warum glaubten manche, Paganini habe einen Pakt mit dem Teufel?', ['weil er unglaublich gut Geige spielte', 'weil er rote Haare hatte', 'weil er nur nachts komponierte'], 0)],
  [X.do('Gewaltiges Crescendo: Beginnt ganz leise mit Fingerspitzen auf dem Tisch zu trommeln, dann mit den Händen, dann stampfen – bis zum großen Höhepunkt!')]
];

ML('lg24', () => [
  { h: 'Was ist ein Kunstlied?', x: p('Das <b>Kunstlied</b> war die Lieblingsgattung der Romantik. Ein Komponist vertont dabei ein Gedicht für Singstimme und Klavier.', 'Die Gedichte stammen von großen Dichtern wie Goethe, Heine oder Eichendorff. Anders als beim Volkslied kennt man den Komponisten genau.', 'Das Klavier ist kein bloßer Begleiter, sondern ein gleichberechtigter Partner. Es malt die Stimmung und die Bilder des Gedichts.'), fig: row(icon('voice', 'Singstimme'), icon('piano', 'Klavier'), icon('book', 'Gedicht')) },
  { h: 'Strophenlied und durchkomponiertes Lied', x: p('Beim <b>Strophenlied</b> hat jede Strophe dieselbe Melodie, wie bei einem Volkslied. Ein Beispiel ist Schuberts „Heidenröslein“.', 'Beim <b>durchkomponierten Lied</b> bekommt jede Strophe neue Musik, die genau zum Text passt. So kann die Musik eine spannende Geschichte erzählen.', 'Das berühmteste Beispiel ist Schuberts „Erlkönig“ nach Goethe.') + box('Strophenlied: jede Strophe gleich · durchkomponiert: neue Musik für jede Strophe'), fig: parts([['Strophe 1', 'Melodie A'], ['Strophe 2', 'Melodie A'], ['Strophe 3', 'Melodie A']], ['#a03a5c', '#a03a5c', '#a03a5c']) + parts([['Teil 1', 'Musik A'], ['Teil 2', 'Musik B'], ['Teil 3', 'Musik C']], ['#2f6fb5', '#178a4a', '#c77406']) },
  { h: 'Der Erlkönig', x: p('Im <b>„Erlkönig“</b> reitet ein Vater mit seinem kranken Kind nachts durch den Wald. Der Erlkönig, eine unheimliche Geistergestalt, will das Kind zu sich locken.', 'Ein einziger Sänger singt vier Rollen: den Erzähler, den Vater, das ängstliche Kind und den schmeichelnden Erlkönig. Er verändert dafür seine Stimme.', 'Das Klavier spielt die ganze Zeit schnelle Wiederholungen, die wie der Galopp eines Pferdes klingen. Am Ende ist das Kind tot.'), fig: nightFig(), snd: [MGS.erl()], yt: [ytx('Schubert: Erlkönig', 'Schubert Erlkönig Fischer-Dieskau')] },
  { h: 'Der Liederzyklus', x: p('Ein <b>Liederzyklus</b> ist eine Reihe von Liedern, die zusammen eine Geschichte erzählen. Man singt sie meistens am Stück.', 'Schuberts <b>„Winterreise“</b> besteht aus 24 Liedern über einen einsamen Wanderer im Winter. Schumanns <b>„Dichterliebe“</b> erzählt in 16 Liedern von einer unglücklichen Liebe.', 'Bis heute singen berühmte Sängerinnen und Sänger diese Zyklen in Konzerten.'), fig: works([['Erlkönig', 'Schubert, 1815', 'Kunstlied'], ['Heidenröslein', 'Schubert, 1815', 'Strophenlied'], ['Die Forelle', 'Schubert, 1817', 'Kunstlied'], ['Winterreise (24 Lieder)', 'Schubert, 1827', 'Liederzyklus'], ['Dichterliebe (16 Lieder)', 'Schumann, 1840', 'Liederzyklus']]), yt: [ytx('Schubert: Der Lindenbaum (Winterreise)', 'Schubert Winterreise Der Lindenbaum'), ytx('Schumann: Dichterliebe', 'Schumann Dichterliebe Im wunderschönen Monat Mai')] }
], [
  ['Was ist ein Kunstlied?', ['ein vertontes Gedicht für Singstimme und Klavier', 'ein Lied ohne Text', 'ein Lied für großen Chor']],
  ['Welche Rolle hat das Klavier im Kunstlied?', ['gleichberechtigter Partner', 'gar keine', 'es spielt nur den Schlussakkord']],
  ['Was ist ein Strophenlied?', ['jede Strophe hat dieselbe Melodie', 'jede Strophe hat neue Musik', 'ein Lied ohne Strophen']],
  ['Wie viele Rollen singt der Sänger im „Erlkönig“?', ['vier', 'eine', 'zehn']],
  ['Was malt das Klavier im „Erlkönig“?', ['den Galopp des Pferdes', 'das Rauschen des Meeres', 'Vogelgezwitscher']],
  ['Was ist ein Liederzyklus?', ['eine Reihe von Liedern, die zusammengehören', 'ein Lied über Fahrräder', 'ein einzelnes kurzes Lied']],
  ['Wie viele Lieder hat die „Winterreise“?', ['24', '4', '100']]
], [['Strophenlied', 'gleiche Melodie in jeder Strophe'], ['durchkomponiert', 'neue Musik für jede Strophe'], ['Liederzyklus', 'Lieder erzählen zusammen eine Geschichte']]);
EXF.lg24 = () => [
  [X.do('Sprich den Anfang des „Erlkönigs“ mit verteilten Stimmen: „Wer reitet so spät durch Nacht und Wind? Es ist der Vater mit seinem Kind.“ Einmal als Erzähler, einmal ängstlich wie das Kind.')],
  [X.pick('Ist der „Erlkönig“ ein Strophenlied oder durchkomponiert?', ['durchkomponiert', 'Strophenlied'], 0, 'Jede Strophe bekommt neue, passende Musik.')],
  [X.tap('Spiel den Pferdegalopp auf deinen Oberschenkeln: ganz gleichmäßig in Dreiergruppen (ta-ta-ta ta-ta-ta)!', 150, [0, 1 / 3, 2 / 3, 1, 4 / 3, 5 / 3, 2, 7 / 3, 8 / 3, 3, 10 / 3, 11 / 3])],
  [X.do('Such dir ein kurzes Gedicht aus dem Deutschbuch und erfinde dazu eine eigene Melodie. Schon hast du ein Kunstlied komponiert!')]
];

ML('lg25', () => [
  { h: 'Musik erzählt Geschichten', x: p('<b>Programmmusik</b> ist Instrumentalmusik, die etwas erzählt oder beschreibt: eine Landschaft, eine Geschichte oder ein Bild. Der Titel und oft ein kleiner Text verraten das „Programm“.', 'Schon Vivaldi hat in den „Vier Jahreszeiten“ Programmmusik geschrieben. In der Romantik wurde sie besonders beliebt.', 'Das Gegenteil heißt <b>absolute Musik</b>: Sie will nichts beschreiben, sondern einfach Musik sein, zum Beispiel eine Sinfonie mit Nummer.') + box('Programmmusik beschreibt etwas · absolute Musik will „nur“ Musik sein'), fig: parts([['Programmmusik', 'erzählt, malt, beschreibt'], ['absolute Musik', 'Musik um ihrer selbst willen']], ['#a03a5c', '#2f6fb5']) },
  { h: 'Die Sinfonische Dichtung: Die Moldau', x: p('Eine <b>Sinfonische Dichtung</b> ist ein einsätziges Orchesterwerk mit Programm. Erfunden hat sie Franz Liszt.', 'Das berühmteste Beispiel ist <b>„Die Moldau“</b> (1874) von <b>Bedřich Smetana</b> aus Tschechien. Sie beschreibt den Lauf des Flusses Moldau von zwei kleinen Quellen bis zur Hauptstadt Prag.', 'Unterwegs hört man eine Jagd im Wald, eine Bauernhochzeit, Nixen im Mondschein, gefährliche Stromschnellen und schließlich die stolze Burg Vyšehrad.'), fig: riverFig(), snd: [MGS.moldau(), { l: 'Die zwei Quellen (Flöten, im Stil)', f: t => { for (let i = 0; i < 24; i++) { I('flute', [76, 79, 83, 79][i % 4], t + i * 0.13, 0.15, 0.5); if (i > 6) I('flute', [71, 74, 78, 74][i % 4], t + i * 0.13 + 0.06, 0.15, 0.4); } return 3.6; } }], yt: [ytx('Smetana: Die Moldau', 'Smetana Die Moldau Vltava orchestra')] },
  { h: 'Morgenstimmung und Bilder einer Ausstellung', x: p('Der Norweger <b>Edvard Grieg</b> schrieb Musik zum Theaterstück „Peer Gynt“. Die <b>„Morgenstimmung“</b> malt einen Sonnenaufgang: Die Flöte beginnt leise, dann wird es immer heller und wärmer.', 'Der Russe <b>Modest Mussorgsky</b> besuchte eine Ausstellung mit Bildern seines verstorbenen Freundes. Daraus wurde 1874 das Klavierwerk <b>„Bilder einer Ausstellung“</b>.', 'Zwischen den Bildern hört man die „Promenade“: den Gang des Besuchers durch die Ausstellung.'), fig: sunFig(), snd: [MGS.grieg()], yt: [ytx('Grieg: Morgenstimmung', 'Grieg Peer Gynt Morning Mood'), ytx('Mussorgsky: Bilder einer Ausstellung', 'Mussorgsky Pictures at an Exhibition Promenade orchestra')] },
  { h: 'Musik der Heimat', x: p('Viele romantische Komponisten wollten die Musik ihres eigenen Landes zeigen. Sie verwendeten Volkslieder, Tänze und Sagen ihrer Heimat.', 'Smetana schrieb mit „Mein Vaterland“ einen ganzen Zyklus über Tschechien, Grieg brachte norwegische Volksmusik in seine Werke.', 'Auch heute erkennen viele Menschen ihr Land in dieser Musik wieder.'), fig: works([['Die Moldau', 'Smetana, 1874', 'Sinfonische Dichtung'], ['Peer Gynt: Morgenstimmung', 'Grieg, 1875', 'Programmmusik'], ['Bilder einer Ausstellung', 'Mussorgsky, 1874', 'Programmmusik'], ['Karneval der Tiere', 'Saint-Saëns, 1886', 'Programmmusik'], ['Der Zauberlehrling', 'Dukas, 1897', 'Sinfonische Dichtung']]), snd: [SQ('Der Schwan (Karneval der Tiere, im Stil)', 'cello', '67:3 66:1 64:1 62:1 64:2 67:2 71:4', 60)], yt: [ytx('Saint-Saëns: Der Schwan', 'Saint-Saens The Swan cello'), ytx('Dukas: Der Zauberlehrling', 'Dukas The Sorcerer\'s Apprentice orchestra')] }
], [
  ['Was ist Programmmusik?', ['Musik, die etwas erzählt oder beschreibt', 'Musik für Computerprogramme', 'Musik ohne Instrumente']],
  ['Was beschreibt „Die Moldau“?', ['den Lauf eines Flusses', 'einen Sonnenaufgang', 'eine Ausstellung']],
  ['Wer komponierte „Die Moldau“?', ['Bedřich Smetana', 'Edvard Grieg', 'Franz Schubert']],
  ['Wer erfand die Sinfonische Dichtung?', ['Franz Liszt', 'Johann Sebastian Bach', 'Joseph Haydn']],
  ['Was malt Griegs „Morgenstimmung“?', ['einen Sonnenaufgang', 'ein Gewitter', 'eine Jagd']],
  ['Was ist die „Promenade“ bei Mussorgsky?', ['der Gang durch die Ausstellung', 'ein Tanz', 'ein Fluss']],
  ['Was ist absolute Musik?', ['Musik, die nichts beschreiben will', 'besonders laute Musik', 'Musik nur für Könige']]
], [['Die Moldau', 'Smetana'], ['Morgenstimmung', 'Grieg'], ['Bilder einer Ausstellung', 'Mussorgsky']]);
EXF.lg25 = () => [
  [X.drill('Programmmusik: Was wird beschrieben?', G.which('Was beschreibt die Musik?', [['einen Fluss', MGS.moldau('Anhören')], ['einen Sonnenaufgang', MGS.grieg('Anhören')], ['ein galoppierendes Pferd', MGS.erl('Anhören')]]), 3)],
  [X.do('Zeichne mit dem Finger in der Luft den Lauf der Moldau, während du die Musik hörst: erst kleine Bächlein, dann ein breiter Fluss.')],
  [X.echo(SQ('Moldau-Thema', 'voice', MGM.moldau, 84), 'Sing das Moldau-Thema nach.')],
  [X.do('Wählt ein Bild aus eurem Kunstbuch und erfindet mit Stimmen, Klatschen oder Instrumenten eine kurze Programmmusik dazu.')]
];

ML('lg26', () => [
  { h: 'Der Freischütz: die deutsche Oper', x: p('1821 hatte in Berlin <b>„Der Freischütz“</b> von <b>Carl Maria von Weber</b> Premiere. Es ist die erste große deutsche romantische Oper.', 'Sie spielt im Wald unter Jägern. In der unheimlichen <b>Wolfsschlucht</b> gießt der Jäger Max um Mitternacht verzauberte Kugeln mit Hilfe des Teufels.', 'Der „Jägerchor“ wurde so beliebt, dass man ihn bald auf den Straßen pfiff.'), fig: nightFig(), snd: [SQ('Jagdhörner (im Stil)', 'horn', '60:.5 64:.5 67:1 67:.5 64:.5 67:1 72:2 67:.5 64:.5 60:2', 112)], yt: [ytx('Weber: Freischütz, Jägerchor', 'Weber Freischütz Jägerchor')] },
  { h: 'Giuseppe Verdi', x: p('In Italien war <b>Giuseppe Verdi</b> (1813 bis 1901) der große Opernkomponist. Er schrieb Opern mit eingängigen Melodien und packenden Geschichten.', 'Der „Gefangenenchor“ aus seiner Oper „Nabucco“ wurde zu einem Lied der italienischen Freiheitsbewegung. Die Arie „La donna è mobile“ aus „Rigoletto“ pfeifen viele bis heute.', 'Seine Oper „Aida“ spielt im alten Ägypten und wird oft mit Elefanten und riesigen Bühnenbildern aufgeführt.'), fig: row(bust('Giuseppe Verdi', '1813–1901', { h: 'side', hc: '#3b2a20', c: '#1f1f24', b: '#3b2a20' })) + works([['Nabucco (Gefangenenchor)', '1842', 'Oper'], ['Rigoletto', '1851', 'Oper'], ['La Traviata', '1853', 'Oper'], ['Aida (Triumphmarsch)', '1871', 'Oper']]), yt: [ytx('Verdi: Gefangenenchor', 'Verdi Nabucco Va pensiero'), ytx('Verdi: Aida, Triumphmarsch', 'Verdi Aida Triumphal March')] },
  { h: 'Das Musikdrama', x: p('<b>Richard Wagner</b> wollte die Oper völlig neu erfinden. Er nannte seine Werke <b>Musikdramen</b>.', 'Musik, Dichtung, Bühnenbild und Schauspiel sollten zu einem <b>Gesamtkunstwerk</b> verschmelzen. Wagner schrieb seine Texte selbst.', 'Statt einzelner Arien fließt die Musik ohne Pause weiter. Jede Figur und jede wichtige Idee hat eine eigene kurze Melodie, ein <b>Leitmotiv</b>.') + box('Wagner: Musikdrama – Gesamtkunstwerk – Leitmotiv'), fig: stageFig('#a03a5c'), snd: [MGS.leit()] },
  { h: 'Märchen, Liebe und Leidenschaft', x: p('Auch Märchen kamen auf die Opernbühne: <b>Engelbert Humperdinck</b> schrieb 1893 die Oper <b>„Hänsel und Gretel“</b>, die bis heute oft zu Weihnachten gespielt wird.', 'Die spannende Oper <b>„Carmen“</b> von Georges Bizet (1875) erzählt von einer temperamentvollen Frau in Spanien. Ihre Melodien, etwa die „Habanera“, kennt fast jeder.', 'Die Oper war im 19. Jahrhundert das große Unterhaltungsmedium, so wie heute Kino und Serien.'), fig: works([['Der Freischütz', 'Weber, 1821', 'romantische Oper'], ['Carmen', 'Bizet, 1875', 'Oper'], ['Hänsel und Gretel', 'Humperdinck, 1893', 'Märchenoper'], ['Der Ring des Nibelungen', 'Wagner, 1876', 'Musikdrama']]), snd: [SQ('Abendsegen-Stimmung (im Stil)', 'horn', '60:2 62:1 64:1 65:2 64:2 62:2 60:4', 72)], yt: [ytx('Humperdinck: Abendsegen', 'Humperdinck Hänsel und Gretel Abendsegen'), ytx('Bizet: Carmen, Habanera', 'Bizet Carmen Habanera')] }
], [
  ['Wer komponierte den „Freischütz“?', ['Carl Maria von Weber', 'Giuseppe Verdi', 'Richard Wagner']],
  ['Wo spielt die unheimlichste Szene im „Freischütz“?', ['in der Wolfsschlucht', 'in einem Schloss', 'auf einem Schiff']],
  ['Aus welchem Land kam Giuseppe Verdi?', ['Italien', 'Deutschland', 'Norwegen']],
  ['Was ist ein Leitmotiv?', ['eine kurze Melodie für eine Figur oder Idee', 'ein Bühnenbild', 'der Dirigent']],
  ['Was wollte Wagner mit dem Gesamtkunstwerk?', ['Musik, Text, Bühne und Spiel verschmelzen', 'nur Musik ohne Bühne', 'eine kurze Oper für Kinder']],
  ['Wer schrieb „Hänsel und Gretel“?', ['Engelbert Humperdinck', 'Georges Bizet', 'Franz Schubert']],
  ['In welchem Land spielt „Carmen“?', ['Spanien', 'Ägypten', 'Russland']]
], [['Freischütz', 'Weber'], ['Aida', 'Verdi'], ['Carmen', 'Bizet']]);
EXF.lg26 = () => [
  [X.do('Erfindet für jedes Kind in der Gruppe ein eigenes kurzes Leitmotiv (3–4 Töne summen oder klatschen). Wenn jemand aufsteht, erklingt sein Motiv!')],
  [X.drill('Welche Figur kommt? Hör auf das Leitmotiv!', G.which('Wer kommt da?', [['der Held (Horn, aufwärts)', SQ('Anhören', 'horn', '55:1 60:1 64:1.5 67:.5 72:3', 96)], ['die Fee (Flöte, hoch)', SQ('Anhören', 'flute', '84:.5 83:.5 81:.5 79:.5 81:2', 96)], ['der Riese (Tuba, tief)', SQ('Anhören', 'tuba', '43:1.5 42:.5 41:1.5 40:.5 39:3', 96)]]), 3)],
  [X.pick('Was unterscheidet Wagners Musikdrama von der Nummernoper?', ['Die Musik fließt ohne Pause weiter.', 'Es gibt keine Sänger.', 'Es wird nur gesprochen.'], 0)],
  [X.do('Stellt eine Szene aus „Hänsel und Gretel“ als Standbild dar, zum Beispiel vor dem Lebkuchenhaus. Die anderen raten.')]
];
REVIEW.wg7 = { sum: () => [['Romantik', 'ca. 1820–1900. Gefühle, Natur, Nacht, Sagen. Bürgertum, Hausmusik, Konzertsäle. Virtuosen (Paganini, Liszt, Chopin). Großes Orchester mit Tuba und Harfe.'], ['Kunstlied', 'Gedicht + Singstimme + Klavier. Strophenlied (Heidenröslein) und durchkomponiert (Erlkönig). Liederzyklus: Winterreise, Dichterliebe.'], ['Programmmusik', 'Musik beschreibt etwas. Sinfonische Dichtung (Liszt): Smetana „Die Moldau“. Grieg „Morgenstimmung“, Mussorgsky „Bilder einer Ausstellung“.'], ['Oper', 'Weber „Freischütz“, Verdi (Nabucco, Aida), Wagner: Musikdrama, Gesamtkunstwerk, Leitmotiv. Humperdinck, Bizet.']] };

ML('lg27', () => [
  { h: 'Franz Schubert: Kindheit in Wien', x: p('<b>Franz Schubert</b> wurde <b>1797 in Wien</b> geboren. Sein Vater war Schullehrer, und in der Familie wurde viel musiziert.', 'Weil er so schön sang, wurde er Sängerknabe in der kaiserlichen Hofkapelle und besuchte das Internat, das Stadtkonvikt. Dort spielte er im Schulorchester und lernte die Sinfonien von Haydn, Mozart und Beethoven kennen.', 'Später arbeitete er eine Zeit lang als Hilfslehrer in der Schule seines Vaters, obwohl er lieber komponierte.'), fig: row(bust('Franz Schubert', '1797–1828', { h: 'side', hc: '#5a3a22', c: '#24324f', g: 1 })) + tl(4) },
  { h: 'Die Schubertiaden', x: p('Schubert war klein, schüchtern und trug eine runde Brille, die er angeblich sogar beim Schlafen aufbehielt, um morgens sofort komponieren zu können.', 'Er hatte viele Freunde, Dichter, Maler und Sänger. Sie trafen sich zu Abenden mit Musik, Gedichten und Spielen, den <b>„Schubertiaden“</b>.', 'Hier wurden seine Lieder zum ersten Mal gesungen. Reich wurde Schubert nie: Er lebte meist von der Unterstützung seiner Freunde.'), fig: life([['1797', 'geboren in Wien'], ['1808', 'Sängerknabe der Hofkapelle'], ['1815', '„Erlkönig“ und über 140 Lieder in einem Jahr'], ['1822', '„Unvollendete“ Sinfonie'], ['1827', '„Winterreise“; Fackelträger bei Beethovens Begräbnis'], ['1828', 'gestorben in Wien, mit 31 Jahren']]) },
  { h: 'Der Liederfürst', x: p('Schubert schrieb über 600 Lieder und wird darum <b>„Liederfürst“</b> genannt. Allein im Jahr 1815, mit 18 Jahren, komponierte er über 140 Lieder.', 'Den „Erlkönig“ schrieb er angeblich an einem einzigen Nachmittag. In „Die Forelle“ hört man im Klavier das muntere Plätschern des Baches.', 'Später benutzte er diese Melodie auch in seinem berühmten „Forellenquintett“.'), fig: works([['Erlkönig', '1815', 'Kunstlied'], ['Heidenröslein', '1815', 'Lied'], ['Die Forelle', '1817', 'Kunstlied'], ['Winterreise', '1827', 'Liederzyklus'], ['Ständchen („Leise flehen meine Lieder“)', '1828', 'Kunstlied']]), snd: [MGS.erl()], yt: [ytx('Schubert: Die Forelle', 'Schubert Die Forelle lied'), ytx('Schubert: Ständchen', 'Schubert Ständchen Leise flehen meine Lieder')] },
  { h: 'Die „Unvollendete“', x: p('Schubert schrieb auch Sinfonien, Klavierwerke und Kammermusik. Seine Sinfonie in h-Moll hat nur zwei statt vier Sätze und heißt darum die <b>„Unvollendete“</b>.', 'Warum er sie nicht fertig schrieb, weiß bis heute niemand. Schubert bewunderte Beethoven sehr und trug bei dessen Begräbnis 1827 eine Fackel.', 'Nur ein Jahr später starb er selbst, mit 31 Jahren. Er wurde, wie er es sich gewünscht hatte, in der Nähe von Beethoven begraben.') + box('Schubert: Wien, „Liederfürst“ mit über 600 Liedern, Schubertiaden, Unvollendete'), fig: works([['Sinfonie h-Moll „Unvollendete“', '1822', 'Sinfonie'], ['Forellenquintett', '1819', 'Kammermusik'], ['Große C-Dur-Sinfonie', '1826', 'Sinfonie']]), snd: [SQ('Gesangliche Melodie im Stil der „Unvollendeten“', 'cello', '71:2 74:1 71:1 66:3 r:1 69:2 71:1 69:1 64:3', 76)], yt: [ytx('Schubert: Unvollendete Sinfonie', 'Schubert Unfinished Symphony 8 Allegro moderato'), ytx('Schubert: Forellenquintett', 'Schubert Trout Quintet 4th movement')] }
], [
  ['Wo wurde Schubert geboren?', ['in Wien', 'in Bonn', 'in Leipzig']],
  ['Was waren die „Schubertiaden“?', ['Abende mit Freunden, Musik und Gedichten', 'Sportwettkämpfe', 'Opernpremieren']],
  ['Warum heißt Schubert „Liederfürst“?', ['Er schrieb über 600 Lieder.', 'Er war ein echter Fürst.', 'Er sang am lautesten.']],
  ['Wie viele Sätze hat die „Unvollendete“?', ['zwei', 'vier', 'sieben']],
  ['Was trug Schubert angeblich sogar beim Schlafen?', ['seine Brille', 'eine Perücke', 'einen Hut']],
  ['Wie alt wurde Schubert?', ['31 Jahre', '75 Jahre', '18 Jahre']],
  ['Wen bewunderte Schubert besonders?', ['Beethoven', 'Wagner', 'Vivaldi']]
], [['Erlkönig', 'Kunstlied nach Goethe'], ['Winterreise', 'Liederzyklus'], ['Unvollendete', 'Sinfonie in h-Moll']]);
EXF.lg27 = () => [
  [X.do('Veranstaltet eine kleine „Schubertiade“: Jeder trägt etwas vor – ein Gedicht, ein Lied oder ein kurzes Stück auf einem Instrument.')],
  [X.pick('Wie viele Lieder schrieb Schubert allein im Jahr 1815?', ['über 140', 'genau 3', 'keines'], 0)],
  [X.drill('Welches Bild malt das Klavier?', () => { const i = rnd(2); return { q: 'Galoppierendes Pferd oder plätschernder Bach?', snd: i ? { l: 'Anhören', f: t => { for (let k = 0; k < 18; k++) MT.piano([74, 79, 83, 86, 83, 79][k % 6], t + k * 0.11, 0.2, 0.18); return 2.6; } } : MGS.erl('Anhören'), o: ['galoppierendes Pferd', 'plätschernder Bach'], a: i }; }, 3)],
  [X.echo(SQ('Gesangliche Melodie', 'voice', '71:2 74:1 71:1 66:3', 76), 'Sing die gesangliche Melodie nach – ganz weich und gebunden.')]
];

ML('lg28', () => [
  { h: 'Robert Schumann', x: p('<b>Robert Schumann</b> wurde <b>1810 in Zwickau</b> in Sachsen geboren. Sein Vater war Buchhändler, darum liebte er schon früh Bücher und Gedichte.', 'Er sollte Jura studieren, wollte aber unbedingt Pianist werden und nahm Unterricht bei Friedrich Wieck in Leipzig.', 'Mit einer selbst gebauten Vorrichtung wollte er seine Finger stärker machen und verletzte dabei seine Hand. Statt Pianist wurde er nun Komponist.'), fig: row(bust('Robert Schumann', '1810–1856', { h: 'side', hc: '#5a3a22', c: '#24324f' })) + tl(4) },
  { h: 'Clara Schumann', x: p('<b>Clara Wieck</b> wurde 1819 in Leipzig geboren und war die Tochter von Roberts Lehrer. Schon als Kind gab sie Konzerte und wurde eine der berühmtesten Pianistinnen Europas.', 'Robert und Clara verliebten sich, doch ihr Vater war dagegen. Erst nach einem Prozess vor Gericht durften sie 1840 heiraten.', 'Clara komponierte selbst, unter anderem ein Klavierkonzert und ein Klaviertrio. Sie bekam acht Kinder und war trotzdem viele Jahre auf Konzertreisen.'), fig: row(bust('Clara Schumann', '1819–1896', { h: 'bun', hc: '#3b2a20', c: '#3a2a55' })) + life([['1819', 'geboren in Leipzig'], ['1828', 'erstes Konzert im Gewandhaus, mit 9 Jahren'], ['1840', 'Hochzeit mit Robert'], ['1856', 'nach Roberts Tod weltberühmte Pianistin'], ['1896', 'gestorben in Frankfurt am Main']]), yt: [ytx('Clara Schumann: Klaviertrio g-Moll', 'Clara Schumann Piano Trio g minor'), ytx('Clara Schumann: Klavierkonzert a-Moll', 'Clara Schumann Piano Concerto a minor')] },
  { h: 'Musik für Kinder und für Verliebte', x: p('Robert Schumann schrieb viel Klaviermusik. In den <b>„Kinderszenen“</b> erinnert er sich an die Kindheit; das bekannteste Stück heißt <b>„Träumerei“</b>.', 'Für seine eigenen Kinder schrieb er das <b>„Album für die Jugend“</b> mit Stücken wie „Fröhlicher Landmann“ und „Wilder Reiter“. Viele Klavierschüler spielen sie bis heute.', 'Im Jahr ihrer Hochzeit, 1840, komponierte er fast nur Lieder. Man nennt es sein „Liederjahr“.'), fig: works([['Kinderszenen („Träumerei“)', '1838', 'Klavierstücke'], ['Album für die Jugend', '1848', 'Klavierstücke'], ['Dichterliebe', '1840', 'Liederzyklus'], ['Frühlingssinfonie (Nr. 1)', '1841', 'Sinfonie'], ['Klavierkonzert a-Moll', '1845', 'Solokonzert']]), snd: [MGS.traeum()], yt: [ytx('Schumann: Träumerei', 'Schumann Träumerei Kinderszenen'), ytx('Schumann: Fröhlicher Landmann', 'Schumann Fröhlicher Landmann Album für die Jugend')] },
  { h: 'Kritiker und Entdecker', x: p('Schumann gründete 1834 eine Musikzeitschrift, die „Neue Zeitschrift für Musik“. Darin schrieb er über junge Talente und entdeckte zum Beispiel Frédéric Chopin und Johannes Brahms.', 'Leider wurde er psychisch krank und kam 1854 in eine Heilanstalt bei Bonn, wo er 1856 starb.', 'Clara hielt sein Werk lebendig und spielte seine Musik in ganz Europa. Ihr Bild war früher auf dem 100-D-Mark-Schein zu sehen.') + box('Robert Schumann: Klavierwerke, Lieder, Musikkritiker · Clara Schumann: Pianistin und Komponistin'), fig: row(icon('book', 'Musikzeitschrift'), icon('piano', 'Klavier'), bust('Johannes Brahms', '1833–1897', { h: 'side', hc: '#c9a66b', c: '#1f1f24' })) }
], [
  ['Wo wurde Robert Schumann geboren?', ['in Zwickau', 'in Wien', 'in Bayreuth']],
  ['Warum konnte Schumann nicht Pianist werden?', ['Er verletzte seine Hand.', 'Er war taub.', 'Er hatte kein Klavier.']],
  ['Wer war Clara Schumann?', ['eine berühmte Pianistin und Komponistin', 'eine Opernsängerin aus Italien', 'eine Malerin']],
  ['Wer war gegen die Hochzeit von Robert und Clara?', ['Claras Vater', 'der König', 'Roberts Bruder']],
  ['Wie heißt das bekannteste Stück aus den „Kinderszenen“?', ['Träumerei', 'Erlkönig', 'Halleluja']],
  ['Was gründete Schumann 1834?', ['eine Musikzeitschrift', 'ein Opernhaus', 'eine Schule']],
  ['Für wen schrieb Schumann das „Album für die Jugend“?', ['für seine Kinder und junge Klavierspieler', 'für den König', 'für die Kirche']]
], [['Kinderszenen', 'Träumerei'], ['Album für die Jugend', 'Fröhlicher Landmann'], ['Clara Schumann', 'Pianistin']]);
EXF.lg28 = () => [
  [X.pick('Wann heirateten Robert und Clara?', ['1840, nach einem Prozess', '1810, ohne Probleme', 'nie'], 0)],
  [X.do('Schreib eine kurze Musikkritik wie Schumann: Hör dir ein Stück an und schreib drei Sätze, was dir gefällt und was nicht.')],
  [X.echo(SQ('Träumerei', 'voice', MGM.traeum, 56), 'Sing den Anfang der „Träumerei“ ganz ruhig nach.')],
  [X.do('Wenn du Klavier spielst: Such dir ein Stück aus dem „Album für die Jugend“ und probier die ersten Takte. Sonst: Stell dir beim Hören der „Träumerei“ deinen schönsten Traum vor und erzähl ihn.')]
];

ML('lg29', () => [
  { h: 'Richard Wagner: ein unruhiges Leben', x: p('<b>Richard Wagner</b> wurde <b>1813 in Leipzig</b> geboren. Als Jugendlicher begeisterte er sich mehr für Theater und Dichtung als für die Schule.', 'Er hatte ständig Schulden und musste mehrmals vor seinen Gläubigern fliehen. 1849 nahm er in Dresden an einem Aufstand teil, wurde steckbrieflich gesucht und floh in die Schweiz.', 'Dort lebte er viele Jahre im Exil und arbeitete an seinen großen Werken.'), fig: row(bust('Richard Wagner', '1813–1883', { h: 'side', hc: '#7a6a5a', c: '#24324f', hat: 'beret' })) + tl(4) },
  { h: 'Wagner und König Ludwig II.', x: p('1864 rettete ihn der junge bayerische König <b>Ludwig II.</b>, der Wagners Musik über alles liebte. Er holte ihn nach <b>München</b> und bezahlte seine Schulden.', 'Ludwig ließ sich von Wagners Opern zu seinem Märchenschloss <b>Neuschwanstein</b> inspirieren. Dort gibt es Säle mit Bildern aus „Lohengrin“ und „Tannhäuser“.', 'Mit Ludwigs Hilfe baute Wagner in <b>Bayreuth</b> ein eigenes Festspielhaus, das 1876 eröffnet wurde. Dort finden bis heute jeden Sommer die Bayreuther Festspiele statt.'), fig: castleFig() + life([['1813', 'geboren in Leipzig'], ['1849', 'Flucht in die Schweiz'], ['1864', 'König Ludwig II. holt ihn nach München'], ['1876', 'Eröffnung des Festspielhauses in Bayreuth'], ['1883', 'gestorben in Venedig']]) },
  { h: 'Der Ring des Nibelungen', x: p('Wagners größtes Werk ist <b>„Der Ring des Nibelungen“</b>: vier Musikdramen, die zusammen etwa 16 Stunden dauern. Er arbeitete über 25 Jahre daran.', 'Erzählt wird nach alten germanischen Sagen von einem Zauberring, der seinem Besitzer Macht über die Welt gibt, aber auch Unglück bringt. Es treten Götter, Riesen, Zwerge und Helden wie Siegfried auf.', 'Berühmt ist der <b>„Walkürenritt“</b>, in dem kriegerische Frauen auf fliegenden Pferden reiten.'), fig: stageFig('#555b66'), snd: [MGS.leit(), MGS.gross('Riesiges Wagner-Orchester (im Stil)')], yt: [ytx('Wagner: Walkürenritt', 'Wagner Ride of the Valkyries orchestra'), ytx('Wagner: Lohengrin, Vorspiel 3. Akt', 'Wagner Lohengrin Prelude Act 3')] },
  { h: 'Wagners Werke und sein Schatten', x: p('Aus „Lohengrin“ stammt der <b>Brautchor</b> „Treulich geführt“, der bis heute auf vielen Hochzeiten gespielt wird. Wagners Musik mit ihren Leitmotiven hat später auch die Filmmusik stark beeinflusst.', 'Wagner hatte aber auch eine dunkle Seite: Er schrieb hetzerische Texte gegen Juden. Später missbrauchten die Nationalsozialisten seine Musik für ihre Zwecke.', 'Darum wird bis heute darüber diskutiert, wie man mit Wagner umgehen soll: Seine Musik bewundern viele, seine Ansichten lehnt man klar ab.') + box('Wagner: Musikdrama, Leitmotiv, Ring des Nibelungen, Bayreuth, König Ludwig II.'), fig: works([['Der fliegende Holländer', '1843', 'Oper'], ['Tannhäuser', '1845', 'Oper'], ['Lohengrin (Brautchor)', '1850', 'Oper'], ['Tristan und Isolde', '1865', 'Musikdrama'], ['Der Ring des Nibelungen', '1876', '4 Musikdramen']]), snd: [MGS.braut()], yt: [ytx('Wagner: Brautchor', 'Wagner Lohengrin Bridal Chorus Treulich geführt')] }
], [
  ['Wo wurde Wagner geboren?', ['in Leipzig', 'in München', 'in Bayreuth']],
  ['Welcher König holte Wagner nach München?', ['Ludwig II. von Bayern', 'Ludwig XIV. von Frankreich', 'Georg I. von England']],
  ['Welches Schloss wurde von Wagners Opern inspiriert?', ['Neuschwanstein', 'Versailles', 'Schönbrunn']],
  ['Wo baute Wagner sein Festspielhaus?', ['in Bayreuth', 'in Salzburg', 'in Wien']],
  ['Wie lange dauert „Der Ring des Nibelungen“ ungefähr?', ['16 Stunden', '30 Minuten', '3 Tage ohne Pause']],
  ['Aus welcher Oper stammt der Brautchor?', ['Lohengrin', 'Zauberflöte', 'Carmen']],
  ['Warum ist Wagner umstritten?', ['Er schrieb hetzerische Texte gegen Juden.', 'Er schrieb zu wenig Musik.', 'Er konnte keine Noten lesen.']]
], [['Lohengrin', 'Brautchor'], ['Der Ring des Nibelungen', 'vier Musikdramen'], ['Bayreuth', 'Festspielhaus']]);
EXF.lg29 = () => [
  [X.pick('Wer bezahlte Wagners Schulden?', ['König Ludwig II.', 'Ludwig van Beethoven', 'niemand'], 0)],
  [X.do('Such Bayreuth und Neuschwanstein auf einer Bayernkarte. Wie weit ist es von deinem Wohnort?')],
  [X.echo(SQ('Brautchor', 'voice', MGM.braut, 76), 'Sing den Brautchor „Treulich geführt“ nach.'), X.drill('Held, Fee oder Riese?', G.which('Wessen Leitmotiv ist das?', [['Held', SQ('Anhören', 'horn', '55:1 60:1 64:1.5 67:.5 72:3', 96)], ['Fee', SQ('Anhören', 'flute', '84:.5 83:.5 81:.5 79:.5 81:2', 96)], ['Riese', SQ('Anhören', 'tuba', '43:1.5 42:.5 41:1.5 40:.5 39:3', 96)]]), 3)],
  [X.do('Diskutiert in der Klasse: Darf man Musik gut finden, wenn der Komponist schlimme Ansichten hatte? Sammelt Argumente.')]
];
REVIEW.wg8 = { sum: () => [['Schubert', '1797 Wien – 1828 Wien. Sängerknabe, Schubertiaden, „Liederfürst“ mit über 600 Liedern. Erlkönig, Forelle, Winterreise, „Unvollendete“.'], ['Robert und Clara Schumann', 'Robert: 1810 Zwickau, Handverletzung, Kinderszenen (Träumerei), Album für die Jugend, Dichterliebe, Musikzeitschrift. Clara: berühmte Pianistin und Komponistin.'], ['Wagner', '1813 Leipzig – 1883 Venedig. Flucht, Ludwig II., Neuschwanstein, Bayreuth. Musikdrama, Leitmotiv, Ring des Nibelungen, Lohengrin (Brautchor). Umstritten wegen seines Judenhasses.']] };

/* ---------- 9. Klasse: 20. Jahrhundert ---------- */
ML('lg31', () => [
  { h: 'Ein neues Jahrhundert', x: p('Um 1900 veränderte sich die Welt rasend schnell: Elektrisches Licht, Autos, Telefon und Kino kamen auf. Auch die Musik suchte völlig neue Wege.', 'Im 20. Jahrhundert gibt es deshalb nicht mehr nur einen Stil, sondern viele verschiedene nebeneinander. Man spricht von <b>Stilrichtungen</b>.', 'Die erste davon kam aus Frankreich: der <b>Impressionismus</b>.'), fig: tl(5) },
  { h: 'Musik wie gemalt', x: p('Der Name kommt aus der Malerei. Der Maler Claude Monet nannte ein Bild „Impression, soleil levant“, also „Eindruck, Sonnenaufgang“.', 'Die impressionistischen Maler malten keine klaren Umrisse, sondern Licht, Farben und Stimmungen, wie verschwommen gesehen. Die Musiker wollten dasselbe mit Klängen erreichen.', 'Ihre Musik klingt <b>schwebend, schillernd und verschwommen</b>, wie Nebel, Wasser oder Mondlicht.'), fig: paintFig() },
  { h: 'Claude Debussy', x: p('<b>Claude Debussy</b> (1862 bis 1918) aus Frankreich ist der wichtigste Komponist des Impressionismus. Er wollte sich bewusst von der deutschen Romantik und von Wagner lösen.', 'Er verwendete neue Tonleitern, zum Beispiel die <b>Ganztonleiter</b> aus lauter Ganztonschritten oder die fünftönige <b>Pentatonik</b>. Dadurch fehlt das Gefühl von „Ankommen“, und die Musik schwebt.', 'Bei der Weltausstellung 1889 in Paris hörte er ein Gamelan-Orchester aus Java und war begeistert von den fremden Klängen.') + box('Impressionismus: schwebende Klänge, Ganztonleiter, Pentatonik, Klangfarben – wie gemalt'), fig: row(bust('Claude Debussy', '1862–1918', { h: 'short', hc: '#2a2d36', c: '#3a4f7a', b: '#2a2d36' })) + kbMark([60, 62, 64, 66, 68, 70, 72]), snd: [MGS.ganzton()], yt: [ytx('Debussy: Clair de lune', 'Debussy Clair de lune piano'), ytx('Debussy: La Mer', 'Debussy La Mer orchestra')] },
  { h: 'Maurice Ravel und der Boléro', x: p('Auch <b>Maurice Ravel</b> (1875 bis 1937) gehört zu den französischen Komponisten dieser Zeit. Er war ein Meister der Klangfarben und des Orchesters.', 'Sein berühmtestes Werk ist der <b>„Boléro“</b> (1928). Eine kleine Trommel spielt die ganze Zeit denselben Rhythmus, und zwei Melodien wandern von Instrument zu Instrument.', 'Das Stück wird dabei immer lauter: ein einziges riesiges Crescendo von etwa 15 Minuten.'), fig: works([['Clair de lune', 'Debussy, 1905', 'Klavierstück'], ['Prélude à l’après-midi d’un faune', 'Debussy, 1894', 'Orchester'], ['La Mer', 'Debussy, 1905', 'Orchester'], ['Boléro', 'Ravel, 1928', 'Orchester']]), snd: [{ l: 'Ein Rhythmus, der immer gleich bleibt und lauter wird (im Stil)', f: t => { const pat = [0, 0.75, 1, 1.25, 1.5, 2, 2.75, 3, 3.25, 3.5, 4, 4.5, 5, 5.25, 5.5], b = 60 / 72 / 2; for (let r = 0; r < 3; r++) pat.forEach(x => P('sn', t + (r * 6 + x) * b, 0.25 + r * 0.35)); return 18 * b + 0.8; } }], yt: [ytx('Ravel: Boléro', 'Ravel Bolero orchestra')] }
], [
  ['Woher kommt der Name „Impressionismus“?', ['aus der Malerei (Monet)', 'aus der Küche', 'aus der Mathematik']],
  ['Wie klingt impressionistische Musik?', ['schwebend und verschwommen', 'immer laut und hart', 'wie ein Marsch']],
  ['Wer ist der wichtigste Komponist des Impressionismus?', ['Claude Debussy', 'Richard Wagner', 'Joseph Haydn']],
  ['Was ist eine Ganztonleiter?', ['eine Tonleiter nur aus Ganztonschritten', 'eine Tonleiter mit 12 Halbtönen', 'eine Leiter für das Orchester']],
  ['Was hörte Debussy 1889 auf der Weltausstellung?', ['ein Gamelan-Orchester aus Java', 'eine Rockband', 'Beethovens 9. Sinfonie']],
  ['Was passiert im „Boléro“?', ['Ein gleicher Rhythmus wird immer lauter.', 'Die Musiker gehen nacheinander.', 'Es wird nur gesungen.']],
  ['Aus welchem Land kamen Debussy und Ravel?', ['Frankreich', 'Deutschland', 'Italien']]
], [['Debussy', 'Clair de lune'], ['Ravel', 'Boléro'], ['Monet', 'Maler des Impressionismus']]);
EXF.lg31 = () => [
  [X.do('Spiel auf einem Klavier oder einer Klavier-App nur die schwarzen Tasten durcheinander. Das ist Pentatonik – es klingt immer irgendwie schön und schwebend!')],
  [X.drill('Romantik oder Impressionismus?', () => { const i = rnd(2); return { q: 'Romantik oder Impressionismus?', snd: i ? MGS.ganzton('Anhören') : MGS.traeum('Anhören'), o: ['Romantik', 'Impressionismus'], a: i }; }, 3)],
  [X.do('Mal beim Hören von „Clair de lune“ (YouTube-Knopf) ein Bild nur mit verwischten Farben, ohne klare Linien.')],
  [X.tap('Spiel den Boléro-Rhythmus leise auf dem Tisch und werde jedes Mal etwas lauter!', 72, [0, 0.375, 0.5, 0.625, 0.75, 1, 1.375, 1.5, 1.625, 1.75, 2, 2.25, 2.5, 2.625, 2.75], { snd: 'holzblock' })]
];

ML('lg32', () => [
  { h: 'Expressionismus: der Schrei', x: p('Etwa zur gleichen Zeit entstand in Deutschland und Österreich der <b>Expressionismus</b>. Das Wort bedeutet „Ausdruck“.', 'Die Künstler wollten innere Gefühle wie Angst, Schmerz und Verzweiflung ganz direkt zeigen, auch wenn es hässlich wirkt. Berühmt ist das Gemälde „Der Schrei“ von Edvard Munch.', 'Kurz darauf brach 1914 der Erste Weltkrieg aus, und viele Menschen erlebten ihre Zeit als bedrohlich.'), fig: screamFig(), snd: [MGS.cluster()] },
  { h: 'Arnold Schönberg und die Atonalität', x: p('<b>Arnold Schönberg</b> (1874 bis 1951) aus Wien begann zunächst als Spätromantiker. Dann gab er die Dur- und Moll-Tonarten ganz auf.', 'Seine Musik hat keinen Grundton mehr, man nennt sie <b>atonal</b>. Für viele Zuhörer klang sie zuerst schrill und fremd, und bei Konzerten gab es manchmal Tumulte.', 'In „Pierrot lunaire“ (1912) erfand er den <b>Sprechgesang</b>: eine Mischung aus Sprechen und Singen.'), fig: row(bust('Arnold Schönberg', '1874–1951', { h: 'bald', hc: '#2a2d36', c: '#2a2d36' })) + life([['1874', 'geboren in Wien'], ['1912', '„Pierrot lunaire“'], ['um 1921', 'Erfindung der Zwölftonmethode'], ['1933', 'Flucht vor den Nationalsozialisten in die USA'], ['1951', 'gestorben in Los Angeles']]), yt: [ytx('Schönberg: Pierrot lunaire', 'Schoenberg Pierrot lunaire Mondestrunken')] },
  { h: 'Die Zwölftonmusik', x: p('Um 1921 erfand Schönberg eine neue Ordnung: die <b>Zwölftonmethode</b>. Alle zwölf Töne der Oktave werden in eine feste Reihenfolge gebracht, die <b>Reihe</b>.', 'Kein Ton darf wiederholt werden, bevor alle anderen erklungen sind. So ist jeder Ton gleich wichtig, und keiner wird zum Grundton.', 'Seine Schüler Alban Berg und Anton Webern übernahmen diese Methode. Zusammen nennt man sie die <b>Zweite Wiener Schule</b>.') + box('Zwölftonmusik: alle 12 Töne in einer Reihe – keiner doppelt – kein Grundton'), fig: clockRow(), snd: [MGS.reihe()] },
  { h: 'Rhythmus als Revolution', x: p('Auch der Rhythmus wurde neu entdeckt. 1913 kam es in Paris bei der Uraufführung von <b>Igor Strawinskys</b> Ballett „Le Sacre du printemps“ zu einem der größten Skandale der Musikgeschichte.', 'Die wilden, stampfenden Rhythmen mit unregelmäßigen Betonungen empörten das Publikum so sehr, dass es pfiff, schrie und sich prügelte.', 'Heute gilt das Werk als Meilenstein der modernen Musik.'), fig: works([['Pierrot lunaire', 'Schönberg, 1912', 'Sprechgesang'], ['Le Sacre du printemps', 'Strawinsky, 1913', 'Ballett'], ['Violinkonzert', 'Berg, 1935', 'Zwölftonmusik'], ['Ein Überlebender aus Warschau', 'Schönberg, 1947', 'Kantate']]), snd: [{ l: 'Stampfende Rhythmen mit unregelmäßigen Betonungen (im Stil)', f: t => { const acc = [0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0], b = 0.18; acc.forEach((a, i) => { [40, 47, 52, 56, 59].forEach(m => I(m < 50 ? 'cello' : 'violin', m, t + i * b, b * 0.8, a ? 1.2 : 0.35)); if (a) P('bd', t + i * b, 1.2); }); return acc.length * b + 0.6; } }], yt: [ytx('Strawinsky: Le Sacre du printemps', 'Stravinsky Rite of Spring Augurs of Spring')] }
], [
  ['Was bedeutet „Expressionismus“?', ['Ausdruck', 'Eindruck', 'Wiedergeburt']],
  ['Welche Gefühle wollten Expressionisten zeigen?', ['Angst, Schmerz und Verzweiflung', 'nur Freude', 'gar keine']],
  ['Was bedeutet atonal?', ['ohne Grundton und Tonart', 'besonders laut', 'ohne Rhythmus']],
  ['Was ist eine Zwölftonreihe?', ['alle 12 Töne in fester Reihenfolge', 'ein Chor mit 12 Sängern', 'zwölf gleiche Töne']],
  ['Was erfand Schönberg in „Pierrot lunaire“?', ['den Sprechgesang', 'die Oper', 'den Boléro']],
  ['Wer gehört zur Zweiten Wiener Schule?', ['Schönberg, Berg und Webern', 'Haydn, Mozart und Beethoven', 'Bach und Händel']],
  ['Welches Werk löste 1913 einen Skandal aus?', ['Le Sacre du printemps', 'Die Zauberflöte', 'Die Moldau']]
], [['Expressionismus', 'Ausdruck von Angst und Schmerz'], ['atonal', 'ohne Grundton'], ['Zwölftonmethode', 'Reihe aus allen 12 Tönen']]);
EXF.lg32 = () => [
  [X.do('Bau mit deiner Klasse eine Zwölftonreihe: Jedes von 12 Kindern bekommt einen Ton (Klavier-App oder Glockenspiel) und spielt ihn, wenn es dran ist – keiner zweimal!')],
  [X.drill('Tonal oder atonal?', () => { const i = rnd(2); return { q: 'Tonal (mit Grundton) oder atonal?', snd: i ? MGS.reihe('Anhören') : MGS.ode('Anhören', 'piano'), o: ['tonal', 'atonal'], a: i }; }, 3)],
  [X.do('Sprechgesang: Sprich den Satz „Der Mond scheint hell in der Nacht“ und lass die Stimme dabei auf und ab gleiten, halb gesungen, halb gesprochen.')],
  [X.tap('Stampf die unregelmäßigen Betonungen mit: Nicht jeder Schlag ist gleich stark!', 100, [0, 0.5, 1.5, 2, 3.5, 4, 5], { snd: 'stampfen' })]
];

ML('lg33', () => [
  { h: 'John Cage: Ist das noch Musik?', x: p('Der Amerikaner <b>John Cage</b> (1912 bis 1992) stellte die Frage, was Musik eigentlich ist. Er legte Schrauben, Radiergummis und Holz zwischen die Saiten eines Flügels und erfand so das <b>präparierte Klavier</b>.', 'Sein berühmtestes Stück heißt <b>„4′33″“</b> (1952). Der Pianist setzt sich an den Flügel und spielt 4 Minuten und 33 Sekunden lang keinen einzigen Ton.', 'Die „Musik“ sind die Geräusche im Saal: Husten, Rascheln, Atmen. Cage wollte, dass wir genau hinhören.'), fig: row(bust('John Cage', '1912–1992', { h: 'short', hc: '#6b6b6b', c: '#3a4f7a' })) + stopFig(), snd: [MGS.stille()], yt: [ytx('Cage: 4′33″', 'John Cage 4\'33" performance')] },
  { h: 'Zufall und neue Noten', x: p('Manche Komponisten ließen den <b>Zufall</b> mitentscheiden, zum Beispiel durch Würfeln. Diese Musik nennt man <b>Aleatorik</b> (lateinisch alea = Würfel).', 'Auch die Notenschrift änderte sich: Earle Brown schrieb sein Stück „December 1952“ nur mit schwarzen Balken auf weißem Papier. Die Musiker entscheiden selbst, wie sie die Zeichen spielen.', 'Solche Partituren nennt man <b>grafische Notation</b>.'), fig: `<svg class="th-svg" viewBox="0 0 320 130" role="img" aria-label="Grafische Notation mit Balken"><rect width="320" height="130" fill="#fff" stroke="var(--line)"/>${[[20, 20, 60, 6], [90, 40, 6, 30], [130, 80, 90, 5], [240, 30, 5, 60], [60, 100, 40, 8], [180, 50, 50, 4], [270, 100, 30, 6], [30, 60, 5, 20]].map(([x, y, w, h], i) => `<rect class="mg-step" style="animation-delay:${i * 0.2}s" x="${x}" y="${y}" width="${w}" height="${h}" fill="#1d1d1d"/>`).join('')}</svg>`, snd: [{ l: 'Würfel-Musik: der Zufall wählt die Töne', f: t => { for (let i = 0; i < 16; i++) I(pick(['marimba', 'flute', 'piano', 'violin']), 60 + rnd(24), t + i * 0.25 + Math.random() * 0.1, 0.3, 0.6); return 4.6; } }] },
  { h: 'Elektronische Musik', x: p('Mit Tonbandgeräten und Synthesizern konnten Komponisten ab etwa 1950 völlig neue Klänge erzeugen. In Köln gründete der Westdeutsche Rundfunk eines der ersten Studios für <b>elektronische Musik</b>.', 'Dort arbeitete <b>Karlheinz Stockhausen</b>, der Klänge elektronisch erzeugte und mit Stimmen mischte, zum Beispiel im „Gesang der Jünglinge“ (1956).', 'Heute ist elektronische Musik überall: in Pop, Techno, Filmmusik und Videospielen.'), fig: row(icon('synth', 'Synthesizer'), bust('Karlheinz Stockhausen', '1928–2007', { h: 'short', hc: '#a0a0a0', c: '#f2f2f2' })), snd: [MGS.elektro()], yt: [ytx('Stockhausen: Gesang der Jünglinge', 'Stockhausen Gesang der Jünglinge')] },
  { h: 'Minimal Music', x: p('In den 1960er-Jahren entstand in den USA die <b>Minimal Music</b>. Kurze Muster werden immer wieder wiederholt und nur ganz langsam verändert.', 'Bei <b>Steve Reich</b> spielen zwei Musiker dasselbe Muster, aber einer wird ein klein wenig schneller. So verschieben sich die Muster gegeneinander, und es entstehen neue Rhythmen und Melodien.', 'Weitere bekannte Komponisten sind Terry Riley mit „In C“ und Philip Glass. Die Musik wirkt fast wie Hypnose.') + box('20. Jahrhundert: Impressionismus – Expressionismus – Zwölftonmusik – Aleatorik – Elektronik – Minimal Music'), fig: phaseFig() + works([['4′33″', 'Cage, 1952', 'Stille'], ['Gesang der Jünglinge', 'Stockhausen, 1956', 'Elektronik'], ['In C', 'Riley, 1964', 'Minimal Music'], ['Clapping Music', 'Reich, 1972', 'Minimal Music']]), snd: [MGS.minimal()], yt: [ytx('Steve Reich: Clapping Music', 'Steve Reich Clapping Music'), ytx('Terry Riley: In C', 'Terry Riley In C')] }
], [
  ['Was passiert in Cages Stück „4′33″“?', ['Der Pianist spielt keinen einzigen Ton.', 'Der Pianist spielt sehr schnell.', 'Ein Orchester spielt laut.']],
  ['Was ist ein präpariertes Klavier?', ['ein Klavier mit Gegenständen zwischen den Saiten', 'ein besonders teures Klavier', 'ein Klavier ohne Tasten']],
  ['Was bedeutet Aleatorik?', ['Musik mit Zufall', 'Musik nur mit Stimmen', 'sehr alte Musik']],
  ['Was ist grafische Notation?', ['Noten aus Bildern und Zeichen statt normaler Noten', 'Noten in Farbe', 'Noten auf dem Computer']],
  ['Wo entstand eines der ersten Studios für elektronische Musik?', ['in Köln', 'in Salzburg', 'in Venedig']],
  ['Was ist typisch für Minimal Music?', ['kurze Muster werden oft wiederholt', 'jede Note kommt nur einmal', 'ganz ohne Rhythmus']],
  ['Wer ist ein Komponist der Minimal Music?', ['Steve Reich', 'Franz Schubert', 'Antonio Vivaldi']]
], [['John Cage', '4′33″'], ['Stockhausen', 'elektronische Musik'], ['Steve Reich', 'Minimal Music']]);
EXF.lg33 = () => [
  [X.do('Führt „4′33″“ in der Klasse auf: Alle sind ganz still. Schreibt danach auf, welche Geräusche ihr gehört habt.', { timer: true })],
  [X.do('Würfelmusik: Würfle sechsmal. Jede Zahl ist ein Ton (1 = c, 2 = d, 3 = e, 4 = f, 5 = g, 6 = a). Sing oder spiel deine Zufallsmelodie!')],
  [X.drill('Akustisch oder elektronisch?', () => { const i = rnd(2); return { q: 'Akustisches Instrument oder elektronischer Klang?', snd: i ? MGS.elektro('Anhören') : SQ('Anhören', 'violin', '67:1 71:1 74:2', 90), o: ['akustisch (Geige)', 'elektronisch'], a: i }; }, 3)],
  [X.tap('Minimal Music: Klatsch das Muster immer wieder, ganz gleichmäßig!', 120, [0, 1, 1.5, 2.5, 3, 4, 5, 5.5, 6.5, 7], { snd: 'klatschen' })]
];

ML('lg34', () => [
  { h: 'Die Oper im Barock und in der Klassik', x: p('Die Oper gibt es seit über 400 Jahren. Um 1600 wurde sie in Florenz erfunden; im <b>Barock</b> schrieben zum Beispiel Monteverdi und Händel prachtvolle Opern mit Rezitativen und verzierten Arien.', 'In der <b>Klassik</b> kam neben der italienischen Oper das deutsche <b>Singspiel</b> mit gesprochenen Dialogen auf. Das berühmteste ist Mozarts „Zauberflöte“.', 'Die Geschichten wurden menschlicher: Statt nur Götter und Helden standen nun auch Diener und Bürger auf der Bühne.'), fig: row(bust('Händel', 'Barockoper', { h: 'wig', hc: '#f0ece2', c: '#5a2d6e' }), bust('Mozart', 'Singspiel', { h: 'rolls', hc: '#f3efe6', c: '#a03a5c' })), snd: [MGS.arie('Barockarie (im Stil)'), MGS.papa()] },
  { h: 'Die Oper in der Romantik', x: p('In der <b>Romantik</b> wurde die Oper zum großen Ereignis. Carl Maria von Weber schrieb mit dem „Freischütz“ eine typisch deutsche Oper voller Wald und Zauberei.', 'In Italien begeisterte Giuseppe Verdi mit großen Gefühlen und unvergesslichen Melodien. Richard Wagner erfand das <b>Musikdrama</b> mit Leitmotiven, in dem die Musik ohne Pause fließt.', 'Opernhäuser wurden zu Treffpunkten der feinen Gesellschaft.'), fig: stageFig('#a03a5c'), snd: [MGS.braut(), MGS.leit()] },
  { h: 'Die Dreigroschenoper', x: p('Im 20. Jahrhundert wollten manche Komponisten die Oper wieder näher an das normale Publikum bringen. <b>Kurt Weill</b> und der Dichter <b>Bertolt Brecht</b> schrieben 1928 „Die Dreigroschenoper“.', 'Sie spielt unter Gaunern und Bettlern in London und kritisiert die Gesellschaft. Statt eines Sinfonieorchesters spielt eine kleine Band mit Saxophon, Banjo und Schlagzeug, und die Songs klingen nach Jazz und Tanzmusik der 1920er-Jahre.', 'Der bekannteste Song ist „Die Moritat von Mackie Messer“. Weill musste 1933 vor den Nationalsozialisten fliehen und arbeitete danach am Broadway in New York.'), fig: row(bust('Kurt Weill', '1900–1950', { h: 'bald', hc: '#3b2a20', c: '#2a2d36', g: 1 }), icon('sax', 'Saxophon'), icon('drum', 'Schlagzeug')), snd: [MGS.song()], yt: [ytx('Weill: Moritat von Mackie Messer', 'Kurt Weill Moritat von Mackie Messer Dreigroschenoper')] },
  { h: 'Vom Musical bis heute', x: p('Am Broadway in New York und im Londoner West End entwickelte sich das <b>Musical</b>. Es verbindet Gesang, Tanz und Schauspiel mit populärer Musik.', 'Berühmte Beispiele sind „West Side Story“ (1957) von Leonard Bernstein, eine moderne Fassung von „Romeo und Julia“, oder „Das Phantom der Oper“ von Andrew Lloyd Webber.', 'Daneben gibt es neue Formen wie Shows mit Bodypercussion und Tanz, zum Beispiel „Stomp“. Und Opern werden bis heute geschrieben und überall auf der Welt gespielt.') + box('Barockoper → Singspiel → Musikdrama → Dreigroschenoper → Musical'), fig: works([['L’Orfeo', 'Monteverdi, 1607', 'Barockoper'], ['Die Zauberflöte', 'Mozart, 1791', 'Singspiel'], ['Der Ring des Nibelungen', 'Wagner, 1876', 'Musikdrama'], ['Die Dreigroschenoper', 'Weill, 1928', 'Songspiel'], ['West Side Story', 'Bernstein, 1957', 'Musical']]), yt: [ytx('Bernstein: West Side Story, Mambo', 'Bernstein West Side Story Mambo orchestra'), ytx('Stomp', 'Stomp live performance')] }
], [
  ['Wann wurde die Oper erfunden?', ['um 1600', 'um 1900', 'um 800']],
  ['Was ist ein Singspiel?', ['eine deutsche Oper mit gesprochenen Dialogen', 'eine Oper ohne Gesang', 'ein Kinderspiel']],
  ['Wer erfand das Musikdrama?', ['Richard Wagner', 'Kurt Weill', 'Claudio Monteverdi']],
  ['Wer schrieb „Die Dreigroschenoper“?', ['Kurt Weill und Bertolt Brecht', 'Mozart und Schikaneder', 'Bach und Telemann']],
  ['Welche Instrumente spielen in der Dreigroschenoper?', ['eine kleine Band mit Saxophon, Banjo und Schlagzeug', 'nur eine Orgel', 'ein riesiges Sinfonieorchester mit 100 Musikern']],
  ['Was ist „West Side Story“?', ['ein Musical nach „Romeo und Julia“', 'eine Barockoper', 'ein Streichquartett']],
  ['Was verbindet das Musical?', ['Gesang, Tanz und Schauspiel mit populärer Musik', 'nur Orgelmusik', 'Malerei und Bildhauerei']]
], [['Barock', 'Händels Opern'], ['Klassik', 'Mozarts Singspiel'], ['20. Jahrhundert', 'Dreigroschenoper und Musical']]);
EXF.lg34 = () => [
  [X.drill('Welche Zeit?', () => { const L = [['Rezitativ und verzierte Arie, Cembalo', 'Barock'], ['Gesprochene Dialoge, Papageno', 'Klassik'], ['Leitmotive, Musik ohne Pause', 'Romantik'], ['Saxophon, Banjo, Songs', '20. Jahrhundert']], i = rnd(4); return { q: L[i][0] + ' – welche Zeit?', o: L.map(x => x[1]), a: i }; }, 4)],
  [X.do('Erfindet einen kurzen „Song“ wie in der Dreigroschenoper: Sprecht eine Strophe über euren Schulalltag rhythmisch zu einem Beat, den die anderen klatschen.')],
  [X.drill('Welche Opernform hörst du?', G.which('Welche Form ist das?', [['Barockarie', MGS.arie('Anhören')], ['Musikdrama mit Leitmotiven', MGS.leit('Anhören')], ['Song der 1920er', MGS.song('Anhören')]]), 3)],
  [X.do('Bodypercussion wie bei „Stomp“: Erfindet in Vierergruppen einen Rhythmus mit Klatschen, Stampfen, Schnipsen und Patschen und führt ihn vor.')]
];
REVIEW.wg9 = { sum: () => [['Impressionismus', 'Frankreich um 1900: schwebende Klänge, Ganztonleiter, Pentatonik. Debussy (Clair de lune, La Mer), Ravel (Boléro).'], ['Expressionismus und Zwölftonmusik', 'Ausdruck von Angst und Schmerz, atonal. Schönberg: Sprechgesang (Pierrot lunaire), Zwölftonreihe, Zweite Wiener Schule. Strawinsky: Sacre-Skandal 1913.'], ['Experimente', 'Cage: präpariertes Klavier, 4′33″. Aleatorik, grafische Notation. Elektronische Musik (Stockhausen, Köln). Minimal Music (Reich, Riley, Glass).'], ['Oper durch die Zeit', 'Barockoper → Singspiel → Musikdrama → Dreigroschenoper (Weill/Brecht) → Musical (West Side Story).']] };


/* ---------- 5. Klasse: Wolfgang Amadeus Mozart – ein Leben für die Musik (Martin 9.12. abends) ---------- */
const PH = (k, c) => window.FOTO ? FOTO.tag(k, c) : '';
/* Hörauftrag: dasselbe Hörbeispiel, mehrere Fragen nacheinander (kein automatisches Neu-Abspielen) */
const HA = (t, snd, qs) => { let i = 0; return X.drill('🎧 Hörauftrag: ' + t, () => { const q = qs[i++ % qs.length]; return { q: q[0], snd, o: q[1], a: 0, mix: true, w: q[2] || '', noAuto: true }; }, qs.length); };
Object.assign(MGM, {
  twinkle: '60:1 60:1 67:1 67:1 69:1 69:1 67:2 65:1 65:1 64:1 64:1 62:1 62:1 60:2',
  twinkleM: '67:1 67:1 65:1 65:1 64:1 64:1 62:2 67:1 67:1 65:1 65:1 64:1 64:1 62:2',
  twinkleB: '48:2 52:2 53:2 52:2 50:2 48:2 43:2 48:2',
  koenigin: '77:.25 81:.25 84:.25 89:.5 84:.25 81:.25 77:.25 81:.25 84:.25 89:.5 84:.25 81:.25 76:.25 79:.25 82:.25 88:.5 82:.25 79:.25 77:.25 81:.25 84:.25 89:1',
  menuF: '72:1 69:1 70:1 72:2 65:1 67:1 69:1 70:1 69:2 r:1 74:1 72:1 70:1 69:1 67:1 65:1 67:2 r:1 72:1 69:1 70:1 72:2 65:1 70:1 69:1 67:1 65:3',
  menuFB: '53:3 53:3 48:3 53:3 46:3 48:3 48:3 48:3 53:3 53:3 48:3 53:3 48:3 53:3',
  kutsche: '67:.5 67:.5 72:.5 72:.5 76:1 74:.5 72:.5 71:.5 72:.5 74:1 67:1'
});
const tw = (fn) => MGM.twinkle.split(' ').map(fn).join(' ');
Object.assign(MGS, {
  twinkle: l => ENS(l || 'Das Thema: „Ah, vous dirai-je, Maman“', [['piano', MGM.twinkle + ' ' + MGM.twinkleM + ' ' + MGM.twinkle], ['piano', MGM.twinkleB + ' 48:2 41:2 48:2 43:2 48:2 41:2 48:2 43:2 ' + MGM.twinkleB, 0.6]], 100),
  twVar1: l => ENS(l || 'Variation: schnelle Läufe (im Stil von Mozarts 1. Variation)', [['piano', tw(t => { const [m, d] = t.split(':'); const n = +m + 12; return +d > 1 ? `${n}:.25 ${n + 2}:.25 ${n}:.25 ${n - 1}:.25 ${n}:.25 ${n + 4}:.25 ${n + 2}:.25 ${n}:.25` : `${n}:.25 ${n + 2}:.25 ${n}:.25 ${n - 1}:.25`; })], ['piano', MGM.twinkleB, 0.6]], 92),
  twVarM: l => ENS(l || 'Variation in Moll: plötzlich traurig', [['piano', MGM.twinkle.replace(/\b69:/g, '68:').replace(/\b64:/g, '63:')], ['piano', '48:2 51:2 53:2 51:2 50:2 48:2 43:2 48:2', 0.6]], 76),
  twVarB: l => ENS(l || 'Variation: die Melodie wandert in den Bass', [['piano', trp(MGM.twinkle, -24), 0.9], ['piano', tw(t => { const [m, d] = t.split(':'); const n = +m + 7; return +d > 1 ? `${n}:.5 ${n + 4}:.5 ${n + 7}:.5 ${n + 4}:.5` : `${n}:.5 ${n + 4}:.5`; }), 0.5]], 100),
  koenigin: l => ENS(l || 'Königin der Nacht: blitzschnelle hohe Töne (vereinfacht)', [['voice', MGM.koenigin], ['violin', '53+57+60:1 r:1 53+57+60:1 r:1 52+55+58:1 r:1 53+57+60:2', 0.5]], 100),
  menuF: l => ENS(l || 'Ein Menuett im 3/4-Takt, wie es der kleine Mozart schrieb (im Stil)', [['cembalo', MGM.menuF], ['cembalo', MGM.menuFB, 0.7]], 132),
  kutsche: l => ({ l: l || 'Eine Kutschfahrt im 18. Jahrhundert', f: t => { const b = 0.32; for (let i = 0; i < 24; i++) { P(i % 2 ? 'holzblock' : 'claves', t + i * b, 0.7); if (i % 4 === 0) P('bd', t + i * b, 0.35); } SQ('', 'horn', MGM.kutsche, 94).f(t + 0.6); return 24 * b + 0.6; } }),
  hall: l => ({ l: l || 'Applaus im Spiegelsaal', f: t => { for (let i = 0; i < 70; i++) P(i % 3 ? 'klatschen' : 'handtrommel', t + Math.random() * 3, 0.15 + Math.random() * 0.3); return 3.4; } })
});
const routeMap = (which) => {
  const C = { London: [-0.1, 51.5], Paris: [2.35, 48.85], 'Brüssel': [4.35, 50.85], 'Den Haag': [4.3, 52.08], Frankfurt: [8.68, 50.11], Mannheim: [8.47, 49.49], Augsburg: [10.9, 48.37], 'München': [11.58, 48.14], Salzburg: [13.05, 47.8], Wien: [16.37, 48.2], Genf: [6.14, 46.2], Mailand: [9.19, 45.46], Bologna: [11.34, 44.49], Rom: [12.5, 41.9], Neapel: [14.27, 40.85], Venedig: [12.33, 45.44], Prag: [14.42, 50.08] };
  const OFF = { Augsburg: [-50, -2], 'München': [-12, 14], Mannheim: [-56, 8], Frankfurt: [5, -5], Paris: [-34, 4], London: [-14, -8], Salzburg: [6, 13], Genf: [-30, 4], Bologna: [6, 10], Venedig: [6, -4], Mailand: [-44, 4], Rom: [-26, 4], Neapel: [6, 4], Wien: [6, 4], Prag: [6, -4] };
  const xy = n => [((C[n][0] + 2) * 17.5).toFixed(1), ((53.4 - C[n][1]) * 21).toFixed(1)];
  const R = {
    west: ['Salzburg', 'München', 'Augsburg', 'Mannheim', 'Frankfurt', 'Brüssel', 'Paris', 'London', 'Den Haag', 'Paris', 'Genf', 'München', 'Salzburg'],
    wien: ['Salzburg', 'München', 'Salzburg', 'Wien', 'Salzburg'],
    italien: ['Salzburg', 'Venedig', 'Mailand', 'Bologna', 'Rom', 'Neapel', 'Rom', 'Bologna', 'Mailand', 'Venedig', 'Salzburg'],
    wienprag: ['Wien', 'Prag', 'Wien']
  }[which || 'west'];
  const used = [...new Set(R.concat(which === 'west' ? ['Wien'] : []))], d = 'M' + R.map(n => xy(n).join(' ')).join(' L');
  return `<svg class="th-svg mg-map" viewBox="0 0 360 290" role="img" aria-label="Karte: Reiseweg ${R.join(', ')}"><rect width="360" height="290" rx="10" fill="#e9f1f8"/>
    ${[[180, 166], [205, 160], [230, 167], [255, 159], [280, 166]].map(([x, y]) => `<path d="M${x - 14} ${y + 12} L${x} ${y - 6} L${x + 14} ${y + 12}Z" fill="#cfd8c4" stroke="#aab79c"/>`).join('')}<text x="214" y="190" class="mg-mapt" style="opacity:.55">Alpen</text>
    <path class="mg-route" d="${d}" fill="none" stroke="#c0392b" stroke-width="3" stroke-linejoin="round" stroke-dasharray="6 5"/>
    ${used.map(n => { const [x, y] = xy(n); const o = OFF[n] || [5, -4]; return `<circle cx="${x}" cy="${y}" r="${n === 'Salzburg' ? 5 : 3.5}" fill="${n === 'Salzburg' ? '#8a5a2b' : '#2a2d36'}"/><text x="${+x + o[0]}" y="${+y + o[1]}" class="mg-mapt"${n === 'Salzburg' ? ' style="fill:#8a5a2b"' : ''}>${n}</text>`; }).join('')}
    <text x="12" y="282" class="mg-mapt" style="opacity:.6">Karte vereinfacht</text></svg>`;
};
const MG_CSS_ADD = `#v-theo .th-ytv,#v-mg .th-ytv{margin:6px 0}#v-theo .th-ytv iframe,#v-mg .th-ytv iframe{width:100%;max-width:560px;aspect-ratio:16/9;border:0;border-radius:10px;display:block;background:#000}#v-theo .th-ytn{display:block;color:var(--mut);font-size:13px;margin-top:6px}#v-theo .th-yt a{text-decoration:none}
#v-mg .mg-route{animation:mgRoute 6s linear infinite}@keyframes mgRoute{to{stroke-dashoffset:-220}}#v-mg .mg-mapt{font:700 10px Nunito,sans-serif;fill:#2a2d36}
#v-mg .mg-letter{background:#fbf3e2;border:1px solid #e2cfa8;border-radius:8px;padding:10px 14px;font-style:italic;max-width:420px;box-shadow:0 2px 6px rgba(0,0,0,.1)}#v-mg .mg-letter b{font-style:normal}
#v-mg .mg-fact{display:grid;gap:6px;width:100%;max-width:440px}#v-mg .mg-fact div{border-left:5px solid var(--th-c);background:var(--card);border-radius:8px;padding:6px 10px;animation:mgSlide .5s backwards}`;
const letter = (h, t) => `<div class="mg-letter" data-read><b>✉ ${h}</b><br>${t}</div>`;
const facts = list => `<div class="mg-fact">${list.map((t, i) => `<div style="animation-delay:${i * 0.25}s">${t}</div>`).join('')}</div>`;

Object.assign(MG_T, {
  lg35: 'Mozarts Familie und Kindheit in Salzburg', lg36: 'Nannerl – Mozarts große Schwester', lg37: 'Die großen Reisen des Wunderkinds',
  lg38: 'Mozart in Wien: frei, berühmt und oft pleite', lg39: 'Mozarts berühmteste Werke'
});

ML('lg35', () => [
  { h: 'Salzburg vor 270 Jahren', x: p('Wir reisen zurück ins Jahr <b>1756</b>. Salzburg war damals noch nicht Teil von Österreich, sondern ein eigenes kleines Land. Regiert wurde es von einem <b>Fürsterzbischof</b>, der zugleich Kirchenoberhaupt und Landesherr war.', 'Der Fürsterzbischof hatte eine eigene <b>Hofkapelle</b>, also ein Orchester mit Sängern. Die Musiker spielten im Dom, bei Festen und bei Tisch. Sie waren Angestellte wie Köche oder Diener und mussten tun, was ihr Herr verlangte.', 'In der engen <b>Getreidegasse</b> stand ein schmales, gelbes Haus. Im dritten Stock wohnte dort zur Miete die Familie Mozart. Heute ist das Haus ein Museum, und jedes Jahr kommen Hunderttausende Besucher aus aller Welt.'), fig: tl(3) + facts(['1756: Salzburg ist ein eigenes Fürstentum', 'Landesherr: der Fürsterzbischof', 'Musik am Hof: die Hofkapelle']) },
  { h: 'Ein Baby mit vielen Namen', x: p('Am <b>27. Januar 1756</b> wurde in der Getreidegasse ein Junge geboren. Schon am nächsten Tag wurde er im Dom getauft – auf den langen Namen <b>Joannes Chrysostomus Wolfgangus Theophilus</b> Mozart.', '„Theophilus“ ist griechisch und bedeutet „Gottlieb“. Auf Lateinisch heißt das <b>„Amadeus“</b>, und diesen Namen kennt heute die ganze Welt. Er selbst nannte sich meist „Wolfgang Amadé“.', 'Für die Eltern war die Geburt ein großes Glück, aber auch eine Sorge. Von ihren sieben Kindern überlebten nur zwei: Wolfgang und seine fünf Jahre ältere Schwester <b>Maria Anna</b>. Damals starben sehr viele Kinder schon als Babys, weil es noch kaum Medizin gab.'), fig: PH('mg-familie') },
  { h: 'Vater Leopold – Geiger und strenger Lehrer', x: p('Wolfgangs Vater <b>Leopold Mozart</b> stammte aus <b>Augsburg</b> in Bayern. Er war Geiger in der Hofkapelle und wurde später Vizekapellmeister.', 'Im Geburtsjahr seines Sohnes erschien Leopolds Buch über das Geigenspiel, die „Violinschule“. Es war so gut, dass es in viele Sprachen übersetzt wurde und noch heute gelesen wird.', 'Leopold unterrichtete seine Kinder selbst in Musik, Lesen, Rechnen und Sprachen – eine Schule besuchten sie nie. Er war streng und ehrgeizig, aber er liebte seine Kinder sehr. Bald merkte er, dass in ihnen ein ganz besonderes Talent steckte.'), fig: row(PH('mg-leopold', 'klein'), icon('violin', 'Leopolds Geige')) },
  { h: 'Mutter Anna Maria – fröhlich und lustig', x: p('Wolfgangs Mutter hieß <b>Anna Maria Pertl</b>. Sie stammte aus <b>St. Gilgen</b> am Wolfgangsee, nicht weit von Salzburg.', 'Sie war ein fröhlicher Mensch und liebte Späße. In ihren Briefen machte sie gern derbe Witze und dachte sich lustige Reime aus. Diese Freude am Unsinn hat Wolfgang von ihr geerbt.', 'Die Mutter hielt die Familie zusammen und kümmerte sich um den Haushalt, wenn Vater und Kinder auf Reisen waren. Später begleitete sie Wolfgang auf einer langen Reise nach Paris. Dort wurde sie 1778 krank und starb – für Wolfgang ein schrecklicher Verlust.'), fig: PH('mg-mutter', 'klein') + letter('Aus einem Brief der Mutter (sinngemäß)', 'Ich wünsche dir eine gute Nacht, schlaf gesund und reim dich gut, dann ist alles, was du tust, gut!') },
  { h: 'Das Wunderkind', x: p('Wolfgang sah zu, wie sein Vater der großen Schwester Klavierunterricht gab. Mit <b>drei Jahren</b> kletterte er selbst auf den Hocker und suchte auf den Tasten nach Tönen, die schön zusammenklingen.', 'Mit <b>vier</b> lernte er kleine Stücke in einer halben Stunde auswendig. Mit <b>fünf</b> erfand er seine ersten eigenen Stücke. Weil er noch nicht gut schreiben konnte, schrieb der Vater sie für ihn auf.', 'Ein Freund der Familie erzählte, dass Wolfgang sogar winzige Unterschiede in der Tonhöhe hörte. Er bemerkte, dass eine Geige ein kleines bisschen zu tief gestimmt war. So ein genaues Gehör nennt man <b>absolutes Gehör</b>.'), fig: PH('mg-kind', 'klein') + facts(['mit 3: sucht schöne Klänge am Klavier', 'mit 4: lernt Stücke in einer halben Stunde', 'mit 5: erste eigene Kompositionen']) },
  { h: 'Das Notenbuch für Nannerl', x: p('Für den Unterricht hatte Leopold ein besonderes Heft angelegt: das <b>„Notenbuch für Nannerl“</b>. Darin standen kleine Übungsstücke, die von leicht bis schwer geordnet waren.', 'Auch Wolfgang lernte aus diesem Heft. Und in dieses Heft schrieb der Vater die ersten Kompositionen seines Sohnes: ein kleines <b>Andante</b> und ein <b>Allegro</b>, später <b>Menuette</b>.', 'Ein <b>Menuett</b> war damals der beliebteste Tanz am Hof. Es steht im <b>3/4-Takt</b> und wird mit kleinen, zierlichen Schritten getanzt. Hör dir an, wie so ein Menuett klingt, und zähle mit: eins – zwei – drei.'), fig: row(icon('book', 'Notenbuch'), icon('cembalo', 'Cembalo')), snd: [MGS.menuF()] },
  { h: 'Spielen wie ein Zauberer', x: p('Leopold wollte zeigen, wie begabt sein Sohn war. Darum ließ er ihn Kunststücke vorführen, die das Publikum zum Staunen brachten.', 'Wolfgang spielte auf einem Klavier, dessen Tasten mit einem <b>Tuch verdeckt</b> waren. Er nannte die Töne von Glocken und Gläsern, ohne hinzusehen. Und er erfand auf Zuruf eine Melodie und spielte sie gleich danach in einer anderen Tonart.', 'Heute würde man sagen: Er war ein Star schon als Grundschulkind. Doch das hatte auch Schattenseiten. Wolfgang musste viel üben und auftreten, statt mit anderen Kindern zu spielen. Trotzdem liebte er die Musik über alles.') + box('Mozart: geboren 27.1.1756 in Salzburg · Vater Leopold (Geiger, Lehrer) · Mutter Anna Maria · Schwester Nannerl'), fig: stopFig() }
], [
  ['Wann wurde Mozart geboren?', ['am 27. Januar 1756', 'am 24. Dezember 1800', 'am 1. Mai 1650']],
  ['In welcher Gasse in Salzburg steht Mozarts Geburtshaus?', ['in der Getreidegasse', 'in der Mozartstraße', 'in der Domgasse']],
  ['Was bedeutet der Name „Amadeus“?', ['Gottlieb', 'der Große', 'Musiker']],
  ['Woher stammte Vater Leopold?', ['aus Augsburg', 'aus Paris', 'aus Wien']],
  ['Welches berühmte Buch schrieb Leopold Mozart?', ['eine Violinschule', 'ein Kochbuch', 'eine Kinderbibel']],
  ['Wie viele von sieben Mozart-Kindern überlebten?', ['zwei', 'alle sieben', 'eines']],
  ['Was ist ein Menuett?', ['ein Tanz im 3/4-Takt', 'ein Blasinstrument', 'ein langes Gedicht']],
  ['Wer regierte damals Salzburg?', ['ein Fürsterzbischof', 'ein König aus Frankreich', 'ein Bürgermeister']],
  ['Wie alt war Wolfgang bei seinen ersten Kompositionen?', ['fünf Jahre', 'fünfzehn Jahre', 'zwei Jahre']],
  { q: 'Hör genau: In welcher Taktart steht dieses Menuett?', snd: MGS.menuF('Anhören'), o: ['3/4-Takt', '4/4-Takt', '2/4-Takt'], a: 0, w: 'Eins – zwei – drei: Ein Menuett steht immer im Dreiertakt.' }
], [['Leopold', 'Vater, Geiger, Lehrer'], ['Anna Maria', 'Mutter aus St. Gilgen'], ['Nannerl', 'große Schwester']]);
EXF.lg35 = () => [
  [X.pick('Warum mussten die Musiker der Hofkapelle tun, was der Fürsterzbischof wollte?', ['Sie waren seine Angestellten.', 'Sie waren seine Kinder.', 'Sie waren Soldaten.'], 0, 'Musiker am Hof waren Angestellte, ähnlich wie Köche oder Diener.'), X.do('Sucht auf einer Landkarte oder im Atlas Salzburg, Augsburg und den Wolfgangsee. Wie weit ist es von Salzburg nach Augsburg?')],
  [X.do('Schreibe deinen vollständigen Namen auf. Hast du auch einen zweiten Vornamen? Erfindet in der Klasse lateinische Namen wie bei Mozart: Aus „Gottlieb“ wird „Amadeus“ – was wird aus deinem Namen?')],
  [X.do('Leopold schrieb ein Buch über das Geigespielen. Zeig mit deinem Körper, wie man eine Geige hält: Kinn auf die Geige, linke Hand am Hals, rechte Hand führt den Bogen. Streich langsam hin und her und summe dazu.'), X.pick('Wo stammte Leopold Mozart her?', ['aus Augsburg', 'aus Rom', 'aus London'], 0)],
  [X.do('Mozarts Mutter liebte lustige Reime. Erfindet einen Gute-Nacht-Reim wie sie, zum Beispiel „Schlaf gut, mein Kind, …“, und lest ihn rhythmisch im Dreiertakt vor.')],
  [X.drill('Hast du ein gutes Gehör? Ist der zweite Ton höher oder tiefer?', G.hilo('piano', 62, 6), 4), X.do('Deckt die Tasten eines Klaviers oder Keyboards mit einem Tuch ab. Wer findet trotzdem das c? Alternativ: Spiel mit geschlossenen Augen auf dem Tisch eine Melodie, die anderen raten.')],
  [X.tap('Klatsch zum Menuett immer nur auf die EINS: EINS – zwei – drei, EINS – zwei – drei.', 132, [0, 3, 6, 9, 12, 15, 18, 21], { bg: MGS.menuF(''), noClick: true }), X.do('Tanzt ein Menuett: Stellt euch paarweise auf. Auf „eins“ macht ihr einen kleinen Schritt nach vorn, auf „zwei“ und „drei“ zwei kleine Schritte auf der Stelle. Dann eine kleine Verbeugung!')],
  [X.drill('Ton-Rätsel wie beim kleinen Mozart: Welches Instrument hörst du?', G.which('Welches Instrument ist das?', [['Cembalo', S.seq('Anhören', 'cembalo', [[67, 1], [71, 1], [74, 2]], 100)], ['Geige', S.seq('Anhören', 'violin', [[67, 1], [71, 1], [74, 2]], 100)], ['Flöte', S.seq('Anhören', 'flute', [[67, 1], [71, 1], [74, 2]], 100)]]), 4)]
];

ML('lg36', () => [
  { h: 'Maria Anna, genannt Nannerl', x: p('Wolfgangs Schwester hieß <b>Maria Anna Walburga Ignatia Mozart</b>. In der Familie nannten alle sie liebevoll <b>„Nannerl“</b>. Sie wurde am <b>30. Juli 1751</b> geboren und war fünfeinhalb Jahre älter als Wolfgang.', 'Mit sieben Jahren bekam Nannerl vom Vater Klavierunterricht. Sie lernte schnell und spielte bald so gut, dass Leopold sehr stolz auf sie war.', 'Wolfgang bewunderte seine große Schwester. Alles, was sie spielte, wollte er auch spielen. Die beiden Geschwister waren ein Herz und eine Seele.'), fig: PH('mg-nannerl', 'klein') },
  { h: 'Eine Pianistin der Spitzenklasse', x: p('Auf den Reisen trat Nannerl gemeinsam mit ihrem Bruder auf. Oft spielten die beiden <b>vierhändig</b> an einem Instrument – das war damals etwas ganz Neues.', 'Zeitungen lobten sie: Das Mädchen spiele die schwierigsten Stücke mit größter Genauigkeit. Der Vater schrieb, Nannerl spiele so gut, dass alle über sie sprächen.', 'Manchmal stand sie sogar im Vordergrund und wurde als erste genannt. Auf einem berühmten Bild aus Paris sieht man, wie Wolfgang Cembalo spielt, der Vater Geige und Nannerl singt.'), fig: PH('mg-carmontelle') },
  { h: 'Mädchen durften nicht alles', x: p('Als Nannerl etwa 18 Jahre alt war, endeten ihre Reisen. Der Vater nahm nur noch Wolfgang mit nach Italien. Nannerl musste mit der Mutter zu Hause in Salzburg bleiben.', 'Der Grund: Im 18. Jahrhundert durften Frauen kaum einen Beruf ausüben. Eine erwachsene Frau sollte heiraten und sich um Haushalt und Kinder kümmern. Als Musikerin auf der Bühne galt sie schnell als unanständig.', 'Für Nannerl war das sicher bitter. Sie hatte genauso hart geübt wie ihr Bruder. Heute dürfen Mädchen und Jungen jeden Beruf lernen – auch Komponistin oder Dirigentin.'), fig: facts(['Junge: durfte reisen, komponieren, Kapellmeister werden', 'Mädchen: sollte heiraten, Haushalt führen', 'heute: alle Berufe für alle']) },
  { h: 'Komponierte Nannerl auch?', x: p('Ja! Aus Briefen wissen wir, dass Nannerl eigene Stücke geschrieben hat. Wolfgang schrieb ihr einmal begeistert, ihr Lied sei <b>wunderschön</b>, und sie solle unbedingt mehr komponieren.', 'Leider ist keine einzige ihrer Kompositionen erhalten geblieben. Niemand hat sie aufbewahrt, weil man die Musik von Frauen damals nicht für wichtig hielt.', 'So geht es vielen Komponistinnen früherer Jahrhunderte. Erst heute entdeckt man ihre Werke wieder. Später lernst du noch andere kennen, zum Beispiel Hildegard von Bingen oder Clara Schumann.'), fig: letter('Wolfgang an Nannerl (sinngemäß)', 'Liebe Schwester! Ich habe mich über dein Lied sehr gefreut, es ist wirklich schön. Du musst mir öfter etwas schicken!') },
  { h: 'Briefe zwischen Bruder und Schwester', x: p('Wenn die Geschwister getrennt waren, schrieben sie sich <b>Briefe</b>. Telefon und Internet gab es noch nicht, ein Brief brauchte oft viele Tage.', 'Wolfgangs Briefe sind voller Quatsch: Er drehte Wörter um, schrieb Sätze rückwärts, erfand Fantasiewörter und unterschrieb mit lustigen Namen. Manchmal mischte er Deutsch, Italienisch und Französisch durcheinander.', 'Diese Briefe sind ein großer Schatz. Durch sie wissen wir, wie Mozart dachte, worüber er lachte und was ihn traurig machte.'), fig: row(icon('book', 'Briefe')) + letter('Wolfgang aus Italien (sinngemäß)', 'Ich bin gesund, und mir schmeckt das Essen. Sag allen in Salzburg viele Grüße – und vergiss nicht, fleißig Klavier zu üben, du faule Schwester!') },
  { h: 'Nannerls weiteres Leben', x: p('1784 heiratete Nannerl einen Beamten und zog nach <b>St. Gilgen</b> am Wolfgangsee – in das Haus, in dem ihre Mutter geboren worden war. Sie bekam drei eigene Kinder und kümmerte sich um fünf Stiefkinder.', 'Nach dem Tod ihres Mannes kehrte sie nach Salzburg zurück und gab dort <b>Klavierunterricht</b>. Sie bewahrte viele Briefe und Noten ihres Bruders auf. Ohne sie wüssten wir heute viel weniger über Mozart.', 'Im Alter wurde Nannerl blind. Sie starb 1829 mit 78 Jahren – fast 40 Jahre nach ihrem berühmten Bruder.') + box('Nannerl: hervorragende Pianistin · durfte als Frau keine Karriere machen · Kompositionen verloren · bewahrte Mozarts Briefe'), fig: life([['1751', 'geboren in Salzburg'], ['1759', 'das Notenbuch für Nannerl'], ['1762–66', 'Reisen mit Wolfgang'], ['1769', 'bleibt zu Hause in Salzburg'], ['1784', 'Heirat, Umzug nach St. Gilgen'], ['1829', 'gestorben in Salzburg']]) }
], [
  ['Wie wurde Maria Anna Mozart genannt?', ['Nannerl', 'Constanze', 'Mimi']],
  ['Was war Nannerl?', ['eine hervorragende Pianistin', 'eine Malerin', 'eine Köchin']],
  ['Warum durfte Nannerl ab etwa 18 Jahren nicht mehr mitreisen?', ['Frauen sollten damals heiraten und den Haushalt führen.', 'Sie war krank.', 'Sie wollte nicht mehr Klavier spielen.']],
  ['Was spielten die Geschwister oft gemeinsam?', ['vierhändig am Klavier', 'Fußball', 'Trompete']],
  ['Was ist mit Nannerls Kompositionen passiert?', ['Sie sind alle verloren gegangen.', 'Sie werden heute oft im Radio gespielt.', 'Mozart hat sie als seine ausgegeben.']],
  ['Wohin zog Nannerl nach ihrer Heirat?', ['nach St. Gilgen am Wolfgangsee', 'nach London', 'nach Wien']],
  ['Wie sind Wolfgangs Briefe an seine Schwester?', ['voller Witze und Fantasiewörter', 'immer sehr ernst', 'nur auf Latein']],
  ['Warum sind wir Nannerl heute dankbar?', ['Sie hat viele Briefe und Noten ihres Bruders aufbewahrt.', 'Sie hat die Zauberflöte geschrieben.', 'Sie hat das Klavier erfunden.']]
], [['Nannerl', 'Mozarts Schwester'], ['St. Gilgen', 'Wohnort nach der Heirat'], ['vierhändig', 'zu zweit an einem Klavier']]);
EXF.lg36 = () => [
  [X.do('Nannerl hieß eigentlich Maria Anna. Welche Spitznamen gibt es in deiner Klasse oder Familie? Sammelt sie an der Tafel.')],
  [X.do('Vierhändig spielen wie die Mozart-Geschwister: Setzt euch zu zweit an ein Klavier oder einen Tisch. Einer spielt (oder klopft) gleichmäßig tiefe Töne, der andere darüber eine Melodie. Danach tauschen!'), X.key('Spiel den Anfang von „Ah, vous dirai-je, Maman“: c – c – g – g – a – a – g', [{ lab: 'c', ms: [60] }, { lab: 'c', ms: [60] }, { lab: 'g', ms: [67] }, { lab: 'g', ms: [67] }, { lab: 'a', ms: [69] }, { lab: 'a', ms: [69] }, { lab: 'g', ms: [67] }], 60, 72, { labels: true })],
  [X.pick('Warum durften Frauen im 18. Jahrhundert kaum Musikerin werden?', ['Man erwartete, dass sie heiraten und den Haushalt führen.', 'Sie hatten zu kleine Hände.', 'Es gab keine Instrumente für Frauen.'], 0), X.do('Diskutiert: Gibt es heute noch Berufe, bei denen man an „typisch Mädchen“ oder „typisch Junge“ denkt? Ist das gerecht?')],
  [X.do('Erfinde wie Nannerl eine kurze Melodie mit 8 Tönen. Sing sie, spiel sie auf einem Instrument oder schreib die Notennamen auf, damit sie nicht verloren geht!')],
  [X.do('Schreib einen Brief im Mozart-Stil an jemanden aus deiner Klasse: mit einem Fantasiewort, einem Satz rückwärts und einem lustigen Namen als Unterschrift. Lest euch die Briefe vor.')],
  [X.drill('Wer war wer? Ordne zu.', () => { const L = [['spielte vierhändig mit Wolfgang', 'Nannerl'], ['schrieb die Violinschule', 'Leopold'], ['erfand Gute-Nacht-Reime', 'Anna Maria'], ['schrieb Briefe voller Fantasiewörter', 'Wolfgang']], i = rnd(4); return { q: 'Wer ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][1] + ' ' + L[i][0] + '.' }; }, 4)]
];

ML('lg37', () => [
  { h: 'Warum reisten die Mozarts?', x: p('Leopold wollte, dass ganz Europa seine Wunderkinder kennenlernt. Er hoffte auf <b>Geld, Geschenke und Ruhm</b> – und vielleicht auf eine gute Stelle für Wolfgang an einem großen Hof.', 'Dafür reiste die Familie zu Königen, Fürsten und reichen Bürgern. Die Kinder gaben Konzerte, und die Zuhörer bezahlten Eintritt oder machten Geschenke: Uhren, Ringe, Schnupftabakdosen und manchmal Geld.', 'Insgesamt war Wolfgang in seinem Leben über <b>zehn Jahre lang unterwegs</b> – das ist fast ein Drittel seines Lebens!'), fig: routeMap('west') },
  { h: 'Unterwegs mit der Kutsche', x: p('Reisen war im 18. Jahrhundert anstrengend und gefährlich. Es gab keine Autos und keine Eisenbahn. Man fuhr in einer <b>Kutsche</b>, die von Pferden gezogen wurde.', 'Die Straßen waren voller Löcher, die Kutschen rumpelten und wackelten. Manchmal brach ein Rad, und die Familie musste stundenlang warten. An jeder Grenze wurde man kontrolliert und musste Zoll bezahlen.', 'Für 100 Kilometer brauchte man oft einen ganzen Tag. Im Winter war es eiskalt, im Sommer staubig und heiß. Die Kinder wurden auf den Reisen mehrmals schwer krank.'), fig: tiles([['🐎', 'Pferdekutsche'], ['🕳️', 'holprige Straßen'], ['🛂', 'Grenzen und Zoll'], ['🤒', 'Krankheiten']]), snd: [MGS.kutsche()] },
  { h: 'Bei der Kaiserin in Wien', x: p('1762 – Wolfgang war sechs – reiste die Familie nach <b>Wien</b>. Im Schloss <b>Schönbrunn</b> spielten die Kinder vor <b>Kaiserin Maria Theresia</b> und ihrer Familie.', 'Wolfgang hatte keine Angst vor der mächtigen Kaiserin. Nach dem Spielen sprang er ihr auf den Schoß, umarmte sie und gab ihr einen Kuss. Alle lachten.', 'Dabei rutschte er auf dem glatten Boden aus. Die kleine Prinzessin <b>Marie Antoinette</b> half ihm auf. Wolfgang sagte zu ihr: „Du bist brav, ich will dich heiraten!“ Die Kaiserin schenkte ihm danach einen prächtigen Anzug aus lila Stoff mit Goldborten.'), fig: row(PH('mg-kind', 'klein'), routeMap('wien')), snd: [MGS.hall()] },
  { h: 'Die große Reise: Paris und London', x: p('1763 begann die längste Reise: Sie dauerte <b>dreieinhalb Jahre</b>! Über München, Augsburg, Mannheim und Frankfurt ging es nach Brüssel und <b>Paris</b>. In Versailles spielten die Kinder vor dem französischen König.', 'In <b>London</b> blieb die Familie über ein Jahr. Wolfgang spielte vor König Georg III. und lernte <b>Johann Christian Bach</b> kennen, den jüngsten Sohn von Johann Sebastian Bach. Die beiden spielten zusammen: Wolfgang saß auf Bachs Schoß, und abwechselnd spielten sie Takt für Takt.', 'In London schrieb der Achtjährige seine <b>erste Sinfonie</b>. Auf dem Rückweg wurden beide Kinder in Holland lebensgefährlich krank. Erst im November 1766 kamen sie wieder in Salzburg an.'), fig: routeMap('west') + facts(['1763–1766: dreieinhalb Jahre unterwegs', 'Paris: König Ludwig XV.', 'London: Johann Christian Bach, erste Sinfonie']) },
  { h: 'Italien – das Land der Oper', x: p('Italien war damals das wichtigste Land der Musik, vor allem der <b>Oper</b>. Zwischen 1769 und 1773 reiste Leopold dreimal mit Wolfgang dorthin – Nannerl und die Mutter blieben zu Hause.', 'In <b>Rom</b> hörte der 14-Jährige in der Sixtinischen Kapelle das „Miserere“ von Gregorio Allegri. Dieses Chorstück durfte nicht abgeschrieben werden. Wolfgang hörte es einmal und schrieb es danach zu Hause <b>aus dem Gedächtnis</b> auf.', 'Der Papst ernannte ihn zum „Ritter vom Goldenen Sporn“. In <b>Mailand</b> wurde seine Oper „Mitridate“ aufgeführt – mit großem Erfolg. Das Publikum rief: „Evviva il maestrino!“ – „Es lebe der kleine Meister!“'), fig: routeMap('italien') },
  { h: 'Paris 1778: Abschied von der Mutter', x: p('Mit 21 Jahren suchte Wolfgang eine feste Stelle außerhalb von Salzburg. Diesmal reiste er mit seiner <b>Mutter</b> über München und Mannheim nach Paris.', 'Doch das Wunderkind war nun erwachsen, und niemand staunte mehr so wie früher. Eine gute Stelle fand er nicht. In Paris wurde die Mutter krank und starb am <b>3. Juli 1778</b>.', 'Wolfgang war tief traurig. Er schrieb dem Vater zuerst nur, die Mutter sei sehr krank, um ihn langsam auf die schlimme Nachricht vorzubereiten. Allein und enttäuscht kehrte er nach Salzburg zurück.'), fig: PH('mg-mutter', 'klein'), snd: [MGS.sym40('Traurige Musik in Moll: Mozart, Sinfonie Nr. 40')] },
  { h: 'Was die Reisen Mozart brachten', x: p('Die Reisen kosteten Kraft und Gesundheit. Aber sie waren auch Mozarts <b>beste Schule</b>. Überall hörte er neue Musik: italienische Opern, französische Tänze, deutsche Kirchenmusik und englische Konzerte.', 'All das mischte er in seiner eigenen Musik zusammen. Darum klingt Mozarts Musik so vielseitig und wurde überall in Europa verstanden.', 'Außerdem lernte Wolfgang Sprachen: Er sprach und schrieb Deutsch, Italienisch und Französisch und konnte etwas Englisch und Latein.') + box('Reisen: Wien (Kaiserin) · Paris und London (J. C. Bach, 1. Sinfonie) · Italien (Miserere, Oper) · Paris 1778 (Tod der Mutter)'), fig: tiles([['🇮🇹', 'Oper aus Italien'], ['🇫🇷', 'Tänze aus Frankreich'], ['🇬🇧', 'Konzerte in London'], ['🇩🇪', 'Kirchenmusik']]) }
], [
  ['Womit reisten die Mozarts?', ['mit einer Pferdekutsche', 'mit der Eisenbahn', 'mit dem Schiff über die Alpen']],
  ['Wem sprang der kleine Wolfgang auf den Schoß?', ['Kaiserin Maria Theresia', 'dem Papst', 'seiner Lehrerin']],
  ['Wie lange dauerte die große Reise nach Paris und London?', ['dreieinhalb Jahre', 'zwei Wochen', 'zehn Jahre']],
  ['Wen lernte Wolfgang in London kennen?', ['Johann Christian Bach', 'Ludwig van Beethoven', 'Joseph Haydn']],
  ['Was schrieb Wolfgang in Rom aus dem Gedächtnis auf?', ['das „Miserere“ von Allegri', 'die Zauberflöte', 'ein Kochrezept']],
  ['Was war Italien damals für die Musik?', ['das Land der Oper', 'ein Land ohne Musik', 'das Land der Gitarre']],
  ['Was geschah 1778 in Paris?', ['Mozarts Mutter starb.', 'Mozart heiratete.', 'Mozart wurde König.']],
  ['Was schrieb der achtjährige Mozart in London?', ['seine erste Sinfonie', 'eine Oper', 'ein Requiem']],
  ['Warum waren die Reisen trotz aller Mühen wichtig?', ['Mozart lernte überall neue Musik kennen.', 'Er wurde dadurch reich.', 'Er musste nie mehr üben.']]
], [['Wien', 'Kaiserin Maria Theresia'], ['London', 'Johann Christian Bach'], ['Rom', 'Miserere aus dem Gedächtnis']]);
EXF.lg37 = () => [
  [X.drill('Mozarts große Reise: Welche Stadt kam zuerst?', () => { const R = ['München', 'Frankfurt', 'Paris', 'London'], i = rnd(3); return { q: 'Was kam auf der großen Reise früher: ' + R[i] + ' oder ' + R[i + 1] + '?', o: [R[i], R[i + 1]], a: 0, mix: true, w: 'Reihenfolge: München – Frankfurt – Paris – London.' }; }, 3)],
  [X.do('Kutschfahrt-Musik: Klopft mit den Händen auf die Oberschenkel einen gleichmäßigen „Huf-Rhythmus“ (patsch-patsch, patsch-patsch). Einer ruft „Schlagloch!“ – dann hüpfen alle einmal kurz hoch, ohne den Rhythmus zu verlieren.'), X.tap('Klatsch das Hufgetrappel: lang – kurz-kurz, lang – kurz-kurz.', 100, [0, 1, 1.5, 2, 3, 3.5])],
  [X.do('Spielt die Szene bei der Kaiserin nach: Einer ist Maria Theresia, einer Wolfgang, einer Marie Antoinette. Wolfgang „spielt“ auf dem Tisch Klavier, dann rutscht er aus … Was sagt er?')],
  [X.do('Spielt wie Wolfgang und Johann Christian Bach: Zwei Kinder improvisieren abwechselnd je einen Takt auf einem Instrument oder mit Bodypercussion – immer im gleichen Tempo, ohne Pause!'), X.echo(SQ('Melodie', 'voice', '67:1 72:1 71:.5 69:.5 67:1 69:1 71:1 72:2', 100), 'Mozart konnte alles nach einmaligem Hören nachsingen. Kannst du das auch?')],
  [X.drill('Gedächtnis-Training wie beim „Miserere“: Hör die Melodie einmal. Geht der letzte Ton nach oben oder unten?', G.updown('voice'), 4)],
  [X.pick('Warum schrieb Wolfgang seinem Vater zuerst, die Mutter sei nur sehr krank?', ['Er wollte ihn langsam auf die traurige Nachricht vorbereiten.', 'Er wusste es selbst nicht.', 'Die Mutter hatte es so gewollt.'], 0)],
  [HA('Hör den Anfang von Mozarts Sinfonie Nr. 40.', MGS.sym40('Anhören'), [['Wie wirkt die Musik?', ['unruhig, ein bisschen traurig', 'fröhlich wie ein Kinderlied', 'feierlich wie eine Hymne'], 'Die Sinfonie steht in g-Moll und klingt drängend und unruhig.'], ['Welche Instrumente spielen die Melodie?', ['Streichinstrumente (Geigen)', 'Trompeten', 'ein Klavier allein'], 'Die Geigen spielen das Thema.'], ['Ist das Tempo langsam oder schnell?', ['eher schnell', 'sehr langsam'], 'Das Thema läuft schnell und drängend.']])]
];

ML('lg38', () => [
  { h: 'Streit mit dem Erzbischof', x: p('Zurück in Salzburg arbeitete Mozart als Hoforganist für den neuen Fürsterzbischof <b>Hieronymus Colloredo</b>. Colloredo war streng und behandelte Mozart wie einen Diener. Bei Tisch musste Mozart neben den Köchen sitzen.', 'Mozart fühlte sich eingesperrt. Er wollte komponieren, was er wollte, und dorthin reisen, wo er Erfolg hatte. 1781 kam es in Wien zum großen <b>Streit</b>.', 'Mozart kündigte. Ein Beamter des Erzbischofs warf ihn daraufhin mit einem <b>Fußtritt</b> aus dem Zimmer. Für Mozart war klar: Er würde nie wieder für Colloredo arbeiten.'), fig: PH('mg-colloredo', 'klein') },
  { h: 'Ein freier Künstler', x: p('Mozart blieb in <b>Wien</b>. Das war damals ein Wagnis: Er war einer der ersten Musiker, die ohne feste Stelle lebten. Man nennt das einen <b>freien Künstler</b>.', 'Er verdiente sein Geld auf viele Arten: Er gab Konzerte, bei denen er seine eigenen Klavierkonzerte spielte. Er unterrichtete reiche Schülerinnen und Schüler. Er verkaufte seine Noten an Verlage und schrieb Opern für das Theater.', 'In guten Jahren verdiente Mozart sehr viel Geld – mehr als die meisten Beamten. Doch er gab es auch schnell wieder aus: für eine schöne Wohnung, feine Kleidung, Kutschen und Feste.'), fig: tiles([['🎹', 'Konzerte'], ['👩‍🏫', 'Unterricht'], ['📜', 'Noten verkaufen'], ['🎭', 'Opern']]) },
  { h: 'Constanze und die Familie', x: p('In Wien wohnte Mozart zuerst bei der Familie <b>Weber</b>. Er verliebte sich in die Tochter <b>Constanze</b>, und 1782 heirateten die beiden im Wiener Stephansdom. Der Vater Leopold war damit gar nicht einverstanden.', 'Constanze und Wolfgang bekamen sechs Kinder, doch nur zwei Söhne wurden erwachsen. Die beiden zogen oft um – in Wien wohnte Mozart in über zehn verschiedenen Wohnungen.', 'Eine davon kann man heute noch besuchen: das <b>Mozarthaus</b> in der Domgasse, gleich hinter dem Stephansdom. Dort schrieb er die Oper „Die Hochzeit des Figaro“.'), fig: PH('mg-constanze', 'klein') },
  { h: 'Ein Vogel als Komponist', x: p('Mozart war ein lustiger, verspielter Mensch. Er liebte <b>Billard</b>, Kegeln, Tanzen und Verkleiden. Er hatte einen Hund und ein Pferd.', 'Besonders liebte er seinen <b>Star</b>, einen Singvogel. Mozart hatte ihm eine Melodie aus einem seiner Klavierkonzerte beigebracht. Der Vogel pfiff sie fast richtig – nur an einer Stelle immer falsch, was Mozart sehr komisch fand.', 'Als der Star nach drei Jahren starb, veranstaltete Mozart für ihn eine richtige Beerdigung im Garten und schrieb ein Gedicht.'), fig: tiles([['🎱', 'Billard'], ['💃', 'Tanzen'], ['🐕', 'Hund'], ['🐦', 'Star als Haustier']]) },
  { h: 'Freunde: Haydn und Mozart', x: p('In Wien lernte Mozart den älteren Komponisten <b>Joseph Haydn</b> kennen. Die beiden wurden enge Freunde und spielten zusammen Streichquartette. Mozart widmete Haydn sechs Quartette.', 'Haydn sagte zu Leopold Mozart: „Ihr Sohn ist der größte Komponist, den ich kenne.“ Für den Vater war das ein großes Lob.', 'Zusammen mit Beethoven, der später nach Wien kam, nennt man Haydn und Mozart die <b>Wiener Klassiker</b>. Mehr darüber lernst du in der 7. Klasse.'), fig: row(bust('Joseph Haydn', '1732–1809', { h: 'wig', hc: '#e8e4dc', c: '#2f6fb5' }), PH('mg-mozart', 'klein')) },
  { h: 'Opern für Wien und Prag', x: p('Mozarts größte Liebe war die <b>Oper</b>. In Wien schrieb er „Die Entführung aus dem Serail“, ein deutsches Singspiel, das ein riesiger Erfolg wurde.', 'Danach folgten mit dem Dichter Lorenzo Da Ponte drei italienische Opern: <b>„Die Hochzeit des Figaro“</b>, <b>„Don Giovanni“</b> und „Così fan tutte“. In <b>Prag</b> liebten die Menschen den „Figaro“ so sehr, dass man die Melodien überall auf den Straßen pfiff.', 'Sein letztes großes Werk für die Bühne wurde <b>„Die Zauberflöte“</b> (1791) – ein Märchen mit Prinzen, einer bösen Königin und dem lustigen Vogelfänger Papageno.'), fig: stageFig() + routeMap('wienprag') },
  { h: 'Das geheimnisvolle Requiem', x: p('Im Sommer 1791 bekam Mozart einen geheimnisvollen Auftrag: Ein Unbekannter bestellte ein <b>Requiem</b>, also eine Totenmesse. Später stellte sich heraus, dass ein Graf es als sein eigenes Werk ausgeben wollte.', 'Mozart war zu dieser Zeit schon krank. Er arbeitete trotzdem am Requiem, wurde aber immer schwächer. Am <b>5. Dezember 1791</b> starb er in Wien mit nur <b>35 Jahren</b>.', 'Sein Schüler Franz Xaver Süßmayr vollendete das Requiem. Es gibt viele Legenden, zum Beispiel, dass Mozart vergiftet wurde. Das stimmt nicht – er starb wahrscheinlich an einer schweren Krankheit.') + box('Wien ab 1781: freier Künstler · Constanze · Freund Haydn · Opern: Figaro, Don Giovanni, Zauberflöte · gestorben 5.12.1791'), fig: life([['1781', 'Streit mit Colloredo, freier Künstler in Wien'], ['1782', 'Heirat mit Constanze, „Entführung“'], ['1786', '„Die Hochzeit des Figaro“'], ['1787', '„Don Giovanni“ in Prag'], ['1791', '„Zauberflöte“, Requiem, Tod'], ['', '']].filter(x => x[0])) }
], [
  ['Wie hieß Mozarts strenger Dienstherr in Salzburg?', ['Fürsterzbischof Colloredo', 'Kaiser Napoleon', 'König Ludwig']],
  ['Was ist ein „freier Künstler“?', ['ein Musiker ohne feste Stelle, der selbst Geld verdienen muss', 'ein Musiker, der nichts bezahlen muss', 'ein Musiker im Gefängnis']],
  ['Wen heiratete Mozart 1782?', ['Constanze Weber', 'Marie Antoinette', 'seine Schülerin Nannerl']],
  ['Welches Haustier liebte Mozart besonders?', ['einen Star (Singvogel)', 'einen Papagei', 'eine Katze']],
  ['Welcher berühmte Komponist war Mozarts Freund?', ['Joseph Haydn', 'Richard Wagner', 'Johann Sebastian Bach']],
  ['In welcher Stadt liebte man den „Figaro“ besonders?', ['in Prag', 'in Paris', 'in Hamburg']],
  ['Was ist ein Requiem?', ['eine Totenmesse', 'ein lustiges Tanzlied', 'ein Instrument']],
  ['Wie alt wurde Mozart?', ['35 Jahre', '53 Jahre', '91 Jahre']],
  ['Stimmt es, dass Mozart vergiftet wurde?', ['Nein, das ist eine Legende.', 'Ja, das ist bewiesen.']],
  ['Wie heißt Mozarts letzte Oper?', ['Die Zauberflöte', 'Fidelio', 'Carmen']]
], [['Colloredo', 'strenger Erzbischof'], ['Constanze', 'Mozarts Ehefrau'], ['Haydn', 'Freund und Kollege']]);
EXF.lg38 = () => [
  [X.do('Diskutiert: Mozart musste bei Tisch neben den Köchen sitzen. Wie hättet ihr euch an seiner Stelle gefühlt? Hättet ihr gekündigt?')],
  [X.drill('Womit verdiente Mozart in Wien Geld?', () => { const T = [['Er gab Konzerte.', 1], ['Er unterrichtete Schüler.', 1], ['Er verkaufte Noten an Verlage.', 1], ['Er bekam ein festes Gehalt vom Erzbischof.', 0], ['Er verkaufte Eintrittskarten fürs Kino.', 0]], i = rnd(T.length); return { q: '„' + T[i][0] + '“ – stimmt das?', o: ['stimmt', 'stimmt nicht'], a: T[i][1] ? 0 : 1, w: T[i][1] ? 'Richtig, so verdiente Mozart Geld.' : 'Nein – das passt nicht zu Mozarts Leben in Wien.' }; }, 4)],
  [X.do('Sucht auf einem Stadtplan von Wien den Stephansdom und die Domgasse. Hier heirateten Wolfgang und Constanze, und hier steht das Mozarthaus.')],
  [X.echo(SQ('Melodie des Stars', 'voice', '79:.5 79:.5 76:.5 77:.5 79:1 84:1 83:.5 81:.5 79:2', 92), 'Pfeif oder sing die Melodie nach, die Mozarts Star gepfiffen hat (vereinfacht). Wer schafft sie ohne Fehler?')],
  [X.drill('Haydn oder Mozart?', () => { const L = [['War der Ältere der beiden', 'Haydn'], ['Wurde in Salzburg geboren', 'Mozart'], ['Sagte: „Ihr Sohn ist der größte Komponist, den ich kenne.“', 'Haydn'], ['Widmete dem Freund sechs Streichquartette', 'Mozart']], i = rnd(4); return { q: L[i][0] + ' – wer?', o: ['Haydn', 'Mozart'], a: L[i][1] === 'Haydn' ? 0 : 1, w: L[i][1] + '.' }; }, 4)],
  [X.do('Pfeift wie die Menschen in Prag eine Melodie, die ihr alle kennt, auf dem Schulweg oder in der Pause. Welche Melodien pfeift man heute auf der Straße?'), X.drill('Welche Oper ist von Mozart?', () => { const L = ['Die Zauberflöte', 'Die Hochzeit des Figaro', 'Don Giovanni'], N = ['Carmen', 'Der Freischütz', 'Aida'], i = rnd(3); return { q: 'Welche Oper hat Mozart geschrieben?', o: [L[i], N[i], N[(i + 1) % 3]], a: 0, mix: true, w: L[i] + ' ist von Mozart.' }; }, 3)],
  [X.do('Hört den Anfang des „Lacrimosa“ aus dem Requiem (YouTube-Knopf weiter oben in dieser Lektion oder bei der Lehrkraft). Schließt die Augen: Welche Farbe hat diese Musik für euch? Malt danach ein Bild dazu.')]
];

ML('lg39', () => [
  { h: 'Über 600 Werke – das Köchelverzeichnis', x: p('Mozart schrieb in seinem kurzen Leben über <b>600 Werke</b>: Opern, Sinfonien, Konzerte, Kirchenmusik, Klaviersonaten, Lieder und Tänze.', 'Damit man sie auseinanderhalten kann, hat sie der Wissenschaftler Ludwig von Köchel 1862 der Reihe nach geordnet und nummeriert. Seitdem trägt jedes Werk eine Nummer mit <b>„KV“</b> für <b>Köchelverzeichnis</b>.', 'Mozarts allererstes Stückchen hat die Nummer KV 1. Die „Kleine Nachtmusik“ ist KV 525, und das letzte Werk, das Requiem, hat die Nummer KV 626.'), fig: works([['Eine kleine Nachtmusik', 'KV 525', 'Serenade'], ['Rondo alla turca', 'KV 331', 'Klaviersonate'], ['Ah, vous dirai-je, Maman', 'KV 265', 'Variationen'], ['Die Zauberflöte', 'KV 620', 'Oper'], ['Sinfonie Nr. 40', 'KV 550', 'Sinfonie'], ['Requiem', 'KV 626', 'Totenmesse']]) },
  { h: 'Eine kleine Nachtmusik', x: p('Das bekannteste Stück von Mozart ist <b>„Eine kleine Nachtmusik“</b> von 1787. Es ist eine <b>Serenade</b>, also eine Abendmusik, die man früher bei Festen im Freien spielte.', 'Mozart schrieb sie für <b>Streichinstrumente</b>: Geigen, Bratsche, Cello und Kontrabass. Sie hat <b>vier Sätze</b>: ein schwungvolles Allegro, eine ruhige Romanze, ein Menuett und ein flottes Rondo.', 'Der Anfang ist wie ein lauter Weckruf: Die Melodie springt in großen Schritten nach oben. Danach fließt die Musik heiter und leicht weiter. Hör genau hin!'), fig: PH('mg-nachtmusik') + parts([['1. Allegro', 'schnell, kräftig'], ['2. Romanze', 'langsam, gesanglich'], ['3. Menuett', 'Tanz im 3/4-Takt'], ['4. Rondo', 'schnell, fröhlich']]), snd: [MGS.nacht()], yt: [ytx('Eine kleine Nachtmusik, alle vier Sätze (Gewandhaus-Quartett, DW)', 'Mozart Eine kleine Nachtmusik', 'czBSj6_6rkE')] },
  { h: 'Morgen kommt der Weihnachtsmann – von Mozart?', x: p('Dieses Lied kennst du: „Morgen kommt der Weihnachtsmann“ – auf Englisch „Twinkle, twinkle, little star“. Die Melodie stammt aus Frankreich und hieß dort <b>„Ah, vous dirai-je, Maman“</b> („Ach, soll ich dir sagen, Mama“).', 'Mozart hat sie nicht erfunden, aber er schrieb darüber zwölf <b>Variationen</b> für Klavier. Eine Variation ist eine <b>Veränderung</b>: Die Melodie bleibt erkennbar, aber sie wird verziert, schneller, langsamer oder in Moll gespielt.', 'Hör dir das Thema und drei Variationen an. Erkennst du die Melodie jedes Mal wieder?'), fig: row(icon('piano', 'Klavier'), `<figure class="th-ic"><svg viewBox="0 0 64 60" width="64" height="60" aria-hidden="true"><path d="M32 6l7 16 17 2-13 11 4 17-15-9-15 9 4-17L8 24l17-2z" fill="#f2c94c"/></svg><figcaption>Twinkle, twinkle …</figcaption></figure>`), snd: [MGS.twinkle(), MGS.twVar1(), MGS.twVarM(), MGS.twVarB()], yt: [ytx('Mozart: 12 Variationen KV 265', 'Mozart 12 Variationen Ah vous dirai-je Maman KV 265')] },
  { h: 'Rondo alla turca', x: p('Zu Mozarts Zeit war in Wien alles „Türkische“ große Mode. Man liebte die Musik der türkischen Militärkapellen, der <b>Janitscharenmusik</b>, mit Trommeln, Becken, Triangel und Schellen.', 'Mozart ahmte diesen Klang auf dem Klavier nach: Im <b>„Rondo alla turca“</b> („Rondo nach türkischer Art“) donnern die Akkorde in der linken Hand wie Trommeln und Becken.', 'Ein <b>Rondo</b> ist eine Form, bei der ein Teil immer wiederkehrt – wie ein Refrain: A – B – A – C – A. Das Stück ist der letzte Satz einer Klaviersonate.'), fig: parts([['A', 'Refrain'], ['B', 'neuer Teil'], ['A', 'Refrain'], ['C', 'neuer Teil'], ['A', 'Refrain']], ['#8a5a2b', '#2f6fb5', '#8a5a2b', '#178a4a', '#8a5a2b']), snd: [MGS.turca()], yt: [ytx('Rondo alla turca (Lang Lang, medici.tv)', 'Mozart Rondo alla turca piano', '0HhBr0t4VJ0')] },
  { h: 'Die Zauberflöte: Papageno', x: p('Die <b>„Zauberflöte“</b> ist ein Märchen. Prinz Tamino soll die schöne Pamina retten, die Tochter der Königin der Nacht. Dabei begleitet ihn der lustige Vogelfänger <b>Papageno</b>.', 'Papageno trägt ein Kostüm aus Federn und spielt auf einer kleinen <b>Panflöte</b>. Er hat immer Hunger, plaudert zu viel und wünscht sich nichts mehr als eine Frau – am Ende findet er seine <b>Papagena</b>.', 'Die Zauberflöte ist ein <b>Singspiel</b>: Es wird gesungen, aber zwischendurch auch gesprochen. Sie wurde 1791 in einem Vorstadttheater in Wien uraufgeführt und ist bis heute eine der meistgespielten Opern der Welt.'), fig: stageFig(), snd: [MGS.papa('Papagenos Panflöte: fünf Töne')], yt: [ytx('Papageno: „Der Vogelfänger bin ich ja“ (Royal Opera House)', 'Zauberflöte Der Vogelfänger bin ich ja Papageno', 'U6S9cQNbENI'), ytx('Papageno und Papagena: „Pa-pa-pa“ (Warner Classics)', 'Zauberflöte Pa-pa-pa Papageno Papagena Duett', 'lP9V7_fevgQ')] },
  { h: 'Die Königin der Nacht', x: p('Die gefährlichste Figur der Zauberflöte ist die <b>Königin der Nacht</b>. In ihrer berühmten Arie „Der Hölle Rache kocht in meinem Herzen“ tobt sie vor Wut.', 'Mozart hat ihr dafür unglaublich <b>hohe und schnelle Töne</b> geschrieben, bis zum hohen f³. Solche schnellen, verzierten Tonfolgen nennt man <b>Koloratur</b>. Nur wenige Sängerinnen auf der Welt können diese Arie singen.', 'Mozart schrieb die Rolle für seine Schwägerin Josepha, die eine besonders hohe Stimme hatte. Auf alten Bühnenbildern erscheint die Königin in einer Halle voller Sterne.'), fig: PH('mg-koenigin'), snd: [MGS.koenigin()], yt: [ytx('Königin der Nacht: „Der Hölle Rache“ (Diana Damrau, Royal Opera House)', 'Königin der Nacht Arie Der Hölle Rache', 'YuBeBjqKSGQ')] },
  { h: 'Sinfonie Nr. 40 und das Klarinettenkonzert', x: p('Mozart schrieb über 40 <b>Sinfonien</b>. Die <b>Sinfonie Nr. 40</b> in g-Moll ist eine der berühmtesten. Sie beginnt nicht mit einem lauten Akkord, sondern ganz leise und unruhig mit den Bratschen; dann setzen die Geigen mit einer seufzenden Melodie ein.', 'In seinem letzten Lebensjahr schrieb Mozart ein <b>Klarinettenkonzert</b> für seinen Freund Anton Stadler. Die Klarinette war damals ein neues Instrument, und Mozart liebte ihren weichen, warmen Klang.', 'Der langsame Satz dieses Konzerts gehört zu den schönsten Melodien, die Mozart geschrieben hat. Viele Menschen kennen ihn aus Filmen.'), fig: row(icon('violin', 'Streicher'), icon('clarinet', 'Klarinette')), snd: [MGS.sym40()], yt: [ytx('Sinfonie Nr. 40, 1. Satz', 'Mozart Symphony 40 1st movement'), ytx('Klarinettenkonzert, Adagio', 'Mozart Klarinettenkonzert KV 622 Adagio')] },
  { h: 'Mozart heute', x: p('Mozart ist heute vielleicht der berühmteste Komponist der Welt. In Salzburg tragen Schokoladenkugeln, Straßen, ein Flughafen und eine Universität seinen Namen.', 'Jedes Jahr finden die <b>Salzburger Festspiele</b> und die Mozartwoche statt, zu denen Gäste aus der ganzen Welt kommen. Seine Musik hört man in Konzerten, in Filmen, in der Werbung und sogar als Handy-Klingelton.', 'Was macht Mozarts Musik so besonders? Sie klingt leicht und natürlich, als wäre sie ganz einfach – und ist doch bis ins Kleinste vollkommen gebaut.') + box('Mozarts Werke: Kleine Nachtmusik (Serenade) · Variationen „Ah, vous dirai-je, Maman“ · Rondo alla turca · Zauberflöte (Papageno, Königin der Nacht) · Sinfonie Nr. 40 · Requiem'), fig: PH('mg-mozart', 'klein') + tiles([['🍫', 'Mozartkugeln'], ['✈️', 'Flughafen Salzburg'], ['🎭', 'Festspiele'], ['🎬', 'Filme und Werbung']]) }
], [
  ['Was bedeutet „KV“ bei Mozarts Werken?', ['Köchelverzeichnis', 'Klavier-Version', 'Kaiserliche Verordnung']],
  ['Was ist eine Serenade?', ['eine Abendmusik', 'eine Totenmesse', 'ein Kinderlied']],
  ['Für welche Instrumente ist „Eine kleine Nachtmusik“?', ['für Streichinstrumente', 'für Blasorchester', 'für Orgel']],
  ['Was ist eine Variation?', ['eine Veränderung einer Melodie', 'ein neues Instrument', 'eine Pause']],
  ['Welches Lied hat dieselbe Melodie wie „Ah, vous dirai-je, Maman“?', ['Morgen kommt der Weihnachtsmann', 'Alle meine Entchen', 'Stille Nacht']],
  ['Welche Musik ahmt das „Rondo alla turca“ nach?', ['türkische Militärmusik (Janitscharen)', 'Vogelgezwitscher', 'Kirchenglocken']],
  ['Was ist ein Rondo?', ['eine Form mit wiederkehrendem Refrain (A–B–A–C–A)', 'ein runder Tisch', 'ein langsamer Tanz']],
  ['Welcher Beruf hat Papageno?', ['Vogelfänger', 'Bäcker', 'Prinz']],
  ['Was ist eine Koloratur?', ['schnelle, verzierte Töne beim Singen', 'eine bunte Farbe', 'ein Bühnenbild']],
  { q: 'Hör zu: Welches Werk ist das?', snd: MGS.nacht('Anhören'), o: ['Eine kleine Nachtmusik', 'Rondo alla turca', 'Sinfonie Nr. 40'], a: 0, mix: true, w: 'Der Anfang der „Kleinen Nachtmusik“ springt kräftig nach oben.' },
  { q: 'Hör zu: Welches Werk ist das?', snd: MGS.turca('Anhören'), o: ['Rondo alla turca', 'Eine kleine Nachtmusik', 'Königin der Nacht'], a: 0, mix: true, w: 'Das ist das „Rondo alla turca“ für Klavier.' }
], [['Eine kleine Nachtmusik', 'Serenade für Streicher'], ['Zauberflöte', 'Singspiel mit Papageno'], ['Rondo alla turca', 'türkische Art']]);
EXF.lg39 = () => [
  [X.drill('Welche KV-Nummer gehört dazu?', () => { const L = [['Eine kleine Nachtmusik', 'KV 525'], ['Requiem', 'KV 626'], ['Mozarts allererstes Stück', 'KV 1']], i = rnd(3); return { q: L[i][0] + ' – welche Nummer?', o: L.map(x => x[1]), a: i, w: L[i][0] + ' = ' + L[i][1] + '.' }; }, 3)],
  [HA('Hör den Anfang der „Kleinen Nachtmusik“.', MGS.nacht('Anhören'), [['Wie beginnt die Melodie?', ['mit großen Sprüngen nach oben', 'mit ganz langen, leisen Tönen', 'mit einem Trommelwirbel'], 'Die Melodie springt wie ein Weckruf nach oben.'], ['Welche Instrumente hörst du?', ['Streichinstrumente', 'Blechbläser', 'Schlagzeug'], 'Geigen und tiefe Streicher.'], ['Wie wirkt die Musik?', ['heiter und schwungvoll', 'traurig und schwer', 'unheimlich'], 'Eine fröhliche Abendmusik.']]), X.echo(SQ('Kleine Nachtmusik', 'voice', '67:1.5 62:.5 67:1.5 62:.5 67:.5 62:.5 67:.5 71:.5 74:2', 132), 'Sing den Anfang der „Kleinen Nachtmusik“ nach.')],
  [HA('Thema und Variationen: Hör jede Variation an.', MGS.twVarM('Variation anhören'), [['Was ist hier anders als beim Thema?', ['Sie steht in Moll und klingt traurig.', 'Sie ist viel lauter.', 'Sie hat eine ganz andere Melodie.'], 'In Moll klingt dieselbe Melodie plötzlich traurig.'], ['Erkennst du die Melodie noch?', ['ja, die Melodie bleibt erkennbar', 'nein, gar nicht'], 'Bei einer Variation bleibt die Melodie erkennbar.']]), X.key('Spiel das Thema „Ah, vous dirai-je, Maman“: c c g g a a g – f f e e d d c', [{ lab: 'c', ms: [60] }, { lab: 'c', ms: [60] }, { lab: 'g', ms: [67] }, { lab: 'g', ms: [67] }, { lab: 'a', ms: [69] }, { lab: 'a', ms: [69] }, { lab: 'g', ms: [67] }, { lab: 'f', ms: [65] }, { lab: 'f', ms: [65] }, { lab: 'e', ms: [64] }, { lab: 'e', ms: [64] }, { lab: 'd', ms: [62] }, { lab: 'd', ms: [62] }, { lab: 'c', ms: [60] }], 60, 72, { labels: true }), X.do('Erfindet eigene Variationen zu „Morgen kommt der Weihnachtsmann“: singt es ganz langsam, ganz schnell, ganz leise, mit Klatschen auf jedem Ton oder als Roboter. Die anderen raten, was ihr verändert habt.')],
  [X.do('Spielt die Janitscharenmusik nach! Teilt euch in Gruppen: Trommeln (auf den Tisch), Becken (zwei Bücher), Triangel (Schlüsselbund). Spielt zum „Rondo alla turca“ auf jeden Schlag mit – bei Teil A alle, bei Teil B nur die Triangeln.'), X.drill('Welcher Teil des Rondos kommt immer wieder?', () => ({ q: 'Rondo: A – B – A – C – A. Welcher Teil ist der „Refrain“?', o: ['A', 'B', 'C'], a: 0, w: 'Der A-Teil kehrt immer wieder.' }), 1)],
  [X.echo(SQ('Papagenos Flöte', 'recorder', MGM.papa, 100), 'Sing Papagenos fünf Töne nach – oder spiele sie auf einer Flöte.'), X.do('Papageno und Papagena stottern vor Freude: „Pa – pa – pa – pa – Papageno!“ Sprecht das zu zweit abwechselnd, immer schneller, und klatscht dazu.')],
  [X.drill('Sängerin oder Sänger: Hoch oder tief?', G.hilo('voice', 60, 12), 4), X.do('Hört die Arie der Königin der Nacht (Video oben). Hebt bei jedem ganz hohen Ton die Hand. Wie oft habt ihr die Hand gehoben?')],
  [X.drill('Welches Instrument spielt?', G.which('Welches Instrument hörst du?', [['Klarinette', S.seq('Anhören', 'clarinet', [[62, 1], [66, 1], [69, 1], [74, 2]], 80)], ['Geige', S.seq('Anhören', 'violin', [[62, 1], [66, 1], [69, 1], [74, 2]], 80)], ['Flöte', S.seq('Anhören', 'flute', [[62, 1], [66, 1], [69, 1], [74, 2]], 80)]]), 4)],
  [X.drill('Mozart-Hörquiz: Welches Werk ist das?', G.which('Welches Werk hörst du?', [['Eine kleine Nachtmusik', MGS.nacht('Anhören')], ['Rondo alla turca', MGS.turca('Anhören')], ['Ah, vous dirai-je, Maman', MGS.twinkle('Anhören')], ['Sinfonie Nr. 40', MGS.sym40('Anhören')]]), 4), X.do('Macht eine Umfrage in der Familie: Welches Mozart-Stück kennen eure Eltern oder Großeltern? Bringt die Ergebnisse mit.')]
];
REVIEW.wg10 = { sum: () => [['Familie', 'Geboren 27.1.1756 in Salzburg (Getreidegasse). Vater Leopold: Geiger aus Augsburg, Violinschule, strenger Lehrer. Mutter Anna Maria aus St. Gilgen, fröhlich, starb 1778 in Paris.'], ['Nannerl', 'Große Schwester, hervorragende Pianistin, spielte vierhändig mit Wolfgang. Durfte als Frau keine Karriere machen, ihre Kompositionen sind verloren. Bewahrte Mozarts Briefe.'], ['Reisen', 'Wien: Kaiserin Maria Theresia. 1763–66 Paris und London (J. C. Bach, 1. Sinfonie). Italien: Miserere aus dem Gedächtnis, Oper in Mailand. Kutschen, Krankheiten.'], ['Wien', 'Streit mit Colloredo 1781 → freier Künstler. Constanze, Freund Haydn. Opern: Figaro, Don Giovanni, Zauberflöte. Gestorben 5.12.1791 mit 35, Requiem unvollendet.'], ['Werke', 'Über 600 Werke (KV). Kleine Nachtmusik (Serenade, 4 Sätze), Variationen „Ah, vous dirai-je, Maman“, Rondo alla turca, Sinfonie Nr. 40, Klarinettenkonzert, Requiem.']] };

/* ---------- 7. Klasse: Ludwig van Beethoven – Rebell und Titan (Martin 9.12. abends, Etappe 2) ---------- */
Object.assign(MGM, {
  pastoK: '74:1.5 70:1.5 74:1.5 70:1.5',
  pastoW: '74:.75 74:.25 74:1 r:1 74:.75 74:.25 74:1',
  pathe: '72:1 75:.5 74:.5 72:.5 71:.5 72:1 79:1 77:.5 75:.5 74:.5 72:.5 71:2',
  eroica: '63:1 r:1 63:1 r:1 63:1 67:1 63:1 70:1 63:1 58:2 r:1'
});
Object.assign(MGS, {
  pastoV: l => ({ l: l || 'Pastorale: Nachtigall, Wachtel und Kuckuck', f: t => { for (let i = 0; i < 10; i++) I('flute', i % 2 ? 91 : 89, t + i * 0.09, 0.1, 0.5); SQ('', 'sax', MGM.pastoW, 90).f(t + 1.2); SQ('', 'clarinet', MGM.pastoK, 90).f(t + 4.4); return 8.6; } }),
  gewitter: l => ({ l: l || 'Pastorale: das Gewitter (nachgebaut)', f: t => { for (let i = 0; i < 40; i++) I('cello', [36, 37][i % 2], t + i * 0.07, 0.08, 0.5 + i / 80); P('becken', t + 1.2, 1); P('bd', t + 1.2, 1.2); for (let i = 0; i < 16; i++) I('violin', 84 - i * 2, t + 1.4 + i * 0.06, 0.08, 0.6); P('becken', t + 2.8, 1.2); P('bd', t + 2.8, 1.4); for (let i = 0; i < 30; i++) I('cello', [31, 32][i % 2], t + 3 + i * 0.07, 0.08, 0.9 - i / 50); return 5.6; } }),
  eroica: l => ENS(l || 'Eroica: zwei Schläge, dann das Heldenthema (vereinfacht)', [['violin', '63+67+70:.5 r:.5 63+67+70:.5 r:.5 r:1 r:1 r:1 r:1 r:1 r:2', 1], ['cello', MGM.eroica], ['horn', MGM.eroica, 0.4]], 160),
  pathe: l => ENS(l || 'Pathétique: der gesangliche langsame Satz (vereinfacht)', [['piano', MGM.pathe], ['piano', '44+56:2 43+55:2 44+56:2 43+55:2', 0.5]], 60),
  improv: l => ({ l: l || 'Beethoven improvisiert: wilde Läufe und harte Akkorde', f: t => { let x = 0; [48, 52, 55, 60, 64, 67, 72, 76, 79, 84].forEach((m, i) => { MT.piano(m, t + i * 0.06, 0.2, 0.25); }); [[36, 48, 55, 60, 63], [41, 53, 60, 65, 68]].forEach((ch, j) => ch.forEach(m => MT.piano(m, t + 0.8 + j * 0.6, 0.5, 0.35))); [84, 81, 77, 72, 69, 65, 60, 57, 53, 48].forEach((m, i) => MT.piano(m, t + 2.2 + i * 0.06, 0.2, 0.22)); MT.piano(36, t + 3, 1.6, 0.4); MT.piano(48, t + 3, 1.6, 0.35); return 4.8; } }),
  dumpf: l => ({ l: l || 'So ungefähr hörte Beethoven am Ende: dumpf und leise', f: t => { const c = ctx(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 350; f.connect(out()); const ms = mel(MGM.ode); let x = 0; ms.forEach(([m, len]) => { if (m != null) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); g.gain.setValueAtTime(0.0001, t + x * 0.5); g.gain.linearRampToValueAtTime(0.12, t + x * 0.5 + 0.03); g.gain.linearRampToValueAtTime(0.0001, t + (x + len) * 0.5); o.connect(g); g.connect(f); o.start(t + x * 0.5); o.stop(t + (x + len) * 0.5 + 0.05); } x += len; }); return x * 0.5 + 0.4; } })
});
Object.assign(MG_T, {
  lg40: 'Beethovens Kindheit in Bonn', lg41: 'Beethoven in Wien: Ruhm und Taubheit', lg42: '„Für Elise“ und die Klaviermusik', lg43: 'Beethovens neun Sinfonien'
});
ML('lg40', () => [
  { h: 'Bonn im 18. Jahrhundert', x: p('<b>Bonn</b> war im 18. Jahrhundert eine kleine Residenzstadt am Rhein. Hier wohnte der <b>Kurfürst von Köln</b>, ein mächtiger Fürst und Erzbischof. Er unterhielt eine Hofkapelle mit Sängern und Musikern.', 'In dieser Hofkapelle arbeitete die Familie Beethoven schon seit zwei Generationen. Der Großvater, ebenfalls Ludwig genannt, stammte aus dem heutigen Belgien. Er war <b>Hofkapellmeister</b>, also der Chef aller Musiker, und in Bonn sehr angesehen.', 'Im Dezember <b>1770</b> wurde in einem Hinterhaus in der <b>Bonngasse</b> sein Enkel geboren und am 17. Dezember getauft: Ludwig van Beethoven. Das Haus ist heute ein Museum, das Besucher aus aller Welt anzieht.'), fig: PH('mg-beethovenhaus') + tl(3) },
  { h: 'Eine schwierige Familie', x: p('Ludwigs Vater <b>Johann</b> war Tenor in der Hofkapelle. Er war kein schlechter Musiker, aber er trank viel Alkohol und verlor deshalb immer mehr Geld und Ansehen.', 'Die Mutter <b>Maria Magdalena</b> war eine sanfte, ernste Frau. Ludwig liebte sie sehr und nannte sie später seine „beste Freundin“. Von ihren sieben Kindern überlebten nur drei Jungen: Ludwig und seine jüngeren Brüder Kaspar Karl und Nikolaus Johann.', 'Den Großvater bewunderte Ludwig sein ganzes Leben lang, obwohl er ihn nur als kleines Kind erlebt hatte. Ein Bild des Großvaters nahm er später überallhin mit.'), fig: facts(['Großvater Ludwig: Hofkapellmeister', 'Vater Johann: Tenor, trank viel', 'Mutter Maria Magdalena: sanft, geliebt', 'Brüder: Kaspar Karl, Nikolaus Johann']) },
  { h: 'Ein zweiter Mozart?', x: p('Der Vater hatte von Mozart gehört, der als Wunderkind mit seinem Vater viel Geld verdient hatte. So etwas wollte er auch. Darum zwang er Ludwig schon als kleinen Jungen jeden Tag stundenlang ans Klavier.', 'Manchmal kam der Vater spät in der Nacht mit einem Freund nach Hause und holte Ludwig aus dem Bett, damit er üben oder vorspielen musste. Nachbarn erzählten, dass der Junge dabei oft weinte.', 'Mit sieben Jahren gab Ludwig in Köln sein erstes Konzert. Auf dem Plakat stand, er sei erst sechs – der Vater machte ihn jünger, damit er mehr wie ein Wunderkind wirkte. Doch der große Ruhm wie bei Mozart blieb aus.'), fig: stopFig() },
  { h: 'Ein guter Lehrer: Christian Gottlob Neefe', x: p('Zum Glück bekam Ludwig mit etwa zehn Jahren einen wirklich guten Lehrer: den Hoforganisten <b>Christian Gottlob Neefe</b>. Er erkannte das große Talent und förderte es mit Geduld.', 'Neefe ließ Ludwig die schwierigen Stücke von Johann Sebastian Bach spielen, vor allem das „Wohltemperierte Klavier“. Mit elf Jahren vertrat Ludwig seinen Lehrer schon an der Orgel, mit zwölf erschien sein erstes gedrucktes Werk.', 'Neefe schrieb in einer Zeitschrift, dieser Junge werde gewiss ein zweiter Mozart, wenn er so weitermache. Bald bekam Ludwig eine feste Stelle als Organist und Bratscher in der Hofkapelle.'), fig: row(icon('organ', 'Orgel'), icon('violin', 'Bratsche')) },
  { h: 'Mit 17 schon Familienoberhaupt', x: p('1787 durfte Ludwig nach <b>Wien</b> reisen, um dort Unterricht zu nehmen. Doch schon nach wenigen Wochen kam ein Brief: Seine Mutter war schwer krank. Er eilte zurück, und kurz darauf starb sie.', 'Der Vater trank danach noch mehr und konnte nicht mehr für die Familie sorgen. Mit nur 18 Jahren übernahm Ludwig die Verantwortung für seine jüngeren Brüder. Er erreichte beim Kurfürsten, dass die Hälfte des Gehalts des Vaters direkt an ihn ausgezahlt wurde.', 'Diese schweren Jahre haben Beethoven geprägt. Er wurde ernst, stolz und ließ sich von niemandem etwas vorschreiben.'), fig: life([['1770', 'geboren in Bonn'], ['1778', 'erstes Konzert in Köln'], ['um 1780', 'Unterricht bei Neefe'], ['1787', 'Reise nach Wien, Tod der Mutter'], ['1789', 'sorgt für seine Brüder'], ['1792', 'Umzug nach Wien']]) },
  { h: 'Abschied von Bonn', x: p('In Bonn fand Ludwig auch Freunde, die ihm halfen. Bei der Familie <b>von Breuning</b> ging er ein und aus und lernte Literatur und gute Umgangsformen kennen. Der junge <b>Graf Waldstein</b> wurde sein Förderer.', '1792 schickte ihn der Kurfürst nach Wien, um bei <b>Joseph Haydn</b> zu lernen. Graf Waldstein schrieb ihm zum Abschied ins Stammbuch: „Durch ununterbrochenen Fleiß erhalten Sie <b>Mozarts Geist aus Haydns Händen</b>.“', 'Mozart war ein Jahr zuvor gestorben. Nun sollte Beethoven sein Erbe antreten. Er verließ Bonn – und kehrte nie wieder zurück.') + box('Beethoven: geboren 1770 in Bonn · Vater trinkt, zwingt ihn zum Üben · Lehrer Neefe · 1792 nach Wien zu Haydn'), fig: row(bust('Graf Waldstein', 'Förderer', { h: 'wig', hc: '#e8e2d5', c: '#2f3b52' }), bust('Joseph Haydn', 'Lehrer in Wien', { h: 'wig', hc: '#e8e4dc', c: '#2f6fb5' })) }
], [
  ['Wo wurde Beethoven geboren?', ['in Bonn', 'in Wien', 'in Salzburg']],
  ['Wann wurde Beethoven geboren?', ['1770', '1756', '1797']],
  ['Was war Beethovens Großvater?', ['Hofkapellmeister', 'Bäcker', 'König']],
  ['Was wollte der Vater aus Ludwig machen?', ['ein Wunderkind wie Mozart', 'einen Soldaten', 'einen Pfarrer']],
  ['Warum stand auf dem Konzertplakat ein falsches Alter?', ['Der Vater machte ihn jünger, damit er mehr wie ein Wunderkind wirkte.', 'Es war ein Druckfehler.', 'Ludwig wollte älter wirken.']],
  ['Wie hieß Beethovens wichtigster Lehrer in Bonn?', ['Christian Gottlob Neefe', 'Leopold Mozart', 'Antonio Salieri']],
  ['Was musste Ludwig nach dem Tod der Mutter tun?', ['für seine jüngeren Brüder sorgen', 'nach Amerika auswandern', 'in ein Kloster gehen']],
  ['Was schrieb Graf Waldstein Beethoven zum Abschied?', ['„Mozarts Geist aus Haydns Händen“', '„Viel Glück in Paris“', '„Werde Organist in Bonn“']],
  ['Zu wem sollte Beethoven 1792 nach Wien gehen?', ['zu Joseph Haydn', 'zu Johann Sebastian Bach', 'zu Mozart']]
], [['Neefe', 'Lehrer in Bonn'], ['Waldstein', 'Förderer und Freund'], ['Haydn', 'Lehrer in Wien']]);
EXF.lg40 = () => [
  [X.do('Sucht auf einer Karte Bonn am Rhein und Wien an der Donau. Wie viele Kilometer liegen dazwischen? Wie lange hätte Beethoven mit der Kutsche gebraucht, wenn sie rund 100 km am Tag schafft?')],
  [X.drill('Wer ist wer in Beethovens Familie?', () => { const L = [['war Hofkapellmeister in Bonn', 'der Großvater'], ['war Tenor und trank viel', 'der Vater'], ['war sanft und Ludwigs „beste Freundin“', 'die Mutter']], i = rnd(3); return { q: 'Wer ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][1] + '.' }; }, 3)],
  [X.do('Diskutiert: Ist es in Ordnung, wenn Eltern ihr Kind zum Üben zwingen? Wo ist die Grenze zwischen Fördern und Überfordern? Sammelt Argumente für beide Seiten.'), X.drill('Hör genau: Spielt hier ein Kind (langsam, vorsichtig) oder ein Profi (schnell, sicher)?', () => { const pro = Math.random() < 0.5; return { q: 'Kind oder Profi?', snd: SQ('Anhören', 'piano', pro ? '72:.25 74:.25 76:.25 77:.25 79:.25 81:.25 83:.25 84:1' : '72:1 74:1 76:1.5 77:.5 79:2', pro ? 120 : 70), o: ['Profi: schnell und sicher', 'Kind: langsam und vorsichtig'], a: pro ? 0 : 1, w: pro ? 'Schnelle, gleichmäßige Läufe – ein Profi.' : 'Langsam, Ton für Ton – ein Anfänger.' }; }, 3)],
  [X.drill('Welches Instrument spielte Beethoven in der Hofkapelle?', G.which('Welches Instrument hörst du?', [['Orgel', S.seq('Anhören', 'organ', [[60, 1], [64, 1], [67, 2]], 80)], ['Bratsche', S.seq('Anhören', 'violin', [[48, 1], [52, 1], [55, 2]], 80)], ['Klavier', S.seq('Anhören', 'piano', [[60, 1], [64, 1], [67, 2]], 80)]]), 4)],
  [X.do('Stell dir vor, du müsstest mit 18 für zwei jüngere Geschwister sorgen. Schreib drei Dinge auf, die dann schwierig wären. Was hat Beethoven wohl dabei gelernt?')],
  [X.do('Schreibt euch gegenseitig einen Abschiedsspruch ins Heft wie Graf Waldstein: kurz, ermutigend, mit einem Vorbild darin („Werde wie …“).')]
];

ML('lg41', () => [
  { h: 'Ankunft in Wien', x: p('Im November <b>1792</b> kam der 21-jährige Beethoven in <b>Wien</b> an. Wien war die Hauptstadt der Musik: Hier lebten Komponisten, Musiker und reiche Adelige, die Konzerte liebten.', 'Beethoven nahm Unterricht bei <b>Joseph Haydn</b>. Doch die beiden verstanden sich nicht besonders gut. Beethoven fand, Haydn korrigiere seine Übungen nicht genau genug, und nahm heimlich zusätzlich Stunden bei anderen Lehrern, zum Beispiel bei Antonio Salieri.', 'Trotzdem behielt Beethoven großen Respekt vor Haydn. Seine ersten Klaviersonaten widmete er ihm.'), fig: PH('mg-beethoven-jung', 'klein') },
  { h: 'Der Löwe am Klavier', x: p('In Wien wurde Beethoven zuerst als <b>Pianist</b> berühmt. Besonders gut konnte er <b>improvisieren</b>, also auf der Stelle neue Musik erfinden. Er spielte so wild und kraftvoll, dass manchmal Saiten rissen.', 'Damals gab es richtige Klavier-Wettkämpfe. Einmal forderte ihn der Pianist Daniel Steibelt heraus. Beethoven nahm dessen Noten, stellte sie verkehrt herum auf das Pult und improvisierte darüber so großartig, dass Steibelt beleidigt den Saal verließ.', 'Die Adeligen in Wien rissen sich um ihn. Fürst Lichnowsky nahm ihn sogar in seinem Palais auf.'), fig: row(icon('piano', 'Hammerklavier')), snd: [MGS.improv()] },
  { h: 'Ein freier Künstler mit Rente', x: p('Beethoven wollte niemandem dienen. Anders als Haydn trug er keine Dieneruniform und verbeugte sich nicht gern vor Fürsten. Einmal soll er gesagt haben: „Fürsten gibt es Tausende, Beethoven gibt es nur einen.“', 'Er verdiente sein Geld mit Konzerten, Unterricht und dem Verkauf seiner Noten an Verlage. Als er 1809 überlegte, Wien zu verlassen, taten sich drei reiche Adelige zusammen, darunter Erzherzog Rudolph. Sie zahlten ihm eine jährliche <b>Rente</b>, nur damit er in Wien blieb und komponierte.', 'So wurde Beethoven einer der ersten wirklich <b>freien Künstler</b> – mehr noch als Mozart.'), fig: tiles([['🎹', 'Konzerte'], ['📜', 'Verlage'], ['👨‍🏫', 'Unterricht'], ['💰', 'Rente von Adeligen']]) },
  { h: 'Das Ohr versagt', x: p('Mit Ende 20 bemerkte Beethoven etwas Schreckliches: Er hörte immer schlechter. Erst summte und rauschte es in seinen Ohren, dann verstand er leise Stimmen und hohe Töne nicht mehr.', 'Für einen Musiker gibt es kaum etwas Schlimmeres. Beethoven verschwieg seine Krankheit lange. Er zog sich zurück, damit niemand merkte, dass er nichts verstand, und galt deshalb als unfreundlich.', 'Ärzte versuchten alles Mögliche: Bäder, Tees, Pflaster. Nichts half. Hör dir an, wie die Welt für Beethoven am Ende ungefähr klang.'), fig: PH('mg-hoerrohr', 'klein'), snd: [MGS.ode('So klingt die Melodie normal'), MGS.dumpf()] },
  { h: 'Das Heiligenstädter Testament', x: p('Im Sommer 1802 wohnte Beethoven in <b>Heiligenstadt</b>, einem Dorf bei Wien. Dort schrieb er einen langen, verzweifelten Brief an seine Brüder, den er aber nie abschickte. Man fand ihn erst nach seinem Tod.', 'Darin schrieb er, wie sehr er unter seiner Taubheit leide und dass er manchmal nicht mehr leben wollte. Nur die Kunst habe ihn zurückgehalten: Er könne die Welt nicht verlassen, bevor er alles geschaffen habe, was in ihm stecke.', 'Dieser Brief heißt heute das <b>„Heiligenstädter Testament“</b>. Nach dieser Krise komponierte Beethoven mit neuer Kraft seine größten Werke.'), fig: PH('mg-testament', 'klein') + letter('Aus dem Testament (sinngemäß)', 'Es fehlte wenig, und ich hätte meinem Leben ein Ende gemacht. Nur sie, die Kunst, hielt mich zurück.') },
  { h: 'Hörrohre, Hefte und ein Metronom', x: p('Um trotzdem etwas zu hören, benutzte Beethoven <b>Hörrohre</b>: Trichter aus Blech, die man sich ans Ohr hielt. Gebaut hat sie sein Bekannter <b>Johann Nepomuk Mälzel</b> – der Erfinder des <b>Metronoms</b>! Beethoven war einer der ersten Komponisten, die Metronom-Zahlen in ihre Noten schrieben.', 'Ab etwa 1818 verstand er gar keine gesprochenen Worte mehr. Wer mit ihm reden wollte, schrieb in kleine <b>Konversationshefte</b>. Beethoven antwortete laut. Rund 140 dieser Hefte sind erhalten.', 'Am Klavier hörte er manchmal noch etwas, wenn er einen Stab zwischen die Zähne nahm und auf das Instrument drückte. So spürte er die Schwingungen.'), fig: row(PH('mg-hoerrohr', 'klein'), icon('book', 'Konversationsheft')) },
  { h: 'Der Alltag eines Genies', x: p('Beethoven war ziemlich chaotisch. In seinen Wohnungen lagen Noten, Essensreste und Kleider durcheinander. Er zog in Wien über <b>60-mal</b> um, oft weil er sich mit Vermietern und Nachbarn stritt.', 'Er liebte die Natur und ging jeden Tag lange spazieren, bei jedem Wetter. Dabei hatte er immer ein <b>Skizzenbuch</b> dabei und notierte Ideen. Sein Kaffee musste aus genau <b>60 Bohnen</b> gemacht sein, die er selbst abzählte.', 'Wenn er komponierte, summte, brummte und stampfte er. Manchmal goss er sich Wasser über den Kopf, um sich abzukühlen – sehr zum Ärger der Nachbarn unter ihm.') + box('Wien: Pianist und Improvisator · freier Künstler mit Rente · ab ca. 1798 schwerhörig, später taub · Heiligenstädter Testament 1802 · Hörrohre, Konversationshefte'), fig: tiles([['🏠', 'über 60 Umzüge'], ['🌳', 'tägliche Spaziergänge'], ['☕', '60 Kaffeebohnen'], ['📓', 'Skizzenbücher']]) }
], [
  ['Wann zog Beethoven nach Wien?', ['1792', '1770', '1827']],
  ['Wofür war Beethoven als Pianist besonders berühmt?', ['für sein Improvisieren', 'für sein leises Spiel', 'für seine Kinderlieder']],
  ['Was ist Improvisieren?', ['auf der Stelle neue Musik erfinden', 'ein Stück auswendig lernen', 'ein Instrument stimmen']],
  ['Warum zahlten drei Adelige Beethoven eine Rente?', ['damit er in Wien blieb und komponierte', 'weil er arm war und bettelte', 'damit er für sie kochte']],
  ['Welche Krankheit hatte Beethoven?', ['Er wurde taub.', 'Er wurde blind.', 'Er konnte nicht mehr gehen.']],
  ['Was ist das „Heiligenstädter Testament“?', ['ein verzweifelter Brief an seine Brüder', 'eine Sinfonie', 'ein Vertrag mit einem Verlag']],
  ['Was erfand Johann Nepomuk Mälzel?', ['das Metronom', 'das Klavier', 'die Schallplatte']],
  ['Wozu dienten die Konversationshefte?', ['Besucher schrieben hinein, was sie sagen wollten.', 'Beethoven schrieb Einkaufslisten.', 'Darin standen Noten für Schüler.']],
  ['Wie oft zog Beethoven in Wien um?', ['über 60-mal', 'nie', 'zweimal']],
  { q: 'Hör zu: Welche Version entspricht ungefähr Beethovens Hören am Ende seines Lebens?', snd: MGS.dumpf('Anhören'), o: ['dumpf und leise', 'klar und hell'], a: 0, w: 'Hohe Töne und Einzelheiten fehlen – so hörte Beethoven nur noch.' }
], [['Hörrohr', 'Trichter zum besseren Hören'], ['Konversationsheft', 'Gespräche auf Papier'], ['Metronom', 'Taktgeber von Mälzel']]);
EXF.lg41 = () => [
  [X.pick('Warum nahm Beethoven heimlich Stunden bei anderen Lehrern?', ['Haydn korrigierte ihm nicht genau genug.', 'Haydn wollte kein Geld.', 'Haydn war schon gestorben.'], 0)],
  [X.do('Improvisations-Wettkampf wie bei Beethoven und Steibelt: Einer spielt auf einem Instrument (oder mit Bodypercussion) einen kurzen Rhythmus vor. Der Nächste nimmt ihn auf und verändert ihn: schneller, lauter, mit einer Überraschung. Wer erfindet die verrückteste Variante?'), X.tap('Spiel kraftvoll wie Beethoven: zwei harte Schläge, Pause, dann vier schnelle.', 120, [0, 1, 2.5, 3, 3.5, 4])],
  [X.do('Rollenspiel: Einer ist Beethoven, einer ein Fürst, der verlangt, dass Beethoven sofort für seine Gäste spielt. Beethoven weigert sich. Wie reagiert der Fürst? Spielt die Szene.')],
  [HA('Hör die Melodie erst normal, dann so, wie Beethoven am Ende hörte.', MGS.dumpf('Dumpfe Version anhören'), [['Was fehlt in der dumpfen Version?', ['die hellen, hohen Anteile des Klangs', 'die Melodie', 'der Rhythmus'], 'Hohe Frequenzen fehlen – Sprache und Musik werden undeutlich.'], ['Was wäre für Beethoven im Gespräch am schwierigsten?', ['leise Stimmen und Konsonanten zu verstehen', 'laute Trommeln zu hören'], 'Gerade S-, T- und K-Laute sind hoch und gehen verloren.']]), X.do('Halte dir die Ohren zu, während jemand leise einen Satz sagt. Was verstehst du noch? Lege dann die Hand auf einen Lautsprecher oder ein Klavier, während Musik läuft: Du spürst die Schwingungen – wie Beethoven mit seinem Stab.')],
  [X.do('Schreibt in Partnerarbeit einen kurzen Brief, in dem ihr euren Freunden erklärt, was euch Kraft gibt, wenn etwas schiefgeht – wie Beethoven, für den die Musik diese Kraft war.')],
  [X.do('Unterhaltet euch drei Minuten lang wie mit Beethoven: Der eine darf nur schreiben, der andere antwortet laut. Wie fühlt sich das an?'), X.tap('Spiel mit dem Metronom: Klatsch genau auf jeden Schlag (Tempo 60 – eine Sekunde pro Schlag).', 60, [0, 1, 2, 3, 4, 5, 6, 7])],
  [X.do('Macht wie Beethoven einen „Ideen-Spaziergang“ über den Schulhof: Jeder hat einen Zettel dabei und notiert einen Rhythmus oder eine Melodie, die ihm unterwegs einfällt (z. B. aus Schritten, Vogelstimmen, Geräuschen). Stellt sie danach vor.')]
];

ML('lg42', () => [
  { h: 'Wer war Elise?', x: p('<b>„Für Elise“</b> ist eines der bekanntesten Klavierstücke der Welt. Fast jeder, der Klavier lernt, möchte es irgendwann spielen. Beethoven schrieb es um <b>1810</b>.', 'Merkwürdig: Beethoven hat es nie veröffentlicht. Erst 40 Jahre nach seinem Tod fand ein Musikforscher eine Abschrift und ließ sie drucken. Das Original ist verschollen.', 'Und wer war Elise? Das weiß niemand genau. Vielleicht war es die Sängerin Elisabeth Röckel, die man Elise nannte. Oder es war seine Klavierschülerin <b>Therese</b> Malfatti, und jemand hat Beethovens schwer lesbare Handschrift falsch entziffert. Das Rätsel ist bis heute nicht gelöst.'), fig: PH('mg-elise'), snd: [MGS.elise()], yt: [ytx('„Für Elise“ (Klavier)', 'Beethoven Für Elise piano')] },
  { h: 'So ist „Für Elise“ gebaut', x: p('„Für Elise“ ist ein <b>Rondo</b>, so wie Mozarts „Rondo alla turca“. Der bekannte Anfang, der <b>A-Teil</b>, kommt immer wieder. Dazwischen stehen zwei ganz andere Teile.', 'Der <b>B-Teil</b> klingt fröhlicher, in Dur, mit fließenden Läufen. Der <b>C-Teil</b> ist dunkel und unruhig: Die linke Hand wiederholt immer denselben tiefen Ton, das klingt fast bedrohlich.', 'Am Anfang wechseln zwei Töne nebeneinander hin und her: e und dis. Diese kleine Pendelbewegung macht das Stück so unverwechselbar. Danach steigt die Melodie in einem gebrochenen Akkord in a-Moll auf.'), fig: parts([['A', 'bekannter Anfang, a-Moll'], ['B', 'heiter, F-Dur'], ['A', 'Anfang'], ['C', 'dunkel, unruhig'], ['A', 'Anfang']], ['#8a5a2b', '#2f6fb5', '#8a5a2b', '#555b66', '#8a5a2b']), snd: [MGS.elise('Der A-Teil')] },
  { h: '„Für Elise“ selbst spielen', x: p('Den Anfang von „Für Elise“ kannst du mit etwas Übung selbst spielen. Du brauchst dafür nur die rechte Hand.', 'Die Töne heißen: <b>e – dis – e – dis – e – h – d – c – a</b>. Das dis ist die schwarze Taste links neben dem e. Achte darauf, dass die ersten Töne ganz leicht und gleichmäßig pendeln, wie eine Schaukel.', 'Danach antwortet die linke Hand mit einem tiefen a, und die rechte Hand spielt c – e – a – h. Probier es unten auf der Klaviatur aus – oder an einem echten Klavier oder Keyboard!'), fig: keyboard({ from: 64, to: 79, ww: 22, wh: 84, labels: true, mark: { 76: '#a03a5c', 75: '#a03a5c', 71: '#2f6fb5', 74: '#2f6fb5', 72: '#2f6fb5', 69: '#2f6fb5' } }) },
  { h: 'Die Mondscheinsonate', x: p('1801 schrieb Beethoven eine Klaviersonate, die er „Sonata quasi una fantasia“ nannte – eine Sonate wie eine Fantasie. Gewidmet hat er sie der Gräfin Giulietta Guicciardi, in die er verliebt war.', 'Den Namen <b>„Mondscheinsonate“</b> bekam sie erst nach seinem Tod: Ein Dichter fand, der erste Satz klinge wie Mondlicht, das sich auf einem nächtlichen See spiegelt.', 'Im ersten Satz fließen ruhige, gebrochene Akkorde in Dreiergruppen, darüber erklingt eine leise, traurige Melodie. Ganz anders der letzte Satz: Er stürmt rasend schnell und wild dahin.'), fig: nightFig(), snd: [MGS.mond()], yt: [ytx('Mondscheinsonate, 1. Satz', 'Beethoven Moonlight Sonata 1st movement')] },
  { h: 'Das Klavier wächst mit', x: p('Zu Beethovens Zeit veränderte sich das Klavier schnell. Das <b>Hammerklavier</b> von Mozart hatte etwa fünf Oktaven und klang zart. Beethoven wollte mehr: lauter, tiefer, höher.', 'Die Klavierbauer bauten immer größere Instrumente mit mehr Tasten und stabileren Rahmen. 1818 schenkte ihm die englische Firma Broadwood einen großen Flügel. Beethoven war begeistert und schrieb für immer bessere Instrumente immer schwierigere Musik.', 'Seine Musik verlangte so viel Kraft, dass manche Instrumente danach kaputt waren. Ohne Beethoven würde der moderne Konzertflügel vielleicht anders aussehen.'), fig: row(icon('cembalo', 'Cembalo (Barock)'), icon('piano', 'Hammerklavier (Klassik)')) + facts(['Mozart: ca. 5 Oktaven', 'Beethoven: über 6 Oktaven', 'heute: 7 ¼ Oktaven, 88 Tasten']) },
  { h: '32 Klaviersonaten', x: p('Beethoven schrieb <b>32 Klaviersonaten</b>. Man nennt sie manchmal das „Neue Testament“ der Klaviermusik – das „Alte Testament“ ist Bachs „Wohltemperiertes Klavier“.', 'Berühmt sind zum Beispiel die <b>„Pathétique“</b> mit ihrem ernsten Anfang und dem wunderschön singenden langsamen Satz, die „Waldstein-Sonate“, die er seinem Förderer widmete, und die riesige „Hammerklavier-Sonate“.', 'Außerdem schrieb er fünf Klavierkonzerte, viele Variationen und kleine Stücke, die er <b>Bagatellen</b> nannte, also „Kleinigkeiten“. Auch „Für Elise“ ist so eine Bagatelle.') + box('Klaviermusik: Für Elise (Bagatelle, Rondo, um 1810) · Mondscheinsonate (1801) · Pathétique · 32 Sonaten · 5 Klavierkonzerte'), fig: works([['Für Elise', 'um 1810', 'Bagatelle'], ['Mondscheinsonate', '1801', 'Klaviersonate'], ['Pathétique', '1798', 'Klaviersonate'], ['Waldstein-Sonate', '1804', 'Klaviersonate'], ['5. Klavierkonzert', '1809', 'Konzert']]), snd: [MGS.pathe()] }
], [
  ['Was ist „Für Elise“?', ['ein Klavierstück von Beethoven', 'eine Oper von Mozart', 'eine Sinfonie von Haydn']],
  ['Wer war Elise?', ['Das weiß man bis heute nicht sicher.', 'Beethovens Ehefrau', 'Beethovens Tochter']],
  ['In welcher Form ist „Für Elise“ gebaut?', ['Rondo (A–B–A–C–A)', 'Fuge', 'Sinfonie']],
  ['Mit welchen zwei Tönen beginnt „Für Elise“?', ['e und dis', 'c und d', 'g und a']],
  ['Woher hat die Mondscheinsonate ihren Namen?', ['Ein Dichter verglich den 1. Satz mit Mondlicht auf einem See.', 'Beethoven schrieb sie nachts.', 'Sie wurde auf dem Mond gespielt.']],
  ['Wie viele Klaviersonaten schrieb Beethoven?', ['32', '9', '104']],
  ['Was ist eine Bagatelle?', ['ein kleines Musikstück, eine „Kleinigkeit“', 'ein langes Chorwerk', 'eine Trommel']],
  ['Wie veränderte sich das Klavier zu Beethovens Zeit?', ['Es wurde größer, lauter und bekam mehr Tasten.', 'Es wurde kleiner.', 'Es bekam Saiten aus Gummi.']],
  { q: 'Hör zu: Welches Stück ist das?', snd: MGS.elise('Anhören'), o: ['Für Elise', 'Mondscheinsonate', 'Rondo alla turca'], a: 0, mix: true, w: 'Die pendelnden Töne e – dis verraten „Für Elise“.' },
  { q: 'Hör zu: Welches Stück ist das?', snd: MGS.mond('Anhören'), o: ['Mondscheinsonate', 'Für Elise', 'Eine kleine Nachtmusik'], a: 0, mix: true, w: 'Ruhige gebrochene Akkorde in Dreiergruppen – die Mondscheinsonate.' }
], [['Für Elise', 'Bagatelle, Rondo'], ['Mondscheinsonate', 'Sonata quasi una fantasia'], ['Pathétique', 'Klaviersonate']]);
EXF.lg42 = () => [
  [X.do('Detektiv-Aufgabe: Schreib das Wort „Therese“ ganz schnell und unordentlich mit der Hand. Lass deinen Nachbarn lesen, was dasteht. Könnte jemand daraus „Elise“ lesen?'), X.pick('Warum ist „Für Elise“ erst nach Beethovens Tod erschienen?', ['Er hat es nie veröffentlicht; man fand später eine Abschrift.', 'Es war verboten.', 'Er hat es erst kurz vor seinem Tod geschrieben.'], 0)],
  [HA('Hör den A-Teil von „Für Elise“.', MGS.elise('Anhören'), [['Welche Tongeschlecht hat der A-Teil?', ['Moll – eher traurig, sehnsüchtig', 'Dur – fröhlich und strahlend'], 'Der A-Teil steht in a-Moll.'], ['Wie bewegen sich die ersten Töne?', ['Sie pendeln zwischen zwei Nachbartönen hin und her.', 'Sie springen weit nach oben.', 'Es ist immer derselbe Ton.'], 'e – dis – e – dis: eine Pendelbewegung.'], ['Wie oft kommt der A-Teil im ganzen Stück vor?', ['dreimal', 'einmal', 'zehnmal'], 'A – B – A – C – A: dreimal.']]), X.do('Bewegt euch zur Rondo-Form: Beim A-Teil schaukelt ihr sanft hin und her, beim B-Teil geht ihr fröhlich durch den Raum, beim C-Teil stampft ihr langsam und schwer. Die Lehrkraft spielt das ganze Stück vor (Video oder eigene Aufnahme).')],
  [X.key('Spiel den Anfang von „Für Elise“: e – dis – e – dis – e – h – d – c – a', [{ lab: 'e', ms: [76] }, { lab: 'dis (schwarze Taste)', ms: [75] }, { lab: 'e', ms: [76] }, { lab: 'dis', ms: [75] }, { lab: 'e', ms: [76] }, { lab: 'h', ms: [71] }, { lab: 'd', ms: [74] }, { lab: 'c', ms: [72] }, { lab: 'a', ms: [69] }], 64, 79, { labels: true }), X.echo(SQ('Für Elise', 'voice', '76:.5 75:.5 76:.5 75:.5 76:.5 71:.5 74:.5 72:.5 69:1.5', 100), 'Sing oder summe den Anfang von „Für Elise“ nach.')],
  [X.tap('Die Mondscheinsonate fließt in Dreiergruppen. Tippe die Dreier mit: 1-2-3, 1-2-3 …', 54 * 3, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], { bg: MGS.mond(''), noClick: true }), X.do('Malt ein Bild zum ersten Satz der Mondscheinsonate, während die Musik läuft. Vergleicht danach: Wer hat einen See, den Mond oder etwas ganz anderes gemalt?')],
  [X.drill('Cembalo, Hammerklavier oder moderner Flügel?', G.which('Welches Instrument hörst du?', [['Cembalo', S.seq('Anhören', 'cembalo', [[60, .5], [64, .5], [67, .5], [72, 1.5]], 100)], ['Klavier', S.seq('Anhören', 'piano', [[60, .5], [64, .5], [67, .5], [72, 1.5]], 100)]]), 4)],
  [X.drill('Welche Klavierwerke sind von Beethoven?', () => { const B = ['Für Elise', 'Mondscheinsonate', 'Pathétique'], N = ['Rondo alla turca', 'Träumerei', 'Clair de lune'], i = rnd(3); return { q: 'Welches Stück ist von Beethoven?', o: [B[i], N[i], N[(i + 1) % 3]], a: 0, mix: true, w: B[i] + ' ist von Beethoven.' }; }, 3)]
];

ML('lg43', () => [
  { h: 'Neun Sinfonien – ein Gipfel', x: p('Haydn schrieb 104 Sinfonien, Mozart 41 – Beethoven nur <b>neun</b>. Doch jede davon ist etwas ganz Besonderes und klingt völlig anders als die anderen.', 'Beethoven machte die Sinfonie größer, lauter und gefühlvoller. Er vergrößerte das Orchester, ließ Posaunen und Piccoloflöte mitspielen und in der Neunten sogar einen Chor singen.', 'Nach ihm wagten es viele Komponisten lange nicht, eine Sinfonie zu schreiben – der Vergleich mit Beethoven schien zu groß. Johannes Brahms brauchte über 20 Jahre für seine erste.'), fig: PH('mg-beethoven', 'klein') + works([['3. Sinfonie „Eroica“', '1804', 'Heldensinfonie'], ['5. Sinfonie', '1808', 'Schicksalssinfonie'], ['6. Sinfonie „Pastorale“', '1808', 'Natur'], ['7. Sinfonie', '1812', 'Tanz und Rhythmus'], ['9. Sinfonie', '1824', 'Ode an die Freude']]) },
  { h: 'Die Eroica und Napoleon', x: p('Beethoven begeisterte sich für die Ideen der <b>Französischen Revolution</b>: Freiheit, Gleichheit und Brüderlichkeit. Er bewunderte den französischen General <b>Napoleon Bonaparte</b>, weil er glaubte, Napoleon kämpfe für diese Ideen.', 'Darum wollte er ihm seine <b>3. Sinfonie</b> widmen. Doch 1804 krönte sich Napoleon selbst zum Kaiser. Beethoven war wütend: „Nun wird er auch alle Menschenrechte mit Füßen treten!“ Er kratzte den Namen so heftig vom Titelblatt, dass ein Loch im Papier entstand.', 'Die Sinfonie heißt seitdem <b>„Eroica“</b>, die Heldensinfonie. Sie beginnt mit zwei mächtigen Schlägen des ganzen Orchesters.'), fig: tiles([['🇫🇷', 'Freiheit, Gleichheit, Brüderlichkeit'], ['👑', 'Napoleon wird Kaiser'], ['✂️', 'Name vom Titelblatt gekratzt']]), snd: [MGS.eroica()], yt: [ytx('3. Sinfonie „Eroica“ (hr-Sinfonieorchester)', 'Beethoven Eroica', 'fhHcty9OM-0')] },
  { h: 'Die Fünfte: So klopft das Schicksal', x: p('Die <b>5. Sinfonie</b> beginnt mit vier Tönen, die jeder kennt: <b>ta-ta-ta-taaa</b>. Drei kurze Töne und ein langer, gehaltener – ein kurzes <b>Motiv</b>, das Beethoven durch den ganzen ersten Satz wandern lässt.', 'Ein Freund Beethovens erzählte, Beethoven habe dazu gesagt: „So pocht das Schicksal an die Pforte.“ Darum heißt sie oft <b>Schicksalssinfonie</b>. Ob er das wirklich gesagt hat, weiß man nicht genau.', 'Die Sinfonie beginnt düster in c-Moll und endet strahlend in C-Dur. Viele hören darin einen Weg vom Kampf zum Sieg – „durch Nacht zum Licht“.'), fig: `<svg class="th-svg" viewBox="0 0 320 90" role="img" aria-label="Schicksalsmotiv: drei kurze, ein langer Ton">${[0, 1, 2].map(i => `<rect class="mg-step" style="animation-delay:${i * 0.3}s" x="${30 + i * 50}" y="30" width="30" height="30" rx="6" fill="#24324f"/>`).join('')}<rect class="mg-grow" style="animation-delay:.9s" x="180" y="50" width="120" height="30" rx="6" fill="#a03a5c"/><text x="70" y="22" class="th-lab2">kurz – kurz – kurz</text><text x="205" y="44" class="th-lab2">laaang</text></svg>`, snd: [MGS.fifth()], yt: [ytx('5. Sinfonie (hr-Sinfonieorchester, Andrés Orozco-Estrada)', 'Beethoven Symphony 5 1st movement', 'fuPrcnpIRx8')] },
  { h: 'Die Pastorale: Musik vom Land', x: p('Die <b>6. Sinfonie</b> nannte Beethoven selbst <b>„Pastorale“</b>, das heißt „ländlich“. Sie hat fünf Sätze mit Überschriften wie „Szene am Bach“, „Lustiges Zusammensein der Landleute“ und „Gewitter, Sturm“.', 'Am Ende der „Szene am Bach“ lässt Beethoven drei Vögel singen: Die <b>Flöte</b> ist die Nachtigall, die <b>Oboe</b> die Wachtel und die <b>Klarinette</b> der Kuckuck. Im vierten Satz bricht ein Gewitter los, mit Donner in den Pauken und Blitzen in den Geigen.', 'Beethoven betonte aber: Die Musik sei „mehr Ausdruck der Empfindung als Malerei“. Sie soll also vor allem zeigen, wie man sich in der Natur fühlt.'), fig: sunFig(), snd: [MGS.pastoV(), MGS.gewitter()], yt: [ytx('Pastorale: Gewitter', 'Beethoven Symphony 6 Pastoral 4th movement storm')] },
  { h: 'Ein Konzert von vier Stunden', x: p('Am 22. Dezember 1808 veranstaltete Beethoven in Wien ein riesiges eigenes Konzert. Auf dem Programm standen unter anderem die <b>5. und die 6. Sinfonie</b>, beide zum allerersten Mal, dazu ein Klavierkonzert und Teile einer Messe.', 'Das Konzert dauerte über <b>vier Stunden</b>. Der Saal war ungeheizt, draußen herrschte Winterkälte, und das Orchester hatte zu wenig geprobt. An einer Stelle ging so viel schief, dass Beethoven abbrechen und neu anfangen ließ.', 'Trotzdem gilt dieser Abend heute als eines der wichtigsten Konzerte der Musikgeschichte – zwei der berühmtesten Sinfonien erklangen an einem einzigen Abend zum ersten Mal.'), fig: facts(['22.12.1808, Theater an der Wien', 'über 4 Stunden, eiskalter Saal', 'Uraufführung der 5. und 6. Sinfonie']) },
  { h: 'Die Neunte und die Ode an die Freude', x: p('Die <b>9. Sinfonie</b> war Beethovens letzte und größte. Im vierten Satz geschieht etwas völlig Neues: Plötzlich singen <b>Solisten und ein Chor</b> – in einer Sinfonie! Sie singen das Gedicht „An die Freude“ von <b>Friedrich Schiller</b>.', 'Darin heißt es, dass alle Menschen Brüder werden. Bei der Uraufführung am <b>7. Mai 1824</b> stand der völlig taube Beethoven auf der Bühne und gab das Tempo an. Am Ende drehte ihn die Sängerin Caroline Unger zum Publikum um, damit er den Jubel sehen konnte: Die Leute warfen Hüte und Taschentücher in die Luft.', 'Die Melodie der <b>„Ode an die Freude“</b> ist heute die <b>Hymne der Europäischen Union</b>.'), fig: row(icon('voice', 'Chor'), icon('violin', 'Orchester')), snd: [MGS.ode()], yt: [ytx('9. Sinfonie: Ode an die Freude', 'Beethoven 9 Ode an die Freude Finale')] },
  { h: 'Beethovens Tod und Erbe', x: p('Beethoven starb am <b>26. März 1827</b> in Wien. Man erzählt, dass in diesem Moment ein heftiges Gewitter tobte und Beethoven ein letztes Mal die Faust gehoben habe.', 'Zu seiner Beerdigung kamen rund <b>20 000 Menschen</b>. Die Schulen blieben geschlossen. Unter den Fackelträgern am Sarg war der junge Franz Schubert, der Beethoven sehr verehrte.', 'Beethoven gilt als Brücke zwischen der Klassik und der Romantik. Er zeigte, dass ein Komponist ein freier Künstler sein kann, der seine eigenen Gefühle ausdrückt. 2020 feierte die ganze Welt seinen 250. Geburtstag.') + box('Sinfonien: 9 · Eroica (Napoleon) · Fünfte (ta-ta-ta-taaa, Schicksal) · Pastorale (Vögel, Gewitter) · Neunte mit Chor: Ode an die Freude = Europahymne · gestorben 26.3.1827'), fig: PH('mg-beethoven', 'klein') }
], [
  ['Wie viele Sinfonien schrieb Beethoven?', ['neun', '41', '104']],
  ['Wem wollte Beethoven die 3. Sinfonie zuerst widmen?', ['Napoleon', 'Kaiserin Maria Theresia', 'Joseph Haydn']],
  ['Warum strich Beethoven Napoleons Namen?', ['Napoleon krönte sich selbst zum Kaiser.', 'Napoleon mochte keine Musik.', 'Napoleon zahlte nicht.']],
  ['Wie beginnt die 5. Sinfonie?', ['ta-ta-ta-taaa', 'mit einem leisen Flötensolo', 'mit einem Chor']],
  ['Was bedeutet „Pastorale“?', ['ländlich', 'traurig', 'kriegerisch']],
  ['Welches Instrument spielt in der Pastorale den Kuckuck?', ['die Klarinette', 'die Trompete', 'die Pauke']],
  ['Was ist neu im letzten Satz der 9. Sinfonie?', ['Solisten und Chor singen.', 'Es spielt nur ein Klavier.', 'Das Orchester schweigt.']],
  ['Von wem stammt das Gedicht „An die Freude“?', ['Friedrich Schiller', 'Johann Wolfgang von Goethe', 'Beethoven selbst']],
  ['Was ist die „Ode an die Freude“ heute?', ['die Hymne der Europäischen Union', 'die Nationalhymne Deutschlands', 'ein Weihnachtslied']],
  { q: 'Hör zu: Welche Sinfonie beginnt so?', snd: MGS.fifth('Anhören'), o: ['die 5. Sinfonie', 'die 9. Sinfonie', 'die Pastorale'], a: 0, mix: true, w: 'Das Schicksalsmotiv: ta-ta-ta-taaa.' },
  { q: 'Hör zu: Welche Vögel hörst du nacheinander?', snd: MGS.pastoV('Anhören'), o: ['Nachtigall, Wachtel, Kuckuck', 'Amsel, Krähe, Eule', 'Taube, Spatz, Möwe'], a: 0, mix: true, w: 'Flöte = Nachtigall, Oboe = Wachtel, Klarinette = Kuckuck.' }
], [['Eroica', 'Napoleon und die Helden'], ['Pastorale', 'Natur und Gewitter'], ['Neunte', 'Ode an die Freude']]);
EXF.lg43 = () => [
  [X.drill('Wer schrieb wie viele Sinfonien?', () => { const L = [['Haydn', '104'], ['Mozart', '41'], ['Beethoven', '9']], i = rnd(3); return { q: 'Wie viele Sinfonien schrieb ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][0] + ': ' + L[i][1] + '.' }; }, 3)],
  [X.do('Diskutiert: Beethoven nahm die Widmung zurück, weil sein Vorbild ihn enttäuscht hat. Habt ihr schon einmal ein Vorbild gehabt, das euch enttäuscht hat? Was macht für euch einen echten „Helden“ aus?'), X.tap('Spiel die zwei mächtigen Schläge am Anfang der Eroica: zwei kräftige Klatscher!', 160, [0, 1])],
  [X.tap('Klatsch das Schicksalsmotiv: (Pause) ta-ta-ta TAAA – zweimal!', 160, [0.5, 1, 1.5, 2, 4.5, 5, 5.5, 6]), HA('Hör den Anfang der 5. Sinfonie.', MGS.fifth('Anhören'), [['Wie viele kurze Töne kommen vor dem langen?', ['drei', 'zwei', 'fünf'], 'ta-ta-ta – taaa: drei kurze, ein langer.'], ['Wie wirkt der Anfang?', ['drohend und energisch', 'verträumt und zart', 'lustig wie ein Tanz'], 'c-Moll, laut und kraftvoll.']]), X.do('Erfindet eigene „Schicksalsmotive“ aus vier Tönen oder Klatschern (z. B. kurz-kurz-lang-lang) und lasst sie in der Klasse „wandern“: Jeder spielt das Motiv etwas anders, lauter, leiser, höher, tiefer.')],
  [X.drill('Welches Instrument spielt welchen Vogel?', G.which('Welcher Vogel ist das?', [['Nachtigall (Flöte)', { l: 'Anhören', f: t => { for (let i = 0; i < 12; i++) I('flute', i % 2 ? 91 : 89, t + i * 0.09, 0.1, 0.5); return 1.5; } }], ['Wachtel (Oboe)', SQ('Anhören', 'sax', MGM.pastoW, 90)], ['Kuckuck (Klarinette)', SQ('Anhören', 'clarinet', MGM.pastoK, 90)]]), 4), X.do('Gewitter-Klangspiel: Erzeugt mit der Klasse ein Gewitter. Zuerst Regen (Fingerspitzen reiben, dann schnipsen), dann Platzregen (auf die Oberschenkel patschen), dann Donner (stampfen). Danach alles rückwärts, bis die Sonne wieder scheint.')],
  [X.do('Stellt euch vor, ihr sitzt vier Stunden in einem eiskalten Konzertsaal. Schreibt einen kurzen Zeitungsbericht über das Konzert vom 22. Dezember 1808 aus Sicht eines Zuhörers.')],
  [X.echo(SQ('Ode an die Freude', 'voice', MGM.ode, 112), 'Sing die „Ode an die Freude“ nach – die Hymne Europas!'), X.key('Spiel die „Ode an die Freude“: e e f g g f e d c c d e e d d', [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62].map(m => ({ lab: kname(m), ms: [m] })), 60, 72, { labels: true })],
  [X.drill('Beethoven-Hörquiz: Welches Werk ist das?', G.which('Welches Werk hörst du?', [['5. Sinfonie', MGS.fifth('Anhören')], ['Ode an die Freude', MGS.ode('Anhören')], ['Für Elise', MGS.elise('Anhören')], ['Mondscheinsonate', MGS.mond('Anhören')]]), 4)]
];
REVIEW.wg11 = { sum: () => [['Bonn', 'Geboren 1770 in Bonn. Großvater Hofkapellmeister, Vater Tenor und Trinker, der ihn zum Wunderkind machen wollte. Lehrer Neefe. Nach dem Tod der Mutter sorgte er für die Brüder. 1792 nach Wien zu Haydn („Mozarts Geist aus Haydns Händen“).'], ['Wien und Taubheit', 'Pianist und Improvisator, freier Künstler mit Rente. Ab etwa 1798 schwerhörig, später taub: Heiligenstädter Testament 1802, Hörrohre von Mälzel (Metronom), Konversationshefte. Über 60 Umzüge, Spaziergänge mit Skizzenbuch.'], ['Klaviermusik', 'Für Elise (Bagatelle, Rondo A–B–A–C–A, um 1810, Elise unbekannt). Mondscheinsonate (1801). Pathétique. 32 Sonaten, 5 Klavierkonzerte.'], ['Sinfonien', 'Neun Sinfonien. Eroica (Napoleon), Fünfte (ta-ta-ta-taaa), Pastorale (Vögel, Gewitter), Neunte mit Chor: Ode an die Freude (Schiller) = Europahymne. Gestorben 26.3.1827 in Wien.']] };

/* ---------- 9. Klasse: Die Oper – großer Block mit Figaro und Carmen (Martin 9.12. abends, Etappe 3) ---------- */
Object.assign(MGM, {
  habM: '74:.75 73:.25 72:.5 71:.5 70:.75 69:.25 69:.5 68:.5 67:.75 66:.25 65:.5 64:.5 65:.5 64:.5 62:1',
  habB: '38:.75 38:.25 45:.5 45:.5 38:.75 38:.25 45:.5 45:.5 38:.75 38:.25 45:.5 45:.5 38:.75 38:.25 45:.5 45:.5',
  tor: '72:.75 74:.25 72:.5 69:1 69:.5 67:.25 69:.25 70:1.5 r:.5 70:.75 72:.25 70:.5 67:1 67:.5 65:.25 67:.25 69:2',
  torB: '41+53:1 48:1 41+53:1 48:1 41+53:1 48:1 46+58:1 r:1 43+55:1 48:1 43+55:1 48:1 48+52:1 48:1 41+53:2',
  fate: '50:1 51:.5 54:1.5 55:.5 57:2',
  npa: '48:.5 52:.5 55:1 55:.5 55:.5 55:1 52:.5 55:.5 60:1 60:.5 59:.5 57:.5 55:.5 53:.5 52:.5 50:1 48:1',
  npaB: '36+48:1 r:1 36+48:1 r:1 36+48:1 r:1 43+55:1 r:1 41+53:1 r:1 43+55:1 r:1 36+48:2',
  ouv: '62:.25 61:.25 62:.25 64:.25 62:.25 61:.25 62:.25 64:.25 66:.25 64:.25 66:.25 67:.25 69:.5 69:.5 69:.25 71:.25 69:.25 67:.25 66:.25 64:.25 62:.5',
  voi: '65:1 70:.5 72:.5 74:1 74:.5 75:.5 77:1 75:.5 74:.5 72:2',
  voiB: '46:.5 r:.5 53:.5 r:.5 46:.5 r:.5 53:.5 r:.5 41:.5 r:.5 53:.5 r:.5 46:.5 r:.5 53:.5 r:.5',
  perd: '67:2 67:1 69:1 71:2 69:2 67:1 66:1 67:2 r:2',
  segu: '69:.5 70:.5 69:.5 67:.5 65:.5 67:.5 69:1 70:.5 72:.5 70:.5 69:.5 67:1.5'
});
Object.assign(MGS, {
  habanera: l => ENS(l || 'Carmen: Habanera (vereinfacht) – Melodie rutscht chromatisch abwärts', [['voice', MGM.habM], ['cello', MGM.habB, 0.8]], 72),
  habRh: l => ({ l: l || 'Der Habanera-Rhythmus: lang – kurz – kurz – kurz', f: t => { const b = 60 / 72; for (let k = 0; k < 4; k++) [0, 0.75, 1, 1.5].forEach(x => P(x ? 'claves' : 'handtrommel', t + (k * 2 + x) * b, 0.9)); return 8 * b + 0.3; } }),
  torero: l => ENS(l || 'Carmen: das Torerolied (vereinfacht)', [['voice', MGM.tor], ['trumpet', MGM.tor, 0.35], ['piano', MGM.torB, 0.5]], 104),
  fate: l => ({ l: l || 'Carmen: das Schicksalsmotiv (mit übermäßiger Sekunde)', f: t => { for (let i = 0; i < 40; i++) I('violin', [74, 75][i % 2], t + i * 0.07, 0.08, 0.35); SQ('', 'cello', MGM.fate, 60).f(t); return 7.4; } }),
  marsch: l => ENS(l || 'Carmen 4. Akt: der Einzug in die Arena', [['trumpet', '69:.5 69:.5 69:.5 66:.5 64:.5 66:.5 68:1 69:.5 69:.5 69:.5 71:.5 73:.5 71:.5 69:1'], ['piano', '45+57+61:.5 r:.5 45+57+61:.5 r:.5 40+56+59:.5 r:.5 40+56+59:.5 r:.5 45+57+61:.5 r:.5 45+57+61:.5 r:.5 40+56+59:.5 r:.5 45+57+61:1', 0.6]], 120),
  segu: l => ({ l: l || 'Carmen: Seguidilla (vereinfacht) mit Kastagnetten-Klang', f: t => { const b = 60 / 132, d = ENS('', [['voice', MGM.segu], ['guitar', '45+52+57:.5 r:.5 45+52+57:.5 41+48+57:.5 r:.5 41+48+57:.5 43+50+55:.5 r:.5 43+50+55:.5 45+52+57:1.5', 0.6]], 132).f(t); for (let k = 0; k < 4; k++) [0, 0.25, 0.5, 1].forEach(x => P('claves', t + (k * 1.5 + x) * b, 0.5)); return d; } }),
  npa: l => ENS(l || 'Figaro: „Non più andrai“ – ein Marsch für Cherubino (vereinfacht)', [['voice', MGM.npa], ['piano', MGM.npaB, 0.5], ['trumpet', '60:1 r:1 60:1 r:1 60:1 r:1 67:1 r:1 65:1 r:1 67:1 r:1 60:2', 0.3]], 120),
  ouvF: l => ({ l: l || 'Figaro: Ouvertüre – leise und flink, dann plötzlich laut', f: t => { const b = 60 / 150; SQ('', 'violin', MGM.ouv.replace(/:(\.\d+|\d)/g, (m, x) => ':' + x + ':0.35'), 150).f(t); [[50, 62, 66, 69], [50, 62, 66, 69], [45, 61, 64, 69]].forEach((ch, k) => ch.forEach(m => { I('violin', m + 12, t + 5.2 * b + k * b, b * 0.9, 1); I('horn', m, t + 5.2 * b + k * b, b * 0.9, 0.7); })); P('pauke', t + 5.2 * b, 1); return 9 * b + 0.4; } }),
  voi: l => ENS(l || 'Figaro: „Voi che sapete“ – Cherubinos Liebeslied (vereinfacht)', [['voice', MGM.voi], ['violin', MGM.voiB.replace(/(\d+):/g, (m, x) => (+x + 12) + ':'), 0.4], ['cello', MGM.voiB, 0.5]], 80),
  perdono: l => ENS(l || 'Figaro: „Contessa, perdono“ – ruhig und feierlich (vereinfacht)', [['voice', MGM.perd], ['choir', '59+62:2 59+62:2 62+67:2 60+66:2 59+62:2 57+62:2 59+62:2', 0.5], ['cello', '43:2 43:2 43:2 38:2 43:2 38:2 43:2', 0.6]], 54),
  wirr: l => ({ l: l || 'Ensemble: immer mehr Stimmen singen durcheinander', f: t => { const b = 60 / 132, L = [['voice', '72:.5 71:.5 72:.5 74:.5 72:1 r:1'], ['voice', '67:.5 67:.5 69:.5 71:.5 67:1 r:1'], ['voice', '60:.5 62:.5 64:.5 65:.5 64:1 r:1'], ['voice', '55:.5 55:.5 57:.5 59:.5 60:1 r:1'], ['voice', '48:.5 50:.5 52:.5 53:.5 48:1 r:1']]; for (let r = 0; r < 5; r++) L.slice(0, r + 1).forEach(([i, s]) => SQ('', i, s, 132).f(t + r * 4 * b)); return 20 * b + 0.3; } }),
  stimme: (l, lo) => SQ(l, 'voice', [0, 2, 4, 5, 7, 5, 4, 2, 0].map(d => (lo + d) + ':.5').join(' ') + ' ' + lo + ':1', 100)
});
Object.assign(MG_T, {
  lg44: 'Oper verstehen: Was ist eine Oper?', lg45: 'Die Hochzeit des Figaro (1): Ein toller Tag beginnt', lg46: 'Die Hochzeit des Figaro (2): Verwirrung und Verzeihung', lg47: 'Carmen (1): Bizet, Sevilla und die Habanera', lg48: 'Carmen (2): Torero, Schicksal und Freiheit'
});
const VOX = [['Sopran', 72], ['Mezzosopran', 65], ['Tenor', 60], ['Bariton', 53], ['Bass', 45]];

ML('lg44', () => [
  { h: 'Die Oper: ein Gesamtkunstwerk', x: p('Eine <b>Oper</b> ist ein Theaterstück, in dem fast alles gesungen wird. Das Wort kommt aus dem Italienischen: „opera“ heißt einfach „Werk“. Erfunden wurde die Oper um <b>1600 in Italien</b>, die erste erhaltene ist „L’Orfeo“ von Claudio Monteverdi aus dem Jahr 1607.', 'In der Oper kommen viele Künste zusammen: <b>Musik</b>, <b>Dichtung</b>, <b>Schauspiel</b>, <b>Bühnenbild</b>, <b>Kostüme</b>, <b>Licht</b> und manchmal auch <b>Tanz</b>. Darum nennt man die Oper ein <b>Gesamtkunstwerk</b>.', 'Warum singen die Menschen auf der Bühne, statt zu sprechen? Musik kann Gefühle viel stärker ausdrücken als Worte allein. Wenn eine Figur verliebt, wütend oder verzweifelt ist, hörst du das sofort im Orchester und in der Stimme.', 'Eine Oper dauert meistens zwischen zwei und vier Stunden und ist in mehrere <b>Akte</b> gegliedert, ähnlich wie die Kapitel eines Buches. Zwischen den Akten gibt es Pausen, in denen die Bühne umgebaut wird.'), fig: tiles([['🎼', 'Musik'], ['📜', 'Dichtung'], ['🎭', 'Schauspiel'], ['🏛️', 'Bühnenbild'], ['👗', 'Kostüme'], ['💡', 'Licht'], ['💃', 'Tanz']]) },
  { h: 'Wer macht bei einer Oper mit?', x: p('Am Anfang stehen zwei Menschen: Der <b>Komponist</b> schreibt die Musik, der <b>Librettist</b> schreibt den Text. Der Text einer Oper heißt <b>Libretto</b>, das bedeutet „Büchlein“.', 'Bei der Aufführung leitet der <b>Dirigent</b> das Orchester und die Sänger. Das Orchester sitzt tiefer als die Bühne im <b>Orchestergraben</b>, damit die Zuschauer freie Sicht haben.', 'Auf der Bühne stehen die <b>Solisten</b>, die die Hauptrollen singen, dazu der <b>Opernchor</b> und manchmal ein Ballett. Die <b>Regisseurin</b> oder der Regisseur entscheidet, wie die Geschichte gespielt wird: wann jemand auftritt, wohin er geht, wie er sich bewegt.', 'Hinter der Bühne arbeiten noch viel mehr Menschen: Bühnenbildner, Schneiderinnen, Maskenbildner, Beleuchter und Bühnentechniker. An einem großen Opernhaus wie der Bayerischen Staatsoper in München arbeiten fast tausend Menschen!'), fig: PH('mg-opernsaal') },
  { h: 'Die Stimmen der Oper', x: p('Opernsänger singen ohne Mikrofon und müssen trotzdem über ein großes Orchester hinweg bis in die letzte Reihe zu hören sein. Dafür trainieren sie ihre Stimme viele Jahre lang.', 'Man unterscheidet die Stimmen nach ihrer Höhe. Bei den Frauen gibt es <b>Sopran</b> (hoch), <b>Mezzosopran</b> (mittel) und <b>Alt</b> (tief). Bei den Männern gibt es <b>Tenor</b> (hoch), <b>Bariton</b> (mittel) und <b>Bass</b> (tief).', 'Oft passt die Stimme zur Rolle: Die junge Heldin ist meist ein Sopran, der Liebhaber ein Tenor. Väter, Könige und Bösewichte singen häufig Bass oder Bariton.', 'Es gibt aber auch Überraschungen. Carmen, die berühmteste Verführerin der Oper, ist ein Mezzosopran. Und Cherubino, ein verliebter Junge, wird von einer Frau gesungen – eine sogenannte <b>Hosenrolle</b>. Hör dir die fünf Stimmlagen unten an.'), fig: parts([['Sopran', 'hoch, Frau'], ['Mezzo', 'mittel, Frau'], ['Tenor', 'hoch, Mann'], ['Bariton', 'mittel, Mann'], ['Bass', 'tief, Mann']]), snd: VOX.map(([n, m]) => MGS.stimme(n, m)) },
  { h: 'Die Bausteine einer Oper', x: p('Eine Oper beginnt meistens mit einer <b>Ouvertüre</b>: Das Orchester spielt allein, während der Vorhang noch geschlossen ist. Die Ouvertüre stimmt auf die Geschichte ein.', 'Im <b>Rezitativ</b> wird die Handlung erzählt. Die Sänger singen fast wie gesprochen, schnell und mit wenig Melodie, oft nur vom Cembalo begleitet.', 'In der <b>Arie</b> bleibt die Handlung stehen. Eine Figur singt allein über ihre Gefühle, mit einer schönen, oft schwierigen Melodie. Arien sind die „Hits“ einer Oper.', 'Singen zwei Personen zusammen, ist das ein <b>Duett</b>; bei drei ein Terzett, bei mehr ein <b>Ensemble</b>. Der <b>Chor</b> stellt meist das Volk dar, zum Beispiel Soldaten, Arbeiterinnen oder Hochzeitsgäste. Am Ende eines Aktes steht oft ein großes <b>Finale</b>, in dem viele Personen gleichzeitig singen.'), fig: parts([['Ouvertüre', 'Orchester allein'], ['Rezitativ', 'erzählt die Handlung'], ['Arie', 'zeigt Gefühle'], ['Ensemble', 'mehrere singen'], ['Chor', 'das Volk']]), snd: [MGS.recit(), MGS.arie()] },
  { h: 'Ein Abend in der Oper', x: p('In Bayern steht eines der berühmtesten Opernhäuser der Welt: das <b>Nationaltheater in München</b>, das Haus der Bayerischen Staatsoper. Auch Augsburg, Nürnberg, Regensburg, Würzburg und viele andere Städte haben eigene Theater mit Oper.', 'Opern werden meist in ihrer <b>Originalsprache</b> gesungen, also oft auf Italienisch oder Französisch. Damit trotzdem alle alles verstehen, laufen über der Bühne <b>Übertitel</b> mit der deutschen Übersetzung.', 'Man muss sich nicht schick anziehen, aber viele tun es gern. Wichtig ist: pünktlich kommen, Handy aus, während der Musik leise sein. Applaudiert wird nach einer besonders schönen Arie, am Ende eines Aktes und natürlich am Schluss.', 'Viele Opernhäuser haben günstige Karten für Schülerinnen und Schüler und eigene Jugendvorstellungen. Wer einmal live ein großes Orchester und Stimmen ohne Mikrofon gehört hat, vergisst das so schnell nicht.'), fig: PH('mg-nationaltheater') }
], [
  ['Was bedeutet das italienische Wort „opera“?', ['Werk', 'Gesang', 'Theater']],
  ['Wann und wo wurde die Oper erfunden?', ['um 1600 in Italien', 'um 1800 in Deutschland', 'um 1900 in Amerika']],
  ['Warum nennt man die Oper ein Gesamtkunstwerk?', ['Viele Künste kommen zusammen.', 'Sie dauert sehr lange.', 'Alle Zuschauer singen mit.']],
  ['Wie heißt der Text einer Oper?', ['Libretto', 'Partitur', 'Ouvertüre']],
  ['Wo sitzt das Orchester in der Oper?', ['im Orchestergraben vor der Bühne', 'hinter der Bühne', 'auf dem Balkon']],
  ['Welche Stimme ist die höchste Männerstimme?', ['Tenor', 'Bass', 'Bariton']],
  ['Was ist eine Hosenrolle?', ['Eine Frau singt die Rolle eines Jungen.', 'Ein Mann singt eine Frauenrolle.', 'Eine Rolle ganz ohne Kostüm.']],
  ['Was passiert in einer Arie?', ['Eine Figur singt über ihre Gefühle.', 'Die Handlung wird schnell erzählt.', 'Das Orchester spielt allein.']],
  ['Wozu dient das Rezitativ?', ['Es erzählt die Handlung, fast wie gesprochen.', 'Es ist das Vorspiel des Orchesters.', 'Es ist ein Tanz.']],
  ['Wozu gibt es Übertitel?', ['Sie übersetzen den gesungenen Text.', 'Sie zeigen die Noten.', 'Sie nennen die Pausenzeiten.']],
  { q: 'Hör zu: Ist das ein Rezitativ oder eine Arie?', snd: MGS.recit('Anhören'), o: ['Rezitativ', 'Arie'], a: 0, w: 'Schnell, fast gesprochen, nur Cembalo – ein Rezitativ.' }
], [['Ouvertüre', 'Vorspiel des Orchesters'], ['Arie', 'Sologesang über Gefühle'], ['Libretto', 'Text der Oper']]);
EXF.lg44 = () => [
  [X.do('Sammelt in Gruppen: Welche Berufe braucht man für eine Opernaufführung? Jede Gruppe schreibt so viele wie möglich auf Kärtchen. Welche Gruppe findet die meisten?'), X.do('Singt einen ganz normalen Satz, zum Beispiel „Wo ist mein Mäppchen?“, einmal fröhlich, einmal traurig und einmal wütend. Wie verändert sich die Melodie mit dem Gefühl?')],
  [X.drill('Wer macht was in der Oper?', () => { const L = [['schreibt die Musik', 'der Komponist'], ['schreibt den Text', 'der Librettist'], ['leitet Orchester und Sänger', 'der Dirigent'], ['entscheidet, wie gespielt wird', 'die Regisseurin']], i = rnd(4); return { q: 'Wer ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][1] + '.' }; }, 4)],
  [X.drill('Welche Stimmlage hörst du?', G.which('Welche Stimmlage ist das?', VOX.filter((x, i) => i !== 1).map(([n, m]) => [n, MGS.stimme('Anhören', m)])), 4), X.do('Singt die Tonleiter c – d – e – f – g – f – e – d – c so hoch und so tief, wie es angenehm geht. Wer von euch singt eher hoch, wer eher tief? Ordnet euch der Reihe nach auf.')],
  [HA('Rezitativ oder Arie?', MGS.arie('Anhören'), [['Ist das ein Rezitativ oder eine Arie?', ['Arie', 'Rezitativ'], 'Eine schöne, weit geschwungene Melodie mit Orchester – eine Arie.'], ['Was macht die Figur hier wohl?', ['Sie zeigt ihre Gefühle.', 'Sie erzählt schnell, was passiert ist.'], 'In Arien steht die Handlung still, die Gefühle stehen im Mittelpunkt.']]), X.do('Spielt zu zweit eine kleine Opernszene: Einer „rezitiert“ schnell auf einem Ton, was passiert ist (z. B. „Der Bus ist weg!“), der andere antwortet mit einer langsamen, gefühlvollen „Arie“ auf „Oh nein …“.')],
  [X.do('Sucht im Internet den Spielplan der Bayerischen Staatsoper oder eines Theaters in eurer Nähe. Welche Oper läuft gerade? Gibt es Schülerkarten oder Jugendvorstellungen?'), X.do('Schreibt fünf Regeln für einen gelungenen Opernabend auf ein Plakat (z. B. pünktlich sein, Handy aus …).')]
];

ML('lg45', () => [
  { h: 'Ein verbotenes Theaterstück', x: p('Die Geschichte von Figaro stammt nicht von Mozart. Sie stammt aus einem Theaterstück des Franzosen <b>Pierre-Augustin de Beaumarchais</b>. Es heißt „Der tolle Tag oder Die Hochzeit des Figaro“ und erschien 1778.', 'Das Stück war frech: Ein <b>Diener</b> ist darin klüger als sein Herr, der <b>Graf</b>, und führt ihn an der Nase herum. Damals gehörte der Adel ganz oben in die Gesellschaft, und die Diener hatten zu gehorchen.', 'Der französische König Ludwig XVI. fand das Stück gefährlich und verbot es jahrelang. Auch in Wien durfte es nicht gespielt werden. Wenige Jahre später, 1789, begann in Frankreich die <b>Französische Revolution</b>, in der das Volk den Adel stürzte.', 'Manche sagen deshalb, Figaro habe die Revolution schon angekündigt.'), fig: PH('mg-beaumarchais', 'klein') },
  { h: 'Mozart und Da Ponte', x: p('Mozart wollte unbedingt eine Oper aus diesem Stück machen. Als Textdichter fand er <b>Lorenzo Da Ponte</b>, einen witzigen Italiener, der am Wiener Hof arbeitete.', 'Da Ponte überzeugte den Kaiser Joseph II., die Oper zu erlauben. Er versprach, die gefährlichsten politischen Stellen wegzulassen. Übrig blieb eine spannende, lustige Geschichte über Liebe, Eifersucht und einen Herrn, der seine Macht ausnutzen will.', 'Die Oper wurde auf <b>Italienisch</b> geschrieben und heißt im Original <b>„Le nozze di Figaro“</b>. Am <b>1. Mai 1786</b> war die Uraufführung im Burgtheater in Wien. Später schrieben Mozart und Da Ponte noch zwei weitere Opern zusammen: „Don Giovanni“ und „Così fan tutte“.', 'Die erste Susanna sang die Engländerin <b>Nancy Storace</b>, eine der beliebtesten Sängerinnen Wiens.'), fig: row(PH('mg-daponte', 'klein'), PH('mg-libretto', 'klein')) },
  { h: 'Die Personen', x: p('Die Oper spielt an einem einzigen Tag im Schloss des <b>Grafen Almaviva</b> bei Sevilla in Spanien. Der Graf ist mächtig, eifersüchtig und flirtet mit jeder Frau, obwohl er verheiratet ist.', 'Seine Frau, die <b>Gräfin Rosina</b>, ist traurig, weil ihr Mann sie nicht mehr liebt. Ihr Kammerdiener <b>Figaro</b> und ihre Kammerzofe <b>Susanna</b> wollen an diesem Tag heiraten.', 'Dazu kommt der junge Page <b>Cherubino</b>, der in jede Frau verliebt ist und ständig am falschen Ort auftaucht. Gegenspieler sind der alte Doktor <b>Bartolo</b>, die Haushälterin <b>Marcellina</b> und der Musiklehrer <b>Basilio</b>, ein Klatschmaul.', 'Figaro ist ein Bariton, Susanna ein Sopran, der Graf ein Bariton, die Gräfin ein Sopran und Cherubino ein Mezzosopran – eine Hosenrolle.'), fig: works([['Graf Almaviva', 'Bariton', 'Hausherr'], ['Gräfin Rosina', 'Sopran', 'seine Frau'], ['Figaro', 'Bariton', 'Diener'], ['Susanna', 'Sopran', 'Zofe, Figaros Braut'], ['Cherubino', 'Mezzosopran', 'Page, Hosenrolle'], ['Bartolo, Marcellina, Basilio', '', 'die Gegenspieler']]) + PH('mg-storace', 'klein') },
  { h: '1. Akt: Ein Zimmer und ein Problem', x: p('Der Vorhang geht auf: Figaro misst mit einem Maßband das Zimmer aus, das der Graf dem Brautpaar geschenkt hat. Er freut sich, denn es liegt direkt neben den Zimmern von Graf und Gräfin.', 'Susanna ist weniger begeistert. Sie erklärt Figaro, warum: Der Graf will ihr näherkommen, und von diesem Zimmer aus hätte er es besonders leicht. Figaro ist empört und beschließt, den Grafen zu überlisten.', 'Dann taucht Cherubino auf. Der Graf hat ihn mit einem Mädchen erwischt und will ihn wegschicken. Als der Graf plötzlich hereinkommt, versteckt sich Cherubino hinter einem Sessel – und hört alles mit.', 'Am Ende des Aktes schickt der Graf Cherubino zum Militär. Figaro verabschiedet ihn spöttisch mit der Arie <b>„Non più andrai“</b>: Schluss mit Flirten und schönen Kleidern, jetzt geht es zum Exerzieren! Die Musik klingt wie ein Militärmarsch mit Trompeten und Pauken.'), fig: PH('mg-libretto', 'klein'), snd: [MGS.npa()], yt: [ytx('„Non più andrai“ (Royal Opera House)', 'Non più andrai Royal Opera Figaro', 'TKvjFAxXsa4')] },
  { h: 'Die Ouvertüre: ein toller Tag in vier Minuten', x: p('Die <b>Ouvertüre</b> zum Figaro gehört zu den bekanntesten Orchesterstücken überhaupt. Sie ist sehr schnell, im Tempo <b>Presto</b>, und dauert nur etwa vier Minuten.', 'Sie beginnt ganz leise: Die Streicher und Fagotte huschen in schnellen Achteln dahin, als würde jemand auf Zehenspitzen durch das Schloss schleichen. Plötzlich setzt das ganze Orchester mit Pauken und Trompeten laut ein.', 'Dieser Wechsel von leise und laut, von Flüstern und Lachen passt genau zur Oper, in der ständig jemand etwas verheimlicht und dann doch alles herauskommt.', 'Interessant: Die Ouvertüre benutzt keine einzige Melodie aus der Oper. Sie verrät nichts von der Handlung, sondern gibt nur die Stimmung vor: Jetzt wird es turbulent!'), fig: row(icon('violin', 'Streicher'), icon('horn', 'Hörner'), icon('trumpet', 'Trompeten'), icon('pauke', 'Pauken')), snd: [MGS.ouvF()], yt: [ytx('Figaro-Ouvertüre (Orchester des Royal Opera House)', 'Marriage of Figaro Overture Royal Opera House Pappano', 'aDlEAAe28WQ')] }
], [
  ['Von wem stammt das Theaterstück, nach dem Mozart den Figaro schrieb?', ['Beaumarchais', 'Schiller', 'Shakespeare']],
  ['Warum war das Theaterstück verboten?', ['Ein Diener ist darin klüger als sein adeliger Herr.', 'Es war zu lang.', 'Es enthielt keine Musik.']],
  ['Wer schrieb das Libretto zu Mozarts Figaro?', ['Lorenzo Da Ponte', 'Emanuel Schikaneder', 'Leopold Mozart']],
  ['Wann und wo war die Uraufführung?', ['1786 im Burgtheater in Wien', '1791 in Salzburg', '1875 in Paris']],
  ['In welcher Sprache ist der Figaro geschrieben?', ['Italienisch', 'Deutsch', 'Französisch']],
  ['Was wollen Figaro und Susanna an diesem Tag?', ['heiraten', 'verreisen', 'den Grafen verlassen']],
  ['Wer ist Cherubino?', ['ein junger, verliebter Page', 'der Graf', 'Figaros Vater']],
  ['Was macht Figaro am Anfang der Oper?', ['Er misst das Zimmer aus.', 'Er singt im Chor.', 'Er schläft.']],
  ['Wohin schickt der Graf Cherubino?', ['zum Militär', 'nach Wien', 'in die Schule']],
  ['Wie beginnt die Figaro-Ouvertüre?', ['ganz leise und schnell', 'laut mit Trommelwirbel', 'langsam und traurig']],
  { q: 'Hör zu: Wie klingt „Non più andrai“?', snd: MGS.npa('Anhören'), o: ['wie ein Militärmarsch', 'wie ein Wiegenlied'], a: 0, w: 'Figaro schickt Cherubino zum Militär – die Musik marschiert mit.' }
], [['Beaumarchais', 'Theaterstück'], ['Da Ponte', 'Libretto'], ['Mozart', 'Musik']]);
EXF.lg45 = () => [
  [X.do('Stellt euch vor, ein Schüler wäre klüger als der Direktor und würde ihn vor allen austricksen. Wäre das heute lustig oder frech? Warum war so etwas 1778 gefährlich? Diskutiert.')],
  [X.drill('Wer gehört zum Figaro?', () => { const L = [['schrieb die Musik', 'Mozart'], ['schrieb den Text', 'Da Ponte'], ['schrieb das Theaterstück', 'Beaumarchais'], ['sang die erste Susanna', 'Nancy Storace']], i = rnd(4); return { q: 'Wer ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][1] + '.' }; }, 4)],
  [X.drill('Stimme und Rolle', () => { const L = [['Figaro', 'Bariton'], ['Susanna', 'Sopran'], ['Cherubino', 'Mezzosopran (Hosenrolle)']], i = rnd(3); return { q: 'Welche Stimme singt ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][0] + ': ' + L[i][1] + '.' }; }, 3), X.do('Zeichnet eine Personenkarte wie bei einer Serie: Wer liebt wen, wer ist eifersüchtig, wer plant etwas gegen wen? Verbindet die Namen mit Pfeilen.')],
  [X.tap('Marschiert wie Cherubino beim Militär: Klatscht den Marsch-Rhythmus von „Non più andrai“ mit (kurz – kurz – lang).', 120, [0, 0.5, 1, 2, 2.5, 3], { bg: MGS.npa('') }), HA('„Non più andrai“', MGS.npa('Anhören'), [['Welche Instrumente geben der Arie den Militär-Charakter?', ['Trompeten und Pauken', 'Harfe und Flöte'], 'Trompeten und Pauken klingen nach Soldaten.'], ['Welche Stimme singt Figaro?', ['Bariton', 'Sopran'], 'Figaro ist ein Bariton.']])],
  [HA('Die Figaro-Ouvertüre', MGS.ouvF('Anhören'), [['Wie ist das Tempo?', ['sehr schnell (Presto)', 'sehr langsam (Largo)'], 'Presto heißt sehr schnell.'], ['Was passiert nach dem leisen Anfang?', ['Das ganze Orchester spielt plötzlich laut.', 'Die Musik hört auf.'], 'Leise – laut: Das passt zur turbulenten Handlung.']]), X.do('Bewegt euch zur Ouvertüre (Video oder Hörbeispiel): Bei leiser Musik schleicht ihr auf Zehenspitzen, bei lauter Musik bleibt ihr stehen und macht eine große Geste.')]
];

ML('lg46', () => [
  { h: '2. Akt: Die traurige Gräfin und ein Liebeslied', x: p('Der zweite Akt beginnt im Zimmer der <b>Gräfin</b>. Sie singt eine traurige, langsame Arie: Sie bittet den Liebesgott, ihr die Liebe ihres Mannes zurückzugeben.', 'Figaro, Susanna und die Gräfin schmieden einen Plan: Sie wollen den Grafen eifersüchtig machen und ihm eine Lehre erteilen. Dafür soll Cherubino als Mädchen verkleidet werden.', 'Vorher singt Cherubino der Gräfin ein Lied vor, das er selbst gedichtet hat: <b>„Voi che sapete“</b> – „Ihr, die ihr wisst, was Liebe ist“. Er beschreibt darin, wie verwirrend Verliebtsein ist: Mal friert er, mal glüht er, und er weiß selbst nicht, was mit ihm los ist.', 'Die Melodie ist schlicht und schön, begleitet von gezupften Streichern wie von einer Gitarre. Hier spielt Susanna in der Handlung tatsächlich Gitarre.'), fig: facts(['Gräfin: traurig, sehnt sich nach Liebe', 'Plan: den Grafen eifersüchtig machen', 'Cherubino: „Voi che sapete“', 'Begleitung: gezupfte Streicher (pizzicato)']), snd: [MGS.voi()], yt: [ytx('„Voi che sapete“ (Royal Opera House)', 'Voi che sapete Royal Opera', '1nRObrCLKNs')] },
  { h: 'Ein Sprung aus dem Fenster', x: p('Mitten in der Verkleidung klopft der Graf an die Tür. Schnell versteckt sich Cherubino in einem Nebenzimmer. Der Graf hört Geräusche und wird misstrauisch: Wer ist da drin?', 'Er holt Werkzeug, um die Tür aufzubrechen. In der Zwischenzeit springt Cherubino aus dem Fenster in den Garten, und Susanna schlüpft an seiner Stelle in das Zimmer. Als der Graf die Tür öffnet, kommt nur Susanna heraus – der Graf steht blamiert da.', 'Doch dann beschwert sich der Gärtner Antonio, jemand sei in seine Blumen gesprungen. Figaro behauptet frech, er sei es selbst gewesen. Immer mehr Personen stürmen herein, alle reden durcheinander.', 'Mozart macht daraus ein riesiges <b>Finale</b>: Es beginnt mit zwei Sängern und endet mit sieben, die gleichzeitig verschiedene Dinge singen. Jeder hat eigene Gefühle, und trotzdem passt alles zusammen. Das konnte so nur Musik, nicht das gesprochene Theater.'), fig: parts([['2 Stimmen', 'Graf und Gräfin'], ['3', '+ Susanna'], ['4', '+ Figaro'], ['5', '+ Antonio'], ['7', '+ Marcellina, Bartolo, Basilio']]), snd: [MGS.wirr()] },
  { h: '3. und 4. Akt: Überraschungen in der Nacht', x: p('Im dritten Akt kommt eine große Überraschung ans Licht: Marcellina, die Figaro eigentlich zur Ehe zwingen wollte, ist in Wahrheit seine <b>Mutter</b>, und Doktor Bartolo ist sein <b>Vater</b>! Figaro war als Baby entführt worden. Statt Streit gibt es nun ein fröhliches Familienfest.', 'Die Gräfin und Susanna denken sich einen neuen Trick aus. Gemeinsam schreiben sie in einem zarten Duett einen Brief, mit dem Susanna den Grafen nachts in den Garten bestellt.', 'Im vierten Akt ist es dunkel im Schlossgarten. Die Gräfin und Susanna haben die Kleider getauscht. Der Graf macht der vermeintlichen Susanna den Hof – und merkt nicht, dass es seine eigene Frau ist.', 'Auch Figaro wird eifersüchtig, weil er glaubt, Susanna betrüge ihn. Im Dunkeln verwechseln alle alle, bis es zum großen Knall kommt.'), fig: facts(['Marcellina und Bartolo sind Figaros Eltern', 'Briefduett: Gräfin und Susanna', 'Nacht im Garten, Kleidertausch', 'Der Graf wird ertappt']) },
  { h: '„Contessa, perdono“: Der Graf bittet um Verzeihung', x: p('Plötzlich zündet jemand Lichter an. Der Graf erkennt, dass er die ganze Zeit seiner eigenen Frau Liebesworte gesagt hat. Er ist entlarvt vor allen Leuten.', 'Nun geschieht etwas Besonderes: Der mächtige Graf kniet vor seiner Frau nieder und singt <b>„Contessa, perdono“</b> – „Gräfin, verzeih mir“. Die Musik wird mit einem Mal langsam, still und feierlich.', 'Die Gräfin verzeiht ihm mit einer einfachen, großen Melodie, und alle anderen stimmen ein wie ein Chor. Nach all dem Chaos klingt das fast wie ein Gebet.', 'Danach bricht noch einmal Freude aus, und die Oper endet schnell und fröhlich: Dieser „tolle Tag“ ist vorbei, und Figaro und Susanna können endlich Hochzeit feiern.'), fig: row(icon('voice', 'Graf'), icon('voice', 'Gräfin'), icon('voice', 'alle')), snd: [MGS.perdono()] },
  { h: 'Warum Figaro bis heute begeistert', x: p('In Wien war der Figaro ein Erfolg, aber nicht für lange. In <b>Prag</b> dagegen wurde er bejubelt: Man pfiff die Melodien auf der Straße und tanzte in den Ballsälen danach. Daraufhin bestellte Prag bei Mozart eine neue Oper, den „Don Giovanni“.', 'Heute ist „Die Hochzeit des Figaro“ eine der meistgespielten Opern der Welt. Sie wird in jeder Saison an Dutzenden Opernhäusern aufgeführt, auch in München und an vielen Theatern in Bayern.', 'Die Themen sind immer noch aktuell: Darf jemand seine Macht ausnutzen, nur weil er der Chef ist? Wie geht man mit Eifersucht um? Und kann man nach einem großen Fehler wirklich verzeihen?', 'Mozart zeigt alle Figuren als echte Menschen mit Stärken und Schwächen. Gerade der Diener und die Zofe sind die heimlichen Heldinnen und Helden der Geschichte.'), fig: tiles([['⚖️', 'Macht und Gerechtigkeit'], ['💘', 'Liebe und Eifersucht'], ['🙏', 'Verzeihen'], ['😂', 'Komik und Verwechslung']]) }
], [
  ['Worüber singt die Gräfin zu Beginn des 2. Aktes?', ['über die verlorene Liebe ihres Mannes', 'über ihren Urlaub', 'über Cherubinos Militärdienst']],
  ['Was beschreibt Cherubino in „Voi che sapete“?', ['wie verwirrend Verliebtsein ist', 'wie man eine Schlacht gewinnt', 'wie man ein Zimmer ausmisst']],
  ['Wie entkommt Cherubino dem Grafen im 2. Akt?', ['Er springt aus dem Fenster.', 'Er versteckt sich im Schrank des Grafen.', 'Er fährt mit der Kutsche weg.']],
  ['Was ist besonders am Finale des 2. Aktes?', ['Es beginnt mit zwei und endet mit sieben Sängern.', 'Es wird nur gesprochen.', 'Nur das Orchester spielt.']],
  ['Welche Überraschung bringt der 3. Akt?', ['Marcellina und Bartolo sind Figaros Eltern.', 'Figaro ist ein Prinz.', 'Die Gräfin ist Susannas Schwester.']],
  ['Was tauschen Gräfin und Susanna im 4. Akt?', ['ihre Kleider', 'ihre Zimmer', 'ihre Männer']],
  ['Was singt der Graf am Ende?', ['„Contessa, perdono“ – Gräfin, verzeih mir', '„Non più andrai“', '„Voi che sapete“']],
  ['Wie klingt die Musik bei der Bitte um Verzeihung?', ['langsam, still und feierlich', 'laut und wild', 'wie ein Marsch']],
  ['In welcher Stadt wurde der Figaro besonders bejubelt?', ['Prag', 'Paris', 'London']],
  ['Was bestellte Prag danach bei Mozart?', ['die Oper „Don Giovanni“', 'eine Sinfonie', 'ein Requiem']],
  { q: 'Hör zu: Wie viele Stimmen singen am Ende des Ausschnitts gleichzeitig?', snd: MGS.wirr('Anhören'), o: ['fünf', 'eine'], a: 0, w: 'Es kommen immer mehr Stimmen dazu – wie in Mozarts großen Finales.' }
], [['Voi che sapete', 'Cherubinos Liebeslied'], ['Finale', 'viele singen gleichzeitig'], ['Contessa, perdono', 'Bitte um Verzeihung']]);
EXF.lg46 = () => [
  [HA('„Voi che sapete“', MGS.voi('Anhören'), [['Wie werden die Streicher hier gespielt?', ['gezupft (pizzicato)', 'mit dem Bogen gestrichen'], 'Gezupfte Streicher klingen wie eine Gitarre.'], ['Welche Stimmung hat das Lied?', ['zart und verliebt', 'wütend und laut'], 'Cherubino singt verliebt und etwas schüchtern.']]), X.do('Schreibt in vier Zeilen, wie sich Verliebtsein anfühlt – so wie Cherubino: mit Gegensätzen wie „Mal friere ich, mal glühe ich“.')],
  [X.do('Probiert es selbst: Fünf Kinder sprechen gleichzeitig je einen eigenen Satz (Graf: „Wer ist da drin?“, Gräfin: „Niemand!“, Susanna: „Ich war’s!“ …). Versteht man noch etwas? Jetzt sprecht ihr im gleichen Rhythmus nach einem Takt – klingt es besser?'), HA('Das große Ensemble', MGS.wirr('Anhören'), [['Was passiert im Verlauf?', ['Es kommen immer mehr Stimmen dazu.', 'Es werden immer weniger Stimmen.'], 'Wie im Finale des 2. Aktes: Stimme um Stimme kommt dazu.'], ['Wie heißt das große Schlussstück eines Aktes?', ['Finale', 'Ouvertüre'], 'Das Finale beendet einen Akt.']])],
  [X.drill('Was passiert wann?', () => { const L = [['Figaro misst das Zimmer aus', '1. Akt'], ['Cherubino springt aus dem Fenster', '2. Akt'], ['Figaro findet seine Eltern', '3. Akt'], ['Nacht im Garten mit Kleidertausch', '4. Akt']], i = rnd(4); return { q: L[i][0] + ': In welchem Akt?', o: L.map(x => x[1]), a: i, w: L[i][1] + '.' }; }, 4), X.do('Spielt den Kleidertausch als Standbild: Zwei verkleiden sich mit Tüchern, einer spielt den Grafen, der im Dunkeln die Falsche anspricht. Die anderen raten, was gerade passiert.')],
  [HA('„Contessa, perdono“', MGS.perdono('Anhören'), [['Wie ist das Tempo hier?', ['langsam', 'sehr schnell'], 'Nach dem Chaos wird die Musik plötzlich langsam und feierlich.'], ['Wer stimmt am Ende mit ein?', ['alle wie ein Chor', 'niemand'], 'Alle singen gemeinsam – Versöhnung.']]), X.echo(SQ('Contessa, perdono', 'voice', MGM.perd, 54), 'Sing die Bitte um Verzeihung nach: ruhig, mit langen Tönen.', 'Atme vor jedem Bogen tief ein.')],
  [X.do('Diskutiert: Hätte die Gräfin dem Grafen verzeihen sollen? Was würdet ihr tun? Schreibt drei Gründe dafür und drei dagegen.'), X.do('Plant einen Opernbesuch oder schaut gemeinsam eine Szene aus dem Figaro (Video). Notiert: Welche Figur gefällt euch am besten und warum?')]
];

ML('lg47', () => [
  { h: 'Georges Bizet: ein kurzes Leben', x: p('<b>Georges Bizet</b> wurde 1838 in <b>Paris</b> geboren. Sein Vater war Gesangslehrer, seine Mutter spielte Klavier. Schon mit neun Jahren durfte er am berühmten Pariser <b>Konservatorium</b> studieren, der wichtigsten Musikschule Frankreichs.', 'Er war ein glänzender Pianist und gewann mit 19 Jahren den <b>Rompreis</b>, einen der wichtigsten Preise für junge Komponisten. Damit durfte er drei Jahre in Italien leben und komponieren.', 'Zurück in Paris hatte er es schwer. Er schrieb Opern, Klavierstücke und Orchestermusik, aber der große Erfolg blieb lange aus. Um Geld zu verdienen, gab er Klavierunterricht und bearbeitete Werke anderer Komponisten.', 'Sein Meisterwerk „Carmen“ erlebte er nur kurz: Er starb im Juni <b>1875</b>, nur drei Monate nach der Uraufführung, mit 36 Jahren. Er ahnte nicht, dass seine Oper einmal die berühmteste der Welt werden würde.'), fig: row(PH('mg-bizet', 'klein'), life([['1838', 'geboren in Paris'], ['1848', 'Konservatorium mit 9'], ['1857', 'Rompreis'], ['1875', 'Carmen, Tod mit 36']])) },
  { h: 'Ein Skandal in Paris', x: p('Die Geschichte stammt aus einer Erzählung des französischen Schriftstellers <b>Prosper Mérimée</b>. Die Textdichter Meilhac und Halévy machten daraus ein Libretto.', '„Carmen“ wurde für die <b>Opéra-Comique</b> in Paris geschrieben. Dort gab es zwischen den Musikstücken <b>gesprochene Dialoge</b>, und normalerweise sahen sich dort ganze Familien harmlose, fröhliche Stücke an. Oft endeten sie mit einer Hochzeit.', 'Carmen war ganz anders: Auf der Bühne standen Arbeiterinnen, die rauchten und sich prügelten, Schmuggler und eine Frau, die sich von keinem Mann etwas sagen ließ. Am Ende stirbt die Heldin auf offener Bühne.', 'Bei der Uraufführung am <b>3. März 1875</b> war das Publikum schockiert. Kritiker nannten die Oper unanständig. Die erste Carmen sang <b>Célestine Galli-Marié</b>, die die Rolle mit großem Mut spielte.'), fig: row(PH('mg-carmen-plakat', 'klein'), PH('mg-galli', 'klein')) },
  { h: 'Sevilla: Tabakfabrik und Soldaten', x: p('Die Oper spielt in <b>Sevilla</b> in Südspanien, um 1820. Der erste Akt zeigt einen Platz zwischen einer Kaserne und der riesigen <b>Tabakfabrik</b>, in der Hunderte Frauen Zigarren drehten. Das Gebäude steht heute noch und gehört zur Universität.', 'Auf dem Platz langweilen sich die Soldaten. Eine Gruppe <b>Kinder</b> marschiert hinter der Wachablösung her und spielt Soldat – ein lustiger <b>Kinderchor</b>, den an vielen Opernhäusern Kinderchöre singen.', 'Dann läutet die Mittagsglocke, und die Arbeiterinnen kommen aus der Fabrik. Alle Männer warten nur auf eine: <b>Carmen</b>. Sie ist eine Romni, also aus der Volksgruppe, die man damals abwertend „Zigeuner“ nannte, und sie ist stolz, frei und selbstbewusst.', 'Bizet war nie in Spanien, aber er sammelte spanische Melodien und Rhythmen und baute sie in seine Musik ein. So klingt Carmen wie Spanien, obwohl die Oper in Paris entstand.'), fig: row(PH('mg-tabakfabrik'), PH('mg-cigarreras')) },
  { h: 'Die Personen', x: p('<b>Carmen</b> (Mezzosopran) ist die Hauptfigur. Sie will frei sein und lieben, wen sie will. Wenn sie jemanden nicht mehr liebt, sagt sie es offen.', '<b>Don José</b> (Tenor) ist ein ordentlicher, pflichtbewusster Soldat aus einem Dorf im Norden. Seine Mutter möchte, dass er <b>Micaëla</b> heiratet, ein liebes Mädchen aus seinem Dorf.', '<b>Micaëla</b> (Sopran) ist das Gegenteil von Carmen: sanft, treu und brav. Sie bringt José Briefe und Grüße von seiner Mutter.', '<b>Escamillo</b> (Bariton) ist ein berühmter <b>Torero</b>, also ein Stierkämpfer. Er ist ein Star, den alle bewundern, und er verliebt sich in Carmen. Zwischen José und Escamillo entsteht eine gefährliche Eifersucht.'), fig: works([['Carmen', 'Mezzosopran', 'frei und stolz'], ['Don José', 'Tenor', 'Soldat'], ['Micaëla', 'Sopran', 'Mädchen aus Josés Dorf'], ['Escamillo', 'Bariton', 'Torero']]) },
  { h: 'Die Habanera: Liebe ist ein wilder Vogel', x: p('Carmens erste Arie heißt <b>Habanera</b>. Eine Habanera ist ein Tanz aus <b>Havanna</b> auf Kuba, der nach Spanien gekommen war. Typisch ist der Rhythmus im Bass: <b>lang – kurz – kurz – kurz</b>, also punktierte Achtel, Sechzehntel und zwei Achtel.', 'Carmen singt, die Liebe sei wie ein wilder, rebellischer Vogel, den niemand zähmen kann. Wer sie ruft, zu dem kommt sie nicht. Wer sie nicht will, dem fliegt sie zu.', 'Die Melodie rutscht <b>chromatisch</b> abwärts, also in lauter Halbtonschritten, wie eine Schlange, die sich windet. Das klingt verführerisch und ein bisschen gefährlich. Der Chor antwortet immer wieder mit dem Wort „Prends garde à toi!“ – „Nimm dich in Acht!“.', 'Am Ende der Habanera wirft Carmen Don José eine Blume zu. José, der sie gar nicht beachten wollte, kann sie von da an nicht mehr vergessen. Bizet hat übrigens die Melodie einem spanischen Lied nachgebildet, das er für ein Volkslied hielt.'), fig: parts([['lang', 'punktierte Achtel'], ['kurz', 'Sechzehntel'], ['kurz', 'Achtel'], ['kurz', 'Achtel']]), snd: [MGS.habRh(), MGS.habanera()], yt: [ytx('Habanera (Royal Opera House)', 'Carmen Habanera Royal Opera', 'IzsbN1BXvao')] }
], [
  ['Wann und wo wurde Georges Bizet geboren?', ['1838 in Paris', '1756 in Salzburg', '1813 in Leipzig']],
  ['Wie alt war Bizet, als er am Konservatorium anfing?', ['neun Jahre', '18 Jahre', '30 Jahre']],
  ['Wann starb Bizet?', ['drei Monate nach der Uraufführung von Carmen', 'vor der Uraufführung', '50 Jahre später']],
  ['Warum war Carmen ein Skandal?', ['Arbeiterinnen, Schmuggler und ein tödliches Ende auf der Bühne', 'Es gab keine Musik.', 'Sie dauerte zehn Stunden.']],
  ['Was gab es an der Opéra-Comique zwischen den Musikstücken?', ['gesprochene Dialoge', 'Werbung', 'Tänze ohne Musik']],
  ['Wo spielt Carmen?', ['in Sevilla in Spanien', 'in Wien', 'in Paris']],
  ['Wo arbeitet Carmen?', ['in der Tabakfabrik', 'in einer Bäckerei', 'im Schloss des Grafen']],
  ['Welche Stimme singt Carmen?', ['Mezzosopran', 'Bass', 'Tenor']],
  ['Woher kommt der Tanz Habanera?', ['aus Havanna auf Kuba', 'aus Wien', 'aus Schottland']],
  ['Womit vergleicht Carmen die Liebe?', ['mit einem wilden Vogel', 'mit einem ruhigen See', 'mit einem alten Haus']],
  { q: 'Hör zu: Welcher Rhythmus ist das?', snd: MGS.habRh('Anhören'), o: ['Habanera: lang – kurz – kurz – kurz', 'Marsch: kurz – kurz – lang'], a: 0, w: 'Punktierte Achtel, Sechzehntel, zwei Achtel – der Habanera-Rhythmus.' }
], [['Bizet', 'Komponist'], ['Mérimée', 'Erzählung'], ['Habanera', 'Tanz aus Kuba']]);
EXF.lg47 = () => [
  [X.do('Erstellt einen Zeitstrahl: Bizet (1838–1875) und Mozart (1756–1791). Wie viele Jahre liegen zwischen dem „Figaro“ (1786) und „Carmen“ (1875)? Wer von beiden wurde älter?'), X.drill('Bizets Leben: Was stimmt?', () => { const L = [['Geburtsstadt', 'Paris'], ['Alter beim Studienbeginn', '9 Jahre'], ['Preis mit 19', 'Rompreis'], ['Alter beim Tod', '36 Jahre']], i = rnd(4); return { q: L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][1] + '.' }; }, 4)],
  [X.drill('Opéra-Comique: was war dort üblich und was war neu bei Carmen?', () => { const L = [['gesprochene Dialoge', 'üblich'], ['fröhliches Ende mit Hochzeit', 'üblich'], ['Heldin stirbt auf der Bühne', 'neu bei Carmen'], ['rauchende Arbeiterinnen', 'neu bei Carmen']], i = rnd(4); return { q: L[i][0] + ':', o: ['üblich', 'neu bei Carmen'], a: L[i][1] === 'üblich' ? 0 : 1, w: L[i][1] + '.' }; }, 4)],
  [X.tap('Marschiert wie der Kinderchor hinter der Wachablösung: Stampft im Gleichschritt und klatscht auf jede vierte Zählzeit.', 112, [3, 7, 11, 15]), X.do('Sucht Sevilla auf einer Karte. Wie weit ist es von dort nach Paris, wo Bizet lebte? Findet ihr noch andere Opern, die in Sevilla spielen? (Tipp: Figaro!)')],
  [X.drill('Stimme und Figur in Carmen', () => { const L = [['Carmen', 'Mezzosopran'], ['Don José', 'Tenor'], ['Micaëla', 'Sopran'], ['Escamillo', 'Bariton']], i = rnd(4); return { q: 'Welche Stimme singt ' + L[i][0] + '?', o: L.map(x => x[1]), a: i, w: L[i][0] + ': ' + L[i][1] + '.' }; }, 4)],
  [X.tap('Patsch den Habanera-Rhythmus auf die Oberschenkel: lang – kurz – kurz – kurz (punktierte Achtel, Sechzehntel, zwei Achtel).', 144, [0, 1.5, 2, 3, 4, 5.5, 6, 7], { bg: MGS.habanera(''), snd: 'handtrommel' }), HA('Die Habanera', MGS.habanera('Anhören'), [['Wie bewegt sich die Melodie am Anfang?', ['chromatisch abwärts in Halbtönen', 'in großen Sprüngen aufwärts'], 'Die Melodie rutscht Halbton für Halbton nach unten.'], ['Welches Instrument spielt hier den Habanera-Rhythmus?', ['das Cello im Bass', 'die Trompete'], 'Der Bass wiederholt den Rhythmus wie ein Ostinato.']]), X.echo(SQ('Habanera', 'voice', MGM.habM, 72), 'Sing den Anfang der Habanera nach: Halbton für Halbton abwärts.', 'Gleite ganz langsam nach unten.')]
];

ML('lg48', () => [
  { h: 'Die Seguidilla: José lässt Carmen fliehen', x: p('In der Tabakfabrik gibt es Streit, und Carmen verletzt eine Kollegin mit einem Messer. Don José soll sie ins Gefängnis bringen und bindet ihr die Hände.', 'Carmen singt ihm nun eine <b>Seguidilla</b> vor, ein spanisches Tanzlied im schnellen Dreiertakt mit Kastagnetten-Klang. Sie lädt ihn ein, mit ihr in die Schenke ihres Freundes Lillas Pastia zu gehen, um zu tanzen.', 'José kann nicht widerstehen. Er lockert den Strick, und Carmen stößt ihn um und flieht. Zur Strafe kommt José selbst ins Gefängnis.', 'Hier beginnt sein Absturz: Für Carmen gibt er Stück für Stück alles auf, was ihm wichtig war – seine Pflicht, seine Ehre und seine Familie.'), fig: row(icon('guitar', 'Gitarre'), icon('voice', 'Carmen')), snd: [MGS.segu()] },
  { h: '2. Akt: Der Torero kommt', x: p('Der zweite Akt spielt in der <b>Schenke</b> von Lillas Pastia. Carmen und ihre Freundinnen tanzen und singen. Da kommt der gefeierte Stierkämpfer <b>Escamillo</b> mit seinen Anhängern herein.', 'Er singt das berühmte <b>Torerolied</b> („Votre toast“). Er erzählt, wie die Menge in der Arena jubelt und tobt, wenn er mit dem Stier kämpft. Der Refrain „Toréador, en garde!“ ist ein kraftvoller Marsch, den fast jeder kennt.', 'Escamillo verliebt sich sofort in Carmen, doch sie wartet auf José, der gerade aus dem Gefängnis entlassen wurde. Als José zurück in die Kaserne muss, verspottet Carmen ihn.', 'Er singt ihr seine leidenschaftliche <b>Blumenarie</b>: Im Gefängnis hat er die Blume aufbewahrt, die sie ihm zugeworfen hatte. Nach einem Streit mit seinem Vorgesetzten muss José fliehen und schließt sich den <b>Schmugglern</b> an.'), fig: facts(['Escamillo: Torerolied „Toréador, en garde!“', 'José: Blumenarie', 'José wird Schmuggler']), snd: [MGS.torero()], yt: [ytx('Torerolied (Royal Opera House)', 'Carmen Toreador Song Royal Opera', 'Vr8sc4EjsTQ')] },
  { h: '3. Akt: Die Karten lügen nicht', x: p('Der dritte Akt spielt nachts in den Bergen bei den Schmugglern. Carmen hat genug von José, der eifersüchtig und unglücklich ist. Ihre Liebe ist erloschen.', 'Die Frauen legen <b>Karten</b>, um die Zukunft zu lesen. Ihre Freundinnen sehen Reichtum und Liebe. Carmen aber zieht immer wieder dieselbe Karte: den <b>Tod</b> – zuerst für sie, dann für José. Sie nimmt es ruhig hin.', 'Hier erklingt das <b>Schicksalsmotiv</b>, das schon im Vorspiel der Oper zu hören war. Es enthält eine <b>übermäßige Sekunde</b>, einen Abstand, der nach Spanien und dem Orient klingt, und darunter zittern die Streicher im Tremolo.', 'Micaëla kommt in die Berge und bittet José, zu seiner sterbenden Mutter zurückzukehren. José geht mit, droht Carmen aber, dass sie sich wiedersehen werden.'), fig: tiles([['🃏', 'Kartenlegen'], ['💀', 'Todeskarte'], ['🏔️', 'Schmuggler in den Bergen'], ['✉️', 'Micaëla bringt Nachricht']]), snd: [MGS.fate()] },
  { h: '4. Akt: Vor der Stierkampfarena', x: p('Der letzte Akt spielt vor der <b>Stierkampfarena</b> von Sevilla. Die Menschen feiern, und mit einem prächtigen <b>Marsch</b> ziehen die Stierkämpfer ein. Carmen kommt an Escamillos Arm, sie ist jetzt mit ihm zusammen.', 'Ihre Freundinnen warnen sie: José ist da und versteckt sich in der Menge. Carmen bleibt trotzdem. Sie hat keine Angst und will sich nicht verstecken.', 'José fleht sie an, zu ihm zurückzukommen. Carmen sagt klar Nein: Sie liebt ihn nicht mehr, und sie bleibt frei. Sie wirft ihm sogar den Ring zurück, den er ihr geschenkt hatte.', 'Während drinnen die Menge Escamillos Sieg bejubelt, ersticht José Carmen draußen vor der Arena. Dann wird er verhaftet. Die Musik des Jubels und die Tragödie prallen direkt aufeinander – ein erschütterndes Ende.'), fig: PH('mg-maestranza'), snd: [MGS.marsch()] },
  { h: 'Carmen heute', x: p('Was 1875 ein Skandal war, ist heute die vielleicht <b>meistgespielte Oper der Welt</b>. Kurz nach Bizets Tod wurde sie in Wien ein großer Erfolg, danach eroberte sie alle Opernhäuser.', 'Ihre Melodien begegnen dir überall: in Filmen, in der Werbung, in Zeichentrickserien und im Fußballstadion, wo Fans das Torerolied singen. Es gibt Carmen auch als Ballett, als Musical („Carmen Jones“) und in vielen Filmen.', 'Heute sehen viele in Carmen eine Frau, die für ihre <b>Freiheit</b> einsteht und sich nicht besitzen lässt. Die Oper zeigt aber auch, wohin <b>Eifersucht</b> und Besitzdenken führen können: zu Gewalt.', 'So stellt Carmen Fragen, die immer noch wichtig sind: Darf ein Mensch über einen anderen bestimmen? Was ist echte Liebe? Und wie gehen wir mit Menschen um, die anders leben als die Mehrheit?'), fig: tiles([['🎬', 'Filme'], ['📺', 'Werbung'], ['⚽', 'Fußballstadion'], ['🩰', 'Ballett'], ['🎭', 'Musical']]) }
], [
  ['Was ist eine Seguidilla?', ['ein spanisches Tanzlied im Dreiertakt', 'ein Militärmarsch', 'ein Kirchenlied']],
  ['Warum kommt José ins Gefängnis?', ['Er hat Carmen fliehen lassen.', 'Er hat gestohlen.', 'Er hat den Grafen beleidigt.']],
  ['Wer ist Escamillo?', ['ein berühmter Torero', 'Josés Bruder', 'der Fabrikbesitzer']],
  ['Was erzählt das Torerolied?', ['vom Jubel in der Stierkampfarena', 'vom Heimweh nach dem Dorf', 'von der Arbeit in der Fabrik']],
  ['Was hat José im Gefängnis aufbewahrt?', ['die Blume von Carmen', 'einen Brief des Kaisers', 'ein Messer']],
  ['Welche Karte zieht Carmen beim Kartenlegen?', ['den Tod', 'die Hochzeit', 'den Reichtum']],
  ['Welcher Abstand macht das Schicksalsmotiv so besonders?', ['die übermäßige Sekunde', 'die reine Oktave', 'die große Terz']],
  ['Wo spielt der 4. Akt?', ['vor der Stierkampfarena', 'in der Tabakfabrik', 'in den Bergen']],
  ['Was antwortet Carmen José am Ende?', ['Sie liebt ihn nicht mehr und bleibt frei.', 'Sie kommt zu ihm zurück.', 'Sie heiratet Micaëla.']],
  ['Wo hört man das Torerolied heute oft?', ['im Fußballstadion', 'nur in der Kirche', 'nirgends mehr']],
  { q: 'Hör zu: Welches Stück aus Carmen ist das?', snd: MGS.torero('Anhören'), o: ['das Torerolied', 'die Habanera'], a: 0, w: 'Kräftiger Marsch-Refrain – das Torerolied „Toréador, en garde!“.' }
], [['Seguidilla', 'Tanzlied im Dreiertakt'], ['Torerolied', 'Escamillos Auftritt'], ['Schicksalsmotiv', 'übermäßige Sekunde']]);
EXF.lg48 = () => [
  [X.tap('Klatscht den schnellen Dreiertakt der Seguidilla: betont die Eins – EINS zwei drei, EINS zwei drei.', 132, [0, 3, 6, 9, 12, 15], { bg: MGS.segu('') }), X.do('Bastelt Kastagnetten aus zwei Kronkorken oder Flaschendeckeln und einem Gummiband. Spielt damit zur Seguidilla den Rhythmus mit.')],
  [X.tap('Klatscht den Marsch-Refrain des Torerolieds mit: „To-re-a-dor, en gar-de!“', 104, [0, 0.75, 1, 2, 3, 3.5, 3.75, 4]), HA('Das Torerolied', MGS.torero('Anhören'), [['Welchen Charakter hat der Refrain?', ['stolz und kraftvoll wie ein Marsch', 'traurig und leise'], 'Escamillo ist ein selbstbewusster Star.'], ['Welche Stimme singt Escamillo?', ['Bariton', 'Sopran'], 'Escamillo ist ein Bariton.']]), X.echo(SQ('Toréador, en garde', 'voice', MGM.tor, 104), 'Sing den Refrain des Torerolieds nach: kräftig und stolz.', 'Stell dich aufrecht hin wie ein Torero.')],
  [HA('Das Schicksalsmotiv', MGS.fate('Anhören'), [['Was spielen die hohen Streicher?', ['ein zitterndes Tremolo', 'eine fröhliche Melodie'], 'Das Tremolo erzeugt Spannung und Angst.'], ['Welche Stimmung hat das Motiv?', ['düster und bedrohlich', 'lustig und leicht'], 'Das Motiv kündigt Carmens Tod an.']]), X.key('Spiel das Schicksalsmotiv: d – es – fis – g – a. Zwischen es und fis liegt die übermäßige Sekunde!', [{ lab: 'd', ms: [62] }, { lab: 'es', ms: [63] }, { lab: 'fis', ms: [66] }, { lab: 'g', ms: [67] }, { lab: 'a', ms: [69] }], 60, 72)],
  [HA('Der Marsch vor der Arena', MGS.marsch('Anhören'), [['Was passiert zu dieser Musik?', ['Die Stierkämpfer ziehen festlich ein.', 'Carmen schläft.'], 'Ein prächtiger Einzugsmarsch.'], ['Wie passt die Musik zum tragischen Ende?', ['Der Jubel draußen steht im Gegensatz zum Mord.', 'Gar nicht, sie ist auch traurig.'], 'Bizet stellt Jubel und Tragödie direkt gegeneinander.']]), X.do('Schreibt eine Zeitungsmeldung über den 4. Akt („Tragödie vor der Arena in Sevilla“) mit Überschrift, wer, was, wann, wo, warum.')],
  [X.drill('Figaro oder Carmen?', () => { const L = [['Cherubino', 'Figaro'], ['Escamillo', 'Carmen'], ['Habanera', 'Carmen'], ['„Contessa, perdono“', 'Figaro'], ['Tabakfabrik', 'Carmen'], ['Gräfin Rosina', 'Figaro']], i = rnd(6); return { q: L[i][0] + ': Aus welcher Oper?', o: ['Figaro', 'Carmen'], a: L[i][1] === 'Figaro' ? 0 : 1, w: L[i][1] + '.' }; }, 6), X.do('Sammelt in der Klasse: Wo habt ihr schon Musik aus Carmen gehört (Film, Werbung, Stadion, Handy-Spiel)? Sucht Beispiele und stellt sie vor.')]
];
REVIEW.wg12 = { sum: () => [['Oper', 'Gesamtkunstwerk aus Musik, Text, Schauspiel, Bühne, Kostüm, Licht. Erfunden um 1600 in Italien. Libretto = Text. Ouvertüre, Rezitativ (erzählt), Arie (Gefühle), Duett/Ensemble, Chor, Finale. Stimmen: Sopran, Mezzo, Alt, Tenor, Bariton, Bass; Hosenrolle.'], ['Figaro: Entstehung', 'Theaterstück von Beaumarchais (verboten), Libretto Da Ponte, Musik Mozart. Uraufführung 1. Mai 1786, Burgtheater Wien. Italienisch: „Le nozze di Figaro“. Ein toller Tag im Schloss des Grafen Almaviva.'], ['Figaro: Handlung', 'Figaro und Susanna wollen heiraten, der Graf stellt Susanna nach. Cherubino („Non più andrai“, „Voi che sapete“). Finale 2. Akt: 2 → 7 Stimmen. Marcellina und Bartolo = Figaros Eltern. Nacht im Garten, Kleidertausch. „Contessa, perdono“. Riesenerfolg in Prag.'], ['Carmen', 'Georges Bizet (1838–1875), Uraufführung 3.3.1875 Opéra-Comique Paris, Skandal; Bizet starb 3 Monate später. Sevilla, Tabakfabrik. Carmen (Mezzo), Don José (Tenor), Micaëla (Sopran), Escamillo (Bariton). Habanera (lang–kurz–kurz–kurz, chromatisch abwärts), Seguidilla, Torerolied, Schicksalsmotiv (übermäßige Sekunde), Tod vor der Arena. Heute meistgespielte Oper.']] };

window.THEO = {
  show(v) { if (v !== 'theo' && v !== 'mg') { if (SP.on) speakStop(); echoClear(); if (v === 'home') homeText(); return; } if (v !== MODE) { ST.gf = null; ST.id = null; } setMode(v); ST.mode = 'list'; ST.L = null; render(); },
  open, _L: LESSONS, _R: REVIEW, _ST: ST, _T: TITLES, _B: BLOCKS, _clefPts: k => clefPts(k), _build: id => { const c = MODE; setMode(/^[lw]g\d/.test(id) ? 'mg' : 'theo'); try { return id[0] === 'w' ? buildReview(id) : LESSONS[id] && LESSONS[id](); } finally { setMode(c); } }, _EX: EXF
};
setTimeout(homeText, 0);
})();
