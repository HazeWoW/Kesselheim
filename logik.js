'use strict';
/* ===== Kesselheim – Spiellogik (läuft in Echtzeit, auch offline) ===== */
const SPKEY = 'kesselheim-stand', CFKEY = 'kesselheim-verwaltung';
let CFG = Object.assign({}, STANDARD);
let S = null;
const GITTER = 20;
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
const k2 = (x, y) => x + ',' + y;
const wuerfel = a => a[Math.floor(Math.random() * a.length)];
let melde = () => {};          // wird vom Menü gesetzt
let ereignis = () => {};       // wird vom Bild gesetzt
let WEGE = new Map(), wegAlter = 0;

/* ---------- Anfang ---------- */
function neuesSpiel() {
  const jetzt = Date.now();
  S = { v: 1, t: jetzt, start: jetzt, nr: 1, lager: {}, reserve: {}, anteil: 50, geb: [], str: {}, leute: [], roboter: [],
    forschung: {}, forscht: null, dampf: 0, hand: CFG.handMax, zuzug: 0, handelIn: CFG.handelStunden, handel: [], angebote: [],
    zielOk: {}, log: [], tag: { d: '', plus: {}, minus: {} }, gesamt: {}, rang: 0 };
  WL.forEach(w => { S.lager[w] = 0; S.reserve[w] = 0; });
  S.lager.holz = 6; S.lager.schrott = 6;
  const h = { id: S.nr++, typ: 'wohnhaus', x: 9, y: 9, stufe: 1, z: 92, lager: {} };
  S.geb.push(h);
  for (let x = 9; x <= 15; x++) S.str[k2(x, 10)] = { t: 1, z: 85 };
  const st = new Date(jetzt).getHours();
  const p = neuerBewohner(h.id);
  p.haupt = 'sammler'; p.hauptStd = 8; p.neben = [{ j: 'holz', std: 3 }];
  p.schicht = st >= 6 && st < 14 ? 'frueh' : st >= 14 && st < 22 ? 'spaet' : 'nacht';
  notiz(p.name + ' zieht in eine schiefe Hütte. Kesselheim ist gegründet.');
  ergaenze();
  WEGE.clear();
}
/* Neues aus späteren Versionen in alte Spielstände einbauen */
function ergaenze() {
  if (!S.kessel) S.kessel = { rest: 0, pause: 0 };
  if (!S.fund) { S.fund = []; S.fundIn = CFG.fundStunden; S.ohnePlan = 0; neuerFund(); neuerFund(); }
  if (!S.buch) S.buch = { teile: {}, fertig: [] };
  if (!S.band) S.band = {};
  if (!S.verw) S.verw = { an: 1, prio: Object.keys(PRIOS), ziel: { holz: 100, schrott: 100, wasser: 60, kohle: 60, eisen: 50, zahnrad: 20, rohr: 20 }, neben: 2, schicht: '' };
  if (!S.zielOk) { S.zielOk = {}; ZIELE_ALT.slice(0, S.ziel || 0).forEach(z => S.zielOk[z] = 1); }
  for (const r of S.roboter) if (!r.teile) { r.teile = { arme: 0, lauf: 0, kessel: 0, panzer: 0 }; r.aufg = r.ware; }
  if (S.forscht && S.forscht.id === 'roboter') S.forscht.soll = Math.min(S.forscht.soll, CFG.roboWissen);
  bnetz = null;
  if (!S.puz) S.puz = { stufe: 1, d: '', heute: 0 };
  if (!S.geb.some(b => b.typ === 'altkessel')) {
    const h = haeuser()[0] || { x: 9, y: 9 }, l = [];
    for (let y = 0; y < GITTER; y++) for (let x = 0; x < GITTER; x++) if (!bauFrei(x, y)) l.push([Math.hypot(x - h.x + 2, y - h.y) + (x === h.x && y > h.y ? 9 : 0), x, y]);
    l.sort((a, b) => a[0] - b[0]); if (l.length) S.geb.push({ id: S.nr++, typ: 'altkessel', x: l[0][1], y: l[0][2], stufe: 1, z: 100 });
  }
}
const erf = id => S.buch && S.buch.fertig.includes(id) ? 1 : 0;
/* Was fest im Umland steht: [Art, x, y] */
function umland() { const [a, b] = rand(); return [['ruine', a - 3, a + 3], ['ruine2', a + 4, a - 3], ['kran', a - 2, a + 9], ['kran', b - 1, a - 3], ['wrack', b + 2, b - 3], ['wrack', a + 3, b + 2], ['rohre', b + 2, a + 2], ['rohre', a + 8, b + 2]]; }
const gleisY = () => rand()[1] + 4;
function neuerFund() {
  const [a, b] = rand(), voll = umland(); if (S.fund.length >= CFG.fundMax) return;
  for (let i = 0; i < 60; i++) {
    const q = 1 + Math.floor(Math.random() * 2), r = a + Math.floor(Math.random() * (b - a + 1)), [x, y] = [[a - q, r], [r, a - q], [b + q, r], [r, b + q]][Math.floor(Math.random() * 4)];
    if ((y === 10 && x > b) || voll.some(u => Math.abs(u[1] - x) < 2 && Math.abs(u[2] - y) < 2) || S.fund.some(f => Math.abs(f.x - x) + Math.abs(f.y - y) < 3)) continue;
    S.fund.push({ id: S.nr++, x, y }); return;
  }
}
/* Neun Stücke, drei darf man umdrehen */
function haufenInhalt() {
  const kennt = WL.filter(w => (S.gesamt[w] || 0) > 0 || w === 'holz' || w === 'schrott' || w === 'kohle'), offen = ERFINDUNGEN.filter(e => !erf(e.id)), l = [];
  const n = !offen.length ? 0 : S.ohnePlan >= 3 ? 3 : Math.random() * 100 < CFG.planChance ? 1 : 0;
  for (let i = 0; i < n; i++) l.push({ plan: wuerfel(offen).id });
  for (let i = 0; i < 5; i++) { const w = wuerfel(kennt); l.push({ w, m: Math.max(1, Math.round((4 + Math.random() * 6) / Math.sqrt(WAREN[w].wert) * CFG.fundMenge)) }); }
  while (l.length < 9) l.push({}); return l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
function planTeil(id) {
  const e = ERFINDUNGEN.find(x => x.id === id); if (erf(id)) return false; S.buch.teile[id] = (S.buch.teile[id] || 0) + 1;
  if (S.buch.teile[id] < e.teile) return false;
  S.buch.fertig.push(id); notiz('Erfindung zusammengesetzt: ' + e.name + '.'); return true;
}
const denkmalVon = i => S.geb.find(b => b.typ === 'denkmal' && b.was === i);
function stelleDenkmal(i, x, y) { const f = bauFrei(x, y); if (f) return f; if (!erf(ERFINDUNGEN[i - 1].id)) return 'Diese Erfindung ist noch nicht fertig'; if (denkmalVon(i)) return 'Dieses Denkmal steht schon'; S.geb.push({ id: S.nr++, typ: 'denkmal', was: i, x, y, stufe: 1, z: 100 }); kartenNeu(); }
const puzzleHeute = () => { if (S.puz.d !== S.tag.d) { S.puz.d = S.tag.d; S.puz.heute = 0; } return Math.max(0, CFG.puzzleTag - S.puz.heute); };
function neuerBewohner(haus) {
  let name; const da = new Set(S.leute.map(l => l.name));
  for (let i = 0; i < 80; i++) { name = wuerfel(VORNAMEN) + ' ' + wuerfel(NACHNAMEN); if (!da.has(name)) break; }
  const p = { id: S.nr++, name, haus, haupt: null, hauptStd: klemm(8, CFG.hauptMin, CFG.hauptMax), neben: [], schicht: 'frueh', en: 100, ep: {} };
  S.leute.push(p); return p;
}
function notiz(t) { S.log.unshift([S.t, t]); if (S.log.length > 60) S.log.length = 60; }

/* ---------- Nachschlagen ---------- */
const haeuser = () => S.geb.filter(b => b.typ === 'wohnhaus' && b.stufe > 0);
const hatGeb = t => S.geb.some(b => b.typ === t && b.stufe > 0);
const gebId = id => S.geb.find(b => b.id === id);
const gebBei = (x, y) => S.geb.find(b => b.x === x && b.y === y);
const fo = id => S.forschung[id] || 0;
const groesse = () => fo('land2') ? 20 : fo('land1') ? 16 : 12;
function rand() { const g = groesse(), o = (GITTER - g) / 2; return [o, o + g - 1]; }
const imFeld = (x, y) => { const [a, b] = rand(); return x >= a && x <= b && y >= a && y <= b; };
const tor = () => [rand()[1], 10];
const betten = () => haeuser().reduce((n, b) => n + Math.min(4, b.stufe), 0);
const lagerHaus = () => S.geb.filter(b => b.typ === 'stadtlager' && b.stufe > 0).sort((a, b) => b.stufe - a.stufe)[0] || haeuser()[0];
function platz() { return Math.round(60 + S.geb.filter(b => b.typ === 'stadtlager' && b.stufe > 0).reduce((n, b) => n + 150 * Math.pow(1.8, b.stufe - 1), 0)); }
const hausPlatz = b => 30 * b.stufe;
const stufeVon = ep => { let l = 1; while (ep >= epFuer(l + 1) && l < 999) l++; return l; };
const epFuer = l => Math.round(60 * Math.pow(l - 1, 1.6));
const zf = z => { const m = CFG.minLeistung / 100; return z >= 70 ? 1 : m + (1 - m) * z / 70; };   // Zustand -> Leistung
const stunde = t => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60; };
const istNacht = h => h >= 22 || h < 6;

/* ---------- Kosten ---------- */
function kostenRoh(typ, stufe) {
  const g = GEB[typ];
  if (g.stufen && g.stufen[stufe]) return g.stufen[stufe].kosten;
  const k = {}, f = Math.pow(1.9, stufe - 1);
  for (const w in g.kosten) k[w] = Math.round(g.kosten[w] * f);
  if (stufe >= 2) k.eisen = (k.eisen || 0) + 8 * Math.pow(2, stufe - 2);
  if (stufe >= 3) { k.zahnrad = (k.zahnrad || 0) + 6 * Math.pow(2, stufe - 3); k.rohr = (k.rohr || 0) + 5 * Math.pow(2, stufe - 3); }
  return k;
}
function mal(k, f) { const r = {}; for (const w in k) r[w] = Math.max(1, Math.round(k[w] * f)); return r; }
const kosten = (typ, stufe) => mal(kostenRoh(typ, stufe), CFG.kosten);
function dauer(typ, stufe) { const g = GEB[typ]; return ((g.stufen && g.stufen[stufe]) ? g.stufen[stufe].dauer : g.dauer * Math.pow(2, stufe - 1)) * CFG.baudauer; }
const reicht = k => Object.keys(k).every(w => S.lager[w] >= k[w] - 1e-6);
const fehlt = k => Object.keys(k).filter(w => S.lager[w] < k[w] - 1e-6);
function zahle(k) { if (!reicht(k)) return false; for (const w in k) { S.lager[w] -= k[w]; buche(w, -k[w]); } return true; }
function buche(w, m) { const a = m > 0 ? S.tag.plus : S.tag.minus; a[w] = (a[w] || 0) + Math.abs(m); if (m > 0) S.gesamt[w] = (S.gesamt[w] || 0) + m; }
function rein(w, m) { const vor = S.lager[w]; S.lager[w] = Math.min(Math.max(platz(), vor), vor + m); buche(w, S.lager[w] - vor); return S.lager[w] - vor; }
function repKosten(b) {
  const k = kostenRoh(b.typ, Math.max(1, b.stufe)), r = {};
  for (const w in k) r[w] = k[w] * 0.3 * CFG.kosten * (100 - b.z) / 100;
  return r;
}
const rund = k => { const r = {}; for (const w in k) { const v = Math.ceil(k[w] - 0.05); if (v > 0) r[w] = v; } return r; };

/* ---------- Wege ---------- */
/* Tempo 0 bis 1: 1 wäre das Maximum. Abnutzung bremst. */
const strTempo = s => CFG[STRASSEN[s.t].tempo] / 100 * zf(s.z);
const feldTempo = (x, y) => { const s = S.str[k2(x, y)]; return Math.max(CFG.tempoOhne / 100, s ? strTempo(s) : 0); };
const feldKosten = (x, y) => { const s = S.str[k2(x, y)]; return s ? 1 / Math.max(0.02, strTempo(s)) : 100 / CFG.tempoOhne; };
/* Alle Wege von einem Feld aus, bis zur nächsten Änderung gemerkt */
function feldVon(bx, by) {
  const id = bx + ',' + by; let e = WEGE.get(id); if (e) return e;
  const n = GITTER, d = new Float64Array(n * n).fill(1e9), von = new Int16Array(n * n).fill(-1), eimer = [[by * n + bx, 0]], voll = new Uint8Array(n * n);
  for (const b of S.geb) voll[b.y * n + b.x] = 1; const start = by * n + bx, kost = new Float64Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) kost[y * n + x] = !imFeld(x, y) ? -1 : voll[y * n + x] ? 0.5 : feldKosten(x, y);
  d[start] = 0;
  const auf = (v, c) => { let i = eimer.length; eimer.push([v, c]); while (i) { const p = (i - 1) >> 1; if (eimer[p][1] <= c) break; eimer[i] = eimer[p]; i = p; } eimer[i] = [v, c]; };
  const ab = () => { const o = eimer[0], l = eimer.pop(); if (eimer.length) { let i = 0; while (true) { let k = 2 * i + 1; if (k >= eimer.length) break; if (k + 1 < eimer.length && eimer[k + 1][1] < eimer[k][1]) k++; if (eimer[k][1] >= l[1]) break; eimer[i] = eimer[k]; i = k; } eimer[i] = l; } return o; };
  while (eimer.length) {
    const [u, c] = ab(); if (c > d[u] || (voll[u] && u !== start)) continue; const ux = u % n, uy = (u / n) | 0;
    for (let r = 0; r < 4; r++) { const x = ux + (r === 0) - (r === 1), y = uy + (r === 2) - (r === 3); if (x < 0 || y < 0 || x >= n || y >= n) continue; const v = y * n + x; if (kost[v] < 0) continue; const nd = c + kost[v]; if (nd < d[v] - 1e-4) { d[v] = nd; von[v] = u; auf(v, nd); } }
  }
  e = { d, von }; WEGE.set(id, e); return e;
}
function pfad(ax, ay, bx, by) {
  const id = ax + ',' + ay + '>' + bx + ',' + by; let e = WEGE.get(id); if (e) return e;
  const n = GITTER, f = feldVon(bx, by), a = ay * n + ax; let u = a; const p = [];
  if (f.d[a] < 1e9) while (u !== -1) { p.push([u % n, (u / n) | 0]); u = f.von[u]; } else p.push([ax, ay], [bx, by]);
  e = { k: f.d[a] < 1e9 ? f.d[a] : 40, p }; WEGE.set(id, e); return e;
}
/* Beste Stellen am Stadtrand zum Sammeln: dorthin geht es am schnellsten */
function randStellen() {
  let e = WEGE.get('rand'); if (e) return e; const l = lagerHaus(), f = feldVon(l.x, l.y), [a, b] = rand(), q = [];
  for (let i = a; i <= b; i++) for (const [x, y] of [[a, i], [b, i], [i, a], [i, b]]) if (!gebBei(x, y)) q.push([f.d[y * GITTER + x], x, y]);
  q.sort((x, y) => x[0] - y[0]); const m = q.length ? q[0][0] : 40; e = { k: m, l: q.filter(x => x[0] <= m * 1.15 + 0.5).slice(0, 8) }; if (!e.l.length) e.l = [[40, a, a]]; WEGE.set('rand', e); return e;
}
const wegF = k => 1 / (1 + CFG.wegEinfluss / 100 * k);
/* Ist das Gebäude über Straßen mit dem Tor verbunden? */
let netz = null;
function strassenNetz() {
  if (netz) return netz;
  netz = new Set(); const [tx, ty] = tor(), q = [[tx, ty]];
  if (!S.str[k2(tx, ty)]) return netz;
  netz.add(k2(tx, ty));
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = k2(x + dx, y + dy); if (S.str[k] && !netz.has(k)) { netz.add(k); q.push([x + dx, y + dy]); } } }
  return netz;
}
const amNetz = b => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => strassenNetz().has(k2(b.x + a, b.y + c)));
function kartenNeu() { WEGE.clear(); netz = null; bnetz = null; ereignis('karte'); }

/* ---------- Tagesablauf ---------- */
function tun(p, h) {
  const q = (h - SCHICHTEN[p.schicht].ab + 24) % 24;
  let a = p.haupt ? p.hauptStd : 0;
  if (q < a) return { art: 'haupt', j: p.haupt, q };
  let gearbeitet = q;
  for (const n of p.neben) { if (!n.j) continue; if (q < a + n.std) return { art: 'neben', j: n.j, q: gearbeitet }; a += n.std; }
  if (q >= 16) return { art: 'schlaf', q };
  return { art: 'frei', q };
}
const arbeitsStd = p => (p.haupt ? p.hauptStd : 0) + p.neben.reduce((s, n) => s + (n.j ? n.std : 0), 0);
function wohlstand(b) { if (!b || !b.lager) return 0; return Math.min(1, WL.filter(w => (b.lager[w] || 0) >= 4).length / 5); }
function leistung(p, a, h) {
  const l = stufeVon(p.ep[a.j] || 0), std = arbeitsStd(p);
  let e = 1.1 * (1 + 0.04 * (l - 1)) * (1 + 0.1 * fo('werkzeug')) * (1 + 0.03 * erf('blitz')) * (S.kessel.rest > 0 ? 1 + CFG.kesselBonus / 100 : 1);
  e *= Math.max(0.2, 1 - Math.max(0, a.q - CFG.muedeAb) * CFG.muedeProStunde / 100);
  e *= p.en >= 50 ? 1 : 0.4 + 0.6 * p.en / 50;
  if (istNacht(h) && !fo('laternen')) e *= 1 - CFG.nachtAbzug / 100;
  if (a.art === 'haupt') e *= 1 + klemm(14 - std, 0, 6) * 0.025; else e *= 0.85;
  return e;
}
const lernFaktor = (p, art) => art === 'haupt' ? 1 + klemm(14 - arbeitsStd(p), 0, 6) * 0.1 : 0.5;
const plaetze = b => Math.min(4, b.stufe);
const dampfAn = b => GEB[b.typ].dampf && fo('leitungen') && S.dampf > 1 && hatGeb('kesselhaus');

/* ---------- Ein Zeitschritt: h Stunden ---------- */
function schritt(t, h) {
  const std = stunde(t), belegt = {}, v = CFG.verschleiss * Math.pow(0.85, fo('vernietung')) * (1 - 0.05 * erf('regler'));
  S.kessel.rest = Math.max(0, S.kessel.rest - h); S.kessel.pause = Math.max(0, S.kessel.pause - h);
  S.fundIn -= h; if (S.fundIn <= 0) { S.fundIn = CFG.fundStunden; neuerFund(); }
  const tag = new Date(t).toDateString();
  if (S.tag.d !== tag) S.tag = { d: tag, plus: {}, minus: {} };
  wegAlter += h; if (wegAlter > 1) { wegAlter = 0; WEGE.clear(); }
  S.hand = Math.min(CFG.handMax, S.hand + h * 3600 / CFG.handLaden);

  verwalten(t); bandSchritt(h, v);
  let bauKraft = 0; const instand = []; const lh = lagerHaus();
  for (const p of S.leute) {
    const a = tun(p, std), haus = gebId(p.haus);
    p.grund = ''; p.weg = 0;
    if (a.art === 'schlaf') {
      p.en = Math.min(100, p.en + h * 11 * (0.8 + 0.3 * wohlstand(haus)) * (haus ? zf(haus.z) * (1 + 0.04 * (haus.stufe - 1)) : 0.6) * (1 + 0.2 * fo('betten')) * (1 + 0.05 * erf('nachtigall')));
      continue;
    }
    if (a.art === 'frei') { p.en = Math.min(100, p.en + 3 * h); continue; }
    const j = BERUFE[a.j]; let e = leistung(p, a, std), b = null;
    p.en = Math.max(0, p.en - h * (a.q >= 8 ? 9 : 6));
    if (j.ort) {
      b = S.geb.filter(g => g.typ === j.ort && g.stufe > 0 && (belegt[g.id] || 0) < plaetze(g)).sort((x, y) => y.stufe - x.stufe || x.id - y.id)[0];
      if (!b && !j.wild) { p.grund = hatGeb(j.ort) ? 'Kein freier Platz: ' + GEB[j.ort].name : GEB[j.ort].name + ' fehlt'; continue; }
      if (b) {
        belegt[b.id] = (belegt[b.id] || 0) + 1;
        const w1 = pfad(b.x, b.y, lh.x, lh.y), w2 = haus ? pfad(haus.x, haus.y, b.x, b.y) : w1, bd = bandLaeuft(b), wk = (bd === 1 ? 0 : bd === 2 ? w1.k / 2 : w1.k) + w2.k * 0.4;
        e *= (1 + 0.35 * (b.stufe - 1)) * zf(b.z) * wegF(wk); p.weg = 1 - wegF(wk);
        if (b.bau) e *= 0.5;
        if (bd !== 1) abrieb(w1.p, h * v * (bd ? 0.5 : 1)); abrieb(w2.p, h * v * 0.3);
        b.z = Math.max(0, b.z - 0.45 * h * v);
        if (dampfAn(b)) { S.dampf -= 3 * h; e *= 1.3; }
      } else { const q = randStellen(), f = wegF(q.k); e *= j.wild * 1.3 * f; p.weg = 1 - f; abrieb(pfad(q.l[0][1], q.l[0][2], lh.x, lh.y).p, h * v * 0.5); }
    }
    p.ort = b ? b.id : 0;
    let m = e * j.rate * h * CFG.tempo * (a.j === 'sammler' ? 1 + 0.05 * erf('maulwurf') : a.j === 'wasser' ? 1 + 0.1 * erf('glocke') : a.j === 'tueftler' ? 1 + 0.05 * erf('himmel') : 1), lernt = true;
    if (a.j === 'baumeister') { if (!S.geb.some(g => g.bau)) { p.grund = 'Keine Baustelle'; lernt = false; } else bauKraft += e; }
    else if (a.j === 'instand') instand.push([p, m]);
    else if (a.j === 'tueftler') { if (!S.forscht) { p.grund = 'Keine Forschung gewählt'; lernt = false; } else forsche(m); }
    else if (a.j === 'heizer') {
      const max = dampfMax(); m = Math.min(m, max - S.dampf); const f = m / 30;
      const g = Math.min(1, frei('kohle') / (f * 4 || 1), frei('wasser') / (f * 6 || 1));
      if (m <= 1e-9) p.grund = 'Kessel ist voll'; else if (g <= 0.001) { p.grund = 'Kohle oder Wasser fehlt'; lernt = false; }
      else { nimm('kohle', f * 4 * g); nimm('wasser', f * 6 * g); S.dampf += m * g; }
    } else {
      let ware = j.ware, br = j.braucht;
      if (a.j === 'mechaniker') { ware = b.teil || 'zahnrad'; br = TEILE[ware].braucht; m *= TEILE[ware].faktor; }
      if (br) {
        let g = 1; for (const w in br) g = Math.min(g, frei(w) / (br[w] * m));
        if (g < 0.999 && g < 0.05) { const w = Object.keys(br).find(x => frei(x) < br[x] * m); p.grund = WAREN[w].name + ' fehlt'; lernt = false; }
        g = Math.max(0, g); m *= g; for (const w in br) nimm(w, br[w] * m);
      }
      if (m > 0) { if (verteile(ware, m, haus)) p.grund = 'Lager voll: ' + WAREN[ware].name; }
    }
    if (lernt) p.ep[a.j] = (p.ep[a.j] || 0) + 10 * h * lernFaktor(p, a.art) * CFG.lernen * (1 + 0.05 * erf('orgel'));
  }

  /* Baustellen */
  let i = 0;
  for (const b of S.geb) if (b.bau) { b.bau.rest -= h * (1 + (i++ === 0 ? bauKraft : 0)); if (b.bau.rest <= 0) fertig(b); }

  /* Verschleiß und Haushalte */
  const an = S.anteil / 100;
  for (const b of S.geb) {
    if (b.stufe < 1 || GEB[b.typ].sonder) continue;
    if (GEB[b.typ].masch) { maschine(b, h, v); if (b.rep) b.mf = flicke(b, 20 * h) || !b.rep ? 0 : 1; continue; }
    b.z = Math.max(0, b.z - 0.18 * h * v * (b.typ === 'wohnhaus' ? 1 + (an - 0.2) * 2 : 1));
    if (b.typ === 'wohnhaus') haushalt(b, h);
    if (b.rep) b.mf = flicke(b, 20 * h) || !b.rep ? 0 : 1;
  }
  for (const k in S.str) { const s = S.str[k]; s.z = Math.max(0, s.z - 0.05 * h * v); }
  for (const r of S.roboter) if (r.aufg === 'rep') { roboEnergie(r, h) ? instand.push([r, 6 * h * (1 + 0.4 * r.teile.arme) * (1 + 0.13 * r.teile.lauf) * zf(r.z) * CFG.tempo]) : 0; roboZehrt(r, h, v); }

  /* Instandhalter: immer das Schlimmste zuerst */
  for (const [p, m] of instand) {
    const l = S.geb.filter(b => b.stufe > 0 && b.z < 90).map(b => [b.z, b]).concat(Object.values(S.str).filter(s => s.z < 80).map(s => [s.z + 10, s]), Object.values(S.band).filter(s => s.z < 85).map(s => [s.z, s]), S.roboter.filter(r => r.z < 80).map(r => [r.z, r])).sort((a, b) => a[0] - b[0]);
    let ok = false;
    for (const [, o] of l.slice(0, 6)) if (o.typ ? flicke(o, m) : o.teile ? flickeRoboT(o, m) : o.t ? flickeStr(o, m * 3) : flickeBand(o, m * 3)) { ok = true; break; }
    if (!ok) p.grund = l.length ? 'Material zum Reparieren fehlt' : 'Alles in Schuss';
  }

  /* Kessel und Roboter */
  const kh = S.geb.find(b => b.typ === 'kesselhaus' && b.stufe > 0);
  if (kh && fo('feuerung') && S.dampf < dampfMax()) {
    const f = Math.min(0.4 * h * zf(kh.z) * (1 + 0.35 * (kh.stufe - 1)), frei('kohle') / 4, frei('wasser') / 6);
    if (f > 0) { nimm('kohle', f * 4); nimm('wasser', f * 6); S.dampf += f * 30; }
  }
  for (const r of S.roboter) {
    if (r.aufg === 'rep') continue;
    if (S.lager[r.aufg] >= platz() - 0.01) { r.an = true; r.voll = 1; continue; } r.voll = 0;
    if (!roboEnergie(r, h)) continue;
    roboZehrt(r, h, v); rein(r.aufg, roboProH(r) * h);
  }
  S.dampf = klemm(S.dampf, 0, dampfMax());

  /* Zuzug */
  if (S.leute.length === 1) { if (freiesHaus()) S.zuzug += h; if (S.zuzug >= CFG.ersterZuzug) ankunft(); }
  else { S.zuzug += h; if (S.zuzug >= zuzugDauer()) { if (freiesHaus()) ankunft(); else S.zuzug = zuzugDauer(); } }

  S.handelIn -= h; if (S.handelIn <= 0) { S.handelIn = CFG.handelStunden; handeln(); }
  const zj = zielJetzt(); if (zj && zj[1](S)) {
    const z = zj; S.zielOk[z[3]] = 1; for (const w in z[2]) rein(w, z[2][w]);
    melde('Ziel erreicht! ' + kText(z[2]) + ' erhalten.', 'gut'); notiz('Ziel erreicht: ' + z[0] + '.');
  }
}
const zielJetzt = () => ZIELE.find(z => !S.zielOk[z[3]]);
const kText = k => Object.keys(k).map(w => k[w] + ' ' + WAREN[w].name).join(', ');
const frei = w => Math.max(0, S.lager[w] - S.reserve[w]);
function nimm(w, m) { S.lager[w] = Math.max(0, S.lager[w] - m); buche(w, -m); }
const dampfMax = () => { const k = S.geb.find(b => b.typ === 'kesselhaus' && b.stufe > 0); return k ? 200 * k.stufe : 0; };
const zuzugDauer = () => S.leute.length === 1 ? CFG.ersterZuzug : CFG.zuzugStunden * (1 - 0.05 * erf('kutsche')) * (1 + CFG.zuzugPlus / 100 * (S.leute.length - 2));
const bewohner = b => S.leute.filter(p => p.haus === b.id);
const freiesHaus = () => haeuser().find(b => bewohner(b).length < Math.min(4, b.stufe) && amNetz(b));
function ankunft() {
  const b = freiesHaus(); S.zuzug = 0; const p = neuerBewohner(b.id);
  notiz(p.name + ' ist zu Fuß angekommen.'); melde(p.name + ' ist angekommen und sucht Arbeit.', 'gut'); ereignis('ankunft', p);
}
function abrieb(p, h) { for (const [x, y] of p) { const s = S.str[k2(x, y)]; if (s) s.z = Math.max(0, s.z - STRASSEN[s.t].abrieb * h); } }
/* Aufteilung Stadt / Haushalt. Gibt true zurück, wenn das Stadtlager voll ist. */
function verteile(w, m, haus) {
  const s = haus ? S.anteil / 100 : 1; let fuerStadt = m * s; const privat = m - fuerStadt;
  if (haus) { const l = haus.lager, da = l[w] || 0, passt = Math.min(privat, Math.max(0, hausPlatz(haus) - da)); l[w] = da + passt; fuerStadt += (privat - passt) * 0.5; }
  return rein(w, fuerStadt) < fuerStadt * 0.5 && S.lager[w] >= platz() - 0.01;
}
function haushalt(b, h) {
  const n = bewohner(b).length, l = b.lager || (b.lager = {});
  for (const w of WL) if (l[w] > 0) l[w] = Math.max(0, l[w] - 0.04 * h * n);
  if (n && b.z < 95) {                                  // Haushalte flicken ihr Haus selbst
    const hz = Math.min(l.holz || 0, 0.5 * h), sr = Math.min(l.schrott || 0, 0.5 * h);
    l.holz = (l.holz || 0) - hz; l.schrott = (l.schrott || 0) - sr; b.z = Math.min(100, b.z + (hz + sr) * 0.7);
  }
}
function flicke(b, pkt) {
  const p = Math.min(pkt, 100 - b.z), k = kostenRoh(b.typ, b.stufe);
  if (p <= 0.001) { b.rep = 0; b.z = 100; return false; }
  const f = 0.3 * CFG.kosten * p / 100;
  for (const w in k) if (S.lager[w] < k[w] * f) return false;
  for (const w in k) nimm(w, k[w] * f);
  b.z += p; if (b.z >= 99.9) { b.z = 100; b.rep = 0; } return true;
}
function flickeStr(s, pkt) {
  const p = Math.min(pkt, 100 - s.z), k = STRASSEN[s.t].kosten, f = 0.4 * CFG.kosten * p / 100;
  for (const w in k) if (S.lager[w] < k[w] * f) return false;
  for (const w in k) nimm(w, k[w] * f); s.z += p; return true;
}
function fertig(b) {
  const neu = b.stufe === 0; b.stufe++; delete b.bau; b.z = 100;
  if (b.typ === 'wohnhaus' && !b.lager) b.lager = {};
  const t = GEB[b.typ].name + (neu ? ' ist fertig gebaut.' : ' hat jetzt Stufe ' + b.stufe + '.');
  notiz(t); melde(t, 'gut'); kartenNeu();
}
function forsche(m) {
  const f = S.forscht; f.hat += m; if (f.hat < f.soll) return;
  S.forschung[f.id] = fo(f.id) + 1; S.forscht = null; const n = FORSCHUNG[f.id].name;
  if (f.id === 'land1' || f.id === 'land2') { const [, b] = rand(); for (let x = 10; x <= b; x++) if (!gebBei(x, 10) && !S.str[k2(x, 10)] && x > b - 2) S.str[k2(x, 10)] = { t: 1, z: 100 }; S.fund = S.fund.filter(q => !imFeld(q.x, q.y)); ereignis('boden'); }
  notiz('Erforscht: ' + n + '.'); melde('Erforscht: ' + n, 'gut'); kartenNeu();
}

/* ---------- Maschinen auf Zeit ---------- */
const maschProH = b => CFG[GEB[b.typ].masch] * CFG.tempo * zf(b.z);
const maschBraucht = (typ, std) => mal(GEB[typ].brennt, std * CFG.maschBrennstoff);
const maschMax = () => CFG.maschMax + fo('feuerung2');
function maschine(b, h, v) {
  const w = GEB[b.typ].ware; b.mp = 0;
  if (!b.lauf) { if (b.kuehl > 0) b.kuehl = Math.max(0, b.kuehl - h); return; }
  if (S.lager[w] >= platz() - 0.01) { b.mp = 1; return; }                 // Lager voll: warten, nichts verbrauchen
  const d = Math.min(h, b.lauf.rest), m = rein(w, maschProH(b) * d);
  b.lauf.menge += m; b.lauf.rest -= d; b.z = Math.max(0, b.z - CFG.maschAbnutzung * v * d);
  if (b.lauf.rest <= 1e-6) { const t = GEB[b.typ].name + ' ist fertig: ' + Math.round(b.lauf.menge) + ' ' + WAREN[w].name + '.'; notiz(t); melde(t, 'gut'); maschAus(b); }
}
function maschAus(b) { b.kuehl = (b.lauf.ges - Math.max(0, b.lauf.rest)) * CFG.maschKuehl / 100; b.lauf = null; b.mp = 0; }
function maschAn(b, std) {
  const n = GEB[b.typ].name; if (b.lauf) return n + ' läuft schon'; if (b.kuehl > 0) return n + ' kühlt noch ab';
  if (S.geb.filter(x => x.lauf).length >= maschMax()) return maschMax() === 1 ? 'Es läuft schon eine Maschine' : 'Es laufen schon ' + maschMax() + ' Maschinen';
  const k = maschBraucht(b.typ, std); if (!zahle(k)) return fehlText(k);
  b.lauf = { rest: std, ges: std, menge: 0, k };
}
/* Vorzeitig abstellen: unverbrauchter Brennstoff kommt zurück */
function maschStopp(b) { if (!b.lauf) return; const f = b.lauf.rest / b.lauf.ges; for (const w in b.lauf.k) rein(w, b.lauf.k[w] * f); maschAus(b); }

/* ---------- Tauschhandel ---------- */
const preis = (w, menge, soll) => WAREN[w].wert * klemm(soll / (menge + 2), 0.4, 3);
function handeln() {
  const h = haeuser().filter(b => bewohner(b).length);
  const anz = Math.round(h.length * (1.2 - S.anteil / 100));
  for (let i = 0; i < Math.max(1, anz) && h.length > 1; i++) {
    const a = wuerfel(h), b = wuerfel(h); if (a === b) continue;
    let best = null;
    for (const g of WL) for (const n of WL) {
      if (g === n || (a.lager[g] || 0) < 6 || (b.lager[n] || 0) < 4) continue;
      const nutzen = preis(n, a.lager[n] || 0, 15) / WAREN[n].wert * preis(g, b.lager[g] || 0, 15) / WAREN[g].wert;
      if (nutzen > 1.4 && (!best || nutzen > best.nutzen)) best = { g, n, nutzen };
    }
    if (!best) continue;
    const { g, n } = best, kurs = preis(n, a.lager[n] || 0, 15) / preis(g, a.lager[g], 15);
    let mn = Math.max(1, Math.min(5, Math.floor((b.lager[n] || 0) / 3))), mg = Math.max(1, Math.round(mn * klemm(kurs, 0.2, 8)));
    if (mg > a.lager[g] * 0.6) { mg = Math.floor(a.lager[g] * 0.6); mn = Math.max(1, Math.round(mg / kurs)); }
    if (mg < 1 || mn > (b.lager[n] || 0)) continue;
    a.lager[g] -= mg; b.lager[g] = (b.lager[g] || 0) + mg; b.lager[n] -= mn; a.lager[n] = (a.lager[n] || 0) + mn;
    const pa = bewohner(a)[0], pb = bewohner(b)[0];
    S.handel.unshift([S.t, pa.name, mg, g, mn, n, pb.name]); if (S.handel.length > 20) S.handel.length = 20;
    ereignis('handel', a, b);
  }
  /* Angebote der Haushalte an die Stadt */
  S.angebote = S.angebote.filter(o => o.bis > S.t && gebId(o.haus));
  if (S.angebote.length < 3 && h.length) {
    const b = wuerfel(h), g = WL.filter(w => (b.lager[w] || 0) >= 8), n = WL.filter(w => (b.lager[w] || 0) < 4 && (S.gesamt[w] || 0) > 0);
    if (g.length && n.length) {
      const gg = wuerfel(g), nn = wuerfel(n.filter(w => w !== gg)); if (!nn) return;
      const mg = Math.floor(b.lager[gg] * 0.6), mn = Math.max(1, Math.round(mg * WAREN[gg].wert / WAREN[nn].wert * 0.85));
      S.angebote.push({ id: S.nr++, haus: b.id, wer: bewohner(b)[0].name, g: gg, mg, n: nn, mn, bis: S.t + 8 * 3600e3 });
    }
  }
}
function tausche(id) {
  const o = S.angebote.find(a => a.id === id), b = o && gebId(o.haus); if (!b) return 'Das Angebot ist abgelaufen';
  if (S.lager[o.n] < o.mn) return WAREN[o.n].name + ' fehlt im Stadtlager';
  if ((b.lager[o.g] || 0) < o.mg) { S.angebote = S.angebote.filter(a => a !== o); return 'Der Haushalt hat die Ware nicht mehr'; }
  if (S.lager[o.g] + o.mg > platz()) return 'Im Stadtlager ist kein Platz für ' + WAREN[o.g].name;
  nimm(o.n, o.mn); rein(o.g, o.mg); b.lager[o.g] -= o.mg; b.lager[o.n] = (b.lager[o.n] || 0) + o.mn;
  S.angebote = S.angebote.filter(a => a !== o); ereignis('handel', b, lagerHaus());
}

/* ---------- Aktionen (geben bei Problemen einen Text zurück) ---------- */
const fehlText = k => 'Es fehlt: ' + fehlt(k).map(w => Math.ceil(k[w] - S.lager[w]) + ' ' + WAREN[w].name).join(', ');
const baustellenVoll = () => S.geb.filter(b => b.bau).length >= CFG.baustellen;
function bauFrei(x, y) { if (!imFeld(x, y)) return 'Außerhalb der Stadtgrenze'; if (gebBei(x, y)) return 'Hier steht schon etwas'; if (S.str[k2(x, y)]) return 'Hier ist eine Straße'; if (S.band && S.band[k2(x, y)]) return 'Hier läuft ein Förderband'; }
function baue(typ, x, y) {
  const g = GEB[typ]; let f = bauFrei(x, y); if (f) return f;
  if (g.forschung && !fo(g.forschung)) return 'Erst erforschen: ' + FORSCHUNG[g.forschung].name;
  if (g.einmal && S.geb.some(b => b.typ === typ)) return 'Davon gibt es nur eines';
  if (baustellenVoll()) return 'Schon ' + CFG.baustellen + ' Baustellen offen';
  const k = kosten(typ, 1); if (!zahle(k)) return fehlText(k);
  const d = dauer(typ, 1); S.geb.push({ id: S.nr++, typ, x, y, stufe: 0, z: 100, bau: { rest: d, ges: d } }); kartenNeu();
}
function ausbauen(b) {
  if (GEB[b.typ].masch) return 'Diese Maschine hat nur eine Stufe'; if (GEB[b.typ].fest) return 'Dieses Gebäude hat nur eine Stufe';
  if (b.bau) return 'Hier wird schon gebaut'; if (b.stufe >= MAXSTUFE) return 'Höchste Stufe erreicht';
  if (baustellenVoll()) return 'Schon ' + CFG.baustellen + ' Baustellen offen';
  const k = kosten(b.typ, b.stufe + 1); if (!zahle(k)) return fehlText(k);
  const d = dauer(b.typ, b.stufe + 1); b.bau = { rest: d, ges: d }; ereignis('karte');
}
function strasse(t, x, y) {
  const s = STRASSEN[t], da = S.str[k2(x, y)];
  if (!imFeld(x, y)) return 'Außerhalb der Stadtgrenze'; if (gebBei(x, y)) return 'Hier steht ein Gebäude';
  if (s.forschung && !fo(s.forschung)) return 'Erst erforschen: ' + FORSCHUNG[s.forschung].name;
  if (da && da.t >= t && da.z > 95) return 'Hier liegt schon ' + STRASSEN[da.t].name;
  if (da && da.t > t) return 'Hier liegt schon Pflaster';
  const k = mal(s.kosten, CFG.kosten); if (!zahle(k)) return fehlText(k);
  S.str[k2(x, y)] = { t, z: 100 }; kartenNeu();
}
function strasseWeg(x, y) {
  const [tx, ty] = tor(); if (x === tx && y === ty) return 'Am Stadttor muss ein Weg bleiben';
  if (!S.str[k2(x, y)]) return 'Hier ist keine Straße'; delete S.str[k2(x, y)]; kartenNeu();
}
const versetzKosten = b => mal(kostenRoh(b.typ, 1), CFG.versetzen / 100 * CFG.kosten);
function versetze(b, x, y) { const f = bauFrei(x, y); if (f) return f; const k = CFG.versetzen ? versetzKosten(b) : {}; if (!zahle(k)) return fehlText(k); b.x = x; b.y = y; kartenNeu(); }
function abreissen(b) {
  if (b.typ === 'altkessel') return 'Der Stadtkessel bleibt stehen';
  if (b.typ === 'wohnhaus' && b.stufe > 0) {
    if (haeuser().length < 2) return 'Das letzte Wohnhaus bleibt stehen';
    const ziel = haeuser().filter(o => o !== b), pl = ziel.reduce((n, o) => n + Math.max(0, Math.min(4, o.stufe) - bewohner(o).length), 0);
    if (pl < bewohner(b).length) return 'Für die Bewohner ist woanders kein Bett frei';
    for (const p of bewohner(b)) p.haus = ziel.find(o => bewohner(o).length < Math.min(4, o.stufe)).id;
  }
  const k = kosten(b.typ, 1); for (const w in k) rein(w, k[w] * (b.stufe ? CFG.abriss / 100 : 0.9));
  S.geb = S.geb.filter(o => o !== b); kartenNeu();
}
const wissenSoll = id => { if (id === 'roboter') return CFG.roboWissen; const f = FORSCHUNG[id]; return Math.round(f.wissen * Math.pow(1.8, fo(id))); };
const forschKosten = id => mal(FORSCHUNG[id].kosten, CFG.kosten * Math.pow(1.8, fo(id)));
function starteForschung(id) {
  const f = FORSCHUNG[id]; if (S.forscht) return 'Es wird schon geforscht';
  if (!hatGeb('tueftlerstube')) return 'Dafür brauchst du eine Tüftlerstube';
  if (f.nach && !fo(f.nach)) return 'Erst erforschen: ' + FORSCHUNG[f.nach].name;
  if (fo(id) >= (f.mehr || 1)) return 'Schon erforscht';
  const k = forschKosten(id); if (!zahle(k)) return fehlText(k);
  S.forscht = { id, hat: 0, soll: wissenSoll(id) };
}
function handgriff(w, n) {
  const voll = S.hand >= 1; if (S.lager[w] >= platz()) return 'Lager voll: ' + WAREN[w].name;
  if (voll) S.hand--; rein(w, voll ? CFG.handMenge : CFG.handLeer);
}
function mithelfen(b) { if (S.hand < 1) return 'Keine Handgriffe übrig'; if (!b.bau) return; S.hand--; b.bau.rest -= 1 / 60; if (b.bau.rest <= 0) fertig(b); }
/* ---------- Dampfroboter ---------- */
const roboMax = () => CFG.roboterMax + fo('roboter2');
const roboSumme = r => Object.values(r.teile).reduce((a, b) => a + b, 0);
const saeubern = k => { for (const w in k) if (!(k[w] > 0)) delete k[w]; return k; };
const roboKosten = () => mal(ROBOTER_KOSTEN(S.roboter.length), CFG.kosten);
const teilKosten = (r, t) => mal(saeubern(ROBOTEILE[t].kosten(r.teile[t] + 1)), CFG.kosten);
function baueRoboter() {
  if (!fo('roboter')) return 'Erst erforschen: Dampfroboter';
  if (S.roboter.length >= roboMax()) return 'Mehr Roboter gehen erst mit der Forschung „Roboterwerk“';
  const k = roboKosten(); if (!zahle(k)) return fehlText(k); const n = S.roboter.length + 1;
  S.roboter.push({ id: S.nr++, name: 'Blechkamerad ' + n, aufg: 'schrott', z: 100, an: true, teile: { arme: 0, lauf: 0, kessel: 0, panzer: 0 } });
  notiz((n === 1 ? 'Der erste Dampfroboter' : 'Blechkamerad ' + n) + ' stampft los.'); melde('Dein Dampfroboter stampft los!', 'gut');
}
function verbessere(r, t) { if (r.teile[t] >= 5) return 'Höchste Stufe erreicht'; const k = teilKosten(r, t); if (!zahle(k)) return fehlText(k); r.teile[t]++; notiz(r.name + ': ' + ROBOTEILE[t].name + ' auf Stufe ' + r.teile[t] + '.'); }
const roboOrt = r => { const t = { holz: 'saegewerk', schrott: 'schrottplatz', wasser: 'brunnen' }[r.aufg]; return S.geb.find(b => b.typ === t && b.stufe > 0); };
function roboProH(r) {
  const l = lagerHaus(), b = roboOrt(r), k = b ? pfad(b.x, b.y, l.x, l.y).k : randStellen().k;
  return CFG.roboLeistung * (1 + 0.4 * r.teile.arme) * (1 + 0.134 * r.teile.lauf) * (1.25 * wegF(k * (1 - 0.12 * r.teile.lauf))) * zf(r.z) * CFG.tempo;
}
/* Erst Dampf vom Kesselhaus, sonst eigener kleiner Kessel */
function roboEnergie(r, h) {
  const f = h * (1 - 0.13 * r.teile.kessel), d = CFG.roboDampf * f, ko = CFG.roboKohle * f, wa = CFG.roboWasser * f;
  if (hatGeb('kesselhaus') && S.dampf > d + 5) { S.dampf -= d; r.quelle = 'dampf'; r.an = true; return true; }
  if (frei('kohle') >= ko && frei('wasser') >= wa) { nimm('kohle', ko); nimm('wasser', wa); r.quelle = 'kessel'; r.an = true; return true; }
  r.an = false; return false;
}
function roboZehrt(r, h, v) { if (r.an) r.z = Math.max(0, r.z - 0.4 * h * v * (1 - 0.14 * r.teile.panzer) * CFG.roboAbnutzung / 100); }
const roboRepRoh = r => roboSumme(r) ? { schrott: 25, eisen: 5 } : { schrott: 30 };
const roboRep = r => { const k = roboRepRoh(r), q = {}; for (const w in k) q[w] = k[w] * CFG.kosten * (100 - r.z) / 100; return rund(q); };
function flickeRobo(r) { const k = roboRep(r); if (!zahle(k)) return fehlText(k); r.z = 100; }
function flickeRoboT(r, pkt) { const p = Math.min(pkt, 100 - r.z), k = roboRepRoh(r), f = CFG.kosten * p / 100; for (const w in k) if (S.lager[w] < k[w] * f) return false; for (const w in k) nimm(w, k[w] * f); r.z += p; return p > 0; }

/* ---------- Förderbänder ---------- */
let bnetz = null;
const RICHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const bandGeb = b => b.stufe > 0 && b.typ !== 'stadtlager' && ['saegewerk', 'schrottplatz', 'brunnen', 'koehlerei', 'schmiede', 'werkstatt'].includes(b.typ);
function bandNetz() {
  if (bnetz) return bnetz; bnetz = { geb: new Map(), netze: [], genutzt: 0 }; const da = new Set(), pos = new Map(S.geb.map(b => [k2(b.x, b.y), b]));
  for (const k0 in S.band) {
    if (da.has(k0)) continue; const n = { felder: [k0], geb: new Map() }; da.add(k0);
    for (let i = 0; i < n.felder.length; i++) { const [x, y] = n.felder[i].split(',').map(Number); for (const [dx, dy] of RICHT) { const k = k2(x + dx, y + dy), b = pos.get(k); if (S.band[k] && !da.has(k)) { da.add(k); n.felder.push(k); } if (b && (bandGeb(b) || (b.typ === 'stadtlager' && b.stufe > 0))) { if (!n.geb.has(b)) n.geb.set(b, []); n.geb.get(b).push(n.felder[i]); } } }
    bnetz.netze.push(n); const lager = [...n.geb.keys()].filter(b => b.typ === 'stadtlager'), betr = [...n.geb.keys()].filter(b => b.typ !== 'stadtlager');
    for (const b of betr) {
      const ziele = lager.length ? lager : betr.filter(o => o !== b); if (!ziele.length) continue;
      const von = new Map(n.geb.get(b).map(k => [k, null])), q = [...von.keys()]; let ende = null, ziel = null;
      for (let i = 0; i < q.length && !ende; i++) { ziel = ziele.find(z => n.geb.get(z).includes(q[i])); if (ziel) { ende = q[i]; break; } const [x, y] = q[i].split(',').map(Number); for (const [dx, dy] of RICHT) { const k = k2(x + dx, y + dy); if (S.band[k] && !von.has(k)) { von.set(k, q[i]); q.push(k); } } }
      if (!ende) continue; const p = []; for (let k = ende; k; k = von.get(k)) p.unshift(k.split(',').map(Number)); if (!bnetz.geb.has(b.id) || bnetz.geb.get(b.id).art > (lager.length ? 1 : 2)) bnetz.geb.set(b.id, { art: lager.length ? 1 : 2, netz: n, p, ziel }); n.nutzt = 1;
    }
  }
  bnetz.genutzt = bnetz.netze.filter(n => n.nutzt).reduce((a, n) => a + n.felder.length, 0); return bnetz;
}
const bandVon = b => bandNetz().geb.get(b.id);
function bandSchritt(h, v) {
  const n = bandNetz(); if (!n.genutzt) { S.bandAn = 0; return; } const d = n.genutzt * CFG.bandDampf * h;
  const ko = n.genutzt * CFG.bandKohle * h; S.bandAn = 0;
  if (hatGeb('kesselhaus') && S.dampf >= d) { S.dampf -= d; S.bandAn = 1; } else if (frei('kohle') >= ko) { nimm('kohle', ko); S.bandAn = 1; }
  for (const q of n.netze) { q.ganz = true; for (const k of q.felder) { const s = S.band[k]; if (S.bandAn && q.nutzt) s.z = Math.max(0, s.z - 0.12 * h * v * CFG.bandAbnutzung / 100); if (s.z < 15) q.ganz = false; } }
}
const bandLaeuft = b => { if (!S.bandAn) return 0; const e = bandVon(b); return e && e.netz.ganz !== false ? e.art : 0; };
const bandKosten = () => mal(BAND_KOSTEN, CFG.kosten);
function verlegeBand(x, y) {
  if (!fo('band')) return 'Erst erforschen: Förderbänder'; if (!imFeld(x, y)) return 'Außerhalb der Stadtgrenze'; if (gebBei(x, y)) return 'Hier steht ein Gebäude'; if (S.band[k2(x, y)]) return 'Hier läuft schon ein Band';
  const vor = new Set([...bandNetz().geb].filter(e => e[1].art === 1).map(e => e[0])), k = bandKosten(); if (!zahle(k)) return fehlText(k); S.band[k2(x, y)] = { z: 100 }; kartenNeu();
  for (const [id, e] of bandNetz().geb) if (e.art === 1 && !vor.has(id)) melde(GEB[gebId(id).typ].name + ' ist ans Stadtlager angeschlossen.', 'gut');
}
function entferneBand(x, y) { const k = k2(x, y); if (!S.band[k]) return 'Hier ist kein Förderband'; delete S.band[k]; for (const w in BAND_KOSTEN) rein(w, BAND_KOSTEN[w] * CFG.kosten * CFG.abriss / 100); kartenNeu(); }
function flickeBand(s, pkt) { const p = Math.min(pkt, 100 - s.z), f = 0.4 * CFG.kosten * p / 100; for (const w in BAND_KOSTEN) if (S.lager[w] < BAND_KOSTEN[w] * f) return false; for (const w in BAND_KOSTEN) nimm(w, BAND_KOSTEN[w] * f); s.z += p; return p > 0; }

/* ---------- Stadtverwalter ---------- */
const verwalterDa = () => S.geb.some(b => b.typ === 'verwalterbuero' && b.stufe > 0 && b.z > 15);
const verwalterAn = () => !!(S.verw.an && verwalterDa());
const schichtJetzt = t => { const h = stunde(t); return h >= 6 && h < 14 ? 'frueh' : h >= 14 && h < 22 ? 'spaet' : 'nacht'; };
function verwalten(t) {
  if (!verwalterAn()) return; const s = schichtJetzt(t), id = new Date(t - 6 * 3600e3).toDateString() + s;
  if (S.verw.schicht !== id) { S.verw.schicht = id; einteilen(S.leute.filter(p => !p.fest && p.schicht === s), t); }
  const neu = S.leute.filter(p => !p.fest && !p.haupt); if (neu.length) { for (const p of neu) { const z = { frueh: 0, spaet: 0, nacht: 0.5 }; S.leute.forEach(q => { if (q !== p && q.haupt) z[q.schicht]++; }); p.schicht = Object.keys(z).sort((a, b) => z[a] - z[b])[0]; einteilen([p], t); } }
}
/* Bedarf je Beruf: 0 = nichts zu tun, 1 = dringend */
function bedarf() {
  const v = S.verw, pl = platz(), l = {}, fehlend = w => klemm(1 - S.lager[w] / Math.max(1, Math.min(v.ziel[w] || 1, pl * 0.95)), 0, 1), g = p => 1.1 - v.prio.indexOf(p) * 0.12, da = k => Object.keys(k).every(w => frei(w) > 3);
  for (const [j, w] of [['holz', 'holz'], ['sammler', 'schrott'], ['wasser', 'wasser']]) l[j] = g('rohstoffe') * Math.max(0.04, fehlend(w));
  if (hatGeb('koehlerei')) l.koehler = g('kohle') * fehlend('kohle') * (da(BERUFE.koehler.braucht) ? 1 : 0.1);
  if (hatGeb('schmiede')) l.schmied = g('eisen') * fehlend('eisen') * (da(BERUFE.schmied.braucht) ? 1 : 0.1);
  if (hatGeb('werkstatt')) l.mechaniker = g('teile') * Math.max(fehlend('zahnrad'), fehlend('rohr')) * (frei('eisen') > 3 ? 1 : 0.1);
  if (hatGeb('kesselhaus')) l.heizer = g('dampf') * klemm(1 - S.dampf / (dampfMax() * 0.8), 0, 1) * (frei('kohle') > 3 ? 1 : 0.1);
  if (hatGeb('tueftlerstube') && S.forscht) l.tueftler = g('forschung') * 0.7;
  if (S.geb.some(b => b.bau)) l.baumeister = g('bauen') * 0.55;
  const alle = S.geb.filter(b => b.stufe > 0 && !GEB[b.typ].sonder).concat(Object.values(S.str)), alt = alle.reduce((a, b) => a + klemm((92 - b.z) / 50, 0, 1), 0) / (alle.length || 1); l.instand = g('reparieren') * klemm(alt * 1.6, 0, 1); return l;
}
function einteilen(wer, t) {
  if (!wer.length) return 0; const b = bedarf(), zahl = {}, frisch = new Set(wer); let n = 0;
  for (const w of S.geb) if (w.typ === 'werkstatt') w.teil = S.lager.zahnrad / (S.verw.ziel.zahnrad || 1) <= S.lager.rohr / (S.verw.ziel.rohr || 1) ? 'zahnrad' : 'rohr';
  const zaehl = p => { if (p.haupt) zahl[p.haupt] = (zahl[p.haupt] || 0) + 1; p.neben.forEach(q => { if (q.j) zahl[q.j] = (zahl[q.j] || 0) + q.std / 10; }); };
  S.leute.forEach(p => { if (!frisch.has(p)) zaehl(p); });
  const voll = (j, p) => { const o = BERUFE[j].ort; if (!o || BERUFE[j].wild) return false; const pl = S.geb.filter(g => g.typ === o && g.stufe > 0).reduce((a, g) => a + plaetze(g), 0); return S.leute.filter(q => q !== p && !(frisch.has(q) && !q.neu_) && q.haupt === j && q.schicht === p.schicht).length >= pl; };
  const beste = (p, ohne, bleib) => { let m = null, mw = -1; for (const j in b) { if (ohne.includes(j) || voll(j, p) || (j === 'baumeister' && (zahl[j] || 0) >= 2) || (j === 'instand' && (zahl[j] || 0) >= Math.ceil(S.leute.length / 4))) continue; const w = b[j] / (1 + (zahl[j] || 0) * (BERUFE[j].wild ? 0.7 : 1)) * (1 + 0.03 * stufeVon(p.ep[j] || 0)) * (bleib && p.haupt === j ? 1.6 : 1); if (w > mw) { mw = w; m = j; } } return m; };
  /* Wer am meisten kann, wird zuerst eingeteilt */
  for (const p of wer.slice().sort((x, y) => Math.max(0, ...Object.values(y.ep)) - Math.max(0, ...Object.values(x.ep)))) {
    const darf = !p.haupt || !p.seit || t - p.seit >= CFG.umschulen * 3600e3 * 0.98, j = darf ? beste(p, [], true) || 'holz' : p.haupt;
    if (j !== p.haupt) { notiz('Der Verwalter macht ' + p.name + ' zum ' + BERUFE[j].name + '.'); p.haupt = j; p.seit = t; n++; } p.neu_ = 1; zahl[j] = (zahl[j] || 0) + 1;
    const s = Math.min(S.verw.neben, CFG.nebenMax), teile = s > 3 ? [Math.ceil(s / 2), Math.floor(s / 2)] : s ? [s] : []; p.neben = [];
    for (const std of teile) { const k = beste(p, [j, ...p.neben.map(q => q.j)], false); if (k) { p.neben.push({ j: k, std }); zahl[k] = (zahl[k] || 0) + std / 10; } }
  }
  wer.forEach(p => delete p.neu_); return n;
}
function flickeAlleStr() {
  let n = 0, voll = 0; for (const s of Object.values(S.str).sort((a, b) => a.z - b.z)) if (s.z < 95) { flickeStr(s, 100) ? n++ : voll++; }
  WEGE.clear(); ereignis('karte'); return voll ? (n ? n + ' Felder repariert, für den Rest fehlt Material' : 'Material zum Reparieren fehlt') : n ? '' : 'Alle Straßen sind in Schuss';
}

/* ---------- Hinweise: wo hakt es? ---------- */
function hinweise() {
  const l = [], pl = platz();
  const ohne = S.leute.filter(p => !p.haupt); if (ohne.length) l.push(['schlecht', ohne.length === 1 ? ohne[0].name + ' hat keinen Hauptberuf' : ohne.length + ' Bewohner haben keinen Hauptberuf', 'leute']);
  const gr = {}; for (const p of S.leute) if (p.grund && !/Schuss|Kessel ist voll/.test(p.grund)) (gr[p.grund] = gr[p.grund] || []).push(p.name.split(' ')[0]);
  for (const g in gr) l.push(['schlecht', g + ' (' + gr[g].slice(0, 3).join(', ') + (gr[g].length > 3 ? ' …' : '') + ')', 'leute']);
  for (const w of WL) if (S.lager[w] >= pl - 0.5) l.push(['warn', WAREN[w].name + ': Stadtlager ist voll', 'lager']);
  for (const b of haeuser()) if (!amNetz(b)) l.push(['schlecht', 'Ein Wohnhaus hat keine Straße zum Stadttor', 'bauen']);
  if (!freiesHaus()) l.push(['warn', 'Kein freies Bett: Zuzug pausiert', 'bauen']);
  for (const b of S.geb) if (b.lauf && b.mp) l.push(['warn', GEB[b.typ].name + ' wartet: Lager voll', 'werkbank']);
  const k = S.geb.filter(b => b.stufe > 0 && b.z < 50); if (k.length) l.push(['schlecht', k.length + (k.length > 1 ? ' Gebäude sind' : ' Gebäude ist') + ' stark abgenutzt', 'stadt']);
  const s = Object.values(S.str).filter(x => x.z < 50).length; if (s) l.push(['schlecht', s + ' Straßenfelder sind stark abgenutzt', 'stadt']);
  const m = S.leute.filter(p => p.en < 15); if (m.length) l.push(['warn', 'Übermüdet: ' + m.slice(0, 3).map(p => p.name.split(' ')[0]).join(', '), 'leute']);
  if (S.roboter.some(r => r.an === false)) l.push(['schlecht', 'Roboter steht still: Kohle oder Wasser fehlt', 'leute']);
  const kr = S.roboter.filter(r => r.z < 40); if (kr.length) l.push(['schlecht', kr[0].name + ' ist stark abgenutzt', 'leute']);
  if (bandNetz().genutzt) { if (!S.bandAn) l.push(['schlecht', 'Förderbänder stehen still: Dampf oder Kohle fehlt', 'lager']); else if (bandNetz().netze.some(n => n.nutzt && n.ganz === false)) l.push(['schlecht', 'Ein Förderband ist gerissen', 'stadt']); }
  if (verwalterDa() === false && hatGeb('verwalterbuero')) l.push(['schlecht', 'Das Verwalterbüro ist kaputt, niemand teilt ein', 'stadt']);
  return l;
}

/* ---------- Zeit, Speichern ---------- */
function laufeBis(ziel) {
  if (ziel < S.t) S.t = ziel;
  let rest = ziel - S.t; const sch = rest > 7 * 864e5 ? 120e3 : rest > 120e3 ? 60e3 : 5e3;
  while (rest > 0) { const d = Math.min(rest, sch); S.t += d; rest -= d; schritt(S.t, d / 3600e3); }
}
function vorspulen(std) { const echt = S.t; laufeBis(echt + std * 3600e3); S.t = echt; S.angebote.forEach(o => o.bis = Math.min(o.bis, echt + 8 * 3600e3)); WEGE.clear(); }
function speichern() { try { localStorage.setItem(SPKEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
function laden() {
  try { Object.assign(CFG, JSON.parse(localStorage.getItem(CFKEY) || '{}')); } catch (e) {}
  try { const d = JSON.parse(localStorage.getItem(SPKEY)); if (d && d.v && d.geb) { S = d; ergaenze(); return true; } } catch (e) {}
  neuesSpiel(); return false;
}
