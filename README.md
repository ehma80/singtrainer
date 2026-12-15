# Musiktrainer (Singtrainer · Bläsertrainer)

Übungs-App für Schülerinnen und Schüler ab 10 Jahren. Auf der Startseite wählt man den Bereich – danach heißt die App entsprechend und zeigt passende Trainer:

- **Ich singe → Singtrainer:** Melodie-, Harmonie-, Auswendig-, Rhythmus- und Notentrainer, Unsere Lieder, Eigene Melodien
- **Ich spiele ein Blasinstrument → Bläsertrainer:** Instrumentwahl (Trompete, Klarinette, Tenorhorn in B, Altsaxophon in Es, Querflöte in C), je 40 Übungen Ansatz-, Melodie- und Harmonietrainer, alle Noten in der Stimmung des Instruments; dazu Rhythmus- und Notentrainer, Unsere Lieder, Eigene Melodien (werden automatisch transponiert)
- **Musik allgemein → Musiktrainer:** Melodie-, Harmonie-, Auswendig-, Rhythmus- und Notentrainer

Direktlink in einen Bereich: `?bereich=saenger`, `?bereich=blaeser`, `?bereich=allgemein`. Adresse: https://musik-trainer.de/ (die alte Adresse musik.grammarbox.de wird vom Repo blaesertrainer bedient: sie leitet weiter und nimmt alles mit, was auf dem Gerät gespeichert ist – Profile, Fortschritt, Anmeldung, Lehrkraft-Passwort. Links mit # dahinter, z. B. aus Passwort-Mails oder Klassen-Links, funktionieren weiter).

Beim ersten Start fragt die App, ob es ein privates Gerät oder ein Leihgerät der Schule ist. Auf Leihgeräten wird nichts gespeichert, dafür sind alle Übungen frei wählbar.

Die App läuft komplett im Browser. Es werden keine Daten übertragen; Profile und Fortschritt bleiben lokal auf dem jeweiligen Gerät.

## Für Lehrkräfte: Übungspakete (ohne Server)

Nur über `…/#lehrkraft` (nicht im Schüler-Menü, eigenes Passwort pro Gerät): Paket anlegen, **MusicXML** (z. B. aus Dorico, MuseScore, Sibelius) oder Noten-PDF aus **Sibelius** (auch alte Finale-PDFs) einlesen oder die Melodie selbst eintippen (Noten-Editor, auch mit Apple Pencil), Stimmen, Bereich (Sänger/Bläser/Musik allgemein) und Übungsart wählen. Das Paket gibt die Lehrkraft selbst weiter – als Link (`#paket=…`), QR-Code oder Datei (`.musiktrainer.json`, z. B. über ByCS Drive oder mebis). Schüler finden es unter „Von meiner Lehrkraft“; Bläser üben automatisch in der Stimmung ihres Instruments.

- Alles läuft im Browser: `notenleser.js` liest die PDF mit MuPDF (WebAssembly, `lib/mupdf/`, AGPL-3.0) aus den Vektordaten – JavaScript-Fassung von `vecomr.py` aus „Singen mit anders“. Scans, Fotos und MuseScore-PDFs gehen (noch) nicht.
- Kein Server, keine Anmeldung; Pakete liegen nur auf dem Gerät der Lehrkraft bzw. der Schüler.
- **Foto-Scan im Notenspieler** (`lib/omr/`): erkennt Noten auf Fotos, Bildern und gescannten PDFs mit [homr](https://github.com/liebharc/homr) (AGPL-3.0, Lizenz in `lib/omr/LICENSE-homr.txt`). Der angepasste Python-Quelltext liegt unverändert lesbar in `lib/omr/homr-web.zip`; er läuft in [Pyodide](https://pyodide.org) (MPL-2.0, `lib/pyodide/`, mit numpy, OpenCV und Pillow), die KI-Modelle mit [onnxruntime-web](https://onnxruntime.ai) (MIT). Encoder und Segmentierung sind auf 8 Bit verkleinert. Alles läuft im Browser in einem Hintergrund-Worker, beim ersten Mal werden ca. 100 MB geladen. Der Decoder liegt in zwei Teilen (`decoder.onnx.0/.1`), damit jede Datei unter 25 MB bleibt und das Nachbau-Paket sich im Browser auf GitHub hochladen lässt.
- **Liedtext aus dem Foto-Scan** (`liedtext.js`, `lib/ocr/`): Steht Text unter den Noten, liest ihn [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache-2.0, Lizenz in `lib/ocr/LICENSE-tesseract.js.md`, deutsches Sprachmodell `deu` aus tessdata, Apache-2.0) im Browser. Jede Silbe kommt unter die passende Note, Titel und weitere Strophen unter den Noten werden übernommen. Beim ersten Mal ca. 5 MB.
- **Klassen-Codes mit automatischer Aktualisierung** (freiwillig): `sync/sync.php` auf einen Webspace mit PHP legen und die Adresse in `einstellungen.js` bei `syncAdresse` eintragen (Anleitung: `sync/LIESMICH.txt`). Dann bleibt der Code gleich, Änderungen der Lehrkraft gehen automatisch raus, und die Schüler-Apps prüfen beim Öffnen höchstens einmal pro Stunde, ob es eine neue Fassung gibt. Gespeichert werden nur Noten und Titel. Ohne `syncAdresse` laufen Codes wie bisher über is.gd.
- „Noten schreiben“ und der Foto-Scan fragen zuerst „Für Singen oder für Blasinstrument?“ und legen das Stück im Paket „Meine Noten – Singen/Blasinstrument“ ab; auf diesem Gerät steht es sofort unter „Von meiner Lehrkraft“. Unter „Noten in den Modulen“ lassen sich Stücke auf diesem Gerät wieder löschen.

## Klangquellen

Flügelklang in „Mein Klavier“: Salamander Grand Piano von Alexander Holm, Lizenz CC BY 3.0 (Dateien in `lib/fluegel/`, über das Tone.js-Audio-Archiv).

## Eigener Webspace statt GitHub Pages

`.github/workflows/webspace.yml` lädt jede neue Version auf `main` automatisch per FTP mit Verschlüsselung (oder SFTP) auf den eigenen Webspace – nur geänderte Dateien, `index.html` und `sw.js` zuletzt, mit Größenprüfung. Die Zugangsdaten stehen nur als Secrets im Repo (`WEBSPACE_SERVER`, `WEBSPACE_BENUTZER`, `WEBSPACE_PASSWORT`, `WEBSPACE_ORDNER`, optional `WEBSPACE_PROTOKOLL` = `ftps`/`sftp`); ohne sie macht der Workflow nichts. `webspace/htaccess` wird dort zur `.htaccess` (Dateitypen, www → ohne www, kein Zwischenspeichern von Startseite/Service-Worker). Nicht hochgeladen werden `.github/`, `sync/`, `webspace/`, `CNAME`, `README.md`. Ordner wie `daten/` auf dem Webspace bleiben unberührt.

Die Nachbau-Automatik (`nachbau.yml`) ist seit 15.12.2026 angehalten und läuft nur noch von Hand.
