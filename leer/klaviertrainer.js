/* Musiktrainer: Klavier- & Keyboardtrainer („Musik allgemein“ und „Band“)
   250 Übungen von leicht bis schwer: rechte Hand → linke Hand → abwechselnd → neue Töne/schwarze Tasten → beide Hände zusammen → Tempo langsam bis schnell.
   Dazu „Freies Üben“: zufällige Notenfolgen (Violin/Bass/Beide, Tonraum, Länge, Vorzeichen).
   Oben Noten, darunter eine Klaviatur. Die gesuchte Taste leuchtet in der Farbe der Hand (rechts blau, links orange) mit Notennamen.
   Gespielt wird auf einem echten Klavier/Keyboard: das Mikrofon hört zu – oder ein MIDI-Keyboard (USB, nicht auf iPad/iPhone).
   Ehrlich: Das Mikrofon erkennt einzelne Töne gut. Klingen mehrere Töne gleichzeitig, reicht per Mikrofon einer davon – genau prüft nur MIDI.
   Melodien: selbst erzeugt oder gemeinfreie Volkslieder/Klassik (Beethoven, Petzold, traditionell). */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), esc = MT.esc;

/* ================= Noten-Schreibweise =================
   "R: c' d' e'2 | L: c4 +R: e' f'"  – R:/L: = Hand (bleibt bis zum nächsten Wechsel), + = gleichzeitig mit dem vorigen Ton,
   Tonnamen deutsch (c d e f g a h b, fis/cis/es/as …), ' = höhere Oktave (c' = eingestrichenes c), Großbuchstaben + , = tiefer.
   Dauer: ohne = Viertel, 2 = Halbe, 4 = Ganze, 8 = Achtel, . = punktierte Viertel, 2. = punktierte Halbe; r = Pause, | = Taktstrich (nur zur Übersicht). */
const STEP = [0, 2, 4, 5, 7, 9, 11], LET = 'cdefgah';
const DUR = { '': 1, '2': 2, '4': 4, '8': 0.5, '.': 1.5, '2.': 3 };
function parseTok(tok) {
  const mm = /^([A-Ha-hBb])(is|es|s)?('*|,*)(2\.|[248.]?)$/.exec(tok);
  if (!mm) return null;
  let L = mm[1], acc = 0; const low = L === L.toLowerCase(); L = L.toLowerCase();
  if (L === 'b') { L = 'h'; acc = -1; }
  if (mm[2] === 'is') acc = 1; else if (mm[2] === 'es' || mm[2] === 's') acc = -1;
  const st = LET.indexOf(L); if (st < 0) return null;
  const marks = mm[3].length, oct = low ? 3 + (mm[3][0] === "'" ? marks : 0) : 2 - (mm[3][0] === ',' ? marks : 0);
  const dn = oct * 7 + st, m = 12 * (oct + 1) + STEP[st] + acc;
  return { dn, m, acc, d: DUR[mm[4]] };
}
function parse(src) {
  const ev = []; let h = 'r', cur = 0, prevStart = 0;
  src.split(/\s+/).filter(Boolean).forEach(raw => {
    if (raw === '|') return;
    let t = raw, plus = false;
    if (t[0] === '+') { plus = true; t = t.slice(1); }
    const hm = /^([RL]):(.*)$/.exec(t); if (hm) { h = hm[1] === 'R' ? 'r' : 'l'; t = hm[2]; }
    if (!t) { return; }
    const start = plus ? prevStart : cur;
    const rm = /^r(2\.|[248.]?)$/.exec(t);
    if (rm) { const d = DUR[rm[1]]; prevStart = start; cur = start + d; return; }
    const n = parseTok(t); if (!n) { console.warn('Klaviertrainer: unbekannter Ton', raw); return; }
    ev.push(Object.assign(n, { t: start, h })); prevStart = start; cur = start + n.d;
  });
  return ev;
}
const natMidi = dn => 12 * (Math.floor(dn / 7) + 1) + STEP[((dn % 7) + 7) % 7];
/* transponieren: diatonisch um st Stufen, chromatisch um semi Halbtöne (Vorzeichen ergeben sich richtig) */
const trans = (ev, st, semi, onlyH) => ev.map(e => { if (onlyH && e.h !== onlyH) return Object.assign({}, e); const dn = e.dn + st, m = e.m + semi; return Object.assign({}, e, { dn, m, acc: m - natMidi(dn) }); });
const NAMES = ['c', 'cis', 'd', 'dis', 'e', 'f', 'fis', 'g', 'gis', 'a', 'b', 'h'];
function nameOf(e) { // Name nach Schreibweise (fis vs. ges)
  const st = ((e.dn % 7) + 7) % 7, oct = Math.floor(e.dn / 7); let n = LET[st];
  if (e.acc === 1) n += 'is'; else if (e.acc === -1) n = n === 'h' ? 'b' : n === 'e' ? 'es' : n === 'a' ? 'as' : n + 'es';
  if (oct >= 4) return n + "'".repeat(oct - 3);
  if (oct === 3) return n;
  return n[0].toUpperCase() + n.slice(1) + ','.repeat(Math.max(0, 2 - oct));
}
function midiName(m) { const n = NAMES[((m % 12) + 12) % 12], o = Math.floor(m / 12) - 1; if (o >= 4) return n + "'".repeat(o - 3); if (o === 3) return n; return n[0].toUpperCase() + n.slice(1) + ','.repeat(Math.max(0, 2 - o)); }

/* ================= Zufallsmelodien (fester Startwert → jede Übung bleibt immer gleich) ================= */
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* walk: Tonvorrat pool (Tonnamen), bars Takte, größter Schritt max (in Stufen des Vorrats), endet auf dem ersten Ton */
function walk(pool, bars, max, seed, o = {}) {
  const r = rng(seed * 7919 + 13), n = o.eighth ? bars * 8 - 6 : bars * 4 - 2, out = [];
  let i = o.start != null ? o.start : Math.floor(r() * Math.min(3, pool.length)), last = -9;
  for (let k = 0; k < n; k++) {
    out.push(pool[i] + (o.eighth && k < n - 2 ? '8' : ''));
    let s; do { s = Math.round((r() * 2 - 1) * max); } while ((s === 0 && r() < 0.75) || i + s < 0 || i + s >= pool.length || (o.noRep && s === 0) || (i + s === last && Math.abs(s) > 1 && r() < 0.5));
    last = i; i += s;
  }
  if (o.eighth) { out[out.length - 1] = out[out.length - 1].replace(/8$/, ''); out[out.length - 2] = out[out.length - 2].replace(/8$/, ''); }
  out.push(pool[0] + '2');
  // Takte für die Übersicht
  let t = 0, s = ''; out.forEach(x => { const d = DUR[(/(2\.|[248.])$/.exec(x) || ['', ''])[1]]; if (t && t % 4 === 0) s += '| '; s += x + ' '; t += d; });
  return s.trim();
}
const hand = (h, s) => (h === 'l' ? 'L: ' : 'R: ') + s;
const POOL = {
  rC5: ["c'", "d'", "e'", "f'", "g'"], rC6: ["c'", "d'", "e'", "f'", "g'", "a'"], rC8: ["c'", "d'", "e'", "f'", "g'", "a'", "h'", "c''"],
  lC5: ['c', 'd', 'e', 'f', 'g'], lC6: ['c', 'd', 'e', 'f', 'g', 'a'], lC8: ['c', 'd', 'e', 'f', 'g', 'a', 'h', "c'"],
  rG5: ["g'", "a'", "h'", "c''", "d''"], rG8: ["g'", "a'", "h'", "c''", "d''", "e''", "fis''", "g''"], rF5: ["f'", "g'", "a'", "b'", "c''"], rF8: ["f'", "g'", "a'", "b'", "c''", "d''", "e''", "f''"],
  lG5: ['G', 'A', 'H', 'c', 'd'], lG8: ['G', 'A', 'H', 'c', 'd', 'e', 'fis', 'g'], lF5: ['F', 'G', 'A', 'B', 'c'], lF8: ['F', 'G', 'A', 'B', 'c', 'd', 'e', 'f'],
  rD5: ["d'", "e'", "fis'", "g'", "a'"], lD5: ['d', 'e', 'fis', 'g', 'a']
};

/* ================= Lieder (gemeinfrei) – rechte Hand in C, Begleitton der linken Hand je Takt ================= */
const SONG = {
  auclair: { t: 'Au clair de la lune', r: "c' c' c' d' | e'2 d'2 | c' e' d' d' | c'4 | c' c' c' d' | e'2 d'2 | c' e' d' d' | c'4", l: 'c4 | c2 G2 | c2 G2 | c4 | c4 | c2 G2 | c2 G2 | c4' },
  haensel: { t: 'Hänschen klein', r: "g' e' e'2 | f' d' d'2 | c' d' e' f' | g' g' g'2 | g' e' e'2 | f' d' d'2 | c' e' g' g' | c'4", l: 'c4 | G4 | c4 | c2 G2 | c4 | G4 | c2 G2 | c4' },
  ode: { t: 'Ode an die Freude', r: "e' e' f' g' | g' f' e' d' | c' c' d' e' | e'. d'8 d'2 | e' e' f' g' | g' f' e' d' | c' c' d' e' | d'. c'8 c'2", l: 'c4 | G4 | c4 | G4 | c4 | G4 | c4 | G2 c2' },
  entchen: { t: 'Alle meine Entchen', r: "c' d' e' f' | g'2 g'2 | a' a' a' a' | g'4 | a' a' a' a' | g'4 | f' f' f' f' | e'2 e'2 | d' d' d' d' | c'4", l: 'c4 | c4 | f4 | c4 | f4 | c4 | f4 | c4 | G4 | c4' },
  twinkle: { t: 'Morgen kommt der Weihnachtsmann', r: "c' c' g' g' | a' a' g'2 | f' f' e' e' | d' d' c'2 | g' g' f' f' | e' e' d'2 | g' g' f' f' | e' e' d'2 | c' c' g' g' | a' a' g'2 | f' f' e' e' | d' d' c'2", l: 'c4 | f2 c2 | f2 c2 | G2 c2 | c2 G2 | c2 G2 | c2 G2 | c2 G2 | c4 | f2 c2 | f2 c2 | G2 c2' },
  fuchs: { t: 'Fuchs, du hast die Gans gestohlen', r: "c' d' e' f' | g' g' g' g' | a' f' c'' a' | g'4 | a' f' c'' a' | g'4", l: 'c4 | c4 | f4 | c4 | f4 | c4' },
  jakob: { t: 'Bruder Jakob', r: "c' d' e' c' | c' d' e' c' | e' f' g'2 | e' f' g'2 | g'8 a'8 g'8 f'8 e' c' | g'8 a'8 g'8 f'8 e' c' | c' g c'2 | c' g c'2", l: 'c4 | c4 | c4 | c4 | c4 | c4 | c2 G2 | c2 G2' },
  saints: { t: 'Oh when the saints', r: "r c' e' f' | g'4 | r c' e' f' | g'4 | r c' e' f' | g'2 e'2 | c'2 e'2 | d'4 | r e' e' d' | c'2. c' | e'2 g'2 | f'4 | r e' f' g' | e'2 c'2 | d'2 d'2 | c'4", l: 'c4 | c4 | c4 | c4 | c4 | c4 | c4 | G4 | G4 | c4 | c4 | f4 | c4 | c4 | G4 | c4' },
  jingle: { t: 'Jingle Bells (Refrain)', r: "e' e' e'2 | e' e' e'2 | e' g' c'. d'8 | e'4 | f' f' f'. f'8 | f' e' e' e'8 e'8 | e' d' d' e' | d'2 g'2 | e' e' e'2 | e' e' e'2 | e' g' c'. d'8 | e'4 | f' f' f' f' | f' e' e' e'8 e'8 | g' g' f' d' | c'4", l: 'c4 | c4 | c4 | c4 | f4 | c4 | G4 | G4 | c4 | c4 | c4 | c4 | f4 | c4 | G4 | c4' }
};
/* Lied als Übung: hands = 'r' | 'l' | 'alt' (Zeilen abwechselnd) | 'zus' (Melodie + Begleitton) | 'okt' (beide Hände dieselbe Melodie im Oktavabstand); key = 'C'|'G'|'F' */
const KEYS = { C: [0, 0], G: [4, 7], F: [3, 5], D: [1, 2] };
function songEv(k, mode, key) {
  const S = SONG[k], [st, se] = KEYS[key || 'C'];
  let ev;
  if (mode === 'r') ev = parse('R: ' + S.r);
  else if (mode === 'l') ev = trans(parse('L: ' + S.r), -7, -12);
  else if (mode === 'zus') ev = parse('R: ' + S.r).concat(parse('L: ' + S.l));
  else if (mode === 'okt') { const r = parse('R: ' + S.r); ev = r.concat(trans(r, -7, -12).map(e => Object.assign(e, { h: 'l' }))); }
  else { // abwechselnd: je 2 Takte (bei 4 Takten Länge je Takt) – die linke Hand spielt eine Oktave tiefer
    const r = parse('R: ' + S.r), seg = 8; ev = r.map(e => { const left = Math.floor(e.t / seg) % 2 === 1; return left ? Object.assign({}, e, { h: 'l', dn: e.dn - 7, m: e.m - 12 }) : e; });
  }
  if (st || se) { ev = trans(ev, st, se); if (key === 'G') ev = ev.map(e => (e.h === 'l' && e.m > 55 ? Object.assign(e, { dn: e.dn - 7, m: e.m - 12 }) : e)); }
  return ev;
}
const FUERELISE = "R: r8 e''8 dis''8 | e''8 dis''8 e''8 | h'8 d''8 c''8 | a'8 +L:A8 e8 a8 | R:c'8 e'8 a'8 | h'8 +L:E8 e8 gis8 | R:e'8 gis'8 h'8 | c''8 +L:A8 e8 a8 | R:e'8 e''8 dis''8 | e''8 dis''8 e''8 | h'8 d''8 c''8 | a'8 +L:A8 e8 a8 | R:c'8 e'8 a'8 | h'8 +L:E8 e8 gis8 | R:e'8 c''8 h'8 | a'. +L:A.";
const MENUETT = "R: d'' g'8 a'8 h'8 c''8 | d'' g' g' | e'' c''8 d''8 e''8 fis''8 | g'' g' g' | c'' d''8 c''8 h'8 a'8 | h' c''8 h'8 a'8 g'8 | fis' g'8 a'8 h'8 g'8 | a'2.";
const MENUETT_L = "L: g2 a | h2. | c'2. | h2. | a2. | g2. | d' h g | d2.";

/* ================= Die 250 Übungen ================= */
const KEYTIP = { c: 'links neben den zwei schwarzen Tasten', d: 'zwischen den zwei schwarzen Tasten', e: 'rechts neben den zwei schwarzen Tasten', f: 'links neben den drei schwarzen Tasten',
  g: 'zwischen der 1. und 2. der drei schwarzen Tasten', a: 'zwischen der 2. und 3. der drei schwarzen Tasten', h: 'rechts neben den drei schwarzen Tasten' };
const BLOCKS = [
  { id: 'r', n: 'Rechte Hand', d: 'Die rechte Hand lernt die Tasten um das c\' (Mitte des Klaviers) – im Violinschlüssel.' },
  { id: 'l', n: 'Linke Hand', d: 'Die linke Hand spielt eine Oktave tiefer – im Bassschlüssel.' },
  { id: 'a', n: 'Abwechselnd', d: 'Beide Hände spielen abwechselnd: erst die rechte, dann die linke.' },
  { id: 'k', n: 'Neue Töne', d: 'Neue Lagen (G und F) und die schwarzen Tasten: fis, b, cis, dis …' },
  { id: 'z', n: 'Zusammen', d: 'Beide Hände gleichzeitig: Melodie rechts, Begleitton links.' },
  { id: 't1', n: 'Tempo langsam', d: 'Jetzt zählt auch der Rhythmus: im Takt mit dem Metronom, langsam.' },
  { id: 't2', n: 'Tempo mittel', d: 'Etwas schneller – mit Liedern in G-Dur und F-Dur.' },
  { id: 't3', n: 'Tempo schnell', d: 'Schnell und mit Achteln – bis zur „Für Elise“ und dem Menuett.' }
];
function build() {
  const L = [];
  const add = (blk, title, ev, o = {}) => L.push(Object.assign({ blk, title, ev: typeof ev === 'string' ? parse(ev) : ev }, o));
  const intro = (blk, h, nm, s) => { const k = nm.replace(/[',]/g, '').toLowerCase()[0]; add(blk, 'Neue Taste: ' + nm, hand(h, s), { tip: `Das ${nm} liegt ${KEYTIP[k]}. ${h === 'r' ? 'Rechte' : 'Linke'} Hand.` }); };
  /* ---- 1. Rechte Hand (1–30) ---- */
  const R1 = h => {
    const P5 = h === 'r' ? POOL.rC5 : POOL.lC5, P6 = h === 'r' ? POOL.rC6 : POOL.lC6, P8 = h === 'r' ? POOL.rC8 : POOL.lC8, o = h === 'r' ? "'" : '', b = h, B = h === 'r' ? 'r' : 'l';
    const N = x => x + o, base = h === 'r' ? 0 : 1000;
    intro(b, h, N('c'), `${N('c')}2 ${N('c')}2 | ${N('c')}2 ${N('c')}2`);
    L[L.length - 1].tip += h === 'r' ? ' Es ist das c in der Mitte des Klaviers. Daumen (Finger 1) drauf.' : ' Es ist das c eine Oktave unter dem mittleren c\'. Kleiner Finger (5) drauf.';
    intro(b, h, N('d'), `${N('d')}2 ${N('d')}2 | ${N('c')}2 ${N('d')}2`);
    intro(b, h, N('e'), `${N('e')}2 ${N('e')}2 | ${N('d')}2 ${N('c')}2`);
    add(b, 'c – d – e', hand(h, `${N('c')} ${N('d')} ${N('e')}2 | ${N('e')} ${N('d')} ${N('c')}2`), { tip: 'Drei Finger nebeneinander, jeder Finger hat seine Taste.' });
    add(b, 'Drei Töne gemischt', hand(h, walk(P5.slice(0, 3), 2, 1, base + 5)));
    add(b, SONG.auclair.t, songEv('auclair', B), { tip: 'Ein altes französisches Kinderlied – nur mit c, d und e.' });
    intro(b, h, N('f'), `${N('f')}2 ${N('f')}2 | ${N('e')} ${N('f')} ${N('e')} ${N('d')} | ${N('c')}4`);
    add(b, 'Vier Töne', hand(h, walk(P5.slice(0, 4), 3, 1, base + 8)));
    intro(b, h, N('g'), `${N('g')}2 ${N('g')}2 | ${N('f')} ${N('g')} ${N('f')} ${N('e')} | ${N('d')} ${N('e')} ${N('c')}2`);
    add(b, 'Fünf-Ton-Raum: c bis g', hand(h, `${N('c')} ${N('d')} ${N('e')} ${N('f')} | ${N('g')}4 | ${N('g')} ${N('f')} ${N('e')} ${N('d')} | ${N('c')}4`), { tip: 'Jeder der fünf Finger liegt auf einer Taste – die Hand bleibt ruhig liegen.' });
    add(b, 'Schritte im Fünf-Ton-Raum', hand(h, walk(P5, 3, 1, base + 11)));
    add(b, 'Kleine Sprünge', hand(h, walk(P5, 3, 2, base + 12)));
    add(b, SONG.haensel.t, songEv('haensel', B));
    add(b, 'Schritte und Sprünge', hand(h, walk(P5, 4, 2, base + 14)));
    add(b, SONG.ode.t, songEv('ode', B), { tip: 'Die berühmte Melodie aus Beethovens 9. Sinfonie.' });
    add(b, 'Terzen-Sprünge', hand(h, `${N('c')} ${N('e')} ${N('d')} ${N('f')} | ${N('e')} ${N('g')} ${N('f')} ${N('d')} | ${N('e')} ${N('c')} ${N('d')} ${N('e')} | ${N('c')}4`), { tip: 'Eine Taste überspringen = Terz.' });
    add(b, 'Große Sprünge', hand(h, walk(P5, 4, 3, base + 17)));
    intro(b, h, N('a'), `${N('g')} ${N('a')} ${N('g')} ${N('a')} | ${N('g')} ${N('f')} ${N('e')}2 | ${N('e')} ${N('f')} ${N('g')} ${N('a')} | ${N('g')}4`);
    L[L.length - 1].tip += ' Die Hand rückt dafür ein kleines Stück nach rechts.';
    add(b, SONG.entchen.t, songEv('entchen', B));
    add(b, SONG.twinkle.t, songEv('twinkle', B), { tip: 'Die Melodie kennt man auch als „Twinkle, twinkle, little star“ (Mozart hat Variationen darüber geschrieben).' });
    intro(b, h, N('h'), `${N('a')} ${N('h')} ${N('a')} ${N('h')} | ${N('a')} ${N('g')} ${N('a')}2 | ${N('g')} ${N('a')} ${N('h')} ${N('a')} | ${N('g')}4`);
    const C2 = h === 'r' ? "c''" : "c'";
    intro(b, h, C2, `${N('h')} ${C2} ${N('h')} ${C2} | ${N('a')} ${N('h')} ${C2}2 | ${C2} ${N('h')} ${N('a')} ${N('h')} | ${C2}4`);
    add(b, 'C-Dur-Tonleiter aufwärts', hand(h, `${N('c')} ${N('d')} ${N('e')} ${N('f')} | ${N('g')} ${N('a')} ${N('h')} ${C2} | ${C2}4`),
      { tip: h === 'r' ? 'Fingersatz: 1 2 3 – dann den Daumen unter dem Mittelfinger durch aufs f – 1 2 3 4 5.' : 'Fingersatz: 5 4 3 2 1 – dann den Mittelfinger über den Daumen aufs a – 3 2 1.' });
    add(b, 'C-Dur-Tonleiter auf und ab', hand(h, `${N('c')} ${N('d')} ${N('e')} ${N('f')} | ${N('g')} ${N('a')} ${N('h')} ${C2} | ${N('h')} ${N('a')} ${N('g')} ${N('f')} | ${N('e')} ${N('d')} ${N('c')}2`));
    add(b, SONG.jakob.t, songEv('jakob', B), { tip: h === 'r' ? 'Am Schluss kommt das g unter dem c\' dazu.' : 'Am Schluss kommt das G unter dem c dazu.' });
    add(b, 'Die ganze Oktave', hand(h, walk(P8, 4, 2, base + 26)));
    add(b, 'Oktave mit Sprüngen', hand(h, walk(P8, 4, 3, base + 27)));
    add(b, SONG.fuchs.t, songEv('fuchs', B));
    add(b, 'Große Sprünge in der Oktave', hand(h, walk(P8, 4, 4, base + 29)));
    add(b, 'Abschluss: ' + SONG.saints.t, songEv('saints', B));
  };
  R1('r'); R1('l');
  /* ---- 3. Abwechselnd (61–90) ---- */
  const echo = (pool, bars, max, seed) => { const s = walk(pool, bars, max, seed), r = parse('R: ' + s), len = bars * 4; return r.concat(trans(r, -7, -12).map(e => Object.assign(e, { h: 'l', t: e.t + len }))); };
  add('a', 'Echo: c – d – e', echo(POOL.rC5.slice(0, 3), 1, 1, 61), { tip: 'Die rechte Hand spielt vor, die linke spielt dasselbe eine Oktave tiefer nach.' });
  add('a', 'Echo im Fünf-Ton-Raum', echo(POOL.rC5, 1, 1, 62));
  add('a', 'Hände wechseln sich ab', "R: c'2 e'2 | L: g2 e2 | R: d'2 f'2 | L: g2 c2", { tip: 'Rechts – links – rechts – links.' });
  add('a', SONG.auclair.t + ' (abwechselnd)', songEv('auclair', 'alt'), { tip: 'Zwei Takte rechte Hand, zwei Takte linke Hand.' });
  add('a', 'Echo mit Sprüngen', echo(POOL.rC5, 2, 2, 65));
  add('a', 'Tonleiter durch beide Hände', "L: c d e f | g4 | R: c' d' e' f' | g'4", { tip: 'Erst die linke Hand von c bis g, dann die rechte von c\' bis g\'.' });
  add('a', SONG.haensel.t + ' (abwechselnd)', songEv('haensel', 'alt'));
  add('a', 'Bass und Melodie', "L: c R: e' g' e' | L: G R: d' f' d' | L: c R: e' g' e' | L: G R: d' c'2", { tip: 'Links ein tiefer Ton, rechts die Melodie – immer nacheinander.' });
  add('a', 'Echo: vier Takte', echo(POOL.rC5, 2, 2, 69));
  add('a', SONG.ode.t + ' (abwechselnd)', songEv('ode', 'alt'));
  add('a', 'Frage und Antwort', "R: c' d' e' f' | g'4 | L: g f e d | c4 | R: e' f' g' e' | d'4 | L: d e f d | c4", { tip: 'Die rechte Hand fragt, die linke antwortet.' });
  add('a', 'Bass und Melodie 2', "L: c R: g' e' c' | L: f R: a' f' c' | L: G R: g' f' d' | L: c R: e' c'2");
  add('a', SONG.entchen.t + ' (abwechselnd)', songEv('entchen', 'alt'));
  add('a', 'Zickzack', "R: c' L: g R: d' L: f R: e' L: e R: f' L: d | R: g'2 L: c2", { tip: 'Ganz schnell abwechseln: rechts, links, rechts, links …' });
  add('a', 'Echo mit großen Sprüngen', echo(POOL.rC5, 2, 3, 75));
  add('a', SONG.twinkle.t + ' (abwechselnd)', songEv('twinkle', 'alt'));
  add('a', 'Zickzack 2', "R: e' L: c R: f' L: d R: g' L: e R: e' L: c | R: d' L: G R: c'2");
  add('a', 'Bass und Melodie 3', "L: c R: e' f' g' | L: G R: f' e' d' | L: c R: e' d' c' | L: G R: d'2. | L: c R: e' f' g' | L: f R: a' g' f' | L: G R: e' d' d' | L: c R: c'2.");
  add('a', SONG.jakob.t + ' (abwechselnd)', songEv('jakob', 'alt'));
  add('a', 'Echo in der ganzen Oktave', echo(POOL.rC8, 2, 2, 80));
  add('a', 'Gegenbewegung nacheinander', "R: c' L: c R: d' L: H R: e' L: A R: f' L: G | R: g'2 L: c2", { tip: 'Die rechte Hand geht nach oben, die linke nach unten – nacheinander.' });
  add('a', SONG.fuchs.t + ' (abwechselnd)', songEv('fuchs', 'alt'));
  add('a', 'Frage und Antwort 2', "R: e' g' f' d' | e' c'2. | L: c e d H | c2. r | R: c' e' g' c'' | h'2 g'2 | L: G H d f | e c2.");
  add('a', 'Echo in der Oktave mit Sprüngen', echo(POOL.rC8, 2, 3, 84));
  add('a', SONG.saints.t + ' (abwechselnd)', songEv('saints', 'alt'));
  add('a', 'Arpeggio durch beide Hände', "L: c e g R: c' | e' g' c''2 | c'' g' e' c' | L: g e c2", { tip: 'Ein Dreiklang c–e–g über beide Hände verteilt.' });
  add('a', 'Bass und Melodie 4', "L: c R: g' a' g' | L: f R: f' a' f' | L: G R: d' f' e' | L: c R: c'2. | L: f R: a' c'' a' | L: c R: g' e' c' | L: G R: d' e' f' | L: c R: e' c'2");
  add('a', 'Zickzack mit Sprüngen', "R: c'' L: c R: g' L: e R: e' L: g R: c' L: c' | R: g' L: g R: c'2");
  add('a', 'Echo: acht Takte', echo(POOL.rC8, 4, 2, 89));
  add('a', 'Abschluss: Tonleiter rauf und runter', "L: c d e f | g a h c' | R: c' d' e' f' | g' a' h' c'' | c'' h' a' g' | f' e' d' c' | L: c' h a g | f e d c");
  /* ---- 4. Neue Töne und schwarze Tasten (91–120) ---- */
  add('k', 'G-Lage: rechte Hand', hand('r', "g' a' h' c'' | d''4 | d'' c'' h' a' | g'4"), { tip: 'Die rechte Hand rückt nach rechts: Daumen auf g\'.' });
  add('k', 'G-Lage: Schritte', hand('r', walk(POOL.rG5, 3, 1, 92)));
  add('k', 'Schwarze Taste: fis\'', hand('r', "g' fis' g' a' | g' fis' g'2 | e' fis' g' a' | g'4"), { tip: 'fis = f mit Kreuz (♯): die schwarze Taste rechts neben dem f. Ein Kreuz macht den Ton einen halben Schritt höher.' });
  add('k', SONG.haensel.t + ' in G-Dur', songEv('haensel', 'r', 'G'), { tip: 'Dasselbe Lied, nur in der G-Lage – Daumen auf g\'.' });
  add('k', 'G-Lage: linke Hand', hand('l', "G A H c | d4 | d c H A | G4"), { tip: 'Die linke Hand: kleiner Finger auf G, Daumen auf d.' });
  add('k', 'G-Lage links: Sprünge', hand('l', walk(POOL.lG5, 3, 2, 96)));
  add('k', SONG.ode.t + ' in G-Dur', songEv('ode', 'r', 'G'));
  add('k', 'Schwarze Taste: Fis links', hand('l', "G Fis G A | H A G2 | A Fis G A | G4"), { tip: 'Auch links: fis ist die schwarze Taste rechts neben dem f.' });
  add('k', 'G-Dur-Tonleiter', hand('r', "g' a' h' c'' | d'' e'' fis'' g'' | g'' fis'' e'' d'' | c'' h' a' g'"), { tip: 'In G-Dur ist jedes f ein fis.' });
  add('k', 'G-Lage abwechselnd', echo(POOL.rG5, 2, 2, 100));
  add('k', 'F-Lage: rechte Hand', hand('r', "f' g' a' g' | f'4 | a' g' f' g' | a'4"), { tip: 'Die rechte Hand rückt nach links: Daumen auf f\'.' });
  add('k', 'Schwarze Taste: b\'', hand('r', "a' b' a' g' | f' g' a'2 | c'' b' a' g' | f'4"), { tip: 'b = h mit Erniedrigungszeichen (♭): die schwarze Taste links neben dem h. Ein ♭ macht den Ton einen halben Schritt tiefer.' });
  add('k', 'F-Lage: Schritte und Sprünge', hand('r', walk(POOL.rF5, 3, 2, 103)));
  add('k', SONG.entchen.t + ' in F-Dur', songEv('entchen', 'r', 'F'));
  add('k', 'F-Lage: linke Hand', hand('l', "F G A B | c4 | c B A G | F4"), { tip: 'Links: kleiner Finger auf F, mit dem B (schwarze Taste).' });
  add('k', 'F-Lage links', hand('l', walk(POOL.lF5, 3, 2, 106)));
  add('k', SONG.twinkle.t + ' in F-Dur', songEv('twinkle', 'r', 'F'));
  add('k', 'F-Dur-Tonleiter', hand('r', "f' g' a' b' | c'' d'' e'' f'' | f'' e'' d'' c'' | b' a' g' f'"), { tip: 'In F-Dur ist jedes h ein b.' });
  add('k', 'Schwarze Tasten: zwei und drei', hand('r', "cis' dis' cis' dis' | fis' gis' ais' gis' | fis'2 dis'2 | cis'4"), { tip: 'Alle schwarzen Tasten: cis, dis (Zweiergruppe) und fis, gis, ais (Dreiergruppe). Jede hat zwei Namen: cis = des, dis = es, fis = ges, gis = as, ais = b.' });
  add('k', 'D-Lage mit fis\'', hand('r', walk(POOL.rD5, 3, 1, 110)), { tip: 'D-Lage: Daumen auf d\', Mittelfinger auf der schwarzen Taste fis\'.' });
  add('k', 'D-Lage links mit Fis', hand('l', walk(POOL.lD5, 3, 1, 111)));
  add('k', 'Halbtonschritte', hand('r', "e' f' fis' g' | gis' a' b' h' | c''2 h'2 | c''4"), { tip: 'Halbtonschritt = die nächste Taste, egal ob weiß oder schwarz.' });
  add('k', SONG.fuchs.t + ' in G-Dur', songEv('fuchs', 'r', 'G'));
  add('k', 'G-Lage abwechselnd: Bass und Melodie', "L: G R: h' d'' h' | L: d R: a' c'' a' | L: G R: h' a' g' | L: d R: fis' g'2");
  add('k', SONG.jakob.t + ' in F-Dur', songEv('jakob', 'r', 'F'));
  add('k', 'F-Lage abwechselnd', echo(POOL.rF5, 2, 2, 116));
  add('k', 'Mit Vorzeichen gemischt', hand('r', walk(["c'", "d'", "e'", "fis'", "g'", "a'", "b'", "c''"], 4, 2, 117)));
  add('k', 'Für Elise – Anfang (Beethoven)', FUERELISE, { beats: 1.5, tip: 'Beethovens berühmtes Klavierstück: rechts dis\'\' (schwarze Taste), dazwischen spielt die linke Hand. Wo beide Hände gleichzeitig anfangen, reicht beim Mikrofon einer der beiden Töne.' });
  add('k', 'Linke Hand: großer Tonraum', hand('l', walk(POOL.lC8.concat([]), 4, 3, 119)));
  add('k', 'Abschluss: Tonleitern G und F', "R: g' a' h' c'' | d'' e'' fis'' g'' | L: f e d c | B A G F");
  /* ---- 5. Beide Hände zusammen (121–150) ---- */
  const ZUS = 'Links ein langer Ton, rechts die Melodie. Beide Hände schlagen gleichzeitig an, wo die Töne übereinander stehen.';
  add('z', 'Zum ersten Mal zusammen', "L: c4 +R: c'2 e'2 | L: c4 +R: g'4 | L: G4 +R: f'2 d'2 | L: c4 +R: c'4", { tip: ZUS });
  add('z', SONG.auclair.t + ' (zusammen)', songEv('auclair', 'zus'), { tip: ZUS });
  add('z', 'Bass hält, Melodie läuft', "L: c4 +R: c' d' e' f' | L: G4 +R: g' f' e' d' | L: c4 +R: e' d' e' f' | L: c4 +R: c'4");
  add('z', SONG.haensel.t + ' (zusammen)', songEv('haensel', 'zus'));
  add('z', SONG.ode.t + ' (zusammen)', songEv('ode', 'zus'));
  add('z', 'Zwei Töne gleichzeitig', "L: c2 +R: e'2 L: G2 +R: d'2 | L: c2 +R: e'2 L: c2 +R: c'2 | L: f2 +R: a'2 L: c2 +R: g'2 | L: G2 +R: d'2 L: c2 +R: c'2", { tip: 'Bei jedem Ton spielen beide Hände gleichzeitig. Mit Mikrofon reicht einer der beiden Töne – genau prüft nur ein MIDI-Keyboard.' });
  add('z', SONG.entchen.t + ' (zusammen)', songEv('entchen', 'zus'));
  add('z', SONG.twinkle.t + ' (zusammen)', songEv('twinkle', 'zus'));
  add('z', 'Bass im Halbe-Takt', "L: c2 +R: e' g' L: G2 +R: f' d' | L: c2 +R: e' c' L: c2 +R: g'2 | L: f2 +R: a' c'' L: c2 +R: g' e' | L: G2 +R: d' e' L: c2 +R: c'2");
  add('z', SONG.jakob.t + ' (zusammen)', songEv('jakob', 'zus'));
  add('z', SONG.fuchs.t + ' (zusammen)', songEv('fuchs', 'zus'));
  add('z', 'Beide Hände in Oktaven: c bis g', "R: c' +L:c R:d' +L:d R:e' +L:e R:f' +L:f | R:g'4 +L:g4 | R:g' +L:g R:f' +L:f R:e' +L:e R:d' +L:d | R:c'4 +L:c4", { tip: 'Beide Hände spielen dasselbe, links eine Oktave tiefer. Das Mikrofon hört meist nur einen Ton – mit MIDI wird jede Hand geprüft.' });
  add('z', SONG.ode.t + ' in Oktaven', songEv('ode', 'okt'));
  add('z', SONG.saints.t + ' (zusammen)', songEv('saints', 'zus'));
  add('z', SONG.jingle.t + ' (zusammen)', songEv('jingle', 'zus'));
  add('z', SONG.haensel.t + ' in G-Dur (zusammen)', songEv('haensel', 'zus', 'G'));
  add('z', SONG.ode.t + ' in G-Dur (zusammen)', songEv('ode', 'zus', 'G'));
  add('z', SONG.entchen.t + ' in F-Dur (zusammen)', songEv('entchen', 'zus', 'F'));
  add('z', 'Gegenbewegung zusammen', "R: c' +L:c R:d' +L:H R:e' +L:A R:f' +L:G | R:g'4 +L:F4 | R:f' +L:G R:e' +L:A R:d' +L:H R:c' +L:c | R:c'4 +L:c4", { tip: 'Rechts nach oben, links nach unten – gleichzeitig.' });
  add('z', SONG.twinkle.t + ' in F-Dur (zusammen)', songEv('twinkle', 'zus', 'F'));
  add('z', 'C-Dur-Tonleiter in Oktaven', (() => { const r = parse("R: c' d' e' f' | g' a' h' c'' | c'' h' a' g' | f' e' d' c'"); return r.concat(trans(r, -7, -12).map(e => Object.assign(e, { h: 'l' }))); })(), { tip: 'Fingersatz wie in den Tonleiter-Übungen, beide Hände gleichzeitig.' });
  add('z', SONG.jakob.t + ' in F-Dur (zusammen)', songEv('jakob', 'zus', 'F'));
  add('z', SONG.fuchs.t + ' in G-Dur (zusammen)', songEv('fuchs', 'zus', 'G'));
  add('z', 'Melodie und Begleitung', "L: c4 +R: e' f' g' e' | L: f4 +R: a'2 g'2 | L: G4 +R: f' e' d' f' | L: c4 +R: e'2 c'2 | L: f4 +R: a' a' g' f' | L: c4 +R: e' g' e' c' | L: G4 +R: d' e' f' d' | L: c4 +R: c'4");
  add('z', SONG.saints.t + ' in G-Dur (zusammen)', songEv('saints', 'zus', 'G'));
  add('z', SONG.jingle.t + ' in F-Dur (zusammen)', songEv('jingle', 'zus', 'F'));
  add('z', 'Menuett – rechte Hand (Petzold)', MENUETT, { beats: 3, tip: 'Das „Menuett in G“ aus Bachs Notenbüchlein (von Christian Petzold). Im Dreivierteltakt, mit Achteln.' });
  add('z', 'Menuett – linke Hand', MENUETT_L, { beats: 3 });
  add('z', 'Menuett – beide Hände', parse(MENUETT).concat(parse(MENUETT_L)), { beats: 3 });
  add('z', 'Abschluss: Ode in Oktaven, G-Dur', songEv('ode', 'okt', 'G'));
  /* ---- 6.–8. Tempo ---- */
  const T = (blk, bpm, i0, title) => { const src = L[i0 - 1]; L.push(Object.assign({}, src, { blk, bpm, title: (title || src.title.replace(/^Abschluss: /, '')) + (src.blk === 'r' ? ' (rechte Hand)' : src.blk === 'l' ? ' (linke Hand)' : '') + ` – Tempo ${bpm}`, tip: '' })); };
  const lerp = (a, b, k, n) => Math.round((a + (b - a) * k / Math.max(1, n - 1)) / 2) * 2;
  const T1 = [4, 6, 10, 13, 15, 19, 20, 25, 28, 30, 36, 40, 43, 45, 49, 50, 55, 58, 63, 64, 66, 67, 68, 70, 73, 74, 76, 79, 82, 85, 121, 122, 124, 125, 127, 128, 130, 131, 134, 135];
  T1.forEach((x, k) => T('t1', lerp(50, 70, k, T1.length), x));
  const T2 = [94, 97, 104, 107, 113, 115, 95, 98, 105, 109, 100, 116, 114, 108, 136, 137, 138, 140, 142, 143, 144, 146, 133, 141, 139, 129, 126, 132, 123, 145];
  T2.forEach((x, k) => T('t2', lerp(72, 92, k, T2.length), x));
  const byT = t => L.findIndex(e => e.title === t && !e.bpm) + 1;
  [[301, 'r', POOL.rC5], [302, 'l', POOL.lC5], [303, 'r', POOL.rC8], [304, 'l', POOL.lC8], [305, 'r', POOL.rG5], [306, 'r', POOL.rF5]].forEach(([seed, h, pool], k) => {
    const bpm = lerp(88, 96, k, 6);
    L.push({ blk: 't3', bpm, title: 'Achtel-Lauf ' + (h === 'r' ? 'rechts' : 'links') + ` – Tempo ${bpm}`, ev: parse(hand(h, walk(pool, 2, 1, seed, { eighth: true }))), tip: 'Achtel sind doppelt so schnell wie Viertel: zwei Töne pro Schlag.' });
  });
  const T3 = [SONG.jakob.t, 'Bruder Jakob', SONG.jakob.t + ' (zusammen)', SONG.jingle.t + ' (zusammen)', SONG.jingle.t + ' in F-Dur (zusammen)', 'Zickzack', 'Zickzack mit Sprüngen',
    'Arpeggio durch beide Hände', 'Beide Hände in Oktaven: c bis g', 'Gegenbewegung zusammen', SONG.saints.t + ' (zusammen)', SONG.saints.t + ' in G-Dur (zusammen)', 'C-Dur-Tonleiter in Oktaven',
    'G-Dur-Tonleiter', 'F-Dur-Tonleiter', 'Halbtonschritte', 'Melodie und Begleitung', SONG.ode.t + ' in Oktaven', SONG.fuchs.t + ' in G-Dur (zusammen)', 'Für Elise – Anfang (Beethoven)',
    'Menuett – rechte Hand (Petzold)', 'Menuett – linke Hand', 'Menuett – beide Hände'];
  const T3n = []; T3.forEach(t => { const i = L.findIndex((e, j) => j < 150 && e.title === t && !T3n.includes(j + 1)); if (i >= 0) T3n.push(i + 1); });
  T3n.forEach((x, k) => T('t3', lerp(92, 112, k, T3n.length), x));
  L.push(Object.assign({}, L[byT('Menuett – beide Hände') - 1], { blk: 't3', bpm: 116, title: 'Großer Abschluss: Menuett beidhändig – Tempo 116', tip: 'Geschafft! Du kannst jetzt Melodien mit beiden Händen spielen. 🎉' }));
  // Nummern, Fingersatz-Lage, Hände
  const out = [];
  L.filter(e => e.blk !== 't3').concat(L.filter(e => e.blk === 't3')).forEach((e, i) => { e.n = i + 1; e.beats = e.beats || 4; finish(e); out.push(e); });
  return out.slice(0, 250);
}
/* Fingersatz innerhalb einer Fünf-Ton-Lage und Kennzeichen „gleichzeitige Töne“ */
function finish(e) {
  e.ev.sort((a, b) => a.t - b.t || a.m - b.m);
  e.hands = [...new Set(e.ev.map(x => x.h))];
  e.fg = {};
  e.hands.forEach(h => {
    const d = e.ev.filter(x => x.h === h).map(x => x.dn), lo = Math.min(...d), hi = Math.max(...d);
    if (hi - lo > 4) return;
    const cands = h === 'r' ? [28, 31, 32, 29, 35, 38, 39, 24, 25] : [21, 18, 17, 14, 22, 24, 25, 11, 10];
    let best = null; cands.forEach(s => { if (s <= lo && hi <= s + 4 && (best == null || s > best)) best = s; });
    if (best != null) e.fg[h] = best;
  });
  const steps = groupSteps(e.ev); e.steps = steps.length; e.multi = steps.filter(s => s.n.length > 1).length;
  e.len = Math.max(...e.ev.map(x => x.t + x.d));
}
function groupSteps(ev) { const st = []; ev.forEach(x => { const l = st[st.length - 1]; if (l && Math.abs(l.t - x.t) < 1e-6) l.n.push(x); else st.push({ t: x.t, n: [x] }); }); return st; }
const finger = (e, x) => { const s = e.fg && e.fg[x.h]; if (s == null || x.acc) return 0; const k = x.dn - s; if (k < 0 || k > 4) return 0; return x.h === 'r' ? k + 1 : 5 - k; };

let EX = null; const ex = n => { if (!EX) EX = build(); return EX[n - 1]; };

/* ================= Freies Üben (zufällige Notenfolgen) ================= */
const FREE = { clef: 'r', bars: 4, room: 5, acc: false, seed: 1 }; // bars = Takte (4/4), Martin: 4 bis 32
function freeEx() {
  const R = { r: { 5: POOL.rC5, 8: POOL.rC8, 12: ["g", "a", "h", "c'", "d'", "e'", "f'", "g'", "a'", "h'", "c''", "d''", "e''", "f''", "g''"] }, l: { 5: POOL.lC5, 8: POOL.lC8, 12: ['C', 'D', 'E', 'F', 'G', 'A', 'H', 'c', 'd', 'e', 'f', 'g', 'a', 'h', "c'"] } };
  const accify = (pool, r) => pool.map(p => (r() < 0.3 && !/^[eEhH]/.test(p) ? p.replace(/^([a-gA-G])/, '$1is') : p));
  const r = rng(FREE.seed * 31 + 7), mk = (h, len) => { let pool = R[h][FREE.room]; if (FREE.acc) pool = accify(pool, r); const out = []; let i = Math.floor(r() * pool.length); for (let k = 0; k < len; k++) { out.push(pool[i]); let s; do { s = Math.round((r() * 2 - 1) * (FREE.room === 5 ? 2 : 3)); } while (s === 0 || i + s < 0 || i + s >= pool.length); i += s; } return out; };
  let ev;
  const N = FREE.bars * 4 - 1; // Viertel, der letzte Ton ist eine Halbe → genau FREE.bars Takte
  if (FREE.clef === 'b') { const h2 = Math.ceil(N / 2), a = mk('r', h2), b = mk('l', h2), t = []; for (let k = 0; k < N; k++) t.push(k % 2 ? 'L:' + b[k >> 1] : 'R:' + a[k >> 1]); t[N - 1] += '2'; ev = parse(t.join(' ')); }
  else { const t = mk(FREE.clef, N); t[N - 1] += '2'; ev = parse(hand(FREE.clef, t.join(' '))); }
  const e = { n: 0, free: true, blk: 'f', title: 'Freies Üben', ev, beats: 4, tip: '' }; finish(e); return e;
}

/* ================= Speicher ================= */
function data() { const P = MT.P(); if (!P) return { done: {}, cur: 1, names: true }; P.kt = P.kt || { done: {}, cur: 1, names: true }; if (P.kt.names == null) P.kt.names = true; return P.kt; }
const free = () => { const P = MT.P(); return !P || MT.school() || P.unlockAll; };
const isOpen = n => n >= 1 && n <= 250; // Martin 6.12.: Übungen frei auswählbar
function score() { const D = data(), ks = Object.keys(D.done || {}), hi = ks.length ? Math.max(...ks.map(Number)) : 0; return { v: Math.round(ks.length / 250 * 100), t: D.runs || 0, best: hi ? 'bis Übung ' + hi : '–' }; }

/* ================= Klang ================= */
const grand = (m, v, t, d) => { const K = window.Klavier; if (K && K.grand) K.grand(m, v, t, d); else MT.piano(m, t, d); };

/* ================= MIDI (USB-Keyboard) ================= */
const MIDI = { ok: typeof navigator.requestMIDIAccess === 'function' && window.isSecureContext !== false, acc: null, fail: '', asking: null };
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function midiInputs() { const a = []; if (MIDI.acc) MIDI.acc.inputs.forEach(i => { if (i.state !== 'disconnected') a.push(i); }); return a; }
function midiMsg(e) { const d = e.data; if (!d || d.length < 3) return; const c = d[0] & 0xf0; if (c === 0x90 && d[2] > 0) { MT.wake && MT.wake(); onNote(d[1], performance.now(), 'midi', d[2] / 127); } }
function midiWire() { midiInputs().forEach(i => { i.onmidimessage = midiMsg; }); midiHint(); }
function midiConnect() {
  if (!MIDI.ok) return Promise.resolve(null); if (MIDI.acc) return Promise.resolve(MIDI.acc); if (MIDI.asking) return MIDI.asking;
  MIDI.asking = navigator.requestMIDIAccess({ sysex: false }).then(a => { MIDI.acc = a; a.onstatechange = midiWire; midiWire(); return a; }, er => { MIDI.fail = er && (er.name === 'SecurityError' || er.name === 'NotAllowedError') ? 'blocked' : 'error'; midiHint(); return null; }).finally(() => { MIDI.asking = null; });
  return MIDI.asking;
}
function midiAuto() { if (!MIDI.ok || MIDI.acc || !navigator.permissions) return; try { navigator.permissions.query({ name: 'midi', sysex: false }).then(p => { if (p.state === 'granted') midiConnect(); }, () => {}); } catch (e) {} }
const midiOn = () => midiInputs().length > 0;
function midiHint() {
  const p = $('#ktMidi'); if (!p) return;
  let t;
  if (!MIDI.ok) t = IOS ? '🎤 Auf iPad und iPhone hört das Mikrofon dein Klavier oder Keyboard. (Ein MIDI-Keyboard per USB geht nur in Chrome oder Edge am Computer bzw. Android-Tablet.)' : '🎤 Das Mikrofon hört zu. (MIDI-Keyboard geht in Chrome oder Edge.)';
  else if (MIDI.fail === 'blocked') t = '🎹 MIDI: Der Browser hat den Zugriff nicht erlaubt (Schloss-Symbol neben der Adresse). Bis dahin hört das Mikrofon zu.';
  else if (!MIDI.acc) t = '🎤 Das Mikrofon hört zu. Hast du ein MIDI-Keyboard per USB? ';
  else { const n = midiInputs(); t = n.length ? '🎹 MIDI-Keyboard verbunden: ' + n.map(i => i.name || 'Keyboard').join(', ') + ' – jeder Ton wird genau erkannt, auch Zusammenklänge.' : '🎹 Kein MIDI-Keyboard gefunden – per USB anschließen. Bis dahin hört das Mikrofon zu.'; }
  p.textContent = t;
  if (MIDI.ok && !MIDI.acc && MIDI.fail !== 'blocked') { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small ghost'; b.textContent = '🎹 MIDI verbinden'; b.onclick = () => { b.disabled = true; midiConnect(); }; p.appendChild(b); }
}

/* ================= Zustand einer Runde ================= */
const S = { e: null, steps: [], i: 0, run: false, mode: 'treffen', src: '', err: 0, wrongs: [], t0: 0, beat: 0, res: null, playing: false, quietUntil: 0, flash: new Map(), lastHeard: '', cd: [], test: false, view: 'kurs', block: null, ask: true, fs: false };
function load(e) {
  stopRun(); S.e = e; S.steps = groupSteps(e.ev).map(s => ({ t: s.t, n: s.n, got: new Set(), q: null })); S.i = 0; S.err = 0; S.res = null; S.lastHeard = '';
  S.mode = e.bpm ? 'tempo' : 'treffen';
}

/* ================= Noten zeichnen (Violin-, Bass- oder Klaviersystem) ================= */
function restParts(a, b, beats) { // Pausen zwischen a und b, an Taktgrenzen geteilt
  const out = []; let t = a; const DS = [4, 3, 2, 1.5, 1, 0.5];
  while (b - t > 1e-6) { const barEnd = (Math.floor(t / beats + 1e-6) + 1) * beats, lim = Math.min(b, barEnd); let d = DS.find(x => x <= lim - t + 1e-6 && x <= beats + 1e-6 && (x < 1 || Math.abs((t % 1)) < 1e-6 || x <= 0.5)) || 0.5; out.push({ t, d }); t += d; }
  return out;
}
function drawSheet() {
  const box = $('#ktSheet'); if (!box || !S.e) return;
  const e = S.e, beats = e.beats, two = e.hands.length > 1, hasL = e.hands.includes('l'), hasR = e.hands.includes('r');
  const bars = Math.ceil(e.len / beats - 1e-6), cw = box.clientWidth || 700, wide = cw >= 620;
  const perBar = []; e.ev.forEach(x => { const b = Math.floor(x.t / beats + 1e-6); perBar[b] = (perBar[b] || 0) + 1; });
  const dens = Math.max(3, ...perBar.filter(Boolean)) * (two ? 0.8 : 1);
  const barW = Math.max(wide ? 150 : 120, Math.round(dens * 34 + 30)), X0 = 76, avail = Math.max(320, cw / (wide ? 1 : 0.9)) - X0 - 16;
  const bps = Math.max(Math.min(bars, wide ? 2 : 2), Math.min(bars, Math.floor(avail / barW) || 1, 4)), W = X0 + bps * barW + 14, sysN = Math.ceil(bars / bps);
  const GAP = two ? 92 : 0, SH = (two ? 150 + GAP : 150), H = sysN * SH + 14;
  const yT = s => s * SH + 100, yBs = s => s * SH + 100 + (two ? GAP : 0) + (hasR ? 0 : 0);
  let s = '';
  const step = S.steps[S.i];
  for (let y = 0; y < sysN; y++) {
    const staves = []; if (hasR) staves.push(['treble', yT(y)]); if (hasL) staves.push(['bass', two ? yBs(y) : yT(y)]);
    staves.forEach(([clef, yB]) => { for (let i = 0; i < 5; i++) s += `<line class="sl" x1="10" x2="${W - 8}" y1="${yB - i * 12}" y2="${yB - i * 12}"/>`; s += MT.clefSVG(clef, yB); });
    const top = staves[0][1] - 48, bot = staves[staves.length - 1][1];
    s += `<line class="sl" x1="10" x2="10" y1="${top}" y2="${bot}" style="stroke-width:1.6"/>`;
    if (two) s += `<path d="M6,${top} Q-2,${(top + bot) / 2} 6,${bot}" fill="none" stroke="var(--ink)" stroke-width="2" opacity=".6"/>`;
    if (y === 0 && beats !== 4) { const ts = beats === 3 ? ['3', '4'] : beats === 1.5 ? ['3', '8'] : [String(beats), '4']; staves.forEach(([c, yB]) => { s += `<text class="ts" x="66" y="${yB - 28}" text-anchor="middle" style="font-size:19px;font-weight:800">${ts[0]}</text><text class="ts" x="66" y="${yB - 4}" text-anchor="middle" style="font-size:19px;font-weight:800">${ts[1]}</text>`; }); }
    const nb = Math.min(bps, bars - y * bps);
    for (let b = 1; b <= nb; b++) { const bx = X0 + b * barW, last = y * bps + b === bars; s += `<line class="sl" x1="${bx}" x2="${bx}" y1="${top}" y2="${bot}" style="stroke-width:${last ? 3.4 : 1.4}"/>`; }
  }
  const pos = t => { const b = Math.floor(t / beats + 1e-6), sys = Math.floor(b / bps); return { x: X0 + (b % bps) * barW + 24 + ((t - b * beats) / beats) * (barW - 40), sys }; };
  // Pausen je Hand
  e.hands.forEach(h => {
    const ev = e.ev.filter(x => x.h === h); let t = 0; const gaps = [];
    ev.forEach(x => { if (x.t > t + 1e-6) gaps.push([t, x.t]); t = Math.max(t, x.t + x.d); }); if (t < bars * beats - 1e-6) gaps.push([t, bars * beats]);
    gaps.forEach(([a, b]) => restParts(a, b, beats).forEach(r => { const p = pos(r.t), yB = h === 'l' && two ? yBs(p.sys) : yT(p.sys); s += MT.restSVG(p.x + (r.d >= 2 ? (r.d / beats) * 20 : 0), yB - (h === 'l' && !two ? 0 : 0), r.d, ''); }));
  });
  // Markierung der aktuellen Stelle
  if (step && !S.res) { const p = pos(step.t); s += `<rect class="kt-hl" x="${p.x - 19}" y="${yT(p.sys) - 74}" width="38" height="${(two ? GAP : 0) + 108}" rx="10"/><path d="M${p.x - 7},${yT(p.sys) - 84} L${p.x + 7},${yT(p.sys) - 84} L${p.x},${yT(p.sys) - 76} z" fill="#2f6fd6"/>`; }
  const D = data();
  S.steps.forEach((st, si) => st.n.forEach(x => {
    const p = pos(x.t), yB = x.h === 'l' && two ? yBs(p.sys) : yT(p.sys), bottom = x.h === 'l' ? 18 : 30;
    const isCur = si === S.i && !S.res, cls = st.q === 'hit' || st.got.has(x) ? 'hit' : st.q === 'ok' ? 'early' : st.q === 'miss' ? 'miss' : isCur ? (x.h === 'l' ? 'kt-l' : 'kt-r') : '';
    s += MT.noteSVG(p.x, x.dn, bottom, yB, x.d, cls, 0, x.acc);
    const ny = x.h === 'l' && two ? yB + 30 : x.h === 'r' && two ? yB - 64 : yB + 32;
    const yy = yB - (x.dn - bottom) * 6, lab = x.h === 'r' && two ? Math.min(ny, yy - 46) : Math.max(ny, yy + 26);
    if (isCur) s += `<text class="kt-nm ${x.h === 'l' ? 'kt-l' : 'kt-r'}" x="${p.x}" y="${lab}" text-anchor="middle">${esc(nameOf(x))}</text>`;
    else if (D.names) s += `<text class="nl" x="${p.x}" y="${lab}" text-anchor="middle" style="font-size:12px">${esc(nameOf(x))}</text>`;
  }));
  const svg = box.querySelector('svg');
  svg.setAttribute('viewBox', `-4 0 ${W + 4} ${H}`); svg.style.maxWidth = Math.round(W * 1.6) + 'px'; svg.innerHTML = s;
  fsScroll();
}

/* ================= Klaviatur ================= */
const BL = [1, 3, 6, 8, 10], isBlack = m => BL.includes(((m % 12) + 12) % 12);
let KB = { lo: 48, hi: 72 };
function drawKeys() {
  const box = $('#ktKeys'); if (!box || !S.e) return;
  const ms = S.e.ev.map(x => x.m); let lo = Math.min(...ms) - 1, hi = Math.max(...ms) + 1;
  lo = lo - (((lo % 12) + 12) % 12); if (hi % 12) hi = hi + (12 - hi % 12); if (hi - lo < 24) { if (lo > 36) lo -= 12; else hi += 12; }
  KB = { lo, hi };
  const whites = []; for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const cw = (box.clientWidth || 700) - 16, kw = Math.max(26, Math.min(58, Math.floor(cw / whites.length))), kh = Math.max(130, Math.min(220, Math.round(kw * 4.2)));
  const D = data(); let h = `<div class="kt-kb" style="width:${whites.length * kw}px;height:${kh}px">`;
  whites.forEach((m, i) => { h += `<div class="kt-w" data-m="${m}" style="left:${i * kw}px;width:${kw}px"><span class="kt-lab">${D.names || m === 60 ? midiName(m) : ''}</span>${m === 60 ? '<i class="kt-mid">Mitte</i>' : ''}</div>`; });
  for (let m = lo; m <= hi; m++) if (isBlack(m)) { const i = whites.indexOf(m - 1); if (i >= 0) h += `<div class="kt-b" data-m="${m}" style="left:${(i + 1) * kw - kw * 0.31}px;width:${kw * 0.62}px"><span class="kt-lab"></span></div>`; }
  box.innerHTML = h + '</div>';
  box.querySelector('.kt-kb').addEventListener('pointerdown', ev => { if (!S.test) return; const k = ev.target.closest('[data-m]'); if (!k) return; ev.preventDefault(); MT.wake && MT.wake(); const m = +k.dataset.m; grand(m, 0.6, 0, 0.6); onNote(m, performance.now(), 'test'); });
  paintKeys();
}
function paintKeys() {
  const box = $('#ktKeys'); if (!box) return;
  const step = S.steps[S.i], tgt = new Map(); if (step && !S.res) step.n.forEach(x => tgt.set(x.m, x));
  box.querySelectorAll('[data-m]').forEach(k => {
    const m = +k.dataset.m, t = tgt.get(m), f = S.flash.get(m), lab = k.querySelector('.kt-lab');
    k.classList.remove('kt-r', 'kt-l', 'good', 'bad', 'got');
    if (t && step.got.has(t)) k.classList.add('got'); else if (t) k.classList.add(t.h === 'l' ? 'kt-l' : 'kt-r');
    if (f) k.classList.add(f);
    if (lab) { const base = isBlack(m) ? '' : (data().names || m === 60 ? midiName(m) : ''); lab.textContent = t ? nameOf(t) + (finger(S.e, t) ? ' · ' + finger(S.e, t) : '') : base; }
  });
  if (step && !S.res) { const k = box.querySelector(`[data-m="${step.n[0].m}"]`); if (k && box.scrollWidth > box.clientWidth) { const x = k.offsetLeft - box.clientWidth / 2; if (Math.abs(box.scrollLeft - x) > box.clientWidth / 3) box.scrollTo({ left: x, behavior: 'smooth' }); } }
}
function flash(m, cls) { S.flash.set(m, cls); paintKeys(); setTimeout(() => { if (S.flash.get(m) === cls) { S.flash.delete(m); paintKeys(); } }, 420); }

/* ================= Eingabe: ein Ton wurde gespielt ================= */
const pcEq = (a, b) => ((a - b) % 12 + 12) % 12 === 0;
function onNote(m, at, src) {
  if (!S.e || S.res) return;
  if (!S.run) { if ((src === 'midi' || src === 'test') && S.mode === 'treffen') start(src); else return; }
  if (S.playing) return;
  S.lastHeard = midiName(m); status();
  const mic = src === 'mic', step = S.steps[S.i];
  if (S.mode === 'treffen') {
    if (!step) return;
    const hit = step.n.find(x => !step.got.has(x) && (mic ? pcEq(x.m, m) && Math.abs(x.m - m) <= 12 : x.m === m));
    if (hit) {
      if (mic) step.n.forEach(x => step.got.add(x)); else step.got.add(hit); // Mikrofon: bei Zusammenklang reicht ein Ton
      flash(m, 'good');
      if (step.got.size >= step.n.length) { step.q = 'hit'; S.i++; if (S.i >= S.steps.length) return finishRun(); }
      drawSheet(); paintKeys(); status(); return;
    }
    // Mikrofon: ein Ton, der noch vom vorigen Schritt nachklingt, zählt nicht als Fehler
    if (mic) { const prev = S.steps[S.i - 1]; if (prev && prev.n.some(x => pcEq(x.m, m))) return; }
    if (step.n.some(x => x.m === m)) return; // dieselbe Taste nochmal (MIDI) – kein Fehler
    S.err++; S.wrongs.push(m); flash(m, 'bad');
    $('#ktSay').innerHTML = `Das war <b>${esc(midiName(m))}</b> – gesucht ist <b class="${step.n[0].h === 'l' ? 'kt-lt' : 'kt-rt'}">${esc(step.n.map(nameOf).join(' + '))}</b>.`;
    return;
  }
  // Tempo: zum nächstgelegenen passenden Ton im Zeitfenster
  const tt = at - (mic ? 70 : 0), okW = Math.max(150, 0.3 * S.beat), lateW = 2 * okW;
  let best = null, bd = 1e9;
  S.steps.forEach(st => { if (st.q === 'hit' || st.q === 'ok' || st.q === 'miss') return; const T = S.t0 + st.t * S.beat, d = Math.abs(tt - T); if (d < lateW && d < bd) { const x = st.n.find(n => !st.got.has(n) && (mic ? pcEq(n.m, m) && Math.abs(n.m - m) <= 12 : n.m === m)); if (x) { best = { st, x }; bd = d; } } });
  if (best) { const st = best.st; if (mic) st.n.forEach(x => st.got.add(x)); else st.got.add(best.x); st.dmax = Math.max(st.dmax || 0, bd); if (st.got.size >= st.n.length) st.q = st.dmax <= okW ? 'hit' : 'ok'; flash(m, st.q === 'ok' ? 'warn' : 'good'); drawSheet(); return; }
  if (mic) { const near = S.steps.find(st => Math.abs(tt - (S.t0 + st.t * S.beat)) < 3 * S.beat && st.n.some(x => pcEq(x.m, m))); if (near) return; }
  S.err++; flash(m, 'bad');
}

/* ================= Mikrofon: Töne aus der Tonhöhe erkennen ================= */
const MD = { cand: null, since: 0, fired: null, armed: true, min: 1, silent: 0, tick: 0 };
function micFrame(now) {
  if (now - MD.tick < 25) return; MD.tick = now;
  if (S.mode === 'tempo' && S.run) tempoTick(now);
  const m = MT.mic.pitch(), lvl = MT.mic.level(), gate = MT.mic.gate();
  if (lvl < MD.min) MD.min = lvl;
  if (lvl > Math.max(MD.min * 2.2, gate * 1.5) && lvl - MD.min > 0.003) { MD.armed = true; MD.min = lvl; }
  if (m == null) { if (!MD.silent) MD.silent = now; if (now - MD.silent > 160) { MD.fired = null; MD.cand = null; } meter(lvl, null); return; }
  MD.silent = 0; const r = Math.round(m); meter(lvl, r);
  if (Math.abs(m - r) > 0.42) return;
  if (r !== MD.cand) { MD.cand = r; MD.since = now; return; }
  if (now - MD.since >= 60 && (MD.armed || r !== MD.fired) && now > S.quietUntil) { MD.fired = r; MD.armed = false; MD.min = lvl; onNote(r, MD.since, 'mic'); }
}
function meter(lvl, m) { const b = $('#ktLvl'); if (b) b.style.width = Math.min(100, Math.sqrt(lvl) * 320) + '%'; const n = $('#ktNow'); if (n) n.textContent = m != null ? midiName(m) : '–'; }

/* ================= Ablauf ================= */
let tempoRAF = 0;
function start(src) {
  if (!S.e) return; MT.hush && MT.hush(); S.res = null; S.err = 0; S.wrongs = []; S.i = 0; S.steps.forEach(s => { s.got.clear(); s.q = null; s.dmax = 0; }); $('#ktRes').hidden = true; $('#ktSay').textContent = '';
  const go = useMic => {
    S.run = true; S.src = useMic ? 'mic' : (src === 'test' ? 'test' : 'midi'); Object.assign(MD, { cand: null, fired: null, armed: true, min: 1, silent: 0 });
    if (useMic) MT.mic.loop(micFrame);
    if (S.mode === 'tempo') countIn(); else S.quietUntil = performance.now() + 250;
    btns(); drawSheet(); paintKeys(); status();
  };
  if (src === 'midi' || src === 'test' || midiOn()) { go(false); return; }
  MT.mic.ready(ok => { if (!ok) { $('#ktSay').textContent = 'Ohne Mikrofon geht es nur mit einem MIDI-Keyboard (oder zum Ausprobieren mit den Tasten am Bildschirm).'; return; }
    MT.mic.start().then(ok2 => { if (!ok2) { $('#ktSay').textContent = 'Kein Zugriff aufs Mikrofon – bitte erlauben.'; return; } go(true); }); }, 'klav');
}
function countIn() {
  const bpm = S.e.bpm, beat = 60000 / bpm, n = Math.ceil(S.e.beats >= 2 ? S.e.beats : 3), c0 = MT.now() + 0.15, p0 = performance.now() + 150;
  S.beat = beat; S.t0 = p0 + n * beat; S.quietUntil = S.t0 - beat * 0.5;
  const total = Math.ceil(S.e.len) + n; for (let k = 0; k < total; k++) MT.click(c0 + k * beat / 1000, k < n ? k === 0 : ((k - n) % Math.max(1, Math.round(S.e.beats))) === 0, k < n ? 1 : 0.55);
  S.cd = []; for (let k = 0; k < n; k++) S.cd.push(setTimeout(() => { $('#ktSay').innerHTML = `<b style="font-size:26px">${n - k}</b> … zähl mit`; }, 150 + k * beat));
  S.cd.push(setTimeout(() => { $('#ktSay').textContent = 'Los!'; }, 150 + n * beat));
  if (S.src !== 'mic') { cancelAnimationFrame(tempoRAF); const f = t => { if (!S.run) return; tempoTick(t); tempoRAF = requestAnimationFrame(f); }; tempoRAF = requestAnimationFrame(f); }
}
function tempoTick(now) {
  if (!S.run || S.mode !== 'tempo') return;
  const okW = Math.max(150, 0.3 * S.beat), lateW = 2 * okW; let changed = false, cur = -1;
  S.steps.forEach((st, i) => { const T = S.t0 + st.t * S.beat; if (T <= now + 60) cur = i; if (!st.q && now > T + lateW) { st.q = st.got.size ? 'ok' : 'miss'; changed = true; } });
  if (cur !== S.i && cur >= 0) { S.i = Math.min(cur, S.steps.length - 1); changed = true; }
  if (changed) { drawSheet(); paintKeys(); }
  const end = S.t0 + S.e.len * S.beat + lateW; if (now > end) finishRun();
}
function stopRun() {
  S.run = false; cancelAnimationFrame(tempoRAF); (S.cd || []).forEach(clearTimeout); S.cd = [];
  if (S.src === 'mic' && MT.mic) MT.mic.stop(); S.src = '';
  btns();
}
function finishRun() {
  const e = S.e, tempo = S.mode === 'tempo'; stopRun();
  let ok = true, txt, stars = 1;
  const n = S.steps.length;
  if (tempo) {
    const hit = S.steps.filter(s => s.q === 'hit').length, half = S.steps.filter(s => s.q === 'ok').length, pc = Math.round((hit + half * 0.5) / n * 100);
    ok = pc >= 75 && S.err <= Math.max(2, Math.round(n * 0.25)); stars = pc >= 95 && S.err === 0 ? 3 : pc >= 85 ? 2 : 1;
    txt = `${hit} von ${n} Tönen pünktlich${half ? `, ${half} etwas zu früh oder zu spät` : ''}${S.err ? `, ${S.err} falsche ${S.err === 1 ? 'Taste' : 'Tasten'}` : ''} – <b>${pc} %</b>. ${ok ? '' : 'Ab 75 % ist die Übung geschafft. Hör sie dir nochmal an und versuch es noch einmal!'}`;
  } else {
    stars = S.err === 0 ? 3 : S.err <= 2 ? 2 : 1;
    const acc = Math.round(n / (n + S.err) * 100);
    txt = S.err ? `Alle ${n} Töne gefunden, dabei ${S.err} ${S.err === 1 ? 'falsche Taste' : 'falsche Tasten'} (Treffer ${acc} %).` : `Alle ${n} Töne ohne einen einzigen Fehler! 🌟`;
  }
  S.res = { ok, stars };
  const D = data();
  try { if (!e.free && MT.fortLog) MT.fortLog('kt', 'Übung ' + e.n + (e.title ? ' · ' + e.title : ''), ok); } catch (x) {}
  if (!e.free) { D.runs = (D.runs || 0) + 1; if (ok) { D.done[e.n] = Math.max(D.done[e.n] || 0, stars); if (e.n < 250) D.cur = e.n + 1; } MT.save(); if (ok) MT.gain(stars === 3 ? 2 : 1, stars === 3 ? '+2 Punkte – fehlerfrei!' : undefined); }
  $('#ktSay').textContent = ''; const r = $('#ktRes'); r.hidden = false; r.className = 'kt-res ' + (ok ? 'ok' : 'no');
  r.innerHTML = `<div class="kt-stars">${ok ? '★'.repeat(stars) + '<span>' + '★'.repeat(3 - stars) + '</span>' : '💪'}</div><div><b>${ok ? 'Geschafft!' : 'Noch nicht ganz.'}</b> ${txt}</div>
    <div class="row" style="gap:8px;margin-top:10px">${ok && !e.free && e.n < 250 ? '<button class="btn primary" id="ktNext">Nächste Übung ➡</button>' : ''}${e.free ? '<button class="btn primary" id="ktNewF">Nächste Notenfolge ➡</button>' : ''}<button class="btn" id="ktAgain">Nochmal</button></div>`;
  const nx = $('#ktNext'); if (nx) nx.onclick = () => pick(e.n + 1);
  const nf = $('#ktNewF'); if (nf) nf.onclick = () => { FREE.seed++; load(freeEx()); renderEx(); };
  $('#ktAgain').onclick = () => { load(e); renderEx(); };
  drawSheet(); paintKeys(); status();
  r.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function listen() {
  if (!S.e) return; if (S.run) stopRun();
  const bpm = S.e.bpm || +($('#ktBpm') ? $('#ktBpm').value : 72) || 72, beat = 60 / bpm;
  MT.pbStart(() => { S.playing = false; S.i = 0; drawSheet(); paintKeys(); });
  MT.wake && MT.wake(); S.playing = true; const t0 = MT.now() + 0.12;
  S.steps.forEach((st, i) => { st.n.forEach(x => grand(x.m, x.h === 'l' ? 0.5 : 0.65, t0 + st.t * beat, Math.max(0.25, x.d * beat * 0.95))); MT.pbTimer(() => { S.i = i; drawSheet(); paintKeys(); }, (0.12 + st.t * beat) * 1000); });
  MT.pbTimer(() => { S.playing = false; S.i = 0; drawSheet(); paintKeys(); MT.pbDone(); }, (0.4 + S.e.len * beat) * 1000);
}

/* ================= Anzeige ================= */
function status() {
  const el = $('#ktStat'); if (!el || !S.e) return;
  const st = S.steps[S.i];
  if (S.res) { el.innerHTML = ''; return; }
  const cnt = `<span class="kt-cnt">Note ${Math.min(S.i + 1, S.steps.length)} / ${S.steps.length}</span>`;
  if (!st) { el.innerHTML = cnt; return; }
  const parts = st.n.map(x => { const f = finger(S.e, x); return `<b class="${x.h === 'l' ? 'kt-lt' : 'kt-rt'}">${esc(nameOf(x))}</b> <small>${x.h === 'l' ? 'linke' : 'rechte'} Hand${f ? ', Finger ' + f : ''}</small>`; }).join(' <span>+</span> ');
  el.innerHTML = `${cnt}<span class="kt-now">${S.run ? (S.mode === 'tempo' ? 'Im Takt spielen:' : 'Spiele:') : 'Erster Ton:'} ${parts}</span>`;
}
function btns() {
  const b = $('#ktGo'); if (!b) return;
  b.textContent = S.run ? '■ Stopp' : S.mode === 'tempo' ? `▶ Start mit Metronom (Tempo ${S.e.bpm})` : '▶ Start – ich spiele';
  b.classList.toggle('primary', !S.run);
  const m = $('#ktMic'); if (m) m.hidden = !(S.run && S.src === 'mic');
}
function css() {
  if ($('#ktCss')) return; const st = document.createElement('style'); st.id = 'ktCss';
  st.textContent = `#v-kt .kt-blocks{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}#v-kt .kt-blocks button{border:2px solid var(--line);background:var(--card);border-radius:999px;padding:6px 12px;font:700 14px system-ui;color:var(--ink);cursor:pointer}
#v-kt .kt-blocks button[aria-pressed=true]{background:#b4532a;border-color:#b4532a;color:#fff}#v-kt .kt-blocks small{font-weight:600;opacity:.75;margin-left:4px}
#v-kt .kt-nums{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 12px}#v-kt .kt-nums button{width:40px;height:36px;border-radius:10px;border:2px solid var(--line);background:var(--card);font:700 14px system-ui;color:var(--ink);cursor:pointer;position:relative}
#v-kt .kt-nums button.done{background:#e3f5ea;border-color:#3a9d63}#v-kt .kt-nums button.cur{outline:3px solid #b4532a}#v-kt .kt-nums button:disabled{opacity:.35;cursor:default}
#v-kt .kt-nums button i{position:absolute;right:2px;top:-1px;font-size:9px;color:#d49b00;font-style:normal}
#v-kt .kt-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}#v-kt .kt-head h2{margin:0;font-size:21px}
#v-kt .kt-tags{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#v-kt .kt-tags span{font:700 12.5px system-ui;padding:3px 9px;border-radius:999px;background:var(--line)}
#v-kt .kt-tags .r{background:#dbe7fb;color:#1f4fa8}#v-kt .kt-tags .l{background:#fde9cc;color:#9a5a00}#v-kt .kt-tags .t{background:#ece2fb;color:#5b3aa8}#v-kt .kt-tags .mi{background:#fde2e2;color:#a33}
#v-kt .sheet{margin:8px 0}#v-kt .kt-hl{fill:#2f6fd6;opacity:.12;stroke:#2f6fd6;stroke-dasharray:5 4;stroke-width:1.5}
#v-kt .n.kt-r{color:#2f6fd6}#v-kt .n.kt-l{color:#e07b00}#v-kt .kt-nm{font:800 17px system-ui}#v-kt .kt-nm.kt-r,.kt-rt{fill:#2f6fd6;color:#2f6fd6}#v-kt .kt-nm.kt-l,.kt-lt{fill:#e07b00;color:#e07b00}
#v-kt .kt-stat{display:flex;align-items:center;gap:12px;flex-wrap:wrap;min-height:44px;font-size:19px;margin:6px 0}#v-kt .kt-cnt{font:700 13px ui-monospace,monospace;background:var(--line);border-radius:999px;padding:4px 10px}
#v-kt .kt-now b{font-size:24px}#v-kt .kt-now small{color:var(--mut);font-size:14px}
#v-kt #ktSay{min-height:24px;font-size:16px;margin:2px 0 8px}
#v-kt .kt-keys{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:14px;background:#1d1f27;padding:8px}
#v-kt .kt-kb{position:relative;margin:0 auto;user-select:none;-webkit-user-select:none}
#v-kt .kt-w,#v-kt .kt-b{position:absolute;top:0;border-radius:0 0 8px 8px;transition:background .12s}
#v-kt .kt-w{height:100%;box-sizing:border-box;background:linear-gradient(#fff,#f3f1ea);border:1px solid #c9c5b8;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:8px}
#v-kt .kt-b{height:62%;z-index:2;background:linear-gradient(#3a3d48,#15161b);border:1px solid #000;display:flex;justify-content:center;align-items:flex-end;padding-bottom:6px;box-sizing:border-box}
#v-kt .kt-lab{font:700 12px system-ui;color:#8a8577;white-space:nowrap}#v-kt .kt-b .kt-lab{color:#fff;font-size:11px}
#v-kt .kt-mid{font:600 9px system-ui;color:#b4532a;font-style:normal;margin-top:2px}
#v-kt .kt-w.kt-r{background:linear-gradient(#cfe0ff,#7fa9f0)}#v-kt .kt-b.kt-r{background:linear-gradient(#5f8fe6,#2f5fc0)}
#v-kt .kt-w.kt-l{background:linear-gradient(#ffe2b8,#f5b25a)}#v-kt .kt-b.kt-l{background:linear-gradient(#f0a040,#b86a00)}
#v-kt .kt-w.kt-r .kt-lab,#v-kt .kt-w.kt-l .kt-lab{color:#111;font-size:15px;font-weight:900}#v-kt .kt-b.kt-r .kt-lab,#v-kt .kt-b.kt-l .kt-lab{font-size:13px;font-weight:900}
#v-kt .kt-w.good,#v-kt .kt-w.got{background:linear-gradient(#c9f5d6,#45c06f)!important}#v-kt .kt-b.good,#v-kt .kt-b.got{background:linear-gradient(#45c06f,#1d8a46)!important}
#v-kt .kt-w.warn{background:linear-gradient(#fff2b8,#ffd23f)!important}#v-kt .kt-w.bad{background:linear-gradient(#ffd0d0,#f06060)!important}#v-kt .kt-b.bad{background:linear-gradient(#f06060,#b02020)!important}
#v-kt .kt-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}
#v-kt .kt-mic{display:flex;align-items:center;gap:8px;font-size:14px;color:var(--mut)}#v-kt .kt-mic .lv{width:90px;height:8px;border-radius:8px;background:var(--line);overflow:hidden}#v-kt .kt-mic .lv i{display:block;height:100%;width:0;background:#3a9d63}
#v-kt #ktMidi{font-size:14px;color:var(--mut);line-height:1.45;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#v-kt .kt-res{border-radius:16px;padding:14px 16px;margin:10px 0;border:2px solid}#v-kt .kt-res.ok{background:#e9f8ef;border-color:#3a9d63}#v-kt .kt-res.no{background:#fff6e6;border-color:#e0a030}
#v-kt .kt-stars{font-size:30px;color:#e0a800;letter-spacing:2px}#v-kt .kt-stars span{color:#d8d3c4}
#v-kt .kt-tabs{display:flex;gap:6px;margin:4px 0 8px}#v-kt .kt-tabs button{flex:1;padding:10px;border-radius:12px;border:2px solid var(--line);background:var(--card);font:800 15px system-ui;color:var(--ink);cursor:pointer}#v-kt .kt-tabs button[aria-pressed=true]{background:#b4532a;color:#fff;border-color:#b4532a}
#v-kt .kt-free{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}#v-kt .kt-free select{padding:8px 10px;border-radius:10px;border:2px solid var(--line);background:var(--card);color:var(--ink);font:600 14px system-ui}
#v-kt .kt-ask h2{margin:0 0 6px}#v-kt .kt-askb{display:flex;gap:10px;flex-wrap:wrap}#v-kt .kt-askb .btn{display:flex;flex-direction:column;align-items:flex-start;text-align:left;padding:12px 16px;min-width:230px}#v-kt .kt-askb small{font-weight:600;font-size:13px;opacity:.85;margin-top:3px}
html.kt-noscroll,html.kt-noscroll body{overflow:hidden}
#v-kt .panel.kt-fs{position:fixed;inset:0;z-index:8;margin:0;border-radius:0;border:0;overflow:auto;display:flex;flex-direction:column;padding:10px 14px max(10px,env(safe-area-inset-bottom))!important;background:var(--bg)}
#v-kt .kt-fs #ktTags,#v-kt .kt-fs #ktTip,#v-kt .kt-fs .kt-opt,#v-kt .kt-fs #ktMidi,#v-kt .kt-fs .kt-hint,#v-kt .kt-fs #ktBpmBox{display:none!important}
#v-kt .kt-fs .kt-head h2{font-size:17px;color:var(--mut)}#v-kt .kt-fs .sheet{flex:1 1 auto;min-height:160px;overflow:auto;margin:6px 0}#v-kt .kt-fs .kt-keys{flex:0 0 auto}#v-kt .kt-fs .kt-stat{margin:2px 0}
#v-kt .kt-opt{display:flex;gap:14px;flex-wrap:wrap;font-size:14px;color:var(--mut);margin:6px 0}#v-kt .kt-opt label{display:flex;gap:6px;align-items:center;cursor:pointer}`;
  document.head.appendChild(st);
}
function blockOf(n) { return ex(n).blk; }
function render() {
  const v = $('#v-kt'); if (!v) return; css();
  const D = data(); if (!S.block) S.block = blockOf(Math.min(250, D.cur || 1));
  if (S.view === 'kurs' && S.ask) { renderAsk(v); return; }
  v.innerHTML = `<button class="btn small ghost back" id="ktBack">← Menü</button><h1>Klavier- &amp; Keyboardtrainer</h1>
    <p class="lead">Lerne die Tasten und Noten – auf deinem <b>echten Klavier oder Keyboard</b>. Oben stehen die Noten, unten leuchtet die Taste, die du spielen sollst: <b class="kt-rt">blau = rechte Hand</b>, <b class="kt-lt">orange = linke Hand</b>. Richtig gespielt wird sie <b style="color:#2f9d55">grün</b>.</p>
    <div class="kt-tabs"><button type="button" data-tab="kurs" aria-pressed="${S.view === 'kurs'}">250 Übungen</button><button type="button" data-tab="frei" aria-pressed="${S.view === 'frei'}">Freies Üben</button></div>
    <div id="ktNav"></div>
    <div class="panel kt-main" id="ktMain" style="padding:14px 14px 12px">
      <div class="kt-head"><div><h2 id="ktTitle"></h2><div class="kt-tags" id="ktTags"></div></div></div>
      <p id="ktTip" style="margin:4px 0 0;font-size:15px;line-height:1.45"></p>
      <div class="sheet" id="ktSheet"><svg role="img" aria-label="Noten"></svg></div>
      <div class="kt-stat" id="ktStat" aria-live="polite"></div>
      <div id="ktSay" aria-live="polite"></div>
      <div class="kt-keys" id="ktKeys"></div>
      <div class="kt-bar"><button class="btn primary" id="ktGo" type="button"></button><button class="btn" id="ktHear" type="button">🔊 Anhören</button><button class="btn ghost" id="ktFs" type="button">⛶ Vollbild</button>
        <span id="ktBpmBox" class="kt-mic">Tempo <input type="range" id="ktBpm" min="40" max="140" step="2" value="72" style="width:110px"> <b id="ktBpmV">72</b></span>
        <span class="kt-mic" id="ktMic" hidden>🎤 <span class="lv"><i id="ktLvl"></i></span> <b id="ktNow">–</b></span></div>
      <div class="kt-res" id="ktRes" hidden></div>
      <div class="kt-opt"><label><input type="checkbox" id="ktNames" ${D.names ? 'checked' : ''}> Notennamen an allen Tasten und Noten</label><label><input type="checkbox" id="ktTest" ${S.test ? 'checked' : ''}> Zum Ausprobieren: Tasten am Bildschirm antippen</label></div>
      <p id="ktMidi"></p>
      <p class="kt-hint" style="font-size:13px;color:var(--mut);margin:4px 0 0;line-height:1.45">Tipp: Stell das Tablet nah ans Klavier und nimm Kopfhörer für „Anhören“. Das Mikrofon erkennt einzelne Töne sicher. Spielst du mehrere Töne gleichzeitig, reicht beim Mikrofon einer davon – jede Taste genau prüft nur ein MIDI-Keyboard.</p>
    </div>`;
  $('#ktBack').onclick = () => { stopRun(); MT.show('home'); };
  $('#ktFs').onclick = () => fullscreen(!S.fs);
  v.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.view = b.dataset.tab; render(); });
  $('#ktNames').onchange = ev => { data().names = ev.target.checked; MT.save(); drawSheet(); drawKeys(); };
  $('#ktTest').onchange = ev => { S.test = ev.target.checked; };
  $('#ktGo').onclick = () => { if (S.run) { stopRun(); load(S.e); renderEx(); } else { if (!S.fs) fullscreen(true); start(); } };
  $('#ktHear').onclick = listen;
  $('#ktBpm').oninput = ev => { $('#ktBpmV').textContent = ev.target.value; };
  if (S.view === 'frei') { if (!S.e || !S.e.free) load(freeEx()); }
  else if (!S.e || S.e.free) load(ex(Math.min(250, D.cur || 1)));
  nav(); renderEx(); midiHint(); midiAuto();
  // Mikrofontest fürs Klavier: einmal pro Sitzung, bevor es losgeht (Martin 6.12.) – nicht nötig mit MIDI-Keyboard
  if (MT.mic && MT.mic.done && !MT.mic.done('klav')) setTimeout(() => { if (MT.view() === 'kt' && !midiOn() && !MT.mic.done('klav')) MT.mic.ready(() => {}, 'klav'); }, 400);
  if (window.Klavier && Klavier.grandLoad) Klavier.grandLoad();
}
/* Abfrage beim Öffnen: von vorne oder bei einer bestimmten Übung (Martin 6.12.) */
function renderAsk(v) {
  const D = data(), cur = Math.min(250, D.cur || 1), done = Object.keys(D.done || {}).length;
  const opts = BLOCKS.map(b => `<optgroup label="${esc(b.n)}">${(ex(1), EX).filter(e => e.blk === b.id).map(e => `<option value="${e.n}"${e.n === cur ? ' selected' : ''}>${e.n} · ${esc(e.title)}${D.done[e.n] ? ' ' + '★'.repeat(D.done[e.n]) : ''}</option>`).join('')}</optgroup>`).join('');
  v.innerHTML = `<button class="btn small ghost back" id="ktBack">← Menü</button><h1>Klavier- &amp; Keyboardtrainer</h1>
    <div class="kt-tabs"><button type="button" data-tab="kurs" aria-pressed="true">250 Übungen</button><button type="button" data-tab="frei" aria-pressed="false">Freies Üben</button></div>
    <div class="panel kt-ask"><h2>Wo möchtest du anfangen?</h2>
      <p style="color:var(--mut);margin:0 0 12px">${done ? `Du hast schon ${done} von 250 Übungen geschafft.` : '250 Übungen von ganz leicht bis beidhändig im Takt.'}</p>
      <div class="kt-askb"><button type="button" class="btn${cur > 1 ? '' : ' primary'}" data-go1="1">▶ Von vorne beginnen<small>Übung 1: ${esc(ex(1).title)}</small></button>
      ${cur > 1 ? `<button type="button" class="btn primary" data-go1="${cur}">⏩ Weitermachen<small>Übung ${cur}: ${esc(ex(cur).title)}</small></button>` : ''}</div>
      <label style="display:block;font-weight:800;margin:16px 0 6px" for="ktAskSel">Bei einer bestimmten Übung starten</label>
      <div class="row" style="gap:8px;flex-wrap:wrap"><select id="ktAskSel" style="flex:1;min-width:240px;padding:10px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink);font:600 15px system-ui">${opts}</select><button type="button" class="btn primary" id="ktAskGo">Los ➡</button></div>
    </div>`;
  $('#ktBack').onclick = () => MT.show('home');
  v.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.view = b.dataset.tab; if (S.view === 'frei') S.ask = false; render(); });
  const go = n => { S.ask = false; S.view = 'kurs'; S.e = null; D.cur = n; MT.save(); S.block = blockOf(n); render(); };
  v.querySelectorAll('[data-go1]').forEach(b => b.onclick = () => go(+b.dataset.go1));
  $('#ktAskGo').onclick = () => go(+$('#ktAskSel').value);
}
/* Vollbild: nur Noten, Klaviatur und Knöpfe (Martin 6.12.). Echtes Vollbild, wo der Browser es kann, sonst über die ganze Seite. */
function fullscreen(on) {
  const p = $('#ktMain'); S.fs = !!on && !!p;
  if (p) p.classList.toggle('kt-fs', S.fs);
  document.documentElement.classList.toggle('kt-noscroll', S.fs);
  const b = $('#ktFs'); if (b) b.textContent = S.fs ? '✕ Vollbild beenden' : '⛶ Vollbild';
  try {
    const d = document, el = d.documentElement;
    if (S.fs && !d.fullscreenElement && !d.webkitFullscreenElement) { const r = el.requestFullscreen || el.webkitRequestFullscreen; if (r) { const x = r.call(el); if (x && x.catch) x.catch(() => {}); } }
    if (!S.fs && (d.fullscreenElement || d.webkitFullscreenElement)) { const x = (d.exitFullscreen || d.webkitExitFullscreen).call(d); if (x && x.catch) x.catch(() => {}); }
  } catch (e) {}
  if (p) setTimeout(() => { drawSheet(); drawKeys(); }, 60);
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && S.fs && MT.view() === 'kt') { /* Browser-Vollbild mit Esc verlassen: Seiten-Vollbild bleibt, bis ✕ */ } });
function fsScroll() { // im Vollbild die aktuelle Stelle in den Noten sichtbar halten
  if (!S.fs) return; const box = $('#ktSheet'), hl = box && box.querySelector('.kt-hl'); if (!hl) return;
  const r = hl.getBoundingClientRect(), b = box.getBoundingClientRect();
  if (r.top < b.top + 4 || r.bottom > b.bottom - 4) box.scrollTop += r.top - b.top - 12;
}
function nav() {
  const box = $('#ktNav'); if (!box) return; const D = data();
  if (S.view === 'frei') {
    box.innerHTML = `<div class="kt-free"><select id="kfC"><option value="r">𝄞 Violin (rechte Hand)</option><option value="l">𝄢 Bass (linke Hand)</option><option value="b">Beide (abwechselnd)</option></select>
      <select id="kfL">${[4, 8, 12, 16, 24, 32].map(b => `<option value="${b}">${b} Takte</option>`).join('')}</select>
      <select id="kfR"><option value="5">5-Ton-Raum (c–g)</option><option value="8">Oktave (c–c)</option><option value="12">Großer Tonraum</option></select>
      <select id="kfA"><option value="0">Keine Vorzeichen</option><option value="1">Mit schwarzen Tasten</option></select>
      <button class="btn small" id="kfN" type="button">Nächste Notenfolge ➡</button></div>`;
    $('#kfC').value = FREE.clef; $('#kfL').value = FREE.bars; $('#kfR').value = FREE.room; $('#kfA').value = FREE.acc ? '1' : '0';
    const upd = () => { FREE.clef = $('#kfC').value; FREE.bars = +$('#kfL').value; FREE.room = +$('#kfR').value; FREE.acc = $('#kfA').value === '1'; FREE.seed++; load(freeEx()); renderEx(); };
    ['#kfC', '#kfL', '#kfR', '#kfA'].forEach(s => $(s).onchange = upd); $('#kfN').onclick = upd; return;
  }
  const cnt = id => { let a = 0, t = 0; for (let i = 1; i <= 250; i++) if (ex(i).blk === id) { t++; if (D.done[i]) a++; } return [a, t]; };
  box.innerHTML = `<div class="kt-blocks">${BLOCKS.map(b => { const [a, t] = cnt(b.id); return `<button type="button" data-b="${b.id}" aria-pressed="${S.block === b.id}">${b.n}<small>${a}/${t}</small></button>`; }).join('')}</div>
    <p style="margin:0 0 8px;color:var(--mut);font-size:14.5px">${esc(BLOCKS.find(b => b.id === S.block).d)}</p>
    <div class="kt-nums">${EX.filter(e => e.blk === S.block).map(e => `<button type="button" data-n="${e.n}" class="${D.done[e.n] ? 'done' : ''}${S.e && S.e.n === e.n ? ' cur' : ''}" ${isOpen(e.n) ? '' : 'disabled'} title="${esc(e.title)}">${e.n}${D.done[e.n] ? `<i>${'★'.repeat(D.done[e.n])}</i>` : ''}</button>`).join('')}</div>`;
  box.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { S.block = b.dataset.b; nav(); });
  box.querySelectorAll('[data-n]').forEach(b => b.onclick = () => pick(+b.dataset.n));
}
function pick(n) { if (!isOpen(n)) return; const D = data(); D.cur = n; MT.save(); S.block = blockOf(n); load(ex(n)); nav(); renderEx(); const p = $('#ktTitle'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
function renderEx() {
  const e = S.e; if (!e || !$('#ktTitle')) return;
  $('#ktTitle').textContent = (e.free ? '' : `Übung ${e.n} von 250: `) + e.title;
  const tags = []; if (e.hands.includes('r')) tags.push('<span class="r">🖐 rechte Hand</span>'); if (e.hands.includes('l')) tags.push('<span class="l">🖐 linke Hand</span>');
  if (e.hands.length > 1) tags.push(`<span>${e.multi ? 'beide Hände, auch gleichzeitig' : 'Hände abwechselnd'}</span>`);
  tags.push(e.bpm ? `<span class="t">⏱ im Takt · Tempo ${e.bpm}</span>` : '<span>🎯 nur Treffen – lass dir Zeit</span>');
  if (e.multi && e.multi >= e.steps * 0.3) tags.push('<span class="mi">🎹 gleichzeitige Töne: genau nur mit MIDI</span>');
  $('#ktTags').innerHTML = tags.join('');
  $('#ktTip').textContent = e.tip || (e.bpm ? 'Erst anhören, dann mit dem Metronom: Es zählt einen Takt vor, danach spielst du im Takt.' : 'Spiel die leuchtende Taste. Erst wenn sie richtig war, geht es zum nächsten Ton.');
  $('#ktBpmBox').hidden = !!e.bpm; $('#ktRes').hidden = !S.res; $('#ktSay').textContent = '';
  drawSheet(); drawKeys(); status(); btns();
  if (!e.free) { const D = data(); $$('#ktNav .kt-nums button').forEach(b => b.classList.toggle('cur', +b.dataset.n === e.n)); void D; }
}
const $$ = s => document.querySelectorAll(s);
let rzT = 0; window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (MT.view() === 'kt' && S.e) { drawSheet(); drawKeys(); } }, 200); });
window.addEventListener('mt-hush', () => { if (S.playing) { S.playing = false; S.i = 0; drawSheet(); paintKeys(); } });
function homeText() { const el = $('#homeKt'); if (!el) return; const D = data(), k = Object.keys(D.done || {}).length; el.textContent = k ? `${k} von 250 Übungen geschafft` : 'Neu – 250 Übungen'; }

window.KTRAIN = { score, show(v) { if (v === 'kt') render(); else { stopRun(); fullscreen(false); S.ask = true; } if (v === 'home') homeText(); }, _ex: ex, _all: () => (ex(1), EX), _note: (m, src) => onNote(m, performance.now(), src || 'midi'), _start: src => start(src), _S: S };
})();

/* ===== Noten per Instrument eingeben (früher mikronoten.js; hier mit drin, damit das Nachbau-Paket bei 100 Dateien bleibt) ===== */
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
