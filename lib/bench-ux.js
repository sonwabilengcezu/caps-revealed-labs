/* CAPS Revealed · shared full-screen behaviour for the simulation benches (QA 27-12-2026).
   Works with both bench shells (data-* attributes, or the #bMax/#bClose/#gBack ids of Weeks 9–10).
   - wraps everything except the canvas stage in a .rail (display:contents unless phone landscape)
   - adds a caption bar in guided tours: step n of N, back / next, hide or show the text
   - adds a "More" button for secondary controls on phones
   - asks the browser for real full screen on touch devices (Android); falls back to the fixed overlay
   - leaving full screen (Android Back, Esc) closes the bench cleanly */
(function () {
  'use strict';
  const q = (root, sel) => root.querySelector(sel);
  function enhance(root) {
    if (root.__ux) return; root.__ux = true;
    const stage = q(root, '.stage'); if (!stage) return;
    const rail = document.createElement('div'); rail.className = 'rail';
    [...root.children].forEach(c => { if (c !== stage) rail.appendChild(c); });
    root.appendChild(rail);

    const openB = q(root, '[data-open], #bMax'), closeB = q(root, '[data-close], #bClose');
    const back = q(root, '[data-g="back"], #gBack'), fwd = q(root, '[data-g="fwd"], #gFwd'), step = q(root, '[data-gstep], #gStep');
    const cap = q(root, '.gcap'), tools = q(root, '.tools');

    // caption bar for the guided tour
    if (cap && back && fwd && step) {
      const ch = document.createElement('div'); ch.className = 'caphead';
      ch.innerHTML = '<button type="button" class="cb" aria-label="Previous step">◀</button><span class="cs" aria-hidden="true"></span><button type="button" class="cf" aria-label="Next step">▶</button><button type="button" class="cfold" aria-expanded="true">Hide text</button>';
      cap.before(ch);
      ch.querySelector('.cb').onclick = () => back.click();
      ch.querySelector('.cf').onclick = () => fwd.click();
      const fold = ch.querySelector('.cfold');
      fold.onclick = () => { const f = root.classList.toggle('capfold'); fold.textContent = f ? 'Show text' : 'Hide text'; fold.setAttribute('aria-expanded', String(!f)); };
      const sync = () => { ch.querySelector('.cs').textContent = step.textContent; };
      new MutationObserver(sync).observe(step, { childList: true, characterData: true, subtree: true }); sync();
    }
    // More / Less
    if (tools) {
      const mb = document.createElement('button'); mb.type = 'button'; mb.className = 'morebtn'; mb.textContent = '⋯ More'; mb.setAttribute('aria-expanded', 'false');
      mb.onclick = () => { const on = root.classList.toggle('more'); mb.textContent = on ? '✕ Less' : '⋯ More'; mb.setAttribute('aria-expanded', String(on)); };
      tools.appendChild(mb);
    }
    // real full screen on touch devices
    const touch = matchMedia('(pointer:coarse)').matches;
    let wasMax = root.classList.contains('max'), inFS = false;
    new MutationObserver(() => {
      const m = root.classList.contains('max'); if (m === wasMax) return; wasMax = m;
      document.documentElement.classList.toggle('benchopen', m);
      if (m) {
        if (touch && root.requestFullscreen && !document.fullscreenElement) root.requestFullscreen({ navigationUI: 'hide' }).catch(() => { });
      } else {
        root.classList.remove('more');
        const mb = q(root, '.morebtn'); if (mb) { mb.textContent = '⋯ More'; mb.setAttribute('aria-expanded', 'false'); }
        if (document.fullscreenElement === root && document.exitFullscreen) document.exitFullscreen().catch(() => { });
      }
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('fullscreenchange', () => {
      const now = document.fullscreenElement === root;
      if (inFS && !now && root.classList.contains('max') && closeB) closeB.click(); // Back or Esc left full screen: close the bench
      inFS = now;
    });
    void openB;
  }
  const run = () => document.querySelectorAll('.bench').forEach(enhance);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  window.benchUX = { enhance };
})();
