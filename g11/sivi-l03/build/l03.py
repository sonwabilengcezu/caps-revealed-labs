# Lesson 3 "Sivi on repeat": tasks built and every expected output computed by running sivi.py.
import json, sys
sys.path.insert(0, '/home/claude/caps-revealed-labs/lib/sivi')
import sivi

C = lambda n, **k: dict({'cols': n, 'rows': 1, 'sivi': [1, 1, 'east']}, **k)
tasks = [
 dict(n=1, title='Repeat it: the for loop', world=C(7), disp=False,
  goal='Drive Sivi five blocks east with <b>two lines</b> of code instead of five.',
  why='<code>for step in range(5):</code> repeats the indented <b>body</b> once for each value of <code>step</code>: 0, 1, 2, 3, 4. Each pass is an <b>iteration</b>. Step through and watch the <code>step</code> chip count up, and watch Python go back to the loop header after every <code>move()</code>.',
  code="for step in range(5):\n    move()\nprint('Sivi is at', position())\n",
  try_='Change 5 to 6, then to 7. What happens at 7, and why?',
  q='How many times does the body run, and what is the last value of <code>step</code>?', a='Five times; <code>step</code> takes the values 0, 1, 2, 3, 4, so the last value is 4. <code>range(5)</code> starts at 0 and stops before 5.'),
 dict(n=2, title='A loop with a bigger body: the square', world={'cols': 5, 'rows': 5, 'sivi': [1, 1, 'east']}, disp=True,
  goal='Drive a 2 m by 2 m square with a loop, and show that it is a closed path.',
  why='The body can hold several lines: two moves and a turn make one side and one corner. Repeat it four times. This is composition again: a <b>pattern</b> of small steps, repeated. And from Lesson 2: a closed path has a zero resultant.',
  code="for side in range(4):\n    move()\n    move()\n    turn_left()\n\ndx, dy = displacement()\nprint('Back home: dx =', dx, 'm, dy =', dy, 'm')\nprint('Distance travelled:', distance_travelled(), 'm')\n",
  try_='Make a 3 m by 3 m square. Which numbers change, and which stay the same?',
  q='The square has 4 sides of 2 m. Why is the displacement zero when the distance is 8 m?', a='Sivi ends where it started, so the components add to zero: Σ Δx = 2 + 0 − 2 + 0 = 0 m and Σ Δy = 0 + 2 + 0 − 2 = 0 m.'),
 dict(n=3, title='Repeat until: the while loop', world=C(9), disp=False,
  goal='Drive to the end of a corridor of <b>unknown length</b> and count the moves.',
  why='<code>while front_is_clear():</code> asks the front sensor <b>before every pass</b>: True means "run the body again", False means "stop". You do not need to know the length. <code>moves += 1</code> adds one to a <b>counter</b> each time.',
  code="moves = 0\nwhile front_is_clear():\n    move()\n    moves += 1\nprint('Moves:', moves)\nprint('Corridor length:', moves + 1, 'blocks')\n",
  try_='The same program works in a corridor of any length. What would a for loop need to know that the while loop does not?',
  q='When does the while loop check its condition: before or after the body?', a='Before every pass. When the wall is directly in front, front_is_clear() is False, the body does not run, and Python goes on to the line after the loop.'),
 dict(n=4, title='Constant speed: motor force = friction', world=C(8, floors={'4,1': 'carpet', '5,1': 'carpet', '6,1': 'carpet'}), disp=False,
  goal='Sivi drives along tiles and carpet at <b>constant speed</b>. Work out the motor force it needs on every block.',
  why='Constant velocity means acceleration is zero, so the net force is zero (Newton\'s first law). The motor\'s forward force must balance the friction force exactly: <b>F<sub>motor</sub> = f<sub>k</sub> = μ<sub>k</sub>N = μ<sub>k</sub>mg</b> on a level floor. <code>mu_k()</code> gives the kinetic friction coefficient of the floor under Sivi, <code>mass()</code> gives 2.0 kg, and <code>g</code> is 9.8 m·s⁻².',
  code="m = mass()\nfor block in range(7):\n    move()\n    f = mu_k() * m * g\n    print(f'block {block + 2}: {floor():6} f = {f:.2f} N, so motor force = {f:.2f} N')\n",
  try_='Starting from rest needs more: the motor must beat <b>static</b> friction, μ<sub>s</sub>mg. Print <code>mu_s() * m * g</code> on the first block and compare.',
  q='On carpet Sivi needs about twice the force of tiles. Does that make Sivi go faster on tiles if the motor force stays at 10.78 N?', a='Yes: on tiles the 10.78 N motor force is more than the 5.88 N friction, so there is a net forward force and Sivi accelerates (F_net = ma). At constant speed the forces must balance.'),
 dict(n=5, title='Bug hunt: one step too many', world=C(6), target=[6, 1], goalCheck={'sivi_at': [6, 1]}, disp=False,
  goal='Sivi should reach the green square at the end of this 6-block corridor. It crashes. Find out why.',
  why='A corridor of 6 blocks has 6 corners but only <b>5 gaps</b> between them. Counting the corners instead of the gaps is the most famous bug in programming: the <b>off-by-one</b> (or fencepost) error. Step through and watch <code>step</code> when the bump happens.',
  code="for step in range(6):\n    move()\n",
  solution="for step in range(5):\n    move()\n",
  q='Name two ways to fix it.', a='Use range(5), the number of gaps; or use while front_is_clear(): move(), which needs no count at all.'),
]
CW = [C(6, markers={'2,1': 1, '4,1': 2}, floors={'3,1': 'carpet', '4,1': 'carpet'}),
      C(9, markers={'1,1': 1, '5,1': 1, '6,1': 3, '9,1': 1}, floors={'6,1': 'carpet', '7,1': 'carpet'}),
      C(12, markers={'3,1': 2, '7,1': 1, '8,1': 1, '12,1': 2}, floors={'6,1': 'carpet', '7,1': 'carpet', '8,1': 'carpet', '9,1': 'carpet'})]
mission = dict(n=6, kind='mission', title='Corridor Cleaner', badgeId='L3', badge='Lesson 3 · Corridor Cleaner', worlds=CW, worldLabel='Corridor', disp=False,
  goalCheck={'markers': {}, 'exact_markers': True, 'loops': 1},
  goal='Clear <b>every</b> parcel from the corridor, then report how many you collected and the largest motor force Sivi needed at constant speed. The checker runs your program in <b>three corridors</b> of different lengths, with piles of 1, 2 or 3 parcels and some carpet.',
  why='You do not know the length or how many parcels lie on each block, so a list of commands cannot work everywhere. Loops can: an outer loop for "drive to the end", an inner loop for "pick up while there is a parcel here". Use the Corridor buttons to watch your program in each world.',
  code="# Corridor Cleaner: you do not know the length, or how many parcels lie on each block.\n# Sensors you can use: front_is_clear(), markers_present(); physics: mu_k(), mass(), g\ncollected = 0\nf_max = 0\n\n\n\nprint('Parcels collected:', collected)\nprint(f'Largest motor force needed at constant speed: {f_max:.2f} N')\n",
  solution="""def clean_here():
    n = 0
    while markers_present():
        pick_marker()
        n += 1
    return n

collected = clean_here()
f_max = mu_k() * mass() * g
while front_is_clear():
    move()
    collected += clean_here()
    f_max = max(f_max, mu_k() * mass() * g)

print('Parcels collected:', collected)
print(f'Largest motor force needed at constant speed: {f_max:.2f} N')
""",
  q='Why does the program call clean_here() once before the while loop?', a='Sivi may start on a block with parcels (corridor 2 has one at (1, 1)). The loop moves first and cleans after, so without the first call that pile would be missed: another off-by-one.')

out = []
for t in tasks + [mission]:
    t = dict(t); t.setdefault('kind', 'task')
    if 'try_' in t: t['try'] = t.pop('try_')
    sol = t.pop('solution', None)
    code = sol or t['code']
    specs = t.get('worlds') or [t['world']]
    for i, sp in enumerate(specs):
        r = sivi.run(code, sp, t.get('goalCheck'))
        assert not r['error'], (t['n'], i, r['error'])
        if t.get('goalCheck'): assert r['passed'], (t['n'], i, r['fails'])
        print(t['n'], i, t['title'], '|', ''.join(r['out']).strip().replace('\n', ' / '), '| passed' if r.get('passed') else '', '| steps', len(r['frames']))
    r = sivi.run_all(code, specs, t.get('goalCheck'))
    t['expected'] = ''.join(r['out']).rstrip('\n') if not sol else None
    if sol:
        rs = sivi.run_all(t['code'], specs, t['goalCheck']); print('   starter:', rs['error'], rs['fails'][:2])
        t['_sol'] = sol
    out.append(t)
sols = {t['n']: t.pop('_sol') for t in out if '_sol' in t}
json.dump({'id': 'L3', 'tasks': out}, open('/home/claude/sivi_build/l03.json', 'w'), indent=1)
json.dump(sols, open('/home/claude/sivi_build/sol3.json', 'w'), indent=1)
