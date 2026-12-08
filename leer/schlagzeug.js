/* Musiktrainer: Schlagzeugtrainer („Schlagzeugklasse“ und „Band“)
   1) Schlagzeugtrainer: 250 Übungen von leicht bis schwer. Jede Übung wird zuerst vorgeführt (Animation am Schlagzeug,
      Noten und Raster laufen mit), danach spielst du selbst auf dem Schlagzeug am Bildschirm (antippen, mehrere Finger gehen).
      Dein Spiel wird aufgenommen und ausgewertet (pünktlich / knapp / verpasst), du kannst es dir danach anhören.
   2) Mein Schlagzeug: frei spielen, aufnehmen, anhören, als Beat übernehmen.
   3) Beat-Generator: Raster (Step-Sequencer) zum Antippen, Beats nach Stilrichtung erzeugen, speichern, üben.
   Alle Klänge werden hier im Browser selbst berechnet (keine Klangdateien, keine fremden Server). */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), esc = MT.esc;

/* ================= Instrumente ================= */
const INS = [
  { k: 'cr', n: 'Crash', col: '#f2b632', key: 'R', pos: 10, x: 1 },
  { k: 'ri', n: 'Ride', col: '#d8c45a', key: 'O', pos: 8, x: 1 },
  { k: 'ho', n: 'Hi-Hat offen', s: 'HH offen', col: '#4fd1b5', key: 'E', pos: 9, x: 1 },
  { k: 'hh', n: 'Hi-Hat', col: '#4fb3f7', key: 'D', pos: 9, x: 1 },
  { k: 't1', n: 'Tom 1', col: '#a99cf7', key: 'U', pos: 7 },
  { k: 't2', n: 'Tom 2', col: '#8796f5', key: 'I', pos: 6 },
  { k: 'ft', n: 'Stand-Tom', col: '#6f8ff0', key: 'K', pos: 3 },
  { k: 'sn', n: 'Snare', col: '#ff8a5c', key: 'F', pos: 5 },
  { k: 'bd', n: 'Bass Drum', col: '#ff5c8a', key: 'Leertaste', pos: 1, foot: 1 }
];
const IN = {}; INS.forEach((x, i) => { IN[x.k] = x; x.i = i; });
const KEYMAP = { Space: 'bd', KeyB: 'bd', KeyF: 'sn', KeyJ: 'sn', KeyD: 'hh', KeyE: 'ho', KeyR: 'cr', KeyU: 't1', KeyI: 't2', KeyK: 'ft', KeyO: 'ri' };
const CYM = { cr: 1, ri: 1, hh: 1, ho: 1 };
const TOUCH = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1;

/* ================= Klänge selbst berechnen ================= */
let BUF = null, BUFSR = 0, OPEN = null;
function biq(type, f, q, sr) {
  const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * q); let b0, b1, b2;
  if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; } else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
  const a0 = 1 + al, a1 = -2 * cs / a0, a2 = (1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
function synth(sr) {
  let seed = 22222; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
  const mk = (sec, lvl, fn) => { const n = Math.floor(sec * sr), a = new Float32Array(n); fn(a, n); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(a[i])); const g = pk ? lvl / pk : 0; for (let i = 0; i < n; i++) a[i] *= g; const fade = Math.min(n, Math.floor(sr * 0.01)); for (let i = 0; i < fade; i++) a[n - 1 - i] *= i / fade; return a; };
  const metal = (fs, t) => { let s = 0; for (const f of fs) s += Math.sin(2 * Math.PI * f * t) > 0 ? 1 : -1; return s / fs.length; };
  const HAT = [205.3, 304.4, 369.6, 522.7, 540, 800].map(f => f * 1.6);
  const RIDE = [263, 400, 421, 531, 612, 787].map(f => f * 1.25);
  const out = {};
  out.bd = mk(0.55, 0.95, (a, n) => { let ph = 0; const lp = biq('lp', 3500, 0.7, sr); for (let i = 0; i < n; i++) { const t = i / sr, f = 46 + 120 * Math.exp(-t * 30); ph += 2 * Math.PI * f / sr; const body = Math.sin(ph) * Math.exp(-t * 6.5), click = lp(rnd()) * Math.exp(-t * 260) * 0.5; a[i] = Math.tanh(1.6 * (body + click)); } });
  out.sn = mk(0.32, 0.9, (a, n) => { const hp = biq('hp', 1400, 0.7, sr), lp = biq('lp', 9500, 0.7, sr); for (let i = 0; i < n; i++) { const t = i / sr, tone = (Math.sin(2 * Math.PI * 182 * t) * 0.7 + Math.sin(2 * Math.PI * 335 * t) * 0.35) * Math.exp(-t * 28), nz = lp(hp(rnd())) * Math.exp(-t * 13); a[i] = tone * 0.55 + nz; } });
  const tom = (f0, dec, len) => mk(len, 0.9, (a, n) => { let ph = 0; const lp = biq('lp', 2500, 0.7, sr); for (let i = 0; i < n; i++) { const t = i / sr, f = f0 * (1 + 0.45 * Math.exp(-t * 16)); ph += 2 * Math.PI * f / sr; a[i] = Math.tanh(1.3 * (Math.sin(ph) * Math.exp(-t * dec) + 0.12 * Math.sin(2.02 * ph) * Math.exp(-t * dec * 2) + lp(rnd()) * Math.exp(-t * 70) * 0.25)); } });
  out.t1 = tom(240, 6.5, 0.7); out.t2 = tom(180, 5.5, 0.8); out.ft = tom(118, 4.5, 1.0);
  out.hh = mk(0.16, 0.55, (a, n) => { const bp = biq('bp', 10000, 0.9, sr), hp = biq('hp', 7000, 0.7, sr), hp2 = biq('hp', 8000, 0.7, sr); for (let i = 0; i < n; i++) { const t = i / sr; a[i] = hp(bp(metal(HAT, t))) * Math.exp(-t * 48) + hp2(rnd()) * Math.exp(-t * 70) * 0.35; } });
  out.ho = mk(0.9, 0.55, (a, n) => { const bp = biq('bp', 9500, 0.8, sr), hp = biq('hp', 6500, 0.7, sr), hp2 = biq('hp', 7500, 0.7, sr); for (let i = 0; i < n; i++) { const t = i / sr; a[i] = hp(bp(metal(HAT, t))) * Math.exp(-t * 5) + hp2(rnd()) * Math.exp(-t * 6) * 0.3; } });
  out.cr = mk(2.4, 0.7, (a, n) => { const hp = biq('hp', 3800, 0.6, sr), lp = biq('lp', 12000, 0.6, sr), hpm = biq('hp', 4500, 0.7, sr); for (let i = 0; i < n; i++) { const t = i / sr, att = Math.min(1, t / 0.004); a[i] = att * (lp(hp(rnd())) * Math.exp(-t * 1.7) + hpm(metal(HAT, t * 0.85)) * Math.exp(-t * 2.4) * 0.5); } });
  out.ri = mk(1.9, 0.5, (a, n) => { const bp = biq('bp', 6500, 0.7, sr), hp = biq('hp', 6000, 0.7, sr); for (let i = 0; i < n; i++) { const t = i / sr; a[i] = bp(metal(RIDE, t)) * Math.exp(-t * 2.2) * 0.8 + hp(rnd()) * Math.exp(-t * 4) * 0.25 + (Math.sin(2 * Math.PI * 2640 * t) * 0.5 + Math.sin(2 * Math.PI * 3720 * t) * 0.3) * Math.exp(-t * 3.5) * 0.18; } });
  return out;
}
const LV = { bd: 0.62, sn: 0.5, hh: 0.3, ho: 0.28, t1: 0.46, t2: 0.48, ft: 0.52, cr: 0.32, ri: 0.27 };
function ensureBuf() {
  const c = MT.ctx(); if (BUF && BUFSR === c.sampleRate) return BUF;
  const raw = synth(c.sampleRate); BUF = {}; BUFSR = c.sampleRate;
  Object.keys(raw).forEach(k => { const b = c.createBuffer(1, raw[k].length, c.sampleRate); b.getChannelData(0).set(raw[k]); BUF[k] = b; });
  return BUF;
}
/* Einen Schlag spielen (when = Audio-Zeit, vel: 1 normal, 1.3 Betonung, 0.35 leise „Ghost Note“) */
function hit(k, when, vel) {
  const c = MT.ctx(); ensureBuf(); const b = BUF[k]; if (!b) return; const t = Math.max(when || 0, c.currentTime);
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = LV[k] * (vel == null ? 1 : vel); s.connect(g); g.connect(MT.out()); s.start(t);
  if ((k === 'hh' || k === 'ho') && OPEN && OPEN.t < t) { try { OPEN.g.gain.setTargetAtTime(0, t, 0.02); } catch (e) {} OPEN = null; }
  if (k === 'ho') OPEN = { g, t };
}
const VEL = { x: 1, X: 1.35, g: 0.35 };

/* ================= Muster (Raster) =================
   Ein Muster: { bars, len (Schritte, 16 je Takt), g: { hh: 'x.x.x.x.', sn: '....x...' ... } }
   Zeichen: . = nichts, x = Schlag, X = betont, g = ganz leise (Ghost Note). */
const pad = (s, n) => (s + '.'.repeat(n)).slice(0, n);
function mkPat(g, bars) { bars = bars || 1; const len = 16 * bars, o = {}; Object.keys(g).forEach(k => { let s = g[k].replace(/\s|\|/g, ''); if (s.length < len && s.length % 16 === 0) s = s.repeat(Math.ceil(len / s.length)); o[k] = pad(s, len); }); return { bars, len, g: o }; }
function patEvents(p) { const ev = []; for (let i = 0; i < p.len; i++) INS.forEach(x => { const c = p.g[x.k] && p.g[x.k][i]; if (c && c !== '.') ev.push({ s: i, k: x.k, v: VEL[c] || 1, c }); }); return ev; }
/* Hände: Becken rechts, Trommel dazu links; Läufe auf Trommeln abwechselnd R L (oder vorgegebener Fingersatz) */
function sticking(p, given) {
  const st = [], ev = patEvents(p); let alt = 0, lastS = -9;
  for (let i = 0; i < p.len; i++) {
    const hands = ev.filter(e => e.s === i && e.k !== 'bd'), m = {};
    if (given && given[i] && given[i] !== '.' && hands.length === 1) { m[hands[0].k] = given[i]; }
    else if (hands.length >= 2) { const cy = hands.filter(e => CYM[e.k]), dr = hands.filter(e => !CYM[e.k]); if (cy.length && dr.length) { m[cy[0].k] = 'R'; m[dr[0].k] = 'L'; } else { m[hands[0].k] = 'R'; m[hands[1].k] = 'L'; } alt = 0; }
    else if (hands.length === 1) { const h = hands[0]; const cymOnly = CYM[h.k] && !ev.some(e => !CYM[e.k] && e.k !== 'bd'); if (CYM[h.k] && (cymOnly ? (p.len / ev.filter(e => CYM[e.k]).length) >= 2 : true) && !(given === 'alt')) { m[h.k] = 'R'; } else { if (i - lastS > 4) alt = 0; m[h.k] = alt % 2 ? 'L' : 'R'; alt++; } lastS = i; }
    st.push(m);
  }
  return st;
}

/* ================= Übungen ================= */
const Q = 'x...x...x...x...', E8 = 'x.x.x.x.x.x.x.x.', S16 = 'xxxxxxxxxxxxxxxx', B13 = 'x.......x.......', S24 = '....x.......x...';
const BLOCKS = [
  { id: 'v', n: 'Viertel', d: 'Die ersten Schläge: ein Schlag pro Zählzeit. Erst einzelne Trommeln, dann der erste Beat mit Hi-Hat, Snare und Bass Drum.' },
  { id: 'a', n: 'Achtel', d: 'Zwei Schläge pro Zählzeit („1 und 2 und …“). Am Ende steht der klassische Rock-Beat.' },
  { id: 'b', n: 'Bass Drum', d: 'Der Rock-Beat mit verschiedenen Bass-Drum-Figuren – der Fuß lernt, auch zwischen den Zählzeiten zu treten.' },
  { id: 'o', n: 'Hi-Hat offen & Becken', d: 'Offene Hi-Hat, Crash am Anfang, Ride statt Hi-Hat – so klingt der Beat lebendiger.' },
  { id: 's', n: 'Sechzehntel', d: 'Vier Schläge pro Zählzeit („1 e und a“), dazu Stockübungen wie Paradiddle.' },
  { id: 'f', n: 'Fills', d: 'Ein Takt Beat, dann ein Fill über die Toms – und zurück in den Beat.' },
  { id: 'y', n: 'Stilrichtungen', d: 'Pop, Disco, Funk, Hip-Hop, Reggae, Bossa Nova, Shuffle, Marsch und mehr.' },
  { id: 'g', n: 'Ghost Notes & Profi', d: 'Leise Zwischenschläge, Sechzehntel-Grooves, lineare Figuren.' },
  { id: 't', n: 'Tempo', d: 'Die wichtigsten Grooves mit Fill – das Tempo steigt von Übung zu Übung bis 140.' }
];
const TIP = {
  sn: 'Die Snare ist die Trommel direkt vor dir.', bd: 'Die Bass Drum spielst du mit dem Fuß – hier tippst du auf die große Trommel unten in der Mitte.', hh: 'Die Hi-Hat ist das Becken links.'
};
function build() {
  const L = [];
  const add = (blk, title, g, o = {}) => { const p = mkPat(g, o.bars || 1); L.push({ blk, title, p, bpm: o.bpm || 70, reps: o.reps || (p.bars === 1 ? 2 : 1), stick: o.stick || null, swing: o.swing || 0, tip: o.tip || '' }); };
  /* ---- Viertel (1–25) ---- */
  add('v', 'Snare: Viertel mit rechts', { sn: Q }, { bpm: 60, stick: 'R...R...R...R...', tip: 'Tippe die Snare genau mit dem Klick: 1 – 2 – 3 – 4. ' + TIP.sn });
  add('v', 'Snare: Viertel mit links', { sn: Q }, { bpm: 60, stick: 'L...L...L...L...', tip: 'Jetzt die linke Hand – wieder genau mit dem Klick.' });
  add('v', 'Snare: rechts, links im Wechsel', { sn: Q }, { bpm: 64, stick: 'R...L...R...L...', tip: 'Abwechselnd R L R L – so spielen Schlagzeuger fast immer.' });
  add('v', 'Bass Drum: Viertel', { bd: Q }, { bpm: 60, tip: TIP.bd });
  add('v', 'Hi-Hat: Viertel', { hh: Q }, { bpm: 64, tip: TIP.hh + ' Normalerweise spielt man sie mit rechts (Arme gekreuzt).' });
  add('v', 'Tom 1: Viertel', { t1: Q }, { bpm: 64, stick: 'R...L...R...L...', tip: 'Tom 1 ist die kleine Trommel oben links auf der Bass Drum.' });
  add('v', 'Stand-Tom: Viertel', { ft: Q }, { bpm: 64, stick: 'R...L...R...L...', tip: 'Der Stand-Tom steht rechts neben dir auf dem Boden – er klingt tief.' });
  add('v', 'Ride: Viertel', { ri: Q }, { bpm: 66, tip: 'Das Ride-Becken ist das große Becken rechts.' });
  add('v', 'Bass Drum und Snare im Wechsel', { bd: B13, sn: S24 }, { bpm: 64, tip: 'Bass auf 1 und 3, Snare auf 2 und 4 – das ist das Herz fast jedes Beats.' });
  add('v', 'Rundreise über alle Trommeln', { sn: 'x...............', t1: '....x...........', t2: '........x.......', ft: '............x...' }, { bpm: 64, stick: 'R...R...R...R...', tip: 'Snare – Tom 1 – Tom 2 – Stand-Tom: von links nach rechts.' });
  add('v', 'Rundreise zurück', { ft: 'x...............', t2: '....x...........', t1: '........x.......', sn: '............x...' }, { bpm: 64, stick: 'R...R...R...R...', tip: 'Jetzt von rechts nach links.' });
  add('v', 'Crash auf 1, dann Snare', { cr: 'x...............', bd: 'x...............', sn: '....x...x...x...' }, { bpm: 64, tip: 'Das Crash-Becken (oben links) zusammen mit der Bass Drum – dann dreimal Snare.' });
  add('v', 'Hi-Hat und Bass Drum zusammen', { hh: Q, bd: B13 }, { bpm: 64, tip: 'Auf 1 und 3 spielen Hand und Fuß gleichzeitig.' });
  add('v', 'Hi-Hat und Snare zusammen', { hh: Q, sn: S24 }, { bpm: 64, tip: 'Auf 2 und 4: rechte Hand Hi-Hat, linke Hand Snare.' });
  add('v', 'Dein erster Beat', { hh: Q, sn: S24, bd: B13 }, { bpm: 60, tip: 'Hi-Hat immer, Bass auf 1 und 3, Snare auf 2 und 4. Tipp: mit zwei Händen tippen – eine für die Hi-Hat, eine für Snare und Bass.' });
  add('v', 'Erster Beat mit Ride', { ri: Q, sn: S24, bd: B13 }, { bpm: 64 });
  add('v', 'Erster Beat mit Crash', { cr: 'x...............', hh: '....x...x...x...', sn: S24, bd: B13 }, { bpm: 64, tip: 'Auf der 1 Crash statt Hi-Hat.' });
  add('v', 'Bass Drum auf 1, 2 und 3', { hh: Q, sn: '............x...', bd: 'x...x...x.......' }, { bpm: 64 });
  add('v', 'Snare auf 2, 3 und 4', { hh: Q, sn: '....x...x...x...', bd: 'x...............' }, { bpm: 64 });
  add('v', 'Beat und Mini-Fill', { hh: Q + '........', sn: S24 + '........', bd: B13 + '........', t1: '.'.repeat(24) + 'x.......', ft: '.'.repeat(28) + 'x...' }, { bars: 2, bpm: 64, tip: 'Im zweiten Takt: 1, 2 Beat, dann Tom 1 und Stand-Tom.' });
  [72, 80, 90].forEach(b => add('v', `Dein erster Beat – Tempo ${b}`, { hh: Q, sn: S24, bd: B13 }, { bpm: b }));
  add('v', 'Beat und Mini-Fill – Tempo 76', { hh: Q + '........', sn: S24 + '........', bd: B13 + '........', t1: '.'.repeat(24) + 'x.......', ft: '.'.repeat(28) + 'x...' }, { bars: 2, bpm: 76 });
  add('v', 'Viertel-Abschluss: alles zusammen', { cr: 'x...............', hh: '....x...x...x...x...x...x.......', sn: S24 + '....x...x...x...', bd: B13 + 'x...............' }, { bars: 2, bpm: 76, tip: 'Crash, Beat – und am Ende drei Snare-Schläge.' });
  /* ---- Achtel (26–50) ---- */
  add('a', 'Snare: Achtel R L', { sn: E8 }, { bpm: 60, tip: 'Zähl mit: 1 und 2 und 3 und 4 und. Hände abwechselnd.' });
  add('a', 'Hi-Hat: Achtel', { hh: E8 }, { bpm: 60, tip: 'Achtel auf der Hi-Hat – das ist der „Teppich“ der meisten Beats.' });
  add('a', 'Hi-Hat-Achtel und Bass auf 1 und 3', { hh: E8, bd: B13 }, { bpm: 62 });
  add('a', 'Hi-Hat-Achtel und Snare auf 2 und 4', { hh: E8, sn: S24 }, { bpm: 62 });
  add('a', 'Der Rock-Beat', { hh: E8, sn: S24, bd: B13 }, { bpm: 60, tip: 'Der wichtigste Beat überhaupt! Hi-Hat in Achteln, Bass auf 1 und 3, Snare auf 2 und 4.' });
  add('a', 'Toms: je zwei Achtel', { sn: 'xx..............', t1: '....xx..........', t2: '........xx......', ft: '............xx..' }, { bpm: 66, stick: 'RL..RL..RL..RL..' });
  add('a', 'Toms: Achtel-Rundreise', { t1: 'x.x.............', t2: '....x.x.........', ft: '........x.x.x.x.' }, { bpm: 66 });
  add('a', 'Snare-Achtel, betont auf 1 und 3', { sn: 'X.x.x.x.X.x.x.x.' }, { bpm: 66, tip: 'Groß geschriebene Schläge (größer im Raster) etwas fester.' });
  add('a', 'Rock-Beat mit Ride', { ri: E8, sn: S24, bd: B13 }, { bpm: 66 });
  add('a', 'Achtel-Snare mit Bass auf 1', { sn: E8, bd: 'x...............' }, { bpm: 64 });
  add('a', 'Bass Drum auf jeder Zählzeit', { hh: E8, sn: S24, bd: Q }, { bpm: 66, tip: 'Der Fuß tritt auf jede Zählzeit – wie beim Disco-Beat.' });
  add('a', 'Rock-Beat mit Crash', { cr: 'x...............', hh: '..x.x.x.x.x.x.x.', sn: S24, bd: B13 }, { bpm: 66 });
  add('a', 'Rock-Beat und Snare-Fill', { hh: E8 + E8.slice(0, 8), sn: S24 + '....x...xxxxxxxx'.replace(/x/g, 'x'), bd: B13 + 'x.......' }, { bars: 2, bpm: 64, tip: 'Im zweiten Takt ab der 3: Achtel auf der Snare.' });
  add('a', 'Rock-Beat und Tom-Fill', { hh: E8 + E8.slice(0, 8), sn: S24 + '....x...', t1: '.'.repeat(24) + 'x.x.', t2: '.'.repeat(28) + 'x.', ft: '.'.repeat(30) + 'x.', bd: B13 + 'x.......' }, { bars: 2, bpm: 64 });
  [66, 72, 78, 84, 90, 96, 104, 112].forEach(b => add('a', `Rock-Beat – Tempo ${b}`, { hh: E8, sn: S24, bd: B13 }, { bpm: b }));
  [72, 84, 96].forEach(b => add('a', `Rock-Beat mit Tom-Fill – Tempo ${b}`, { cr: 'x', hh: '..' + E8.slice(2) + E8.slice(0, 8), sn: S24 + '....x...', t1: '.'.repeat(24) + 'x.x.', t2: '.'.repeat(28) + 'x.', ft: '.'.repeat(30) + 'x.', bd: B13 + 'x.......' }, { bars: 2, bpm: b }));
  /* ---- Bass Drum (51–80) ---- */
  const BDV = [['x.......x.x.....', 'auf 1, 3 und 3+'], ['x.....x.x.......', 'auf 1, 2+ und 3'], ['x.x.....x.......', 'auf 1, 1+ und 3'], ['x.......x.....x.', 'auf 1, 3 und 4+'], ['x.....x.x.x.....', 'auf 1, 2+, 3, 3+'], ['x.x.....x.x.....', 'auf 1, 1+, 3, 3+'], ['x.......x.x...x.', 'auf 1, 3, 3+, 4+'], ['x.....x...x.....', 'auf 1, 2+, 3+'], ['x..x..x...x.....', 'synkopiert (1, 1a, 2+, 3+)'], ['x.x...x.x.x.....', 'auf 1, 1+, 2+, 3, 3+']];
  BDV.forEach(([b, t], i) => add('b', `Bass Drum ${t}`, { hh: E8, sn: S24, bd: b }, { bpm: 66 + (i % 3) * 4, tip: i === 0 ? 'Die Snare bleibt auf 2 und 4 – nur der Fuß ändert sich. Achte auf das „und“ (+).' : '' }));
  add('b', 'Zwei Takte: Bass-Figur wechselt', { hh: E8, sn: S24, bd: 'x.......x.x.....x.....x.x.......' }, { bars: 2, bpm: 70 });
  add('b', 'Snare auch auf 4+', { hh: E8, sn: '....x.......x.x.', bd: B13 }, { bpm: 70 });
  add('b', 'Snare auf 2, 4 und 4+, Bass auf 3+', { hh: E8, sn: '....x.......x.x.', bd: 'x.......x.x.....' }, { bpm: 72 });
  add('b', 'Halftime: Snare nur auf 3', { hh: E8, sn: '........x.......', bd: 'x.....x.........' }, { bpm: 72, tip: 'Halftime-Gefühl: Die Snare kommt nur einmal pro Takt, auf der 3.' });
  add('b', 'Bass Drum auf allen Achteln', { hh: Q, sn: S24, bd: E8 }, { bpm: 60, tip: 'Der Fuß spielt alle Achtel – langsam und gleichmäßig.' });
  BDV.forEach(([b, t], i) => add('b', `Bass Drum ${t} – Tempo ${84 + i * 3}`, { hh: E8, sn: S24, bd: b }, { bpm: 84 + i * 3 }));
  add('b', 'Bass-Figuren im Wechsel mit Ride', { ri: E8, sn: S24, bd: 'x.....x.x.......x.......x.x...x.' }, { bars: 2, bpm: 84 });
  add('b', 'Zwei Takte: Bass-Figur wechselt – Tempo 96', { hh: E8, sn: S24, bd: 'x.......x.x.....x.....x.x.......' }, { bars: 2, bpm: 96 });
  add('b', 'Halftime – Tempo 96', { hh: E8, sn: '........x.......', bd: 'x.....x...x.....' }, { bpm: 96 });
  add('b', 'Bass-Figur 1, 2+, 3, 3+ mit Ride – Tempo 90', { ri: E8, sn: S24, bd: 'x.....x.x.x.....' }, { bpm: 90 });
  add('b', 'Bass Drum auf allen Achteln – Tempo 76', { hh: Q, sn: S24, bd: E8 }, { bpm: 76 });
  /* ---- Hi-Hat offen & Becken (81–105) ---- */
  add('o', 'Hi-Hat offen auf 4+', { hh: 'x.x.x.x.x.x.x...', ho: '..............x.', sn: S24, bd: B13 }, { bpm: 66, tip: 'Die offene Hi-Hat (Feld unter der Hi-Hat) klingt lang – der nächste geschlossene Schlag stoppt sie.' });
  add('o', 'Hi-Hat offen auf 2+ und 4+', { hh: 'x.x.x...x.x.x...', ho: '......x.......x.', sn: S24, bd: B13 }, { bpm: 66 });
  add('o', 'Disco: offen auf jedem „und“', { hh: 'x...x...x...x...', ho: '..x...x...x...x.', sn: S24, bd: Q }, { bpm: 70, tip: 'Bass auf jeder Zählzeit, offene Hi-Hat auf jedem „und“ – Disco!' });
  add('o', 'Crash auf 1 in jedem Takt', { cr: 'x...............', hh: '..x.x.x.x.x.x.x.', sn: S24, bd: B13 }, { bpm: 70 });
  add('o', 'Crash nach zwei Takten', { cr: 'x', hh: '..' + E8.slice(2) + E8, sn: S24, bd: B13 }, { bars: 2, bpm: 72 });
  add('o', 'Ride-Achtel, Crash auf 1', { cr: 'x', ri: '..x.x.x.x.x.x.x.', sn: S24, bd: B13 }, { bpm: 72 });
  add('o', 'Ride auf den Zählzeiten, Hi-Hat offen', { ri: Q, ho: '..x...x...x...x.', sn: S24, bd: B13 }, { bpm: 72 });
  add('o', 'Crash und Bass zusammen auf 1 und 3', { cr: 'x.......x.......', hh: '..x.x.x...x.x.x.', sn: S24, bd: B13 }, { bpm: 72 });
  add('o', 'Becken-Akzente auf 1 und 2+', { cr: 'x.....x.........', hh: '..x.x...x.x.x.x.', sn: S24, bd: 'x.....x.x.......' }, { bpm: 74 });
  add('o', 'Hi-Hat offen auf der 1', { ho: 'x...............', hh: '..x.x.x.x.x.x.x.', sn: S24, bd: B13 }, { bpm: 74 });
  [80, 88, 96, 104].forEach(b => add('o', `Hi-Hat offen auf 4+ – Tempo ${b}`, { hh: 'x.x.x.x.x.x.x...', ho: '..............x.', sn: S24, bd: B13 }, { bpm: b }));
  [88, 100, 112, 120].forEach(b => add('o', `Disco – Tempo ${b}`, { hh: 'x...x...x...x...', ho: '..x...x...x...x.', sn: S24, bd: Q }, { bpm: b }));
  [84, 96, 108].forEach(b => add('o', `Ride-Beat mit Crash – Tempo ${b}`, { cr: 'x', ri: '..x.x.x.x.x.x.x.', sn: S24, bd: 'x.......x.x.....' }, { bpm: b }));
  [84, 100].forEach(b => add('o', `Hi-Hat offen auf 2+ und 4+ – Tempo ${b}`, { hh: 'x.x.x...x.x.x...', ho: '......x.......x.', sn: S24, bd: B13 }, { bpm: b }));
  add('o', 'Zwei Takte: Hi-Hat, dann Ride', { hh: E8 + '.'.repeat(16), ri: '.'.repeat(16) + E8, sn: S24, bd: B13 }, { bars: 2, bpm: 84 });
  add('o', 'Zwei Takte mit Crash und offener Hi-Hat', { cr: 'x', hh: '..x.x.x.x.x.x...x.x.x.x.x.x.x...', ho: '..............x...............x.', sn: S24, bd: 'x.......x.x.....' }, { bars: 2, bpm: 92 });
  /* ---- Sechzehntel (106–135) ---- */
  add('s', 'Snare: Sechzehntel R L R L', { sn: S16 }, { bpm: 50, tip: 'Zähl: 1 e und a 2 e und a … Ganz gleichmäßig, Hände abwechselnd.' });
  add('s', 'Snare: Doppelschläge R R L L', { sn: S16 }, { bpm: 50, stick: 'RRLLRRLLRRLLRRLL' });
  add('s', 'Paradiddle R L R R  L R L L', { sn: 'Xxxx'.repeat(4) }, { bpm: 50, stick: 'RLRRLRLLRLRRLRLL', tip: 'Para-did-dle: R L R R, dann L R L L. Der erste Schlag ist betont.' });
  add('s', 'Hi-Hat: Sechzehntel mit beiden Händen', { hh: S16 }, { bpm: 54 });
  add('s', 'Sechzehntel-Hi-Hat, Snare auf 2 und 4', { hh: 'xxxx' + 'xxxx'.replace(/^x/, '.') + 'xxxx' + '.xxx', sn: S24, bd: B13 }, { bpm: 54, tip: 'Wo die Snare kommt, setzt die Hi-Hat kurz aus.' });
  add('s', 'Sechzehntel einhändig auf der Hi-Hat', { hh: S16, sn: S24, bd: B13 }, { bpm: 50, tip: 'Rechte Hand alle Sechzehntel, linke Hand Snare – sehr langsam beginnen.' });
  add('s', 'Snare: Sechzehntel auf der 4', { hh: 'x.x.x.x.x.x.....', sn: '....x.......xxxx', bd: B13 }, { bpm: 60 });
  add('s', 'Bass Drum auf 1 und 1a', { hh: E8, sn: S24, bd: 'x..x....x.......' }, { bpm: 62 });
  add('s', 'Bass Drum auf 3 und 3a', { hh: E8, sn: S24, bd: 'x.......x..x....' }, { bpm: 62 });
  add('s', 'Bass Drum auf 2a und 3', { hh: E8, sn: S24, bd: 'x......xx.......' }, { bpm: 62 });
  add('s', 'Bass Drum auf 1, 1a, 2+, 3', { hh: E8, sn: S24, bd: 'x..x..x.x.......' }, { bpm: 64 });
  add('s', 'Galopp auf der Snare: 1 e+ ', { sn: 'xx.x'.repeat(4) }, { bpm: 56, tip: 'Pro Zählzeit: Sechzehntel, Sechzehntel, Achtel – wie ein galoppierendes Pferd.' });
  add('s', 'Umgekehrter Galopp: 1 + a', { sn: 'x.xx'.repeat(4) }, { bpm: 56 });
  add('s', 'Akzente in Sechzehnteln', { sn: 'Xxxx'.repeat(2) + 'xXxx' + 'xxXx' }, { bpm: 54 });
  add('s', 'Sechzehntel-Toms von oben nach unten', { t1: 'xxxx............', t2: '....xxxx........', ft: '........xxxxxxxx' }, { bpm: 56 });
  add('s', 'Snare und Tom im Wechsel', { sn: 'xx..xx..xx..xx..', t1: '..xx......xx....', ft: '......xx......xx' }, { bpm: 56 });
  [60, 68, 76].forEach(b => add('s', `Paradiddle – Tempo ${b}`, { sn: 'Xxxx'.repeat(4) }, { bpm: b, stick: 'RLRRLRLLRLRRLRLL' }));
  [62, 70, 78].forEach(b => add('s', `Sechzehntel-Hi-Hat-Beat – Tempo ${b}`, { hh: S16, sn: S24, bd: 'x.......x.x.....' }, { bpm: b }));
  [70, 80, 90].forEach(b => add('s', `Bass Drum 1, 1a, 2+, 3 – Tempo ${b}`, { hh: E8, sn: S24, bd: 'x..x..x.x.......' }, { bpm: b }));
  [64, 72].forEach(b => add('s', `Snare-Sechzehntel – Tempo ${b}`, { sn: S16 }, { bpm: b }));
  add('s', 'Zwei Takte: Beat und Sechzehntel-Fill', { hh: E8 + 'x.x.x.x.', sn: S24 + '....x...xxxxxxxx', bd: B13 + 'x.......' }, { bars: 2, bpm: 64 });
  add('s', 'Galopp auf der Snare – Tempo 70', { sn: 'xx.x'.repeat(4) }, { bpm: 70 });
  add('s', 'Doppelschläge – Tempo 66', { sn: S16 }, { bpm: 66, stick: 'RRLLRRLLRRLLRRLL' });
  /* ---- Fills (136–165) ---- */
  const beat1 = { hh: E8, sn: S24, bd: B13 };
  const fill = (title, f, o = {}) => { const g = { cr: 'x' }; g.hh = '..' + E8.slice(2) + (f.hhKeep || '').padEnd(16, '.'); g.sn = S24 + pad(f.sn || '', 16); g.bd = B13 + pad(f.bd || 'x...............', 16); ['t1', 't2', 'ft'].forEach(k => { if (f[k]) g[k] = '.'.repeat(16) + pad(f[k], 16); }); add('f', title, g, Object.assign({ bars: 2 }, o)); };
  fill('Fill: Snare-Achtel auf der 4', { hhKeep: 'x.x.x.x.x.x.', sn: '....x.......x.x.' }, { bpm: 70, tip: 'Takt 1 Beat, Takt 2: kurz vor Schluss zwei Snare-Achtel – dann Crash auf die 1.' });
  fill('Fill: Snare-Sechzehntel auf der 4', { hhKeep: 'x.x.x.x.x.x.', sn: '....x.......xxxx' }, { bpm: 66 });
  fill('Fill: Toms auf 4 und 4+', { hhKeep: 'x.x.x.x.x.x.', sn: '....x...', t1: '............x...', ft: '..............x.' }, { bpm: 70 });
  fill('Fill: Snare und Toms in Achteln (3 und 4)', { hhKeep: 'x.x.x.x.', sn: '....x...x.x.....', t1: '............x...', ft: '..............x.' }, { bpm: 70 });
  fill('Fill: Achtel über alle Trommeln', { sn: 'x.x.............', t1: '....x.x.........', t2: '........x.x.....', ft: '............x.x.' }, { bpm: 70 });
  fill('Fill: Sechzehntel auf 3 und 4', { hhKeep: 'x.x.x.x.', sn: '....x...xxxx....', ft: '............xxxx' }, { bpm: 64 });
  fill('Fill: Sechzehntel Snare – Tom 1 – Tom 2 – Stand-Tom', { sn: 'xxxx', t1: '....xxxx', t2: '........xxxx', ft: '............xxxx' }, { bpm: 60 });
  fill('Fill: Galopp über die Toms', { sn: 'xx.x', t1: '....xx.x', t2: '........xx.x', ft: '............xx.x' }, { bpm: 62 });
  fill('Fill: Snare – Bass im Wechsel', { sn: 'x.x.x.x.', bd: '.x.x.x.x' + 'x.x.x.x.', ft: '........x.x.x.x.' }, { bpm: 62 });
  fill('Fill: Pausen-Fill (nur 2 und 4)', { sn: '....x.......x...', bd: 'x.......x.......' }, { bpm: 72, tip: 'Auch Pausen sind ein Fill – nur Bass und Snare, kein Becken.' });
  fill('Fill: Triolen-Gefühl (Achtel + Sechzehntel)', { sn: 'x.xx', t1: '....x.xx', t2: '........x.xx', ft: '............x.xx' }, { bpm: 62 });
  fill('Fill: Snare-Akzente', { sn: 'X.xxX.xxX.xxX.xx' }, { bpm: 62 });
  fill('Fill: ganzer Takt Toms abwärts', { t1: 'x.x.x.x.', t2: '........x.x.', ft: '............x.x.' }, { bpm: 70 });
  fill('Fill: Crash-Stopp auf 4', { hhKeep: 'x.x.x.x.x.x.', sn: '....x.......', bd: 'x.......x...x...' }, { bpm: 72 });
  [76, 84, 92, 100].forEach(b => fill(`Fill: Achtel über alle Trommeln – Tempo ${b}`, { sn: 'x.x.............', t1: '....x.x.........', t2: '........x.x.....', ft: '............x.x.' }, { bpm: b }));
  [70, 78, 86, 94].forEach(b => fill(`Fill: Sechzehntel über die Toms – Tempo ${b}`, { sn: 'xxxx', t1: '....xxxx', t2: '........xxxx', ft: '............xxxx' }, { bpm: b }));
  [84, 96].forEach(b => fill(`Fill: Snare und Toms in Achteln – Tempo ${b}`, { hhKeep: 'x.x.x.x.', sn: '....x...x.x.....', t1: '............x...', ft: '..............x.' }, { bpm: b }));
  [80, 90, 100].forEach(b => fill(`Fill: Snare-Sechzehntel auf der 4 – Tempo ${b}`, { hhKeep: 'x.x.x.x.x.x.', sn: '....x.......xxxx' }, { bpm: b }));
  [78, 88, 98].forEach(b => fill(`Fill: Galopp über die Toms – Tempo ${b}`, { sn: 'xx.x', t1: '....xx.x', t2: '........xx.x', ft: '............xx.x' }, { bpm: b }));
  /* ---- Stilrichtungen (166–195) ---- */
  const ST = [
    ['Pop', { hh: E8, sn: S24, bd: 'x.....x.x.......' }, 88, 0, 'Pop-Beat: Bass auf 1, 2+ und 3.'],
    ['Disco', { hh: 'x...x...x...x...', ho: '..x...x...x...x.', sn: S24, bd: Q }, 112, 0, ''],
    ['Funk', { hh: S16.split('').map((c, i) => i % 4 === 0 ? 'X' : 'x').join(''), sn: '....x..g.g..x...', bd: 'x.x.......x..x..' }, 84, 0, 'Funk lebt von Sechzehnteln und leisen Ghost Notes (kleine Kästchen).'],
    ['Hip-Hop', { hh: E8, sn: S24, bd: 'x......x..x.....' }, 86, 0.25, 'Hip-Hop mit „Swing“: Die Achtel sind ein wenig ungleich lang.'],
    ['Reggae (One Drop)', { hh: 'x.x.x.x.x.x.x.x.', sn: '........x.......', bd: '........x.......' }, 76, 0.2, 'One Drop: Bass Drum und Snare kommen zusammen – nur auf der 3!'],
    ['Bossa Nova', { ri: E8, sn: 'x..x..x...x..x..', bd: 'x..xx..xx..xx..x' }, 120, 0, 'Bossa Nova aus Brasilien: Der Fuß spielt „lang-kurz“.'],
    ['Shuffle', { ri: E8, sn: S24, bd: B13 }, 96, 0.33, 'Shuffle: Lang-kurz, lang-kurz – wie beim Blues.'],
    ['Marsch', { sn: 'x.xxx.x.x.xxx.x.', bd: B13, cr: 'x.......x.......' }, 108, 0, 'Marsch: Bass auf 1 und 3, Becken dazu, die Snare spielt Wirbel-Figuren.'],
    ['Halftime-Rock', { hh: E8, sn: '........x.......', bd: 'x.....x...x.....' }, 92, 0, ''],
    ['Samba', { hh: S16.split('').map((c, i) => i % 4 === 3 ? 'X' : 'x').join(''), sn: 'x..x..x...x..x..', bd: 'x..xx..xx..xx..x' }, 96, 0, 'Samba: Bass auf jeder Zählzeit mit kurzem Vorschlag.'],
    ['Rock ’n’ Roll', { ri: E8, sn: S24, bd: 'x.....x.x.....x.' }, 120, 0.33, ''],
    ['Metal (Double Bass)', { cr: Q, sn: S24, bd: S16 }, 60, 0, 'Double Bass: Bass Drum in Sechzehnteln – auf dem Bildschirm mit zwei Fingern abwechselnd.']
  ];
  ST.forEach(([n, g, b, sw, tip]) => add('y', n, g, { bpm: Math.round(b * 0.8), swing: sw, tip }));
  ST.forEach(([n, g, b, sw]) => add('y', `${n} – Originaltempo ${b}`, g, { bpm: b, swing: sw }));
  add('y', 'Pop mit Fill', { cr: 'x', hh: '..' + E8.slice(2) + 'x.x.x.x.x.x.....', sn: S24 + '....x.......xxxx', bd: 'x.....x.x.......' + 'x.....x.x.......' }, { bars: 2, bpm: 90 });
  add('y', 'Disco mit Crash', { cr: 'x', hh: '....x...x...x...' + 'x...x...x...x...', ho: '..x...x...x...x.', sn: S24, bd: Q }, { bars: 2, bpm: 116 });
  add('y', 'Funk mit offener Hi-Hat', { hh: 'x.x.x.x.x.x.x...', ho: '..............x.', sn: '....x..g.g..x...', bd: 'x.x.......x..x..' }, { bpm: 88 });
  add('y', 'Hip-Hop mit Ghost Notes', { hh: E8, sn: '....x..g....x..g', bd: 'x......x..x.....' }, { bpm: 88, swing: 0.25 });
  add('y', 'Reggae (Rockers)', { hh: E8, sn: '........x.......', bd: Q }, { bpm: 80, swing: 0.2 });
  add('y', 'Bossa Nova mit Hi-Hat', { hh: E8, sn: 'x..x..x...x..x..', bd: 'x..xx..xx..xx..x' }, { bpm: 124 });
  /* ---- Ghost Notes & Profi (196–220) ---- */
  const GH = [
    ['Ghost Note auf 2a', { hh: E8, sn: '....x..g....x...', bd: B13 }, 'Ghost Notes sind ganz leise Zwischenschläge – im Raster kleine Kästchen.'],
    ['Ghost Notes auf 2a und 4a', { hh: E8, sn: '....x..g....x..g', bd: B13 }],
    ['Ghost Notes auf 1e und 3e', { hh: E8, sn: '.g..x....g..x...', bd: B13 }],
    ['Funky: Ghost Notes überall', { hh: E8, sn: '.g.gx.g..g.gx.g.', bd: 'x.....x...x.....' }],
    ['Sechzehntel-Hi-Hat mit Ghost Notes', { hh: S16, sn: '....x..g.g..x...', bd: 'x.x.......x.....' }],
    ['Linear: kein Schlag gleichzeitig', { hh: 'x..x..x.x..x..x.', sn: '....x.......x...', bd: 'x.x..x...x.x..x.'.split('').map((c, i) => ('x..x..x.x..x..x.'[i] === 'x' || '....x.......x...'[i] === 'x') ? '.' : c).join('') }, 'Linear: Hand und Fuß spielen nie gleichzeitig.'],
    ['Linear mit Toms', { bd: B13, hh: '..x...x...x.....', sn: S24, t1: '..............x.', ft: '...............x' }],
    ['Offene Hi-Hat auf a', { hh: 'x.x.x.x.x.x.x.x.', ho: '...x.......x....', sn: S24, bd: 'x.....x.x.......' }],
    ['Ride-Glocke-Rhythmus', { ri: 'x..x..x...x.x...', sn: S24, bd: 'x.......x.x.....' }],
    ['Sechzehntel-Bass-Figur', { hh: E8, sn: S24, bd: 'x..x..x..x.x....' }],
    ['Snare auf 2e', { hh: E8, sn: '....xx......x...', bd: 'x.......x.......' }],
    ['Tom-Groove', { hh: E8, t1: '..x.......x.....', ft: '......x.......x.', sn: S24, bd: B13 }],
    ['Hi-Hat-Akzente auf den „und“', { hh: 'x.X.x.X.x.X.x.X.', sn: S24, bd: B13 }]
  ];
  GH.forEach(([n, g, tip]) => add('g', n, g, { bpm: 72, tip: tip || '' }));
  GH.slice(0, 12).forEach(([n, g]) => add('g', `${n} – Tempo 90`, g, { bpm: 90 }));
  /* ---- Tempo (221–250) ---- */
  const TG = [
    ['Rock-Beat mit Fill', { cr: 'x', hh: '..' + E8.slice(2) + 'x.x.x.x.', sn: S24 + '....x...xxxx....', t1: '.'.repeat(28) + 'xx..', ft: '.'.repeat(30) + 'xx', bd: B13 + 'x.......' }],
    ['Pop-Beat mit Fill', { cr: 'x', hh: '..' + E8.slice(2) + 'x.x.x.x.x.x.....', sn: S24 + '....x.......xxxx', bd: 'x.....x.x.......x.....x.x.......' }],
    ['Disco mit Fill', { cr: 'x', hh: '....x...x...x...x...x...x.......', ho: '..x...x...x...x...x...x...x.....', sn: S24 + '....x...x...xxxx', bd: Q + 'x...x...x.......' }],
    ['Funk mit Fill', { hh: S16.split('').map((c, i) => i % 4 === 0 ? 'X' : 'x').join('') + 'Xxxx'.repeat(3) + '....', sn: '....x..g.g..x...' + '....x..g.g..xxxx', bd: 'x.x.......x..x..' + 'x.x.......x.....' }],
    ['Sechzehntel-Groove mit Tom-Fill', { cr: 'x', hh: '.' + S16.slice(1) + 'xxxxxxxx', sn: S24 + '....x...', t1: '.'.repeat(24) + 'xxxx', ft: '.'.repeat(28) + 'xxxx', bd: 'x.......x.x.....' + 'x.......' }]
  ];
  const TEMPI = [96, 104, 112, 120, 128, 140];
  TEMPI.forEach((b, i) => TG.forEach(([n, g]) => add('t', `${n} – Tempo ${Math.round(b * (n.startsWith('Funk') || n.startsWith('Sechz') ? 0.75 : 1))}`, g, { bars: 2, bpm: Math.round(b * (n.startsWith('Funk') || n.startsWith('Sechz') ? 0.75 : 1)) })));
  if (L.length !== 250) console.warn('Schlagzeugtrainer: ' + L.length + ' Übungen statt 250');
  return L.slice(0, 250).map((e, i) => Object.assign(e, { n: i + 1 }));
}
let EX = null; const ex = n => { if (!EX) EX = build(); return EX[n - 1]; };
const blockOf = n => ex(n).blk;

/* ================= Speicher ================= */
function data() { const P = MT.P(); if (!P) return { done: {}, cur: 1, beats: [], recs: [] }; P.dr = P.dr || { done: {}, cur: 1 }; P.dr.beats = P.dr.beats || []; P.dr.recs = P.dr.recs || []; P.dr.done = P.dr.done || {}; return P.dr; }
function score() { const D = data(), ks = Object.keys(D.done || {}), hi = ks.length ? Math.max(...ks.map(Number)) : 0; return { v: Math.round(ks.length / 250 * 100), t: D.runs || 0, best: hi ? 'bis Übung ' + hi : '–' }; }

/* ================= Zeit: Audio-Uhr, Tippen ausgleichen ================= */
const now = () => MT.now();
function lat() { const c = MT.ctx(); return Math.min(0.25, Math.max(0, (c.outputLatency || 0) + (c.baseLatency || 0))); }
function tapTime(ev) { let t = now(); if (ev && ev.timeStamp) { const d = (performance.now() - ev.timeStamp) / 1000; if (d > 0 && d < 0.2) t -= d; } return t - lat(); }
/* Zeitpunkt eines Rasterschritts (mit Swing: jede zweite Achtel bzw. Sechzehntel später) */
function stepTime(s, step, swing, grid8) { if (!swing) return s * step; const unit = grid8 ? 2 : 1, pair = unit * 2, inPair = s % pair; return s * step + (inPair >= unit ? swing * unit * step * (inPair === unit ? 1 : 0) : 0); }
function swingIs8(p) { return !patEvents(p).some(e => e.s % 2 === 1); }

/* ================= Schlagzeug-Bild (zum Antippen und für die Animation) ================= */
function kitSVG(id) {
  const drum = (k, cx, cy, rx, ry, h, lab) => `<g class="dk-p dk-dr" data-k="${k}" style="--c:${IN[k].col}"><g class="dk-a" style="transform-origin:${cx}px ${cy}px">
      <path class="dk-shell" d="M${cx - rx} ${cy} v${h} a${rx} ${ry} 0 0 0 ${2 * rx} 0 v${-h} z"/><ellipse class="dk-rim" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/><ellipse class="dk-head" cx="${cx}" cy="${cy}" rx="${rx - 6}" ry="${ry - 5}"/>
      <ellipse class="dk-glow" cx="${cx}" cy="${cy}" rx="${rx - 6}" ry="${ry - 5}"/></g><text class="dk-lab" x="${cx}" y="${cy + 6}">${lab}</text><text class="dk-key" x="${cx}" y="${cy + 24}">${IN[k].key}</text></g>`;
  const cym = (k, cx, cy, rx, ry, lab, stand) => `<g class="dk-p dk-cy" data-k="${k}" style="--c:${IN[k].col}"><line class="dk-st" x1="${cx}" y1="${cy}" x2="${cx}" y2="${stand}"/><g class="dk-a" style="transform-origin:${cx}px ${cy}px">
      <ellipse class="dk-cym" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/><ellipse class="dk-ring" cx="${cx}" cy="${cy}" rx="${rx * 0.62}" ry="${ry * 0.62}"/><ellipse class="dk-bell" cx="${cx}" cy="${cy}" rx="${rx * 0.18}" ry="${ry * 0.3}"/>
      <ellipse class="dk-glow" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></g><text class="dk-lab" x="${cx}" y="${cy - ry - 8}">${lab}</text><text class="dk-key" x="${cx}" y="${cy + ry + 18}">${IN[k].key}</text></g>`;
  return `<svg class="dk-svg" id="${id}" viewBox="0 0 900 480" role="group" aria-label="Schlagzeug zum Antippen">
    <defs><radialGradient id="${id}g" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffe7a3"/><stop offset=".55" stop-color="#e2b444"/><stop offset="1" stop-color="#a87a1c"/></radialGradient>
    <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#1b3f7a"/><stop offset=".5" stop-color="#3567b5"/><stop offset="1" stop-color="#16325c"/></linearGradient></defs>
    <style>#${id} .dk-cym{fill:url(#${id}g)}#${id} .dk-shell{fill:url(#${id}s)}</style>
    <ellipse cx="450" cy="455" rx="420" ry="22" class="dk-floor"/>
    ${cym('cr', 175, 82, 112, 34, 'Crash', 300)}${cym('ri', 735, 104, 125, 38, 'Ride', 300)}
    ${drum('t1', 348, 158, 70, 40, 46, 'Tom 1')}${drum('t2', 528, 158, 70, 40, 46, 'Tom 2')}
    <g class="dk-p dk-dr dk-bd" data-k="bd" style="--c:${IN.bd.col}"><g class="dk-a" style="transform-origin:440px 360px"><circle class="dk-rim" cx="440" cy="360" r="104"/><circle class="dk-front" cx="440" cy="360" r="92"/><circle class="dk-glow" cx="440" cy="360" r="92"/>
      <circle class="dk-logo" cx="440" cy="360" r="44"/></g><text class="dk-lab" x="440" y="366">Bass Drum</text><text class="dk-key" x="440" y="388">${TOUCH ? '' : 'Leertaste'}</text>
      <g class="dk-beater"><rect x="433" y="300" width="14" height="46" rx="4"/><circle cx="440" cy="300" r="12"/></g></g>
    ${cym('hh', 100, 232, 88, 26, 'Hi-Hat', 450)}
    <g class="dk-p dk-cy dk-ho" data-k="ho" style="--c:${IN.ho.col}"><g class="dk-a" style="transform-origin:100px 318px"><rect class="dk-hob" x="30" y="296" width="140" height="44" rx="22"/><rect class="dk-glow" x="30" y="296" width="140" height="44" rx="22"/></g><text class="dk-lab" x="100" y="324">Hi-Hat offen</text><text class="dk-key" x="100" y="358">${IN.ho.key}</text></g>
    ${drum('sn', 238, 348, 92, 54, 34, 'Snare')}${drum('ft', 684, 336, 100, 60, 64, 'Stand-Tom')}
    <g class="dk-sticks"><g class="dk-stick" data-h="L"><g class="dk-sw"><line x1="0" y1="0" x2="-70" y2="-90"/><circle cx="0" cy="0" r="6"/></g><text x="-82" y="-96">L</text></g><g class="dk-stick" data-h="R"><g class="dk-sw"><line x1="0" y1="0" x2="70" y2="-90"/><circle cx="0" cy="0" r="6"/></g><text x="82" y="-96">R</text></g></g>
  </svg>`;
}
const SPOT = { cr: [175, 82], ri: [735, 104], hh: [100, 232], ho: [100, 318], t1: [348, 158], t2: [528, 158], sn: [238, 348], ft: [684, 336], bd: [440, 360] };
function Kit(box, id, onHit) {
  box.innerHTML = kitSVG(id); const svg = box.querySelector('svg'), parts = {}; svg.querySelectorAll('.dk-p').forEach(g => { parts[g.dataset.k] = g; });
  const sticks = { R: svg.querySelector('.dk-stick[data-h=R]'), L: svg.querySelector('.dk-stick[data-h=L]') };
  const home = { R: [600, 470], L: [290, 470] };
  const place = (h, x, y) => { sticks[h].style.transform = `translate(${x}px,${y}px)`; };
  place('R', ...home.R); place('L', ...home.L);
  const api = {
    svg, showSticks(on) { svg.classList.toggle('dk-show', !!on); if (!on) { place('R', ...home.R); place('L', ...home.L); } },
    flash(k, cls) { const g = parts[k]; if (!g) return; g.classList.remove('dk-hit'); void g.getBBox; requestAnimationFrame(() => { g.classList.add('dk-hit'); }); if (cls) { g.classList.add(cls); setTimeout(() => g.classList.remove(cls), 380); } clearTimeout(g._t); g._t = setTimeout(() => g.classList.remove('dk-hit'), 260); },
    target(ks) { Object.keys(parts).forEach(k => parts[k].classList.toggle('dk-tgt', !!(ks && ks.includes(k)))); },
    use(ks) { Object.keys(parts).forEach(k => parts[k].classList.toggle('dk-dim', !!ks && !ks.includes(k))); },
    stick(h, k) { const p = SPOT[k], s = sticks[h]; if (!p || !s) return; place(h, p[0] + (h === 'R' ? -62 : 62), p[1] + 84); s.classList.remove('dk-strike'); void s.getBBox; requestAnimationFrame(() => s.classList.add('dk-strike')); }
  };
  const fire = (k, ev) => { if (!k) return; MT.wake && MT.wake(); onHit(k, ev); };
  svg.addEventListener('pointerdown', ev => { const g = ev.target.closest('.dk-p'); if (!g) return; ev.preventDefault(); fire(g.dataset.k, ev); });
  svg.addEventListener('touchstart', ev => { if (ev.cancelable) ev.preventDefault(); }, { passive: false });
  return api;
}
/* Tastatur (am Computer) */
let KEYH = null; document.addEventListener('keydown', ev => { if (!KEYH || ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey) return; const t = ev.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return; const k = KEYMAP[ev.code]; if (!k) return; ev.preventDefault(); KEYH(k, ev); });

/* ================= Raster (wie ein Step-Sequencer) ================= */
const CNT = ['1', 'e', '+', 'a', '2', 'e', '+', 'a', '3', 'e', '+', 'a', '4', 'e', '+', 'a'];
function gridHTML(p, rows, o = {}) {
  const cols = p.len; let h = `<div class="dg${o.edit ? ' dg-edit' : ''}" style="--n:${cols}"><div class="dg-row dg-cnt"><span class="dg-name"></span>`;
  for (let s = 0; s < cols; s++) h += `<span class="dg-c${s % 4 === 0 ? ' b' : ''}${s % 16 === 0 && s ? ' bar' : ''}${Math.floor(s / 4) % 2 ? ' alt' : ''}" data-s="${s}">${CNT[s % 16]}</span>`;
  h += '</div>';
  rows.forEach(k => { const x = IN[k], row = p.g[k] || ''; h += `<div class="dg-row" data-k="${k}" style="--c:${x.col}"><button type="button" class="dg-name${o.mute && o.mute[k] ? ' muted' : ''}" data-mute="${k}" ${o.edit ? '' : 'tabindex="-1"'}>${esc(x.s || x.n)}</button>`;
    for (let s = 0; s < cols; s++) { const c = row[s] || '.'; h += `<span class="dg-c${s % 4 === 0 ? ' b' : ''}${s % 16 === 0 && s ? ' bar' : ''}${Math.floor(s / 4) % 2 ? ' alt' : ''}${c !== '.' ? ' on v' + (c === 'X' ? 'X' : c === 'g' ? 'g' : 'x') : ''}" data-s="${s}" data-k="${k}"></span>`; }
    h += '</div>'; });
  if (o.stick) { h += '<div class="dg-row dg-st"><span class="dg-name">Hand</span>'; for (let s = 0; s < cols; s++) { const m = o.stick[s] || {}, hs = [...new Set(Object.values(m))].join(''); h += `<span class="dg-c${s % 4 === 0 ? ' b' : ''}${s % 16 === 0 && s ? ' bar' : ''}" data-s="${s}">${hs}${(p.g.bd || '')[s] && p.g.bd[s] !== '.' ? '<i>F</i>' : ''}</span>`; } h += '</div>'; }
  return h + '</div>';
}
function gridNow(box, s) { if (!box) return; box.querySelectorAll('.dg-c.now').forEach(e => e.classList.remove('now')); if (s == null || s < 0) return; box.querySelectorAll(`.dg-c[data-s="${s}"]`).forEach(e => e.classList.add('now')); const c = box.querySelector(`.dg-cnt .dg-c[data-s="${s}"]`), sc = box.querySelector('.dg'); if (c && sc && sc.scrollWidth > sc.clientWidth + 4) { const l = c.offsetLeft, w = sc.clientWidth; if (l < sc.scrollLeft + 70 || l > sc.scrollLeft + w - 40) sc.scrollLeft = Math.max(0, l - 90); } }
function rowsOf(p) { return INS.filter(x => p.g[x.k] && /[^.]/.test(p.g[x.k])).map(x => x.k); }

/* ================= Noten (Schlagzeug-Notation) ================= */
function notationSVG(p, o = {}) {
  const LS = 9, top = 34, yOf = pos => top + 4 * LS - pos * LS / 2, slotW = o.slotW || 19, barPad = 16, barW = 16 * slotW + barPad * 2, W = 36 + p.bars * barW + 8, H = top + 4 * LS + 46;
  let g = `<svg class="dn-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Schlagzeug-Noten">`;
  for (let i = 0; i < 5; i++) g += `<line class="dn-l" x1="6" x2="${W - 4}" y1="${top + i * LS}" y2="${top + i * LS}"/>`;
  g += `<rect class="dn-f" x="12" y="${top + LS}" width="4" height="${2 * LS}"/><rect class="dn-f" x="20" y="${top + LS}" width="4" height="${2 * LS}"/>`;
  g += `<rect class="dn-hl" id="${o.id || 'dnHl'}" x="-40" y="${top - 26}" width="${slotW}" height="${4 * LS + 52}" rx="5"/>`;
  const ev = patEvents(p), X = s => 36 + Math.floor(s / 16) * barW + barPad + (s % 16) * slotW + slotW / 2;
  for (let b = 1; b <= p.bars; b++) { const x = 36 + b * barW; g += `<line class="dn-l" x1="${x}" x2="${x}" y1="${top}" y2="${top + 4 * LS}"/>`; }
  const voices = [{ up: true, f: e => e.k !== 'bd' }, { up: false, f: e => e.k === 'bd' }];
  const restG = (x, d, up) => { const y = up ? top + LS * 1 : top + LS * 3; if (d >= 4) return `<path class="dn-f" d="M${x - 3} ${y - 9} l6 7 -5 6 6 7 c-5-2-9 1-5 6 -7-4-5-10 0-8 l-6-7 5-6z"/>`; let s = `<circle class="dn-f" cx="${x - 2}" cy="${y + 1}" r="2.6"/><path class="dn-st" d="M${x - 2} ${y + 1} q4 1 6-3 l-5 15"/>`; if (d === 1) s += `<circle class="dn-f" cx="${x - 4}" cy="${y + 7}" r="2.6"/><path class="dn-st" d="M${x - 4} ${y + 7} q4 1 6-3"/>`; if (d === 3) s += `<circle class="dn-f" cx="${x + 7}" cy="${y + 2}" r="1.6"/>`; return s; };
  voices.forEach(V => {
    for (let beat = 0; beat < p.bars * 4; beat++) {
      const s0 = beat * 4, on = []; for (let s = s0; s < s0 + 4; s++) { const n = ev.filter(e => e.s === s && V.f(e)); if (n.length) on.push({ s, n }); }
      if (!on.length) { if (V.up || patEvents(p).some(e => e.k === 'bd')) g += restG(X(s0) + slotW * 1.5, 4, V.up); continue; }
      if (on[0].s > s0) g += restG(X(s0), on[0].s - s0, V.up);
      const notes = on.map((o2, i) => ({ s: o2.s, n: o2.n, d: (i + 1 < on.length ? on[i + 1].s : s0 + 4) - o2.s }));
      const stemEnd = [];
      notes.forEach(nt => {
        const x = X(nt.s); let hi = 99, lo = -99;
        nt.n.forEach(e => { const pos = IN[e.k].pos, y = yOf(pos); hi = Math.min(hi, y); lo = Math.max(lo, y); const small = e.v < 0.5, cls = 'dn-n' + (small ? ' g' : '');
          if (pos >= 10) g += `<line class="dn-l" x1="${x - 9}" x2="${x + 9}" y1="${yOf(10)}" y2="${yOf(10)}"/>`;
          if (IN[e.k].x) g += `<path class="dn-x ${cls}" d="M${x - 5} ${y - 4.5}l10 9M${x - 5} ${y + 4.5}l10 -9"/>`;
          else g += `<ellipse class="dn-h ${cls}" cx="${x}" cy="${y}" rx="${small ? 4 : 5.6}" ry="${small ? 3.2 : 4.2}" transform="rotate(-20 ${x} ${y})"/>`;
          if (small) g += `<text class="dn-gp" x="${x}" y="${y + 3}">( )</text>`;
          if (e.k === 'ho') g += `<circle class="dn-o" cx="${x}" cy="${top - 14}" r="3.4"/>`;
          if (e.v > 1.2) g += `<path class="dn-st" d="M${x - 5} ${V.up ? top + 4 * LS + 10 : top - 20} l10 3 -10 3"/>`; });
        const sx = V.up ? x + 5 : x - 5, y1 = V.up ? lo : hi, y2 = V.up ? Math.min(hi - 30, top - 6) : Math.max(lo + 30, top + 4 * LS + 24);
        g += `<line class="dn-st" x1="${sx}" x2="${sx}" y1="${y1}" y2="${y2}"/>`; stemEnd.push({ x: sx, y: y2, d: nt.d });
        if (nt.d === 3) g += `<circle class="dn-f" cx="${x + 10}" cy="${V.up ? hi + 2 : lo + 2}" r="1.8"/>`;
      });
      const fl = stemEnd.filter(e => e.d < 4), dir = V.up ? 1 : -1;
      if (fl.length === 1 && stemEnd.length === 1) { const e = fl[0]; g += `<path class="dn-st" d="M${e.x} ${e.y} q9 ${dir * 8} 8 ${dir * 20}"/>`; if (e.d === 1) g += `<path class="dn-st" d="M${e.x} ${e.y + dir * 7} q9 ${dir * 8} 8 ${dir * 20}"/>`; }
      else if (stemEnd.length > 1) {
        const y = V.up ? Math.min(...stemEnd.map(e => e.y)) : Math.max(...stemEnd.map(e => e.y));
        // Hälse auf eine Höhe ziehen
        stemEnd.forEach(e => { if (e.y !== y) g += `<line class="dn-st" x1="${e.x}" x2="${e.x}" y1="${e.y}" y2="${y}"/>`; });
        g += `<rect class="dn-f" x="${stemEnd[0].x}" y="${V.up ? y : y - 4}" width="${stemEnd[stemEnd.length - 1].x - stemEnd[0].x}" height="4"/>`;
        const y2 = V.up ? y + 7 : y - 11;
        stemEnd.forEach((e, i) => { if (e.d !== 1) return; const nx = stemEnd[i + 1], pv = stemEnd[i - 1];
          if (nx && nx.d === 1) g += `<rect class="dn-f" x="${e.x}" y="${y2}" width="${nx.x - e.x}" height="4"/>`;
          else if (!(pv && pv.d === 1)) { const toR = !!nx && !(pv && pv.d !== 1 && !nx); const w = 8; g += `<rect class="dn-f" x="${toR ? e.x : e.x - w}" y="${y2}" width="${w}" height="4"/>`; } });
      }
    }
  });
  return g + '</svg>';
}
function notationNow(box, p, s, id) { const r = box && box.querySelector('#' + (id || 'dnHl')); if (!r) return; if (s == null || s < 0) { r.setAttribute('x', -40); return; } const slotW = 19, barW = 16 * slotW + 32; r.setAttribute('x', 36 + Math.floor(s / 16) * barW + 16 + (s % 16) * slotW); }

/* ================= Abspielen mit Animation ================= */
/* Eine laufende Wiedergabe (Vorführen, Mitspielen, Aufnahme anhören). Visuelle Schritte über requestAnimationFrame an der Audio-Uhr. */
const RUN = { id: 0, vis: [], raf: 0, onEnd: null };
function visLoop() { const n = now() - lat(); while (RUN.vis.length && RUN.vis[0].t <= n + 0.008) { const v = RUN.vis.shift(); try { v.f(); } catch (e) {} } if (RUN.vis.length) RUN.raf = requestAnimationFrame(visLoop); else { RUN.raf = 0; const f = RUN.onEnd; RUN.onEnd = null; if (f) f(); } }
function visStart(list, onEnd) { cancelAnimationFrame(RUN.raf); RUN.vis = list.sort((a, b) => a.t - b.t); RUN.onEnd = onEnd || null; RUN.id++; RUN.raf = requestAnimationFrame(visLoop); return RUN.id; }
function visStop() { cancelAnimationFrame(RUN.raf); RUN.raf = 0; RUN.vis = []; RUN.onEnd = null; RUN.id++; }

/* ================= 1) Schlagzeugtrainer ================= */
const S = { e: null, view: 'kurs', ask: true, block: null, mode: '', bpm: 0, click: true, help: false, exp: [], taps: [], t0: 0, beat: 0, res: null, fs: false, kit: null, last: null };
function exTimes(e, bpm, t0) { const beat = 60 / bpm, step = beat / 4, g8 = swingIs8(e.p), ev = patEvents(e.p), st = sticking(e.p, e.stick), out = [];
  for (let r = 0; r < e.reps; r++) ev.forEach(x => { const s = x.s, t = t0 + (r * e.p.len) * step + stepTime(s, step, e.swing, g8); out.push({ t, k: x.k, v: x.v, s, r, h: x.k === 'bd' ? 'F' : (st[s] && st[s][x.k]) || 'R' }); });
  return out; }
function curBpm() { return S.bpm || S.e.bpm; }
function demo(onEnd) {
  const e = S.e; if (!e) return; stopAll(); MT.hush && MT.hush(); ensureBuf();
  const bpm = curBpm(), beat = 60 / bpm, step = beat / 4, t0 = now() + 0.15 + 4 * beat, L = exTimes(e, bpm, t0), vis = [];
  setSay(''); S.mode = 'demo'; btns(); S.kit && S.kit.showSticks(true);
  for (let k = 0; k < 4; k++) { MT.click(t0 - (4 - k) * beat, k === 0, 0.6); vis.push({ t: t0 - (4 - k) * beat, f: () => setSay(`<b class="dr-big">${4 - k}</b> … zuhören und zuschauen`) }); }
  vis.push({ t: t0, f: () => setSay('🎬 So geht es – schau auf die Stöcke') });
  L.forEach(x => { hit(x.k, x.t, x.v); vis.push({ t: x.t, f: () => { S.kit.flash(x.k); if (x.h !== 'F') S.kit.stick(x.h, x.k); } }); });
  const tot = e.reps * e.p.len; for (let s = 0; s < tot; s++) { const t = t0 + s * step + stepTime(s % e.p.len, step, e.swing, swingIs8(e.p)) - (s % e.p.len) * step; vis.push({ t, f: () => { const ss = s % e.p.len; gridNow($('#drGrid'), ss); notationNow($('#drNotes'), e.p, ss); } }); }
  vis.push({ t: t0 + tot * step + 0.3, f: () => {} });
  MT.pbStart(() => { visStop(); endMode(); });
  visStart(vis, () => { MT.pbDone(); endMode(); if (onEnd) onEnd(); });
}
function endMode() { S.mode = ''; gridNow($('#drGrid'), null); notationNow($('#drNotes'), S.e && S.e.p, null); if (S.kit) { S.kit.target(null); S.kit.showSticks(false); } btns(); }
function stopAll() { visStop(); if (S.mode === 'play') { S.mode = ''; } KEYH = KEYH; }
function play() {
  const e = S.e; if (!e) return; stopAll(); MT.hush && MT.hush(); ensureBuf();
  const bpm = curBpm(), beat = 60 / bpm, step = beat / 4; S.beat = beat; S.t0 = now() + 0.2 + 4 * beat; S.exp = exTimes(e, bpm, S.t0); S.taps = []; S.res = null; S.playBpm = bpm;
  S.exp.forEach(x => { x.q = null; x.dt = null; });
  // Zeitfenster je Schlag: höchstens knapp die Hälfte des Abstands zum Nachbarn auf derselben Trommel
  S.exp.forEach((x, i) => { const same = S.exp.filter(y => y !== x && y.k === x.k).map(y => Math.abs(y.t - x.t)), gap = same.length ? Math.min(...same) : 9; x.win = Math.min(0.18 * beat + 0.05, 0.48 * gap, 0.22); x.good = x.win * 0.5; void i; });
  $('#drRes').hidden = true; S.mode = 'play'; btns(); if (!S.fs) fullscreen(true);
  const vis = [], tot = e.reps * e.p.len, end = S.t0 + tot * step;
  for (let k = 0; k < 4; k++) { MT.click(S.t0 - (4 - k) * beat, k === 0, 0.8); vis.push({ t: S.t0 - (4 - k) * beat, f: () => setSay(`<b class="dr-big">${4 - k}</b> … gleich bist du dran`) }); }
  vis.push({ t: S.t0, f: () => setSay('🥁 Jetzt du!') });
  if (S.click) for (let b = 0; b < tot / 4; b++) MT.click(S.t0 + b * beat, b % 4 === 0, 0.55);
  if (S.help) S.exp.forEach(x => hit(x.k, x.t, x.v * 0.35));
  // Ziele kurz vorher aufleuchten lassen
  const byStep = {}; S.exp.forEach(x => { const key = x.r + ':' + x.s; (byStep[key] = byStep[key] || []).push(x); });
  Object.values(byStep).forEach(arr => { const t = arr[0].t; vis.push({ t: t - Math.min(0.35, beat * 0.5), f: () => S.kit.target(arr.map(a => a.k)) }); });
  for (let s = 0; s < tot; s++) { const t = S.t0 + s * step; vis.push({ t, f: () => { const ss = s % e.p.len; gridNow($('#drGrid'), ss); notationNow($('#drNotes'), e.p, ss); } }); }
  vis.push({ t: end + 0.25, f: () => { S.kit.target(null); } });
  MT.pbStart(() => { visStop(); endMode(); });
  visStart(vis, () => { MT.pbDone(); if (S.mode === 'play') finish(); });
}
function onTap(k, ev) {
  const t = tapTime(ev); hit(k, 0, 1);
  if (S.mode === 'play' && S.e) {
    S.taps.push({ t, k });
    const c = S.exp.filter(x => !x.q && x.k === k && Math.abs(x.t - t) <= x.win).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
    if (c) { c.dt = t - c.t; c.q = Math.abs(c.dt) <= c.good ? 'hit' : 'ok'; S.kit.flash(k, c.q === 'hit' ? 'dk-good' : 'dk-ok'); markCell(c); }
    else { S.taps[S.taps.length - 1].extra = true; S.kit.flash(k, 'dk-bad'); }
  } else S.kit && S.kit.flash(k);
}
function markCell(x) { if (x.r !== S.e.reps - 1 && S.e.reps > 1 && x.q === 'hit') return; const c = $(`#drGrid .dg-c[data-k="${x.k}"][data-s="${x.s}"]`); if (c) { c.classList.remove('q-hit', 'q-ok', 'q-miss'); c.classList.add('q-' + x.q); } }
function finish() {
  const e = S.e; S.mode = ''; S.exp.forEach(x => { if (!x.q) { x.q = 'miss'; markCell(x); } });
  const n = S.exp.length, hitN = S.exp.filter(x => x.q === 'hit').length, okN = S.exp.filter(x => x.q === 'ok').length, miss = n - hitN - okN, extra = S.taps.filter(t => t.extra).length;
  const pc = Math.round((hitN + okN * 0.6) / n * 100), pass = pc >= 75 && extra <= Math.max(2, Math.round(n * 0.2));
  const tempoOk = S.playBpm >= e.bpm, stars = pass ? (pc >= 95 && extra === 0 ? 3 : pc >= 85 ? 2 : 1) : 0;
  const dts = S.exp.filter(x => x.dt != null).map(x => x.dt), mean = dts.length ? dts.reduce((a, b) => a + b, 0) / dts.length : 0;
  const drift = Math.abs(mean) > 0.03 ? ` Im Schnitt warst du <b>${Math.round(Math.abs(mean) * 1000)} ms zu ${mean < 0 ? 'früh' : 'spät'}</b>${mean < 0 ? ' – nicht hetzen!' : ' – ruhig etwas früher tippen.'}` : dts.length > 3 ? ' Dein Timing ist sehr genau! 👍' : '';
  const D = data(); let done = false;
  if (!e.free) { D.runs = (D.runs || 0) + 1; if (pass && tempoOk) { D.done[e.n] = Math.max(D.done[e.n] || 0, stars); if (e.n < 250) D.cur = e.n + 1; done = true; } MT.save(); if (done) MT.gain(stars === 3 ? 2 : 1, stars === 3 ? '+2 Punkte – perfekt im Takt!' : undefined); try { MT.fortLog && MT.fortLog('dr', 'Übung ' + e.n + ' · ' + e.title, pass && tempoOk); } catch (x) {} if (done) try { MT.daily && MT.daily('dr'); } catch (x) {} }
  S.res = { pass, stars, pc };
  const r = $('#drRes'); r.hidden = false; r.className = 'dr-res ' + (pass ? 'ok' : 'no');
  const txt = `<b>${hitN}</b> von ${n} Schlägen pünktlich${okN ? `, <b>${okN}</b> knapp daneben` : ''}${miss ? `, <b>${miss}</b> verpasst` : ''}${extra ? `, <b>${extra}</b> ${extra === 1 ? 'Schlag' : 'Schläge'} zu viel oder auf der falschen Trommel` : ''} – <b>${pc} %</b>.${drift}`;
  const slow = pass && !tempoOk && !e.free ? `<p style="margin:6px 0 0">Gut gemacht im Übungstempo ${S.playBpm}! Geschafft zählt die Übung ab Tempo <b>${e.bpm}</b> – stell den Regler höher.</p>` : '';
  r.innerHTML = `<div class="dr-stars">${pass ? '★'.repeat(stars) + '<span>' + '★'.repeat(3 - stars) + '</span>' : '💪'}</div><div><b>${pass ? (tempoOk || e.free ? 'Geschafft!' : 'Sehr gut!') : 'Noch nicht ganz.'}</b> ${txt}${pass ? '' : ' Ab 75 % ist die Übung geschafft – schau sie dir nochmal an.'}</div>${slow}
    <div class="dr-legend"><span class="q-hit">pünktlich</span><span class="q-ok">knapp</span><span class="q-miss">verpasst</span></div>
    <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" id="drMine" type="button">🎧 Meine Aufnahme anhören</button>${done && e.n < 250 ? '<button class="btn primary" id="drNext" type="button">Nächste Übung ➡</button>' : ''}<button class="btn${done ? '' : ' primary'}" id="drAgain" type="button">🔁 Nochmal</button></div>`;
  S.last = { taps: S.taps.map(t => ({ t: t.t - S.t0, k: t.k })), bpm: S.playBpm };
  $('#drMine').onclick = () => playMine();
  const nx = $('#drNext'); if (nx) nx.onclick = () => pick(e.n + 1);
  $('#drAgain').onclick = () => { $('#drRes').hidden = true; clearMarks(); play(); };
  setSay(''); btns(); S.kit.target(null);
  setTimeout(() => r.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
}
function clearMarks() { $$('#drGrid .dg-c').forEach(c => c.classList.remove('q-hit', 'q-ok', 'q-miss')); }
/* Aufnahme anhören: deine Schläge mit Animation, dazu leise der Klick */
function playMine() {
  if (!S.last) return; stopAll(); MT.hush && MT.hush(); ensureBuf();
  const beat = 60 / S.last.bpm, t0 = now() + 0.2, vis = [], tot = S.e.reps * S.e.p.len;
  for (let b = 0; b < tot / 4; b++) MT.click(t0 + b * beat, b % 4 === 0, 0.35);
  S.last.taps.forEach(x => { if (x.t < -beat) return; hit(x.k, t0 + x.t, 1); vis.push({ t: t0 + x.t, f: () => S.kit.flash(x.k) }); });
  for (let s = 0; s < tot; s++) vis.push({ t: t0 + s * beat / 4, f: () => { gridNow($('#drGrid'), s % S.e.p.len); notationNow($('#drNotes'), S.e.p, s % S.e.p.len); } });
  vis.push({ t: t0 + tot * beat / 4 + 0.4, f: () => {} });
  S.mode = 'mine'; btns(); setSay('🎧 Deine Aufnahme');
  MT.pbStart(() => { visStop(); endMode(); setSay(''); });
  visStart(vis, () => { MT.pbDone(); endMode(); setSay(''); });
}
function setSay(h) { const el = $('#drSay'); if (el) el.innerHTML = h; }
function btns() {
  const d = $('#drDemo'), p = $('#drPlay'); if (!d) return;
  d.textContent = S.mode === 'demo' ? '■ Stopp' : '🎬 Vorführen'; p.textContent = S.mode === 'play' ? '■ Abbrechen' : '🥁 Jetzt du';
  d.classList.toggle('primary', !S.res && S.mode !== 'play' && S.mode !== 'demo' && !S.watched); p.classList.toggle('primary', (S.watched || !!S.res) && S.mode !== 'play');
  d.disabled = S.mode === 'play'; p.disabled = S.mode === 'demo';
}
function load(e) { stopAll(); S.e = e; S.res = null; S.last = null; S.watched = false; S.bpm = e.bpm; S.mode = ''; }
function render() {
  const v = $('#v-dr'); if (!v) return; css();
  const D = data(); if (!S.block) S.block = blockOf(Math.min(250, D.cur || 1));
  if (S.view === 'kurs' && S.ask && !S.custom) { renderAsk(v); return; }
  v.innerHTML = `<button class="btn small ghost back" id="drBack">← Menü</button><h1>Schlagzeugtrainer</h1>
    <p class="lead">Jede Übung wird dir zuerst <b>vorgeführt</b> – schau auf die Stöcke und hör genau hin. Dann bist <b>du dran</b>: Tippe auf dem Schlagzeug unten mit, genau im Takt. Mit mehreren Fingern geht auch gleichzeitig.</p>
    <div class="dr-tabs"><button type="button" data-tab="kurs" aria-pressed="${!S.custom}">250 Übungen</button><button type="button" data-go="drk">Mein Schlagzeug</button><button type="button" data-go="beat">Beat-Generator</button></div>
    <div id="drNav"></div>
    <div class="panel dr-main" id="drMain">
      <div class="dr-head"><h2 id="drTitle"></h2><div class="dr-tags" id="drTags"></div></div>
      <p id="drTip" class="dr-tip"></p>
      <div class="dr-show"><div class="dr-notes" id="drNotes"></div><div class="dr-gridbox" id="drGrid"></div></div>
      <div id="drSay" class="dr-say" aria-live="polite"></div>
      <div class="dr-kit" id="drKit"></div>
      <div class="dr-bar"><button class="btn primary" id="drDemo" type="button"></button><button class="btn" id="drPlay" type="button"></button><button class="btn ghost" id="drFs" type="button">⛶ Vollbild</button>
        <span class="dr-tempo">Tempo <input type="range" id="drBpm" min="40" max="160" step="2"> <b id="drBpmV"></b></span></div>
      <div class="dr-opt"><label><input type="checkbox" id="drClick" ${S.click ? 'checked' : ''}> Metronom beim Mitspielen</label><label><input type="checkbox" id="drHelp" ${S.help ? 'checked' : ''}> Übung leise mitlaufen lassen (Hilfe)</label><label><input type="checkbox" id="drNoteOn" ${D.notes === false ? '' : 'checked'}> Noten zeigen</label></div>
      <div class="dr-res" id="drRes" hidden></div>
      <p class="dr-hint">${TOUCH ? 'Tipp: Leg das iPad flach auf den Tisch und tippe mit zwei Fingern wie mit zwei Stöcken. Für genaues Timing Kopfhörer mit Kabel nehmen (Bluetooth verzögert).' : 'Am Computer geht es auch mit der Tastatur: Leertaste = Bass Drum, F = Snare, D = Hi-Hat, E = Hi-Hat offen, R = Crash, U/I = Tom 1/2, K = Stand-Tom, O = Ride.'}</p>
    </div>`;
  $('#drBack').onclick = () => { stopAll(); MT.show('home'); };
  v.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.custom = null; S.view = 'kurs'; S.e = null; render(); });
  v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => MT.show(b.dataset.go));
  $('#drDemo').onclick = () => { if (S.mode === 'demo') { MT.hush(); return; } S.watched = true; demo(() => { btns(); }); btns(); };
  $('#drPlay').onclick = () => { if (S.mode === 'play') { MT.hush(); setSay(''); return; } clearMarks(); play(); };
  $('#drFs').onclick = () => fullscreen(!S.fs);
  $('#drBpm').oninput = ev => { S.bpm = +ev.target.value; $('#drBpmV').textContent = S.bpm; };
  $('#drClick').onchange = ev => { S.click = ev.target.checked; };
  $('#drHelp').onchange = ev => { S.help = ev.target.checked; };
  $('#drNoteOn').onchange = ev => { data().notes = ev.target.checked; MT.save(); renderEx(); };
  S.kit = Kit($('#drKit'), 'drKitSvg', onTap); KEYH = onTap;
  if (S.custom) { if (!S.e || S.e !== S.custom) load(S.custom); }
  else if (!S.e || S.e.free) load(ex(Math.min(250, D.cur || 1)));
  nav(); renderEx();
}
function renderAsk(v) {
  const D = data(), cur = Math.min(250, D.cur || 1), done = Object.keys(D.done || {}).length;
  const opts = BLOCKS.map(b => `<optgroup label="${esc(b.n)}">${(ex(1), EX).filter(e => e.blk === b.id).map(e => `<option value="${e.n}"${e.n === cur ? ' selected' : ''}>${e.n} · ${esc(e.title)}${D.done[e.n] ? ' ' + '★'.repeat(D.done[e.n]) : ''}</option>`).join('')}</optgroup>`).join('');
  v.innerHTML = `<button class="btn small ghost back" id="drBack">← Menü</button><h1>Schlagzeugtrainer</h1>
    <div class="dr-tabs"><button type="button" aria-pressed="true">250 Übungen</button><button type="button" data-go="drk">Mein Schlagzeug</button><button type="button" data-go="beat">Beat-Generator</button></div>
    <div class="panel dr-ask"><h2>Wo möchtest du anfangen?</h2>
      <p style="color:var(--mut);margin:0 0 12px">${done ? `Du hast schon ${done} von 250 Übungen geschafft.` : '250 Übungen – von den ersten Viertelschlägen bis zum Groove mit Fill in Tempo 140.'}</p>
      <div class="dr-askb"><button type="button" class="btn${cur > 1 ? '' : ' primary'}" data-go1="1">▶ Von vorne beginnen<small>Übung 1: ${esc(ex(1).title)}</small></button>
      ${cur > 1 ? `<button type="button" class="btn primary" data-go1="${cur}">⏩ Weitermachen<small>Übung ${cur}: ${esc(ex(cur).title)}</small></button>` : ''}</div>
      <label style="display:block;font-weight:800;margin:16px 0 6px" for="drAskSel">Bei einer bestimmten Übung starten</label>
      <div class="row" style="gap:8px;flex-wrap:wrap"><select id="drAskSel" class="dr-sel" style="flex:1;min-width:240px">${opts}</select><button type="button" class="btn primary" id="drAskGo">Los ➡</button></div>
    </div>`;
  $('#drBack').onclick = () => MT.show('home');
  v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => MT.show(b.dataset.go));
  const go = n => { S.ask = false; S.e = null; D.cur = n; MT.save(); S.block = blockOf(n); render(); };
  v.querySelectorAll('[data-go1]').forEach(b => b.onclick = () => go(+b.dataset.go1));
  $('#drAskGo').onclick = () => go(+$('#drAskSel').value);
}
function nav() {
  const box = $('#drNav'); if (!box) return; const D = data();
  if (S.custom) { box.innerHTML = `<p style="margin:4px 0 10px;color:var(--mut)">Du übst deinen eigenen Beat aus dem Beat-Generator. <button class="btn small ghost" id="drBackBeat" type="button">← zurück zum Beat-Generator</button></p>`; $('#drBackBeat').onclick = () => MT.show('beat'); return; }
  const cnt = id => { let a = 0, t = 0; for (let i = 1; i <= 250; i++) if (ex(i).blk === id) { t++; if (D.done[i]) a++; } return [a, t]; };
  box.innerHTML = `<div class="dr-blocks">${BLOCKS.map(b => { const [a, t] = cnt(b.id); return `<button type="button" data-b="${b.id}" aria-pressed="${S.block === b.id}">${b.n}<small>${a}/${t}</small></button>`; }).join('')}</div>
    <p style="margin:0 0 8px;color:var(--mut);font-size:14.5px">${esc(BLOCKS.find(b => b.id === S.block).d)}</p>
    <div class="dr-nums">${EX.filter(e => e.blk === S.block).map(e => `<button type="button" data-n="${e.n}" class="${D.done[e.n] ? 'done' : ''}${S.e && S.e.n === e.n ? ' cur' : ''}" title="${esc(e.title)}">${e.n}${D.done[e.n] ? `<i>${'★'.repeat(D.done[e.n])}</i>` : ''}</button>`).join('')}</div>`;
  box.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { S.block = b.dataset.b; nav(); });
  box.querySelectorAll('[data-n]').forEach(b => b.onclick = () => pick(+b.dataset.n));
}
function pick(n) { MT.hush && MT.hush(); const D = data(); D.cur = n; MT.save(); S.block = blockOf(n); load(ex(n)); nav(); renderEx(); const p = $('#drTitle'); if (p && !S.fs) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
function renderEx() {
  const e = S.e; if (!e || !$('#drTitle')) return;
  $('#drTitle').textContent = (e.free ? '' : `Übung ${e.n} von 250: `) + e.title;
  const rows = rowsOf(e.p), tags = [`<span class="t">⏱ Tempo ${e.bpm}</span>`, `<span>${e.p.bars === 1 ? '1 Takt' : e.p.bars + ' Takte'}${e.reps > 1 ? ' × ' + e.reps : ''}</span>`];
  if (rows.includes('bd')) tags.push('<span class="f">🦶 Fuß</span>'); if (rows.some(k => k !== 'bd')) tags.push('<span class="h">✋ Hände</span>'); if (e.swing) tags.push('<span>Swing</span>');
  $('#drTags').innerHTML = tags.join('');
  $('#drTip').textContent = e.tip || 'Erst „Vorführen“ anschauen, dann „Jetzt du“. Das Metronom zählt einen Takt vor.';
  const D = data(), st = sticking(e.p, e.stick);
  $('#drNotes').hidden = D.notes === false; $('#drNotes').innerHTML = D.notes === false ? '' : notationSVG(e.p);
  $('#drGrid').innerHTML = gridHTML(e.p, rows, { stick: st });
  S.kit && S.kit.use(rows);
  $('#drBpm').value = S.bpm; $('#drBpmV').textContent = S.bpm; $('#drRes').hidden = !S.res; setSay(''); btns();
  if (!e.free) $$('#drNav .dr-nums button').forEach(b => b.classList.toggle('cur', +b.dataset.n === e.n));
}
function fullscreen(on) {
  const p = $('#drMain'); S.fs = !!on && !!p; if (p) p.classList.toggle('dr-fs', S.fs);
  document.documentElement.classList.toggle('dr-noscroll', S.fs);
  const b = $('#drFs'); if (b) b.textContent = S.fs ? '✕ Vollbild beenden' : '⛶ Vollbild';
  try { const d = document, el = d.documentElement; if (S.fs && !d.fullscreenElement && !d.webkitFullscreenElement) { const r = el.requestFullscreen || el.webkitRequestFullscreen; if (r) { const x = r.call(el); if (x && x.catch) x.catch(() => {}); } } if (!S.fs && (d.fullscreenElement || d.webkitFullscreenElement)) { const x = (d.exitFullscreen || d.webkitExitFullscreen).call(d); if (x && x.catch) x.catch(() => {}); } } catch (e) {}
}

/* ================= 2) Mein Schlagzeug (frei spielen + Aufnahme) ================= */
const K = { kit: null, rec: false, t0: 0, taps: [], bpm: 90, click: false, clickT: 0, clickIv: 0, sel: -1 };
function kitTap(k, ev) {
  hit(k, 0, 1); K.kit.flash(k);
  if (K.rec) { K.taps.push({ t: tapTime(ev) - K.t0, k }); const n = $('#dkCount'); if (n) n.textContent = K.taps.length + ' Schläge'; }
}
function clickRun(on) {
  clearInterval(K.clickIv); K.clickIv = 0; if (!on) return; const beat = 60 / K.bpm; let n = 0; K.clickT = now() + 0.1;
  const sched = () => { while (K.clickT < now() + 0.25) { MT.click(K.clickT, n % 4 === 0, 0.5); K.clickT += beat; n++; } }; sched(); K.clickIv = setInterval(sched, 60);
}
function recStart() { MT.hush && MT.hush(); ensureBuf(); K.rec = true; K.taps = []; K.t0 = now(); if (K.click) { clickRun(true); K.t0 = K.clickT; } kitBtns(); const n = $('#dkCount'); if (n) n.textContent = 'Los – spiel einfach!'; }
function recStop() {
  K.rec = false; clickRun(false);
  if (K.taps.length) { const D = data(); const name = 'Aufnahme ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); D.recs.unshift({ name, bpm: K.bpm, click: K.click, taps: K.taps.map(x => [Math.round(x.t * 1000), x.k]) }); D.recs = D.recs.slice(0, 6); MT.save(); K.sel = 0; }
  kitBtns(); renderRecs();
}
function recPlay(i) {
  const D = data(), r = D.recs[i]; if (!r) return; MT.hush && MT.hush(); ensureBuf();
  const t0 = now() + 0.15, vis = [], last = r.taps.length ? r.taps[r.taps.length - 1][0] / 1000 : 0;
  if (r.click) { const beat = 60 / r.bpm; for (let t = 0; t <= last + 0.01; t += beat) MT.click(t0 + t, Math.round(t / beat) % 4 === 0, 0.35); }
  r.taps.forEach(([ms, k]) => { const t = t0 + ms / 1000; if (ms < -500) return; hit(k, t, 1); vis.push({ t, f: () => K.kit.flash(k) }); });
  vis.push({ t: t0 + last + 0.5, f: () => {} });
  MT.pbStart(() => { visStop(); });
  visStart(vis, () => { MT.pbDone(); });
}
/* Aufnahme ins Raster übernehmen (auf Sechzehntel gerundet, höchstens 4 Takte) */
function recToBeat(i) {
  const D = data(), r = D.recs[i]; if (!r || !r.taps.length) return; const step = 60 / r.bpm / 4;
  const first = r.click ? 0 : r.taps[0][0] / 1000; let maxS = 0; const hits = r.taps.map(([ms, k]) => { const s = Math.max(0, Math.round((ms / 1000 - first) / step)); maxS = Math.max(maxS, s); return [s, k]; });
  const bars = Math.min(4, Math.max(1, Math.ceil((maxS + 1) / 16))), p = emptyPat(bars); hits.forEach(([s, k]) => { if (s < p.len) p.g[k] = p.g[k].slice(0, s) + 'x' + p.g[k].slice(s + 1); });
  B.p = p; B.bpm = r.bpm; B.name = r.name; MT.show('beat'); MT.toast('Deine Aufnahme steht jetzt im Raster (auf Sechzehntel gerundet).');
}
function kitBtns() { const b = $('#dkRec'); if (!b) return; b.textContent = K.rec ? '■ Aufnahme beenden' : '⏺ Aufnehmen'; b.classList.toggle('rec', K.rec); }
function renderRecs() {
  const box = $('#dkRecs'); if (!box) return; const D = data();
  if (!D.recs.length) { box.innerHTML = '<p style="color:var(--mut);margin:6px 0 0">Noch keine Aufnahme. Tippe auf „⏺ Aufnehmen“ und spiel los.</p>'; return; }
  box.innerHTML = D.recs.map((r, i) => `<div class="dk-rec${i === K.sel ? ' sel' : ''}"><b>${esc(r.name)}</b><small>${r.taps.length} Schläge${r.click ? ' · Tempo ' + r.bpm : ''}</small>
    <span><button class="btn small" data-rp="${i}" type="button">▶ Anhören</button><button class="btn small ghost" data-rb="${i}" type="button">Ins Raster</button><button class="btn small ghost" data-rd="${i}" type="button" aria-label="Löschen">🗑</button></span></div>`).join('');
  box.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => recPlay(+b.dataset.rp));
  box.querySelectorAll('[data-rb]').forEach(b => b.onclick = () => recToBeat(+b.dataset.rb));
  box.querySelectorAll('[data-rd]').forEach(b => b.onclick = () => { D.recs.splice(+b.dataset.rd, 1); MT.save(); renderRecs(); });
}
function renderKit() {
  const v = $('#v-drk'); if (!v) return; css();
  v.innerHTML = `<button class="btn small ghost back" id="dkBack">← Menü</button><h1>Mein Schlagzeug</h1>
    <p class="lead">Spiel einfach los – tippe auf Trommeln und Becken, gern mit mehreren Fingern. Mit <b>⏺ Aufnehmen</b> hältst du dein Spiel fest und kannst es dir anhören oder in den Beat-Generator übernehmen.</p>
    <div class="dr-tabs"><button type="button" data-go="dr">250 Übungen</button><button type="button" aria-pressed="true">Mein Schlagzeug</button><button type="button" data-go="beat">Beat-Generator</button></div>
    <div class="panel"><div class="dr-kit dk-big" id="dkKit"></div>
      <div class="dr-bar"><button class="btn primary" id="dkRec" type="button"></button><span id="dkCount" class="dr-mut"></span>
      <label class="dr-tempo"><input type="checkbox" id="dkClick" ${K.click ? 'checked' : ''}> Metronom</label><span class="dr-tempo">Tempo <input type="range" id="dkBpm" min="50" max="180" step="2" value="${K.bpm}"> <b id="dkBpmV">${K.bpm}</b></span></div>
      <h3 style="margin:14px 0 4px">Meine Aufnahmen</h3><div id="dkRecs"></div>
      <p class="dr-hint">${data() && MT.school() ? 'Auf dem Leihgerät werden die Aufnahmen nicht dauerhaft gespeichert.' : 'Die letzten 6 Aufnahmen bleiben auf diesem Gerät gespeichert.'}</p></div>`;
  $('#dkBack').onclick = () => { if (K.rec) recStop(); MT.show('home'); };
  v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (K.rec) recStop(); MT.show(b.dataset.go); });
  $('#dkRec').onclick = () => K.rec ? recStop() : recStart();
  $('#dkClick').onchange = ev => { K.click = ev.target.checked; if (!K.rec) { clickRun(K.click); } else clickRun(K.click); };
  $('#dkBpm').oninput = ev => { K.bpm = +ev.target.value; $('#dkBpmV').textContent = K.bpm; if (K.clickIv) clickRun(true); };
  K.kit = Kit($('#dkKit'), 'dkKitSvg', kitTap); KEYH = kitTap; kitBtns(); renderRecs();
}

/* ================= 3) Beat-Generator ================= */
const emptyPat = bars => { const p = { bars, len: 16 * bars, g: {} }; INS.forEach(x => { p.g[x.k] = '.'.repeat(p.len); }); return p; };
const B = { p: null, bpm: 96, swing: 0, play: false, step: 0, nextT: 0, iv: 0, style: 'rock', level: 2, fill: true, mute: {}, name: '', kit: null, showKit: true, seed: 1 };
const STYLES = {
  rock: { n: 'Rock', bpm: 100, sw: 0 }, pop: { n: 'Pop', bpm: 96, sw: 0 }, disco: { n: 'Disco / House', bpm: 120, sw: 0 }, funk: { n: 'Funk', bpm: 92, sw: 0 },
  hiphop: { n: 'Hip-Hop', bpm: 88, sw: 0.22 }, reggae: { n: 'Reggae', bpm: 76, sw: 0.2 }, bossa: { n: 'Bossa Nova', bpm: 120, sw: 0 }, shuffle: { n: 'Shuffle / Blues', bpm: 96, sw: 0.33 },
  ballade: { n: 'Ballade', bpm: 70, sw: 0 }, marsch: { n: 'Marsch', bpm: 112, sw: 0 }, samba: { n: 'Samba', bpm: 100, sw: 0 }, metal: { n: 'Metal', bpm: 140, sw: 0 }
};
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* Beat erzeugen: Grundmuster der Stilrichtung + Zufall je nach „wie viel los ist“ (1–3) + Fill am Ende */
function generate(style, level, bars, fill, seed) {
  const r = rng(seed * 7919 + style.length * 31), p = emptyPat(bars), set = (k, s, c = 'x') => { if (s >= 0 && s < p.len) p.g[k] = p.g[k].slice(0, s) + c + p.g[k].slice(s + 1); }, has = (k, s) => p.g[k][s] !== '.';
  const per = (fn) => { for (let b = 0; b < bars; b++) for (let i = 0; i < 16; i++) fn(b * 16 + i, i, b); };
  const pick = a => a[Math.floor(r() * a.length)], chance = x => r() < x;
  const kickVar = [[0, 8], [0, 8, 10], [0, 6, 8], [0, 7, 8, 10], [0, 2, 8, 10], [0, 3, 8, 11], [0, 6, 10], [0, 8, 11, 14]];
  const kick = [pick(kickVar.slice(0, 2 + level * 2)), pick(kickVar.slice(0, 2 + level * 2))];
  switch (style) {
    case 'rock': per((s, i, b) => { if (i % 2 === 0) set(level === 3 && chance(0.5) ? 'ri' : 'hh', s, i % 4 === 0 ? 'X' : 'x'); if (i === 4 || i === 12) set('sn', s); if (kick[b % 2].includes(i)) set('bd', s); }); if (level > 1 && chance(0.6)) { const s = 14 + 16 * (bars - 1); set('hh', s, '.'); set('ho', s); } break;
    case 'pop': per((s, i, b) => { if (level >= 2 ? true : i % 2 === 0) set('hh', s, i % 4 === 0 ? 'X' : (i % 2 ? 'g' : 'x')); if (i === 4 || i === 12) set('sn', s); if ([0, 6, 8].concat(level > 1 && b % 2 ? [10] : []).includes(i)) set('bd', s); }); break;
    case 'disco': per((s, i) => { if (i % 4 === 0) set('bd', s); if (i % 4 === 2) set('ho', s); else if (level > 1 && i % 2 === 0) set('hh', s); if (level === 3 && i % 2 === 1) set('hh', s, 'g'); if (i === 4 || i === 12) set('sn', s); }); break;
    case 'funk': per((s, i, b) => { set('hh', s, i % 4 === 0 ? 'X' : 'x'); if (i === 4 || i === 12) set('sn', s); else if (level > 1 && [7, 9, 15, 1].includes(i) && chance(0.35 * level)) set('sn', s, 'g'); if ([0, 2, 10, 13].concat(b % 2 ? [7] : [6]).filter((x, j) => j < 3 + level).includes(i)) set('bd', s); }); if (chance(0.5)) { set('hh', 14, '.'); set('ho', 14); } break;
    case 'hiphop': per((s, i, b) => { if (i % 2 === 0) set('hh', s, i % 4 === 0 ? 'x' : 'X'); if (level === 3 && i % 4 === 3 && chance(0.4)) set('hh', s, 'g'); if (i === 4 || i === 12) set('sn', s); if ([0, 7, 10].concat(b % 2 && level > 1 ? [11, 15] : []).includes(i)) set('bd', s); if (level > 1 && i === 15 && chance(0.4)) set('sn', s, 'g'); }); break;
    case 'reggae': per((s, i) => { if (i % 2 === 0) set('hh', s); if (i === 8) { set('sn', s); set('bd', s); } if (level >= 2 && (i === 0)) set('bd', s, level === 3 ? 'x' : '.'); if (level === 3 && i === 14 && chance(0.5)) set('ho', s); }); break;
    case 'bossa': per((s, i, b) => { if (i % 2 === 0) set(level > 1 ? 'ri' : 'hh', s); if ([0, 3, 4, 7, 8, 11, 12, 15].includes(i)) set('bd', s, i % 4 === 0 ? 'x' : 'g'); const cl = b % 2 ? [2, 6, 10] : [0, 3, 6, 10, 13]; if (cl.includes(i)) set('sn', s); }); break;
    case 'shuffle': per((s, i) => { if (i % 2 === 0) set(level > 1 ? 'ri' : 'hh', s); if (i === 4 || i === 12) set('sn', s); if (i % 8 === 0 || (level > 1 && i === 14) || (level === 3 && i === 6)) set('bd', s); if (level === 3 && [2, 10].includes(i)) set('sn', s, 'g'); }); break;
    case 'ballade': per((s, i, b) => { if (i % 2 === 0) set(b % 2 && level > 1 ? 'ri' : 'hh', s, 'x'); if (i === 8 || (level > 1 && i === 12 && b % 2)) set('sn', s); if ([0, 10].concat(level > 1 ? [6] : []).includes(i)) set('bd', s); }); set('cr', 0); break;
    case 'marsch': per((s, i, b) => { if (i % 8 === 0) { set('bd', s); set('cr', s); } const fig = [[0, 2, 3, 4, 6, 8, 10, 11, 12, 14], [0, 4, 6, 7, 8, 12, 13, 14, 15]][b % 2]; if (fig.includes(i) && (level > 1 || i % 2 === 0)) set('sn', s, i % 4 === 0 ? 'X' : 'x'); }); break;
    case 'samba': per((s, i) => { set('hh', s, i % 4 === 3 ? 'X' : 'g'); if ([0, 3, 4, 7, 8, 11, 12, 15].includes(i)) set('bd', s, i % 4 === 0 ? 'x' : 'X'); if (level > 1 && [2, 6, 9, 13].includes(i)) set('sn', s, chance(0.5) ? 'x' : 'g'); }); break;
    case 'metal': per((s, i) => { if (i % 4 === 0) set(level > 1 ? 'cr' : 'ri', s); if (i === 4 || i === 12) set('sn', s, 'X'); if (level === 1 ? i % 2 === 0 : true) set('bd', s); }); break;
  }
  if (level === 3 && chance(0.5)) set('cr', 0);
  if (fill && style !== 'marsch') {
    const f0 = (bars - 1) * 16 + (level === 1 ? 12 : 8), toms = ['sn', 't1', 't2', 'ft'];
    for (let s = f0; s < p.len; s++) INS.forEach(x => { if (x.k !== 'bd') set(x.k, s, '.'); });
    const len = p.len - f0, dens = level === 1 ? 2 : (chance(0.5) ? 1 : 2);
    for (let j = 0; j < len; j += dens) { const k = toms[Math.min(3, Math.floor(j / len * 4))]; set(k, f0 + j, j === 0 ? 'X' : 'x'); }
    if (level > 1) set('bd', p.len - 1 - (dens === 1 ? 1 : 0), 'x');
    set('cr', 0); set('hh', 0, '.'); set('ri', 0, '.');
  }
  return p;
}
function beatCols() { return B.p.len; }
function beatSched() {
  const step = 60 / B.bpm / 4, g8 = swingIs8(B.p);
  while (B.nextT < now() + 0.12) {
    const s = B.step, t = B.nextT + (B.swing ? stepTime(s % 2 === 1 || (g8 && s % 4 === 2) ? s : s, step, B.swing, g8) - s * step : 0);
    INS.forEach(x => { const c = B.p.g[x.k][s]; if (c && c !== '.' && !B.mute[x.k]) { hit(x.k, t, VEL[c]); RUN.vis.push({ t, f: () => { if (B.kit && B.showKit) B.kit.flash(x.k); } }); } });
    RUN.vis.push({ t: B.nextT, f: () => gridNow($('#bgGrid'), s) });
    B.step = (s + 1) % B.p.len; B.nextT += step;
  }
  RUN.vis.sort((a, b) => a.t - b.t); if (!RUN.raf && B.play) RUN.raf = requestAnimationFrame(beatVis);
}
function beatVis() { const n = now() - lat(); while (RUN.vis.length && RUN.vis[0].t <= n + 0.008) { const v = RUN.vis.shift(); try { v.f(); } catch (e) {} } RUN.raf = B.play ? requestAnimationFrame(beatVis) : 0; }
function beatPlay(on) {
  clearInterval(B.iv); B.iv = 0; visStop();
  if (on) { MT.hush && MT.hush(); ensureBuf(); B.play = true; B.step = 0; B.nextT = now() + 0.08; beatSched(); B.iv = setInterval(beatSched, 30); MT.pbStart(() => beatPlay(false)); }
  else { if (B.play) { B.play = false; try { MT.pbDone(); } catch (e) {} } gridNow($('#bgGrid'), null); }
  const b = $('#bgPlay'); if (b) { b.textContent = B.play ? '■ Stopp' : '▶ Abspielen'; b.classList.toggle('primary', !B.play); }
}
function renderBeat() {
  const v = $('#v-beat'); if (!v) return; css();
  if (!B.p) { B.p = generate(B.style, B.level, 2, B.fill, B.seed); B.bpm = STYLES[B.style].bpm; B.swing = STYLES[B.style].sw; }
  const D = data();
  v.innerHTML = `<button class="btn small ghost back" id="bgBack">← Menü</button><h1>Beat-Generator</h1>
    <p class="lead">Tippe Kästchen im Raster an, um Schläge zu setzen oder zu löschen – oder lass dir einen Beat in deiner Lieblings-Stilrichtung erzeugen. Tippe auf einen Namen links, um die Spur stumm zu schalten.</p>
    <div class="dr-tabs"><button type="button" data-go="dr">250 Übungen</button><button type="button" data-go="drk">Mein Schlagzeug</button><button type="button" aria-pressed="true">Beat-Generator</button></div>
    <div class="panel bg-panel">
      <div class="bg-gen"><label>Stil <select id="bgStyle" class="dr-sel">${Object.keys(STYLES).map(k => `<option value="${k}"${k === B.style ? ' selected' : ''}>${STYLES[k].n}</option>`).join('')}</select></label>
        <label>Wie viel los? <select id="bgLevel" class="dr-sel"><option value="1">einfach</option><option value="2">mittel</option><option value="3">viel</option></select></label>
        <label><input type="checkbox" id="bgFill" ${B.fill ? 'checked' : ''}> Fill am Ende</label>
        <button class="btn primary" id="bgGen" type="button">🎲 Beat erzeugen</button></div>
      <div class="bg-bar"><button class="btn" id="bgPlay" type="button"></button>
        <span class="dr-tempo">Tempo <input type="range" id="bgBpm" min="50" max="180" step="1" value="${B.bpm}"> <b id="bgBpmV">${B.bpm}</b></span>
        <span class="dr-tempo">Swing <input type="range" id="bgSw" min="0" max="40" step="1" value="${Math.round(B.swing * 100)}"> <b id="bgSwV">${Math.round(B.swing * 100)} %</b></span>
        <span class="dr-tempo">Takte <select id="bgBars" class="dr-sel">${[1, 2, 4].map(b => `<option value="${b}"${b === B.p.bars ? ' selected' : ''}>${b}</option>`).join('')}</select></span>
        <button class="btn small ghost" id="bgClear" type="button">Leeren</button></div>
      <div class="bg-gridbox" id="bgGrid"></div>
      <div class="bg-bar"><button class="btn small" id="bgKitT" type="button">${B.showKit ? 'Schlagzeug ausblenden' : 'Schlagzeug zeigen'}</button><button class="btn small" id="bgPractice" type="button">🥁 Diesen Beat üben</button>
        <button class="btn small" id="bgSave" type="button">💾 Speichern</button><select id="bgLoad" class="dr-sel"><option value="">Meine Beats (${D.beats.length})</option>${D.beats.map((b, i) => `<option value="${i}">${esc(b.name)}</option>`).join('')}</select>${D.beats.length ? '<button class="btn small ghost" id="bgDel" type="button">🗑 Löschen</button>' : ''}</div>
      <div class="dr-kit" id="bgKit" ${B.showKit ? '' : 'hidden'}></div>
    </div>`;
  $('#bgBack').onclick = () => { beatPlay(false); MT.show('home'); };
  v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { beatPlay(false); MT.show(b.dataset.go); });
  $('#bgLevel').value = B.level;
  $('#bgStyle').onchange = ev => { B.style = ev.target.value; B.bpm = STYLES[B.style].bpm; B.swing = STYLES[B.style].sw; regen(); };
  $('#bgLevel').onchange = ev => { B.level = +ev.target.value; regen(); };
  $('#bgFill').onchange = ev => { B.fill = ev.target.checked; regen(); };
  $('#bgGen').onclick = () => { B.seed++; regen(); };
  $('#bgPlay').onclick = () => beatPlay(!B.play);
  $('#bgBpm').oninput = ev => { B.bpm = +ev.target.value; $('#bgBpmV').textContent = B.bpm; };
  $('#bgSw').oninput = ev => { B.swing = +ev.target.value / 100; $('#bgSwV').textContent = ev.target.value + ' %'; };
  $('#bgBars').onchange = ev => { const n = +ev.target.value, old = B.p, p = emptyPat(n); INS.forEach(x => { let s = old.g[x.k]; while (s.length < p.len) s += old.g[x.k]; p.g[x.k] = s.slice(0, p.len); }); B.p = p; if (B.play) { B.step %= p.len; } drawBeatGrid(); };
  $('#bgClear').onclick = () => { B.p = emptyPat(B.p.bars); B.name = ''; drawBeatGrid(); };
  $('#bgKitT').onclick = () => { B.showKit = !B.showKit; $('#bgKit').hidden = !B.showKit; $('#bgKitT').textContent = B.showKit ? 'Schlagzeug ausblenden' : 'Schlagzeug zeigen'; };
  $('#bgPractice').onclick = () => { beatPlay(false); if (!rowsOf(B.p).length) { MT.toast('Setz zuerst ein paar Schläge ins Raster.'); return; } S.custom = { n: 0, free: true, blk: 'x', title: B.name || 'Mein Beat', p: JSON.parse(JSON.stringify(B.p)), bpm: Math.round(B.bpm), reps: B.p.bars === 1 ? 2 : 1, swing: B.swing, tip: 'Dein eigener Beat aus dem Beat-Generator. Erst vorführen lassen, dann selbst spielen.' }; S.e = null; MT.show('dr'); };
  $('#bgSave').onclick = () => { const name = prompt('Name für deinen Beat:', B.name || (STYLES[B.style].n + '-Beat')); if (!name) return; const D2 = data(); D2.beats = D2.beats.filter(b => b.name !== name); D2.beats.unshift({ name: name.slice(0, 40), bpm: B.bpm, swing: B.swing, bars: B.p.bars, g: B.p.g }); D2.beats = D2.beats.slice(0, 30); MT.save(); B.name = name; renderBeat(); MT.toast('Beat gespeichert.'); };
  $('#bgLoad').onchange = ev => { const b = data().beats[+ev.target.value]; if (!b) return; B.p = { bars: b.bars, len: b.bars * 16, g: Object.assign(emptyPat(b.bars).g, b.g) }; B.bpm = b.bpm; B.swing = b.swing || 0; B.name = b.name; const pl = B.play; renderBeat(); if (pl) beatPlay(true); };
  const del = $('#bgDel'); if (del) del.onclick = () => { const i = $('#bgLoad').value; if (i === '') { MT.toast('Wähle zuerst einen Beat in der Liste.'); return; } data().beats.splice(+i, 1); MT.save(); renderBeat(); };
  B.kit = Kit($('#bgKit'), 'bgKitSvg', (k) => { hit(k, 0, 1); B.kit.flash(k); }); KEYH = k => { hit(k, 0, 1); B.kit.flash(k); };
  drawBeatGrid(); beatPlay(B.play);
}
function regen() { B.p = generate(B.style, B.level, B.p ? B.p.bars : 2, B.fill, B.seed); B.name = ''; const v = $('#bgBpm'); if (v) { v.value = B.bpm; $('#bgBpmV').textContent = B.bpm; $('#bgSw').value = Math.round(B.swing * 100); $('#bgSwV').textContent = Math.round(B.swing * 100) + ' %'; } drawBeatGrid(); }
function drawBeatGrid() {
  const box = $('#bgGrid'); if (!box) return; box.innerHTML = gridHTML(B.p, INS.map(x => x.k), { edit: true, mute: B.mute });
  box.querySelectorAll('.dg-c[data-k]').forEach(c => c.addEventListener('pointerdown', ev => { ev.preventDefault(); const k = c.dataset.k, s = +c.dataset.s, row = B.p.g[k], cur = row[s];
    const nx = cur === '.' ? 'x' : cur === 'x' ? 'X' : cur === 'X' ? 'g' : '.'; B.p.g[k] = row.slice(0, s) + nx + row.slice(s + 1);
    c.className = c.className.replace(/\s?(on|vx|vX|vg)\b/g, '') + (nx !== '.' ? ' on v' + nx : ''); if (nx !== '.' && !B.play) { hit(k, 0, VEL[nx]); if (B.kit && B.showKit) B.kit.flash(k); } B.name = ''; }));
  box.querySelectorAll('[data-mute]').forEach(b => b.onclick = () => { const k = b.dataset.mute; B.mute[k] = !B.mute[k]; b.classList.toggle('muted', B.mute[k]); if (!B.mute[k] && !B.play) hit(k, 0, 1); });
}

/* ================= Aussehen ================= */
function css() {
  if ($('#drCss')) return; const st = document.createElement('style'); st.id = 'drCss';
  st.textContent = `
.dr-tabs{display:flex;gap:6px;margin:4px 0 10px;flex-wrap:wrap}.dr-tabs button{flex:1;min-width:120px;padding:10px;border-radius:12px;border:2px solid var(--line);background:var(--card);font:800 15px Nunito,system-ui;color:var(--ink);cursor:pointer}.dr-tabs button[aria-pressed=true]{background:var(--mtb,#16325c);color:#fff;border-color:var(--mtb,#16325c)}
.dr-blocks{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}.dr-blocks button{border:2px solid var(--line);background:var(--card);border-radius:999px;padding:6px 12px;font:700 14px system-ui;color:var(--ink);cursor:pointer}.dr-blocks button[aria-pressed=true]{background:var(--mtb2,#1f4580);border-color:var(--mtb2,#1f4580);color:#fff}.dr-blocks small{font-weight:600;opacity:.75;margin-left:4px}
.dr-nums{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 12px}.dr-nums button{width:42px;height:38px;border-radius:10px;border:2px solid var(--line);background:var(--card);font:700 14px system-ui;color:var(--ink);cursor:pointer;position:relative}.dr-nums button.done{background:light-dark(#e3f5ea,#1d3a2a);border-color:#3a9d63}.dr-nums button.cur{outline:3px solid var(--mtgold,#f2b632)}.dr-nums button i{position:absolute;right:2px;top:-1px;font-size:9px;color:#d49b00;font-style:normal}
.dr-sel{padding:8px 10px;border-radius:10px;border:2px solid var(--line);background:var(--card);color:var(--ink);font:600 14px system-ui}
.dr-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}.dr-head h2{margin:0;font-size:21px}
.dr-tags{display:flex;gap:6px;flex-wrap:wrap}.dr-tags span{font:700 12.5px system-ui;padding:3px 9px;border-radius:999px;background:var(--line)}.dr-tags .t{background:light-dark(#dbe7fb,#203a66);color:light-dark(#1f4fa8,#cfe0ff)}.dr-tags .f{background:light-dark(#ffe0ea,#4a2030)}.dr-tags .h{background:light-dark(#ffe9dc,#4a2e20)}
.dr-tip{margin:6px 0 8px;font-size:15px;line-height:1.45}
.dr-show{background:#0f1f3a;border-radius:16px;padding:8px;color:#e8eefc}
.dr-notes{overflow-x:auto;-webkit-overflow-scrolling:touch;background:#fbfaf6;border-radius:10px;margin-bottom:8px;padding:2px 4px}.dr-notes[hidden]{display:none}
.dn-svg{display:block}.dn-l{stroke:#555;stroke-width:1.2}.dn-f{fill:#1b1c20}.dn-st{stroke:#1b1c20;stroke-width:1.6;fill:none}.dn-h{fill:#1b1c20}.dn-x{stroke:#1b1c20;stroke-width:2.2;fill:none}.dn-n.g{opacity:.75}.dn-gp{font:600 12px system-ui;text-anchor:middle;fill:#1b1c20;letter-spacing:4px}.dn-o{fill:none;stroke:#1b1c20;stroke-width:1.5}.dn-hl{fill:var(--mtgold,#f2b632);opacity:.35}
.dg{display:grid;grid-template-columns:auto;overflow-x:auto;-webkit-overflow-scrolling:touch;gap:3px;padding-bottom:2px}
.dg-row{display:grid;grid-template-columns:96px repeat(var(--n),minmax(22px,1fr));gap:3px;align-items:center}
.dg-name{font:800 12.5px system-ui;color:#cfd9ef;text-align:left;background:none;border:0;padding:0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-left:4px solid var(--c,transparent);height:26px;cursor:default}
.dg-edit .dg-name{cursor:pointer}.dg-name.muted{opacity:.35;text-decoration:line-through}
.dg-c{height:26px;border-radius:5px;background:#1a2d52;position:relative;transition:background .08s}.dg-c.alt{background:#203763}.dg-c.bar{margin-left:6px}
.dg-cnt .dg-c{background:none;height:18px;font:700 11px system-ui;color:#7f93bf;text-align:center}.dg-cnt .dg-c.b{color:#fff}
.dg-c.on{background:var(--c);box-shadow:inset 0 -3px 0 rgba(0,0,0,.25)}.dg-c.on.vg{background:transparent;box-shadow:inset 0 0 0 2px var(--c)}.dg-c.on.vg::after{content:'';position:absolute;inset:8px;border-radius:3px;background:var(--c);opacity:.7}.dg-c.on.vX{box-shadow:inset 0 0 0 2px #fff,inset 0 -3px 0 rgba(0,0,0,.25)}
.dg-c.now{outline:2px solid var(--mtgold,#f2b632);outline-offset:-1px}.dg-cnt .dg-c.now{color:var(--mtgold,#f2b632);outline:0}
.dg-edit .dg-c[data-k]{cursor:pointer;touch-action:manipulation}.dg-edit .dg-row{grid-template-columns:96px repeat(var(--n),minmax(26px,1fr))}.dg-edit .dg-c{height:34px}.dg-edit .dg-name{height:34px}
.dg-st .dg-c{background:none;height:18px;font:800 12px system-ui;color:#ffd77a;text-align:center}.dg-st .dg-c i{font-style:normal;color:#ff9db8;margin-left:1px}
.dg-c.q-hit{box-shadow:0 0 0 3px #3fd17a}.dg-c.q-ok{box-shadow:0 0 0 3px #ffd23f}.dg-c.q-miss{box-shadow:0 0 0 3px #ff5050;opacity:.6}
.dr-legend{display:flex;gap:12px;margin-top:6px;font-size:13px}.dr-legend span::before{content:'';display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px}.dr-legend .q-hit::before{background:#3fd17a}.dr-legend .q-ok::before{background:#ffd23f}.dr-legend .q-miss::before{background:#ff5050}
.dr-say{min-height:30px;font-size:17px;margin:8px 0 4px}.dr-big{font-size:28px;color:var(--brand)}
.dr-kit{background:radial-gradient(ellipse at 50% 30%,#22406f,#0e1d36 70%);border-radius:18px;padding:6px;margin:4px 0}.dr-kit[hidden]{display:none}
.dk-svg{display:block;width:100%;max-height:62vh;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.dk-floor{fill:rgba(0,0,0,.28)}.dk-st{stroke:#8a94a8;stroke-width:5}.dk-p{cursor:pointer}
.dk-rim{fill:#c9ced8;stroke:#7d8596;stroke-width:2}.dk-head{fill:#f3f0e6}.dk-shell{stroke:#0d1f3d;stroke-width:2}.dk-front{fill:url(#none);fill:#1d3f78;stroke:#0d1f3d;stroke-width:3}.dk-logo{fill:none;stroke:var(--mtgold,#f2b632);stroke-width:4;opacity:.8}
.dk-cym{stroke:#7a5a12;stroke-width:1.5}.dk-ring{fill:none;stroke:rgba(122,90,18,.55);stroke-width:1.5}.dk-bell{fill:#d9a93a;stroke:#7a5a12}
.dk-hob{fill:#1a3a5e;stroke:var(--c);stroke-width:3}
.dk-glow{fill:var(--c);opacity:0;pointer-events:none;transition:opacity .25s}
.dk-lab{font:800 17px Nunito,system-ui;fill:#fff;text-anchor:middle;pointer-events:none;paint-order:stroke;stroke:rgba(10,20,40,.75);stroke-width:4px}
.dk-dr .dk-lab{fill:#1b1c20;stroke:rgba(255,255,255,.7)}.dk-bd .dk-lab{fill:#fff;stroke:rgba(10,20,40,.8)}.dk-ho .dk-lab{font-size:15px}
.dk-key{font:700 12px system-ui;fill:#9fb3dc;text-anchor:middle;pointer-events:none}${TOUCH ? '.dk-key{display:none}' : ''}
.dk-beater{fill:#c9ced8;opacity:0;pointer-events:none}
.dk-p.dk-dim{opacity:.38}.dk-p.dk-tgt .dk-glow{opacity:.55;animation:dkPulse .5s ease-in-out infinite alternate}
@keyframes dkPulse{from{opacity:.25}to{opacity:.7}}
.dk-dr.dk-hit .dk-a{animation:dkDrum .22s ease-out}.dk-cy.dk-hit .dk-a{animation:dkCym .5s ease-out}.dk-hit .dk-glow{opacity:.85;transition:none}
.dk-bd.dk-hit .dk-beater{animation:dkBeat .22s ease-out}
.dk-good .dk-glow{fill:#3fd17a!important;opacity:.95!important}.dk-ok .dk-glow{fill:#ffd23f!important;opacity:.95!important}.dk-bad .dk-glow{fill:#ff4040!important;opacity:.95!important}
@keyframes dkDrum{0%{transform:scale(1)}30%{transform:scale(.95,.92)}100%{transform:scale(1)}}
@keyframes dkCym{0%{transform:rotate(0)}20%{transform:rotate(-5deg) scale(1.02)}50%{transform:rotate(3deg)}80%{transform:rotate(-1deg)}100%{transform:rotate(0)}}
@keyframes dkBeat{0%{opacity:.9;transform:translateY(0)}40%{opacity:.9;transform:translateY(-14px)}100%{opacity:0;transform:translateY(0)}}
.dk-sticks{pointer-events:none;opacity:0;transition:opacity .2s}.dk-show .dk-sticks{opacity:1}
.dk-stick{transition:transform .09s ease-out}.dk-stick line{stroke:#f4d7a0;stroke-width:9;stroke-linecap:round}.dk-stick circle{fill:#fff3d6}.dk-stick text{font:900 22px system-ui;fill:#ffd77a;text-anchor:middle;paint-order:stroke;stroke:#0e1d36;stroke-width:4px}
.dk-sw{transform-origin:0 0}.dk-strike .dk-sw{animation:dkStrike .16s ease-out}
@keyframes dkStrike{0%{transform:rotate(-14deg) translateY(-18px)}60%{transform:rotate(2deg) translateY(2px)}100%{transform:rotate(0) translateY(0)}}
.dr-bar,.bg-bar,.bg-gen{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}
.dr-tempo{display:inline-flex;align-items:center;gap:6px;font-size:14px;color:var(--mut)}.dr-tempo input[type=range]{width:120px}.dr-mut{color:var(--mut);font-size:14px}
.bg-gen label{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:14.5px}.bg-gen label,.dr-tempo{white-space:nowrap}.bg-bar select,.bg-gen select{width:auto;min-width:0}
.dr-opt{display:flex;gap:14px;flex-wrap:wrap;font-size:14px;color:var(--mut);margin:4px 0}.dr-opt label{display:flex;gap:6px;align-items:center;cursor:pointer}
.dr-res{border-radius:16px;padding:14px 16px;margin:10px 0;border:2px solid}.dr-res.ok{background:light-dark(#e9f8ef,#17301f);border-color:#3a9d63}.dr-res.no{background:light-dark(#fff6e6,#33280f);border-color:#e0a030}.dr-stars{font-size:30px;color:#e0a800;letter-spacing:2px}.dr-stars span{color:#d8d3c4}
.dr-hint{font-size:13px;color:var(--mut);margin:6px 0 0;line-height:1.45}
.dr-ask h2{margin:0 0 6px}.dr-askb{display:flex;gap:10px;flex-wrap:wrap}.dr-askb .btn{display:flex;flex-direction:column;align-items:flex-start;text-align:left;padding:12px 16px;min-width:230px}.dr-askb small{font-weight:600;font-size:13px;opacity:.85;margin-top:3px}
.bg-panel{background:light-dark(#f3f6fc,#171b26)}.bg-gridbox{background:#0f1f3a;border-radius:16px;padding:10px 8px}
.dk-rec{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;padding:8px 10px;border:2px solid var(--line);border-radius:12px;margin:6px 0}.dk-rec.sel{border-color:var(--brand)}.dk-rec small{color:var(--mut)}.dk-rec span{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}
#dkRec.rec{background:#d33;border-color:#d33;color:#fff;animation:dkPulse2 1s infinite alternate}@keyframes dkPulse2{to{background:#a11;border-color:#a11}}
.dk-big .dk-svg{max-height:70vh}
html.dr-noscroll,html.dr-noscroll body{overflow:hidden}
.dr-main.dr-fs{position:fixed;inset:0;z-index:8;margin:0;border-radius:0;border:0;overflow:auto;display:flex;flex-direction:column;padding:8px 12px max(8px,env(safe-area-inset-bottom))!important;background:var(--bg)}
.dr-fs .dr-tags,.dr-fs .dr-tip,.dr-fs .dr-opt,.dr-fs .dr-hint,.dr-fs .dr-tempo{display:none!important}.dr-fs .dr-head h2{font-size:16px;color:var(--mut)}.dr-fs .dr-say{margin:4px 0;min-height:26px}
.dr-fs .dr-kit{flex:1 1 auto;display:flex;align-items:center;min-height:200px}.dr-fs .dk-svg{max-height:none;height:100%}.dr-fs .dr-notes{display:none}.dr-fs .dr-bar{margin:6px 0 0}
@media (max-width:640px){.dg-row{grid-template-columns:70px repeat(var(--n),minmax(18px,1fr))}.dg-edit .dg-row{grid-template-columns:70px repeat(var(--n),minmax(24px,1fr))}.dg-name{font-size:11px}}`;
  document.head.appendChild(st);
}

/* ================= Einbindung ================= */
function homeText() { const el = $('#homeDr'); if (!el) return; const D = data(), k = Object.keys(D.done || {}).length; el.textContent = k ? `${k} von 250 Übungen geschafft` : 'Neu – 250 Übungen'; }
window.addEventListener('mt-hush', () => { if (B.play) { B.play = false; clearInterval(B.iv); B.iv = 0; RUN.vis = []; gridNow($('#bgGrid'), null); const b = $('#bgPlay'); if (b) { b.textContent = '▶ Abspielen'; b.classList.add('primary'); } } });
window.DRUM = {
  score,
  show(v) {
    if (v !== 'beat' && B.play) beatPlay(false);
    if (v !== 'drk' && K.rec) recStop();
    if (v !== 'dr') { if (S.mode) { visStop(); S.mode = ''; } fullscreen(false); if (v !== 'beat') S.ask = true; }
    if (v !== 'dr' && v !== 'drk' && v !== 'beat') { KEYH = null; clickRun(false); }
    if (v === 'dr') render(); if (v === 'drk') renderKit(); if (v === 'beat') renderBeat(); if (v === 'home') homeText();
  },
  _ex: ex, _all: () => (ex(1), EX), _S: S, _RUN: RUN, _B: B, _gen: generate, _tap: (k, t) => onTap(k, t ? { timeStamp: 0 } : null), _notation: notationSVG
};
})();
