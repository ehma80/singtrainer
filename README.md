# Musiktrainer (Singtrainer · Bläsertrainer)

Übungs-App für Schülerinnen und Schüler ab 10 Jahren. Auf der Startseite wählt man den Bereich – danach heißt die App entsprechend und zeigt passende Trainer:

- **Ich singe → Singtrainer:** Melodie-, Harmonie-, Auswendig-, Rhythmus- und Notentrainer, Unsere Lieder, Eigene Melodien
- **Ich spiele ein Blasinstrument → Bläsertrainer:** Instrumentwahl (Trompete, Klarinette, Tenorhorn in B, Altsaxophon in Es, Querflöte in C), je 40 Übungen Ansatz-, Melodie- und Harmonietrainer, alle Noten in der Stimmung des Instruments; dazu Rhythmus- und Notentrainer, Unsere Lieder, Eigene Melodien (werden automatisch transponiert)
- **Musik allgemein → Musiktrainer:** Melodie-, Harmonie-, Auswendig-, Rhythmus- und Notentrainer

Direktlink in einen Bereich: `?bereich=saenger`, `?bereich=blaeser`, `?bereich=allgemein`. Adresse: https://musik.grammarbox.de/ (die alte Adresse singtrainer.grammarbox.de leitet weiter und nimmt den Fortschritt mit).

Beim ersten Start fragt die App, ob es ein privates Gerät oder ein Leihgerät der Schule ist. Auf Leihgeräten wird nichts gespeichert, dafür sind alle Übungen frei wählbar.

Die App läuft komplett im Browser. Es werden keine Daten übertragen; Profile und Fortschritt bleiben lokal auf dem jeweiligen Gerät.

## Für Lehrkräfte: Übungspakete (ohne Server)

Nur über `…/#lehrkraft` (nicht im Schüler-Menü, eigenes Passwort pro Gerät): Paket anlegen, **MusicXML** (z. B. aus Dorico, MuseScore, Sibelius) oder Noten-PDF aus **Sibelius** (auch alte Finale-PDFs) einlesen oder die Melodie selbst eintippen (Noten-Editor, auch mit Apple Pencil), Stimmen, Bereich (Sänger/Bläser/Musik allgemein) und Übungsart wählen. Das Paket gibt die Lehrkraft selbst weiter – als Link (`#paket=…`), QR-Code oder Datei (`.musiktrainer.json`, z. B. über ByCS Drive oder mebis). Schüler finden es unter „Von meiner Lehrkraft“; Bläser üben automatisch in der Stimmung ihres Instruments.

- Alles läuft im Browser: `notenleser.js` liest die PDF mit MuPDF (WebAssembly, `lib/mupdf/`, AGPL-3.0) aus den Vektordaten – JavaScript-Fassung von `vecomr.py` aus „Singen mit anders“. Scans, Fotos und MuseScore-PDFs gehen (noch) nicht.
- Kein Server, keine Anmeldung; Pakete liegen nur auf dem Gerät der Lehrkraft bzw. der Schüler.

## Klangquellen

Flügelklang in „Mein Klavier“: Salamander Grand Piano von Alexander Holm, Lizenz CC BY 3.0 (Dateien in `lib/fluegel/`, über das Tone.js-Audio-Archiv).
