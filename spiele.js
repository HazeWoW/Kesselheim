'use strict';
/* ===== Kesselheim – Werkbank: Stadtkessel, Schrotthaufen, Rohrpuzzle, Sammelbuch =====
   Wird vor menue.js geladen; alles hier läuft erst nach dem Start. */
let SP = null;          // laufendes Spiel
let PZ = null;          // aktuelles Rohrpuzzle
const fensterOffen = () => !$('fenster').hidden;

function werkbank() {
  const k = S.kessel, z = Math.ceil(k.pause * 60), r = puzzleHeute();
  let h = '<h3>Alter Stadtkessel</h3>' + offenK(`<div class="kk"><img class="bild" style="width:84px;height:86px" alt="" src="${gBild('altkessel', 1)}"><div class="kt"><b>${k.rest > 0 ? 'Volldampf: noch ' + Math.ceil(k.rest * 60) + ' min' : z > 0 ? 'Kühlt ab: noch ' + z + ' min' : 'Bereit zum Aufpumpen'}</b><small>Triff den grünen Bereich: Alle arbeiten ${CFG.kesselMinuten} min lang ${CFG.kesselBonus} % schneller.</small></div></div><div class="reihe">${knopf('kessel', 'Zum Kessel', '', z > 0)}</div>`);
  h += maschinenListe();
  h += '<h3>Schrott durchwühlen</h3>' + (S.fund.length ? S.fund.map((f, i) => `<div class="karte" data-k="fu${f.id}"><div><div class="kk"><span class="bild kl">${ic('schrott', '')}</span><div class="kt"><b>Glänzender Haufen</b><small>liegt im Umland</small></div></div><div class="reihe">${knopf('fund:' + f.id, 'Durchwühlen')}${knopf('fundort:' + f.id, 'Zeigen', 'zwei')}</div></div></div>`).join('') : `<p class="txt">Gerade nichts zu finden. Der nächste Haufen kommt in ${zeit(S.fundIn)}.</p>`);
  h += '<h3>Rohrpuzzle</h3>' + offenK(`<div class="kk"><span class="bild kl">${ic('rohr', '')}</span><div class="kt"><b>Schwierigkeit ${S.puz.stufe}</b><small>${r ? 'Heute noch ' + r + '-mal mit Belohnung.' : 'Heute ohne Belohnung, morgen gibt es wieder welche.'}</small></div></div><div class="reihe">${knopf('puzzle', PZ && PZ.fertig && PZ.lohn && !PZ.genommen ? 'Belohnung abholen' : PZ && !PZ.fertig ? 'Weiterspielen' : 'Spielen')}</div>`);
  h += `<h3>Sammelbuch ${S.buch.fertig.length} / ${ERFINDUNGEN.length}</h3><p class="txt">Bauplanstücke liegen in den Schrotthaufen.</p>` + ERFINDUNGEN.map((e, i) => { const da = erf(e.id), n = S.buch.teile[e.id] || 0, steht = denkmalVon(i + 1); return `<div class="karte ${da ? '' : 'dunkel'}" data-k="e${i}"><div><div class="kk"><img class="bild ${da ? '' : 'schatten'}" style="width:76px;height:78px" alt="" src="${gBild('denkmal', i + 1)}"><div class="kt"><b>${n || da ? e.name : 'Unbekannte Erfindung'}</b><small>${n || da ? e.text : 'Noch kein Bauplanstück gefunden.'}</small>${da ? '<small class="gutt">Fertig, Bonus wirkt</small>' : balken(n / e.teile, 'b') + `<small class="zahl">${n} / ${e.teile} Stücke</small>`}</div></div>${da ? `<div class="reihe">${steht ? knopf('zeige:' + steht.id, 'Ansehen', 'zwei') : knopf('denkmal:' + (i + 1), 'Als Denkmal aufstellen')}</div>` : ''}</div></div>`; }).join('');
  return h;
}

/* ---------- Maschinen auf Zeit ---------- */
const maschStd = {};
function maschTeil(b) {
  const g = GEB[b.typ], w = g.ware;
  if (b.lauf) { const f = 1 - b.lauf.rest / b.lauf.ges; return `<div class="bz" style="margin:0"><span>${b.mp ? 'Wartet, bis im Lager Platz ist' : 'Läuft noch ' + zeit(b.lauf.rest)}</span><b class="zahl">${zahl(b.lauf.menge)} ${WAREN[w].name}</b></div>${balken(f, b.mp ? 'r' : 'g')}<div class="reihe">${knopf('mstopp:' + b.id, U.sicher === 'mstopp' + b.id ? 'Wirklich abstellen?' : 'Abstellen', U.sicher === 'mstopp' + b.id ? 'rot' : 'zwei')}</div>`; }
  if (b.kuehl > 0) return `<p class="txt">Kühlt ab, wieder bereit in ${zeit(b.kuehl)}.</p>`;
  const n = klemm(maschStd[b.id] || 1, 1, CFG.maschStunden), k = maschBraucht(b.typ, n), m = maschProH(b) * n, voll = S.geb.filter(x => x.lauf).length >= maschMax(), nachher = S.lager[w] - (k[w] || 0), pl = Math.max(0, platz() - nachher); let st = ''; for (let i = 1; i <= CFG.maschStunden; i++) st += `<button class="${i === n ? 'an' : ''}" data-a="mstd:${b.id}:${i}">${i} h</button>`;
  return `<div class="wahl">${st}</div><div class="bz"><span>Kostet</span><span>Bringt etwa</span></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px">${kost(k)}<div class="kost"><span class="gutt">${ic(w)}+${zahl(m)}</span></div></div>${b.z < 70 ? '<div class="grund">Abgenutzt: leistet nur ' + Math.round(zf(b.z) * 100) + ' %</div>' : ''}${pl < m ? `<p class="txt">Im Lager ist nur Platz für ${zahl(pl)}. Danach wartet sie.</p>` : ''}<div class="reihe">${knopf('man:' + b.id, 'Anwerfen', '', !reicht(k) || voll)}</div>${voll ? `<div class="grund">${maschMax() === 1 ? 'Es läuft schon eine Maschine' : 'Es laufen schon ' + maschMax() + ' Maschinen'}</div>` : reicht(k) ? '' : `<div class="grund">${fehlText(k)}</div>`}`;
}
function maschinenListe() {
  const da = S.geb.filter(b => GEB[b.typ].masch), alle = Object.keys(GEB).filter(t => GEB[t].masch).length;
  return `<h3>Maschinen auf Zeit ${S.geb.filter(b => b.lauf).length} / ${maschMax()}</h3>` + da.map(b => `<div class="karte" data-k="ma${b.id}"><div><div class="kk"><img class="bild" alt="" src="${gBild(b.typ, 1)}"><div class="kt"><b>${GEB[b.typ].name}</b><small>${b.stufe ? 'Zustand ' + Math.round(b.z) + ' %' : 'Wird gebaut, noch ' + zeit(b.bau.rest)}</small></div></div>${b.stufe ? maschTeil(b) : ''}</div></div>`).join('') + (da.length < alle ? `<p class="txt">${da.length ? 'Weitere Maschinen findest du' : 'Du hast noch keine. Du findest sie'} unter „Bauen“ ganz unten.</p><div class="reihe" style="margin-bottom:10px">${knopf('mbauen', 'Maschinen bauen', 'zwei')}</div>` : '');
}

/* ---------- 1. Stadtkessel ---------- */
const kreisP = (w, r) => [120 + Math.sin(w * Math.PI / 180) * r, 120 - Math.cos(w * Math.PI / 180) * r].map(v => v.toFixed(1)).join(' ');
const bogen = (a, b, r) => `M${kreisP(a, r)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${kreisP(b, r)}`;
const grad = p => -130 + p * 2.6;
function kesselSpiel() {
  const k = S.kessel, alt = S.geb.find(b => b.typ === 'altkessel');
  if (k.pause > 0) { fenster(`<h2>Alter Stadtkessel</h2><p class="txt" style="text-align:center">${k.rest > 0 ? 'Volldampf läuft noch ' + Math.ceil(k.rest * 60) + ' min.<br>' : ''}Der Kessel kühlt ab. In ${Math.ceil(k.pause * 60)} min kannst du wieder pumpen.</p><div class="reihe">${knopf('fzu', 'Gut')}${alt ? knopf('versetzen:' + alt.id, 'Versetzen', 'zwei') : ''}</div>`); return; }
  const von = 52 + Math.random() * 26, bis = von + 15; SP = { art: 'kessel', p: 0, n: 0, v: 0, von, bis, t: performance.now(), schritt: 0 };
  let s = ''; for (let i = 0; i <= 10; i++) { const w = grad(i * 10); s += `<path d="M${kreisP(w, 82)}L${kreisP(w, i % 5 ? 75 : 69)}" stroke="#3b2413" stroke-width="${i % 5 ? 2 : 3.5}"/>`; } let n = ''; for (let i = 0; i < 12; i++) n += `<circle cx="${120 + Math.cos(i * .5236) * 104}" cy="${120 + Math.sin(i * .5236) * 104}" r="4.500" fill="#f3d083" stroke="#5a3c14"/>`;
  fenster(`<h2>Alter Stadtkessel</h2><svg class="mano" viewBox="0 0 240 240">${zrad(120, 120, 119, 24, '#a8762c', '#1b120a')}<circle cx="120" cy="120" r="111" fill="#c8963e" stroke="#3b2413" stroke-width="2"/>${n}<circle cx="120" cy="120" r="95" fill="#f1e5c6" stroke="#5a3c14" stroke-width="4"/><path d="${bogen(grad(0), grad(100), 87)}" fill="none" stroke="#cbb98f" stroke-width="9"/><path d="${bogen(grad(von), grad(bis), 87)}" fill="none" stroke="#4e8a3f" stroke-width="11"/><path d="${bogen(grad((von + bis) / 2 - 2), grad((von + bis) / 2 + 2), 87)}" fill="none" stroke="#f0b52c" stroke-width="11"/><path d="${bogen(grad(94), grad(100), 87)}" fill="none" stroke="#b8452c" stroke-width="11"/>${s}<text x="120" y="172" text-anchor="middle" font-size="15" font-weight="700" fill="#5a3c14">DRUCK</text><g id="nadel" transform="rotate(-130 120 120)"><path d="M116 134L120 38L124 134z" fill="#8a2a1c" stroke="#241608"/></g><circle cx="120" cy="120" r="12" fill="#d9a546" stroke="#3b2413" stroke-width="2"/></svg><p class="txt" id="kmeld" style="text-align:center;min-height:44px">Pumpe, bis der Zeiger im Grünen steht, dann öffne das Ventil. In der goldenen Mitte hält der Dampf länger.</p><div class="reihe" style="flex-wrap:nowrap">${knopf('pumpen', 'Pumpen', 'gross')}${knopf('ventil', 'Ventil auf', 'gross rot')}</div><div class="reihe">${knopf('fzu', 'Schließen', 'zwei')}${alt ? knopf('versetzen:' + alt.id, 'Versetzen', 'zwei') : ''}</div>`);
  const lauf = n => { if (!SP || SP.art !== 'kessel' || !fensterOffen() || !$('nadel')) return; const d = Math.min(0.05, (n - SP.t) / 1000); SP.t = n; if (!SP.ende) { SP.p = Math.max(0, SP.p - (5 + SP.p * 0.13) * d); SP.v += ((SP.p - SP.n) * 55 - SP.v * 7.5) * d; SP.n = klemm(SP.n + SP.v * d, 0, 103); if (SP.n >= 100) kesselEnde(true); } const z = SP.n + (SP.n > 40 ? Math.sin(n / 38) * 0.5 : 0); $('nadel').setAttribute('transform', `rotate(${grad(z).toFixed(1)} 120 120)`); requestAnimationFrame(lauf); }; requestAnimationFrame(lauf);
}
function kesselEnde(knall) {
  if (!SP || SP.art !== 'kessel' || SP.ende) return; SP.ende = 1; const n = SP.n, m = (SP.von + SP.bis) / 2, gold = Math.abs(n - m) <= 2.2, gut = n >= SP.von - 0.5 && n <= SP.bis + 0.5; let t;
  if (!knall && gut) { const min = CFG.kesselMinuten * (gold ? 1.5 : 1); S.kessel.rest = min / 60; S.kessel.pause = Math.max(min, CFG.kesselPause) / 60; t = `<b class="gutt">${gold ? 'Meisterhaft!' : 'Getroffen!'}</b> Volldampf für ${nf1.format(min)} min: Alle arbeiten ${CFG.kesselBonus} % schneller.`; notiz('Der Stadtkessel läuft unter Volldampf.'); }
  else { S.kessel.pause = 1 / 60; t = `<b class="grund">${knall ? 'Überdruck! Das Sicherheitsventil pfeift.' : n < SP.von ? 'Zu wenig Druck.' : 'Zu viel Druck.'}</b> In 1 min kannst du es wieder versuchen.`; }
  $('kmeld').innerHTML = t; const s = $('fenster').querySelector('.mano'); s.classList.add(gut && !knall ? 'treffer' : 'daneben'); for (const a of ['pumpen', 'ventil']) $('fenster').querySelector(`[data-a=${a}]`).classList.add('aus'); speichern();
}

/* ---------- 2. Schrotthaufen ---------- */
function wuehle(id) { const f = S.fund.find(x => x.id === id); if (!f) return; if (!f.inhalt) { f.inhalt = haufenInhalt(); f.auf = []; } SP = { art: 'fund', id }; wuehlBild(); }
function wuehlBild() {
  const f = SP.f || S.fund.find(x => x.id === SP.id), rest = 3 - f.auf.length, zu = ['schrott', 'zahnrad', 'rohr', 'eisen', 'schrott', 'rohr', 'zahnrad', 'schrott', 'eisen'];
  fenster(`<h2>Glänzender Haufen</h2><p class="txt" style="text-align:center">${rest ? 'Dreh ' + (rest === 1 ? 'noch ein Stück' : rest + ' Stücke') + ' um.' : 'Das war alles, was du tragen kannst.'}</p><div class="haufen">${f.inhalt.map((x, i) => { const a = f.auf.includes(i); return a || !rest ? `<span class="stueck ${a ? 'auf' : 'blass'} ${x.plan ? 'plan' : ''}">${x.plan ? ic('plan', '') + '<small>Bauplan</small>' : x.w ? ic(x.w, '') + `<small>+${x.m}</small>` : '<small>nur Staub</small>'}</span>` : `<button class="stueck zu" data-a="dreh:${i}" aria-label="Stück ${i + 1} umdrehen" style="--d:${(i * 47) % 40 - 20}deg">${ic(zu[(i + f.id) % 9], '')}</button>`; }).join('')}</div>${f.text ? `<p class="txt" style="text-align:center">${f.text}</p>` : ''}<div class="reihe">${knopf('fzu', rest ? 'Später weiter' : 'Einpacken', rest ? 'zwei' : '')}</div>`);
}
function drehe(i) {
  const f = SP && S.fund.find(x => x.id === SP.id); if (!f || f.auf.length >= 3 || f.auf.includes(i)) return; f.auf.push(i); const x = f.inhalt[i];
  if (x.plan) { S.ohnePlan = -1; const e = ERFINDUNGEN.find(q => q.id === x.plan); if (erf(x.plan)) { rein('schrott', 10); f.text = 'Den Bauplan kennst du schon: +10 Schrott.'; } else if (planTeil(x.plan)) { f.text = `<b class="gutt">${e.name} ist komplett!</b> ${e.text}`; melde(e.name + ' ist komplett!', 'gut'); } else f.text = `Bauplanstück für „${e.name}“: ${S.buch.teile[e.id]} von ${e.teile}.`; }
  else if (x.w && rein(x.w, x.m) < x.m - 0.01) f.text = 'Lager voll: ' + WAREN[x.w].name + ' passt nicht mehr ganz hinein.';
  if (f.auf.length >= 3) { S.ohnePlan++; S.fund = S.fund.filter(q => q !== f); SP.f = f; } speichern(); wuehlBild();
}

/* ---------- 3. Rohrpuzzle ---------- */
/* Öffnungen als Bits: 1 oben, 2 rechts, 4 unten, 8 links */
const dreh = m => ((m << 1) | (m >> 3)) & 15, RI = [[1, 0, -1, 4], [2, 1, 0, 8], [4, 0, 1, 1], [8, -1, 0, 2]];
function neuesPuzzle() {
  const st = S.puz.stufe, n = Math.min(7, 4 + Math.floor((st - 1) / 3)), f = Array(n * n).fill(0), a = Math.floor(Math.random() * n), e = Math.floor(Math.random() * n), min = Math.min(n * n * 0.62, n + 2 + st * 0.7); let w = null;
  for (let v = 0; v < 4000 && !w; v++) { const p = [[0, a]], da = new Set([a * n]); while (true) { const [x, y] = p[p.length - 1]; if (x === n - 1 && y === e && (p.length >= min || v > 3000)) { w = p; break; } const o = RI.map(r => [x + r[1], y + r[2]]).filter(([q, z]) => q >= 0 && z >= 0 && q < n && z < n && !da.has(z * n + q)); if (!o.length) break; const q = wuerfel(o); da.add(q[1] * n + q[0]); p.push(q); } }
  if (!w) { w = []; for (let x = 0; x < n; x++) w.push([x, a]); for (let y = a; y !== e;) { y += Math.sign(e - y); w.push([n - 1, y]); } }
  w.forEach(([x, y], i) => { let m = 0; if (!i) m |= 8; if (i === w.length - 1) m |= 2; for (const q of [w[i - 1], w[i + 1]]) if (q) m |= RI.find(r => x + r[1] === q[0] && y + r[2] === q[1])[0]; f[y * n + x] = m; });
  const uhr = []; if (st >= 4) { const k = w.slice(1, -1).map(q => [Math.random(), q]).sort((p, q) => p[0] - q[0]).slice(0, Math.min(4, 1 + Math.floor((st - 4) / 4))); for (const [, q] of k) uhr.push(q[1] * n + q[0]); }
  for (let i = 0; i < f.length; i++) { if (!f[i]) f[i] = wuerfel([3, 3, 5, 5, 7]); else if (Math.random() < 0.18 && [3, 6, 9, 12, 5, 10].includes(f[i])) f[i] |= wuerfel([1, 2, 4, 8]); }
  PZ = { n, f, a, e, uhr, w: f.map(() => 0), zuege: 0, fertig: false, stufe: st, lohn: puzzleHeute() > 0 };
  do { for (let i = 0; i < f.length; i++) for (let k = Math.floor(Math.random() * 4); k > 0; k--) f[i] = dreh(f[i]); } while (geloest());
}
function fluss() { const { n, f, a } = PZ, s = new Set(); if (!(f[a * n] & 8)) return s; const q = [[0, a]]; s.add(a * n); while (q.length) { const [x, y] = q.pop(), m = f[y * n + x]; for (const [b, dx, dy, g] of RI) { const u = x + dx, v = y + dy, i = v * n + u; if ((m & b) && u >= 0 && v >= 0 && u < n && v < n && (f[i] & g) && !s.has(i)) { s.add(i); q.push([u, v]); } } } return s; }
function geloest() { const s = fluss(), z = PZ.e * PZ.n + PZ.n - 1; return s.has(z) && !!(PZ.f[z] & 2) && PZ.uhr.every(i => s.has(i)); }
function rohrTeil(m, an, u) {
  const c = [[1, 'M25 25V-1'], [2, 'M25 25H51'], [4, 'M25 25V51'], [8, 'M25 25H-1']].filter(x => m & x[0]).map(x => x[1]).join(''), fl = [[1, 14, -1, 22, 6], [2, 45, 14, 6, 22], [4, 14, 45, 22, 6], [8, -1, 14, 6, 22]].filter(x => m & x[0]).map(x => `<rect x="${x[1]}" y="${x[2]}" width="${x[3]}" height="${x[4]}" rx="1.500" fill="${an ? '#f3d083' : '#a8762c'}" stroke="#241608"/>`).join('');
  return `<svg viewBox="0 0 50 50"><g fill="none" stroke-linejoin="round"><path d="${c}" stroke="#1b0f08" stroke-width="19"/><path d="${c}" stroke="${an ? '#e58a3c' : '#7a4a30'}" stroke-width="15"/><path d="${c}" stroke="${an ? '#ffe3a6' : '#b07a58'}" stroke-width="4"/></g><circle cx="25" cy="25" r="10.500" fill="${an ? '#e58a3c' : '#7a4a30'}" stroke="#1b0f08"/>${fl}${u ? `<circle cx="25" cy="25" r="13" fill="#c8963e" stroke="#241608"/><circle cx="25" cy="25" r="9.500" fill="${an ? '#d9f0c8' : '#f1e5c6'}" stroke="#5a3c14"/><path d="M25 25L${an ? '31 20' : '19 29'}" stroke="#a63225" stroke-width="2.500"/>` : ''}</svg>`;
}
function puzzleBild() {
  const { n, f, a, e, uhr, fertig } = PZ, s = fluss();
  fenster(`<h2>Rohrpuzzle ${PZ.stufe}</h2><p class="txt" style="text-align:center">${fertig ? '<b class="gutt">Der Dampf fließt!</b>' : `Dreh die Rohre, bis der Dampf von links zum Zahnrad rechts fließt.${uhr.length ? ' Er muss auch durch ' + (uhr.length > 1 ? 'alle Druckmesser' : 'den Druckmesser') + '.' : ''}`}</p><div class="pfeld"><div class="pseite">${f.slice(0, n).map((_, i) => `<i>${i === a ? ic('dampf', '') : ''}</i>`).join('')}</div><div class="pz" style="grid-template-columns:repeat(${n},1fr)">${f.map((m, i) => `<button data-a="rdreh:${i}" aria-label="Rohr ${i + 1} drehen" class="${s.has(i) ? 'an' : ''}">${rohrTeil(m, s.has(i), uhr.includes(i))}</button>`).join('')}</div><div class="pseite">${f.slice(0, n).map((_, i) => `<i>${i === e ? `<svg viewBox="0 0 32 32" class="${fertig ? 'dreht' : ''}">${zrad(16, 16, 14, 10, fertig ? '#f3d083' : '#8a6a35')}</svg>` : ''}</i>`).join('')}</div></div>${fertig ? puzzleLohn() : `<div class="reihe">${knopf('puzneu', 'Neues Muster', 'zwei')}${knopf('fzu', 'Später weiter', 'zwei')}</div>`}`);
}
const lohnWissen = () => Math.round(Math.min(10, 4 + PZ.stufe * 0.4) * CFG.puzzleLohn), lohnMat = () => { const m = Math.min(30, 10 + PZ.stufe) * CFG.puzzleLohn; if (!PZ.ware) PZ.ware = wuerfel((l => l.some(w => S.lager[w] < platz() - m) ? l.filter(w => S.lager[w] < platz() - m) : l)(['holz', 'schrott', 'wasser', 'kohle'].filter(w => w !== 'kohle' || S.gesamt.kohle))); return Math.max(1, Math.round(m / Math.sqrt(WAREN[PZ.ware].wert))); };
function puzzleLohn() { if (!PZ.lohn || PZ.genommen) return `<p class="txt" style="text-align:center">${PZ.genommen ? 'Belohnung erhalten.' : 'Heute ohne Belohnung, nur zum Spaß.'}</p><div class="reihe">${knopf('puzneu', 'Nächstes')}${knopf('fzu', 'Fertig', 'zwei')}</div>`; return `<p class="txt" style="text-align:center">Such dir die Belohnung aus:</p><div class="reihe">${knopf('plohn:mat', '+' + lohnMat() + ' ' + WAREN[PZ.ware].name)}${S.forscht ? knopf('plohn:wissen', '+' + lohnWissen() + ' Wissen') : ''}</div>`; }

/* Knöpfe dieser Datei; menue.js hängt sie an */
const TAT_SPIELE = {
  mstd(id, n) { maschStd[id] = +n; }, man(id) { const b = gebId(+id); if (ob(maschAn(b, klemm(maschStd[id] || 1, 1, CFG.maschStunden)))) { melde(GEB[b.typ].name + ' läuft an.', 'gut'); speichern(); } },
  mstopp(id) { if (U.sicher !== 'mstopp' + id) { U.sicher = 'mstopp' + id; return; } U.sicher = ''; maschStopp(gebId(+id)); melde('Abgestellt. Der übrige Brennstoff ist zurück im Lager.'); speichern(); },
  mbauen() { oeffne('bauen'); const e = [...document.querySelectorAll('#inhalt h3')].find(x => /Maschinen/.test(x.textContent)); if (e) e.scrollIntoView({ block: 'start' }); },
  kessel() { S.kessel.pause > 0 ? melde('Der Kessel kühlt noch ab: ' + Math.ceil(S.kessel.pause * 60) + ' min', 'schlecht') : kesselSpiel(); },
  pumpen() { if (SP && SP.art === 'kessel' && !SP.ende) { SP.p = Math.min(108, SP.p + 8 + Math.random() * 5); SP.v += 14; } }, ventil() { if (SP && SP.n > 3) kesselEnde(false); },
  fund: id => wuehle(+id), fundort(id) { const f = S.fund.find(x => x.id === +id); schliesse(); kameraAuf(f.x, f.y); }, dreh: i => drehe(+i),
  puzzle() { if (!PZ || (PZ.fertig && (!PZ.lohn || PZ.genommen))) neuesPuzzle(); SP = { art: 'puzzle' }; puzzleBild(); }, puzneu() { neuesPuzzle(); puzzleBild(); },
  rdreh(i) { if (!PZ || PZ.fertig) return; PZ.f[+i] = dreh(PZ.f[+i]); PZ.zuege++; if (geloest()) { PZ.fertig = true; PZ.lohn = puzzleHeute() > 0; if (PZ.lohn) S.puz.heute++; S.puz.stufe++; speichern(); } puzzleBild(); },
  plohn(a) { if (!PZ || !PZ.fertig || !PZ.lohn || PZ.genommen) return; PZ.genommen = 1; if (a === 'wissen' && S.forscht) forsche(lohnWissen()); else { const m = lohnMat(); if (rein(PZ.ware, m) < m - 0.01) melde('Lager voll: ' + WAREN[PZ.ware].name + ' passt nicht mehr ganz hinein', 'schlecht'); } speichern(); puzzleBild(); },
  denkmal(i) { modusAn({ art: 'denkmal', was: +i, typ: 'denkmal' }); }
};
