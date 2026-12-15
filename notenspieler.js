/* Musiktrainer: Notenspieler – Noten öffnen (PDF aus Sibelius/Finale, MusicXML oder eigene Melodien), ansehen und abspielen.
   Takt antippen = ab dort spielen, die klingenden Noten werden hervorgehoben. Stimmen laut/leise/aus, Tempo, Klang,
   Einzähler, Export als MIDI und MusicXML. Notensatz mit Verovio (WebAssembly, lib/verovio/, LGPL-3.0), alles auf dem Gerät. */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), esc = MT.esc;
const STEP_PC = [0, 2, 4, 5, 7, 9, 11], EPS = 1e-6;
const INST = [['klavier', 'Klavier', 0], ['orgel', 'Orgel', 19], ['floete', 'Flöte', 73], ['klarinette', 'Klarinette', 71], ['trompete', 'Trompete', 56], ['streicher', 'Streicher', 48]];
const VOL = { laut: 1, leise: 0.35, aus: 0 }, NEXTV = { laut: 'leise', leise: 'aus', aus: 'laut' }, VOLN = { laut: '🔊', leise: '🔉', aus: '🔇' };

/* ---------- Beispielstück: Bruder Jakob als Kanon (überliefert, gemeinfrei) ---------- */
const JAKOB = "f'4 g' a' f' | f' g' a' f' | a' b' c''2 | a'4 b' c''2 | c''8 d'' c'' b' a'4 f' | c''8 d'' c'' b' a'4 f' | f' c' f'2 | f'4 c' f'2";

/* ---------- Skripte laden ---------- */
function loadScript(src) { return new Promise((ok, no) => { const had = document.querySelector(`script[src="${src}"]`); if (had && had.dataset.ok) return ok(); const s = had || document.createElement('script'); s.addEventListener('load', () => { s.dataset.ok = 1; ok(); }); s.addEventListener('error', () => no(new Error('Konnte ' + src + ' nicht laden. Bitte Internet prüfen.'))); if (!had) { s.src = src; document.head.appendChild(s); } }); }
let vrvWait = null;
function verovio() {
  if (vrvWait) return vrvWait;
  vrvWait = loadScript('lib/verovio/verovio-toolkit-wasm.js').then(() => new Promise((ok, no) => {
    const v = window.verovio; if (!v) return no(new Error('Notensatz konnte nicht starten.'));
    const done = () => { try { ok(new v.toolkit()); } catch (e) { no(e); } };
    if (v.module.calledRun) done(); else v.module.onRuntimeInitialized = done;
  }));
  vrvWait.catch(() => { vrvWait = null; });
  return vrvWait;
}

/* ---------- Töne → MusicXML (für PDF-Erkennung und eigene Melodien) ---------- */
const DIV = 12;   // Teile pro Viertel (12 erlaubt Triolen)
const TYPES = [[48, 'whole', 0], [36, 'half', 1], [24, 'half', 0], [18, 'quarter', 1], [12, 'quarter', 0], [9, 'eighth', 1], [6, 'eighth', 0], [3, '16th', 0],
  [16, 'half', 0, 1], [8, 'quarter', 0, 1], [4, 'eighth', 0, 1], [2, '16th', 0, 1], [1, '32nd', 0, 1]];
function splitTicks(n) {
  const out = [];
  if (n % 3) { const t = TYPES.find(x => x[3] && x[0] <= n && (n - x[0]) % 3 === 0) || TYPES[TYPES.length - 1]; out.push(t); n -= t[0]; }
  let g = 0; while (n > 0 && g++ < 64) { const f = TYPES.find(x => !x[3] && x[0] <= n) || TYPES[TYPES.length - 1]; out.push(f); n -= f[0]; }
  return out;
}
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6], FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];
const keyAlt = (k, s) => k > 0 && SHARP_ORDER.slice(0, k).includes(s) ? 1 : k < 0 && FLAT_ORDER.slice(0, -k).includes(s) ? -1 : 0;
function spell(midi, fifths) {
  const pc = ((midi % 12) + 12) % 12;
  // Stammton passend zur Tonart wählen: erst ohne Vorzeichen bzw. mit Tonart-Vorzeichen, dann ♯ oder ♭ je nach Tonart
  for (let s = 0; s < 7; s++) { const a = keyAlt(fifths, s); if ((STEP_PC[s] + a + 12) % 12 === pc) return { s, alt: a, oct: Math.floor((midi - a) / 12) - 1 }; }
  for (let s = 0; s < 7; s++) if (STEP_PC[s] === pc) return { s, alt: 0, oct: Math.floor(midi / 12) - 1 };
  const flat = fifths < 0;
  for (let s = 0; s < 7; s++) if ((STEP_PC[s] + (flat ? -1 : 1) + 12) % 12 === pc) return { s, alt: flat ? -1 : 1, oct: Math.floor((midi - (flat ? -1 : 1)) / 12) - 1 };
  return { s: 0, alt: 0, oct: 4 };
}
function guessFifths(ms) { let best = 0, bs = 1e9; for (let k = -5; k <= 5; k++) { let c = 0; ms.forEach(m => { const sp = spell(m, k); if (sp.alt !== keyAlt(k, sp.s)) c++; }); c += Math.abs(k) * 0.01; if (c < bs) { bs = c; best = k; } } return best; }
// Raster: Sechzehntel (3 Teile), Triolen-Achtel (4 Teile) nur wenn eindeutig näher
const qt = x => { const t = x * DIV, a = Math.round(t / 3) * 3, b = Math.round(t / 4) * 4; return Math.abs(t - b) < Math.abs(t - a) - 0.3 ? b : a; };
const xe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* score: {title, beats, ts?, pickup?, tempo, voices:[{name, fifths, notes:[{t,d,midi,tie}]}]} – t/d in Vierteln */
function toMusicXML(score) {
  const beats = score.beats || 4, barT = Math.round(beats * DIV), pick = Math.round((score.pickup || 0) * DIV);
  const ts = score.ts || ({ 4: '4/4', 3: '3/4', 2: '2/4', 1.5: '3/8', 5: '5/4', 6: '6/4', 2.5: '5/8', 4.5: '9/8', 1: '1/4' }[beats] || (beats * 4 + '/16'));
  const [tsN, tsD] = ts.split('/');
  const fifths = score.voices[0] ? (score.voices[0].fifths || 0) : 0;
  let end = 0; score.voices.forEach(v => v.notes.forEach(n => { end = Math.max(end, Math.round((n.t + n.d) * DIV)); }));
  const nBars = pick ? 1 + Math.ceil(Math.max(0, end - pick) / barT) : Math.max(1, Math.ceil(end / barT));
  const barStart = i => pick ? (i === 0 ? 0 : pick + (i - 1) * barT) : i * barT, barLen = i => pick && i === 0 ? pick : barT;
  let parts = '', list = '';
  score.voices.forEach((v, vi) => {
    const id = 'P' + (vi + 1), ms = v.notes.map(n => n.midi), med = ms.slice().sort((a, b) => a - b)[ms.length >> 1] || 60;
    const nm = v.name || '', low = /bass|bariton|baryton|posaune|tuba|fagott|cello/i.test(nm) && !/tenorhorn|bariton.?sax/i.test(nm);
    const clef = low || med <= 56 ? '<sign>F</sign><line>4</line>' : /tenor/i.test(nm) && !/horn|sax/i.test(nm) && med < 64 ? '<sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change>' : '<sign>G</sign><line>2</line>';
    list += `<score-part id="${id}"><part-name>${xe(v.name || 'Stimme ' + (vi + 1))}</part-name></score-part>`;
    // Töne vorbereiten: quantisieren, Überlappungen kürzen, Haltebögen verbinden
    const ev = [];
    v.notes.slice().sort((a, b) => a.t - b.t).forEach(n => {
      let s = qt(n.t), e = qt(n.t + n.d); if (e <= s) e = s + 3;
      const l = ev[ev.length - 1];
      if (l && s < l.e) { if (s === l.s) { if (n.midi > l.m) l.m = n.midi; return; } l.e = s; }
      if (l && l.tie && l.m === n.midi && l.e === s) { l.e = e; l.tie = !!n.tie; return; }
      ev.push({ s, e, m: n.midi, tie: !!n.tie });
    });
    let xml = '', ei = 0;
    for (let b = 0; b < nBars; b++) {
      const b0 = barStart(b), b1 = b0 + barLen(b), alts = {};
      xml += `<measure number="${pick ? b : b + 1}"${pick && b === 0 ? ' implicit="yes"' : ''}>`;
      if (b === 0) xml += `<attributes><divisions>${DIV}</divisions><key><fifths>${fifths}</fifths></key><time><beats>${tsN}</beats><beat-type>${tsD}</beat-type></time><clef>${clef}</clef></attributes>`
        + (vi === 0 && score.tempo ? `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${Math.round(score.tempo)}</per-minute></metronome></direction-type><sound tempo="${Math.round(score.tempo)}"/></direction>` : '');
      let pos = b0; const items = [];
      const put = (len, m, tStart, tStop) => {
        let at = pos;
        splitTicks(len).forEach((ty, i, arr) => {
          const [d, type, dot, trip] = ty;
          let p = '', acc = '';
          if (m == null) p = '<rest/>';
          else {
            const sp = spell(m, fifths), key = sp.s + '_' + sp.oct, want = sp.alt, have = alts[key] != null ? alts[key] : keyAlt(fifths, sp.s);
            if (want !== have) { acc = `<accidental>${{ '-2': 'flat-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' }[want]}</accidental>`; alts[key] = want; }
            p = `<pitch><step>${'CDEFGAB'[sp.s]}</step>${want ? `<alter>${want}</alter>` : ''}<octave>${sp.oct}</octave></pitch>`;
          }
          const tin = m != null && (tStart || i > 0), tout = m != null && (tStop || i < arr.length - 1);
          items.push({ at, d, type, dot, trip, rest: m == null, p, acc, tin, tout, beam: [] });
          at += d;
        });
      };
      while (ei < ev.length && ev[ei].s < b1) {
        const n = ev[ei];
        if (n.e <= b0) { ei++; continue; }
        const s = Math.max(n.s, b0);
        if (s > pos) { put(s - pos, null); pos = s; }
        const e = Math.min(n.e, b1);
        put(e - s, n.m, n.s < b0 || n.cont, n.e > b1 || (n.tie && ev[ei + 1] && ev[ei + 1].s === n.e && ev[ei + 1].m === n.m));
        if (n.tie && ev[ei + 1] && ev[ei + 1].s === n.e && ev[ei + 1].m === n.m) ev[ei + 1].cont = true;
        pos = e;
        if (n.e > b1) break; ei++;
      }
      if (pos < b1) put(b1 - pos, null);
      // Balken: Achtel und kürzer innerhalb eines Schlags verbinden
      const unit = tsD === '8' && +tsN % 3 === 0 ? 18 : 12, flags = { eighth: 1, '16th': 2, '32nd': 3 };
      let grp = [];
      const flush = () => {
        if (grp.length > 1) {
          grp.forEach((it, k) => { it.beam.push([1, k === 0 ? 'begin' : k === grp.length - 1 ? 'end' : 'continue']); });
          [2, 3].forEach(lv => grp.forEach((it, k) => {
            if (flags[it.type] < lv) return;
            const pr = k > 0 && flags[grp[k - 1].type] >= lv, nx = k < grp.length - 1 && flags[grp[k + 1].type] >= lv;
            it.beam.push([lv, pr && nx ? 'continue' : pr ? 'end' : nx ? 'begin' : k === 0 ? 'forward hook' : 'backward hook']);
          }));
        }
        grp = [];
      };
      items.forEach(it => {
        const beat = Math.floor((it.at - b0) / unit);
        if (it.rest || !flags[it.type]) { flush(); return; }
        if (grp.length && Math.floor((grp[0].at - b0) / unit) !== beat) flush();
        grp.push(it);
      });
      flush();
      // Triolen-Klammern: je volle Viertel (12 Teile) eine Gruppe
      let tsum = 0; items.forEach(it => { if (!it.trip) { tsum = 0; return; } if (tsum === 0) it.tup = 'start'; tsum += it.d; if (tsum % 12 === 0) { it.tup = it.tup ? '' : 'stop'; tsum = 0; } });
      items.forEach(it => {
        const nt = (it.tin ? '<tied type="stop"/>' : '') + (it.tout ? '<tied type="start"/>' : '') + (it.tup ? `<tuplet type="${it.tup}"/>` : '');
        xml += `<note>${it.p}<duration>${it.d}</duration>${it.tin ? '<tie type="stop"/>' : ''}${it.tout ? '<tie type="start"/>' : ''}<voice>1</voice><type>${it.type}</type>${it.dot ? '<dot/>' : ''}${it.acc}${it.trip ? '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' : ''}${it.beam.map(([n, v]) => `<beam number="${n}">${v}</beam>`).join('')}${nt ? `<notations>${nt}</notations>` : ''}</note>`;
      });
      xml += '</measure>';
    }
    parts += `<part id="${id}">${xml}</part>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><work><work-title>${xe(score.title || '')}</work-title></work><part-list>${list}</part-list>${parts}</score-partwise>`;
}
/* Melodie-Text der App („3/4 d'2 e'4 | …“) → score */
function melodyScore(title, texts) {
  const voices = []; let beats = 4, ts = null, pickup = 0;
  texts.forEach((src, i) => {
    const m = MT.parseMel(src.s || src); if (m.error) throw new Error(m.error);
    beats = m.beats; ts = m.ts || null;
    // Taktweise Positionen: der erste Takt kann ein Auftakt sein
    const byBar = {}; m.notes.forEach(n => { byBar[n.bar] = (byBar[n.bar] || 0) + n.d; });
    const first = byBar[0] || beats; if (i === 0 && first < beats - EPS) pickup = first;
    const notes = []; let t = 0, bar = 0;
    m.notes.forEach(n => {
      if (n.bar !== bar) { t = (pickup ? pickup : 0) + (n.bar - (pickup ? 1 : 0)) * beats; if (!pickup) t = n.bar * beats; bar = n.bar; }
      if (!n.rest) { const prev = notes[notes.length - 1]; if (n.tied && prev && prev.midi === n.m && Math.abs(prev.t + prev.d - t) < EPS) prev.d += n.d; else notes.push({ t, d: n.d, midi: n.m }); }
      t += n.d;
    });
    voices.push({ name: src.name || (texts.length > 1 ? 'Stimme ' + (i + 1) : 'Melodie'), notes });
  });
  const f = guessFifths(voices.flatMap(v => v.notes.map(n => n.midi)));
  voices.forEach(v => { v.fifths = f; });
  return { title, beats, ts, pickup, tempo: 90, voices };
}
function jakobScore() {
  const one = melodyScore('', [JAKOB]).voices[0].notes;
  const voices = [0, 1, 2].map(k => ({ name: k + 1 + '. Stimme', fifths: -1, notes: one.map(n => ({ t: n.t + 8 * k, d: n.d, midi: n.midi - (k === 2 ? 12 : 0) })) }));
  return { title: 'Bruder Jakob (Kanon)', beats: 4, tempo: 100, voices };
}

/* ---------- Klänge ---------- */
function synth(kind, m, when, dur, vol) {
  const c = MT.ctx(), f = 440 * Math.pow(2, (m - 69) / 12), g = c.createGain(), out = c.createGain(); out.gain.value = vol; g.connect(out); out.connect(MT.out());
  const osc = (type, fr, gain, det) => { const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.value = fr; if (det) o.detune.value = det; og.gain.value = gain; o.connect(og); return [o, og]; };
  let nodes = [], atk = 0.02, rel = 0.12, peak = 0.22, sus = 1;
  if (kind === 'orgel') { nodes = [osc('sine', f, 0.6), osc('sine', f * 2, 0.3), osc('sine', f * 4, 0.12), osc('sine', f / 2, 0.15)]; atk = 0.01; rel = 0.05; peak = 0.2; }
  else if (kind === 'floete') { nodes = [osc('sine', f, 0.9), osc('triangle', f * 2, 0.08)]; atk = 0.06; rel = 0.1; peak = 0.28; }
  else {
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.connect(g);
    if (kind === 'klarinette') { nodes = [osc('square', f, 0.5)]; lp.frequency.value = Math.min(9000, f * 5); peak = 0.2; atk = 0.03; }
    else if (kind === 'trompete') { nodes = [osc('sawtooth', f, 0.5)]; lp.frequency.setValueAtTime(f * 1.5, when); lp.frequency.linearRampToValueAtTime(Math.min(9000, f * 7), when + 0.06); lp.Q.value = 1.5; peak = 0.17; atk = 0.03; sus = 0.8; }
    else { nodes = [osc('sawtooth', f, 0.35, -7), osc('sawtooth', f, 0.35, 7)]; lp.frequency.value = Math.min(6000, f * 4); atk = 0.12; rel = 0.25; peak = 0.17; }
    nodes.forEach(([, og]) => og.connect(lp));
  }
  if (kind === 'orgel' || kind === 'floete') nodes.forEach(([, og]) => og.connect(g));
  if (kind === 'floete' || kind === 'streicher') { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5; lg.gain.value = 6; l.connect(lg); nodes.forEach(([o]) => lg.connect(o.detune)); l.start(when + 0.15); l.stop(when + dur + rel + 0.05); }
  const endT = when + Math.max(dur, atk + 0.02);
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + atk); g.gain.setTargetAtTime(peak * sus, when + atk, 0.1);
  g.gain.setValueAtTime(peak * sus, endT); g.gain.setTargetAtTime(0, endT, rel / 3);
  nodes.forEach(([o]) => { o.start(when); o.stop(endT + rel + 0.1); });
}
function sound(inst, m, when, dur, vol) {
  if (inst === 'klavier' && window.Klavier) { const v = window.Klavier.grand(m, 0.35 + 0.4 * vol, when, dur); return v; }
  synth(inst, m, when, dur, vol);
}

/* ---------- MIDI-Datei schreiben ---------- */
function toMidi(notes, staves, bpm, prog) {
  const PPQ = 480, vlq = n => { const b = [n & 127]; while ((n >>= 7)) b.unshift((n & 127) | 128); return b; };
  const str = s => [...s].map(c => c.charCodeAt(0) & 255), u32 = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const tracks = [];
  const us = Math.round(60000000 / bpm);
  tracks.push([0, 0xff, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255, 0, 0xff, 0x2f, 0]);
  staves.forEach((st, i) => {
    if (st.vol === 'aus') return;
    const ch = i >= 9 ? i + 1 : i, ev = [];
    notes.filter(n => n.staff === st.n && !n.cont).forEach(n => { const a = Math.round(n.q * PPQ), b = Math.round((n.q + n.qd) * PPQ); ev.push([a, 1, n.pitch], [Math.max(a + 1, b), 0, n.pitch]); });
    ev.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const name = str(st.label || 'Stimme'), vel = st.vol === 'leise' ? 50 : 96;
    const d = [0, 0xff, 0x03, ...vlq(name.length), ...name, 0, 0xc0 | (ch & 15), prog];
    let last = 0; ev.forEach(([t, on, p]) => { d.push(...vlq(t - last), (on ? 0x90 : 0x80) | (ch & 15), p, on ? vel : 0); last = t; });
    d.push(0, 0xff, 0x2f, 0); tracks.push(d);
  });
  const bytes = [...str('MThd'), ...u32(6), 0, 1, 0, tracks.length, PPQ >> 8, PPQ & 255];
  tracks.forEach(t => bytes.push(...str('MTrk'), ...u32(t.length), ...t));
  return new Uint8Array(bytes);
}
function download(data, name, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name.replace(/[\\/:*?"<>|]+/g, '').trim() || 'Noten';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* ---------- Zustand ---------- */
const S = { tk: null, xml: '', title: '', src: '', notes: [], tm: [], measures: [], staves: [], baseBpm: 100, bpm: 100, inst: 'klavier', zoom: 1, count: false,
  busy: '', err: '', from: 0, playing: false, t0: 0, s0: 0, idx: 0, tmi: 0, raf: 0, timer: 0, end: 0, curM: -1, follow: true };
const cfg = () => { try { return JSON.parse(localStorage.getItem('mtNotenspieler') || '{}'); } catch (e) { return {}; } };
const keepCfg = () => { if (MT.school && MT.school()) return; try { localStorage.setItem('mtNotenspieler', JSON.stringify({ inst: S.inst, zoom: S.zoom, count: S.count })); } catch (e) {} };
Object.assign(S, (({ inst, zoom, count }) => ({ ...(inst ? { inst } : {}), ...(zoom ? { zoom } : {}), ...(count != null ? { count } : {}) }))(cfg()));

function css() {
  if ($('#npCss')) return;
  const st = document.createElement('style'); st.id = 'npCss';
  st.textContent = `#v-np .npPaper{background:#fff;color:#000;border-radius:14px;border:2px solid var(--line);padding:6px 0;overflow:hidden;margin-bottom:190px;touch-action:manipulation}
#v-np .npPaper svg{display:block;width:100%;height:auto}
#v-np .npVerses{background:#fff;color:#1f1b2d;border-radius:14px;border:2px solid var(--line);padding:4px 18px 8px;margin-bottom:190px;columns:2 260px;column-gap:28px}
#v-np .npVerses h2{font-size:1.05em;column-span:all;margin:.6em 0 .2em}#v-np .npVerses p{break-inside:avoid;margin:.5em 0;line-height:1.45}
#v-np .npPaper .clef{fill:#000;stroke:none}#v-np .npPaper .note{font-size:inherit;color:inherit;margin:0}
#v-np .npPaper g.measure{cursor:pointer}
#v-np .npPaper .np-on,#v-np .npPaper .np-on *{fill:#e8590c;stroke:#e8590c}
#v-np .npPaper rect.np-mbox{fill:#3b82f6;fill-opacity:.16;stroke:none}
#v-np .npPaper rect.np-mbox.sel{fill:#16a34a;fill-opacity:.16}
#v-np .npBar{position:fixed;left:0;right:0;bottom:0;z-index:40;background:var(--card);border-top:2px solid var(--line);padding:6px max(10px,env(safe-area-inset-left)) calc(6px + env(safe-area-inset-bottom));display:grid;gap:6px;box-shadow:0 -6px 18px rgba(0,0,0,.08)}
#v-np .npRow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center}
#v-np .npPlay{width:54px;height:54px;flex:none;border-radius:999px;border:0;background:#e8590c;color:#fff;font-size:26px;cursor:pointer;display:grid;place-items:center}
#v-np .npPlay svg{width:28px;height:28px;fill:#fff}
#v-np .npChip{border:2px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:4px 10px;font:800 14px Nunito,sans-serif;min-height:38px;cursor:pointer;white-space:nowrap}
#v-np .npChip[data-v=leise]{opacity:.8}#v-np .npChip[data-v=aus]{opacity:.5;text-decoration:line-through}
#v-np .npTempo{display:flex;align-items:center;gap:6px;font:800 14px Nunito,sans-serif}
#v-np .npTempo input{width:min(34vw,220px)}
#v-np select{width:auto;max-width:9.5em;font:800 14px Nunito,sans-serif;min-height:40px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink);padding:0 8px}
#v-np .npPick{display:grid;gap:10px;margin:10px 0}
#v-np .npList{display:flex;flex-wrap:wrap;gap:8px}
#v-np .npErr{color:#b42318;font-weight:700}
#v-np .npScan{border:2px solid #c2410c;border-radius:16px;padding:12px 14px;background:var(--card);display:grid;gap:8px}
#v-np .npScan h2{margin:0}#v-np .npScan p{margin:0}
#v-np .npTake{border:2px solid #0e7c86;border-radius:14px;padding:10px 12px;margin:0 0 10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--card)}
#v-np .npProg{height:8px;border-radius:99px;background:var(--line);overflow:hidden;max-width:420px}#v-np .npProg i{display:block;height:100%;background:#c2410c;transition:width .4s}
#v-np .npHelp{font-size:14px;color:var(--mut);margin:4px 0 8px}
#v-np[data-mute] .npPaper g.staff{transition:opacity .2s}`;
  document.head.appendChild(st);
}

/* ---------- Ansicht ---------- */
const ICON = { play: '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>' };
/* Stücke aus den eigenen Übungspaketen der Lehrkraft: Stimmen zusammen, lange Stimmen (Teil 1, 2 …) wieder aneinander */
function myPieces() {
  const d = MT.db() || {}, out = [];
  ((d.lk && d.lk.pakete) || []).forEach(p => (p.stuecke || []).forEach(st => {
    const by = {}, order = [];
    (st.melodien || []).forEach(m => { const k = m.stimme || 'Melodie'; if (!by[k]) { by[k] = []; order.push(k); } by[k].push(m.s); });
    if (order.length) out.push({ id: p.id + ':' + st.id, t: st.titel || 'Stück', p: p.name, voices: order.map(k => ({ name: k, s: by[k].join(' | ') })) });
  }));
  return out;
}
const teacherOpen = () => { try { return sessionStorage.getItem('mtLehrkraftOffen') === '1'; } catch (e) { return false; } };
function render() {
  const v = $('#v-np'); if (!v) return; css();
  if (!teacherOpen()) { MT.show('lkt'); return; }
  if (!S.xml) {
    const mine = myPieces();
    v.innerHTML = `<button class="btn small ghost back" id="npBack" type="button">← Für Lehrkräfte</button>
    <h1>Notenspieler</h1>
    <p class="lead">Noten öffnen, ansehen und anhören. Tippe auf einen Takt – ab dort wird gespielt und die Noten leuchten mit.</p>
    <div class="npPick">
      <div class="row"><label class="btn primary" for="npFile" tabindex="0" data-ziel="">📄 Noten-Datei öffnen</label><button class="btn" id="npDemo" type="button">🎵 Beispiel: Bruder Jakob</button></div>
      <input type="file" id="npFile" accept=".pdf,.musicxml,.xml,.mxl,application/pdf,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml" hidden>
      <details class="help"><summary>Welche Noten gehen?</summary><ul><li><b>MusicXML</b> (.musicxml, .xml, .mxl) aus jedem Notenprogramm, z. B. MuseScore, Dorico, Sibelius, Noteflight – mit allen Stimmen</li><li><b>PDF</b>, direkt aus Sibelius (oder dem älteren Finale) gespeichert</li><li><b>Fotos und Scans</b> (JPG, PNG, gescannte PDF) über „Foto oder Scan erkennen“ – das Ergebnis bitte immer prüfen</li></ul></details>
      ${S.scanning ? scanBusyHTML() : `<div class="npScan" id="npScanBox"><h2>📷 Foto oder Scan erkennen</h2><p><b>Wofür sind die Noten?</b></p>
        <div class="row"><label class="btn primary" for="npScanF" tabindex="0" data-ziel="sing">🎤 Für Singen</label><button class="btn primary" id="npAskInst" type="button" aria-expanded="${!!S.askInst}">🎺 Für Blasinstrument</button><label class="btn" for="npScanF" tabindex="0" data-ziel="">Nur ansehen und anhören</label></div>
        ${S.askInst ? `<p><b>Für welches Instrument?</b></p><div class="row">${Object.entries(BLAS).map(([k, b]) => `<label class="btn" for="npScanF" tabindex="0" data-ziel="blas" data-inst="${k}">${esc(b[0])} <small class="meta">in ${esc(b[1])}</small></label>`).join('')}</div>` : ''}
        <input type="file" id="npScanF" accept="image/*,.pdf,application/pdf" hidden>
        <p class="npHelp" style="margin:0">Am besten ein gerades, helles Foto einer Seite (eine Stimme oder Klavier). Beim ersten Mal lädt die App die Erkennung (ca. 100 MB, am besten im WLAN), danach geht es auch offline. Eine Seite dauert etwa 1–3 Minuten. Steht Liedtext unter den Noten, wird er mit übernommen.</p></div>`}
      ${mine.length ? `<h2 style="margin:6px 0 0">Aus meinen Übungspaketen</h2><div class="npList">${mine.map(m => `<button class="npChip" data-npmel="${esc(m.id)}" title="${esc(m.p)}">${esc(m.t)}</button>`).join('')}</div>` : ''}
      ${S.busy && !S.scanning ? `<p class="lead">⏳ ${esc(S.busy)}</p>` : ''}${S.err ? `<p class="npErr">${esc(S.err)}</p>` : ''}
    </div>`;
    return;
  }
  v.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><button class="btn small ghost back" id="npClose">← Andere Noten</button>
    <div class="row" style="gap:6px"><button class="npChip" id="npZoomOut" aria-label="Kleiner">A−</button><button class="npChip" id="npZoomIn" aria-label="Größer">A+</button><button class="npChip" id="npExp" aria-haspopup="true">⤓ Export</button></div></div>
    <h1 style="margin:6px 0 2px">${esc(S.title || 'Noten')}</h1>
    <p class="npHelp">Tippe auf einen Takt, um ab dort zu spielen.${S.src === 'pdf' ? ' Aus der PDF erkannt – bei Akkorden wird nur der oberste Ton gespielt.' : ''}${S.src === 'scan' ? ' <b>Aus dem Foto erkannt – bitte anhören und mit dem Original vergleichen.</b> Fehler sind möglich, besonders bei schiefen oder dunklen Fotos.' : ''}</p>
    ${takeHTML()}
    ${hasOrig() ? `<div class="row" style="gap:6px;align-items:center;margin:0 0 8px"><b>Anzeigen:</b><button class="npChip" data-nporig="1" aria-pressed="${!!S.showOrig}">${S.showOrig ? '✓ ' : ''}📄 Original</button><button class="npChip" data-nporig="0" aria-pressed="${!S.showOrig}">${!S.showOrig ? '✓ ' : ''}🎼 Erkannte Noten</button></div>
    <div id="npOrig"${S.showOrig ? '' : ' hidden'}>${S.origUrls.map((u, i) => `<img src="${u}" alt="Original Seite ${i + 1}" style="display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:10px;margin:0 0 10px;background:#fff">`).join('')}<p class="meta" style="margin:0 0 10px">Das ist deine Original-Datei. Mit ▶ hörst du die erkannten Noten – zum Prüfen auf „🎼 Erkannte Noten“ tippen.</p></div>` : ''}
    <div id="npExpBox" hidden class="row" style="margin-bottom:8px"><button class="btn small" id="npMidi">MIDI-Datei</button><button class="btn small" id="npXml">MusicXML-Datei</button></div>
    <div class="npPaper" id="npPaper" style="${S.verses && S.verses.length ? 'margin-bottom:14px;' : ''}${hasOrig() && S.showOrig ? 'display:none' : ''}"></div>
    ${S.verses && S.verses.length ? `<div class="npVerses"><h2>Weitere Strophen <small class="meta">(aus dem Foto gelesen – bitte prüfen)</small></h2>${S.verses.map(v => `<p>${v.n ? `<b>${v.n}.</b> ` : ''}${v.lines.map(esc).join('<br>')}</p>`).join('')}</div>` : ''}
    <div class="npBar">
      <div class="npRow" id="npVoices">${S.staves.length > 1 ? S.staves.map(st => `<button class="npChip" data-npst="${st.n}" data-v="${st.vol}" title="Antippen: laut → leise → aus">${VOLN[st.vol]} ${esc(st.label)}</button>`).join('') : ''}</div>
      <div class="npRow"><button class="npChip" id="npStart" aria-label="Zum Anfang">⏮</button><button class="npPlay" id="npPlay" aria-label="Abspielen">${S.playing ? ICON.pause : ICON.play}</button>
        <label class="npTempo">♩ = <b id="npBpmT">${S.bpm}</b><input type="range" id="npBpm" min="30" max="220" step="1" value="${S.bpm}"></label>
        <select id="npInst" aria-label="Klang">${INST.map(([k, n]) => `<option value="${k}"${k === S.inst ? ' selected' : ''}>${n}</option>`).join('')}</select>
        <button class="npChip" id="npCount" aria-pressed="${S.count}">${S.count ? '✓ ' : ''}Einzähler</button></div>
    </div>`;
  draw();
}
const hasOrig = () => S.src === 'scan' && Array.isArray(S.origUrls) && S.origUrls.length > 0;
function staffCss() {
  let st = $('#npMuteCss'); if (!st) { st = document.createElement('style'); st.id = 'npMuteCss'; document.head.appendChild(st); }
  st.textContent = S.staves.filter(s => s.vol !== 'laut').map(s => `#npPaper g.staff[data-n="${s.n}"]{opacity:${s.vol === 'aus' ? 0.25 : 0.55}}`).join('');
}
function layout() {
  const paper = $('#npPaper'); if (!paper || !S.tk) return;
  const w = Math.max(280, paper.clientWidth || 600), scale = Math.round((w < 520 ? 30 : w < 900 ? 38 : 44) * S.zoom);
  S.tk.setOptions({ scale, pageWidth: Math.round(w * 100 / scale), pageHeight: 60000, adjustPageHeight: true, breaks: 'auto', pageMarginLeft: 40, pageMarginRight: 40, pageMarginTop: 40, pageMarginBottom: 40,
    header: 'none', footer: 'none', svgViewBox: true, svgAdditionalAttribute: ['staff@n'] });
  S.tk.redoLayout();
}
function draw() {
  const paper = $('#npPaper'); if (!paper || !S.tk) return;
  layout();
  let h = ''; const n = S.tk.getPageCount();
  for (let p = 1; p <= n; p++) h += S.tk.renderToSVG(p);
  paper.innerHTML = h;
  staffCss();
  S.curM = -1; markMeasure(S.playing ? curMeasure(nowScore()) : measureAt(S.from), !S.playing);
}

/* ---------- In ein Modul übernehmen (Singen / Blasinstrument) ---------- */
const ZIELN = { sing: 'Singen', blas: 'Blasinstrument' };
// Blasinstrumente der Bläserklasse: um wie viele Halbtöne sie tiefer klingen als notiert
const BLAS = { trp: ['Trompete', 'B', 2], kla: ['Klarinette', 'B', 2], thr: ['Tenorhorn', 'B', 14], sax: ['Altsaxophon', 'Es', 9], flt: ['Querflöte', 'C', 0] };
const IV = { 0: 'P1', 2: 'M2', 9: 'M6', 14: 'M9' };
const blasTr = () => S.inst2 && BLAS[S.inst2] ? BLAS[S.inst2][2] : 0;
const blasName = () => S.inst2 && BLAS[S.inst2] ? BLAS[S.inst2][0] + ' in ' + BLAS[S.inst2][1] : '';
// Anzeige gegenüber dem Foto verschieben (Halbtöne) und Klang wieder auf klingende Höhe bringen
const dispShift = () => S.src === 'scan' && S.inst2 ? (S.view === 'inst' ? blasTr() : 0) - (S.srcWritten ? blasTr() : 0) : 0;
const soundOff = () => S.src === 'scan' && S.inst2 && S.view === 'inst' ? -blasTr() : 0;
const ivOf = n => n ? (n < 0 ? '-' : '') + IV[Math.abs(n)] : '';
// Notenleser-Partitur um n Halbtöne verschieben (für die klingende Fassung im Übungspaket)
function shiftScore(score, n) {
  if (!n) return score;
  const df = { 0: 0, 2: 2, 9: 3, 10: -2, 3: -3 }[((n % 12) + 12) % 12] || 0;
  score.voices.forEach(v => { v.notes.forEach(x => { if (x.midi > 0) x.midi += n; }); if (typeof v.fifths === 'number') v.fifths = Math.max(-7, Math.min(7, v.fifths + df)); });
  return score;
}
async function retranspose() {
  const tk = S.tk; if (!tk || !S.xml) return; stop();
  const bpm = S.bpm, vols = S.staves.map(x => x.vol);
  tk.setOptions({ breaks: 'none', transpose: ivOf(dispShift()), svgAdditionalAttribute: ['staff@n'] }); tk.loadData(S.xml); buildTimeline(tk);
  S.bpm = bpm; S.staves.forEach((x, i) => { if (vols[i]) x.vol = vols[i]; }); S.from = 0; render();
}
function takeHTML() {
  if (S.src === 'demo' || S.src === 'mel' || !window.LK || !window.LK.addToModule) return '';
  const instRow = S.src === 'scan' && S.inst2 ? `<div class="npTake"><div style="display:grid;gap:8px;width:100%">
      <div class="row" style="align-items:center;gap:6px"><b>Noten zeigen:</b><button class="npChip" data-npview="inst" aria-pressed="${S.view === 'inst'}">${S.view === 'inst' ? '✓ ' : ''}${esc(blasName())}</button><button class="npChip" data-npview="c" aria-pressed="${S.view !== 'inst'}">${S.view !== 'inst' ? '✓ ' : ''}Klingend (C)</button></div>
      ${blasTr() ? `<div class="row" style="align-items:center;gap:6px"><b>Das Foto ist:</b><button class="npChip" data-npsrcw="0" aria-pressed="${!S.srcWritten}">${!S.srcWritten ? '✓ ' : ''}klingend notiert (C)</button><button class="npChip" data-npsrcw="1" aria-pressed="${!!S.srcWritten}">${S.srcWritten ? '✓ ' : ''}schon eine ${esc(BLAS[S.inst2][1])}-Stimme</button></div>` : ''}
      <span class="meta" style="font-size:13px">Im Übungspaket werden die Noten klingend gespeichert. Jeder Schüler bekommt sie automatisch in der Stimmung seines Instruments.</span></div></div>` : '';
  if (S.taken) return instRow + `<div class="npTake"><span style="flex:1;min-width:220px">✓ Steht jetzt auf diesem Gerät unter „Von meiner Lehrkraft“ (${esc(ZIELN[S.taken])}), im Paket „Meine Noten – ${esc(ZIELN[S.taken])}“. Weitergeben an Schüler: Für Lehrkräfte → Meine Übungspakete.</span>${S.takenRef ? '<button class="btn small ghost" data-npuntake="1" type="button">🗑️ Wieder löschen</button>' : ''}</div>`;
  if (S.ziel) return instRow + `<div class="npTake"><button class="btn primary" data-nptake="${S.ziel}" type="button">✓ Stimmt – in „${esc(ZIELN[S.ziel])}“ übernehmen</button><button class="btn small ghost" data-nptake="${S.ziel === 'sing' ? 'blas' : 'sing'}" type="button">Lieber für ${esc(ZIELN[S.ziel === 'sing' ? 'blas' : 'sing'])}</button></div>`;
  return `<div class="npTake"><span>In ein Modul übernehmen:</span><button class="btn small" data-nptake="sing" type="button">🎤 Singen</button><button class="btn small" data-nptake="blas" type="button">🎺 Blasinstrument</button></div>`;
}
// Seiten fürs Anzeigen verkleinern (höchstens 2400 Pixel, JPEG) – spart Webspace und Ladezeit bei den Schülern
async function origBlobs(pages) {
  const out = [];
  for (const pg of pages) {
    const src = new Blob([pg], { type: 'image/jpeg' }); if (!src.size) continue;
    try {
      const url = URL.createObjectURL(src), img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
      const sc = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85)); c.width = c.height = 0;
      out.push(b && b.size < src.size ? b : src);
    } catch (e) { out.push(src); }
  }
  return out;
}
async function take(ziel) {
  try {
    await loadScript('notenleser.js');
    const score = window.Notenleser.readMusicXML(S.xml);
    if (!score.voices.length) throw new Error('In diesen Noten wurde keine Stimme gefunden.');
    if (S.src === 'scan' && S.inst2 && S.srcWritten) shiftScore(score, -blasTr());
    let orig = ziel === 'sing' && S.src === 'scan' && S.origPages ? await origBlobs(S.origPages) : null;
    if (ziel === 'sing' && S.src === 'pdf' && S.pdfBytes) try { orig = await origBlobs((await window.Notenleser.renderPages(S.pdfBytes.slice(), { base: new URL('lib/mupdf/', location.href).href, max: 12 })).pages); } catch (e) { console.warn(e); orig = null; }
    const r = window.LK.addToModule(score, S.title || 'Noten', ziel, orig);
    S.taken = ziel; S.takenRef = r.ref; render(); MT.toast(`„${r.titel}“ steht jetzt unter „Von meiner Lehrkraft“ (${ZIELN[ziel]}).`);
    if (r.orig) r.orig.then(ok => { if (ok) MT.toast(`Das Original-Notenblatt von „${r.titel}“ ist jetzt in „Unsere Lieder“.`); }).catch(e => { console.warn(e); MT.toast('Original-Notenblatt: ' + (e.message || e)); });
  } catch (e) { console.warn(e); MT.toast(e.message || String(e)); }
}

/* ---------- Foto-Scan: Erkennung mit homr im Hintergrund (lib/omr/omr-worker.js) ---------- */
let W = null, wId = 0, wDone = null;
const NOMEM = 'Für die Foto-Erkennung reicht der Speicher auf diesem Gerät gerade nicht. So klappt es meist: andere Apps und Safari-Tabs schließen, die Seite neu laden und es noch einmal versuchen. Lange PDFs am besten Seite für Seite erkennen. Geht es weiterhin nicht, die Noten am iPad oder Computer erkennen und dann per Klassen-Code oder Link weitergeben.';
function scanBusyHTML() {
  const p = S.scanning;
  return `<div class="npScan"><h2>📷 ${esc(p.head)}</h2><p>${esc(p.text)}</p>${p.pct != null ? `<div class="npProg"><i style="width:${p.pct}%"></i></div>` : ''}
    <p class="npHelp" style="margin:0">${p.first ? 'Nur beim ersten Mal: Die Erkennung wird auf dieses Gerät geladen.' : 'Bitte die App geöffnet lassen.'}</p><div class="row"><button class="btn small ghost" id="npScanStop" type="button">Abbrechen</button></div></div>`;
}
function scanSay(upd) { if (!S.scanning) return; Object.assign(S.scanning, upd); const box = document.querySelector('#v-np .npScan'); if (box && !S.xml) box.outerHTML = scanBusyHTML(); }
function omrRun(bytes, onProg) {
  return new Promise((ok, no) => {
    if (!W) { W = new Worker('lib/omr/omr-worker.js', { type: 'module' }); W.onerror = e => { e.preventDefault && e.preventDefault(); W = null; if (wDone) wDone.no(new Error(/memory/i.test(e.message || '') ? NOMEM : 'Die Erkennung läuft auf diesem Gerät leider nicht (Browser zu alt?).')); }; }
    const id = ++wId; wDone = { no };
    W.onmessage = e => { const m = e.data; if (m.id !== id) return;
      if (m.type === 'progress') return onProg(m.text);
      wDone = null; if (m.type === 'done') return ok({ xml: m.xml, ocr: m.ocr });
      // Zu wenig Speicher: Hintergrund-Erkennung beenden, damit der nächste Versuch frisch startet
      if (m.msg === 'nomem') { W.terminate(); W = null; return no(new Error(NOMEM)); }
      no(new Error(m.msg === 'nostaff' ? 'nostaff' : 'Bei der Erkennung ist ein Fehler aufgetreten: ' + m.msg)); };
    W.postMessage({ type: 'run', id, bytes }, [bytes.buffer]);
  });
}
function scanStop() { if (window.Liedtext) window.Liedtext.stop(); if (W) { W.terminate(); W = null; } if (wDone) { wDone.no(new Error('stop')); wDone = null; } }
// Foto: richtig gedreht (EXIF), höchstens 3000 Pixel, als JPEG
function photoBytes(f) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      const sc = Math.min(1, 3000 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(b => b ? b.arrayBuffer().then(a => ok(new Uint8Array(a))) : no(new Error('Das Bild konnte nicht gelesen werden.')), 'image/jpeg', 0.92);
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('Dieses Bild kann der Browser nicht öffnen. Bitte als JPG oder PNG speichern (am iPhone: Kamera-Einstellungen → Formate → „Maximale Kompatibilität“).')); };
    img.src = url;
  });
}
// homr wechselt innerhalb eines Takts zwischen den Stimmen ohne <backup>; Verovio zeichnet dann Melodietöne in die
// Bass-Zeile. Darum je Takt neu ordnen: erst Stimme für Stimme der Zeit nach, dazwischen <backup>, Lücken mit <forward>.
function tidyScan(xml) {
  try {
    const d = new DOMParser().parseFromString(xml, 'application/xml'); if (d.getElementsByTagName('parsererror').length) return xml;
    const num = (el, tag) => { const x = el.querySelector(tag); return x ? +x.textContent : 0; };
    const mk = (tag, dur, voice, staff) => { const e = d.createElement(tag), du = d.createElement('duration'); du.textContent = dur; e.appendChild(du);
      if (tag === 'forward') { if (voice) { const v = d.createElement('voice'); v.textContent = voice; e.appendChild(v); } if (staff) { const st = d.createElement('staff'); st.textContent = staff; e.appendChild(st); } } return e; };
    [...d.getElementsByTagName('measure')].forEach(me => {
      const head = [], tail = [], notes = [], dirs = []; let t = 0, last = 0, ok = true;
      [...me.children].forEach(el => {
        const n = el.localName;
        if (n === 'note') {
          const chord = !!el.querySelector('chord'), dur = el.querySelector('grace') ? 0 : num(el, 'duration');
          const on = chord ? last : t; if (!chord) { last = t; t += dur; }
          const v = el.querySelector('voice'), st = el.querySelector('staff');
          notes.push({ el, on, dur: chord ? 0 : dur, voice: v ? v.textContent.trim() : '1', staff: st ? st.textContent.trim() : '', chord });
        } else if (n === 'backup') t -= num(el, 'duration');
        else if (n === 'forward') t += num(el, 'duration');
        else if (n === 'barline' && el.getAttribute('location') !== 'left') tail.push(el);
        else if ((n === 'attributes' || n === 'print' || n === 'barline') && !notes.length) head.push(el);
        else dirs.push({ el, on: t });
        if (t < 0) ok = false;
      });
      if (!ok || !notes.length) return;
      // Akkordtöne bleiben bei ihrem Hauptton
      const groups = []; notes.forEach(x => { if (x.chord && groups.length) groups[groups.length - 1].els.push(x.el); else groups.push({ ...x, els: [x.el] }); });
      const voices = [...new Set(groups.map(g => g.voice))].sort((a, b) => (+a || 99) - (+b || 99));
      [...me.childNodes].forEach(c => { if (c.nodeType === 1 || c.nodeType === 3) me.removeChild(c); });
      head.forEach(e => me.appendChild(e));
      voices.forEach((v, vi) => {
        let cur = 0; const gs = groups.filter(g => g.voice === v).sort((a, b) => a.on - b.on);
        gs.forEach(g => {
          if (vi === 0) dirs.filter(x => !x.done && x.on <= g.on).forEach(x => { x.done = true; me.appendChild(x.el); });
          if (g.on > cur) me.appendChild(mk('forward', g.on - cur, v, g.staff)); else if (g.on < cur) me.appendChild(mk('backup', cur - g.on));
          g.els.forEach(e => me.appendChild(e)); cur = g.on + g.dur;
        });
        if (vi === 0) dirs.filter(x => !x.done).forEach(x => { x.done = true; me.appendChild(x.el); });
        if (vi < voices.length - 1 && cur > 0) me.appendChild(mk('backup', cur));
      });
      tail.forEach(e => me.appendChild(e));
    });
    return new XMLSerializer().serializeToString(d);
  } catch (e) { console.warn(e); return xml; }
}
// Mehrere Seiten: Takte der folgenden Seiten an die erste anhängen
function mergeXml(xmls) {
  if (xmls.length === 1) return xmls[0];
  const P = new DOMParser(), base = P.parseFromString(xmls[0], 'application/xml'), parts = [...base.getElementsByTagName('part')];
  const meas = el => [...el.children].filter(x => x.localName === 'measure');
  xmls.slice(1).forEach(x => { const d = P.parseFromString(x, 'application/xml'); [...d.getElementsByTagName('part')].forEach((pt, i) => { if (parts[i]) meas(pt).forEach(m => parts[i].appendChild(base.importNode(m, true))); }); });
  parts.forEach(pt => meas(pt).forEach((m, k) => m.setAttribute('number', k + 1)));
  return new XMLSerializer().serializeToString(base);
}
async function scanFiles(pages, title) {
  const first = !localStorage.getItem('mtOmrOk');
  S.err = ''; S.taken = null; S.scanning = { head: 'Noten werden erkannt', text: 'Einen Moment …', pct: null, first }; render();
  MT.wake && MT.wake();
  const xmls = []; let skipped = 0; S.verses = [];
  try {
    for (let i = 0; i < pages.length; i++) {
      const pre = pages.length > 1 ? 'Seite ' + (i + 1) + ' von ' + pages.length + ': ' : '';
      try {
        xmls.push(await omrRun(pages[i], t => {
          const m = t.match(/^load:(.+):(\d+)$/), sg = t.match(/^seg:(\d+)/), sf = t.match(/^staff:(\d+)/);
          if (m) scanSay({ head: 'Erkennung wird vorbereitet', text: m[1] + ' wird geladen … ' + m[2] + ' %', pct: +m[2] });
          else if (t === 'start') scanSay({ head: 'Noten werden erkannt', text: pre + 'Das Bild wird untersucht …', pct: null });
          else if (sg) scanSay({ text: pre + 'Das Bild wird untersucht … (' + sg[1] + ')' });
          else if (sf) scanSay({ text: pre + 'Notenzeile ' + sf[1] + ' wird gelesen …' });
          else if (t === 'lyr') scanSay({ text: pre + 'Liedtext wird gesucht …' });
        }));
      } catch (e) { if (e.message === 'nostaff' && pages.length > 1) { skipped++; continue; } throw e; }
    }
    if (!xmls.length) throw new Error('nostaff');
    try { localStorage.setItem('mtOmrOk', '1'); } catch (e) {}
    // Liedtext: unter die Noten schreiben, Titel und weitere Strophen übernehmen (darf nie die Noten aufhalten)
    let res = xmls.map(r => r.xml);
    if (xmls.some(r => r.ocr && ((r.ocr.bands || []).some(b => !(b.ink < 0.02)) || r.ocr.top || (r.ocr.bottom || []).length))) {
      try {
        scanSay({ head: 'Liedtext wird gelesen', text: 'Einen Moment …', pct: null });
        await loadScript('liedtext.js');
        const ly = await window.Liedtext.read(xmls, p => {
          if (p.load != null) scanSay({ text: 'Texterkennung wird geladen … ' + p.load + ' %', pct: p.load });
          else scanSay({ text: 'Text unter den Noten wird gelesen …', pct: p.pct });
        });
        if (!S.scanning) throw new Error('stop');
        res = ly.xmls; S.verses = ly.verses;
        if (ly.title && title === 'Gescannte Noten') title = ly.title;
      } catch (e) { if (e.message === 'stop' || !S.scanning) throw new Error('stop'); console.warn('Liedtext', e); }
    }
    S.scanning = null;
    await open(mergeXml(res.map(tidyScan)), title, 'scan');
    if (skipped) MT.toast(skipped + (skipped === 1 ? ' Seite enthielt' : ' Seiten enthielten') + ' keine erkennbaren Noten.');
  } catch (e) {
    console.warn(e); S.scanning = null; S.busy = '';
    S.err = e.message === 'stop' ? '' : e.message === 'nostaff' ? 'Auf dem Bild wurden keine Notenzeilen erkannt. Tipp: die Seite gerade und formatfüllend fotografieren, bei gutem Licht und ohne Schatten.' : (e.message || String(e));
    render();
  }
}
async function scanFile(f) {
  const name = f.name.toLowerCase(), raw = f.name.replace(/\.[^.]+$/, '');
  const title = /^(img|image|scan|photo|foto|dsc|pxl)[\W_]*\d|^\d+$/i.test(raw) ? 'Gescannte Noten' : raw;
  try {
    let pages;
    if (name.endsWith('.pdf') || f.type === 'application/pdf') {
      S.scanning = { head: 'PDF wird vorbereitet', text: 'Seiten werden gelesen …', pct: null }; render();
      await loadScript('notenleser.js');
      const r = await window.Notenleser.renderPages(new Uint8Array(await f.arrayBuffer()), { base: new URL('lib/mupdf/', location.href).href, max: 6 });
      pages = r.pages; if (r.total > pages.length) MT.toast('Es werden nur die ersten ' + pages.length + ' Seiten erkannt.');
      if (!pages.length) throw new Error('Diese PDF ist leer.');
    } else pages = [await photoBytes(f)];
    // Originalseiten für „Unsere Lieder“ (beim Übernehmen in Singen) – als Blob-Kopie: die Foto-Erkennung bekommt die Bytes übertragen,
    // danach sind die Arrays leer (so kamen die Seiten mit 0 KB auf dem Webspace an)
    S.origPages = pages.map(b => new Blob([b], { type: 'image/jpeg' }));
    (S.origUrls || []).forEach(u => URL.revokeObjectURL(u)); S.origUrls = pages.map(b => URL.createObjectURL(new Blob([b], { type: 'image/jpeg' }))); S.showOrig = true;
    return scanFiles(pages, title);
  } catch (e) { console.warn(e); S.scanning = null; S.err = e.message || String(e); render(); }
}

/* ---------- Noten laden ---------- */
async function open(xml, title, src) {
  S.busy = 'Notenansicht wird vorbereitet … (beim ersten Mal etwas Geduld)'; S.err = ''; render();
  try {
    const tk = S.tk || (S.tk = await verovio());
    S.pdfBytes = null;
    if (src !== 'scan') { S.inst2 = null; S.srcWritten = false; S.verses = []; S.origPages = null; (S.origUrls || []).forEach(u => URL.revokeObjectURL(u)); S.origUrls = null; }
    S.src = src; tk.setOptions({ breaks: 'none', transpose: ivOf(dispShift()), svgAdditionalAttribute: ['staff@n'] });
    if (!tk.loadData(xml)) throw new Error('Diese Noten konnten nicht gelesen werden.');
    buildTimeline(tk);
    if (!S.notes.length) throw new Error('In diesen Noten wurden keine Töne gefunden.');
    S.xml = xml; S.title = title; S.src = src; S.from = 0; S.busy = ''; if (src !== 'scan') S.taken = null; S.takenRef = null; S.askInst = false;
    if (window.Klavier && window.Klavier.grandLoad) window.Klavier.grandLoad();
    render(); window.scrollTo(0, 0);
  } catch (e) { console.warn(e); S.busy = ''; S.err = e.message || String(e); render(); }
}
function buildTimeline(tk) {
  const mei = new DOMParser().parseFromString(tk.getMEI(), 'application/xml');
  const XID = 'http://www.w3.org/XML/1998/namespace', idOf = el => el.getAttributeNS(XID, 'id') || el.getAttribute('xml:id');
  // Stimmen (Notenzeilen) mit Namen
  const staves = []; const seen = new Set();
  [...mei.getElementsByTagName('staffDef')].forEach(sd => {
    const n = sd.getAttribute('n'); if (!n || seen.has(n)) return; seen.add(n);
    const lab = sd.getElementsByTagName('label')[0], grp = sd.parentNode && sd.parentNode.nodeName === 'staffGrp' ? sd.parentNode.getElementsByTagName('label')[0] : null;
    let label = (lab && lab.textContent.trim()) || sd.getAttribute('label') || '';
    if (!label && grp) label = grp.textContent.trim() + ' ' + (n % 2 ? '(oben)' : '(unten)');
    staves.push({ n, label: label || 'Stimme ' + n, vol: 'laut' });
  });
  const staffOf = {}; [...mei.getElementsByTagName('staff')].forEach(st => { const n = st.getAttribute('n'); [...st.getElementsByTagName('note')].forEach(no => { staffOf[idOf(no)] = n; }); });
  const tieTo = {}; [...mei.getElementsByTagName('tie')].forEach(t => { const a = (t.getAttribute('startid') || '').replace('#', ''), b = (t.getAttribute('endid') || '').replace('#', ''); if (a && b) tieTo[a] = b; });
  const tm = tk.renderToTimemap({ includeMeasures: true, includeRests: false });
  S.baseBpm = Math.round((tm.find(e => e.tempo) || { tempo: 100 }).tempo) || 100;
  const qps = S.baseBpm / 60;   // Viertel pro Sekunde (für MIDI)
  const notes = [], byId = {}, measures = [];
  tm.forEach(e => {
    if (e.measureOn) measures.push({ id: e.measureOn, t: e.tstamp / 1000 });
    (e.on || []).forEach(id => {
      const v = tk.getMIDIValuesForElement(id); if (!v || !(v.pitch > 0)) return;
      const n = { id, staff: staffOf[id] || '1', pitch: v.pitch, t: v.time / 1000, d: Math.max(0.05, v.duration / 1000) };
      n.q = n.t * qps; n.qd = n.d * qps; notes.push(n); byId[id] = n;
    });
  });
  // Haltebögen: Ton verlängern, gebundene Folgenote nicht neu anschlagen
  notes.forEach(n => { let k = tieTo[n.id], g = 0; while (k && byId[k] && g++ < 32) { const b = byId[k]; if (b.pitch !== n.pitch) break; b.cont = true; n.d = b.t + b.d - n.t; n.qd = n.d * qps; k = tieTo[k]; } });
  notes.sort((a, b) => a.t - b.t);
  // Wiederholungen ausgeschrieben? Dann gibt es Takt-IDs mehrfach – jede Stelle bleibt einzeln ansteuerbar
  S.tm = tm.map(e => ({ t: e.tstamp / 1000, on: e.on || [], off: e.off || [] }));
  S.notes = notes; S.measures = measures; S.end = notes.reduce((a, n) => Math.max(a, n.t + n.d), 0);
  S.staves = staves.filter(st => notes.some(n => n.staff === st.n));
  S.bpm = S.baseBpm;
}
async function openFile(f) {
  const name = f.name.toLowerCase(), title = f.name.replace(/\.[^.]+$/, '');
  S.err = ''; S.busy = 'Noten werden gelesen …'; render();
  try {
    let xml;
    if (name.endsWith('.pdf')) {
      await loadScript('notenleser.js');
      let score = null;
      const pdfBuf = await f.arrayBuffer();
      try { score = await window.Notenleser.read(new Uint8Array(pdfBuf.slice(0)), { base: new URL('lib/mupdf/', location.href).href }); } catch (e) { console.warn(e); }
      if (!score || score.voices.reduce((a, v) => a + v.notes.length, 0) < 4) { S.busy = ''; MT.toast('Das ist wohl eine gescannte PDF – die Noten werden jetzt per Foto-Erkennung gelesen.'); return scanFile(f); }
      xml = toMusicXML({ ...score, title: score.title || title });
      await open(xml, score.title || title, 'pdf');
      S.pdfBytes = new Uint8Array(pdfBuf); // Original-PDF: beim Übernehmen in „Singen“ als Original-Noten nach „Unsere Lieder“ (Martin 15.12.)
      return;
    }
    if (/\.(musicxml|xml|mxl)$/.test(name)) {
      xml = name.endsWith('.mxl') ? await MT.unzipMxl(await f.arrayBuffer()) : await f.text();
      const m = xml.match(/<work-title>([^<]*)<\/work-title>/) || xml.match(/<movement-title>([^<]*)<\/movement-title>/);
      return open(xml, (m && m[1].trim()) || title, 'xml');
    }
    if (/^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/.test(name)) { S.busy = ''; return scanFile(f); }
    throw new Error('Bitte eine PDF- oder MusicXML-Datei wählen.');
  } catch (e) { console.warn(e); S.busy = ''; S.err = e.message || String(e); render(); }
}

/* ---------- Abspielen ---------- */
const rate = () => S.bpm / S.baseBpm;
const nowScore = () => S.playing ? S.s0 + Math.max(0, MT.now() - S.t0) * rate() : S.from;
function measureAt(t) { let i = 0; S.measures.forEach((m, k) => { if (m.t <= t + 1e-4) i = k; }); return i; }
const curMeasure = t => measureAt(t);
function markMeasure(i, sel) {
  const paper = $('#npPaper'); if (!paper || i === S.curM && !sel) return;
  paper.querySelectorAll('rect.np-mbox').forEach(r => r.remove());
  S.curM = i; const m = S.measures[i]; if (!m) return;
  const g = paper.querySelector('#' + CSS.escape(m.id)); if (!g) return;
  try {
    const bb = g.getBBox(), r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    r.setAttribute('class', 'np-mbox' + (sel ? ' sel' : '')); r.setAttribute('x', bb.x - 40); r.setAttribute('y', bb.y - 60); r.setAttribute('width', bb.width + 80); r.setAttribute('height', bb.height + 120); r.setAttribute('rx', 60);
    g.insertBefore(r, g.firstChild);
    if (S.playing && S.follow) { const b = g.getBoundingClientRect(), bar = document.querySelector('#v-np .npBar'), bot = innerHeight - (bar ? bar.offsetHeight : 0) - 20;
      if (b.top < 70 || b.bottom > bot) window.scrollBy({ top: b.top - 90, behavior: 'smooth' }); }
  } catch (e) {}
}
function clearOn() { document.querySelectorAll('#npPaper .np-on').forEach(x => x.classList.remove('np-on')); }
function seekIdx(t) { S.idx = S.notes.findIndex(n => n.t >= t - 1e-3); if (S.idx < 0) S.idx = S.notes.length; S.tmi = S.tm.findIndex(e => e.t >= t - 1e-3); if (S.tmi < 0) S.tmi = S.tm.length; }
function volOf(n) { const st = S.staves.find(s => s.n === n); return st ? VOL[st.vol] : 1; }
function tick() {
  if (!S.playing) return;
  const ahead = MT.now() + 0.3, r = rate(), loud = S.staves.filter(s => s.vol !== 'aus').length || 1, norm = 1 / Math.sqrt(Math.max(1, loud * 0.8));
  while (S.idx < S.notes.length) {
    const n = S.notes[S.idx], when = S.t0 + (n.t - S.s0) / r; if (when > ahead) break;
    S.idx++; if (n.cont) continue; const v = volOf(n.staff); if (!v || when < MT.now() - 0.05) continue;
    sound(S.inst, n.pitch + soundOff(), when, Math.max(0.06, n.d / r - 0.02), v * norm);
  }
}
function frame() {
  if (!S.playing) return;
  const t = nowScore(), paper = $('#npPaper');
  if (MT.now() >= S.t0 - 0.02) {
    while (S.tmi < S.tm.length && S.tm[S.tmi].t <= t) {
      const e = S.tm[S.tmi++];
      if (paper) { e.off.forEach(id => { const el = paper.querySelector('#' + CSS.escape(id)); if (el) el.classList.remove('np-on'); }); e.on.forEach(id => { const el = paper.querySelector('#' + CSS.escape(id)); if (el) el.classList.add('np-on'); }); }
    }
    markMeasure(curMeasure(t), false);
  }
  if (t > S.end + 0.3) { stop(); S.from = 0; markMeasure(0, true); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  S.raf = requestAnimationFrame(frame);
}
function countIn(at) {
  // ein Takt Einzähler (Taktart aus der Partitur)
  const mei = S.tk.getMEI({ pageNo: 1 }), m = mei.match(/meter\.count="(\d+)"[^>]*meter\.unit="(\d+)"/) || mei.match(/<meterSig[^>]*count="(\d+)"[^>]*unit="(\d+)"/);
  const cnt = m ? +m[1] : 4, unit = m ? +m[2] : 4, beats = unit === 8 && cnt % 3 === 0 ? cnt / 3 : cnt, len = (60 / S.bpm) * (unit === 8 ? (cnt % 3 === 0 ? 1.5 : 0.5) : 4 / unit);
  for (let i = 0; i < beats; i++) MT.click(at + i * len, i === 0, 0.9);
  return beats * len;
}
function play() {
  if (S.playing) return;
  MT.hush && MT.hush();
  MT.wake && MT.wake();
  S.playing = true; S.follow = true; clearOn();
  const c = MT.ctx(); if (c.state === 'suspended') c.resume();
  let start = MT.now() + 0.15; if (S.count) start += countIn(start);
  S.t0 = start; S.s0 = S.from; seekIdx(S.from);
  tick(); S.timer = setInterval(tick, 40); S.raf = requestAnimationFrame(frame);
  const b = $('#npPlay'); if (b) { b.innerHTML = ICON.pause; b.setAttribute('aria-label', 'Anhalten'); }
}
function stop(keep) {
  if (!S.playing) return;
  const t = nowScore();
  S.playing = false; clearInterval(S.timer); cancelAnimationFrame(S.raf); MT.hush && MT.hush(); clearOn();
  if (keep) S.from = S.measures[measureAt(t)] ? S.measures[measureAt(t)].t : t;
  const b = $('#npPlay'); if (b) { b.innerHTML = ICON.play; b.setAttribute('aria-label', 'Abspielen'); }
}
window.addEventListener('mt-hush', () => { if (S.playing) stop(true); });
function restart() { if (!S.playing) return; const t = nowScore(); stop(); S.from = Math.max(0, t); play(); }

/* ---------- Bedienung ---------- */
// Tippen zwischen die Noten: Takt nach Lage suchen (gleiche Zeile, waagrecht passend)
function measureAtPoint(x, y) {
  let best = null, bd = 1e9;
  document.querySelectorAll('#npPaper g.measure').forEach(g => {
    const r = g.getBoundingClientRect(); if (x < r.left - 4 || x > r.right + 4) return;
    const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
    if (d < bd) { bd = d; best = g; }
  });
  return bd < 40 ? best : null;
}
document.addEventListener('change', e => {
  if (!e.target.closest || !e.target.closest('#v-np')) return;
  if (e.target.id === 'npFile') { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) openFile(f); }
  if (e.target.id === 'npScanF') { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) scanFile(f); }
  if (e.target.id === 'npInst') { S.inst = e.target.value; keepCfg(); if (S.inst === 'klavier' && window.Klavier) window.Klavier.grandLoad(); restart(); }
  if (e.target.id === 'npBpm') { S.bpm = +e.target.value; restart(); }
});
document.addEventListener('input', e => { if (e.target.id === 'npBpm') { const t = $('#npBpmT'); if (t) t.textContent = e.target.value; } });
document.addEventListener('click', e => {
  const v = e.target.closest && e.target.closest('#v-np'); if (!v) return;
  let b = e.target.closest('button,g.measure,label');
  if (!b && e.target.closest('#npPaper')) b = measureAtPoint(e.clientX, e.clientY);
  if (!b) return;
  if (b.dataset.ziel != null) { S.ziel = b.dataset.ziel || null; S.inst2 = b.dataset.inst || null; S.view = 'inst'; S.srcWritten = false; return; }
  if (b.id === 'npAskInst') { S.askInst = !S.askInst; render(); const bx = $('#npScanBox'); if (bx) bx.scrollIntoView({ block: 'nearest' }); return; }
  if (b.dataset.npview) { S.view = b.dataset.npview; retranspose(); return; }
  if (b.dataset.npsrcw) { S.srcWritten = b.dataset.npsrcw === '1'; retranspose(); return; }
  if (b.dataset.npuntake) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; }
    try { window.LK.removeFromModule(S.takenRef.pid, S.takenRef.sid); S.taken = null; S.takenRef = null; render(); MT.toast('Gelöscht – das Stück ist nicht mehr unter „Von meiner Lehrkraft“.'); } catch (e) { MT.toast(e.message); } return; }
  if (b.dataset.nporig) { S.showOrig = b.dataset.nporig === '1'; return render(); }
  if (b.dataset.nptake) return take(b.dataset.nptake);
  if (b.id === 'npScanStop') { scanStop(); return; }
  if (b.id === 'npDemo') return open(toMusicXML(jakobScore()), 'Bruder Jakob (Kanon)', 'demo');
  if (b.dataset.npmel) { const m = myPieces().find(x => x.id === b.dataset.npmel); if (m) { try { open(toMusicXML(melodyScore(m.t, m.voices)), m.t, 'mel'); } catch (er) { S.err = er.message; render(); } } return; }
  if (b.id === 'npBack') { stop(); MT.show('lkt'); window.scrollTo(0, 0); return; }
  if (b.id === 'npClose') { stop(); S.xml = ''; S.err = ''; S.taken = null; render(); return; }
  if (b.id === 'npPlay') { if (S.playing) stop(true); else play(); return; }
  if (b.id === 'npStart') { const p = S.playing; stop(); S.from = 0; markMeasure(0, true); window.scrollTo({ top: 0, behavior: 'smooth' }); if (p) play(); return; }
  if (b.id === 'npCount') { S.count = !S.count; keepCfg(); b.setAttribute('aria-pressed', S.count); b.textContent = (S.count ? '✓ ' : '') + 'Einzähler'; return; }
  if (b.id === 'npZoomIn' || b.id === 'npZoomOut') { S.zoom = Math.max(0.6, Math.min(2, S.zoom * (b.id === 'npZoomIn' ? 1.2 : 1 / 1.2))); keepCfg(); draw(); return; }
  if (b.id === 'npExp') { const x = $('#npExpBox'); x.hidden = !x.hidden; return; }
  if (b.id === 'npMidi') { const ins = INST.find(i => i[0] === S.inst); download(toMidi(soundOff() ? S.notes.map(n => Object.assign({}, n, { pitch: n.pitch + soundOff() })) : S.notes, S.staves, S.bpm, ins ? ins[2] : 0), (S.title || 'Noten') + '.mid', 'audio/midi'); return; }
  if (b.id === 'npXml') { download(S.xml, (S.title || 'Noten') + '.musicxml', 'application/vnd.recordare.musicxml+xml'); return; }
  if (b.dataset.npst) { const st = S.staves.find(s => s.n === b.dataset.npst); if (!st) return; st.vol = NEXTV[st.vol]; b.dataset.v = st.vol; b.textContent = VOLN[st.vol] + ' ' + st.label; staffCss(); return; }
  if (b.matches('g.measure')) {
    const id = b.id, idx = S.measures.findIndex(m => m.id === id); if (idx < 0) return;
    stop(); S.from = S.measures[idx].t; markMeasure(idx, true); play(); return;
  }
});
window.addEventListener('scroll', () => { /* Wer selbst scrollt, will nicht zurückgeholt werden – bis zum nächsten Takt-Antippen */ }, { passive: true });
['touchmove', 'wheel'].forEach(ev => window.addEventListener(ev, () => { if (S.playing && $('#v-np') && !$('#v-np').hidden) S.follow = false; }, { passive: true }));
let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (S.xml && $('#v-np') && !$('#v-np').hidden) draw(); }, 250); });

window.NOTENSPIELER = { toMusicXML, tidyScan, melodyScore, toMidi, S, show(v) { if (v === 'np') { if (this.scanStart && S.xml && !S.playing) { S.xml = ''; } render(); if (this.scanStart) { this.scanStart = false; setTimeout(() => { const b = $('#npScanBox'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 200); } } else { stop(); } } };
})();
