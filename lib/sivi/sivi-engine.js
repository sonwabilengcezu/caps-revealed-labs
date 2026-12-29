/* Launchpad with Sivi: lab-page engine (SVD STEM Institute, CAPS Revealed).
   Sivi is inspired by Karel the Robot, created by Richard E. Pattis at Stanford University (book, 1981).
   Original code. Python runs in the browser with Pyodide; sivi.py records every action and this file animates it. */
(function () {
'use strict';
const PYV = '0.26.4';
const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/?]*(\?.*)?$/, '') : '../../lib/sivi/';
const VER = ((document.currentScript && document.currentScript.src) || '').split('?')[1] || '';
const Q = VER ? '?' + VER : '';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage off: badges last for this visit */ } }
};
const mem = {};

/* ---------- Sivi, drawn (shared with the hero picture) ---------- */
const C = { svd: '#1a1aa3', svd2: '#2f37c9', gold: '#f2b632', navy: '#13203a', red: '#c0392b', blue: '#1f6fb2', green: '#1d8a4e' };
function drawSivi(g, cx, cy, s, ang, bump) {
  // top view: s = cell size. Facing +x when ang = 0 (canvas radians).
  g.save(); g.translate(cx, cy); g.rotate(ang);
  const w = s * 0.62, h = s * 0.56, r = s * 0.12;
  if (bump) g.translate(Math.sin(bump * 40) * s * 0.03, 0);
  // wheels
  g.fillStyle = '#1b1f2a';
  g.beginPath(); g.roundRect(-w * 0.32, -h / 2 - s * 0.09, w * 0.64, s * 0.11, s * 0.04); g.fill();
  g.beginPath(); g.roundRect(-w * 0.32, h / 2 - s * 0.02, w * 0.64, s * 0.11, s * 0.04); g.fill();
  // body
  g.fillStyle = C.svd; g.strokeStyle = C.navy; g.lineWidth = Math.max(1, s * 0.025);
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.fill(); g.stroke();
  // visor (front = +x)
  g.fillStyle = C.gold;
  g.beginPath(); g.roundRect(w * 0.18, -h * 0.34, w * 0.24, h * 0.68, s * 0.05); g.fill();
  // eyes on the visor
  g.fillStyle = C.navy;
  g.beginPath(); g.arc(w * 0.30, -h * 0.17, s * 0.035, 0, 7); g.arc(w * 0.30, h * 0.17, s * 0.035, 0, 7); g.fill();
  // antenna light
  g.fillStyle = bump ? C.red : '#7cc4ff';
  g.beginPath(); g.arc(-w * 0.2, 0, s * 0.055, 0, 7); g.fill();
  g.restore();
}
window.siviDraw = drawSivi;


/* ---------- sound (Web Audio, made in code; no samples) ---------- */
let AC = null;
const sound = { on: store.get('sivi.sound', true) };
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function blip(type, f0, f1, dur, vol, when) {
  const a = ac(); if (!a) return; const t = a.currentTime + (when || 0);
  const o = a.createOscillator(), g = a.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function motor(dur) {
  const a = ac(); if (!a) return; const t = a.currentTime;
  const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
  o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 900;
  o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(115, t + dur * 0.3); o.frequency.linearRampToValueAtTime(60, t + dur);
  o2.frequency.setValueAtTime(140, t); o2.frequency.linearRampToValueAtTime(230, t + dur * 0.3); o2.frequency.linearRampToValueAtTime(120, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.04); g.gain.setValueAtTime(0.05, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); o2.connect(f); f.connect(g).connect(a.destination); o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}
function sfx(kind, dur) {
  if (!sound.on) return;
  if (kind === 'move') motor(Math.max(0.18, dur * 0.85));
  if (kind === 'brake') { motor(Math.max(0.2, dur * 0.6)); blip('sawtooth', 900, 300, Math.max(0.2, dur * 0.7), 0.03, 0.05); }
  if (kind === 'spray') { blip('sine', 900, 200, Math.max(0.3, dur * 0.9), 0.04); blip('triangle', 300, 120, 0.25, 0.03, 0.05); }
  if (kind === 'read') { blip('sine', 1200, 1500, 0.08, 0.05); blip('sine', 1500, 1500, 0.06, 0.04, 0.09); }
  if (kind === 'fly') { motor(Math.max(0.15, dur * 0.7)); }
  if (kind === 'hover') { sound.hc = (sound.hc || 0) + 1; if (sound.hc % 4 === 1) blip('sawtooth', 150, 160, 0.35, 0.012); }
  if (kind === 'drop') { blip('sine', 700, 180, Math.max(0.3, dur * 0.8), 0.05); }
  if (kind === 'mirror') { blip('square', 520, 780, 0.08, 0.03); blip('square', 780, 620, 0.08, 0.02, 0.09); }
  if (kind === 'laser') { blip('sawtooth', 1800, 1400, Math.max(0.2, dur * 0.6), 0.02); }
  if (kind === 'turn') { blip('square', 420, 640, 0.09, 0.025); blip('square', 640, 520, 0.09, 0.02, 0.1); }
  if (kind === 'pick') { blip('sine', 660, 660, 0.09, 0.08); blip('sine', 990, 990, 0.12, 0.08, 0.1); }
  if (kind === 'put') { blip('sine', 990, 990, 0.09, 0.08); blip('sine', 660, 660, 0.12, 0.08, 0.1); }
  if (kind === 'bump') { blip('sawtooth', 120, 60, 0.35, 0.09); blip('square', 220, 200, 0.25, 0.03, 0.05); }
  if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => blip('triangle', f, f, 0.28, 0.08, i * 0.11)); }
  if (kind === 'start') { blip('sine', 440, 880, 0.15, 0.05); }
  if (kind === 'whoosh') { blip('sine', 300, 1200, 0.22, 0.035); }
  if (kind === 'call') { blip('triangle', 520, 780, 0.1, 0.04); }
  if (kind === 'ret') { blip('triangle', 780, 520, 0.1, 0.04); }
}
function setSound(on) { sound.on = on; store.set('sivi.sound', on); document.querySelectorAll('[data-sound]').forEach(b => { b.innerHTML = on ? '🔊<span> Sound on</span>' : '🔇<span> Sound off</span>'; b.title = on ? 'Sound is on: tap to mute' : 'Sound is off: tap to turn on'; b.setAttribute('aria-pressed', on); }); }

/* ---------- Python ---------- */
let pyP = null;
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
async function getPy(note) {
  if (!pyP) pyP = (async () => {
    note('Loading Python (first run only, about 10 s)…');
    const bases = [`https://cdn.jsdelivr.net/pyodide/v${PYV}/full/`, `https://cdn.jsdelivr.net/npm/pyodide@${PYV}/`];
    let py = null, err;
    for (const b of bases) { try { if (!window.loadPyodide) await loadScript(b + 'pyodide.js'); py = await loadPyodide({ indexURL: b }); break; } catch (x) { err = x; } }
    if (!py) throw err || new Error('Python did not load');
    const src = await (await fetch(BASE + 'sivi.py' + Q)).text();
    py.FS.writeFile('/home/pyodide/sivi.py', src);
    py.runPython('import sys, json\nsys.path.insert(0, "/home/pyodide")\nimport sivi');
    return py;
  })().catch(e => { pyP = null; throw e; });
  return pyP;
}

/* ---------- editor ---------- */
const KW = /\b(def|for|in|range|while|if|elif|else|return|import|from|as|and|or|not|True|False|None|pass|break|continue|print)\b/g;
function hlLine(t) {
  let h = esc(t);
  const ci = t.indexOf('#');
  let code = h, com = '';
  if (ci >= 0 && !/(['"]).*#.*\1/.test(t)) { code = esc(t.slice(0, ci)); com = `<span class="cm">${esc(t.slice(ci))}</span>`; }
  code = code.replace(/(&quot;.*?&quot;|'.*?')/g, '<span class="st">$1</span>')
    .replace(/\b(\d+(\.\d+)?)\b/g, '<span class="nu">$1</span>')
    .replace(KW, '<span class="kw">$1</span>')
    .replace(/\b([a-z_][a-z0-9_]*)(?=\()/g, '<span class="fn">$1</span>');
  return code + com;
}
function paint(card) {
  const ta = card.ta, lines = ta.value.split('\n');
  card.pre.innerHTML = lines.map((l, i) => `<span class="ln${card.bp && card.bp.has(i + 1) ? ' bp' : ''}" data-n="${i + 1}">${hlLine(l) || ' '}</span>`).join('');
  card.pre.scrollTop = ta.scrollTop; card.pre.scrollLeft = ta.scrollLeft;
  const ed = ta.parentNode; ed.style.minHeight = (Math.max(9, lines.length + 1) * 22.4 + 26) + 'px';
}
function markLine(card, n, cls) {
  card.pre.querySelectorAll('.ln.cur,.ln.err').forEach(e => e.classList.remove('cur', 'err'));
  card.pre.querySelectorAll('.ln').forEach(e => e.classList.toggle('bp', card.bp.has(+e.dataset.n)));
  if (n) { const el = card.pre.querySelector(`.ln[data-n="${n}"]`); if (el) el.classList.add(cls || 'cur'); }
}

/* ---------- world view ---------- */
const ANG = { east: 0, north: -Math.PI / 2, west: Math.PI, south: Math.PI / 2 };
function geom(card, spec, focus) {
  const cv = card.cv, W = cv.clientWidth || 480, L = card.el.classList.contains('launch');
  const pad = 30, cols = spec.cols, rows = spec.rows, z = card.zv ? card.zv.z : 1;
  let s0, H, ph = 0;
  // worlds with a launcher or a drone get a true side-view panel above the board (its own scale, same in x and y)
  if (spec.hover || spec.nav) { H = L ? (cv.clientHeight || 360) : Math.round(Math.min(430, Math.max(280, W * 0.62))); const dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (!L) cv.style.height = H + 'px'; }
    return { W, H, dpr, hover: !!spec.hover, nav: !!spec.nav }; }
  const sm = sideMetres(spec);
  if (L) { H = cv.clientHeight || 360; if (sm) ph = Math.round(H * 0.46); s0 = Math.min((W - pad - 8) / cols, (H - ph - pad - 8) / rows); }
  else { s0 = Math.min((W - pad - 8) / cols, 64); if (sm) ph = Math.round(Math.min(Math.max(140, s0 * sm), 290)); H = rows * s0 + pad + 8 + ph; }
  const dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (!L) cv.style.height = H + 'px'; }
  const s = s0 * z;
  // world centre at zoom 1, then the pan offset (in screen pixels); "follow" keeps Sivi in the middle
  let ox = pad + (W - pad - 8 - cols * s) / 2, oy = ph + 8 + (H - ph - pad - 8 - rows * s) / 2;
  if (!L) oy = ph + 8 + (rows * s0 - rows * s) / 2;
  const zv = card.zv;
  if (zv && z > 1.001) {
    if (zv.follow && focus) { zv.px = (W / 2) - (ox + (focus[0] - 0.5) * s); zv.py = (H / 2) - (oy + (rows - focus[1] + 0.5) * s); }
    const mx = Math.max(0, (cols * s - W) / 2 + s), my = Math.max(0, (rows * s - H) / 2 + s);
    zv.px = Math.max(-mx, Math.min(mx, zv.px)); zv.py = Math.max(-my, Math.min(my, zv.py));
    ox += zv.px; oy += zv.py;
  } else if (zv) { zv.px = 0; zv.py = 0; }
  return { s, ox, oy, cols, rows, dpr, W, H, ph, sm, X: x => ox + (x - 0.5) * s, Y: y => oy + (rows - y + 0.5) * s };
}
function wallsOf(spec) { return (spec.walls || []).map(w => w.slice()); }
function draw(card, fi, t, bump) {
  const spec = card.spec;
  const fr = card.frames || [initFrame(spec)];
  const cur = fr[Math.min(fi, fr.length - 1)], prev = fr[Math.max(0, Math.min(fi, fr.length - 1) - 1)];
  let px = cur.x, py = cur.y, pa = ANG[cur.d];
  if (t < 1 && prev && cur !== prev) {
    if (cur.a === 'move') { px = prev.x + (cur.x - prev.x) * t; py = prev.y + (cur.y - prev.y) * t; }
    // braking: the speed falls steadily to zero, so the distance covered goes as 1 − (1 − t)²
    if (cur.a === 'brake') { const e = 1 - (1 - t) * (1 - t); px = prev.x + (cur.x - prev.x) * e; py = prev.y + (cur.y - prev.y) * e; }
    if (cur.a === 'turn') { const a0 = ANG[prev.d]; let da = ANG[cur.d] - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; pa = a0 + da * t; px = prev.x; py = prev.y; }
  }
  card._fi = fi;
  const G = geom(card, spec, [px, py]), g = card.cv.getContext('2d');
  if (card.view3d && card.w3) { card.w3.set({ fr, i1: Math.min(fi, fr.length - 1), cur, prev, t, px, py, pa, bump }); return; }
  const dark = matchMedia('(prefers-color-scheme: dark)').matches && document.documentElement.dataset.theme !== 'light' || document.documentElement.dataset.theme === 'dark';
  g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  g.clearRect(0, 0, G.W, G.H);
  if (G.hover) { drawHover(card, g, G, fr, Math.min(fi, fr.length - 1), cur, prev, t, dark); return; }
  if (G.nav) { drawNav(card, g, G, fr, Math.min(fi, fr.length - 1), cur, prev, t, dark); return; }
  const ink = dark ? '#c9d2e3' : '#13203a', faint = dark ? '#2b3650' : '#d9dde6';
  // floors: carpet cells drawn as a woven rust-red mat (tiles are the plain board)
  for (const k in (spec.floors || {})) { if (spec.floors[k] !== 'carpet') continue; const [fx, fy] = k.split(',').map(Number), x0 = G.X(fx) - G.s / 2, y0 = G.Y(fy) - G.s / 2;
    g.fillStyle = dark ? '#5a2a22' : '#c97b63'; g.fillRect(x0 + 1, y0 + 1, G.s - 2, G.s - 2);
    g.strokeStyle = dark ? 'rgba(255,255,255,.07)' : 'rgba(80,30,20,.18)'; g.lineWidth = 1; for (let u = 4; u < G.s; u += 6) { g.beginPath(); g.moveTo(x0 + u, y0 + 2); g.lineTo(x0 + u, y0 + G.s - 2); g.stroke(); } }
  // foundation pads (Sivi Playground, Arch Builder): a grey concrete slab with a darker rim
  for (const k in (spec.floors || {})) { if (spec.floors[k] !== 'pad') continue; const [fx, fy] = k.split(',').map(Number), x0 = G.X(fx) - G.s / 2, y0 = G.Y(fy) - G.s / 2, q = G.s * 0.08;
    g.fillStyle = dark ? '#4a505c' : '#c3c6cb'; g.fillRect(x0 + q, y0 + q, G.s - 2 * q, G.s - 2 * q);
    g.strokeStyle = dark ? '#7d8494' : '#8a8f97'; g.lineWidth = Math.max(1.5, G.s * 0.04); g.strokeRect(x0 + q, y0 + q, G.s - 2 * q, G.s - 2 * q); }
  // loading dock (Lesson 5): the last spec.dock metres before the east wall of row 1, hatched in gold
  if (spec.dock) { const x1 = G.X(spec.cols) + G.s / 2, w = spec.dock * G.s, y0 = G.Y(1) - G.s / 2; g.save(); g.fillStyle = 'rgba(242,182,50,.20)'; g.fillRect(x1 - w, y0, w, G.s);
    g.strokeStyle = 'rgba(242,182,50,.6)'; g.lineWidth = 2; g.beginPath(); g.rect(x1 - w, y0, w, G.s); g.clip(); for (let k = -G.s; k < w + G.s; k += G.s * 0.16) { g.moveTo(x1 - w + k, y0 + G.s); g.lineTo(x1 - w + k + G.s * 0.5, y0); } g.stroke(); g.restore();
    g.fillStyle = dark ? '#f2b632' : '#8a5a00'; g.font = `700 ${Math.round(G.s * 0.16)}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('DOCK', x1 - w / 2, y0 + G.s * 0.2); }
  // ramps (Lesson 4): shaded from the bottom to the top of the slope, chevrons pointing uphill, angle written on the cell
  for (const k in (spec.ramps || {})) { const [fx, fy] = k.split(',').map(Number), [ang, dir] = spec.ramps[k], cx = G.X(fx), cy = G.Y(fy), h = G.s / 2 - 1;
    const v = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] }[dir], gr = g.createLinearGradient(cx - v[0] * h, cy - v[1] * h, cx + v[0] * h, cy + v[1] * h);
    const steep = ang > 30; gr.addColorStop(0, dark ? '#2a3550' : '#e9e2cf'); gr.addColorStop(1, steep ? (dark ? '#7a2e2a' : '#e2a093') : (dark ? '#56607a' : '#b9ad93'));
    g.fillStyle = gr; g.fillRect(cx - h, cy - h, 2 * h, 2 * h);
    g.save(); g.translate(cx, cy); g.rotate(Math.atan2(v[1], v[0])); g.strokeStyle = dark ? 'rgba(255,255,255,.45)' : 'rgba(19,32,58,.45)'; g.lineWidth = Math.max(1.5, G.s * 0.04);
    for (const o of [-0.22, 0.08]) { g.beginPath(); g.moveTo(o * G.s - G.s * 0.08, -G.s * 0.16); g.lineTo(o * G.s + G.s * 0.06, 0); g.lineTo(o * G.s - G.s * 0.08, G.s * 0.16); g.stroke(); } g.restore();
    g.fillStyle = dark ? '#fff' : '#13203a'; g.font = `700 ${Math.round(G.s * 0.22)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(`${ang}°`, cx, cy + h - G.s * 0.06); }
  // grid
  g.strokeStyle = faint; g.lineWidth = 1;
  for (let x = 0; x <= G.cols; x++) { g.beginPath(); g.moveTo(G.ox + x * G.s, G.oy); g.lineTo(G.ox + x * G.s, G.oy + G.rows * G.s); g.stroke(); }
  for (let y = 0; y <= G.rows; y++) { g.beginPath(); g.moveTo(G.ox, G.oy + y * G.s); g.lineTo(G.ox + G.cols * G.s, G.oy + y * G.s); g.stroke(); }
  // axis labels: x east, y north, 1 block = 1 m
  g.fillStyle = dark ? '#9aa6bb' : '#5b667a'; g.font = `${Math.max(10, Math.min(13, G.s * 0.26))}px Inter,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let x = 1; x <= G.cols; x++) g.fillText(x, G.X(x), G.oy + G.rows * G.s + 12);
  g.textAlign = 'right';
  for (let y = 1; y <= G.rows; y++) g.fillText(y, G.ox - 8, G.Y(y));
  // outer frame + walls
  g.strokeStyle = ink; g.lineWidth = Math.max(3, G.s * 0.08); g.lineCap = 'round';
  g.strokeRect(G.ox, G.oy, G.cols * G.s, G.rows * G.s);
  for (const [x, y, side] of wallsOf(spec)) {
    const cx = G.X(x), cy = G.Y(y), h = G.s / 2;
    g.beginPath();
    if (side === 'east') { g.moveTo(cx + h, cy - h); g.lineTo(cx + h, cy + h); }
    if (side === 'west') { g.moveTo(cx - h, cy - h); g.lineTo(cx - h, cy + h); }
    if (side === 'north') { g.moveTo(cx - h, cy - h); g.lineTo(cx + h, cy - h); }
    if (side === 'south') { g.moveTo(cx - h, cy + h); g.lineTo(cx + h, cy + h); }
    g.stroke();
  }
  drawGadgets(card, g, G, fr, Math.min(fi, fr.length - 1), cur, prev, t, dark);
  // goal hint (where the parcel must go)
  if (card.task.target) {
    const [tx, ty] = card.task.target; g.strokeStyle = C.green; g.setLineDash([5, 4]); g.lineWidth = 2;
    g.strokeRect(G.X(tx) - G.s * 0.42, G.Y(ty) - G.s * 0.42, G.s * 0.84, G.s * 0.84); g.setLineDash([]);
  }
  // markers (parcels). A parcel on Sivi's square is drawn after Sivi, in the corner, so it is never hidden.
  const m = (t < 1 && prev) ? prev.m : cur.m;
  const sx = Math.round(px), sy = Math.round(py);
  const parcel = (cx, cy, b) => {
    g.fillStyle = C.gold; g.strokeStyle = '#a5760e'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(cx - b / 2, cy - b / 2, b, b, 3); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx - b / 2, cy); g.lineTo(cx + b / 2, cy); g.moveTo(cx, cy - b / 2); g.lineTo(cx, cy + b / 2); g.stroke();
  };
  const count = (cx, cy, n) => { if (n > 1) { g.fillStyle = C.navy; g.font = `700 ${Math.max(10, G.s * 0.22)}px Inter,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, cx, cy); } };
  const under = [];
  for (const k in m) {
    const [x, y] = k.split(',').map(Number), n = m[k], cx = G.X(x), cy = G.Y(y), b = G.s * 0.34;
    if (x === sx && y === sy) { under.push([x, y, n]); continue; }
    parcel(cx, cy, b); count(cx + b * 0.8, cy - b * 0.8, n);
  }
  card._under = under;
  // path trail
  const i1 = Math.min(fi, fr.length - 1);
  g.strokeStyle = 'rgba(31,111,178,.55)'; g.lineWidth = Math.max(2, G.s * 0.07); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(G.X(fr[0].x), G.Y(fr[0].y));
  for (let i = 1; i < i1; i++) g.lineTo(G.X(fr[i].x), G.Y(fr[i].y));
  g.lineTo(G.X(px), G.Y(py)); g.stroke();
  // displacement arrow
  if (card.showDisp && (px !== fr[0].x || py !== fr[0].y)) {
    const x0 = G.X(fr[0].x), y0 = G.Y(fr[0].y), x1 = G.X(px), y1 = G.Y(py), a = Math.atan2(y1 - y0, x1 - x0), L = G.s * 0.28;
    g.strokeStyle = C.red; g.fillStyle = C.red; g.lineWidth = Math.max(2.5, G.s * 0.06);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - Math.cos(a) * L * 0.6, y1 - Math.sin(a) * L * 0.6); g.stroke();
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - L * Math.cos(a - 0.4), y1 - L * Math.sin(a - 0.4)); g.lineTo(x1 - L * Math.cos(a + 0.4), y1 - L * Math.sin(a + 0.4)); g.closePath(); g.fill();
    const dx = px - fr[0].x, dy = py - fr[0].y, R = Math.hypot(dx, dy);
    g.font = `700 ${Math.max(12, G.s * 0.26)}px Inter,sans-serif`; g.textAlign = 'center';
    const lx = (x0 + x1) / 2 + Math.sin(a) * G.s * 0.32, ly = (y0 + y1) / 2 - Math.cos(a) * G.s * 0.32;
    g.fillStyle = dark ? '#121a29' : '#fbfaf5'; g.fillRect(lx - 48, ly - 11, 96, 22);
    g.fillStyle = C.red; g.fillText(`R = ${R.toFixed(2)} m`, lx, ly);
  }
  drawSivi(g, G.X(px), G.Y(py), G.s, pa, bump || 0);
  drawOver(card, g, G, fr, Math.min(fi, fr.length - 1), cur, t, dark, px, py);
  // parcels on Sivi's square: in the corner, on top
  const corner = (x, y) => [G.X(x) - G.s * 0.3, G.Y(y) + G.s * 0.3];
  for (let [x, y, n] of card._under) { if (t < 1 && cur.a === 'pick' && x === cur.x && y === cur.y) n -= 1; if (n < 1) continue; const [cx, cy] = corner(x, y), b = G.s * 0.24; parcel(cx, cy, b); count(cx + b * 0.9, cy - b * 0.9, n); }
  // pick / put: the parcel lifts into Sivi or drops out of Sivi
  if (t < 1 && (cur.a === 'pick' || cur.a === 'put')) {
    const [cx, cy] = corner(cur.x, cur.y), k = cur.a === 'pick' ? t : 1 - t, e = k * k * (3 - 2 * k);
    const x = cx + (G.X(cur.x) - cx) * e, y = cy + (G.Y(cur.y) - cy) * e - Math.sin(Math.PI * k) * G.s * 0.25;
    parcel(x, y, G.s * (0.24 - 0.1 * e));
    g.strokeStyle = 'rgba(242,182,50,' + (0.9 * (1 - Math.abs(2 * t - 1))) + ')'; g.lineWidth = Math.max(2, G.s * 0.05);
    g.beginPath(); g.arc(G.X(cur.x), G.Y(cur.y), G.s * (0.42 + 0.08 * t), 0, 7); g.stroke();
  }
  // bag badge: how many parcels Sivi carries
  const bag = (t < 1 && prev) ? prev.bag : cur.bag;
  if (bag !== null && bag !== undefined && bag > 0) {
    const bx = G.X(px) + G.s * 0.3, by = G.Y(py) - G.s * 0.3, r = Math.max(8, G.s * 0.13);
    g.fillStyle = C.gold; g.strokeStyle = C.navy; g.lineWidth = 1.5; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill(); g.stroke();
    g.fillStyle = C.navy; g.font = `800 ${r * 1.1}px Inter,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(bag, bx, by + 0.5);
  }
  if (G.ph) drawSide(card, g, G, fr, i1, cur, t, dark, px);
  // bump message
  if (cur.msg && i1 === fr.length - 1 && cur.a !== 'end' || (cur.a === 'end' && cur.msg && prev && prev.a === 'bump')) {
    g.fillStyle = 'rgba(192,57,43,.9)'; g.font = `600 13px Inter,sans-serif`; g.textAlign = 'left';
    const msg = (prev && prev.msg) || cur.msg; const tw = g.measureText(msg).width;
    const bx = Math.max(4, G.ox + 4), by = Math.max(4, G.oy + 4), bw = Math.min(tw + 16, G.W - bx - 4); g.fillRect(bx, by, bw, 24); g.fillStyle = '#fff'; g.fillText(msg, bx + 8, by + 12, bw - 16);
  }
}
function initFrame(spec) {
  const s = spec.sivi || [1, 1, 'east'];
  return { a: 'start', x: s[0], y: s[1], d: s[2], m: Object.assign({}, spec.markers || {}), out: 0 };
}





/* ---------- Lesson 7: field navigation, seen from above in metres ---------- */
function nvAt(card, i) { const fx = fxAt(card, i); if (fx && fx.nav) return fx.nav; const n = card.spec.nav; return [n.start[0], n.start[1], 0]; }
function nvPts(card) { const fr = card.frames; if (!fr) return []; if (card._nvFr === fr) return card._nvP; const P = [];
  for (let j = 0; j < fr.length; j++) { const f = fr[j]; if (f.fx && f.fx.nav && (f.a === 'drive' || f.a === 'bump')) P.push([j, f.fx.nav[0], f.fx.nav[1]]); } card._nvFr = fr; card._nvP = P; return P; }
function drawNav(card, g, G, fr, i, cur, prev, t, dark) {
  const n = card.spec.nav, Wm = n.size[0], Hm = n.size[1], pad = 34, s = Math.min((G.W - 2 * pad) / Wm, (G.H - 2 * pad - 10) / Hm), ox = (G.W - Wm * s) / 2, oy = (G.H - Hm * s) / 2 + 6;
  const X = x => ox + x * s, Y = y => oy + (Hm - y) * s, ink = dark ? '#c9d2e3' : '#13203a', sub = dark ? '#9aa6bb' : '#5b667a';
  g.fillStyle = dark ? '#1b2234' : '#eef3e6'; g.fillRect(X(0), Y(Hm), Wm * s, Hm * s);
  g.strokeStyle = dark ? 'rgba(255,255,255,.08)' : 'rgba(19,32,58,.10)'; g.lineWidth = 1;
  for (let x = 0; x <= Wm; x++) { g.beginPath(); g.moveTo(X(x), Y(0)); g.lineTo(X(x), Y(Hm)); g.stroke(); }
  for (let y = 0; y <= Hm; y++) { g.beginPath(); g.moveTo(X(0), Y(y)); g.lineTo(X(Wm), Y(y)); g.stroke(); }
  g.strokeStyle = dark ? '#3a4357' : '#5b6680'; g.lineWidth = 3; g.strokeRect(X(0), Y(Hm), Wm * s, Hm * s);
  g.fillStyle = sub; g.font = '11px Inter,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
  for (let x = 0; x <= Wm; x += 1) g.fillText(x, X(x), Y(0) + 4); g.textAlign = 'right'; g.textBaseline = 'middle'; for (let y = 0; y <= Hm; y += 1) g.fillText(y, X(0) - 5, Y(y));
  g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText('x (m) →', X(Wm), Y(0) + 28); g.textAlign = 'left'; g.fillText('↑ y (m)', X(0) - 26, Y(Hm) - 8);
  // goal
  const [gx, gy] = n.goal; g.fillStyle = 'rgba(29,138,78,.18)'; g.beginPath(); g.arc(X(gx), Y(gy), 0.15 * s + 6, 0, 7); g.fill(); g.strokeStyle = C.green; g.lineWidth = 3; g.stroke();
  g.strokeStyle = C.green; g.lineWidth = 3; g.beginPath(); g.moveTo(X(gx), Y(gy)); g.lineTo(X(gx), Y(gy) - 0.7 * s); g.stroke(); g.fillStyle = C.green; g.beginPath(); g.moveTo(X(gx), Y(gy) - 0.7 * s); g.lineTo(X(gx) + 0.4 * s, Y(gy) - 0.55 * s); g.lineTo(X(gx), Y(gy) - 0.4 * s); g.fill();
  // pillars: solid 0.5 m, dashed keep-out ring at 0.7 m (pillar + Sivi)
  for (const [px, py] of n.pillars || []) { g.fillStyle = dark ? '#8b96ad' : '#7b8499'; g.beginPath(); g.arc(X(px), Y(py), 0.5 * s, 0, 7); g.fill(); g.strokeStyle = dark ? '#c9d2e3' : '#3a4357'; g.lineWidth = 2; g.stroke();
    g.setLineDash([5, 5]); g.strokeStyle = 'rgba(192,57,43,.55)'; g.beginPath(); g.arc(X(px), Y(py), 0.7 * s, 0, 7); g.stroke(); g.setLineDash([]); }
  // path so far, then Sivi (top view) at its heading
  const P = nvPts(card); let nv = nvAt(card, i); if (t < 1 && i > 0 && cur.a === 'drive') { const p = nvAt(card, i - 1); nv = [p[0] + (nv[0] - p[0]) * t, p[1] + (nv[1] - p[1]) * t, nv[2]]; }
  g.strokeStyle = 'rgba(31,111,178,.85)'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X(n.start[0]), Y(n.start[1])); for (const [j, a, b] of P) { if (j >= i) break; g.lineTo(X(a), Y(b)); } g.lineTo(X(nv[0]), Y(nv[1])); g.stroke();
  const r = Math.max(9, 0.2 * s), an = -nv[2] * Math.PI / 180; g.save(); g.translate(X(nv[0]), Y(nv[1])); g.rotate(an);
  g.fillStyle = C.svd; g.strokeStyle = '#0a0f2a'; g.lineWidth = 2; g.beginPath(); g.roundRect(-r, -r * .85, r * 2, r * 1.7, r * .35); g.fill(); g.stroke();
  g.fillStyle = C.gold; g.fillRect(r * .35, -r * .6, r * .45, r * 1.2); g.fillStyle = '#151a26'; g.fillRect(-r * .7, -r * 1.05, r * 1.1, r * .3); g.fillRect(-r * .7, r * .75, r * 1.1, r * .3); g.restore();
  g.fillStyle = ink; g.font = '700 12px Inter,system-ui,sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
  g.fillText(`(${nv[0].toFixed(2)}, ${nv[1].toFixed(2)})  heading ${nv[2].toFixed(1)}°  ·  to goal ${Math.hypot(gx - nv[0], gy - nv[1]).toFixed(2)} m`, X(Wm), Y(Hm) - 8);
  const lastF = i === fr.length - 1 || (cur.a === 'end' && prev && prev.a === 'bump'); const msg = cur.a === 'bump' ? cur.msg : (lastF && prev && prev.a === 'bump' ? prev.msg : null);
  if (msg) { g.font = '600 13px Inter,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; const tw = g.measureText(msg).width; g.fillStyle = 'rgba(192,57,43,.92)'; g.fillRect(X(0) + 4, Y(Hm) + 4, Math.min(tw + 16, G.W - 16), 24); g.fillStyle = '#fff'; g.fillText(msg, X(0) + 12, Y(Hm) + 16, G.W - 32); }
}

/* ---------- Lesson 6: the hover drone, seen from the side, with its altitude–time graph ---------- */
const PLACE = { 'Earth': ['#bfe0f7', '#eaf5fc', '#7a8f5a'], 'the Moon': ['#0b0f1c', '#1c2233', '#8d8f96'], 'Mars': ['#e3a46b', '#f3d2a8', '#a4532e'] };
function hvPts(card) {
  const fr = card.frames; if (!fr) return [];
  if (card._hvFr === fr) return card._hvP;
  const P = []; for (let j = 0; j < fr.length; j++) { const f = fr[j]; if (f.fx && f.fx.hv && (f.a === 'hover' || f.a === 'bump')) P.push([j, f.fx.hv[0], f.fx.hv[1]]); }
  card._hvFr = fr; card._hvP = P; return P;
}
function hvAt(card, i) { const fx = fxAt(card, i); if (fx && fx.hv) return fx.hv; const h = card.spec.hover; return [0, h.alt0 || 0, 0, 0]; }
function arrowV(g, x, y0, y1, col, w) {
  if (Math.abs(y1 - y0) < 2) return; const d = Math.sign(y1 - y0), hd = Math.min(10, Math.abs(y1 - y0) * 0.5);
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1 - d * hd); g.stroke();
  g.beginPath(); g.moveTo(x, y1); g.lineTo(x - hd * 0.7, y1 - d * hd); g.lineTo(x + hd * 0.7, y1 - d * hd); g.closePath(); g.fill();
}
function hoverDrone(g, x, y, s, spin, T) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#5b6680'; g.fillRect(-s * 0.62, -s * 0.06, s * 1.24, s * 0.06);
  for (const k of [-1, 1]) { g.fillStyle = '#3a4357'; g.fillRect(k * s * 0.58 - s * 0.03, -s * 0.16, s * 0.06, s * 0.12);
    const w = T > 0 ? s * (0.22 + 0.06 * Math.sin(spin + k)) : s * 0.26; g.fillStyle = T > 0 ? 'rgba(124,196,255,.75)' : '#8b96ad'; g.beginPath(); g.ellipse(k * s * 0.58, -s * 0.17, w, s * 0.03, 0, 0, 7); g.fill(); }
  g.fillStyle = C.svd; g.strokeStyle = '#0a0f2a'; g.lineWidth = Math.max(1, s * 0.02); g.beginPath(); g.roundRect(-s * 0.3, -s * 0.06, s * 0.6, s * 0.3, s * 0.08); g.fill(); g.stroke();
  g.fillStyle = C.gold; g.beginPath(); g.roundRect(s * 0.12, s * 0.02, s * 0.12, s * 0.12, s * 0.03); g.fill();
  g.fillStyle = '#7cc4ff'; g.beginPath(); g.arc(-s * 0.1, s * 0.09, s * 0.05, 0, 7); g.fill();
  g.strokeStyle = '#8b96ad'; g.lineWidth = Math.max(1, s * 0.025); g.beginPath(); g.moveTo(-s * 0.18, s * 0.24); g.lineTo(-s * 0.26, s * 0.34); g.moveTo(s * 0.18, s * 0.24); g.lineTo(s * 0.26, s * 0.34); g.stroke();
  g.restore();
}
function drawHover(card, g, G, fr, i, cur, prev, t, dark) {
  const sp = card.spec.hover, place = sp.place || 'Earth', gg = +sp.g, m = card.spec.mass || 2.0, roof = sp.roof || 4.0;
  const W = G.W, H = G.H, narrow = W < 520, hallW = narrow ? Math.round(W * 0.42) : Math.round(Math.min(W * 0.4, 330));
  const ink = dark ? '#c9d2e3' : '#13203a', sub = dark ? '#9aa6bb' : '#5b667a', pal = PLACE[place] || PLACE.Earth;
  // altitude now: between the last state and this step's state while a step animates
  let hv = hvAt(card, i); if (t < 1 && i > 0 && cur.a === 'hover') { const p = hvAt(card, i - 1); hv = hv.map((v, k) => k === 3 ? v : p[k] + (v - p[k]) * t); }
  const [tt, hh, vv, TT] = hv;
  // ---- the hall ----
  const x0 = 8, y0 = 30, hw = hallW - 16, hb = H - 34, top = y0 + 8, Y = h => hb - (hb - top) * h / roof;
  const sky = g.createLinearGradient(0, y0, 0, hb); sky.addColorStop(0, pal[0]); sky.addColorStop(1, pal[1]); g.fillStyle = sky; g.fillRect(x0, y0, hw, hb - y0);
  if (place === 'the Moon') { g.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 18; k++) g.fillRect(x0 + (k * 53) % hw, y0 + (k * 37) % (hb - y0 - 30), 1.5, 1.5); }
  g.fillStyle = pal[2]; g.fillRect(x0, hb, hw, 10);
  g.fillStyle = dark ? '#3a4357' : '#5b6680'; g.fillRect(x0, Y(roof) - 6, hw, 6);
  g.font = '600 11px Inter,system-ui,sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = place === 'the Moon' ? '#d9dde6' : '#13203a';
  for (let h = 0; h <= roof + 1e-9; h += 0.5) { const y = Y(h); g.fillRect(x0 + hw - 8, y, 8, 1); if (Number.isInteger(h)) g.fillText(h + ' m', x0 + hw - 11, y); }
  g.textAlign = 'left'; g.fillText('roof', x0 + 6, Y(roof) + 10);
  // target band 2.00 ± 0.05 m
  const tgt = card.task.target_alt || 2.0; g.fillStyle = 'rgba(242,182,50,.28)'; g.fillRect(x0, Y(tgt + 0.05), hw, Y(tgt - 0.05) - Y(tgt + 0.05));
  g.strokeStyle = C.gold; g.setLineDash([6, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(x0, Y(tgt)); g.lineTo(x0 + hw - 40, Y(tgt)); g.stroke(); g.setLineDash([]);
  // the drone, its thrust (up) and its weight (down), drawn to one scale
  const cx = x0 + hw * 0.42, s = Math.min(hw * 0.34, 64), dy = Y(hh) - s * 0.34, spin = performance.now() / 40;
  hoverDrone(g, cx, dy, s, spin, TT);
  const nmax = Math.max(m * gg, 30), L = (hb - top) * 0.32 / nmax;
  arrowV(g, cx - s * 0.12, dy - s * 0.06, dy - s * 0.06 - TT * L, C.green, 3);
  arrowV(g, cx + s * 0.12, dy + s * 0.22, dy + s * 0.22 + m * gg * L, C.red, 3);
  g.font = '700 11px Inter,system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  const lab = (txt, x, y, col) => { const w = g.measureText(txt).width + 8; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x - 2, y - 8, w, 16); g.fillStyle = col; g.fillText(txt, x + 2, y); };
  lab(`thrust ${TT.toFixed(2)} N`, cx + s * 0.62, Math.max(top + 8, dy - s * 0.25), C.green);
  lab(`weight ${(m * gg).toFixed(2)} N`, cx + s * 0.62, Math.min(hb - 8, dy + s * 0.45), C.red);
  // place and g
  g.font = '700 13px Inter,system-ui,sans-serif'; g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(`${place[0].toUpperCase() + place.slice(1)} · g = ${gg.toFixed(2)} m/s²`, x0, 20);
  // ---- altitude–time graph ----
  const gx0 = hallW + 40, gx1 = W - 12, gy0 = y0 + 8, gy1 = hb, P = hvPts(card);
  const last = P.length ? P[P.length - 1][1] : 0, tmax = Math.max(15, Math.ceil(last / 5) * 5), GX = s2 => gx0 + (gx1 - gx0) * s2 / tmax, GY = h => gy1 - (gy1 - gy0) * h / roof;
  if (gx1 - gx0 > 80) {
    const hold = (card.task.goalCheck || {}).hover_hold;
    if (hold) { g.fillStyle = dark ? 'rgba(29,138,78,.18)' : 'rgba(29,138,78,.10)'; g.fillRect(GX(hold.t0), gy0, GX(hold.t1) - GX(hold.t0), gy1 - gy0); g.fillStyle = C.green; g.font = '600 10px Inter,sans-serif'; g.textAlign = 'center'; g.fillText(`hold ${hold.t0}–${hold.t1} s`, (GX(hold.t0) + GX(hold.t1)) / 2, gy0 + 10); }
    g.fillStyle = 'rgba(242,182,50,.28)'; g.fillRect(gx0, GY(tgt + 0.05), gx1 - gx0, GY(tgt - 0.05) - GY(tgt + 0.05));
    g.strokeStyle = C.gold; g.setLineDash([6, 4]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(gx0, GY(tgt)); g.lineTo(gx1, GY(tgt)); g.stroke(); g.setLineDash([]);
    for (const [tg] of (sp.gusts || [])) { g.strokeStyle = 'rgba(31,111,178,.7)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(GX(tg), gy0); g.lineTo(GX(tg), gy1); g.stroke(); g.setLineDash([]); g.fillStyle = C.blue; g.font = '600 10px Inter,sans-serif'; g.textAlign = 'center'; g.fillText('gust', GX(tg), gy1 - 6); }
    g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(gx0, gy0); g.lineTo(gx0, gy1); g.lineTo(gx1, gy1); g.stroke();
    g.fillStyle = sub; g.font = '11px Inter,system-ui,sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let h = 0; h <= roof; h++) g.fillText(h, gx0 - 6, GY(h));
    g.textAlign = 'center'; g.textBaseline = 'top'; for (let s2 = 0; s2 <= tmax; s2 += 5) g.fillText(s2, GX(s2), gy1 + 4);
    g.textBaseline = 'alphabetic'; g.fillText('time (s)', (gx0 + gx1) / 2, H - 3); g.save(); g.translate(gx0 - 26, (gy0 + gy1) / 2); g.rotate(-Math.PI / 2); g.fillText('altitude (m)', 0, 0); g.restore();
    const h0 = (card.spec.hover.alt0 || 0); g.strokeStyle = C.svd2; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(GX(0), GY(h0));
    for (const [j, a, b] of P) { if (j > i) break; g.lineTo(GX(a), GY(b)); }
    if (t < 1 && cur.a === 'hover') g.lineTo(GX(tt), GY(hh)); g.stroke();
    g.fillStyle = C.svd2; g.beginPath(); g.arc(GX(tt), GY(hh), 4, 0, 7); g.fill();
    g.fillStyle = ink; g.font = '700 12px Inter,system-ui,sans-serif'; g.textAlign = 'right'; g.fillText(`t = ${tt.toFixed(1)} s   h = ${hh.toFixed(2)} m   v = ${vv >= 0 ? '+' : ''}${vv.toFixed(2)} m/s`, gx1, 20);
  }
  // the crash or note message on the last frame
  const lastF = i === fr.length - 1 || (cur.a === 'end' && prev && prev.a === 'bump');
  const msg = cur.a === 'bump' ? cur.msg : (lastF && prev && prev.a === 'bump' ? prev.msg : null);
  if (msg) { g.font = '600 13px Inter,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; const tw = g.measureText(msg).width; g.fillStyle = 'rgba(192,57,43,.92)'; g.fillRect(x0 + 4, y0 + 4, Math.min(tw + 16, W - 16), 24); g.fillStyle = '#fff'; g.fillText(msg, x0 + 12, y0 + 16, W - 32); }
}

/* ---------- Sivi Playground gadgets: drawn from the frames (sivi.py writes the gadget state only when it changes) ---------- */
function sideMetres(spec) { return spec.fires ? 3.2 : spec.drone ? spec.drone.h + 1.2 : spec.signs ? 2.6 : 0; }
function fxSpec(spec) {
  const f = {};
  if (spec.masses) { f.pm = {}; for (const k in spec.masses) if (spec.masses[k].length) f.pm[k] = spec.masses[k][spec.masses[k].length - 1]; f.bagm = 0; }
  if (spec.fires) { f.fires = spec.fires.slice(); f.water = spec.water; }
  if (spec.drone) { f.drone = [spec.drone.x0 || 1, spec.drone.h, 0]; f.served = []; }
  if (spec.mirrors) f.mir = Object.assign({}, spec.mirrors);
  return f;
}
function fxAt(card, i) {
  const fr = card.frames; if (!fr) return fxSpec(card.spec);
  for (let j = Math.min(i, fr.length - 1); j >= 0; j--) if (fr[j].fx) return fr[j].fx;
  return fxSpec(card.spec);
}
// the beam stays on the board from the last fire_laser() until a mirror is turned
function beamAt(card, i) {
  const fr = card.frames; if (!fr) return null;
  for (let j = Math.min(i, fr.length - 1); j >= 0; j--) { if (fr[j].a === 'mirror') return null; if (fr[j].ev && fr[j].ev.laser) return fr[j].ev; }
  return null;
}
// Sivi seen from the SIDE (never the top view for a side view): (x, y) = where the wheels touch the ground; faces +x when dir = 1
function siviSide(g, x, y, s, dir = 1) {
  const r = s * 0.16, bw = s * 0.76, bh = s * 0.40, by = -r * 1.15;
  g.save(); g.translate(x, y); g.scale(dir, 1);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 2, bw * 0.55, s * 0.035, 0, 0, 7); g.fill();
  g.fillStyle = C.green; g.beginPath(); g.roundRect(-bw / 2 - s * 0.02, by - bh * 0.78, s * 0.13, bh * 0.5, s * 0.025); g.fill();
  g.strokeStyle = '#8b96ad'; g.lineWidth = Math.max(1.5, s * 0.022); g.lineCap = 'round'; g.beginPath(); g.moveTo(-bw * 0.05, by - bh); g.lineTo(-bw * 0.05, by - bh - s * 0.2); g.stroke();
  g.fillStyle = '#7cc4ff'; g.beginPath(); g.arc(-bw * 0.05, by - bh - s * 0.22, s * 0.045, 0, 7); g.fill();
  g.fillStyle = C.svd; g.strokeStyle = '#0a0f2a'; g.lineWidth = Math.max(1, s * 0.018); g.beginPath(); g.roundRect(-bw / 2, by - bh, bw, bh, s * 0.09); g.fill(); g.stroke();
  g.fillStyle = C.svd2; g.beginPath(); g.roundRect(-bw * 0.36, by - bh * 0.72, bw * 0.5, bh * 0.44, s * 0.05); g.fill();
  g.fillStyle = C.gold; g.beginPath(); g.roundRect(bw / 2 - s * 0.075, by - bh * 0.86, s * 0.11, bh * 0.56, s * 0.03); g.fill(); g.stroke();
  for (const wx of [-bw * 0.3, bw * 0.3]) { g.fillStyle = '#1b1f2a'; g.beginPath(); g.arc(wx, -r, r, 0, 7); g.fill(); g.fillStyle = '#5b6680'; g.beginPath(); g.arc(wx, -r, r * 0.45, 0, 7); g.fill(); }
  g.restore();
}
function flame(g, cx, cy, s, ph) {
  const w = s * 0.5, h = s * (0.62 + 0.06 * Math.sin(ph));
  g.save(); g.translate(cx, cy);
  for (const [k, col] of [[1, '#e2562b'], [0.66, '#f29a2e'], [0.36, '#ffd75a']]) {
    g.fillStyle = col; g.beginPath(); g.moveTo(-w / 2 * k, 0); g.quadraticCurveTo(-w / 2 * k, -h * k * 0.55, 0, -h * k); g.quadraticCurveTo(w / 2 * k, -h * k * 0.55, w / 2 * k, 0); g.closePath(); g.fill();
  }
  g.restore();
}
function drone2(g, x, y, s) {
  g.save(); g.translate(x, y); g.strokeStyle = '#13203a'; g.lineWidth = Math.max(1.5, s * 0.05);
  g.beginPath(); g.moveTo(-s * 0.3, -s * 0.3); g.lineTo(s * 0.3, s * 0.3); g.moveTo(s * 0.3, -s * 0.3); g.lineTo(-s * 0.3, s * 0.3); g.stroke();
  g.fillStyle = 'rgba(124,196,255,.55)'; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.arc(a * s * 0.3, b * s * 0.3, s * 0.16, 0, 7); g.fill(); }
  g.fillStyle = C.svd; g.beginPath(); g.roundRect(-s * 0.15, -s * 0.12, s * 0.3, s * 0.24, s * 0.05); g.fill(); g.restore();
}
function drawGadgets(card, g, G, fr, i, cur, prev, t, dark) {
  // while an event is still animating (water in the air, a box falling) the world is shown as it was before it
  const spec = card.spec, fx = (cur.ev && t < 1 && i > 0) ? fxAt(card, i - 1) : fxAt(card, i), now = performance.now() / 160;
  for (const k in (spec.signs || {})) { const [sx, sy] = k.split(',').map(Number), sz = G.s * 0.56; pixPic(g, G.X(sx) - sz / 2, G.Y(sy) - sz / 2, sz, spec.signs[k][1], false, dark); }
  // footbridge: planks over a river, with the load sign
  let first = null, last = null;
  for (const k in (spec.floors || {})) { if (spec.floors[k] !== 'bridge') continue; const [bx, by] = k.split(',').map(Number), x0 = G.X(bx) - G.s / 2, y0 = G.Y(by) - G.s / 2;
    if (!first || bx < first[0]) first = [bx, by]; if (!last || bx > last[0]) last = [bx, by];
    g.fillStyle = dark ? '#1d3f63' : '#8cc4ea'; g.fillRect(x0, y0, G.s, G.s);
    g.fillStyle = dark ? '#7a5a3a' : '#b88a55'; for (let u = 0; u < 5; u++) g.fillRect(x0 + G.s * (0.06 + u * 0.19), y0 + G.s * 0.12, G.s * 0.15, G.s * 0.76);
    g.strokeStyle = dark ? '#3d2a18' : '#6b4a2e'; g.lineWidth = Math.max(1.5, G.s * 0.04); g.beginPath(); g.moveTo(x0, y0 + G.s * 0.1); g.lineTo(x0 + G.s, y0 + G.s * 0.1); g.moveTo(x0, y0 + G.s * 0.9); g.lineTo(x0 + G.s, y0 + G.s * 0.9); g.stroke(); }
  if (first && spec.bridge_N) { const sx = (G.X(first[0]) + G.X(last[0])) / 2, sy = G.Y(first[1]) - G.s * 0.14; g.fillStyle = '#fff8e0'; g.strokeStyle = '#13203a'; g.lineWidth = 1.5; const w = G.s * 0.8, h = G.s * 0.28;
    g.beginPath(); g.roundRect(sx - w / 2, sy - h * 0.1, w, h, 4); g.fill(); g.stroke(); g.fillStyle = '#13203a'; g.font = `800 ${Math.max(9, h * 0.62)}px Inter,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`max ${spec.bridge_N} N`, sx, sy + h * 0.4); }
  // parcel masses: the label of the parcel on top of each single-parcel block
  if (fx.pm) { const m = (t < 1 && prev) ? prev.m : cur.m; g.font = `700 ${Math.max(9, G.s * 0.19)}px Inter,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = dark ? '#f2b632' : '#7a4f0a';
    for (const k in fx.pm) if ((m[k] || 0) === 1) { const [x, y] = k.split(',').map(Number); g.fillText(`${(+fx.pm[k]).toFixed(1)} kg`, G.X(x), G.Y(y) + G.s * 0.46); } }
  // veld fires: flames on burning blocks, ash where a fire was put out
  if (spec.fires) { const on = new Set(fx.fires || []);
    for (const k of spec.fires) { const [x, y] = k.split(',').map(Number);
      if (on.has(k)) flame(g, G.X(x), G.Y(y) + G.s * 0.3, G.s, now + x * 1.7);
      else { g.fillStyle = dark ? 'rgba(160,170,190,.35)' : 'rgba(90,90,90,.35)'; g.beginPath(); g.ellipse(G.X(x), G.Y(y) + G.s * 0.12, G.s * 0.3, G.s * 0.18, 0, 0, 7); g.fill(); } } }
  // clinic pads (Drone Drop): a circle with an H; green once a box has landed on it
  if (spec.pads) { const done = new Set((fx.served || []).map(String));
    for (const k of spec.pads) { const [x, y] = k.split(',').map(Number), ok = done.has(String(x));
      g.strokeStyle = ok ? C.green : (dark ? '#e8ecf4' : '#13203a'); g.lineWidth = Math.max(2, G.s * 0.05); g.fillStyle = ok ? 'rgba(29,138,78,.25)' : 'transparent';
      g.beginPath(); g.arc(G.X(x), G.Y(y), G.s * 0.36, 0, 7); g.fill(); g.stroke();
      g.fillStyle = g.strokeStyle; g.font = `800 ${G.s * 0.36}px Inter,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', G.X(x), G.Y(y) + 1); } }
  // mirrors, laser emitter and the receiver
  if (spec.mirrors) {
    const mir = fx.mir || {};
    for (const k in mir) { const [x, y] = k.split(',').map(Number), cx = G.X(x), cy = G.Y(y), h = G.s * 0.36; let ang = mir[k] === '/' ? -Math.PI / 4 : Math.PI / 4;
      if (cur.a === 'mirror' && t < 1 && cur.x === x && cur.y === y) ang = ang + (mir[k] === '/' ? Math.PI / 2 : -Math.PI / 2) * (1 - t);
      g.save(); g.translate(cx, cy); g.rotate(ang); g.fillStyle = dark ? '#2a3550' : '#e6ecf5'; g.fillRect(-h * 1.15, -G.s * 0.07, h * 2.3, G.s * 0.14); g.fillStyle = '#9fb3cf'; g.fillRect(-h * 1.15, -G.s * 0.035, h * 2.3, G.s * 0.07); g.restore(); }
    const [[lx, ly], ld] = [[spec.laser[0], spec.laser[1]], spec.laser[2]], v = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] }[ld];
    const ex = G.X(lx), ey = G.Y(ly); g.fillStyle = C.red; g.save(); g.translate(ex, ey); g.rotate(Math.atan2(v[1], v[0])); g.beginPath(); g.roundRect(-G.s * 0.05, -G.s * 0.15, G.s * 0.34, G.s * 0.3, 4); g.fill(); g.restore();
    const ev = beamAt(card, i), lit = ev && ev.lit; const [rx, ry] = spec.receiver;
    g.fillStyle = lit ? C.gold : (dark ? '#56607a' : '#b9ad93'); g.strokeStyle = C.navy; g.lineWidth = 2; g.beginPath(); g.arc(G.X(rx), G.Y(ry), G.s * 0.3, 0, 7); g.fill(); g.stroke();
    g.fillStyle = C.navy; g.beginPath(); g.arc(G.X(rx), G.Y(ry), G.s * 0.1, 0, 7); g.fill();
  }
  // where the buried sphere was: shown on the last step only
  if (spec.sphere && card.frames && i === fr.length - 1) { const [x, y] = spec.sphere; g.strokeStyle = C.red; g.setLineDash([4, 4]); g.lineWidth = 2; g.beginPath(); g.arc(G.X(x), G.Y(y), G.s * 0.4, 0, 7); g.stroke(); g.setLineDash([]);
    g.fillStyle = C.red; g.font = `700 ${Math.max(9, G.s * 0.17)}px Inter,sans-serif`; g.textAlign = 'center'; g.fillText('sphere', G.X(x), G.Y(y) - G.s * 0.44); }
}
function drawOver(card, g, G, fr, i, cur, t, dark, px, py) {
  const spec = card.spec, ev = cur.ev || {};
  // laser beam
  const b = spec.mirrors ? beamAt(card, i) : null;
  if (b) { const pts = b.laser, n = pts.length, k = cur.ev && cur.ev.laser && t < 1 ? Math.max(1, Math.floor(n * t)) : n;
    g.strokeStyle = 'rgba(230,40,40,.85)'; g.lineWidth = Math.max(2.5, G.s * 0.07); g.lineJoin = 'round'; g.beginPath(); g.moveTo(G.X(spec.laser[0]), G.Y(spec.laser[1]));
    for (let j = 1; j < Math.min(k + 1, n); j++) g.lineTo(G.X(pts[j][0]), G.Y(pts[j][1])); g.stroke(); }
  // field reading: a pulse ring and the value
  if (ev.read !== undefined) { const r = G.s * (0.3 + 0.5 * Math.min(1, t)); g.strokeStyle = `rgba(242,182,50,${0.9 * (1 - Math.min(1, t) * 0.6)})`; g.lineWidth = 3; g.beginPath(); g.arc(G.X(px), G.Y(py), r, 0, 7); g.stroke();
    g.fillStyle = dark ? '#f2b632' : '#7a4f0a'; g.font = `700 ${Math.max(10, G.s * 0.2)}px Inter,sans-serif`; g.textAlign = 'center'; g.fillText(`E = ${(+ev.read).toFixed(2)} N/C`, G.X(px), G.Y(py) - G.s * 0.52); }
  // water from the cannon, seen from above: along the line Sivi faces, landing R metres ahead
  if (ev.spray && t < 1) { const [A, R, tf] = ev.spray, v = { east: [1, 0], west: [-1, 0], north: [0, 1], south: [0, -1] }[cur.d], k = Math.min(1, t * 1.15);
    g.fillStyle = 'rgba(80,160,230,.9)'; for (let j = 0; j < 8; j++) { const q = Math.max(0, k - j * 0.04); if (q <= 0) continue; const d = R * q; g.beginPath(); g.arc(G.X(px + v[0] * d), G.Y(py + v[1] * d), G.s * 0.06, 0, 7); g.fill(); }
    if (k >= 1) { g.strokeStyle = 'rgba(80,160,230,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(G.X(px + v[0] * R), G.Y(py + v[1] * R), G.s * 0.25, 0, 7); g.stroke(); } }
  // drone and the falling box, seen from above
  if (spec.drone) { const fx = fxAt(card, i), p = i > 0 ? fxAt(card, i - 1) : fx; let dx = fx.drone[0];
    if (cur.a === 'fly' && t < 1) dx = p.drone[0] + (fx.drone[0] - p.drone[0]) * t;
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(G.X(dx), G.Y(1), G.s * 0.3, G.s * 0.12, 0, 0, 7); g.fill();
    drone2(g, G.X(dx), G.Y(1) - G.s * 0.15, G.s);
    if (ev.drop && t < 1) { const [xr, xl] = ev.drop, xb = xr + (xl - xr) * t; g.fillStyle = '#c8955a'; g.fillRect(G.X(xb) - G.s * 0.12, G.Y(1) - G.s * 0.12, G.s * 0.24, G.s * 0.24); } }
}
// true side view: x across, height up, the same scale both ways; ground at the bottom of the panel
function seeAt(card, i, k) { const fr = card.frames || []; for (let j = Math.min(i, fr.length - 1); j >= 0; j--) if (fr[j].ev && fr[j].ev[k]) return fr[j].ev[k]; return null; }
function pixPic(g, x0, y0, sz, vals, diverge, dark) {
  const n = 6, c = sz / n, mx = Math.max(1e-9, ...vals.map(Math.abs));
  g.fillStyle = dark ? '#0b1220' : '#ffffff'; g.fillRect(x0, y0, sz, sz);
  for (let k = 0; k < 36; k++) { const v = vals[k], r = Math.floor(k / n), q = k % n;
    if (diverge) { const a = Math.abs(v) / mx; if (a < 0.02) continue; g.fillStyle = v > 0 ? `rgba(47,125,225,${0.15 + 0.85 * a})` : `rgba(224,83,63,${0.15 + 0.85 * a})`; }
    else { if (!v) continue; g.fillStyle = dark ? '#e8edf6' : '#13203a'; }
    g.fillRect(x0 + q * c + 0.5, y0 + r * c + 0.5, c - 1, c - 1); }
  g.strokeStyle = dark ? '#3a4766' : '#9aa6bb'; g.lineWidth = 1; for (let u = 0; u <= n; u++) { g.beginPath(); g.moveTo(x0 + u * c, y0); g.lineTo(x0 + u * c, y0 + sz); g.stroke(); g.beginPath(); g.moveTo(x0, y0 + u * c); g.lineTo(x0 + sz, y0 + u * c); g.stroke(); }
}
function drawCam(card, g, G, i, dark) {
  const W = G.W, P = G.ph; g.fillStyle = dark ? '#0f1726' : '#eef5fc'; g.fillRect(0, 0, W, P + 2);
  const sz = Math.max(60, Math.min(P - 44, (W - 60) / 2 - 20)), cam = seeAt(card, i, 'cam'), shw = seeAt(card, i, 'show');
  const xs = [W / 2 - sz - 24, W / 2 + 24], ys = 26; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `700 ${Math.max(10, Math.min(13, sz * 0.11))}px Inter,sans-serif`; g.fillStyle = dark ? '#9aa6bb' : '#5b667a';
  g.fillText('📷 CAMERA', xs[0] + sz / 2, ys - 8); g.fillText('show()', xs[1] + sz / 2, ys - 8);
  if (cam) pixPic(g, xs[0], ys, sz, cam, false, dark); else { g.strokeStyle = dark ? '#3a4766' : '#9aa6bb'; g.setLineDash([4, 4]); g.strokeRect(xs[0], ys, sz, sz); g.setLineDash([]); g.fillText('no picture yet', xs[0] + sz / 2, ys + sz / 2); }
  if (shw) { pixPic(g, xs[1], ys, sz, shw, shw.some(v => v < 0) || shw.some(v => v !== 0 && v !== 1), dark); g.font = `600 ${Math.max(9, Math.min(11, sz * 0.09))}px Inter,sans-serif`; g.fillText('blue +   red −', xs[1] + sz / 2, ys + sz + 14); }
  else { g.strokeStyle = dark ? '#3a4766' : '#9aa6bb'; g.setLineDash([4, 4]); g.strokeRect(xs[1], ys, sz, sz); g.setLineDash([]); g.fillText('nothing shown yet', xs[1] + sz / 2, ys + sz / 2); }
}
function drawSide(card, g, G, fr, i, cur, t, dark, px) {
  if (card.spec.signs) { drawCam(card, g, G, i, dark); return; }
  const spec = card.spec, ev = cur.ev || {}, fx = (cur.ev && t < 1 && i > 0) ? fxAt(card, i - 1) : fxAt(card, i), M = G.sm, W = G.W;
  const ss = Math.min((W - 46) / spec.cols, (G.ph - 46) / M), x0 = 30 + (W - 38 - spec.cols * ss) / 2, gy = G.ph - 18;
  const X = x => x0 + (x - 0.5) * ss, Y = h => gy - h * ss;
  g.fillStyle = dark ? '#0f1726' : '#eef5fc'; g.fillRect(0, 0, W, G.ph + 2);
  if (!(ss > 4)) return;      // too small to draw (a very short canvas, e.g. a phone held upright)
  g.fillStyle = dark ? '#9aa6bb' : '#5b667a'; g.font = `600 12px Inter,sans-serif`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('Side view (true scale: 1 m across = 1 m up)', 8, 6);
  g.fillStyle = dark ? '#2d4a2a' : '#a9c98f'; g.fillRect(X(0.5), gy, spec.cols * ss, 6);
  g.strokeStyle = dark ? '#c9d2e3' : '#13203a'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0.5), gy); g.lineTo(X(spec.cols + 0.5), gy); g.stroke();
  g.fillStyle = dark ? '#9aa6bb' : '#5b667a'; g.textAlign = 'center'; g.textBaseline = 'top'; g.font = `11px Inter,sans-serif`;
  for (let x = 1; x <= spec.cols; x++) g.fillText(x, X(x), gy + 6);
  for (let hm = 1; hm < M; hm++) { g.strokeStyle = dark ? 'rgba(255,255,255,.07)' : 'rgba(19,32,58,.08)'; g.beginPath(); g.moveTo(X(0.5), Y(hm)); g.lineTo(X(spec.cols + 0.5), Y(hm)); g.stroke(); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(hm + ' m', X(0.5) - 3, Y(hm)); }
  if (spec.fires) {
    const on = new Set(fx.fires || []); for (const k of spec.fires) { const [x] = k.split(',').map(Number); if (on.has(k)) flame(g, X(x), gy, ss * 0.9, performance.now() / 160 + x); }
    const dir = cur.d === 'west' ? -1 : 1; siviSide(g, X(px), gy, ss * 0.9, dir);
    if (ev.spray) { const [A, R, tf, hit, v, h] = ev.spray, a = A * Math.PI / 180, tt = tf * Math.min(1, t < 1 ? t * 1.15 : 1);
      g.strokeStyle = 'rgba(60,140,220,.95)'; g.lineWidth = 2.5; g.beginPath();
      for (let q = 0; q <= 40; q++) { const tau = tt * q / 40, xx = px + dir * v * Math.cos(a) * tau, yy = h + v * Math.sin(a) * tau - 4.9 * tau * tau; q ? g.lineTo(X(xx), Y(yy)) : g.moveTo(X(xx), Y(yy)); } g.stroke();
      if (t >= 1 || t * 1.15 >= 1) { g.fillStyle = dark ? '#c9d2e3' : '#13203a'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.font = '700 12px Inter,sans-serif'; g.fillText(`${A.toFixed(1)}°, lands ${R.toFixed(2)} m ahead`, X(px + dir * R), Y(Math.max(0.35, 0))); } }
  }
  if (spec.drone) {
    const done = new Set((fx.served || []).map(Number));
    for (const k of spec.pads) { const x = +k.split(',')[0]; g.fillStyle = done.has(x) ? C.green : (dark ? '#e8ecf4' : '#13203a'); g.fillRect(X(x) - ss * 0.4, gy - 3, ss * 0.8, 4); g.font = '700 11px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText('H', X(x), gy - 4); }
    siviSide(g, X(1), gy, Math.min(ss * 0.9, 40));
    const p = i > 0 ? fxAt(card, i - 1) : fx; let dx = fx.drone[0]; if (cur.a === 'fly' && t < 1) dx = p.drone[0] + (fx.drone[0] - p.drone[0]) * t;
    const h = spec.drone.h; g.save(); g.translate(X(dx), Y(h)); g.fillStyle = C.svd; g.fillRect(-ss * 0.25, -ss * 0.08, ss * 0.5, ss * 0.16); g.fillStyle = 'rgba(124,196,255,.8)'; g.fillRect(-ss * 0.45, -ss * 0.16, ss * 0.3, ss * 0.04); g.fillRect(ss * 0.15, -ss * 0.16, ss * 0.3, ss * 0.04); g.restore();
    g.fillStyle = dark ? '#9aa6bb' : '#5b667a'; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.font = '11px Inter,sans-serif'; g.fillText(`${h} m`, X(dx) + ss * 0.5, Y(h));
    if (ev.drop) { const [xr, xl, tf, hh, u] = ev.drop, tt = tf * Math.min(1, t);
      g.strokeStyle = 'rgba(200,149,90,.9)'; g.setLineDash([4, 3]); g.lineWidth = 2; g.beginPath(); for (let q = 0; q <= 30; q++) { const tau = tt * q / 30; const xx = xr + u * tau, yy = hh - 4.9 * tau * tau; q ? g.lineTo(X(xx), Y(yy)) : g.moveTo(X(xx), Y(yy)); } g.stroke(); g.setLineDash([]);
      const xb = xr + u * tt, yb = hh - 4.9 * tt * tt; g.fillStyle = '#c8955a'; g.fillRect(X(xb) - ss * 0.15, Y(yb) - ss * 0.15, ss * 0.3, ss * 0.3); }
  }
}

/* ---------- smart editing: Python-style indent and outdent ---------- */
// insert text keeping the browser's own undo (Ctrl+Z) where it can
function edInsert(ta, txt, from, to) {
  if (from !== undefined) ta.setSelectionRange(from, to);
  ta.focus({ preventScroll: true });
  const ok = document.execCommand && (txt === '' ? (ta.selectionStart === ta.selectionEnd || document.execCommand('delete')) : document.execCommand('insertText', false, txt));
  if (!ok) ta.setRangeText(txt, ta.selectionStart, ta.selectionEnd, 'end');
}
function edLine(ta) { const v = ta.value, i = ta.selectionStart, ls = v.lastIndexOf('\n', i - 1) + 1; let le = v.indexOf('\n', i); if (le < 0) le = v.length; return { v, i, ls, le, prev: v.slice(ls, i), line: v.slice(ls, le) }; }
// Enter: keep the indent; one level more after a colon; one level less after return/break/continue/pass;
// Enter on an empty indented line steps out of the block (back one level)
function edEnter(ta) {
  const { i, prev, line } = edLine(ta), ind = (prev.match(/^ */) || [''])[0];
  if (ta.selectionStart === ta.selectionEnd && /^ +$/.test(line) && prev === line) { const n = prev.length % 4 || 4; edInsert(ta, '', i - n, i); return; }
  let k = ind.length; const tr = prev.trim();
  if (/:\s*(#.*)?$/.test(tr)) k += 4; else if (/^(return|break|continue|pass)\b/.test(tr)) k = Math.max(0, k - 4);
  edInsert(ta, '\n' + ' '.repeat(k));
}
// Backspace inside the indent removes a whole level (4 spaces)
function edBackspace(ta) {
  const { i, prev } = edLine(ta); if (ta.selectionStart !== ta.selectionEnd || !/^ +$/.test(prev)) return false;
  const n = prev.length % 4 || 4; edInsert(ta, '', i - n, i); return true;
}
// Shift+Tab (or ⇤) moves the line back one level; Tab with a selection indents every selected line
function edShift(ta, dir) {
  const v = ta.value, a = v.lastIndexOf('\n', ta.selectionStart - 1) + 1; let b = v.indexOf('\n', Math.max(ta.selectionStart, ta.selectionEnd - 1)); if (b < 0) b = v.length;
  const block = v.slice(a, b), out = block.split('\n').map(l => dir > 0 ? '    ' + l : l.replace(/^ {1,4}/, '')).join('\n');
  if (out === block) return; edInsert(ta, out, a, b); ta.setSelectionRange(a, a + out.length);
}
// typing the colon of else:/elif …:/except:/finally: lines it up under its if/try
function edAlignElse(ta) {
  const { v, ls, le, line } = edLine(ta), m = line.match(/^( +)(else|elif\b.*|except\b.*|finally)\s*:\s*$/); if (!m) return;
  const want = /^(else|elif)/.test(m[2]) ? /^\s*(if|elif)\b/ : /^\s*(try|except)\b/, cur = m[1].length;
  const lines = v.slice(0, ls).split('\n'); for (let j = lines.length - 1; j >= 0; j--) { const L = lines[j], ind = (L.match(/^ */) || [''])[0].length;
    if (!L.trim()) continue; if (ind < cur && want.test(L)) { const p = ta.selectionStart - (cur - ind); edInsert(ta, ' '.repeat(ind) + line.trim(), ls, le); ta.setSelectionRange(p, p); return; } if (ind < cur - 4) return; }
}
/* ---------- code words: what each part of a line means (plain English, first time it appears) ---------- */
// [key, label, test(line without strings and comments, full line), meaning]
const CW = [
  ['comment', '# …', (l, f) => /#/.test(f.replace(/(['"]).*?\1/g, '')), 'a <b>comment</b>: Python ignores everything after <code>#</code>. It is a note for people.'],
  ['import', 'import math', l => /^\s*import\s/.test(l), '<code>import math</code> loads Python\'s maths toolbox, so the program can use <code>math.sin</code>, <code>math.cos</code> and <code>math.radians</code>.'],
  ['def', 'def name():', l => /^\s*def\s/.test(l), '<b>defines</b> a new function (a new word). The indented lines under it are its body; they run only when the function is called.'],
  ['return', 'return', l => /\breturn\b/.test(l), '<b>return</b> ends the function and hands a value back to the line that called it.'],
  ['for', 'for … in …:', l => /^\s*for\s/.test(l), 'a <b>for loop</b>: repeat the indented lines once for each value; the loop variable takes the next value on every pass.'],
  ['range', 'range(n)', l => /\brange\(/.test(l), '<code>range(n)</code> gives the numbers 0, 1, … , n − 1: that is n numbers, so a loop over it runs n times. <code>range(a, b)</code> starts at a and stops before b.'],
  ['while', 'while …:', l => /^\s*while\s/.test(l), 'a <b>while loop</b>: check the condition; if it is True, run the indented lines and check again. It stops the first time the condition is False.'],
  ['if', 'if …:', l => /^\s*(if|elif)\s/.test(l), '<b>if</b>: run the indented lines only when the condition is True. <code>elif</code> tests another condition if the first was False.'],
  ['else', 'else:', l => /^\s*else\s*:/.test(l), '<b>else</b>: the lines to run when the <code>if</code> condition was False.'],
  ['colon', ': and indent', l => /:\s*$/.test(l), 'the <b>colon</b> opens a block. Every line indented 4 spaces under it belongs to the block; the first line back at the left ends it.'],
  ['break', 'break', l => /\bbreak\b/.test(l), '<b>break</b> leaves the loop at once; Python carries on after the loop.'],
  ['print', 'print()', l => /\bprint\(/.test(l), '<code>print()</code> shows text in the <b>OUTPUT</b> box. Items in the brackets, separated by commas, are printed in order with a space between them.'],
  ['fstr', "f'…{x}…'", (l, f) => /\bf['"]/.test(f), "an <b>f-string</b>: text in quotes with an <code>f</code> in front. Each <code>{name}</code> inside is replaced by that value."],
  ['fmt', '{x:.2f}', (l, f) => /\{[^}]*:\s*\.\d+f\}/.test(f), '<code>:.2f</code> inside the braces means: show the number with <b>2 decimal places</b>.'],
  ['str', "'text'", (l, f) => /(^|[^f\w])(['"])/.test(f), "text in quotes is a <b>string</b>: Python uses it exactly as written; it is not a command."],
  ['unpack', 'a, b = …', l => /^\s*\w+\s*,\s*\w+\s*=[^=]/.test(l), 'two names on the left: the function gives back two values; the first goes into the first name, the second into the second.'],
  ['pluseq', '+=', l => /\+=/.test(l), '<code>n += 1</code> means <code>n = n + 1</code>: add to what is already stored. A <b>counter</b>.'],
  ['assign', 'name = value', l => /^\s*\w+\s*=[^=]/.test(l), '<b>assignment</b>: work out the right-hand side, then store it under the name on the left (a <b>variable</b>).'],
  ['compare', '== != < >', l => /==|!=|<=|>=|[^<>=]<[^<=]|[^<>=-]>[^>=]/.test(l), '<b>comparison</b>: <code>==</code> equal, <code>!=</code> not equal, <code>&lt;</code> less than, <code>&gt;</code> greater than. The answer is True or False.'],
  ['bool', 'and / or / not', l => /\b(and|or|not)\b/.test(l), '<code>and</code>: both must be True; <code>or</code>: at least one; <code>not</code> flips True and False.'],
  ['truefalse', 'True / False', l => /\b(True|False)\b/.test(l), '<code>True</code> and <code>False</code> are the two answers a condition can have.'],
  ['arith', '* / ** + −', l => /[*\/]|\s[+-]\s/.test(l.replace(/\+=|-=/g, '')), 'arithmetic: <code>*</code> multiply, <code>/</code> divide, <code>**</code> power, <code>+</code> add, <code>-</code> subtract. Python follows the usual order of operations.'],
  ['max', 'max()', l => /\bmax\(/.test(l), '<code>max(a, b)</code> gives the bigger of its inputs; <code>min()</code> gives the smaller.'],
  ['min', 'min()', l => /\bmin\(/.test(l), '<code>min(a, b)</code> gives the smaller of its inputs.'],
  ['abs', 'abs()', l => /\babs\(/.test(l), '<code>abs(x)</code> gives the size of x without its sign.'],
  ['round', 'round()', l => /\bround\(/.test(l), '<code>round(x, 2)</code> rounds x to 2 decimal places.'],
  ['math', 'math.…', l => /\bmath\./.test(l), '<code>math</code> holds maths functions: <code>math.sqrt(x)</code> square root, <code>math.hypot(a, b)</code> = √(a² + b²).'],
  ['move', 'move()', l => /\bmove\(/.test(l), '<code>move()</code>: Sivi drives forward 1 block (1 m) in the direction it faces. The empty brackets mean: run it, no inputs needed.'],
  ['turn_left', 'turn_left()', l => /\bturn_left\(/.test(l), '<code>turn_left()</code>: Sivi turns a quarter turn anticlockwise on the spot.'],
  ['pick', 'pick_marker()', l => /\bpick_marker\(/.test(l), '<code>pick_marker()</code>: the gripper lifts the parcel on Sivi\'s block into its bag.'],
  ['put', 'put_marker()', l => /\bput_marker\(/.test(l), '<code>put_marker()</code>: the gripper puts one parcel from the bag down on Sivi\'s block.'],
  ['front', 'front_is_clear()', l => /\bfront_is_(clear|blocked)\(/.test(l), '<code>front_is_clear()</code>: the distance sensor answers <b>True</b> if there is no wall in front of Sivi (<code>front_is_blocked()</code> is the opposite).'],
  ['side', 'left/right_is_clear()', l => /\b(left|right)_is_clear\(/.test(l), '<code>left_is_clear()</code>, <code>right_is_clear()</code>: True if there is no wall on that side.'],
  ['markers', 'markers_present()', l => /\b(no_)?markers_present\(/.test(l), '<code>markers_present()</code>: the floor sensor answers <b>True</b> if a parcel is on Sivi\'s block.'],
  ['facing', 'facing_east()', l => /\bfacing_(east|north|west|south)\(/.test(l), '<code>facing_east()</code> (and north, west, south): the compass answers True if Sivi faces that way.'],
  ['bag', 'bag_has_markers()', l => /\bbag_has_markers\(/.test(l), '<code>bag_has_markers()</code>: True if there is at least one parcel in Sivi\'s bag.'],
  ['position', 'position()', l => /\bposition\(/.test(l), '<code>position()</code> gives Sivi\'s block as (x, y): x counts east, y counts north.'],
  ['displacement', 'displacement()', l => /\bdisplacement\(/.test(l), '<code>displacement()</code> gives (Δx, Δy) in metres: how far Sivi is from where it started, east and north.'],
  ['distance', 'distance_travelled()', l => /\bdistance_travelled\(/.test(l), '<code>distance_travelled()</code>: the total metres Sivi has driven, every move counted.'],
  ['floor', 'floor()', l => /\bfloor\(/.test(l), '<code>floor()</code> gives the floor under Sivi as text: \'tiles\' or \'carpet\'.'],
  ['mu', 'mu_k() / mu_s()', l => /\bmu_[ks]\(/.test(l), '<code>mu_k()</code> gives the coefficient of kinetic friction μk of the floor under Sivi; <code>mu_s()</code> gives static friction μs.'],
  ['radians', 'math.radians()', l => /\bmath\.radians\(/.test(l), '<code>math.radians(a)</code> turns an angle in degrees into radians, the unit <code>math.sin</code> and <code>math.cos</code> need.'],
  ['sincos', 'math.sin() / math.cos()', l => /\bmath\.(sin|cos)\(/.test(l), '<code>math.sin(x)</code> and <code>math.cos(x)</code>: sine and cosine of an angle given in radians.'],
  ['ramp', 'ramp_angle()', l => /\bramp_(angle|ahead)\(/.test(l), '<code>ramp_angle()</code>: the tilt sensor gives the angle of the ramp just in front of Sivi, in degrees (0 if there is no ramp).'],
  ['motormax', 'motor_max()', l => /\bmotor_max\(/.test(l), '<code>motor_max()</code>: the largest force Sivi\'s motors can push with, in newtons (15 N).'],
  ['totalmass', 'total_mass()', l => /\btotal_mass\(/.test(l), '<code>total_mass()</code>: Sivi\'s mass plus 0.5 kg for every parcel in the bag.'],
  ['distance', 'distance_ahead()', l => /\bdistance_ahead\(/.test(l), '<code>distance_ahead()</code>: the distance sensor gives the metres of free floor in front of Sivi, up to the wall.'],
  ['brake', 'brake()', l => /\bbrake\(/.test(l), '<code>brake()</code>: a steady braking force (<code>brake_force()</code>, 3 N) slows Sivi from <code>speed()</code> (2 m/s) to rest. Too late, and Sivi hits the wall.'],
  ['speedf', 'speed() / brake_force()', l => /\b(speed|brake_force)\(/.test(l), '<code>speed()</code>: Sivi\'s cruising speed, 2 m/s. <code>brake_force()</code>: the braking force, 3 N.'],
  ['power', '**', l => /\*\*/.test(l), '<code>**</code> means <b>to the power of</b>: <code>u**2</code> is u². (Python\'s <code>^</code> is something else.)'],
  ['elif', 'elif …:', l => /^\s*elif\s/.test(l), '<code>elif</code> (else if): a second question, asked only when the if before it was False.'],
  ['sqrt', 'math.sqrt()', l => /\bmath\.sqrt\(/.test(l), '<code>math.sqrt(x)</code>: the square root of x.'],
  ['parcelmass', 'parcel_mass()', l => /\bparcel_mass\(/.test(l), '<code>parcel_mass()</code>: the mass in kg on the label of the parcel on Sivi\'s block (0 if there is none).'],
  ['bridge', 'bridge_limit()', l => /\bbridge_limit\(/.test(l), '<code>bridge_limit()</code>: the most the bridge may carry, in newtons, from its sign.'],
  ['field', 'field_strength()', l => /\bfield_strength\(/.test(l), '<code>field_strength()</code>: the field sensor gives the electric field strength E where Sivi stands, in N/C.'],
  ['sphere', 'sphere_charge() / sphere_depth()', l => /\bsphere_(charge|depth)\(/.test(l), '<code>sphere_charge()</code>: the buried sphere\'s charge in nC; <code>sphere_depth()</code>: how far under the floor it is, in m.'],
  ['spray', 'spray(angle)', l => /\bspray\(/.test(l), '<code>spray(angle)</code>: the water cannon fires 1 L at that angle above the ground (0 to 80 degrees) and gives back how far ahead it landed, in m.'],
  ['fireahead', 'fire_ahead()', l => /\bfire_ahead\(/.test(l), '<code>fire_ahead()</code>: metres to the nearest burning block straight ahead (0 if none).'],
  ['pump', 'pump_speed() / nozzle_height()', l => /\b(pump_speed|nozzle_height|water_left)\(/.test(l), '<code>pump_speed()</code>: the speed of the water leaving the nozzle, m/s; <code>nozzle_height()</code>: the nozzle\'s height above the ground, m; <code>water_left()</code>: litres in the tank.'],
  ['wait', 'wait(t)', l => /\bwait\(/.test(l), '<code>wait(t)</code>: let t seconds pass; the drone flies on at its steady speed.'],
  ['release', 'release()', l => /\brelease\(/.test(l), '<code>release()</code>: the drone lets go of one box. The box falls, and keeps the drone\'s forward speed.'],
  ['fly', 'fly(T)', l => /\bfly\(/.test(l), '<code>fly(T)</code>: the rotors push up with T newtons for one time step of 0.1 s (0 to 30 N; rotors cannot pull down). Then the drone\'s new height and climb rate are worked out.'],
  ['altitude', 'altitude() / climb_rate()', l => /\b(altitude|climb_rate)\(/.test(l), '<code>altitude()</code>: the height sensor, metres above the floor. <code>climb_rate()</code>: how fast the drone is going up, m/s (negative when it is going down).'],
  ['gravity', 'gravity()', l => /\bgravity\(/.test(l), '<code>gravity()</code>: g where the drone is, in m/s² (9.80 on Earth, 1.61 on the Moon, 3.71 on Mars).'],
  ['drive', 'drive(angle)', l => /\bdrive\(/.test(l), '<code>drive(angle)</code>: Sivi turns to that heading (degrees, anticlockwise from east, like the CAST diagram) and drives 0.1 m.'],
  ['navs', 'goal() / pillars() / at_goal()', l => /\b(goal|pillars|at_goal)\(/.test(l), '<code>goal()</code> gives the goal\'s (x, y) in metres; <code>pillars()</code> a list of every pillar\'s (x, y); <code>at_goal()</code> is True when Sivi is within 0.15 m of the goal.'],
  ['atan2', 'math.atan2(dy, dx)', l => /\bmath\.atan2\(/.test(l), '<code>math.atan2(Δy, Δx)</code>: the angle of the vector (Δx, Δy) in radians, in the right quadrant, because it looks at both signs (math.atan(Δy / Δx) cannot).'],
  ['degrees', 'math.degrees()', l => /\bmath\.degrees\(/.test(l), '<code>math.degrees(a)</code>: turns radians into degrees (π rad = 180°).'],
  ['hypot', 'math.hypot(a, b)', l => /\bmath\.hypot\(/.test(l), '<code>math.hypot(a, b)</code> = √(a² + b²): the length of a vector, or the distance between two points (Pythagoras).'],
  ['clockp', 'clock() / place()', l => /\b(clock|place)\(/.test(l) && !/\bdrone_/.test(l), '<code>clock()</code>: seconds since the start; <code>place()</code>: where the drone is flying (Earth, the Moon or Mars).'],
  ['drone', 'drone_x() / drone_speed()', l => /\b(drone_x|drone_speed|drone_height|next_pad)\(/.test(l), '<code>drone_x()</code>: where the drone is now (m); <code>drone_speed()</code> (m/s), <code>drone_height()</code> (m); <code>next_pad()</code>: the next clinic pad (m), or None.'],
  ['mirrorf', 'turn_mirror() / fire_laser()', l => /\b(turn_mirror|fire_laser)\(/.test(l), '<code>turn_mirror()</code> flips the mirror under Sivi between / and \\; <code>fire_laser()</code> sends the beam and answers True if it lights the receiver.'],
  ['mirrormap', 'mirror_map()', l => /\b(mirror_map|laser|receiver|world_size)\(/.test(l), '<code>mirror_map()</code> gives a dictionary {(x, y): \'/\' or \'\\\'}; <code>laser()</code> where the beam starts and which way; <code>receiver()</code> its block; <code>world_size()</code> (columns, rows).'],
  ['camera', 'camera()', l => /\bcamera\(/.test(l), '<code>camera()</code>: Sivi\'s camera gives the sign on its square as a <b>list of 36 pixels</b>, row by row from the top: 1 = lit, 0 = dark. No sign: all 0.'],
  ['sees', 'sees_sign()', l => /\bsees_sign\(/.test(l), '<code>sees_sign()</code>: True if there is a sign on Sivi\'s square.'],
  ['showf', 'show(list)', l => /\bshow\(/.test(l), '<code>show(list)</code> draws 36 numbers as a 6 × 6 picture above the board: a camera image, or a set of weights (blue +, red −).'],
  ['examples', 'training_examples()', l => /\b(training|test|top|low)_examples\(/.test(l), '<code>training_examples()</code> gives 40 labelled signs, each a pair <code>(pixels, label)</code> with label \'left\' or \'right\'. <code>test_examples()</code>: 40 different signs, kept back for testing. <code>top_examples()</code> / <code>low_examples()</code>: arrows only near the top / bottom.'],
  ['zip', 'zip(a, b)', l => /\bzip\(/.test(l), '<code>zip(a, b)</code> pairs up two lists item by item: (a[0], b[0]), (a[1], b[1]), …'],
  ['sum', 'sum(list)', l => /\bsum\(/.test(l), '<code>sum(list)</code> adds up all the numbers in a list.'],
  ['comp', '[… for … in …]', l => /\[[^\]]*\bfor\b[^\]]*\bin\b/.test(l), 'a <b>list comprehension</b>: build a new list in one line, one item for each value of the loop inside the brackets.'],
  ['len', 'len()', l => /\blen\(/.test(l), '<code>len(x)</code> gives the number of items in a list (or letters in a string).'],
  ['index', 'list[i] / [a:b]', l => /\w\[[^\]]+\]/.test(l), '<code>p[i]</code> is item number i of the list (counting from 0); <code>p[a:b]</code> is the slice from item a up to, not including, item b.'],
  ['mod', '% (remainder)', l => /\s%\s/.test(l), '<code>i % 6</code> is the remainder after dividing i by 6: the column of pixel i in a 6-wide picture.'],
  ['dict', '{key: value}', l => /\{[^}]*:/.test(l) || /\bdict\(/.test(l), 'a <b>dictionary</b>: values looked up by a key, like <code>start[(2, 3)]</code>.'],
  ['list', '[ … ] / append', l => /\.append\(|\[\s*\]/.test(l), 'a <b>list</b>: values in order. <code>[]</code> is an empty list; <code>.append(x)</code> adds x at the end.'],
  ['mass', 'mass(), g', l => /\bmass\(|\bg\b/.test(l), '<code>mass()</code> gives Sivi\'s mass in kg; <code>g</code> is 9.8 m·s⁻².'],
];
function codeWords(src) {
  // an f-string keeps the expressions in its braces (they are code); other strings become ''
  const bare = src.replace(/\bf(['"])(.*?)\1/g, (m, q, body) => "'' " + (body.match(/\{[^}]*\}/g) || []).map(e => e.slice(1, -1).split(':')[0]).join(' '))
    .replace(/(['"]).*?\1/g, "''").replace(/#.*$/, '');
  return CW.filter(([, , test]) => test(bare, src)).map(([k, lab, , mean]) => ({ k, lab, mean }));
}
// meanings of words on this frame's line that were not on an earlier step's line
function newWords(card, i) {
  const fr = card.frames, L = fr[i].line; if (!L) return [];
  const seen = new Set(); for (let j = 0; j < i; j++) if (fr[j].line) codeWords(codeLine(card, fr[j].line)).forEach(w => seen.add(w.k));
  return codeWords(codeLine(card, L)).filter(w => !seen.has(w.k));
}
function paintWords(c) {
  const d = c.el.querySelector('.cwp'); if (!d || !d.open) return; const seen = new Map();
  c.ta.value.split('\n').forEach((l, n) => codeWords(l).forEach(w => { if (!seen.has(w.k)) seen.set(w.k, { ...w, n: n + 1 }); }));
  d.querySelector('.cwl').innerHTML = [...seen.values()].map(w => `<div><span class="lnchip">Line ${w.n}</span> ${cwText(w)}</div>`).join('') || '<div>No code yet.</div>';
}
// the meaning, led by the code word unless the meaning already starts with it
function cwText(w) { return w.mean.startsWith('<code>') ? w.mean : `<code>${esc(w.lab)}</code> ${w.mean}`; }
const ACTS = { move: 'move', turn: 'turn_left', pick: 'pick', put: 'put' };
function glossary(card, i) {
  const skip = ACTS[card.frames[i].a];
  const ws = newWords(card, i).filter(w => w.k !== skip).filter((w, j, a) => a.findIndex(x => x.k === w.k) === j).slice(0, 3);
  return ws.length ? `<details class="gl"><summary class="glh">📘 New on this line: ${ws.map(w => `<code>${esc(w.lab)}</code>`).join(' ')}</summary>${ws.map(w => `<div>${cwText(w)}</div>`).join('')}</details>` : '';
}
/* ---------- explain each step (the debugger's voice) ---------- */
const DIRW = { east: 'east', north: 'north', west: 'west', south: 'south' };
function codeLine(card, n) { return (card.ta.value.split('\n')[n - 1] || '').trim(); }
function explain(card, i) { return explainCore(card, i) + glossary(card, i); }
function explainCore(card, i) {
  const fr = card.frames, f = fr[i], p = fr[Math.max(0, i - 1)], L = f.line, r = card.result;
  const newOut = r ? r.out.slice(p.out, f.out).join('').trim() : '';
  const ch = [];
  for (const k in (f.v || {})) if (!p.v || p.v[k] !== f.v[k]) ch.push(`<code>${esc(k)}</code> is now <b>${esc(f.v[k])}</b>`);
  const tag = L ? `<span class="lnchip">Line ${L}</span> <code>${esc(codeLine(card, L))}</code> → ` : '';
  switch (f.a) {
    case 'start': return `Ready. Sivi is at (${f.x}, ${f.y}) facing ${f.d}. Press <b>Next ▶|</b> to run the first line, or <b>Free run</b> to run them all.`;
    case 'move': { const fl = (card.spec.floors || {})[`${f.x},${f.y}`], rp = (card.spec.ramps || {})[`${f.x},${f.y}`]; return `${tag}Sivi drives <b>1 m ${f.d}</b>, from (${p.x}, ${p.y}) to (${f.x}, ${f.y})${fl ? `, onto <b>${fl}</b>` : ''}${rp && rp[1] === f.d ? `, <b>up the ${rp[0]}° ramp</b>` : ''}. Distance travelled so far: <b>${f.dist} m</b>.`; }
    case 'brake': { const s0 = Math.hypot(f.x - p.x, f.y - p.y); return `${tag}<b>brake</b>: a steady braking force slows Sivi from 2 m/s to rest. It slides <b>${s0.toFixed(2)} m</b> and stops ${f.msg ? '<b>' + esc(f.msg.replace(/^Stopped /, '').replace(/\.$/, '')) + '</b>' : 'at the wall'}.`; }
    case 'spray': { const [A, R, tf, hit] = (f.ev && f.ev.spray) || []; return `${tag}<b>spray</b> at <b>${(+A).toFixed(1)}°</b>: 1 L of water leaves the nozzle and is in the air for <b>${(+tf).toFixed(2)} s</b>. It lands <b>${(+R).toFixed(2)} m</b> ahead${hit ? ' and <b>puts the fire out</b>' : ', where there is no fire'}. See the side view above the board.`; }
    case 'read': return `${tag}the field sensor reads <b>E = ${(+(f.ev || {}).read).toFixed(3)} N/C</b> at (${f.x}, ${f.y}). Sivi does not move.`;
    case 'fly': { const d = (f.fx || {}).drone || []; return `${tag}time passes: the drone flies on at a steady speed. It is now at <b>x = ${(+d[0]).toFixed(2)} m</b>, <b>t = ${(+d[2]).toFixed(2)} s</b>.`; }
    case 'drive': { const [x2, y2, a2] = (f.fx || {}).nav || nvAt(card, i), n = card.spec.nav;
      return `${tag}Sivi drives <b>0.1 m</b> at heading <b>${(+a2).toFixed(1)}°</b> (anticlockwise from east). Now at <b>(${(+x2).toFixed(2)}, ${(+y2).toFixed(2)})</b>, ${Math.hypot(n.goal[0] - x2, n.goal[1] - y2).toFixed(2)} m from the goal.`; }
    case 'hover': { const [t2, h2, v2, T2] = (f.fx || {}).hv || hvAt(card, i), sp = card.spec.hover, w8 = (card.spec.mass || 2.0) * sp.g, net = T2 - w8;
      return `${tag}one time step of 0.1 s with thrust <b>${(+T2).toFixed(2)} N</b>. Weight here: ${w8.toFixed(2)} N, so the net force is <b>${net >= 0 ? '+' : ''}${net.toFixed(2)} N</b> (${Math.abs(net) < 0.005 ? 'balanced: the climb rate stays the same' : net > 0 ? 'upward: the drone speeds up going up, or slows its fall' : 'downward: the drone slows its climb, or falls faster'}). Now <b>h = ${(+h2).toFixed(2)} m</b>, climbing at <b>${(+v2).toFixed(2)} m/s</b>, t = ${(+t2).toFixed(1)} s.${f.msg ? ' <b>' + esc(f.msg) + '</b>' : ''}`; }
    case 'drop': { const [xr, xl, tf, h, u, hit] = (f.ev && f.ev.drop) || []; return `${tag}<b>release</b> at x = ${(+xr).toFixed(2)} m, ${h} m up. The box falls for <b>${(+tf).toFixed(2)} s</b> and keeps moving forward at ${u} m/s, so it lands at <b>${(+xl).toFixed(2)} m</b>${hit ? ', <b>on the pad</b>' : ''}.`; }
    case 'look': { const p = (f.ev || {}).cam || [], n = p.reduce((a, b) => a + b, 0); return `${tag}<b>camera</b>: ${n ? `Sivi photographs the sign on its square: <b>${n} of 36 pixels</b> are lit (1); the rest are dark (0). See the picture above the board.` : 'there is no sign on this square, so all 36 pixels are 0.'}`; }
    case 'show': return `${tag}<b>show()</b> draws the 36 numbers as a 6 × 6 picture above the board, row by row from the top${((f.ev || {}).show || []).some(v => v < 0) ? ': <b>blue</b> squares are positive, <b>red</b> negative; the stronger the colour, the bigger the number' : ''}.`;
    case 'mirror': return `${tag}Sivi turns the mirror at (${f.x}, ${f.y}) a quarter turn: it is now <b>${esc((((f.fx || {}).mir) || {})[f.x + ',' + f.y] || '')}</b>.`;
    case 'laser': return `${tag}<b>fire the laser</b>: the beam crosses ${Math.max(0, ((f.ev || {}).laser || []).length - 1)} blocks. ${(f.ev || {}).lit ? '<b class="good">The receiver is lit.</b>' : 'It misses the receiver.'}`;
    case 'turn': return `${tag}a quarter turn <b>anticlockwise</b>: Sivi faced ${p.d}, and now faces <b>${f.d}</b>. It stays on (${f.x}, ${f.y}).`;
    case 'pick': return `${tag}the floor sensor finds a parcel at (${f.x}, ${f.y}); the gripper lifts it into the bag. Parcels in the bag: <b>${f.bag}</b>.`;
    case 'put': return `${tag}the gripper puts a parcel down at (${f.x}, ${f.y}). Parcels left in the bag: <b>${f.bag}</b>.`;
    case 'bump': return `${tag}<b class="bad">stop!</b> ${esc(f.msg || '')} This is a <b>bug</b>: the program stops here, and no line after line ${L} runs.`;
    case 'call': {
      const m = JSON.parse(f.msg || '{}');
      return `${tag}<b>call</b> <code>${esc(m.fn)}(${esc(m.args || '')})</code>: Python jumps to the definition on <span class="lnchip">Line ${m.def}</span> and runs its body${m.args ? ` with <b>${esc(m.args)}</b> (the <b>arguments</b> fill the <b>parameters</b>)` : ''}. When the body ends, Python comes back here.`;
    }
    case 'ret': {
      const m = JSON.parse(f.msg || '{}'), v = m.value;
      return `<code>${esc(m.fn)}()</code> has finished${v && v !== 'None' ? ` and <b>returns ${esc(v)}</b>` : ''}. Python goes back to <span class="lnchip">Line ${L}</span>, where it was called${v && v !== 'None' ? ', and the call is replaced by its value' : ''}.`;
    }
    case 'line': {
      const src = codeLine(card, L);
      if (/^def\s+\w+/.test(src)) {
        const name = src.match(/^def\s+(\w+)/)[1];
        return `${tag}Python <b>learns a new word</b>: <code>${esc(name)}()</code>. It remembers the indented body but does <b>not</b> run it yet, so Sivi does not move. The body runs each time you <b>call</b> <code>${esc(name)}()</code>.`;
      }
      let t = tag;
      if (newOut) t += `Python prints <code>${esc(newOut)}</code>. `;
      if (ch.length) t += ch.join(', ') + '. ';
      if (!newOut && !ch.length) t += 'Python runs this line; Sivi does not move.';
      return t + (newOut || ch.length ? ' Sivi does not move.' : '');
    }
    case 'end':
      if (r && r.error) return `<b class="bad">The program stopped with an error.</b> Read the red message, find the red line, fix the plan, and run again.`;
      return `End of program: Python ran every line, top to bottom.${card.task.goalCheck ? (r && r.passed ? ' <b class="good">The check passed.</b>' : ' Now the checker looks at the result.') : ''}`;
  }
  return '';
}
function state(card, i) {
  const f = card.frames[i], s0 = card.frames[0];
  const dx = f.x - s0.x, dy = f.y - s0.y;
  const fx = v => Number.isInteger(v) ? v : (+v).toFixed(2);
  if (card.spec.nav) { const [x2, y2, a2] = nvAt(card, i), n = card.spec.nav, p2 = card.frames[Math.max(0, i - 1)]; let h = `<span class="sv">📍 <b>(${(+x2).toFixed(2)}, ${(+y2).toFixed(2)})</b></span><span class="sv">🧭 heading ${(+a2).toFixed(1)}°</span><span class="sv">🏁 to goal ${Math.hypot(n.goal[0] - x2, n.goal[1] - y2).toFixed(2)} m</span>`;
    for (const k in (f.v || {})) h += `<span class="var${!p2.v || p2.v[k] !== f.v[k] ? ' new' : ''}"><code>${esc(k)}</code> = ${esc(f.v[k])}</span>`; return h; }
  if (card.spec.hover) { const [t2, h2, v2, T2] = hvAt(card, i), p2 = card.frames[Math.max(0, i - 1)]; let h = `<span class="sv">🚁 altitude <b>${(+h2).toFixed(2)} m</b></span><span class="sv">↕ climb rate ${(+v2).toFixed(2)} m/s</span><span class="sv">⬆ thrust ${(+T2).toFixed(2)} N</span><span class="sv">⏱ t ${(+t2).toFixed(1)} s</span>`;
    for (const k in (f.v || {})) h += `<span class="var${!p2.v || p2.v[k] !== f.v[k] ? ' new' : ''}"><code>${esc(k)}</code> = ${esc(f.v[k])}</span>`; return h; }
  let h = `<span class="sv">📍 <b>(${fx(f.x)}, ${fx(f.y)})</b> facing ${f.d}</span><span class="sv">🛞 distance ${f.dist || 0} m</span><span class="sv">↗ Δx ${dx} m, Δy ${dy} m</span><span class="sv">📦 bag ${f.bag === null ? '∞' : f.bag}</span>`;
  const p = card.frames[Math.max(0, i - 1)];
  if (card.spec.fires || card.spec.masses || card.spec.drone || card.spec.mirrors || card.spec.sphere) { const gx = fxAt(card, i);
    if (card.spec.fires) h += `<span class="sv">💧 water ${gx.water} L</span><span class="sv">🔥 fires ${(gx.fires || []).length}</span>`;
    if (card.spec.masses) h += `<span class="sv">⚖️ load ${(+gx.bagm || 0).toFixed(1)} kg</span>`;
    if (card.spec.drone) h += `<span class="sv">🚁 x ${(+gx.drone[0]).toFixed(2)} m, t ${(+gx.drone[2]).toFixed(2)} s</span>`; }
  if (f.stack && f.stack.length) h += `<span class="sv stack">📚 inside <b>${f.stack.slice().reverse().map(n => esc(n) + '()').join(' ← ')}</b></span>`;
  for (const k in (f.v || {})) h += `<span class="var${!p.v || p.v[k] !== f.v[k] ? ' new' : ''}"><code>${esc(k)}</code> = ${esc(f.v[k])}</span>`;
  return h;
}

/* ---------- animation ---------- */
function stopAnim(card) { if (card.raf) cancelAnimationFrame(card.raf); card.raf = null; card.playing = false; card.btnPlay.textContent = '▶ Free run'; }
function showFrame(card, i) {
  card.fi = Math.max(0, Math.min(i, card.frames.length - 1));
  const f = card.frames[card.fi];
  draw(card, card.fi, 1, f.a === 'bump' ? 0.0001 : 0);
  markLine(card, f.line || (f.a === 'end' && card.result && card.result.error ? errLine(card.result.error) : null), f.a === 'bump' || (f.a === 'end' && card.result && card.result.error) ? 'err' : 'cur');
  const out = card.result ? card.result.out.slice(0, f.out).join('') : '';
  let txt = esc(out);
  if (card.fi === card.frames.length - 1 && card.result && card.result.error) txt += `<span class="e">${esc(card.result.error)}</span>`;
  card.out.innerHTML = txt || '<span style="opacity:.6">(output appears here)</span>';
  card.stepLbl.textContent = `Step ${card.fi} of ${card.frames.length - 1}`;
  card.ex.innerHTML = explain(card, card.fi);
  card.st.innerHTML = state(card, card.fi);
}
function errLine(e) { const m = /^Line (\d+)/.exec(e || ''); return m ? +m[1] : null; }
function play(card) {
  if (!card.frames) return;
  if (card.playing) { stopAnim(card); return; }
  if (card.fi >= card.frames.length - 1) card.fi = 0;
  card.playing = true; card.btnPlay.textContent = '❚❚ Pause'; card._snd = 0;
  let i = card.fi + 1, t0 = performance.now();
  const tick = now => {
    if (!card.playing) return;
    if (card.spec.hover || card.spec.nav) while (i < card.frames.length - 1 && card.frames[i].a === 'line' && !card.bp.has(card.frames[i].line)) i++;
    if (card.spec.signs) while (i < card.frames.length - 1 && ['line', 'call', 'ret'].includes(card.frames[i].a) && !card.bp.has(card.frames[i].line)) i++;
    const dur = card.spec.nav ? (card.frames[i].a === 'drive' ? 110 / Math.pow(2, +card.speed.value) : 60) : card.spec.hover ? (card.frames[i].a === 'hover' ? 200 / Math.pow(2, +card.speed.value) : 60) : 900 / Math.pow(2, +card.speed.value);
    const t = Math.min(1, (now - t0) / dur);
    const f = card.frames[i];
    if (!card._snd) { card._snd = 1; sfx(f.a, dur / 1000); }
    if (f.a === 'bump') { draw(card, i, 1, t + 0.0001); } else draw(card, i, t);
    if (t >= 1) {
      showFrame(card, i);
      if (card.bp.has(card.frames[i].line) && i < card.frames.length - 1) { stopAnim(card); card.ex.innerHTML = `<span class="lnchip bp">Breakpoint</span> paused after running line ${card.frames[i].line}. Press Next or Free run to go on. ` + explain(card, i); return; }
      i++; t0 = now; card._snd = 0;
      if (i >= card.frames.length) { stopAnim(card); finish(card); return; }
    }
    card.raf = requestAnimationFrame(tick);
  };
  card.raf = requestAnimationFrame(tick);
}
function finish(card) {
  const r = card.result; if (!r) return;
  const st = card.status;
  if (!card.task.goalCheck) { st.className = 'status'; return; }
  if (r.passed && card.task.bonus) { st.className = 'status ok'; sfx('win'); st.innerHTML = bonusResult(card.task, r); return; }
  if (r.passed) {
    st.className = 'status ok';
    if (card.task.kind === 'mission') sfx('win');
    st.innerHTML = (card.task.kind === 'mission' ? `Mission complete. Badge earned: ${esc(card.task.badge || 'Lesson badge')} ★` : 'Done: the check passed.') + (r.of > 1 ? ` Passed in all ${r.of} worlds.` : '');
    if (card.task.kind === 'mission') earn(card.task.badgeId);
  } else {
    st.className = 'status no';
    const lst = r.error ? [r.error] : r.fails;
    if (r.summary && r.of > 1) { const wl = card.task.worldLabel || 'World';
      st.innerHTML = `Not yet. Your program in each world:<ul>${r.summary.map(w => `<li>${w.passed ? '✓' : '✗'} <b>${esc(wl)} ${w.world + 1}</b>: ${w.passed ? 'passed' : esc(w.error || (w.fails || []).join(' '))}${w.world === r.world ? ' <i>(shown)</i>' : ''}</li>`).join('')}</ul>`; }
    else st.innerHTML = `Not yet${r.of > 1 ? ` (world ${r.world + 1} of ${r.of})` : ''}:<ul>${lst.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  }
}

function stepTo(card, i) {
  if (i >= card.frames.length) return;
  const f = card.frames[i], t0 = performance.now(), dur = 420;
  sfx(f.a, dur / 1000); markLine(card, f.line, f.a === 'bump' ? 'err' : 'cur');
  const tick = now => { const t = Math.min(1, (now - t0) / dur); if (f.a === 'bump') draw(card, i, 1, t + 0.0001); else draw(card, i, t); if (t < 1) card.raf = requestAnimationFrame(tick); else { showFrame(card, i); if (i === card.frames.length - 1) finish(card); } };
  card.raf = requestAnimationFrame(tick);
}
/* ---------- run ---------- */
async function run(card, debug) {
  stopAnim(card);
  const btn = card.btnRun; btn.disabled = true;
  card.status.className = 'status';
  const note = s => { card.out.textContent = s; };
  try {
    const py = await getPy(note);
    note('Running…');
    const t = card.task;
    const specs = t.worlds || [t.world];
    py.globals.set('_code', card.ta.value);
    py.globals.set('_specs', JSON.stringify(specs));
    py.globals.set('_goal', JSON.stringify(t.goalCheck || null));
    const js = py.runPython('json.dumps(sivi.run_all(_code, json.loads(_specs), json.loads(_goal)))');
    let r = JSON.parse(js);
    // bonus worlds (Sivi Playground): the score over all the visible worlds, and the hidden worlds once those pass
    const sum = r.summary || [r], score = { actions: sum.reduce((a, w) => a + (w.actions || 0), 0), lifts: sum.reduce((a, w) => a + (w.lifts || 0), 0), res: sum.reduce((a, w) => a + (w.res || 0), 0), lines: codeLines(card.ta.value) };
    let hid = null;
    if (t.hidden && t.hidden.length && r.passed) {
      py.globals.set('_hspecs', JSON.stringify(t.hidden));
      const rh = JSON.parse(py.runPython('json.dumps(sivi.run_all(_code, json.loads(_hspecs), json.loads(_goal)))'));
      hid = { passed: rh.passed, n: t.hidden.length };
    }
    // several worlds: the checker runs them all; the page animates the failing one, or the one the learner picked
    if (specs.length > 1 && r.passed && (card.worldIx || 0) !== 0) {
      py.globals.set('_spec1', JSON.stringify(specs[card.worldIx]));
      const r1 = JSON.parse(py.runPython('json.dumps(sivi.run(_code, json.loads(_spec1), json.loads(_goal)))')); r1.world = card.worldIx; r1.of = specs.length; r = r1;
    }
    r.score = score; r.hid = hid;
    card.result = r; card.frames = r.frames; card.spec = specs[r.world || 0];
    if (specs.length > 1) { card.worldIx = r.world || 0; paintWorlds(card); }
    card.fi = 0; showFrame(card, 0);
    if (debug) { card.ex.innerHTML = '<span class="lnchip">Step-through mode</span> ' + explain(card, 0); card.view.classList.add('dbg'); }
    else { card.view.classList.remove('dbg'); play(card); }
  } catch (e) {
    card.out.innerHTML = `<span class="e">Python could not start: ${esc(e.message || e)}. Check your internet connection and press Run again.</span>`;
  } finally { btn.disabled = false; }
}

/* ---------- Sivi Playground: score strip and bonus medals (extras: they never count toward the 9 badges) ---------- */
// lines of code that count: not blank, not only a comment
function codeLines(src) { return src.split('\n').filter(l => l.trim() && !l.trim().startsWith('#')).length; }
const MEDALS = [['s', '✓', 'Solved', 'every visible world'], ['h', '★', 'Hidden world', 'it also works in a world you cannot see'], ['c', '◆', 'Compact', 'lines ≤ par'], ['q', '⚡', 'Quick', 'actions ≤ par'], ['r', '●', 'Thrifty', 'resource ≤ par']];
function bonusResult(t, r) {
  // ◆ and ⚡ (and the best scores) count only for a general program: one that also passes the hidden world, if there is one
  const sc = r.score || {}, par = t.par || {}, gen = !(t.hidden || []).length || !!(r.hid && r.hid.passed);
  const got = { s: true, h: !!(r.hid && r.hid.passed), c: gen && par.lines !== undefined && sc.lines <= par.lines, q: gen && par.actions !== undefined && sc.actions <= par.actions, r: gen && par.res !== undefined && sc[t.resKey || 'lifts'] <= par.res };
  const all = store.get('sivi.play', mem.play || {}), o = all[t.playId] || {};
  for (const k in got) if (got[k]) o[k] = 1;
  o.best = o.best || {}; if (gen) for (const k of ['actions', 'lines', 'lifts', 'res']) if (o.best[k] === undefined || sc[k] < o.best[k]) o.best[k] = sc[k];
  all[t.playId] = o; mem.play = all; store.set('sivi.play', all);
  const cell = (lab, v, p) => `<span class="sc"><span>${lab}</span><b>${v}</b>${p !== undefined ? `<i>par ${p}</i>` : ''}</span>`;
  const strip = `<div class="scores" title="Totals over all the visible worlds">${cell('Actions', sc.actions, par.actions)}${cell('Lines', sc.lines, par.lines)}${cell(esc(t.resLabel || 'Lifts'), sc[t.resKey || 'lifts'], par.res)}</div>`;
  const shown = MEDALS.filter(([k]) => k !== 'c' || par.lines !== undefined).filter(([k]) => k !== 'q' || par.actions !== undefined).filter(([k]) => k !== 'r' || par.res !== undefined).filter(([k]) => k !== 'h' || (t.hidden || []).length);
  const medals = `<div class="medals">${shown.map(([k, ic, nm, how]) => `<span class="md${got[k] ? ' on' : (o[k] ? ' had' : '')}" title="${esc(how)}">${ic} ${nm}</span>`).join('')}</div>`;
  const hidTxt = r.hid ? (r.hid.passed ? `★ It also works in the hidden world${r.hid.n > 1 ? 's' : ''}: your program is general.` : `The hidden world${r.hid.n > 1 ? 's' : ''}: not yet. Your program fails in a world you cannot see.${t.hiddenHint ? ' Hint: ' + t.hiddenHint : ''}`) : '';
  return `World complete: passed in all ${r.of || 1} world${(r.of || 1) > 1 ? 's' : ''} ✓${hidTxt ? `<p class="hid">${hidTxt}</p>` : ''}${strip}${medals}<p class="mnote">Scores are totals over the visible worlds. Medals are bonus extras: they do not count toward the 9-badge Launchpad certificate. They stay in this browser only.</p>`;
}

/* ---------- presenter key (29-12-2026): the reference solution is on the page only encrypted (AES-256-GCM, key from the
   passphrase by PBKDF2-SHA256); the passphrase is never on the site. Remembered on this device only if asked. ---------- */
const PK_STORE = 'sivi.pkey';
function b64bytes(s) { return Uint8Array.from(atob(s), ch => ch.charCodeAt(0)); }
async function decryptSol(x, pass) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64bytes(x.salt), iterations: x.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64bytes(x.iv) }, key, b64bytes(x.ct)));
}
async function unlockSolution(c, t, pass, remember) {
  const msg = c.el.querySelector('.pkey .pkmsg');
  try { const code = await decryptSol(t.solx, (pass || '').trim());
    stopAnim(c); c.ta.value = code; paint(c); c.frames = null; c.result = null; c.status.className = 'status'; markLine(c); draw(c, 0, 1);
    c.out.innerHTML = '<span style="opacity:.85">🔑 Reference solution loaded. Press Run.</span>';
    try { if (remember) localStorage.setItem(PK_STORE, (pass || '').trim()); } catch (e) {}
    const box = c.el.querySelector('.pkey'); if (box) box.remove();
  } catch (e) { if (msg) msg.textContent = 'That passphrase does not unlock this solution.'; }
}
function presenterKey(c, t) {
  let saved = null; try { saved = localStorage.getItem(PK_STORE); } catch (e) {}
  if (saved) { decryptSol(t.solx, saved).then(() => unlockSolution(c, t, saved, true), () => { try { localStorage.removeItem(PK_STORE); } catch (e) {} presenterKey(c, t); }); return; }
  if (c.el.querySelector('.pkey')) { c.el.querySelector('.pkey').remove(); return; }
  const box = document.createElement('div'); box.className = 'pkey';
  box.style.cssText = 'margin:8px 0;padding:10px;border:1px solid var(--line,#ccd);border-radius:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center';
  box.innerHTML = '<span>🔑 Presenter passphrase:</span><input type="password" autocomplete="off" style="flex:1;min-width:160px;padding:6px 8px;font:inherit" aria-label="Presenter passphrase">'
    + '<label style="font-size:14px"><input type="checkbox" checked> remember on this device</label><button class="btn" data-a="pkload">Load solution</button><span class="pkmsg" style="color:#c0392b;font-size:14px" aria-live="polite"></span>';
  c.el.querySelector('.ctrl').after(box);
  const inp = box.querySelector('input[type=password]'); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); unlockSolution(c, t, inp.value, box.querySelector('input[type=checkbox]').checked); } }); inp.focus();
}

/* ---------- share links: #w=<world>&c=<program, base64> (the fragment stays on the device) ---------- */
function b64e(s) { return btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return new TextDecoder().decode(Uint8Array.from(atob(s), ch => ch.charCodeAt(0))); }
function shareLink(t, code) { return location.origin + location.pathname + '#w=' + encodeURIComponent(t.playId) + '&c=' + b64e(code); }
function readShare(h) { try { const q = new URLSearchParams((h === undefined ? location.hash : h).replace(/^.*#/, '')); return { w: q.get('w'), c: q.get('c') ? b64d(q.get('c')) : null }; } catch (e) { return null; } }

/* ---------- badges ---------- */
function earn(id) {
  if (!id) return;
  const b = store.get('sivi.badges', mem.badges || []);
  if (!b.includes(id)) b.push(id);
  mem.badges = b; store.set('sivi.badges', b); paintBadges();
}
function paintBadges() {
  const b = store.get('sivi.badges', mem.badges || []);
  document.querySelectorAll('.badge[data-b]').forEach(el => el.classList.toggle('on', b.includes(el.dataset.b)));
}

/* ---------- build a task card ---------- */
function card(t) {
  const el = document.createElement('article');
  el.className = 'task' + (t.kind === 'mission' ? ' mission' : ''); el.id = 'task' + t.n;
  el.innerHTML = `<div class="thead"><span class="tnum">${t.bonus ? 'Bonus world' : t.kind === 'mission' ? 'Mission' : 'Task ' + t.n}</span><h3>${esc(t.title)}</h3><button class="btn launchb" data-a="launch" title="Open this task full screen (landscape on a phone)">🚀 Launch</button>${layoutBar()}<button class="btn lsound" data-sound>🔊<span> Sound on</span></button><button class="btn lfocus" data-a="focus" title="Switch between the code and Sivi's world">🌍<span> World</span></button><button class="btn lclose" data-a="close" aria-label="Close full screen" title="Close full screen (Esc)">✕<span> Close</span></button></div>
  <div class="tbody">
    <p><b>Goal:</b> ${t.goal}</p>${t.why ? `<p>${t.why}</p>` : ''}
    <div class="lab">
      <div class="ed"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Python code for ${esc(t.title)}"></textarea></div>
      <div class="view">
        <div class="cvw"><canvas class="cv" role="img" aria-label="Sivi's world"></canvas>
          <div class="zbar" role="group" aria-label="Zoom the world"><button class="zb" data-a="zin" aria-label="Zoom in">+</button><span class="zl">100%</span><button class="zb" data-a="zout" aria-label="Zoom out">−</button><button class="zb" data-a="zfit" aria-label="Fit the whole world" title="Fit the whole world">⤢</button><button class="zb" data-a="zfol" aria-pressed="false" aria-label="Follow Sivi" title="Follow Sivi">🎯</button><button class="zb z3" data-a="v3d" aria-pressed="false" title="Switch between the flat 2D board and the 3D world">3D</button></div><div class="load3">Building the 3D world…</div></div>
        <div class="ctrl">
          <button class="btn go" data-a="run" title="Run the whole program (Ctrl+Enter)">Run ▶</button>
          <button class="btn dbgb" data-a="debug" title="Run one line at a time, with an explanation of each step">🐞<span> Step through</span></button>
          <button class="btn" data-a="back" aria-label="Step back">◀<span> Back</span></button>
          <button class="btn" data-a="fwd" aria-label="Next step"><span>Next </span>▶|</button>
          <button class="btn" data-a="play">▶ Free run</button>
          <label>Speed <input type="range" min="0" max="3" step="1" value="1"></label>
          <span class="steplbl" style="font-size:13px;color:var(--mute)"></span>
        </div>
        <div class="explain" aria-live="polite"></div>
        <div class="state"></div>
        <div class="ctrl">
          <button class="btn" data-a="reset">Reset code</button>
          <button class="btn" data-a="copy">Copy</button>${t.bonus ? '<button class="btn" data-a="share" title="Copy a link that carries your program (nothing is uploaded)">🔗 Share link</button>' : ''}${t.solx ? '<button class="btn" data-a="pkey" title="Presenter: load the reference solution (needs the passphrase)" aria-label="Presenter key">🔑</button>' : ''}
          <button class="btn" data-a="launch">🚀 Launch</button>
          ${(t.worlds || []).length > 1 ? `<span class="wsel" role="group" aria-label="Choose the world">${t.worlds.map((w, i) => `<button class="btn wbtn${i ? '' : ' on'}" data-a="world" data-w="${i}">${esc(t.worldLabel || 'World')} ${i + 1}</button>`).join('')}</span>` : ''}
          ${t.disp ? '<label><input type="checkbox" data-a="disp" checked> Show displacement R</label>' : ''}
        </div>
        <div class="out" aria-live="polite"></div>
        <div class="status"></div>
      </div>
    </div>
    <details class="cwp"><summary>📘 Code words in this program: what each part means</summary><div class="cwl"></div></details>
    <div class="rot" role="dialog" aria-label="Turn your phone"><div><div class="rphone">📱</div><b>Turn your phone sideways</b><p>The lab works best in landscape: code on the left, Sivi's world on the right.</p><button class="btn" data-a="portrait">Stay in portrait</button></div></div>
    ${t.expected ? `<details><summary>Expected output</summary><pre>${esc(t.expected)}</pre></details>` : ''}
    ${t.try ? `<p class="q"><b>Change one thing:</b> ${t.try}</p>` : ''}
    ${t.q ? `<details><summary>Question: ${t.q}</summary><p>${t.a}</p></details>` : ''}
  </div>`;
  const c = { el, task: t, ta: $('textarea', el), pre: $('pre', el), cv: $('canvas', el), out: $('.out', el), status: $('.status', el),
    btnRun: $('[data-a=run]', el), btnPlay: $('[data-a=play]', el), speed: $('input[type=range]', el), stepLbl: $('.steplbl', el),
    spec: (t.worlds || [t.world])[0], showDisp: !!t.disp, fi: 0, bp: new Set(),
    ex: $('.explain', el), st: $('.state', el), view: $('.view', el), zv: { z: 1, px: 0, py: 0, follow: false } };
  zoomInput(c);
  $('.cvw', el).addEventListener('click', e => { if (c.layout === 'c' && el.classList.contains('launch') && !e.target.closest('.zbar')) setLayout(c, 'cw'); });
  if (window.ResizeObserver) { let rq = 0; new ResizeObserver(() => { if (!el.classList.contains('launch') || c.view3d || rq) return; rq = requestAnimationFrame(() => { rq = 0; redrawCard(c); }); }).observe($('.cvw', el)); }
  if (c.spec.hover || c.spec.nav || c.spec.signs) { const zb = c.el.querySelector('.zbar'); if (zb) zb.style.display = 'none'; }
  c.ex.innerHTML = 'Press <b>Run ▶</b> to run the whole program, or <b>🐞 Step through</b> to run it one line at a time with an explanation. Tap a line number to set a <b>breakpoint</b>: a free run pauses there.';
  c.ta.value = t.code; paint(c);
  c.ta.addEventListener('beforeinput', e => { if ((e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') && !c._edBusy) { e.preventDefault(); c._edBusy = true; edEnter(c.ta); c._edBusy = false; paint(c); } });
  c.ta.addEventListener('input', e => { if (e.data === ':' && !c._edBusy) { c._edBusy = true; edAlignElse(c.ta); c._edBusy = false; } paint(c); clearTimeout(c._cwT); c._cwT = setTimeout(() => paintWords(c), 400); });
  c.el.querySelector('.cwp').addEventListener('toggle', () => paintWords(c));
  codeKeys(c);
  c.ta.addEventListener('focus', () => { if (c.el.classList.contains('f-world') && !c.playing) setFocus(c, 'code'); });
  c.ta.addEventListener('click', e => {
    if (e.offsetX > 44) return;
    const cs = getComputedStyle(c.ta), lh = parseFloat(cs.lineHeight) || 22.4, pt = parseFloat(cs.paddingTop) || 12;
    const n = Math.floor((e.offsetY + c.ta.scrollTop - pt) / lh) + 1;
    if (n < 1 || n > c.ta.value.split('\n').length) return;
    c.bp.has(n) ? c.bp.delete(n) : c.bp.add(n); paint(c); if (c.frames) markLine(c, c.frames[c.fi].line);
  });
  c.ta.addEventListener('scroll', () => { c.pre.scrollTop = c.ta.scrollTop; c.pre.scrollLeft = c.ta.scrollLeft; });
  c.ta.addEventListener('keydown', e => {
    if (e.key === 'Tab') { e.preventDefault(); if (e.shiftKey) edShift(c.ta, -1); else if (c.ta.value.slice(c.ta.selectionStart, c.ta.selectionEnd).includes('\n')) edShift(c.ta, 1); else { const p = edLine(c.ta).prev.length; edInsert(c.ta, ' '.repeat(4 - p % 4)); } paint(c); return; }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(c); return; }
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.isComposing) { e.preventDefault(); edEnter(c.ta); paint(c); return; }
    if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && edBackspace(c.ta)) { e.preventDefault(); paint(c); return; }
    if (e.key === 'Escape' && el.classList.contains('launch')) closeLaunch(c);
  });
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    const k = a.dataset.a;
    if (['run', 'debug', 'play', 'back', 'fwd'].includes(k)) setFocus(c, 'world');
    if (k === 'focus') setFocus(c, c.el.classList.contains('f-world') ? 'code' : 'world');
    if (k === 'run') run(c);
    if (k === 'debug') run(c, true);
    if (k === 'play') { if (c.frames) play(c); else run(c); }
    if (k === 'back' && c.frames) { stopAnim(c); showFrame(c, c.fi - 1); }
    if (k === 'fwd') { if (!c.frames) { run(c, true); return; } stopAnim(c); stepTo(c, c.fi + 1); }
    if (k === 'reset') { stopAnim(c); c.ta.value = t.code; paint(c); c.frames = null; c.result = null; c.out.textContent = ''; c.status.className = 'status'; markLine(c); draw(c, 0, 1); }
    if (k === 'share') { const url = shareLink(t, c.ta.value); const done = () => { a.textContent = 'Link copied'; setTimeout(() => a.textContent = '🔗 Share link', 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, () => window.prompt('Copy this link:', url)); else window.prompt('Copy this link:', url); }
    if (k === 'pkey') { presenterKey(c, t); return; }
    if (k === 'pkload') { const i = c.el.querySelector('.pkey input[type=password]'); unlockSolution(c, t, i.value, c.el.querySelector('.pkey input[type=checkbox]').checked); return; }
    if (k === 'copy') { navigator.clipboard && navigator.clipboard.writeText(c.ta.value).then(() => { a.textContent = 'Copied'; setTimeout(() => a.textContent = 'Copy', 1200); }, () => {}); }
    if (k === 'world') { stopAnim(c); c.worldIx = +a.dataset.w; c.spec = (t.worlds || [t.world])[c.worldIx]; c.frames = null; c.result = null; c.status.className = 'status'; paintWorlds(c); markLine(c); draw(c, 0, 1); return; }
    if (k === 'layout') { setLayout(c, a.dataset.l); return; }
    if (k === 'launch') openLaunch(c);
    if (k === 'close') closeLaunch(c);
    if (k === 'portrait') { el.classList.add('portraitok'); setTimeout(() => redrawCard(c), 30); }
    if (k === 'v3d') toggle3D(c);
    if (c.view3d && c.w3 && ['zin', 'zout', 'zfit', 'zfol'].includes(k)) {
      if (k === 'zin') c.w3.zoom(1.4); if (k === 'zout') c.w3.zoom(1 / 1.4); if (k === 'zfit') c.w3.reset();
      if (k === 'zfol') { c.zv.follow = !c.zv.follow; c.w3.follow(c.zv.follow); } zoomUI(c); return;
    }
    if (k === 'zin') zoomBy(c, 1.4);
    if (k === 'zout') zoomBy(c, 1 / 1.4);
    if (k === 'zfit') { c.zv.z = 1; c.zv.px = c.zv.py = 0; c.zv.follow = false; zoomUI(c); redrawCard(c); }
    if (k === 'zfol') { c.zv.follow = !c.zv.follow; if (c.zv.follow && c.zv.z < 1.5) c.zv.z = 2; zoomUI(c); redrawCard(c); }
    if (k === 'disp') { c.showDisp = a.checked; c.frames ? showFrame(c, c.fi) : draw(c, 0, 1); }
  });
  c.out.innerHTML = '<span style="opacity:.6">(press Run: the output appears here)</span>';
  // a shared link (Sivi Playground): the program travels in the part of the address after #, which browsers never send to a server
  if (t.bonus) { const sh = readShare(); if (sh && sh.w === t.playId && sh.c) { c.ta.value = sh.c; paint(c); c.out.innerHTML = '<span style="opacity:.8">Program loaded from a shared link. Press Run.</span>'; } }
  return c;
}

/* ---------- zoom and pan the world ---------- */
function paintWorlds(c) { c.el.querySelectorAll('.wbtn').forEach(b => b.classList.toggle('on', +b.dataset.w === (c.worldIx || 0))); if (c.w3 && c.w3._spec !== c.spec) { c.w3._spec = c.spec; c.w3.rebuild(); } }
function redrawCard(c) { if (c.w3 && c.view3d) c.w3.resize(); if (c.raf) return; draw(c, c.frames ? c.fi : 0, 1); }
/* ---------- 2D / 3D ---------- */
async function toggle3D(c) {
  const b = $('[data-a=v3d]', c.el), w = $('.cvw', c.el);
  if (c._loading3) return;
  const show3 = on => { if (!c.w3) return; c.w3.renderer.domElement.style.display = on ? 'block' : 'none'; const m = w.querySelector('.msg3'); if (m && !on) m.style.display = 'none'; };
  if (c.view3d) { c.view3d = false; show3(false); w.classList.remove('is3d'); b.setAttribute('aria-pressed', 'false'); b.textContent = '3D'; zoomUI(c); redrawCard(c); return; }
  c._loading3 = true; w.classList.add('loading3');
  try {
    if (!c.w3) {
      const mod = await import(BASE + 'sivi-3d.js' + Q);
      c.w3 = await mod.create(c, w);
      c.on3dLost = () => recover3D(c);
      new ResizeObserver(() => c.view3d && c.w3.resize()).observe(w);
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => c.w3.rebuild());
    }
    c.view3d = true; show3(true); w.classList.add('is3d'); b.setAttribute('aria-pressed', 'true'); b.textContent = '2D';
    c.w3.follow(c.zv.follow); zoomUI(c); redrawCard(c); sfx('whoosh');
  } catch (e) {
    c.status.className = 'status no'; c.status.textContent = 'The 3D world could not load (it needs an internet connection the first time). The 2D board still works.';
  } finally { w.classList.remove('loading3'); c._loading3 = false; }
}
// The phone dropped the 3D view (out of graphics memory): rebuild it a moment later; after 3 drops stay in 2D and say so.
function recover3D(c) {
  if (c._recovering3) return; c._recovering3 = true; c._lost3 = (c._lost3 || 0) + 1;
  setTimeout(async () => {
    const was = c.view3d; try { if (c.w3) c.w3.dispose(); } catch (e) {} c.w3 = null; c.view3d = false;
    const w = $('.cvw', c.el), b = $('[data-a=v3d]', c.el); w.classList.remove('is3d'); b.setAttribute('aria-pressed', 'false'); b.textContent = '3D';
    c._recovering3 = false;
    if (c._lost3 > 3) { zoomUI(c); redrawCard(c); c.status.className = 'status'; c.status.textContent = 'The 3D view paused: this device ran short of graphics memory. The 2D board carries on; tap 3D to try again.'; c._lost3 = 0; return; }
    if (was) await toggle3D(c); else redrawCard(c);
  }, 700);
}
function zoomUI(c) {
  const z = c.zv; $('.zl', c.el).textContent = c.view3d ? '3D' : Math.round(z.z * 100) + '%';
  const f = $('[data-a=zfol]', c.el); f.setAttribute('aria-pressed', String(z.follow)); f.classList.toggle('on', z.follow);
  c.cv.classList.toggle('zoomed', z.z > 1.001);
}
// zoom about a point (sx, sy) on the canvas, so what is under the finger or the cursor stays put
function zoomBy(c, k, sx, sy) {
  const z = c.zv, W = c.cv.clientWidth, H = c.cv.clientHeight, nz = Math.max(1, Math.min(6, z.z * k));
  if (sx === undefined) { sx = W / 2; sy = H / 2; }
  const r = nz / z.z, cx = W / 2 + z.px, cy = H / 2 + z.py;
  z.px = sx - (sx - cx) * r - W / 2; z.py = sy - (sy - cy) * r - H / 2; z.z = nz;
  if (nz <= 1.001) { z.px = z.py = 0; z.follow = false; }
  zoomUI(c); redrawCard(c);
}
function zoomInput(c) {
  const cv = c.cv, pts = new Map(); let pinch = null, last = 0;
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('wheel', e => {
    if (!c.el.classList.contains('launch') && !e.ctrlKey) return;   // on the page the wheel scrolls; full screen it zooms
    e.preventDefault(); const [x, y] = pos(e); zoomBy(c, Math.exp(-e.deltaY * 0.0018), x, y);
  }, { passive: false });
  cv.addEventListener('pointerdown', e => {
    if (!c.el.classList.contains('launch') && e.pointerType === 'touch' && c.zv.z <= 1.001) return; // let the page scroll
    pts.set(e.pointerId, pos(e)); cv.setPointerCapture(e.pointerId);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: c.zv.z }; }
    const now = Date.now(); if (pts.size === 1 && now - last < 300) { $('[data-a=zfit]', c.el).click(); } last = now;
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; const p = pos(e), o = pts.get(e.pointerId); pts.set(e.pointerId, p);
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      zoomBy(c, (pinch.z * d / pinch.d) / c.zv.z, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    } else if (pts.size === 1 && c.zv.z > 1.001) {
      c.zv.px += p[0] - o[0]; c.zv.py += p[1] - o[1]; if (c.zv.follow) { c.zv.follow = false; zoomUI(c); } redrawCard(c);
    }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}


/* ---------- code keys: tap-to-insert commands on phones, so the system keyboard need not cover the code ---------- */
const BASE_KEYS = ['move()', 'turn_left()', 'pick_marker()', 'put_marker()'];
function codeKeys(c) {
  const bar = document.createElement('div'); bar.className = 'ckeys'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Code keys');
  $('.ed', c.el).after(bar);
  c.undo = [];
  const save = () => { c.undo.push([c.ta.value, c.ta.selectionStart]); if (c.undo.length > 60) c.undo.shift(); };
  const indentOf = () => { const v = c.ta.value, i = c.ta.selectionStart, ls = v.lastIndexOf('\n', i - 1) + 1, line = v.slice(ls, i); return (line.match(/^ */) || [''])[0]; };
  const lineStart = () => { const v = c.ta.value, i = c.ta.selectionStart; return v.lastIndexOf('\n', i - 1) + 1; };
  const put = (txt, selFrom, selTo) => { const a = c.ta.selectionStart, b = c.ta.selectionEnd; c.ta.setRangeText(txt, a, b, 'end'); if (selFrom !== undefined) c.ta.setSelectionRange(a + selFrom, a + selTo); paint(c); };
  const atLineStart = () => { const v = c.ta.value, i = c.ta.selectionStart; return /^\s*$/.test(v.slice(v.lastIndexOf('\n', i - 1) + 1, i)); };
  // on a def line (typing the name), a command or new line goes into the body below it
  const intoBody = () => { const v = c.ta.value, i = c.ta.selectionStart, ls = v.lastIndexOf('\n', i - 1) + 1, le = v.indexOf('\n', i), line = v.slice(ls, le < 0 ? v.length : le);
    if (!/^\s*def\s/.test(line)) return false; if (le < 0) { c.ta.setRangeText('\n' + (line.match(/^ */)[0]) + '    ', v.length, v.length, 'end'); return true; }
    const ne = v.indexOf('\n', le + 1), body = v.slice(le + 1, ne < 0 ? v.length : ne); const p = /^\s*$/.test(body) ? (ne < 0 ? v.length : ne) : le + 1 + (body.match(/^ */)[0].length);
    c.ta.setSelectionRange(p, p); return /^\s*$/.test(body); };
  const cmd = k => { save();
    if (!['in', 'out', 'bs', 'undo', 'type', 'def'].includes(k)) { const empty = intoBody(); if (empty && k === 'nl') { paint(c); return; } }
    if (k === 'nl') { c._edBusy = true; edEnter(c.ta); c._edBusy = false; paint(c); }
    else if (k === 'in') { const ls = lineStart(); c.ta.setRangeText('    ', ls, ls, 'end'); c.ta.setSelectionRange(c.ta.selectionStart, c.ta.selectionStart); paint(c); }
    else if (k === 'out') { const ls = lineStart(), v = c.ta.value; if (v.slice(ls, ls + 4) === '    ') { const p = c.ta.selectionStart; c.ta.setRangeText('', ls, ls + 4); c.ta.setSelectionRange(Math.max(ls, p - 4), Math.max(ls, p - 4)); paint(c); } }
    else if (k === 'bs') { const a = c.ta.selectionStart, b = c.ta.selectionEnd; if (a !== b) c.ta.setRangeText('', a, b, 'end'); else if (a > 0) { const n = c.ta.value.slice(Math.max(0, a - 4), a) === '    ' ? 4 : 1; c.ta.setRangeText('', a - n, a, 'end'); } paint(c); }
    else if (k === 'undo') { c.undo.pop(); const u = c.undo.pop(); if (u) { c.ta.value = u[0]; c.ta.setSelectionRange(u[1], u[1]); paint(c); } }
    else if (k === 'def') { const ind = atLineStart() ? '' : '\n' + indentOf(); put(ind + 'def name():\n' + indentOf() + '    ', ind.length + 4, ind.length + 8); }
    else if (k === 'type') { c.ta.setAttribute('inputmode', 'text'); c.typing = true; c.ta.blur(); setTimeout(() => c.ta.focus(), 30); return; }
    else { const pre = atLineStart() ? '' : '\n' + indentOf(); put(pre + k + '\n' + indentOf()); }
    c.ta.focus({ preventScroll: true });
  };
  const build = () => {
    const own = [...new Set([...c.ta.value.matchAll(/^\s*def\s+(\w+)\s*\(/gm)].map(m => m[1] + '()'))].filter(n => n !== 'name()');
    const keys = [...BASE_KEYS.map(k => [k, k, 'k']), ...own.map(k => [k, k, 'own']), ['def', 'def …():', 'kw'], ['nl', '↵', 'ed'], ['in', '⇥', 'ed'], ['out', '⇤', 'ed'], ['bs', '⌫', 'ed'], ['undo', '↶', 'ed'], ['type', '⌨ Type', 'ty']];
    bar.innerHTML = keys.map(([k, l, cl]) => `<button type="button" class="ck ${cl}" data-k="${esc(k)}">${esc(l)}</button>`).join('');
  };
  // keep the caret: buttons must not take focus from the code box
  bar.addEventListener('pointerdown', e => { if (e.target.closest('.ck')) e.preventDefault(); });
  bar.addEventListener('click', e => { const b = e.target.closest('.ck'); if (b) cmd(b.dataset.k); });
  c.ta.addEventListener('input', () => { clearTimeout(c._kb); c._kb = setTimeout(build, 300); });
  c.ta.addEventListener('blur', () => { if (c.typing) { setTimeout(() => { if (document.activeElement !== c.ta) { c.typing = false; setKeysMode(c); } }, 200); } });
  c.buildKeys = build; build();
}
// in compact Launch the code box opens no system keyboard (inputmode none) unless the learner taps ⌨ Type
function setKeysMode(c) {
  const on = c.el.classList.contains('launch') && c.el.classList.contains('compact') && touchDev && !c.typing;
  if (on) c.ta.setAttribute('inputmode', 'none'); else c.ta.removeAttribute('inputmode');
  if (c.buildKeys) c.buildKeys();
}
// the system keyboard is open when the visual viewport is much shorter than the window: give the code all the room
if (window.visualViewport) visualViewport.addEventListener('resize', () => {
  const kb = visualViewport.height < window.innerHeight * 0.72;
  (SIVI._cards || []).forEach(c => { if (c.el.classList.contains('launch')) { c.el.classList.toggle('kbd', kb); c.el.style.height = kb ? visualViewport.height + 'px' : ''; if (kb) setTimeout(() => { const ln = c.ta.value.slice(0, c.ta.selectionStart).split('\n').length, lh = parseFloat(getComputedStyle(c.ta).lineHeight) || 20; c.ta.scrollTop = Math.max(0, (ln - 3) * lh); }, 60); } });
});

/* ---------- Launch layouts (29-12-2026): choose what fills the screen, any time, without stopping the run ---------- */
// cw Code + World · ow Output + World · w World only · c Code only (the world shrinks to a small 2D picture, bottom right)
const LAYS = [
  ['cw', 'Code + World', 'Code', '<path d="M3.5 4.5h4M3.5 7h3M3.5 9.5h4"/><rect x="10" y="2.5" width="7.5" height="9" rx="1" class="f"/>'],
  ['ow', 'Output + World', 'Output', '<rect x="3" y="3" width="5" height="3" rx=".6"/><path d="M3.5 8.5h4M3.5 10.5h3"/><rect x="10" y="2.5" width="7.5" height="9" rx="1" class="f"/>'],
  ['w', 'World only', 'World', '<rect x="2.5" y="2.5" width="15" height="9" rx="1" class="f"/>'],
  ['c', 'Code only', 'Code', '<path d="M3.5 4.5h9M3.5 7h7M3.5 9.5h5"/><rect x="12" y="7.5" width="5.5" height="4" rx=".8" class="f"/>']];
const layStore = {
  get() { let v = null; try { v = localStorage.getItem('sivi.layout'); } catch (e) {} return LAYS.some(l => l[0] === v) ? v : 'cw'; },
  set(v) { try { localStorage.setItem('sivi.layout', v); } catch (e) { /* storage off: the choice lasts for this visit */ } }
};
function layoutBar() {
  return '<span class="llay" role="group" aria-label="Layout">' + LAYS.map(([k, name, short, ic], i) =>
    `<button type="button" class="lb" data-a="layout" data-l="${k}" aria-pressed="false" aria-label="${name}" title="${name} (Alt+${i + 1})"><svg viewBox="0 0 20 14" aria-hidden="true"><rect x=".75" y=".75" width="18.5" height="12.5" rx="2" class="o"/>${ic}</svg><span>${name}</span><span class="s">${short}</span></button>`).join('') + '</span>';
}
// the boxes whose scroll position a hidden layout would lose
function scrollBoxes(c) { return [c.ta, c.pre, $('.lside', c.el), c._bot, c.out, c.ex].filter(Boolean); }
function setLayout(c, l, quiet) {
  const el = c.el; if (!LAYS.some(x => x[0] === l)) l = 'cw';
  const sc = c._sc || (c._sc = new Map());
  scrollBoxes(c).forEach(e => { if (e.getClientRects().length) sc.set(e, [e.scrollTop, e.scrollLeft]); });
  if (document.activeElement === c.ta) c._taFocus = true; else if (c.layout === 'cw' || c.layout === 'c') c._taFocus = false;
  LAYS.forEach(x => el.classList.toggle('L-' + x[0], x[0] === l));
  const was = c.layout; c.layout = l;
  $$('.llay .lb', el).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.l === l)));
  // the small-screen code/world focus belongs to Code + World only
  if (l !== 'cw') el.classList.remove('f-code', 'f-world'); else applyCompact(c);
  // Code only: the mini world is always 2D (spares the graphics card); 3D comes back when you leave Code only
  if (l === 'c' && c.view3d) { c._was3d = true; toggle3D(c); }
  else if (l !== 'c' && c._was3d) { c._was3d = false; if (!c.view3d) toggle3D(c); }
  if (!quiet) layStore.set(l);
  if (c._mo) { c._mo.disconnect(); if (l === 'w') { [c.ex, c.out, c.status].forEach(e => c._mo.observe(e, { childList: true, subtree: true, characterData: true, attributes: e === c.status })); paintStrip(c); } }
  $('.cvw', el).title = l === 'c' ? 'Tap: back to Code + World (Alt+1)' : '';
  const after = () => {
    scrollBoxes(c).forEach(e => { const s = sc.get(e); if (s && e.getClientRects().length) { e.scrollTop = s[0]; e.scrollLeft = s[1]; } });
    if (c._taFocus && !touchDev && (l === 'cw' || l === 'c') && was && was !== l) c.ta.focus({ preventScroll: true });
    redrawCard(c);
  };
  requestAnimationFrame(after); setTimeout(() => redrawCard(c), 260);
  setKeysMode(c);
}
// Code + World: drag the bar between the two halves (double-click: back to 45/55; arrow keys work too)
function applySplit(c) { let p = 45; try { p = +localStorage.getItem('sivi.split') || 45; } catch (e) {} c._setW(p); }
function splitter(c) {
  const s = document.createElement('div'); s.className = 'lsplit'; s.tabIndex = 0;
  s.setAttribute('role', 'separator'); s.setAttribute('aria-orientation', 'vertical'); s.setAttribute('aria-valuemin', '25'); s.setAttribute('aria-valuemax', '70');
  s.setAttribute('aria-label', 'Share the screen between the code and the world'); s.title = 'Drag to resize · double-click: 45/55';
  const lab = () => $('.lab', c.el);
  const save = () => { try { localStorage.setItem('sivi.split', String(Math.round(c._lw))); } catch (e) {} redrawCard(c); };
  c._setW = p => { p = Math.max(25, Math.min(70, p)); c._lw = p; lab().style.setProperty('--lw', p.toFixed(1) + '%'); s.setAttribute('aria-valuenow', String(Math.round(p))); };
  let drag = false, raf = 0;
  s.addEventListener('pointerdown', e => { drag = true; s.setPointerCapture(e.pointerId); s.classList.add('on'); e.preventDefault(); });
  s.addEventListener('pointermove', e => { if (!drag) return; const r = lab().getBoundingClientRect(); c._setW((e.clientX - r.left) / r.width * 100); if (!raf) raf = requestAnimationFrame(() => { raf = 0; redrawCard(c); }); });
  const up = () => { if (!drag) return; drag = false; s.classList.remove('on'); save(); };
  s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  s.addEventListener('dblclick', () => { c._setW(45); save(); });
  s.addEventListener('keydown', e => { const d = e.key === 'ArrowLeft' ? -5 : e.key === 'ArrowRight' ? 5 : 0; if (d) { e.preventDefault(); c._setW(c._lw + d); save(); } });
  return s;
}
// World only: one line under the run buttons carries the latest explanation and the latest output line (tap it for Output + World)
function strip(c) {
  const s = document.createElement('button'); s.type = 'button'; s.className = 'lstrip'; s.title = 'Show the output and explanations (Alt+2)';
  s.innerHTML = '<span class="lsx"></span><span class="lso"></span>';
  s.addEventListener('click', () => setLayout(c, 'ow'));
  // watched only while World only is showing, so the other layouts pay nothing during a long run
  let q = 0; c._mo = new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; paintStrip(c); }); });
  return s;
}
function paintStrip(c) {
  const s = c._strip; if (!s) return;
  let x = ''; c.ex.childNodes.forEach(n => { if (n.nodeType === 1 && (n.matches('details, .gl'))) return; x += ' ' + n.textContent; });
  x = x.replace(/\s+/g, ' ').trim();
  const lines = c.out.textContent.split('\n').map(t => t.trim()).filter(Boolean), st = c.status.className;
  const ok = / ok/.test(st), no = / no/.test(st);
  const o = ok ? '✓ ' + (c.status.textContent.trim().split(/(?<=[.!✓])\s/)[0] || 'Passed') : no ? '✗ ' + (c.status.textContent.trim().split(/(?<=[.!])\s/)[0] || '') : lines.length ? '› ' + lines[lines.length - 1] : '';
  s.querySelector('.lsx').textContent = x; s.querySelector('.lso').textContent = o;
  s.classList.toggle('ok', ok); s.classList.toggle('no', no);
}

/* ---------- Launch: full screen, landscape on phones ---------- */
// small screens in Launch: one pane leads. Code focus = code big, world small; world focus = world big, a thin code strip on the left
const compactMQ = matchMedia('(max-width: 940px), (max-height: 540px)');
function setFocus(c, f) {
  const el = c.el; if (!el.classList.contains('launch') || !el.classList.contains('compact') || (c.layout && c.layout !== 'cw')) return;
  if (el.classList.contains('f-' + f)) return;
  el.classList.toggle('f-code', f === 'code'); el.classList.toggle('f-world', f === 'world');
  const b = $('.lfocus', el); if (b) b.innerHTML = f === 'code' ? '🌍<span> World</span>' : '&lt;/&gt;<span> Code</span>';
  setTimeout(() => { redrawCard(c); if (f === 'world') markLine(c, c.frames ? c.frames[c.fi].line : null); }, 40);
  setTimeout(() => redrawCard(c), 320);
}
function applyCompact(c) {
  const on = c.el.classList.contains('launch') && compactMQ.matches;
  c.el.classList.toggle('compact', on);
  if (on && c.layout && c.layout !== 'cw') { c.el.classList.remove('f-code', 'f-world'); return; }
  if (on && !c.el.classList.contains('f-world')) { c.el.classList.add('f-code'); const b = $('.lfocus', c.el); if (b) b.innerHTML = '🌍<span> World</span>'; }
  if (!on) c.el.classList.remove('f-code', 'f-world');
}
compactMQ.addEventListener('change', () => (SIVI._cards || []).forEach(c => { applyCompact(c); setKeysMode(c); redrawCard(c); }));
const touchDev = matchMedia('(pointer:coarse)').matches;
function placeLaunch(c, on) {
  const lab = $('.lab', c.el), ed = $('.ed', c.el), v = c.view;
  // the parts that move into the side panel: found once and remembered (looking them up again after a move found nothing and printed 'undefined')
  const keep = c._keep || (c._keep = [c.ex, c.st, $$('.ctrl', v)[1], c.out, c.status].filter(Boolean));
  if (on) {
    let side = $('.lside', c.el); if (!side) { side = document.createElement('div'); side.className = 'lside'; }
    const goal = $('.tbody > p', c.el); if (goal) side.append(goal);
    if (goal && !goal._t) { goal._t = 1; goal.addEventListener('click', () => goal.classList.toggle('open')); }
    const kb = $('.ckeys', c.el), bot = c._bot || (c._bot = Object.assign(document.createElement('div'), { className: 'lbot' }));
    bot.append(...keep); side.append(ed); if (kb) side.append(kb); side.append(bot); lab.prepend(side);
    side.after(c._split || (c._split = splitter(c))); $('.ctrl', v).after(c._strip || (c._strip = strip(c)));
  } else {
    const side = $('.lside', c.el); if (!side) return;
    const goal = $('.lside > p', c.el); if (goal) { goal.classList.remove('open'); $('.tbody', c.el).prepend(goal); }
    const kb = $('.ckeys', c.el); lab.prepend(ed); if (kb) ed.after(kb); v.append(...keep); side.remove();
    if (c._bot) c._bot.remove(); if (c._split) c._split.remove(); if (c._strip) c._strip.remove(); lab.style.removeProperty('--lw');
  }
}
function openLaunch(c) {
  const el = c.el; if (el.classList.contains('launch')) return;
  SIVI._cards && SIVI._cards.forEach(o => o !== c && o.el.classList.contains('launch') && closeLaunch(o));
  placeLaunch(c, true); el.classList.add('launch'); el.classList.remove('portraitok');
  applySplit(c); setLayout(c, layStore.get(), true); applyCompact(c); setKeysMode(c);
  document.documentElement.classList.add('sivi-open'); c.cv.style.height = '';
  c._fs = false;
  if (el.requestFullscreen && !document.fullscreenElement) {
    el.requestFullscreen({ navigationUI: 'hide' }).then(() => {
      c._fs = true;
      if (touchDev && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    }).catch(() => {});
  }
  sfx('whoosh');
  setTimeout(() => { redrawCard(c); if (!touchDev) c.ta.focus({ preventScroll: true }); }, 60);   // no keyboard pop-up on phones
  setTimeout(() => redrawCard(c), 400);   // after the rotation settles
}
function closeLaunch(c) {
  const el = c.el; if (!el.classList.contains('launch')) return;
  el.classList.remove('launch', 'portraitok', 'compact', 'f-code', 'f-world', 'kbd', ...LAYS.map(l => 'L-' + l[0])); el.style.height = ''; c.typing = false; placeLaunch(c, false); setKeysMode(c);
  c.layout = null; if (c._mo) c._mo.disconnect(); if (c._was3d) { c._was3d = false; if (!c.view3d) toggle3D(c); }
  document.documentElement.classList.remove('sivi-open');
  try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {}
  if (document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
  c.zv.z = 1; c.zv.px = c.zv.py = 0; c.zv.follow = false; zoomUI(c);
  setTimeout(() => { redrawCard(c); el.scrollIntoView({ block: 'start' }); }, 60);
}
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) return;
  (SIVI._cards || []).forEach(c => { if (c._fs && c.el.classList.contains('launch')) { c._fs = false; closeLaunch(c); } });
});
document.addEventListener('keydown', e => {
  const c = (SIVI._cards || []).find(o => o.el.classList.contains('launch')); if (!c) return;
  if (e.key === 'Escape') { closeLaunch(c); return; }
  if (e.altKey && !e.ctrlKey && !e.metaKey && /^(Digit|Numpad)[1-4]$/.test(e.code)) { e.preventDefault(); setLayout(c, LAYS[+e.code.slice(-1) - 1][0]); return; }
  if (e.target === c.ta) return;
  if (e.key === '+' || e.key === '=') zoomBy(c, 1.4);
  if (e.key === '-') zoomBy(c, 1 / 1.4);
  if (e.key === '0') $('[data-a=zfit]', c.el).click();
});

window.SIVI = {
  init(lesson) {
    const box = document.getElementById('taskbox') || document.getElementById('tasks');
    const cards = [];
    for (const t of lesson.tasks) { const c = card(t); (t.kind === 'mission' ? document.getElementById('missionbox') || document.getElementById('mission') || box : box).appendChild(c.el); cards.push(c); }
    const redraw = () => cards.forEach(c => c.frames ? showFrame(c, c.fi) : draw(c, 0, 1));
    redraw();
    window.addEventListener('resize', () => { clearTimeout(window._sr); window._sr = setTimeout(redraw, 120); });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
    paintBadges();
    document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', () => setSound(!sound.on)));
    setSound(sound.on);
    window.SIVI._cards = cards;
  },
  earn, paintBadges, getPy, sfx, setSound, fxAt, beamAt, readShare, codeLines,
  // filming hooks: draw step i at fraction t and highlight its code line (used to record the videos frame by frame)
  film(c, i, t) { const f = c.frames[i]; if (t >= 1) showFrame(c, i); else { draw(c, i, t, f.a === 'bump' ? t + 0.0001 : 0); markLine(c, f.line, f.a === 'bump' ? 'err' : 'cur'); } }
};
})();
