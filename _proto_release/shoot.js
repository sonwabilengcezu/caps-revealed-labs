#!/usr/bin/env node
// Prototype test: phone viewport (Samsung A36, 412x915, DPR 2.625, touch), Let go mode. Usage: node _proto_release/shoot.js
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
function serve() { const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r(s))); }
(async () => {
  const srv = await serve(), url = `http://127.0.0.1:${srv.address().port}/_proto_release/index.html`, browser = await chromium.launch();
  for (const [on, vp] of [['portrait', { width: 412, height: 915 }], ['landscape', { width: 915, height: 412 }]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(e.stack));
    await page.goto(url); await page.waitForTimeout(500);
    // 1. physics check, headless: energy and momentum over a full run, compared with hand values
    if (on === 'portrait') {
      const chk = await page.evaluate(() => { const { relSetup, relStep, relForce, setRel } = window.__rel, B = window.__bench.B, K = 9.0e9;
        setRel(true); relSetup(2, 3, 0.2, 1, 10); const [a, b] = B.ch; const F0 = Math.abs(relForce(a, b));
        const E = () => 0.5 * a.m / 1000 * a.v ** 2 + 0.5 * b.m / 1000 * b.v ** 2 + K * a.q * 1e-9 * b.q * 1e-9 / ((b.x - a.x) / 1000);
        const E0 = E(); for (let i = 0; i < 100000; i++) relStep(2e-5); // 2 s
        const out = { F0, hand: 9.0e9 * 2e-9 * 3e-9 / 0.1 ** 2, a1: F0 / 2e-4, a2: F0 / 1e-3, after2s_r_m: (b.x - a.x) / 1000, v1: a.v, v2: b.v, p: a.m / 1000 * a.v + b.m / 1000 * b.v, dE_rel: (E() - E0) / E0 };
        // attraction: +4 nC and −4 nC, 0.2 g each, 10 cm: time to touch vs analytic two-body free fall
        relSetup(4, -4, 0.2, 0.2, 10); let t = 0; const [c, d] = B.ch; while (d.x - c.x > 24 && t < 100) { relStep(2e-5); t += 2e-5; }
        const mu = 0.2e-3 * 0.2e-3 / 0.4e-3, kq = K * 16e-18, r0 = 0.1, r1 = 0.024; // analytic: t = sqrt(mu r0^3/(2kq)) [sqrt(x(1-x)) + acos(sqrt x)], x = r1/r0
        const x = r1 / r0, tA = Math.sqrt(mu * r0 ** 3 / (2 * kq)) * (Math.sqrt(x * (1 - x)) + Math.acos(Math.sqrt(x)));
        out.touch_sim = t; out.touch_analytic = tA; setRel(false); return out; });
      console.log('physics', JSON.stringify(chk));
    }
    await page.locator('#bMax').scrollIntoViewIfNeeded(); await page.locator('#bMax').tap(); await page.waitForTimeout(400);
    await page.locator('#bRel').tap(); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, `${on}_1_set.png`) });
    await page.locator('#rGo').tap(); await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, `${on}_2_moving.png`) });
    await page.waitForTimeout(6000); await page.screenshot({ path: path.join(OUT, `${on}_3_end.png`) });
    // attraction, unequal masses
    await page.locator('#rReset').tap(); await page.selectOption('#rQ2', '-3'); await page.selectOption('#rM2', '2'); await page.selectOption('#rR', '20'); await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT, `${on}_4_attract_set.png`) });
    await page.locator('#rGo').tap(); await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, `${on}_5_attract_moving.png`) });
    await page.waitForTimeout(6000); await page.screenshot({ path: path.join(OUT, `${on}_6_attract_end.png`) });
    console.log(on, 'readout:', (await page.locator('#bOut').innerText()).replace(/\n/g, ' | '));
    const lay = await page.evaluate(() => { const vh = innerHeight, vw = innerWidth; const els = [...document.querySelectorAll('#bench button, #bench select')].filter(x => x.checkVisibility());
      return { offscreen: els.filter(x => { const r = x.getBoundingClientRect(); return r.bottom > vh + 1 || r.right > vw + 1; }).map(x => x.id || x.textContent.trim().slice(0, 10)), small: els.filter(x => { const r = x.getBoundingClientRect(); return r.height < 40; }).map(x => x.id || x.textContent.trim().slice(0, 10)) }; });
    console.log(on, 'layout', JSON.stringify(lay)); if (errs.length) console.log('page errors', errs);
    await ctx.close(); }
  await browser.close(); srv.close(); })();
