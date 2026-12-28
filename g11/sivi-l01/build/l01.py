import json, sys
sys.path.insert(0, '/home/claude/caps-revealed-labs/lib/sivi')
import sivi

W6 = {'cols': 6, 'rows': 4, 'sivi': [1, 1, 'east']}
tasks = [
 dict(n=1, title='First steps', world=W6, disp=False,
  goal='Make Sivi drive three blocks east and report where it is.',
  why='<code>move()</code> drives Sivi one block forward. One block is 1 m. Python runs the lines from top to bottom, one at a time: watch the yellow line move as Sivi moves.',
  code="move()\nmove()\nmove()\nprint('Sivi is at', position())\nprint('Distance travelled:', distance_travelled(), 'm')\n",
  try_='Add two more <code>move()</code> lines. Where does Sivi end? What happens with a third extra one?',
  q='Why must <code>move()</code> have the brackets?', a='The brackets tell Python to <i>do</i> the command (call it). Without them, Python only names the command and Sivi does nothing.'),
 dict(n=2, title='Turn left', world=W6, disp=False,
  goal='Make Sivi reach the corner (4, 3).',
  why='<code>turn_left()</code> turns Sivi a quarter turn anticlockwise on the spot. Sivi has no turn-right command yet: that is on purpose, and you will build one in Lesson 2.',
  code="move()\nmove()\nmove()\nturn_left()\nmove()\nmove()\nprint('Sivi is at', position())\n",
  try_='Make Sivi finish at (4, 3) but <b>facing west</b>. How many extra <code>turn_left()</code> lines do you need?',
  q='Without running it: Sivi faces east and does <code>turn_left()</code> three times. Which way does it face?', a='South. Three quarter turns anticlockwise (east → north → west → south) is the same as one quarter turn clockwise.'),
 dict(n=3, title='Pick up, put down', world={'cols': 6, 'rows': 4, 'sivi': [1, 1, 'east'], 'markers': {'3,1': 1}}, disp=False,
  goal='Carry the parcel from (3, 1) to (5, 1).',
  why='<code>pick_marker()</code> picks up a parcel from the corner Sivi stands on and puts it in Sivi\'s bag. <code>put_marker()</code> puts one down.',
  code="move()\nmove()\npick_marker()\nmove()\nmove()\nput_marker()\nprint('Parcel delivered at', position())\n",
  try_='Delete the <code>pick_marker()</code> line and run. Read Sivi\'s message: why does it refuse?',
  q='Which commands are Sivi <b>acting</b> on the world, and which line only <b>reports</b>?', a='<code>move()</code>, <code>pick_marker()</code> and <code>put_marker()</code> act (motors and gripper). <code>print</code> only reports; it changes nothing in the world.'),
 dict(n=4, title='Crash test: fix the bug', world={'cols': 6, 'rows': 4, 'sivi': [1, 1, 'east'], 'walls': [[3, 1, 'east']]}, disp=False,
  target=[5, 1], goalCheck={'sivi_at': [5, 1]},
  goal='Sivi must reach the green square at (5, 1), but this program drives it into the wall. Run it, read the message, then fix it.',
  why='Real robots crash when the program is wrong, not when the robot is "naughty". Sivi stops and tells you the line. Plan the route around the wall: up one street, across, and down again. Remember: three left turns make one right turn.',
  code="move()\nmove()\nmove()\nmove()\n",
  solution="move()\nmove()\nturn_left()\nmove()\nturn_left()\nturn_left()\nturn_left()\nmove()\nmove()\nturn_left()\nturn_left()\nturn_left()\nmove()\n",
  q='Sivi stopped at line 3. Why does Python not do lines 3 and 4 anyway?', a='The program stops at the first error. A robot that keeps driving after a crash is dangerous, so Sivi stops at once and reports the line.'),
 dict(n=5, title='Distance or displacement?', world={'cols': 8, 'rows': 5, 'sivi': [1, 1, 'east']}, disp=True,
  goal='Drive Sivi 4 m east and 3 m north, then let Python work out the resultant displacement.',
  why='This is Physical Sciences Week 1 in code. Each <code>move()</code> is a displacement of 1 m. <code>displacement()</code> gives the two components (Δx east, Δy north). The size is R = √(Δx² + Δy²) and the direction is tan⁻¹(Δy/Δx) north of east. The red arrow is R; the blue trail is the path.',
  code="move()\nmove()\nmove()\nmove()\nturn_left()\nmove()\nmove()\nmove()\n\ndx, dy = displacement()\nR = math.hypot(dx, dy)\ntheta = math.degrees(math.atan2(dy, dx))\nprint('Components: dx =', dx, 'm, dy =', dy, 'm')\nprint('Distance travelled:', distance_travelled(), 'm')\nprint(f'Displacement: R = {R:.2f} m at {theta:.2f} degrees north of east')\n",
  try_='Change the 4 to 3 and the 3 to 4. Predict R and the angle before you run it.',
  q='The path was 7 m long but the displacement is only 5.00 m. Which one does a GPS "as the crow flies" distance give?', a='The displacement (5.00 m): the straight line from start to finish. The 7 m is the distance travelled along the streets.'),
]
mission = dict(n=6, kind='mission', title='Parcel Run', badgeId='L1', badge='Lesson 1 · Parcel Run',
  world={'cols': 7, 'rows': 4, 'sivi': [1, 1, 'east'], 'markers': {'3,1': 1}, 'walls': [[4, 1, 'east'], [4, 2, 'east']]},
  target=[6, 1], disp=True,
  goalCheck={'markers': {'6,1': 1}, 'exact_markers': True},
  goal='Pick up the parcel at (3, 1) and deliver it to the house at (6, 1), on the other side of the wall. Then print Sivi\'s distance travelled and displacement.',
  why='Use only what you learnt today: <code>move()</code>, <code>turn_left()</code>, <code>pick_marker()</code>, <code>put_marker()</code>. Sketch the route on paper first: engineers plan before they code.',
  code="# Parcel Run: plan the route on paper first.\n# Commands: move(), turn_left(), pick_marker(), put_marker()\n\n\n\n# When the parcel is delivered, report the trip:\ndx, dy = displacement()\nprint('Distance travelled:', distance_travelled(), 'm')\nprint(f'Displacement: {math.hypot(dx, dy):.2f} m east')\n",
  solution="move()\nmove()\npick_marker()\nmove()\nturn_left()\nmove()\nmove()\nturn_left()\nturn_left()\nturn_left()\nmove()\nmove()\nturn_left()\nturn_left()\nturn_left()\nmove()\nmove()\nput_marker()\n\ndx, dy = displacement()\nprint('Distance travelled:', distance_travelled(), 'm')\nprint(f'Displacement: {math.hypot(dx, dy):.2f} m east')\n",
  q='Your trip was longer than 5 m, yet the displacement is 5.00 m east. Explain in one sentence.', a='Displacement depends only on where Sivi started and finished (from (1, 1) to (6, 1), 5 m east); the detour around the wall adds distance but no displacement.')

out = []
for t in tasks + [mission]:
    t = dict(t); t.setdefault('kind', 'task')
    if 'try_' in t: t['try'] = t.pop('try_')
    sol = t.pop('solution', None)
    code = sol or t['code']
    r = sivi.run_all(code, t.get('worlds') or [t['world']], t.get('goalCheck'))
    assert not r['error'], (t['n'], r['error'])
    if t.get('goalCheck'): assert r['passed'], (t['n'], r['fails'])
    t['expected'] = ''.join(r['out']).rstrip('\n') if not sol else None
    if sol: t['solved_out'] = ''.join(r['out']).rstrip('\n')
    print(t['n'], t['title'], '|', ''.join(r['out']).strip().replace('\n', ' / '), '| passed' if r.get('passed') else '')
    # the buggy starter must really crash (task 4)
    if t['n'] == 4:
        rb = sivi.run(t['code'], t['world'], t['goalCheck']); print('   starter:', rb['error'])
    if t['kind'] == 'mission':
        rs = sivi.run(t['code'], t['world'], t['goalCheck']); print('   starter:', rs['error'], rs['fails'])
    out.append(t)
json.dump({'id': 'L1', 'tasks': out}, open('/home/claude/sivi_build/l01.json', 'w'), indent=1)
