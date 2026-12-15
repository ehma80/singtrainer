#!/usr/bin/env python3
"""Lädt den Musiktrainer auf den eigenen Webspace (FTP mit Verschlüsselung oder SFTP).

Wird von .github/workflows/webspace.yml bei jeder neuen Version auf main aufgerufen.
Zugangsdaten kommen nur aus GitHub-Secrets (Umgebungsvariablen), nie aus dem Repo:
  WEBSPACE_SERVER     z. B. der FTP-Server aus den Verbindungsdaten des Webhosters
  WEBSPACE_BENUTZER   FTP-Benutzer
  WEBSPACE_PASSWORT   FTP-Passwort
  WEBSPACE_ORDNER     Ordner auf dem Webspace, in den die App kommt (z. B. musik-trainer); "/" = Startordner des FTP-Benutzers
  WEBSPACE_PROTOKOLL  ftps (Standard, FTP mit TLS-Verschlüsselung) oder sftp; ftp (unverschlüsselt) nur zum Testen

Nur geänderte Dateien werden hochgeladen: Auf dem Webspace liegt die Datei „.stand“ mit der zuletzt
hochgeladenen Version (Commit). Fehlt sie, wird alles hochgeladen (beim ersten Mal ca. 300 MB).
index.html und sw.js kommen zuletzt, damit Geräte erst umschalten, wenn alles andere schon da ist.
Ordner wie „daten“ oder „.well-known“ auf dem Webspace werden nie angefasst – gelöscht werden nur
Dateien, die vorher aus diesem Repo hochgeladen wurden und jetzt aus dem Repo verschwunden sind.
"""
import os, subprocess, sys, tempfile

# Was nicht auf den Webspace gehört
AUSLASSEN_ORDNER = ('.github/', 'sync/', 'webspace/', 'dist/')
AUSLASSEN_DATEIEN = {'.gitignore', 'CNAME', 'README.md', '.nojekyll'}
ZULETZT = ('index.html', 'sw.js')   # je Ordner zuletzt hochladen


def git(*a):
    return subprocess.run(('git',) + a, check=True, capture_output=True, text=True).stdout


def gehoert_hoch(p):
    return p and not p.startswith(AUSLASSEN_ORDNER) and p not in AUSLASSEN_DATEIEN


def q(s):
    """Für lftp in doppelte Anführungszeichen setzen."""
    return '"' + s.replace('\\', '\\\\').replace('"', '\\"') + '"'


def lftp(befehle, server, benutzer, protokoll, ordner, fehler_ok=False, still=False):
    kopf = [
        'set cmd:fail-exit ' + ('no' if fehler_ok else 'yes'),
        'set net:max-retries 4', 'set net:reconnect-interval-base 5', 'set net:timeout 60',
        'set ftp:passive-mode yes', 'set sftp:auto-confirm yes',
    ]
    if protokoll == 'ftps':
        kopf += ['set ftp:ssl-force yes', 'set ftp:ssl-protect-data yes', 'set ftp:ssl-protect-list yes']
        url = 'ftp://' + server
    elif protokoll == 'sftp':
        url = 'sftp://' + server
    else:
        kopf += ['set ftp:ssl-allow no']
        url = 'ftp://' + server
    kopf.append('open --env-password -u ' + q(benutzer) + ' ' + q(url))
    if ordner not in ('', '/'):
        kopf += ['mkdir -p -f ' + q(ordner), 'cd ' + q(ordner)]
    with tempfile.NamedTemporaryFile('w', suffix='.lftp', delete=False) as f:
        f.write('\n'.join(kopf + befehle + ['bye']) + '\n')
        skript = f.name
    try:
        r = subprocess.run(['lftp', '-f', skript], capture_output=True, text=True)
    finally:
        os.unlink(skript)
    if not still:
        sys.stdout.write(r.stdout)
    sys.stderr.write(r.stderr)
    if r.returncode and not fehler_ok:
        sys.exit('Hochladen fehlgeschlagen (lftp meldet Fehler, siehe oben).')
    return r


def main():
    server = os.environ.get('WEBSPACE_SERVER', '').strip()
    benutzer = os.environ.get('WEBSPACE_BENUTZER', '').strip()
    ordner = os.environ.get('WEBSPACE_ORDNER', '').strip().rstrip('/') or '/'
    protokoll = (os.environ.get('WEBSPACE_PROTOKOLL', '').strip() or 'ftps').lower()
    os.environ['LFTP_PASSWORD'] = os.environ.get('WEBSPACE_PASSWORT', '')
    if not (server and benutzer and os.environ['LFTP_PASSWORD']):
        print('::notice::Kein Webspace eingetragen (Secrets WEBSPACE_SERVER/BENUTZER/PASSWORT fehlen) – nichts hochgeladen.')
        return
    if protokoll not in ('ftps', 'sftp', 'ftp'):
        sys.exit('WEBSPACE_PROTOKOLL muss ftps, sftp oder ftp sein.')
    neu = git('rev-parse', 'HEAD').strip()
    alles = '--alles' in sys.argv

    # 1. Welche Version liegt schon auf dem Webspace?
    alt = ''
    with tempfile.TemporaryDirectory() as d:
        lftp(['get .stand -o ' + q(os.path.join(d, 'stand'))], server, benutzer, protokoll, ordner, fehler_ok=True)
        try:
            alt = open(os.path.join(d, 'stand')).read().strip()
        except OSError:
            pass
    if alt and subprocess.run(['git', 'cat-file', '-e', alt + '^{commit}'], capture_output=True).returncode:
        print('Version auf dem Webspace (%s) ist hier unbekannt → alles hochladen.' % alt[:7])
        alt = ''
    if alt == neu and not alles:
        print('Webspace ist schon auf dem neuesten Stand (%s).' % neu[:7])
        return

    # 2. Liste der Änderungen
    if alt and not alles:
        hoch, weg = [], []
        teile = git('diff', '--no-renames', '--name-status', '-z', alt, neu).split('\0')
        for art, pfad in zip(teile[0::2], teile[1::2]):
            (weg if art.startswith('D') else hoch).append(pfad)
        htaccess = 'webspace/htaccess' in hoch
        print('Webspace hat %s, neu ist %s.' % (alt[:7], neu[:7]))
    else:
        hoch, weg = git('ls-files', '-z').split('\0'), []
        htaccess = True
        print('Lade alles hoch (Version %s).' % neu[:7])
    hoch = [p for p in hoch if gehoert_hoch(p) and os.path.isfile(p)]
    weg = [p for p in weg if gehoert_hoch(p)]
    hoch.sort(key=lambda p: (os.path.basename(p) in ZULETZT, os.path.basename(p) == 'sw.js', p))

    # 3. Hochladen, danach Größen prüfen (abgebrochene Übertragungen erneut hochladen), erst dann .stand setzen
    groesse = sum(os.path.getsize(p) for p in hoch)
    print('%d Dateien hochladen (%.1f MB), %d löschen.' % (len(hoch), groesse / 1e6, len(weg)))
    befehle = ['put webspace/htaccess -o .htaccess'] if htaccess else []
    befehle += put_befehle(hoch) + ['rm -f ' + q(p) for p in weg]
    lftp(befehle, server, benutzer, protokoll, ordner)
    for runde in range(4):
        falsch = pruefen(hoch, server, benutzer, protokoll, ordner)
        if not falsch:
            break
        if runde == 3:
            sys.exit('Diese Dateien kommen nicht vollständig auf dem Webspace an: ' + ', '.join(falsch))
        print('%d Dateien kamen nicht vollständig an, lade sie erneut hoch: %s' % (len(falsch), ', '.join(falsch[:10])))
        lftp(put_befehle(falsch), server, benutzer, protokoll, ordner)
    with tempfile.TemporaryDirectory() as d:
        stand = os.path.join(d, 'stand')
        with open(stand, 'w') as f:
            f.write(neu + '\n')
        lftp(['put ' + q(stand) + ' -o .stand'], server, benutzer, protokoll, ordner)
    print('Fertig: Webspace ist jetzt auf Version %s.' % neu[:7])


def put_befehle(dateien):
    befehle, da = [], set()
    for p in dateien:
        o = os.path.dirname(p)
        if o and o not in da:
            befehle.append('mkdir -p -f ' + q(o))
            da.add(o)
        befehle.append('put ' + q(p) + ' -o ' + q(p))
    return befehle


def pruefen(dateien, server, benutzer, protokoll, ordner):
    """Vergleicht die Dateigrößen auf dem Webspace mit dem Repo. Gibt die falschen Dateien zurück (None = Prüfen nicht möglich)."""
    r = lftp(['find -l .'], server, benutzer, protokoll, ordner, fehler_ok=True, still=True)
    da = {}
    for zeile in r.stdout.splitlines():
        t = zeile.split(None, 5)
        if len(t) == 6 and t[2].isdigit():
            da[t[5][2:] if t[5].startswith('./') else t[5]] = int(t[2])
    if not da:
        print('::warning::Dateigrößen auf dem Webspace ließen sich nicht prüfen.')
        return None
    return [p for p in dateien if da.get(p) != os.path.getsize(p)]


if __name__ == '__main__':
    main()
