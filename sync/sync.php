<?php
/* Musiktrainer – Klassen-Codes mit automatischer Aktualisierung.
   Eine Datei, keine Datenbank: Je Klassen-Code liegt das aktuelle Übungspaket (nur Noten und Titel) als Datei im Ordner „daten“.
   Gespeichert werden keine Namen, keine IP-Adressen und kein Fortschritt.

   Abrufen (Schüler-App):   GET  sync.php?code=7b_blas[&seit=ZEIT]   → {"zeit":…, "paket":{…}}  oder {"neu":false}  oder 404
   Speichern (Lehrkraft):   POST {"code":"7b_blas","key":"…","paket":{…}}         → {"ok":true,"zeit":…}
   Löschen (Lehrkraft):     POST {"code":"7b_blas","key":"…","loeschen":true}      → {"ok":true}
   Schlüssel wechseln:      POST {"code":"schul_lieder","key":"…","neuKey":"…"}  → {"ok":true}
   Der „key“ ist ein Zufallsschlüssel der App der Lehrkraft. Nur wer den Code angelegt hat, kann ihn ändern.

   Audios zu einem Klassen-Code (z. B. Aufnahme eines Liedes zum Anhören):
   Abrufen:     GET  sync.php?code=7b_chor&audio=ID                        → die Audiodatei
   Hochladen:   POST sync.php?code=7b_chor&audio=ID   Inhalt: key + Zeilenumbruch + Audiodaten   → {"ok":true}
   Löschen:     POST {"code":"7b_chor","key":"…","audioLoeschen":"ID"}  → {"ok":true}
   Audios gibt es nur für Codes, die schon angelegt sind. Codes „schul_lieder“ und „schul_band“ sind die gemeinsame
   Bibliothek der Schule: Inhalt und Audios sind dort mit dem Schüler-Passwort verschlüsselt (Kennung „MTENC1“). Wird der Code gelöscht, werden seine Audios mitgelöscht. */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const MAX_BYTES = 300000;          // ein Paket darf höchstens 300 KB groß sein
const MAX_BYTES_SCHULE = 3000000;  // Schul-Bibliothek: höchstens 3 MB
const MAX_CODES = 5000;            // Schutz gegen Vollmüllen des Webspace
const MAX_AUDIO = 40000000;        // eine Audiodatei höchstens 40 MB (Band-Songs mit 6 Spuren)
const MAX_AUDIOS = 30;             // höchstens 30 Audios je Klassen-Code
const MAX_AUDIOS_SCHULE = 400;     // „schul_…“: gemeinsame Bibliothek der Schule (Unsere Lieder, Unsere Band-Songs)

function antwort($status, $daten) { http_response_code($status); echo json_encode($daten, JSON_UNESCAPED_UNICODE); exit; }
function code_ok($c) { return is_string($c) && preg_match('/^[a-z0-9_]{2,24}$/', $c); }

$dir = __DIR__ . '/daten';
if (!is_dir($dir)) { @mkdir($dir, 0700); }
if (!file_exists($dir . '/.htaccess')) { @file_put_contents($dir . '/.htaccess', "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n"); }
if (!is_dir($dir) || !is_writable($dir)) antwort(500, ['fehler' => 'Der Ordner „daten“ fehlt oder ist nicht beschreibbar.']);
$datei = function ($code) use ($dir) { return $dir . '/' . hash('sha256', 'mt|' . $code) . '.json'; };
$audiodatei = function ($code, $id) use ($dir) { return $dir . '/' . hash('sha256', 'mt|' . $code) . '_' . $id . '.audio'; };
function audio_id_ok($i) { return is_string($i) && preg_match('/^[a-z0-9]{4,24}$/', $i); }
function audio_typ($kopf) {
  if (substr($kopf, 0, 3) === 'ID3' || (strlen($kopf) > 1 && ord($kopf[0]) === 0xFF && (ord($kopf[1]) & 0xE0) === 0xE0)) return 'audio/mpeg';
  if (substr($kopf, 4, 4) === 'ftyp') return 'audio/mp4';
  if (substr($kopf, 0, 4) === 'RIFF' && substr($kopf, 8, 4) === 'WAVE') return 'audio/wav';
  if (substr($kopf, 0, 4) === 'OggS') return 'audio/ogg';
  if (substr($kopf, 0, 6) === 'MTENC1') return 'application/octet-stream';   // mit dem Passwort verschlüsselt (Schul-Bibliothek)
  return '';
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') antwort(204, null);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $code = isset($_GET['code']) ? strtolower(trim($_GET['code'])) : '';
  if (!code_ok($code)) antwort(400, ['fehler' => 'code']);
  if (isset($_GET['audio'])) {
    $id = strtolower((string)$_GET['audio']);
    if (!audio_id_ok($id)) antwort(400, ['fehler' => 'audio']);
    $af = $audiodatei($code, $id);
    if (!is_file($af)) antwort(404, ['fehler' => 'unbekannt']);
    $fh = fopen($af, 'rb'); $typ = audio_typ(fread($fh, 16)); fclose($fh);
    header('Content-Type: ' . ($typ ?: 'application/octet-stream'));
    header('Content-Length: ' . filesize($af));
    header('Cache-Control: private, max-age=86400');
    readfile($af); exit;
  }
  $f = $datei($code);
  if (!is_file($f)) antwort(404, ['fehler' => 'unbekannt']);
  $d = json_decode(file_get_contents($f), true);
  if (isset($_GET['seit']) && (string)$_GET['seit'] === (string)$d['zeit']) antwort(200, ['neu' => false, 'zeit' => $d['zeit']]);
  antwort(200, ['zeit' => $d['zeit'], 'paket' => $d['paket']]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') antwort(405, ['fehler' => 'methode']);
if (isset($_GET['audio'])) {
  $code = isset($_GET['code']) ? strtolower(trim($_GET['code'])) : '';
  $id = strtolower((string)$_GET['audio']);
  if (!code_ok($code) || !audio_id_ok($id)) antwort(400, ['fehler' => 'audio']);
  $roh = file_get_contents('php://input', false, null, 0, MAX_AUDIO + 200);
  if ($roh === false || $roh === '') antwort(413, ['fehler' => 'zu_gross', 'max' => ini_get('post_max_size')]);
  if (strlen($roh) > MAX_AUDIO + 101) antwort(413, ['fehler' => 'zu_gross']);
  $nl = strpos($roh, "\n"); if ($nl === false || $nl > 100) antwort(400, ['fehler' => 'key']);
  $key = substr($roh, 0, $nl); $daten = substr($roh, $nl + 1); unset($roh);
  $f = $datei($code); $alt = is_file($f) ? json_decode(file_get_contents($f), true) : null;
  if (!$alt) antwort(404, ['fehler' => 'unbekannt']);
  if (!password_verify($key, $alt['key'])) antwort(409, ['fehler' => 'vergeben']);
  if (audio_typ(substr($daten, 0, 16)) === '') antwort(415, ['fehler' => 'kein_audio']);
  $af = $audiodatei($code, $id);
  if (!is_file($af) && count(glob(substr($f, 0, -5) . '_*.audio')) >= (strpos($code, 'schul_') === 0 ? MAX_AUDIOS_SCHULE : MAX_AUDIOS)) antwort(507, ['fehler' => 'voll']);
  $tmp = $af . '.' . bin2hex(random_bytes(4)) . '.tmp';
  if (file_put_contents($tmp, $daten) === false || !rename($tmp, $af)) { @unlink($tmp); antwort(500, ['fehler' => 'speichern']); }
  antwort(200, ['ok' => true]);
}
$roh = file_get_contents('php://input', false, null, 0, MAX_BYTES_SCHULE + 1);
if (strlen($roh) > MAX_BYTES_SCHULE) antwort(413, ['fehler' => 'zu_gross']);
$in = json_decode($roh, true);
if (!is_array($in)) antwort(400, ['fehler' => 'json']);

/* ---------- „Zugang vergessen?“ per E-Mail (freiwillig) ----------
   Hinterlegen:  POST {"aktion":"mailSetzen","id":"…","key":"…","email":"…","user":"…","app":"…","blob":"…","r":"…"}
   Vergessen:    POST {"aktion":"vergessen","email":"…"}       → schickt je Zugang eine Mail mit Benutzername + Link (1 Stunde gültig)
   Einlösen:     POST {"aktion":"einloesen","token":"…"}        → {"user","blob","r"} (nur einmal)
   Entfernen:    POST {"aktion":"mailLoeschen","id":"…","key":"…"}
   Gespeichert wird je Zugang: E-Mail-Adresse, Benutzername, Adresse der App und ein verschlüsselter Wiederherstellungs-Datensatz. */
/* Master-Zugang einrichten (ohne bestehenden Lehrkräfte-Zugang): Wer den Webspace verwaltet, legt im Ordner „daten“
   eine Datei master.txt mit einem selbst gewählten Wort an. Mit diesem Wort darf die App die Schul-Codes (schul_…)
   neu verschlüsseln und den Master-Zugang anlegen. Der Ordner „daten“ ist von außen nicht lesbar. Danach master.txt löschen. */
$masterwort_ok = function ($w) use ($dir) {
  $mf = $dir . '/master.txt';
  if (!is_string($w) || !is_file($mf)) return false;
  $soll = trim((string)file_get_contents($mf)); $w = trim($w);
  if (strlen($soll) < 6 || !hash_equals($soll, $w)) { sleep(2); return false; }
  return true;
};
if (isset($in['aktion'])) {
  $a = (string)$in['aktion'];
  if ($a === 'masterPruefen') {
    if (!is_file($dir . '/master.txt')) antwort(404, ['fehler' => 'keine_datei']);
    if (!$masterwort_ok(isset($in['wort']) ? $in['wort'] : '')) antwort(403, ['fehler' => 'wort']);
    antwort(200, ['ok' => true]);
  }
  $mdatei = function ($id) use ($dir) { return $dir . '/' . hash('sha256', 'mtmail|' . $id) . '.mail'; };
  $id_ok = function ($i) { return is_string($i) && preg_match('/^[a-f0-9]{32}$/', $i); };
  if ($a === 'mailSetzen' || $a === 'mailLoeschen') {
    $id = isset($in['id']) ? (string)$in['id'] : ''; $k = isset($in['key']) ? (string)$in['key'] : '';
    if (!$id_ok($id) || strlen($k) < 16 || strlen($k) > 100) antwort(400, ['fehler' => 'key']);
    $mf = $mdatei($id); $m = is_file($mf) ? json_decode(file_get_contents($mf), true) : null;
    if ($m && !password_verify($k, $m['key'])) antwort(409, ['fehler' => 'vergeben']);
    if ($a === 'mailLoeschen') { @unlink($mf); antwort(200, ['ok' => true]); }
    $email = isset($in['email']) ? strtolower(trim((string)$in['email'])) : '';
    $app = isset($in['app']) ? (string)$in['app'] : '';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 120) antwort(400, ['fehler' => 'email']);
    if (!preg_match('#^https?://[^\s<>"]{3,200}$#', $app)) antwort(400, ['fehler' => 'app']);
    $user = isset($in['user']) ? (string)$in['user'] : ''; $blob = isset($in['blob']) ? (string)$in['blob'] : ''; $r = isset($in['r']) ? (string)$in['r'] : '';
    if (!preg_match('/^[a-z0-9.\-]{2,80}$/', $user) || strlen($blob) > 20000 || strlen($r) > 200) antwort(400, ['fehler' => 'daten']);
    $neu = ['key' => $m ? $m['key'] : password_hash($k, PASSWORD_DEFAULT), 'email' => $email, 'user' => $user, 'app' => $app, 'blob' => $blob, 'r' => $r, 'zeit' => time()];
    if (file_put_contents($mf, json_encode($neu, JSON_UNESCAPED_UNICODE)) === false) antwort(500, ['fehler' => 'speichern']);
    antwort(200, ['ok' => true]);
  }
  if ($a === 'vergessen') {
    $email = isset($in['email']) ? strtolower(trim((string)$in['email'])) : '';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) antwort(400, ['fehler' => 'email']);
    foreach (glob($dir . '/*.mail') as $mf) {
      $m = json_decode(file_get_contents($mf), true); if (!$m || $m['email'] !== $email) continue;
      if (!empty($m['gesendet']) && time() - $m['gesendet'] < 300) continue;   // höchstens alle 5 Minuten
      $tok = bin2hex(random_bytes(16));
      $m['tok'] = hash('sha256', $tok); $m['bis'] = time() + 3600; $m['gesendet'] = time();
      file_put_contents($mf, json_encode($m, JSON_UNESCAPED_UNICODE));
      $link = $m['app'] . '#neupw=' . $tok;
      $host = preg_replace(['/^www\./', '/:\d+$/'], '', $_SERVER['HTTP_HOST'] ?? 'localhost');
      $text = "Hallo,\n\ndu hast im Musiktrainer „Passwort oder Benutzername vergessen?“ angetippt.\n\nDein Benutzername: " . $m['user'] . "\n\nNeues Passwort festlegen (eine Stunde gültig):\n" . $link . "\n\nWenn du das nicht warst, kannst du diese Mail einfach ignorieren.\n";
      @mail($email, '=?UTF-8?B?' . base64_encode('Musiktrainer – dein Zugang') . '?=', $text, "From: Musiktrainer <musiktrainer@" . $host . ">\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: 8bit");
    }
    antwort(200, ['ok' => true]);   // immer gleich – verrät nicht, ob es die Adresse gibt
  }
  if ($a === 'einloesen') {
    $tok = isset($in['token']) ? (string)$in['token'] : '';
    if (!preg_match('/^[a-f0-9]{32}$/', $tok)) antwort(400, ['fehler' => 'token']);
    $h = hash('sha256', $tok);
    foreach (glob($dir . '/*.mail') as $mf) {
      $m = json_decode(file_get_contents($mf), true); if (!$m || empty($m['tok']) || !hash_equals($m['tok'], $h)) continue;
      if (time() > $m['bis']) antwort(410, ['fehler' => 'abgelaufen']);
      unset($m['tok'], $m['bis']); file_put_contents($mf, json_encode($m, JSON_UNESCAPED_UNICODE));
      antwort(200, ['ok' => true, 'user' => $m['user'], 'blob' => $m['blob'], 'r' => $m['r']]);
    }
    antwort(404, ['fehler' => 'unbekannt']);
  }
  antwort(400, ['fehler' => 'aktion']);
}
$code = isset($in['code']) ? strtolower(trim($in['code'])) : '';
$key = isset($in['key']) ? (string)$in['key'] : '';
if (!code_ok($code)) antwort(400, ['fehler' => 'code']);
if (strlen($roh) > MAX_BYTES && strpos($code, 'schul_') !== 0) antwort(413, ['fehler' => 'zu_gross']);
if (strlen($key) < 16 || strlen($key) > 100) antwort(400, ['fehler' => 'key']);
$f = $datei($code);
$alt = is_file($f) ? json_decode(file_get_contents($f), true) : null;
$master = strpos($code, 'schul_') === 0 && isset($in['masterwort']) && $masterwort_ok($in['masterwort']);
if ($alt && !$master && !password_verify($key, $alt['key'])) antwort(409, ['fehler' => 'vergeben']);
if ($alt && $master) $alt['key'] = password_hash($key, PASSWORD_DEFAULT);   // Master-Einrichtung: neuer Schreibschlüssel

// Schreibschlüssel wechseln (Schul-Bibliothek: ab der Benutzerverwaltung dürfen nur Lehrkräfte schreiben)
if (isset($in['neuKey'])) {
  $nk = (string)$in['neuKey'];
  if (!$alt || strlen($nk) < 16 || strlen($nk) > 100) antwort(400, ['fehler' => 'key']);
  $alt['key'] = password_hash($nk, PASSWORD_DEFAULT);
  $tmp = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
  if (file_put_contents($tmp, json_encode($alt, JSON_UNESCAPED_UNICODE)) === false || !rename($tmp, $f)) { @unlink($tmp); antwort(500, ['fehler' => 'speichern']); }
  antwort(200, ['ok' => true]);
}
if (!empty($in['loeschen'])) { if ($alt) { @unlink($f); foreach (glob(substr($f, 0, -5) . '_*.audio') as $a) @unlink($a); } antwort(200, ['ok' => true]); }
if (isset($in['audioLoeschen'])) { $id = strtolower((string)$in['audioLoeschen']); if (!$alt || !audio_id_ok($id)) antwort(400, ['fehler' => 'audio']); @unlink($audiodatei($code, $id)); antwort(200, ['ok' => true]); }

$paket = isset($in['paket']) ? $in['paket'] : null;
if (!is_array($paket) || !isset($paket['stuecke']) || !is_array($paket['stuecke'])) antwort(400, ['fehler' => 'paket']);
if (!$alt && count(glob($dir . '/*.json')) >= MAX_CODES) antwort(507, ['fehler' => 'voll']);
$zeit = (string)round(microtime(true) * 1000);
$neu = ['key' => $alt ? $alt['key'] : password_hash($key, PASSWORD_DEFAULT), 'zeit' => $zeit, 'paket' => $paket];
$tmp = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
if (file_put_contents($tmp, json_encode($neu, JSON_UNESCAPED_UNICODE)) === false || !rename($tmp, $f)) { @unlink($tmp); antwort(500, ['fehler' => 'speichern']); }
antwort(200, ['ok' => true, 'zeit' => $zeit]);
