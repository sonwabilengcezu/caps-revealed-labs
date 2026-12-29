# Lesson 6 "Sivi steadies itself": tasks built and every expected output computed by running sivi.py.
import json, sys
sys.path.insert(0, '/home/claude/caps-revealed-labs/lib/sivi')
import sivi

# Model values: g on Earth from the CAPS data sheet; on the Moon and Mars from g = GM/R² with NASA's planetary fact sheet
# (Moon M = 0.073 × 10²⁴ kg, D = 3475 km; Mars M = 0.642 × 10²⁴ kg, D = 6792 km) and G = 6.67 × 10⁻¹¹ N·m²·kg⁻².
EARTH, MOON, MARS = 9.8, 1.61, 3.71
def H(g, place, alt0=0.0, gusts=()):
    return {'cols': 1, 'rows': 1, 'sivi': [1, 1, 'east'], 'hover': {'g': g, 'place': place, 'alt0': alt0, 'roof': 4.0, 'gusts': [list(x) for x in gusts]}}
HOLD = {'hover_hold': {'alt': 2.0, 'tol': 0.05, 't0': 10, 't1': 15}}
tasks = [
 dict(n=1, title='Hover: thrust equals weight', world=H(EARTH, 'Earth', 2.0),
  goal='Sivi\'s drone is hovering 2 m above the floor. Work out its <b>weight</b> and set the rotor thrust equal to it for 10 s. <b>Predict</b>: where will it be after 10 s?',
  why='Two forces act on the drone: the rotors\' <b>thrust</b> up and its <b>weight</b> w = mg down. When they are equal the net force is zero, so by Newton\'s first law the drone keeps its velocity: here, zero. Each <code>fly(T)</code> is one time step of 0.1 s, so 100 steps are 10 s.',
  code="weight = mass() * gravity()\nprint(f'Weight on {place()}: {weight:.2f} N')\nfor step in range(100):\n    fly(weight)\nprint(f'After {clock():.1f} s: {altitude():.2f} m')\n",
  try_='Change <code>fly(weight)</code> to <code>fly(20)</code>. Only 0.4 N more than the weight: what happens, and how quickly?',
  q='The thrust is 19.60 N and the drone does not move. Is any force acting on it?', a='Yes, two: thrust 19.60 N up and weight 19.60 N down. They cancel, so the <b>net</b> force is zero and the velocity stays the same (zero). Hovering is balance, not "no forces".'),
 dict(n=2, title='Gravity elsewhere: the Moon', world=H(MOON, 'the Moon', 2.0),
  goal='Work out g on the Moon from <b>Newton\'s law of universal gravitation</b>, check it against the drone\'s <code>gravity()</code> sensor, and hover there.',
  why='Newton: F = GMm/r². At the surface the force on a mass m is its weight mg, so <b>g = GM/R²</b>, where M and R are the mass and radius of the Moon. The Moon has about 1/81 of Earth\'s mass but a smaller radius too, so g comes out about 1/6 of Earth\'s. <code>6.67e-11</code> is how Python writes 6.67 × 10⁻¹¹.',
  code="G = 6.67e-11\nM = 7.3e22        # mass of the Moon, kg\nR = 1.7375e6      # radius of the Moon, m\ng_moon = G * M / R ** 2\nprint(f'g on the Moon: {g_moon:.2f} m/s²')\nweight = mass() * gravity()\nprint(f'Hover thrust: {weight:.2f} N')\nfor step in range(100):\n    fly(weight)\nprint(f'After {clock():.1f} s: {altitude():.2f} m')\n",
  try_='Replace <code>gravity()</code> with Earth\'s <code>g</code> (9.8). Predict, then run: what does Earth\'s hover thrust do on the Moon?',
  q='Use M = 6.42 × 10²³ kg and R = 3.396 × 10⁶ m to find g on Mars. What thrust holds the 2.0 kg drone there?', a='g = 6.67 × 10⁻¹¹ × 6.42 × 10²³ / (3.396 × 10⁶)² = 3.71 m/s². Thrust = mg = 2.0 × 3.71 = 7.42 N.'),
 dict(n=3, title='Open loop meets a gust', world=H(EARTH, 'Earth', 2.0, [(3, -0.5)]),
  goal='The same hover program as Task 1, but at t = 3 s a <b>downdraft</b> pushes the drone down at 0.5 m/s. <b>Predict</b> what the program will do about it.',
  why='This program never looks at the altitude: it is <b>open loop</b>. It sets the thrust once and hopes. After the gust the forces still balance, so by Newton\'s first law the drone keeps the new velocity, 0.5 m/s downward, until the floor stops it.',
  code="weight = mass() * gravity()\nprint(f'Weight on {place()}: {weight:.2f} N')\nfor step in range(100):\n    fly(weight)\nprint(f'After {clock():.1f} s: {altitude():.2f} m')\n",
  try_='Print <code>altitude()</code> inside the loop every 10 steps (<code>if step % 10 == 0:</code>). How fast does it fall after the gust?',
  q='After the gust, why does the drone sink at a steady 0.5 m/s instead of speeding up?', a='Thrust still equals weight, so the net force is zero and the acceleration is zero. The gust changed the velocity once; nothing changes it back. Falling from 2.00 m at 0.5 m/s takes 4 s, so it reaches the floor at about t = 7 s.'),
 dict(n=4, title='Feedback: correct the error', world=H(EARTH, 'Earth', 2.0, [(3, -0.5)]),
  goal='Close the loop. Every step, <b>measure</b> the altitude, work out the <b>error</b> (target − altitude) and add a correction <code>kp * error</code> to the hover thrust. Run 15 s with the same gust.',
  why='This is a <b>proportional controller</b> (P-control): the further the drone is from the target, the harder it pushes back. <b>kp</b> is the <b>gain</b>, in newtons per metre of error. The loop now senses, thinks and acts every 0.1 s: a <b>closed loop</b>.',
  code="kp = 4\nweight = mass() * gravity()\nfor step in range(150):\n    error = 2.0 - altitude()\n    fly(weight + kp * error)\nprint(f'After {clock():.1f} s: {altitude():.2f} m')\n",
  try_='Change kp to 8. Does the drone still bounce? Is the bounce faster or slower?',
  q='The drone comes back after the gust, but then bounces between about 1.65 m and 2.35 m for ever. Why does P-control alone not stop the bounce?', a='The correction depends only on <b>where</b> the drone is. When it passes 2.00 m the error is zero, but it is still moving, so it overshoots; then the correction pushes it back and it overshoots the other way. Nothing removes the speed: like a mass on a spring, with no friction.'),
 dict(n=5, title='Damping: watch the climb rate', world=H(EARTH, 'Earth', 2.0, [(3, -0.5)]),
  goal='Add a second correction that works against the <b>climb rate</b>: <code>- kd * climb_rate()</code>. Run the same gust again. <b>Predict</b> the altitude after 15 s.',
  why='<code>climb_rate()</code> is the drone\'s velocity, up positive. Subtracting <b>kd × climb rate</b> lowers the thrust while the drone rises and raises it while the drone falls, so the bounce dies away. It works like a car\'s shock absorber. kp looks at <b>where</b> the drone is; kd looks at <b>how fast</b> it is moving.',
  code="kp = 4\nkd = 4\nweight = mass() * gravity()\nfor step in range(150):\n    error = 2.0 - altitude()\n    fly(weight + kp * error - kd * climb_rate())\nprint(f'After {clock():.1f} s: {altitude():.2f} m')\n",
  try_='Try kd = 1 and then kd = 12. Which one still wobbles, and which one creeps back slowly?',
  q='Why is it <b>minus</b> kd × climb_rate, not plus?', a='When the drone climbs, climb_rate is positive and the thrust must drop to slow it; when it falls, climb_rate is negative and minus a negative adds thrust. With a plus sign the "correction" would push the drone faster in the way it is already going.'),
]
MW = [H(EARTH, 'Earth', 0.0, [(6, -0.6)]), H(MOON, 'the Moon', 0.0, [(5, 0.4)]), H(MARS, 'Mars', 0.0, [(7, -0.5)])]
mission = dict(n=6, kind='mission', title='Hover Pilot', badgeId='L6', badge='Lesson 6 · Hover Pilot', worlds=MW, worldLabel='World',
  goalCheck=HOLD,
  goal='Take off from the pad, climb to <b>2.00 m</b> and hold it within <b>± 0.05 m</b> from <b>t = 10 s to t = 15 s</b>. The checker runs your program on <b>Earth</b>, <b>the Moon</b> and <b>Mars</b>, and in each world a gust hits the drone. One program must pass all three.',
  why='Hard-code 19.6 N and the drone stays on the pad on Earth but shoots into the roof on the Moon. Use <code>gravity()</code> for the hover thrust, then let feedback (kp and kd) do the steering. <code>while clock() &lt; 15:</code> keeps flying until 15 s.',
  code="# Hover Pilot: climb from the pad to 2.00 m and hold it (± 0.05 m) from t = 10 s to t = 15 s,\n# on Earth, the Moon and Mars, with a gust in each world.\n# You can use: mass(), gravity(), altitude(), climb_rate(), clock(), fly(T)\nweight = 19.6\nwhile clock() < 15:\n    fly(weight)\n",
  solution="kp = 4\nkd = 4\nweight = mass() * gravity()\nwhile clock() < 15:\n    error = 2.0 - altitude()\n    fly(weight + kp * error - kd * climb_rate())\nprint(f'{place()}: {altitude():.2f} m at {clock():.1f} s')\n",
  q='Leave out the weight term: <code>fly(kp * error - kd * climb_rate())</code> with kp = 20 and kd = 8. Where does the drone settle on each world?', a='At rest the correction must hold the weight: kp × error = mg, so error = mg / kp. Earth: 19.6 / 20 = 0.98 m below the target (it settles at 1.02 m); Mars: 7.42 / 20 = 0.37 m (1.63 m); the Moon: 3.22 / 20 = 0.16 m (1.84 m). The simulator agrees. No single gain suits all three worlds; the weight term from gravity() fixes that.')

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
        rs = sivi.run_all(t['code'], specs, t.get('goalCheck') or {}); print('   starter:', (rs['error'] or '')[:110], rs['fails'][:1])
        t['_sol'] = sol
    out.append(t)
sols = {t['n']: t.pop('_sol') for t in out if '_sol' in t}
json.dump({'id': 'L6', 'tasks': out}, open('/home/claude/sivi_build/l06.json', 'w'), indent=1)
json.dump(sols, open('/home/claude/sivi_build/sol6.json', 'w'), indent=1)
