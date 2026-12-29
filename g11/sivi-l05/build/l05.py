# Lesson 5 "Sivi measures": tasks built and every expected output computed by running sivi.py.
import json, sys
sys.path.insert(0, '/home/claude/caps-revealed-labs/lib/sivi')
import sivi

C = lambda n, **k: dict({'cols': n, 'rows': 1, 'sivi': [1, 1, 'east']}, **k)
tasks = [
 dict(n=1, title='Read the distance sensor', world=C(8), disp=False,
  goal='Read Sivi\'s distance sensor, drive two blocks, and read it again. <b>Predict</b> both readings first.',
  why='<code>d = distance_ahead()</code> stores the sensor\'s reading in a <b>variable</b> called d. The second time, the same name gets a new value: the old one is replaced. A variable is a labelled box, not a fixed number.',
  code="d = distance_ahead()\nprint('Free floor ahead:', d, 'm')\nmove()\nmove()\nd = distance_ahead()\nprint('After two blocks:', d, 'm')\n",
  try_='Add a third reading after one more <code>move()</code>. What will it say?',
  q='Why does the second print show a different number, even though the line says <code>d</code> again?', a='Line 5 stores a new reading in d, replacing the old 7.0. The variable holds whatever was stored in it last: 5.0.'),
 dict(n=2, title='Count the blocks: does the sensor agree?', world=C(6), disp=False,
  goal='Count the blocks to the wall with a <b>counter</b>, and compare your count with the sensor\'s first reading.',
  why='A counter starts at 0 and goes up by one each time something happens: <code>blocks = blocks + 1</code>. Counting is one way to measure; the sensor is another. Engineers check one against the other.',
  code="start = distance_ahead()\nblocks = 0\nwhile front_is_clear():\n    move()\n    blocks = blocks + 1\nprint('Counted', blocks, 'blocks; the sensor said', start, 'm')\n",
  try_='Use <code>blocks += 1</code> instead of <code>blocks = blocks + 1</code>. Same result?',
  q='The sensor gives 5.0 and the counter gives 5. Why is one a decimal and the other a whole number?', a='The sensor measures a distance, a real number of metres (5.0). The counter counts blocks, a whole number (5). Same length, two kinds of number.'),
 dict(n=3, title='F = ma: parcels make braking harder', world=C(3), disp=False,
  goal='Sivi brakes with the same force, whatever it carries. Work out its deceleration and stopping distance with <b>0, 1 and 2 parcels</b>.',
  why='Newton\'s second law: <b>a = F / m</b>. The braking force stays 3 N, but each parcel adds 0.5 kg, so a gets smaller. From v² = u² + 2aΔx with v = 0, the stopping distance is <b>s = u² / (2a)</b>. <code>**</code> means "to the power of".',
  code="u = speed()\nfor n in range(3):\n    m = mass() + 0.5 * n\n    a = brake_force() / m\n    s = u**2 / (2 * a)\n    print('Parcels:', n, ' a =', round(a, 2), 'm/s²  stops in', round(s, 2), 'm')\n",
  try_='Add a fourth row for 3 parcels. Will 2.5 m of floor be enough?',
  q='The mass goes from 2.0 kg to 3.0 kg. By what factor does the stopping distance grow?', a='a = F/m drops from 1.5 to 1.0 m/s², a factor 1.5, so s = u²/(2a) grows by the same factor: 1.33 m to 2.00 m.'),
 dict(n=4, title='The discriminant decides', world=C(5, bag=2), disp=False,
  goal='Sivi carries 2 parcels. For each braking point d = 1, 2, 3, 4 m from the wall, let the <b>discriminant</b> decide: stops in time, just touches, or hits the wall?',
  why='Braking from u with deceleration a, Sivi has gone x = ut − ½at². It reaches the wall when ½at² − ut + d = 0. The discriminant of this quadratic is <b>Δ = u² − 2ad</b>. Δ &lt; 0: no real root, Sivi never reaches the wall. Δ = 0: one root, it just touches. Δ &gt; 0: it hits, at √Δ m/s.',
  code="import math\nu = speed()\na = brake_force() / total_mass()\nfor d in range(1, 5):\n    disc = u**2 - 2 * a * d\n    if disc < 0:\n        print(d, 'm: stops in time')\n    elif disc == 0:\n        print(d, 'm: just touches the wall')\n    else:\n        print(d, 'm: hits the wall at', round(math.sqrt(disc), 2), 'm/s')\n",
  try_='Change the loop to <code>range(1, 4)</code> and empty the bag in your head: with 0 parcels, a = 1.5 m/s². Which d values are safe now?',
  q='Why is √Δ the speed at which Sivi hits the wall?', a='The root of ½at² − ut + d = 0 is t = (u − √Δ)/a. At that moment v = u − at = u − (u − √Δ) = √Δ.'),
 dict(n=5, title='Bug hunt: ^ is not "to the power of"', world=C(3), disp=False,
  goal='This program should print Sivi\'s stopping distance with no parcels: 1.33 m. Python stops with an error. Find the bug.',
  why='In maths books u² is often typed <code>u^2</code>. In Python <code>^</code> means something else (it works on the bits of whole numbers), so with a decimal like 2.0 Python refuses. Powers use <code>**</code>.',
  code="u = speed()\na = brake_force() / total_mass()\ns = u^2 / (2 * a)\nprint('Stopping distance:', round(s, 2), 'm')\n",
  solution="u = speed()\na = brake_force() / total_mass()\ns = u**2 / (2 * a)\nprint('Stopping distance:', round(s, 2), 'm')\n",
  q='What does <code>2 ** 3</code> give, and what is it in maths?', a='8: two to the power three, 2³.'),
]
SW = lambda n: {'cols': 8, 'rows': 1, 'sivi': [1, 1, 'east'], 'bag': n, 'dock': 1.0}
mission = dict(n=6, kind='mission', title='Safe Stop', badgeId='L5', badge='Lesson 5 · Safe Stop', worlds=[SW(0), SW(1), SW(2)], worldLabel='Parcels', disp=False,
  goalCheck={'safe_stop': 1.0},
  goal='Deliver Sivi to the <b>loading dock</b>: the last 1 m before the wall. Drive towards the wall at cruising speed, then <code>brake()</code> so that Sivi stops in the dock <b>without touching the wall</b>. Sivi carries 0, 1 or 2 parcels in the three worlds, and the checker runs your program in all of them.',
  why='Brake too early and Sivi stops short of the dock; too late and it hits the wall. The right moment depends on the mass, so the program must <b>measure</b> (<code>distance_ahead()</code>, <code>total_mass()</code>) and <b>calculate</b>. Before each move ask: if I drive one more block, can I still stop in time?',
  code="# Safe Stop: stop in the loading dock (the last 1 m before the wall) without touching the wall.\n# You can use: speed(), brake_force(), total_mass(), distance_ahead(), move(), brake()\nu = speed()\na = brake_force() / total_mass()\n\nbrake()\n",
  solution="u = speed()\na = brake_force() / total_mass()\n\ndef safe(d):\n    return u**2 - 2 * a * d < 0\n\nwhile safe(distance_ahead() - 1):\n    move()\nprint('Braking with', distance_ahead(), 'm to go')\nbrake()\nprint('Stopped', round(distance_ahead(), 2), 'm from the wall')\n",
  q='With 2 parcels, why does Sivi brake at 3 m and not at 2 m?', a='a = 3 N / 3.0 kg = 1.0 m/s². At 2 m, Δ = 2² − 2 × 1.0 × 2 = 0: Sivi would just touch the wall. At 3 m, Δ = −2 < 0: it stops 1.00 m from the wall, inside the dock.')

out = []
for t in tasks + [mission]:
    t = dict(t); t.setdefault('kind', 'task')
    if 'try_' in t: t['try'] = t.pop('try_')
    sol = t.pop('solution', None); code = sol or t['code']
    specs = t.get('worlds') or [t['world']]
    for i, sp in enumerate(specs):
        r = sivi.run(code, sp, t.get('goalCheck'))
        assert not r['error'], (t['n'], i, r['error'])
        if t.get('goalCheck'): assert r['passed'], (t['n'], i, r['fails'])
        print(t['n'], i, t['title'][:30], '|', ''.join(r['out']).strip().replace('\n', ' / '), '| passed' if r.get('passed') else '', '| steps', len(r['frames']))
    r = sivi.run_all(code, specs, t.get('goalCheck'))
    t['expected'] = ''.join(r['out']).rstrip('\n') if not sol else None
    if sol:
        rs = sivi.run_all(t['code'], specs, t.get('goalCheck') or {}); print('   starter:', (rs['error'] or '')[:90], rs['fails'][:1])
        t['_sol'] = sol
    out.append(t)
sols = {t['n']: t.pop('_sol') for t in out if '_sol' in t}
json.dump({'id': 'L5', 'tasks': out}, open('/home/claude/sivi_build/l05.json', 'w'), indent=1)
json.dump(sols, open('/home/claude/sivi_build/sol5.json', 'w'), indent=1)
