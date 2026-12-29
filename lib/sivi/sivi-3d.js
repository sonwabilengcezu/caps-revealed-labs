/* Launchpad with Sivi: the 3D world (SVD STEM Institute, CAPS Revealed, 28-12-2026).
   Loaded only when a learner presses "3D". Draws the same frames as the 2D board: same grid (1 block = 1 m),
   same walls, parcels, path, displacement arrow and robot state. Three.js core only (no add-ons). */
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
let T = null;
async function three() { if (!T) T = await import(THREE_URL); return T; }

const COL = { svd: 0x1a1aa3, navy: 0x13203a, gold: 0xf2b632, red: 0xc0392b, blue: 0x1f6fb2, green: 0x1d8a4e };

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function label(text, opt = {}) {
  const fs = opt.size || 64, pad = 18;
  const m = document.createElement('canvas').getContext('2d'); m.font = `700 ${fs}px Inter,system-ui,sans-serif`;
  const w = Math.ceil(m.measureText(text).width) + pad * 2, h = fs + pad * 1.4;
  const tex = canvasTex(w, h, (g) => {
    if (opt.bg) { g.fillStyle = opt.bg; g.beginPath(); g.roundRect(0, 0, w, h, h * 0.3); g.fill(); }
    g.font = `700 ${fs}px Inter,system-ui,sans-serif`; g.fillStyle = opt.color || '#13203a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2);
  });
  const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: opt.depthTest !== false, transparent: true }));
  const k = (opt.h || 0.32) / h; sp.scale.set(w * k, h * k, 1); return sp;
}
function roundedBox(w, h, d, r, mat) {
  const s = new T.Shape(), x = -w / 2 + r, y = -d / 2 + r, ww = w - 2 * r, dd = d - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + ww, y - r); s.quadraticCurveTo(x + ww + r, y - r, x + ww + r, y);
  s.lineTo(x + ww + r, y + dd); s.quadraticCurveTo(x + ww + r, y + dd + r, x + ww, y + dd + r);
  s.lineTo(x, y + dd + r); s.quadraticCurveTo(x - r, y + dd + r, x - r, y + dd); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const bev = Math.min(r, h * 0.3);
  const g = new T.ExtrudeGeometry(s, { depth: h - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 3, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, bev, 0);
  const mesh = new T.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
}

function makeSivi() {
  const g = new T.Group();
  const body = roundedBox(0.6, 0.34, 0.54, 0.1, new T.MeshStandardMaterial({ color: COL.svd, roughness: 0.35, metalness: 0.15 }));
  body.position.y = 0.12; g.add(body);
  // top shell, a lighter lid
  const lid = roundedBox(0.46, 0.06, 0.42, 0.08, new T.MeshStandardMaterial({ color: 0x3434c8, roughness: 0.3 }));
  lid.position.y = 0.46; g.add(lid);
  // gold visor with two eyes, at the front (+x)
  const visor = roundedBox(0.08, 0.2, 0.38, 0.03, new T.MeshStandardMaterial({ color: COL.gold, roughness: 0.25, metalness: 0.3, emissive: 0x3a2800 }));
  visor.position.set(0.29, 0.2, 0); g.add(visor);
  const eyeM = new T.MeshStandardMaterial({ color: COL.navy, roughness: 0.2 });
  for (const z of [-0.09, 0.09]) { const e = new T.Mesh(new T.SphereGeometry(0.035, 16, 12), eyeM); e.position.set(0.335, 0.3, z); g.add(e); }
  // wheels
  const wheels = [];
  const tyre = new T.MeshStandardMaterial({ color: 0x1b1f2a, roughness: 0.8 }), hub = new T.MeshStandardMaterial({ color: 0xc9d2e3, roughness: 0.4, metalness: 0.6 });
  for (const [x, z] of [[0.17, 0.3], [-0.17, 0.3], [0.17, -0.3], [-0.17, -0.3]]) {
    const w = new T.Group();
    const t = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.08, 24), tyre); t.rotation.x = Math.PI / 2; t.castShadow = true; w.add(t);
    const h = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.085, 6), hub); h.rotation.x = Math.PI / 2; w.add(h);
    w.position.set(x, 0.11, z); g.add(w); wheels.push(w);
  }
  // antenna with a light
  const mast = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.22, 8), hub); mast.position.set(-0.14, 0.6, 0); g.add(mast);
  const bulbM = new T.MeshStandardMaterial({ color: 0x7cc4ff, emissive: 0x2a6fb0, emissiveIntensity: 1.2 });
  const bulb = new T.Mesh(new T.SphereGeometry(0.045, 16, 12), bulbM); bulb.position.set(-0.14, 0.72, 0); g.add(bulb);
  // the bag: a little crate on the back that fills with parcels
  const bagG = new T.Group(); bagG.position.set(-0.16, 0.49, 0); g.add(bagG);
  g.userData = { wheels, bulbM, bagG, roll: 0 };
  return g;
}
// Shared GPU resources (29-12-2026, phone fix): parcels reuse one geometry and one material set; KEEP marks what must not be freed.
const KEEP = new WeakSet();
let PARCEL = null;
function makeParcel(tex) {
  if (!PARCEL) {
    const m = [new T.MeshStandardMaterial({ color: 0xc8955a, roughness: 0.85 }), new T.MeshStandardMaterial({ color: 0xc8955a, roughness: 0.85 }),
      new T.MeshStandardMaterial({ map: tex, roughness: 0.8 }), new T.MeshStandardMaterial({ color: 0xb4824a, roughness: 0.9 }),
      new T.MeshStandardMaterial({ color: 0xbd8b52, roughness: 0.85 }), new T.MeshStandardMaterial({ color: 0xbd8b52, roughness: 0.85 })];
    const g = new T.BoxGeometry(0.34, 0.25, 0.34); PARCEL = { g, m }; KEEP.add(g); KEEP.add(tex); m.forEach(x => KEEP.add(x));
  }
  const b = new T.Mesh(PARCEL.g, PARCEL.m); b.castShadow = true; b.receiveShadow = true; return b;
}
// Pools (29-12-2026): like a game, every moving thing is built once and then only moved, shown or hidden.
// get(key, make): the n-th object of that kind this frame (made the first time only); end(): hide what was not used.
class Pool {
  constructor(g) { this.g = g; this.items = new Map(); this.used = new Map(); this.labels = new Map(); this.lused = new Set(); }
  begin() { this.used.clear(); this.lused.clear(); }
  get(key, make) {
    let arr = this.items.get(key); if (!arr) { arr = []; this.items.set(key, arr); }
    const n = this.used.get(key) || 0; this.used.set(key, n + 1);
    let o = arr[n]; if (!o) { o = make(); arr.push(o); this.g.add(o); }
    o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); return o;
  }
  label(text, opt) {   // one sprite per distinct text, kept and reused; old unused ones freed past 120
    const k = text + '|' + JSON.stringify(opt); let l = this.labels.get(k);
    if (!l) { l = label(text, opt); this.labels.set(k, l); this.g.add(l); }
    l.visible = true; this.lused.add(k); return l;
  }
  end() {
    for (const [k, arr] of this.items) { const n = this.used.get(k) || 0; for (let i = n; i < arr.length; i++) arr[i].visible = false; }
    for (const [k, l] of this.labels) if (!this.lused.has(k)) l.visible = false;
    if (this.labels.size > 120) for (const [k, l] of [...this.labels]) { if (this.lused.has(k)) continue; this.g.remove(l); l.material.map.dispose(); l.material.dispose(); this.labels.delete(k); if (this.labels.size <= 80) break; }
  }
}
// Remove a group's children and free their GPU memory (geometries, materials, label textures), except shared ones.
function wipe(g) {
  g.traverse(o => {
    if (o === g) return;
    if (o.geometry && !KEEP.has(o.geometry)) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    for (const m of ms) { if (!m || KEEP.has(m)) continue; if (m.map && !KEEP.has(m.map)) m.map.dispose(); m.dispose(); }
  });
  g.clear();
}

export async function create(card, host) {
  await three();
  const dark = () => { const d = document.documentElement.dataset.theme; return d === 'dark' || (d !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); };
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const cv = renderer.domElement; cv.className = 'cv3'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', "Sivi's world in 3D");
  host.appendChild(cv);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; if (card.on3dLost) card.on3dLost(); }, false);
  cv.addEventListener('webglcontextrestored', () => { try { PARCEL = null; build(); api.resize(); api.render(); } catch (err) { console.warn(err); } }, false);
  const msg = document.createElement('div'); msg.className = 'msg3'; host.appendChild(msg);

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(42, 1, 0.1, 200);
  const hemi = new T.HemisphereLight(0xdbe9ff, 0x6b5a3a, 1.1); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff1d6, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; scene.add(sun, sun.target);

  const world = new T.Group(); scene.add(world);
  let spec = null, cols = 0, rows = 0;
  const parcelTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c8955a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 60; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 8); g.fillStyle = '#e9d9a8'; g.fillRect(w * 0.43, 0, w * 0.14, h); g.fillRect(0, h * 0.43, w, h * 0.14); g.strokeStyle = 'rgba(90,60,30,.5)'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); });
  const sivi = makeSivi(); sivi.scale.setScalar(1.3); scene.add(sivi);
  const parcels = new T.Group(); scene.add(parcels);
  const fx = new T.Group(); scene.add(fx);
  const gad = new T.Group(); scene.add(gad);       // Sivi Playground gadgets that change from frame to frame
  const statics = {};
  const trailG = new T.BoxGeometry(1, 0.02, 0.07), trailM = new T.MeshStandardMaterial({ color: COL.blue, transparent: true, opacity: 0.75 }); KEEP.add(trailG); KEEP.add(trailM);
  const arrowM = new T.MeshStandardMaterial({ color: COL.red, emissive: 0x501010 }); KEEP.add(arrowM);
  const PB = new Pool(sivi.userData.bagG), PP = new Pool(parcels), PF = new Pool(fx), PG = new Pool(gad);
  // world coordinates: avenue x -> +X, street y -> -Z (so north is away from the default camera)
  const W = (x) => x - (cols + 1) / 2, Z = (y) => (rows + 1) / 2 - y;
  const ANG = { east: 0, north: Math.PI / 2, west: Math.PI, south: -Math.PI / 2 };

  function build() {
    spec = card.spec; cols = spec.cols; rows = spec.rows;
    world.clear();
    const dk = dark();
    scene.background = new T.Color(dk ? 0x0d1424 : 0xcfe4f7);
    scene.fog = new T.Fog(dk ? 0x0d1424 : 0xcfe4f7, 18 + Math.max(cols, rows), 45 + Math.max(cols, rows) * 2);
    hemi.intensity = dk ? 0.6 : 1.1; sun.intensity = dk ? 1.4 : 2.2;
    // ground around the board
    const ground = new T.Mesh(new T.CircleGeometry(60, 48), new T.MeshStandardMaterial({ color: dk ? 0x1b2a22 : 0x9cc58a, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; world.add(ground);
    // the board: a tiled plaza with grout lines, 1 tile = 1 m
    const tex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = dk ? '#2a3448' : '#f3efe4'; g.fillRect(0, 0, w, h);
      const n = 60; for (let i = 0; i < n; i++) { g.fillStyle = dk ? 'rgba(255,255,255,.025)' : 'rgba(120,100,60,.05)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 18, 0, 7); g.fill(); }
      g.strokeStyle = dk ? '#1a2234' : '#cfc6b0'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
    });
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(cols, rows);
    const board = new T.Mesh(new T.BoxGeometry(cols, 0.12, rows), [null, null, new T.MeshStandardMaterial({ map: tex, roughness: 0.9 }), null, null, null].map(m => m || new T.MeshStandardMaterial({ color: dk ? 0x1a2234 : 0xb9ad93, roughness: 0.9 })));
    board.position.y = -0.06; board.receiveShadow = true; world.add(board);
    // carpet cells: a slightly raised woven mat
    const carpetTex = canvasTex(64, 64, (g2, w2, h2) => { g2.fillStyle = dk ? '#5a2a22' : '#b5654d'; g2.fillRect(0, 0, w2, h2); g2.strokeStyle = 'rgba(0,0,0,.16)'; for (let u = 2; u < w2; u += 5) { g2.beginPath(); g2.moveTo(u, 0); g2.lineTo(u, h2); g2.stroke(); } });
    for (const k in (spec.floors || {})) { if (spec.floors[k] !== 'carpet') continue; const [fx, fy] = k.split(',').map(Number);
      const m = new T.Mesh(new T.BoxGeometry(0.98, 0.025, 0.98), new T.MeshStandardMaterial({ map: carpetTex, roughness: 1 })); m.position.set(W(fx), 0.012, Z(fy)); m.receiveShadow = true; world.add(m); }
    // foundation pads (Sivi Playground, Arch Builder): a low grey concrete slab under a pier
    for (const k in (spec.floors || {})) { if (spec.floors[k] !== 'pad') continue; const [fx, fy] = k.split(',').map(Number);
      const m = new T.Mesh(new T.BoxGeometry(0.86, 0.05, 0.86), new T.MeshStandardMaterial({ color: dk ? 0x6b7180 : 0xa3a7ad, roughness: 0.95 })); m.position.set(W(fx), 0.025, Z(fy)); m.castShadow = m.receiveShadow = true; world.add(m); }
    // ---- Sivi Playground gadgets (bonus worlds) ----
    // footbridge: planks over a strip of river, with its load sign
    let firstB = null;
    for (const k in (spec.floors || {})) { if (spec.floors[k] !== 'bridge') continue; const [bx, by] = k.split(',').map(Number); if (!firstB || bx < firstB[0]) firstB = [bx, by];
      const wtr = new T.Mesh(new T.BoxGeometry(1.0, 0.02, 1.6), new T.MeshStandardMaterial({ color: dk ? 0x1d3f63 : 0x5aa6dc, roughness: 0.3, metalness: 0.1 })); wtr.position.set(W(bx), 0.005, Z(by)); world.add(wtr);
      for (let u = 0; u < 5; u++) { const pl = new T.Mesh(new T.BoxGeometry(0.16, 0.05, 0.8), new T.MeshStandardMaterial({ color: 0xa8784a, roughness: 0.9 })); pl.position.set(W(bx) - 0.4 + u * 0.2, 0.06, Z(by)); pl.castShadow = pl.receiveShadow = true; world.add(pl); }
      for (const dz of [-0.42, 0.42]) { const rl = new T.Mesh(new T.BoxGeometry(1.0, 0.04, 0.04), new T.MeshStandardMaterial({ color: 0x6b4a2e })); rl.position.set(W(bx), 0.32, Z(by) + dz); world.add(rl);
        const po = new T.Mesh(new T.BoxGeometry(0.05, 0.3, 0.05), new T.MeshStandardMaterial({ color: 0x6b4a2e })); po.position.set(W(bx) - 0.45, 0.17, Z(by) + dz); world.add(po); } }
    if (firstB && spec.bridge_N) { const l = label(`max ${spec.bridge_N} N`, { bg: '#fff8e0', color: '#13203a', h: 0.3 }); l.position.set(W(firstB[0]) - 0.55, 0.75, Z(firstB[1])); world.add(l); }
    // clinic pads
    for (const k of (spec.pads || [])) { const [x, y] = k.split(',').map(Number); const pd = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.03, 32), new T.MeshStandardMaterial({ color: 0xe8ecf4, roughness: 0.8 })); pd.position.set(W(x), 0.015, Z(y)); pd.name = 'pad' + x; world.add(pd);
      const l = label('H', { color: '#13203a', h: 0.36 }); l.position.set(W(x), 0.25, Z(y)); world.add(l); }
    // laser emitter and the receiver tower
    if (spec.mirrors) { const [lx, ly] = spec.laser; const em = new T.Mesh(new T.BoxGeometry(0.34, 0.3, 0.3), new T.MeshStandardMaterial({ color: COL.red, roughness: 0.4 })); em.position.set(W(lx), 0.35, Z(ly)); em.castShadow = true; world.add(em);
      const [rx, ry] = spec.receiver; const tw = new T.Mesh(new T.CylinderGeometry(0.12, 0.18, 0.7, 20), new T.MeshStandardMaterial({ color: 0xc9d2e3, roughness: 0.5, metalness: 0.3 })); tw.position.set(W(rx), 0.35, Z(ry)); tw.castShadow = true; world.add(tw);
      statics.recTop = new T.Mesh(new T.SphereGeometry(0.16, 20, 14), new T.MeshStandardMaterial({ color: 0x56607a, emissive: 0x000000 })); statics.recTop.position.set(W(rx), 0.76, Z(ry)); world.add(statics.recTop); }
    // ramps (Lesson 4): a low wedge rising uphill, with the angle on a label (shape shown, height not to scale)
    for (const k in (spec.ramps || {})) { const [fx, fy] = k.split(',').map(Number), [ang, dir] = spec.ramps[k], hgt = 0.06 + 0.22 * Math.min(1, ang / 45);
      const sh = new T.Shape(); sh.moveTo(-0.49, 0); sh.lineTo(0.49, 0); sh.lineTo(0.49, hgt); sh.lineTo(-0.49, 0.02);
      const geo = new T.ExtrudeGeometry(sh, { depth: 0.96, bevelEnabled: false }); geo.translate(0, 0, -0.48);
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: ang > 30 ? (dk ? 0x7a2e2a : 0xd98a7a) : (dk ? 0x56607a : 0xa89c80), roughness: 0.8 }));
      m.rotation.y = { east: 0, north: Math.PI / 2, west: Math.PI, south: -Math.PI / 2 }[dir]; m.position.set(W(fx), 0, Z(fy)); m.castShadow = m.receiveShadow = true; world.add(m);
      const l = label(`${ang}°`, { color: dk ? '#ffffff' : '#13203a', h: 0.34 }); l.position.set(W(fx), hgt + 0.25, Z(fy)); world.add(l); }
    // loading dock (Lesson 5): a gold strip on the floor, the last spec.dock metres before the east wall
    if (spec.dock) { const m = new T.Mesh(new T.PlaneGeometry(spec.dock, 0.96), new T.MeshStandardMaterial({ color: 0xf2b632, transparent: true, opacity: 0.45, roughness: 0.9 }));
      m.rotation.x = -Math.PI / 2; m.position.set(W(spec.cols + 0.5 - spec.dock / 2), 0.012, Z(1)); world.add(m);
      const l = label('DOCK', { color: dk ? '#f2b632' : '#8a5a00', h: 0.26 }); l.position.set(W(spec.cols + 0.5 - spec.dock / 2), 0.3, Z(1)); world.add(l); }
    // labels: avenues along the south edge, streets along the west edge
    for (let x = 1; x <= cols; x++) { const l = label(String(x), { color: dk ? '#c9d2e3' : '#13203a', h: 0.42 }); l.position.set(W(x), 0.12, Z(0.3)); world.add(l); }
    for (let y = 1; y <= rows; y++) { const l = label(String(y), { color: dk ? '#c9d2e3' : '#13203a', h: 0.42 }); l.position.set(W(0.28), 0.12, Z(y)); world.add(l); }
    const ax = label('x (east) →', { color: dk ? '#9aa6bb' : '#5b667a', h: 0.32 }); ax.position.set(W(cols) - 0.4, 0.12, Z(-0.25)); world.add(ax);
    const ay = label('y (north) ↑', { color: dk ? '#9aa6bb' : '#5b667a', h: 0.32 }); ay.position.set(W(-0.35), 0.12, Z(rows) - 0.2); world.add(ay);
    // walls: brick, as in the 2D board (outer frame + inner walls)
    const brick = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#8f3b2a'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = -1; c < 5; c++) { g.fillStyle = ['#a9472f', '#b5533a', '#9c4230'][(r * 7 + c * 3 + 9) % 3]; g.fillRect(c * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); } });
    brick.wrapS = brick.wrapT = T.RepeatWrapping;
    const wallM = (len) => { const t = brick.clone(); t.needsUpdate = true; t.repeat.set(len, 1); return [new T.MeshStandardMaterial({ map: t, roughness: 0.9 }), new T.MeshStandardMaterial({ map: t, roughness: 0.9 }), new T.MeshStandardMaterial({ color: 0xd9cbb5, roughness: 0.8 }), new T.MeshStandardMaterial({ color: 0x7c3324 }), new T.MeshStandardMaterial({ map: t, roughness: 0.9 }), new T.MeshStandardMaterial({ map: t, roughness: 0.9 })]; };
    const wall = (x0, z0, x1, z1, hgt = 0.5, th = 0.12) => {
      const lx = Math.abs(x1 - x0) || th, lz = Math.abs(z1 - z0) || th;
      // see-through walls (presenter, 28-12-2026): the bricks stay readable, but Sivi, the floor and the ramps behind them show; the top edge stays solid
      const mats = wallM(Math.max(lx, lz)).map((mt, k) => { mt.transparent = true; mt.opacity = k === 2 ? 0.9 : 0.42; mt.depthWrite = k === 2; return mt; });
      const m = new T.Mesh(new T.BoxGeometry(lx + (lz === th ? th : 0), hgt, lz + (lx === th ? th : 0)), mats);
      m.position.set((x0 + x1) / 2, hgt / 2, (z0 + z1) / 2); m.castShadow = false; m.receiveShadow = true; m.renderOrder = 2; world.add(m);
    };
    const xl = W(0.5), xr = W(cols + 0.5), zt = Z(rows + 0.5), zb = Z(0.5);
    wall(xl, zt, xr, zt, 0.35); wall(xl, zb, xr, zb, 0.35); wall(xl, zt, xl, zb, 0.35); wall(xr, zt, xr, zb, 0.35);
    for (const [x, y, side] of spec.walls || []) {
      const cx = W(x), cz = Z(y), h = 0.5;
      if (side === 'east') wall(cx + h, cz - h, cx + h, cz + h); if (side === 'west') wall(cx - h, cz - h, cx - h, cz + h);
      if (side === 'north') wall(cx - h, cz - h, cx + h, cz - h); if (side === 'south') wall(cx - h, cz + h, cx + h, cz + h);
    }
    // the target: a green delivery pad with a small house sign
    if (card.task.target) {
      const [tx, ty] = card.task.target;
      const pad = new T.Mesh(new T.RingGeometry(0.3, 0.44, 40), new T.MeshStandardMaterial({ color: COL.green, emissive: COL.green, emissiveIntensity: 0.35, side: T.DoubleSide }));
      pad.rotation.x = -Math.PI / 2; pad.position.set(W(tx), 0.012, Z(ty)); pad.userData.pulse = true; world.add(pad);
      const house = new T.Group();
      const hb = new T.Mesh(new T.BoxGeometry(0.22, 0.18, 0.2), new T.MeshStandardMaterial({ color: 0xf4efe6 })); hb.position.y = 0.09; hb.castShadow = true;
      const roof = new T.Mesh(new T.ConeGeometry(0.19, 0.14, 4), new T.MeshStandardMaterial({ color: COL.red })); roof.position.y = 0.25; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      const door = new T.Mesh(new T.BoxGeometry(0.01, 0.1, 0.06), new T.MeshStandardMaterial({ color: COL.navy })); door.position.set(0.111, 0.05, 0);
      house.add(hb, roof, door); house.scale.setScalar(1.5); house.position.set(W(tx) + 0.3, 0, Z(ty) - 0.3); world.add(house);
    }
    // trees and a few rocks around the board, placed the same way every time
    let seed = cols * 31 + rows * 17; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const leaf = new T.MeshStandardMaterial({ color: dk ? 0x24543a : 0x3f8a4f, roughness: 0.9 }), trunk = new T.MeshStandardMaterial({ color: 0x6b4a2e });
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2, r = Math.max(cols, rows) * 0.62 + 1.2 + rnd() * 3.5;
      const tr = new T.Group(); const t = new T.Mesh(new T.CylinderGeometry(0.06, 0.09, 0.5, 8), trunk); t.position.y = 0.25;
      const c = new T.Mesh(new T.IcosahedronGeometry(0.38 + rnd() * 0.25, 0), leaf); c.position.y = 0.75; c.castShadow = true; t.castShadow = true;
      tr.add(t, c); tr.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * (rows / cols * 0.6 + 0.6)); tr.rotation.y = rnd() * 6; world.add(tr);
    }
    // sun and shadow box sized to the board
    const R = Math.max(cols, rows);
    sun.position.set(-R * 0.6, R * 1.4, R * 0.9); sun.target.position.set(0, 0, 0);
    const sc = sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 0.5; sc.far = R * 5; sc.updateProjectionMatrix();
    resetView();
  }

  // ---- camera: orbit, dolly, pan; follow Sivi ----
  const view = { theta: -Math.PI / 2 - 0.35, phi: 0.95, dist: 10, tx: 0, tz: 0, follow: false };
  function fitDist() {
    const v = T.MathUtils.degToRad(cam.fov) / 2, h = Math.atan(Math.tan(v) * (cam.aspect || 1.6));
    const dh = (cols / 2 + 0.9) / Math.tan(h), dv = ((rows / 2 + 0.9) * Math.cos(0.92) + 0.5) / Math.tan(v);
    return Math.max(dh, dv) * 1.16 + 0.8;
  }
  function resetView() { view.theta = -Math.PI / 2 - 0.3; view.phi = 0.92; view.dist = fitDist(); view.tx = 0; view.tz = 0.15;
    // a drone or a water jet rises above the board: look from lower down and further back so the height is in view
    if (spec && (spec.drone || spec.fires)) { const h = spec.drone ? spec.drone.h + 0.5 : 2.6, v = T.MathUtils.degToRad(cam.fov) / 2, hh = Math.atan(Math.tan(v) * (cam.aspect || 1.6));
      view.theta = -Math.PI / 2 - 0.12; view.phi = 1.3; view.ty = h * 0.45; view.dist = Math.max((cols / 2 + 0.6) / Math.tan(hh), (h * 0.55 + 0.6) / Math.tan(v)) * 1.05 + rows * 0.5; } else view.ty = 0; }
  function place(target) {
    if (view.follow && target) { view.tx += (target.x - view.tx) * 0.25; view.tz += (target.z - view.tz) * 0.25; }
    const { theta, phi, dist } = view;
    cam.position.set(view.tx + dist * Math.sin(phi) * Math.cos(theta), dist * Math.cos(phi), view.tz - dist * Math.sin(phi) * Math.sin(theta));
    cam.position.y += view.ty || 0; cam.lookAt(view.tx, view.ty || 0, view.tz);
  }
  const pts = new Map(); let pinch = null;
  cv.addEventListener('pointerdown', e => { if (!card.el.classList.contains('launch') && e.pointerType === 'touch') return; pts.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), dist: view.dist, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; } });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; const o = pts.get(e.pointerId), p = [e.clientX, e.clientY]; pts.set(e.pointerId, p);
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); view.dist = clampD(pinch.dist * pinch.d / d);
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; panBy(mx - pinch.mx, my - pinch.my); pinch.mx = mx; pinch.my = my;
    } else if (pts.size === 1) {
      if (e.shiftKey || e.buttons === 2) panBy(p[0] - o[0], p[1] - o[1]);
      else { view.theta -= (p[0] - o[0]) * 0.008; view.phi = Math.max(0.18, Math.min(1.45, view.phi - (p[1] - o[1]) * 0.006)); }
    }
    api.render();
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { if (!card.el.classList.contains('launch') && !e.ctrlKey) return; e.preventDefault(); view.dist = clampD(view.dist * Math.exp(e.deltaY * 0.0012)); api.render(); }, { passive: false });
  const clampD = (d) => Math.max(2.2, Math.min(Math.max(cols, rows) * 3 + 6, d));
  function panBy(dx, dy) { pan2(dx, dy, view.dist / (cv.clientHeight || 400) * 0.9); }
  function pan2(dx, dy, k) { // right vector and forward (ground) vector of the camera
    const rx = Math.sin(view.theta), rz = Math.cos(view.theta), fx_ = -Math.cos(view.theta), fz = Math.sin(view.theta);
    view.tx += (-dx * rx + dy * fx_) * k; view.tz += (-dx * rz + dy * fz) * k;
  }

  // ---- one frame of the run ----
  let state = null, raf = 0, last = 0;
  function set(st) { state = st; api.render(); }
  function draw3() {
    if (!state) return;
    const { fr, i1, cur, prev, t, px, py, pa, bump } = state;
    // Sivi
    sivi.position.set(W(px), 0, Z(py)); sivi.rotation.y = pa === undefined ? 0 : (-pa);
    const ud = sivi.userData, moving = t < 1 && (cur.a === 'move' || cur.a === 'brake');
    ud.roll = (cur.dist || 0) + (moving ? t : 0); ud.wheels.forEach(w => { w.children[0].rotation.y = 0; w.rotation.z = -ud.roll / 0.11; });
    if (bump) { sivi.position.x += Math.sin(bump * 40) * 0.04; ud.bulbM.color.setHex(COL.red); ud.bulbM.emissive.setHex(0x801010); }
    else { ud.bulbM.color.setHex(0x7cc4ff); ud.bulbM.emissive.setHex(0x2a6fb0); }
    sivi.position.y = moving ? Math.abs(Math.sin(t * Math.PI * 3)) * 0.012 : 0;
    // bag on Sivi's back
    const bag = (t < 1 && prev) ? prev.bag : cur.bag; PB.begin();
    const nb = bag === null || bag === undefined ? 0 : Math.min(bag, 4);
    for (let i = 0; i < nb; i++) { const p = PB.get('p', () => makeParcel(parcelTex)); p.scale.setScalar(0.45); p.position.set(0, 0.05 + i * 0.1, 0); }
    if (bag > 4) { const l = PB.label('×' + bag, { bg: '#f2b632', color: '#13203a', h: 0.18, depthTest: false }); l.position.set(0, 0.55, 0); }
    PB.end();
    // parcels on the floor (stacked for counts); during a pick or put, one flies between the floor and the bag
    PP.begin();
    const m = (t < 1 && prev) ? prev.m : cur.m;
    for (const k in m) {
      let [x, y] = k.split(',').map(Number), n = m[k];
      if (t < 1 && cur.a === 'pick' && x === cur.x && y === cur.y) n -= 1;
      for (let i = 0; i < Math.min(n, 5); i++) { const p = PP.get('p', () => makeParcel(parcelTex)); const on = Math.round(px) === x && Math.round(py) === y; p.position.set(W(x) + (on ? -0.3 : 0), 0.11 + i * 0.22, Z(y) + (on ? 0.3 : 0)); p.rotation.y = (x * 7 + y * 3 + i) * 0.3; if (on) p.scale.setScalar(0.7); }
      if (n > 5) { const l = PP.label('×' + n, { bg: '#13203a', color: '#f2b632', h: 0.22 }); l.position.set(W(x), 1.3, Z(y)); }
    }
    if (t < 1 && (cur.a === 'pick' || cur.a === 'put')) {
      const k = cur.a === 'pick' ? t : 1 - t, e = k * k * (3 - 2 * k), p = PP.get('p', () => makeParcel(parcelTex));
      const x0 = W(cur.x) - 0.3, z0 = Z(cur.y) + 0.3, bx = W(cur.x) + Math.cos(-pa + Math.PI) * 0.16, bz = Z(cur.y) + Math.sin(-pa + Math.PI) * -0.16;
      p.position.set(x0 + (bx - x0) * e, 0.11 + e * 0.45 + Math.sin(Math.PI * k) * 0.5, z0 + (bz - z0) * e); p.scale.setScalar(0.7 - 0.25 * e); p.rotation.y = k * 3;
    }
    PP.end();
    // path trail and displacement arrow
    PF.begin();
    let ax = null, az = null, cnt = 0;
    const pt = (x, y) => { const X = W(x), Z2 = Z(y); if (ax !== null && Math.hypot(X - ax, Z2 - az) > 1e-4) { const L = Math.hypot(X - ax, Z2 - az), seg = PF.get('seg', () => new T.Mesh(trailG, trailM));
        seg.position.set((ax + X) / 2, 0.03, (az + Z2) / 2); seg.rotation.y = -Math.atan2(Z2 - az, X - ax); seg.scale.x = L; cnt++; } if (ax === null || Math.hypot(X - ax, Z2 - az) > 1e-4) { ax = X; az = Z2; } };
    for (let i = 0; i < i1; i++) pt(fr[i].x, fr[i].y); pt(px, py);
    if (card.showDisp && (px !== fr[0].x || py !== fr[0].y)) {
      const a = new T.Vector3(W(fr[0].x), 0.62, Z(fr[0].y)), b = new T.Vector3(W(px), 0.62, Z(py)), dir = b.clone().sub(a), L = dir.length();
      const shaft = PF.get('shaft', () => { const o = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1, 12), arrowM); KEEP.add(o.geometry); return o; });
      const head = PF.get('head', () => { const o = new T.Mesh(new T.ConeGeometry(0.1, 0.22, 16), arrowM); KEEP.add(o.geometry); return o; });
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
      shaft.quaternion.copy(q); head.quaternion.copy(q); shaft.scale.y = Math.max(0.01, L - 0.22); shaft.position.copy(a).addScaledVector(dir, (L - 0.22) / 2 / L); head.position.copy(a).addScaledVector(dir, (L - 0.11) / L);
      const R = Math.hypot(px - fr[0].x, py - fr[0].y), l = PF.label(`R = ${R.toFixed(2)} m`, { bg: 'rgba(255,255,255,.92)', color: '#c0392b', h: 0.3, depthTest: false });
      l.position.copy(a).lerp(b, 0.5); l.position.y += 0.3;
    }
    PF.end();
    drawGadgets3(fr, i1, cur, t, px, py, pa);
    // bump message
    const mtxt = (cur.msg && i1 === fr.length - 1 && cur.a !== 'end') || (cur.a === 'end' && cur.msg && prev && prev.a === 'bump') ? ((prev && prev.msg) || cur.msg) : '';
    msg.textContent = mtxt; msg.style.display = mtxt ? 'block' : 'none';
    place(sivi.position);
  }
  const MAT = {}; const mat = (k, o) => MAT[k] || (MAT[k] = new T.MeshStandardMaterial(o), KEEP.add(MAT[k]), MAT[k]);
  // unit shapes for the gadgets: made once, scaled each frame
  const U = {}; const unit = (k, make) => U[k] || (U[k] = make(), KEEP.add(U[k]), U[k]);
  function drawGadgets3(fr, i, cur, t, px, py, pa) {
    PG.begin(); const S = window.SIVI, ev = cur.ev || {}, fxs = (cur.ev && t < 1 && i > 0 && cur.a !== 'mirror') ? S.fxAt(card, i - 1) : S.fxAt(card, i), tm = performance.now() / 200;
    // fires: flickering cones; ash where one was put out
    if (spec.fires) { const on = new Set(fxs.fires || []);
      for (const k of spec.fires) { const [x, y] = k.split(',').map(Number);
        if (on.has(k)) for (const [r, h, c, o] of [[0.3, 0.8, 0xe2562b, 0], [0.2, 0.55, 0xf29a2e, 0.01], [0.1, 0.32, 0xffd75a, 0.02]]) {
          const f = PG.get('fire' + r, () => new T.Mesh(unit('cone' + r, () => new T.ConeGeometry(r, 1, 10)), mat('f' + c, { color: c, emissive: c, emissiveIntensity: 0.7, transparent: true, opacity: 0.9 })));
          const hh = h * (1 + 0.08 * Math.sin(tm + x)); f.scale.y = hh; f.position.set(W(x), hh / 2 + o, Z(y)); }
        else { const a = PG.get('ash', () => new T.Mesh(unit('ash', () => new T.CylinderGeometry(0.32, 0.36, 0.03, 20)), mat('ash', { color: 0x55524d, roughness: 1 }))); a.position.set(W(x), 0.015, Z(y)); } } }
    // water jet: the true parabola in the vertical plane along the way Sivi faces, as short segments
    if (ev.spray) { const [A, R, tf, hit, v, h] = ev.spray, a = A * Math.PI / 180, dir = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] }[cur.d], tt = tf * Math.min(1, t * 1.15);
      let prevP = null; const up = new T.Vector3(0, 1, 0);
      for (let q = 0; q <= 40; q++) { const tau = tt * q / 40, d = v * Math.cos(a) * tau, P = new T.Vector3(W(px) + dir[0] * (d + 0.35), Math.max(0, h + v * Math.sin(a) * tau - 4.9 * tau * tau), Z(py) + dir[1] * (d + 0.35));
        if (prevP) { const L = prevP.distanceTo(P); if (L > 1e-5) { const sg = PG.get('jet', () => new T.Mesh(unit('jet', () => new T.CylinderGeometry(0.035, 0.035, 1, 6)), mat('water', { color: 0x3c8cdc, emissive: 0x103050, transparent: true, opacity: 0.85 })));
          sg.position.copy(prevP).lerp(P, 0.5); sg.quaternion.setFromUnitVectors(up, P.clone().sub(prevP).normalize()); sg.scale.y = L * 1.05; } }
        prevP = P; } }
    // mirrors (standing panels at 45 degrees), and the beam
    if (spec.mirrors) { const mir = fxs.mir || {};
      for (const k in mir) { const [x, y] = k.split(',').map(Number); let ang = mir[k] === '/' ? Math.PI / 4 : -Math.PI / 4;
        if (cur.a === 'mirror' && t < 1 && cur.x === x && cur.y === y) ang += (mir[k] === '/' ? -Math.PI / 2 : Math.PI / 2) * (1 - t);
        const m = PG.get('mirror', () => { const o = new T.Mesh(unit('mirror', () => new T.BoxGeometry(0.9, 0.5, 0.05)), [mat('mf', { color: 0xbfd4ee, metalness: 0.9, roughness: 0.1 }), mat('mf', {}), mat('mb', { color: 0x56607a }), mat('mb', {}), mat('mf', {}), mat('mf', {})]); o.castShadow = true; return o; });
        m.position.set(W(x), 0.3, Z(y)); m.rotation.y = ang; }
      const b = S.beamAt(card, i);
      if (statics.recTop) { const lit = !!(b && b.lit); statics.recTop.material.color.setHex(lit ? 0xf2b632 : 0x56607a); statics.recTop.material.emissive.setHex(lit ? 0x8a5a00 : 0x000000); }
      if (b) { const P = b.laser, n = P.length, k = cur.ev && cur.ev.laser && t < 1 ? Math.max(1, Math.floor(n * t)) : n - 1, up = new T.Vector3(0, 1, 0);
        for (let j = 0; j < Math.min(k, n - 1); j++) { const a = new T.Vector3(W(P[j][0]), 0.35, Z(P[j][1])), c = new T.Vector3(W(P[j + 1][0]), 0.35, Z(P[j + 1][1])), L = a.distanceTo(c);
          const cy = PG.get('beam', () => new T.Mesh(unit('beam', () => new T.CylinderGeometry(0.025, 0.025, 1, 8)), mat('beam', { color: 0xff3030, emissive: 0xff2020, emissiveIntensity: 1.5 })));
          cy.position.copy(a).lerp(c, 0.5); cy.quaternion.setFromUnitVectors(up, c.clone().sub(a).normalize()); cy.scale.y = L; } } }
    // field reading: a gold ring spreading from Sivi; the buried sphere is shown on the last step
    if (ev.read !== undefined) { const ro = 0.36 + 0.5 * Math.min(1, t), r = PG.get('ring', () => new T.Mesh(unit('ring', () => new T.RingGeometry(0.833, 1, 40)), mat('ring', { color: 0xf2b632, emissive: 0xf2b632, side: T.DoubleSide, transparent: true, opacity: 0.8 })));
      r.rotation.x = -Math.PI / 2; r.scale.set(ro, ro, 1); r.position.set(W(px), 0.03, Z(py));
      const l = PG.label(`E = ${(+ev.read).toFixed(2)} N/C`, { bg: 'rgba(255,255,255,.9)', color: '#13203a', h: 0.26, depthTest: false }); l.position.set(W(px), 1.2, Z(py)); }
    if (spec.sphere && card.frames && i === fr.length - 1) { const [x, y] = spec.sphere; const sp = PG.get('sph', () => new T.Mesh(unit('sph', () => new T.SphereGeometry(0.28, 24, 16)), mat('sph', { color: 0xc0392b, emissive: 0x501010, transparent: true, opacity: 0.6 }))); sp.position.set(W(x), 0.3, Z(y));
      const l = PG.label('the sphere was under here', { bg: 'rgba(255,255,255,.9)', color: '#c0392b', h: 0.22, depthTest: false }); l.position.set(W(x), 0.9, Z(y)); }
    // drone, the falling box, served pads
    if (spec.drone) { const p = i > 0 ? S.fxAt(card, i - 1) : fxs; let dx = fxs.drone[0]; if (cur.a === 'fly' && t < 1) dx = p.drone[0] + (fxs.drone[0] - p.drone[0]) * t;
      const h = spec.drone.h, d = PG.get('drone', () => { const g = new T.Group(); g.add(new T.Mesh(unit('db', () => new T.BoxGeometry(0.5, 0.14, 0.5)), mat('db', { color: COL.svd, roughness: 0.4 })));
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const arm = new T.Mesh(unit('rot', () => new T.CylinderGeometry(0.2, 0.2, 0.02, 20)), mat('rot', { color: 0x7cc4ff, transparent: true, opacity: 0.6 })); arm.position.set(a * 0.36, 0.08, b * 0.36); g.add(arm); } return g; });
      d.position.set(W(dx), h, Z(1));
      const sh = PG.get('shd', () => new T.Mesh(unit('shd', () => new T.CircleGeometry(0.35, 24)), mat('shd', { color: 0x000000, transparent: true, opacity: 0.18 }))); sh.rotation.x = -Math.PI / 2; sh.position.set(W(dx), 0.02, Z(1));
      const done = new Set((fxs.served || []).map(Number)); for (const k of spec.pads) { const x = +k.split(',')[0], pd = world.getObjectByName('pad' + x); if (pd) pd.material.color.setHex(done.has(x) ? 0x1d8a4e : 0xe8ecf4); }
      if (ev.drop) { const [xr, xl, tf, hh, u] = ev.drop, tt = tf * Math.min(1, t), bx = PG.get('box', () => { const o = new T.Mesh(unit('box', () => new T.BoxGeometry(0.3, 0.22, 0.3)), mat('box', { color: 0xc8955a, roughness: 0.8 })); o.castShadow = true; return o; });
        bx.position.set(W(xr + u * tt), Math.max(0.11, hh - 4.9 * tt * tt), Z(1)); } }
    PG.end();
  }
  function frameLoop(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    world.children.forEach(o => { if (o.userData.pulse) o.material.emissiveIntensity = 0.3 + 0.25 * Math.sin(now / 300); });
    draw3(); renderer.render(scene, cam);
    const settling = view.follow && sivi.position.distanceTo(new T.Vector3(view.tx, 0, view.tz)) > 0.02;
    if ((settling || card.el.classList.contains('launch')) && !document.hidden && card.view3d) raf = requestAnimationFrame(frameLoop);
    void dt;
  }
  const api = {
    renderer, set,
    render() { if (!raf) raf = requestAnimationFrame(frameLoop); },
    resize() {
      const ref = card.cv, w = ref.clientWidth || host.clientWidth || 480, h = ref.clientHeight || host.clientHeight || 360; cv.style.top = ref.offsetTop + 'px'; cv.style.left = ref.offsetLeft + 'px'; cv.style.right = 'auto'; cv.style.bottom = 'auto';
      renderer.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px'; const first = !api._sized; cam.aspect = w / h; cam.updateProjectionMatrix(); if (first || Math.abs(w / h - (api._asp || 0)) > 0.15) { if (!view.follow) resetView(); } api._sized = true; api._asp = w / h; api.render();
    },
    rebuild() { build(); api.resize(); },
    zoom(k) { view.dist = clampD(view.dist / k); api.render(); },
    reset() { view.follow = false; resetView(); api.render(); },
    follow(on) { view.follow = on; if (on) view.dist = Math.min(view.dist, 5.5); api.render(); },
    get zoomPct() { return Math.round(fitDist() / view.dist * 100); },
    dispose() { cancelAnimationFrame(raf); renderer.dispose(); cv.remove(); msg.remove(); }
  };
  build(); api.resize();
  return api;
}
