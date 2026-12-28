#!/usr/bin/env python3
"""film_studio.py shot.json outdir [step_s]: run the code with sivi.py, render every frame in studio.html (1920x1080, 30 fps),
write events.json for rob_sfx.py, then encode outdir/clip.mp4 with sound. shot.json: title, kind, code, spec, target, disp, badge, lesson."""
import json, sys, os, subprocess
sys.path.insert(0, '/home/claude/caps-revealed-labs/lib/sivi'); import sivi
shot = json.load(open(sys.argv[1])); out = sys.argv[2]; step = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
os.makedirs(out, exist_ok=True)
r = sivi.run(shot['code'], shot['spec'], shot.get('goal'))
shot.update(frames=r['frames'], out=r['out'], error=r['error'], passed=r['passed'])
json.dump(shot, open(f'{out}/shot_full.json', 'w'))
js = r'''
const { chromium } = require(process.env.PW); const fs = require('fs');
(async () => {
  const [shotF, out, step] = process.argv.slice(2); const S = JSON.parse(fs.readFileSync(shotF, 'utf8'));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file:///home/claude/caps-revealed-labs/lib/sivi/studio.html'); await p.evaluate(s => { window.SHOT = s; }, S);
  const fps = 30, per = Math.round(step * fps); let k = 0; const ev = [];
  const shot = async () => { await p.screenshot({ path: `${out}/f${String(k++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 }); };
  await p.evaluate(() => STUDIO.frame(0, 1)); for (let j = 0; j < 20; j++) await shot();
  const n = S.frames.length;
  for (let i = 1; i < n; i++) {
    const a = S.frames[i].a; if (a === 'end') break;
    ev.push({ t: k / fps, k: a, d: +step });
    const m = a === 'bump' ? per * 2 : per;
    for (let j = 1; j <= m; j++) { await p.evaluate(([i, t]) => STUDIO.frame(i, t), [i, j / m]); await shot(); }
  }
  const last = n - 1;
  if (S.passed) { ev.push({ t: k / fps, k: 'win' }); for (let j = 0; j < 75; j++) { await p.evaluate(([i, w]) => STUDIO.frame(i, 1, { win: w }), [last, j / 75]); await shot(); } }
  else { await p.evaluate(i => STUDIO.frame(i, 1), last); for (let j = 0; j < 45; j++) await shot(); }
  fs.writeFileSync(`${out}/events.json`, JSON.stringify(ev)); fs.writeFileSync(`${out}/dur.txt`, String(k / fps)); await b.close();
})();
'''
open(f'{out}/_film.js', 'w').write(js)
subprocess.run(['node', f'{out}/_film.js', f'{out}/shot_full.json', out, str(step)], check=True, env=dict(os.environ, PW='/opt/npm-tools/node_modules/playwright/index.js'))
dur = open(f'{out}/dur.txt').read()
subprocess.run(['python3', '/home/claude/sivi_build/rob_sfx.py', f'{out}/events.json', dur, f'{out}/sfx.wav'], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', f'{out}/f%05d.jpg', '-i', f'{out}/sfx.wav', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', f'{out}/clip.mp4'], check=True)
print('clip', out, dur, 's', 'passed', r['passed'], 'error', r['error'])
