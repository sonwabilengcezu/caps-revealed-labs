// CAPS Revealed Chemistry Lab — shared engine (v1.0, 23-12-2026). Grade-independent: Grade 10, 11 and 12 modules use it.
// Visual grammar (skill chemistry_teaching.md): CPK colours, representation morph, amber functional-group halo,
// bond-count check, three-level strip (SEE / MOLECULES / WRITE), reactions as bond bookkeeping.
(function (G) {
  const CPK = { C: 'var(--c-C)', H: 'var(--c-H)', O: '#d62828', N: '#1f5fbf', Cl: '#1b9e3e', Br: '#9b2226', I: '#6a1b9a', F: '#2a9d8f' };
  const VAL = { C: 4, H: 1, O: 2, N: 3, Cl: 1, Br: 1, I: 1, F: 1 };
  const SERIES = {
    alkane: { label: 'Alkanes', fg: 'Only C–H and C–C single bonds', general: 'CₙH₂ₙ₊₂', sat: true },
    alkene: { label: 'Alkenes', fg: 'Carbon–carbon double bond', general: 'CₙH₂ₙ', sat: false },
    alkyne: { label: 'Alkynes', fg: 'Carbon–carbon triple bond', general: 'CₙH₂ₙ₋₂', sat: false },
    haloalkane: { label: 'Haloalkanes', fg: 'Halogen atom bonded to a C atom in an alkane', general: 'CₙH₂ₙ₊₁X', sat: true },
    alcohol: { label: 'Alcohols', fg: 'Hydroxyl group bonded to a saturated C atom', general: 'CₙH₂ₙ₊₁OH', sat: true },
    aldehyde: { label: 'Aldehydes', fg: 'Formyl group', general: 'CₙH₂ₙO', sat: true },
    ketone: { label: 'Ketones', fg: 'Carbonyl group bonded to two C atoms', general: 'CₙH₂ₙO', sat: true },
    acid: { label: 'Carboxylic acids', fg: 'Carboxyl group', general: 'CₙH₂ₙO₂', sat: true },
    ester: { label: 'Esters', fg: 'Ester group: –COO– between two carbon chains', general: 'CₙH₂ₙO₂', sat: true },
    other: { label: 'Other (not a CAPS series)', fg: '', general: '', sat: true },
  };
  const sub = s => String(s).replace(/(\d+)/g, '<sub>$1</sub>');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const LIBDIR = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/chemlab\.js.*$/, '') : 'lib/';
  let LIB = null, RX = null;
  async function lib(base) {
    if (!LIB) LIB = await (await fetch((base || '') + 'data/organic.json')).json();
    return LIB;
  }
  async function reactions(base) {
    if (!RX) RX = await (await fetch((base || '') + 'data/reactions.json')).json();
    return RX;
  }
  const byName = n => LIB.find(m => m.name === n);

  // condensed / molecular formula, element-coloured, with subscripts
  function formulaHTML(s) {
    return String(s).replace(/(Cl|Br|C|H|O|N|I|F)(\d*)/g, (m, el, n) =>
      `<span style="color:${CPK[el]}">${el}</span>${n ? '<sub>' + n + '</sub>' : ''}`).replace(/\)(\d+)/g, ')<sub>$1</sub>');
  }

  // structural formula (all bonds) as SVG. opts: {halo, check, ux, uy, highlight:[idx], click:fn(idx), fault:{atom,delta}}
  function structural(el, mol, opts = {}) {
    const ux = opts.ux || 30, uy = opts.uy || 40, pad = 26;
    const A = mol.atoms, xs = A.map(a => a.x), ys = A.map(a => a.y);
    const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
    const W = (maxx - minx) * ux + 2 * pad, H = (maxy - miny) * uy + 2 * pad;
    const P = a => [(a.x - minx) * ux + pad, (maxy - a.y) * uy + pad];
    const fg = new Set(opts.halo ? mol.fg : []);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Structural formula of ${esc(mol.name)}" style="max-width:100%;height:auto">`;
    fg.forEach(i => { const [x, y] = P(A[i]); s += `<circle cx="${x}" cy="${y}" r="15" fill="#f2b632" opacity=".35"/>`; });
    for (const [a, b, o] of mol.bonds) {
      const [x1, y1] = P(A[a]), [x2, y2] = P(A[b]);
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux_ = dx / L, uy_ = dy / L, sh = 10; // shorten under letters
      for (let k = 0; k < o; k++) {
        const off = (k - (o - 1) / 2) * 5, nx = -uy_ * off, ny = ux_ * off;
        s += `<line x1="${x1 + ux_ * sh + nx}" y1="${y1 + uy_ * sh + ny}" x2="${x2 - ux_ * sh + nx}" y2="${y2 - uy_ * sh + ny}" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round"/>`;
      }
    }
    A.forEach((a, i) => {
      if (!a.el) return;
      const [x, y] = P(a);
      s += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="${CPK[a.el] || 'var(--ink)'}" data-i="${i}" style="cursor:${opts.click ? 'pointer' : 'default'}">${a.el}</text>`;
      if (opts.click) s += `<circle cx="${x}" cy="${y}" r="13" fill="transparent" data-i="${i}" style="cursor:pointer"/>`;
    });
    if (opts.check) {
      const cnt = A.map(() => 0); mol.bonds.forEach(([a, b, o]) => { cnt[a] += o; cnt[b] += o; });
      A.forEach((a, i) => {
        if (!a.el || (a.el === 'H' && !opts.checkH)) return;
        const [x, y] = P(a), ok = cnt[i] === VAL[a.el];
        s += `<g class="tick" style="animation-delay:${(i % 12) * 0.08}s"><circle cx="${x + 12}" cy="${y - 12}" r="8" fill="${ok ? '#1d8a4e' : '#c0392b'}"/><text x="${x + 12}" y="${y - 8.5}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${cnt[i]}</text></g>`;
      });
    }
    s += '</svg>';
    el.innerHTML = s;
    if (opts.click) el.querySelectorAll('[data-i]').forEach(n => n.addEventListener('click', () => opts.click(+n.dataset.i)));
  }

  // 3D ball-and-stick via 3Dmol.js (BSD licence). Loads the library on first use.
  let molLoad = null;
  function load3Dmol() {
    if (G.$3Dmol) return Promise.resolve();
    if (!molLoad) molLoad = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = (document.currentScript ? '' : '') + LIBDIR + 'vendor/3Dmol-min.js';
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
    return molLoad;
  }
  // 3D viewer with controls: style (ball-and-stick / space-filling / sticks), atom labels, reset, spin, expand.
  const STY = {
    ball: { stick: { radius: 0.14, colorscheme: 'Jmol' }, sphere: { scale: 0.26, colorscheme: 'Jmol' } },
    space: { sphere: { scale: 1.0, colorscheme: 'Jmol' } },
    stick: { stick: { radius: 0.2, colorscheme: 'Jmol' } },
  };
  async function view3D(el, mol, opts = {}) {
    try { await load3Dmol(); } catch (e) { el.innerHTML = '<p class="note">The 3D view could not load.</p>'; return null; }
    const st = { style: opts.style || 'ball', labels: false, spin: !!opts.spin, big: false };
    el.innerHTML = `<div class="v3wrap"><div class="v3d" role="img" aria-label="3D model of ${esc(mol.name)}: drag to rotate, pinch or scroll to zoom"></div>
      <div class="v3bar" role="toolbar" aria-label="3D view controls">
        <button data-v="ball">Ball and stick</button><button data-v="space">Space-filling</button><button data-v="stick">Sticks</button>
        <button data-v="labels">Atom labels</button><button data-v="spin">Spin</button><button data-v="reset">Reset view</button><button data-v="big">Expand</button></div>
      <p class="note">Drag to rotate · scroll or pinch to zoom · right-drag or two fingers to move. Colours: C grey, H white, O red, Cℓ green, Br dark red.</p></div>`;
    const box = el.querySelector('.v3d'), bar = el.querySelector('.v3bar');
    const dark = matchMedia('(prefers-color-scheme: dark)').matches && document.documentElement.dataset.theme !== 'light';
    const v = G.$3Dmol.createViewer(box, { backgroundColor: dark ? '#161d2c' : '#ffffff', antialias: true });
    v.addModel(mol.mol, 'sdf');
    let halo = [];
    const paint = () => {
      v.setStyle({}, STY[st.style]); v.removeAllLabels(); halo.forEach(h => v.removeShape(h)); halo = [];
      const at = v.getModel().selectedAtoms({});
      if (opts.halo && mol.fg.length) mol.fg.forEach(i => { const a = at[i]; if (a) halo.push(v.addSphere({ center: { x: a.x, y: a.y, z: a.z }, radius: st.style === 'space' ? 1.9 : 0.75, color: '#f2b632', opacity: st.style === 'space' ? 0.25 : 0.45 })); });
      if (st.labels) at.forEach(a => v.addLabel(a.elem, { position: { x: a.x, y: a.y, z: a.z }, fontSize: 12, fontColor: dark ? 'white' : 'black', backgroundOpacity: 0, inFront: true, alignment: 'center' }));
      v.spin(st.spin ? 'y' : false, 0.6);
      bar.querySelectorAll('button').forEach(b => { const k = b.dataset.v; const on = k === st.style || (k === 'labels' && st.labels) || (k === 'spin' && st.spin) || (k === 'big' && st.big); b.classList.toggle('on', on); if (['labels', 'spin', 'big'].includes(k)) b.setAttribute('aria-pressed', on); });
      v.render();
    };
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const k = b.dataset.v;
      if (STY[k]) { st.style = k; v.zoomTo(); v.zoom(k === 'space' ? 1.05 : 1.5); } else if (k === 'labels') st.labels = !st.labels; else if (k === 'spin') st.spin = !st.spin;
      else if (k === 'reset') { v.zoomTo(); v.zoom(st.style === 'space' ? 1.05 : 1.5); }
      else if (k === 'big') { st.big = !st.big; el.querySelector('.v3wrap').classList.toggle('big', st.big); b.textContent = st.big ? 'Smaller' : 'Expand'; v.resize(); v.zoomTo(); v.zoom(1.5); }
      paint();
    });
    v.zoomTo(); v.zoom(1.5); paint();
    return v;
  }

  // name checker: SA exam conventions (EG 2021 p. 18; DBE diagnostic reports 2022–2024)
  const ALT = { '2-methylpropene': ['2-methylprop-1-ene'], 'butanone': ['butan-2-one'], 'propanone': ['propan-2-one'] };
  function checkName(answer, mol) {
    const c = mol.name, a = String(answer || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!a) return { ok: false, msg: 'Type a name first.' };
    if (a === c) return { ok: true, msg: 'Correct.' };
    if ((ALT[c] || []).includes(a)) return { ok: true, msg: `Accepted. The position number is not needed: ${c}.` };
    const strip = t => t.replace(/[-, ]/g, '');
    if (strip(a) === strip(c)) return { ok: false, msg: 'Right parts, wrong punctuation. A hyphen goes between a number and a letter, a comma between two numbers.', tip: 'punctuation' };
    if (/an-\d+-(ene|yne)/.test(a) && a.replace(/an-(\d+)-(ene|yne)/, '-$1-$2') === c) return { ok: false, msg: 'Alkenes and alkynes keep no "an": but-2-ene, not butan-2-ene. Alcohols, aldehydes, ketones and carboxylic acids keep it: butan-2-ol, butanone.', tip: 'an' };
    const es = c.match(/^(\w+)yl (\w+)anoate$/); if (es && a === `${es[2]}yl ${es[1]}anoate`) return { ok: false, msg: 'Esters: the first word comes from the alcohol, the second from the acid (-oate). The acid part is the side with the C=O.', tip: 'ester' };
    if (/-1-al$|-1-oic acid$/.test(a) && a.replace(/-1-(al|oic acid)$/, '$1') === c) return { ok: false, msg: 'Aldehydes and carboxylic acids: the functional group is always on C1, so no number: butanal, not butan-1-al.', tip: 'locant' };
    if (/one$/.test(c) && /one$/.test(a) && !/an/.test(a) && strip(a.replace(/(meth|eth|prop|but|pent|hex|hept|oct)/, '$1an')) === strip(c)) return { ok: false, msg: 'Ketones keep the "an": butanone, pentan-2-one (not "butone").', tip: 'an' };
    const subs = t => (t.match(/(bromo|chloro|iodo|fluoro|ethyl|methyl)/g) || []);
    const sa = subs(a), sc_ = subs(c), letters = t => t.replace(/[^a-z]/g, '').split('').sort().join('');
    if (sa.length > 1 && sa.slice().sort().join() === sc_.slice().sort().join() && sa.join() !== sc_.join() && letters(a) === letters(c))
      return { ok: false, msg: 'Substituents go in alphabetical order (bromo, chloro, ethyl, methyl), ignoring di and tri.', tip: 'alpha' };
    if (a.replace(/\d/g, '#') === c.replace(/\d/g, '#')) return { ok: false, msg: 'Check the numbering: number from the end that gives the functional group the lowest number; for haloalkanes, from the end nearest the first substituent (halogens get no preference).', tip: 'numbers' };
    if (strip(a.replace(/\d/g, '')) === strip(c.replace(/\d/g, ''))) return { ok: false, msg: 'A position number is missing or extra. Give the position whenever moving the group would change the compound (propan-1-ol vs propan-2-ol).', tip: 'position' };
    const stem = t => (t.match(/(meth|eth|prop|but|pent|hex|hept|oct)(an|en|yn|-)/g) || []).pop();
    if (stem(a) && stem(c) && stem(a).slice(0, 3) !== stem(c).slice(0, 3)) return { ok: false, msg: 'Check the parent chain: find the longest chain that contains the functional group.', tip: 'chain' };
    return { ok: false, msg: 'Not yet. Use the five steps: structural formula, functional group, longest chain with the group, number, then assemble the name.', tip: 'steps' };
  }

  // bond-count drill: copy a molecule and remove or add one H on a random carbon
  function faultCopy(mol) {
    const m = JSON.parse(JSON.stringify(mol));
    const carbons = m.atoms.map((a, i) => a.el === 'C' ? i : -1).filter(i => i >= 0);
    const c = carbons[Math.floor(Math.random() * carbons.length)];
    const hb = m.bonds.findIndex(([a, b]) => (a === c && m.atoms[b].el === 'H') || (b === c && m.atoms[a].el === 'H'));
    if (hb >= 0 && Math.random() < 0.6) {
      const [a, b] = m.bonds[hb], h = m.atoms[a].el === 'H' ? a : b;
      m.bonds.splice(hb, 1); m.atoms[h].el = ''; return { mol: m, atom: c, kind: 'missing' };
    }
    // make the carbon's single C–C bond a double bond (5 bonds) if it has a C neighbour with H
    const cb = m.bonds.findIndex(([a, b, o]) => o === 1 && ((a === c && m.atoms[b].el === 'C') || (b === c && m.atoms[a].el === 'C')));
    if (cb >= 0) { m.bonds[cb][2] = 2; return { mol: m, atom: c, kind: 'extra' }; }
    return faultCopy(mol);
  }

  // reaction morph: atoms move from reactant positions to product positions; broken bonds fade, formed bonds draw in.
  function morph(el, rx, t, opts = {}) {
    const ux = opts.ux || 30, uy = opts.uy || 40, pad = 26;
    const all = rx.atoms.flatMap(a => [[a.x0, a.y0], [a.x, a.y]]);
    const minx = Math.min(...all.map(p => p[0])), maxx = Math.max(...all.map(p => p[0])), miny = Math.min(...all.map(p => p[1])), maxy = Math.max(...all.map(p => p[1]));
    const W = (maxx - minx) * ux + 2 * pad, H = (maxy - miny) * uy + 2 * pad;
    const e = x => x < 0 ? 0 : x > 1 ? 1 : x, ease = x => x * x * (3 - 2 * x);
    const tb = e(t / 0.35), tm = ease(e((t - 0.3) / 0.45)), tf = e((t - 0.7) / 0.3); // break, move, form
    const P = a => [((a.x0 + (a.x - a.x0) * tm) - minx) * ux + pad, (maxy - (a.y0 + (a.y - a.y0) * tm)) * uy + pad];
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:100%;height:auto" role="img" aria-label="${esc(rx.name)}">`;
    const line = (a, b, o, op, col, w) => {
      const [x1, y1] = P(rx.atoms[a]), [x2, y2] = P(rx.atoms[b]); const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, u = dx / L, v = dy / L;
      let r = '';
      for (let k = 0; k < o; k++) { const off = (k - (o - 1) / 2) * 5; r += `<line x1="${x1 + u * 10 - v * off}" y1="${y1 + v * 10 + u * off}" x2="${x2 - u * 10 - v * off}" y2="${y2 - v * 10 + u * off}" stroke="${col}" stroke-width="${w}" opacity="${op}" stroke-linecap="round"/>`; }
      return r;
    };
    for (const [a, b, o1, o2] of rx.keep) {
      if (o1 === o2) s += line(a, b, o1, 1, 'var(--ink)', 1.8);
      else { s += line(a, b, o2, 1, 'var(--ink)', 1.8); if (o1 > o2) s += line(a, b, o1, 1 - tb, '#c0392b', 2.6); }
    }
    for (const [a, b, o] of rx.broken) s += line(a, b, o, 1 - tb, '#c0392b', 2.6);
    for (const [a, b, o] of rx.formed) s += line(a, b, o, tf, '#1d8a4e', 2.6);
    rx.atoms.forEach(a => { const [x, y] = P(a); s += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="${CPK[a.el]}">${a.el}</text>`; });
    s += '</svg>'; el.innerHTML = s;
  }

  G.ChemLab = { CPK, VAL, SERIES, sub, esc, lib, reactions, byName, formulaHTML, structural, view3D, checkName, faultCopy, morph };
})(window);
