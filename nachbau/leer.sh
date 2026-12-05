#!/usr/bin/env bash
# Baut aus dem Nachbau-Paket die leere Demo-Fassung im Ordner leer/ (online unter <eure Adresse>/leer/).
# Gedacht zum Weitergeben an Kolleginnen und Kollegen: alles leer und zurückgesetzt, keine Noten,
# keine Liedtexte, keine Lieder-/Sync-Adresse (das prüft schon nachbau/bauen.sh).
# Damit sich nichts mit der Haupt-App auf demselben Gerät vermischt:
#   - eigener Gerätespeicher (alle Einträge mit Vorsilbe „leer:“), also eigene Profile, eigenes Lehrkraft-Passwort
#   - eigener Offline-Speicher (Service Worker mit Cache „leer-…“)
#   - lib/ wird nicht doppelt abgelegt, sondern aus ../lib/ geladen
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f dist/musiktrainer-nachbau.zip ] || bash nachbau/bauen.sh >/dev/null
TMP="$(mktemp -d)"; unzip -q dist/musiktrainer-nachbau.zip -d "$TMP"
rm -rf leer; mkdir leer
( cd "$TMP" && find . -type f ! -path './lib/*' ! -path './anleitung/*' ! -path './sync/*' \
    ! -name 'ANLEITUNG.*' ! -name '.gitignore' ! -name 'VERSION.txt' ! -name '.nojekyll' ! -name 'README.md' ! -name 'LIZENZ.txt' -print ) | while IFS= read -r f; do
  mkdir -p "leer/$(dirname "$f")"; cp "$TMP/$f" "leer/$f"; done

# lib/ aus dem Hauptordner nutzen
sed -i -E "s#(['\"\`(])lib/#\1../lib/#g" leer/*.js leer/index.html
# Service Worker: eigener Cache, lib/ liegt eine Ebene höher (Pfad also an der vollen Adresse erkennen)
python3 - leer/sw.js <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
ersatz = [
  ("'musiktrainer-v", "'leer-v"),
  ("k.startsWith('musiktrainer-')", "k.startsWith('leer-')"),
  ("path.startsWith('../lib/')", "u.pathname.includes('/lib/')"),
  ("/^lib\\/omr\\/", "/\\/lib\\/omr\\/"),
  (".test(path);", ".test(u.pathname);"),
]
for alt, neu in ersatz:
    if alt not in s:
        sys.exit("FEHLER: sw.js hat sich geändert – leer.sh anpassen (nicht gefunden: " + alt + ")")
    s = s.replace(alt, neu)
open(p, 'w', encoding='utf-8').write(s)
PY
grep -q "'leer-v" leer/sw.js && grep -q "startsWith('leer-')" leer/sw.js && grep -q "u.pathname.includes('/lib/')" leer/sw.js \
  || { echo "FEHLER: sw.js hat sich geändert – leer.sh anpassen" >&2; exit 1; }
# App-Name auf dem Home-Bildschirm
sed -i -e 's/"name": "Mein Musiktrainer"/"name": "Musiktrainer (leer)"/' -e 's/"short_name": "Musiktrainer"/"short_name": "Musiktrainer leer"/' leer/manifest.webmanifest

# Eigener Gerätespeicher + Hinweis-Leiste, ganz am Anfang der Seite
python3 - leer/index.html <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
shim = """<script>/* Leere Fassung: eigener Speicher auf dem Gerät, getrennt von der Haupt-App */
(function(){var P='leer:',S=Storage.prototype,g=S.getItem,st=S.setItem,r=S.removeItem,k=S.key;
S.getItem=function(x){return g.call(this,P+x)};S.setItem=function(x,v){return st.call(this,P+x,v)};
S.removeItem=function(x){return r.call(this,P+x)};
S.clear=function(){for(var i=this.length-1;i>=0;i--){var n=k.call(this,i);if(n&&n.indexOf(P)===0)r.call(this,n)}}})();
</script>"""
bar = """<div id="leerHinweis" style="background:#1d1d1f;color:#fff;font:14px/1.4 system-ui,sans-serif;padding:8px 14px;text-align:center">Leere Fassung zum Ausprobieren – alles zurückgesetzt, ohne Lieder. <a href="../nachbau/" style="color:#ffb3b3;font-weight:700">Für die eigene Schule einrichten</a></div>"""
assert s.count('<head>') == 1 and '<body' in s
s = s.replace('<head>', '<head>\n' + shim, 1)
i = s.index('<body'); j = s.index('>', i) + 1
s = s[:j] + '\n' + bar + s[j:]
open(p, 'w', encoding='utf-8').write(s)
PY
grep -q "var P='leer:'" leer/index.html || { echo "FEHLER: Speicher-Trennung fehlt" >&2; exit 1; }
if grep -rIlE "grammarbox" leer; then echo "FEHLER: persönliche Adresse in leer/" >&2; exit 1; fi
rm -rf "$TMP"
echo "leer/ fertig: $(find leer -type f | wc -l) Dateien"
