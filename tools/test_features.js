#!/usr/bin/env node
// CAPS Revealed practice pages: feature check on phone (iPhone 13) and laptop (1366x768).
// Checks per page: page/console errors, sideways overflow on the phone, tap targets (< 40 px),
// nav anchors not hidden under the sticky bar, internal links/anchors exist, item engine
// (right answer accepted with decimal comma and point, wrong answer rejected, hint shows, New numbers
// rebuilds), mastery (4/5 passes and is stored, 3/5 does not), tutor-card copy, benches
// (open full screen, zoom, pan, reset, guided tour step/back, rotate redraw, close).
// Usage: node tools/test_features.js [pageFilter] [--shots=DIR]
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium, devices } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const filt = args.find(a => !a.startsWith('--')) || '';
const SHOTS = (args.find(a => a.startsWith('--shots=')) || '').split('=')[1];
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

function pages() {
  const out = [];
  (function walk(d) { for (const f of fs.readdirSync(d)) { if (f.startsWith('.') || f === 'tools') continue; const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) out.push(path.relative(ROOT, p)); } })(ROOT);
  return out.sort().filter(p => p.includes(filt));
}
function serve() {
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
  const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r(s)));
}
const PROFILES = { phone: { ...devices['iPhone 13'], defaultBrowserType: undefined }, laptop: { viewport: { width: 1366, height: 768 } } };

async function check(browser, base, rel, prof) {
  const ctx = await browser.newContext({ ...PROFILES[prof], permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  // benches ask for real full screen on touch devices; Playwright cannot resize a full-screen window, so test the
  // overlay fallback here (what iPhone Safari gets). tools/test_fullscreen.js covers the Fullscreen API path.
  await ctx.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  const page = await ctx.newPage(); const F = []; const W = [];
  page.on('pageerror', e => F.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) F.push('console: ' + m.text().slice(0, 160)); });
  page.on('dialog', d => d.dismiss());
  const tap = async loc => { if (prof === 'phone') await loc.tap({ timeout: 3000 }); else await loc.click({ timeout: 3000 }); await page.waitForTimeout(80); };
  await page.goto(base + rel); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(400);
  const vw = PROFILES[prof].viewport.width;

  // 1. sideways overflow
  const ov = await page.evaluate(() => { const W = document.documentElement.clientWidth; if (document.documentElement.scrollWidth <= W + 1) return null;
    return [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1 && !e.closest('.bench:not(.max) .stage, pre, .scrollx'); }).slice(0, 4).map(e => e.tagName + '.' + e.className + ' right=' + Math.round(e.getBoundingClientRect().right)); });
  if (ov) F.push(`page scrolls sideways at ${vw}px: ${ov.join(', ')}`);

  // 2. tap targets (phone only): buttons, selects, text inputs, radio labels, bar links
  if (prof === 'phone') {
    const small = await page.evaluate(() => [...document.querySelectorAll('button, select, input[type=text], label:has(input[type=radio]), nav a, .loop a')].filter(e => e.checkVisibility() && !e.closest('.bench:not(.max)  .vbtn')).map(e => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; }).filter(x => x.h < 40 || x.w < 40));
    if (small.length) W.push(`${small.length} tap targets under 40 px, e.g. ${[...new Map(small.map(s => [s.t, s])).values()].slice(0, 6).map(s => `"${s.t}" ${s.w}×${s.h}`).join(', ')}`);
  }

  // 3. nav anchors: target not hidden under the sticky bar
  const nav = await page.evaluate(() => [...document.querySelectorAll('nav.bar a[href^="#"], .loop a[href^="#"]')].map(a => a.getAttribute('href')));
  for (const h of nav) {
    const r = await page.evaluate(h => { const t = document.querySelector(h); if (!t) return 'missing'; t.scrollIntoView(); location.hash = h; return null; }, h);
    if (r === 'missing') { F.push(`nav link ${h}: target missing`); continue; }
    await page.waitForTimeout(120);
    const hid = await page.evaluate(h => { const t = document.querySelector(h), bar = document.querySelector('nav.bar'); if (!bar) return 0; const b = bar.getBoundingClientRect(); const pos = getComputedStyle(bar).position; if (pos !== 'sticky' && pos !== 'fixed') return 0; const tr = t.getBoundingClientRect(); return tr.top < b.bottom - 2 ? Math.round(b.bottom - tr.top) : 0; }, h);
    if (hid) F.push(`nav link ${h}: target heading ${hid}px under the sticky bar`);
  }
  await page.evaluate(() => { history.replaceState(null, '', location.pathname); scrollTo(0, 0); });

  // 4. internal links
  const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')));
  for (const h of links) {
    if (/^(https?:|mailto:|tel:|javascript:)/.test(h)) { if (/^http:/.test(h)) W.push(`insecure link ${h}`); continue; }
    const [p, hash] = h.split('#');
    if (p) { let f = path.join(path.dirname(path.join(ROOT, rel)), p); if (p.endsWith('/')) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) F.push(`broken link ${h}`); }
    else if (hash && !(await page.evaluate(id => !!document.getElementById(id), hash))) F.push(`anchor ${h} missing`);
  }

  // 5. item engine (needs window.__test.ITEMS)
  const items = await page.evaluate(() => (window.__test && window.__test.ITEMS || []).length);
  if (items && prof === 'laptop') {
    const res = await page.evaluate(() => {
      const out = { ok: 0, bad: [] };
      const fmt = (v, comma) => { let s = String(+(+v).toPrecision(6)); if (comma) s = s.replace('.', ','); return s.replace('-', '−'); };
      const fb = d => d.querySelector('.fb').className;
      window.__test.ITEMS.forEach(({ def, box }) => {
        const P = box.__P; if (!P || !P.steps) return;
        const rows = [...box.querySelectorAll(':scope > .step')];
        P.steps.forEach((st, i) => {
          const d = rows[i]; if (!d) return; const chk = d.querySelector('.chk'); if (!chk) return;
          const tag = `${def.id} step ${i + 1}`;
          const num = d.querySelector('.num'), u = d.querySelector('.u'), dir = d.querySelector('.d'), c = d.querySelector('select.c');
          if (c && st.opts) { // choice step
            const right = st.opts.findIndex(o => o.ok), wrong = st.opts.findIndex(o => !o.ok);
            if (wrong >= 0) { c.value = String(wrong); chk.click(); if (!/bad/.test(fb(d))) out.bad.push(`${tag}: wrong option accepted`); }
            c.value = String(right); chk.click(); if (!/ok/.test(fb(d))) out.bad.push(`${tag}: right option rejected`); else out.ok++;
            return;
          }
          if (!num || typeof st.ans !== 'number') return;
          const setU = () => { if (u && st.unit !== undefined) u.value = st.unit === true ? 'rand' : st.unit; if (dir && st.dir) dir.value = st.dir; };
          // wrong number
          num.value = fmt(st.ans * 1.37 + 7.3, false); setU(); chk.click(); if (!/bad/.test(fb(d))) out.bad.push(`${tag}: wrong number ${num.value} accepted (ans ${st.ans})`);
          for (const comma of [true, false]) {
            num.value = fmt(st.ans, comma); setU(); chk.click();
            if (!/ok/.test(fb(d))) out.bad.push(`${tag}: right answer "${num.value}${u ? ' ' + u.value : ''}" rejected: ${d.querySelector('.fb').textContent.slice(0, 90)}`); else out.ok++;
          }
          if (u && st.unit && st.unit !== '' && st.unit !== 'no unit') { u.value = ''; chk.click(); if (/ok/.test(fb(d))) out.bad.push(`${tag}: missing unit accepted`); }
          const h = d.querySelector('.hnt'); if (h) { h.click(); if (!d.querySelector('.fb').textContent.trim()) out.bad.push(`${tag}: hint empty`); }
        });
        // New numbers rebuilds
        const before = box.innerHTML; const nb = box.querySelector('.newn'); if (nb) { nb.click(); if (box.innerHTML === before) out.bad.push(`${def.id}: New numbers changed nothing`); }
      });
      return out;
    });
    res.bad.forEach(b => F.push('item ' + b));
    W.push(`items: ${items} items, ${res.ok} right-answer checks passed`);
  }

  // 6. mastery
  const mq = await page.evaluate(() => { const b = document.querySelector('#mastery'); return !!(b && b.__Qs); });
  if (mq && prof === 'laptop') {
    const r = await page.evaluate(() => {
      const run = nRight => { const box = document.querySelector('#mastery'); const Qs = box.__Qs;
        box.querySelectorAll('.step').forEach((d, i) => { const Q = Qs[i]; const num = d.querySelector('.num'); const u = d.querySelector('.u');
          num.value = i < nRight ? String(+(+Q.ans).toPrecision(6)).replace('.', ',').replace('-', '−') : '987654'; if (u && Q.unit !== undefined) u.value = Q.unit; });
        document.querySelector('#mark').click(); return document.querySelector('#score').textContent; };
      try { localStorage.clear(); } catch (e) { }
      const s3 = run(3); const k3 = Object.keys(localStorage).filter(k => k.startsWith('capsrev')).length;
      const s4 = run(4); const k4 = Object.keys(localStorage).filter(k => k.startsWith('capsrev')).length;
      const s5 = run(5);
      return { s3, k3, s4, k4, s5 };
    });
    if (!/^3 \/ 5/.test(r.s3) || r.k3) F.push(`mastery 3/5: "${r.s3.slice(0, 50)}" stored=${r.k3}`);
    if (!/^4 \/ 5/.test(r.s4) || !r.k4 || !/master/i.test(r.s4)) F.push(`mastery 4/5: "${r.s4.slice(0, 60)}" stored=${r.k4}`);
    if (!/^5 \/ 5/.test(r.s5)) F.push(`mastery 5/5: "${r.s5.slice(0, 60)}"`);
    await page.reload(); await page.waitForTimeout(300);
    if (!(await page.evaluate(() => /Mastered on this device/.test(document.querySelector('#mastery').textContent)))) F.push('mastery: stored pass not shown after reload');
  }

  // 7. tutor copy
  const copyB = page.locator('#tutor button', { hasText: /copy/i }).first();
  if (await copyB.count()) {
    await copyB.scrollIntoViewIfNeeded(); await tap(copyB);
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
    if (clip.length < 100) F.push(`tutor copy: clipboard has ${clip.length} chars`);
  }

  // 8. benches
  const nOpen = await page.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(b => /Open bench|Maximise/.test(b.textContent)); bs.forEach((b, i) => b.dataset.tcOpen = i); return bs.length; });
  for (let i = 0; i < nOpen; i++) {
    const ob = page.locator(`[data-tc-open="${i}"]`); if (!(await ob.count()) || !(await ob.isVisible())) continue;
    try { await benchCheck(ob); } catch (e) { F.push(`bench ${i}: ${e.message.split('\n')[0]}`); }
  }
  async function benchCheck(ob) {
    await ob.scrollIntoViewIfNeeded(); await tap(ob); await page.waitForTimeout(300);
    const bid = await page.evaluate(() => { const m = document.querySelector('.bench.max') || document.querySelector('.max'); if (!m) return null; if (!m.id) m.id = 'tcb' + Math.random().toString(36).slice(2, 6); return m.id; });
    if (!bid) { F.push(`open button "${(await ob.textContent()).trim()}" did not open full screen`); return; }
    const tag = `bench #${bid}`;
    const st = await page.evaluate(id => { const b = document.getElementById(id); const r = b.getBoundingClientRect(); const cv = b.querySelector('canvas');
      return { w: r.width, h: r.height, iw: innerWidth, ih: innerHeight, sw: b.scrollWidth, cw: b.clientWidth, cv: cv ? [cv.width, cv.clientWidth, cv.height, cv.clientHeight] : null }; }, bid);
    if (st.w < st.iw - 2 || st.h < st.ih - 2) F.push(`${tag}: full screen is ${Math.round(st.w)}×${Math.round(st.h)}, viewport ${st.iw}×${st.ih}`);
    if (st.sw > st.cw + 1) F.push(`${tag}: open bench scrolls sideways (${st.sw} > ${st.cw})`);
    if (st.cv && (st.cv[1] < 50 || st.cv[3] < 50)) F.push(`${tag}: canvas too small ${st.cv.join(',')}`);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${rel.replace(/\//g, '_')}_${bid}_${prof}_open.png`) });
    const snap = () => page.evaluate(id => { const c = document.getElementById(id).querySelector('canvas'); try { return c ? c.toDataURL().length + ':' + c.toDataURL().slice(-60) : ''; } catch (e) { return ''; } }, bid);
    const B = sel => page.locator(`#${bid} ${sel}`).first();
    for (const [lab, sel] of [['zoom in', '[aria-label="Zoom in"]'], ['zoom out', '[aria-label="Zoom out"]'], ['pan left', '[aria-label="Pan left"]'], ['pan up', '[aria-label="Pan up"]'], ['reset', '[aria-label="Reset view"]']]) {
      const b = B(sel); if (!(await b.count())) continue;
      if (!(await b.isVisible())) { const mb = page.locator(`#${bid} .morebtn`).filter({ visible: true }); if (await mb.count() && (await mb.first().getAttribute('aria-expanded')) === 'false') { await tap(mb.first()); await page.waitForTimeout(150); } }
      if (!(await b.isVisible())) { F.push(`${tag}: ${lab} button not visible in full screen`); continue; }
      const s0 = await snap(); try { await tap(b); } catch (e) { F.push(`${tag}: ${lab} not tappable (${e.message.split('\n')[0].slice(0, 60)})`); continue; }
      await page.waitForTimeout(250); const s1 = await snap(); if (s0 && s0 === s1 && lab !== 'reset') F.push(`${tag}: ${lab} did not change the drawing`);
    }
    // guided tour
    const g = B('button[data-m=guide]');
    if (await g.count() && await g.isVisible()) {
      await tap(g); await page.waitForTimeout(200);
      const lab = () => page.evaluate(id => { const b = document.getElementById(id); const s = b.querySelector('[id$=Step], .guide span'); return (s ? s.textContent : '') + '|' + (b.querySelector('.gcap') || {}).textContent; }, bid);
      const gb = await page.evaluate(id => document.getElementById(id).classList.contains('guided'), bid); if (!gb) F.push(`${tag}: guided tour did not start`);
      const pause = B('[aria-label="Pause"], [aria-label="Play"]'); if (await pause.count() && await pause.isVisible()) await tap(pause);
      const l0 = await lab(); const fw = B('[aria-label="Step forward"]'); const bk = B('[aria-label="Step back"]');
      if (await fw.count()) { await tap(fw); await page.waitForTimeout(250); const l1 = await lab(); if (l1 === l0) F.push(`${tag}: step forward did not change the step`);
        if (await bk.count()) { await tap(bk); await page.waitForTimeout(250); const l2 = await lab(); if (l2 === l1) F.push(`${tag}: step back did not change the step`); } }
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${rel.replace(/\//g, '_')}_${bid}_${prof}_tour.png`) });
      const fr = B('button[data-m=free]'); if (await fr.count()) await tap(fr);
    }
    // rotate / resize: canvas backing store follows the new size
    const fs_ = await page.evaluate(() => !!document.fullscreenElement); if (fs_) W.push(`${tag}: real fullscreen (rotate check skipped)`);
    const vp = page.viewportSize(); if (!fs_) await page.setViewportSize({ width: vp.height, height: vp.width }); await page.waitForTimeout(500);
    const rs = await page.evaluate(id => { const b = document.getElementById(id); const c = b.querySelector('canvas'); const r = b.getBoundingClientRect(); return { cv: c ? [c.width, c.clientWidth, devicePixelRatio] : null, w: r.width, iw: innerWidth, sw: b.scrollWidth, cw: b.clientWidth }; }, bid);
    if (rs.cv && ![rs.cv[2], Math.min(2, rs.cv[2]), 1].some(d => Math.abs(rs.cv[0] - rs.cv[1] * d) <= 6 * d)) F.push(`${tag}: after rotate canvas backing ${rs.cv[0]} vs css ${rs.cv[1]}×dpr ${rs.cv[2]} (not redrawn to size)`);
    if (rs.w < rs.iw - 2) F.push(`${tag}: after rotate full screen width ${rs.w} < ${rs.iw}`);
    if (rs.sw > rs.cw + 1) F.push(`${tag}: after rotate bench scrolls sideways`);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${rel.replace(/\//g, '_')}_${bid}_${prof}_rotated.png`) });
    if (!fs_) await page.setViewportSize(vp); await page.waitForTimeout(300);
    // close
    const cl = page.locator(`#${bid} [aria-label^="Close"], #${bid} .bx, #${bid} button:has-text("⤡ Close")`).filter({ visible: true }).first();
    if (await cl.count() && await cl.isVisible()) { await tap(cl); await page.waitForTimeout(250);
      const after = await page.evaluate(id => ({ max: document.getElementById(id).classList.contains('max'), ov: document.body.classList.contains('maxed') ? 'hidden' : document.body.style.overflow }), bid);
      if (after.max) F.push(`${tag}: ✕ did not close`); if (after.ov === 'hidden') F.push(`${tag}: page scroll still locked after close`);
    } else if (!/Maximise/.test(await ob.textContent())) F.push(`${tag}: no visible ✕ close button in full screen`);
    else { await tap(ob); }
  }
  await ctx.close();
  return { F, W };
}

(async () => {
  const srv = await serve(); const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch(); let bad = 0;
  for (const p of pages()) for (const prof of Object.keys(PROFILES)) {
    let r; try { r = await check(browser, base, p, prof); } catch (e) { r = { F: ['test crashed: ' + e.message.split('\n').slice(0, 3).join(' | ')], W: [] }; }
    console.log(`${r.F.length ? 'FAIL' : 'ok  '} ${prof.padEnd(6)} ${p}`);
    r.F.forEach(x => console.log('     ✗ ' + x)); r.W.forEach(x => console.log('     · ' + x));
    if (r.F.length) bad++;
  }
  await browser.close(); srv.close(); console.log(`\n${bad} page/profile runs with failures`); process.exit(bad ? 1 : 0);
})();
