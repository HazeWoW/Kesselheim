'use strict';
/* ===== Kesselheim – Stadtbild (Canvas, schräg von oben) ===== */
const B = { cv: null, c: null, w: 0, h: 0, dpr: 1, cam: { x: 0, y: 0, z: 1 }, boden: null, modus: null, geist: null, wahl: 0, t: 0, dunkel: 0, fig: new Map(), karren: [], tropfen: [] };
const F = { ziegel: '#8a4a34', ziegelD: '#6b3626', holz: '#7a5634', holzD: '#573b22', stein: '#77706a', eisen: '#4b4f55', eisenD: '#33363b', messing: '#c8963e', messingD: '#8b6224', messingH: '#f3d083', kupfer: '#b8653a', kupferD: '#7f4123', patina: '#5f9484', patinaD: '#3f6a60', dach: '#4a3f3c', dachD: '#332b2a', glas: '#5f7c86', schwarz: '#1d1a18', glut: '#ff8a2a', stoff: '#7c2f2b', kohle: '#26242a', wasser: '#4d8ea3' };

/* Farben bei Nacht abdunkeln */
const tintCache = new Map();
function tint(hex, d) {
  if (!d || hex[0] !== '#') return hex;
  const q = Math.round(d * 12), id = hex + q; let r = tintCache.get(id); if (r) return r;
  const n = parseInt(hex.slice(1), 16), f = q / 12, m = (v, k) => Math.round(v * (1 - f * (1 - k)));
  r = 'rgb(' + m(n >> 16, 0.40) + ',' + m(n >> 8 & 255, 0.40) + ',' + m(n & 255, 0.54) + ')'; tintCache.set(id, r); return r;
}
const zufall = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- Werkzeugkasten: zeichnet auf einem Feld von 64 × 64 ---------- */
class Kit {
  constructor(c, d, z) { this.c = c; this.d = d; this.alt = z; this.an = []; this.lampen = []; }
  f(h) { return tint(h, this.d); }
  P(u, v, z) { return [u - v, (u + v) / 2 - z]; }
  poly(pts, fuell, strich) {
    const c = this.c; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    if (fuell) { c.fillStyle = this.f(fuell); c.fill(); } if (strich) { c.strokeStyle = this.f(strich); c.lineWidth = 0.6; c.stroke(); }
  }
  /* Wandfläche: 'l' = vorne links, 'r' = vorne rechts. In fn ist y nach oben negativ. */
  wand(s, u0, v0, u1, v1, z0, fn) {
    const c = this.c, p = s === 'l' ? this.P(u0, v1, z0) : this.P(u1, v1, z0); c.save(); c.transform(1, s === 'l' ? 0.5 : -0.5, 0, 1, p[0], p[1]); fn(c, s === 'l' ? u1 - u0 : v1 - v0); c.restore();
  }
  box(u0, v0, u1, v1, z0, z1, l, r, t, tex) {
    const P = this.P, h = z1 - z0;
    this.poly([P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)], l);
    this.poly([P(u1, v1, z0), P(u1, v0, z0), P(u1, v0, z1), P(u1, v1, z1)], r);
    this.poly([P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)], t);
    if (tex) for (const s of ['l', 'r']) this.wand(s, u0, v0, u1, v1, z0, (c, w) => this.muster(c, w, h, tex, s === 'l' ? 0.22 : 0.3));
  }
  muster(c, w, h, tex, a) {
    c.strokeStyle = 'rgba(20,12,8,' + a + ')'; c.lineWidth = 0.5; c.beginPath();
    if (tex === 'ziegel') { for (let y = 3, i = 0; y < h; y += 3, i++) { c.moveTo(0, -y); c.lineTo(w, -y); for (let x = i % 2 ? 3 : 6; x < w; x += 6) { c.moveTo(x, -y); c.lineTo(x, -y + 3); } } }
    if (tex === 'holz') { for (let x = 4; x < w; x += 4) { c.moveTo(x, 0); c.lineTo(x, -h); } }
    if (tex === 'blech') { for (let x = 9; x < w; x += 9) { c.moveTo(x, 0); c.lineTo(x, -h); } c.moveTo(0, -h / 2); c.lineTo(w, -h / 2); }
    c.stroke();
    if (tex === 'blech') { c.fillStyle = this.f('#8d8f92'); for (let x = 2; x < w; x += 4.5) for (const y of [2, h - 2]) c.fillRect(x, -y - 0.4, 0.9, 0.9); }
    if (this.alt < 60) { c.fillStyle = 'rgba(90,40,15,.35)'; for (let i = 0; i < (60 - this.alt) / 7; i++) { const x = zufall(i + w) * w * 0.85, y = zufall(i * 3 + h) * h * 0.8; c.fillRect(x, -y - 5, 2 + zufall(i) * 4, 5 + zufall(i * 7) * 4); } }
  }
  dach(u0, v0, u1, v1, z, h, achse, f, fd, gf) {
    const P = this.P, um = (u0 + u1) / 2, vm = (v0 + v1) / 2, o = 2.5; u0 -= o; v0 -= o; u1 += o; v1 += o;
    if (achse === 'u') {
      this.poly([P(u0, v0, z), P(u1, v0, z), P(u1, vm, z + h), P(u0, vm, z + h)], fd);
      this.poly([P(u1 - o, v1 - o, z), P(u1 - o, v0 + o, z), P(u1 - o, vm, z + h)], gf);
      this.poly([P(u0, v1, z), P(u1, v1, z), P(u1, vm, z + h), P(u0, vm, z + h)], f);
      this.rillen(P(u0, v1, z), P(u1, v1, z), P(u1, vm, z + h), P(u0, vm, z + h)); this.leiste([P(u0, vm, z + h), P(u1, vm, z + h), P(u1, v1, z), P(u0, v1, z)]); this.leiste([P(u1, vm, z + h), P(u1, v0, z)]);
    } else {
      this.poly([P(u0, v0, z), P(u0, v1, z), P(um, v1, z + h), P(um, v0, z + h)], f);
      this.poly([P(u0 + o, v1 - o, z), P(u1 - o, v1 - o, z), P(um, v1 - o, z + h)], gf);
      this.poly([P(u1, v1, z), P(u1, v0, z), P(um, v0, z + h), P(um, v1, z + h)], fd);
      this.rillen(P(u1, v1, z), P(u1, v0, z), P(um, v0, z + h), P(um, v1, z + h)); this.leiste([P(um, v0, z + h), P(um, v1, z + h), P(u1, v1, z), P(u1, v0, z)]); this.leiste([P(um, v1, z + h), P(u0, v1, z)]);
    }
  }
  rillen(a, b, c2, d2) { const c = this.c; c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 0.6; c.beginPath(); for (let i = 1; i < 9; i++) { const f = i / 9; c.moveTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); c.lineTo(d2[0] + (c2[0] - d2[0]) * f, d2[1] + (c2[1] - d2[1]) * f); } c.stroke(); }
  leiste(p) { const c = this.c; c.strokeStyle = this.f(F.messing); c.lineWidth = 1.1; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); }
  spitz(u0, v0, u1, v1, z, h, f, fd) {
    const P = this.P, s = P((u0 + u1) / 2, (v0 + v1) / 2, z + h);
    this.poly([P(u0, v1, z), P(u1, v1, z), s], f); this.poly([P(u1, v1, z), P(u1, v0, z), s], fd); this.leiste([P(u0, v1, z), P(u1, v1, z), P(u1, v0, z)]);
    const c = this.c; c.strokeStyle = this.f(F.messingH); c.lineWidth = 1; c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[0], s[1] - 7); c.stroke(); c.fillStyle = this.f(F.messingH); c.beginPath(); c.arc(s[0], s[1] - 4, 1.4, 0, 7); c.fill();
  }
  verlauf(x, r, a, b) { const g = this.c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, this.f(b)); g.addColorStop(0.32, this.f(a)); g.addColorStop(0.45, this.f(a)); g.addColorStop(1, this.f(b)); return g; }
  zyl(u, v, r, z0, z1, a, b, o = {}) {
    const c = this.c, [x, y] = this.P(u, v, 0), rx = r * 1.35, ry = rx / 2, r2 = (o.oben || 1) * rx;
    c.fillStyle = this.verlauf(x, rx, a, b); c.beginPath(); c.ellipse(x, y - z0, rx, ry, 0, 0, Math.PI); c.lineTo(x - r2, y - z1); c.ellipse(x, y - z1, r2, r2 / 2, 0, Math.PI, 0, true); c.closePath(); c.fill();
    if (o.kuppel) { c.beginPath(); c.moveTo(x - r2, y - z1); c.bezierCurveTo(x - r2, y - z1 - o.kuppel * 1.25, x + r2, y - z1 - o.kuppel * 1.25, x + r2, y - z1); c.ellipse(x, y - z1, r2, r2 / 2, 0, 0, Math.PI); c.fillStyle = this.verlauf(x, r2, o.kf || a, o.kfd || b); c.fill(); }
    else { c.fillStyle = this.f(o.deckel || b); c.beginPath(); c.ellipse(x, y - z1, r2, r2 / 2, 0, 0, 7); c.fill(); }
    for (const z of o.ringe || []) { c.strokeStyle = this.f(F.messing); c.lineWidth = 1.5; c.beginPath(); const q = rx + (r2 - rx) * (z - z0) / (z1 - z0); c.ellipse(x, y - z, q, q / 2, 0, 0, Math.PI); c.stroke(); c.fillStyle = this.f(F.messingH); for (let i = 1; i < 6; i++) { const w = Math.PI * i / 6; c.fillRect(x + Math.cos(w) * q - 0.4, y - z + Math.sin(w) * q / 2 - 0.4, 0.9, 0.9); } }
  }
  schlot(u, v, z0, z1, r, art, rauch = 1) {
    if (art === 'ziegel') this.zyl(u, v, r, z0, z1, F.ziegel, F.ziegelD, { oben: 0.8, ringe: [z1 - 3, z1 - 9] }); else this.zyl(u, v, r, z0, z1, '#6a6d72', F.eisenD, { ringe: [z1 - 1, z0 + (z1 - z0) / 2] });
    const [x, y] = this.P(u, v, z1); if (rauch) this.an.push(['rauch', x, y - 1, rauch, r]);
  }
  fenster(c, x, y, w, h, o = {}) {
    c.fillStyle = this.f(o.rahmen || F.messingD); c.beginPath(); c.moveTo(x - 1, -y); c.lineTo(x - 1, -y - h); if (o.bogen) c.arc(x + w / 2, -y - h, w / 2 + 1, Math.PI, 0); else c.lineTo(x + w + 1, -y - h - 1); c.lineTo(x + w + 1, -y); c.fill();
    const an = this.d && zufall(x * 3 + y * 7 + w) > 0.25; c.fillStyle = an ? '#ffc760' : this.f(F.glas); c.beginPath(); c.moveTo(x, -y - 0.6); c.lineTo(x, -y - h); if (o.bogen) c.arc(x + w / 2, -y - h, w / 2, Math.PI, 0); else c.lineTo(x + w, -y - h); c.lineTo(x + w, -y - 0.6); c.fill();
    if (!an) { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x, -y - h, w * 0.35, h * 0.6); }
    c.strokeStyle = this.f(o.rahmen || F.messingD); c.lineWidth = 0.6; c.beginPath(); c.moveTo(x + w / 2, -y); c.lineTo(x + w / 2, -y - h - (o.bogen ? w / 2 : 0)); c.moveTo(x, -y - h * 0.55); c.lineTo(x + w, -y - h * 0.55); c.stroke();
  }
  tuer(c, x, w, h) { c.fillStyle = this.f(F.messingD); c.beginPath(); c.moveTo(x - 1.2, 0); c.lineTo(x - 1.2, -h); c.arc(x + w / 2, -h, w / 2 + 1.2, Math.PI, 0); c.lineTo(x + w + 1.2, 0); c.fill(); c.fillStyle = this.f('#3b2417'); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -h); c.arc(x + w / 2, -h, w / 2, Math.PI, 0); c.lineTo(x + w, 0); c.fill(); c.fillStyle = this.f(F.messingH); c.fillRect(x + w - 1.8, -h * 0.55, 1, 1); }
  rohr(p, b = 2.2, f = F.kupfer) {
    const c = this.c, z = (w, s) => { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); }; c.lineJoin = c.lineCap = 'round';
    z(b + 1, this.f('#2a1a12')); z(b, this.f(f)); z(b * 0.3, this.f(this.alt < 30 ? '#a8754c' : F.messingH)); c.lineCap = 'butt';
    for (const q of p.slice(1, -1)) { c.fillStyle = this.f(this.alt < 30 ? '#7a5a2c' : F.messing); c.beginPath(); c.arc(q[0], q[1], b * 0.8, 0, 7); c.fill(); }
  }
  /* Zahnrad auf einer Wand – wird später bewegt gezeichnet */
  rad(s, u0, v0, u1, v1, z0, x, y, r, n, v, f) { const p = s === 'l' ? this.P(u0, v1, z0) : this.P(u1, v1, z0); this.an.push(['rad', s === 'l' ? 0.5 : -0.5, p[0] + x, p[1] + (s === 'l' ? x / 2 : -x / 2) - y, r, n, v, f || F.messing]); }
  uhr(s, u0, v0, u1, v1, z0, x, y, r) { const p = s === 'l' ? this.P(u0, v1, z0) : this.P(u1, v1, z0); this.an.push(['uhr', s === 'l' ? 0.5 : -0.5, p[0] + x, p[1] + (s === 'l' ? x / 2 : -x / 2) - y, r]); }
  lampe(u, v, z, r = 16) { const [x, y] = this.P(u, v, z), c = this.c; c.fillStyle = this.f(F.schwarz); c.fillRect(x - 1.6, y - 4, 3.2, 1); c.fillStyle = this.d ? '#ffe09a' : this.f('#d8b05e'); c.fillRect(x - 1.2, y - 3, 2.4, 3.4); this.lampen.push([x, y - 1, r]); }
  mast(u, v, z) { const a = this.P(u, v, 0), b = this.P(u, v, z); linie(this.c, this.f(F.schwarz), 2.4, ...a, ...b); linie(this.c, this.f(F.messingD), 1.2, ...a, ...b); this.lampe(u, v, z); }
  uhrDruck(u, v, z) { const p = this.P(u, v, z); this.an.push(['druck', p[0], p[1], 4, 1]); }
  sims(u0, v0, u1, v1, z, h = 1.8, f = F.messing) { this.box(u0 - 1, v0 - 1, u1 + 1, v1 + 1, z, z + h, f, F.messingD, F.messingD); }
  kisten(u, v, n) { for (let i = 0; i < n; i++) { const x = u + (i % 3) * 7, z = Math.floor(i / 3) * 6; this.box(x, v, x + 6, v + 6, z, z + 6, F.holz, F.holzD, '#93693f', 'holz'); } }
  schnoerkel(c, x, y, w) { c.strokeStyle = this.f(F.messingH); c.lineWidth = 0.7; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x, -y); c.bezierCurveTo(x + s * w * 0.4, -y - 5, x + s * w, -y - 3, x + s * w * 0.8, -y + 1); c.arc(x + s * w * 0.68, -y, 1.3, 0, 5); } c.stroke(); }
}

/* ---------- Gebäude: jede Stufe bekommt mehr Technik ---------- */
const BAU = {
  wohnhaus(k, l) {
    if (l <= 1) {
      k.box(13, 13, 49, 49, 0, 25, F.holz, F.holzD, F.holzD, 'holz');
      k.wand('l', 13, 13, 49, 49, 0, (c) => { k.tuer(c, 6, 8, 13); k.fenster(c, 21, 9, 8, 8); c.fillStyle = k.f('#93693f'); c.save(); c.translate(20, -20); c.rotate(-0.12); c.fillRect(0, 0, 12, 2.4); c.restore(); });
      k.wand('r', 13, 13, 49, 49, 0, c => { k.fenster(c, 13, 9, 9, 8); });
      k.dach(13, 13, 49, 49, 25, 19, 'u', '#6d4a3c', '#4b322a', F.holzD);
      const a = k.P(30, 40, 33); k.poly([[a[0], a[1]], [a[0] + 11, a[1] + 5.5], [a[0] + 11, a[1] - 2], [a[0], a[1] - 8]], '#7d6a55');
      k.schlot(37, 19, 24, 57, 3, 'eisen', 0.8);
      k.zyl(56, 25, 6.2, 0, 21, F.kupfer, F.kupferD, { kuppel: 9, ringe: [3, 11, 19] }); k.zyl(56, 11, 4, 0, 15, F.messing, F.messingD, { kuppel: 6, ringe: [3, 12] });
      k.rohr([k.P(56, 11, 21), k.P(56, 11, 27), k.P(56, 25, 34), k.P(56, 25, 27)], 1.8, F.messing); k.rohr([k.P(56, 25, 31), k.P(44, 22, 40), k.P(38, 20, 40)], 2.6); k.rohr([k.P(50, 34, 6), k.P(50, 46, 6), k.P(50, 46, 21), k.P(40, 50, 21), k.P(18, 50, 21), k.P(14, 50, 17)], 1.8);
      const g = k.P(56, 25, 0); k.an.push(['druck', g[0] - 2, g[1] - 11, 4.4, 1]); k.an.push(['dampf', ...k.P(56, 25, 33), 0.6]);
      k.rad('l', 13, 13, 49, 49, 0, 33, 11.5, 4.6, 9, 0.9); k.rad('l', 13, 13, 49, 49, 0, 32, 4, 2.9, 6, -1.35, F.kupfer);
      k.zyl(27, 60, 4, 0, 8, '#8a6238', F.holzD, { deckel: F.wasser, ringe: [2, 6] }); k.an.push(['wippe', ...k.P(36, 58, 0), 17, 8]); k.lampe(20, 51, 18, 13); k.lampe(50, 40, 19, 12); return;
    }
    const m = [0, 0, 9, 7, 5, 4][l], n = l, H = 20, e = 64 - m, top = n * H;
    k.box(m - 1, m - 1, e + 1, e + 1, 0, 3, F.stein, '#5a544f', F.stein);
    for (let s = 0; s < n; s++) {
      const z = 3 + s * H, zi = s % 2 === 0;
      k.box(m, m, e, e, z, z + H, zi ? F.ziegel : '#7d5a3c', zi ? F.ziegelD : '#5b402a', F.ziegelD, zi ? 'ziegel' : 'holz');
      for (const w of ['l', 'r']) k.wand(w, m, m, e, e, z, (c, b) => { const st = b / 3; for (let i = 0; i < 3; i++) { if (w === 'l' && s === 0 && i === 1) k.tuer(c, st + st / 2 - 4, 8, 11); else k.fenster(c, i * st + st / 2 - 3.5, 5, 7, 7, { bogen: l > 2 && s % 2 === 0 }); } if (l > 3 && s === n - 1) k.schnoerkel(c, b / 2, 17, 12); });
      k.sims(m, m, e, e, z + H - 1.5);
    }
    if (l >= 3) for (let s = 1; s < n; s++) { const z = 3 + s * H; k.box(e, m + 8, e + 6, m + 26, z, z + 1.5, F.eisen, F.eisenD, F.eisen); const c = k.c; c.strokeStyle = k.f(F.messing); c.lineWidth = 0.8; c.beginPath(); for (let v = 8; v <= 26; v += 3) { const a = k.P(e + 6, m + v, z), b = k.P(e + 6, m + v, z + 7); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } const a = k.P(e + 6, m + 8, z + 7), b = k.P(e + 6, m + 26, z + 7), d = k.P(e, m + 26, z + 7); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); }
    const z = 3 + top; k.schlot(m + 9, m + 9, z, z + 34, 3.6, 'ziegel', 0.9);
    k.dach(m, m, e, e, z, 21, 'u', l > 3 ? F.patina : F.dach, l > 3 ? F.patinaD : F.dachD, F.ziegelD);
    k.wand('r', m, m, e, e, z, (c, b) => k.fenster(c, b / 2 - 4, 3, 8, 6, { bogen: 1 }));
    if (l === 2) { k.zyl(60, 14, 5.5, 0, 22, F.kupfer, F.kupferD, { kuppel: 8, ringe: [3, 11, 19] }); k.rohr([k.P(60, 14, 28), k.P(60, 14, 36), k.P(e + 1, 20, 36), k.P(e + 1, 20, 24), k.P(e + 1, 46, 24), k.P(e + 1, 46, 3)], 2.2); const g = k.P(60, 14, 0); k.an.push(['druck', g[0] - 2, g[1] - 12, 4.2, 1]); k.an.push(['dampf', ...k.P(60, 14, 34), 0.6]); k.rad('l', m, m, e, e, 3, 7, H + 1, 5.5, 10, 0.7); k.rad('l', m, m, e, e, 3, 14.6, H + 5.4, 3.6, 7, -1, F.kupfer); k.rohr([k.P(m + 7, e + 1, 3), k.P(m + 7, e + 1, 19)], 1.8, F.messing); k.schlot(e - 9, m + 10, z + 4, z + 28, 2.2, 'eisen', 0.6); }
    if (l >= 3) { k.schlot(e - 9, m + 10, z + 4, z + 33, 2.4, 'eisen', 0.7); k.rohr([k.P(e + 1, e - 5, 4), k.P(e + 1, e - 5, z - 4), k.P(e + 1, e - 14, z - 4)], 2.4); }
    if (l >= 3) { k.rad('l', m, m, e, e, 3, 7, H + 1, 5.5, 10, 0.7); k.rad('l', m, m, e, e, 3, 14.6, H + 5.4, 3.6, 7, -1, F.kupfer); k.an.push(['lift', ...k.P(m + 7, e + 1, 4), H * (n - 1)]); }
    if (l >= 4) { k.box(m - 1, e - 19, m + 18, e + 1, z, z + 17, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel'); k.uhr('l', m - 1, e - 19, m + 18, e + 1, z, 9.5, 9, 6.5); k.spitz(m - 3, e - 21, m + 20, e + 3, z + 17, 24, F.patina, F.patinaD); }
    if (l >= 5) { k.zyl(e - 6, e - 6, 6, z - 2, z + 16, F.messing, F.messingD, { kuppel: 10, ringe: [z + 2, z + 13], kf: F.kupfer, kfd: F.kupferD }); k.rohr([k.P(e - 6, e, z + 6), k.P(e + 2, e + 1, z), k.P(e + 2, e + 1, 6)], 3, F.messing); k.an.push(['dampf', ...k.P(e - 6, e - 6, z + 26), 0.8]); }
    k.lampe(m + (e - m) * 0.33, e + 2, 17); if (l > 2) k.lampe(e + 2, e - 24, 17); if (l > 3) k.lampe(m + (e - m) * 0.68, e + 2, 17);
  },
  stadtlager(k, l) {
    const m = 5, e = 59, h = 22 + l * 5;
    k.box(m, m, e, e, 0, 3, F.stein, '#5a544f', F.stein); k.box(m + 1, m + 1, e - 1, e - 1, 3, h, l > 2 ? F.ziegel : F.holz, l > 2 ? F.ziegelD : F.holzD, F.holzD, l > 2 ? 'ziegel' : 'holz');
    k.wand('l', m, m, e, e, 3, (c, b) => { c.fillStyle = k.f(F.messingD); c.fillRect(15, -19, 24, 19); c.fillStyle = k.f('#3a2a1f'); c.fillRect(16.5, -17.5, 21, 17.5); c.strokeStyle = k.f(F.eisen); c.lineWidth = 1.2; c.beginPath(); c.moveTo(16.5, 0); c.lineTo(27, -17); c.lineTo(37.5, 0); c.moveTo(27, 0); c.lineTo(27, -17.5); c.stroke(); k.fenster(c, 4, 9, 7, 7); k.fenster(c, 43, 9, 7, 7); if (l > 2) k.schnoerkel(c, 27, 21, 18); });
    k.wand('r', m, m, e, e, 3, (c, b) => { for (let i = 0; i < 4; i++) k.fenster(c, 5 + i * 12, 10, 7, 8, { bogen: 1 }); });
    k.sims(m, m, e, e, h - 1); k.dach(m, m, e, e, h, 22, 'u', l > 3 ? F.patina : '#5b4a42', l > 3 ? F.patinaD : F.dachD, l > 2 ? F.ziegelD : F.holzD); k.uhr('r', m, m, e, e, h, 27, 6, 5.5);
    k.kisten(8, 61, Math.min(6, l * 2)); k.lampe(60, 60, 18);
    if (l < 4) k.zyl(62, 8, 5, 0, 22, F.kupfer, F.kupferD, { kuppel: 7, ringe: [3, 12, 19] }); k.rohr([k.P(62, 8, 27), k.P(62, 8, 33), k.P(e - 4, 14, h + 6)], 2.2); k.an.push(['dampf', ...k.P(62, 8, 33), 0.5]); if (l >= 1) k.an.push(['kran', ...k.P(13, 32, h + 20), 20, 24, 0.35]);
    k.rad('l', m, m, e, e, 3, 10, 24, 4.6, 9, 0.8); if (l >= 3) { k.rohr([k.P(e + 1, 46, 3), k.P(e + 1, 46, h - 4), k.P(e + 1, 22, h - 4)], 2.2); k.uhrDruck(e + 1, 34, h - 11); } if (l >= 2) { k.an.push(['band', 60, 48, 60, 8, 9]); k.rad('r', m, m, e, e, 3, 7, 5, 4.5, 9, 1); }
    if (l >= 4) { k.box(m + 20, m + 20, m + 34, m + 34, h + 12, h + 34, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel'); k.spitz(m + 18, m + 18, m + 36, m + 36, h + 34, 18, F.patina, F.patinaD); }
    if (l >= 5) { k.schlot(52, 12, h, h + 40, 3.4, 'ziegel'); k.rohr([k.P(e + 1, 14, 2), k.P(e + 1, 14, h), k.P(e - 6, 13, h + 6)], 3); }
  },
  schrottplatz(k, l) {
    const c = k.c; k.poly([k.P(4, 4, 0), k.P(60, 4, 0), k.P(60, 60, 0), k.P(4, 60, 0)], '#3a332c');
    k.box(6, 6, 30, 26, 0, 20 + l * 2, F.eisen, F.eisenD, F.eisenD, 'blech'); k.wand('l', 6, 6, 30, 26, 0, c => { k.tuer(c, 4, 7, 10); k.fenster(c, 15, 8, 6, 6); }); k.dach(6, 6, 30, 26, 20 + l * 2, 9, 'u', '#7a4a35', '#50301f', F.eisenD);
    k.schlot(11, 10, 22, 44 + l * 3, 2.4, 'eisen', 0.7);
    const hau = (u, v, r, h, s) => { const [x, y] = k.P(u, v, 0); c.fillStyle = k.f('#4a3a30'); c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x - r * 0.4, y - h * 1.3, x, y - h); c.quadraticCurveTo(x + r * 0.6, y - h, x + r, y); c.quadraticCurveTo(x, y + r * 0.6, x - r, y); c.fill(); const fs = ['#8a5a35', '#6e7378', F.kupferD, '#94714a', '#55595e', F.messingD]; for (let i = 0; i < 34; i++) { const a = zufall(i + s), b = zufall(i * 2.3 + s), px = x + (a - 0.5) * r * 1.7 * (1 - b * 0.7), py = y - b * h * 0.95 + 3; c.fillStyle = k.f(fs[i % 6]); c.save(); c.translate(px, py); c.rotate(a * 6); if (i % 7 === 3) { c.strokeStyle = k.f(fs[i % 6]); c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 3.2, 0, 7); c.stroke(); } else c.fillRect(-3, -1.2, 6, 2.4); c.restore(); } };
    hau(44, 20, 17, 12 + l * 3, 1); hau(18, 46, 19, 13 + l * 3, 9);
    k.rad('l', 6, 6, 30, 26, 0, 20, 17, 3.6, 8, 0.9, F.kupfer); if (l >= 3) { k.zyl(57, 30, 4.6, 0, 17, F.messing, F.messingD, { kuppel: 7, ringe: [3, 14] }); k.an.push(['dampf', ...k.P(57, 30, 24), 0.6]); } if (l >= 1) { k.box(40, 40, 56, 56, 0, 14, F.eisen, F.eisenD, F.eisen, 'blech'); k.an.push(['presse', ...k.P(48, 48, 14)]); k.rad('l', 40, 40, 56, 56, 0, 8, 7, 5, 10, 1.2); }
    if (l >= 2) k.rohr([k.P(30, 20, 15), k.P(40, 20, 26), k.P(48, 38, 26), k.P(48, 40, 14)], 2.6); if (l >= 5) { k.zyl(8, 32, 6, 0, 20, F.kupfer, F.kupferD, { kuppel: 8, ringe: [4, 16] }); }
    k.an.push(['kran', ...k.P(34, 34, 0), 28 + l * 3, 24, 0.5, 1]); k.lampe(31, 27, 18);
  },
  saegewerk(k, l) {
    k.poly([k.P(4, 4, 0), k.P(60, 4, 0), k.P(60, 60, 0), k.P(4, 60, 0)], '#4a3a28'); const h = 20 + l * 3;
    k.box(6, 6, 58, 34, 0, h, l > 2 ? F.ziegel : F.holz, l > 2 ? F.ziegelD : F.holzD, F.holzD, l > 2 ? 'ziegel' : 'holz');
    k.wand('l', 6, 6, 58, 34, 0, c => { c.fillStyle = k.f(F.schwarz); c.fillRect(20, -15, 18, 15); c.strokeStyle = k.f(F.messing); c.lineWidth = 1; c.strokeRect(20, -15, 18, 15); k.fenster(c, 5, 7, 8, 8); k.fenster(c, 42, 7, 7, 8); });
    k.wand('r', 6, 6, 58, 34, 0, c => k.fenster(c, 9, 7, 9, 8, { bogen: 1 })); k.schlot(14, 11, h, h + 34 + l * 2, 3.4, l > 1 ? 'ziegel' : 'eisen');
    k.dach(6, 6, 58, 34, h, 15, 'u', l > 3 ? F.patina : F.dach, l > 3 ? F.patinaD : F.dachD, F.holzD);
    const st = (u, v, z) => { const a = k.P(u, v, z), b = k.P(u, v + 18, z); const c = k.c; c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = k.f('#5d4126'); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.lineCap = 'butt'; c.fillStyle = k.f('#c09a63'); c.beginPath(); c.ellipse(b[0] - 1.6, b[1] + 0.8, 2.2, 2.6, 0.4, 0, 7); c.fill(); };
    for (let i = 0; i < 3; i++) st(10 + i * 5.5, 38, 3); for (let i = 0; i < 2; i++) st(12.7 + i * 5.5, 38, 7.4); if (l > 1) st(15.4, 38, 11.8);
    k.an.push(['saege', ...k.P(35, 47, 7), 8 + l * 0.6]); k.box(28, 44, 44, 52, 0, 6, F.eisen, F.eisenD, F.eisen, 'blech');
    if (l < 5) k.zyl(53, 41, 4, 0, 15, F.kupfer, F.kupferD, { kuppel: 6, ringe: [3, 12] }); k.rohr([k.P(53, 41, l < 5 ? 20 : 27), k.P(53, 41, 27), k.P(53, 35, 27)], 2); k.an.push(['dampf', ...k.P(53, 41, 27), 0.5]); if (l >= 1) { k.rad('l', 6, 6, 58, 34, 0, 45, h - 4, 5, 10, 1); k.rad('l', 6, 6, 58, 34, 0, 36.5, h - 2, 3.6, 7, -1.4, F.kupfer); } if (l >= 3) { k.rohr([k.P(59, 30, 3), k.P(59, 30, h - 3), k.P(59, 10, h - 3)], 2.2); k.uhrDruck(59, 20, h - 9); } if (l >= 2) k.an.push(['band', 52, 60, 52, 34, 7]); if (l >= 4) k.schlot(46, 11, h, h + 36, 2.8, 'eisen'); if (l >= 5) k.zyl(52, 40, 4.5, 0, 22, F.kupfer, F.kupferD, { kuppel: 7, ringe: [3, 18] }); k.lampe(26, 35, 18);
  },
  brunnen(k, l) {
    k.poly([k.P(8, 8, 0), k.P(56, 8, 0), k.P(56, 56, 0), k.P(8, 56, 0)], '#5a544d'); k.zyl(38, 40, 12, 0, 9, F.stein, '#4c4742', { deckel: F.wasser, ringe: [8] });
    const h = 34 + l * 5; k.box(10, 10, 27, 27, 0, h, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel'); k.wand('l', 10, 10, 27, 27, 0, c => { k.tuer(c, 5, 6, 10); k.fenster(c, 5.5, 21, 6, 7, { bogen: 1 }); }); k.wand('r', 10, 10, 27, 27, 0, c => k.fenster(c, 5.5, 13, 6, 8, { bogen: 1 })); k.sims(10, 10, 27, 27, h - 1);
    if (l >= 2) k.zyl(18.5, 18.5, 12, h + 1, h + 20, F.kupfer, F.kupferD, { kuppel: 11, ringe: [h + 4, h + 17], kf: F.patina, kfd: F.patinaD }); else k.spitz(8, 8, 29, 29, h, 17, F.patina, F.patinaD);
    k.an.push(['wippe', ...k.P(27, 30, 0), 30]); k.rohr([k.P(48, 44, 3), k.P(56, 46, 3), k.P(56, 30, 3), k.P(28, 20, 3), k.P(28, 20, h - 6)], 3); if (l >= 1) { k.rad('r', 10, 10, 27, 27, 0, 8.5, 26 + l, 6, 11, 0.8); } if (l >= 3) k.uhrDruck(28, 14, 12); if (l >= 1) { k.zyl(52, 16, l < 4 ? 5 : 7, 0, 26, F.messing, F.messingD, { kuppel: 9, ringe: [4, 13, 22] }); k.an.push(['dampf', ...k.P(52, 16, 36), 0.7]); } if (l >= 5) k.schlot(12, 48, 0, 46, 3.2, 'ziegel'); k.lampe(28, 28, 19);
  },
  koehlerei(k, l) {
    k.poly([k.P(3, 3, 0), k.P(61, 3, 0), k.P(61, 61, 0), k.P(3, 61, 0)], '#2c2724'); const o = [[20, 20], [46, 20], [20, 46], [46, 46]].slice(0, Math.min(4, l + 1)), c = k.c;
    o.forEach(([u, v], i) => { k.zyl(u, v, 11, 0, 9 + l, F.ziegel, F.ziegelD, { kuppel: 14, ringe: [3, 8 + l] }); const [x, y] = k.P(u, v, 0); c.fillStyle = k.f(F.eisenD); c.beginPath(); c.arc(x - 5, y + 1, 4.6, Math.PI, 0); c.lineTo(x - 0.4, y + 5); c.lineTo(x - 9.6, y + 3); c.fill(); k.an.push(['glut', x - 5, y, 3.4]); k.an.push(['rauch', x, y - 20 - l, 1.1, 3]); });
    if (o.length < 4) { const [x, y] = k.P(48, 48, 0); c.fillStyle = k.f(F.kohle); c.beginPath(); c.moveTo(x - 14, y + 1); c.lineTo(x - 3, y - 12); c.lineTo(x + 5, y - 10); c.lineTo(x + 14, y + 2); c.lineTo(x, y + 8); c.fill(); c.fillStyle = k.f('#4d4a55'); for (let i = 0; i < 14; i++) c.fillRect(x - 9 + zufall(i) * 18, y - 7 + zufall(i + 9) * 11, 2, 1.6); }
    k.rohr([k.P(46, 20, 24), k.P(46, 20, 30), k.P(60, 20, 30), k.P(60, 20, 0)], 2, F.messing); if (l >= 1) k.rohr([k.P(20, 20, 24), k.P(20, 20, 32), k.P(46, 20, 32), k.P(46, 20, 24)], 2.6); if (l >= 1) { k.schlot(33, 6, 0, 58 + l * 4, 4, 'ziegel', 1.3); k.rohr([k.P(33, 20, 32), k.P(33, 9, 32)], 3); } if (l >= 2) { k.box(28, 28, 38, 38, 0, 26, F.eisen, F.eisenD, F.eisenD, 'blech'); k.rad('l', 28, 28, 38, 38, 0, 5, 17, 5.5, 10, 0.8); } if (l >= 3) k.an.push(['kran', ...k.P(33, 33, 26), 22, 20, 0.5]); k.mast(33, 60, 16);
  },
  tueftlerstube(k, l) {
    const h = 34 + l * 6; k.box(5, 5, 59, 59, 0, 3, F.stein, '#5a544f', F.stein); k.box(24, 8, 57, 57, 3, 26, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel');
    k.wand('r', 24, 8, 57, 57, 3, c => { for (let i = 0; i < 3; i++) k.fenster(c, 6 + i * 14, 6, 9, 9, { bogen: 1 }); }); k.wand('l', 24, 8, 57, 57, 3, c => { k.tuer(c, 20, 8, 12); k.fenster(c, 6, 7, 8, 8, { bogen: 1 }); }); k.sims(24, 8, 57, 57, 25);
    k.dach(24, 8, 57, 57, 27, 16, 'v', F.patina, F.patinaD, F.ziegelD); k.schlot(50, 14, 28, 54, 2.8, 'eisen', 0.7);
    k.zyl(19, 44, 13, 0, h, '#94523a', F.ziegelD, { ringe: [4, h * 0.5, h - 2], kuppel: 17, kf: l > 1 ? F.messing : F.patina, kfd: l > 1 ? F.messingD : F.patinaD }); const c = k.c, [x, y] = k.P(19, 44, 0);
    for (const z of [h * 0.25, h * 0.7]) for (const q of [-9, 1.5]) { c.save(); c.translate(x + q, y - z + 5); k.fenster(c, 0, 0, 6, 8, { bogen: 1 }); c.restore(); }
    k.an.push(['fernrohr', x, y - h - 13, 12 + l * 2]); if (l >= 1) k.rad('l', 24, 8, 57, 57, 3, 9, 18, 5, 10, 0.6); if (l >= 3) k.uhrDruck(58, 28, 23); if (l < 5) { k.zyl(61, 14, 4.4, 0, 18, F.kupfer, F.kupferD, { kuppel: 7, ringe: [3, 15] }); k.rohr([k.P(61, 14, 24), k.P(61, 14, 30), k.P(54, 16, 34)], 2); k.an.push(['dampf', ...k.P(61, 14, 30), 0.5]); } if (l >= 1) { k.zyl(44, 32, 2, 34, 52, F.kupfer, F.kupferD, { ringe: [38, 42, 46] }); k.an.push(['spule', ...k.P(44, 32, 56)]); } if (l >= 2) { k.rohr([k.P(58, 50, 4), k.P(58, 50, 32), k.P(48, 34, 38)], 2.4); k.uhr('l', 24, 8, 57, 57, 26, 16.5, 7, 5.5); } if (l >= 5) { k.zyl(54, 18, 6, 26, 44, F.kupfer, F.kupferD, { kuppel: 9, ringe: [30, 41] }); k.an.push(['dampf', ...k.P(54, 18, 54), 0.8]); } k.lampe(46, 59, 19);
  },
  schmiede(k, l) {
    const h = 24 + l * 3; k.box(4, 4, 60, 60, 0, 3, F.stein, '#5a544f', '#4a4540'); k.schlot(14, 13, 3, 66 + l * 7, 6, 'ziegel', 1.6); k.box(8, 18, 56, 52, 3, h, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel');
    k.wand('l', 8, 18, 56, 52, 3, c => { c.fillStyle = k.f(F.eisenD); c.beginPath(); c.moveTo(7, 0); c.lineTo(7, -10); c.arc(15, -10, 8, Math.PI, 0); c.lineTo(23, 0); c.fill(); k.fenster(c, 30, 7, 8, 8, { bogen: 1 }); }); const g = k.P(23, 52, 9); k.an.push(['glut', g[0], g[1], 6]);
    k.wand('r', 8, 18, 56, 52, 3, c => { k.tuer(c, 5, 8, 11); k.fenster(c, 20, 7, 8, 8, { bogen: 1 }); }); k.sims(8, 18, 56, 52, h - 1); k.dach(8, 18, 56, 52, h, 15, 'u', F.dach, F.dachD, F.ziegelD);
    k.an.push(['hammer', ...k.P(46, 58, 3)]); k.rohr([k.P(14, 19, 40), k.P(28, 28, 44), k.P(28, 34, h + 10)], 3.4); if (l >= 1) { k.rad('r', 8, 18, 56, 52, 3, 16, h - 6, 5.5, 11, 1); k.schlot(44, 22, h, h + 30, 3, 'eisen'); } if (l >= 3) { k.uhrDruck(57, 46, h - 7); k.rohr([k.P(57, 48, 4), k.P(57, 48, h - 3), k.P(57, 24, h - 3)], 2.2); } if (l >= 2) k.rohr([k.P(56, 11, 38), k.P(56, 11, 46), k.P(44, 22, 46)], 2.6); if (l >= 1) k.zyl(56, 11, 7, 0, 30, F.kupfer, F.kupferD, { kuppel: 9, ringe: [4, 15, 26] }); if (l >= 4) { k.schlot(27, 11, 3, 72, 5, 'ziegel', 1.3); } if (l >= 5) k.an.push(['kran', ...k.P(50, 34, h + 12), 20, 22, 0.4]); k.lampe(34, 54, 20);
  },
  werkstatt(k, l) {
    const h = 25 + l * 3; k.box(4, 4, 60, 60, 0, 3, F.stein, '#5a544f', F.stein); k.schlot(10, 9, 3, 60 + l * 5, 4.4, 'ziegel', 1.2); k.box(6, 14, 58, 58, 3, h, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel');
    k.wand('l', 6, 14, 58, 58, 3, c => { k.tuer(c, 5, 9, 12); c.fillStyle = k.f(F.schwarz); c.fillRect(21, -20, 28, 18); c.strokeStyle = k.f(F.messing); c.lineWidth = 1.2; c.strokeRect(21, -20, 28, 18); });
    k.rad('l', 6, 14, 58, 58, 3, 30, 11, 7, 12, 0.8); k.rad('l', 6, 14, 58, 58, 3, 41.6, 13, 4.6, 8, -1.2, F.kupfer);
    k.wand('r', 6, 14, 58, 58, 3, c => { for (let i = 0; i < 3; i++) k.fenster(c, 5 + i * 13, 6, 9, 10, { bogen: 1 }); }); k.sims(6, 14, 58, 58, h - 1);
    for (let i = 0; i < 3; i++) { const v0 = 14 + i * 14.7, v1 = v0 + 14.7, P = k.P; k.poly([P(6, v0, h), P(58, v0, h), P(58, v0 + 2, h + 13), P(6, v0 + 2, h + 13)], F.dachD); k.poly([P(58, v1, h), P(58, v0, h), P(58, v0 + 2, h + 13)], F.ziegelD); k.poly([P(6, v1, h), P(58, v1, h), P(58, v0 + 2, h + 13), P(6, v0 + 2, h + 13)], k.d ? '#b98a45' : '#6f8a92'); k.rillen(P(6, v1, h), P(58, v1, h), P(58, v0 + 2, h + 13), P(6, v0 + 2, h + 13)); k.leiste([P(6, v0 + 2, h + 13), P(58, v0 + 2, h + 13), P(58, v1, h), P(6, v1, h)]); }
    k.an.push(['band', 61, 56, 61, 16, 8]); if (l >= 1) k.rad('r', 6, 14, 58, 58, 3, 38, h - 4, 5, 10, 1); if (l >= 3) k.uhrDruck(59, 34, 25); if (l >= 1) { k.schlot(24, 9, 3, 56 + l * 3, 3, 'eisen'); k.rohr([k.P(10, 14, 30), k.P(24, 14, 34), k.P(40, 14, 34), k.P(40, 20, h + 10)], 3); } if (l >= 2) k.an.push(['kran', ...k.P(46, 9, 3), h + 22, 24, 0.4]); if (l >= 5) k.zyl(50, 20, 6, h + 4, h + 20, F.messing, F.messingD, { kuppel: 9, ringe: [h + 7, h + 17] }); k.lampe(18, 60, 19);
  },
  kesselhaus(k, l) {
    k.box(3, 3, 61, 61, 0, 4, F.eisen, F.eisenD, '#3d3a38', 'blech'); k.schlot(12, 11, 4, 84 + l * 6, 6, 'ziegel', 2); if (l > 1) k.schlot(28, 9, 4, 72 + l * 6, 5, 'ziegel', 1.6);
    k.box(8, 20, 32, 56, 4, 30, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel'); k.wand('l', 8, 20, 32, 56, 4, c => { k.tuer(c, 3, 7, 11); c.fillStyle = k.f(F.eisenD); c.fillRect(14, -11, 8, 11); }); const g = k.P(26, 56, 9); k.an.push(['glut', g[0], g[1], 3.6]); k.sims(8, 20, 32, 56, 29); k.dach(8, 20, 32, 56, 31, 13, 'v', F.patina, F.patinaD, F.ziegelD);
    k.zyl(48, 22, 11, 4, 40 + l * 3, F.kupfer, F.kupferD, { kuppel: 14, ringe: [8, 22, 36 + l * 3] }); k.zyl(47, 47, 11, 4, 32 + l * 3, F.messing, F.messingD, { kuppel: 14, ringe: [8, 19, 29 + l * 3] });
    k.rohr([k.P(48, 22, 52 + l * 3), k.P(48, 22, 60 + l * 3), k.P(20, 22, 60 + l * 3), k.P(14, 14, 50)], 4); k.rohr([k.P(57, 52, 12), k.P(62, 56, 12), k.P(62, 56, 4)], 3.4); k.rad('l', 8, 20, 32, 56, 4, 18, 20, 6.5, 12, 1.4); const q = k.P(47, 47, 0); k.an.push(['druck', q[0] - 1, q[1] - 21, 6]); k.an.push(['dampf', ...k.P(47, 47, 48 + l * 3), 1.4]);
    if (l >= 1) k.an.push(['schwung', ...k.P(34, 62, 14), 11]); if (l >= 4) k.zyl(32, 33, 6, 30, 52, F.messing, F.messingD, { kuppel: 8, ringe: [34, 48] }); if (l >= 5) k.schlot(44, 8, 4, 92, 5, 'ziegel', 1.6); k.lampe(9, 57, 22); k.mast(61, 34, 22);
  }
};
BAU.verwalterbuero = k => {
  k.box(4, 4, 60, 60, 0, 3, F.stein, '#5a544f', F.stein); k.box(8, 8, 56, 56, 3, 32, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel'); k.wand('l', 8, 8, 56, 56, 3, c => { k.tuer(c, 19, 10, 14); k.fenster(c, 5, 8, 8, 10, { bogen: 1 }); k.fenster(c, 35, 8, 8, 10, { bogen: 1 }); k.schnoerkel(c, 24, 25, 20); }); k.wand('r', 8, 8, 56, 56, 3, c => { for (let i = 0; i < 3; i++) k.fenster(c, 5 + i * 14, 8, 8, 10, { bogen: 1 }); });
  k.sims(8, 8, 56, 56, 31); k.box(12, 12, 52, 52, 33, 50, '#7d5a3c', '#5b402a', F.ziegelD, 'holz'); k.wand('r', 12, 12, 52, 52, 33, c => { for (let i = 0; i < 2; i++) k.fenster(c, 6 + i * 17, 4, 10, 8); }); k.sims(12, 12, 52, 52, 49); k.zyl(32, 32, 14, 51, 58, F.kupfer, F.kupferD, { kuppel: 20, kf: F.patina, kfd: F.patinaD, ringe: [53] }); k.uhr('l', 12, 12, 52, 52, 33, 20, 9, 6.5); k.rad('l', 12, 12, 52, 52, 33, 7, 8, 5, 10, 0.8); k.rad('l', 12, 12, 52, 52, 33, 33, 8, 5, 10, -0.8, F.kupfer);
  const [x, y] = k.P(32, 32, 74); linie(k.c, k.f(F.messing), 1.8, x, y, x, y - 14); k.an.push(['arme', x, y - 13]); k.schlot(16, 14, 50, 76, 3, 'eisen', 0.8); k.zyl(60, 14, 5, 0, 22, F.kupfer, F.kupferD, { kuppel: 7, ringe: [3, 19] }); k.rohr([k.P(60, 14, 28), k.P(60, 14, 38), k.P(52, 20, 38)], 2.4); k.uhrDruck(57, 44, 24);
  k.box(20, 56, 44, 64, 18, 20, F.eisen, F.eisenD, F.eisen); k.rohr([k.P(20, 60, 19), k.P(20, 57, 6)], 1.6, F.eisen); k.rohr([k.P(44, 60, 19), k.P(44, 57, 6)], 1.6, F.eisen); k.an.push(['automat', ...k.P(32, 60, 20)]); k.lampe(17, 58, 20); k.lampe(47, 58, 20);
};
/* Maschinen auf Zeit: gemeinsamer Kessel, davor das Werkzeug */
function mKessel(k) {
  k.box(4, 4, 60, 60, 0, 4, F.eisen, F.eisenD, '#3d3a38', 'blech'); k.schlot(53, 8, 4, 62, 4, 'ziegel', 1.3); k.box(34, 10, 56, 32, 4, 9, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel');
  k.zyl(45, 21, 9.5, 9, 30, F.kupfer, F.kupferD, { kuppel: 13, ringe: [11, 20, 28] }); k.rohr([k.P(45, 21, 40), k.P(45, 21, 46), k.P(53, 9, 46)], 3); const g = k.P(45, 21, 0);
  k.an.push(['druck', g[0] + 1, g[1] - 16, 5, 3]); k.an.push(['glut', g[0] - 8, g[1] + 1, 3.4]); k.an.push(['dampf', ...k.P(45, 21, 46), 1]); k.mast(58, 58, 20); k.mast(6, 58, 20);
}
BAU.dampfpumpe = k => { mKessel(k); k.zyl(22, 42, 12, 4, 13, F.stein, '#4c4742', { deckel: F.wasser, ringe: [11] }); k.zyl(16, 14, 8, 4, 30, F.messing, F.messingD, { kuppel: 10, ringe: [7, 17, 27] }); k.rohr([k.P(24, 14, 14), k.P(34, 16, 14)], 2.6); k.rohr([k.P(16, 22, 10), k.P(16, 32, 10), k.P(18, 36, 12)], 3); k.an.push(['wippe', ...k.P(34, 38, 4), 38, 20]); k.an.push(['rad', 0.5, ...k.P(40, 50, 14), 7.5, 12, 1.6, F.messing]); k.rohr([k.P(40, 48, 4), k.P(40, 48, 14)], 2.4); k.zyl(56, 46, 4, 4, 11, '#8a6238', F.holzD, { deckel: F.wasser, ringe: [6, 9] }); k.zyl(48, 55, 4, 4, 11, '#8a6238', F.holzD, { deckel: F.wasser, ringe: [6, 9] }); };
BAU.greifer = k => { mKessel(k); const [x, y] = k.P(20, 46, 4), c = k.c, fs = ['#8a5a35', '#6e7378', F.kupferD, '#94714a', F.messingD]; c.fillStyle = k.f('#4a3a30'); c.beginPath(); c.moveTo(x - 20, y); c.quadraticCurveTo(x - 6, y - 20, x + 2, y - 15); c.quadraticCurveTo(x + 14, y - 12, x + 18, y + 1); c.quadraticCurveTo(x, y + 12, x - 20, y); c.fill(); for (let i = 0; i < 28; i++) { const a = zufall(i + 4), b = zufall(i * 2.3 + 4); c.save(); c.translate(x + (a - 0.5) * 32 * (1 - b * 0.6), y - b * 14 + 3); c.rotate(a * 6); c.fillStyle = k.f(fs[i % 5]); c.fillRect(-3, -1.2, 6, 2.4); c.restore(); } k.box(12, 12, 28, 28, 4, 16, F.eisen, F.eisenD, F.messingD, 'blech'); k.rad('l', 12, 12, 28, 28, 4, 8, 6, 5, 10, 1.4); k.rohr([k.P(28, 20, 10), k.P(36, 20, 14)], 2.6); k.an.push(['kran', ...k.P(20, 20, 16), 38, 32, 0.9, 1]); k.an.push(['band', 34, 48, 58, 48, 12]); k.kisten(46, 53, 2); };
BAU.dampfsaege = k => { mKessel(k); k.box(8, 38, 34, 52, 4, 11, F.eisen, F.eisenD, F.eisen, 'blech'); k.an.push(['saege', ...k.P(21, 46, 13), 14]); const c = k.c, st = (u, v, z, l) => { const a = k.P(u, v, z), b = k.P(u, v + l, z); c.lineCap = 'round'; c.lineWidth = 5.4; c.strokeStyle = k.f('#5d4126'); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.lineCap = 'butt'; c.fillStyle = k.f('#c09a63'); c.beginPath(); c.ellipse(b[0] - 1.6, b[1] + 0.8, 2.3, 2.8, 0.4, 0, 7); c.fill(); }; for (let i = 0; i < 4; i++) st(9 + i * 5.6, 10, 7, 20); for (let i = 0; i < 3; i++) st(11.8 + i * 5.6, 10, 11.6, 20); st(14.6, 10, 16, 20); k.rad('l', 34, 10, 56, 32, 4, 5, 6, 4.6, 9, 1.6); k.rohr([k.P(40, 32, 10), k.P(38, 44, 10), k.P(34, 46, 9)], 2.6); k.an.push(['band', 40, 56, 40, 38, 9]); k.box(48, 40, 58, 54, 4, 12, '#a57b48', '#7d5a30', '#c09a63', 'holz'); };
BAU.bohrer = k => { mKessel(k); const c = k.c, [x, y] = k.P(20, 40, 4); c.fillStyle = k.f('#15100c'); c.beginPath(); c.ellipse(x, y, 13, 6.5, 0, 0, 7); c.fill(); c.strokeStyle = k.f(F.messing); c.lineWidth = 2; c.stroke(); for (const [u, v] of [[6, 40], [20, 56], [34, 28]]) { linie(c, k.f('#1b1512'), 4, ...k.P(u, v, 4), x, y - 62); linie(c, k.f(F.messing), 2.2, ...k.P(u, v, 4), x, y - 62); } k.an.push(['bohr', x, y, 62]); k.rohr([k.P(38, 24, 16), k.P(30, 28, 30), k.P(24, 36, 44)], 2.6); const [p, q] = k.P(48, 48, 4); c.fillStyle = k.f(F.kohle); c.beginPath(); c.moveTo(p - 13, q + 1); c.lineTo(p - 4, q - 11); c.lineTo(p + 5, q - 9); c.lineTo(p + 13, q + 2); c.lineTo(p, q + 7); c.fill(); c.fillStyle = k.f('#5b5866'); for (let i = 0; i < 14; i++) c.fillRect(p - 8 + zufall(i) * 16, q - 7 + zufall(i + 9) * 10, 2.2, 1.7); k.an.push(['band', 26, 52, 42, 52, 11]); k.box(10, 10, 24, 22, 4, 14, F.eisen, F.eisenD, F.eisen, 'blech'); k.rad('l', 10, 10, 24, 22, 4, 7, 5, 4.4, 9, -1.4, F.kupfer); };
BAU.stampfer = k => { mKessel(k); k.box(8, 34, 38, 54, 4, 10, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel'); k.an.push(['stampf', ...k.P(15, 46, 10), 0]); k.an.push(['stampf', ...k.P(31, 46, 10), 0.5]); k.box(10, 10, 26, 26, 4, 22, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel'); k.schlot(14, 14, 22, 50, 2.8, 'eisen', 0.9); const g = k.P(18, 26, 8); k.an.push(['glut', g[0], g[1], 5]); k.rohr([k.P(36, 24, 20), k.P(30, 28, 34), k.P(24, 40, 46)], 3); k.rad('r', 8, 34, 38, 54, 4, 10, 8, 6, 11, 1.4); k.an.push(['band', 42, 52, 58, 52, 9]); for (let i = 0; i < 3; i++) k.box(46 + i * 4, 38, 49 + i * 4, 46, 4, 7 + (i % 2) * 2, '#9aa3ab', '#6b737a', '#c5ced5'); };
/* Alter Stadtkessel und Denkmäler aus dem Sammelbuch */
BAU.altkessel = k => {
  k.box(4, 4, 60, 60, 0, 4, F.eisen, F.eisenD, '#3d3a38', 'blech'); k.box(12, 12, 52, 52, 4, 10, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel');
  k.schlot(14, 14, 10, 72, 4.6, 'ziegel', 0.7); k.zyl(34, 34, 16, 10, 40, F.kupfer, F.kupferD, { kuppel: 22, ringe: [13, 24, 37], kf: F.messing, kfd: F.messingD }); k.zyl(34, 34, 4, 56, 64, F.messing, F.messingD, { ringe: [58, 63] });
  k.rohr([k.P(34, 34, 52), k.P(20, 30, 56), k.P(14, 15, 56)], 4); k.rohr([k.P(50, 40, 18), k.P(58, 44, 18), k.P(58, 44, 4)], 3.4); k.rohr([k.P(26, 50, 16), k.P(24, 58, 16), k.P(24, 58, 4)], 3, F.messing); k.zyl(56, 18, 5, 4, 22, F.messing, F.messingD, { kuppel: 7, ringe: [7, 18] }); k.rohr([k.P(56, 18, 28), k.P(56, 18, 34), k.P(46, 28, 34)], 2.4);
  const g = k.P(34, 34, 0); k.an.push(['druck', g[0], g[1] - 13, 8.5, 2]); k.an.push(['volldampf', ...k.P(34, 34, 66)]); k.an.push(['schwung', ...k.P(46, 60, 14), 9]); k.mast(10, 58, 20); k.mast(60, 30, 20);
};
BAU.denkmal = (k, n) => {
  const c = k.c; k.box(8, 8, 56, 56, 0, 4, F.stein, '#5a544f', '#6d6660'); k.box(16, 16, 48, 48, 4, 18, F.stein, '#57514c', '#827b74'); k.sims(16, 16, 48, 48, 16); k.wand('l', 16, 16, 48, 48, 4, c => { c.fillStyle = k.f(F.messing); c.fillRect(7, -10, 18, 7); c.fillStyle = k.f('#5a3c14'); c.fillRect(9, -8.4, 14, 0.9); c.fillRect(9, -6, 10, 0.9); }); k.mast(12, 53, 15); k.mast(53, 12, 15);
  const [x, y] = k.P(32, 32, 19), T = h => k.f(h), kr = (px, py, r, f) => { c.fillStyle = T('#22180f'); c.beginPath(); c.arc(px, py, r + 0.8, 0, 7); c.fill(); c.fillStyle = T(f); c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); };
  if (n === 1) { linie(c, T(F.eisen), 2, x, y, x, y - 12); linie(c, T(F.messing), 2, x - 13, y - 12, x + 13, y - 12); c.fillStyle = T(F.messing); c.strokeStyle = T('#3b2413'); c.lineWidth = 1; c.beginPath(); c.moveTo(x - 20, y - 14); c.quadraticCurveTo(x - 4, y - 13, x + 6, y - 14); c.quadraticCurveTo(x + 14, y - 20, x + 10, y - 32); c.quadraticCurveTo(x + 4, y - 40, x - 2, y - 32); c.quadraticCurveTo(x - 4, y - 25, x - 20, y - 14); c.fill(); c.stroke(); c.fillStyle = T(F.kupfer); c.beginPath(); c.moveTo(x - 13, y - 17); c.quadraticCurveTo(x - 3, y - 30, x + 5, y - 22); c.quadraticCurveTo(x, y - 15, x - 13, y - 17); c.fill(); c.stroke(); c.fillStyle = T(F.messingH); c.beginPath(); c.moveTo(x + 10, y - 33); c.lineTo(x + 18, y - 30); c.lineTo(x + 10, y - 28); c.fill(); kr(x + 5, y - 32, 1.4, '#1d1a18'); k.an.push(['rad', 0, x - 4, y - 22, 3.6, 8, 1.2, F.messingH]); }
  if (n === 2) { k.box(20, 24, 44, 40, 18, 32, F.holz, F.holzD, F.holzD, 'holz'); for (let i = 0; i < 6; i++) k.zyl(22 + i * 4, 28, 1.9, 32, 46 + Math.abs(2.5 - i) * 6, F.messing, F.messingD, { deckel: F.schwarz }); k.wand('l', 20, 24, 44, 40, 18, c => { c.fillStyle = T('#efe2c2'); c.fillRect(3, -8, 18, 3); }); k.rad('r', 20, 24, 44, 40, 18, 8, 7, 5, 10, 0.8); k.an.push(['dampf', x, y - 40, 0.7]); }
  if (n === 3) { k.box(20, 22, 42, 42, 18, 30, F.eisen, F.eisenD, F.eisen, 'blech'); k.schlot(24, 26, 30, 46, 2.4, 'eisen', 0.6); c.fillStyle = T('#a9aeb3'); c.strokeStyle = T('#22180f'); const a = k.P(42, 42, 31), b = k.P(42, 42, 17), s = k.P(60, 60, 22); c.beginPath(); c.moveTo(a[0] - 12, a[1] - 4); c.lineTo(a[0] + 12, a[1] - 4); c.lineTo(s[0], s[1] + 2); c.closePath(); c.fill(); c.stroke(); for (let i = 1; i < 4; i++) { const w = 12 * (1 - i / 4); linie(c, T(F.messing), 1.6, s[0] - w, a[1] - 4 + i * 5, s[0] + w, a[1] - 1 + i * 5); } k.rad('r', 20, 22, 42, 42, 18, 10, 6, 5, 10, 1); }
  if (n === 4) { k.zyl(32, 32, 11, 20, 38, F.kupfer, F.kupferD, { kuppel: 18, ringe: [22, 36] }); for (const q of [-8, 4]) kr(x + q, y - 8, 4, k.d ? '#ffc760' : F.glas); linie(c, T(F.eisen), 1.6, x, y - 32, x, y - 44); c.strokeStyle = T(F.messing); c.lineWidth = 2; c.beginPath(); c.arc(x, y - 47, 3.4, 0, 7); c.stroke(); }
  if (n === 5) { k.zyl(32, 32, 7, 18, 24, F.eisen, F.eisenD, { ringe: [22] }); linie(c, T('#22180f'), 4, x, y - 4, x, y - 44); linie(c, T(F.messing), 2.6, x, y - 4, x, y - 44); kr(x, y - 45, 2.6, F.messingH); k.an.push(['regler', x, y - 32]); k.rad('l', 16, 16, 48, 48, 4, 26, 16, 5, 10, 1.5, F.kupfer); }
  if (n === 6) { k.zyl(32, 32, 6, 18, 26, F.messing, F.messingD, { ringe: [24] }); linie(c, T(F.messing), 2.4, x, y - 6, x, y - 26); k.an.push(['planeten', x, y - 28]); }
  if (n === 7) { k.box(18, 24, 46, 40, 24, 36, '#6e2a24', '#4d1c18', '#3b1512'); k.box(20, 26, 32, 38, 36, 46, '#6e2a24', '#4d1c18', F.schwarz); k.zyl(41, 32, 5, 34, 44, F.kupfer, F.kupferD, { kuppel: 6, ringe: [37] }); k.schlot(44, 28, 36, 58, 1.8, 'eisen', 0.7); k.wand('l', 18, 24, 46, 40, 24, c => k.fenster(c, 4, 4, 7, 6)); for (const [u, r] of [[23, 5.5], [41, 5.5]]) { const p = k.P(u, 41, 23); c.save(); c.transform(1, 0.5, 0, 1, p[0], p[1]); c.strokeStyle = T('#22180f'); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.strokeStyle = T(F.messing); c.lineWidth = 1.8; c.stroke(); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 4); linie(c, T(F.messing), 0.8, -r, 0, r, 0); } c.restore(); } }
  if (n === 8) { for (let i = 0; i < 5; i++) k.zyl(32, 32, 7 - i, 18 + i * 8, 26 + i * 8, i % 2 ? F.kupfer : F.eisen, i % 2 ? F.kupferD : F.eisenD, { ringe: [24 + i * 8] }); k.an.push(['spule', x, y - 46]); }
};

/* ---------- Bewegte Teile ---------- */
function rauch(c, x, y, st, r, t, d, weiss) {
  const n = 6; for (let i = 0; i < n; i++) { const p = ((t * 0.16 * (0.7 + st * 0.3) + i / n + zufall(x + y) * 3) % 1); c.globalAlpha = (1 - p) * Math.min(1, p * 6) * (weiss ? 0.42 : 0.38); c.fillStyle = tint(weiss ? '#e6e0d4' : '#8b837b', d * 0.7); c.beginPath(); c.arc(x + p * p * 20 + Math.sin(p * 7 + i) * 2, y - p * 42 * (0.6 + st * 0.4), (r * 0.8 + p * 9) * (0.7 + st * 0.25), 0, 7); c.fill(); } c.globalAlpha = 1;
}
function zahnrad(c, r, n, f, d) {
  c.fillStyle = tint('#24170d', d); zahnPfad(c, r + 0.7, n); c.fill(); c.fillStyle = tint(f, d); zahnPfad(c, r, n); c.fill();
  c.fillStyle = tint('#2b1c10', d); c.beginPath(); const s = r > 5 ? 5 : 4; for (let i = 0; i < s; i++) { const a = i / s * 6.283; c.moveTo(0, 0); c.arc(0, 0, r * 0.62, a + 0.2, a + 6.283 / s - 0.2); } c.fill();
  c.fillStyle = tint(F.messingH, d); c.beginPath(); c.arc(0, 0, r * 0.24, 0, 7); c.fill();
}
function zahnPfad(c, r, n) { c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = 6.283 / n; c.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); c.lineTo(Math.cos(a + b * 0.15) * r, Math.sin(a + b * 0.15) * r); c.lineTo(Math.cos(a + b * 0.45) * r, Math.sin(a + b * 0.45) * r); c.lineTo(Math.cos(a + b * 0.6) * r * 0.82, Math.sin(a + b * 0.6) * r * 0.82); } c.closePath(); }
const linie = (c, f, w, ...p) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.stroke(); };
function bewegt(c, a, t, d, aktiv) {
  const T = h => tint(h, d), x = a[1], y = a[2]; if (!aktiv) t = 0;
  switch (a[0]) {
    case 'rauch': if (aktiv) rauch(c, x, y, a[3], a[4], t, d); break;
    case 'dampf': if (aktiv) rauch(c, x, y, a[3], 2, t * 1.7, d, 1); break;
    case 'rad': c.save(); c.transform(1, a[1], 0, 1, a[2], a[3]); c.rotate(t * a[6]); zahnrad(c, a[4], a[5], a[7], d); c.restore(); break;
    case 'uhr': { c.save(); c.transform(1, a[1], 0, 1, a[2], a[3]); const r = a[4]; c.fillStyle = T(F.messing); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = d > 0.5 ? '#ffe3a6' : T('#efe2c2'); c.beginPath(); c.arc(0, 0, r * 0.8, 0, 7); c.fill(); const n = new Date(S.t), m = n.getMinutes() / 60, h = (n.getHours() + m) / 12; const z = (w, l, b) => linie(c, '#24170d', b, 0, 0, Math.sin(w * 6.283) * l, -Math.cos(w * 6.283) * l); z(h, r * 0.45, 1.1); z(m, r * 0.7, 0.7); c.restore(); break; }
    case 'lift': { const p = (Math.sin(t * 0.5) + 1) / 2 * a[3]; linie(c, T('#b59a6a'), 0.6, x, y, x, y - a[3] - 14); c.fillStyle = T(F.messingD); c.beginPath(); c.moveTo(x - 4, y - p - 2); c.lineTo(x + 4, y - p + 2); c.lineTo(x + 4, y - p - 8); c.lineTo(x - 4, y - p - 12); c.fill(); c.fillStyle = d > 0.5 ? '#ffc760' : T(F.glas); c.beginPath(); c.moveTo(x - 2.6, y - p - 3.5); c.lineTo(x + 2.6, y - p - 1); c.lineTo(x + 2.6, y - p - 6.5); c.lineTo(x - 2.6, y - p - 9); c.fill(); break; }
    case 'kran': { const h = a[3], l = a[4], w = Math.sin(t * a[5]) * 1.1 + 0.3, dx = Math.cos(w) * l, dy = Math.sin(w) * l * 0.5, ty = y - h, f = T(F.messing), e = T(F.eisen); linie(c, T('#22180f'), 4, x, y, x, ty - 5); linie(c, e, 2.6, x, y, x, ty - 5); for (let i = 0; i < h - 3; i += 5) linie(c, f, 0.6, x - 1.5, y - i, x + 1.5, y - i - 5); linie(c, T('#22180f'), 3, x - dx * 0.35, ty - dy * 0.35, x + dx, ty + dy); linie(c, f, 1.8, x - dx * 0.35, ty - dy * 0.35, x + dx, ty + dy); linie(c, f, 0.7, x - dx * 0.35, ty - dy * 0.35, x, ty - 7, x + dx * 0.9, ty + dy * 0.9); c.fillStyle = e; c.fillRect(x - dx * 0.35 - 2.5, ty - dy * 0.35 - 1, 5, 5); const s = 8 + (Math.sin(t * a[5] * 2.3) + 1) * 5; linie(c, T('#c9b68d'), 0.7, x + dx * 0.92, ty + dy * 0.92, x + dx * 0.92, ty + dy * 0.92 + s); if (a[6]) { c.fillStyle = T(F.eisenD); c.beginPath(); c.ellipse(x + dx * 0.92, ty + dy * 0.92 + s, 4, 2, 0, 0, 7); c.fill(); c.fillStyle = T('#8a5a35'); c.fillRect(x + dx * 0.92 - 3, ty + dy * 0.92 + s + 1, 6, 2.5); } else { c.fillStyle = T(F.holz); c.fillRect(x + dx * 0.92 - 3, ty + dy * 0.92 + s, 6, 5); } break; }
    case 'band': { const P = (u, v, z) => [u - v, (u + v) / 2 - z], [, u0, v0, u1, v1, z] = a, A = P(u0, v0, z), E = P(u1, v1, z); for (const f of [0.08, 0.5, 0.92]) { const q = [A[0] + (E[0] - A[0]) * f, A[1] + (E[1] - A[1]) * f]; linie(c, T(F.eisen), 1.6, q[0], q[1], q[0], q[1] + z); } linie(c, T('#1c1714'), 6, ...A, ...E); linie(c, T('#4a3f38'), 4, ...A, ...E); c.save(); c.setLineDash([2, 4]); c.lineDashOffset = -t * 9; linie(c, T('#7b6d5e'), 4, ...A, ...E); c.restore(); linie(c, T(F.messing), 0.8, A[0] - 1.5, A[1] + 3, E[0] - 1.5, E[1] + 3); for (let i = 0; i < 3; i++) { const p = (t * 0.13 + i / 3) % 1, q = [A[0] + (E[0] - A[0]) * p, A[1] + (E[1] - A[1]) * p]; c.fillStyle = T([F.holz, F.kupfer, F.messing][i]); c.fillRect(q[0] - 2.4, q[1] - 5, 4.8, 4.5); } break; }
    case 'saege': { c.save(); c.transform(1, 0.5, 0, 1, x, y); c.rotate(t * 5); c.fillStyle = T('#b9bcc0'); zahnPfad(c, a[3], 18); c.fill(); c.fillStyle = T('#7e8287'); c.beginPath(); c.arc(0, 0, a[3] * 0.45, 0, 7); c.fill(); c.fillStyle = T(F.messing); c.beginPath(); c.arc(0, 0, 2, 0, 7); c.fill(); c.restore(); break; }
    case 'wippe': { const w = Math.sin(t * 1.6) * 0.22, h = a[3], g = (a[4] || 17); linie(c, T('#22180f'), 4, x, y, x, y - h); linie(c, T(F.eisen), 2.6, x, y, x, y - h); const co = Math.cos(w) * g, si = Math.sin(w) * g; linie(c, T('#22180f'), 5, x - co, y - h - si, x + co, y - h + si); linie(c, T(F.messing), 3.4, x - co, y - h - si, x + co, y - h + si); linie(c, T('#cfc6b3'), 1.2, x - co, y - h - si, x - co, y + 5); linie(c, T('#cfc6b3'), 1.2, x + co, y - h + si, x + co, y - 5); c.fillStyle = T(F.messingH); c.beginPath(); c.arc(x, y - h, 2.4, 0, 7); c.fill(); break; }
    case 'glut': { const f = aktiv ? 0.75 + Math.sin(t * 9 + x) * 0.12 + Math.sin(t * 23) * 0.08 : 0.15; c.globalAlpha = f; c.fillStyle = F.glut; c.beginPath(); c.arc(x, y, a[3], Math.PI, 0); c.lineTo(x + a[3], y + a[3] * 0.7); c.lineTo(x - a[3], y + a[3] * 0.3); c.fill(); c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(x, y + 1, a[3] * 0.5, 0, 7); c.fill(); c.globalAlpha = 1; if (aktiv) schein(c, x, y, a[3] * 5, 0.25 + d * 0.35, 1); break; }
    case 'presse': { const p = Math.abs(Math.sin(t * 1.1)) * 9; linie(c, T('#cfc6b3'), 2.4, x, y - 5 - p, x, y - 24); c.fillStyle = T(F.eisen); c.fillRect(x - 7, y - 5 - p, 14, 4); c.fillStyle = T(F.messing); c.fillRect(x - 8, y - 26, 16, 4); linie(c, T(F.eisen), 1.8, x - 7, y, x - 7, y - 24); linie(c, T(F.eisen), 1.8, x + 7, y, x + 7, y - 24); break; }
    case 'hammer': { const p = (t * 0.9) % 1, h = p < 0.75 ? p / 0.75 * 12 : (1 - (p - 0.75) / 0.25) * 12; c.fillStyle = T(F.eisenD); c.fillRect(x - 6, y - 5, 12, 5); linie(c, T(F.eisen), 2, x - 7, y, x - 7, y - 27); linie(c, T(F.eisen), 2, x + 7, y, x + 7, y - 27); c.fillStyle = T(F.messing); c.fillRect(x - 9, y - 30, 18, 4); linie(c, T('#cfc6b3'), 2, x, y - 27, x, y - 12 - h); c.fillStyle = T('#73777c'); c.fillRect(x - 4.5, y - 12 - h, 9, 6); if (aktiv && p > 0.96 || p < 0.06 && aktiv) { c.fillStyle = '#ffd36b'; for (let i = 0; i < 6; i++) c.fillRect(x - 10 + zufall(i + t) * 20, y - 6 - zufall(i * 2 + t) * 8, 1.4, 1.4); } break; }
    case 'fernrohr': { const w = -0.6 + Math.sin(t * 0.15) * 0.5; c.save(); c.translate(x, y); c.rotate(w); c.fillStyle = T('#22180f'); c.fillRect(-4, -3.4, a[3] + 5, 6.8); c.fillStyle = T(F.messing); c.fillRect(-3, -2.4, a[3] * 0.6, 4.8); c.fillStyle = T(F.kupfer); c.fillRect(a[3] * 0.5, -3, a[3] * 0.5, 6); c.fillStyle = T(F.messingH); c.fillRect(a[3] - 1, -3, 1.6, 6); c.restore(); break; }
    case 'spule': c.fillStyle = T(F.messingH); c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); if (aktiv && Math.sin(t * 7) > 0.2) { c.strokeStyle = '#bfe6ff'; c.lineWidth = 0.9; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x, y); let px = x, py = y; for (let j = 0; j < 4; j++) { px += (zufall(i * 5 + j + Math.floor(t * 14)) - 0.5) * 9; py -= (zufall(i * 9 + j * 3 + Math.floor(t * 14)) - 0.35) * 6; c.lineTo(px, py); } c.stroke(); } schein(c, x, y, 20, 0.4, 2); } break;
    case 'druck': { c.fillStyle = T(F.messingD); c.beginPath(); c.arc(x, y, a[3] + 1.2, 0, 7); c.fill(); c.fillStyle = T('#efe2c2'); c.beginPath(); c.arc(x, y, a[3], 0, 7); c.fill(); c.strokeStyle = '#a63225'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, a[3] * 0.75, 5.5, 6.9); c.stroke(); const w = 2.4 + 4.5 * (a[4] ? (a[4] === 3 ? (aktiv ? 0.68 + Math.sin(t * 2) * 0.05 : 0) : a[4] === 2 ? (S.kessel.rest > 0 ? 0.72 : 0.12) : 0.55 + Math.sin(t * 0.7) * 0.12) : S.dampf / (dampfMax() || 1)) + Math.sin(t * 8) * 0.04; linie(c, '#24170d', 1, x, y, x + Math.cos(w) * a[3] * 0.75, y + Math.sin(w) * a[3] * 0.75); break; }
    case 'bohr': { const h = a[3], p = (Math.sin(t * 0.9) + 1) * 7; linie(c, T('#cfc6b3'), 2.6, x, y - h + 6, x, y - 10 + p * 0.6); c.fillStyle = T(F.messing); c.fillRect(x - 9, y - h + 2 + p, 18, 8); c.fillStyle = T(F.kupfer); c.fillRect(x - 6, y - h + 10 + p, 12, 4); c.save(); c.beginPath(); c.rect(x - 14, y - h, 28, h + 3); c.clip(); for (let i = 0; i < 6; i++) { const o = ((t * 1.6 + i / 6) % 1) * 30, yy = y - 30 + p + o; if (yy < y + 4) { c.strokeStyle = T('#22180f'); c.lineWidth = 4; c.beginPath(); c.moveTo(x - 7, yy - 3); c.quadraticCurveTo(x, yy + 3, x + 7, yy - 2); c.stroke(); c.strokeStyle = T('#a9aeb3'); c.lineWidth = 2.4; c.stroke(); } } c.restore(); const v = a.v || (a.v = ['rad', 0.5, x, y - h + 6, 6, 10, 2.4, F.messingH]); v[3] = y - h + 6 + p; bewegt(c, v, t, d, aktiv); if (aktiv) for (let i = 0; i < 5; i++) { const q = (t * 1.3 + i / 5) % 1; c.fillStyle = T('#35323c'); c.fillRect(x + (zufall(i) - 0.5) * 30 * q, y - Math.sin(q * 3.1) * 12, 2.4, 2.4); } break; }
    case 'stampf': { const p = (t * 0.8 + a[3]) % 1, h = p < 0.7 ? p / 0.7 * 16 : (1 - (p - 0.7) / 0.3) * 16; for (const s of [-7, 7]) { linie(c, T('#1b1512'), 3.4, x + s, y, x + s, y - 40); linie(c, T(F.eisen), 2, x + s, y, x + s, y - 40); } c.fillStyle = T(F.messing); c.fillRect(x - 10, y - 43, 20, 4.5); linie(c, T('#cfc6b3'), 3, x, y - 40, x, y - 14 - h); c.fillStyle = T('#22180f'); c.fillRect(x - 6, y - 15 - h, 12, 11); c.fillStyle = T('#7a7f85'); c.fillRect(x - 5, y - 14 - h, 10, 9); c.fillStyle = T(F.messing); c.fillRect(x - 5, y - 14 - h, 10, 2); if (aktiv && (p > 0.95 || p < 0.09)) { schein(c, x, y - 3, 17, 0.6, 1); c.fillStyle = '#ffd36b'; for (let i = 0; i < 8; i++) c.fillRect(x - 12 + zufall(i + Math.floor(t * 20)) * 24, y - 3 - zufall(i * 2 + Math.floor(t * 20)) * 11, 1.5, 1.5); } break; }
    case 'arme': for (const [s, v] of [[-1, 0.7], [1, 1.1]]) { const w = aktiv ? Math.round((Math.sin(t * v + s) + 1) * 2) * 0.6 - 1.2 : -1.1; linie(c, T('#1b1512'), 3.4, x, y, x + s * 11 * Math.cos(w), y + 11 * Math.sin(w)); linie(c, T(F.messingH), 1.8, x, y, x + s * 11 * Math.cos(w), y + 11 * Math.sin(w)); c.fillStyle = T('#a63225'); c.fillRect(x + s * 11 * Math.cos(w) - 2.5, y + 11 * Math.sin(w) - 2.5, 5, 5); } c.fillStyle = T(F.messing); c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); break;
    case 'automat': { const n = Math.sin(t * 1.3) * 0.12; c.save(); c.translate(x, y); c.scale(1.3, 1.3); c.fillStyle = T(F.messingD); c.fillRect(-3, -4, 2.2, 4); c.fillRect(0.8, -4, 2.2, 4); c.fillStyle = T('#7c2f2b'); c.beginPath(); c.roundRect(-4.2, -13, 8.4, 9.4, 1.6); c.fill(); c.fillStyle = T(F.messingH); for (let i = 0; i < 3; i++) c.fillRect(-0.5, -11.6 + i * 2.6, 1, 1); const w = aktiv ? Math.sin(t * 2.6) * 0.5 : 0.6; linie(c, T(F.messing), 1.6, 4, -12, 7.5, -10 + w * 5, 9, -14 + w * 7); linie(c, T(F.messing), 1.6, -4, -12, -6.6, -8); c.fillStyle = T('#efe2c2'); c.fillRect(-9, -10, 3.4, 4.4); c.translate(0, -13); c.rotate(n); c.fillStyle = T(F.messing); c.beginPath(); c.roundRect(-3, -6, 6, 6, 2); c.fill(); c.fillStyle = aktiv ? '#ffe9a8' : '#4a4038'; c.beginPath(); c.arc(-1.2, -3.2, 1, 0, 7); c.arc(1.6, -3.2, 1, 0, 7); c.fill(); c.fillStyle = T('#1d1a18'); c.fillRect(-4.4, -6.6, 8.8, 1.2); c.fillRect(-2.8, -12, 5.6, 5.6); c.fillStyle = T(F.messing); c.fillRect(-2.8, -7.8, 5.6, 1); c.restore(); break; }
    case 'planeten': { for (const [r, v, q, f] of [[7, 1.1, 2, F.kupfer], [12, 0.6, 2.6, F.patina], [17, 0.35, 2.2, F.messingH]]) { c.strokeStyle = T(F.messing); c.lineWidth = 0.9; c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0, 7); c.stroke(); const w = t * v + r, px = x + Math.cos(w) * r, py = y + Math.sin(w) * r * 0.42; c.fillStyle = T('#22180f'); c.beginPath(); c.arc(px, py, q + 0.7, 0, 7); c.fill(); c.fillStyle = T(f); c.beginPath(); c.arc(px, py, q, 0, 7); c.fill(); } c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(x, y, 3.8, 0, 7); c.fill(); schein(c, x, y, 16, 0.3 + d * 0.4); break; }
    case 'regler': { const w = Math.cos(t * 3), q = 13; for (const s of [-1, 1]) { const px = x + s * w * q, py = y + 9; linie(c, T('#cfc6b3'), 1.4, x, y - 5, px, py, x, y + 17); c.fillStyle = T('#22180f'); c.beginPath(); c.arc(px, py, 4.6, 0, 7); c.fill(); c.fillStyle = T(F.messing); c.beginPath(); c.arc(px, py, 3.8, 0, 7); c.fill(); c.fillStyle = T(F.messingH); c.beginPath(); c.arc(px - 1.2, py - 1.2, 1.2, 0, 7); c.fill(); } break; }
    case 'volldampf': if (S.kessel.rest > 0) { rauch(c, x, y, 2.4, 5, t * 2.2, d, 1); schein(c, x, y + 26, 46, 0.35 + Math.sin(t * 6) * 0.08, 1); } else rauch(c, x, y, 0.5, 2, t, d, 1); break;
    case 'schwung': { c.save(); c.transform(1, 0.5, 0, 1, x, y); c.rotate(t * 2.4); c.strokeStyle = T('#22180f'); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, a[3], 0, 7); c.stroke(); c.strokeStyle = T(F.messing); c.lineWidth = 2.6; c.stroke(); for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); linie(c, T(F.messing), 1.4, -a[3], 0, a[3], 0); } c.restore(); break; }
  }
}
let scheinBild = [];
function schein(c, x, y, r, a, art = 0) {
  if (!scheinBild[art]) { const s = document.createElement('canvas'); s.width = s.height = 64; const q = s.getContext('2d'), g = q.createRadialGradient(32, 32, 0, 32, 32, 32), f = ['255,196,96', '255,120,40', '150,210,255'][art]; g.addColorStop(0, 'rgba(' + f + ',.9)'); g.addColorStop(0.25, 'rgba(' + f + ',.4)'); g.addColorStop(1, 'rgba(' + f + ',0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); scheinBild[art] = s; }
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, Math.min(1, a)); c.drawImage(scheinBild[art], x - r, y - r, 2 * r, 2 * r); c.restore();
}

/* ---------- Sprites ---------- */
const SPR = new Map(), SB = 190, SH = 250, SX = 95, SY = 172, SS = 2.5;
function sprite(typ, l, z, nacht) {
  const zb = z < 30 ? 20 : z < 60 ? 45 : 100, id = typ + l + '|' + zb + '|' + nacht; let s = SPR.get(id); if (s) return s;
  const cv = document.createElement('canvas'); cv.width = SB * SS; cv.height = SH * SS; const c = cv.getContext('2d'); c.scale(SS, SS); c.translate(SX, SY);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(-60, 33); c.lineTo(0, 66); c.lineTo(76, 34); c.lineTo(20, 4); c.fill();
  const k = new Kit(c, nacht, zb); BAU[typ](k, l); s = { cv, an: k.an, lampen: k.lampen }; SPR.set(id, s); return s;
}
function geruest(c, f, d, t) {
  const k = new Kit(c, d, 100); k.poly([k.P(4, 4, 0), k.P(60, 4, 0), k.P(60, 60, 0), k.P(4, 60, 0)], '#4d4336', '#2a2119'); const h = 8 + f * 30;
  if (f > 0.08) k.box(12, 12, 52, 52, 0, h * 0.8, F.ziegel, F.ziegelD, '#3a2119', 'ziegel'); geruestStangen(c, 48, d); k.kisten(8, 58, 3);
}
function bauKran(c, t, d, h) {
  const k = new Kit(c, d, 100), T = f => tint(f, d); k.box(50, 50, 63, 63, 0, 6, F.eisen, F.eisenD, F.eisenD, 'blech'); k.zyl(60, 53, 3.6, 6, 16, F.kupfer, F.kupferD, { kuppel: 5, ringe: [8, 14] }); bewegt(c, ['kran', ...k.P(55, 57, 6), h, 30, 0.55], t, d, true);
  const p = k.P(52, 62, 8); c.save(); c.transform(1, 0.5, 0, 1, p[0], p[1]); c.rotate(t * 1.4); zahnrad(c, 5, 10, F.messing, d); c.restore(); rauch(c, ...k.P(60, 53, 23), 0.7, 1.8, t * 1.5, d, 1);
}
function geruestStangen(c, h, d) {
  const P = (u, v, z) => [u - v, (u + v) / 2 - z], f = tint('#a27a48', d), g = tint('#6d4e2b', d);
  for (const [u, v] of [[4, 60], [32, 60], [60, 60], [60, 32], [60, 4]]) { linie(c, g, 2.2, ...P(u, v, 0), ...P(u, v, h)); linie(c, f, 1.1, ...P(u, v, 0), ...P(u, v, h)); }
  for (let z = 14; z <= h; z += 16) linie(c, f, 2, ...P(4, 60, z), ...P(60, 60, z), ...P(60, 4, z)); linie(c, f, 0.9, ...P(4, 60, 0), ...P(32, 60, h), ...P(60, 60, 0), ...P(60, 32, h), ...P(60, 4, 0));
}

/* ---------- Boden ---------- */
const iso = (x, y) => [(x - y) * 64, (x + y) * 32];
const BO = 7;
function bodenMalen() {
  const n = GITTER + 2 * BO, s = 1, cv = document.createElement('canvas'); cv.width = n * 128 * s; cv.height = n * 64 * s + 80; const c = cv.getContext('2d'); c.scale(s, s); c.translate(n * 64, 40 + 0); c.translate(0, BO * 64);
  const [a, b] = rand(), d4 = (x, y, i = 0) => { const p = [iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)]; c.beginPath(); p.forEach((q, j) => j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
  for (let y = -BO; y < GITTER + BO; y++) for (let x = -BO; x < GITTER + BO; x++) {
    const in_ = x >= a && x <= b && y >= a && y <= b, r = zufall(x * 31 + y * 17), v = Math.round(r * 9);
    c.fillStyle = in_ ? `rgb(${70 + v},${63 + v},${49 + v})` : `rgb(${43 + v},${45 + v},${35 + v})`; d4(x, y); c.fill(); if (in_) { c.strokeStyle = 'rgba(20,14,8,.28)'; c.lineWidth = 1; c.stroke(); } else { c.strokeStyle = c.fillStyle; c.lineWidth = 1; c.stroke(); }
    for (let i = 0; i < 7; i++) { const [px, py] = iso(x + zufall(i + x * 7 + y * 3), y + zufall(i * 5 + x + y * 11)); c.fillStyle = in_ ? ['rgba(25,18,10,.35)', 'rgba(150,130,95,.25)', 'rgba(95,98,60,.5)'][i % 3] : ['rgba(15,18,10,.4)', 'rgba(88,96,62,.4)', 'rgba(70,64,50,.4)'][i % 3]; c.fillRect(px, py, 3 + r * 5, 1.6); }
  }
  /* Alte Eisenplatten, Gitterroste und Leitungen im Boden */
  B.duesen = []; const k = new Kit(c, 0, 100), fl = (x, y, f) => { const [px, py] = iso(x, y); c.save(); c.transform(1, 0.5, -1, 0.5, px, py); f(); c.restore(); };
  for (let y = a; y <= b; y++) for (let x = a; x <= b; x++) {
    const r = zufall(x * 7.3 + y * 19.1); if (r < 0.3) fl(x, y, () => { const e = r < 0.1 ? 3 : 7; c.fillStyle = '#231d18'; c.fillRect(e - 1.5, e - 1.5, 67 - 2 * e, 67 - 2 * e); c.fillStyle = r < 0.15 ? '#4f4b47' : '#574535'; c.fillRect(e, e, 64 - 2 * e, 64 - 2 * e); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; if (r < 0.18) { c.beginPath(); c.moveTo(32, e); c.lineTo(32, 64 - e); c.moveTo(e, 32); c.lineTo(64 - e, 32); c.stroke(); } else for (let i = e + 6; i < 62 - e; i += 7) for (let j = e + 6; j < 62 - e; j += 7) { c.fillStyle = 'rgba(255,220,160,.12)'; c.fillRect(i, j, 3, 1.2); } c.fillStyle = F.messingD; for (let i = e + 3; i <= 62 - e; i += (58 - 2 * e) / 4) for (const j of [e + 3, 61 - e]) { c.fillRect(i - 1, j - 1, 2.2, 2.2); c.fillRect(j - 1, i - 1, 2.2, 2.2); } c.fillStyle = 'rgba(140,70,25,.3)'; c.beginPath(); c.ellipse(18 + r * 60, 40, 11, 6, r * 9, 0, 7); c.fill(); });
    else if (r < 0.39) { fl(x, y, () => { c.fillStyle = F.messingD; c.fillRect(17, 17, 30, 30); c.fillStyle = '#0f0c0a'; c.fillRect(19, 19, 26, 26); c.fillStyle = '#5b5e62'; for (let i = 22; i < 45; i += 4) c.fillRect(i, 19, 1.8, 26); c.fillRect(19, 31, 26, 2); }); B.duesen.push([x + 0.5, y + 0.5, x, y]); }
  }
  const leit = (p, f) => { const q = p.map(([x, y]) => { const s = iso(x, y); return [s[0], s[1] - 3]; }); for (const s of q) linie(c, '#1f1610', 5, s[0], s[1] + 3, s[0], s[1]); k.rohr(q, 4.4, f); for (const s of q) { c.fillStyle = F.messing; c.fillRect(s[0] - 4, s[1] - 4, 8, 7); c.fillStyle = F.messingH; c.fillRect(s[0] - 4, s[1] - 4, 8, 1.4); } const m = q[1]; c.strokeStyle = '#a63225'; c.lineWidth = 2; c.beginPath(); c.ellipse(m[0], m[1] - 10, 6, 3, 0, 0, 7); c.stroke(); linie(c, F.messing, 2, m[0], m[1] - 3, m[0], m[1] - 10); B.duesen.push([p[2][0], p[2][1], -1, -1]); };
  leit([[a, a + 3], [a + 2, a + 3], [a + 4, a + 3], [a + 4, a + 1], [a + 4, a]]); leit([[a, b - 2], [a + 2, b - 2], [a + 3, b - 2], [a + 3, b], [a + 3, b + 1]]); leit([[b + 1, b - 3], [b - 1, b - 3], [b - 3, b - 3], [b - 3, b - 1], [b - 3, b + 1]], F.messing); leit([[b - 2, a], [b - 2, a + 2], [b - 2, a + 4], [b, a + 4], [b + 1, a + 4]]);
  /* Alte Gleise vor der Stadt */
  const gy = gleisY(); for (let x = -BO; x < GITTER + BO; x += 0.25) linie(c, '#3b2a1a', 5, ...iso(x, gy + 0.2), ...iso(x, gy + 0.8)); for (const o of [0.32, 0.68]) { linie(c, '#1d1512', 4, ...iso(-BO, gy + o), ...iso(GITTER + BO, gy + o)); linie(c, '#7b5236', 2, ...iso(-BO, gy + o), ...iso(GITTER + BO, gy + o)); }
  const um = umland(), belegtU = (x, y) => um.some(u => x >= u[1] - 1 && x <= u[1] + (u[0][0] === 'r' && u[0] !== 'rohre' ? 2 : 1) && y >= u[2] - 1 && y <= u[2] + (u[0][0] === 'r' && u[0] !== 'rohre' ? 2 : 1));
  /* Wildnis: Tannen, Felsen, alter Schrott, Ruinen */
  for (let su = -2 * BO; su < 2 * (GITTER + BO); su++) for (let y = -BO; y < GITTER + BO; y++) { const x = su - y; if (x < -BO || x >= GITTER + BO) continue; const u = um.find(q => q[1] === x && q[2] === y); if (u) { const p = iso(x, y); c.save(); c.translate(p[0], p[1]); UMLAND[u[0]](k, c, x); c.restore(); continue; } if (Math.floor(gy) === y) { if (x === a + 6) { const p = iso(x, y); c.save(); c.translate(...p); UMLAND.wagen(k, c); c.restore(); } continue; } if (belegtU(x, y)) continue;
    if (x >= a - 1 && x <= b + 1 && y >= a - 1 && y <= b + 1 || (y === 10 && x > b)) continue; const r = zufall(x * 13.7 + y * 5.1), [px, py] = iso(x + 0.5, y + 0.5);
    if (r < 0.2) { const n = 1 + Math.floor(r * 12); for (let i = 0; i < n; i++) { const tx = px + (zufall(i + x + y * 9) - 0.5) * 60, ty = py + (zufall(i * 3 + y + x * 5) - 0.5) * 26, h = 34 + zufall(i + x * y) * 26; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(tx + 5, ty + 1, 14, 5, 0, 0, 7); c.fill(); c.fillStyle = '#3a2a1c'; c.fillRect(tx - 1.6, ty - 8, 3.2, 8); for (let j = 0; j < 4; j++) { const w = 14 - j * 3, yy = ty - 5 - j * h / 5; c.fillStyle = ['#26372c', '#2c4033', '#324a39', '#3a5541'][j]; c.beginPath(); c.moveTo(tx - w, yy); c.lineTo(tx, yy - h / 2.6); c.lineTo(tx + w, yy); c.quadraticCurveTo(tx, yy + 4, tx - w, yy); c.fill(); } } }
    else if (r > 0.62 && r < 0.7) { const kk = new Kit(c, 0, 20); c.save(); c.translate(...iso(x, y)); kk.zyl(32, 32, 9, 0, 16 + r * 20, F.ziegel, F.ziegelD, { deckel: '#15100c', ringe: [5] }); c.restore(); }
    else if (r > 0.7 && r < 0.77) { c.save(); c.translate(...iso(x, y)); const kr = new Kit(c, 0, 20); kr.rohr([k.P(6, 30, 3), k.P(34, 30, 3), k.P(34, 30, 16), k.P(52, 30, 16), k.P(52, 30, 0)], 5, '#7f4a2c'); kr.rohr([k.P(20, 50, 3), k.P(56, 54, 3)], 6, '#5c5f63'); c.restore(); }
    else if (r < 0.28) { c.fillStyle = '#4c4a46'; c.beginPath(); c.moveTo(px - 20, py + 4); c.lineTo(px - 9, py - 15); c.lineTo(px + 5, py - 18); c.lineTo(px + 19, py + 2); c.lineTo(px, py + 10); c.fill(); c.fillStyle = '#6a6660'; c.beginPath(); c.moveTo(px - 9, py - 15); c.lineTo(px + 5, py - 18); c.lineTo(px + 1, py - 4); c.fill(); }
    else if (r < 0.46) { const fs = ['#6b4429', '#54585c', '#7a5230', '#453327', F.kupferD]; c.fillStyle = '#33291f'; c.beginPath(); c.ellipse(px, py, 26, 10, 0, 0, 7); c.fill(); for (let i = 0; i < 18; i++) { c.save(); c.translate(px + (zufall(i + x) - 0.5) * 38, py - zufall(i * 2 + y) * 12); c.rotate(zufall(i + y) * 6); c.fillStyle = fs[i % 5]; c.fillRect(-6, -1.6, 12, 3.2); c.restore(); } }
  }
  for (let x = b + 1; x < GITTER + BO; x++) { const A = iso(x, 10.28), D = iso(x + 1, 10.28), E = iso(x + 1, 10.72), G = iso(x, 10.72); c.fillStyle = '#5f4d37'; c.beginPath(); [A, D, E, G].forEach((q, j) => j ? c.lineTo(...q) : c.moveTo(...q)); c.fill(); }
  /* Rohrzaun mit Nieten-Pfosten um die Stadt */
  const z = (p, q) => { const L = 24; for (let i = 0; i <= L; i++) {} linie(c, '#1f1610', 4, p[0], p[1] - 9, q[0], q[1] - 9); linie(c, F.kupferD, 2.6, p[0], p[1] - 9, q[0], q[1] - 9); linie(c, F.kupfer, 0.9, p[0], p[1] - 10, q[0], q[1] - 10); };
  const e = b + 1; for (let i = a; i < e; i++) { z(iso(i, a), iso(i + 1, a)); z(iso(a, i), iso(a, i + 1)); z(iso(i, e), iso(i + 1, e)); if (i !== 10) z(iso(e, i), iso(e, i + 1)); }
  for (let i = a; i <= e; i++) for (const [x, y] of [[i, a], [a, i], [i, e], [e, i]]) { const [px, py] = iso(x, y); c.fillStyle = '#1f1610'; c.fillRect(px - 3, py - 15, 6, 16); c.fillStyle = F.messingD; c.fillRect(px - 2, py - 14, 4, 14); c.fillStyle = F.messingH; c.beginPath(); c.arc(px, py - 15, 2.6, 0, 7); c.fill(); }
  /* Rand ins Dunkle auslaufen lassen */
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.translate(cv.width / 2, cv.height / 2); c.scale(1, 0.5); const g = c.createRadialGradient(0, 0, cv.width * 0.27, 0, 0, cv.width * 0.43); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-cv.width, -cv.height * 2, cv.width * 2, cv.height * 4);
  B.boden = { cv, x: -n * 64, y: -40 - BO * 64 };
}
/* Verlassene Technik im Umland */
const UMLAND = {
  ruine(k, c) {
    c.scale(2.3, 2.3); const o = new Kit(c, 0, 15), P = o.P; o.poly([P(0, 0, 0), P(66, 0, 0), P(66, 66, 0), P(0, 66, 0)], '#2b2520'); o.schlot(12, 10, 0, 78, 5.5, 'ziegel', 0); o.box(4, 4, 22, 10, 0, 40, F.ziegel, F.ziegelD, F.ziegelD, 'ziegel');
    o.wand('l', 4, 4, 60, 56, 0, () => { c.fillStyle = F.ziegel; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -44); c.lineTo(9, -46); c.lineTo(13, -36); c.lineTo(22, -40); c.lineTo(27, -27); c.lineTo(38, -30); c.lineTo(41, -17); c.lineTo(50, -21); c.lineTo(56, -9); c.lineTo(56, 0); c.fill(); c.save(); c.clip(); o.muster(c, 56, 46, 'ziegel', 0.35); c.restore(); c.fillStyle = '#120d0a'; for (const [x, h] of [[5, 12], [19, 12], [33, 9]]) { c.beginPath(); c.moveTo(x, -8); c.lineTo(x, -8 - h); c.arc(x + 4, -8 - h, 4, Math.PI, 0); c.lineTo(x + 8, -8); c.fill(); } });
    o.wand('r', 4, 4, 60, 56, 0, () => { c.fillStyle = F.ziegelD; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -8); c.lineTo(9, -14); c.lineTo(15, -9); c.lineTo(24, -20); c.lineTo(34, -17); c.lineTo(42, -31); c.lineTo(52, -34); c.lineTo(52, 0); c.fill(); c.save(); c.clip(); o.muster(c, 52, 36, 'ziegel', 0.4); c.restore(); });
    linie(c, '#23211f', 3, ...P(10, 40, 40), ...P(52, 56, 16)); linie(c, '#7b5236', 1.6, ...P(10, 40, 40), ...P(52, 56, 16)); linie(c, '#7b5236', 1.8, ...P(30, 10, 34), ...P(34, 54, 28)); const q = P(48, 64, 9); c.save(); c.transform(1, 0.45, 0, 1, q[0], q[1]); c.strokeStyle = '#1d1512'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.stroke(); c.strokeStyle = '#8a5a35'; c.lineWidth = 2.4; c.stroke(); for (let i = 0; i < 3; i++) { c.rotate(1.05); linie(c, '#8a5a35', 1.4, -10, 0, 10, 0); } c.restore();
    for (let i = 0; i < 26; i++) { const p = P(zufall(i) * 62 + 2, 54 + zufall(i * 3) * 14, 0); c.fillStyle = ['#6b3626', '#8a4a34', '#4a4440'][i % 3]; c.fillRect(p[0], p[1] - 2, 4, 2.6); }
  },
  ruine2(k, c) { c.scale(1.9, 1.9); const o = new Kit(c, 0, 15); o.poly([o.P(0, 0, 0), o.P(66, 0, 0), o.P(66, 66, 0), o.P(0, 66, 0)], '#2b2520'); o.zyl(20, 20, 15, 0, 34, '#7b4a30', '#4a2a1b', { ringe: [4, 18, 31], deckel: '#17110d' }); o.zyl(48, 16, 9, 0, 22, '#5b5e62', '#34373b', { ringe: [4, 19], deckel: '#17110d' }); o.box(12, 40, 54, 60, 0, 18, F.ziegel, F.ziegelD, '#2a1c16', 'ziegel'); o.wand('l', 12, 40, 54, 60, 0, () => { c.fillStyle = '#120d0a'; c.fillRect(5, -11, 9, 11); c.fillRect(22, -13, 12, 8); }); o.rohr([o.P(20, 20, 30), o.P(36, 24, 38), o.P(48, 18, 24)], 3.4, '#7f4a2c'); o.schlot(50, 46, 16, 50, 3.4, 'eisen', 0); },
  kran(k, c, x) { c.scale(1.5, 1.5); const [px, py] = k.P(32, 32, 0), r = '#8a5434', d = '#1d1512'; k.box(20, 20, 44, 44, 0, 7, F.ziegel, F.ziegelD, F.stein, 'ziegel'); for (const s of [-6, 6]) { linie(c, d, 3.6, px + s, py - 6, px + s * 0.6, py - 74); linie(c, r, 2, px + s, py - 6, px + s * 0.6, py - 74); } for (let i = 0; i < 8; i++) linie(c, r, 1, px - 6 + i * 0.3, py - 6 - i * 8.5, px + 6 - i * 0.3, py - 14 - i * 8.5); const s = x % 2 ? -1 : 1; linie(c, d, 4, px - 18 * s, py - 66, px + 48 * s, py - 84); linie(c, r, 2.4, px - 18 * s, py - 66, px + 48 * s, py - 84); linie(c, r, 1, px - 18 * s, py - 66, px, py - 90, px + 48 * s, py - 84); c.fillStyle = '#4b4f55'; c.fillRect(px - 18 * s - 5, py - 68, 10, 10); linie(c, '#6b5f4c', 1, px + 44 * s, py - 83, px + 44 * s, py - 40); c.strokeStyle = r; c.lineWidth = 2; c.beginPath(); c.arc(px + 44 * s, py - 36, 4, -1.5, 2.6); c.stroke(); },
  wrack(k, c) { k = new Kit(c, 0, 20); const p = k.P(32, 32, 0); c.save(); c.translate(p[0], p[1] - 14); c.rotate(0.42); c.scale(1.35, 1.35); const g = c.createLinearGradient(0, -17, 0, 17); g.addColorStop(0, '#6b3a22'); g.addColorStop(0.3, '#b06a40'); g.addColorStop(1, '#3a2015'); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 17, 40, 8, -0.4, 0, 7); c.fill(); c.fillStyle = g; c.beginPath(); c.roundRect(-34, -17, 62, 34, 12); c.fill(); c.fillStyle = '#4a2a1b'; c.beginPath(); c.ellipse(28, 0, 7, 17, 0, 0, 7); c.fill(); c.fillStyle = '#120d0a'; c.beginPath(); c.ellipse(29, 1, 3.6, 8, 0, 0, 7); c.fill(); for (const x of [-22, -4, 14]) { linie(c, F.messingD, 2.6, x, -17, x, 17); c.fillStyle = F.messing; for (let y = -14; y < 16; y += 5) c.fillRect(x - 0.7, y, 1.5, 1.5); } c.fillStyle = '#15100c'; c.beginPath(); c.moveTo(-16, -8); c.lineTo(-7, -11); c.lineTo(-9, 0); c.lineTo(-17, 2); c.fill(); c.restore(); k.rohr([k.P(50, 50, 2), k.P(66, 40, 2), k.P(66, 40, 14)], 4, '#7f4a2c'); },
  rohre(k, c) { k = new Kit(c, 0, 20); for (let i = 0; i < 4; i++) k.rohr([k.P(4, 14 + i * 12, 4), k.P(58, 14 + i * 12, 4)], 8, i % 2 ? '#5c5f63' : '#8a4f2e'); for (let i = 0; i < 3; i++) k.rohr([k.P(6, 20 + i * 12, 11), k.P(60, 20 + i * 12, 11)], 8, i % 2 ? '#8a4f2e' : '#6a6d70'); for (let i = 0; i < 4; i++) { const p = k.P(58, 14 + i * 12, 4); c.fillStyle = '#120d0a'; c.beginPath(); c.arc(p[0], p[1], 2.6, 0, 7); c.fill(); } },
  wagen(k, c) { c.scale(1.25, 1.25); const o = new Kit(c, 0, 20); o.box(4, 14, 60, 40, 7, 26, '#6e3f27', '#4b2a1b', '#1c1511', 'blech'); for (const u of [14, 50]) { const p = o.P(u, 41, 6); c.save(); c.transform(1, 0.5, 0, 1, p[0], p[1]); zahnPfad(c, 7, 24); c.fillStyle = '#1d1512'; c.fill(); c.strokeStyle = '#8a5a35'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.stroke(); c.restore(); } }
};
const STR = new Map();
function strSprite(t, z, m) {
  const zb = z < 35 ? 0 : z < 70 ? 1 : 2, id = t + '|' + zb + '|' + m; let s = STR.get(id); if (s) return s;
  s = document.createElement('canvas'); s.width = 260; s.height = 132; const c = s.getContext('2d'); c.scale(2, 2); c.translate(65, 1); const w = t === 1 ? 0.24 : 0.31;
  const q = (x0, y0, x1, y1) => { [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach((p, i) => { const r = iso(...p); i ? c.lineTo(...r) : c.moveTo(...r); }); c.closePath(); };
  const form = e => { c.beginPath(); const u = 0.5 - w - e, v = 0.5 + w + e; q(u, u, v, v); if (m & 1) q(v - 0.01, u, 1, v); if (m & 2) q(0, u, u + 0.01, v); if (m & 4) q(u, v - 0.01, v, 1); if (m & 8) q(u, 0, v, u + 0.01); };
  if (t === 1) { c.fillStyle = '#4b3b28'; form(0.05); c.fill(); c.fillStyle = zb ? '#77603f' : '#5d4a33'; form(0); c.fill(); c.save(); form(0); c.clip(); for (let i = 0; i < 60; i++) { const [x, y] = iso(zufall(i + m), zufall(i * 3 + m)); c.fillStyle = i % 2 ? 'rgba(40,26,14,.4)' : 'rgba(170,140,95,.35)'; c.fillRect(x, y, 4, 1.4); } }
  else { c.fillStyle = F.messingD; form(0.045); c.fill(); c.fillStyle = '#2b2725'; form(0.02); c.fill(); c.save(); form(0); c.clip(); for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const u = (i + (j % 2) * 0.5) / 8.5, v = j / 8.5, r = zufall(i * 9 + j); c.beginPath(); q(u, v, u + 0.1, v + 0.1); c.fillStyle = `rgb(${92 + r * 26},${86 + r * 24},${80 + r * 22})`; c.fill(); } }
  for (let i = 0; i < (2 - zb) * 7; i++) { const [x, y] = iso(0.25 + zufall(i * 7 + 1) * 0.5, 0.25 + zufall(i * 11 + 2) * 0.5); c.fillStyle = 'rgba(18,11,6,.75)'; c.beginPath(); c.ellipse(x, y, 5 + zufall(i) * 5, 2.4 + zufall(i) * 2, 0, 0, 7); c.fill(); } c.restore(); STR.set(id, s); return s;
}

/* ---------- Figuren ---------- */
const MANTEL = { sammler: '#7d5a38', holz: '#5d6b3b', wasser: '#3f6478', koehler: '#3a3638', schmied: '#7c3d2b', mechaniker: '#a0762c', heizer: '#8a3524', tueftler: '#5b4470', baumeister: '#9a6b2f', instand: '#4a6a62' };
function figur(c, x, y, id, j, geht, t, d, last, blick) {
  const T = h => tint(h, d), frau = id % 2 === 1, s = geht ? Math.sin(t * 9 + id) : 0, m = T(MANTEL[j] || '#6b5a4a'); c.save(); c.translate(x, y - Math.abs(s) * 0.7); c.scale(blick * 1.15, 1.15);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(1, Math.abs(s) * 0.6, 4.5, 1.8, 0, 0, 7); c.fill(); linie(c, T('#241a14'), 1.6, -1, -5, -1 + s * 2, 0); linie(c, T('#241a14'), 1.6, 1, -5, 1 - s * 2, 0);
  c.fillStyle = m; c.beginPath(); if (frau) { c.moveTo(-2, -11); c.lineTo(2, -11); c.lineTo(3.8, -2.2); c.lineTo(-3.8, -2.2); } else { c.moveTo(-2.5, -11); c.lineTo(2.5, -11); c.lineTo(2.9, -4); c.lineTo(-2.9, -4); } c.fill();
  c.fillStyle = T(F.messing); c.fillRect(-2.6, -7.2, 5.2, 0.9); linie(c, m, 1.4, 1.6, -10, 3.4 + (last ? 1.5 : s), -6.6); c.fillStyle = T('#e0b48c'); c.beginPath(); c.arc(0.3, -13, 2.2, 0, 7); c.fill();
  c.fillStyle = T('#2a1d15'); if (frau) { c.beginPath(); c.arc(-0.2, -13.6, 2.5, Math.PI * 0.9, Math.PI * 1.95); c.fill(); c.fillStyle = m; c.fillRect(-3.2, -15.4, 6.4, 1); c.fillRect(-1.8, -17.2, 3.6, 2); } else { c.fillRect(-3, -15, 6, 1.1); c.fillRect(-1.9, -19, 3.8, 4.2); c.fillStyle = T(F.messing); c.fillRect(-1.9, -16, 3.8, 0.9); }
  c.fillStyle = T(F.messingH); c.fillRect(0.6, -13.6, 1.7, 1.1);
  if (last) { c.fillStyle = T(F.holzD); c.fillRect(4.5, -6.5, 9, 3.6); c.fillStyle = T({ holz: '#a57b48', schrott: '#8a6a4a', wasser: F.wasser, kohle: F.kohle, eisen: '#8d9298', zahnrad: F.messing, rohr: F.kupfer, koffer: '#7c2f2b' }[last] || F.holz); c.fillRect(5, -10, 8, 3.8); c.strokeStyle = T(F.messing); c.lineWidth = 1; c.beginPath(); c.arc(9, -2.2, 2.4, 0, 7); c.stroke(); linie(c, T(F.messing), 0.6, 9 + Math.cos(t * 5) * 2.4, -2.2 + Math.sin(t * 5) * 2.4, 9 - Math.cos(t * 5) * 2.4, -2.2 - Math.sin(t * 5) * 2.4); }
  if (d > 0.5) { linie(c, T(F.eisen), 0.7, -3, -8, -4.6, -8); c.fillStyle = '#ffdc8a'; c.fillRect(-5.6, -8, 2, 2.6); } c.restore(); if (d > 0.5) schein(c, x - 5 * blick, y - 7, 17, 0.4 * d);
}
/* Roboter: jede Verbesserung ist zu sehen */
function roboBild(c, x, y, t, d, geht, blick, last, r, haemmert) {
  const q = r.teile, T = h => tint(h, d), s = geht ? Math.sin(t * (4 + q.lauf * 0.7)) : 0, pz = q.panzer, K = 1.15 + pz * 0.03; c.save(); c.translate(x, y - Math.abs(s) * 1.4); c.scale(blick * K, K); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(1, 1, 10 + q.lauf * 0.5, 3.6, 0, 0, 7); c.fill();
  /* Laufwerk */
  for (const w of [-1, 1]) { const fx = w * 3.4 + s * w * 3; linie(c, T('#1b1512'), 4.6, w * 3.2, -10, fx, -1); linie(c, T(q.lauf > 2 ? F.messing : F.eisen), 2.8, w * 3.2, -10, fx, -1); c.fillStyle = T(F.eisenD); c.beginPath(); c.roundRect(fx - 3 - q.lauf * 0.2, -2.6, 6.4 + q.lauf * 0.4, 3, 1); c.fill(); if (q.lauf) { c.save(); c.translate((w * 3.2 + fx) / 2, -5.6); c.rotate(t * 2 * (geht ? w : 0)); zahnrad(c, 1.5 + q.lauf * 0.28, 7, F.messing, d); c.restore(); } if (q.lauf > 3) linie(c, T('#cfc6b3'), 1, w * 3.2 + 1.6, -10, fx + 1.6, -2.4); }
  /* Kessel auf dem Rücken mit Schornstein */
  const kh = 12 + q.kessel * 1.5, sh = 36 + q.kessel * 2.6; const kg = c.createLinearGradient(-13, 0, -4, 0); kg.addColorStop(0, T(F.kupferD)); kg.addColorStop(0.4, T('#d98a55')); kg.addColorStop(1, T(F.kupferD)); c.fillStyle = kg; c.beginPath(); c.roundRect(-12 - q.kessel * 0.3, -11 - kh, 7.5 + q.kessel * 0.3, kh, 3); c.fill(); c.strokeStyle = T('#2a150a'); c.lineWidth = 0.7; c.stroke(); for (let i = 0; i < 1 + q.kessel / 2; i++) linie(c, T(F.messing), 1, -12 - q.kessel * 0.3, -14 - i * 4.5, -4.6, -14 - i * 4.5);
  c.fillStyle = T('#1b1512'); c.fillRect(-10.6, -sh - 2, 4.4, sh - 20); c.fillStyle = T(F.eisen); c.fillRect(-10, -sh - 2, 3.2, sh - 20); c.fillStyle = T(F.messing); c.fillRect(-11, -sh - 3, 5.2, 1.8); if (q.kessel > 2) { c.fillStyle = T('#1b1512'); c.fillRect(-14.4, -sh + 7, 2.6, sh - 26); c.fillStyle = T(F.messing); c.fillRect(-14.8, -sh + 6, 3.4, 1.4); }
  /* Rumpf: rostig am Anfang, Messing mit Panzerung */
  const f = pz > 2 ? [F.messingD, F.messingH] : pz ? ['#7a4f22', '#c99a52'] : ['#5e3a24', '#9a6a45'], g = c.createLinearGradient(-8, 0, 8, 0); g.addColorStop(0, T(f[0])); g.addColorStop(0.4, T(f[1])); g.addColorStop(1, T(f[0])); c.fillStyle = g; c.beginPath(); c.roundRect(-7.5, -26, 15, 17, 4); c.fill(); c.strokeStyle = T('#2e1a0c'); c.lineWidth = 0.9; c.stroke();
  if (!pz) { c.fillStyle = 'rgba(60,25,10,.5)'; c.fillRect(-5, -24, 3, 4); c.fillRect(2.5, -13, 4, 2.4); } c.fillStyle = T(F.messingH); for (let i = 0; i < Math.min(4, pz + 1); i++) { c.fillRect(-6 + i * 3.6, -24.6, 1, 1); c.fillRect(-6 + i * 3.6, -11.6, 1, 1); }
  if (pz > 1) for (const w of [-1, 1]) { c.fillStyle = T('#2e1a0c'); c.beginPath(); c.ellipse(w * 7.4, -23.5, 4 + pz * 0.25, 3.4 + pz * 0.2, 0, 0, 7); c.fill(); c.fillStyle = T(pz > 3 ? F.messingH : F.messing); c.beginPath(); c.ellipse(w * 7.4, -24, 3.2 + pz * 0.25, 2.6 + pz * 0.2, 0, 0, 7); c.fill(); }
  c.fillStyle = '#2b1a10'; c.beginPath(); c.arc(1.2, -17, 4, 0, 7); c.fill(); c.fillStyle = r.an === false ? T('#3a2418') : F.glut; c.beginPath(); c.arc(1.2, -16.6, 2.8 + Math.sin(t * 11) * 0.3, 0, 7); c.fill(); for (let i = -1; i < 2; i++) linie(c, '#2b1a10', 0.8, 1.2 + i * 2, -20.4, 1.2 + i * 2, -13);
  if (q.kessel) { c.strokeStyle = T('#2a150a'); c.lineWidth = 2.6; c.beginPath(); c.moveTo(-6, -22); c.quadraticCurveTo(-2, -29, 4, -26); c.stroke(); c.strokeStyle = T(F.kupfer); c.lineWidth = 1.5; c.stroke(); }
  /* Kopf */
  c.fillStyle = T(pz > 2 ? F.messing : F.kupfer); c.beginPath(); c.roundRect(-5, -35, 11, 8.6, 3); c.fill(); c.strokeStyle = T('#2e1a0c'); c.stroke(); c.fillStyle = r.an === false ? '#4a4038' : '#ffe9a8'; c.beginPath(); c.arc(1.4, -31, 1.7, 0, 7); c.arc(4.6, -31, 1.4, 0, 7); c.fill(); linie(c, T(F.eisenD), 1, -2, -28.6, 5, -28.6); if (roboSumme(r) >= 12) { c.fillStyle = T('#1d1a18'); c.fillRect(-6, -36.6, 13, 1.8); c.fillRect(-3.4, -43, 7.8, 7); c.fillStyle = T(F.messing); c.fillRect(-3.4, -38.4, 7.8, 1.4); }
  /* Greifarme */
  const a = 0.8 + q.arme * 0.16, hb = haemmert ? Math.sin(t * 8) * 6 : 0; for (const w of q.arme > 1 ? [4, 0] : [0]) { linie(c, T('#1b1512'), 3 * a + 1.2, 6, -22 + w, 11 + q.arme * 0.4, -17 + s + w - hb * 0.4, 14 + q.arme * 0.5, -13 + w - hb); linie(c, T(q.arme > 2 ? F.messing : F.eisen), 2.4 * a, 6, -22 + w, 11 + q.arme * 0.4, -17 + s + w - hb * 0.4, 14 + q.arme * 0.5, -13 + w - hb); } const gx = 14 + q.arme * 0.5, gy = -12 - hb; c.strokeStyle = T('#1b1512'); c.lineWidth = 3; for (const w of [-1, 1]) { c.beginPath(); c.arc(gx + 1, gy + 2, 3.4 * a, w < 0 ? 1.8 : -0.9, w < 0 ? 4.2 : 1.2); c.stroke(); } c.strokeStyle = T(F.messingH); c.lineWidth = 1.5; for (const w of [-1, 1]) { c.beginPath(); c.arc(gx + 1, gy + 2, 3.4 * a, w < 0 ? 1.8 : -0.9, w < 0 ? 4.2 : 1.2); c.stroke(); }
  if (last && !haemmert) { const n = 8 + q.arme * 1.4; c.fillStyle = T(last === 'holz' ? '#a57b48' : last === 'wasser' ? F.wasser : '#8a6a4a'); c.fillRect(gx - 3, gy - n + 6, n + 1, n); c.strokeStyle = T(F.messing); c.lineWidth = 1.1; c.strokeRect(gx - 3, gy - n + 6, n + 1, n); linie(c, T('#3b2413'), 0.7, gx - 3, gy - n + 6, gx - 2 + n, gy + 6); }
  c.restore(); if (r.an !== false) { rauch(c, x - 8.4 * blick * K, y - (sh + 4) * K, 0.6 + q.kessel * 0.08, 1.7 + q.kessel * 0.12, t * 1.4, d, 1); schein(c, x, y - 18, 22, 0.2 + d * 0.3, 1); }
}

/* ---------- Förderbänder auf Stützen ---------- */
const BANDZ = 17, bandArm = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function bandNachbarn(x, y) { return bandArm.map(([a, b]) => { if (S.band[k2(x + a, y + b)]) return 1; const g = gebBei(x + a, y + b); return g && (bandGeb(g) || (g.typ === 'stadtlager' && g.stufe > 0)) ? 1 : 0; }); }
function bandBild(c, x, y, t, d, an, z) {
  const T = h => tint(h, d), m = bandNachbarn(x, y), M = iso(x + 0.5, y + 0.5), H = p => [p[0], p[1] - BANDZ], E = bandArm.map(([a, b]) => iso(x + 0.5 + a * 0.52, y + 0.5 + b * 0.52)), arme = E.filter((_, i) => m[i]); if (!arme.length) arme.push(E[0], E[1]);
  for (const [a, b] of [[0.42, 0.42], [0.58, 0.58]]) { const p = iso(x + a, y + b); linie(c, T('#1b1512'), 3, p[0], p[1], p[0], p[1] - BANDZ); linie(c, T(F.eisen), 1.6, p[0], p[1], p[0], p[1] - BANDZ); c.fillStyle = T(F.messingD); c.fillRect(p[0] - 2.4, p[1] - 1.4, 4.8, 2); }
  c.lineCap = 'round'; for (const [b, f] of [[13, '#1b1512'], [11, F.messingD], [8.4, '#2b2521']]) for (const p of arme) linie(c, T(f), b, ...H(M), ...H(p)); c.lineCap = 'butt';
  if (z < 45) { c.fillStyle = 'rgba(130,60,25,.55)'; for (let i = 0; i < 3; i++) c.fillRect(M[0] - 8 + zufall(i + x) * 14, M[1] - BANDZ - 4 + zufall(i + y) * 7, 4, 2); }
  c.save(); c.setLineDash([2, 5]); c.lineDashOffset = an ? -t * 14 : 0; for (const p of arme) linie(c, T('#6b5d50'), 7.4, ...H(p), ...H(M)); c.restore();
  if ((x + y) % 2 === 0) { const p = iso(x + 0.62, y + 0.62); c.save(); c.translate(p[0], p[1] - BANDZ + 7); c.rotate(an ? t * 1.8 : 0.3); zahnrad(c, 5, 9, F.messing, d); c.restore(); } if (z < 15) { c.fillStyle = '#a63225'; c.beginPath(); c.arc(M[0], M[1] - BANDZ - 9, 6, 0, 7); c.fill(); c.strokeStyle = F.messingH; c.lineWidth = 1.2; c.stroke(); c.fillStyle = '#fff1d0'; c.font = 'bold 9px Georgia'; c.textAlign = 'center'; c.fillText('!', M[0], M[1] - BANDZ - 6); }
}
/* Waren je Bandfeld für dieses Bild */
function bandWaren(t) {
  const r = new Map(); if (!fo('band') || !S.bandAn) return r; const std = stunde(S.t);
  for (const [id, e] of bandNetz().geb) {
    const b = gebId(id); if (!b || e.netz.ganz === false || !S.leute.some(p => p.ort === id && !p.grund && /haupt|neben/.test(tun(p, std).art))) continue; const w = b.typ === 'werkstatt' ? b.teil || 'zahnrad' : BERUFE[GEB[b.typ].beruf].ware, rand_ = (g, f) => [g.x + 0.5 + (f[0] - g.x) * 0.5, g.y + 0.5 + (f[1] - g.y) * 0.5];
    const p = [rand_(b, e.p[0]), ...e.p.map(q => [q[0] + 0.5, q[1] + 0.5]), rand_(e.ziel, e.p[e.p.length - 1])], L = p.length - 1; for (let s = (t * 0.42 + id * 0.37) % 1.3; s < L; s += 1.3) { const i = Math.floor(s), f = s - i, q = [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f], k = k2(Math.floor(q[0]), Math.floor(q[1])); if (!r.has(k)) r.set(k, []); r.get(k).push([q, w]); }
  } return r;
}
const WARENFARBE = { holz: '#a57b48', schrott: '#8d9298', wasser: F.wasser, kohle: '#3a3742', eisen: '#c5ced5', zahnrad: F.messing, rohr: F.kupfer };
function wareBild(c, q, w, d) { const [x, y0] = iso(...q), y = y0 - BANDZ - 2, T = h => tint(h, d); if (w === 'zahnrad') { c.save(); c.translate(x, y - 3); zahnrad(c, 4.6, 8, F.messing, d); c.restore(); return; } c.fillStyle = T('#1b1512'); if (w === 'wasser') { c.beginPath(); c.roundRect(x - 4, y - 8, 8, 9, 2); c.fill(); c.fillStyle = T('#8a6238'); c.beginPath(); c.roundRect(x - 3.2, y - 7, 6.4, 7.4, 2); c.fill(); c.fillStyle = T(F.wasser); c.beginPath(); c.ellipse(x, y - 6.6, 2.8, 1.3, 0, 0, 7); c.fill(); return; } c.fillRect(x - 5, y - 6.6, 10, 7.4); c.fillStyle = T(WARENFARBE[w]); c.fillRect(x - 4.2, y - 5.8, 8.4, 5.8); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x - 4.2, y - 5.8, 8.4, 1.6); }

/* ---------- Bewegung der Bewohner im Bild ---------- */
function ziele(p, a) {
  const l = lagerHaus(), h = gebId(p.haus);
  if (a.art === 'schlaf' || (a.art !== 'frei' && !a.j)) return { wo: 'h' + h.id, z: [h], drin: 1 };
  if (a.art === 'frei') return { wo: 'frei' };
  const b = p.ort && gebId(p.ort);
  if (a.j === 'baumeister') { const s = S.geb.find(g => g.bau); return s ? { wo: 'b' + s.id, z: [s], davor: 1 } : { wo: 'frei' }; }
  if (a.j === 'instand') { const l5 = S.geb.filter(g => g.stufe > 0).sort((x, y) => x.z - y.z), s = l5[p.id % Math.min(6, l5.length)]; return { wo: 'i', z: [s], davor: 1 }; }
  if (b && bandLaeuft(b) === 1) return { wo: 'b' + b.id, z: [b] };
  if (b) return { wo: 'a' + b.id, z: [b, l], last: BERUFE[a.j].ware || (a.j === 'mechaniker' ? b.teil || 'zahnrad' : 0) };
  if (BERUFE[a.j].wild) return { wo: 'w', z: ['wild', l], last: BERUFE[a.j].ware }; return { wo: 'frei' };
}
function randFeld() { const r = randStellen().l; if (r.length) { const q = wuerfel(r); return [q[1], q[2]]; } const [a, b] = rand(); for (let i = 0; i < 20; i++) { const r = a + Math.floor(Math.random() * (b - a + 1)), q = Math.random() < 0.5 ? [a, r] : [r, a]; if (!gebBei(...q)) return q; } return [a, a]; }
function laufe(f, dt, zx, zy) {
  if (!f.p) { const w = pfad(Math.floor(f.x), Math.floor(f.y), zx, zy).p; f.p = w.map(q => [q[0] + 0.5, q[1] + 0.5]); f.i = 1; if (f.p.length < 2) f.i = f.p.length; }
  let r = dt * f.v; while (r > 0 && f.i < f.p.length) { const [x, y] = f.p[f.i], dx = x - f.x, dy = y - f.y, l = Math.hypot(dx, dy), v = feldTempo(Math.floor(f.x), Math.floor(f.y)) * 2; if (dx - dy) f.b = dx - dy > 0 ? 1 : -1; if (l <= r * v) { f.x = x; f.y = y; f.i++; r -= l / v; } else { f.x += dx / l * r * v; f.y += dy / l * r * v; r = 0; } }
  if (f.i >= f.p.length) { f.p = null; return true; } return false;
}
function figurSchritt(p, dt, robo) {
  let f = B.fig.get(p.id); if (f && f.vor) { f.geht = 1; f.drin = 0; const [tx] = tor(); if (B.tor > 0.75 || f.x > tx + 1.9) f.x -= dt * 0.6; else f.geht = 0; if (f.x <= tx + 0.5) { f.x = tx + 0.5; f.vor = 0; } return f; } const h = robo ? lagerHaus() : gebId(p.haus);
  if (!f) { f = { x: h.x + 0.5, y: h.y + 0.5, b: 1, v: robo ? 0.45 : 0.62 + zufall(p.id) * 0.2, st: 0, wart: Math.random() * 2, wo: '', drin: 1, off: (zufall(p.id * 3) - 0.5) * 0.22 }; B.fig.set(p.id, f); }
  if (robo) f.v = 0.45 + p.teile.lauf * 0.07; const a = robo ? null : tun(p, stunde(S.t)), z = robo ? p.aufg === 'rep' ? { wo: 'rep', z: S.geb.filter(g => g.stufe > 0 && !GEB[g.typ].sonder).sort((x, y) => x.z - y.z).slice(0, 4), davor: 1 } : { wo: 'r' + p.aufg, z: [roboOrt(p) || 'wild', lagerHaus()], last: p.aufg } : ziele(p, a);
  f.j = a && a.j; if (z.wo !== f.wo && !f.koffer) { f.wo = z.wo; f.p = null; f.st = 0; f.ziel = null; f.wart = 0; f.last = 0; }
  if (robo && p.an === false) { f.geht = 0; f.drin = 0; return f; }
  if (f.wart > 0) { f.wart -= dt; f.geht = 0; return f; }
  if (!f.ziel) {
    if (f.koffer) f.ziel = [h.x, h.y]; else if (!z.z) { const s = Object.keys(S.str); f.ziel = s.length ? wuerfel(s).split(',').map(Number) : [h.x, h.y]; }
    else { const q = z.z[f.st % z.z.length]; f.ziel = q === 'wild' ? randFeld() : [q.x, q.y]; }
  }
  f.geht = 1; const naheGeb = gebBei(Math.floor(f.x), Math.floor(f.y)); f.drin = !!naheGeb;
  if (laufe(f, dt, f.ziel[0], f.ziel[1])) {
    f.geht = 0; f.ziel = null; if (f.koffer) { f.koffer = 0; f.wart = 2; return f; } if (!z.z) { f.wart = 1 + Math.random() * 4; return f; }
    f.st++; const amLager = z.z.length > 1 && f.st % 2 === 0; f.last = z.z.length > 1 && !amLager ? z.last : 0; f.wart = z.z.length === 1 ? 20 : amLager ? 1.5 : 5 + Math.random() * 8;
    if (z.davor) { f.drin = 0; f.x += 0.42; f.y += 0.52; f.haemmert = 1; } else f.haemmert = 0; if (z.z[(f.st - 1) % z.z.length] === 'wild') f.drin = 0;
  } return f;
}

/* ---------- Ein Bild ---------- */
function dunkelheit(h) { const w = (a, b, x) => klemm((x - a) / (b - a), 0, 1); return h < 12 ? 1 - w(5.5, 8, h) : w(16.5, 20, h); }
function zeichne(dt) {
  const c = B.c, { x: cx, y: cy, z } = B.cam, t = B.t += dt, std = stunde(S.t), d = B.dunkel = B.testDunkel != null ? B.testDunkel : dunkelheit(std); if (!B.boden) bodenMalen();
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = d > 0.5 ? '#0c0d12' : '#1b1814'; c.fillRect(0, 0, B.cv.width, B.cv.height); const q = B.dpr * z; c.setTransform(q, 0, 0, q, B.dpr * (B.w / 2) - cx * q, B.dpr * (B.h / 2) - cy * q); c.imageSmoothingQuality = 'medium';
  c.drawImage(B.boden.cv, B.boden.x, B.boden.y); const [ra, rb] = rand();
  const sicht = (x, y, r) => { const X = (x - cx) * z, Y = (y - cy) * z; return Math.abs(X) < B.w / 2 + r * z && Math.abs(Y) < B.h / 2 + r * 1.6 * z; };
  for (const k in S.str) { const [x, y] = k.split(',').map(Number), [px, py] = iso(x, y); if (!sicht(px, py, 90)) continue; const v = (a, b) => S.str[k2(a, b)] || gebBei(a, b); let m = 0; if (v(x + 1, y) || (x === rb && y === 10)) m |= 1; if (v(x - 1, y)) m |= 2; if (v(x, y + 1)) m |= 4; if (v(x, y - 1)) m |= 8; c.drawImage(strSprite(S.str[k].t, S.str[k].z, m), px - 65, py - 1, 130, 66); }
  if (d > 0) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${255 - 155 * d},${255 - 152 * d},${255 - 112 * d})`; c.fillRect(0, 0, B.cv.width, B.cv.height); c.restore(); }
  /* Dampfleitungen entlang der Wege */
  const kh = S.geb.find(b => b.typ === 'kesselhaus' && b.stufe > 0); if (kh && fo('leitungen')) { const k = new Kit(c, d, 100); for (const b of S.geb) if (GEB[b.typ].dampf && b.stufe > 0) { const w = pfad(kh.x, kh.y, b.x, b.y).p, p = w.map(([x, y]) => { const [a, e] = iso(x + 0.14, y + 0.86); return [a, e - 7]; }); for (const s of p) linie(c, tint(F.eisenD, d), 2, s[0], s[1], s[0], s[1] + 7); k.rohr(p, 3.4); } }
  /* Baumodus: Raster */
  if (B.modus) { const m = B.modus; for (let y = ra; y <= rb; y++) for (let x = ra; x <= rb; x++) { const s = S.str[k2(x, y)], g = gebBei(x, y), ok = m.art === 'band' ? !g && !S.band[k2(x, y)] : m.art === 'bandweg' ? !!S.band[k2(x, y)] : m.art === 'weg' ? !!s : m.art === 'str' ? !g && (!s || (s.t < m.t) || s.z < 95) : !g && !s && !S.band[k2(x, y)]; const P = [iso(x + 0.04, y + 0.04), iso(x + 0.96, y + 0.04), iso(x + 0.96, y + 0.96), iso(x + 0.04, y + 0.96)]; c.beginPath(); P.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); if (ok) { c.fillStyle = /weg/.test(m.art) ? 'rgba(210,90,60,.28)' : 'rgba(228,178,84,.16)'; c.fill(); c.strokeStyle = 'rgba(243,208,131,.6)'; } else c.strokeStyle = 'rgba(160,70,50,.35)'; c.lineWidth = 1.2; c.stroke(); } }

  const l = []; for (const b of S.geb) l.push([b.x + b.y + 1, 0, b]);
  const fig = (p, r) => { const f = figurSchritt(p, dt, r); if (!f.drin) l.push([f.x + f.y + (f.haemmert && f.wart > 0 ? 0.3 : 0), r ? 2 : 1, f, p]); };
  for (const p of S.leute) if (gebId(p.haus)) fig(p, false); for (const r of S.roboter) fig(r, true);
  B.karren = B.karren.filter(k => { const w = laufe(k, dt, k.zx, k.zy); if (!gebBei(Math.floor(k.x), Math.floor(k.y))) l.push([k.x + k.y, 3, k]); return !w; });
  for (const [x, y, gx, gy] of B.duesen || []) if (gx < 0 || !(gebBei(gx, gy) || S.str[k2(gx, gy)])) l.push([x + y, 7, x, y]);
  const bw = bandWaren(t), bAn = S.bandAn && bandNetz().genutzt; for (const k in S.band) { const [x, y] = k.split(',').map(Number); l.push([x + y + 1.06, 9, x, y, S.band[k].z]); }
  for (const f of S.fund) l.push([f.x + f.y + 1, 8, f]);
  l.push([rb + 11.2, 4]); if (fo('laternen')) for (const k in S.str) { const [x, y] = k.split(',').map(Number); if ((x + y) % 3 === 0) l.push([x + y + 0.2, 5, x, y]); }
  if (B.geist && B.modus) l.push([B.geist[0] + B.geist[1] + 1, 6]);
  l.sort((a, b) => a[0] - b[0]);
  for (const e of l) {
    if (e[1] === 0) { const b = e[2], [px, py] = iso(b.x, b.y); if (sicht(px, py - 20, 130)) gebBild(c, b, px, py, t, d); }
    else if (e[1] === 1 || e[1] === 3) { const f = e[2], [px, py] = iso(f.x + (f.off || 0), f.y + (f.off || 0)); if (sicht(px, py, 30)) { figur(c, px, py, e[1] === 1 ? e[3].id : f.nr, f.j, f.geht !== 0, t, d, f.koffer ? 'koffer' : f.last, f.b); if (f.haemmert && f.wart > 0) { const w = Math.sin(t * 8 + px); linie(c, tint(F.holz, d), 1.2, px + 3 * f.b, py - 9, px + f.b * 8, py - 13 + w * 4); c.fillStyle = tint('#9a9ea3', d); c.fillRect(px + f.b * 8 - 2, py - 15 + w * 4, 4, 3); } } }
    else if (e[1] === 2) { const f = e[2], [px, py] = iso(f.x, f.y); roboBild(c, px, py, t, d, f.geht, f.b, f.last, e[3], f.haemmert && f.wart > 0); }
    else if (e[1] === 9) { bandBild(c, e[2], e[3], t, d, bAn, e[4]); for (const [q, w] of bw.get(k2(e[2], e[3])) || []) wareBild(c, q, w, d); }
    else if (e[1] === 7) { const p = (t / 11 + zufall(e[2] * 5 + e[3] * 3)) % 1; if (p < 0.3) { const [px, py] = iso(e[2], e[3]); if (sicht(px, py, 60)) for (let i = 0; i < 6; i++) { const q = (p / 0.3 * 2.2 + i / 6) % 1; c.globalAlpha = (1 - q) * 0.45 * Math.sin(p / 0.3 * Math.PI); c.fillStyle = tint('#e6e0d4', d * 0.6); c.beginPath(); c.arc(px + Math.sin(i * 2 + q * 5) * 3 + q * 7, py - q * 40, 2 + q * 8, 0, 7); c.fill(); } c.globalAlpha = 1; } }
    else if (e[1] === 8) fundBild(c, e[2], t, d);
    else if (e[1] === 4) torBild(c, rb, t, d);
    else if (e[1] === 5) { const [px, py] = iso(e[2] + 0.12, e[3] + 0.12); linie(c, tint('#1b1512', d), 2.4, px, py, px, py - 26); linie(c, tint(F.eisen, d), 1.2, px, py, px, py - 26); c.fillStyle = tint(F.messing, d); c.fillRect(px - 3, py - 33, 6, 1.4); c.fillRect(px - 2, py - 26, 4, 1.4); c.fillStyle = d > 0.3 ? '#ffe3a0' : tint('#c9b98f', d); c.fillRect(px - 2, py - 31.5, 4, 5.6); if (d > 0.3) { schein(c, px, py - 28, 34, 0.7 * d); schein(c, px, py, 44, 0.3 * d); } }
    else { const [gx, gy] = B.geist, [px, py] = iso(gx, gy), typ = B.modus.typ, b = B.modus.id && gebId(B.modus.id); c.globalAlpha = 0.72 + Math.sin(t * 4) * 0.12; const s = sprite(typ, B.modus.was || (b ? b.was || Math.max(1, b.stufe) : 1), 100, 0); c.drawImage(s.cv, px - SX, py - SY, SB, SH); c.globalAlpha = 1; }
  }
  if (d > 0.1 || true) { c.setTransform(1, 0, 0, 1, 0, 0); if (!B.vig || B.vig.w !== B.cv.width || B.vig.h !== B.cv.height) { const g = c.createRadialGradient(B.cv.width / 2, B.cv.height / 2, Math.min(B.cv.width, B.cv.height) * 0.45, B.cv.width / 2, B.cv.height / 2, Math.hypot(B.cv.width, B.cv.height) * 0.6); g.addColorStop(0, 'rgba(20,10,0,0)'); g.addColorStop(1, 'rgba(15,8,2,.6)'); B.vig = { g, w: B.cv.width, h: B.cv.height }; } c.fillStyle = B.vig.g; c.fillRect(0, 0, B.cv.width, B.cv.height); }
}
function gebBild(c, b, px, py, t, d) {
  c.save(); c.translate(px, py);
  if (B.wahl === b.id || (B.modus && B.modus.id === b.id)) { c.strokeStyle = '#ffd98a'; c.lineWidth = 2.2; c.setLineDash([7, 4]); c.lineDashOffset = -t * 12; c.beginPath(); c.moveTo(0, -2); c.lineTo(66, 32); c.lineTo(0, 66); c.lineTo(-66, 32); c.closePath(); c.stroke(); c.setLineDash([]); }
  if (b.stufe < 1) { geruest(c, 1 - b.bau.rest / b.bau.ges, d, t); bauKran(c, t, d, 58); }
  else {
    const st = b.was || b.stufe, s = sprite(b.typ, st, b.z, 0); if (d < 1) c.drawImage(s.cv, -SX, -SY, SB, SH); if (d > 0) { c.globalAlpha = d; c.drawImage(sprite(b.typ, st, b.z, 1).cv, -SX, -SY, SB, SH); c.globalAlpha = 1; }
    const arbeitet = GEB[b.typ].masch ? !!(b.lauf && !b.mp) : GEB[b.typ].sonder || b.typ === 'wohnhaus' || b.typ === 'stadtlager' || (b.typ === 'verwalterbuero' && verwalterAn()) || S.leute.some(p => p.ort === b.id && /haupt|neben/.test(tun(p, stunde(S.t)).art) && !p.grund) || (b.typ === 'kesselhaus' && fo('feuerung') && S.dampf > 1);
    for (const a of s.an) bewegt(c, a, t + b.id * 1.7, d, arbeitet); if (d > 0.25) for (const [x, y, r] of s.lampen) schein(c, x, y, r * 1.5, 0.75 * d);
    if (b.lauf && !b.bau) { const f = klemm(1 - b.lauf.rest / b.lauf.ges, 0, 1); c.fillStyle = '#1b120a'; c.beginPath(); c.roundRect(-31, 58, 62, 10, 5); c.fill(); c.strokeStyle = b.mp ? '#d2553a' : F.messing; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#7fae6b'; c.beginPath(); c.roundRect(-28.5, 60.5, 57 * Math.max(0.05, f), 5, 2.5); c.fill(); }
    if (b.bau) { geruestStangen(c, 62, d); bauKran(c, t, d, 74); }
    if (b.z < 50) { c.fillStyle = '#a63225'; c.strokeStyle = F.messingH; c.lineWidth = 1.4; c.beginPath(); c.arc(-26, 0, 7, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff1d0'; c.font = 'bold 11px Georgia'; c.textAlign = 'center'; c.fillText('!', -26, 4); }
  }
  if (b.bau) { const f = klemm(1 - b.bau.rest / b.bau.ges, 0, 1); c.fillStyle = '#1b120a'; c.beginPath(); c.roundRect(-31, 58, 62, 10, 5); c.fill(); c.strokeStyle = F.messing; c.lineWidth = 1.6; c.stroke(); c.fillStyle = F.kupfer; c.beginPath(); c.roundRect(-28.5, 60.5, 57 * Math.max(0.05, f), 5, 2.5); c.fill(); }
  c.restore();
}
function fundBild(c, f, t, d) {
  const [x, y] = iso(f.x + 0.5, f.y + 0.5), T = h => tint(h, d * 0.6); schein(c, x, y - 6, 48 + Math.sin(t * 2.4) * 6, 0.35 + d * 0.25); c.fillStyle = T('#33271e'); c.beginPath(); c.moveTo(x - 27, y + 3); c.quadraticCurveTo(x - 10, y - 26, x + 2, y - 24); c.quadraticCurveTo(x + 16, y - 20, x + 27, y + 4); c.quadraticCurveTo(x, y + 15, x - 27, y + 3); c.fill();
  const fs = ['#b87a45', '#969ca2', F.kupfer, F.messing, '#7b8086']; for (let i = 0; i < 24; i++) { const a = zufall(i + f.id), b = zufall(i * 2.7 + f.id), px = x + (a - 0.5) * 42 * (1 - b * 0.6), py = y - b * 20 + 5; c.save(); c.translate(px, py); c.rotate(a * 6); c.fillStyle = T(fs[i % 5]); if (i % 6 === 2) { c.strokeStyle = T(F.messing); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 3.6, 0, 7); c.stroke(); } else c.fillRect(-4, -1.4, 8, 2.8); c.restore(); }
  for (let i = 0; i < 3; i++) { const p = (t * 0.6 + i / 3) % 1, r = Math.sin(p * Math.PI) * 6, px = x + (zufall(i * 9 + Math.floor(t * 0.6 + i / 3)) - 0.5) * 40, py = y - 4 - zufall(i * 4 + Math.floor(t * 0.6 + i / 3)) * 20; c.fillStyle = '#fff3c4'; c.beginPath(); c.moveTo(px, py - r); c.quadraticCurveTo(px, py, px + r, py); c.quadraticCurveTo(px, py, px, py + r); c.quadraticCurveTo(px, py, px - r, py); c.quadraticCurveTo(px, py, px, py - r); c.fill(); }
}
function torBild(c, rb, t, d) {
  const a = iso(rb + 1, 10), b = iso(rb + 1, 11), T = h => tint(h, d); for (const p of [a, b]) { c.fillStyle = T('#1f1610'); c.fillRect(p[0] - 6, p[1] - 44, 12, 46); c.fillStyle = T(F.ziegel); c.fillRect(p[0] - 5, p[1] - 43, 10, 44); c.fillStyle = T(F.messing); c.fillRect(p[0] - 7, p[1] - 47, 14, 4); c.fillRect(p[0] - 6, p[1] - 12, 12, 2.4); c.fillStyle = d > 0.3 ? '#ffe3a0' : T('#d8b05e'); c.beginPath(); c.arc(p[0], p[1] - 51, 4, 0, 7); c.fill(); if (d > 0.2) schein(c, p[0], p[1] - 51, 34, 0.8 * d); }
  /* Zahnradtor: zwei Hälften gleiten auseinander, wenn jemand kommt */
  const kommt = [...B.fig.values()].some(f => f.koffer || (!f.drin && Math.hypot(f.x - rb - 0.8, f.y - 10.5) < 1.3)); B.tor = klemm((B.tor || 0) + (kommt ? 0.035 : -0.02), 0, 1); const of = B.tor * B.tor * (3 - 2 * B.tor), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  c.save(); c.transform(1, -0.5, 0, 1, mx, my); c.beginPath(); c.rect(-27, -46, 54, 46); c.clip(); for (const s of [-1, 1]) { c.save(); c.translate(s * of * 25, 0); c.beginPath(); c.rect(s < 0 ? -40 : 0, -50, 40, 60); c.clip(); c.fillStyle = T('#3a3330'); c.fillRect(s < 0 ? -30 : 0, -44, 30, 44); c.fillStyle = T(F.eisen); for (let i = 0; i < 4; i++) c.fillRect(s < 0 ? -28 : 2, -41 + i * 11, 26, 8); c.fillStyle = T(F.messing); for (let i = 0; i < 4; i++) for (const q of [4, 24]) c.fillRect(s * q - 1, -38 + i * 11, 2, 2); c.translate(0, -22); c.rotate(of * 2.4 * s); zahnrad(c, 19, 14, F.messing, d); c.restore(); } c.restore();
  if (of > 0.02 && of < 0.98) for (const p of [a, b]) rauch(c, p[0], p[1] - 8, 0.8, 3, t * 3, d, 1);
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 62]; c.lineWidth = 5; c.strokeStyle = T('#1f1610'); const bo = () => { c.beginPath(); c.moveTo(a[0], a[1] - 44); c.quadraticCurveTo(m[0], m[1] - 14, b[0], b[1] - 44); c.stroke(); }; bo(); c.lineWidth = 3; c.strokeStyle = T(F.messing); bo(); c.save(); c.transform(1, -0.5, 0, 1, m[0], m[1] + 6); c.rotate(t * 0.4); zahnrad(c, 9, 12, F.kupfer, d); c.restore();
}

/* ---------- Kamera und Finger ---------- */
function groesseNeu() { B.dpr = Math.min(2.5, window.devicePixelRatio || 1); B.w = innerWidth; B.h = innerHeight; B.cv.width = B.w * B.dpr; B.cv.height = B.h * B.dpr; B.vig = null; }
function kameraAuf(x, y, z) { const [a, b] = iso(x + 0.5, y + 0.5); B.cam.x = a; B.cam.y = b - 20; if (z) B.cam.z = z; }
function feldBei(sx, sy) { const X = (sx - B.w / 2) / B.cam.z + B.cam.x, Y = (sy - B.h / 2) / B.cam.z + B.cam.y; return [(X / 64 + Y / 32) / 2, (Y / 32 - X / 64) / 2, X, Y]; }
function trifft(sx, sy) {
  const [, , X, Y] = feldBei(sx, sy); for (const f of S.fund) { const [a, b] = iso(f.x + 0.5, f.y + 0.5); if (Math.abs(X - a) < 32 && Y > b - 32 && Y < b + 20) return ['fund', f.id]; } for (const [id, f] of B.fig) { if (f.drin) continue; const [a, b] = iso(f.x, f.y); if (Math.abs(X - a) < 11 && Y > b - 24 && Y < b + 6 && S.leute.some(p => p.id === id)) return ['mensch', id]; if (Math.abs(X - a) < 17 && Y > b - 48 && Y < b + 6 && S.roboter.some(p => p.id === id)) return ['robo', id]; }
  const l = S.geb.slice().sort((a, b) => b.x + b.y - a.x - a.y); for (const g of l) { const [a, b] = iso(g.x, g.y), h = g.stufe < 1 ? 45 : 30 + g.stufe * 12, dx = Math.abs(X - a); if (dx < 58 && Y < b + 64 - dx / 2 && Y > b - h + dx / 2.4) return ['geb', g.id]; }
  const [gx, gy] = feldBei(sx, sy).map(Math.floor); if (S.str[k2(gx, gy)] || S.band[k2(gx, gy)]) return ['str', gx, gy]; const [hx, hy] = feldBei(sx, sy + BANDZ * B.cam.z).map(Math.floor); if (S.band[k2(hx, hy)]) return ['str', hx, hy]; return null;
}
function fingerAn(tipp) {
  const p = new Map(); let weg = 0, ab = 0, start = 0; const cv = B.cv;
  const grenze = () => { B.cam.z = klemm(B.cam.z, 0.32, 3); B.cam.x = klemm(B.cam.x, -900, 900); B.cam.y = klemm(B.cam.y, 0, 1280); };
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} p.set(e.pointerId, [e.clientX, e.clientY]); if (p.size === 1) { weg = 0; start = Date.now(); } else weg = 99; ab = 0; });
  cv.addEventListener('pointermove', e => {
    const a = p.get(e.pointerId); if (!a) return; const n = [e.clientX, e.clientY];
    if (p.size === 1) { const dx = n[0] - a[0], dy = n[1] - a[1]; weg += Math.hypot(dx, dy); if (weg > 7) { B.cam.x -= dx / B.cam.z; B.cam.y -= dy / B.cam.z; } p.set(e.pointerId, n); }
    else if (p.size === 2) { const o = [...p].find(q => q[0] !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(n[0] - o[0], n[1] - o[1]), mx = (n[0] + o[0]) / 2, my = (n[1] + o[1]) / 2, v = feldBei((a[0] + o[0]) / 2, (a[1] + o[1]) / 2); B.cam.z = klemm(B.cam.z * d1 / (d0 || 1), 0.32, 3); const w = feldBei(mx, my); B.cam.x += v[2] - w[2]; B.cam.y += v[3] - w[3]; p.set(e.pointerId, n); }
    grenze();
  });
  const los = e => { const da = p.delete(e.pointerId); if (da && p.size === 0 && weg <= 7 && e.type === 'pointerup' && Date.now() - start < 600) tipp(e.clientX, e.clientY); };
  cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
  cv.addEventListener('wheel', e => { e.preventDefault(); const v = feldBei(e.clientX, e.clientY); B.cam.z *= Math.exp(-e.deltaY * 0.0015); grenze(); const w = feldBei(e.clientX, e.clientY); B.cam.x += v[2] - w[2]; B.cam.y += v[3] - w[3]; }, { passive: false });
}
ereignis = (art, a, b) => {
  if (art === 'boden') B.boden = null;
  if (art === 'karte') for (const f of B.fig.values()) { f.p = null; }
  if (B.still) return;
  if (art === 'ankunft') { const [x, y] = tor(); B.fig.set(a.id, { x: x + 4.5, y: y + 0.5, vor: 1, b: -1, v: 0.6, st: 0, wart: 0, wo: '', koffer: 1, off: 0 }); }
  if (art === 'handel' && a && b && a !== b) for (const [v, n] of [[a, b], [b, a]]) B.karren.push({ x: v.x + 0.5, y: v.y + 0.5, zx: n.x, zy: n.y, b: 1, v: 0.6, nr: v.id, last: wuerfel(WL), off: v === a ? 0.1 : -0.1 });
};
