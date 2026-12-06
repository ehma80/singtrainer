/* Musiktrainer – Band: Leadsheets mit Akkorden (akkorde.js)
   Format: Text Zeile für Zeile, Akkorde in eckigen Klammern direkt vor der Silbe, z. B. „[Am]Hallo [G]Welt“.
   Zeilen wie „[Refrain]“ oder „Strophe 2:“ sind Abschnitte. Alles läuft im Browser:
   - Erkennen aus PDF (Textebene über MuPDF, lib/mupdf), Foto oder Scan (Tesseract, lib/ocr) oder eingefügtem Text
   - Transponieren, ♯/♭, deutsche (H) oder englische (B) Schreibweise, Capo
   - Griffbilder für Gitarre, Ukulele und Klavier (werden berechnet) */
(function () {
'use strict';
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
// Akkord-Erkennung: Grundton, Vorzeichen, Zusatz, Bass
const CHORD_RE = /^([A-H])(#|b|♯|♭|is|es|s)?((?:m(?!aj)|min|-)?(?:maj|Maj|M|dim|°|ø|aug|\+|sus[24]?|add|no)?[0-9]{0,2}(?:\(?(?:[#b♯♭+-]?(?:5|9|11|13)|add[0-9]{1,2}|sus[24]?|maj7|M7)\)?)*)(?:\/([A-H])(#|b|♯|♭|is|es|s)?)?$/;
const NC_RE = /^(N\.?C\.?|%|\||\|\||:\|\||\|\|:|\/|-|x[0-9]|[0-9]x|\(|\))$/i;

function acc(a) { return !a ? 0 : (a === '#' || a === '♯' || a === 'is') ? 1 : -1; }
function parseChord(s, de) {
  const m = CHORD_RE.exec(String(s).trim()); if (!m) return null;
  let root = BASE[m[1]];
  if (m[1] === 'B' && de && !m[2]) root = 10; // deutsch: B = B♭
  if (m[1] === 'H' && m[2]) return null;
  if (m[2] === 's' && !/[AE]/.test(m[1])) return null; // „As“, „Es“
  root = (root + acc(m[2]) + 12) % 12;
  let bass = null;
  if (m[4]) { bass = BASE[m[4]]; if (m[4] === 'B' && de && !m[5]) bass = 10; bass = (bass + acc(m[5]) + 12) % 12; }
  return { root, q: m[3] || '', bass };
}
const isChord = (t, de) => !!parseChord(t, de);
function useFlats(key) { return [5, 10, 3, 8, 1, 6].includes(((key % 12) + 12) % 12); }
function noteName(pc, flats, de) {
  pc = ((pc % 12) + 12) % 12;
  let n = (flats ? FLAT : SHARP)[pc];
  if (de) { if (pc === 11) n = 'H'; else if (pc === 10 && flats) n = 'B'; }
  return n.replace('#', '♯').replace(/^([A-G])b$/, '$1♭');
}
function chordName(c, shift, flats, de) {
  const q = c.q.replace(/^min/, 'm').replace(/^-(?=\d|$)/, 'm');
  return noteName(c.root + shift, flats, de) + q + (c.bass != null ? '/' + noteName(c.bass + shift, flats, de) : '');
}
/* Deutsche Schreibweise erkennen: kommt „H“ als Akkord vor, ist „B“ = B♭ */
function guessDe(text) { return /\[H(?![a-z])/.test(text) || /\[H[m7]/.test(text) || /\/H\]/.test(text); }

/* ---------- Text → Zeilen ---------- */
const SECTION_RE = /^\s*\[?\s*((?:strophe|str\.|vers|verse|refrain|ref\.|chorus|bridge|intro|outro|coda|interlude|zwischenspiel|pre-?chorus|instrumental|solo|schluss|ending|teil|vorspiel|nachspiel)\s*\.?\s*(?:\d{1,2}|[ivx]{1,4}|[a-e])?\.?)\s*\]?\s*:?\s*$/i;
function parse(text, de) {
  const out = [];
  String(text || '').replace(/\r/g, '').split('\n').forEach(raw => {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) { out.push({ type: 'gap' }); return; }
    const core = line.replace(/\s*\([^()]*\)\s*$/, ''), sm = SECTION_RE.exec(core); // „[Verse 1] (meist a cappella)“
    if (sm && !/\[[^\]]*\]\s*\S/.test(core.replace(/^\s*\[[^\]]*\]\s*:?\s*$/, ''))) {
      const inner = core.replace(/[\[\]:]/g, '').trim(); if (!isChord(inner, de)) { out.push({ type: 'sec', text: (inner + ' ' + line.slice(core.length).trim()).trim() }); return; }
    }
    const parts = []; let rest = line, re = /\[([^\]]{1,24})\]/g, last = 0, m, pend = null;
    while ((m = re.exec(line))) {
      const before = line.slice(last, m.index);
      if (pend !== null || before) parts.push({ c: pend, t: before });
      const c = parseChord(m[1], de); pend = c ? c : (NC_RE.test(m[1]) ? { raw: m[1] } : { raw: m[1] });
      last = m.index + m[0].length;
    }
    rest = line.slice(last);
    if (pend !== null || rest) parts.push({ c: pend, t: rest });
    out.push({ type: 'line', parts, onlyChords: parts.every(p => !p.t.trim()) });
  });
  return out;
}
function allChords(text, de) { const s = []; parse(text, de).forEach(l => l.type === 'line' && l.parts.forEach(p => p.c && p.c.root != null && s.push(p.c))); return s; }
function keyOf(text, de) { const c = allChords(text, de); return c.length ? { pc: c[0].root, minor: /^m(?!aj)/.test(c[0].q) } : null; }

/* ---------- Anzeige ---------- */
const escH = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function render(text, opt) {
  const de = opt.de, shift = opt.shift || 0, k = keyOf(text, de), target = k ? k.pc + shift + (k.minor ? 3 : 0) : 0;
  const flats = opt.flats == null ? useFlats(target) : opt.flats;
  let h = '';
  parse(text, de).forEach(l => {
    if (l.type === 'gap') { h += '<div class="ak-gap"></div>'; return; }
    if (l.type === 'sec') { h += `<div class="ak-sec">${escH(l.text)}</div>`; return; }
    h += `<div class="ak-line${l.onlyChords ? ' ak-only' : ''}">` + l.parts.map(p => {
      const c = p.c ? (p.c.root != null ? chordName(p.c, shift, flats, de) : p.c.raw) : '';
      const t = p.t || (c ? ' ' : '');
      return `<span class="ak-seg">${c ? `<b class="ak-ch" data-ch="${escH(c)}">${escH(c)}</b>` : '<b class="ak-ch ak-none"> </b>'}<span class="ak-tx">${escH(t).replace(/ /g, '&nbsp;')}</span></span>`;
    }).join('') + '</div>';
  });
  return h;
}
function usedNames(text, opt) {
  const de = opt.de, shift = opt.shift || 0, k = keyOf(text, de), target = k ? k.pc + shift + (k.minor ? 3 : 0) : 0;
  const flats = opt.flats == null ? useFlats(target) : opt.flats, seen = new Map();
  allChords(text, de).forEach(c => { const n = chordName(c, shift, flats, de); if (!seen.has(n)) seen.set(n, { root: (c.root + shift + 120) % 12, q: c.q, bass: c.bass == null ? null : (c.bass + shift + 120) % 12 }); });
  return seen;
}

/* ---------- Griffbilder ---------- */
function tones(q) {
  q = q.replace(/[()]/g, '');
  const minor = /^(m(?!aj)|min|-)/.test(q), s = q.replace(/^(min|m(?!aj)|-)/, '');
  let iv = minor ? [0, 3, 7] : [0, 4, 7];
  if (/^(dim|°)/.test(s)) iv = [0, 3, 6];
  if (/^(aug|\+)/.test(s) || /#5|\+5/.test(s)) iv = [iv[0], iv[1], 8];
  if (/sus2/.test(s)) iv = [0, 2, 7]; else if (/sus/.test(s)) iv = [0, 5, 7];
  if (/b5|ø/.test(s)) iv = [0, 3, 6];
  const ext = [];
  if (/(maj|M)(7|9|11|13)/.test(s)) ext.push(11);
  else if (/(^|[^0-9b#])(7|9|11|13)/.test(s) && !/add/.test(s)) ext.push(/^(dim|°)7/.test(s) ? 9 : 10);
  if (/ø/.test(s)) ext.push(10);
  if (/(^|[^a-z#b])6/.test(s)) ext.push(9);
  if (/9/.test(s)) ext.push(2);
  if (/b9/.test(s)) { ext.pop(); ext.push(1); }
  return { all: [...new Set(iv.concat(ext))], need: [0, iv[1]].concat(ext.filter(x => x === 10 || x === 11)) };
}
const CACHE = {};
function fretChord(tuning, root, q, bass) {
  const key = tuning.join(',') + '|' + root + q + '|' + bass;
  if (CACHE[key]) return CACHE[key];
  const t = tones(q), pcs = t.all.map(i => (root + i) % 12), need = t.need.map(i => (root + i) % 12), low = bass == null ? root : bass;
  if (bass != null && !pcs.includes(bass)) pcs.push(bass);
  const N = tuning.length, guitar = N === 6;
  let best = null, bestScore = -1e9;
  for (let s = 0; s <= 9; s++) {
    const opts = tuning.map(open => {
      const o = []; if (guitar) o.push(-1);
      if (pcs.includes(open % 12)) o.push(0);
      for (let f = Math.max(1, s); f <= s + 3; f++) if (pcs.includes((open + f) % 12)) o.push(f);
      return o.length ? o : [-1];
    });
    const cur = new Array(N);
    (function rec(i) {
      if (i === N) {
        const played = cur.map((f, j) => f < 0 ? null : (tuning[j] + f)), idx = played.findIndex(x => x != null);
        if (idx < 0) return;
        const cnt = played.filter(x => x != null).length; if (cnt < (guitar ? 4 : 4)) return;
        if (guitar) { for (let j = idx; j < N; j++) if (cur[j] < 0) return; }
        if (guitar && played[idx] % 12 !== low) return;
        if (!guitar && bass != null && !played.some(x => x != null && x % 12 === bass)) return;
        const have = new Set(played.filter(x => x != null).map(x => x % 12));
        if (!need.every(p => have.has(p))) return;
        const fr = cur.filter(f => f > 0), mn = fr.length ? Math.min(...fr) : 0, mx = fr.length ? Math.max(...fr) : 0;
        if (mx - mn > 3) return;
        const mi = cur.map((f, j) => f === mn ? j : -1).filter(j => j >= 0), barre = mi.length > 1 && fr.length > 4;
        if (barre) for (let j = mi[0]; j <= mi[mi.length - 1]; j++) if (cur[j] < mn) return;
        const fingers = barre ? 1 + fr.filter(f => f > mn).length : fr.length; if (fingers > 4) return;
        let sc = cnt * 3 - mn * 2.2 - (mx - mn) * 1.2 - fingers * 0.8 + cur.filter(f => f === 0).length * 1.5 + have.size;
        if (guitar && idx > 0) sc -= idx * 1.5;
        if (mx >= 5) sc -= cur.filter(f => f === 0).length * 3;
        if (sc > bestScore) { bestScore = sc; best = cur.slice(); }
        return;
      }
      for (const f of opts[i]) { cur[i] = f; rec(i + 1); }
    })(0);
    if (best && s >= 3 && bestScore > 8) break;
  }
  return (CACHE[key] = best);
}
const TUNING = { gitarre: [40, 45, 50, 55, 59, 64], ukulele: [67, 60, 64, 69] };
function diagramSVG(inst, name, ch) {
  const lab = `<text x="50" y="13" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor">${escH(name)}</text>`;
  if (inst === 'klavier') {
    const t = tones(ch.q).all.map(i => (ch.root + i) % 12); const on = new Set(t); if (ch.bass != null) on.add(ch.bass);
    const W = [0, 2, 4, 5, 7, 9, 11], B = [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5]]; let g = '';
    for (let o = 0; o < 2; o++) W.forEach((p, i) => { const x = 4 + (o * 7 + i) * 6.6; g += `<rect x="${x}" y="22" width="6.6" height="38" fill="${on.has(p) ? '#f59e0b' : '#fff'}" stroke="#333" stroke-width=".6"/>`; });
    for (let o = 0; o < 2; o++) B.forEach(([p, i]) => { const x = 4 + (o * 7 + i) * 6.6 + 4.4; g += `<rect x="${x}" y="22" width="4.4" height="23" fill="${on.has(p) ? '#d97706' : '#222'}"/>`; });
    return `<svg viewBox="0 0 100 64" class="ak-dia">${lab}${g}</svg>`;
  }
  const tu = TUNING[inst], f = fretChord(tu, ch.root, ch.q, ch.bass), N = tu.length;
  if (!f) return `<svg viewBox="0 0 100 92" class="ak-dia">${lab}<text x="50" y="55" text-anchor="middle" font-size="10" fill="currentColor">?</text></svg>`;
  const fr = f.filter(x => x > 0), mn = fr.length ? Math.min(...fr) : 1, start = Math.max(...fr, 0) <= 4 ? 1 : mn;
  const x0 = 50 - (N - 1) * 6, dx = 12, y0 = 28, dy = 13; let g = '';
  for (let i = 0; i < 5; i++) g += `<line x1="${x0}" y1="${y0 + i * dy}" x2="${x0 + (N - 1) * dx}" y2="${y0 + i * dy}" stroke="currentColor" stroke-width="${i === 0 && start === 1 ? 3 : 1}"/>`;
  for (let j = 0; j < N; j++) g += `<line x1="${x0 + j * dx}" y1="${y0}" x2="${x0 + j * dx}" y2="${y0 + 4 * dy}" stroke="currentColor" stroke-width="1"/>`;
  if (start > 1) g += `<text x="${x0 - 5}" y="${y0 + dy * 0.7}" text-anchor="end" font-size="9" fill="currentColor">${start}</text>`;
  f.forEach((v, j) => {
    const x = x0 + j * dx;
    if (v < 0) g += `<text x="${x}" y="${y0 - 4}" text-anchor="middle" font-size="9" fill="currentColor">×</text>`;
    else if (v === 0) g += `<circle cx="${x}" cy="${y0 - 7}" r="3" fill="none" stroke="currentColor"/>`;
    else g += `<circle cx="${x}" cy="${y0 + (v - start + 0.5) * dy}" r="4.6" fill="#f59e0b"/>`;
  });
  return `<svg viewBox="0 0 100 92" class="ak-dia">${lab}${g}</svg>`;
}

/* ---------- Erkennen: Zeilen mit Positionen → Akkordtext ---------- */
// lines: [{ y, h, chars:[{c, x0, x1}] }] (von oben nach unten)
// Leerzeichen: bei Foto-Erkennung (L.ocr) nur zwischen erkannten Wörtern, sonst nach Abstand (Schreibmaschinenschrift hat weite Lücken bei i, l, r)
const gapSp = (L, gap, mw) => !L.ocr && gap > mw * 0.5;
// „|D“, „ID“ (Taktstrich am Akkord klebend) in zwei Teile trennen
function splitBar(t, de) { const out = []; t.forEach(x => { const m = /^([|Il1]+)(\S+)$/.exec(x.s), r = m && OCR_FIX(m[2]); if (m && (isChord(m[2], de) || isChord(r, de)) && !isChord(x.s, de)) { const w = (x.x1 - x.x0) / x.s.length; out.push({ s: '|', x0: x.x0, x1: x.x0 + w }, { s: m[2], x0: x.x0 + w * m[1].length, x1: x.x1 }); } else out.push(x); }); return out; }
function medW(L) { if (L._mw) return L._mw; const w = L.chars.filter(c => c.c.trim()).map(c => c.x1 - c.x0).sort((a, b) => a - b); return (L._mw = Math.max(1, w.length ? w[w.length >> 1] : 6)); }
function toks(L) {
  const t = []; let cur = null; const mw = medW(L);
  L.chars.forEach(ch => { if (ch.c === ' ' || ch.c === '\t') { cur = null; return; } if (cur && gapSp(L, ch.x0 - cur.x1, mw)) cur = null; if (!cur) { cur = { s: '', x0: ch.x0, x1: ch.x1 }; t.push(cur); } cur.s += ch.c; cur.x1 = ch.x1; });
  return L.ocr ? splitBar(t, false) : t;
}
const OCR_FIX = s => s.replace(/^[(\[{]+(?=\S)/, '').replace(/^[©€9](?=$|[)\]m7#b/])/, 'C').replace(/^[Il1]$/, '|').replace(/^8(?=[a-z0-9#/]|$)/, 'B').replace(/^6(?=m|$)/, 'G').replace(/^0(?=m|$)/, 'D').replace(/^(\w+)l$/, '$17').replace(/[’'`]/g, '').replace(/^\((.*)\)$/, '$1');
function isChordLine(t, de) {
  if (!t.length) return false;
  const ok = t.filter(x => isChord(x.s, de) || isChord(OCR_FIX(x.s), de) || NC_RE.test(x.s) || NC_RE.test(OCR_FIX(x.s))).length;
  return ok / t.length >= 0.6 && t.some(x => isChord(x.s, de) || isChord(OCR_FIX(x.s), de));
}
function linesToText(lines, de) {
  const out = []; let i = 0;
  const lineStr = L => { let s = '', last = null; const mw = medW(L); L.chars.forEach(ch => { if (last != null && ch.c !== ' ' && gapSp(L, ch.x0 - last, mw) && !s.endsWith(' ')) s += ' '; s += ch.c; last = ch.x1; }); return s.replace(/\s+/g, ' ').trim(); };
  const isSec = s => SECTION_RE.test(s.replace(/\s*\([^()]*\)\s*$/, ''));
  while (i < lines.length) {
    const L = lines[i], t = toks(L);
    if (isChordLine(t, de)) {
      const cs = t.map(x => ({ c: isChord(x.s, de) ? x.s : isChord(OCR_FIX(x.s), de) || NC_RE.test(OCR_FIX(x.s)) ? OCR_FIX(x.s) : x.s, x: x.x0 }));
      const nx = lines[i + 1];
      if (nx && !isChordLine(toks(nx), de) && nx.y - L.y < L.h * 3.2 && lineStr(nx) && !isSec(lineStr(nx))) {
        // Akkorde über die Silben setzen: Position → Zeichen im Text darunter
        const chars = []; let last = null; const mw = medW(nx);
        nx.chars.forEach(ch => { if (last != null && ch.c !== ' ' && gapSp(nx, ch.x0 - last, mw) && chars.length && chars[chars.length - 1].c !== ' ') chars.push({ c: ' ', x0: last, x1: ch.x0 }); if (ch.c === ' ' && chars.length && chars[chars.length - 1].c === ' ') return; chars.push(ch); last = ch.x1; });
        while (chars.length && chars[0].c === ' ') chars.shift();
        const ins = cs.map(c => { let k = chars.findIndex(ch => (ch.x0 + ch.x1) / 2 >= c.x - mw * 0.3); if (k < 0) k = chars.length; return { k, c: c.c }; });
        let s = chars.map(ch => ch.c);
        const tail = [];
        ins.slice().reverse().forEach(({ k, c }) => { if (k >= s.length) tail.unshift('[' + c + ']'); else s.splice(k, 0, '[' + c + ']'); });
        out.push((s.join('') + (tail.length ? ' ' + tail.join(' ') : '')).replace(/\s+/g, ' ').trim());
        i += 2; continue;
      }
      out.push(cs.map(c => /^\|+:?$|^:\|+$/.test(c.c) ? c.c : '[' + c.c + ']').join(' '));
      i++; continue;
    }
    const s = lineStr(L);
    if (s) {
      if (out.length && lines[i - 1] && L.y - lines[i - 1].y > L.h * 2.4) out.push('');
      if (isSec(s)) { const c = s.replace(/\s*\([^()]*\)\s*$/, ''); out.push('[' + c.replace(/[\[\]:]/g, '').trim() + ']' + s.slice(c.length)); } else out.push(s);
    }
    i++;
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
/* Eingefügter Text: Akkorde über dem Text (Leerzeichen-Spalten) oder schon im Klammer-Format */
function fromPlain(text) {
  // Von Liederseiten kopiert (z. B. Ultimate Guitar): [ch]D[/ch] und [tab]…[/tab] entfernen
  text = String(text || '').replace(/\[\/?tab\]/gi, '').replace(/\[ch\]([^\[]*)\[\/ch\]/gi, '$1');
  // schon im Klammer-Format? (nur echte Akkorde zählen, nicht [Chorus] oder [Bridge])
  if ((text.match(/\[([^\]\n]{1,12})\]/g) || []).some(m => isChord(m.slice(1, -1), /\[H/.test(text)))) return text.trim();
  const de = /(^|\s)H(m|7|\s|$)/m.test(text);
  const lines = text.replace(/\r/g, '').replace(/\t/g, '    ').split('\n').map((s, n) => ({ y: n * 10, h: 10, chars: [...s].map((c, k) => ({ c, x0: k, x1: k + 1 })) }));
  return linesToText(lines.filter((L, k) => L.chars.length || (lines[k - 1] && lines[k - 1].chars.length)).map(L => L.chars.length ? L : { y: L.y, h: 10, chars: [] }), de);
}
async function fromPdf(bytes, onProg) {
  const mupdf = await import(new URL('../lib/mupdf/mupdf.js', location.href).href);
  const doc = mupdf.Document.openDocument(bytes, 'application/pdf'), N = Math.min(doc.countPages(), 12), lines = [];
  let hasText = false, title = '';
  for (let p = 0; p < N; p++) {
    const page = doc.loadPage(p), off = p * 2000; let cur = null;
    page.toStructuredText('preserve-whitespace').walk({
      beginLine() { cur = { chars: [] }; },
      onChar(c, o, font, size, q) { const xs = [q[0], q[2], q[4], q[6]], ys = [q[1], q[3], q[5], q[7]]; cur.chars.push({ c, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), size }); },
      endLine() { if (cur && cur.chars.some(c => c.c.trim())) { const ys = cur.chars.filter(c => c.c.trim()); cur.y = off + ys.reduce((a, c) => a + c.y1, 0) / ys.length; cur.h = Math.max(4, ys.reduce((a, c) => a + (c.y1 - c.y0), 0) / ys.length); cur.size = Math.max(...ys.map(c => c.size || 0)); lines.push(cur); } cur = null; }
    });
    onProg && onProg(Math.round((p + 1) / N * 100));
  }
  hasText = lines.reduce((a, L) => a + L.chars.length, 0) > 30;
  if (!hasText) {
    // Scan ohne Text: Seiten als Bild erkennen
    let txt = '';
    for (let p = 0; p < Math.min(N, 4); p++) {
      const page = doc.loadPage(p), pix = page.toPixmap(mupdf.Matrix.scale(2.5, 2.5), mupdf.ColorSpace.DeviceGray, false);
      const png = pix.asPNG(), r = await fromImage(new Blob([png], { type: 'image/png' }), onProg); txt += (txt ? '\n\n' : '') + r.text; if (!title) title = r.titel;
    }
    return { text: txt, titel: title };
  }
  // Zeilen gleicher Höhe zusammenfassen (MuPDF trennt manchmal Wörter in eigene Zeilen)
  lines.sort((a, b) => a.y - b.y || a.chars[0].x0 - b.chars[0].x0);
  const merged = [];
  lines.forEach(L => { const m = merged[merged.length - 1]; if (m && Math.abs(m.y - L.y) < Math.min(m.h, L.h) * 0.45) { m.chars = m.chars.concat(L.chars).sort((a, b) => a.x0 - b.x0); } else merged.push(L); });
  const big = merged.slice(0, 4).sort((a, b) => b.size - a.size)[0];
  if (big && big.size > 1.25 * (merged[merged.length >> 1] || big).size) { title = big.chars.map(c => c.c).join('').replace(/\s+/g, ' ').trim(); merged.splice(merged.indexOf(big), 1); }
  return { text: linesToText(merged, false), titel: title };
}
let OCRW = null;
async function ocrWorker(onProg) {
  if (OCRW) return OCRW;
  if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../lib/ocr/tesseract.min.js'; s.onload = ok; s.onerror = () => no(new Error('Texterkennung nicht geladen')); document.head.appendChild(s); });
  const base = new URL('../lib/ocr/', location.href).href;
  OCRW = await window.Tesseract.createWorker('deu', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: true, cacheMethod: 'none', workerBlobURL: false,
    logger: m => { if (onProg && m && m.progress != null) onProg(Math.round(m.progress * 100)); } });
  await OCRW.setParameters({ tessedit_pageseg_mode: '4', preserve_interword_spaces: '1' });
  return OCRW;
}
async function fromImage(blob, onProg) {
  const img = await createImageBitmap(blob), sc = Math.min(1, 2600 / Math.max(img.width, img.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
  // sehr helle Flächen (z. B. graue Kästchen hinter Akkorden in Apps) weiß machen, damit die Buchstaben klar erkannt werden
  try { const id = g.getImageData(0, 0, cv.width, cv.height), d = id.data; for (let i = 0; i < d.length; i += 4) { if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 > 222) d[i] = d[i + 1] = d[i + 2] = 255; } g.putImageData(id, 0, 0); } catch (e) {}
  const w = await ocrWorker(onProg), r = await w.recognize(cv, {}, { blocks: true }), lines = [];
  (r.data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => {
    const chars = [];
    (l.words || []).forEach((wd, i) => {
      const t = wd.text || '', bb = wd.bbox, n = Math.max(1, t.length), cw = (bb.x1 - bb.x0) / n;
      if (i) chars.push({ c: ' ', x0: chars.length ? chars[chars.length - 1].x1 : bb.x0, x1: bb.x0 });
      (wd.symbols && wd.symbols.length === t.length ? wd.symbols.map(s => ({ c: s.text, x0: s.bbox.x0, x1: s.bbox.x1 })) : [...t].map((c, k) => ({ c, x0: bb.x0 + k * cw, x1: bb.x0 + (k + 1) * cw }))).forEach(c => chars.push(c));
    });
    if (chars.length) lines.push({ y: l.bbox.y1, y0: l.bbox.y0, h: Math.max(6, l.bbox.y1 - l.bbox.y0), chars, size: l.bbox.y1 - l.bbox.y0, ocr: true });
  })));
  lines.sort((a, b) => a.y - b.y);
  // Bildschirmfotos von Akkord-Apps: Statusleiste, Knöpfe und Griffbilder weglassen
  const H = cv.height, txt = L => L.chars.map(c => c.c).join(''), letters = L => (txt(L).match(/[A-Za-zÄÖÜäöüß]/g) || []).length;
  const chordy = L => isChordLine(toks(L), false);
  for (let i = lines.length - 1; i >= 0; i--) {
    const L = lines[i], t = txt(L).trim();
    if ((L.y0 < H * 0.06 && /\d{1,2}:\d{2}/.test(t)) || (L.y > H * 0.92 && letters(L) < 3) || (!chordy(L) && letters(L) < 2)) lines.splice(i, 1);
  }
  const secAt = lines.findIndex(L => /^\s*\[\s*[A-Za-zÄÖÜäöü][^\]]{1,30}\]/.test(txt(L)) || SECTION_RE.test(txt(L).replace(/\s*\([^()]*\)\s*$/, '')));
  if (secAt > 0 && lines.slice(0, secAt).some(L => /tuning|capo|difficulty|author|transpose|chords|stimmung|kapodaster/i.test(txt(L)))) lines.splice(0, secAt);
  let titel = '';
  if (lines.length > 3 && lines[0].size > 1.4 * lines[2].size && !isChordLine(toks(lines[0]), false)) titel = lines.shift().chars.map(c => c.c).join('').trim();
  return { text: linesToText(lines, false), titel };
}
// Mehrere Bilder/Seiten: Text aneinanderhängen, doppelte Stellen (Bildschirmfotos überlappen) nur einmal
const normL = s => String(s || '').toLowerCase().replace(/[^a-z0-9äöüß]/g, '');
function joinPages(texts) {
  let acc = [];
  texts.forEach(t => {
    const B = String(t || '').split('\n'), Bn = B.map(normL), firstB = Bn.findIndex(Boolean);
    if (!acc.length || firstB < 0) { acc = acc.concat(acc.length ? [''] : [], B); return; }
    const An = acc.map(normL);
    for (let s0 = Math.max(0, acc.length - 80); s0 < acc.length; s0++) {
      if (!An[s0] || An[s0] !== Bn[firstB]) continue;
      let a = s0, b = firstB, ok = true;
      while (a < acc.length && b < B.length) {
        if (!An[a]) { a++; continue; } if (!Bn[b]) { b++; continue; }
        if (An[a] !== Bn[b]) { ok = acc.slice(a).filter(x => normL(x)).length <= 1; break; } // nur die abgeschnittene letzte Zeile darf abweichen
        a++; b++;
      }
      if (ok) { acc = acc.slice(0, Math.min(a, acc.length)).concat(B.slice(b)); return; }
    }
    acc = acc.concat([''], B);
  });
  return acc.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
async function recognizeMany(files, onProg) {
  files = [...files]; if (files.length < 2) return recognize(files[0], onProg);
  const texts = []; let titel = '';
  for (let i = 0; i < files.length; i++) { const r = await recognize(files[i], p => onProg && onProg(Math.round((i + p / 100) / files.length * 100))); texts.push(r.text); if (!titel && r.titelEcht) titel = r.titel; }
  const text = joinPages(texts);
  return { titel: titel || 'Neues Leadsheet', text, akkorde: allChords(text, guessDe(text)).length };
}
async function recognize(file, onProg) {
  const name = (file.name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim().replace(/^(img|image|bild|screenshot|scan|foto|photo|dsc|pxl)[\s_-]*[\d_ -]*$|^\d[\d _-]*$/i, '');
  let r;
  if (/pdf$/i.test(file.type) || /\.pdf$/i.test(file.name || '')) r = await fromPdf(new Uint8Array(await file.arrayBuffer()), onProg);
  else if (/^text\//.test(file.type) || /\.(txt|cho|chopro|chordpro)$/i.test(file.name || '')) r = { text: fromPlain(await file.text()), titel: '' };
  else r = await fromImage(file, onProg);
  const n = allChords(r.text, guessDe(r.text)).length;
  return { titel: (r.titel || name || 'Neues Leadsheet').slice(0, 60), titelEcht: !!(r.titel || name), text: r.text, akkorde: n };
}

window.AKKORDE = { parse, render, usedNames, diagramSVG, recognize, recognizeMany, joinPages, fromPlain, guessDe, keyOf, noteName, isChord, chordName, parseChord, tones, fretChord, linesToText };
})();
