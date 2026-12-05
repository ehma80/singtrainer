/* Musiktrainer: Liedtext aus Noten holen (textauszug.js) – für den Texttrainer.
   Alles läuft im Browser. Zwei Wege:
   1) PDF: Der Text kommt aus der Textebene der PDF (Notenprogramm-PDF oder iPhone-Scan, bei dem das iPhone den Text
      schon mitgelesen hat). Die Notenzeilen werden im Bild gesucht, damit jede Textzeile der richtigen Stimme
      zugeordnet werden kann (Text steht immer unter der Notenzeile seiner Stimme).
   2) MusicXML: Der Text steht dort pro Stimme schon drin – das ist genau.
   Ergebnis: { titel, stimmen: [{ name, text }], hinweise: [] }. text ist Zeile für Zeile, Abschnitte in eckigen
   Klammern, z. B. „[Refrain]“. Die Lehrkraft prüft und verbessert das Ergebnis danach. */
(function (root) {
'use strict';

/* ---------- gemeinsame Textregeln ---------- */
const SECTION_RE = /^\[?\s*((?:strophe|str\.|vers|verse|refrain|ref\.|chorus|bridge|intro|outro|coda|interlude|zwischenspiel|pre-?chorus|instrumental|schluss|ending|teil)\s*\.?\s*(?:\d{1,2}|[ivx]{1,4}|[a-e])?\.?)\s*\]?\s*$/i;
const SECTION_NAME = s => {
  let t = s.replace(/[\[\]]/g, '').replace(/\s+/g, ' ').trim();
  t = t.replace(/^str\.?(?![a-zäöü])/i, 'Strophe').replace(/^ref\.?(?![a-zäöü])/i, 'Refrain').replace(/^verse?\b/i, 'Strophe').replace(/^chorus/i, 'Refrain');
  t = t.replace(/^(\D+?)\s*\.?\s*(\d+)\.?$/, '$1 $2');
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase().replace(/\b([ivx]+)$/i, m => m.toUpperCase());
};
const INSTR = new Set(('clap claps clapping stomp stomps feet snap snaps fingers finger hands hand klatschen klatscht stampfen stampft schnipsen schnippen ' +
  'schnipst n.c. nc unis unis. unisono tutti div div. rit rit. ritard ritard. accel accel. cresc cresc. decresc decresc. dim dim. a tempo fine d.s. d.c. ds dc al ' +
  'coda segno legato staccato sim sim. simile swing swung straight rock pop ballad ballade hum summen ad lib lib. mf mp f ff fff p pp ppp sfz fp opt. opt optional ' +
  'solo soli gesprochen spoken sprechen rap claps: stomp: beat beatbox perc. perc percussion bodypercussion body percussion l r li re links rechts rall rall. ' +
  'molto poco piu più meno e und with mit ohne without x').split(' '));
const CHORD_RE = /^\(?[A-H](?:#|b|♯|♭|is|es)?(?:m|min|maj|dim|aug|sus|add|°|ø|\+|M)?\d{0,2}(?:sus\d|add\d|b\d|#\d)?(?:\/[A-H](?:#|b|♯|♭)?)?\)?$/;
const LETTER = /\p{L}/u;
const KEEP_CH = /[\p{Script=Latin}0-9\s.,;:!?'’‘"„“”«»()\[\]\-–—_…&/]/u;

/* Silben zu Wörtern verbinden und aufräumen */
function cleanText(s, ocr) {
  s = ' ' + s + ' ';
  s = s.replace(/[_ー~]+/g, ' ').replace(/\s[—–]+(?=\s|[,.;:!?])/g, ' ').replace(/([\p{L}.,;:!?'’])[—]+/gu, '$1 ');
  // Silbentrennung: „Son-nen-bril-le“, „schö - nen“, „Ca - bri - o“
  for (let i = 0; i < 3; i++) s = s.replace(/(\p{L}['’]?)\s*[-–]\s*(?=['’]?\p{L})/gu, '$1');
  s = s.replace(/\s[-–]+\s/g, ' ').replace(/(\p{L})[-–]+(?=\s)/gu, '$1').replace(/\s[-–]+(?=\p{L})/gu, ' ');
  if (ocr) s = s.replace(/(\p{Ll})B(?=\p{Ll}|[\s,.;:!?'’])/gu, '$1ß');   // iPhone liest „ß“ oft als „B“
  s = s.replace(/([,;:!?])\s*\.+/g, '$1').replace(/\.{2,}/g, '.').replace(/…/g, '').replace(/\s+([,.;:!?])/g, '$1').replace(/([,;:!?])(?=\p{L})/gu, '$1 ');
  return s.replace(/\s+/g, ' ').trim();
}
/* Fließtext in singbare Zeilen teilen: nach Satzzeichen, lange Stücke am Komma */
function splitLines(text) {
  const words = text.split(' ').filter(Boolean), out = []; let cur = [];
  const push = () => { if (cur.length) out.push(cur.join(' ')); cur = []; };
  words.forEach((w, i) => {
    cur.push(w);
    const n = cur.length, next = words[i + 1];
    if (/[.!?:;]['’"”]?$/.test(w) && n >= 2) push();
    else if (/,['’"”]?$/.test(w) && n >= 5) push();
    else if (n >= 11 && next && !/^[,.;:!?]/.test(next)) {
      // zu lang: an der letzten Stelle mit Komma teilen, sonst hier
      const k = cur.map(x => /,$/.test(x)).lastIndexOf(true);
      if (k >= 2 && k < n - 1) { const rest = cur.slice(k + 1); cur = cur.slice(0, k + 1); push(); cur = rest; } else push();
    }
  });
  push();
  // ganz kurze Reste an die Zeile davor hängen
  for (let i = out.length - 1; i > 0; i--) if (out[i].split(' ').length === 1 && !/[.!?]$/.test(out[i - 1]) && !SECTION_RE.test(out[i])) { out[i - 1] += ' ' + out[i]; out.splice(i, 1); }
  return out;
}
/* Stimme: Liste von {abschnitt|null, text} → Texttrainer-Text */
function toVoiceText(parts) {
  const blocks = []; let cur = null;
  parts.forEach(p => {
    if (p.abschnitt && (!cur || cur.name !== p.abschnitt || p.neu)) { cur = { name: p.abschnitt, words: [] }; blocks.push(cur); }
    if (!cur) { cur = { name: '', words: [] }; blocks.push(cur); }
    if (p.text) cur.words.push(p.text);
  });
  return blocks.map(b => {
    const t = cleanText(b.words.join(' '), true); if (!t || !LETTER.test(t)) return '';
    return (b.name ? '[' + b.name + ']\n' : '') + splitLines(t).join('\n');
  }).filter(Boolean).join('\n\n');
}

/* ---------- Texttrainer-Text lesen (für Trainer und Editor) ---------- */
function parseText(text) {
  const secs = []; let cur = null;
  String(text || '').split(/\r?\n/).forEach(raw => {
    const l = raw.trim(); if (!l) return;
    const m = l.match(/^\[(.+)\]$/);
    if (m) { cur = { name: m[1].trim().slice(0, 40), zeilen: [] }; secs.push(cur); return; }
    if (!cur) { cur = { name: 'Text', zeilen: [] }; secs.push(cur); }
    cur.zeilen.push(l.slice(0, 200));
  });
  return secs.filter(s => s.zeilen.length);
}

/* ---------- PDF ---------- */
const VOICE_LABEL = /^(sopran|soprano|sop\.?|s|alt|alto|a|tenor|ten\.?|t|bass|bas\.?|b|bariton|baritone|bar\.?|mezzo(?:sopran)?|ms|männer(?:stimmen)?|frauen(?:stimmen)?|kinder(?:chor)?|chor|choir|oberstimme|unterstimme|mittelstimme|melodie|melody|lead|voice|vocals?|gesang|solo|(?:\d\.?\s?)?stimme(?:\s?\d)?|(?:sopran|soprano|alt|alto|tenor|bass|s|a|t|b)\s?(?:\d|i{1,3})|s\.?\s?a\.?|t\.?\s?b\.?|sa|tb|ab|sab|satb)$/i;
const PIANO_LABEL = /^(klavier|piano|pno\.?|pf\.?|pianoforte|begleitung|keyboard|keys|kla\.?|org(?:el|an)?\.?|gitarre|guitar|git\.?|gtr\.?|e-?bass|bassgitarre|bass guitar|drums|schlagzeug|perc(?:ussion)?\.?)$/i;

const MUSIC_FONT = /^(opus|norfolk|bravura|petaluma|leland|maestro|sonata|petrucci|engraver|emmentaler|feta|finale|reprise|helsinki|jazz|broadway|november|sebastian|golden ?age|musescore|campania|gonville|lilyjazz|mtf-|ekmelos|smufl)/i;
function pageLines(page) {
  const lines = []; let cur = null;
  page.toStructuredText('preserve-whitespace').walk({
    beginLine(bb) { cur = { chars: [], bb }; },
    onChar(c, o, font, size, q) {
      // Notenschriften (Notenköpfe, Schlüssel …) sind kein Text
      const fn = font.getName().replace(/^[A-Z]{6}\+/, '');
      if (MUSIC_FONT.test(fn) && !/text/i.test(fn)) return;
      if (/[\u00AD\u2010-\u2012\u2212]/.test(c)) c = '-';
      const xs = [q[0], q[2], q[4], q[6]], ys = [q[1], q[3], q[5], q[7]];
      cur.chars.push({ c, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) });
    },
    endLine() { if (cur && cur.chars.length) lines.push(cur); cur = null; }
  });
  const out = [];
  lines.forEach(L => {
    // Wörter mit Position bauen; Abstände ergeben Leerzeichen (manche Scans haben keine)
    const ch = L.chars.filter(c => c.c === ' ' || KEEP_CH.test(c.c));
    const hs = ch.filter(c => c.c !== ' ').map(c => c.y1 - c.y0).sort((a, b) => a - b), h = hs.length ? hs[hs.length >> 1] : 8;
    const words = []; let w = null, prev = null;
    ch.forEach(c => {
      if (c.c === ' ' || /\s/.test(c.c)) { w = null; prev = c; return; }
      if (w && prev && prev.c !== ' ' && c.x0 - prev.x1 > h * 0.07) w = null;
      if (w && prev && c.x0 - prev.x1 > h * 2.2) w = null;
      if (!w) { w = { t: '', x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1 }; words.push(w); }
      w.t += c.c; w.x1 = Math.max(w.x1, c.x1); w.y0 = Math.min(w.y0, c.y0); w.y1 = Math.max(w.y1, c.y1); prev = c;
    });
    // große Lücken trennen Textstücke (z. B. Akkord + Silben)
    let seg = null;
    words.forEach(wd => {
      if (!seg || wd.x0 - seg.x1 > h * 6) { seg = { words: [], x0: wd.x0, x1: wd.x1, y0: wd.y0, y1: wd.y1 }; out.push(seg); }
      seg.words.push(wd); seg.x1 = Math.max(seg.x1, wd.x1); seg.y0 = Math.min(seg.y0, wd.y0); seg.y1 = Math.max(seg.y1, wd.y1);
    });
  });
  out.forEach(s => { s.ym = (s.y0 + s.y1) / 2; s.h = s.y1 - s.y0; });
  // Notenprogramme schreiben jede Silbe oder jeden Trennstrich oft als eigenes Stück: auf gleicher Höhe zusammenfügen
  out.sort((a, b) => a.ym - b.ym || a.x0 - b.x0);
  const merged = [];
  out.forEach(sg => {
    const m = merged.find(m => Math.abs(m.ym - sg.ym) < Math.max(1.2, Math.min(m.h, sg.h) * 0.35) && sg.x0 - m.x1 < Math.max(m.h, sg.h) * 6 && sg.x0 >= m.x0);
    if (m) { m.words.push(...sg.words); m.x1 = Math.max(m.x1, sg.x1); m.y0 = Math.min(m.y0, sg.y0); m.y1 = Math.max(m.y1, sg.y1); }
    else merged.push(Object.assign({}, sg, { words: sg.words.slice() }));
  });
  merged.forEach(s => { s.words.sort((a, b) => a.x0 - b.x0); s.text = s.words.map(w => w.t).join(' '); s.ym = (s.y0 + s.y1) / 2; s.h = s.y1 - s.y0; });
  return merged;
}

/* Notenzeilen (je 5 Linien) im Bild finden. Fotos sind oft leicht schief: in schmalen Streifen suchen und die
   Schräge ausgleichen. Rückgabe in PDF-Punkten: [{ t, b, sp }] mit t/b an der Seitenmitte und slope (pt je pt). */
function findStaves(gray, W, H, z) {
  // Hintergrund-Ausgleich (Schatten, Textmarker): dunkel = deutlich dunkler als die Umgebung
  const I = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) { let r = 0; const o = (y + 1) * (W + 1), p = y * (W + 1); for (let x = 0; x < W; x++) { r += gray[y * W + x]; I[o + x + 1] = I[p + x + 1] + r; } }
  const R = Math.max(6, Math.round(4.3 * z)), dark = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const ya = Math.max(0, y - R), yb = Math.min(H, y + R + 1);
    for (let x = 0; x < W; x++) {
      const xa = Math.max(0, x - R), xb = Math.min(W, x + R + 1), v = gray[y * W + x];
      if (v > 225) continue;
      const m = (I[yb * (W + 1) + xb] - I[ya * (W + 1) + xb] - I[yb * (W + 1) + xa] + I[ya * (W + 1) + xa]) / ((xb - xa) * (yb - ya));
      if (v < m * 0.9) dark[y * W + x] = 1;
    }
  }
  // nur waagrechte Striche zählen (Notenlinien), keine Notenköpfe/Hälse
  const MINR = Math.round(15 * z), hr = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    let x = 0; const o = y * W;
    while (x < W) {
      if (!dark[o + x]) { x++; continue; }
      let e = x; while (e < W && (dark[o + e] || (e + 1 < W && dark[o + e + 1]))) e++;
      if (e - x >= MINR) hr.fill(1, o + x, o + e);
      x = e + 1;
    }
  }
  const BW = Math.round(36 * z), bands = [];
  for (let x0 = Math.floor(W * 0.06); x0 + BW <= W * 0.96; x0 += Math.round(BW * 0.6)) {
    const ys = []; let run = null;
    for (let y = 0; y < H; y++) {
      let s = 0; const o = y * W + x0; for (let x = 0; x < BW; x++) s += hr[o + x];
      if (s / BW > 0.3) { if (run && y - run[1] <= 1) run[1] = y; else { run = [y, y]; ys.push(run); } }
    }
    bands.push({ x: x0 + BW / 2, st: fiveLines(ys.map(r => (r[0] + r[1]) / 2), z) });
  }
  // Schräge schätzen: gleiche Notenzeile in Nachbarstreifen
  const sl = [];
  for (let i = 0; i + 1 < bands.length; i++) bands[i].st.forEach(a => { const b = bands[i + 1].st.find(b => Math.abs(b.t - a.t) < 7 * z); if (b) sl.push((b.t - a.t) / (bands[i + 1].x - bands[i].x)); });
  sl.sort((a, b) => a - b); const slope = sl.length ? sl[sl.length >> 1] : 0;
  const all = [];
  bands.forEach(bd => bd.st.forEach(s => { const d = slope * (bd.x - W / 2); all.push({ t: s.t - d, b: s.b - d, sp: s.sp, x: bd.x, rt: s.t, rb: s.b }); }));
  all.sort((a, b) => a.t - b.t);
  let cl = [];
  all.forEach(s => { const c = cl[cl.length - 1]; if (c && s.t - c.list[c.list.length - 1].t < 2.5 * s.sp) c.list.push(s); else cl.push({ list: [s] }); });
  const med = a => { const v = a.slice().sort((x, y) => x - y); return v[v.length >> 1]; };
  // Doppelte zusammenlegen (gebogene Seiten)
  cl.forEach(c => { c.t = med(c.list.map(s => s.t)); c.sp = med(c.list.map(s => s.sp)); });
  for (let i = cl.length - 1; i > 0; i--) if (cl[i].t - cl[i - 1].t < 3.6 * cl[i].sp && !cl[i].list.some(a => cl[i - 1].list.some(b => b.x === a.x))) { cl[i - 1].list.push(...cl[i].list); cl[i - 1].t = med(cl[i - 1].list.map(s => s.t)); cl.splice(i, 1); }
  const ns = cl.map(c => c.list.length), need = Math.max(bands.length >= 6 ? 3 : 1, Math.round(med(ns.length ? ns : [0]) * 0.3));
  return { slope, cx: W / 2 / z, staves: cl.filter(c => c.list.length >= need).map(c => {
    // eigene Schräge je Notenzeile (Fotos sind oft gewölbt)
    const L = c.list, n = L.length, mx = L.reduce((a, s) => a + s.x, 0) / n, my = L.reduce((a, s) => a + s.rt, 0) / n;
    let sxx = 0, sxy = 0; L.forEach(s => { sxx += (s.x - mx) ** 2; sxy += (s.x - mx) * (s.rt - my); });
    const m = sxx > 0 && n >= 3 ? sxy / sxx : slope, h = med(L.map(s => s.rb - s.rt));
    const t = my + m * (W / 2 - mx);
    return { t: t / z, b: (t + h) / z, sp: h / 4 / z, m, n };
  }) };
}
function fiveLines(ys, z) {
  const out = []; let i = 0;
  while (i < ys.length) {
    let f = null;
    for (let j = i + 1; j < Math.min(ys.length, i + 4) && !f; j++) {
      const s = ys[j] - ys[i]; if (s < 2.5 * z || s > 10 * z) continue;
      const pts = [ys[i]]; let ok = true;
      for (let k = 1; k < 5; k++) { const t = ys[i] + k * s, c = ys.find(y => Math.abs(y - t) <= Math.max(2, s * 0.22)); if (c == null) { ok = false; break; } pts.push(c); }
      if (ok) f = { t: pts[0], b: pts[4], sp: (pts[4] - pts[0]) / 4 };
    }
    if (f) { out.push(f); while (i < ys.length && ys[i] <= f.b + 2) i++; } else i++;
  }
  return out;
}

async function fromPdf(mupdf, bytes, opt = {}) {
  const doc = mupdf.Document.openDocument(bytes, 'application/pdf'), N = Math.min(doc.countPages(), opt.maxPages || 40);
  const pages = [], hinweise = [];
  let anyText = false;
  for (let pi = 0; pi < N; pi++) {
    if (opt.onProgress) opt.onProgress(pi, N);
    await new Promise(r => setTimeout(r, 0));
    const page = doc.loadPage(pi), bd = page.getBounds(), pw = bd[2] - bd[0], ph = bd[3] - bd[1];
    const lines = pageLines(page); if (lines.some(l => LETTER.test(l.text))) anyText = true;
    const z = Math.min(4, 2800 / Math.max(pw, ph));
    // Farbbild: hellster Farbkanal je Punkt – so verschwinden Textmarker und Farbstifte, schwarze Linien bleiben
    const pix = page.toPixmap(mupdf.Matrix.scale(z, z), mupdf.ColorSpace.DeviceRGB, false);
    const W = pix.getWidth(), H = pix.getHeight(), rgb = pix.getPixels(), nc = rgb.length / (W * H) | 0, gray = new Uint8Array(W * H);
    for (let i = 0, j = 0; i < W * H; i++, j += nc) { const r = rgb[j], g = rgb[j + 1], b = rgb[j + 2]; gray[i] = r > g ? (r > b ? r : b) : (g > b ? g : b); }
    const st = findStaves(gray, W, H, z);
    if (pix.destroy) pix.destroy();
    pages.push({ lines, pw, ph, cx: st.cx, staves: st.staves });
  }
  if (!anyText) throw new Error('In dieser PDF ist kein Text zu finden – sie ist nur ein Bild. Tipp: Die Noten mit dem iPhone scannen (Dateien-App → „Dokumente scannen“) oder als MusicXML exportieren. Den Text kannst du auch abtippen oder einfügen.');

  const yAt = (pg, s, k, x) => s[k] + s.m * (x - pg.cx);
  // Beschriftungen links vor den Notenzeilen: Stimmnamen
  pages.forEach(pg => {
    pg.staves.forEach(s => { s.label = null; });
    pg.lines.forEach(l => {
      const txt = l.text.replace(/[:.]$/, '').trim();
      if (l.x0 > pg.pw * 0.24 || txt.length > 22) return;
      const isV = VOICE_LABEL.test(txt), isP = PIANO_LABEL.test(txt); if (!isV && !isP) return;
      const s = pg.staves.find(s => { const t = yAt(pg, s, 't', l.x1), b = yAt(pg, s, 'b', l.x1); return l.ym > t - s.sp * 1.6 && l.ym < b + s.sp * 1.6; });
      if (s && !s.label) s.label = { name: txt, piano: isP };
      else if (isP) { // Klavier-Beschriftung steht oft zwischen den beiden Klavier-Zeilen
        const i = pg.staves.findIndex(s => yAt(pg, s, 'b', l.x1) < l.ym && pg.staves[pg.staves.indexOf(s) + 1] && yAt(pg, pg.staves[pg.staves.indexOf(s) + 1], 't', l.x1) > l.ym);
        if (i >= 0 && !pg.staves[i].label) { pg.staves[i].label = { name: txt, piano: true }; if (pg.staves[i + 1] && !pg.staves[i + 1].label) pg.staves[i + 1].label = { name: txt, piano: true, second: true }; }
      }
    });
    // Klavier hat zwei Zeilen
    pg.staves.forEach((s, i) => { if (s.label && s.label.piano && !s.label.second && pg.staves[i + 1] && !pg.staves[i + 1].label) pg.staves[i + 1].label = { name: s.label.name, piano: true, second: true }; });
  });
  // Systemgröße K: aus der ersten Seite mit mehreren Stimmnamen
  let K = 0, names = [];
  for (const pg of pages) {
    const idx = pg.staves.map((s, i) => s.label ? i : -1).filter(i => i >= 0);
    if (idx.length >= 2 || (idx.length === 1 && pg.staves.length > 1 && !pg.staves[idx[0]].label.piano)) {
      const a = idx[0]; let b = idx[idx.length - 1];
      // nur das erste System: bis zum ersten wiederholten Namen
      // abgekürzte Namen im nächsten System („S.“ statt „Sopran“) zählen als Wiederholung
      const keyOf = l => l.name.toLowerCase().replace(/[^a-zäöü0-9]/g, '') + (l.second ? '#2' : '');
      const same = (x, y) => { const [p1, n1] = x.split('#'), [p2, n2] = y.split('#'); return n1 === n2 && p1 && p2 && (p1.startsWith(p2) || p2.startsWith(p1)); };
      const seen = []; for (const i of idx) { const k = keyOf(pg.staves[i].label); if (seen.some(x => same(x, k))) { b = idx[idx.indexOf(i) - 1]; break; } seen.push(k); }
      K = b - a + 1; names = pg.staves.slice(a, b + 1).map(s => s.label ? (s.label.piano ? null : s.label.name) : '?');
      pg.firstSys = a; break;
    }
  }
  if (!K) hinweise.push('Die Stimmnamen (z. B. Sopran, Alt) wurden nicht gefunden. Bitte prüfe, welche Zeilen zu welcher Stimme gehören.');
  // Systeme bilden. Passt die Zahl der Notenzeilen nicht (Zeile nicht erkannt oder Fehlerkennung),
  // wird nach dem Abstandsmuster eines sauberen Systems zugeordnet.
  let unsure = 0, offs = null;
  if (K) for (const pg of pages) { const S = pg.staves.slice(pg.firstSys || 0); if (S.length >= K && S.length % K === 0) { offs = S.slice(0, K).map(s => (s.t - S[0].t) / S[0].sp); break; } }
  pages.forEach(pg => {
    const S = pg.staves.slice(pg.firstSys || 0);
    if (!K) { S.forEach((s, i) => { s.sys = i; s.vi = 0; }); return; }
    if (S.length % K === 0 || !offs) {
      if (S.length % K) unsure++;
      S.forEach((s, i) => { s.sys = Math.floor(i / K); s.vi = i % K; }); return;
    }
    unsure++;
    let i = 0, sys = 0;
    while (i < S.length) {
      const base = S[i]; let best = null;
      for (let k0 = 0; k0 < K; k0++) {
        const org = base.t - offs[k0] * base.sp, used = new Map(); let err = 0, j = i;
        for (; j < S.length; j++) {
          const rel = (S[j].t - org) / base.sp; if (rel > offs[K - 1] + 6) break;
          let k = 0; offs.forEach((o, q) => { if (Math.abs(rel - o) < Math.abs(rel - offs[k])) k = q; });
          const e = Math.abs(rel - offs[k]); if (e > 3) { err += 2; continue; }
          if (!used.has(k) || S[used.get(k)].n < S[j].n) used.set(k, j); err += e;
        }
        const cost = err + 2.5 * (K - used.size) + 4 * k0;
        if (!best || cost < best.cost) best = { cost, used, end: j };
      }
      for (let j = i; j < best.end; j++) S[j].sys = -1;
      best.used.forEach((j, k) => { S[j].sys = sys; S[j].vi = k; });
      sys++; i = Math.max(best.end, i + 1);
    }
  });
  if (unsure) hinweise.push(`Auf ${unsure === 1 ? 'einer Seite' : unsure + ' Seiten'} passten die Notenzeilen nicht ganz zusammen. Bitte dort die Zuordnung der Stimmen prüfen.`);

  // Titel: groß, mittig, oben auf Seite 1
  let titel = '';
  { const pg = pages[0], top = pg.staves.length ? yAt(pg, pg.staves[0], 't', pg.pw / 2) : pg.ph * 0.25;
    const cand = pg.lines.filter(l => l.ym < top && LETTER.test(l.text) && Math.abs((l.x0 + l.x1) / 2 - pg.pw / 2) < pg.pw * 0.18 && !/\d/.test(l.text) && !/stimme/i.test(l.text) && l.text.length > 3)
      .sort((a, b) => b.h - a.h);
    if (cand[0]) titel = cand[0].text.replace(/\s+/g, ' ').trim(); }

  // Textzeilen einordnen
  const events = []; // {pi, sys, vi, row, x, text} und Abschnitte {pi, sys, x, abschnitt}
  pages.forEach((pg, pi) => {
    const staves = pg.staves.filter(s => s.sys >= 0);
    if (!staves.length) return;
    const firstTop = x => yAt(pg, staves[0], 't', x);
    pg.lines.forEach(l => {
      const txt = l.text.replace(/\s+/g, ' ').trim(), xm = (l.x0 + l.x1) / 2;
      if (!LETTER.test(txt)) return;
      if (SECTION_RE.test(txt)) {
        const s = staves.find(s => yAt(pg, s, 't', xm) > l.ym - s.sp);
        if (s) events.push({ pi, sys: s.sys, x: l.x0, abschnitt: SECTION_NAME(txt) });
        return;
      }
      if (l.ym < firstTop(xm) - 2) return; // über der ersten Notenzeile: Titel, Tempo, Anweisungen
      // Notenzeile darüber finden
      let best = null;
      for (const s of staves) { const b = yAt(pg, s, 'b', xm), t = yAt(pg, s, 't', xm); if (l.ym > t - s.sp * 0.5 && l.ym < b + s.sp * 0.5) { best = null; break; } if (b < l.ym && (!best || b > best.bb)) best = { s, bb: b }; }
      if (!best || l.ym - best.bb > best.s.sp * 14) return;
      const s = best.s, nxt = staves[staves.indexOf(s) + 1];
      if (nxt && l.ym > yAt(pg, nxt, 't', xm)) return;
      if (K && names[s.vi] === null) return; // Klavier
      // Wörter filtern: Anweisungen, Akkorde, Ziffern, Schnipsel
      const words = l.words.filter((w, wi, all) => {
        const nb = [all[wi - 1], all[wi + 1]].some(n => n && /^[-–]|[-–]$/.test(n.t)) || /^[-–]|[-–]$/.test(w.t);
        const t = w.t.replace(/^[\[(„"]+|[\])"“”?!.,:;]+$/g, '');
        if (!LETTER.test(t)) return /^[-–—_]+$/.test(t);
        if (/^(\p{L})\1$/u.test(t) || (!nb && /^[b-df-hj-np-z]$/i.test(t))) return false;      // „gg“, „ff“, einzelne Buchstaben (Akkorde, Fingersatz)
        if (t.length <= 5 && /\p{Ll}\p{Lu}/u.test(t)) return false;                    // „cgJ“, „mFyp“: Lesefehler
        if (/^\p{Lu}{2,3}$/u.test(t) && !/^(UH|OH|AH|JA|NO)$/.test(t)) return false;
        if (CHORD_RE.test(t) && t.length <= 6 && !/^[aA]$/.test(t)) return false;
        if (/^\d/.test(t) && !/^\d+\.?$/.test(t)) return false;
        return true;
      });
      if (!words.length) return;
      const alpha = words.map(w => w.t.toLowerCase().replace(/[^\p{L}.]/gu, '')).filter(Boolean);
      if (!alpha.length || alpha.every(a => INSTR.has(a) || INSTR.has(a.replace(/\.$/, '')))) return;
      if (alpha.join('').replace(/\./g, '').length < 2) return;
      // Abschnittsname vorne in der Zeile („Refrain Som-mer …“)
      events.push({ pi, sys: s.sys, vi: K ? s.vi : 0, y: l.ym - best.bb, x: words[0].x0, words: words.map(w => ({ t: w.t, x: w.x0 })) });
    });
  });
  // Zeilen unter derselben Notenzeile: in Reihen (Strophe 1/2 untereinander) sortieren
  const key = e => e.pi * 1e4 + e.sys;
  const voices = new Map();
  events.filter(e => e.words).forEach(e => { const k = e.vi; if (!voices.has(k)) voices.set(k, []); voices.get(k).push(e); });
  const secs = events.filter(e => e.abschnitt).sort((a, b) => key(a) - key(b) || a.x - b.x);
  const stimmen = [];
  [...voices.keys()].sort((a, b) => a - b).forEach(vi => {
    const ev = voices.get(vi);
    // pro System: Reihen nach Höhe gruppieren
    const bySys = new Map(); ev.forEach(e => { const k = key(e); if (!bySys.has(k)) bySys.set(k, []); bySys.get(k).push(e); });
    const parts = []; let secIdx = 0, curSec = null;
    const sysKeys = [...bySys.keys()].sort((a, b) => a - b);
    sysKeys.forEach(k => {
      const list = bySys.get(k).sort((a, b) => a.y - b.y), rows = [];
      list.forEach(e => { const r = rows.find(r => Math.abs(r.y - e.y) < 6); if (r) r.words.push(...e.words); else rows.push({ y: e.y, words: e.words.slice() }); });
      // Abschnittsname am Anfang des Systems gilt für das ganze System
      const minX = Math.min(...list.map(e => e.x));
      const sysSecs = secs.filter(s => key(s) === k).map(s => s.x < minX + 40 ? Object.assign({}, s, { x: -1e9 }) : s);
      while (secIdx < secs.length && key(secs[secIdx]) < k) { curSec = secs[secIdx].abschnitt; secIdx++; }
      const startSec = curSec;
      rows.forEach((r, ri) => {
        r.words.sort((a, b) => a.x - b.x);
        let sec = startSec, si = 0, buf = [];
        const flush = (neu) => { if (buf.length) parts.push({ abschnitt: sec, text: buf.join(' '), neu }); buf = []; };
        let neu = false;
        r.words.forEach(w => {
          while (si < sysSecs.length && sysSecs[si].x <= w.x + 12) { flush(neu); sec = sysSecs[si].abschnitt; neu = true; si++; }
          buf.push(w.t);
        });
        flush(neu);
        if (ri === rows.length - 1) { while (si < sysSecs.length) { sec = sysSecs[si].abschnitt; si++; } }
      });
      sysSecs.forEach(s => { curSec = s.abschnitt; });
      secIdx = secs.findIndex(s => key(s) > k); if (secIdx < 0) secIdx = secs.length;
    });
    const text = toVoiceText(parts.map((p, i) => ({ abschnitt: p.abschnitt, text: p.text, neu: p.neu && (i === 0 || parts[i - 1].abschnitt !== p.abschnitt) })));
    if (!text) return;
    const nm = K ? (names[vi] && names[vi] !== '?' ? names[vi] : 'Stimme ' + (vi + 1)) : 'Alle Stimmen';
    stimmen.push({ name: nm.charAt(0).toUpperCase() + nm.slice(1), text });
  });
  if (!stimmen.length) throw new Error('In dieser PDF wurde kein Liedtext unter den Noten gefunden. Du kannst den Text abtippen oder einfügen.');
  return { titel, stimmen, hinweise };
}

/* ---------- MusicXML ---------- */
function fromMusicXML(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('Diese MusicXML-Datei lässt sich nicht lesen.');
  const q = (el, s) => el.querySelector(s), txt = (el, s) => ((q(el, s) || {}).textContent || '').trim();
  const titel = txt(doc, 'work work-title') || txt(doc, 'movement-title') || '';
  const names = {}; doc.querySelectorAll('part-list score-part').forEach(sp => { names[sp.getAttribute('id')] = txt(sp, 'part-name') || txt(sp, 'part-abbreviation'); });
  const stimmen = [];
  doc.querySelectorAll('part').forEach((part, pi) => {
    const pname = names[part.getAttribute('id')] || 'Stimme ' + (pi + 1);
    if (PIANO_LABEL.test(pname.trim())) return;
    // je Strophe (lyric number) und Notensystem-Stimme (voice) ein Strom
    const streams = new Map(); let sec = null; const order = [];
    const get = k => { if (!streams.has(k)) { streams.set(k, []); order.push(k); } return streams.get(k); };
    part.querySelectorAll('measure').forEach(meas => {
      [...meas.children].forEach(el => {
        if (el.nodeName === 'direction') {
          const w = [...el.querySelectorAll('words, rehearsal')].map(x => x.textContent.trim()).join(' ');
          if (SECTION_RE.test(w)) { sec = SECTION_NAME(w); streams.forEach(s => s.push({ sec })); }
        }
        if (el.nodeName !== 'note') return;
        el.querySelectorAll('lyric').forEach(ly => {
          const n = ly.getAttribute('number') || '1', t = [...ly.querySelectorAll('text')].map(x => x.textContent).join(''), syl = txt(ly, 'syllabic') || 'single';
          if (!t.trim()) return;
          const s = get(n); if (!s.length && sec) s.push({ sec });
          s.push({ t: t.trim(), join: syl === 'begin' || syl === 'middle' });
        });
      });
    });
    if (!order.length) return;
    const multi = order.length > 1;
    const blocks = order.map((n, vi) => {
      const items = streams.get(n), parts = []; let cur = multi ? 'Strophe ' + (vi + 1) : null, buf = '';
      items.forEach(it => {
        if (it.sec) { if (buf) parts.push({ abschnitt: cur, text: buf }); buf = ''; cur = multi ? it.sec + ' (' + (vi + 1) + ')' : it.sec; return; }
        buf += it.t + (it.join ? '' : ' ');
      });
      if (buf) parts.push({ abschnitt: cur, text: buf });
      return toVoiceText(parts);
    }).filter(Boolean);
    if (blocks.length) stimmen.push({ name: pname, text: blocks.join('\n\n') });
  });
  if (!stimmen.length) throw new Error('In dieser MusicXML-Datei ist kein Liedtext.');
  return { titel, stimmen, hinweise: [] };
}

root.Textauszug = { fromPdf, fromMusicXML, parseText, cleanText, splitLines };
})(typeof window !== 'undefined' ? window : globalThis);
