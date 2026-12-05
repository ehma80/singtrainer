/* Liedtext aus gescannten Noten (läuft komplett im Browser):
   lib/omr (homr) liefert je Notenzeile einen bereinigten Bildstreifen mit dem Liedtext,
   Tesseract (../lib/ocr) liest ihn, danach kommt jede Silbe unter die passende Note.
   Dazu: Titel (über den Noten) und weitere Strophen (unter den Noten). Fehler hier halten die Noten nie auf. */
(function () {
  'use strict';
  const LET = /[A-Za-zÄÖÜäöüßéèàâ]/g;
  const DYN = /^(p{1,3}|mp|mf|f{1,3}|sfz?|fz|cresc\.?|decresc\.?|dim\.?|rit\.?|ritard\.?|rall\.?|a tempo|fine|coda|D\.?C\.?|D\.?S\.?)$/i;
  let worker = null, abort = null;

  function loadScript(src) {
    return new Promise((ok, no) => {
      if (window.Tesseract) return ok();
      const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Texterkennung nicht geladen')); document.head.appendChild(s);
    });
  }
  async function getWorker(onProg) {
    if (worker) return worker;
    await loadScript('../lib/ocr/tesseract.min.js');
    const base = new URL('../lib/ocr/', location.href).href;
    worker = await window.Tesseract.createWorker('deu', 1, {
      workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: true, cacheMethod: 'none', workerBlobURL: false,
      logger: m => { if (onProg && m && /loading/.test(m.status || '') && m.progress != null) onProg(Math.round(m.progress * 100)); }
    });
    await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
    return worker;
  }
  function stop() { if (abort) abort(new Error('stop')); abort = null; if (worker) { try { worker.terminate(); } catch (e) {} worker = null; } }

  async function lines(png) {
    const w = await getWorker();
    const r = await Promise.race([w.recognize('data:image/png;base64,' + png, {}, { blocks: true }), new Promise((_, no) => { abort = no; })]);
    const out = [];
    (r.data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => out.push(l))));
    return out;
  }
  const letters = s => (s.match(LET) || []).length;
  // Wirkt die Zeile wie Text (nicht wie Notenreste)?
  function goodLine(l, minLetters) {
    const ws = (l.words || []).filter(w => w.text.trim());
    if (!ws.length) return false;
    const good = ws.filter(w => w.confidence >= 55 && letters(w.text) >= 2 && letters(w.text) >= w.text.replace(/[\s.,;:!?'’"„“«»()\-–]/g, '').length * 0.7 && !DYN.test(w.text.trim()));
    const gl = good.reduce((a, w) => a + letters(w.text), 0);
    return good.length >= 2 && gl >= (minLetters || 6) && good.length >= ws.length * 0.45;
  }

  /* ---------- Silben einer Textzeile mit Lage auf der Seite ---------- */
  function syllables(line, band) {
    const out = []; let joinNext = false;
    const sx = x => band.x0 + x / band.scale;
    (line.words || []).forEach((w, wi) => {
      let t = w.text.trim();
      if (!out.length) t = t.replace(/^\d+\s*[.,:]\s*/, '');   // Strophennummer „1.“
      if (!t) return;
      if (/^[-–—_]+$/.test(t)) { if (out.length) out[out.length - 1].cont = true; joinNext = true; return; }
      if (DYN.test(t) || !letters(t) || w.confidence < 30) return;
      const lead = /^[-–]/.test(t); if (lead && out.length) out[out.length - 1].cont = true;
      t = t.replace(/^[-–]+/, '');
      const trail = /[-–]$/.test(t); t = t.replace(/[-–]+$/, '');
      const parts = t.split(/[-–]+/).filter(Boolean); if (!parts.length) return;
      const x0 = w.bbox.x0, x1 = w.bbox.x1, tot = parts.reduce((a, p) => a + p.length, 0) || 1;
      let acc = 0;
      parts.forEach((p, i) => {
        const a = x0 + (x1 - x0) * acc / tot; acc += p.length; const b = x0 + (x1 - x0) * acc / tot;
        // Satzzeichen zählen für die Mitte nicht
        const core = p.replace(/[.,;:!?'’"„“«»()]+$/, ''), shift = (b - a) * (p.length - core.length) / p.length / 2;
        out.push({ text: p, x: sx((a + b) / 2 - shift), cont: i < parts.length - 1 || trail, prevCont: (i > 0) || lead || joinNext });
        joinNext = false;
      });
    });
    out.forEach((s, i) => { if (i > 0 && out[i - 1].cont) s.prevCont = true; });
    out.forEach(s => { s.syl = s.prevCont ? (s.cont ? 'middle' : 'end') : (s.cont ? 'begin' : 'single'); });
    return out;
  }

  /* ---------- Silben den Noten zuordnen (Reihenfolge bleibt, Abstand möglichst klein) ---------- */
  function align(syls, notes, unit) {
    const n = syls.length, m = notes.length, SKIP = 3.5 * unit, MAXD = 4 * unit;
    const C = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity)), B = Array.from({ length: n + 1 }, () => new Int8Array(m + 1));
    C[0][0] = 0;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const c = C[i][j]; if (c === Infinity) continue;
      if (j < m && c < C[i][j + 1]) { C[i][j + 1] = c; B[i][j + 1] = 1; }            // Note ohne Silbe (Melisma, Bindung)
      if (i < n && c + SKIP < C[i + 1][j]) { C[i + 1][j] = c + SKIP; B[i + 1][j] = 2; } // Silbe ohne Note (Lesefehler)
      if (i < n && j < m) { const d = Math.abs(syls[i].x - notes[j].x); if (d <= MAXD && c + d < C[i + 1][j + 1]) { C[i + 1][j + 1] = c + d; B[i + 1][j + 1] = 3; } }
    }
    const pairs = []; let i = n, j = m;
    while (i > 0 || j > 0) { const b = B[i][j]; if (b === 3) { pairs.push([i - 1, j - 1]); i--; j--; } else if (b === 2) i--; else j--; }
    return pairs.reverse();
  }

  // Melodienoten (obere Zeile, Stimme 1) je Notensystem mit x-Lage aus homr
  function melodyNotes(doc) {
    const sys = []; let s = -1;
    [...doc.getElementsByTagName('measure')].forEach((me, k) => {
      if (k === 0 || me.querySelector('print[new-system="yes"]')) s++;
      [...me.children].forEach(no => {
        if (no.localName !== 'note' || no.querySelector('rest, chord, grace')) return;
        const st = no.querySelector('staff'), vo = no.querySelector('voice');
        if (st && st.textContent.trim() !== '1') return;
        if (vo && !['1', ''].includes(vo.textContent.trim())) return;
        const tie = [...no.querySelectorAll('tie')].map(t => t.getAttribute('type'));
        if (tie.includes('stop') && !tie.includes('start')) return;
        let x = null;
        no.childNodes.forEach(c => { if (c.nodeType === 8) { const mm = c.data.match(/imgpos:\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)/); if (mm) x = +mm[1]; } });
        if (x == null) return;
        (sys[s] || (sys[s] = [])).push({ el: no, x });
      });
    });
    return sys;
  }

  function addLyric(doc, el, verse, s) {
    const ly = doc.createElement('lyric'); ly.setAttribute('number', String(verse));
    const sy = doc.createElement('syllabic'); sy.textContent = s.syl;
    const tx = doc.createElement('text'); tx.textContent = s.text;
    ly.appendChild(sy); ly.appendChild(tx);
    const play = el.querySelector('play'); el.insertBefore(ly, play || null);
  }

  function titleCase(t) {
    if (t !== t.toUpperCase()) return t;
    return t.toLowerCase().replace(/(^|[\s,„"(-])([a-zäöü])/g, (a, b, c) => b + c.toUpperCase());
  }
  const META = /©|copyright|melodie|musik|text|worte|weise|satz|arr\.|bearb|volksl|traditional|verlag|seite/i;

  async function pageLyrics(res, onStep) {
    const ocr = res.ocr || {}, out = { xml: res.xml, title: '', verses: [], found: 0 };
    const doc = new DOMParser().parseFromString(res.xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) return out;
    const mel = melodyNotes(doc);
    for (const band of (ocr.bands || [])) {
      if (band.ink != null && band.ink < 0.02) continue;
      onStep && onStep();
      const ls = (await lines(band.png)).filter(l => goodLine(l)).sort((a, b) => a.bbox.y0 - b.bbox.y0);
      const notes = mel[band.sys] || [];
      ls.slice(0, 6).forEach((l, vi) => {
        const syls = syllables(l, band); if (!syls.length || !notes.length) return;
        align(syls, notes, band.unit).forEach(([si, ni]) => { addLyric(doc, notes[ni].el, vi + 1, syls[si]); out.found++; });
      });
    }
    if (out.found) out.xml = new XMLSerializer().serializeToString(doc);
    if (ocr.top && !(ocr.top.ink < 0.003)) {
      onStep && onStep();
      const ls = (await lines(ocr.top.png)).filter(l => goodLine(l, 4) && !META.test(l.text));
      ls.sort((a, b) => (b.bbox.y1 - b.bbox.y0) - (a.bbox.y1 - a.bbox.y0));
      if (ls[0]) out.title = titleCase(ls[0].words.filter(w => w.confidence >= 60).map(w => w.text).join(' ').replace(/\s+/g, ' ').replace(/^[^A-Za-zÄÖÜäöü„"]+|[^A-Za-zÄÖÜäöüß!?.)"“]+$/g, '').trim());
    }
    for (const c of (ocr.bottom || [])) {
      if (c.ink != null && c.ink < 0.01) continue;
      onStep && onStep();
      const ls = (await lines(c.png)).filter(l => goodLine(l, 5) && !META.test(l.text)).sort((a, b) => a.bbox.y0 - b.bbox.y0);
      let cur = null;
      ls.forEach(l => {
        const t = l.text.replace(/\s+/g, ' ').trim(); if (!t) return;
        const num = t.match(/^(\d+)\s*[.,:]\s*(.*)$/);
        if (num || !cur) { cur = { n: num ? +num[1] : 0, lines: [] }; out.verses.push(cur); }
        cur.lines.push(num ? num[2] : t);
      });
    }
    out.verses = out.verses.filter(v => v.lines.join(' ').replace(/[^A-Za-zÄÖÜäöüß]/g, '').length >= 12);
    return out;
  }

  // results: [{xml, ocr}] je Seite → {xmls, title, verses, found}
  async function read(results, onProg) {
    const total = results.reduce((a, r) => a + ((r.ocr && r.ocr.bands) || []).length + ((r.ocr && r.ocr.top) ? 1 : 0) + ((r.ocr && r.ocr.bottom) || []).length, 0);
    const res = { xmls: results.map(r => r.xml), title: '', verses: [], found: 0 };
    if (!total) return res;
    let done = 0;
    await Promise.race([getWorker(p => onProg && onProg({ load: p })), new Promise((_, no) => { abort = no; })]);
    for (let i = 0; i < results.length; i++) {
      try {
        const p = await pageLyrics(results[i], () => { onProg && onProg({ pct: Math.round(100 * done++ / total) }); });
        res.xmls[i] = p.xml; res.found += p.found;
        if (!res.title && p.title) res.title = p.title;
        // Strophen der letzten Seite gelten (bei mehreren Seiten stehen sie meist am Schluss)
        if (p.verses.length) res.verses = p.verses;
      } catch (e) { if (e.message === 'stop') throw e; console.warn('Liedtext', e); }
    }
    stop();   // Speicher freigeben (wichtig auf iPads)
    return res;
  }

  window.Liedtext = { read, stop, _syllables: syllables, _align: align };
})();
