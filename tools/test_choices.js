#!/usr/bin/env node
// CAPS Revealed practice pages: single-choice regression test.
// For every page and every platform profile, finds every choice group
// (radio groups, option labels, toggle-button groups such as mode/step/size chips),
// selects option A then option B, and asserts exactly one stays selected:
// real state (checked / .on / .sel / aria-pressed) AND visual state (computed style of A
// returns to its unselected look). Also checks keyboard (Space + arrow keys) on radios.
// Usage: node tools/test_choices.js [pageFilter] [--platforms=iphone,android,tablet,laptop,desktop,keyboard]
// Exit code 1 if any failure.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium, devices } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const filt = args.find(a => !a.startsWith('--')) || '';
const platArg = (args.find(a => a.startsWith('--platforms=')) || '').split('=')[1];

const PLATFORMS = {
  iphone: { ...devices['iPhone 13'], defaultBrowserType: undefined, input: 'tap' },
  android: { ...devices['Pixel 7'], defaultBrowserType: undefined, input: 'tap' },
  tablet: { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, input: 'tap' },
  laptop: { viewport: { width: 1366, height: 768 }, input: 'click' },
  desktop: { viewport: { width: 1920, height: 1080 }, input: 'click' },
  keyboard: { viewport: { width: 1366, height: 768 }, input: 'key' },
};
const plats = platArg ? platArg.split(',') : Object.keys(PLATFORMS);

function pages() {
  const out = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      if (f.startsWith('.') || f === 'tools' || f === 'node_modules') continue;
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) out.push(path.relative(ROOT, p));
    }
  })(ROOT);
  return out.sort().filter(p => p.includes(filt));
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// In-page: tag every choice group with data-tc-g / data-tc-o.
const DISCOVER = () => {
  const groups = []; let g = 0;
  const vis = el => el.checkVisibility ? el.checkVisibility() : el.getBoundingClientRect().width > 0;
  // 1. radios: group = element that holds the option labels (the question block)
  const seen = new Set();
  document.querySelectorAll('input[type=radio]').forEach(r => {
    const lab = r.closest('label'); const box = (lab || r).parentElement;
    if (seen.has(box)) return; seen.add(box);
    const radios = [...box.querySelectorAll(':scope > label > input[type=radio], :scope > input[type=radio]')];
    if (radios.length < 2) return;
    radios.forEach((x, i) => { x.dataset.tcG = g; x.dataset.tcO = i; });
    groups.push({ g, kind: 'radio', n: radios.length, names: [...new Set(radios.map(x => x.name))].length, label: (box.querySelector('.lab,b') || box).textContent.trim().slice(0, 60), visible: vis(radios[0].closest('label') || radios[0]) });
    g++;
  });
  // 2. button groups whose buttons carry a selected state (.on/.sel/aria-pressed) and are siblings
  const isOn = b => b.classList.contains('on') || b.classList.contains('sel') || b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-checked') === 'true';
  const parents = new Set();
  document.querySelectorAll('button, [role=radio], [role=option]').forEach(b => parents.add(b.parentElement));
  parents.forEach(p => {
    // choice-like buttons: carry a selection state or a data-* value (action buttons have only an id)
    const bs = [...p.children].filter(c => c.matches('button, [role=radio], [role=option]') && (isOn(c) || c.hasAttribute('aria-pressed') || Object.keys(c.dataset).filter(k => !k.startsWith('tc')).length || c.matches('[role=radio],[role=option]')));
    if (bs.length < 2) return;
    const anyState = bs.some(isOn) || p.matches('.palette,[role=radiogroup],[data-mode],.seg,.steps,.chips');
    if (!anyState) return;
    // independent toggles (aria-pressed on each, no shared group role) are not single-choice
    const multi = p.matches('.palette,[aria-multiselectable=true]');
    bs.forEach((x, i) => { x.dataset.tcG = g; x.dataset.tcO = i; }); p.dataset.tcP = g;
    groups.push({ g, kind: multi ? 'multi' : 'buttons', n: bs.length, label: (p.id ? '#' + p.id + ' ' : '') + (p.className || '') + ' [' + bs.map(b => b.textContent.trim().slice(0, 12)).join('|') + ']', visible: vis(bs[0]),
      toggles: bs.every(b => b.hasAttribute('aria-pressed')) });
    g++;
  });
  return groups;
};

const STATE = (g) => {
  let els = [...document.querySelectorAll(`[data-tc-g="${g}"]`)];
  const par = document.querySelector(`[data-tc-p="${g}"]`);
  if (par && els.length < [...par.children].filter(c => c.matches('button')).length) {
    // the page re-rendered the buttons (innerHTML): re-tag them in order
    els = [...par.children].filter(c => c.matches('button')); els.forEach((x, i) => { x.dataset.tcG = g; x.dataset.tcO = i; });
  }
  const sel = el => el.matches('input') ? el.checked : (el.classList.contains('on') || el.classList.contains('sel') || el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-checked') === 'true');
  const look = el => { const t = el.matches('input') ? (el.closest('label') || el) : el; const s = getComputedStyle(t); return [s.backgroundColor, s.color, s.borderColor, s.boxShadow, s.outlineStyle, s.fontWeight].join(';'); };
  return els.map(e => ({ sel: sel(e), look: look(e), disabled: !!e.disabled }));
};

async function act(page, mode, g, o) {
  const loc = page.locator(`[data-tc-g="${g}"][data-tc-o="${o}"]`);
  const isInput = await loc.evaluate(e => e.matches('input'));
  const target = isInput ? page.locator(`label:has(> [data-tc-g="${g}"][data-tc-o="${o}"])`) : loc;
  const tgt = (await target.count()) ? target : loc;
  await tgt.scrollIntoViewIfNeeded({ timeout: 3000 });
  if (mode === 'tap') await tgt.tap({ timeout: 3000 });
  else if (mode === 'click') await tgt.click({ timeout: 3000 });
  else { await loc.focus(); await page.keyboard.press(isInput ? 'Space' : 'Enter'); }
  await page.waitForTimeout(60);
}

async function testPage(browser, url, plat) {
  const P = PLATFORMS[plat]; const { input, defaultBrowserType, ...ctxOpts } = P;
  const ctx = await browser.newContext(ctxOpts);
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  page.on('dialog', d => d.dismiss());
  await page.goto(url, { waitUntil: 'load' }); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(400);
  const groups = await page.evaluate(DISCOVER);
  const res = { groups: groups.length, pass: 0, fail: [], skipped: [], errs };
  for (const G of groups) {
    if (!G.visible) {
      // try to reveal (e.g. a closed <details> or inactive tab) – otherwise skip
      await page.evaluate(g => { const e = document.querySelector(`[data-tc-g="${g}"]`); let d = e && e.closest('details'); while (d) { d.open = true; d = d.parentElement.closest('details'); } }, G.g);
    }
    const st0 = await page.evaluate(STATE, G.g);
    // choose two options that are not selected and not disabled
    const free = st0.map((s, i) => (!s.sel && !s.disabled) ? i : -1).filter(i => i >= 0);
    const pre = st0.findIndex(s => s.sel);
    // if one option is already selected (e.g. mode chips), A = that option and we only select B
    const oneTap = free.length < 2 || (pre >= 0 && G.kind === 'buttons');
    if (free.length < 1 || (oneTap && pre < 0)) { res.skipped.push(`${G.kind} "${G.label}": <2 free options`); continue; }
    const [a, b] = oneTap ? [pre, free[0]] : free;
    // reference look of an unselected option: A before any tap, or B when A starts selected
    const lookA0 = oneTap ? st0[b].look : st0[a].look;
    try {
      if (input === 'key' && G.kind === 'radio') {
        await act(page, 'key', G.g, a);
        await page.keyboard.press('ArrowDown'); await page.waitForTimeout(60);
      } else { if (!oneTap) await act(page, input, G.g, a); await act(page, input, G.g, b); }
    } catch (e) { res.skipped.push(`${G.kind} "${G.label}": not operable (${process.env.VERBOSE ? e.message.slice(0, 600) : e.message.split("\n")[0].slice(0, 80)})`); continue; }
    const st = await page.evaluate(STATE, G.g);
    const nSel = st.filter(s => s.sel).length;
    const why = [];
    if (G.kind === 'multi') {
      if (!(st[a].sel && st[b].sel)) why.push('multi-select did not keep both');
      const ok = await page.evaluate(g => { const p = document.querySelector(`[data-tc-g="${g}"]`).parentElement; const t = (p.closest('.item,.step,.card') || document.body).textContent; return /select (all|every)|tick all|all that apply/i.test(t) && [...p.children].every(b => b.getAttribute('aria-pressed') !== null); }, G.g);
      if (!ok) why.push('multi-select not labelled "select all that apply" / no aria-pressed checkbox state');
    } else if (G.toggles && G.kind === 'buttons' && nSel > 1) {
      // every button carries aria-pressed: independent switches are allowed to stay on together,
      // but answer buttons (data-a / data-k / data-m values) must not
      const answer = await page.evaluate(g => [...document.querySelectorAll(`[data-tc-g="${g}"]`)].every(b => b.dataset.a || b.dataset.k || b.dataset.m), G.g);
      if (answer) why.push(`${nSel} answer buttons selected after A→B (latched)`); else { res.skipped.push(`toggles "${G.label}": independent on/off switches`); continue; }
    } else {
      if (input === 'key' && G.kind === 'radio') { if (nSel !== 1 || st[a].sel) why.push(`keyboard: Space then ArrowDown left ${nSel} selected (A still ${st[a].sel})`); }
      else if (G.kind === 'buttons' && nSel === 0 && !st0.some(x => x.sel)) { res.skipped.push(`answer/action buttons "${G.label}": no persistent selection state`); continue; }
      else {
        if (nSel !== 1) why.push(`${nSel} selected after A→B`);
        if (!st[b].sel) why.push('B not selected');
        if (st[a].sel) why.push('A still selected (latched)');
        if (G.kind === 'radio' && G.names > 1) why.push(`${G.names} different name= values in one question`);
        if (st[a].look !== lookA0) why.push(`A still looks selected: ${lookA0} → ${st[a].look}`);
      }
    }
    // leave benches in Free play so later groups (hidden in guided mode) stay reachable
    await page.evaluate(() => document.querySelectorAll('button[data-m=free]').forEach(b => b.click()));
    if (why.length) res.fail.push(`${G.kind} "${G.label}": ${why.join('; ')}`); else res.pass++;
  }
  await ctx.close();
  return res;
}

(async () => {
  const srv = await serve(); const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  let bad = 0; const summary = {};
  for (const p of pages()) {
    for (const plat of plats) {
      let r; try { r = await testPage(browser, base + p, plat); }
      catch (e) { r = { groups: 0, pass: 0, fail: ['test crashed: ' + e.message.split('\n')[0]], skipped: [], errs: [] }; }
      const s = summary[plat] || (summary[plat] = { pages: 0, groups: 0, pass: 0, fail: 0, errs: 0 });
      s.pages++; s.groups += r.groups; s.pass += r.pass; s.fail += r.fail.length; s.errs += r.errs.length;
      const tag = r.fail.length || r.errs.length ? 'FAIL' : 'ok  ';
      console.log(`${tag} ${plat.padEnd(8)} ${p.padEnd(40)} groups ${r.groups} pass ${r.pass} fail ${r.fail.length} skip ${r.skipped.length} errors ${r.errs.length}`);
      r.fail.forEach(f => console.log('       ✗ ' + f));
      r.errs.forEach(f => console.log('       ! ' + f));
      if (process.env.VERBOSE) r.skipped.forEach(f => console.log('       - ' + f));
      if (r.fail.length || r.errs.length) bad++;
    }
  }
  console.log('\nSUMMARY (Chromium engine)');
  for (const [k, s] of Object.entries(summary)) console.log(`  ${k.padEnd(9)} pages ${s.pages}  groups ${s.groups}  pass ${s.pass}  fail ${s.fail}  page errors ${s.errs}`);
  await browser.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
