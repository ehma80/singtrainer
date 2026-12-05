/* Foto-Scan für den Notenspieler: erkennt Noten auf einem Bild mit homr (github.com/liebharc/homr, AGPL-3.0).
   Läuft als Web Worker (type: module): Python (Pyodide) für die Bildverarbeitung, onnxruntime-web für die KI-Modelle.
   Nachrichten: {type:'run', id, bytes} → {type:'progress', id, text} … {type:'done', id, xml, systems, ocr} oder {type:'error', id, msg} */
const BASE = self.location.href.replace(/[^/]*$/, ''), PYO = BASE + '../pyodide/';
let ready = null, ort, seg, enc, dec, decIn, curId = null;

function say(text) { postMessage({ type: 'progress', id: curId, text }); }
self.omrProgress = t => say(String(t));

// Große Dateien liegen in Teilen unter 25 MB (Grenze beim Hochladen auf GitHub im Browser)
async function fetchParts(urls, label) {
  const parts = []; for (let i = 0; i < urls.length; i++) parts.push(await fetchBytes(urls[i], label));
  if (parts.length === 1) return parts[0];
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; }); return out;
}
async function fetchBytes(url, label) {
  const r = await fetch(url); if (!r.ok) throw new Error('Konnte ' + label + ' nicht laden (' + r.status + ').');
  const total = +r.headers.get('content-length') || 0;
  if (!r.body || !total) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(), parts = []; let got = 0, last = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length;
    if (got - last > 2e6) { last = got; say('load:' + label + ':' + Math.round(got / total * 100)); } }
  const out = new Uint8Array(got); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; }); return out;
}

// iPhone/iPad: Safari gibt einer Seite nur begrenzt Speicher. Darum die Obergrenze für die KI-Modelle klein halten
// (siehe ort-wasm-simd-threaded.mjs) und den Speicher der Modelle reservieren, bevor Python geladen wird.
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
self.ortMaxPages = IOS ? 16384 : 65536;
async function init() {
  say('load:Programm:0');
  ort = await import(BASE + 'ort.wasm.min.mjs');
  ort.env.wasm.wasmPaths = BASE;
  ort.env.wasm.numThreads = !IOS && self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableMemPattern: false };
  seg = await ort.InferenceSession.create(await fetchBytes(BASE + 'segnet.onnx', 'Modell 1 von 3'), opt);
  enc = await ort.InferenceSession.create(await fetchBytes(BASE + 'encoder.onnx', 'Modell 2 von 3'), opt);
  dec = await ort.InferenceSession.create(await fetchParts([BASE + 'decoder.onnx.0', BASE + 'decoder.onnx.1'], 'Modell 3 von 3'), opt);
  decIn = dec.inputNames.filter(n => n.startsWith('cache_in'));
  const { loadPyodide } = await import(PYO + 'pyodide.mjs');
  const py = await loadPyodide({ indexURL: PYO });
  say('load:Programm:30');
  await py.loadPackage(['numpy', 'opencv-python', 'pillow']);
  say('load:Programm:70');
  py.unpackArchive(await fetchBytes(BASE + 'homr-web.zip', 'Programm'), 'zip', { extractDir: '/omr' });
  py.runPython("import sys; sys.path[:0] = ['/omr', '/omr/_stubs']");
  py.runPython('import web_impl');
  return py;
}

const f32 = (u8, dims) => new ort.Tensor('float32', new Float32Array(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength)), dims);
const toArr = p => { const v = p && p.toJs ? p.toJs() : p; if (p && p.destroy) p.destroy(); return v; };

/* Segmentierung: Klasse je Pixel (argmax über 6 Kanäle) */
self.omrSegnet = async (buf, shape) => {
  const dims = toArr(shape), x = f32(toArr(buf), dims);
  const out = (await seg.run({ input: x })).output, [B, C, H, W] = out.dims, d = out.data, plane = H * W;
  const res = new Uint8Array(B * plane);
  for (let b = 0; b < B; b++) { const o = b * C * plane;
    for (let i = 0; i < plane; i++) { let best = 0, bv = d[o + i]; for (let c = 1; c < C; c++) { const v = d[o + c * plane + i]; if (v > bv) { bv = v; best = c; } } res[b * plane + i] = best; } }
  return res;
};
self.omrEncoder = async (buf, shape) => { const out = (await enc.run({ input: f32(toArr(buf), toArr(shape)) })).output; return { data: new Uint8Array(out.data.buffer, out.data.byteOffset, out.data.byteLength), dims: out.dims }; };
let ctxFull, ctx1, cache;
self.omrDecStart = async (buf, shape) => {
  const dims = toArr(shape), all = f32(toArr(buf), dims);
  ctxFull = all; ctx1 = new ort.Tensor('float32', all.data.slice(0, dims[2]), [1, 1, dims[2]]);
  cache = decIn.map(() => new ort.Tensor('float32', new Float32Array(0), [1, 8, 0, 64]));
};
const NAMES = ['rhythms', 'pitchs', 'lifts', 'articulations', 'slurs'], OUTS = ['out_rhythms', 'out_pitchs', 'out_lifts', 'out_positions', 'out_articulations', 'out_slurs'];
self.omrDecStep = async (tokP, step) => {
  const tok = toArr(tokP), feeds = { context: step === 0 ? ctxFull : ctx1, cache_len: new ort.Tensor('int64', BigInt64Array.from([BigInt(step)]), [1]) };
  NAMES.forEach((n, i) => { feeds[n] = new ort.Tensor('int64', BigInt64Array.from([BigInt(tok[i])]), [1, 1]); });
  decIn.forEach((n, i) => { feeds[n] = cache[i]; });
  const r = await dec.run(feeds);
  cache = decIn.map(n => r[n.replace('cache_in', 'cache_out')]);
  const ids = OUTS.map(k => { const t = r[k], V = t.dims[t.dims.length - 1], d = t.data, o = d.length - V; let bi = 0, bv = d[o]; for (let i = 1; i < V; i++) if (d[o + i] > bv) { bv = d[o + i]; bi = i; } return bi; });
  const a = r.attention;
  return { ids, att: new Uint8Array(a.data.buffer, a.data.byteOffset, a.data.byteLength), attDims: a.dims };
};

onmessage = async e => {
  const m = e.data; if (m.type !== 'run') return;
  curId = m.id;
  try {
    if (!ready) ready = init();
    const py = await ready;
    say('start');
    py.FS.writeFile('/tmp/scan.jpg', m.bytes);
    const res = JSON.parse(await py.runPythonAsync("import web_impl\nawait web_impl.run('/tmp/scan.jpg')"));
    postMessage({ type: 'done', id: m.id, xml: res.xml, systems: res.systems, ocr: res.ocr, mem: { ort: self.ortMemory ? self.ortMemory.buffer.byteLength : 0, py: py._module && py._module.HEAP8 ? py._module.HEAP8.length : 0 } });
  } catch (err) {
    console.warn(err);
    if (String(err).includes('Konnte')) ready = null;
    const msg = String(err && err.message || err);
    postMessage({ type: 'error', id: m.id, msg: /No staffs found|No noteheads/.test(msg) ? 'nostaff' : /out of memory|no available backend|memoryerror|could not allocate|array buffer allocation/i.test(msg) ? 'nomem' : msg.split('\n').slice(-3).join(' ') });
  }
};
