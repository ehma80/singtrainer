/* Notenleser für den Musiktrainer: liest Noten-PDFs aus Sibelius/Finale (Opus- und Norfolk-Schriften) direkt im Browser.
   JavaScript-Fassung von vecomr.py aus „Singen mit anders“: Es werden keine Bilder erkannt, sondern die Notenzeichen und
   Linien aus der PDF gelesen – darum sind Tonhöhen und Rhythmen bei solchen PDFs genau. Scans/Fotos gehen damit nicht.
   PDF-Zugriff über MuPDF (WebAssembly, lib/mupdf/, AGPL-3.0). Ergebnis: {title, tempo, beats, voices:[{name, fifths, notes:[{t,d,midi,tie}]}]} */
(function () {
'use strict';
const MUSIC_FONTS = ['Opus', 'Norfolk'], TEXT_FONTS = ['Times', 'Academico'];
const sw = (f, arr) => arr.some(p => f.startsWith(p));
const isMusic = f => sw(f, MUSIC_FONTS) && !sw(f, ['OpusText', 'OpusMetro', 'NorfolkText', 'NorfolkMetro']);
const isText = f => sw(f, TEXT_FONTS) && !f.includes('Italic') && !f.includes('Bold');
const NOTEHEADS = { 'œ': 'black', '˙': 'half', 'w': 'whole' };
const RESTS = { '∑': 'measure', 'Ó': 2, 'Œ': 1, '‰': 0.5, '≈': 0.25, 'Â': 0.125 };
const ACC = { 'b': -1, 'n': 0, '#': 1 };
const STEP_PC = [0, 2, 4, 5, 7, 9, 11];
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3], SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6];
const EPS = 1e-6;
// Python rundet bei .5 auf die gerade Zahl – gleiches Verhalten, damit die Ergebnisse übereinstimmen
const pyRound = (x, n = 0) => { const m = Math.pow(10, n), v = x * m, f = Math.floor(v), d = v - f;
  let r = d > 0.5 + 1e-9 ? f + 1 : d < 0.5 - 1e-9 ? f : (f % 2 === 0 ? f : f + 1); return r / m; };
const diatonic = (o, s) => o * 7 + s;
const keyAlter = (key, step) => key < 0 ? (FLAT_ORDER.slice(0, -key).includes(step) ? -1 : 0) : key > 0 ? (SHARP_ORDER.slice(0, key).includes(step) ? 1 : 0) : 0;

class Staff {
  constructor(ys, x0, x1) { this.ys = ys.slice().sort((a, b) => a - b); this.top = this.ys[0]; this.bot = this.ys[4]; this.sp = (this.bot - this.top) / 4; this.x0 = x0; this.x1 = x1; this.clef = null; this.key = 0; }
  pos(y) { return pyRound((this.bot - y) / (this.sp / 2)); }
  dia(y) { const base = { treble: diatonic(4, 2), treble8: diatonic(3, 2) }[this.clef]; return (base != null ? base : diatonic(2, 4)) + this.pos(y); }
}

/* ---------- PDF-Seite lesen (wie PyMuPDF: Zeichen + Zeichnungen) ---------- */
function gather(mupdf, page) {
  const chars = [];
  page.toStructuredText('preserve-whitespace').walk({ onChar(c, o, font, size, q) {
    const fn = font.getName().replace(/^[A-Z]{6}\+/, '');
    if (c === ' ' && !isText(fn)) return;
    chars.push({ c, font: fn, size, x: o[0], y: o[1], x1: Math.max(q[0], q[2], q[4], q[6]) });
  } });
  const drw = [];
  const xf = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  function items(path, ctm) {
    const its = []; let start = null, cur = null, segs = [];
    const flush = () => {
      if (segs.length === 4 && segs.every(s => s[0] === 'l')) {
        const ps = segs.map(s => [s[1], s[2]]), xs = new Set(ps.map(p => p[0].toFixed(3))), ys = new Set(ps.map(p => p[1].toFixed(3)));
        const closed = Math.abs(segs[3][3] - segs[0][1]) < 1e-3 && Math.abs(segs[3][4] - segs[0][2]) < 1e-3;
        if (closed && xs.size === 2 && ys.size === 2 && segs.every(s => Math.abs(s[1] - s[3]) < 1e-3 || Math.abs(s[2] - s[4]) < 1e-3)) {
          const X = ps.map(p => p[0]), Y = ps.map(p => p[1]); its.push(['re', Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]); segs = []; return; }
      }
      its.push(...segs); segs = [];
    };
    path.walk({
      moveTo(x, y) { flush(); start = cur = xf(ctm, x, y); },
      lineTo(x, y) { const p = xf(ctm, x, y); segs.push(['l', cur[0], cur[1], p[0], p[1]]); cur = p; },
      curveTo(a, b, c, d, e, f) { const p1 = xf(ctm, a, b), p2 = xf(ctm, c, d), p3 = xf(ctm, e, f); segs.push(['c', cur[0], cur[1], p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]]); cur = p3; },
      closePath() { if (cur && start && (Math.abs(cur[0] - start[0]) > 1e-3 || Math.abs(cur[1] - start[1]) > 1e-3)) { segs.push(['l', cur[0], cur[1], start[0], start[1]]); cur = start; } }
    });
    flush(); return its;
  }
  const bbox = its => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; its.forEach(i => { for (let k = 1; k < i.length; k += 2) { x0 = Math.min(x0, i[k]); x1 = Math.max(x1, i[k]); y0 = Math.min(y0, i[k + 1]); y1 = Math.max(y1, i[k + 1]); } }); return { x0, y0, x1, y1 }; };
  let last = null;
  const dev = new mupdf.Device({
    fillPath(path, eo, ctm) { const its = items(path, ctm); last = { items: its, rect: bbox(its), width: null, fill: true, key: JSON.stringify(its) }; drw.push(last); },
    strokePath(path, stroke, ctm) {
      const its = items(path, ctm), key = JSON.stringify(its), w = stroke.getLineWidth() * Math.sqrt(Math.abs(ctm[0] * ctm[3] - ctm[1] * ctm[2]));
      if (last && last.fill && last.width == null && last.key === key) { last.width = w; last = null; return; }
      last = { items: its, rect: bbox(its), width: w, fill: false, key }; drw.push(last);
    }
  });
  page.run(dev, mupdf.Matrix.identity); dev.close();
  return { chars, drw, text: page.toStructuredText().asText() };
}

/* ---------- Notensysteme, Taktstriche, Hälse, Balken ---------- */
function parsePage(g) {
  const { chars, drw } = g;
  const hlines = [], vlines = [], beams = [], curves = [], brackets = [];
  for (const d of drw) {
    const kinds = d.items.map(i => i[0]), r = d.rect, w = d.width || 0;
    if (kinds.length === 1 && kinds[0] === 'l') {
      const [, x1, y1, x2, y2] = d.items[0];
      if (Math.abs(y1 - y2) < 0.01) hlines.push([Math.min(x1, x2), Math.max(x1, x2), y1, w]);
      else if (Math.abs(x1 - x2) < 0.01) vlines.push([x1, Math.min(y1, y2), Math.max(y1, y2), w]);
      if ((Math.abs(w - 0.43) < 0.03 || Math.abs(w - 0.53) < 0.03) && Math.abs(x1 - x2) < 150 && Math.abs(y1 - y2) < 5)
        brackets.push([Math.min(x1, x2), Math.max(x1, x2), Math.min(y1, y2), Math.max(y1, y2)]);
    } else if (kinds.length === 1 && kinds[0] === 're' && d.fill && r.y1 - r.y0 < 2.5) {
      beams.push(['rect', r.x0, r.x1, (r.y0 + r.y1) / 2, (r.y0 + r.y1) / 2]);
    } else if (kinds.length === 4 && kinds.every(k => k === 'l') && d.fill) {
      const pts = [[d.items[0][1], d.items[0][2]]].concat(d.items.map(i => [i[3], i[4]]));
      const xl = Math.min(...pts.map(p => p[0])), xr = Math.max(...pts.map(p => p[0]));
      const L = pts.filter(p => Math.abs(p[0] - xl) < 0.3), R = pts.filter(p => Math.abs(p[0] - xr) < 0.3);
      beams.push(['poly', xl, xr, L.reduce((a, p) => a + p[1], 0) / Math.max(1, L.length), R.reduce((a, p) => a + p[1], 0) / Math.max(1, R.length)]);
    } else if (kinds.includes('c') && d.fill) {
      curves.push([r.x0, r.x1, r.y0, r.y1]);
    }
  }
  const long = hlines.filter(h => h[1] - h[0] > 150 && h[3] < 0.5).sort((a, b) => a[2] - b[2]);
  let stavesRaw = [], cur = [];
  for (const h of long) {
    if (cur.length && (Math.abs(h[2] - cur[cur.length - 1][2] - 3.4) > 0.6 || cur.length === 5)) { if (cur.length === 5) stavesRaw.push(cur); cur = []; }
    cur.push(h);
  }
  if (cur.length === 5) stavesRaw.push(cur);
  const staves = stavesRaw.map(s => new Staff(s.map(h => h[2]), s[0][0], s[0][1]));
  const music = chars.filter(c => isMusic(c.font));
  const tuplets = chars.filter(c => sw(c.font, ['OpusText', 'NorfolkText']) && c.c === '3');
  const staffOf = (y, margin = 14) => { let best = null; staves.forEach((s, i) => { if (s.top - margin <= y && y <= s.bot + margin) { const dd = (s.top <= y && y <= s.bot) ? 0 : Math.min(Math.abs(y - s.top), Math.abs(y - s.bot)); if (!best || dd < best[0]) best = [dd, i]; } }); return best ? best[1] : null; };
  const per = staves.map(() => ({ glyphs: [] }));
  for (const c of music) { const si = staffOf(c.y); if (si != null) per[si].glyphs.push(c); }
  const bars = vlines.filter(v => Math.abs(v[3] - 0.53) < 0.05 || Math.abs(v[3] - 1.7) < 0.1 || v[3] > 0.45);
  for (const t of tuplets) {
    const dd = st => (st.top <= t.y && t.y <= st.bot) ? 0 : (t.y < st.top ? st.top - t.y : 1.5 * (t.y - st.bot));
    t.owner = staves.length ? staves.reduce((a, b) => dd(b) < dd(a) ? b : a) : null;
  }
  const out = [];
  staves.forEach((s, i) => {
    let gl = per[i].glyphs.slice().sort((a, b) => a.x - b.x);
    const t8 = gl.filter(c => c.c === '#' && c.font.includes('SpecialII') && c.x < s.x0 + 15);
    gl = gl.filter(c => !t8.includes(c));
    let clefg = gl.filter(c => '&?'.includes(c.c) && c.x < s.x0 + 15); if (!clefg.length) clefg = t8;
    s.clef = t8.length ? 'treble8' : (clefg.length && clefg[0].c === '&' ? 'treble' : 'bass');
    let key = 0; const start = clefg.length ? clefg[0].x + 8 : s.x0; let lastx = start;
    for (const c of gl) {
      if (c.x < start) continue;
      if ('b#'.includes(c.c) && c.x - lastx < 6) { key += c.c === 'b' ? -1 : 1; lastx = c.x; }
      else if (c.x >= start) break;
    }
    s.key = key;
    const bx = [...new Set(bars.filter(v => v[1] <= s.top + 0.5 && v[2] >= s.bot - 0.5 && v[0] > s.x0 + 5).map(v => pyRound(v[0], 1)))].sort((a, b) => a - b);
    const merged = [];
    for (const x of bx) { if (merged.length && x - merged[merged.length - 1] < 4) merged[merged.length - 1] = x; else merged.push(x); }
    if (!merged.length || s.x1 - merged[merged.length - 1] > 4) merged.push(s.x1);
    const stems = vlines.filter(v => (Math.abs(v[3] - 0.32) < 0.05 || Math.abs(v[3] - 0.43) < 0.03) && v[2] - v[1] > 6 && s.top - 30 < v[1] && v[2] < s.bot + 30);
    out.push({ staff: s, glyphs: gl, bars: merged, stems });
  });
  return { sds: out, beams, curves, tuplets, brackets };
}
const beamYAt = (b, x) => { const [, xl, xr, yl, yr] = b; return xr - xl < 1e-6 ? yl : yl + (yr - yl) * (x - xl) / (xr - xl); };

/* ---------- Ereignisse (Noten/Pausen) eines Systems ---------- */
function analyzeStaff(sd, beams, curves, tuplets, brackets) {
  const s = sd.staff, g = sd.glyphs;
  let events = []; const used = new Set();
  for (const c of g) {
    if (NOTEHEADS[c.c]) {
      const x = c.x, y = c.y, ev = { type: 'note', x, y, head: NOTEHEADS[c.c], dia: s.dia(y), acc: null };
      for (const a of g) if (a.c in ACC && 0 < x - a.x && x - a.x < 9 && Math.abs(a.y - y) < 1.3 && !used.has(a)) { ev.acc = ACC[a.c]; used.add(a); }
      let st = null;
      for (const v of sd.stems) if (x - 0.6 <= v[0] && v[0] <= x + 6.4 && v[1] - 1.5 <= y && y <= v[2] + 1.5) { st = v; break; }
      let nb = 0, flag = 0;
      if (st) {
        const up = Math.abs(st[2] - y) < Math.abs(st[1] - y), end = up ? st[1] : st[2];
        const ys = new Set();
        for (const b of beams) if (b[1] - 0.6 <= st[0] && st[0] <= b[2] + 0.6) { const by = beamYAt(b, st[0]); if (st[1] - 1.6 <= by && by <= st[2] + 1.6) ys.add(pyRound(by)); }
        nb = ys.size;
        for (const f of g) {
          if ('Jj'.includes(f.c) && Math.abs(f.x - st[0]) < 4 && Math.abs(f.y - end) < 14) flag = Math.max(flag, 1);
          if ('Rr'.includes(f.c) && Math.abs(f.x - st[0]) < 4 && Math.abs(f.y - end) < 14) flag = Math.max(flag, 2);
        }
      }
      ev.stem = st; ev.nb = Math.max(nb, flag); events.push(ev);
    } else if (c.c in RESTS) events.push({ type: 'rest', x: c.x, y: c.y, kind: c.c });
  }
  const dots = g.filter(c => c.c === '™');
  for (const ev of events) { ev.dots = 0; const right = ev.x + (ev.type === 'note' ? 5.9 : 4); for (const d of dots) if (0 < d.x - right && d.x - right < 9 && Math.abs(d.y - ev.y) < 2.6) ev.dots++; }
  events.sort((a, b) => (a.x - b.x) || ((b.dia || 0) - (a.dia || 0)));
  const ded = [];
  for (const e of events) { const l = ded[ded.length - 1]; if (l && e.type === 'note' && l.type === 'note' && Math.abs(e.x - l.x) < 1.5) continue; ded.push(e); }
  events = ded;
  for (const e of events) {
    let d = e.type === 'note' ? ({ whole: 4, half: 2 }[e.head] || 1 / Math.pow(2, e.nb)) : RESTS[e.kind];
    if (d !== 'measure' && e.dots) d *= e.dots === 1 ? 1.5 : 1.75;
    e.dur = d;
  }
  for (const t of tuplets) {
    const tx = t.x + 1.5;
    if (!(s.top - 30 < t.y && t.y < s.bot + 30) || t.owner !== s) continue;
    let span = null;
    const parts = brackets.filter(b => Math.abs(b[2] - t.y) < 9 && Math.abs((b[0] + b[1]) / 2 - tx) < 40);
    if (parts.some(b => b[1] <= tx + 1) && parts.some(b => b[0] >= tx - 1)) span = [Math.min(...parts.map(b => b[0])) - 2, Math.max(...parts.map(b => b[1])) + 2];
    if (!span) {
      const cand = beams.filter(b => b[1] - 2 <= tx && tx <= b[2] + 2).map(b => [Math.abs(beamYAt(b, tx) - t.y), b]).filter(c => c[0] < 14);
      if (cand.length) { const b = cand.reduce((a, c) => c[0] < a[0] ? c : a)[1]; span = [b[1] - 7, b[2] + 1]; }
    }
    if (!span) continue;
    for (const e of events) { const ex = e.stem ? e.stem[0] : e.x + 3; if (span[0] <= ex && ex <= span[1] && e.dur !== 'measure' && !e.tup) { e.tup = true; e.dur *= 2 / 3; } }
  }
  for (const e of events) {
    e.tie = false; if (e.type !== 'note') continue;
    for (const c of curves) if (e.x - 3 <= c[0] && c[0] <= e.x + 7 && Math.abs((c[2] + c[3]) / 2 - e.y) < 6 && c[1] - c[0] > 4) e.tie = true;
  }
  return events;
}

/* ---------- ganze PDF ---------- */
let MU = null;
async function loadMupdf(base) { if (!MU) MU = await import(base + 'mupdf.js'); return MU; }

async function read(bytes, opt = {}) {
  const mupdf = await loadMupdf(opt.base || '../lib/mupdf/');
  const doc = mupdf.Document.openDocument(bytes, 'application/pdf');
  let voices = null, sysCounter = 0; const keys = {}, names = [];
  const meta = { title: null, tempo: null };
  const n = doc.countPages();
  for (let pno = 0; pno < n; pno++) {
    const page = doc.loadPage(pno), g = gather(mupdf, page), { sds, beams, curves, tuplets, brackets } = parsePage(g);
    if (!sds.length) continue;
    if (pno === 0) {
      const big = g.chars.filter(c => c.size > 14 && sw(c.font, TEXT_FONTS)).sort((a, b) => (Math.round(a.y) - Math.round(b.y)) || (a.x - b.x));
      let t = '', prev = null; for (const c of big) { if (prev && (Math.abs(c.y - prev.y) > 2 || c.x - prev.x1 > c.size * 0.25)) t += ' '; t += c.c; prev = c; }
      meta.title = t.replace(/\s+/g, ' ').trim() || null;
      const m = g.text.match(/([qhe]?)\s*=\s*(\d+)/);
      if (m) meta.tempo = Math.round(+m[2] * ({ h: 2, e: 0.5 }[m[1]] || 1));
    }
    const gaps = sds.slice(1).map((b, i) => b.staff.top - sds[i].staff.bot), thr = gaps.length ? Math.min(...gaps) * 1.35 : 0;
    const groups = []; let cur = [];
    for (const sd of sds) {
      if (cur.length && sd.staff.top - cur[cur.length - 1].staff.bot > thr && (voices == null || cur.length === voices.length)) { groups.push(cur); cur = []; }
      cur.push(sd);
    }
    if (cur.length) groups.push(cur);
    for (const grp of groups) {
      if (voices == null) voices = grp.map(() => []);
      if (grp.length !== voices.length) continue;   // abweichende Systeme (z. B. Klavier-Vorspiel) überspringen
      const all = [...new Set(grp.flatMap(sd => sd.bars))].sort((a, b) => a - b), bars = [];
      for (const x of all) { if (bars.length && x - bars[bars.length - 1] < 4) bars[bars.length - 1] = Math.max(bars[bars.length - 1], x); else bars.push(x); }
      if (sysCounter === 0) {
        grp.forEach((sd, vi) => { keys[vi] = sd.staff.key; });
        names.length = 0;
        for (const sd of grp) {
          const st = sd.staff;
          names.push(g.chars.filter(c => isText(c.font) && c.x < st.x0 && st.top - 2 < c.y && c.y < st.bot + 2).sort((a, b) => a.x - b.x).map(c => c.c).join('').trim() || null);
        }
      }
      grp.forEach((sd, vi) => {
        const events = analyzeStaff(sd, beams, curves, tuplets, brackets);
        let left = -1; const ms = [];
        for (const bx of bars) { ms.push(events.filter(e => left < e.x && e.x < bx)); left = bx; }
        voices[vi].push(...ms);
      });
      sysCounter++;
    }
  }
  if (!voices) return null;
  // Takte → Töne
  const defaults = ['Sopran', 'Alt', 'Bariton', 'Bass', 'Tenor'], outVoices = [], mlen = [];
  voices.forEach((mlist, vi) => {
    const notes = []; let t = 0;
    mlist.forEach((m, mi) => {
      let tot = 0; const accState = {};
      for (const e of m) {
        if (e.dur === 'measure') e.dur = 4;
        if (e.type === 'note') {
          const step = ((e.dia % 7) + 7) % 7;
          if (e.acc != null) accState[e.dia] = e.acc;
          const alter = e.dia in accState ? accState[e.dia] : keyAlter(keys[vi] || 0, step);
          const midi = 12 * (Math.floor(e.dia / 7) + 1) + STEP_PC[step] + alter;
          notes.push({ t: t + tot, d: e.dur, midi, m: mi + 1, tie: e.tie });
        }
        tot += e.dur;
      }
      if (vi === 0) mlen.push(tot);
      t += 4;
    });
    for (let i = 0; i + 1 < notes.length; i++) { const a = notes[i], b = notes[i + 1]; if (a.tie && !(b.midi === a.midi && Math.abs(a.t + a.d - b.t) < EPS)) a.tie = false; }
    if (notes.length) notes[notes.length - 1].tie = false;
    outVoices.push({ name: names[vi] || defaults[vi] || ('Stimme ' + (vi + 1)), fifths: keys[vi] || 0, notes });
  });
  // echte Taktlänge (häufigste Summe) – vecomr zählt intern jeden Takt mit 4 Vierteln
  const cnt = {}; mlen.forEach(l => { const k = Math.round(l * 48) / 48; if (k > 0) cnt[k] = (cnt[k] || 0) + 1; });
  const beats = +(Object.entries(cnt).sort((a, b) => b[1] - a[1])[0] || [4])[0];
  outVoices.forEach(v => v.notes.forEach(n => { const pos = n.t - 4 * (n.m - 1); n.t = beats * (n.m - 1) + pos; }));
  return { title: meta.title || '', tempo: meta.tempo || 90, beats, voices: outVoices.filter(v => v.notes.length) };
}


/* ---------- MusicXML (alle Stimmen) ---------- */
function readMusicXML(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Das ist keine gültige MusicXML-Datei.');
  if (doc.documentElement.nodeName === 'score-timewise') throw new Error('Diese MusicXML-Variante (timewise) wird nicht unterstützt. Bitte als normales MusicXML exportieren.');
  const q = (el, sel) => el.querySelector(sel), txt = (el, sel) => ((q(el, sel) || {}).textContent || '').trim();
  const title = txt(doc, 'work-title') || txt(doc, 'movement-title');
  const names = {}; [...doc.querySelectorAll('part-list score-part')].forEach(sp => { names[sp.getAttribute('id')] = txt(sp, 'part-name'); });
  let beats = 4, fifths = 0, tempo = 90, gotTime = false, gotKey = false;
  const snd = q(doc, 'sound[tempo]'); if (snd) tempo = Math.round(+snd.getAttribute('tempo')) || 90;
  const voices = [];
  [...doc.getElementsByTagName('part')].forEach((part, pi) => {
    const lanes = {};   // staff|voice → Töne
    let div = 1, pos = 0, mStart = 0, first = true, shift = 0;
    [...part.getElementsByTagName('measure')].forEach(meas => {
      const d = q(meas, 'attributes divisions'); if (d) div = +d.textContent || 1;
      const t = q(meas, 'attributes time'); if (t && !gotTime && q(t, 'beats')) { beats = +txt(t, 'beats') * 4 / +txt(t, 'beat-type'); gotTime = true; }
      const k = q(meas, 'attributes key fifths'); if (k && !gotKey) { fifths = +k.textContent || 0; gotKey = true; }
      pos = mStart; let maxPos = mStart, lastStart = mStart;
      for (const el of meas.children) {
        if (el.nodeName === 'backup') { pos -= (+txt(el, 'duration') || 0) / div; continue; }
        if (el.nodeName === 'forward') { pos += (+txt(el, 'duration') || 0) / div; maxPos = Math.max(maxPos, pos); continue; }
        if (el.nodeName !== 'note') continue;
        if (q(el, 'grace') || q(el, 'cue')) continue;
        const dur = (+txt(el, 'duration') || 0) / div, chord = !!q(el, 'chord');
        const start = chord ? lastStart : pos;
        if (!chord) { lastStart = pos; pos += dur; maxPos = Math.max(maxPos, pos); }
        const p = q(el, 'pitch'); if (!p || q(el, 'rest') || !(dur > 0)) continue;
        const midi = 12 * (+txt(p, 'octave') + 1) + STEP_PC['CDEFGAB'.indexOf(txt(p, 'step'))] + Math.round(+(txt(p, 'alter') || 0));
        const lane = (txt(el, 'staff') || '1') + '|' + (txt(el, 'voice') || '1');
        const L = lanes[lane] = lanes[lane] || [];
        const tie = [...el.getElementsByTagName('tie')].some(x => x.getAttribute('type') === 'start');
        const prev = L[L.length - 1];
        if (chord && prev && Math.abs(prev.t - start) < EPS) { if (midi > prev.midi) { prev.midi = midi; prev.tie = tie; } continue; }   // Akkord: oberster Ton
        L.push({ t: start, d: dur, midi, tie });
      }
      const len = maxPos - mStart;
      if (first && len > 0 && len < beats - EPS) shift = beats - len;   // Auftakt
      first = false; mStart = maxPos;
    });
    const keys = Object.keys(lanes).sort();
    keys.forEach(k => {
      const notes = lanes[k].map(n => ({ ...n, t: n.t + shift }));
      if (notes.length < 2) return;
      let name = names[part.getAttribute('id')] || ('Stimme ' + (pi + 1));
      if (keys.length > 1) name += ' ' + (keys.indexOf(k) + 1);
      voices.push({ name, fifths, notes });
    });
  });
  return { title, tempo, beats, voices };
}

/* ---------- Töne → Textformat des Musiktrainers (wie bei „Eigene Melodien“) ---------- */
const PC_SHARP = ['c', 'cis', 'd', 'dis', 'e', 'f', 'fis', 'g', 'gis', 'a', 'ais', 'h'];
const PC_FLAT = ['c', 'des', 'd', 'es', 'e', 'f', 'ges', 'g', 'as', 'a', 'b', 'h'];
const DURS = [[4, '1'], [3, '2.'], [2, '2'], [1.5, '4.'], [1, '4'], [0.75, '8.'], [0.5, '8'], [0.25, '16']];
const MAX_EVENTS = 280;
function noteName(midi, fifths) {
  const pc = ((midi % 12) + 12) % 12, oct = Math.floor(midi / 12) - 1;
  const n = (fifths < 0 ? PC_FLAT : PC_SHARP)[pc];
  if (oct >= 4) return n + "'".repeat(oct - 3);
  if (oct === 3) return n;
  return n[0].toUpperCase() + n.slice(1) + ','.repeat(Math.max(0, 2 - oct));
}
const quant = x => Math.round(x * 4) / 4;
function splitDur(d) { const out = []; let guard = 0; while (d > EPS && guard++ < 64) { const f = DURS.find(([v]) => v <= d + EPS); if (!f) break; out.push(f[1]); d -= f[0]; } return out; }
const TS = { 3: '3/4', 2: '2/4', 1.5: '3/8', 2.5: '5/8', 5: '5/4', 6: '6/4', 1: '1/4', 4.5: '9/8' };
function voiceToText(notes, beats, fifths) {
  const B = Math.round(beats * 4) / 4; let approx = false; const ev = [];
  for (const n of notes.slice().sort((a, b) => a.t - b.t)) {
    let s = quant(n.t), e = quant(n.t + n.d);
    if (Math.abs(s - n.t) > 0.01 || Math.abs(e - n.t - n.d) > 0.01) approx = true;
    if (e <= s) e = s + 0.25;
    const l = ev[ev.length - 1];
    if (l && s < l[1] - EPS) { if (Math.abs(s - l[0]) < EPS) continue; l[1] = s; l[3] = false; }
    ev.push([s, e, n.midi, !!n.tie]);
  }
  if (!ev.length) return null;
  const toks = [];
  if (Math.abs(B - 4) > EPS) { if (!TS[B]) throw new Error('Diese Taktart wird noch nicht unterstützt.'); toks.push(TS[B]); }
  let pos = Math.floor(ev[0][0] / B + EPS) * B;
  const emit = (rest, start, end, midi, tieOut) => {
    let cur = start;
    while (cur < end - EPS) {
      const barEnd = (Math.floor(cur / B + EPS) + 1) * B, segEnd = Math.min(end, barEnd), parts = splitDur(segEnd - cur);
      parts.forEach((p, i) => { if (rest) toks.push('r' + p); else { toks.push(noteName(midi, fifths) + p); if (segEnd < end - EPS || i < parts.length - 1 || tieOut) toks.push('~'); } });
      cur = segEnd; if (Math.abs(cur - barEnd) < EPS) toks.push('|');
    }
    pos = end;
  };
  ev.forEach(([s, e, m, tie], i) => {
    if (s > pos + EPS) emit(true, pos, s);
    const nx = ev[i + 1];
    emit(false, s, e, m, tie && nx && Math.abs(nx[0] - e) < EPS && nx[2] === m);
  });
  const rest = ((B - (pos % B)) % B); if (rest > EPS && B - rest > EPS) emit(true, pos, pos + rest);
  while (toks.length && (toks[toks.length - 1] === '|' || toks[toks.length - 1] === '~')) toks.pop();
  return { text: toks.join(' '), approx };
}
const headOf = t => { const m = t.match(/^(\d+\/\d+)\s+([\s\S]*)$/); return m ? [m[1] + ' ', m[2]] : ['', t]; };
const barsOf = t => t.split('|').map(b => b.trim()).filter(Boolean);
const countEvents = t => t.split(/\s+/).filter(x => /^[a-hA-Hr]/.test(x)).length;
function dropLeadingRestBars(text) { const [h, t] = headOf(text), bars = barsOf(t); while (bars.length > 1 && bars[0].split(/\s+/).every(x => x.startsWith('r'))) bars.shift(); return h + bars.join(' | '); }
function splitLong(text) {
  const [h, t] = headOf(text), parts = []; let cur = [], n = 0;
  for (const b of barsOf(t)) { const c = countEvents(b); if (cur.length && n + c > MAX_EVENTS) { parts.push(cur); cur = []; n = 0; } cur.push(b); n += c; }
  if (cur.length) parts.push(cur);
  return parts.map(p => { p[p.length - 1] = p[p.length - 1].replace(/\s*~$/, ''); p[0] = p[0].replace(/^~\s*/, ''); return h + p.join(' | '); });
}
/* score → [{stimme, teil, t, s}], hinweise */
function toMelodies(score, opt = {}) {
  const title = (opt.title || score.title || 'Stück').trim(), out = [], approxV = [];
  const vs = score.voices.filter(v => v.notes.length), multi = vs.length > 1;
  vs.forEach((v, vi) => {
    if (opt.stimmen && !opt.stimmen.includes(vi)) return;
    const r = voiceToText(v.notes, score.beats, v.fifths || 0); if (!r) return;
    if (r.approx) approxV.push(v.name);
    let text = dropLeadingRestBars(r.text);
    const parts = countEvents(text) > MAX_EVENTS ? splitLong(text) : [text];
    parts.forEach((pt, pi) => out.push({ stimme: v.name, stimmeNr: vi, teil: pi + 1, t: (title + (multi ? ' – ' + v.name : '') + (parts.length > 1 ? ' (Teil ' + (pi + 1) + ')' : '')).slice(0, 60), s: pt }));
  });
  return { title, melodien: out, hinweise: approxV.length ? ['Triolen oder sehr kurze Noten wurden angenähert (' + approxV.join(', ') + ').'] : [] };
}

/* Seiten einer (gescannten) PDF als Bilder für den Foto-Scan: JPEG-Bytes je Seite, ca. 300 dpi */
async function renderPages(bytes, opt = {}) {
  const mupdf = await loadMupdf(opt.base || '../lib/mupdf/'), doc = mupdf.Document.openDocument(bytes, 'application/pdf'), out = [];
  const n = Math.min(doc.countPages(), opt.max || 6);
  for (let i = 0; i < n; i++) {
    const page = doc.loadPage(i), b = page.getBounds(), z = Math.min(300 / 72, 3300 / Math.max(b[2] - b[0], b[3] - b[1]));
    const pix = page.toPixmap(mupdf.Matrix.scale(z, z), mupdf.ColorSpace.DeviceGray, false);
    out.push(pix.asJPEG(90).slice()); pix.destroy && pix.destroy();
  }
  const total = doc.countPages(); doc.destroy && doc.destroy(); // Speicher sofort freigeben (iPhone)
  return { pages: out, total };
}
window.Notenleser = { read, readMusicXML, toMelodies, voiceToText, renderPages };
})();
