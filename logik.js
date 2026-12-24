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
    ziel: 0, log: [], tag: { d: '', plus: {}, minus: {} }, gesamt: {}, rang: 0 };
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
function feldKosten(x, y) { const s = S.str[k2(x, y)]; return s ? STRASSEN[s.t].weg / zf(s.z) : WEG_WILD; }
function pfad(ax, ay, bx, by) {
  const id = ax + ',' + ay + '>' + bx + ',' + by;
  let e = WEGE.get(id); if (e) return e;
  const n = GITTER, d = new Float32Array(n * n).fill(1e9), von = new Int16Array(n * n).fill(-1), offen = [[0, ay * n + ax]];
  const voll = new Set(S.geb.map(b => b.y * n + b.x)), ziel = by * n + bx;
  d[ay * n + ax] = 0;
  while (offen.length) {
    let bi = 0; for (let i = 1; i < offen.length; i++) if (offen[i][0] < offen[bi][0]) bi = i;
    const [c, u] = offen.splice(bi, 1)[0]; if (u === ziel) break; if (c > d[u]) continue;
    const ux = u % n, uy = (u / n) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = ux + dx, y = uy + dy; if (!imFeld(x, y)) continue;
      const v = y * n + x; if (v !== ziel && voll.has(v)) continue;
      const nd = c + (v === ziel ? 0.5 : feldKosten(x, y)); if (nd < d[v]) { d[v] = nd; von[v] = u; offen.push([nd, v]); }
    }
  }
  const p = []; let u = ziel;
  if (d[ziel] < 1e9) while (u !== -1) { p.push([u % n, (u / n) | 0]); u = von[u]; } else p.push([bx, by], [ax, ay]);
  e = { k: d[ziel] < 1e9 ? d[ziel] : 40, p: p.reverse() }; WEGE.set(id, e); return e;
}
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
function kartenNeu() { WEGE.clear(); netz = null; ereignis('karte'); }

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
  let e = (1 + 0.04 * (l - 1)) * (1 + 0.1 * fo('werkzeug')) * (1 + 0.03 * erf('blitz')) * (S.kessel.rest > 0 ? 1 + CFG.kesselBonus / 100 : 1);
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

  let bauKraft = 0; const instand = []; const lh = lagerHaus();
  for (const p of S.leute) {
    const a = tun(p, std), haus = gebId(p.haus);
    p.grund = '';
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
        const w1 = pfad(b.x, b.y, lh.x, lh.y), w2 = haus ? pfad(haus.x, haus.y, b.x, b.y) : w1;
        e *= (1 + 0.35 * (b.stufe - 1)) * zf(b.z) / (1 + 0.035 * (w1.k + w2.k * 0.4));
        if (b.bau) e *= 0.5;
        abrieb(w1.p, h * v); abrieb(w2.p, h * v * 0.3);
        b.z = Math.max(0, b.z - 0.45 * h * v);
        if (dampfAn(b)) { S.dampf -= 3 * h; e *= 1.3; }
      } else e *= j.wild;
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

  /* Instandhalter: immer das Schlimmste zuerst */
  for (const [p, m] of instand) {
    const l = S.geb.filter(b => b.stufe > 0 && b.z < 90).map(b => [b.z, b]).concat(Object.values(S.str).filter(s => s.z < 80).map(s => [s.z + 10, s])).sort((a, b) => a[0] - b[0]);
    let ok = false;
    for (const [, o] of l.slice(0, 6)) if (o.typ ? flicke(o, m) : flickeStr(o, m * 3)) { ok = true; break; }
    if (!ok) p.grund = l.length ? 'Material zum Reparieren fehlt' : 'Alles in Schuss';
  }

  /* Kessel und Roboter */
  const kh = S.geb.find(b => b.typ === 'kesselhaus' && b.stufe > 0);
  if (kh && fo('feuerung') && S.dampf < dampfMax()) {
    const f = Math.min(0.4 * h * zf(kh.z) * (1 + 0.35 * (kh.stufe - 1)), frei('kohle') / 4, frei('wasser') / 6);
    if (f > 0) { nimm('kohle', f * 4); nimm('wasser', f * 6); S.dampf += f * 30; }
  }
  for (const r of S.roboter) {
    r.an = S.dampf >= 4 * h; if (!r.an) continue;
    S.dampf -= 4 * h; r.z = Math.max(0, r.z - 0.35 * h * v);
    rein(r.ware, 8 * h * zf(r.z) * CFG.tempo);
  }
  S.dampf = klemm(S.dampf, 0, dampfMax());

  /* Zuzug */
  if (S.leute.length === 1) { if (freiesHaus()) S.zuzug += h; if (S.zuzug >= CFG.ersterZuzug) ankunft(); }
  else { S.zuzug += h; if (S.zuzug >= zuzugDauer()) { if (freiesHaus()) ankunft(); else S.zuzug = zuzugDauer(); } }

  S.handelIn -= h; if (S.handelIn <= 0) { S.handelIn = CFG.handelStunden; handeln(); }
  if (S.ziel < ZIELE.length && ZIELE[S.ziel][1](S)) {
    const z = ZIELE[S.ziel++]; for (const w in z[2]) rein(w, z[2][w]);
    melde('Ziel erreicht! ' + kText(z[2]) + ' erhalten.', 'gut'); notiz('Ziel erreicht: ' + z[0] + '.');
  }
}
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
function bauFrei(x, y) { if (!imFeld(x, y)) return 'Außerhalb der Stadtgrenze'; if (gebBei(x, y)) return 'Hier steht schon etwas'; if (S.str[k2(x, y)]) return 'Hier ist eine Straße'; }
function baue(typ, x, y) {
  const g = GEB[typ]; let f = bauFrei(x, y); if (f) return f;
  if (g.forschung && !fo(g.forschung)) return 'Erst erforschen: ' + FORSCHUNG[g.forschung].name;
  if (g.einmal && S.geb.some(b => b.typ === typ)) return 'Davon gibt es nur eines';
  if (baustellenVoll()) return 'Schon ' + CFG.baustellen + ' Baustellen offen';
  const k = kosten(typ, 1); if (!zahle(k)) return fehlText(k);
  const d = dauer(typ, 1); S.geb.push({ id: S.nr++, typ, x, y, stufe: 0, z: 100, bau: { rest: d, ges: d } }); kartenNeu();
}
function ausbauen(b) {
  if (GEB[b.typ].masch) return 'Diese Maschine hat nur eine Stufe';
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
const wissenSoll = id => { const f = FORSCHUNG[id]; return Math.round(f.wissen * Math.pow(1.8, fo(id))); };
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
function baueRoboter() {
  if (!fo('roboter')) return 'Erst erforschen: Dampfroboter'; if (!hatGeb('werkstatt')) return 'Dafür brauchst du eine Werkstatt';
  if (S.roboter.length >= CFG.roboterMax) return 'Mehr Roboter gehen noch nicht';
  const k = mal(ROBOTER_KOSTEN, CFG.kosten); if (!zahle(k)) return fehlText(k);
  S.roboter.push({ id: S.nr++, name: 'Blechkamerad ' + (S.roboter.length + 1), ware: 'schrott', z: 100 });
  notiz('Der erste Dampfroboter stampft los.'); melde('Dein Dampfroboter stampft los!', 'gut');
}
const roboRep = r => rund({ zahnrad: 6 * (100 - r.z) / 100, eisen: 10 * (100 - r.z) / 100 });
function flickeRobo(r) { const k = roboRep(r); if (!zahle(k)) return fehlText(k); r.z = 100; }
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
  if (S.roboter.some(r => r.an === false)) l.push(['schlecht', 'Dampf fehlt: Der Roboter steht still', 'lager']);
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
