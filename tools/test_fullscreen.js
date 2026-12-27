#!/usr/bin/env node
// Bench full screen on a touch phone (Galaxy A36 size): Fullscreen API entered on open; leaving full screen
// (Android Back / Esc), the ✕ button and the browser Back button all close the bench cleanly.
// Usage: node tools/test_fullscreen.js   (serves the repo itself)
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '..');
function serve() { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r(s))); }
const { chromium } = require('playwright');
(async () => { const srv = await serve(); const BASE = `http://127.0.0.1:${srv.address().port}/`; let bad = 0; const b = await chromium.launch(); const c = await b.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,deviceScaleFactor:2.625}); const p = await c.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
for (const [u,id] of [['g11/phy-t1-w09/index.html','bench'],['g11/phy-t1-w10/index.html','bench'],['g12/mat-t1-w08-11/index.html','aB'],['g12/mat-t1-w08-11/index.html','tB'],['g12/phy-t1-w08/index.html','cB'],['g12/phy-t1-w08/index.html','dB']]) {
await p.goto(BASE + u); await p.waitForTimeout(500);
const o = p.locator(`#${id} button`,{hasText:'Open bench'}); await o.scrollIntoViewIfNeeded(); await o.tap(); await p.waitForTimeout(500);
console.log(u,'open: max', await p.evaluate(id=>[document.getElementById(id).classList.contains('max'), document.fullscreenElement&&document.fullscreenElement.id, history.length, document.documentElement.className],id));
await p.evaluate(()=>document.exitFullscreen()); await p.waitForTimeout(600);
console.log(u,'after leaving fullscreen (Android Back):', await p.evaluate(id=>[document.getElementById(id).classList.contains('max'), !!document.fullscreenElement, document.documentElement.className, document.body.style.overflow],id));
await o.tap(); await p.waitForTimeout(400); await p.locator(`#${id} [aria-label^=Close]`).tap(); await p.waitForTimeout(500);
console.log(u,'after ✕:', await p.evaluate(id=>[document.getElementById(id).classList.contains('max'), !!document.fullscreenElement],id));
await o.tap(); await p.waitForTimeout(400); await p.goBack().catch(()=>{}); await p.waitForTimeout(600);
console.log(u,'after history back:', await p.evaluate(id=>[document.getElementById(id).classList.contains('max'), !!document.fullscreenElement, location.pathname],id));
}
console.log('errors', errs); await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);})();
