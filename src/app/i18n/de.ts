export const de = {
  coins: 'Münzen',
  notes: 'Noten',
  rolls: 'Münzrollen',
  other: 'Andere',
  summary: 'Abrechnung',
  value: 'Wert',
  quantity: 'Anzahl',
  rowTotal: 'Total',
  actual: 'Ist',
  target: 'Soll',
  amount: 'Betrag',
  total: 'Gesamt',
  subtotal: 'Zwischensumme',
  gross: 'Bar brutto',
  net: 'Bar netto',
  float: 'Kassenstock',
  expected: 'Sollbetrag',
  difference: 'Differenz',
  reset: 'Zählung zurücksetzen',
  slide: 'Zum Zurücksetzen schieben',
  settings: 'Einstellungen',
  keep: 'Bildschirm wach halten',
  wakeFailed: 'Das Gerät erlaubt dies im Moment nicht.',
  currency: 'Währung',
  change: (code: string) => 'Zu ' + code + ' wechseln?',
  warning: (a: string, b: string) =>
    'Beim Wechsel von ' +
    a +
    ' zu ' +
    b +
    ' werden alle aktuellen Zählwerte, sonstigen Beträge und der Sollbetrag gelöscht. Dies kann nicht rückgängig gemacht werden.',
  cancel: 'Abbrechen',
  close: 'Schliessen',
  clear: 'Zurücksetzen',
  resetPrompt: 'Zählung zurücksetzen?',
  resetText:
    'Alle Zählwerte, sonstigen Beträge und der Sollbetrag werden gelöscht. Der Kassenstock bleibt erhalten.',
  options: 'Aktionen',
  plusTen: '10 hinzufügen',
  remove: 'Löschen',
  add: 'Betrag hinzufügen',

  invalid: 'Eingabe prüfen',
  choose: 'Gültige Beträge',
  overflow: 'Der Betrag ist zu gross.',
  unsaved: 'Änderungen konnten nicht gespeichert werden.',
  retry: 'Erneut versuchen',
  damaged: 'Die gespeicherte Zählung kann nicht geladen werden.',
  discard: 'Neue Zählung beginnen',
  discardWarning: 'Die bisherige Zählung wird überschrieben.',
  savedHere:
    'Diese Installation speichert eine Zählung lokal. Beim Wechsel der Währung wird sie nach Bestätigung gelöscht.',
  install:
    'Beim ersten Öffnen ist eine Internetverbindung nötig. Warte auf „Offline verfügbar“, bevor du die Verbindung trennst.',
  offline: 'Offline verfügbar',
  update: 'Aktualisieren',
  loading: 'Zählung wird geladen …',
};
