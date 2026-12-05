/* Band: KI-Stimmtrennung im Browser (Web Worker, type: module).
   Modell: Hybrid Transformer Demucs v4 (Meta, github.com/facebookresearch/demucs) in der ONNX-Fassung von
   github.com/bakkot/demucs-js (MIT). Gewichte als fp16 in zwei Teilen, werden hier zu fp32 aufgefaltet.
   MP3-Kodierung: wasm-media-encoders (MIT, LAME LGPL).
   Nachrichten: {type:'run', id, ch:[Float32Array L, R], sr, kbps} → {type:'progress', id, phase, pct} …
                {type:'done', id, stems:{name: Uint8Array mp3}, secs} oder {type:'error', id, msg} */
import { TensorChunk, applyInference } from './demucs/apply.js';
import './WasmMediaEncoder.min.js';

const BASE = self.location.href.replace(/[^/]*$/, '');
const SOURCES = ['drums', 'bass', 'other', 'vocals'];
let ready = null, ort, session, curId = null, backend = 'wasm', forceWasm = false;

const say = (phase, pct) => postMessage({ type: 'progress', id: curId, phase, pct: Math.round(pct || 0), backend });

async function fetchBytes(url, onPart) {
  const r = await fetch(url); if (!r.ok) throw new Error('Konnte das KI-Modell nicht laden (' + r.status + ').');
  const total = +r.headers.get('content-length') || 0;
  if (!r.body || !total) { const b = new Uint8Array(await r.arrayBuffer()); onPart && onPart(b.length, b.length); return b; }
  const rd = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onPart && onPart(got, total); }
  const out = new Uint8Array(got); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; }); return out;
}

/* fp16 → fp32 (Halbgenauigkeit, IEEE 754) */
function halfToFloat(u16, f32) {
  const tab = new Float32Array(65536);
  for (let h = 0; h < 65536; h++) {
    const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023;
    tab[h] = e === 0 ? s * m * 5.960464477539063e-8 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * Math.pow(2, e - 15);
  }
  for (let i = 0; i < u16.length; i++) f32[i] = tab[u16[i]];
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
  const files = ['htdemucs.graph.onnx', 'htdemucs.w16.0', 'htdemucs.w16.1'], sizes = [6.4e6, 42e6, 42e6], all = sizes.reduce((a, b) => a + b);
  const got = []; let before = 0;
  for (let i = 0; i < files.length; i++) {
    got.push(await fetchBytes(BASE + files[i], (g) => say('load', (before + g) / all * 100)));
    before += sizes[i];
  }
  const w16 = got[1].length + got[2].length, u8 = new Uint8Array(w16); u8.set(got[1], 0); u8.set(got[2], got[1].length);
  got[1] = got[2] = null;
  const f32 = new Float32Array(w16 / 2); halfToFloat(new Uint16Array(u8.buffer), f32);
  say('load', 100);
  const opt = { executionProviders: [backend], graphOptimizationLevel: 'all', externalData: [{ path: 'htdemucs.data', data: new Uint8Array(f32.buffer) }] };
  try { session = await ort.InferenceSession.create(got[0], opt); }
  catch (e) {
    if (backend !== 'webgpu') throw e;
    backend = 'wasm'; ort = await import(BASE + '../omr/ort.wasm.min.mjs'); ort.env.wasm.wasmPaths = BASE + '../omr/';
    session = await ort.InferenceSession.create(got[0], { ...opt, executionProviders: ['wasm'] });
  }
}

const model = {
  sources: SOURCES, audioChannels: 2, samplerate: 44100, segment: 7.8,
  validLength(n) { const t = Math.floor(this.segment * this.samplerate); if (t < n) throw new Error('Abschnitt zu lang'); return t; },
  async forward(mix, magspec) {
    const feeds = {}; feeds[session.inputNames[0]] = new ort.Tensor('float32', mix.data, mix.shape);
    feeds[session.inputNames[1]] = new ort.Tensor('float32', magspec.data, magspec.shape);
    const r = await session.run(feeds), a = r[session.outputNames[0]], b = r[session.outputNames[1]];
    const out = { outX: { data: await a.getData(), shape: a.dims }, outXt: { data: await b.getData(), shape: b.dims } };
    a.dispose && a.dispose(); b.dispose && b.dispose();
    return out;
  },
};

async function separate(ch, kbps) {
  const L = ch[0], R = ch[1] || ch[0], n = L.length;
  // Normalisieren wie im Original (Mittelwert/Standardabweichung des Mono-Signals)
  let sum = 0, sq = 0; for (let i = 0; i < n; i++) { const m = (L[i] + R[i]) / 2; sum += m; sq += m * m; }
  const mean = sum / n, std = Math.sqrt(Math.max(1e-10, sq / n - mean * mean)) || 1;
  const data = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) { data[i] = (L[i] - mean) / std; data[n + i] = (R[i] - mean) / std; }
  const mix = { data, shape: [1, 2, n] };

  const S = SOURCES.length, seg = Math.floor(model.samplerate * model.segment), stride = Math.floor(0.75 * seg);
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
  const emit = (count) => {
    for (let s = 0; s < S; s++) {
      const l = new Float32Array(count), r = new Float32Array(count);
      for (let t = 0; t < count; t++) {
        const w = wsum[t] || 1;
        l[t] = Math.max(-1, Math.min(1, acc[s][0][t] / w * std + mean));
        r[t] = Math.max(-1, Math.min(1, acc[s][1][t] / w * std + mean));
      }
      outs[s].push(enc[s].encode([l, r]).slice());
      acc[s][0].copyWithin(0, count); acc[s][0].fill(0, seg - count);
      acc[s][1].copyWithin(0, count); acc[s][1].fill(0, seg - count);
    }
    wsum.copyWithin(0, count); wsum.fill(0, seg - count);
  };

  const total = Math.ceil(n / stride), t0 = Date.now();
  let offset = 0, k = 0;
  say('split', 0);
  while (offset < n) {
    const out = await applyInference(model, new TensorChunk(mix, offset, seg));
    const len = out.shape[out.shape.length - 1], d = out.data;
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
  }
  const stems = {};
  for (let s = 0; s < S; s++) {
    outs[s].push(enc[s].finalize().slice());
    const size = outs[s].reduce((a, b) => a + b.length, 0), u = new Uint8Array(size); let o = 0;
    outs[s].forEach(p => { u.set(p, o); o += p.length; });
    stems[SOURCES[s]] = u;
  }
  return { stems, secs: (Date.now() - t0) / 1000 };
}

onmessage = async (ev) => {
  const m = ev.data; if (!m || m.type !== 'run') return;
  curId = m.id;
  try {
    if (!ready) ready = init();
    await ready;
    let r;
    try { r = await separate(m.ch, m.kbps); }
    catch (e) {
      // Grafikchip (WebGPU) macht Probleme: ohne ihn noch einmal
      if (backend !== 'webgpu') throw e;
      forceWasm = true; try { await session.release(); } catch (er) {} ready = init(); await ready;
      r = await separate(m.ch, m.kbps);
    }
    const { stems, secs } = r;
    postMessage({ type: 'done', id: m.id, stems, secs, backend }, Object.values(stems).map(u => u.buffer));
  } catch (e) {
    ready = null;
    postMessage({ type: 'error', id: m.id, msg: String(e && e.message || e) });
  }
};
