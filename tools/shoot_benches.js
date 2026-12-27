#!/usr/bin/env node
// Screenshots of every simulation bench, opened full screen, on a Samsung Galaxy A36-sized phone
// (412x915 CSS px, DPR 2.625, touch) in portrait and landscape, in free play and guided tour.
// Also prints a layout report: canvas share of the screen, whether caption/readout/controls are on screen.
// Also: a laptop (1366x768, mouse) run, and every run in the light and the dark colour scheme; the report flags any visible
// bench control whose text contrast against its own background is below 3:1 (white-on-white in dark mode).
// Usage: node tools/shoot_benches.js OUTDIR [pageFilter] [--schemes=light,dark] [--views=portrait,landscape,laptop]
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const ARGS = process.argv.slice(2).filter(a => !a.startsWith('--')), OPT = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const OUT = ARGS[0] || '/tmp/bench-shots'; const filt = ARGS[1] || '';
const SCHEMES = (OPT('schemes') || 'light,dark').split(','), VIEWS = (OPT('views') || 'portrait,landscape,laptop').split(',');
fs.mkdirSync(OUT, { recursive: true });
const PAGES = ['g11/phy-t1-w09/index.html', 'g11/phy-t1-w10/index.html', 'g12/mat-t1-w08-11/index.html', 'g12/phy-t1-w08/index.html', 'g12/phy-t1-w09/index.html'].filter(p => p.includes(filt));
function serve() {
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r(s)));
}
const ORIENT = { portrait: { width: 412, height: 915 }, landscape: { width: 915, height: 412 }, laptop: { width: 1366, height: 768 } };
const REPORT = id => {
  const b = document.getElementById(id), vw = innerWidth, vh = innerHeight;
  const on = el => { if (!el || !el.checkVisibility()) return 'hidden'; const r = el.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) return 'off-screen'; return r.bottom > vh + 1 || r.top < -1 ? 'partly' : 'on'; };
  const cv = b.querySelector('canvas'); const cr = cv.getBoundingClientRect();
  const btns = [...b.querySelectorAll('button, select')].filter(x => x.checkVisibility());
  const offBtns = btns.filter(x => { const r = x.getBoundingClientRect(); return r.bottom > vh + 1 || r.top < -1 || r.right > vw + 1; }).map(x => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 14));
  const small = btns.filter(x => { const r = x.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length;
  const bar = b.querySelector('.tools'); const br = bar.getBoundingClientRect();
  // text contrast of each visible control against the first opaque background behind it
  const rgb = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const lum = c => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > 0.5) return c; } return { r: 255, g: 255, b: 255 }; };
  const lowContrast = btns.filter(x => (x.textContent || '').trim()).map(x => { const f = rgb(getComputedStyle(x).color), g = bgOf(x), L1 = lum(f), L2 = lum(g), cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); return [x.textContent.trim().slice(0, 12), Math.round(cr * 10) / 10]; }).filter(([, cr]) => cr < 3);
  return { lowContrast, bar: on(bar) + '@' + Math.round(br.top) + '-' + Math.round(br.bottom), canvas: Math.round(100 * cr.width * cr.height / (vw * vh)) + '%', cvH: Math.round(cr.height), caption: on(b.querySelector('.gcap')), readout: on(b.querySelector('.read')), scrollsInside: b.scrollHeight > b.clientHeight + 2, pageScroll: document.documentElement.scrollWidth > vw + 1, offscreenControls: offBtns, under44: small, small44: btns.filter(x => { const r = x.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(x => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 10) + ' ' + Math.round(x.getBoundingClientRect().width) + 'x' + Math.round(x.getBoundingClientRect().height)), controls: btns.length };
};
(async () => {
  const srv = await serve(); const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  for (const p of PAGES) for (const scheme of SCHEMES) for (const [on0, vp] of Object.entries(ORIENT).filter(([k]) => VIEWS.includes(k))) {
    const lap = on0 === 'laptop', on = scheme === 'light' ? on0 : on0 + '-dark';
    const ctx = await browser.newContext(lap ? { viewport: vp, colorScheme: scheme } : { viewport: vp, colorScheme: scheme, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A366B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' });
    const tap = loc => lap ? loc.click() : loc.tap();
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(base + p); await page.waitForTimeout(600);
    const ids = await page.evaluate(() => [...document.querySelectorAll('.bench')].map(b => b.id));
    for (const id of ids) {
      const open = page.locator(`#${id} button`, { hasText: 'Open bench' }).first();
      await open.scrollIntoViewIfNeeded(); await tap(open); await page.waitForTimeout(500);
      const tag = `${p.split('/')[1]}_${id}_${on}`;
      await page.screenshot({ path: path.join(OUT, tag + '_free.png') });
      console.log(tag, 'free ', JSON.stringify(await page.evaluate(REPORT, id)));
      const mb = page.locator(`#${id} .morebtn`).filter({ visible: true });
      if (await mb.count()) { await tap(mb.first()); await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, tag + '_more.png') }); console.log(tag, 'more ', JSON.stringify(await page.evaluate(REPORT, id))); await tap(mb.first()); await page.waitForTimeout(200); }
      const g = page.locator(`#${id} button[data-m=guide]`).first();
      if (await g.isVisible()) { await tap(g); await page.waitForTimeout(900);
        const pause = page.locator(`#${id} [aria-label="Pause"]`).filter({ visible: true }); if (await pause.count()) await tap(pause.first());
        await page.waitForTimeout(200);
        await page.screenshot({ path: path.join(OUT, tag + '_tour.png') });
        console.log(tag, 'tour ', JSON.stringify(await page.evaluate(REPORT, id)));
        const fr = page.locator(`#${id} button[data-m=free]`).filter({ visible: true }); if (await fr.count()) await tap(fr.first()); else await page.evaluate(id => document.querySelector(`#${id} button[data-m=free]`).click(), id);
      }
      const close = page.locator(`#${id} [aria-label^="Close"]`).filter({ visible: true }).first();
      if (await close.count()) await tap(close); await page.waitForTimeout(300);
    }
    if (errs.length) console.log('  page errors:', errs);
    await ctx.close();
  }
  await browser.close(); srv.close();
})();
