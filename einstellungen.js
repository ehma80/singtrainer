/* Einstellungen für musik-trainer.de (diese Datei kommt NICHT ins Nachbau-Paket – dort liegt nachbau/vorlage/einstellungen.js) */
window.EINSTELLUNGEN = {
  schule: '',
  liederAdresse: 'https://lieder.grammarbox.de/',
  umzugVon: 'https://musik.grammarbox.de',   // alte Adresse: leitet weiter und schickt den Gerätespeicher mit (Repo blaesertrainer)
  impressum: '',
  datenschutz: 'datenschutz.html',
  anmeldungZeigen: true,   // Startseite zeigt „Anmelden / Registrieren / Ohne Anmeldung weiter“ schon vor dem Einrichten
  demoZugang: { user: 'Musik', code: 'Musik', voll: true },   // Test-Zugang; voll: true = darf alles wie eine Lehrkraft (ohne voll: nur ansehen)
  syncAdresse: 'https://grammarbox.de/musiktrainer/sync.php'   // Klassen-Codes mit automatischer Aktualisierung: Adresse der sync.php auf dem Webspace
};
