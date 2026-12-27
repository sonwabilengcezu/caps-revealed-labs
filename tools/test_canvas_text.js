#!/usr/bin/env node
// Canvas text QA for the simulation benches: records every fillText call (its box on screen, after the
// canvas transform) and reports (1) labels that overlap each other, (2) labels smaller than 12 CSS px,
// (3) labels cut off at the canvas edge. Runs each bench in page mode and full screen, phone portrait and
// landscape (Galaxy A36 size) and laptop, in free play and at every guided-tour step.
// Usage: node tools/test_canvas_text.js [pageFilter] [--min=12]
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2); const filt = args.find(a => !a.startsWith('--')) || '';
const MINPX = +((args.find(a => a.startsWith('--min=')) || '--min=12').split('=')[1]);
const PAGES = ['g11/phy-t1-w09/index.html', 'g11/phy-t1-w10/index.html', 'g12/mat-t1-w08-11/index.html', 'g12/phy-t1-w08/index.html', 'g12/phy-t1-w09/index.html'].filter(p => p.includes(filt));
function serve() { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r(s))); }
const VIEWS = { 'phone-portrait': { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 }, 'phone-landscape': { viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 }, laptop: { viewport: { width: 1366, height: 768 } } };
const HOOK = () => {
  window.__TX = new Map();
  const P = CanvasRenderingContext2D.prototype, orig = P.fillText, clear = P.fillRect;
  P.fillRect = function (x, y, w, h) { const t = this.getTransform(); if (Math.abs(x) < 1 && Math.abs(y) < 1 && t.a === t.d && w * t.a >= this.canvas.width - 2 && h * t.d >= this.canvas.height - 2) window.__TX.set(this.canvas, []); return clear.apply(this, arguments); };
  P.fillText = function (s, x, y) {
    try { const m = this.measureText(s), t = this.getTransform(), dpr = this.canvas.width / (this.canvas.clientWidth || this.canvas.width);
      const asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent, l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight;
      const pts = [[x - l, y - asc], [x + r, y - asc], [x - l, y + desc], [x + r, y + desc]].map(([px, py]) => [(t.a * px + t.c * py + t.e) / dpr, (t.b * px + t.d * py + t.f) / dpr]);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const fs = parseFloat(/(\d+(\.\d+)?)px/.exec(this.font)[1]) * Math.hypot(t.a, t.b) / dpr;
      if (String(s).trim()) { const L = window.__TX.get(this.canvas) || []; L.push({ s: String(s), x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), fs }); window.__TX.set(this.canvas, L); }
    } catch (e) { }
    return orig.apply(this, arguments);
  };
};
const ANALYSE = (id, MINPX) => {
  const cv = document.getElementById(id).querySelector('canvas'); const L = window.__TX.get(cv) || []; const W = cv.clientWidth, H = cv.clientHeight;
  const vis = L.filter(t => t.x1 > 0 && t.x0 < W && t.y1 > 0 && t.y0 < H);
  const over = []; for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const a = vis[i], b = vis[j];
    const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ix > 1.5 && iy > 1.5 && !(a.s === b.s && Math.abs(a.x0 - b.x0) < 1 && Math.abs(a.y0 - b.y0) < 1)) over.push(`"${a.s}" × "${b.s}"`); }
  const small = [...new Set(vis.filter(t => t.fs < MINPX - 0.05).map(t => `"${t.s}" ${t.fs.toFixed(1)}px`))];
  const cut = [...new Set(vis.filter(t => t.x0 < -1 || t.x1 > W + 1 || t.y0 < -1 || t.y1 > H + 1).map(t => `"${t.s}" [${Math.round(t.x0)},${Math.round(t.y0)}–${Math.round(t.x1)},${Math.round(t.y1)} in ${W}×${H}]`))];
  return { n: vis.length, over: [...new Set(over)], small, cut };
};
(async () => {
  const srv = await serve(); const base = `http://127.0.0.1:${srv.address().port}/`; const browser = await chromium.launch();
  const tally = { over: 0, small: 0, cut: 0 };
  for (const p of PAGES) for (const [vn, vo] of Object.entries(VIEWS)) {
    const ctx = await browser.newContext(vo); await ctx.addInitScript(HOOK); await ctx.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
    const page = await ctx.newPage(); await page.goto(base + p); await page.waitForTimeout(600);
    const ids = await page.evaluate(() => [...document.querySelectorAll('.bench')].map(b => b.id));
    for (const id of ids) for (const mode of ['page', 'full']) {
      if (mode === 'full') { const o = page.locator(`#${id} button`, { hasText: 'Open bench' }); await o.scrollIntoViewIfNeeded(); await o.click(); await page.waitForTimeout(400); }
      else { await page.locator(`#${id}`).scrollIntoViewIfNeeded(); await page.waitForTimeout(300); }
      const runs = [];
      const take = async st => { const r = await page.evaluate(([id, m, f]) => (new Function('return ' + f)())(id, m), [id, MINPX, ANALYSE.toString()]); runs.push([st, r]); };
      await take('free');
      const g = page.locator(`#${id} button[data-m=guide]`).filter({ visible: true });
      if (await g.count()) { await g.first().click(); await page.waitForTimeout(300);
        const pause = page.locator(`#${id} [aria-label="Pause"]`).filter({ visible: true }); if (await pause.count()) await pause.first().click();
        const n = await page.evaluate(id => { const s = document.querySelector(`#${id} [data-gstep], #${id} #gStep`); const m = /of (\d+)/.exec(s ? s.textContent : ''); return m ? +m[1] : 0; }, id);
        for (let i = 1; i <= n; i++) { await page.waitForTimeout(1300); await take('step ' + i); if (i < n) await page.evaluate(id => document.querySelector(`#${id} [data-g="fwd"], #${id} #gFwd`).click(), id); }
        await page.evaluate(id => document.querySelector(`#${id} button[data-m=free]`).click(), id); await page.waitForTimeout(200);
      }
      for (const [st, r] of runs) { if (!r) continue; const bad = r.over.length || r.small.length || r.cut.length; tally.over += r.over.length; tally.small += r.small.length; tally.cut += r.cut.length;
        if (bad) console.log(`${p.split('/')[1]} #${id} ${vn} ${mode} ${st}: ${r.over.length ? 'OVERLAP ' + r.over.slice(0, 6).join('; ') + ' ' : ''}${r.small.length ? 'SMALL ' + r.small.slice(0, 6).join(', ') + (r.small.length > 6 ? ` (+${r.small.length - 6})` : '') + ' ' : ''}${r.cut.length ? 'CUT ' + r.cut.slice(0, 4).join(', ') : ''}`); }
      if (mode === 'full') { await page.locator(`#${id} [aria-label^="Close"]`).filter({ visible: true }).first().click(); await page.waitForTimeout(250); }
    }
    await ctx.close();
  }
  console.log(`\nTOTAL overlaps ${tally.over} · labels under ${MINPX}px ${tally.small} · cut at edge ${tally.cut}`);
  await browser.close(); srv.close();
})();
