# Lesson 2 "Teach Sivi new words": tasks built and every expected output computed by running sivi.py.
import json, sys
sys.path.insert(0, '/home/claude/caps-revealed-labs/lib/sivi')
import sivi

TR = "def turn_right():\n    turn_left()\n    turn_left()\n    turn_left()\n"
tasks = [
 dict(n=1, title='A new word: turn_right()', world={'cols': 6, 'rows': 4, 'sivi': [1, 4, 'east']}, disp=False,
  goal='Teach Sivi the word <code>turn_right()</code>, then use it to drive around the corner to (3, 2).',
  why='<code>def</code> <b>defines</b> a function: a name for a block of steps. The indented lines are its <b>body</b>. Defining teaches Sivi the word but runs nothing: step through and watch Python skip the body at line 1. Each <b>call</b> <code>turn_right()</code> jumps into the body, runs it, and comes back.',
  code=TR + "\nmove()\nmove()\nturn_right()\nmove()\nmove()\nprint('Sivi is at', position(), 'facing', 'south' if facing_south() else 'not south')\n",
  try_='Call <code>turn_right()</code> twice in a row at the end. Which way does Sivi face? How many <code>turn_left()</code> steps did the motors really do?',
  q='Delete the three call lines but keep the <code>def</code> block. What does Sivi do, and why?', a='Nothing: a definition only teaches the word. The body runs only when the function is called.'),
 dict(n=2, title='Words built from words', world={'cols': 6, 'rows': 4, 'sivi': [1, 1, 'east']}, disp=False,
  goal='Build <code>turn_around()</code> and <code>step_back()</code> out of smaller words, then use them.',
  why='This is <b>composition</b>: small functions combined into bigger ones. <code>step_back()</code> is made of <code>turn_around()</code>, <code>move()</code> and <code>turn_around()</code>, and <code>turn_around()</code> is made of two <code>turn_left()</code>. Step through and watch the <b>call stack</b> chip: Sivi can be inside <code>turn_around()</code> while it is inside <code>step_back()</code>.',
  code="def turn_around():\n    turn_left()\n    turn_left()\n\ndef step_back():\n    turn_around()\n    move()\n    turn_around()\n\nmove()\nmove()\nmove()\nstep_back()\nprint('Sivi is at', position())\nprint('Distance travelled:', distance_travelled(), 'm')\n",
  try_='Write <code>turn_right()</code> using <code>turn_around()</code> and one <code>turn_left()</code>. Is it shorter? Is it the same motion?',
  q='How many <code>turn_left()</code> steps does one <code>step_back()</code> make the motors do?', a='Four: two inside each <code>turn_around()</code>, and <code>step_back()</code> calls <code>turn_around()</code> twice.'),
 dict(n=3, title='Parameters: one word, many stops', world={'cols': 7, 'rows': 4, 'sivi': [1, 1, 'east']}, disp=False,
  goal='Write <code>report(name)</code> once and use it at three stops.',
  why='<code>name</code> is a <b>parameter</b>: an input slot. Each call fills it with an <b>argument</b>, like <code>\'Stop A\'</code>. <code>position()</code> returns <b>two numbers combined into one value</b>, a <b>tuple</b> (x, y), and <code>x, y = position()</code> unpacks it. That is composition for data: a position is built from its components, just like a vector.',
  code="def report(name):\n    x, y = position()\n    print(f'{name}: Sivi is at ({x}, {y})')\n\nmove()\nmove()\nreport('Stop A')\nturn_left()\nmove()\nmove()\nreport('Stop B')\nmove()\nreport('Stop C')\n",
  try_='Give <code>report</code> a second parameter, <code>parcels</code>, and print it too: <code>report(\'Stop A\', 2)</code>.',
  q='Inside <code>report</code>, what is <code>name</code> during the second call?', a="'Stop B': the argument of that call. Each call gets its own value."),
 dict(n=4, title='Return a value: how far from home?', world={'cols': 8, 'rows': 5, 'sivi': [1, 1, 'east']}, disp=True,
  goal='Write two functions that <b>return</b> numbers: the size and the direction of Sivi\'s displacement.',
  why='<code>return</code> sends a value back to the line that called the function, and the call is replaced by that value. <code>distance_from_home()</code> composes Pythagoras from the components: R = √(Δx² + Δy²). <code>direction()</code> gives tan⁻¹(Δy/Δx) in degrees north of east. One job per function: easy to test, easy to reuse.',
  code="def distance_from_home():\n    dx, dy = displacement()\n    return math.sqrt(dx**2 + dy**2)\n\ndef direction():\n    dx, dy = displacement()\n    return math.degrees(math.atan2(dy, dx))\n\nmove()\nmove()\nmove()\nmove()\nmove()\nturn_left()\nmove()\nmove()\nR = distance_from_home()\ntheta = direction()\nprint(f'R = {R:.2f} m at {theta:.2f} degrees north of east')\nprint('Distance travelled:', distance_travelled(), 'm')\n",
  try_='Predict first, then run: change the route to 2 m east and 5 m north. What are R and the angle now?',
  q='Why is <code>R = distance_from_home()</code> better than writing the square root formula out every time?', a='It is written and tested once, it has a name that says what it means, and every later program can reuse it; if it is wrong, there is one place to fix it.'),
 dict(n=5, title='Bug hunt: one space too few', world={'cols': 6, 'rows': 4, 'sivi': [1, 4, 'east'], 'walls': [[3, 4, 'east']]},
  target=[3, 2], goalCheck={'sivi_at': [3, 2], 'facing': 'south'}, disp=False,
  goal='Sivi should end at the green square (3, 2) facing south. It does not. Step through, find the bug, fix it.',
  why='In Python the <b>indentation</b> (the spaces at the start of a line) says which lines belong to the body. One line in this program has lost its spaces. Step through slowly and watch when that line runs: during the definition, not during the call.',
  code="def turn_right():\n    turn_left()\n    turn_left()\nturn_left()\n\nmove()\nmove()\nturn_right()\nmove()\nmove()\n",
  solution=TR + "\nmove()\nmove()\nturn_right()\nmove()\nmove()\n",
  q='Why did the unindented line run before Sivi moved at all?', a='It is not part of the body, so it is an ordinary program line: Python ran it in order, straight after reading the definition, and the "turn_right" left only two left turns (a turn-around).'),
]
mission = dict(n=6, kind='mission', title='Round Trip', badgeId='L2', badge='Lesson 2 · Round Trip',
  world={'cols': 7, 'rows': 5, 'sivi': [1, 1, 'east'], 'markers': {'3,2': 1, '5,4': 1, '2,3': 1}},
  target=[1, 1], disp=True,
  goalCheck={'sivi_at': [1, 1], 'facing': 'east', 'markers': {}, 'exact_markers': True, 'defines': ['turn_right'], 'min_functions': 3, 'printed': ['R = 0.00 m']},
  goal='Collect the three parcels at A (3, 2), B (5, 4) and C (2, 3), then come home to (1, 1) facing east. Build your program from at least <b>three functions you define</b>, one of them <code>turn_right()</code>.',
  why='Plan first: split the trip into legs, one function per leg (<code>go_to_A()</code>, <code>go_to_B()</code>, <code>go_to_C()</code>, <code>go_home()</code>), each built from small words. A good leg function has a <b>precondition</b> (where Sivi starts and which way it faces) and a <b>postcondition</b> (where it ends): write them as comments. The physics: a closed path ends where it started, so the components add to zero, Σ Δx = 0 and Σ Δy = 0, and the resultant is 0 m, however far Sivi drove.',
  code="# Round Trip: one function per leg, built from small words.\n# Write turn_right() first.\n\n\n\n\n# Report the trip (keep these lines at the end):\ndx, dy = displacement()\nprint('Distance travelled:', distance_travelled(), 'm')\nprint(f'Components: dx = {dx} m, dy = {dy} m')\nprint(f'Resultant displacement: R = {math.hypot(dx, dy):.2f} m')\n",
  solution=TR + """
def turn_around():
    turn_left()
    turn_left()

def go_to_A():
    # pre: home (1, 1) facing east   post: on A (3, 2) facing north
    move()
    move()
    turn_left()
    move()
    pick_marker()

def go_to_B():
    # pre: on A facing north   post: on B (5, 4) facing north
    turn_right()
    move()
    move()
    turn_left()
    move()
    move()
    pick_marker()

def go_to_C():
    # pre: on B facing north   post: on C (2, 3) facing south
    turn_left()
    move()
    move()
    move()
    turn_left()
    move()
    pick_marker()

def go_home():
    # pre: on C facing south   post: home (1, 1) facing east
    move()
    move()
    turn_right()
    move()
    turn_around()

go_to_A()
go_to_B()
go_to_C()
go_home()

dx, dy = displacement()
print('Distance travelled:', distance_travelled(), 'm')
print(f'Components: dx = {dx} m, dy = {dy} m')
print(f'Resultant displacement: R = {math.hypot(dx, dy):.2f} m')
""",
  q='Sivi drove a long way but R = 0.00 m. Is the average velocity for the trip zero too?', a='Yes: average velocity is displacement ÷ time, and the displacement is zero. The average speed (distance ÷ time) is not zero.')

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
    print(t['n'], t['title'], '|', ''.join(r['out']).strip().replace('\n', ' / '), '| passed' if r.get('passed') else '', '| steps', len(r['frames']))
    if sol:
        rs = sivi.run(t['code'], t['world'], t['goalCheck']); print('   starter:', rs['error'], rs['fails'], ''.join(rs['out']).strip().replace('\n', ' / '))
        t['_sol'] = sol
    out.append(t)
sols = {t['n']: t.pop('_sol') for t in out if '_sol' in t}
json.dump({'id': 'L2', 'tasks': out}, open('/home/claude/sivi_build/l02.json', 'w'), indent=1)
json.dump(sols, open('/home/claude/sivi_build/sol2.json', 'w'), indent=1)
