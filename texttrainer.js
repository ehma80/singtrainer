/* Musiktrainer: Texttrainer („Unsere Lieder“ → Liedtext auswendig lernen)
   Schüler: Lied wählen → Stimme wählen → Abschnitt für Abschnitt (Strophe, Refrain …) Zeile für Zeile abfragen,
   mit immer weniger Hilfe. Am Ende den ganzen Text einsprechen, mit Aufnahme zum Nachhören und selbst Kontrollieren.
   Die Aufnahme bleibt nur im Arbeitsspeicher des Geräts und wird nirgends hingeschickt.
   Lehrkraft (im Lehrkräfte-Bereich): Noten-PDF oder MusicXML hochladen, Text je Stimme wird herausgefiltert
   (textauszug.js), prüfen und verbessern, in ein Übungspaket legen. Geteilt wird wie bisher (Klassen-Code, Link, QR, Datei). */
(function () {
'use strict';
if (!window.MT) return;
const MT = window.MT, $ = s => document.querySelector(s), esc = MT.esc;
const rid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const LKX = () => (window.LK && window.LK.texte) || null;

const css = document.createElement('style');
css.textContent = `
.tt-line{font-size:22px;line-height:1.5;font-weight:700;margin:6px 0}
.tt-cue{font-size:17px;color:var(--mut);margin:4px 0 2px}
.tt-gap{display:inline-block;min-width:1.6em;border-bottom:3px solid var(--acc);color:var(--acc);margin:0 1px;line-height:1.2}
.tt-card{border:2px solid var(--line);border-radius:18px;padding:16px;margin:12px 0;background:var(--card,transparent)}
.tt-sec{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;border:2px solid var(--line);border-radius:14px;margin:8px 0}
.tt-sec b{font-size:18px}.tt-dots{font-size:14px;color:var(--mut)}.tt-dots i{font-style:normal;letter-spacing:3px}
.tt-text p{margin:2px 0;font-size:18px;line-height:1.45}.tt-text h3{margin:14px 0 4px;font-size:15px;text-transform:uppercase;letter-spacing:.5px;color:var(--mut)}
.tt-rec{display:inline-flex;align-items:center;gap:8px}.tt-dot{width:12px;height:12px;border-radius:50%;background:#e5484d;animation:ttp 1s infinite}
@keyframes ttp{50%{opacity:.25}}
.tt-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.tt-tabs button[aria-pressed=true]{background:#7c3aed;color:#fff;border-color:#7c3aed}
textarea.tt-ed{width:100%;min-height:340px;font:16px/1.45 ui-monospace,Menlo,monospace;padding:10px;border-radius:12px;border:2px solid var(--line);background:transparent;color:inherit;box-sizing:border-box}
.tt-chip{display:inline-flex;align-items:center;gap:6px}
`;
document.head.appendChild(css);

/* ---------- Text in Abschnitte und Zeilen ---------- */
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
const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
/* Gleiche Abschnitte (Refrain 3×) nur einmal lernen */
function learnUnits(secs) {
  const units = [];
  secs.forEach(s => {
    const k = hash(norm(s.zeilen.join(' ')));
    const u = units.find(u => u.key === k);
    if (u) { u.n++; return; }
    const same = units.filter(u => u.name === s.name).length;
    units.push({ key: k, name: same ? s.name + ' (' + (same + 1) + '. Fassung)' : s.name, zeilen: s.zeilen, n: 1 });
  });
  return units;
}
function hideLine(line, level, compact) {
  return line.split(/\s+/).map((w, i) => {
    const m = w.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}'’]+)(.*)$/u); if (!m) return esc(w);
    const [, pre, core, post] = m;
    const hide = level >= 2 || i % 2 === 1;
    if (!hide) return esc(w);
    const shown = level >= 3 ? '' : core.charAt(0);
    const wdt = compact ? Math.min(2.2, Math.max(0.9, core.length * 0.25)) : Math.max(1.4, core.length * 0.55);
    return `<span style="white-space:nowrap">${esc(pre)}<span class="tt-gap" style="min-width:${wdt}em">${esc(shown)}</span>${esc(post)}</span>`;
  }).join(' ');
}
const LEVEL_NAME = { 1: 'Lücken', 2: 'Anfangsbuchstaben', 3: 'Ohne Hilfe' };

/* ---------- Unsere Chorlieder: fest eingebaute Liedtexte von der Chor-Seite, mit demselben Passwort wie „Unsere Lieder“ ----------
   Die Chor-Seite legt texte.json.bin ab (AES-GCM, Schlüssel per PBKDF2 aus dem Chor-Passwort, wie die Seite selbst).
   Entschlüsselt wird nur hier im Browser. Auf dem eigenen Gerät wird der Schlüssel gemerkt, auf einem Leihgerät nicht. */
const CHOR_URL = (() => { const a = String((window.EINSTELLUNGEN || {}).liederAdresse || '').trim(); return a ? a.replace(/\/?$/, '/') : ''; })();
// Eigene Bereiche (schule.js): Kollegen mit eigenem Bereich sehen die Chor-Seite nicht – nur ihre eigenen Uploads
const inSpace = () => !!(window.SCHUL && window.SCHUL.space && window.SCHUL.space());
const CU = () => inSpace() ? '' : CHOR_URL;
const CH = { list: null, key: null, state: 'idle', err: '' }, CH_KEY = 'mtChorSchluessel', CH_BLOB = 'mtChorTexte';
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64e = u8 => btoa(String.fromCharCode.apply(null, u8));
async function chorOpen(blob, raw) {
  if (String.fromCharCode.apply(null, blob.slice(0, 5)) !== 'CHOR1') throw new Error('Datei unbekannt');
  const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: blob.slice(21, 33) }, k, blob.slice(33)));
}
/* Passwort für Schüler, das eine Lehrkraft im Lehrkräfte-Bereich festlegt (ohne GitHub):
   Auf dem eigenen Webspace (syncAdresse) liegt unter dem Code „unsere_lieder“ der Chor-Schlüssel, verschlüsselt mit diesem Passwort.
   Der Schlüssel selbst ändert sich nie – wer schon freigeschaltet ist, bleibt es. Das ursprüngliche Passwort der Chor-Seite gilt weiter. */
const ZG_URL = String((window.EINSTELLUNGEN || {}).syncAdresse || '').trim(), ZG_CODE = 'unsere_lieder';
async function pwAes(pw, salt, iter) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter || 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function zugangHolen() {
  if (!ZG_URL) return null;
  try { const r = await fetch(ZG_URL + '?code=' + ZG_CODE + '&t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); const z = j && j.paket && j.paket.zugang; return z && z.wrap ? z : null; } catch (e) { return null; }
}
async function chorRaw(pw, c) { // Schlüssel zum Passwort oder null
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const raw = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: b64d(c.salt), iterations: c.iter || 150000, hash: 'SHA-256' }, base, 256));
  try { await chorOpen(b64d(c.check), raw); return raw; } catch (e) {}
  const z = await zugangHolen(); if (!z) return null;
  try { const k = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(z.iv) }, await pwAes(pw, b64d(z.salt), z.iter), b64d(z.wrap))); await chorOpen(b64d(c.check), k); return k; } catch (e) { return null; }
}
async function chorUnlock(pw) {
  const c = await (await fetch(CHOR_URL + 'crypto.json', { cache: 'no-cache' })).json();
  let raw = await chorRaw(pw, c);
  if (!raw && pw !== pw.trim()) raw = await chorRaw(pw.trim(), c); // Leerzeichen am Ende (z. B. vom Einfügen)
  if (!raw) throw new Error('Das Passwort stimmt nicht. Es ist dasselbe wie auf der Seite „Unsere Lieder“ – bitte nicht das Lehrkräfte-Passwort.');
  CH.key = raw; if (!MT.school()) try { localStorage.setItem(CH_KEY, b64e(raw)); } catch (e) {}
  return raw;
}
// Lehrkräfte-Bereich: neues Schüler-Passwort festlegen. altPw = jedes gültige Passwort (bisheriges oder ursprüngliches)
async function zugangSetzen(altPw, neuPw) {
  if (!ZG_URL) throw new Error('Keine Adresse für den Speicherplatz eingestellt.');
  const raw = await chorUnlock(altPw);
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 150000;
  const wrap = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pwAes(neuPw, salt, iter), raw));
  // Schreibschlüssel für den Webspace: aus dem Chor-Schlüssel abgeleitet – jede Lehrkraft, die ein gültiges Passwort kennt, darf ändern
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...new TextEncoder().encode('mt-zugang:'), ...raw])));
  const key = [...h].map(b => b.toString(16).padStart(2, '0')).join('');
  const r = await fetch(ZG_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: ZG_CODE, key, paket: { stuecke: [], zugang: { v: 1, salt: b64e(salt), iv: b64e(iv), iter, wrap: b64e(wrap) } } }) });
  if (!r.ok) throw new Error(r.status === 409 ? 'Der Speicherplatz gehört zu einem anderen Schlüssel.' : 'Speichern hat nicht geklappt. Bitte Internet prüfen.');
}
const chorHidden = id => !!(window.LK && window.LK.hidden && window.LK.hidden('ctext', id));
async function chorLoad(force) {
  if (!CHOR_URL || CH.state === 'loading' || (CH.list && !force)) return;
  if (inSpace()) { CH.list = []; CH.state = 'ok'; CH.err = ''; return; }
  if (!CH.key) { try { const k = localStorage.getItem(CH_KEY); if (k) CH.key = b64d(k); } catch (e) {} }
  if (!CH.key) { CH.state = 'locked'; return; }
  CH.state = 'loading'; CH.err = '';
  let blob = null;
  try { const r = await fetch(CHOR_URL + 'texte.json.bin', { cache: 'no-cache' }); if (r.status === 404) { CH.list = []; CH.state = 'ok'; return; } if (r.ok) blob = new Uint8Array(await r.arrayBuffer()); } catch (e) {}
  if (blob && !MT.school()) try { localStorage.setItem(CH_BLOB, b64e(blob)); } catch (e) {}
  if (!blob) try { const b = localStorage.getItem(CH_BLOB); if (b) blob = b64d(b); } catch (e) {}
  if (!blob) { CH.state = 'error'; CH.err = 'Die Chorlieder lassen sich gerade nicht laden. Bitte Internet prüfen.'; return; }
  try {
    const j = JSON.parse(new TextDecoder().decode(await chorOpen(blob, CH.key)));
    CH.list = (Array.isArray(j) ? j : []).filter(t => t && t.id && Array.isArray(t.stimmen)).map(t => ({ id: String(t.id).slice(0, 60), titel: String(t.titel || 'Lied').slice(0, 60),
      stimmen: t.stimmen.filter(x => x && typeof x.text === 'string' && x.text.trim()).slice(0, 8).map(x => ({ name: String(x.name || 'Stimme').slice(0, 40), text: x.text.slice(0, 12000) })) })).filter(t => t.stimmen.length);
    CH.state = 'ok';
  } catch (e) { CH.key = null; CH.list = null; try { localStorage.removeItem(CH_KEY); } catch (e2) {} CH.state = 'locked'; CH.err = 'Das Chor-Passwort hat sich geändert. Bitte neu eingeben.'; }
}
const chorSongs = () => (MT.area() === 'sing' && CH.list ? CH.list.filter(t => !chorHidden(t.id)).map(t => ({ key: 'chor_' + t.id, titel: t.titel, stimmen: t.stimmen, chor: true })) : []);
function chorRefresh() { if (MT.view() === 'text' && TT.view === 'list') render(); if (MT.view() === 'home') homeChip(); }

/* ---------- „Unsere Lieder“: einmal das Passwort, dann zwei Module: Üben mit Noten (Chor-Seite) und Texttrainer ---------- */
const keyU = () => CH.key ? b64e(CH.key).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '';
const fromU = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return b64d(s); };
function loadKey() { if (!CH.key) try { const k = localStorage.getItem(CH_KEY); if (k) CH.key = b64d(k); } catch (e) {} return !!CH.key; }
const LV = { err: '', song: '' };
const SC = () => window.SCHUL || null;
const nT = s => (SC() ? SC().norm(s) : String(s || '').toLowerCase());
// Unsere Lieder = Lieder der Chor-Seite + Schul-Bibliothek (Uploads aus der Lehrerverwaltung, gleicher Titel = gleiches Lied)
function lieder() {
  const out = (MT.songList ? MT.songList() : []).map(x => Object.assign({}, x)), sc = SC();
  if (!sc || !loadKey()) return out;
  sc.lieder().forEach(L => {
    if (!((L.melodien && L.melodien.length) || (L.text && L.text.length) || L.audio)) return;
    let o = out.find(x => nT(x.title) === nT(L.titel));
    if (!o) { o = { id: 's_' + L.id, title: L.titel, noten: false, text: '' }; out.push(o); }
    o.schul = L;
    if (L.audio && !o.aufnahme) { o.aufnahme = 's:' + L.audio.id; o.aufTyp = L.audio.typ; }
  });
  return out;
}
const schulNoten = L => !!(L && L.schul && L.schul.melodien && L.schul.melodien.length);
const schulText = L => !!(L && L.schul && L.schul.text && L.schul.text.length);
const schulOrig = L => !!(L && L.schul && Array.isArray(L.schul.orig) && L.schul.orig.length);
/* Original-Notenblatt (Foto/Scan aus der Lehrerverwaltung, Martin 9.12.): Seiten verschlüsselt auf dem Webspace, hier als Bilder */
const ORIGC = {};
function origHTML(L, head) {
  return `<div class="panel" style="margin-top:10px">${head ? `<b>${head}</b>` : ''}<p class="meta" style="margin:4px 0 8px">Mit zwei Fingern vergrößern.</p>${L.schul.orig.map((o, i) => `<div data-tlorig="${esc(o.id)}" data-tltyp="${esc(o.typ || 'image/jpeg')}" data-tlpg="${i + 1}" style="min-height:120px;background:#f3f4f6;border:1px solid var(--line);border-radius:8px;margin:0 0 8px;display:flex;align-items:center;justify-content:center"><span class="meta">Seite ${i + 1} wird geladen …</span></div>`).join('')}</div>`;
}
// Seiten nacheinander laden (spart Speicher am iPhone). Das Format wird an den Bytes erkannt, nicht am gespeicherten Typ.
// Klappt das Bild nicht direkt, wird es neu gezeichnet (kleiner, als JPEG); eine PDF wird mit dem PDF-Leser in Bilder umgewandelt.
const ORIGF = {};
function sniff(u8) {
  const h = (i, s) => s.split('').every((c, k) => u8[i + k] === c.charCodeAt(0));
  if (u8[0] === 0xFF && u8[1] === 0xD8) return 'image/jpeg';
  if (u8[0] === 0x89 && h(1, 'PNG')) return 'image/png';
  if (h(0, '%PDF')) return 'application/pdf';
  if (h(0, 'GIF8')) return 'image/gif';
  if (h(0, 'RIFF') && h(8, 'WEBP')) return 'image/webp';
  if (h(4, 'ftyp')) return /^(heic|heix|hevc|mif1|msf1)$/.test(String.fromCharCode.apply(null, u8.subarray(8, 12))) ? 'image/heic' : 'image/avif';
  return '';
}
const imgOk = url => new Promise(ok => { const im = new Image(); im.onload = () => ok(im.naturalWidth > 0 ? im : null); im.onerror = () => ok(null); im.src = url; });
async function redraw(blob) {
  let bm = null; try { bm = await createImageBitmap(blob); } catch (e) {}
  let src = bm, url = '';
  if (!bm) { url = URL.createObjectURL(blob); src = await imgOk(url); if (!src) { URL.revokeObjectURL(url); return null; } }
  const w = src.width || src.naturalWidth, hh = src.height || src.naturalHeight, sc = Math.min(1, 1800 / Math.max(w, hh)), c = document.createElement('canvas');
  c.width = Math.round(w * sc); c.height = Math.round(hh * sc);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
  if (bm && bm.close) bm.close(); if (url) URL.revokeObjectURL(url);
  const out = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85)); c.width = c.height = 0;
  return out;
}
async function origUrls(id, typ) {
  if (ORIGC[id]) return ORIGC[id];
  const raw = await SC().getAudio('lieder', id, typ), u8 = new Uint8Array(await raw.arrayBuffer()), kind = sniff(u8);
  if (kind === 'application/pdf') { // PDF: Seiten als Bilder
    await new Promise((ok, no) => { if (window.Notenleser) return ok(); const sc = document.createElement('script'); sc.src = 'notenleser.js'; sc.onload = ok; sc.onerror = () => no(new Error('Der PDF-Leser konnte nicht geladen werden. Bitte Internet prüfen.')); document.head.appendChild(sc); });
    const r = await window.Notenleser.renderPages(u8, { base: new URL('lib/mupdf/', location.href).href, max: 12 }), urls = [];
    for (const pg of r.pages) { const b = await redraw(new Blob([pg], { type: 'image/jpeg' })) || new Blob([pg], { type: 'image/jpeg' }); urls.push(URL.createObjectURL(b)); }
    return (ORIGC[id] = urls);
  }
  const blob = new Blob([u8], { type: kind || typ || 'image/jpeg' });
  let url = URL.createObjectURL(blob);
  if (!(await imgOk(url))) { // z. B. sehr große Seite oder Format, das Safari so nicht öffnet: neu zeichnen
    URL.revokeObjectURL(url); url = '';
    const b = await redraw(blob).catch(() => null);
    if (b) { url = URL.createObjectURL(b); if (!(await imgOk(url))) { URL.revokeObjectURL(url); url = ''; } }
  }
  if (!u8.length) { ORIGF[id] = 'leer'; throw new Error('leer'); }
  if (!url) { ORIGF[id] = (kind ? kind.split('/')[1].toUpperCase() : 'unbekannt') + ', ' + Math.round(u8.length / 1024) + ' KB'; throw new Error('show'); }
  return (ORIGC[id] = [url]);
}
async function origFill(v) {
  const boxes = [...v.querySelectorAll('div[data-tlorig]')];
  for (const box of boxes) {
    const id = box.dataset.tlorig, pg = box.dataset.tlpg, fail = msg => { box.style.display = 'block'; box.style.minHeight = '0'; box.style.padding = '10px'; box.innerHTML = ''; box.appendChild(Object.assign(document.createElement('p'), { className: 'ferr', textContent: msg || 'Das Notenblatt konnte nicht geladen werden.' })); };
    try {
      const urls = await origUrls(id, box.dataset.tltyp);
      if (!box.isConnected) return; // Seite inzwischen verlassen
      const ims = urls.map((u, k) => { const im = new Image(); im.alt = 'Notenblatt Seite ' + pg + (urls.length > 1 ? '.' + (k + 1) : ''); im.src = u; im.style.cssText = 'display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:8px;margin:0 0 8px;background:#fff'; return im; });
      box.replaceWith(...ims);
    } catch (e) { console.warn(e); if (box.isConnected) fail(e.message === 'leer' ? 'Seite ' + pg + ' wurde leer gespeichert. Bitte die Lehrkraft, das Notenblatt im Lehrkräfte-Bereich noch einmal zu scannen und in „Singen“ zu übernehmen.' : e.message === 'show' ? 'Seite ' + pg + ' lässt sich auf diesem Gerät nicht anzeigen (' + ORIGF[id] + ').' : e.message); }
  }
}
/* Anhören & Mitsingen (Martin 11.12.): sobald es Noten gibt, immer beides anbieten.
   Chor-Seite: #<lied> öffnet die Stimmwahl („🎤 Ich singe“), &modus=hoeren gleich „Nur zuhören“. Ohne Chor-Seite: in der App üben. */
const notenId = L => L.noten ? encodeURIComponent(L.id) : schulNoten(L) ? 'schul_' + encodeURIComponent(L.schul.id) : '';
const chorHref = (L, modus) => CU() && notenId(L) ? CU() + '#' + notenId(L) + (modus ? '&modus=' + modus : '') + '&k=' + keyU() : '';
function singRow(L, hoeren) {
  const hasN = !!(L.noten || schulNoten(L)); if (!hasN && !(hoeren && L.aufnahme)) return '';
  const b = (id, href, txt, cls) => href ? `<a class="btn ${cls}" id="${id}" href="${esc(href)}" style="text-decoration:none">${txt}</a>` : `<button class="btn ${cls}" id="${id}" type="button">${txt}</button>`;
  let h = '<div class="row" style="flex-wrap:wrap;gap:8px;margin:0 0 4px">';
  if (hoeren) h += L.aufnahme ? b('tlSgHoer', '', '🎧 Anhören', 'primary') : b('tlSgHoer', chorHref(L, 'hoeren'), '🎧 Anhören', 'primary');
  if (hasN) h += b('tlSgSing', chorHref(L), '🎤 Mitsingen', 'primary');
  h += '</div><p class="meta" style="margin:2px 0 0">' + (hoeren ? (L.aufnahme ? '„Anhören“ spielt die Aufnahme. ' : '„Anhören“ spielt alle Stimmen aus den Noten. ') : '') + (hasN ? '„Mitsingen“: deine Stimme wählen – sie ist stumm, du singst sie selbst, auch langsamer.' : '') + '</p>';
  if (hasN && !CU() && LV.sgPick && L.schul.melodien.length > 1) h += '<div class="panel" style="margin-top:8px"><b>Welche Stimme?</b><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">' + L.schul.melodien.map((m, i) => `<button class="btn small" data-tlsg="${i}" type="button">${esc(m.stimme || m.t || 'Stimme ' + (i + 1))}</button>`).join('') + '</div></div>';
  return h;
}
function singBind(v, L, rerender) {
  const inApp = () => { aufStop(); if (L.schul.melodien.length === 1) return MT.practice('schul_' + L.schul.id + '_0'); LV.sgPick = !LV.sgPick; rerender(); };
  const hr = $('#tlSgHoer'); if (hr && hr.tagName === 'BUTTON') hr.onclick = () => { if (L.aufnahme) { aufStop(); LV.orig = ''; LV.play = L.id; renderLieder(); window.scrollTo(0, 0); } else inApp(); };
  const sg = $('#tlSgSing'); if (sg && sg.tagName === 'BUTTON') sg.onclick = inApp;
  v.querySelectorAll('[data-tlsg]').forEach(b => b.onclick = () => { LV.sgPick = false; MT.practice('schul_' + L.schul.id + '_' + b.dataset.tlsg); });
}
function renderOrig(v) {
  const L = lieder().find(x => x.id === LV.orig);
  if (!L || !schulOrig(L)) { LV.orig = ''; return renderLieder(); }
  let h = '<button class="btn small ghost back" id="tlOrigBack" type="button">← ' + esc(L.title) + '</button><h1>📄 ' + esc(L.title) + '</h1><p class="lead">Das Original-Notenblatt deiner Lehrkraft – zum Mitlesen und Mitsingen.</p>';
  h += singRow(L, true);
  v.innerHTML = h + origHTML(L);
  $('#tlOrigBack').onclick = () => { LV.song = L.id; LV.orig = ''; renderLieder(); window.scrollTo(0, 0); };
  singBind(v, L, () => renderOrig(v));
  origFill(v);
}
function schulLoad(force) { const sc = SC(); if (!sc || !loadKey()) return Promise.resolve(); return sc.load('lieder', force).then(() => { if (MT.view() === 'lieder') renderLieder(); if (MT.view() === 'text' && TT.view === 'list') render(); homeChip(); }).catch(e => console.warn(e)); }
// Texttrainer direkt bei einem Chorlied öffnen
async function openChorText(id, key) {
  if (!key && !CH.list) await chorLoad(true);
  const s = songs().find(x => x.key === (key || 'chor_' + id));
  TT.preview = null;
  if (!s) { TT.view = 'list'; MT.show('text'); return; }
  TT.key = s.key; const p = prog(TT.key);
  TT.voice = s.stimmen.length === 1 ? 0 : s.stimmen.findIndex(x => x.name === p.v);
  TT.view = TT.voice >= 0 ? 'over' : 'voice'; MT.show('text'); window.scrollTo(0, 0);
}
/* Aufnahme anhören: die Chor-Seite legt aufnahmen/<id>.bin ab (verschlüsselt wie die Noten) */
const AUF = { url: '', id: '', err: '', busy: false, rate: 1, hl: '' }; // hl: Stimme, die beim Mitlesen farbig mitläuft ('' = keine)
async function aufLoad(L) {
  if (AUF.id === L.aufnahme && (AUF.url || AUF.busy)) return;
  if (AUF.url) URL.revokeObjectURL(AUF.url);
  Object.assign(AUF, { url: '', id: L.aufnahme, err: '', busy: true });
  try {
    let blob;
    if (L.aufnahme.startsWith('s:')) blob = await SC().getAudio('lieder', L.aufnahme.slice(2), L.aufTyp);
    else {
      const r = await fetch(CHOR_URL + 'aufnahmen/' + encodeURIComponent(L.aufnahme) + '.bin', { cache: 'no-cache' });
      if (!r.ok) throw new Error('Die Aufnahme ist noch nicht da. Bitte später noch einmal versuchen.');
      blob = new Blob([await chorOpen(new Uint8Array(await r.arrayBuffer()), CH.key)], { type: L.aufTyp || 'audio/mpeg' });
    }
    if (AUF.id === L.aufnahme) AUF.url = URL.createObjectURL(blob);
  } catch (e) { AUF.err = e && e.name === 'OperationError' ? 'Die Aufnahme passt nicht zum Passwort. Bitte das Passwort neu eingeben.' : (e.message || 'Das hat nicht geklappt. Bitte Internet prüfen.'); }
  AUF.busy = false;
  if (MT.view() === 'lieder' && LV.play === L.id) renderLieder();
}
function renderAufnahme(v) {
  const L = lieder().find(x => x.id === LV.play);
  if (!L || !L.aufnahme) { LV.play = ''; return renderLieder(); }
  let h = '<button class="btn small ghost back" id="tlAufBack" type="button">← Unsere Lieder</button><h1>🎧 ' + esc(L.title) + '</h1><p class="lead">Die Aufnahme zum Anhören. Du kannst sie auch langsamer stellen – die Tonhöhe bleibt gleich.</p>';
  if (AUF.id !== L.aufnahme || AUF.busy) h += '<div class="panel"><p class="meta" style="margin:0">Lade Aufnahme …</p></div>';
  else if (AUF.err) h += '<div class="panel"><p class="ferr" style="margin:0">' + esc(AUF.err) + '</p></div>';
  else h += `<div class="panel"><div id="tlAudioBox"></div>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:10px;align-items:center"><span class="meta">Tempo:</span>${[0.7, 0.8, 0.9, 1].map(r => `<button class="btn small${AUF.rate === r ? ' primary' : ''}" data-tlrate="${r}" type="button">${Math.round(r * 100)} %</button>`).join('')}</div></div>`;
  // Zuhören und in den Noten mitlesen: Chor-Seite öffnet das Lied gleich mit der Aufnahme, die Noten laufen mit
  const mit = CU() && (L.noten ? encodeURIComponent(L.id) : schulNoten(L) ? 'schul_' + encodeURIComponent(L.schul.id) : '');
  // Stimmen des Lieds (ohne Klavier/Begleitung): eine davon kann beim Mitlesen farbig mitlaufen (Martin)
  const PIANO = /piano|klavier|pno\b|keyboard|begleitung|orgel|organ|gitarre|guitar/i;
  const vs = mit ? [...new Set((L.noten && Array.isArray(L.voices) ? L.voices : schulNoten(L) ? L.schul.melodien.map(m => m.stimme || String(m.t || '').split(' – ').slice(1).join(' – ')) : []).map(x => String(x || '').trim()).filter(x => x && !PIANO.test(x)))] : [];
  if (AUF.hl && !vs.includes(AUF.hl)) AUF.hl = '';
  if (mit) {
    const go = `<a class="btn small primary" id="tlMitGo" style="flex-shrink:0;text-decoration:none" href="${esc(CU() + '#' + mit + '&modus=orig' + (AUF.hl ? '&stimme=' + encodeURIComponent(AUF.hl) : '') + '&k=' + keyU())}">Öffnen</a>`;
    h += `<div class="tt-sec" style="border-color:#0e9f6e;margin-top:10px;display:block"><div class="row" style="justify-content:space-between;align-items:center;gap:10px"><div><b>📖 Zuhören und in den Noten mitlesen</b><div class="tt-dots">Die Aufnahme läuft, die Noten blättern automatisch mit.</div></div>${vs.length > 1 ? '' : go}</div>`
      + (vs.length > 1 ? `<div style="margin-top:10px"><span class="meta">🖍️ Soll eine Stimme in den Noten farbig mitlaufen? Wenn ja, welche?</span><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px"><button class="btn small${AUF.hl ? '' : ' primary'}" data-tlhl="" type="button">Keine</button>${vs.map(x => `<button class="btn small${AUF.hl === x ? ' primary' : ''}" data-tlhl="${esc(x)}" type="button">${esc(x)}</button>`).join('')}</div><div class="row" style="justify-content:flex-end;margin-top:10px">${go}</div></div>` : '') + '</div>';
  }
  if (L.noten || schulNoten(L)) h += '<div style="margin-top:10px">' + singRow(L, false) + '</div>';
  if (schulOrig(L)) h += origHTML(L, '📄 Original-Notenblatt zum Mitlesen');
  if (L.noten || L.text || schulNoten(L) || schulText(L)) h += '<p style="margin-top:14px"><a href="#" id="tlAufSong">Mehr zu „' + esc(L.title) + '“: Noten und Texttrainer</a></p>';
  v.innerHTML = h;
  $('#tlAufBack').onclick = () => { aufStop(); LV.play = ''; renderLieder(); window.scrollTo(0, 0); };
  const sg = $('#tlAufSong'); if (sg) sg.onclick = e => { e.preventDefault(); aufStop(); LV.song = L.id; LV.play = ''; renderLieder(); window.scrollTo(0, 0); };
  let a = null; const box = $('#tlAudioBox');
  if (box) {
    if (!AUF.el) { AUF.el = document.createElement('audio'); AUF.el.controls = true; AUF.el.preload = 'auto'; AUF.el.style.width = '100%'; }
    a = AUF.el; if (a.src !== AUF.url) a.src = AUF.url;
    a.preservesPitch = true; a.webkitPreservesPitch = true; a.playbackRate = AUF.rate; box.appendChild(a);
  }
  v.querySelectorAll('[data-tlhl]').forEach(b => b.onclick = () => {
    AUF.hl = b.dataset.tlhl; v.querySelectorAll('[data-tlhl]').forEach(x => x.classList.toggle('primary', x.dataset.tlhl === AUF.hl));
    const go = $('#tlMitGo'); if (go) go.href = CU() + '#' + mit + '&modus=orig' + (AUF.hl ? '&stimme=' + encodeURIComponent(AUF.hl) : '') + '&k=' + keyU();
  });
  singBind(v, L, () => renderAufnahme(v));
  v.querySelectorAll('[data-tlrate]').forEach(b => b.onclick = () => { AUF.rate = +b.dataset.tlrate; if (a) a.playbackRate = AUF.rate; v.querySelectorAll('[data-tlrate]').forEach(x => x.classList.toggle('primary', +x.dataset.tlrate === AUF.rate)); });
  if (AUF.id !== L.aufnahme || (!AUF.url && !AUF.err && !AUF.busy)) aufLoad(L);
  origFill(v);
}
function aufStop() { if (AUF.el) AUF.el.pause(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) aufStop(); });
window.addEventListener('mt-hush', aufStop);
function renderLieder() {
  const v = $('#v-lieder'); if (!v) return;
  const L = LV.song ? lieder().find(x => x.id === LV.song) : null;
  const KT = window.KONTO;
  if (KT && KT.aktiv() && !KT.sichtbar('lieder')) {
    v.innerHTML = '<button class="btn small ghost back" id="tlBack" type="button">← Menü</button><h1>🎵 Unsere Lieder</h1><p class="lead">Unsere Chorstücke gibt es nur mit Anmeldung. Deinen Benutzernamen und Code bekommst du von deiner Lehrkraft.</p>' + KT.loginHTML();
    $('#tlBack').onclick = () => { MT.show('home'); window.scrollTo(0, 0); };
    KT.bindLogin(v, () => { renderLieder(); schulLoad(true); }); return;
  }
  if (LV.play && loadKey()) return renderAufnahme(v);
  if (LV.orig && loadKey()) return renderOrig(v);
  let h = '<button class="btn small ghost back" id="tlBack" type="button">← Menü</button><h1>🎵 ' + (L ? esc(L.title) : 'Unsere Lieder') + '</h1>';
  if (!loadKey()) {
    h += `<p class="lead">Unsere Chorstücke sind mit einem Passwort geschützt. Gib es einmal ein – danach wählst du, ob du mit Noten übst oder im Texttrainer den Liedtext lernst.</p>
      <div class="panel"><form class="row" id="tlForm" style="align-items:center"><input type="text" id="tlPw" name="mt-chor-zugang" data-lpignore="true" data-1p-ignore class="pwdots" placeholder="Passwort von „Unsere Lieder“" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" style="flex:1;min-width:160px;max-width:280px"><button class="btn primary" id="tlGo" type="submit">Öffnen</button></form>${LV.err ? `<p class="ferr">${esc(LV.err)}</p>` : ''}${MT.school() ? '' : '<p class="meta" style="margin:8px 0 0">Das Passwort wird auf diesem Gerät gemerkt.</p>'}<details class="help" style="margin-top:8px"><summary>Passwort vergessen?</summary><p class="meta" style="margin:6px 0 0">Schreibe deiner Lehrkraft. Lehrkräfte finden das Passwort im Lehrkräfte-Bereich.</p></details></div>`;
  } else {
    const k = keyU(), tile = (id, color, title, text, href) => (href ? `<a class="tt-sec" style="text-decoration:none;color:inherit;border-color:${color}" href="${esc(href)}">` : `<button class="tt-sec" id="${id}" type="button" style="text-align:left;background:transparent;color:inherit;font:inherit;border-color:${color};width:100%">`) + `<div><b>${title}</b><div class="tt-dots">${text}</div></div><span class="btn small primary" style="flex-shrink:0">Öffnen</span>` + (href ? '</a>' : '</button>');
    const noten = '🎵 Üben mit Noten', ntxt = 'Jede Stimme mit Text vorgesungen, „Ich singe“ zum Mitsingen, Tempo langsamer stellen.', ttxt = 'Den Liedtext deiner Stimme auswendig lernen: Zeile für Zeile, Strophe für Strophe.';
    const mitAuf = lieder().filter(x => x.aufnahme);
    const auf = (L ? L.aufnahme : mitAuf.length) ? tile('tlAuf', '#c2410c', '🎧 Aufnahme anhören', L ? 'Das Lied so hören, wie wir es singen – auch langsamer.' : 'Unsere Lieder so hören, wie wir sie singen – auch langsamer.') : '';
    h += '<p class="lead">Wähle, wie du üben möchtest.</p><div class="plist">';
    if (L) {
      if (L.noten) h += tile('', '#0e9f6e', noten, ntxt, CU() + '#' + encodeURIComponent(L.id) + '&k=' + k);
      else if (schulNoten(L)) h += CU() ? tile('', '#0e9f6e', noten, ntxt, CU() + '#schul_' + encodeURIComponent(L.schul.id) + '&k=' + k) : tile('tlSNoten', '#0e9f6e', noten, 'Die Melodie hören, mitsingen und dich aufnehmen.');
      if (schulOrig(L)) h += tile('tlOrig', '#b45309', '📄 Original-Notenblatt', 'Die Noten so, wie sie auf dem Blatt stehen – zum Mitlesen und Mitsingen.');
      if (L.text || schulText(L)) h += tile('tlText', '#7c3aed', '📝 Texttrainer', ttxt);
      h += auf;
      h += '</div>';
      if (LV.voices && schulNoten(L) && L.schul.melodien.length > 1) h += '<div class="panel" id="tlSnPick" style="margin-top:10px"><b>Welche Stimme?</b><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">' + L.schul.melodien.map((m, i) => `<button class="btn small" data-tlsn="${i}" type="button">${esc(m.stimme || m.t || 'Stimme ' + (i + 1))}</button>`).join('') + '</div></div>';
      h += '<p style="margin-top:14px"><a href="#" id="tlAll">Alle Lieder</a></p>';
    } else {
      const ls = lieder();
      h += tile('', '#0e9f6e', noten, ntxt, CU() + '#k=' + k) + tile('tlText', '#7c3aed', '📝 Texttrainer', ttxt) + auf + '</div>';
      if (LV.pick && mitAuf.length > 1) h += '<div class="panel" id="tlAufPick" style="margin-top:10px"><b>Welche Aufnahme?</b><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">' + mitAuf.map(x => `<button class="btn small" data-tlauf="${esc(x.id)}" type="button">🎧 ${esc(x.title)}</button>`).join('') + '</div></div>';
      if (ls.length) h += '<h2 style="margin-top:16px">Lieder</h2><div class="row" style="flex-wrap:wrap;gap:6px">' + ls.map(x => `<button class="btn small" data-tllied="${esc(x.id)}" type="button">${esc(x.title)}</button>`).join('') + '</div>';
    }
  }
  v.innerHTML = h;
  $('#tlBack').onclick = () => { MT.show('home'); window.scrollTo(0, 0); };
  const f = $('#tlForm'); if (f) f.onsubmit = async e => {
    e.preventDefault(); const b = $('#tlGo'), pw = $('#tlPw').value; if (!pw) return;
    b.disabled = true; b.textContent = 'Prüfe …';
    try { await chorUnlock(pw); LV.err = ''; CH.err = ''; CH.state = 'idle'; CH.list = null; renderLieder(); chorLoad(true).then(() => { chorRefresh(); if (MT.view() === 'lieder') renderLieder(); }); schulLoad(true); }
    catch (err) { LV.err = err.message || 'Das hat nicht geklappt. Bitte Internet prüfen.'; renderLieder(); }
  };
  const sn = $('#tlSNoten'); if (sn) sn.onclick = () => { if (L.schul.melodien.length === 1) return MT.practice('schul_' + L.schul.id + '_0'); LV.voices = !LV.voices; renderLieder(); };
  v.querySelectorAll('[data-tlsn]').forEach(b => b.onclick = () => { LV.voices = false; MT.practice('schul_' + L.schul.id + '_' + b.dataset.tlsn); });
  const t = $('#tlText'); if (t) t.onclick = () => { if (L && L.text) openChorText(L.text); else if (schulText(L)) openChorText('', 'schul_' + L.schul.id); else { TT.preview = null; TT.view = 'list'; MT.show('text'); window.scrollTo(0, 0); } };
  const og = $('#tlOrig'); if (og) og.onclick = () => { LV.orig = L.id; renderLieder(); window.scrollTo(0, 0); };
  const au = $('#tlAuf'); if (au) au.onclick = () => {
    const ls = lieder().filter(x => x.aufnahme);
    if (L || ls.length === 1) { LV.sgPick = false; LV.play = (L || ls[0]).id; renderLieder(); window.scrollTo(0, 0); return; }
    LV.pick = !LV.pick; renderLieder();
  };
  const pk = $('#tlAufPick'); if (pk) pk.querySelectorAll('[data-tlauf]').forEach(b => b.onclick = () => { LV.play = b.dataset.tlauf; LV.pick = false; renderLieder(); window.scrollTo(0, 0); });
  const a = $('#tlAll'); if (a) a.onclick = e => { e.preventDefault(); LV.song = ''; renderLieder(); };
  v.querySelectorAll('[data-tllied]').forEach(b => b.onclick = () => { LV.song = b.dataset.tllied; renderLieder(); window.scrollTo(0, 0); });
}
// Von der Chor-Seite: Musiktrainer-Adresse/#chorkey=… (Schlüssel nur im Fragment) → kein zweites Passwort im Texttrainer
async function takeHashKey() {
  // #ziel=lieder (Zurück-Knopf der Chor-Seite): gleich zu „Unsere Lieder“
  const zl = location.hash.match(/(?:^#|&)ziel=lieder\b/), goLieder = () => { if (MT.P()) { LV.song = ''; LV.play = ''; LV.orig = ''; MT.show('lieder'); window.scrollTo(0, 0); } };
  const m = location.hash.match(/^#chorkey=([A-Za-z0-9_-]{20,})(?:&|$)/);
  if (!m) { if (zl) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} goLieder(); } return; }
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  if (!CHOR_URL) return;
  try {
    const raw = fromU(m[1]), c = await (await fetch(CHOR_URL + 'crypto.json', { cache: 'no-cache' })).json();
    await chorOpen(b64d(c.check), raw);
    CH.key = raw; if (!MT.school()) try { localStorage.setItem(CH_KEY, b64e(raw)); } catch (e) {}
    CH.list = null; CH.state = 'idle'; await chorLoad(true);
    if (zl) goLieder(); else if (MT.P()) { TT.preview = null; TT.view = 'list'; MT.show('text'); } else chorRefresh();
  } catch (e) { console.warn(e); }
}

/* ---------- Liedtexte, die auf dem Gerät sind ---------- */
function songs() {
  const out = [], x = LKX();
  if (TT.preview) out.push(Object.assign({ key: 'vorschau', paket: 'Vorschau' }, TT.preview));
  if (!TT.preview) chorSongs().forEach(t => out.push(t));
  if (!TT.preview && MT.area() === 'sing' && SC() && loadKey()) SC().lieder().forEach(L => { if (L.text && L.text.length && !out.some(o => o.chor && nT(o.titel) === nT(L.titel))) out.push({ key: 'schul_' + L.id, titel: L.titel, stimmen: L.text, chor: true }); });
  if (x) x.received().filter(t => !out.some(o => o.chor && o.titel === t.titel)).forEach(t => out.push(t));
  return out;
}
function prog(key) {
  const P = MT.P(); if (!P) return { s: {} };
  P.tt = P.tt || {}; P.tt[key] = P.tt[key] || { s: {} }; return P.tt[key];
}
const save = () => { if (!TT.preview) MT.save(); };

/* ---------- Aufnahme (nur im Speicher) ---------- */
const REC = { st: null, mr: null, chunks: [], url: '', on: false, t0: 0, timer: 0 };
const canRec = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
async function recStart(onChange) {
  recClear();
  try {
    REC.st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    REC.mr = new MediaRecorder(REC.st); REC.chunks = [];
    REC.mr.ondataavailable = e => { if (e.data && e.data.size) REC.chunks.push(e.data); };
    REC.mr.onstop = () => {
      if (REC.chunks.length) REC.url = URL.createObjectURL(new Blob(REC.chunks, { type: REC.mr.mimeType || 'audio/mp4' }));
      recRelease(); REC.on = false; onChange && onChange();
    };
    REC.mr.start(); REC.on = true; REC.t0 = Date.now();
    clearInterval(REC.timer); REC.timer = setInterval(() => { const el = $('#ttRecT'); if (el) { const s = Math.round((Date.now() - REC.t0) / 1000); el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); } }, 500);
    onChange && onChange();
  } catch (e) { recRelease(); REC.on = false; MT.toast('Das Mikrofon lässt sich nicht öffnen. Bitte in den Einstellungen das Mikrofon für diese Seite erlauben.'); }
}
function recStop() { clearInterval(REC.timer); if (REC.mr && REC.mr.state !== 'inactive') { try { REC.mr.stop(); } catch (e) { recRelease(); } } else recRelease(); }
function recRelease() { if (REC.st) REC.st.getTracks().forEach(t => t.stop()); REC.st = null; }
function recClear() { recStop(); if (REC.url) URL.revokeObjectURL(REC.url); REC.url = ''; REC.on = false; }
function recHTML(label) {
  if (!canRec()) return '<p class="lead" style="font-size:15px">Aufnehmen geht auf diesem Gerät nicht. Sprich den Text einfach laut und vergleiche dann mit dem Text.</p>';
  if (REC.on) return `<div class="row" style="align-items:center"><span class="tt-rec"><span class="tt-dot"></span><b>Aufnahme läuft</b> <span id="ttRecT">0:00</span></span><button class="btn primary" id="ttRecStop" type="button">■ Stopp</button></div>`;
  if (REC.url) return `<audio controls src="${REC.url}" style="width:100%;margin:6px 0"></audio><div class="row"><button class="btn small ghost" id="ttRecGo" type="button">🎤 Nochmal aufnehmen</button></div>`;
  return `<button class="btn primary" id="ttRecGo" type="button">🎤 ${esc(label || 'Aufnahme starten')}</button>`;
}
function bindRec(rerender) {
  const g = $('#ttRecGo'); if (g) g.onclick = () => recStart(rerender);
  const s = $('#ttRecStop'); if (s) s.onclick = () => recStop();
}

/* ---------- Schüler ---------- */
const TT = { view: 'list', key: null, voice: -1, unit: 0, stage: 'read', level: 1, queue: [], open: false, hint: 0, marks: {}, preview: null };
const song = () => songs().find(s => s.key === TT.key);
function render() {
  const v = $('#v-text'); if (!v) return;
  const s = song();
  if (TT.view !== 'list' && !s) TT.view = 'list';
  if (TT.view === 'list') return renderList(v);
  if (TT.voice < 0 || !s.stimmen[TT.voice]) TT.view = 'voice';
  if (TT.view === 'voice') return renderVoice(v, s);
  if (TT.view === 'over' && TT.key !== 'vorschau' && MT.pos) MT.pos('tt', { k: TT.key });
  if (TT.view === 'over') return renderOver(v, s);
  if (TT.view === 'learn') return renderLearn(v, s);
  if (TT.view === 'all') return renderAll(v, s);
}
function head(back, label) { return `<button class="btn small ghost back" id="ttBack" type="button">← ${esc(label)}</button>`; }
function renderList(v) {
  const list = songs();
  let h = TT.preview ? head('ttx', 'Zurück zum Bearbeiten') : head('home', 'Menü');
  h += `<h1>📝 Texttrainer</h1><p class="lead">Lerne den Liedtext deiner Stimme auswendig: Zeile für Zeile, Strophe für Strophe – am Ende sprichst du den ganzen Text ein und hörst dich zur Kontrolle an.</p>`;
  if (list.length) h += '<div class="plist">' + list.map(s => {
    const p = prog(s.key), u = s.stimmen[0] ? learnUnits(parseText((s.stimmen.find(x => x.name === p.v) || s.stimmen[0]).text)) : [];
    const done = u.filter(x => (p.s[x.key] || 0) >= 3).length;
    return `<div class="cust"><div><b>${esc(s.titel)}</b><div class="meta">${s.stimmen.length} ${s.stimmen.length === 1 ? 'Stimme' : 'Stimmen'}${p.v ? ' · ' + esc(p.v) + ' · ' + done + ' von ' + u.length + ' Abschnitten gelernt' : ''}${s.chor ? ' · Unsere Chorlieder' : s.paket && !TT.preview ? ' · aus „' + esc(s.paket) + '“' : ''}</div></div><div class="row"><button class="btn small primary" data-ttsong="${esc(s.key)}" type="button">Lernen</button></div></div>`;
  }).join('') + '</div>';
  if (CU() && !TT.preview && MT.area() === 'sing') {
    if (CH.state === 'locked' || (CH.state === 'idle' && !CH.key)) h += (list.length && !CH.err ? '<details class="panel"><summary><b>🎵 Weitere Chorlieder mit Passwort freischalten</b></summary>' : '<div class="panel"><h2>🎵 Unsere Chorlieder</h2>') + `<p class="lead" style="margin:0 0 10px">Die Liedtexte unserer Chorstücke sind mit dem Passwort von „Unsere Lieder“ geschützt. Einmal eingeben genügt – es ist dasselbe wie bei „Unsere Lieder“.</p>
      <form class="row" id="ttChorForm" style="align-items:center"><input type="text" id="ttChorPw" name="mt-chor-zugang" data-lpignore="true" data-1p-ignore class="pwdots" placeholder="Passwort von „Unsere Lieder“" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" style="flex:1;min-width:160px;max-width:260px"><button class="btn primary" id="ttChorGo" type="submit">Freischalten</button></form>${CH.err ? `<p class="ferr">${esc(CH.err)}</p>` : ''}<details class="help" style="margin-top:8px"><summary>Passwort vergessen?</summary><p class="meta" style="margin:6px 0 0">Schreibe deiner Lehrkraft. Lehrkräfte finden das Passwort im Lehrkräfte-Bereich.</p></details>` + (list.length && !CH.err ? '</details>' : '</div>');
    else if (CH.state === 'loading' || CH.state === 'idle') h += '<p class="lead">Lade Chorlieder …</p>';
    else if (CH.state === 'error') h += `<div class="panel"><p class="lead" style="margin:0 0 8px">${esc(CH.err)}</p><button class="btn small" id="ttChorRetry" type="button">Nochmal versuchen</button></div>`;
  }
  if (!list.length) h += `<div class="panel"><h2>Noch keine Liedtexte</h2><p class="lead" style="margin:0 0 10px">Deine Lehrkraft schickt dir die Liedtexte als Übungspaket – als Klassen-Code, Link, QR-Code oder Datei.</p><button class="btn primary" id="ttPaket" type="button">Paket öffnen</button></div>`;
  v.innerHTML = h;
  const cf = $('#ttChorForm'); if (cf) cf.onsubmit = async e => {
    e.preventDefault(); const b = $('#ttChorGo'), pw = $('#ttChorPw').value; if (!pw) return;
    b.disabled = true; b.textContent = 'Prüfe …';
    try { await chorUnlock(pw); CH.err = ''; CH.state = 'idle'; render(); await chorLoad(true); chorRefresh(); }
    catch (err) { CH.err = err.message || 'Das hat nicht geklappt. Bitte Internet prüfen.'; CH.state = 'locked'; render(); }
  };
  const cr = $('#ttChorRetry'); if (cr) cr.onclick = async () => { CH.state = 'idle'; render(); await chorLoad(true); chorRefresh(); };
  bindBack(TT.preview ? () => MT.show('ttx') : () => MT.show('home'));
  v.querySelectorAll('[data-ttsong]').forEach(b => b.onclick = () => {
    TT.key = b.dataset.ttsong; const s = song(), p = prog(TT.key);
    TT.voice = s.stimmen.length === 1 ? 0 : s.stimmen.findIndex(x => x.name === p.v);
    TT.view = TT.voice >= 0 ? 'over' : 'voice'; render(); window.scrollTo(0, 0);
  });
  const pk = $('#ttPaket'); if (pk) pk.onclick = () => MT.show('lk');
}
function bindBack(fn) { const b = $('#ttBack'); if (b) b.onclick = () => { recClear(); fn(); window.scrollTo(0, 0); }; }
function renderVoice(v, s) {
  v.innerHTML = head('list', 'Alle Lieder') + `<h1>${esc(s.titel)}</h1><h2>Welche Stimme singst du?</h2><div class="plist">` +
    s.stimmen.map((x, i) => `<button class="btn" style="justify-content:flex-start;font-size:20px;padding:16px 18px" data-ttv="${i}" type="button">${esc(x.name)}</button>`).join('') + '</div>';
  bindBack(() => { TT.view = 'list'; render(); });
  v.querySelectorAll('[data-ttv]').forEach(b => b.onclick = () => { TT.voice = +b.dataset.ttv; const p = prog(TT.key); p.v = s.stimmen[TT.voice].name; save(); TT.view = 'over'; render(); window.scrollTo(0, 0); });
}
function renderOver(v, s) {
  const st = s.stimmen[TT.voice], secs = parseText(st.text), units = learnUnits(secs), p = prog(TT.key);
  const done = units.filter(u => (p.s[u.key] || 0) >= 3).length;
  let h = head('list', 'Alle Lieder') + `<h1>${esc(s.titel)}</h1><p class="lead">Stimme: <b>${esc(st.name)}</b>${s.stimmen.length > 1 ? ' · <a href="#" id="ttChV">andere Stimme</a>' : ''}<br>${done} von ${units.length} Abschnitten gelernt.</p>`;
  h += units.map((u, i) => { const l = p.s[u.key] || 0;
    return `<div class="tt-sec"><div><b>${esc(u.name)}</b>${u.n > 1 ? ` <small class="meta">kommt ${u.n}× vor</small>` : ''}<div class="tt-dots"><i>${[1, 2, 3].map(k => k <= l ? '●' : '○').join('')}</i> ${l >= 3 ? '<span style="color:var(--ok);font-weight:800">✓ sitzt</span>' : esc(u.zeilen.length + (u.zeilen.length === 1 ? ' Zeile' : ' Zeilen'))}</div></div>
      <button class="btn small ${l >= 3 ? 'ghost' : 'primary'}" data-ttu="${i}" type="button">${l >= 3 ? 'Wiederholen' : l ? 'Weiter' : 'Lernen'}</button></div>`; }).join('');
  h += `<div class="panel" style="border-color:#7c3aed;margin-top:16px"><h2>🎤 Ganzer Text</h2><p class="lead" style="margin:0 0 10px">Zum Schluss: den ganzen Text ohne Hilfe einsprechen (oder singen), aufnehmen und selbst kontrollieren.${done < units.length ? ' Am besten, wenn alle Abschnitte sitzen.' : ''}</p><button class="btn ${done >= units.length ? 'primary' : ''}" id="ttAll" type="button">Ganzen Text einsprechen</button></div>
    <details style="margin-top:12px"><summary style="font-weight:700;cursor:pointer">Ganzen Text lesen</summary><div class="tt-text">${secs.map(x => `<h3>${esc(x.name)}</h3>` + x.zeilen.map(z => `<p>${esc(z)}</p>`).join('')).join('')}</div></details>`;
  v.innerHTML = h;
  bindBack(() => { TT.view = 'list'; render(); });
  const cv = $('#ttChV'); if (cv) cv.onclick = e => { e.preventDefault(); TT.view = 'voice'; render(); };
  v.querySelectorAll('[data-ttu]').forEach(b => b.onclick = () => {
    TT.unit = +b.dataset.ttu; const l = p.s[units[TT.unit].key] || 0;
    TT.level = l >= 3 ? 1 : Math.max(1, l + (l ? 1 : 0)); TT.stage = l ? 'quiz' : 'read'; startQuiz(units[TT.unit]); TT.view = 'learn'; render(); window.scrollTo(0, 0);
  });
  $('#ttAll').onclick = () => { TT.view = 'all'; TT.hint = 0; TT.marks = {}; recClear(); render(); window.scrollTo(0, 0); };
}
function startQuiz(u) { TT.queue = u.zeilen.map((_, i) => i); TT.open = false; TT.wrong = 0; }
function renderLearn(v, s) {
  const units = learnUnits(parseText(s.stimmen[TT.voice].text)), u = units[TT.unit]; if (!u) { TT.view = 'over'; return render(); }
  const p = prog(TT.key);
  let h = head('over', 'Übersicht') + `<h1>${esc(u.name)}</h1>`;
  if (TT.stage === 'read') {
    h += `<p class="lead">Lies den Abschnitt zwei- bis dreimal laut. Danach fragt dich die App Zeile für Zeile ab.</p><div class="tt-card tt-text">${u.zeilen.map(z => `<p>${esc(z)}</p>`).join('')}</div>
      <button class="btn primary" id="ttGo" type="button">Gelesen – los geht’s</button>`;
    v.innerHTML = h; bindBack(back);
    $('#ttGo').onclick = () => { TT.stage = 'quiz'; TT.level = 1; startQuiz(u); render(); };
    return;
  }
  if (TT.stage === 'quiz') {
    const i = TT.queue[0], total = u.zeilen.length, left = TT.queue.length;
    h += `<div class="row" style="justify-content:space-between;align-items:center"><div class="tt-tabs">${[1, 2, 3].map(k => `<button class="btn small" aria-pressed="${k === TT.level}" data-ttl="${k}" type="button">${k}. ${LEVEL_NAME[k]}</button>`).join('')}</div><span class="meta">Noch ${left} von ${total}</span></div>
      <div class="tt-card"><div class="tt-cue">${i > 0 ? '… ' + esc(u.zeilen[i - 1]) : '▶ Beginn von „' + esc(u.name) + '“'}</div>
      <div class="tt-line">${TT.open ? esc(u.zeilen[i]) : hideLine(u.zeilen[i], TT.level)}</div></div>`;
    h += TT.open ? `<p class="lead" style="margin:6px 0">Hast du die Zeile gewusst?</p><div class="row"><button class="btn primary" id="ttOk" type="button" style="background:var(--ok);border-color:var(--ok)">✓ Gewusst</button><button class="btn" id="ttNo" type="button">✗ Nochmal</button></div>`
      : `<p class="lead" style="margin:6px 0">Sag die Zeile laut – dann aufdecken.</p><button class="btn primary" id="ttOpen" type="button">Aufdecken</button>`;
    v.innerHTML = h; bindBack(back);
    v.querySelectorAll('[data-ttl]').forEach(b => b.onclick = () => { TT.level = +b.dataset.ttl; startQuiz(u); render(); });
    if ($('#ttOpen')) $('#ttOpen').onclick = () => { TT.open = true; render(); };
    if ($('#ttOk')) $('#ttOk').onclick = () => {
      TT.queue.shift(); TT.open = false;
      if (!TT.queue.length) {
        if ((p.s[u.key] || 0) < TT.level) { p.s[u.key] = Math.min(2, TT.level); save(); }
        if (TT.level < 3) { TT.level++; startQuiz(u); MT.toast(`Stark! Jetzt Stufe ${TT.level}: ${LEVEL_NAME[TT.level]}.`); }
        else { TT.stage = 'check'; recClear(); }
      }
      render();
    };
    if ($('#ttNo')) $('#ttNo').onclick = () => { TT.queue.push(TT.queue.shift()); TT.open = false; TT.wrong++; render(); };
    return;
  }
  // Abschluss: ganzer Abschnitt ohne Hilfe, mit Aufnahme
  h += `<p class="lead">Jetzt den ganzen Abschnitt ohne Hilfe. Nimm dich auf, dann deck den Text auf und hör dich zur Kontrolle an.</p>
    <div class="tt-card">${recHTML('Aufnahme starten')}</div>
    <details id="ttShow"${REC.url ? ' open' : ''}><summary style="font-weight:700;cursor:pointer">Text aufdecken</summary><div class="tt-text">${u.zeilen.map(z => `<p>${esc(z)}</p>`).join('')}</div></details>
    <p class="lead" style="margin:12px 0 6px">Saß alles?</p><div class="row"><button class="btn primary" id="ttSitzt" type="button" style="background:var(--ok);border-color:var(--ok)">✓ Sitzt</button><button class="btn" id="ttMore" type="button">Nochmal üben</button></div>`;
  v.innerHTML = h; bindBack(back); bindRec(render);
  $('#ttSitzt').onclick = () => {
    recClear(); const first = (p.s[u.key] || 0) < 3; p.s[u.key] = 3; save();
    if (first && !TT.preview) MT.gain(1, `„${u.name}“ sitzt – +1 Punkt!`); else MT.toast(`„${u.name}“ sitzt!`);
    const next = units.findIndex(x => (p.s[x.key] || 0) < 3);
    if (next >= 0) { TT.unit = next; TT.stage = (p.s[units[next].key] || 0) ? 'quiz' : 'read'; TT.level = Math.max(1, Math.min(3, (p.s[units[next].key] || 0) + 1)); startQuiz(units[next]); }
    else TT.view = 'over';
    render(); window.scrollTo(0, 0);
  };
  $('#ttMore').onclick = () => { recClear(); TT.stage = 'quiz'; TT.level = 2; startQuiz(u); render(); };
  function back() { TT.view = 'over'; render(); }
}
function renderAll(v, s) {
  const secs = parseText(s.stimmen[TT.voice].text), p = prog(TT.key);
  const showText = !!REC.url || TT.peek;
  let h = head('over', 'Übersicht') + `<h1>🎤 Ganzer Text</h1><p class="lead">${esc(s.titel)} · ${esc(s.stimmen[TT.voice].name)}</p>`;
  if (!REC.url) h += `<p class="lead">Sprich oder sing den ganzen Text von Anfang bis Ende. Danach hörst du dich an und vergleichst mit dem Text.</p>
    <div class="row" style="margin:6px 0"><label class="chk"><input type="checkbox" id="ttHint"${TT.hint ? ' checked' : ''}>Anfangsbuchstaben als Hilfe zeigen</label></div>`;
  h += `<div class="tt-card">${recHTML('Aufnahme starten')}</div>`;
  if (TT.hint && !REC.url) h += `<div class="tt-text">${secs.map(x => `<h3>${esc(x.name)}</h3>` + x.zeilen.map(z => `<p>${hideLine(z, 2, true)}</p>`).join('')).join('')}</div>`;
  else if (!REC.url && !REC.on) h += `<div class="tt-text">${secs.map(x => `<h3>${esc(x.name)}</h3><p class="meta">${x.zeilen.length} ${x.zeilen.length === 1 ? "Zeile" : "Zeilen"}</p>`).join('')}</div>`;
  if (REC.url) {
    h += `<h2 style="margin-top:14px">Jetzt vergleichen</h2><p class="lead" style="margin:0 0 6px">Hör dich an und tippe bei jedem Abschnitt an, ob alles richtig war.</p><div class="tt-text">` +
      secs.map((x, i) => `<div class="tt-card" style="padding:10px 14px"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${esc(x.name)}</h3><div class="row">
        <button class="btn small" type="button" data-ttm="${i}|1" aria-pressed="${TT.marks[i] === 1}" style="${TT.marks[i] === 1 ? 'background:var(--ok);color:#fff;border-color:var(--ok)' : ''}">✓ richtig</button>
        <button class="btn small" type="button" data-ttm="${i}|0" aria-pressed="${TT.marks[i] === 0}" style="${TT.marks[i] === 0 ? 'background:var(--acc);color:#fff;border-color:var(--acc)' : ''}">✗ Fehler</button></div></div>` +
        x.zeilen.map(z => `<p>${esc(z)}</p>`).join('') + '</div>').join('') + `</div><button class="btn primary" id="ttFertig" type="button">Fertig</button>`;
  }
  v.innerHTML = h; bindBack(() => { TT.view = 'over'; render(); }); bindRec(render);
  const hc = $('#ttHint'); if (hc) hc.onchange = () => { TT.hint = hc.checked ? 1 : 0; render(); };
  v.querySelectorAll('[data-ttm]').forEach(b => b.onclick = () => { const [i, m] = b.dataset.ttm.split('|').map(Number); TT.marks[i] = m; render(); });
  const f = $('#ttFertig'); if (f) f.onclick = () => {
    const n = secs.length, ok = secs.filter((_, i) => TT.marks[i] === 1).length, miss = secs.filter((_, i) => TT.marks[i] === undefined).length;
    if (miss) return MT.toast(`Bitte noch bei ${miss} ${miss === 1 ? 'Abschnitt' : 'Abschnitten'} antippen, ob alles richtig war.`);
    const units = learnUnits(secs);
    secs.forEach((x, i) => { if (TT.marks[i] === 0) { const u = units.find(u => u.zeilen.join('\n') === x.zeilen.join('\n')); if (u && (p.s[u.key] || 0) >= 3) p.s[u.key] = 2; } });
    p.all = (p.all || 0) + (ok === n ? 1 : 0); save(); recClear();
    if (ok === n) { if (!TT.preview && p.all === 1) MT.gain(2, 'Der ganze Text sitzt – +2 Punkte!'); else MT.toast('Der ganze Text sitzt – super!'); }
    else MT.toast(`${ok} von ${n} Abschnitten richtig. Die anderen übst du am besten nochmal.`);
    TT.view = 'over'; render(); window.scrollTo(0, 0);
  };
}

/* ---------- Lehrkraft: Liedtext holen und bearbeiten ---------- */
const TX = { t: null, pid: '', voice: 0, busy: '', err: '', hinweise: [], tid: null };
const teacherOpen = () => { try { return sessionStorage.getItem('mtLehrkraftOffen') === '1'; } catch (e) { return false; } };
function loadScript(src) { return new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Konnte ' + src + ' nicht laden. Bitte Internet prüfen.')); document.head.appendChild(s); }); }
let MU = null;
async function readFile(f) {
  await loadScript('textauszug.js');
  const name = f.name.toLowerCase();
  if (/\.(musicxml|xml)$/.test(name)) return window.Textauszug.fromMusicXML(await f.text());
  if (/\.mxl$/.test(name)) return window.Textauszug.fromMusicXML(await MT.unzipMxl(await f.arrayBuffer()));
  if (/\.pdf$/.test(name) || f.type === 'application/pdf') {
    if (f.size > 60e6) throw new Error('Diese PDF ist zu groß (über 60 MB).');
    if (!MU) MU = await import(new URL('lib/mupdf/mupdf.js', location.href).href);
    return window.Textauszug.fromPdf(MU, new Uint8Array(await f.arrayBuffer()), { onProgress: (i, n) => { TX.busy = `Lese Seite ${i + 1} von ${n} …`; const b = $('#txBusy'); if (b) b.textContent = TX.busy; } });
  }
  throw new Error('Bitte eine PDF oder MusicXML-Datei wählen.');
}
async function loadFile(f, titel) {
  TX.err = ''; TX.busy = 'Lese die Noten …'; renderEditor();
  try { const r = await readFile(f); TX.t = { id: rid(), titel: (titel || r.titel || f.name.replace(/\.[^.]+$/, '')).slice(0, 60), stimmen: r.stimmen.slice(0, 8).map(s => ({ name: s.name.slice(0, 40), text: s.text.slice(0, 12000) })) }; TX.hinweise = r.hinweise || []; TX.voice = 0; }
  catch (err) { console.warn(err); TX.err = err.message || 'Das hat nicht geklappt.'; }
  TX.busy = ''; if (MT.view() === 'ttx') renderEditor();
}
const schulOk = () => !!(SC() && SC().on() && SC().rawKey('lieder'));
function renderEditor() {
  const v = $('#v-ttx'); if (!v) return;
  if (!teacherOpen()) { v.innerHTML = '<p class="lead">Bitte zuerst den Lehrkräfte-Bereich öffnen.</p><button class="btn primary" id="txLk" type="button">Zum Lehrkräfte-Bereich</button>'; $('#txLk').onclick = () => MT.show('lkt'); return; }
  const x = LKX(), packs = x ? x.packs() : [];
  let h = `<button class="btn small ghost back" id="txBack" type="button">← Lehrkräfte-Bereich</button><h1>📝 Liedtext für den Texttrainer</h1>`;
  if (!TX.t) {
    h += `<p class="lead">Lade die Noten hoch – die App holt den Text für jede Stimme heraus. Danach prüfst und verbesserst du ihn. Alles bleibt auf diesem Gerät, bis du das Paket teilst.</p>
      <div class="panel"><div class="row"><label class="btn primary" for="txFile" tabindex="0">📄 Noten-PDF oder MusicXML wählen</label><button class="btn" id="txType" type="button">✍️ Text selbst eintippen oder einfügen</button></div>
      <input type="file" id="txFile" accept=".pdf,.musicxml,.xml,.mxl,application/pdf" hidden>
      ${TX.busy ? `<p class="lead"><b id="txBusy">${esc(TX.busy)}</b><br><small class="meta">Bei Fotos und Scans dauert das etwa 1–2 Sekunden pro Seite.</small></p>` : ''}${TX.err ? `<p class="ferr">${esc(TX.err)}</p>` : ''}
      <details class="help"><summary>Welche Noten gehen?</summary><ul><li><b>MusicXML</b> aus jedem Notenprogramm (Dorico, MuseScore, Sibelius …) – am genauesten</li><li>PDF aus einem Notenprogramm, z. B. Sibelius</li><li>Mit dem <b>iPhone gescannte Noten</b> (Dateien-App → „Dokumente scannen“), wenn das iPhone den Text mitgelesen hat. Lesefehler kannst du danach verbessern.</li><li>Nicht: reine Bilder ohne Text. Dann den Text einfach eintippen oder einfügen.</li></ul></details></div>`;
    v.innerHTML = h;
    $('#txBack').onclick = () => MT.show('lkt');
    $('#txType').onclick = () => { TX.t = { id: rid(), titel: '', stimmen: [{ name: 'Alle Stimmen', text: '[Strophe 1]\n\n[Refrain]\n' }] }; TX.voice = 0; TX.hinweise = []; renderEditor(); };
    $('#txFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) loadFile(f); };
    return;
  }
  const t = TX.t, cur = t.stimmen[TX.voice] || t.stimmen[0];
  h += `<div class="panel"><div class="form"><label>Titel des Lieds <input type="text" id="txTitel" maxlength="60" value="${esc(t.titel)}" placeholder="z. B. Die Gedanken sind frei"></label></div>
    ${TX.hinweise.length ? `<p class="lead" style="font-size:15px;color:var(--warn)">${TX.hinweise.map(esc).join('<br>')}</p>` : ''}
    <p class="lead" style="font-size:15px;margin:10px 0 4px"><b>So geht’s:</b> Jede Zeile wird einzeln abgefragt. Abschnitte stehen in eckigen Klammern, z. B. <code>[Strophe 1]</code> oder <code>[Refrain]</code>. Bitte Lesefehler verbessern und Zeilen löschen, die nicht gesungen werden.</p>
    <div class="tt-tabs">${t.stimmen.map((s, i) => `<button class="btn small" type="button" aria-pressed="${i === TX.voice}" data-txv="${i}">${esc(s.name || 'Stimme ' + (i + 1))}</button>`).join('')}<button class="btn small ghost" type="button" id="txAdd">+ Stimme</button></div>
    <div class="form"><label>Name der Stimme <input type="text" id="txName" maxlength="40" value="${esc(cur.name)}" placeholder="z. B. 1. Stimme oder Sopran"></label></div>
    <textarea class="tt-ed" id="txText" spellcheck="true" lang="de">${esc(cur.text)}</textarea>
    <div class="row" style="margin-top:8px">${t.stimmen.length > 1 ? `<label class="tt-chip meta">Text übernehmen von <select id="txCopy"><option value="">–</option>${t.stimmen.map((s, i) => i === TX.voice ? '' : `<option value="${i}">${esc(s.name)}</option>`).join('')}</select></label><button class="btn small ghost" id="txDel" type="button">Stimme löschen</button>` : ''}</div>
    <p class="meta" id="txInfo" style="margin:6px 0 0"></p></div>
    <div class="panel"><h2>Speichern</h2><div class="form"><label>Wohin? <select id="txPack">${schulOk() ? `<option value="__schul"${!TX.pid ? ' selected' : ''}>🎵 Unsere Lieder – alle Schüler, ohne Klassen-Code</option>` : ''}${packs.map(p => `<option value="${esc(p.id)}"${p.id === TX.pid ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}<option value=""${!TX.pid && !schulOk() ? ' selected' : ''}>Neues Paket anlegen</option></select></label></div>
    <p class="meta" style="margin:4px 0 10px">Das Paket teilst du danach wie gewohnt mit Klassen-Code, Link, QR-Code oder Datei. Die Schüler finden den Text unter „Unsere Lieder“ → „Texttrainer“.</p>
    <div class="row"><button class="btn primary" id="txSave" type="button">Speichern</button><button class="btn" id="txTry" type="button">▶ Als Schüler ausprobieren</button><button class="btn ghost" id="txCancel" type="button">Verwerfen</button></div></div>`;
  v.innerHTML = h;
  const sync = () => { t.titel = $('#txTitel').value.trim(); cur.name = $('#txName').value.trim() || cur.name; cur.text = $('#txText').value; };
  const info = () => { const secs = parseText($('#txText').value); $('#txInfo').textContent = secs.length ? `${secs.length} ${secs.length === 1 ? 'Abschnitt' : 'Abschnitte'}, ${secs.reduce((a, s) => a + s.zeilen.length, 0)} Zeilen: ${secs.map(s => s.name).join(' · ')}` : 'Noch kein Text.'; };
  info(); $('#txText').oninput = info;
  $('#txBack').onclick = () => { sync(); MT.show('lkt'); };
  v.querySelectorAll('[data-txv]').forEach(b => b.onclick = () => { sync(); TX.voice = +b.dataset.txv; renderEditor(); });
  $('#txAdd').onclick = () => { sync(); if (t.stimmen.length >= 8) return MT.toast('Höchstens 8 Stimmen.'); t.stimmen.push({ name: 'Stimme ' + (t.stimmen.length + 1), text: cur.text }); TX.voice = t.stimmen.length - 1; renderEditor(); };
  const del = $('#txDel'); if (del) del.onclick = () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Wirklich löschen?'; return; } t.stimmen.splice(TX.voice, 1); TX.voice = 0; renderEditor(); };
  const cp = $('#txCopy'); if (cp) cp.onchange = () => { if (cp.value === '') return; $('#txText').value = t.stimmen[+cp.value].text; info(); };
  $('#txName').oninput = () => { const b = v.querySelector(`[data-txv="${TX.voice}"]`); if (b) b.textContent = $('#txName').value || 'Stimme'; };
  const check = () => {
    sync(); if (!t.titel) { MT.toast('Bitte einen Titel eintragen.'); $('#txTitel').focus(); return false; }
    const empty = t.stimmen.filter(s => !parseText(s.text).length); if (empty.length) { MT.toast(`Bei „${empty[0].name}“ steht noch kein Text.`); return false; }
    return true;
  };
  $('#txSave').onclick = () => {
    if (!check()) return;
    if ($('#txPack').value === '__schul') { const b = $('#txSave'); b.disabled = true; b.textContent = 'Speichere …';
      SC().setText(t.titel, t.stimmen.map(s => ({ name: s.name.slice(0, 40), text: s.text.slice(0, 12000) }))).then(() => { MT.toast('Gespeichert – die Schüler finden den Text jetzt unter „Unsere Lieder“.'); TX.t = null; TX.hinweise = []; MT.show('lkt'); })
        .catch(e => { MT.toast(e.message); b.disabled = false; b.textContent = 'Speichern'; }); return; }
    try { const pid = x.save($('#txPack').value, { id: t.id, titel: t.titel, stimmen: t.stimmen.map(s => ({ name: s.name.slice(0, 40), text: s.text.slice(0, 12000) })) }); MT.toast('Gespeichert – jetzt das Paket teilen.'); TX.t = null; TX.hinweise = []; x.openPack(pid); }
    catch (e) { MT.toast(e.message); }
  };
  $('#txTry').onclick = () => { if (!check()) return; TT.preview = { titel: t.titel, stimmen: t.stimmen.map(s => ({ name: s.name, text: s.text })) }; TT.key = 'vorschau'; TT.voice = t.stimmen.length === 1 ? 0 : -1; TT.view = TT.voice >= 0 ? 'over' : 'voice'; MT.P() && MT.P().tt && delete MT.P().tt.vorschau; MT.show('text'); };
  $('#txCancel').onclick = () => { const b = $('#txCancel'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich verwerfen?'; return; } TX.t = null; TX.hinweise = []; renderEditor(); };
}

/* ---------- Einbindung ---------- */
function homeChip() {
  const ar = MT.area(), n = songs().filter(s => s.key !== 'vorschau').length;
document.querySelectorAll('.ttChip').forEach(el => { el.hidden = ar !== 'sing'; const sm = el.querySelector('small'); if (sm) sm.textContent = n ? n + (n === 1 ? ' Liedtext' : ' Liedtexte') : 'Liedtext lernen'; });
  // Kachel „Unsere Lieder“: angemeldet oder schon freigeschaltet → kein Passwort-Hinweis mehr
  const K = window.KONTO && window.KONTO.aktiv() ? window.KONTO : null, open = !!CH.key || (K && K.sichtbar('lieder') && !!K.me());
  const lock = document.getElementById('songsLock'), tx = document.getElementById('songsTxt');
  if (lock) { lock.hidden = open; lock.textContent = K ? '🔑 Mit Anmeldung' : 'Mit Passwort'; }
  if (tx) tx.textContent = 'Unsere Chorstücke: tippe auf ein Lied. ' + (open ? 'Dann wählst du' : K ? 'Nach der Anmeldung wählst du' : 'Nach dem Passwort wählst du') + ': mit Noten üben (jede Stimme vorgesungen, zum Mitsingen), im Texttrainer den Liedtext auswendig lernen oder die Aufnahme anhören.';
}
/* Weitermachen (Martin 9.12.): zuletzt geübtes Lied */
if (MT.resume) MT.resume.text = () => { const p = MT.posGet && MT.posGet('tt'); if (!p || !p.k || TT.view !== 'list' || TT.preview) return null;
  const s = songs().find(x => x.key === p.k); if (!s) return null;
  return { l: 'Texttrainer – ' + s.titel, go() { TT.key = s.key; const pr = prog(TT.key); TT.voice = s.stimmen.length === 1 ? 0 : s.stimmen.findIndex(x => x.name === pr.v); TT.view = TT.voice >= 0 ? 'over' : 'voice'; render(); window.scrollTo(0, 0); }, nl: 'Nein, zur Liederliste' }; };
window.TEXTT = {
  show(v) {
    if (v !== 'text') recClear();
    if (v !== 'lieder') aufStop();
    if (v === 'text') { if (!TT.preview || TT.key !== 'vorschau') { if (TT.view !== 'list' && !song()) TT.view = 'list'; } render(); if (!CH.list && CH.state !== 'loading') chorLoad().then(chorRefresh); }
    else if (TT.preview && v !== 'ttx') { TT.preview = null; if (MT.P() && MT.P().tt) delete MT.P().tt.vorschau; if (TT.key === 'vorschau') { TT.key = null; TT.view = 'list'; } }
    if (v === 'ttx') renderEditor();
    if (v === 'lieder') { LV.err = ''; LV.voices = false; renderLieder(); schulLoad(); if (CH.key && !CH.list) chorLoad().then(() => { if (MT.view() === 'lieder') renderLieder(); }); }
    if (v === 'home') { homeChip(); if (!CH.list && MT.area() === 'sing') chorLoad().then(chorRefresh); }
  },
  // für den Lehrkräfte-Bereich: fest eingebaute Chorlieder im Texttrainer (null = noch nicht freigeschaltet)
  openLied(id) { LV.song = id || ''; LV.play = ''; LV.orig = ''; MT.show('lieder'); window.scrollTo(0, 0); },
  // Lehrkräfte-Bereich: Passwort prüfen (und dabei den Texttrainer auf diesem Gerät freischalten)
  async checkPw(pw) { try { await chorUnlock(pw); CH.list = null; CH.state = 'idle'; chorLoad(true).then(chorRefresh); schulLoad(true); return true; } catch (e) { if (/stimmt nicht/.test(e.message)) return false; throw e; } },
  setPw: (alt, neu) => zugangSetzen(alt, neu),
  // Schul-Bibliothek (schule.js): Schlüssel von „Unsere Lieder“
  rawKey: () => (loadKey() ? CH.key : null),
  // Anmeldung (konten.js): Schlüssel aus dem persönlichen Zugang setzen bzw. beim Abmelden vergessen
  setKey(raw) { CH.key = raw; if (!MT.school()) try { localStorage.setItem(CH_KEY, b64e(raw)); } catch (e) {} CH.list = null; CH.state = 'idle'; chorLoad(true).then(chorRefresh); },
  forgetKey() { CH.key = null; CH.list = null; CH.state = 'locked'; try { localStorage.removeItem(CH_KEY); localStorage.removeItem(CH_BLOB); } catch (e) {} },
  // Band-Bereich nutzt dasselbe Passwort wie „Unsere Lieder“
  hasPw: () => !!CHOR_URL,
  unlocked: () => { if (CH.key) return true; try { return !!localStorage.getItem(CH_KEY); } catch (e) { return false; } },
  canSetPw: () => !!ZG_URL && !!CHOR_URL,
  chorFull: () => CH.list ? JSON.parse(JSON.stringify(CH.list)) : null,
  chorList: () => CH.list ? CH.list.map(t => ({ id: t.id, titel: t.titel, stimmen: t.stimmen.map(x => x.name) })) : null,
  chorLoad: () => chorLoad(),
  refresh() { if (MT.view() === 'text') render(); homeChip(); },
  edit(opt) { // aus dem Lehrkräfte-Bereich: neuer Text oder vorhandenen bearbeiten
    opt = opt || {}; TX.pid = opt.pid || ''; TX.err = ''; TX.busy = ''; TX.hinweise = []; TX.voice = 0;
    TX.t = opt.text ? JSON.parse(JSON.stringify(opt.text)) : null; MT.show('ttx');
  },
  fromFile(opt) { // aus dem Noten-Upload: „Liedtext auch in den Texttrainer laden“
    TX.pid = opt.pid || ''; TX.t = null; TX.hinweise = []; TX.voice = 0; MT.show('ttx'); loadFile(opt.file, opt.titel);
  },
  parseText
};
{ const el = $('#songsMain'); if (el) el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); LV.song = ''; LV.play = ''; LV.orig = ''; MT.show('lieder'); window.scrollTo(0, 0); }); }
takeHashKey(); window.addEventListener('hashchange', takeHashKey);
document.querySelectorAll('.ttChip').forEach(el => el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); TT.preview = null; TT.view = 'list'; MT.show('text'); }));
if (MT.view() === 'home') { homeChip(); if (MT.area && MT.area() === 'sing') chorLoad().then(chorRefresh); }
})();
