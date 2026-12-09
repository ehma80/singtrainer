#!/usr/bin/env bash
# Baut das Nachbau-Paket für andere Schulen aus dem aktuellen Stand des Repos.
#   dist/musiktrainer-nachbau.zip  – komplettes Paket zum ersten Einrichten
#   dist/musiktrainer-update.zip   – dasselbe ohne einstellungen.js (zum Aktualisieren, Anpassungen bleiben)
# Entfernt alles, was nur zu Martins Seite gehört (Domain, Weiterleitungen, Screenshots).
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD
OUT="$ROOT/dist"; WORK="$(mktemp -d)"; PKG="$WORK/paket"
rm -rf "$OUT"; mkdir -p "$OUT" "$PKG"

# 1) Alle Dateien aus Git, außer den persönlichen bzw. internen
git ls-files | grep -vE '^(\.gitignore|CNAME|README\.md|einstellungen\.js|u_[^/]*\.png|datenschutz\.html|\.github/.*|nachbau/.*|leer/.*|dist/.*)$' \
  | while IFS= read -r f; do mkdir -p "$PKG/$(dirname "$f")"; cp "$f" "$PKG/$f"; done

# 2) Neutrale Vorlagen dazu
cp nachbau/vorlage/einstellungen.js nachbau/vorlage/README.md nachbau/vorlage/LIZENZ.txt "$PKG/"
# Anleitung ganz oben ins Paket (ANLEITUNG.html + ANLEITUNG.pdf), Bilder im Ordner anleitung/bilder
mkdir -p "$PKG/anleitung"; cp -r nachbau/anleitung/bilder "$PKG/anleitung/"
sed 's#src="bilder/#src="anleitung/bilder/#g' nachbau/anleitung/index.html > "$PKG/ANLEITUNG.html"
CHROME="${CHROME:-$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)}"
if [ -n "$CHROME" ]; then
  "$CHROME" --headless --no-sandbox --disable-gpu --no-pdf-header-footer --print-to-pdf="$PKG/ANLEITUNG.pdf" "file://$PKG/ANLEITUNG.html" >/dev/null 2>&1 || true
fi
[ -s "$PKG/ANLEITUNG.pdf" ] || { echo "FEHLER: ANLEITUNG.pdf konnte nicht erstellt werden (Chrome fehlt?)" >&2; exit 1; }
touch "$PKG/.nojekyll"
STAND="$(git log -1 --format=%cd --date=format:'%d.%m.%Y')"
# Stand steht unten in der README.md (eigene VERSION.txt wäre Datei Nr. 101 – Browser-Upload schafft nur 100)
printf '\n---\nMusiktrainer – Nachbau-Paket, Stand: %s (Version %s)\n' "$STAND" "$(git rev-parse --short HEAD)" >> "$PKG/README.md"

# 3) Sicherheitsprüfung: nichts von Martins Domain/Konto darf drin sein
if grep -rIlE 'grammarbox' "$PKG"; then echo "FEHLER: Persönliche Adressen im Paket (siehe oben)" >&2; exit 1; fi
for f in CNAME .github; do [ ! -e "$PKG/$f" ] || { echo "FEHLER: $f im Paket" >&2; exit 1; }; done
[ -f "$PKG/index.html" ] && [ -f "$PKG/einstellungen.js" ] || { echo "FEHLER: index.html/einstellungen.js fehlt" >&2; exit 1; }
# Unsere Lieder müssen im Paket leer sein (Martin): keine Noten, keine Liedtexte, keine Adresse einer Chor-Seite
grep -qE "liederAdresse: *''" "$PKG/einstellungen.js" && grep -qE "syncAdresse: *''" "$PKG/einstellungen.js" \
  || { echo "FEHLER: liederAdresse/syncAdresse in der Vorlage einstellungen.js müssen leer sein" >&2; exit 1; }
BAD=$(find "$PKG" -type f \( -iname '*.pdf' -o -iname '*.xml' -o -iname '*.mxl' -o -iname '*.musicxml' -o -iname '*.mid' -o -iname '*.enc' -o -iname '*.pkenc' \
  -o -iname '*.liedtext.json' -o -iname 'texte.json*' -o -iname 'titles.json' -o -iname 'texttitles.json' -o -iname 'library.json*' \) ! -path "$PKG/ANLEITUNG.pdf")
[ -z "$BAD" ] || { echo "$BAD"; echo "FEHLER: Noten oder Liedtexte im Paket (siehe oben)" >&2; exit 1; }
# Titel unserer Lieder dürfen nirgends im Paket stehen (Liste von der eigenen Chor-Seite, falls erreichbar)
LIEDER="$(sed -nE "s/^ *liederAdresse: *'([^']+)'.*/\1/p" einstellungen.js | head -1)"
if [ -n "$LIEDER" ]; then
  TITEL="$( { curl -fsSL "${LIEDER%/}/titles.json" || true; curl -fsSL "${LIEDER%/}/texttitles.json" || true; } | python3 -c 'import sys,json,re
for chunk in re.split(r"(?<=\])\s*(?=\[)", sys.stdin.read().strip() or "[]"):
    for x in json.loads(chunk or "[]"): print(x.get("title") or x.get("titel") or "")' 2>/dev/null || true)"
  if [ -z "$TITEL" ]; then echo "Hinweis: Titelliste der Chor-Seite nicht erreichbar, Titelprüfung übersprungen" >&2; fi
  while IFS= read -r t; do [ ${#t} -ge 4 ] || continue
    if grep -rIilF --exclude=ANLEITUNG.pdf -- "$t" "$PKG"; then echo "FEHLER: Titel „$t“ aus Unsere Lieder steht im Paket (siehe oben)" >&2; exit 1; fi
  done <<< "$TITEL"
fi
N=$(find "$PKG" -type f | wc -l); [ "$N" -le 100 ] || { echo "FEHLER: $N Dateien – GitHub-Upload im Browser schafft nur 100" >&2; exit 1; }

# 4) ZIPs (ohne Oberordner: Entpacken legt automatisch einen Ordner an)
(cd "$PKG" && zip -qr -X "$OUT/musiktrainer-nachbau.zip" .)
(cd "$PKG" && zip -qr -X "$OUT/musiktrainer-update.zip" . -x 'einstellungen.js')
echo "Fertig: $N Dateien, Stand $STAND"; ls -lh "$OUT"
rm -rf "$WORK"
