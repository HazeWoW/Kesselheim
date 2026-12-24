'use strict';
/* =====================================================================
   KESSELHEIM – Daten
   HIER ANPASSEN: Das sind nur die Standardwerte.
   Im Spiel änderst du alles unter „Verwaltung“ – das hat immer Vorrang.
   ===================================================================== */
const VERSION = '1.1.0';

const STANDARD = {
  tempo: 1, baudauer: 1, kosten: 1, lernen: 1, verschleiss: 1,
  minLeistung: 25,
  ersterZuzug: 1, zuzugStunden: 24, zuzugPlus: 8,
  handMax: 30, handLaden: 90, handMenge: 1, handLeer: 0.2,
  baustellen: 2, roboterMax: 1,
  hauptMin: 8, hauptMax: 10, nebenMax: 6,
  muedeAb: 8, muedeProStunde: 6, nachtAbzug: 15,
  handelStunden: 2, versetzen: 20, abriss: 30,
  roboWissen: 60, roboLeistung: 4, roboKohle: 0.4, roboWasser: 1, roboDampf: 3, roboAbnutzung: 100,
  tempoOhne: 30, tempoPfad: 50, tempoPflaster: 70, wegEinfluss: 3,
  bandDampf: 0.1, bandKohle: 0.03, bandAbnutzung: 100, umschulen: 24,
  leisteZu: 8, bilder: 30,
  kesselBonus: 25, kesselMinuten: 10, kesselPause: 20,
  fundStunden: 3, fundMax: 3, fundMenge: 1, planChance: 60,
  puzzleTag: 5, puzzleLohn: 1,
  mPumpe: 30, mGreifer: 25, mSaege: 25, mBohrer: 12, mStampfer: 8,
  maschBrennstoff: 1, maschStunden: 3, maschKuehl: 100, maschMax: 1, maschAbnutzung: 4
};

/* Beschreibung der Felder in der Verwaltung: Schlüssel, Name, min, max, Schritt, Einheit */
const FELDER = [
  ['Tempo', [
    ['tempo', 'Produktion', 0.1, 20, 0.1, '×'],
    ['baudauer', 'Dauer beim Bauen', 0.05, 5, 0.05, '×'],
    ['kosten', 'Baukosten', 0.1, 5, 0.1, '×'],
    ['lernen', 'Erfahrung der Bewohner', 0.1, 10, 0.1, '×'],
    ['baustellen', 'Baustellen gleichzeitig', 1, 10, 1, '']
  ]],
  ['Verschleiß', [
    ['verschleiss', 'Verschleiß', 0, 5, 0.1, '×'],
    ['minLeistung', 'Kaputtes leistet mindestens', 5, 100, 5, '%']
  ]],
  ['Zuzug', [
    ['ersterZuzug', 'Zweiter Bewohner nach freiem Bett', 0.05, 24, 0.05, 'h'],
    ['zuzugStunden', 'Danach Abstand zwischen Bewohnern', 0.5, 168, 0.5, 'h'],
    ['zuzugPlus', 'Je Bewohner länger um', 0, 50, 1, '%']
  ]],
  ['Arbeit und Müdigkeit', [
    ['hauptMin', 'Hauptberuf mindestens', 4, 10, 1, 'h'],
    ['hauptMax', 'Hauptberuf höchstens', 8, 10, 1, 'h'],
    ['nebenMax', 'Nebenjobs zusammen höchstens', 0, 6, 1, 'h'],
    ['muedeAb', 'Müde ab', 4, 16, 1, 'h'],
    ['muedeProStunde', 'Weniger Leistung je Stunde darüber', 0, 20, 1, '%'],
    ['nachtAbzug', 'Abzug nachts ohne Gaslaternen', 0, 60, 5, '%']
  ]],
  ['Von Hand helfen', [
    ['handMax', 'Handgriffe höchstens', 5, 200, 5, ''],
    ['handLaden', 'Ein Handgriff lädt in', 5, 600, 5, 's'],
    ['handMenge', 'Menge je Handgriff', 1, 50, 1, ''],
    ['handLeer', 'Menge, wenn erschöpft', 0.1, 5, 0.1, '']
  ]],
  ['Werkbank', [
    ['kesselBonus', 'Stadtkessel: mehr Leistung', 0, 200, 5, '%'],
    ['kesselMinuten', 'Stadtkessel: Dauer', 1, 120, 1, 'min'],
    ['kesselPause', 'Stadtkessel: Pause danach', 0, 600, 5, 'min'],
    ['fundStunden', 'Neuer Schrotthaufen alle', 0.25, 48, 0.25, 'h'],
    ['fundMax', 'Schrotthaufen gleichzeitig', 0, 10, 1, ''],
    ['fundMenge', 'Material im Schrotthaufen', 0.1, 20, 0.1, '×'],
    ['planChance', 'Haufen mit Bauplanstück', 0, 100, 5, '%'],
    ['puzzleTag', 'Rohrpuzzle mit Belohnung am Tag', 0, 100, 1, ''],
    ['puzzleLohn', 'Belohnung im Rohrpuzzle', 0.1, 20, 0.1, '×']
  ]],
  ['Maschinen auf Zeit', [
    ['mPumpe', 'Dampfpumpe: Wasser je Stunde', 1, 1000, 1, ''],
    ['mGreifer', 'Schrottgreifer: Schrott je Stunde', 1, 1000, 1, ''],
    ['mSaege', 'Dampfsäge: Holz je Stunde', 1, 1000, 1, ''],
    ['mBohrer', 'Kohlenbohrer: Kohle je Stunde', 1, 1000, 1, ''],
    ['mStampfer', 'Erzstampfer: Eisen je Stunde', 1, 1000, 1, ''],
    ['maschBrennstoff', 'Verbrauch', 0.1, 10, 0.1, '×'],
    ['maschStunden', 'Längste Laufzeit', 1, 8, 1, 'h'],
    ['maschKuehl', 'Abkühlen, gemessen an der Laufzeit', 0, 500, 10, '%'],
    ['maschMax', 'Maschinen gleichzeitig', 1, 5, 1, ''],
    ['maschAbnutzung', 'Abnutzung je Stunde', 0, 50, 1, '%']
  ]],
  ['Dampfroboter', [
    ['roboWissen', 'Wissen bis zum ersten Roboter', 10, 2000, 10, ''],
    ['roboLeistung', 'Ware je Stunde ohne Verbesserung', 0.5, 100, 0.5, ''],
    ['roboKohle', 'Kohle je Stunde (eigener Kessel)', 0, 20, 0.1, ''],
    ['roboWasser', 'Wasser je Stunde (eigener Kessel)', 0, 20, 0.1, ''],
    ['roboDampf', 'Dampf je Stunde (mit Kesselhaus)', 0, 50, 0.5, ''],
    ['roboAbnutzung', 'Abnutzung', 0, 500, 10, '%'],
    ['roboterMax', 'Roboter ohne weitere Forschung', 0, 10, 1, '']
  ]],
  ['Straßen und Wege', [
    ['tempoOhne', 'Lauftempo ohne Straße', 5, 100, 5, '%'],
    ['tempoPfad', 'Lauftempo Trampelpfad', 5, 100, 5, '%'],
    ['tempoPflaster', 'Lauftempo Pflasterstraße', 5, 100, 5, '%'],
    ['wegEinfluss', 'Wie stark lange Wege bremsen', 0, 20, 0.5, '']
  ]],
  ['Förderbänder und Verwalter', [
    ['bandDampf', 'Dampf je Bandfeld und Stunde', 0, 5, 0.05, ''],
    ['bandKohle', 'Kohle je Bandfeld und Stunde (ohne Kesselhaus)', 0, 5, 0.01, ''],
    ['bandAbnutzung', 'Abnutzung der Bänder', 0, 500, 10, '%'],
    ['umschulen', 'Verwalter wechselt einen Beruf frühestens nach', 0, 240, 6, 'h']
  ]],
  ['Sonstiges', [
    ['handelStunden', 'Haushalte tauschen alle', 0.5, 24, 0.5, 'h'],
    ['versetzen', 'Versetzen kostet vom Bauwert', 0, 100, 5, '%'],
    ['abriss', 'Abriss bringt zurück', 0, 100, 5, '%'],
    ['leisteZu', 'Leiste klappt weg nach', 0, 60, 1, 's (0 = nie)'],
    ['bilder', 'Bilder pro Sekunde', 10, 60, 5, '']
  ]]
];

const WAREN = {
  holz:    { name: 'Holz', wert: 1 },
  schrott: { name: 'Schrott', wert: 1 },
  wasser:  { name: 'Wasser', wert: 0.8 },
  kohle:   { name: 'Kohle', wert: 2.5 },
  eisen:   { name: 'Eisen', wert: 5 },
  zahnrad: { name: 'Zahnräder', wert: 11 },
  rohr:    { name: 'Rohre', wert: 8 }
};
const WL = Object.keys(WAREN);

/* rate = Menge je Stunde in Gebäudestufe 1; braucht = je Stück */
const BERUFE = {
  sammler:  { name: 'Schrottsammler', ort: 'schrottplatz', wild: 0.6, ware: 'schrott', rate: 14, text: 'sucht Schrott' },
  holz:     { name: 'Holzfäller', ort: 'saegewerk', wild: 0.6, ware: 'holz', rate: 14, text: 'macht Holz' },
  wasser:   { name: 'Wasserwerker', ort: 'brunnen', wild: 0.5, ware: 'wasser', rate: 18, text: 'fördert Wasser' },
  koehler:  { name: 'Köhler', ort: 'koehlerei', ware: 'kohle', rate: 7, braucht: { holz: 1.5 }, text: 'brennt Kohle' },
  schmied:  { name: 'Schmied', ort: 'schmiede', ware: 'eisen', rate: 4, braucht: { schrott: 2, kohle: 1 }, text: 'schmilzt Eisen' },
  mechaniker: { name: 'Mechaniker', ort: 'werkstatt', rate: 2.2, text: 'fertigt Teile' },
  heizer:   { name: 'Heizer', ort: 'kesselhaus', rate: 30, text: 'heizt den Kessel' },
  tueftler: { name: 'Tüftler', ort: 'tueftlerstube', rate: 8, text: 'forscht' },
  baumeister: { name: 'Baumeister', rate: 1, text: 'baut' },
  instand:  { name: 'Instandhalter', rate: 12, text: 'repariert' }
};
const TEILE = {
  zahnrad: { faktor: 1, braucht: { eisen: 1.5, kohle: 0.5 } },
  rohr: { faktor: 1.3, braucht: { eisen: 1, kohle: 0.5 } }
};

/* kosten = Stufe 1, dauer in Stunden. Höhere Stufen rechnet das Spiel hoch. */
const GEB = {
  wohnhaus: { name: 'Wohnhaus', text: 'Ein Bett je Stufe, höchstens 4 Bewohner.', dauer: 2, kosten: { holz: 40, schrott: 30 },
    stufen: [null, null,
      { dauer: 1, kosten: { holz: 24, schrott: 22 } },
      { dauer: 4, kosten: { holz: 70, schrott: 55, wasser: 20 } },
      { dauer: 10, kosten: { holz: 110, eisen: 25, kohle: 20 } },
      { dauer: 20, kosten: { holz: 150, eisen: 60, zahnrad: 15, rohr: 20 } }] },
  stadtlager: { name: 'Stadtlager', text: 'Mehr Platz für jede Ware. Hierher wird alles getragen.', dauer: 1, kosten: { holz: 30, schrott: 25 } },
  schrottplatz: { name: 'Schrottplatz', beruf: 'sammler', text: 'Arbeitsplatz für Schrottsammler.', dauer: 1, kosten: { holz: 35, schrott: 15 } },
  saegewerk: { name: 'Sägewerk', beruf: 'holz', dampf: 1, text: 'Arbeitsplatz für Holzfäller.', dauer: 1, kosten: { holz: 20, schrott: 35 } },
  brunnen: { name: 'Pumpenbrunnen', beruf: 'wasser', text: 'Arbeitsplatz für Wasserwerker.', dauer: 1.5, kosten: { holz: 25, schrott: 30 } },
  koehlerei: { name: 'Köhlerei', beruf: 'koehler', text: 'Aus Holz wird Kohle.', dauer: 2, kosten: { holz: 40, schrott: 20, wasser: 10 } },
  tueftlerstube: { name: 'Tüftlerstube', beruf: 'tueftler', text: 'Hier wird geforscht.', dauer: 3, kosten: { holz: 60, schrott: 40, wasser: 10 } },
  schmiede: { name: 'Schmiede', beruf: 'schmied', dampf: 1, text: 'Aus Schrott und Kohle wird Eisen.', dauer: 4, kosten: { holz: 60, schrott: 60, kohle: 20, wasser: 20 } },
  werkstatt: { name: 'Werkstatt', beruf: 'mechaniker', dampf: 1, forschung: 'feinmechanik', text: 'Aus Eisen werden Zahnräder und Rohre.', dauer: 6, kosten: { holz: 70, eisen: 40, kohle: 20 } },
  kesselhaus: { name: 'Kesselhaus', beruf: 'heizer', forschung: 'dampfkraft', einmal: 1, text: 'Macht aus Kohle und Wasser Dampf für Roboter und Maschinen.', dauer: 12, kosten: { eisen: 60, rohr: 20, zahnrad: 10, kohle: 40 } },
  dampfpumpe: { name: 'Dampfpumpe', masch: 'mPumpe', ware: 'wasser', brennt: { holz: 5 }, einmal: 1, text: 'Pumpt auf Zeit Wasser.', dauer: 0.5, kosten: { holz: 20, schrott: 20 } },
  greifer: { name: 'Schrottgreifer', masch: 'mGreifer', ware: 'schrott', brennt: { holz: 8, wasser: 4 }, einmal: 1, text: 'Holt auf Zeit Schrott.', dauer: 0.75, kosten: { holz: 30, schrott: 25, wasser: 10 } },
  dampfsaege: { name: 'Dampfsäge', masch: 'mSaege', ware: 'holz', brennt: { kohle: 3, wasser: 5 }, einmal: 1, text: 'Sägt auf Zeit Holz.', dauer: 1.5, kosten: { holz: 30, schrott: 50, kohle: 10 } },
  bohrer: { name: 'Kohlenbohrer', masch: 'mBohrer', ware: 'kohle', brennt: { holz: 12, wasser: 6 }, einmal: 1, text: 'Bohrt auf Zeit nach Kohle.', dauer: 2, kosten: { holz: 50, schrott: 60, kohle: 10, wasser: 20 } },
  stampfer: { name: 'Erzstampfer', masch: 'mStampfer', ware: 'eisen', brennt: { kohle: 4, wasser: 8, schrott: 10 }, einmal: 1, forschung: 'feinmechanik', text: 'Stampft auf Zeit Eisen.', dauer: 5, kosten: { holz: 60, eisen: 30, kohle: 20 } },
  verwalterbuero: { name: 'Verwalterbüro', fest: 1, einmal: 1, forschung: 'verwalter', text: 'Ein Automat mit Zylinder teilt die Bewohner nach deinen Prioritäten ein.', dauer: 6, kosten: { holz: 80, schrott: 60, eisen: 25 } },
  altkessel: { name: 'Alter Stadtkessel', sonder: 1, text: 'Ein Erbstück. Mit dem richtigen Druck treibt er die ganze Stadt an.', kosten: {} },
  denkmal: { name: 'Denkmal', sonder: 1, text: 'Eine alte Erfindung aus deinem Sammelbuch.', kosten: {} }
};
/* Sammelbuch: Name, nötige Bauplanstücke, Wirkung */
const ERFINDUNGEN = [
  { id: 'nachtigall', name: 'Mechanische Nachtigall', teile: 3, text: 'Bewohner erholen sich 5 % schneller.' },
  { id: 'orgel', name: 'Dampforgel', teile: 3, text: 'Bewohner lernen 5 % schneller.' },
  { id: 'maulwurf', name: 'Eiserner Maulwurf', teile: 4, text: 'Schrottsammler bringen 5 % mehr.' },
  { id: 'glocke', name: 'Taucherglocke', teile: 4, text: 'Wasserwerker fördern 10 % mehr.' },
  { id: 'regler', name: 'Fliehkraftregler', teile: 5, text: 'Alles verschleißt 5 % langsamer.' },
  { id: 'himmel', name: 'Himmelsuhr', teile: 5, text: 'Tüftler forschen 5 % schneller.' },
  { id: 'kutsche', name: 'Dampfkutsche', teile: 6, text: 'Neue Bewohner kommen 5 % früher.' },
  { id: 'blitz', name: 'Blitzfänger', teile: 6, text: 'Alle arbeiten 3 % schneller.' }
];
const MAXSTUFE = 5;

const STRASSEN = {
  1: { name: 'Trampelpfad', tempo: 'tempoPfad', kosten: { holz: 2, schrott: 1 }, abrieb: 0.5 },
  2: { name: 'Pflasterstraße', tempo: 'tempoPflaster', kosten: { schrott: 6, kohle: 2 }, abrieb: 0.15, forschung: 'wegebau' }
};
const BAND_KOSTEN = { eisen: 3, zahnrad: 1 };
/* Roboterteile: Stufe 0 bis 5 */
const ROBOTEILE = {
  arme:   { name: 'Greifarme', text: 'Trägt 40 % mehr je Stufe.', kosten: n => ({ schrott: 20 * n, eisen: 5 * n, zahnrad: 4 * (n - 2) }) },
  lauf:   { name: 'Laufwerk', text: 'Läuft 13 % schneller je Stufe, schlechte Wege bremsen weniger.', kosten: n => ({ schrott: 15 * n, eisen: 6 * n, zahnrad: 5 * (n - 2) }) },
  kessel: { name: 'Kessel', text: 'Verbraucht 13 % weniger je Stufe.', kosten: n => ({ kohle: 8 * n, eisen: 6 * n, rohr: 5 * (n - 2) }) },
  panzer: { name: 'Panzerung', text: 'Verschleißt 14 % langsamer je Stufe.', kosten: n => ({ schrott: 20 * n, eisen: 8 * n, rohr: 3 * (n - 2) }) }
};
/* Prioritäten des Stadtverwalters */
const PRIOS = { rohstoffe: 'Holz, Schrott, Wasser', kohle: 'Kohle', eisen: 'Eisen', teile: 'Zahnräder und Rohre', dampf: 'Dampf', forschung: 'Forschung', bauen: 'Bauen', reparieren: 'Reparieren' };

const FORSCHUNG = {
  wegebau:     { name: 'Wegebau', text: 'Pflasterstraßen: schneller und haltbarer.', wissen: 40, kosten: { schrott: 30 } },
  werkzeug:    { name: 'Bessere Werkzeuge', text: 'Alle arbeiten 10 % schneller, je Stufe.', wissen: 60, mehr: 5, kosten: { schrott: 30, holz: 30 } },
  feinmechanik:{ name: 'Feinmechanik', text: 'Schaltet die Werkstatt frei: Zahnräder und Rohre.', wissen: 80, kosten: { eisen: 15, holz: 30 } },
  betten:      { name: 'Federbetten', text: 'Bewohner erholen sich 20 % schneller.', wissen: 90, kosten: { eisen: 15, holz: 40 } },
  verwalter:   { name: 'Rechenautomat', text: 'Schaltet das Verwalterbüro frei: Ein Automat teilt deine Leute ein.', wissen: 140, kosten: { schrott: 60, eisen: 20 } },
  land1:       { name: 'Landvermessung', text: 'Das Raster wächst auf 16 × 16 Felder.', wissen: 110, kosten: { holz: 80, schrott: 60 } },
  vernietung:  { name: 'Vernietung', text: 'Alles verschleißt 15 % langsamer, je Stufe.', wissen: 100, mehr: 3, kosten: { eisen: 25 } },
  feuerung2:   { name: 'Doppelte Feuerung', text: 'Eine Maschine auf Zeit mehr darf gleichzeitig laufen.', wissen: 130, kosten: { eisen: 20, kohle: 30 } },
  laternen:    { name: 'Gaslaternen', text: 'Kein Abzug mehr bei Nachtarbeit, die Straßen leuchten.', wissen: 120, nach: 'feinmechanik', kosten: { rohr: 15, kohle: 30 } },
  dampfkraft:  { name: 'Dampfkraft', text: 'Schaltet das Kesselhaus frei.', wissen: 170, nach: 'feinmechanik', kosten: { rohr: 10, eisen: 30, wasser: 60 } },
  leitungen:   { name: 'Dampfleitungen', text: 'Rohre versorgen Sägewerk, Schmiede und Werkstatt: 30 % schneller.', wissen: 230, nach: 'dampfkraft', kosten: { rohr: 40 } },
  feuerung:    { name: 'Selbstfeuerung', text: 'Der Kessel heizt auch ohne Heizer, mit 40 % Leistung.', wissen: 300, nach: 'dampfkraft', kosten: { zahnrad: 30, rohr: 20 } },
  roboter:     { name: 'Dampfroboter', text: 'Dein erster Blechkamerad schleppt Tag und Nacht. Er hat einen eigenen kleinen Kessel.', wissen: 60, kosten: { schrott: 30, holz: 20 } },
  roboter2:    { name: 'Roboterwerk', text: 'Ein Roboter mehr, je Stufe. Roboter können dann auch reparieren.', wissen: 220, mehr: 3, nach: 'roboter', kosten: { eisen: 40, zahnrad: 12 } },
  band:        { name: 'Förderbänder', text: 'Bänder bringen Waren ans Lager, niemand muss mehr tragen.', wissen: 150, nach: 'feinmechanik', kosten: { eisen: 30, zahnrad: 10 } },
  land2:       { name: 'Große Vermessung', text: 'Das Raster wächst auf 20 × 20 Felder.', wissen: 450, nach: 'land1', kosten: { holz: 200, eisen: 80 } }
};
const ROBOTER_KOSTEN = n => n ? { schrott: 80, kohle: 30, eisen: 30 * n, zahnrad: 10 * n, rohr: 6 * n } : { schrott: 80, holz: 40, kohle: 15 };

const SCHICHTEN = { frueh: { name: 'Früh', ab: 6 }, spaet: { name: 'Spät', ab: 14 }, nacht: { name: 'Nacht', ab: 22 } };

const VORNAMEN = ['August','Wilhelmine','Konrad','Ottilie','Friedrich','Mathilde','Emil','Hedwig','Theodor','Adelheid','Anton','Klara','Gustav','Elsbeth','Leopold','Frieda','Hermann','Rosalie','Balthasar','Agathe','Ludwig','Henriette','Kasimir','Amalie','Valentin','Josefine','Bruno','Viktoria','Eduard','Charlotte'];
const NACHNAMEN = ['Kesselring','Nietmann','Dampf','Rußwurm','Kupfer','Zahnrath','Kolben','Messing','Funk','Hebel','Schlot','Kurbel','Eisenbart','Ventil','Hammerl','Glut','Schraub','Federer','Bolz','Kranich','Laterner','Blechner','Ambos','Feuerstein'];

/* Ziele: Text, Prüfung, kleine Belohnung */
const ZIELE = [
  ['Baue deine Hütte auf Stufe 2 aus, damit ein zweites Bett Platz hat', s => haeuser().some(b => b.stufe >= 2), { holz: 10, schrott: 10 }, 'haus2'],
  ['Empfange den zweiten Bewohner', s => s.leute.length >= 2, { holz: 25, schrott: 20 }, 'zwei'],
  ['Baue ein Stadtlager', s => hatGeb('stadtlager'), { holz: 20, schrott: 15 }, 'lager'],
  ['Baue Sägewerk und Schrottplatz', s => hatGeb('saegewerk') && hatGeb('schrottplatz'), { wasser: 30 }, 'saege'],
  ['Baue eine Tüftlerstube und beginne zu forschen', s => hatGeb('tueftlerstube') && (s.forscht || Object.keys(s.forschung).length), { schrott: 40 }, 'stube'],
  ['Baue eine Köhlerei', s => hatGeb('koehlerei'), { kohle: 10 }, 'koehlerei'],
  ['Erforsche den Dampfroboter und baue ihn', s => s.roboter.length > 0, { kohle: 20, wasser: 30 }, 'robo'],
  ['Baue einen Pumpenbrunnen', s => hatGeb('brunnen'), { holz: 40 }, 'brunnen'],
  ['Baue eine Schmiede', s => hatGeb('schmiede'), { kohle: 30 }, 'schmiede'],
  ['Bringe 4 Bewohner in die Stadt', s => s.leute.length >= 4, { eisen: 10 }, 'vier'],
  ['Verbessere deinen Roboter zum ersten Mal', s => s.roboter.some(r => roboSumme(r) > 0), { schrott: 40, eisen: 10 }, 'verbessert'],
  ['Pflastere 5 Straßenfelder', s => Object.values(s.str).filter(q => q.t === 2).length >= 5, { schrott: 40, kohle: 10 }, 'pflaster'],
  ['Baue das Verwalterbüro', s => hatGeb('verwalterbuero'), { holz: 60, wasser: 40 }, 'verwalter'],
  ['Erforsche Feinmechanik und baue die Werkstatt', s => hatGeb('werkstatt'), { eisen: 20 }, 'fein'],
  ['Schließe ein Gebäude mit Förderbändern ans Stadtlager an', s => S.geb.some(b => bandVon(b) && bandVon(b).art === 1), { eisen: 30, zahnrad: 10 }, 'band'],
  ['Baue das Kesselhaus', s => hatGeb('kesselhaus'), { kohle: 60, wasser: 60 }, 'kessel'],
  ['Bringe 10 Bewohner in die Stadt', s => s.leute.length >= 10, { eisen: 60 }, 'zehn'],
  ['Baue einen zweiten Dampfroboter', s => s.roboter.length > 1, { zahnrad: 15, rohr: 15 }, 'robo2'],
  ['Baue einen Roboter voll aus', s => s.roboter.some(r => roboSumme(r) >= 20), { eisen: 100, zahnrad: 30 }, 'voll']
];
const ZIELE_ALT = ['haus2', 'zwei', 'lager', 'saege', 'brunnen', 'stube', 'schmiede', 'vier', 'fein', 'kessel', 'robo', 'zehn'];
