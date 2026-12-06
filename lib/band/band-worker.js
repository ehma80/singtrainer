/* Band: KI-Stimmtrennung im Browser (Web Worker, type: module).
   Modell: Hybrid Transformer Demucs v4, 6 Spuren (htdemucs_6s, Meta, github.com/facebookresearch/demucs, MIT),
   ONNX-Export mit eingebauter STFT (fp16-Gewichte), in Teilen unter 100 MB für GitHub.
   MP3-Kodierung: wasm-media-encoders (MIT, LAME LGPL).
   Nachrichten: {type:'run', id, ch:[Float32Array L, R], sr, kbps} → {type:'progress', id, phase, pct} …
                {type:'done', id, stems:{name: Uint8Array mp3}, secs} oder {type:'error', id, msg} */
import './WasmMediaEncoder.min.js';

const BASE = self.location.href.replace(/[^/]*$/, '');
const SOURCES = ['drums', 'bass', 'other', 'vocals', 'guitar', 'piano'];
const PARTS = ['htdemucs6s.onnx.0', 'htdemucs6s.onnx.1', 'htdemucs6s.onnx.2', 'htdemucs6s.onnx.3'], TOTAL = 136428532;
let lastCk = null, ready = null, ort, session, curId = null, backend = 'wasm', forceWasm = false;

const say = (phase, pct) => postMessage({ type: 'progress', id: curId, phase, pct: Math.round(pct || 0), backend });

async function fetchBytes(url, onPart) {
  const r = await fetch(url); if (!r.ok) throw new Error('Konnte das KI-Modell nicht laden (' + r.status + ').');
  const total = +r.headers.get('content-length') || 0;
  if (!r.body || !total) { const b = new Uint8Array(await r.arrayBuffer()); onPart && onPart(b.length, b.length); return b; }
  const rd = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onPart && onPart(got, total); }
  const out = new Uint8Array(got); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; }); return out;
}
/* Modellteile dauerhaft im eigenen Speicher (übersteht App-Updates); ein abgebrochener Download macht beim nächsten Mal mit dem fehlenden Teil weiter */
const MCACHE = 'mt-band-modell-1';
async function modelPart(url, onPart) {
  let c = null; try { c = await caches.open(MCACHE); const hit = await c.match(url); if (hit) { const b = new Uint8Array(await hit.arrayBuffer()); onPart && onPart(b.length, b.length); return b; } } catch (e) { c = null; }
  let b = null;
  // Früher lag das Modell im allgemeinen App-Speicher: einmal umziehen statt neu laden
  try { const old = await caches.match(url, { ignoreSearch: true }); if (old) { b = new Uint8Array(await old.arrayBuffer()); onPart && onPart(b.length, b.length); for (const k of await caches.keys()) if (k.startsWith('musiktrainer-')) (await caches.open(k)).delete(url, { ignoreSearch: true }); } } catch (e) {}
  if (!b) b = await fetchBytes(url, onPart);
  if (c) try { await c.put(url, new Response(b, { headers: { 'content-type': 'application/octet-stream', 'content-length': String(b.length) } })); } catch (e) {}
  return b;
}

async function pickBackend() {
  if (forceWasm) return 'wasm';
  try {
    if (self.navigator && navigator.gpu) { const a = await navigator.gpu.requestAdapter(); if (a) return 'webgpu'; }
  } catch (e) {}
  return 'wasm';
}

async function init() {
  backend = await pickBackend();
  say('load', 0);
  if (backend === 'webgpu') { ort = await import(BASE + 'ort.webgpu.min.mjs'); ort.env.wasm.wasmPaths = BASE; }
  else { ort = await import(BASE + '../omr/ort.wasm.min.mjs'); ort.env.wasm.wasmPaths = BASE + '../omr/'; }
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  const got = []; let before = 0;
  for (const f of PARTS) { const b = await modelPart(BASE + f, g => say('load', (before + g) / TOTAL * 100)); got.push(b); before += b.length; }
  const bytes = new Uint8Array(before); let o = 0; got.forEach(b => { bytes.set(b, o); o += b.length; }); got.length = 0;
  say('load', 100);
  const opt = { executionProviders: [backend], graphOptimizationLevel: 'disabled' }; // Optimierung beim Laden bricht bei diesem großen Modell ab (Speicher), bringt hier auch kaum Tempo
  try { session = await ort.InferenceSession.create(bytes, opt); }
  catch (e) {
    if (backend !== 'webgpu') throw e;
    backend = 'wasm'; ort = await import(BASE + '../omr/ort.wasm.min.mjs'); ort.env.wasm.wasmPaths = BASE + '../omr/';
    session = await ort.InferenceSession.create(bytes, { ...opt, executionProviders: ['wasm'] });
  }
}

const SEG = 343980;
/* Ein Abschnitt: mittig auf 7,8 s auffüllen, Modell rechnen lassen, Mitte wieder ausschneiden (wie apply.py von Demucs) */
async function runChunk(data, n, offset) {
  const len = Math.min(SEG, n - offset), start = offset - Math.floor((SEG - len) / 2);
  const x = new Float32Array(2 * SEG);
  for (let c = 0; c < 2; c++) for (let t = 0; t < SEG; t++) { const k = start + t; if (k >= 0 && k < n) x[c * SEG + t] = data[c * n + k]; }
  const feeds = {}; feeds[session.inputNames[0]] = new ort.Tensor('float32', x, [1, 2, SEG]);
  const r = await session.run(feeds), out = r[session.outputNames[0]], d = await out.getData(), L = out.dims[3];
  const res = new Float32Array(SOURCES.length * 2 * len), off = offset - start;
  for (let s = 0; s < SOURCES.length; s++) for (let c = 0; c < 2; c++) res.set(d.subarray((s * 2 + c) * L + off, (s * 2 + c) * L + off + len), (s * 2 + c) * len);
  out.dispose && out.dispose();
  return { data: res, len };
}

async function separate(ch, kbps, res) {
  const L = ch[0], R = ch[1] || ch[0], n = L.length;
  // Normalisieren wie im Original (Mittelwert/Standardabweichung des Mono-Signals)
  let sum = 0, sq = 0; for (let i = 0; i < n; i++) { const m = (L[i] + R[i]) / 2; sum += m; sq += m * m; }
  const mean = sum / n, std = Math.sqrt(Math.max(1e-10, sq / n - mean * mean)) || 1;
  const data = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) { data[i] = (L[i] - mean) / std; data[n + i] = (R[i] - mean) / std; }

  const S = SOURCES.length, seg = SEG, stride = Math.floor(0.75 * seg);
  const weight = new Float32Array(seg);
  for (let i = 0; i < Math.floor(seg / 2) + 1; i++) weight[i] = i + 1;
  for (let i = Math.floor(seg / 2) + 1; i < seg; i++) weight[i] = seg - i;
  const wmax = weight.reduce((a, b) => Math.max(a, b)); for (let i = 0; i < seg; i++) weight[i] /= wmax;

  // Laufende Puffer: nur ein Abschnitt pro Spur im Speicher, fertige Teile gehen sofort in den MP3-Kodierer
  const acc = []; for (let s = 0; s < S; s++) acc.push([new Float32Array(seg), new Float32Array(seg)]);
  const wsum = new Float32Array(seg);
  const enc = [], outs = [];
  for (let s = 0; s < S; s++) {
    const e = await WasmMediaEncoder.createEncoder('audio/mpeg', BASE + 'mp3.wasm');
    e.configure({ sampleRate: 44100, channels: 2, bitrate: kbps || 128 });
    enc.push(e); outs.push([]);
  }
  // Die zuletzt kodierten Samples je Spur merken: damit setzt ein neuer Kodierer nach einer Unterbrechung genau an der letzten vollständigen MP3-Stelle an
  const H = 16384, hist = []; for (let s = 0; s < S; s++) hist.push([new Float32Array(H), new Float32Array(H)]);
  const remember = (s, c, x) => { const h = hist[s][c]; if (x.length >= H) h.set(x.subarray(x.length - H)); else { h.copyWithin(0, x.length); h.set(x, H - x.length); } };
  const emit = (count) => {
    for (let s = 0; s < S; s++) {
      const l = new Float32Array(count), r = new Float32Array(count);
      for (let t = 0; t < count; t++) {
        const w = wsum[t] || 1;
        l[t] = Math.max(-1, Math.min(1, acc[s][0][t] / w * std + mean));
        r[t] = Math.max(-1, Math.min(1, acc[s][1][t] / w * std + mean));
      }
      outs[s].push(enc[s].encode([l, r]).slice()); remember(s, 0, l); remember(s, 1, r);
      acc[s][0].copyWithin(0, count); acc[s][0].fill(0, seg - count);
      acc[s][1].copyWithin(0, count); acc[s][1].fill(0, seg - count);
    }
    wsum.copyWithin(0, count); wsum.fill(0, seg - count);
  };

  const total = Math.ceil(n / stride), t0 = Date.now(), keep = seg - stride;
  let offset = 0, k = 0;
  // Fortsetzen nach Unterbrechung: Stand des letzten fertigen Abschnitts übernehmen
  if (res && res.k > 0 && res.k < total) {
    k = res.k; offset = k * stride;
    for (let s = 0; s < S; s++) for (let c = 0; c < 2; c++) acc[s][c].set(res.tail[s * 2 + c].subarray(0, keep));
    wsum.set(res.wsum.subarray(0, keep));
    // Stück zwischen letzter vollständiger MP3-Stelle (P) und Abschnittsende (E) noch einmal kodieren
    const E = k * stride, back = res.hist && res.P != null ? E - res.P : -1;
    if (back > 0 && back <= H) for (let s = 0; s < S; s++) {
      outs[s].push(enc[s].encode([res.hist[s * 2].slice(H - back), res.hist[s * 2 + 1].slice(H - back)]).slice());
      for (let c = 0; c < 2; c++) hist[s][c].set(res.hist[s * 2 + c]);
    }
  }
  let mark = outs.map(() => 0);
  say('split', k / total * 100);
  while (offset < n) {
    const out = await runChunk(data, n, offset);
    const len = out.len, d = out.data;
    for (let s = 0; s < S; s++) for (let c = 0; c < 2; c++) {
      const a = acc[s][c], base = (s * 2 + c) * len;
      for (let t = 0; t < len; t++) a[t] += weight[t] * d[base + t];
    }
    for (let t = 0; t < len; t++) wsum[t] += weight[t];
    k++;
    const last = offset + stride >= n;
    emit(last ? n - offset : stride);
    offset += stride;
    say('split', k / total * 100);
    if (offset < n) {
      // Zwischenstand sichern: neue MP3-Stücke + angefangener Überlapp (nur der nicht leere Anfang)
      const pieces = outs.map((o, s) => { const a = o.slice(mark[s]), z = a.reduce((x, y) => x + y.length, 0), u = new Uint8Array(z); let p = 0; a.forEach(b => { u.set(b, p); p += b.length; }); return u; });
      mark = outs.map(o => o.length);
      const tail = []; for (let s = 0; s < S; s++) for (let c = 0; c < 2; c++) tail.push(acc[s][c].slice(0, keep));
      const hs = []; for (let s = 0; s < S; s++) for (let c = 0; c < 2; c++) hs.push(hist[s][c].slice());
      lastCk = { k, tail, wsum: wsum.slice(0, keep), hist: hs };
      postMessage({ type: 'ckpt', id: curId, k, total, pieces, tail, wsum: lastCk.wsum, hist: hs });
    }
  }
  const stems = {};
  for (let s = 0; s < S; s++) {
    outs[s].push(enc[s].finalize().slice());
    const rest = outs[s].slice(mark[s]), size = rest.reduce((a, b) => a + b.length, 0), u = new Uint8Array(size); let o = 0;
    rest.forEach(p => { u.set(p, o); o += p.length; });
    stems[SOURCES[s]] = u;
  }
  return { stems, secs: (Date.now() - t0) / 1000 };
}

onmessage = async (ev) => {
  const m = ev.data; if (!m || m.type !== 'run') return;
  curId = m.id; lastCk = null;
  try {
    if (!ready) ready = init();
    await ready;
    let r;
    try { r = await separate(m.ch, m.kbps, m.resume); }
    catch (e) {
      // Grafikchip (WebGPU) macht Probleme: ohne ihn noch einmal
      if (backend !== 'webgpu') throw e;
      forceWasm = true; try { await session.release(); } catch (er) {} ready = init(); await ready;
      r = await separate(m.ch, m.kbps, lastCk || m.resume);
    }
    const { stems, secs } = r;
    postMessage({ type: 'done', id: m.id, stems, secs, backend }, Object.values(stems).map(u => u.buffer));
  } catch (e) {
    ready = null;
    postMessage({ type: 'error', id: m.id, msg: String(e && e.message || e) });
  }
};
