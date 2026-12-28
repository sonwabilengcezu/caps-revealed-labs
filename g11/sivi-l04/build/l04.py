# Lesson 4 "Sivi decides": tasks built and every expected output computed by running sivi.py.
import json, sys
sys.path.insert(0, '/home/claude/caps-revealed-labs/lib/sivi')
import sivi

C = lambda n, **k: dict({'cols': n, 'rows': 1, 'sivi': [1, 1, 'east']}, **k)
CORNER = {'cols': 4, 'rows': 3, 'sivi': [1, 1, 'east'], 'walls': [[1, 1, 'north'], [2, 1, 'north'], [3, 1, 'north'], [4, 2, 'west'], [4, 3, 'west']]}
FN = "def force_needed(angle):\n    return total_mass() * g * (math.sin(math.radians(angle)) + mu_k() * math.cos(math.radians(angle)))\n"
tasks = [
 dict(n=1, title='if: only when there is a parcel', world=C(7, markers={'2,1': 1, '4,1': 1, '5,1': 1}), goalCheck={'markers': {}}, disp=False,
  goal='Drive to the end of the corridor and pick up a parcel <b>only on the blocks where one is lying</b>.',
  why='<code>pick_marker()</code> on an empty block is an error. <code>if markers_present():</code> asks the floor sensor first: the indented line runs <b>only when the answer is True</b>. On the other blocks Python skips it.',
  code="for step in range(6):\n    move()\n    if markers_present():\n        pick_marker()\nprint('Parcels in the bag:', bag_count())\n",
  try_='Delete the if line and move <code>pick_marker()</code> back to the left by one level. Run it. What happens on block 3, and why?',
  q='How many times does the loop body run, and how many times does <code>pick_marker()</code> run?', a='The body runs 6 times (range(6)). pick_marker() runs only 3 times: on blocks 2, 4 and 5, where markers_present() is True.'),
 dict(n=2, title='if and else: wall or no wall', world=CORNER, target=[4, 3], goalCheck={'sivi_at': [4, 3]}, disp=False,
  goal='The corridor turns a corner. Drive Sivi to the green square with <b>one</b> loop that decides at every step.',
  why='<code>else:</code> holds the lines to run when the condition is <b>False</b>. Each pass Sivi does exactly one of the two: drive on, or turn and drive. Notice that <code>else</code> sits at the <b>same indent</b> as its <code>if</code>.',
  code="for step in range(5):\n    if front_is_clear():\n        move()\n    else:\n        turn_left()\n        move()\nprint('Sivi is at', position())\n",
  try_='Make the loop run 6 times. Where does Sivi end up, and what stops it?',
  q='On which pass does Sivi run the else block?', a='On the 4th pass: after three moves Sivi is at (4, 1), the edge is in front, front_is_clear() is False, so it turns left and drives north.'),
 dict(n=3, title='Decide with numbers: climb or not?', worlds=[C(5, sivi=[2, 1, 'east'], ramps={'3,1': [20, 'east']}), C(5, sivi=[2, 1, 'east'], ramps={'3,1': [35, 'east']})], worldLabel='Ramp', disp=False,
  goal='Sivi faces a ramp. Work out the force it needs to drive up at constant speed, and let the program <b>decide</b>: climb only if the motors are strong enough. Try both ramps.',
  why='Up a ramp at constant speed the net force is zero, so the motor must balance two forces down the slope: the component of the weight, <b>mg sin θ</b>, and kinetic friction, <b>μ<sub>k</sub>N = μ<sub>k</sub>mg cos θ</b>. So <b>F = mg sin θ + μ<sub>k</sub>mg cos θ</b>. <code>&lt;=</code> compares two numbers and answers True or False.',
  code="import math\nangle = ramp_angle()\nneed = mass() * g * (math.sin(math.radians(angle)) + mu_k() * math.cos(math.radians(angle)))\nprint(f'Ramp ahead: {angle} degrees. Force needed: {need:.2f} N')\nif need <= motor_max():\n    print('Climb!')\n    move()\n    move()\nelse:\n    print('Too steep: Sivi stays put.')\n",
  try_='Change <code>&lt;=</code> to <code>&gt;=</code>. What does Sivi do on each ramp now, and why is that wrong?',
  q='On the 35° ramp the force needed is 16.06 N. What would happen if Sivi tried anyway?', a='The motors give at most 15 N, less than the 16.06 N needed, so the wheels spin and Sivi cannot climb: there is a net force down the slope.'),
 dict(n=4, title='How steep is too steep?', world=C(3), disp=False,
  goal='Find the <b>steepest ramp</b> Sivi can climb, by testing every whole angle from 0° to 45°.',
  why='Solving mg sin θ + μ<sub>k</sub>mg cos θ ≤ F for θ by algebra needs trigonometry you have not met yet. A computer can simply <b>test</b> every angle. The loop tries 0°, 1°, 2°, … and <code>break</code> leaves the loop at the first angle that needs more than 15 N.',
  code="import math\nfor angle in range(0, 46):\n    need = mass() * g * (math.sin(math.radians(angle)) + mu_k() * math.cos(math.radians(angle)))\n    if need > motor_max():\n        print('Too steep from', angle, 'degrees:', round(need, 2), 'N')\n        break\nprint('Steepest ramp Sivi can climb:', angle - 1, 'degrees')\n",
  try_='Sivi carries one parcel (0.5 kg). Change <code>mass()</code> to <code>(mass() + 0.5)</code>. How steep can it climb now?',
  q='Why does the last line print <code>angle - 1</code>?', a='The loop stops at the first angle that is too steep (31°). The one before it, 30°, is the steepest Sivi can climb.'),
 dict(n=5, title='Bug hunt: an else in the wrong place', world=CORNER, target=[4, 2], goalCheck={'sivi_at': [4, 2]}, disp=False,
  goal='This program should drive to the corner and turn north, ending at the green square. Python refuses to run it. Find the bug.',
  why='Python reads the <b>indent</b> to know which lines belong together. An <code>else</code> must line up with its <code>if</code>, and its own lines go one level in. The error message names the line Python could not understand.',
  code="for step in range(5):\n    if front_is_clear():\n        move()\n        else:\n        turn_left()\n",
  solution="for step in range(5):\n    if front_is_clear():\n        move()\n    else:\n        turn_left()\n",
  q='A learner writes <code>if angle = 20:</code>. What goes wrong?', a='Python stops with a SyntaxError. One equals sign stores a value; to compare, use two: <code>if angle == 20:</code>.'),
]
RW = lambda ang: {'cols': 6, 'rows': 2, 'sivi': [1, 1, 'east'], 'markers': {'5,1': 1}, 'ramps': {'3,1': [ang, 'east'], '3,2': [10, 'east']},
                  'walls': [[1, 1, 'north'], [3, 1, 'north'], [4, 1, 'north'], [6, 1, 'north']]}
mission = dict(n=6, kind='mission', title='Ramp Rescue', badgeId='L4', badge='Lesson 4 · Ramp Rescue', worlds=[RW(20), RW(35), RW(28)], worldLabel='Ramp', disp=False,
  goalCheck={'markers': {}, 'ifs': 1},
  goal='A parcel is stranded on the top deck at (5, 1). Rescue it. The ramp straight ahead is different in each world. Climb it if Sivi can; if it is too steep, take <b>the long way</b>: up the gentle 10° ramp on the top row. The checker runs your program in all <b>three worlds</b>.',
  why='One program must work in every world, so it has to <b>decide</b>. Measure the ramp with <code>ramp_angle()</code> when Sivi is in front of it, work out the force, and choose with <code>if</code> and <code>else</code>. A function for the force keeps the decision line short.',
  code="# Ramp Rescue: climb the ramp ahead if Sivi can; otherwise take the long way round (the 10° ramp on the top row).\n# You can use: ramp_angle(), motor_max(), total_mass(), mu_k(), g, and math.sin, math.cos, math.radians\nimport math\n\nmove()\n\n\n\npick_marker()\nprint('Parcel rescued at', position())\n",
  solution="import math\n\ndef turn_right():\n    turn_left()\n    turn_left()\n    turn_left()\n\n" + FN + "\nmove()\nangle = ramp_angle()\nprint(f'Ramp: {angle} degrees, needs {force_needed(angle):.2f} N')\nif force_needed(angle) <= motor_max():\n    print('Climb the ramp')\n    for step in range(3):\n        move()\nelse:\n    print('Too steep: the long way')\n    turn_left()\n    move()\n    turn_right()\n    for step in range(3):\n        move()\n    turn_right()\n    move()\npick_marker()\nprint('Parcel rescued at', position())\n",
  q='Why must <code>ramp_angle()</code> be read after the first <code>move()</code>?', a='The sensor measures the ramp just in front of Sivi. At the start the block in front is flat, so it reads 0 and every ramp would look climbable.')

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
json.dump({'id': 'L4', 'tasks': out}, open('/home/claude/sivi_build/l04.json', 'w'), indent=1)
json.dump(sols, open('/home/claude/sivi_build/sol4.json', 'w'), indent=1)
