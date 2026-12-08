/* Musiktrainer offline: Die App wird beim ersten Öffnen auf dem Gerät gespeichert und läuft danach auch ohne WLAN.
   App-Dateien: zuerst aus dem Netz (damit Neuerungen sofort ankommen), ohne Netz aus dem Speicher.
   Dateien in lib/ (Flügelklang, QR-Code, PDF-Leser, KI-Modelle) ändern sich nie: direkt aus dem Speicher, sobald einmal geladen.
   Ausnahme: der Programmcode der Foto-Erkennung (../lib/omr/*.js, *.mjs) – zuerst aus dem Netz. */
const CACHE = 'leer-v15';
const CORE = ['./', 'index.html', 'einstellungen.js', 'lehrkraft.js', 'klavier.js', 'gehoer.js', 'klaviertrainer.js', 'schlagzeug.js', 'notenspieler.js', 'texttrainer.js', 'schule.js', 'konten.js', 'fortschritt.js', 'textauszug.js', 'noteneditor.js', 'notenleser.js', 'liedtext.js', 'akkorde.js', 'band.js',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', '../lib/qrcode/qrcode.js'];
const FLUEGEL = ['A1', 'C2', 'Ds2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6', 'Ds6', 'Fs6', 'A6', 'C7'].map(n => '../lib/fluegel/' + n + '.mp3');

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).then(() => { c.addAll(FLUEGEL).catch(() => {}); })).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('leer-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function fromNet(req, ms) {
  return new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error('timeout')), ms);
    fetch(req, { cache: 'no-cache' }).then(r => { clearTimeout(t); ok(r); }, err => { clearTimeout(t); no(err); });
  });
}
async function netFirst(req, nav) {
  const c = await caches.open(CACHE);
  try {
    const r = await fromNet(req, nav ? 5000 : 7000);
    if (r && r.ok && r.type === 'basic') c.put(nav ? 'index.html' : req, r.clone());
    return r;
  } catch (e) {
    const hit = nav ? (await c.match('index.html')) || (await c.match('./')) : await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw e;
  }
}
async function cacheFirst(req) {
  const c = await caches.open(CACHE), hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r && r.ok && r.type === 'basic') c.put(req, r.clone());
  return r;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  const base = new URL(self.registration.scope).pathname, path = u.pathname.slice(base.length);
  if (req.mode === 'navigate') {
    if (path === '' || path === 'index.html') e.respondWith(netFirst(req, true));
    return;
  }
  // Programmteile der Foto-Erkennung (../lib/omr/*.js, *.mjs) bekommen Verbesserungen: zuerst aus dem Netz
  const omrCode = /\/lib\/omr\/[^/]+\.m?js$/.test(u.pathname);
  // KI-Modell der Spurentrennung: speichert die App selbst dauerhaft (übersteht Updates)
  if (/^lib\/band\/[^/]+\.onnx\.\d+$/.test(path)) return;
  if (u.pathname.includes('/lib/') && !omrCode) { if (!req.headers.has('range')) e.respondWith(cacheFirst(req)); return; }
  if (omrCode || /\.(js|png|webmanifest|json)$/.test(path)) e.respondWith(netFirst(req, false));
});
